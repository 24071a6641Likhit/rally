import { useState, type FormEvent } from 'react'
import { ChevronRight, Plus, Send, Check, X } from 'lucide-react'
import { date, span, range, instant, roll, fields, categories, useApp, type Event } from './model'
import Art from './Art'
import { EventFacts } from './Student'
import { Badge } from './Workflow'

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
        endDay: f.endDay || f.day,
        deadline: f.deadline || undefined,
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
          <label>
            End date if overnight
            <input type="date" name="endDay" defaultValue={e?.endDay} />
          </label>
          <label>
            Mode
            <select name="mode" defaultValue={e?.mode}>
              <option>In person</option>
              <option>Live online</option>
              <option>Asynchronous</option>
            </select>
          </label>
        </div>
      </div>
      <div className="box stack">
        <label>
          Registration deadline (IST)
          <input type="datetime-local" name="deadline" required defaultValue={e?.deadline} />
        </label>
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
                  min={1}
                  max={8}
                  defaultValue={e?.minimum || 2}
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
  const { roster, teams, accounts, send, busy } = useApp()

  const [student, pick] = useState('')
  const people = roster.filter((r) => r.event === e.id)
  const row = people.find((r) => r.student === student)
  const live = e.status === 'Live'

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
                    Check that the student has agreed to this duty. Confirmed event conflicts will
                    block the assignment.
                  </small>
                  <button className="btn" disabled={busy}>
                    Save duty
                  </button>
                </div>
              </form>
            </details>
          )}

          {live && (
            <details className="box">
              <summary>Add a shortlisted round</summary>
              <form
                className="stack"
                onSubmit={async (ev) => {
                  ev.preventDefault()
                  const f = ev.currentTarget
                  if (await send('addRound', { event: e.id, ...fields(f) }, 'Round added'))
                    f.reset()
                }}
              >
                <label>
                  Round name
                  <input required name="label" />
                </label>
                <label>
                  Venue
                  <input name="venue" required />
                </label>
                <label>
                  Mode
                  <select name="mode">
                    <option>In person</option>
                    <option>Live online</option>
                    <option>Asynchronous</option>
                  </select>
                </label>
                <label>
                  Starts
                  <input type="datetime-local" required name="begins" />
                </label>
                <label>
                  Ends
                  <input type="datetime-local" required name="ends" />
                </label>
                <button className="btn" disabled={busy}>
                  Add round
                </button>
              </form>
            </details>
          )}
          {e.rounds.map((s) => (
            <section className="stack divider" key={s.id}>
              <div className="row apart">
                <h3>{s.label}</h3>
                <Badge
                  text={s.closed ? 'Closed' : s.published ? 'Published' : 'Selection pending'}
                />
              </div>
              <small>
                {range(s)} · {s.mode}
              </small>
              {live && !s.closed && (
                <>
                  {!s.published && (
                    <form
                      className="box stack"
                      onSubmit={(ev) => {
                        ev.preventDefault()
                        const f = new FormData(ev.currentTarget)
                        send(
                          'shortlist',
                          {
                            event: e.id,
                            round: s.id,
                            registrations: f.getAll('entry').map(Number),
                            expires: f.get('expires'),
                          },
                          'Offers sent',
                        )
                      }}
                    >
                      <h4>Publish shortlist</h4>
                      <p>Each selected team member receives an individual offer.</p>
                      {people
                        .filter(
                          (r, i) =>
                            r.ready &&
                            r.duty === 'Participant' &&
                            (!r.team || people.findIndex((x) => x.team === r.team) === i),
                        )
                        .map((r) => (
                          <label className="check" key={r.id}>
                            <input type="checkbox" value={r.id} name="entry" />
                            {teams.find((t) => t.id === r.team)?.name || r.name}
                          </label>
                        ))}
                      <label>
                        Respond by
                        <input type="datetime-local" name="expires" max={s.begins} required />
                      </label>
                      <button className="btn" disabled={busy}>
                        Publish offers
                      </button>
                    </form>
                  )}
                  <details>
                    <summary>Reschedule</summary>
                    <form
                      className="stack"
                      onSubmit={(ev) => {
                        ev.preventDefault()
                        send(
                          'move',
                          { event: e.id, round: s.id, ...fields(ev.currentTarget) },
                          'Session moved',
                        )
                      }}
                    >
                      <label>
                        New start
                        <input
                          name="begins"
                          type="datetime-local"
                          defaultValue={s.begins}
                          required
                        />
                      </label>
                      <label>
                        New end
                        <input name="ends" type="datetime-local" defaultValue={s.ends} required />
                      </label>
                      <label>
                        Resolve conflicts by
                        <input name="expires" type="datetime-local" required />
                      </label>
                      <button className="btn secondary" disabled={busy}>
                        Move and notify roster
                      </button>
                    </form>
                  </details>
                  <details>
                    <summary>End this session</summary>
                    <p>
                      This closes its gate and shortens remaining class overlaps. It cannot be
                      undone.
                    </p>
                    <button
                      className="btn danger"
                      disabled={busy}
                      onClick={() => send('end', { round: s.id, event: e.id }, 'Session ended')}
                    >
                      Confirm end
                    </button>
                  </details>
                </>
              )}
              {people.flatMap((r) =>
                r.places
                  .filter((p) => p.round === s.id)
                  .map((p) => (
                    <div key={p.id} className="box stack">
                      <div className="row apart">
                        <div>
                          <b>{r.name}</b>
                          <p>
                            {r.duty} · {roll(r.student)}
                          </p>
                          <small>
                            {teams.find((t) => t.id === r.team)?.name} {r.ready ? '' : ' · Forming'}
                          </small>
                        </div>
                        <Badge
                          text={p.scan?.revoked ? 'Revoked' : p.scan ? 'Verified' : p.status}
                        />
                      </div>
                      {p.scan ? (
                        <>
                          <small>
                            Arrival · {instant(p.scan.arrival)} · {p.scan.method}
                          </small>
                          {!p.scan.revoked && (
                            <details>
                              <summary>Correct this arrival</summary>
                              <form
                                className="stack"
                                onSubmit={(ev) => {
                                  ev.preventDefault()
                                  send(
                                    'revoke',
                                    { event: e.id, scan: p.scan!.id, ...fields(ev.currentTarget) },
                                    'Arrival revoked',
                                  )
                                }}
                              >
                                <label>
                                  Reason
                                  <input name="reason" required />
                                </label>
                                <button className="btn danger" disabled={busy}>
                                  Revoke arrival
                                </button>
                              </form>
                            </details>
                          )}
                        </>
                      ) : p.canScan ? (
                        <details>
                          <summary>Staffed check-in without QR</summary>
                          <form
                            className="stack"
                            onSubmit={(ev) => {
                              ev.preventDefault()
                              send('scan', {
                                event: e.id,
                                place: p.id,
                                method: 'Staffed desk',
                                confirmed: true,
                                ...fields(ev.currentTarget),
                              })
                            }}
                          >
                            <label>
                              Reason for manual check
                              <input name="reason" required />
                            </label>
                            <label className="check">
                              <input type="checkbox" required />I verified this student’s campus ID
                              in person.
                            </label>
                            <button className="btn" disabled={busy}>
                              Record arrival
                            </button>
                          </form>
                        </details>
                      ) : null}
                    </div>
                  )),
              )}
            </section>
          ))}
          {live && (
            <details className="box">
              <summary>Cancel event</summary>
              <form
                className="stack"
                onSubmit={(ev) => {
                  ev.preventDefault()
                  send('cancel', { event: e.id, ...fields(ev.currentTarget) }, 'Event cancelled')
                }}
              >
                <p>
                  This removes all active class matches. To keep verified arrivals, end the session
                  instead.
                </p>
                <label>
                  Reason
                  <input required name="reason" />
                </label>
                <button className="btn danger" disabled={busy}>
                  Cancel and notify attendees
                </button>
              </form>
            </details>
          )}
        </>
      )}
    </div>
  )
}
export function Review() {
  const { events: waiting, send, busy } = useApp()
  return (
    <section className="stack">
      <h2>Event proposals</h2>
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
                send('publish', { event: e.id, ...fields(ev.currentTarget) }, 'Event review sent')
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
    </section>
  )
}
