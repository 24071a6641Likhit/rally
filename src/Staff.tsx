import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Plus, Trash2 } from 'lucide-react'
import { deletableStatuses } from '../shared/site'
import { date, range, instant, roll, fields, useApp, type Event, type Round } from './model'
import Art from './Art'
import { Badge } from './Workflow'
import { newDrafts, readDraft, removeDraft } from './eventDrafts'
import { VenueChange } from './EventAlerts'

export function DeleteEvent({
  event,
  draftId,
  updatedAt,
  version = 0,
  disabled = false,
  onDeleted,
}: {
  event: Pick<Event, 'status' | 'id' | 'revision' | 'title'>
  draftId: string
  updatedAt?: number
  version?: number
  disabled?: boolean
  onDeleted: () => void
}) {
  const { actor, busy, send } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  const { id, revision, status } = event
  if (!deletableStatuses.safeParse(status).success) return null
  const title = event.title.trim() || 'Untitled event'
  const label = 'Delete draft'
  async function confirmDelete() {
    if (readDraft(actor.id, draftId)?.updatedAt !== updatedAt) {
      setError('This draft changed in another tab. Reopen it before deleting.')
      return
    }
    dialog.current?.close()
    const ok = await send(
      id ? 'deleteEvent' : 'discardDraft',
      {
        ...(id ? { event: id, revision, status } : {}),
        draftId,
        draftVersion: version,
      },
      id ? 'Event deleted' : 'Draft deleted',
    )
    if (!ok) return
    try {
      removeDraft(actor.id, draftId, updatedAt)
    } catch {
      setError('Server draft deleted. Check your browser storage to clear the local copy.')
      dialog.current?.showModal()
      return
    }
    onDeleted()
  }
  return (
    <>
      <button
        className="link deleteEvent"
        disabled={busy || disabled}
        aria-label={label + ' · ' + title}
        onClick={() => {
          setError('')
          dialog.current?.showModal()
        }}
      >
        <Trash2 /> Delete
      </button>
      <dialog ref={dialog} aria-label={label} className="deleteDialog">
        <div className="stack">
          <h2>{label}?</h2>
          <p>“{title}” will be removed from Club events. This cannot be undone.</p>
          {error && <p role="alert">{error}</p>}
          <div className="row wraprow">
            <button className="btn secondary" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className="btn danger" disabled={busy || !!error} onClick={confirmDelete}>
              {label}
            </button>
          </div>
        </div>
      </dialog>
    </>
  )
}

export function Organizer() {
  const { events, actor, navigate, open, drafts, workspace } = useApp()
  const [, refresh] = useState(0)
  const reload = () => refresh((n) => n + 1)
  useEffect(() => {
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [])
  const browserDrafts = workspace?.canCreate
    ? newDrafts(actor.id).filter((draft) => !draft.form.clubId || draft.form.clubId === workspace.id)
    : []
  const shared = drafts
    .filter((d) => d.id.startsWith('new-'))
    .map((d) => ({
      key: d.id,
      draftId: d.id,
      updatedAt: browserDrafts.find((x) => x.id === d.id)?.updatedAt,
      event: {
        ...d,
        id: 0,
        revision: 1,
        status: 'Draft',
        site: { thumbnail: '', banner: '' },
        taken: 0,
        capacity: 0,
      },
      incomplete: true,
      version: d.version,
      resume: () => navigate('New event', d.id),
    }))
  const unfinished = browserDrafts
    .filter((local) => !drafts.some((d) => d.id === local.id))
    .map(({ id, form, updatedAt }) => ({
      key: id,
      version: 0,
      draftId: id,
      updatedAt,
      event: form,
      incomplete: true,
      resume: () => navigate('New event', id),
    }))
  const clubEvents = events
    .filter((event) => event.canManage)
    .map((event) => {
      const incomplete = event.status === 'Draft'
      const draftId = 'event-' + event.id
      const draft = readDraft(actor.id, draftId)
      const synced = drafts.find((d) => d.id === draftId)
      return {
        key: String(event.id),
        version: synced?.version ?? 0,
        draftId,
        updatedAt: draft?.updatedAt,
        event:
          incomplete && synced
            ? {
                ...event,
                title: synced.title,
                venue: synced.venue,
                day: synced.day,
                art: synced.art,
              }
            : incomplete && draft?.form?.revision === event.revision
              ? draft.form
              : event,
        incomplete,
        resume: () => open(event.id),
      }
    })
  return (
    <section className="stack">
      <div className="row apart">
        <h2>{actor.club}</h2>
        {workspace?.canCreate && <button className="btn" onClick={() => navigate('New event')}>
          <Plus /> New event
        </button>}
      </div>
      {!unfinished.length && !shared.length && !clubEvents.length && <p>No events assigned.</p>}
      {[...unfinished, ...shared, ...clubEvents].map(
        ({ key, draftId, updatedAt, version, event: e, incomplete, resume }) => (
          <article className="box row clubListing" key={key}>
            <button className="row apart listing" onClick={resume}>
              <div className="row">
                <div className="tile">
                  <Art art={e.art} image={e.site.thumbnail || e.site.banner} />
                </div>
                <div>
                  <h3>{e.title.trim() || 'Untitled event'}</h3>
                  {(e.day || e.venue) && (
                    <p>{[e.day && date(e.day), e.venue].filter(Boolean).join(' · ')}</p>
                  )}
                  {!incomplete && (
                    <small>
                      {e.taken} of {e.capacity} places filled
                    </small>
                  )}
                </div>
              </div>
              <div className="row">
                <Badge text={incomplete ? 'Incomplete' : e.status} />
                <ChevronRight />
              </div>
            </button>
            <DeleteEvent
              version={version}
              key={[e.revision, e.status, updatedAt, version].join('-')}
              event={e}
              draftId={draftId}
              updatedAt={updatedAt}
              onDeleted={reload}
            />
          </article>
        ),
      )}
    </section>
  )
}
function Reschedule({ event, session }: { event: number; session: Round }) {
  const { send, busy } = useApp()
  const [base, load] = useState<Round>()
  const stale = base && base.revision !== session.revision
  return (
    <details onToggle={(toggle) => load(toggle.currentTarget.open ? session : undefined)}>
      <summary>Reschedule</summary>
      {base && (
        <form key={base.revision} className="stack" onSubmit={async (submit) => {
          submit.preventDefault()
          const form = submit.currentTarget
          if (await send('move', { event, round: base.id, revision: base.revision, ...fields(form) }, 'Session moved'))
            form.closest('details')?.removeAttribute('open')
        }}>
          {stale && <div className="notice warn">
            The session moved to {range(session)}.{' '}
            <button type="button" className="link" onClick={() => load(session)}>Load latest schedule</button>
          </div>}
          <label>New start<input name="begins" type="datetime-local" defaultValue={base.begins} required /></label>
          <label>New end<input name="ends" type="datetime-local" defaultValue={base.ends} required /></label>
          <label>Resolve conflicts by<input name="expires" type="datetime-local" required /></label>
          <button className="btn secondary" disabled={busy || !!stale}>Move and notify roster</button>
        </form>
      )}
    </details>
  )
}

export function ClubDetail({ event: e }: { event: Event }) {
  const { actor, roster, teams, accounts, send, busy, now } = useApp()

  const [student, pick] = useState('')
  const people = roster.filter((r) => r.event === e.id)
  const competing = people.some((r) => r.student === actor.id && r.duty === 'Participant')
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
                      .filter((a) => a.role === 'Student' && a.id !== actor.id)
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
                  {!s.published && (competing ? (
                    <p>Another organizer must shortlist this round when you are competing.</p>
                  ) : (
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
                  ))}
                  <Reschedule event={e.id} session={s} />
                  {now < s.ends && <VenueChange event={e} round={s} />}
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
                            {r.duty} · {r.rollNumber || roll(r.student)}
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
