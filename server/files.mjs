import { createHmac } from 'node:crypto'
import { fileReference, pdf, image, submissionFile } from '../shared/site.js'
import { check } from './attendance.mjs'
import { loadDraft } from './drafts.mjs'
import { snapshot } from './read.mjs'
import { site } from './sites.mjs'

const mimeTypes = {
  jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}

// Only actual attachment slots confer access. Free text, filenames and a
// supplied object key never grant permission to download an object.
function siteSlots(cfg, visit) {
  if (!cfg || typeof cfg !== 'object') return
  for (const key of ['banner', 'thumbnail', 'logo', 'aboutImage']) visit(cfg, key, image)
  for (const list of ['experts', 'sponsors', 'resources']) {
    if (!Array.isArray(cfg[list])) continue
    for (const row of cfg[list]) {
      if (!row || typeof row !== 'object') continue
      if (list === 'resources') visit(row, 'file', pdf)
      else visit(row, 'image', image)
    }
  }
}

function visibleFiles(store, actor) {
  const state = snapshot(store, actor)
  const files = new Set()
  const add = (row, key) => { if (row?.[key]) files.add(row[key]) }
  add(state.workspace, 'logo')
  for (const template of state.workspace?.templates ?? []) siteSlots(template.eventForm?.site, add)
  for (const draft of state.drafts) siteSlots(loadDraft(store, actor, draft.id)?.form?.site, add)
  for (const event of state.events) {
    siteSlots(event.site, add)
    for (const p of event.projects ?? []) add(p, 'file')
    for (const application of event.applications ?? []) {
      application.answers.forEach((answer, i) => {
        if (event.site.questions[i]?.kind === 'PDF') files.add(answer)
      })
    }
  }
  return files
}

export function prepareFiles(store, actor, body) {
  let allowed
  function visit(row, key, schema) {
    const value = row?.[key]
    if (!value || typeof value !== 'string') return
    if (fileReference.test(value)) {
      allowed ??= visibleFiles(store, actor)
      check(allowed.has(value), 'Attachment unavailable.', 403)
      schema.parse(value)
      return
    }
    if (!value.startsWith('data:')) return
    schema.parse(value)
    const mime = value.slice(5, value.indexOf(';'))
    const ext = Object.keys(mimeTypes).find(k => mimeTypes[k] === mime)
    const encoded = value.slice(value.indexOf(',') + 1)
    const bytes = Buffer.from(encoded, 'base64')
    check(ext && bytes.length <= 2_000_000 && bytes.toString('base64') === encoded,
      'Choose a valid attachment up to 2 MB.', 400)
    const digest = createHmac('sha256', store.one('SELECT secret FROM config').secret)
      .update('file:').update(bytes).digest('hex')
    const object = digest + '.' + ext
    store.stage(object, bytes, mime)
    row[key] = 'rally-file:' + object
  }
  switch (body.action) {
    case 'apply': {
      if (!Array.isArray(body.answers) || !Number.isInteger(body.event)) return
      const questions = site(store, body.event)?.cfg.questions
      body.answers.forEach((answer, i) => {
        if (questions?.[i]?.kind === 'PDF' && typeof answer === 'string') {
          body.answers[i] = answer.trim()
          visit(body.answers, i, pdf)
        }
      })
      break
    }
    case 'submit': visit(body, 'file', submissionFile); break
    case 'saveResource': visit(body.resource, 'file', pdf); break
    case 'clubSettings': visit(body, 'logo', image); break
    case 'autosave': siteSlots(body.form?.site, visit); break
    case 'create': case 'revise': case 'draft': siteSlots(body.site, visit); break
  }
}

export async function downloadFile(store, actor, key, res) {
  const ref = 'rally-file:' + key
  check(fileReference.test(ref) && visibleFiles(store, actor).has(ref), 'Attachment unavailable.', 404)
  const record = store.one('SELECT size FROM cloud_files WHERE key=?', key)
  check(record, 'Attachment unavailable.', 404)
  const bytes = await store.download(key)
  const digest = createHmac('sha256', store.one('SELECT secret FROM config').secret)
    .update('file:').update(bytes).digest('hex')
  check(bytes.length === record.size && key.startsWith(digest + '.'), 'File verification failed.', 503)
  const ext = key.split('.').at(-1)
  res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'attachment; filename="rally.' + ext + '"' })
    .type(mimeTypes[ext]).send(bytes)
}
