import { useState, useRef, type ReactNode } from 'react'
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
import { useApp, instant, stamp, range, categories, type Event, type Site } from './model'
import { initial, slugify, schema } from '../shared/site'
import { Microsite, Upload, FileLink, ProjectBody, Discussion } from './Microsite'
import { ClubDetail } from './Staff'
import { Badge } from './Workflow'
import Art from './Art'
const modes = ['In person', 'Live online', 'Asynchronous', 'Hybrid']
const sections = [
  'Basics',
  'Appearance',
  'Overview',
  'Registration',
  'Rounds',
  'Submissions',
  'Judging',
  'Prizes',
  'People & partners',
  'Resources & FAQs',
  'Contact',
  'Access & tabs',
]
const seedRows = {
  themes: { name: '', detail: '', link: '' },
  awards: { name: '', amount: 0, currency: 'INR', detail: '' },
  criteria: { name: '', weight: 100, detail: '' },
  experts: { name: '', detail: '', link: '', image: '' },
  sponsors: { name: '', detail: '', link: '', image: '' },
  resources: { name: '', link: '', file: '' },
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
}: {
  label: string
  value: string
  change: (x: string) => void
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
        maxLength={9000}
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
  if (kind === 'rich') return <RichField label={label} value={String(v)} change={set} />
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
function makeEvent(now: string, owner: string, club: string): Event {
  const day = new Date(Date.parse(now.slice(0, 10) + 'T00:00Z') + 7 * 86400000)
    .toISOString()
    .slice(0, 10)
  return {
    id: 0,
    owner,
    club,
    day,
    endDay: day,
    start: '10:00',
    end: '17:00',
    title: '',
    description: '',
    contact: '',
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
    site: initial(''),
    rounds: [],
    projects: [],
    directory: [],
    posts: [],
    results: [],
    gallery: [],
    applications: [],
    audit: [],
    revision: 1,
    status: 'Draft',
    deadline: day + 'T09:00',
  }
}
export function Studio({ event }: { event?: Event }) {
  const { actor, accounts, send, busy, navigate, now } = useApp()
  const live = event?.status === 'Live',
    edit = !event || (live && !event.released) || ['Changes', 'Draft'].includes(event.status)
  const operations = event
    ? [
        'Dashboard',
        ...(['Live', 'Ended'].includes(event.status)
          ? [
              'Participants',
              'Run event',
              'Entries & results',
              ...(event.site.discussion ? ['Moderation'] : []),
            ]
          : []),
      ]
    : []
  const [section, pick] = useState(event ? 'Dashboard' : 'Basics'),
    [preview, show] = useState(false),
    [error, setError] = useState('')
  const [form, update] = useState<Event>(() =>
    event
      ? {
          ...event,
          endDay: event.endDay || event.day,
          deadline: event.deadline || event.rounds[0].ends,
        }
      : makeEvent(now, actor.id, actor.club),
  )
  const site = form.site
  const [custom, changeSlug] = useState(!!event)
  function patch(change: Partial<Event>) {
    update((f) => ({ ...f, ...change }))
    setError('')
  }
  function config(key: string, v: unknown) {
    update((f) => ({ ...f, site: { ...f.site, [key]: v } }))
    setError('')
  }
  function entry(label: string, key: keyof Event, kind: string | string[] = 'text', lock = false) {
    return field(
      label,
      form[key] as Value,
      (v) => {
        const next: Partial<Event> = { [key]: v }
        if (key === 'title' && !custom) next.site = { ...site, slug: slugify(v) }
        if (key === 'day' && form.day === form.endDay) {
          next.endDay = v
          if (form.deadline.startsWith(form.day)) next.deadline = v + form.deadline.slice(10)
        }
        patch(next)
      },
      kind,
      lock,
    )
  }
  function item(label: string, key: keyof Site, kind: string | string[] = 'text', lock = false) {
    return field(
      label,
      site[key] as Value,
      (x) => {
        if (key === 'slug') changeSlug(true)
        config(key, x)
      },
      kind,
      lock,
    )
  }
  function selectUsers(role: string, key: 'audience' | 'judges') {
    return (
      <div className="pair">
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
      <div className="repeat stack">
        <h3>{label}</h3>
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
            {Object.keys(r).map((k) =>
              k === 'options' && r.kind !== 'Choice' ? null : (
                <div key={k}>
                  {field(
                    labels[k],
                    r[k],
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
          event: form.id,
          hits: [],
          primaryRound: i === 0 ? 1 : 0,
          published: i === 0 ? 1 : 0,
        })),
  }
  async function submit(draft = false) {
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
    if (!title.trim() || title.length > 60)
      return fail('Basics · Enter a title of 1–60 characters.')
    if (!day || !endDay || !start || !end || ends <= starts || !deadline || deadline > ends)
      return fail('Registration · Check your dates, session times and registration deadline.')
    if (
      !draft &&
      (!site.tagline ||
        !description.trim() ||
        !rules.trim() ||
        !site.eligibility.trim() ||
        !venue.trim() ||
        !contact.includes('@'))
    )
      return fail(
        'Complete the tagline, venue or meeting link, description, rules, eligibility and contact email.',
      )
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(site.slug))
      return fail('Basics · Use lowercase letters, numbers and single hyphens in the URL.')
    const checked = schema.safeParse(site)
    if (!checked.success)
      return fail(
        checked.error.issues[0].path.join(' / ') + ' · ' + checked.error.issues[0].message,
      )
    const ok = await send(
      draft ? 'draft' : event ? 'revise' : 'create',
      {
        event: event?.id,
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
      },
      draft ? 'Draft saved' : live ? 'Published changes' : 'Sent for publication review',
    )
    if (ok) navigate('Club events')
  }
  function move(v: string) {
    pick(v)
    show(false)
    window.scrollTo(0, 0)
  }
  const next = sections[sections.indexOf(section) + 1]
  const content: Record<string, () => ReactNode> = {
    Basics: () => (
      <>
        {entry('Event name *', 'title')}
        {item('Tagline *', 'tagline')}
        {item('URL slug *', 'slug', 'text', live)}
        <small>/events/{site.slug}</small>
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
        {item('Event banner', 'banner', 'image')}
        {item('Banner alternative text', 'alt')}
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
        {item('Overview image', 'aboutImage', 'image')}
        {site.aboutImage && item('Overview image alternative text', 'aboutAlt')}
        {entry('Rules *', 'rules', 'rich')}
        {repeat('themes', 'Challenge')}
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
        <div className="pair">
          {entry('Minimum team size', 'minimum', 'number', live)}
          {entry('Maximum team size', 'maximum', 'number', live)}
        </div>
        <small>Use 1 for both limits for individual entry. Teams can have up to 8 members.</small>
        {item('Eligibility *', 'eligibility', 'rich')}
        {item('Require organizer approval before registration', 'review')}
        {repeat('questions', 'Registration question')}
      </>
    ),
    Rounds: () => (
      <>
        {item('Main round name', 'mainLabel')}
        <div className="pair">
          {entry('Start date', 'day', 'date', live)}
          {entry('Start time (IST)', 'start', 'time', live)}
          {entry('End date', 'endDay', 'date', live)}
          {entry('End time (IST)', 'end', 'time', live)}
        </div>
        {item('Round instructions', 'instructions', 'rich')}
        {live ? (
          <p>
            Use Run event to shortlist participants, add a round or reschedule a published session.
          </p>
        ) : (
          repeat('stages', 'Shortlisted round')
        )}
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
            {item('Require PDF attachment', 'requireFile')}
          </>
        )}
      </>
    ),
    Judging: () => (
      <>
        <p>
          Assign judges to all submitted projects in this event. Scores use the average of the
          judges’ weighted totals.
        </p>
        {selectUsers('Judge', 'judges')}
        <strong>Total weight · {site.criteria.reduce((v, c) => v + c.weight, 0)} / 100</strong>
        {repeat('criteria', 'Criterion')}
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
        {repeat('experts', 'Judge or mentor profile')}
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
        {entry('Organizer email *', 'contact', 'email')}
        {item('Phone', 'phone')}
        {item('Community link', 'community', 'url')}
      </>
    ),
    'Access & tabs': () => (
      <>
        {item('Visibility', 'visibility', ['Public', 'Private', 'Invite only'])}
        {site.visibility !== 'Public' && (
          <>
            <p>
              Only selected students can access the event. Private events stay out of discovery.
              Invitees receive an inbox notice.
            </p>
            {selectUsers('Student', 'audience')}
          </>
        )}
        <h3>Event staff</h3>
        <p>
          Editors update the public introduction. Coordinators manage entries, rounds and messages.
          Mentors answer discussion questions. Assign judges under Judging.
        </p>
        {accounts
          .filter((a) => a.role === 'Staff')
          .map((a) => (
            <label key={a.id}>
              {a.name}
              <select
                value={site.staff[a.id] || ''}
                onChange={(ev) => {
                  const staff = { ...site.staff }
                  if (ev.target.value) staff[a.id] = ev.target.value as Site['staff'][string]
                  else delete staff[a.id]
                  config('staff', staff)
                }}
              >
                <option value="">No access</option>
                <option>Editor</option>
                <option>Coordinator</option>
                <option>Mentor</option>
              </select>
            </label>
          ))}
        <h3>Optional tabs</h3>
        {item('Participants · counts and public teams', 'participants')}
        {item('Updates · published announcements', 'updates')}
        {item('Staff discussion and moderation', 'discussion')}
        {item('Project gallery · approved entries after release', 'gallery')}
        {item('Leaderboard · scores after release', 'leaderboard')}
        <p>
          Resources get a tab when added. FAQs appear in Overview. Submission and result tabs depend
          on eligibility and release.
        </p>
      </>
    ),
  }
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
          <button
            className="btn secondary"
            onClick={() => {
              show(!preview)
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
              <button className="btn" disabled={busy} onClick={() => submit()}>
                {live ? 'Publish changes' : 'Submit for review'} <ArrowRight />
              </button>
            </>
          )}
        </div>
      </div>
      {error && (
        <div role="alert" className="notice warn">
          {error}
        </div>
      )}
      {preview ? (
        <Microsite event={example} preview />
      ) : (
        <div className="studioGrid">
          <div className="side">
            {[...operations, ...(edit ? sections : [])].map((name) => (
              <button key={name} onClick={() => move(name)} aria-pressed={section === name}>
                {name}
                <ChevronRight />
              </button>
            ))}
          </div>
          <div className="workspace stack">
            <h2>{section}</h2>
            {event?.reason && <p className="notice warn">{event.reason}</p>}
            {content[section] ? (
              <>
                {content[section]()}
                <div className="row apart divider">
                  <small>
                    {sections.indexOf(section) + 1} / {sections.length}
                  </small>
                  <button
                    className="btn secondary"
                    onClick={() => (next ? move(next) : show(true))}
                  >
                    {next || 'Preview'}
                    <ArrowRight />
                  </button>
                </div>
              </>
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
  const { send, roster, teams, busy, now } = useApp(),
    people = roster.filter((r) => r.event === e.id)
  const [confirm, ask] = useState(false)
  if (page === 'Run event') return <ClubDetail event={e} />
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
            {a.state === 'Pending' && (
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
            )}
          </div>
        ))}
      </>
    )
  }
  if (page === 'Entries & results')
    return (
      <>
        {!e.projects.length && (
          <p>{e.site.submissions ? 'No projects submitted yet.' : 'Submissions are disabled.'}</p>
        )}
        {e.projects.map((p) => (
          <div key={p.id} className="box stack">
            <small>
              {e.rounds.find((x) => x.id === p.round)?.label} ·{' '}
              {people.find((x) => x.student === p.student)?.name}
            </small>
            <ProjectBody p={p} />
            <strong>
              {p.reviews}/{e.site.judges.length} reviews ·{' '}
              {p.score == null ? 'Unscored' : p.score + '/100'}
            </strong>
            {e.site.gallery && !e.released && (
              <button
                className="btn secondary"
                onClick={() =>
                  send(
                    'curate',
                    { event: e.id, project: p.id, approve: !p.approved },
                    'Gallery updated',
                  )
                }
              >
                {p.approved ? 'Remove from gallery' : 'Approve gallery summary'}
              </button>
            )}
          </div>
        ))}
        {e.released ? (
          <p>Released {instant(e.released)}</p>
        ) : (
          !!e.projects.length && (
            <>
              <p>
                Release publishes rankings by round and approved gallery summaries. Scores will
                lock.
              </p>
              <button
                className="btn"
                disabled={busy || now < e.site.submitBy}
                onClick={() =>
                  confirm ? send('release', { event: e.id }, 'Results published') : ask(true)
                }
              >
                {confirm ? 'Confirm release' : 'Publish results'}
              </button>
              <small>
                Available after {instant(e.site.submitBy)} IST and all assigned reviews.
              </small>
            </>
          )
        )}
      </>
    )
  return (
    <>
      <div className="row apart wraprow">
        <Badge text={e.status} />
        {e.status === 'Live' && (
          <a className="link" href={'/events/' + e.site.slug} target="_blank" rel="noreferrer">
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
        <button className="btn" onClick={() => move('Basics')}>
          Continue editing <ChevronRight />
        </button>
      )}
      {e.status === 'Pending' && (
        <p>
          Awaiting publication review. In the demo, switch to Ravi Shah to review this proposal.
        </p>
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
export function JudgeDesk() {
  const { events, send, busy } = useApp()
  return (
    <div className="stack">
      <h2>Judging assignments</h2>
      {!events.length && <p>No events assigned.</p>}
      {events.map((e) => (
        <section key={e.id} className="stack divider">
          <h3>{e.title}</h3>
          {!e.projects.length && <p>No submissions yet.</p>}
          {e.projects.map((p) => (
            <form
              key={p.id}
              className="sheet panel stack"
              onSubmit={(ev) => {
                ev.preventDefault()
                const f = new FormData(ev.currentTarget)
                send(
                  'grade',
                  {
                    event: e.id,
                    project: p.id,
                    marks: f.getAll('mark').map(Number),
                    feedback: f.get('feedback'),
                  },
                  'Evaluation recorded',
                )
              }}
            >
              <small>{e.rounds.find((r) => r.id === p.round)?.label}</small>
              <ProjectBody p={p} />
              {e.site.criteria.map((c, i) => (
                <label key={i}>
                  {c.name} · {c.weight}% <small>{c.detail}</small>
                  <input
                    type="number"
                    name="mark"
                    placeholder="Score out of 100"
                    min={0}
                    max={100}
                    required
                    defaultValue={p.marks?.[i]}
                    disabled={!!e.released}
                  />
                </label>
              ))}
              <label>
                Private review notes
                <textarea name="feedback" defaultValue={p.feedback} disabled={!!e.released} />
              </label>
              <button className="btn" disabled={busy || !!e.released}>
                {e.released
                  ? 'Results released'
                  : p.marks
                    ? 'Update evaluation'
                    : 'Save evaluation'}
              </button>
            </form>
          ))}
        </section>
      ))}
    </div>
  )
}

export function StaffDesk() {
  const { events } = useApp()
  const [id, choose] = useState(0)
  const e = events.find((item) => item.id === id) || events[0]
  return (
    <div className="stack">
      <h2>Event staff</h2>
      {!e ? (
        <p>No active assignments. Organizers can grant access under Access & tabs.</p>
      ) : (
        <>
          <label>
            Assigned event
            <select value={e.id} onChange={(ev) => choose(+ev.target.value)}>
              {events.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title} · {o.club} · {o.assignment}
                </option>
              ))}
            </select>
          </label>
          <Assigned key={e.id + '-' + e.revision + '-' + e.assignment} e={e} />
        </>
      )}
    </div>
  )
}
function Assigned({ e }: { e: Event }) {
  const { send, busy } = useApp()
  const [copy, set] = useState(e.description),
    [line, change] = useState(e.site.tagline),
    [page, move] = useState('Participants')
  if (e.assignment === 'Editor')
    return (
      <section className="stack box">
        <h3>Edit introduction</h3>
        {field('Tagline', line, change)}
        <RichField label="About the event" value={copy} change={set} />
        <button
          className="btn"
          disabled={busy || e.status !== 'Live'}
          onClick={() =>
            send(
              'editContent',
              { event: e.id, revision: e.revision, description: copy, tagline: line },
              'Introduction published',
            )
          }
        >
          Publish introduction
        </button>
      </section>
    )
  if (e.assignment === 'Mentor')
    return e.site.discussion ? <Discussion e={e} /> : <p>Discussion is disabled for this event.</p>
  return (
    <section className="stack box">
      <div className="chips row">
        {['Participants', 'Run event', ...(e.site.discussion ? ['Moderation'] : [])].map((k) => (
          <button key={k} aria-pressed={page === k} onClick={() => move(k)}>
            {k}
          </button>
        ))}
      </div>
      <Operations event={e} page={page} move={move} />
    </section>
  )
}
