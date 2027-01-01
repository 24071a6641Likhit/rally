import { z } from 'zod'
import { check } from './attendance.mjs'
import { canManageEvent, creationClub } from './clubs.mjs'

const draftId = z.string().regex(/^(?:new-[a-f0-9-]{36}|event-[1-9]\d*)$/)
const version = z.number().int().nonnegative()
const save = z.object({
  draftId,
  draftVersion: version,
  changeId: z.uuid(),
  customSlug: z.boolean(),
  // Incomplete forms can contain partial dates, links, empty fields and unfinished settings.
  // They never become events without the normal event and site validators.
  form: z
    .object({
      id: version,
      revision: version.positive(),
      title: z.string(),
      day: z.string(),
      venue: z.string(),
      art: z.string(),
      site: z.object({ slug: z.string() }).passthrough(),
    })
    .passthrough(),
})
const conflict = 'This draft changed or was removed elsewhere. Your edits were not applied.'
function savedEvent(db, key) {
  return db.one(`
    SELECT e.id,e.owner,e.club,e.clubId,e.status,s.revision FROM events e JOIN sites s ON s.event=e.id
    WHERE e.id=? AND e.status!='Deleted'
  `, Number(key.slice(6)))
}

function scopeFor(db, actor, key) {
  if (key.startsWith('new-')) {
    check(actor.role === 'Organizer')
    const club = creationClub(db, actor)
    return { owner: actor.id, club: club.name, clubId: club.id }
  }
  const event = savedEvent(db, key)
  check(canManageEvent(db, actor, event))
  check(event.status === 'Draft', conflict, 409)
  const stored = db.one(
    'SELECT owner FROM event_drafts WHERE id=? AND clubId=? ORDER BY owner=? DESC,version DESC LIMIT 1',
    key, event.clubId, event.owner,
  )
  return { owner: stored?.owner ?? event.owner ?? actor.id, club: event.club, clubId: event.clubId, event }
}

export function summaries(db, actor, canCreate) {
  const shared = new Set()
  return db
    .all(
      `SELECT owner,id,clubId,version,changeId,updatedAt,summary FROM event_drafts
      WHERE body IS NOT NULL AND (owner=? OR id LIKE 'event-%') ORDER BY updatedAt DESC`,
      actor.id,
    )
    .filter((row) => {
      if (row.id.startsWith('new-'))
        return canCreate && (!row.clubId || row.clubId === actor.workspaceId)
      const event = savedEvent(db, row.id)
      if (!canManageEvent(db, actor, event) || event.status !== 'Draft' || shared.has(row.id)) return false
      if (scopeFor(db, actor, row.id).owner !== row.owner) return false
      shared.add(row.id)
      return true
    })
    .map(({ summary, owner, clubId, ...row }) => ({ ...row, ...JSON.parse(summary) }))
}
export function loadDraft(db, actor, key) {
  const id = draftId.parse(key)
  const scope = scopeFor(db, actor, id)
  const row = db.one(
    'SELECT body,version,changeId FROM event_drafts WHERE owner=? AND id=? AND (clubId IS NULL OR clubId=?)',
    scope.owner,
    id,
    scope.clubId,
  )
  if (!row) return null
  check(row.body, conflict, 409)
  const draft = JSON.parse(row.body)
  delete draft.form.site.judges
  delete draft.form.site.criteria
  delete draft.form.site.leaderboard
  return { ...draft, version: row.version, changeId: row.changeId }
}
export function autosave(db, actor, input) {
  const { draftId: id, draftVersion, changeId, customSlug, form } = save.parse(input)
  const scope = scopeFor(db, actor, id)
  if (form.id) {
    check(id === 'event-' + form.id, 'Invalid draft key.', 400)
    check(scope.event.revision === form.revision, conflict, 409)
  } else {
    check(id.startsWith('new-'), 'Invalid draft key.', 400)
    form.status = 'Draft'
  }
  form.status = 'Draft'
  form.owner = scope.event?.owner ?? actor.id
  form.club = scope.club
  form.clubId = scope.clubId
  delete form.site.staff
  delete form.site.judges
  delete form.site.criteria
  delete form.site.leaderboard
  const prior = db.one(
    'SELECT clubId,version,changeId,updatedAt,summary FROM event_drafts WHERE owner=? AND id=?',
    scope.owner,
    id,
  )
  check(!prior?.clubId || prior.clubId === scope.clubId, 'This draft belongs to a different club.')
  if (prior?.changeId === changeId && prior.summary)
    return {
      id,
      version: prior.version,
      changeId,
      updatedAt: prior.updatedAt,
      ...JSON.parse(prior.summary),
    }
  check((prior?.version ?? 0) === draftVersion && (!prior || prior.summary), conflict, 409)
  const { title, day, venue, art } = form
  const summary = { title, day, venue, art },
    updatedAt = Date.now()
  db.run(
    `INSERT INTO event_drafts(owner,id,version,changeId,updatedAt,body,summary,clubId)
    VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET version=excluded.version,clubId=excluded.clubId,
    changeId=excluded.changeId,updatedAt=excluded.updatedAt,body=excluded.body,summary=excluded.summary`,
    scope.owner,
    id,
    draftVersion + 1,
    changeId,
    updatedAt,
    JSON.stringify({ form, customSlug }),
    JSON.stringify(summary),
    scope.clubId,
  )
  return { id, version: draftVersion + 1, changeId, updatedAt, ...summary }
}

// Run inside the same transaction as save, submit or delete. Rollback restores the working copy.
export function consumeDraft(db, actor, input) {
  const {
    event,
    draftId: key,
    draftVersion,
  } = z
    .object({
      event: version.positive().optional(),
      draftId: draftId.optional(),
      draftVersion: version.default(0),
    })
    .parse(input)
  const id = event ? 'event-' + event : key
  if (!id) {
    check(input.action !== 'discardDraft' && draftVersion === 0, 'Choose a draft.', 400)
    return
  }
  check((!key || id === key) && (event || id.startsWith('new-')), 'Invalid draft key.', 400)
  const scope = scopeFor(db, actor, id)
  const prior = db.one(
    'SELECT clubId,version,body,body IS NULL removed FROM event_drafts WHERE owner=? AND id=?',
    scope.owner,
    id,
  )
  check(!prior?.clubId || prior.clubId === scope.clubId, 'This draft belongs to a different club.')
  check(!prior?.removed && (prior?.version ?? 0) === draftVersion, conflict, 409)
  if (event) {
    check(input.action !== 'discardDraft', 'Use the event deletion action.', 400)
    if (prior) db.run('DELETE FROM event_drafts WHERE id=? AND clubId=?', id, scope.clubId)
  } else {
    // Reserve consumed new draft URLs so a delayed first upload cannot bring them back.
    db.run(
      `INSERT INTO event_drafts(owner,id,version,updatedAt,clubId) VALUES(?,?,?,?,?)
      ON CONFLICT(owner,id) DO UPDATE SET body=NULL,summary=NULL,version=excluded.version,
      changeId=NULL,updatedAt=excluded.updatedAt`,
      scope.owner,
      id,
      draftVersion + 1,
      Date.now(),
      scope.clubId,
    )
  }
}
