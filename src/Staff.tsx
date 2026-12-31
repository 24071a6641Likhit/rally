import { useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { date, range, instant, roll, fields, useApp, type Event } from './model'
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
                <Art art={e.art} image={e.site.thumbnail || e.site.banner} />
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
export function ClubDetail({ event: e }: { event: Event }) {
  const { roster, teams, accounts, send, busy } = useApp()

  const [student, pick] = useState('')
  const people = roster.filter((r) => r.event === e.id)
  const row = people.find((r) => r.student === student)
  const live = e.status === 'Live'

  return (
    <div className="stack">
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
                if (await send('announce', { event: e.id, ...fields(f) }, 'Announcement saved'))
                  f.reset()
              }}
            >
              <label>
                Title
                <input name="title" maxLength={100} />
              </label>
              <label>
                Recipients
                <select name="audience">
                  <option value="Roster">Entire roster ({people.length})</option>
                  <option value="Participants">Participants only</option>
                  <option value="Staff">Volunteers, organizers and performers</option>
                  {e.site.updates && <option value="Public">Public Updates tab and roster</option>}
                </select>
              </label>
              <label>
                Publish at (IST) · leave blank for now
                <input name="due" type="datetime-local" />
              </label>
              <label>
                Message
                <textarea name="message" required maxLength={500} />
              </label>
              <button className="btn" disabled={busy}>
                Send or schedule
              </button>
            </form>
            {e.scheduled?.map((p, i) => (
              <p key={i}>
                Scheduled · {instant(p.due)} · {p.audience} · {p.message}
              </p>
            ))}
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
                  Round instructions
                  <textarea name="instructions" maxLength={500} />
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
                    <option>Hybrid</option>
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
                          {!e.assignment && !p.scan.revoked && (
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
                      ) : !e.assignment && p.canScan ? (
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
          {live && !e.assignment && (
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
  const { events: waiting, send, busy, open } = useApp()
  return (
    <section className="stack">
      <h2>Event proposals</h2>
      {!waiting.length && <div className="empty">No event proposals awaiting review.</div>}
      <div className="casegrid">
        {waiting.map((e) => (
          <section key={e.id} className="box stack">
            <h3>{e.title}</h3>
            <EventFacts event={e} />
            <button className="btn secondary" onClick={() => open(e.id)}>
              Preview microsite
            </button>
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
