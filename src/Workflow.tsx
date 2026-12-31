import { useState } from 'react'
import { Check, Clock3 } from 'lucide-react'
import { useApp, date, fields, span, stamp, type Case } from './model'

export function Badge({ text }: { text: string }) {
  const tone = ['Live', 'Present', 'Approved', 'Open', 'Registered', 'Attendance granted'].includes(
    text,
  )
    ? 'green'
    : ['Rejected', 'Absent', 'Full'].includes(text)
      ? 'red'
      : ['Pending', 'Changes', 'Partial', 'Forming'].includes(text) || text.includes('conflict')
        ? 'orange'
        : ''
  return <span className={'badge ' + tone}>{text}</span>
}
export function CaseCard({ request: q }: { request: Case }) {
  const { actor, send, busy, events } = useApp()
  const [status, change] = useState('Approved')
  const [edit, toggle] = useState(false)
  const event = events.find((e) => e.id === q.event)!
  const faculty = actor.role === 'Instructor'
  const student = actor.role === 'Student'
  return (
    <section className="box stack case">
      {!student && (
        <div>
          <small>
            {event.club} · {event.title} · {event.venue}
          </small>
          <h3>{q.name}</h3>
          <p>
            {q.duty} · {date(q.day)} · {span(q.dutyStart, q.dutyEnd)}
          </p>
        </div>
      )}
      <div className="row apart">
        <div>
          <b>{q.course}</b>
          <p>
            {q.kind} · {span(q.start, q.end)}
          </p>
        </div>
        <Badge text={q.status} />
      </div>
      <p className="row">
        <Clock3 />
        Requested overlap · {span(q.overlapStart, q.overlapEnd)}
      </p>
      <div className="notice">
        <b>Request</b>
        <p>{q.note}</p>
        {q.allowedStart && (
          <p>
            <b>Permitted</b> · {span(q.allowedStart, q.allowedEnd!)}
          </p>
        )}
        {q.reason && <p>Reviewer · {q.reason}</p>}
      </div>
      {actor.role === 'Reviewer' && q.status === 'Pending' && (
        <form
          className="stack"
          onSubmit={(ev) => {
            ev.preventDefault()
            send(
              'decide',
              { request: q.id, ...fields(ev.currentTarget) },
              'Decision sent to the student and club',
            )
          }}
        >
          <label>
            Permission decision
            <select name="status" value={status} onChange={(ev) => change(ev.target.value)}>
              <option value="Approved">Approve requested time</option>
              <option value="Partial">Approve part of the time</option>
              <option value="Changes">Request modifications</option>
              <option value="Rejected">Reject</option>
            </select>
          </label>
          {status === 'Partial' && (
            <div className="pair">
              {['start', 'end'].map((k) => (
                <label key={k}>
                  {k === 'start' ? 'From' : 'Until'}
                  <input
                    type="time"
                    name={k}
                    required
                    min={q.overlapStart}
                    max={q.overlapEnd}
                    defaultValue={k === 'start' ? q.overlapStart : q.overlapEnd}
                  />
                </label>
              ))}
            </div>
          )}
          <label>
            Reason
            <input
              name="reason"
              maxLength={500}
              required={status !== 'Approved'}
              placeholder={status === 'Approved' ? 'Optional note' : 'Explain the decision'}
            />
          </label>
          <button className="btn" disabled={busy}>
            Send decision
          </button>
        </form>
      )}
      {q.allowedStart && (
        <div className="row apart">
          Participation
          <Badge text={q.present} />
        </div>
      )}
      {q.outcome && (
        <div className="notice">
          <b>{q.outcome}</b>
          <p>{q.explanation}</p>
          {q.outcome !== 'No adjustment' && (
            <small>
              {q.recorded ? 'Instructor confirmed record update' : 'Record update pending'}
            </small>
          )}
        </div>
      )}
      {q.correction && (
        <div className="notice warn">
          <b>Correction requested</b>
          <p>{q.correction}</p>
        </div>
      )}
      {faculty && q.present === 'Unverified' && (
        <p>The club must confirm participation before you can decide.</p>
      )}
      {faculty && q.present !== 'Unverified' && (!q.outcome || q.correction) && (
        <form
          className="stack"
          onSubmit={(ev) => {
            ev.preventDefault()
            send('result', { request: q.id, ...fields(ev.currentTarget) }, 'Course decision saved')
          }}
        >
          <label>
            Course outcome
            <select name="outcome" defaultValue={q.outcome || 'No adjustment'}>
              {[
                'No adjustment',
                'Attendance granted',
                'Session excluded',
                'Authorized absence',
                'Make-up session',
              ]
                .filter((k) => q.present === 'Present' || k === 'No adjustment')
                .map((k) => (
                  <option key={k}>{k}</option>
                ))}
            </select>
          </label>
          <label>
            Explanation or make-up arrangements
            <textarea name="explanation" required maxLength={500} />
          </label>
          <button className="btn" disabled={busy}>
            {q.correction ? 'Resolve correction' : 'Issue outcome'}
          </button>
        </form>
      )}
      {faculty && q.outcome && !q.recorded && !q.correction && (
        <>
          <small>
            Update your course records separately. This demo has no link to the institute’s systems.
          </small>
          <button
            className="btn secondary"
            disabled={busy}
            onClick={() => send('record', { request: q.id }, 'Record update confirmed')}
          >
            <Check /> I updated the course record
          </button>
        </>
      )}
      {student &&
        q.outcome &&
        !q.correction &&
        (edit ? (
          <form
            className="stack"
            onSubmit={async (ev) => {
              ev.preventDefault()
              if (
                await send(
                  'correct',
                  { request: q.id, ...fields(ev.currentTarget) },
                  'Correction requested',
                )
              )
                toggle(false)
            }}
          >
            <label>
              What needs to change?
              <textarea name="note" required maxLength={500} />
            </label>
            <button className="btn" disabled={busy}>
              Send correction
            </button>
          </form>
        ) : (
          <button className="link" onClick={() => toggle(true)}>
            Request correction
          </button>
        ))}
      <details>
        <summary>Decision history</summary>
        {q.log.map((l) => (
          <div className="entry" key={l.id}>
            <small>
              {stamp(l.created)} IST · {l.name}
            </small>
            <p>{l.detail}</p>
          </div>
        ))}
      </details>
    </section>
  )
}
