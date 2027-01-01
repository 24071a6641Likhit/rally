import { useEffect, useRef, useState } from 'react'
import { fields, instant, useApp, type Event, type EventAlert, type Round } from './model'

type Preview = {
  subject: string
  message: string
  count: number
  previous?: string
  next?: string
  session?: string
}

const audiences = [
  ['Session', 'Confirmed for this session'],
  ['Participants', 'All participants'],
  ['Captains', 'Team captains'],
  ['Volunteers', 'Volunteers'],
  ['Staff', 'Assigned gate staff and event staff'],
  ['Roster', 'Entire roster'],
]

function AlertForm({
  event,
  session,
  pending,
}: {
  event: Event
  session?: Round
  pending?: EventAlert
}) {
  const { requestHeaders, send, busy, now } = useApp()
  const [review, setReview] = useState<{ input: object; result: Preview }>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const request = useRef<AbortController>(undefined)
  const submissionId = useRef<string>(undefined)
  const mode = session ? 'changeVenue' : pending ? 'editUrgent' : 'urgentAnnounce'
  const initial = session ? 'Session' : (pending?.audience ?? 'Roster')
  const [audience, chooseAudience] = useState(initial)
  useEffect(() => () => request.current?.abort(), [])
  const staleVenue =
    !!session &&
    !event.rounds.some(
      (item) =>
        item.id === session.id &&
        item.revision === session.revision &&
        item.venueRevision === session.venueRevision,
    )

  async function preview(form: HTMLFormElement) {
    const values = fields(form)
    const input = session
      ? {
          ...values,
          event: event.id,
          round: session.id,
          revision: session.revision,
          venueRevision: session.venueRevision,
        }
      : {
          ...values,
          event: event.id,
          round: values.round ? Number(values.round) : undefined,
          ...(pending && { alert: pending.id, revision: pending.revision }),
          ...(!pending && { requestId: (submissionId.current ??= crypto.randomUUID()) }),
        }
    setReview(undefined)
    setLoading(true)
    setError('')
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    try {
      const response = await fetch('/api/alerts/preview', {
        method: 'POST',
        headers: { ...requestHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, action: mode }),
        signal: controller.signal,
      })
      const data = await response.json()
      if (!response.ok) throw Error(data.error || 'Could not preview recipients.')
      if (!controller.signal.aborted) setReview({ input, result: data })
    } catch (err) {
      if (!controller.signal.aborted)
        setError(err instanceof Error ? err.message : 'Could not preview recipients.')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  return (
    <form
      className="stack"
      onChange={() => {
        request.current?.abort()
        submissionId.current = undefined
        setLoading(false)
        setReview(undefined)
      }}
      onSubmit={async (submit) => {
        submit.preventDefault()
        const form = submit.currentTarget
        if (!review) return void preview(form)
        if (await send(mode, { ...review.input, expectedCount: review.result.count })) {
          setReview(undefined)
          if (session) form.closest('details')?.removeAttribute('open')
          if (!pending && !session) {
            submissionId.current = undefined
            form.reset()
            chooseAudience(initial)
          }
        } else {
          setReview(undefined)
        }
      }}
    >
      {session ? (
        <>
          <p>Current location · {session.venue}</p>
          <label>
            New location
            <input name="venue" required maxLength={90} />
          </label>
          <label>
            Reason
            <textarea name="reason" required maxLength={500} />
          </label>
          <small>
            Everyone confirmed for this session and assigned gate staff receive the change.
          </small>
        </>
      ) : (
        <>
          <label>
            Subject
            <input name="subject" required maxLength={100} defaultValue={pending?.subject} />
          </label>
          <label>
            Message
            <textarea name="message" required maxLength={1000} defaultValue={pending?.message} />
          </label>
          <label>
            Send at (IST), or leave blank to send now
            <input name="due" type="datetime-local" min={now} defaultValue={pending?.due} />
          </label>
        </>
      )}
      <label>
        {session ? 'Also notify' : 'Recipients'}
        <select
          name="audience"
          value={audience}
          onChange={(change) => chooseAudience(change.target.value)}
          disabled={loading || busy}
        >
          {audiences.map(([value, label]) => (
            <option key={value} value={value}>
              {session && value === 'Session' ? 'Session recipients only' : label}
            </option>
          ))}
        </select>
      </label>
      {!session && audience === 'Session' && (
        <label>
          Session
          <select name="round" required defaultValue={pending?.round ?? ''}>
            <option value="">Choose a session</option>
            {event.rounds.map((round) => (
              <option key={round.id} value={round.id}>
                {round.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {staleVenue && (
        <p role="status">
          The session changed. Close and reopen this form to use the latest schedule.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {review && (
        <div className="notice stack" role="status">
          <strong>{review.result.subject}</strong>
          {review.result.session && (
            <small>
              {review.result.session} · {review.result.previous} → {review.result.next}
            </small>
          )}
          <p>{review.result.message}</p>
          <p>
            {review.result.count} recipients through the Rally inbox, with email where available.
          </p>
          {!session && <small>Scheduled alerts use the current audience when they are sent.</small>}
        </div>
      )}
      <button className="btn" disabled={busy || loading || staleVenue}>
        {loading
          ? 'Checking recipients…'
          : !review
            ? 'Preview alert'
            : session
              ? 'Move venue and notify'
              : pending
                ? 'Save scheduled alert'
                : 'Queue urgent alert'}
      </button>
    </form>
  )
}

export function VenueChange({ event, round }: { event: Event; round: Round }) {
  const [base, setBase] = useState<Round>()
  return (
    <details onToggle={(toggle) => setBase(toggle.currentTarget.open ? round : undefined)}>
      <summary>Change venue and notify</summary>
      {base && <AlertForm event={event} session={base} />}
    </details>
  )
}

export function UrgentAnnouncements({ event }: { event: Event }) {
  const { send, busy, now } = useApp()
  return (
    <section className="stack" aria-label="Urgent announcements">
      <h3>Urgent announcements</h3>
      <details className="sheet panel">
        <summary>New urgent announcement</summary>
        <AlertForm event={event} />
      </details>
      {(event.alerts ?? []).map((alert) => {
        const pending =
          !alert.published && !alert.cancelled && !alert.supersededBy && alert.due > now
        const followUp = alert.canFollowUp
        return (
          <details key={alert.id + ':' + alert.revision} className="sheet panel">
            <summary>
              {alert.subject} ·{' '}
              {alert.cancelled
                ? 'Cancelled'
                : alert.supersededBy
                  ? 'Superseded'
                  : alert.published
                    ? 'Sent to inbox'
                    : 'Scheduled'}
            </summary>
            <p>{alert.message}</p>
            <small>
              Created by {alert.author} · {alert.published ? 'Sent' : 'Due'}{' '}
              {instant(alert.published || alert.due)} IST
            </small>
            {alert.editor && alert.editedAt && (
              <small>
                Edited by {alert.editor} · {instant(alert.editedAt)} IST
              </small>
            )}
            {pending && (
              <>
                <AlertForm event={event} pending={alert} />
                <button
                  className="link"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm('Cancel this scheduled alert?'))
                      void send('cancelUrgent', { alert: alert.id, revision: alert.revision })
                  }}
                >
                  Cancel scheduled alert
                </button>
              </>
            )}
            {!!alert.recipients.length && (
              <div className="stack">
                <p>
                  {alert.recipients.filter((item) => item.acknowledged).length} of{' '}
                  {alert.recipients.length} acknowledged
                </p>
                <div className="tableScroll">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Recipient</th>
                        <th scope="col">Email</th>
                        <th scope="col">Acknowledgment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alert.recipients.map((item) => (
                        <tr key={item.person}>
                          <td>{item.name}</td>
                          <td>
                            {item.status === 'Accepted'
                              ? 'Accepted by mail provider'
                              : item.status === 'Uncertain'
                                ? 'Uncertain · review delivery'
                                : item.status}
                            {item.reminderRequested
                              ? ' · Reminder after initial delivery'
                              : item.generation > 1
                                ? ' · Follow-up'
                                : ''}
                          </td>
                          <td>
                            {item.acknowledged ? instant(item.acknowledged) + ' IST' : 'Pending'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {followUp && (
                  <button
                    className="btn secondary"
                    disabled={busy}
                    onClick={() =>
                      void send('followUpAlert', { alert: alert.id, revision: alert.revision })
                    }
                  >
                    Remind unacknowledged recipients
                  </button>
                )}
              </div>
            )}
          </details>
        )
      })}
    </section>
  )
}
