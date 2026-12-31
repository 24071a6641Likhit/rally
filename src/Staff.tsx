import { useState, type FormEvent } from 'react'
import { ChevronRight, Plus, Send, Check, X } from 'lucide-react'
import { date, span, fields, categories, useApp, type Event } from './model'
import Art from './Art'
import { EventFacts } from './Student'
import { CaseCard, Badge } from './Workflow'

export function Organizer() {
  const { events, actor, navigate, open } = useApp()
  return (
    <section className="stack">
      <div className="row apart">
        <h2>{actor.club}</h2>
        <button className="btn" onClick={() => navigate('New event')}>
          <Plus /> New event
        </button>
      </div>
      {events
        .filter((e) => e.owner === actor.id)
        .map((e) => (
          <button className="box row apart listing" key={e.id} onClick={() => open(e.id)}>
            <div className="row">
              <div className="tile">
                <Art art={e.art} />
              </div>
              <div>
                <h3>{e.title}</h3>
                <p>
                  {date(e.day)} · {e.venue}
                </p>
                <small>
                  {e.taken} of {e.capacity} places filled
                </small>
              </div>
            </div>
            <div className="row">
              <Badge text={e.status} />
              <ChevronRight />
            </div>
          </button>
        ))}
    </section>
  )
}
export function Proposal({ event: e }: { event?: Event }) {
  const { actor, busy, send, navigate } = useApp()
  const [art, choose] = useState(e?.art || 'light')
  const [team, format] = useState((e?.maximum ?? 1) > 1)
  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const f = fields(ev.currentTarget)
    const ok = await send(
      e ? 'revise' : 'create',
      {
        ...f,
        art,
        event: e?.id,
        capacity: Number(f.capacity),
        minimum: team ? Number(f.minimum) : 1,
        maximum: team ? Number(f.maximum) : 1,
      },
      'Proposal submitted for approval',
    )
    if (ok) navigate('Club events')
  }
  return (
    <form className="stack proposal" onSubmit={submit}>
      <h2>{e ? 'Revise proposal' : 'Create an event'}</h2>
      <p>{actor.club} · Your event will appear in Discover once approved.</p>
      <div className="box stack">
        <h3>Event listing</h3>
        <label>
          Event name
          <input
            required
            name="title"
            maxLength={60}
            defaultValue={e?.title}
            placeholder="e.g. Midnight star walk"
          />
        </label>
        <label>
          Category
          <select name="category" defaultValue={e?.category}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>Cover design</label>
        <div className="covers">
          {['light', 'ink', 'orbit', 'cosmos'].map((k) => (
            <button
              type="button"
              aria-label={k + ' artwork'}
              aria-pressed={art === k}
              key={k}
              onClick={() => choose(k)}
            >
              <Art art={k} />
            </button>
          ))}
        </div>
        <label>
          Description
          <textarea
            name="description"
            required
            maxLength={1200}
            defaultValue={e?.description}
            placeholder="What will students do? Who can join?"
          />
        </label>
        <label>
          Rules and requirements
          <textarea name="rules" maxLength={500} defaultValue={e?.rules} />
        </label>
        <label>
          Club contact email
          <input
            name="contact"
            type="email"
            required
            defaultValue={e?.contact || 'astronomy@example.org'}
          />
        </label>
      </div>
      <div className="box stack">
        <h3>Time and place</h3>
        <div className="pair">
          <label>
            Event date
            <input type="date" name="day" required defaultValue={e?.day} />
          </label>
          <label>
            Venue
            <input name="venue" maxLength={90} required defaultValue={e?.venue} />
          </label>
          <label>
            Start (IST)
            <input name="start" type="time" required defaultValue={e?.start} />
          </label>
          <label>
            End (IST)
            <input name="end" type="time" required defaultValue={e?.end} />
          </label>
        </div>
      </div>
      <div className="box stack">
        <h3>Registration</h3>
        <div className="pair">
          <label>
            Capacity including volunteers
            <input
              type="number"
              name="capacity"
              min={1}
              max={5000}
              required
              defaultValue={e?.capacity || 50}
            />
          </label>
          <label>
            Format
            <select
              value={team ? 'team' : 'solo'}
              onChange={(ev) => format(ev.target.value === 'team')}
            >
              <option value="solo">Individual</option>
              <option value="team">Teams</option>
            </select>
          </label>
          {team && (
            <>
              <label>
                Minimum team size
                <input
                  name="minimum"
                  type="number"
                  min={2}
                  max={8}
                  defaultValue={Math.max(e?.minimum || 2, 2)}
                  required
                />
              </label>
              <label>
                Maximum team size
                <input
                  name="maximum"
                  type="number"
                  min={2}
                  max={8}
                  defaultValue={Math.max(e?.maximum || 4, 2)}
                  required
                />
              </label>
            </>
          )}
        </div>
      </div>
      <button className="btn" disabled={busy}>
        Submit for review <Send />
      </button>
    </form>
  )
}
export function ClubDetail({ event: e }: { event: Event }) {
  const { roster, progress, teams, accounts, send, busy } = useApp()
  const [closing, ask] = useState(false)
  const [student, pick] = useState('')
  const people = roster.filter((r) => r.event === e.id)
  const row = people.find((r) => r.student === student)
  const live = e.status === 'Live'
  const delegated = people.filter((r) => r.delegated && r.ready).length
  if (e.status === 'Changes')
    return (
      <>
        <p className="notice warn">{e.reason}</p>
        <Proposal event={e} />
      </>
    )
  return (
    <div className="stack">
      <EventFacts event={e} />
      {e.reason && <p className="notice">{e.reason}</p>}
      {(live || e.status === 'Ended') && (
        <>
          <details className="box">
            <summary>Send an announcement</summary>
            <form
              className="stack"
              onSubmit={async (ev) => {
                ev.preventDefault()
                const f = ev.currentTarget
                if (
                  await send(
                    'announce',
                    { event: e.id, ...fields(f) },
                    'Announcement sent to the roster',
                  )
                )
                  f.reset()
              }}
            >
              <label>
                In-app message to {people.length} people
                <textarea name="message" required maxLength={500} />
              </label>
              <button className="btn" disabled={busy || !people.length}>
                Send announcement
              </button>
            </form>
          </details>
          {live && (
            <details className="box">
              <summary>Assign or update a duty</summary>
              <form
                className="stack"
                onSubmit={async (ev) => {
                  ev.preventDefault()
                  if (
                    await send('duty', { event: e.id, ...fields(ev.currentTarget) }, 'Duty saved')
                  )
                    pick('')
                }}
              >
                <label>
                  Student
                  <select
                    name="student"
                    value={student}
                    required
                    onChange={(ev) => pick(ev.target.value)}
                  >
                    <option value="">Select a student</option>
                    {accounts
                      .filter((a) => a.role === 'Student')
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                </label>
                <div className="stack" key={student}>
                  <label>
                    Role
                    <select name="duty" defaultValue={row?.duty}>
                      {(row?.team
                        ? ['Participant']
                        : ['Volunteer', 'Performer', 'Organizer', ...(row ? ['Participant'] : [])]
                      ).map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                  </label>
                  <div className="pair">
                    <label>
                      From
                      <input
                        type="time"
                        name="start"
                        required
                        defaultValue={row?.start || e.start}
                      />
                    </label>
                    <label>
                      Until
                      <input type="time" name="end" required defaultValue={row?.end || e.end} />
                    </label>
                  </div>
                  <small>
                    Changing a duty resets the student’s permission to submit on their behalf.
                  </small>
                  <button className="btn" disabled={busy}>
                    Save duty
                  </button>
                </div>
              </form>
            </details>
          )}
          <h3>Roster · {people.length}</h3>
          {people.map((r) => (
            <div className="box stack" key={r.id}>
              <div className="row apart">
                <div>
                  <b>{r.name}</b>
                  <p>
                    {r.duty} · {span(r.start, r.end)}
                  </p>
                  {r.team && (
                    <small>
                      {teams.find((t) => t.id === r.team)?.name} · {r.ready ? 'Ready' : 'Forming'}
                    </small>
                  )}
                </div>
                {live ? !!r.delegated && <Badge text="Delegated" /> : <Badge text={r.present} />}
              </div>
              {progress.some((p) => p.registration === r.id) && (
                <div className="row wraprow">
                  Permissions{' '}
                  {progress
                    .filter((p) => p.registration === r.id)
                    .map((p, i) => (
                      <Badge key={i} text={p.status} />
                    ))}
                </div>
              )}
              {!live && r.ready && (
                <div className="row">
                  {['Present', 'Absent'].map((status) => (
                    <button
                      key={status}
                      className="btn secondary"
                      disabled={busy || r.present === status}
                      onClick={() =>
                        send(
                          'verify',
                          { event: e.id, registration: r.id, status },
                          'Participation saved',
                        )
                      }
                    >
                      {status === 'Present' ? <Check /> : <X />}
                      {status}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {live && (
            <>
              <form
                className="box stack"
                onSubmit={(ev) => {
                  ev.preventDefault()
                  send(
                    'bulk',
                    { event: e.id, ...fields(ev.currentTarget) },
                    'Eligible requests submitted',
                  )
                }}
              >
                <h3>Bulk permission request</h3>
                <p>
                  {delegated} eligible {delegated === 1 ? 'student' : 'students'} opted in. Only new
                  conflicts will be submitted.
                </p>
                <label>
                  Supporting event details
                  <textarea name="note" maxLength={500} required />
                </label>
                <button className="btn" disabled={!delegated || busy}>
                  Submit for opted-in students
                </button>
              </form>
              {closing ? (
                <div className="notice warn stack">
                  <b>End this event in the demo?</b>
                  <p>Registration and new permission requests will close. This cannot be undone.</p>
                  <div className="row">
                    <button className="btn secondary" onClick={() => ask(false)}>
                      Cancel
                    </button>
                    <button
                      className="btn danger"
                      disabled={busy}
                      onClick={() =>
                        send('close', { event: e.id }, 'You can now verify participation')
                      }
                    >
                      End event
                    </button>
                  </div>
                </div>
              ) : (
                <button className="btn secondary" onClick={() => ask(true)}>
                  End event and verify participation
                </button>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
export function Review({ proposals }: { proposals: boolean }) {
  const { events, actor, requests, send, busy } = useApp()
  const faculty = actor.role === 'Instructor'
  const [all, show] = useState(false)
  const cases = requests.filter(
    (q) => all || (faculty ? !q.recorded || q.correction : q.status === 'Pending'),
  )
  const waiting = events.filter((e) => e.status === 'Pending')
  return (
    <section className="stack">
      <div className="row apart wraprow">
        <h2>
          {proposals ? 'Event proposals' : faculty ? 'Course decisions' : 'Academic permissions'}
        </h2>
        {!proposals && (
          <button className="btn secondary" onClick={() => show(!all)}>
            {all ? 'Open only' : 'Show history'}
          </button>
        )}
      </div>
      {proposals ? (
        <>
          {!waiting.length && <div className="empty">No event proposals awaiting review.</div>}
          <div className="casegrid">
            {waiting.map((e) => (
              <section key={e.id} className="box stack">
                <h3>{e.title}</h3>
                <EventFacts event={e} />
                <form
                  className="stack"
                  onSubmit={(ev) => {
                    ev.preventDefault()
                    send(
                      'publish',
                      { event: e.id, ...fields(ev.currentTarget) },
                      'Event review sent',
                    )
                  }}
                >
                  <label>
                    Decision
                    <select name="status">
                      <option value="Live">Approve and publish</option>
                      <option value="Changes">Request changes</option>
                      <option value="Rejected">Reject</option>
                    </select>
                  </label>
                  <label>
                    Reason
                    <input
                      name="reason"
                      placeholder="Required for changes or rejection"
                      maxLength={500}
                    />
                  </label>
                  <button className="btn" disabled={busy}>
                    Confirm review
                  </button>
                </form>
              </section>
            ))}
          </div>
        </>
      ) : (
        <>
          <p>
            {faculty
              ? 'Approved absences in your classes. Choose an outcome after the club verifies participation.'
              : 'Review the requested time for each session. Approval does not change the course record.'}
          </p>
          {!cases.length && <div className="empty">No {all ? '' : 'open '}requests here.</div>}
          <div className="casegrid">
            {cases.map((q) => (
              <CaseCard key={q.id} request={q} />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
