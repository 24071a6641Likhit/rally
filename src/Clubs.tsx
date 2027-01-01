import { useEffect, useState } from 'react'
import { RallyImage } from './CloudFiles'
import {
  fields,
  roll,
  stamp,
  useApp,
  type ClubMember,
  type ClubRole,
  type ClubTemplate,
  type Event,
} from './model'

function MemberForm({
  member,
  directory,
  save,
}: {
  member?: ClubMember
  directory: { id: string; name: string }[]
  save: (person: string, role: ClubRole | null) => Promise<boolean>
}) {
  const { busy } = useApp()
  return (
    <form
      className="stack"
      onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        const values = fields(form)
        if (
          (await save(
            member?.person ?? values.person,
            values.role === 'remove' ? null : (values.role as ClubRole),
          )) &&
          !member
        )
          form.reset()
      }}
    >
      {!member && (
        <label>
          Account
          <select name="person" required>
            <option value="">Choose an account</option>
            {directory.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name} · {roll(person.id)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Club role
        <select name="role" defaultValue={member?.role ?? 'Member'}>
          <option value="Lead">Club lead</option>
          <option value="Organizer">Organizer</option>
          <option value="Member">Member</option>
          {member && <option value="remove">Remove from club</option>}
        </select>
      </label>
      <button className="btn" disabled={busy}>
        {member ? 'Save membership' : 'Add member'}
      </button>
    </form>
  )
}

function FindClubMember({ club }: { club: number }) {
  const { requestHeaders, send } = useApp()
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState<{ term: string; matches: { id: string; name: string }[]; error?: string }>()
  const term = query.trim()
  useEffect(() => {
    if (term.length < 3) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch('/api/clubs/' + club + '/candidates', {
          method: 'POST', body: JSON.stringify({ query: term }),
          headers: { ...requestHeaders, 'Content-Type': 'application/json' }, signal: controller.signal,
        })
        const data = await response.json()
        if (!controller.signal.aborted)
          setSearch(response.ok ? { term, matches: data } : { term, matches: [], error: data.error })
      } catch {
        if (!controller.signal.aborted) setSearch({ term, matches: [], error: 'Could not search campus accounts.' })
      }
    }, 300)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [club, term, requestHeaders['x-rally-tab'], requestHeaders['x-rally-club']])
  const result = search?.term === term ? search : undefined
  return (
    <div className="stack">
      <label>Search by name or full email
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder="At least 3 characters" maxLength={254} />
      </label>
      {term.length >= 3 && (!result ? <small role="status">Searching…</small>
        : result.error ? <small role="status">{result.error}</small>
        : !result.matches.length ? <small role="status">No matching accounts.</small>
        : <MemberForm key={term} directory={result.matches} save={async (person, role) => {
          const saved = await send('clubMember', { club, person, role, previous: null }, 'Member added.')
          if (saved) { setQuery(''); setSearch(undefined) }
          return saved
        }} />)}
    </div>
  )
}

export function ClubMembers() {
  const { workspace, send } = useApp()
  if (!workspace) return null
  const lead = workspace.role === 'Lead'
  const { members } = workspace
  return (
    <section className="stack proposal">
      <h2>Members · {workspace.name}</h2>
      {lead && (
        <details className="sheet panel">
          <summary>Add a member</summary>
          <FindClubMember club={workspace.id} />
        </details>
      )}
      {members.map((member) =>
        lead ? (
          <details className="sheet panel" key={member.person + ':' + member.role}>
            <summary>
              {member.name} · {member.role}
            </summary>
            <MemberForm
              member={member}
              directory={[]}
              save={(person, role) => {
                if (!role && !window.confirm('Remove this member and their event assignments?'))
                  return Promise.resolve(false)
                return send(
                  'clubMember',
                  { club: workspace.id, person, role, previous: member.role },
                  'Membership updated.',
                )
              }}
            />
          </details>
        ) : (
          <p key={member.person}>
            {member.name} · {member.role}
          </p>
        ),
      )}
    </section>
  )
}

export function EventAssignments({ event }: { event: Event }) {
  const { workspace, send, busy } = useApp()
  const [selected, select] = useState('')
  if (!workspace || !event.canManage) return null
  const lead = workspace.role === 'Lead'
  const assignments = new Map(
    event.assignments?.map((assignment) => [assignment.person, assignment.role]),
  )
  const members = workspace.members.filter(
    (member) => member.role !== 'Lead' && (lead || assignments.get(member.person) !== 'Organizer'),
  )
  const previous = assignments.get(selected) ?? null
  return (
    <section className="stack">
      <p>
        {lead
          ? 'Assign event organizers and verifiers. Club leads already have event access.'
          : 'Assign club members to this event’s check-in desk.'}
      </p>
      <ul>
        {(event.assignments ?? [])
          .filter((item) =>
            workspace.members.some(
              (member) => member.person === item.person && member.role !== 'Lead',
            ),
          )
          .map((assignment) => (
            <li key={assignment.person}>
              {workspace.members.find((member) => member.person === assignment.person)?.name} ·{' '}
              {assignment.role}
            </li>
          ))}
      </ul>
      <form
        className="stack"
        key={event.id + ':' + selected + ':' + previous}
        onSubmit={(submit) => {
          submit.preventDefault()
          const values = fields(submit.currentTarget)
          void send(
            'clubAssign',
            {
              club: workspace.id,
              event: event.id,
              person: selected,
              role: values.role || null,
              previous,
            },
            'Event access updated.',
          )
        }}
      >
        <label>
          Club member
          <select value={selected} onChange={(change) => select(change.target.value)} required>
            <option value="">Choose a member</option>
            {members.map((member) => (
              <option key={member.person} value={member.person}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Event access
          <select name="role" defaultValue={previous ?? 'Verifier'}>
            {lead && <option>Organizer</option>}
            <option>Verifier</option>
            {previous && <option value="">Remove access</option>}
          </select>
        </label>
        <button className="btn" disabled={busy || !selected}>
          Save event access
        </button>
      </form>
    </section>
  )
}

export function ClubAnnouncements() {
  const { workspace, events, busy, send, open, now } = useApp()
  if (!workspace) return null
  const managed = events.filter((event) => event.canManage)
  return (
    <section className="stack proposal">
      <h2>Announcements · {workspace.name}</h2>
      {workspace.role === 'Lead' && (
        <form
          className="sheet panel stack"
          onSubmit={async (event) => {
            event.preventDefault()
            const form = event.currentTarget
            if (
              await send(
                'clubAnnounce',
                { club: workspace.id, ...fields(form) },
                'Club announcement sent.',
              )
            )
              form.reset()
          }}
        >
          <label>
            Message to club members
            <textarea name="message" required maxLength={500} />
          </label>
          <button className="btn" disabled={busy}>
            Send to club members
          </button>
        </form>
      )}
      {workspace.announcements.map((announcement) => (
        <article key={announcement.id} className="sheet panel">
          <b>
            {announcement.name} · {stamp(announcement.created)}
          </b>
          <p>{announcement.message}</p>
        </article>
      ))}
      {!!managed.length && (
        <section className="stack">
          <h3>Event announcements</h3>
          {managed.map((event) => (
            <div key={event.id} className="row apart">
              <button className="link" onClick={() => open(event.id)}>
                {event.title}
              </button>
              <small>{(event.scheduled?.length ?? 0) + (event.alerts?.filter((alert) =>
                !alert.published && !alert.cancelled && !alert.supersededBy && alert.due > now).length ?? 0)} scheduled</small>
            </div>
          ))}
        </section>
      )}
    </section>
  )
}

type ReportRow = {
  event: number; title: string; status: string; session: string; scope: string
  matchingSessions: { label: string; begins: string; ends: string }[]
  capacity: number | null; registrations: number; incompleteTeams: number; submissions: number
  arrivals: number; arrivalsInRange: number | null; intended: number; acknowledged: number
}

export function ClubReports() {
  const { events, workspace, open, requestHeaders, synced } = useApp()
  const managed = events.filter((event) => event.canManage && event.status !== 'Draft')
  const [event, chooseEvent] = useState('')
  const [session, chooseSession] = useState('')
  const [from, setFrom] = useState('')
  const [until, setUntil] = useState('')
  const [rows, setRows] = useState<ReportRow[]>()
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)
  const club = workspace && String(workspace.id)
  const slot = requestHeaders['x-rally-tab']
  const invalidDates = !!from && !!until && from > until
  const reportEvent = managed.find((item) => String(item.id) === event)
  const reportSession = reportEvent?.rounds.find((round) => String(round.id) === session)
  const fEvent = reportEvent?.id
  const fSession = reportSession?.id
  const body = (format: 'json' | 'csv') => JSON.stringify({
    event: fEvent, session: fSession, from: from || undefined, until: until || undefined, format,
  })
  useEffect(() => {
    if (!club || invalidDates) return
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await fetch('/api/clubs/report', { method: 'POST', signal: controller.signal,
          headers: { 'Content-Type': 'application/json', 'x-rally-tab': slot, 'x-rally-club': club },
          body: body('json'),
        })
        const result = await response.json()
        if (!response.ok) throw Error(result.error)
        if (!controller.signal.aborted) { setRows(result); setError('') }
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Could not load the report.')
      }
    })()
    return () => controller.abort()
  }, [club, slot, fEvent, fSession, from, until, invalidDates, synced])
  async function exportReport() {
    setExporting(true)
    setError('')
    try {
      const response = await fetch('/api/clubs/report', { method: 'POST',
        headers: { ...requestHeaders, 'x-rally-club': club ?? '', 'Content-Type': 'application/json' }, body: body('csv'),
      })
      if (!response.ok) throw Error((await response.json()).error)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(await response.blob())
      link.download = 'rally-club-report.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not export the report.')
    } finally {
      setExporting(false)
    }
  }
  function clearResults() { setRows(undefined); setError('') }
  if (!workspace) return null
  return (
    <section className="stack proposal">
      <h2>Reports · {workspace.name}</h2>
      <div className="pair">
        <label>Event<select aria-label="Event" value={reportEvent?.id ?? ''} onChange={(change) => {
          clearResults(); chooseEvent(change.target.value); chooseSession('')
        }}><option value="">All managed events</option>
          {managed.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select></label>
        <label>Session<select aria-label="Session" value={reportSession?.id ?? ''} disabled={!reportEvent} onChange={(change) => {
          clearResults(); chooseSession(change.target.value)
        }}><option value="">Event totals</option>
          {reportEvent?.rounds.map((round) => <option key={round.id} value={round.id}>{round.label}</option>)}
        </select></label>
        <label>From (IST)<input type="date" value={from} onChange={(change) => {
          clearResults(); setFrom(change.target.value)
        }} /></label>
        <label>Through (IST)<input type="date" value={until} onChange={(change) => {
          clearResults(); setUntil(change.target.value)
        }} /></label>
      </div>
      <p>Dates select events or sessions by their schedule. The filtered arrivals column counts arrivals recorded on the chosen dates.</p>
      {invalidDates && <p role="alert">Choose an end date on or after the start date.</p>}
      {error && <p role="alert">{error}</p>}
      {!invalidDates && !error && (
        !rows ? <p role="status">Loading report…</p> : rows.length ? <>
          <button className="btn secondary" disabled={exporting} onClick={() => void exportReport()}>Download CSV</button>
          <div className="tableScroll">
            <table>
              <thead><tr>
                {['Event', 'Capacity', 'Registrations', 'Incomplete teams', 'Submissions', 'Total arrivals',
                  ...(from || until ? ['Arrivals on filtered dates'] : []), 'Acknowledgments']
                  .map((label) => <th scope="col" key={label}>{label}</th>)}
              </tr></thead>
              <tbody>{rows.map((row) => <tr key={row.event}>
                <th scope="row">
                  <button className="link" onClick={() => open(row.event)}>{row.title}</button>
                  <p>{row.session ? row.scope + ' · ' + row.session : row.scope}</p>
                  {(from || until) && !row.session && <small>Matching sessions · {row.matchingSessions.map(({ label }) => label).join(', ')}</small>}
                </th>
                <td>{row.capacity ?? '—'}</td><td>{row.registrations}</td><td>{row.incompleteTeams}</td>
                <td>{row.submissions}</td><td>{row.arrivals}</td>
                {(from || until) && <td>{row.arrivalsInRange}</td>}
                <td>{row.acknowledged} / {row.intended}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </> : <p>No events or sessions match these filters.</p>
      )}
    </section>
  )
}
function TemplateForm({ template }: { template?: ClubTemplate }) {
  const { workspace, send, busy } = useApp()
  if (!workspace) return null
  return (
    <form
      className="stack"
      onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        const remove =
          (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'remove'
        if (remove && !window.confirm('Remove this club template?')) return
        if (
          (await send(
            'clubTemplate',
            {
              club: workspace.id,
              template: template?.id,
              revision: template?.revision,
              ...fields(form),
              remove,
            },
            remove ? 'Template removed.' : 'Template saved.',
          )) &&
          !template
        )
          form.reset()
      }}
    >
      <label>
        Template name
        <input name="name" defaultValue={template?.name} required maxLength={100} />
      </label>
      <label>
        Tagline
        <input name="tagline" defaultValue={template?.tagline} maxLength={180} />
      </label>
      <label>
        Description
        <textarea name="description" defaultValue={template?.description} maxLength={9000} />
      </label>
      <label>
        Rules
        <textarea name="rules" defaultValue={template?.rules} maxLength={9000} />
      </label>
      <div className="row">
        <button className="btn" disabled={busy}>
          Save template
        </button>
        {template && (
          <button className="link" value="remove" disabled={busy}>
            Remove template
          </button>
        )}
      </div>
    </form>
  )
}

export function ClubSettings() {
  const { workspace, busy, send } = useApp()
  const [logo, setLogo] = useState<string>()
  const [error, setError] = useState('')
  if (!workspace || workspace.role !== 'Lead') return null
  return (
    <section className="stack proposal">
      <h2>Club settings · {workspace.name}</h2>
      <form
        className="sheet panel stack"
        key={workspace.revision}
        onSubmit={async (event) => {
          event.preventDefault()
          if (
            await send(
              'clubSettings',
              {
                ...fields(event.currentTarget),
                club: workspace.id,
                revision: workspace.revision,
                logo: logo ?? workspace.logo,
              },
              'Club settings saved.',
            )
          )
            setLogo(undefined)
        }}
      >
        <label>
          Public contact
          <input name="contact" type="email" defaultValue={workspace.contact} />
        </label>
        <label>
          Default accent
          <select name="accent" defaultValue={workspace.accent}>
            {['Pine', 'Clay', 'Ink', 'Slate'].map((accent) => (
              <option key={accent}>{accent}</option>
            ))}
          </select>
        </label>
        <label>
          Default event description
          <textarea name="eventCopy" defaultValue={workspace.eventCopy} maxLength={9000} />
        </label>
        <label>
          Club logo
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (!file) return
              if (file.size > 2_000_000) {
                setError('Choose an image under 2 MB.')
                return
              }
              const reader = new FileReader()
              reader.onload = () => {
                setLogo(String(reader.result))
                setError('')
              }
              reader.readAsDataURL(file)
            }}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        {(logo ?? workspace.logo) && (
          <div className="row">
            <RallyImage src={logo ?? workspace.logo} alt="Club logo" width="64" />
            <button className="link" type="button" onClick={() => setLogo('')}>
              Remove logo
            </button>
          </div>
        )}
        <button className="btn" disabled={busy}>
          Save settings
        </button>
      </form>
      <details className="sheet panel">
        <summary>Add a reusable event template</summary>
        <TemplateForm />
      </details>
      {workspace.templates.map((template) => (
        <details className="sheet panel" key={template.id + ':' + template.revision}>
          <summary>{template.name}</summary>
          <TemplateForm template={template} />
        </details>
      ))}
    </section>
  )
}

export function CampusClubs() {
  const { clubs = [], users = [], send, busy } = useApp()
  const people = users.map((user) => (
    <option key={user.id} value={user.id}>
      {user.name} · {user.email}
    </option>
  ))
  return (
    <section className="stack proposal">
      <h2>Campus clubs</h2>
      <details className="sheet panel">
        <summary>Create a club</summary>
        <form
          className="stack"
          onSubmit={async (event) => {
            event.preventDefault()
            const form = event.currentTarget
            if (await send('clubCreate', fields(form), 'Club created.')) form.reset()
          }}
        >
          <label>
            Club name
            <input name="name" required maxLength={100} />
          </label>
          <label>
            First lead
            <select name="lead" required>
              <option value="">Choose an account</option>
              {people}
            </select>
          </label>
          <label>
            Reason
            <textarea name="reason" required maxLength={500} />
          </label>
          <button className="btn" disabled={busy}>
            Create club
          </button>
        </form>
      </details>
      {clubs.map((club) => (
        <details className="sheet panel" key={club.id}>
          <summary>
            {club.name} · Club {club.id}
          </summary>
          <p>
            {club.leads.length
              ? 'Leads · ' + club.leads.map((lead) => lead.name).join(', ')
              : 'No lead assigned'}
          </p>
          <form
            className="stack"
            onSubmit={async (event) => {
              event.preventDefault()
              const form = event.currentTarget
              const values = fields(form)
              const previous =
                club.members.find((member) => member.person === values.person)?.role ?? null
              const role = values.role === 'remove' ? null : values.role
              if (
                await send(
                  'clubMember',
                  { ...values, club: club.id, previous, role },
                  'Club membership updated.',
                )
              )
                form.reset()
            }}
          >
            <label>
              Account
              <select name="person" required>
                <option value="">Choose an account</option>
                {people}
              </select>
            </label>
            <label>
              Club role
              <select name="role">
                <option value="Lead">Club lead</option>
                <option value="Organizer">Organizer</option>
                <option value="Member">Member</option>
                <option value="remove">Remove from club</option>
              </select>
            </label>
            <label>
              Reason
              <textarea name="reason" required maxLength={500} />
            </label>
            <button className="btn" disabled={busy}>
              Save membership override
            </button>
          </form>
        </details>
      ))}
    </section>
  )
}
