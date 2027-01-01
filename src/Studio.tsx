import { useState, useRef, useEffect, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Download,
  Eye,
  Plus,
  Trash2,
  ExternalLink,
} from 'lucide-react'
import { useApp, instant, stamp, range, fields, categories, type Event, type Site, type ClubWorkspace } from './model'
import { initial, schema, slugify } from '../shared/site'
import { EventAssignments } from './Clubs'
import { UrgentAnnouncements } from './EventAlerts'
import { duplicateEvent, publishingIssues, suggestedDeadline } from './publishing'
import { Microsite, Upload, FileLink, ProjectBody, Discussion } from './Microsite'
import { ClubDetail, DeleteEvent } from './Staff'
import { Badge } from './Workflow'
import Art from './Art'
import { demoEvents, fillDemoEvent } from './demoEvents'
import {
  readDraft,
  removeDraft,
  writeDraft,
  draftQueue,
  uploadDraft,
  type RemoteDraft,
} from './eventDrafts'
const modes = ['In person', 'Live online', 'Asynchronous', 'Hybrid']
const essentials = ['Edit page', 'Schedule & registration']
const optionalSections = [
  'More page details',
  'Submissions',
  'Prizes',
  'People & partners',
  'Resources & FAQs',
  'Access & tabs',
]
const seedRows = {
  themes: { name: '', detail: '', link: '' },
  awards: { name: '', amount: 0, currency: 'INR', detail: '' },
  experts: { name: '', detail: '', link: '', image: '' },
  sponsors: { name: '', detail: '', link: '', image: '' },
  resources: { name: '', link: '', file: '', pinned: false },
  faqs: { name: '', detail: '' },
  questions: { name: '', kind: 'Text', options: '', required: true },
  stages: { name: '', begins: '', ends: '', mode: 'In person', venue: '', detail: '' },
}
type Group = keyof typeof seedRows
type Value = string | boolean | number
function RichField({
  label,
  value,
  change,
  maxLength = null,
}: {
  label: string
  value: string
  change: (x: string) => void
  maxLength?: number | null
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  function format(before: string, after: string, word: string) {
    const el = ref.current!,
      a = el.selectionStart,
      b = el.selectionEnd
    change(value.slice(0, a) + before + (value.slice(a, b) || word) + after + value.slice(b))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(a + before.length, a + before.length + (b - a || word.length))
    })
  }
  return (
    <div className="stack tight">
      <strong>{label}</strong>
      <div className="formatBar">
        {[
          ['Heading', '\n## ', '\n', 'Heading'],
          ['Bold', '**', '**', 'Text'],
          ['Italic', '*', '*', 'Text'],
          ['List', '\n- ', '', 'Item'],
          ['Link', '[', '](https://)', 'Link text'],
        ].map(([n, b, a, w]) => (
          <button key={n} onClick={() => format(b, a, w)}>
            {n}
          </button>
        ))}
      </div>
      <textarea
        ref={ref}
        aria-label={label}
        rows={6}
        maxLength={maxLength ?? undefined}
        value={value}
        onChange={(ev) => change(ev.target.value)}
      />
    </div>
  )
}
function field(
  label: string,
  v: Value,
  set: (v: any) => void,
  kind: string | string[] = 'text',
  disabled = false,
  maxLength?: number | null,
) {
  if (typeof v === 'boolean')
    return (
      <label className="check">
        <input
          disabled={disabled}
          type="checkbox"
          checked={v}
          onChange={(e) => set(e.target.checked)}
        />
        {label}
      </label>
    )
  if (kind === 'rich')
    return <RichField label={label} value={String(v)} change={set} maxLength={maxLength} />
  if (kind === 'image' || kind === 'file')
    return <Upload label={label} value={String(v)} file={kind === 'file'} onChange={set} />
  return (
    <label>
      {label}
      {Array.isArray(kind) ? (
        <select value={v} disabled={disabled} onChange={(e) => set(e.target.value)}>
          {kind.map((k) => (
            <option key={k} value={k}>
              {k === 'Pine' ? 'Denim' : k === 'Clay' ? 'Lavender' : k}
            </option>
          ))}
        </select>
      ) : kind === 'long' ? (
        <textarea value={v} onChange={(e) => set(e.target.value)} />
      ) : (
        <input
          disabled={disabled}
          value={v}
          type={typeof v === 'number' ? 'number' : kind}
          onChange={(e) => set(typeof v === 'number' ? +e.target.value : e.target.value)}
        />
      )}
    </label>
  )
}
function makeEvent(now: string, owner: string, club: string, workspace?: ClubWorkspace): Event {
  const day = new Date(Date.parse(now.slice(0, 10) + 'T00:00Z') + 7 * 86400000)
    .toISOString()
    .slice(0, 10)
  return {
    id: 0,
    owner,
    club,
    clubId: workspace?.id,
    day,
    endDay: day,
    start: '10:00',
    end: '17:00',
    title: '',
    description: workspace?.eventCopy ?? '',
    contact: workspace?.contact ?? '',
    rules: '',
    reason: '',
    art: 'cosmos',
    mode: 'In person',
    venue: '',
    category: 'Technical',
    capacity: 100,
    taken: 0,
    participants: 0,
    minimum: 1,
    maximum: 1,
    available: true,
    site: { ...initial(''), logo: workspace?.logo ?? '', accent: workspace?.accent ?? 'Pine' },
    rounds: [],
    projects: [],
    directory: [],
    posts: [],
    gallery: [],
    applications: [],
    audit: [],
    revision: 1,
    status: 'Draft',
    deadline: day + 'T09:00',
  }
}
export function Studio({ event }: { event?: Event }) {
  const { requestHeaders, navigate, actor } = useApp()
  const [attempt, retry] = useState(0)
  const [draftId] = useState(() => {
    if (event) return 'event-' + event.id
    const requested = new URLSearchParams(location.search).get('draft')
    return requested && /^new-[0-9a-f-]{36}$/.test(requested)
      ? requested
      : 'new-' + crypto.randomUUID()
  })
  const [remote, setRemote] = useState<RemoteDraft | null>()
  const [error, fail] = useState('')
  const editable = !event || event.status === 'Draft'
  useEffect(() => {
    if (!editable) return
    const controller = new AbortController()
    fetch('/api/drafts/' + draftId, { headers: requestHeaders, signal: controller.signal })
      .then(async (res) => {
        const data = await res.json()
        if (res.status === 409 && readDraft(actor.id, draftId)?.changeId) {
          if (!controller.signal.aborted) setRemote(null)
          return
        }
        if (!res.ok) throw Error(data.error)
        if (!controller.signal.aborted) setRemote(data)
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(e.message)
      })
    return () => controller.abort()
  }, [draftId, editable, attempt, actor.id])
  function reopen() {
    setRemote(undefined)
    fail('')
    retry((n) => n + 1)
  }
  if (editable && remote === undefined)
    return error ? (
      <div className="stack">
        <p role="alert">{error}</p>
        <button className="link" onClick={() => navigate('Club events')}>
          Return to Club events
        </button>
        <button className="link" onClick={reopen}>
          Retry
        </button>
      </div>
    ) : (
      <p>Opening draft…</p>
    )
  return <Editor event={event} draftId={draftId} remote={remote ?? null} reopen={reopen} />
}

function Editor({
  event,
  draftId,
  remote,
  reopen,
}: {
  event?: Event
  draftId: string
  remote: RemoteDraft | null
  reopen: () => void
}) {
  const { actor, accounts, events, send, busy, navigate, now, requestHeaders, workspace, drafts, draftSaved } =
    useApp()
  const optional = optionalSections
  const live = event?.status === 'Live',
    edit = !event || (live && !event.released && !event.galleryReleased) || event.status === 'Draft'
  const canAutosave = !event || event.status === 'Draft'
  const [local] = useState(() => readDraft(actor.id, draftId))
  const [copying, setCopying] = useState(false)
  const recovery =
    local &&
    (!event || local.form.revision === event.revision) &&
    (!remote || (local.base !== undefined && local.changeId !== remote.changeId))
      ? local
      : undefined
  const restored = canAutosave ? (recovery ?? remote) : null
  const operations = event
    ? [
        'Dashboard',
        'Event access',
        ...(['Live', 'Ended'].includes(event.status)
          ? [
              'Participants',
              'Run event',
              'Resources',
              'Announcements',
              'Entries',
              ...(event.site.discussion ? ['Moderation'] : []),
            ]
          : []),
      ]
    : []
  const [selected, pick] = useState(event && !restored ? 'Dashboard' : 'Edit page'),
    [preview, show] = useState(false),
    [error, setError] = useState('')
  const [reviewing, setReviewing] = useState(false)
  const [editingUrl, showUrl] = useState(false)
  const [multiDay, showMultiDay] = useState(!!(restored?.form ?? event)?.endDay &&
    (restored?.form ?? event)?.endDay !== (restored?.form ?? event)?.day)
  const [teamLimit, rememberTeamLimit] = useState({ minimum: 2, maximum: 4 })
  const deadlineIsSuggested = useRef(!event && !restored)
  const section = selected
  const [editedForm, update] = useState<Event>(
    () =>
      restored?.form ??
      (event
        ? {
            ...event,
            endDay: event.endDay || event.day,
            deadline: event.deadline || event.rounds[0].ends,
          }
        : makeEvent(now, actor.id, actor.club, workspace)),
  )
  const originalForm = useRef(editedForm)
  const keepDeadline = editedForm.deadline === originalForm.current.deadline
  const keepResources = editedForm.site.resources === originalForm.current.site.resources
  const currentContent = live && event?.contentRevision === originalForm.current.contentRevision
  const syncedResources = currentContent && keepResources
  const form = live && event ? {
    ...editedForm,
    venue: event.venue, day: event.day, endDay: event.endDay || event.day,
    start: event.start, end: event.end, mode: event.mode, rounds: event.rounds, taken: event.taken,
    deadline: keepDeadline ? event.deadline || event.rounds[0].ends : editedForm.deadline,
    ...(syncedResources && {
      revision: event.revision,
      site: { ...editedForm.site, resources: event.site.resources },
    }),
  } : editedForm
  const site = form.site
  const latestForm = useRef(editedForm)
  const submitting = useRef(false)
  const [autosave, setAutosave] = useState(
    recovery ? 'Recovered from this browser' : remote ? 'Saved to Rally' : '',
  )
  const [saveError, setSaveError] = useState(false)
  const [saving, setSaving] = useState(false)
  const draftVersion = useRef(local?.updatedAt)
  const hasBackup = useRef(!!recovery)
  const [queue] = useState(() =>
    draftQueue(
      draftId,
      recovery?.base ?? remote?.version ?? 0,
      (edit) => uploadDraft(requestHeaders, edit),
      (status, message) => {
        setAutosave(message)
        setSaveError(status === 'error')
        setSaving(status === 'saving')
      },
      (summary, last) => {
        draftSaved(summary)
        if (last && hasBackup.current) {
          try {
            if (removeDraft(actor.id, draftId, draftVersion.current))
              draftVersion.current = undefined
          } catch {
            /* Acknowledged by the server. */
          }
        }
      },
    ),
  )
  const latest = drafts.find((d) => d.id === draftId)
  const changedElsewhere =
    canAutosave &&
    !saving &&
    ((latest?.version ?? 0) > queue.version ||
      (queue.version > 0 && !latest) ||
      (event && event.revision !== form.revision))
  const liveConflict = live && event.revision !== form.revision
  useEffect(() => {
    if (!canAutosave) return
    if (recovery && recovery.base === undefined && !remote) {
      void queue.push({
        form: recovery.form,
        customSlug: recovery.customSlug,
        changeId: crypto.randomUUID(),
      })
    } else if (recovery?.changeId) {
      void queue.push({
        form: recovery.form,
        customSlug: recovery.customSlug,
        changeId: recovery.changeId,
      })
    }
    const retry = () => {
      if (queue.dirty) void queue.flush()
    }
    const warn = (ev: BeforeUnloadEvent) => {
      if (queue.dirty) {
        ev.preventDefault()
        ev.returnValue = true
      }
    }
    window.addEventListener('online', retry)
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('online', retry)
      window.removeEventListener('beforeunload', warn)
    }
  }, [queue, canAutosave])
  const [presetIndex, choosePreset] = useState('')
  const [sourceId, chooseSource] = useState('')
  const [custom, changeSlug] = useState(restored?.customSlug ?? !!event)
  function changeForm(next: Event, customSlug = custom) {
    if (submitting.current) return
    latestForm.current = next
    update(next)
    changeSlug(customSlug)
    setError('')
    if (!canAutosave) return
    const changeId = crypto.randomUUID()
    try {
      const version = writeDraft(actor.id, draftId, next, customSlug, draftVersion.current, {
        base: queue.version,
        changeId,
      })
      hasBackup.current = version !== undefined
      if (version !== undefined) draftVersion.current = version
    } catch {
      hasBackup.current = false
    }
    if (!event) {
      const url = new URL(location.href)
      url.searchParams.set('draft', draftId)
      if (url.href !== location.href) history.replaceState(history.state, '', url)
    }
    void queue.push({ form: next, customSlug, changeId })
  }
  async function saveCopy() {
    if (copying) return
    setCopying(true)
    submitting.current = true
    const id = 'new-' + crypto.randomUUID()
    const copy = {
      ...makeEvent(now, actor.id, actor.club, workspace),
      ...form,
      id: 0,
      revision: 1,
      status: 'Draft',
      reason: '',
      rounds: [],
      audit: [],
    }
    try {
      const summary = await uploadDraft(requestHeaders, {
        form: copy,
        draftId: id,
        draftVersion: 0,
        customSlug: custom,
        changeId: crypto.randomUUID(),
      })
      draftSaved(summary)
      try {
        removeDraft(actor.id, draftId, draftVersion.current)
      } catch {}
      navigate('New event', id)
    } catch {
      setError('Unable to save a copy. Reconnect and try again.')
    } finally {
      submitting.current = false
      setCopying(false)
    }
  }
  function applyPreset() {
    const preset = demoEvents[Number(presetIndex)]
    if (event || presetIndex === '' || !preset) return
    if (
      (restored || form !== originalForm.current) &&
      !window.confirm('Replace the current form with this sample event?')
    )
      return
    const base = makeEvent(now, actor.id, actor.club, workspace)
    const resolved = fillDemoEvent(preset, base, events.map((e) => e.site.slug))
    deadlineIsSuggested.current = false
    showMultiDay(resolved.endDay !== resolved.day)
    setTeamEntry(resolved.maximum > 1)
    changeForm(resolved, false)
  }
  function applyPreviousEvent() {
    const source = events.find((item) => item.id === Number(sourceId) && item.canManage && item.status !== 'Draft')
    if (!source || event) return
    if (!confirmReplacement('Replace this draft’s fields with a copy of the selected event?')) return
    const copy = duplicateEvent(makeEvent(now, actor.id, actor.club, workspace), source, events.map((item) => item.site.slug))
    deadlineIsSuggested.current = false
    showMultiDay(copy.endDay !== copy.day)
    setTeamEntry(copy.maximum > 1)
    changeForm(copy, true)
  }
  function confirmReplacement(message: string) {
    return (!restored && editedForm === originalForm.current) || window.confirm(message)
  }
  function patch(change: Partial<Event>) {
    changeForm({ ...latestForm.current, ...change })
  }
  function config(key: string, v: unknown, customSlug = custom) {
    const current = latestForm.current
    const revision = key === 'resources' && syncedResources ? form.revision : current.revision
    changeForm({ ...current, revision, site: { ...current.site, [key]: v } }, customSlug)
  }
  function entry(label: string, key: keyof Event, kind: string | string[] = 'text', lock = false) {
    return <div data-publish-field={key}>{field(
      label,
      form[key] as Value,
      (v) => {
        const next: Partial<Event> = { [key]: v }
        if (key === 'title' && !custom) next.site = { ...site, slug: slugify(v) }
        if (key === 'day' && !multiDay) next.endDay = v
        if ((key === 'day' || key === 'start') && deadlineIsSuggested.current)
          next.deadline = suggestedDeadline(key === 'day' ? v : form.day, key === 'start' ? v : form.start, now)
        if (key === 'deadline') deadlineIsSuggested.current = false
        patch(next)
      },
      kind,
      lock,
      key === 'description' || key === 'rules' ? null : undefined,
    )}</div>
  }
  function item(label: string, key: keyof Site, kind: string | string[] = 'text', lock = false) {
    return <div data-publish-field={key}>{field(
      label,
      site[key] as Value,
      (x) => config(key, x, key === 'slug' || custom),
      kind,
      lock,
      key === 'resourceGuide' ? null : undefined,
    )}</div>
  }
  function selectUsers(role: string, key: 'audience') {
    return (
      <div className="pair" data-publish-field={key}>
        {accounts
          .filter((a) => a.role === role)
          .map((a) => (
            <div key={a.id}>
              {field(a.name, site[key].includes(a.id), (x) =>
                config(key, x ? [...site[key], a.id] : site[key].filter((i) => i !== a.id)),
              )}
            </div>
          ))}
      </div>
    )
  }
  function repeat(group: Group, label: string) {
    const rows = site[group] as Record<string, Value>[]
    const labels: Record<string, string> = {
      name: group === 'faqs' || group === 'questions' ? 'Question' : 'Name',
      detail:
        group === 'faqs'
          ? 'Answer'
          : group === 'experts' || group === 'sponsors'
            ? 'Title or organization'
            : 'Description',
      image: 'Photo or logo',
      link: 'Link (optional)',
      kind: 'Answer type',
      options: 'Options (comma separated)',
      required: 'Required',
      weight: 'Weight (%)',
      amount: 'Amount (0 for non-cash)',
      currency: 'Currency',
      file: 'PDF attachment',
      pinned: 'Pin on the event overview',
      begins: 'Start (IST)',
      ends: 'End (IST)',
      mode: 'Mode',
      venue: 'Venue or meeting link',
    }
    const kinds: Record<string, string | string[]> = {
      detail: 'long',
      image: 'image',
      file: 'file',
      link: 'url',
      currency: ['INR', 'USD', 'EUR', 'GBP'],
      kind: ['Text', 'Choice', 'URL', 'PDF'],
      begins: 'datetime-local',
      ends: 'datetime-local',
      mode: modes,
    }
    return (
      <div className="repeat stack" data-publish-field={group}>
        {!!rows.length && <h3>{label}</h3>}
        {rows.map((r, i) => (
          <div className="box stack" key={i}>
            <div className="row apart">
              <b>
                {label} {i + 1}
              </b>
              <button
                className="icon"
                aria-label={'Remove ' + label}
                onClick={() =>
                  config(
                    group,
                    rows.filter((_, j) => i !== j),
                  )
                }
              >
                <Trash2 />
              </button>
            </div>
            {Object.keys(group === 'resources' ? { ...r, pinned: r.pinned ?? false } : r).map((k) =>
              k === 'options' && r.kind !== 'Choice' ? null : (
                <div key={k} data-publish-field={group + '.' + i + '.' + k}>
                  {field(
                    labels[k],
                    k === 'pinned' ? r[k] ?? false : r[k],
                    (v) =>
                      config(
                        group,
                        rows.map((o, j) => (i === j ? { ...o, [k]: v } : o)),
                      ),
                    kinds[k],
                  )}
                </div>
              ),
            )}
          </div>
        ))}
        <button
          className="btn secondary"
          onClick={() => config(group, [...rows, { ...seedRows[group] }])}
        >
          <Plus />
          Add {label.toLowerCase()}
        </button>
      </div>
    )
  }
  const starts = form.day + 'T' + form.start,
    ends = form.endDay + 'T' + form.end
  const example = {
    ...form,
    site,
    title: form.title || 'Untitled event',
    available: now >= site.opens && now < form.deadline,
    rounds: live
      ? event!.rounds
      : [
          { label: site.mainLabel, begins: starts, ends, mode: form.mode, venue: form.venue },
          ...site.stages.map((x) => ({ ...x, label: x.name })),
        ].map((r, i) => ({
          ...r,
          id: i,
          revision: 1,
          event: form.id,
          hits: [],
          primaryRound: i === 0 ? 1 : 0,
          published: i === 0 ? 1 : 0,
        })),
  }
  const checks = publishingIssues({ ...form, site }, now, !!live)
  const [urlCheck, setUrlCheck] = useState<{ slug: string; available?: boolean; error?: string }>()
  const [urlAttempt, retryUrlCheck] = useState(0)
  const validUrl = schema.shape.slug.safeParse(site.slug).success
  const urlStatus = urlCheck?.slug === site.slug ? urlCheck : undefined
  const slotHeader = requestHeaders['x-rally-tab']
  const clubHeader = requestHeaders['x-rally-club']
  const publishingEvent = event?.id
  useEffect(() => {
    if (!reviewing || live || !validUrl) return
    const controller = new AbortController()
    const slug = site.slug
    setUrlCheck({ slug })
    void (async () => {
      try {
        const response = await fetch('/api/publishing/slug', {
          method: 'POST', signal: controller.signal,
          headers: { 'Content-Type': 'application/json', 'x-rally-tab': slotHeader,
            ...(clubHeader && { 'x-rally-club': clubHeader }) },
          body: JSON.stringify({ slug, event: publishingEvent }),
        })
        const data = await response.json()
        if (!response.ok) throw Error(data.error)
        if (!controller.signal.aborted) setUrlCheck({ slug, available: data.available })
      } catch {
        if (!controller.signal.aborted) setUrlCheck({ slug, error: 'Could not check the URL.' })
      }
    })()
    return () => controller.abort()
  }, [reviewing, live, validUrl, site.slug, publishingEvent, slotHeader, clubHeader, urlAttempt])
  const checkingUrl = !live && validUrl && urlStatus?.available !== true
  if (!live && validUrl && urlStatus?.available === false)
    checks.push({ field: 'slug', target: 'slug', group: 'Edit page', message: 'That URL is taken. Choose another slug.' })
  const changedFields = event && live ? [
    ...(['title', 'venue', 'description', 'rules', 'contact', 'category', 'capacity', 'deadline'] as const)
      .filter((key) => form[key] !== event[key]).map((key) => key === 'deadline' ? 'Registration deadline' : key[0].toUpperCase() + key.slice(1)),
    ...(JSON.stringify(site) !== JSON.stringify(event.site) ? ['Event page settings and content'] : []),
  ] : []
  function focusField(group: string, key: string) {
    if (key === 'slug') showUrl(true)
    move(group)
    setTimeout(() => {
      const target = document.querySelector('[data-publish-field="' + CSS.escape(key) + '"]')
      if (!target) return
      for (let parent = target.parentElement; parent; parent = parent.parentElement)
        if (parent instanceof HTMLDetailsElement) parent.open = true
      target.scrollIntoView({ block: 'center' })
      const input = target.querySelector<HTMLElement>('textarea:not(:disabled), input:not(:disabled), select:not(:disabled)')
        ?? target.querySelector<HTMLElement>('button')
      input?.focus({ preventScroll: true })
    }, 50)
  }
  async function submit(draft = false) {
    if (submitting.current) return
    const {
      title,
      category,
      art,
      venue,
      day,
      endDay,
      deadline,
      mode,
      start,
      end,
      capacity,
      minimum,
      maximum,
      description,
      rules,
      contact,
      revision,
    } = form
    const fail = (v: string) => {
      setError(v)
      window.scrollTo(0, 0)
    }
    if (changedElsewhere || liveConflict)
      return fail(
        'This draft changed elsewhere. Save your edits as a copy or open the latest version.',
      )
    const issues = draft ? publishingIssues({ ...form, site }, now, !!live, true) : checks
    if (issues.length) {
      if (draft) {
        focusField(issues[0].group, issues[0].target)
        return fail(issues[0].message)
      }
      show(true)
      setReviewing(true)
      window.scrollTo(0, 0)
      return
    }
    if (!draft && checkingUrl) return
    submitting.current = true
    if (canAutosave && !(await queue.flush())) {
      submitting.current = false
      return fail('Resolve the autosave problem before continuing.')
    }
    const ok = await send(
      draft ? 'draft' : event ? 'revise' : 'create',
      {
        event: event?.id,
        ...(canAutosave ? { draftId, draftVersion: queue.version } : {}),
        title,
        category,
        art,
        venue,
        day,
        endDay,
        deadline,
        mode,
        start,
        end,
        capacity,
        minimum,
        maximum,
        description,
        rules,
        contact,
        revision,
        site,
        draft,
        ...(live && { keepSchedule: true, keepDeadline }),
        ...(syncedResources && { keepResourcesAtContentRevision: originalForm.current.contentRevision }),
      },
      draft ? 'Draft saved' : live ? 'Published changes' : 'Event published',
    )
    submitting.current = false
    if (ok) {
      if (canAutosave) {
        try {
          removeDraft(actor.id, draftId, draftVersion.current)
        } catch {
          // The server save succeeded even if browser storage is unavailable.
        }
      }
      navigate('Club events')
    } else if (!draft && !live) {
      setUrlCheck(undefined)
      retryUrlCheck((attempt) => attempt + 1)
    }
  }
  function move(v: string) {
    pick(v)
    show(false)
    setReviewing(false)
    window.scrollTo(0, 0)
  }
  const [teamEntry, setTeamEntry] = useState(form.maximum > 1)
  const previousEvents = events.filter((item) => item.canManage && item.status !== 'Draft')
  const content: Record<string, () => ReactNode> = {
    Basics: () => (
      <>
        {!event && !!previousEvents.length && (
          <details className="sheet panel">
            <summary>Start from a previous event</summary>
            <label>Previous event
              <select value={sourceId} onChange={(change) => chooseSource(change.target.value)}>
                <option value="">Choose an event to duplicate</option>
                {previousEvents.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>
            <button className="btn secondary" disabled={!sourceId || busy} onClick={applyPreviousEvent}>Duplicate event</button>
            <small>Review the copied dates, contact, resources, and access before publishing.</small>
          </details>
        )}
        {!event && !!workspace?.templates.length && (
          <label>Club template
            <select value="" onChange={(selection) => {
              const template = workspace.templates.find((item) => String(item.id) === selection.target.value)
              if (!template) return
              if (!confirmReplacement('Replace draft fields with the selected template?')) return
              if (template.eventForm) {
                const base = makeEvent(now, actor.id, actor.club, workspace)
                const copy = duplicateEvent(base, template.eventForm, events.map((item) => item.site.slug))
                const next = {
                  ...copy, title: template.name.slice(0, 60), description: template.description, rules: template.rules,
                  site: { ...copy.site, tagline: template.tagline, logo: base.site.logo, accent: base.site.accent },
                }
                deadlineIsSuggested.current = false
                showMultiDay(next.endDay !== next.day)
                setTeamEntry(next.maximum > 1)
                changeForm(next, true)
              } else {
                patch({ description: template.description, rules: template.rules, site: { ...latestForm.current.site, tagline: template.tagline } })
              }
            }}>
              <option value="">Choose reusable event copy</option>
              {workspace.templates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        )}
        {!event && (
          <div className="box stack tight">
            <div className="row wraprow">
              <label>
                Sample event
                <select value={presetIndex} onChange={(e) => choosePreset(e.target.value)}>
                  <option value="">Choose a sample event</option>
                  {demoEvents.map((preset, index) => (
                    <option key={preset.title} value={index}>
                      {preset.title}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="btn secondary"
                type="button"
                disabled={busy || presetIndex === ''}
                onClick={applyPreset}
              >
                Fill form
              </button>
            </div>
            <small>
              Sample dates are set from the Rally calendar. Review the filled fields before saving
              or submitting.
            </small>
          </div>
        )}
        {entry('Event name *', 'title')}
        {item('Short summary *', 'tagline')}
        <div className="row wraprow" data-publish-field={editingUrl ? undefined : 'slug'}>
          <small>/events/{site.slug}</small>
          {!live && <button className="link" onClick={() => showUrl(!editingUrl)}>{editingUrl ? 'Hide URL editor' : 'Edit URL'}</button>}
        </div>
        {!live && editingUrl && item('URL slug *', 'slug')}
        <div className="pair">
          {item('Competition type', 'type')}
          {entry('Category', 'category', categories)}
        </div>
        {item('Tags (comma separated)', 'tags')}
        {entry('Mode', 'mode', modes, live)}
        {entry(
          ['Live online', 'Asynchronous'].includes(form.mode) ? 'Online platform *' : 'Venue *',
          'venue',
          'text',
          live,
        )}
      </>
    ),
    Appearance: () => (
      <>
        <p>
          Upload PNG, JPEG or WebP files up to 2 MB each. Use a wide 3:1 banner and a 2:1 thumbnail.
          Leave the left side of the banner clear for the title.
        </p>
        {item('Discovery thumbnail', 'thumbnail', 'image')}
        {item('Organization logo', 'logo', 'image')}
        {item('Accent', 'accent', ['Pine', 'Clay', 'Ink', 'Slate'])}
        <strong>Fallback artwork</strong>
        <div className="artSet">
          {['cosmos', 'build', 'sonic', 'court', 'orbit', 'light', 'ink'].map((a) => (
            <button
              key={a}
              aria-label={a}
              aria-pressed={form.art === a}
              onClick={() => patch({ art: a })}
            >
              <Art art={a} />
            </button>
          ))}
        </div>
      </>
    ),
    Overview: () => (
      <>
        {entry('About the event *', 'description', 'rich')}
        {entry('Rules *', 'rules', 'rich')}
      </>
    ),
    Registration: () => (
      <>
        <div className="pair">
          {item('Registration opens (IST)', 'opens', 'datetime-local')}
          {entry('Registration deadline (IST) *', 'deadline', 'datetime-local')}
        </div>
        <small>Leave the opening time blank to open when published.</small>
        {entry('Capacity in people', 'capacity')}
        <label>Participation
          <select value={teamEntry ? 'team' : 'solo'} disabled={live} onChange={(selection) => {
            const team = selection.target.value === 'team'
            setTeamEntry(team)
            if (!team) rememberTeamLimit({ minimum: form.minimum, maximum: form.maximum })
            patch(team ? { minimum: teamLimit.minimum, maximum: Math.max(2, teamLimit.maximum) } : { minimum: 1, maximum: 1 })
          }}>
            <option value="solo">Individual</option>
            <option value="team">Teams</option>
          </select>
        </label>
        {teamEntry && <div className="pair">
          {entry('Minimum team size', 'minimum', 'number', live)}
          {entry('Maximum team size', 'maximum', 'number', live)}
        </div>}
        {item('Eligibility *', 'eligibility', 'rich')}
        {item('Require organizer approval before registration', 'review')}
        {item('Visibility', 'visibility', ['Public', 'Private', 'Invite only'])}
        {site.visibility !== 'Public' && <>
          <p>Only selected students can access the event. Invitees receive an inbox notice.</p>
          {selectUsers('Student', 'audience')}
        </>}
        {repeat('questions', 'Registration question')}
      </>
    ),
    Rounds: () => (
      <>
        <div className="pair">
          {entry('Start date', 'day', 'date', live)}
          {entry('Start time (IST)', 'start', 'time', live)}
          {entry('End time (IST)', 'end', 'time', live)}
        </div>
        {!live && <label className="check">
          <input type="checkbox" checked={multiDay} onChange={(change) => {
            showMultiDay(change.target.checked)
            if (!change.target.checked) patch({ endDay: form.day })
          }} />
          Ends on a different date
        </label>}
        {(multiDay || form.endDay !== form.day) && entry('End date', 'endDay', 'date', live)}
        <details className="sheet panel">
          <summary>Session name, instructions, and additional rounds</summary>
          {item('Main round name', 'mainLabel')}
          {item('Round instructions', 'instructions', 'rich')}
          {!live && repeat('stages', 'Shortlisted round')}
        </details>
        {live ? (
          <p>
            Use Run event to shortlist participants, add a round or reschedule a published session.
          </p>
        ) : null}
      </>
    ),
    Submissions: () => (
      <>
        {item('Collect projects', 'submissions')}
        {site.submissions && (
          <>
            <p>
              Each eligible team or individual can submit one project per confirmed round during
              this window.
            </p>
            <div className="pair">
              {item('Opens (IST)', 'submitFrom', 'datetime-local')}
              {item('Submission deadline (IST)', 'submitBy', 'datetime-local')}
            </div>
            {item('Instructions', 'brief', 'rich')}
            {item('Require repository URL', 'requireRepo')}
            {item('Require video URL', 'requireVideo')}
            {item('Require file attachment (PDF, PPT or PPTX)', 'requireFile')}
          </>
        )}
      </>
    ),
    Prizes: () => (
      <>
        <p>
          Add each prize in display order, such as First place, Second place, and Third place. Rally
          adds the cash amounts to calculate the prize pool.
        </p>
        {repeat('awards', 'Prize')}
        {item('Issue participation certificates', 'certificates', [
          'Off',
          'Verified arrival',
          'Submitted project',
        ])}
        <small>
          Verified arrivals qualify after the session ends. Project submissions qualify at the
          submission deadline.
        </small>
      </>
    ),
    'People & partners': () => (
      <>
        {repeat('experts', 'Mentor or guest profile')}
        {repeat('sponsors', 'Sponsor or partner')}
      </>
    ),
    'Resources & FAQs': () => (
      <>
        {item('Resource instructions', 'resourceGuide', 'rich')}
        <p>
          Select the words you want to link, click Link, and replace https:// with the full URL.
        </p>
        {repeat('resources', 'Resource')}
        {repeat('faqs', 'FAQ')}
      </>
    ),
    Contact: () => (
      <>
        {item('Contact person', 'contactName')}
        {item('Phone', 'phone')}
        {item('Community link', 'community', 'url')}
      </>
    ),
    'Access & tabs': () => (
      <>
        <h3>Optional tabs</h3>
        {item('Participants · counts and public teams', 'participants')}
        {item('Updates · published announcements', 'updates')}
        {item('Participant discussion and moderation', 'discussion')}
        {item('Project gallery · approved entries after release', 'gallery')}
        <p>
          Resources get a tab when added. FAQs appear in Overview. Eligible participants can see
          their submissions.
        </p>
      </>
    ),
  }
  content['Edit page'] = () => (
    <>
      {content.Basics()}
      {item('Event banner', 'banner', 'image')}
      {site.banner && item('Banner alternative text', 'alt')}
      {content.Overview()}
      {entry('Public contact email *', 'contact', 'email')}
      {live && <p>Location and session times are managed from Run event.</p>}
    </>
  )
  content['Schedule & registration'] = () => <>{content.Rounds()}{content.Registration()}</>
  content['More page details'] = () => (
    <>
      {content.Appearance()}
      {item('Overview image', 'aboutImage', 'image')}
      {site.aboutImage && item('Overview image alternative text', 'aboutAlt')}
      {repeat('themes', 'Challenge')}
      {content.Contact()}
    </>
  )
  return (
    <section className="studio">
      <div className="row apart wraprow">
        <button className="link" onClick={() => navigate('Club events')}>
          <ArrowLeft />
          Club events
        </button>
        <span className="eyebrow">{actor.club} / IST</span>
      </div>
      <div className="studioHead">
        <h2>{form.title || 'New event'}</h2>
        <div className="row wraprow">
          {(event || form !== originalForm.current || restored) && (
            <DeleteEvent
              key={event?.status}
              event={{ ...form, status: event?.status ?? 'Draft' }}
              draftId={draftId}
              updatedAt={draftVersion.current}
              version={queue.version}
              disabled={saving || saveError || !!changedElsewhere || copying}
              onDeleted={() => navigate('Club events')}
            />
          )}
          <button
            className="btn secondary"
            onClick={() => {
              show(!preview)
              setReviewing(false)
              window.scrollTo(0, 0)
            }}
          >
            <Eye />
            {preview ? 'Exit preview' : 'Preview'}
          </button>
          {edit && (
            <>
              {!live && (
                <button className="btn secondary" disabled={busy} onClick={() => submit(true)}>
                  Save draft
                </button>
              )}
              {!reviewing && <button className="btn" disabled={busy} onClick={() => {
                setError('')
                setUrlCheck(undefined)
                show(true)
                setReviewing(true)
                window.scrollTo(0, 0)
              }}>
                {live ? 'Review changes' : 'Review and publish'} <ArrowRight />
              </button>}
            </>
          )}
        </div>
      </div>
      {canAutosave &&
        (saveError || changedElsewhere ? (
          <div className="notice warn stack" role="alert">
            <p>
              {changedElsewhere
                ? 'This draft changed in another tab. Your editor still shows your version.'
                : autosave}
            </p>
            <div className="row wraprow">
              {!changedElsewhere && (
                <button className="link" onClick={() => void queue.flush()}>
                  Retry saving
                </button>
              )}
              <button className="btn secondary" disabled={copying || !workspace?.canCreate} onClick={saveCopy}>
                Save my version as a copy
              </button>
              <button
                className="link"
                disabled={copying}
                onClick={() => {
                  if (
                    queue.dirty &&
                    !window.confirm('Discard your unsynced edits and open the latest version?')
                  )
                    return
                  try {
                    removeDraft(actor.id, draftId, draftVersion.current)
                  } catch {}
                  reopen()
                }}
              >
                Open latest version
              </button>
            </div>
          </div>
        ) : (
          autosave && <small role="status">{autosave}</small>
        ))}
      {liveConflict && <div role="alert" className="notice warn stack">
        <p>The published event changed while you were editing. Your edits are still in this editor.</p>
        <button className="link" onClick={() => {
          if (editedForm === originalForm.current || window.confirm('Discard your unsaved edits and open the latest version?')) reopen()
        }}>Open latest version</button>
      </div>}
      {error && (
        <div role="alert" className="notice warn">
          {error}
        </div>
      )}
      {preview ? (
        <>
          {reviewing && <section className="sheet panel stack" aria-label="Publication review">
            <h3>Publication review</h3>
            {checks.length ? (
              <>
                <strong>Required before publication</strong>
                <ul>{checks.map((issue) => <li key={issue.target}>
                  <button className="link" onClick={() => focusField(issue.group, issue.target)}>{issue.message}</button>
                </li>)}</ul>
              </>
            ) : !checkingUrl && <p>The required fields are ready. Review the student preview below.</p>}
            {checkingUrl && urlStatus?.error && <p role="alert">{urlStatus.error} <button className="link" onClick={() => retryUrlCheck((attempt) => attempt + 1)}>Retry URL check</button></p>}
            {checkingUrl && !urlStatus?.error && urlStatus?.available !== false && <p role="status">Checking URL availability…</p>}
            {!site.banner && <p>Optional · <button className="link" onClick={() => focusField('Edit page', 'banner')}>Add a banner</button></p>}
            {live && !!changedFields.length && <p>Changes to publish · {changedFields.join(', ')}</p>}
            {!live && <p>{site.visibility} event · {form.maximum > 1 ? 'Team entry' : 'Individual entry'} · {form.capacity} places</p>}
            <button className="btn" disabled={busy || !!checks.length || checkingUrl || !!changedElsewhere || liveConflict} onClick={() => void submit()}>
              {live ? 'Publish changes' : 'Publish event'}
            </button>
          </section>}
          <Microsite event={example} preview editPanels={edit && !reviewing ? {
            cover: <>{entry('Event name *', 'title')}{item('Event banner', 'banner', 'image')}
              {site.banner && item('Banner alternative text', 'alt')}</>,
            overview: <>{item('Short summary *', 'tagline')}{entry('About the event *', 'description', 'rich')}</>,
            rules: entry('Rules *', 'rules', 'rich'),
          } : undefined} />
        </>
      ) : (
        <div className="studioGrid">
          <div className="side">
            {[...operations, ...(edit ? [...essentials, ...(optional.includes(section) ? [section] : [])] : [])].map((name) => (
              <button key={name} onClick={() => move(name)} aria-pressed={section === name}>
                {name}
                <ChevronRight />
              </button>
            ))}
            {edit && <label className="studioAddSection">Add section
              <select value="" onChange={(selection) => { if (selection.target.value) move(selection.target.value) }}>
                <option value="">Choose optional settings</option>
                {optional.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>}
          </div>
          <div className="workspace stack">
            <h2>{section}</h2>
            {event?.reason && <p className="notice warn">{event.reason}</p>}
            {content[section] ? (
              content[section]()
            ) : (
              event && <Operations event={event} page={section} move={move} />
            )}
          </div>
        </div>
      )}
    </section>
  )
}

function Operations({
  event: e,
  page,
  move,
}: {
  event: Event
  page: string
  move: (s: string) => void
}) {
  const { actor, send, roster, teams, busy, now, workspace } = useApp(),
    people = roster.filter((r) => r.event === e.id)
  const [confirm, ask] = useState(false)
  const [copiedLinks, setCopiedLinks] = useState(false)
  if (page === 'Run event') return <ClubDetail event={e} />
  if (page === 'Resources') return <ResourceEditor event={e} />
  if (page === 'Announcements') return <UrgentAnnouncements event={e} />
  if (page === 'Event access') return <EventAssignments event={e} />
  if (page === 'Moderation') return <Discussion e={e} moderate />
  if (page === 'Participants') {
    const rows = people.map((r) => [
      r.name,
      r.duty,
      teams.find((t) => t.id === r.team)?.name || '',
      r.places.map((p) => p.status).join(' / '),
    ])
    const csv = [['Name', 'Role', 'Team', 'Round status'], ...rows]
      .map((row) =>
        row.map((v) => '"' + v.replace(/^[=+@\-]/, "'$&").replaceAll('"', '""') + '"').join(','),
      )
      .join('\r\n')
    return (
      <>
        <a
          download={e.site.slug + '-participants.csv'}
          className="link"
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}
        >
          <Download />
          Export roster CSV
        </a>
        {rows.map((r, i) => (
          <div className="box" key={i}>
            <b>{r[0]}</b>
            <p>{r.slice(1).filter(Boolean).join(' · ')}</p>
          </div>
        ))}
        {!rows.length && <p>No registrations yet.</p>}
        <h3>Applications</h3>
        {!e.applications.length && <p>No applications yet.</p>}
        {e.applications.map((a) => (
          <div className="box stack" key={a.student}>
            <div className="row apart">
              <strong>{a.name}</strong>
              <Badge text={a.state} />
            </div>
            {a.answers.map((ans, i) => (
              <div key={i}>
                <b>{e.site.questions[i]?.name}</b>
                {ans && e.site.questions[i]?.kind === 'PDF' ? (
                  <FileLink data={ans} />
                ) : (
                  <p>{ans || 'No answer'}</p>
                )}
              </div>
            ))}
            {a.state === 'Pending' &&
              (a.student === actor.id ? (
                <p>Another organizer must decide on your application.</p>
              ) : (
                <div className="row">
                  {[true, false].map((approve) => (
                    <button
                      key={String(approve)}
                      className={'btn ' + (approve ? '' : 'secondary')}
                      disabled={busy}
                      onClick={() =>
                        send('decide', { event: e.id, student: a.student, approve }, 'Decision sent')
                      }
                    >
                      {approve ? 'Approve' : 'Decline'}
                    </button>
                  ))}
                </div>
              ))}
          </div>
        ))}
      </>
    )
  }
  if (page === 'Entries') {
    const fileTypeLabel = (file?: string) =>
      !file
        ? ''
        : file.endsWith('.pptx') || file.startsWith('data:application/vnd.openxmlformats-officedocument.presentationml')
          ? 'PPTX'
          : file.endsWith('.ppt') || file.startsWith('data:application/vnd.ms-powerpoint')
            ? 'PPT'
            : 'PDF'
    const submissionRows = e.projects.map((p) => {
      const submitter = people.find((row) => row.student === p.student)
      const teamName = p.teamName || (submitter?.team ? teams.find((t) => t.id === submitter.team)?.name || '' : '')
      const roundLabel = e.rounds.find((x) => x.id === p.round)?.label || ''
      return [
        roundLabel,
        teamName,
        p.submitterName || submitter?.name || '',
        p.title,
        p.summary,
        p.repo,
        p.video,
        p.fileName || (p.file ? 'submission.' + fileTypeLabel(p.file).toLowerCase() : ''),
        fileTypeLabel(p.file),
        p.created || '',
        p.approved ? 'Approved for gallery' : 'Private',
      ]
    })
    const submissionsCsv = [
      [
        'Round',
        'Team',
        'Submitter',
        'Title',
        'Summary',
        'Repository URL',
        'Demo video URL',
        'Attachment name',
        'Attachment type',
        'Submitted at',
        'Gallery status',
      ],
      ...submissionRows,
    ]
      .map((row) =>
        row
          .map((v) => '"' + String(v ?? '').replace(/^[=+@\-]/, "'$&").replaceAll('"', '""') + '"')
          .join(','),
      )
      .join('\r\n')
    const shareText = submissionRows
      .map(([roundLabel, teamName, submitter, title, , repo, video, fileName]) =>
        [
          `${title}${teamName ? ' (' + teamName + ')' : submitter ? ' (' + submitter + ')' : ''}${roundLabel ? ' · ' + roundLabel : ''}`,
          repo && 'Repo: ' + repo,
          video && 'Video: ' + video,
          fileName && 'Attachment: ' + fileName + ' (download from Entries)',
        ]
          .filter(Boolean)
          .join('\n'),
      )
      .join('\n\n')
    return (
      <>
        {!e.projects.length && (
          <p>{e.site.submissions ? 'No projects submitted yet.' : 'Submissions are disabled.'}</p>
        )}
        {!!e.projects.length && (
          <div className="row wraprow">
            <a
              download={e.site.slug + '-submissions.csv'}
              className="link"
              href={'data:text/csv;charset=utf-8,' + encodeURIComponent(submissionsCsv)}
            >
              <Download />
              Export submissions CSV
            </a>
            <button
              className="link"
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareText)
                  setCopiedLinks(true)
                  setTimeout(() => setCopiedLinks(false), 2400)
                } catch {
                  window.prompt('Copy submission links', shareText)
                }
              }}
            >
              {copiedLinks ? 'Links copied' : 'Copy all submission links'}
            </button>
          </div>
        )}
        {e.projects.map((p) => {
          const submitter = people.find((row) => row.student === p.student)
          const teamName = p.teamName || (submitter?.team ? teams.find((t) => t.id === submitter.team)?.name : '')
          const ownEntry =
            p.student === actor.id ||
            (submitter?.team && people.some((row) => row.student === actor.id && row.team === submitter.team))
          return (
            <div key={p.id} className="box stack">
              <small>
                {[e.rounds.find((x) => x.id === p.round)?.label, teamName, p.submitterName || submitter?.name, p.created && instant(p.created) + ' IST']
                  .filter(Boolean)
                  .join(' · ')}
              </small>
              <ProjectBody p={p} />
              {e.site.gallery && !e.released && !e.galleryReleased &&
                (ownEntry ? (
                  <p>Another organizer must review your entry for the gallery.</p>
                ) : (
                  <button
                    className="btn secondary"
                    onClick={() =>
                      send(
                        'curate',
                        { event: e.id, project: p.id, revision: p.revision, approve: !p.approved },
                        'Gallery updated',
                      )
                    }
                  >
                    {p.approved ? 'Remove from gallery' : 'Approve gallery summary'}
                  </button>
                ))}
            </div>
          )
        })}
        {e.galleryReleased && <p>Gallery published {instant(e.galleryReleased)}</p>}
        {e.site.gallery && !e.galleryReleased && !e.released && !!e.projects.length && (
          <>
            <p>
              Publish only approved titles and summaries. Publication locks the gallery and event
              page.
            </p>
            <button
              className="btn"
              disabled={busy || now < e.site.submitBy || !e.projects.some((p) => p.approved)}
              onClick={() =>
                confirm ? send('publishGallery', { event: e.id }, 'Gallery published') : ask(true)
              }
            >
              {confirm ? 'Confirm publication' : 'Publish gallery'}
            </button>
            <small>
              Available after {instant(e.site.submitBy)} IST with at least one approved summary.
            </small>
          </>
        )}
      </>
    )
  }
  return (
    <>
      <div className="row apart wraprow">
        <Badge text={e.status} />
        {e.status === 'Live' && (
          <a className="link" href={'/events/' + e.site.slug + (workspace ? '?club=' + workspace.id : '')} target="_blank" rel="noreferrer">
            Open event page
            <ExternalLink />
          </a>
        )}
      </div>
      <div className="metrics">
        {[
          ['Participants', e.participants],
          ['Applications', e.applications.filter((x) => x.state === 'Pending').length],
          ['Submissions', e.projects.length],
          [
            'Checked in',
            people.filter((x) => x.places.some((p) => p.scan && !p.scan.revoked)).length,
          ],
        ].map(([k, n]) => (
          <div key={k}>
            <small>{k}</small>
            <h2>{n}</h2>
          </div>
        ))}
      </div>
      {e.status === 'Draft' && (
        <button className="btn" onClick={() => move('Edit page')}>
          Continue editing <ChevronRight />
        </button>
      )}
      {e.status === 'Live' && <Introduction key={e.revision} event={e} />}
      {workspace?.role === 'Lead' && ['Live', 'Ended', 'Archived', 'Cancelled'].includes(e.status) && (
        <SaveClubTemplate event={e} club={workspace.id} />
      )}
      {e.rounds.map((r) => (
        <div className="box" key={r.id}>
          <strong>{r.label}</strong>
          <p>
            {range(r)} · {r.venue}
          </p>
        </div>
      ))}
      <details className="box">
        <summary>Activity log</summary>
        {e.audit.map((a, i) => (
          <p key={i}>
            {stamp(a.created)} · {a.detail}
          </p>
        ))}
      </details>
      {['Live', 'Ended'].includes(e.status) && e.rounds.every((r) => r.closed || r.ends <= now) && (
        <button className="link" onClick={() => send('archive', { event: e.id }, 'Archived')}>
          Archive event
        </button>
      )}
    </>
  )
}
function ResourceEditor({ event }: { event: Event }) {
  return <section className="stack">
    <p>Pinned links and PDFs appear on the event overview and Resources tab.</p>
    {event.site.resources.map((resource, index) => (
      <details className="box" key={index}>
        <summary>{resource.name}{resource.pinned ? ' · Pinned' : ''}</summary>
        <ResourceForm key={event.revision} event={event} index={index} resource={resource} />
      </details>
    ))}
    <details className="box"><summary>Add resource</summary><ResourceForm key={event.revision} event={event} /></details>
  </section>
}

function ResourceForm({ event, index, resource }: { event: Event; index?: number; resource?: Site['resources'][number] }) {
  const { send, busy } = useApp()
  const [file, setFile] = useState(resource?.file ?? '')
  const payload = { event: event.id, revision: event.revision, index }
  return <form className="stack" onSubmit={async (submit) => {
    submit.preventDefault()
    const values = new FormData(submit.currentTarget)
    await send('saveResource', { ...payload, resource: {
      name: values.get('name'), link: values.get('link'), file, pinned: values.has('pinned'),
    } })
  }}>
    <label>Resource name<input name="name" required maxLength={180} defaultValue={resource?.name} /></label>
    <label>Resource link<input name="link" type="url" maxLength={1600} defaultValue={resource?.link} /></label>
    <Upload label="PDF attachment" value={file} onChange={setFile} file />
    <label className="check"><input name="pinned" type="checkbox" defaultChecked={resource?.pinned} /> Pin on the event overview</label>
    <div className="row wraprow">
      <button className="btn" disabled={busy}>Save resource</button>
      {resource && <button type="button" className="link" disabled={busy} onClick={() => {
        if (window.confirm('Remove this event resource?')) void send('saveResource', { ...payload, resource: null })
      }}>Remove resource</button>}
    </div>
  </form>
}

function TemplateContents({ content }: { content: Record<string, unknown> }) {
  const label = (key: string) => (key.charAt(0).toUpperCase() + key.slice(1)).replace(/([A-Z])/g, ' $1').trim()
  return <dl className="stack tight">
    {Object.entries(content).filter(([, value]) => value != null && value !== '' &&
      (!Array.isArray(value) || value.length)).map(([key, value]) => (
        <div key={key}>
          <dt><strong>{label(key)}</strong></dt>
          <dd style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>
            {Array.isArray(value) ? (
              <ol>{value.map((item, index) => <li key={index}><TemplateContents content={item} /></li>)}</ol>
            ) : typeof value === 'object' ? <TemplateContents content={value as Record<string, unknown>} />
              : typeof value === 'boolean' ? value ? 'Enabled' : 'Disabled' : String(value)}
          </dd>
        </div>
      ))}
  </dl>
}

function SaveClubTemplate({ event, club }: { event: Event; club: number }) {
  const { send, requestHeaders, busy } = useApp()
  const [preview, setPreview] = useState<{ token: string; content: Record<string, unknown> }>()
  const [confirmed, confirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const restricted = event.site.visibility !== 'Public'
  return <details className="sheet panel">
    <summary>Save as club template</summary>
    <form className="stack" onSubmit={async (submit) => {
      submit.preventDefault()
      const form = submit.currentTarget
      setError('')
      if (restricted && !preview) {
        setLoading(true)
        try {
          const response = await fetch('/api/clubs/' + club + '/template-preview', {
            method: 'POST', headers: { ...requestHeaders, 'Content-Type': 'application/json' },
            body: JSON.stringify({ event: event.id }),
          })
          const data = await response.json()
          if (!response.ok) throw Error(data.error || 'Could not preview the template.')
          setPreview(data)
        } catch (error) {
          setError(error instanceof Error ? error.message : 'Could not preview the template.')
        } finally {
          setLoading(false)
        }
        return
      }
      if (restricted && !confirmed) return
      const saved = await send('clubTemplate', {
        club, fromEvent: event.id, ...fields(form), reviewToken: preview?.token,
      }, 'Club template saved.')
      if (saved) form.reset()
      setPreview(undefined)
      confirm(false)
    }}>
      <label>Template name<input name="name" defaultValue={event.title} required maxLength={100} /></label>
      {restricted ? <p>Sharing a template makes the content below available to all organizers in this club, including those without access to this event.</p>
        : <small>The template uses club branding and starts with a fresh roster.</small>}
      {restricted && preview && <>
        <section className="notice stack" aria-label="Template sharing preview">
          <h3>Content shared with organizers</h3>
          <TemplateContents content={preview.content} />
        </section>
        <label className="check"><input type="checkbox" checked={confirmed} onChange={(change) => confirm(change.target.checked)} />
          I reviewed this content and approve sharing it with the club.</label>
      </>}
      {error && <p role="alert">{error}</p>}
      <button className="btn secondary" disabled={busy || loading || (restricted && !!preview && !confirmed)}>
        {loading ? 'Preparing preview…' : restricted ? preview ? 'Share template with club' : 'Review template content' : 'Save template'}
      </button>
    </form>
  </details>
}

function Introduction({ event }: { event: Event }) {
  const { send, busy, navigate } = useApp()
  const [description, setDescription] = useState(event.description)
  const [tagline, setTagline] = useState(event.site.tagline)
  return (
    <details className="box">
      <summary>Edit public introduction</summary>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const saved = await send(
            'editContent',
            { event: event.id, revision: event.revision, description, tagline },
            'Introduction published',
          )
          if (saved) navigate('Club events')
        }}
      >
        {field('Tagline', tagline, setTagline)}
        <RichField
          label="About the event"
          value={description}
          change={setDescription}
          maxLength={null}
        />
        <button className="btn" disabled={busy || !description.trim() || !tagline.trim()}>
          Publish introduction
        </button>
      </form>
    </details>
  )
}
