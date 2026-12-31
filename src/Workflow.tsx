import { useEffect, useState } from 'react'
import { CheckCircle2, Ticket, CalendarClock, TriangleAlert } from 'lucide-react'
import { useApp, roll, instant, range, type Event, type Place, type Hit, type Round } from './model'

export function Badge({ text }: { text: string }) {
  const tone = ['Live', 'Open', 'Registered', 'Confirmed', 'Verified'].includes(text)
    ? 'green'
    : ['Cancelled', 'Revoked', 'Full', 'Declined'].includes(text)
      ? 'red'
      : ['Pending', 'Changes', 'Forming', 'Resolve', 'Offered', 'Conflict'].includes(text)
        ? 'orange'
        : ''
  return <span className={'badge ' + tone}>{text}</span>
}
function overlapMinutes(slot: Round, hit: Hit) {
  const start = slot.begins > hit.begins ? slot.begins : hit.begins
  const end = slot.ends < hit.ends ? slot.ends : hit.ends
  return (Date.parse(end + '+05:30') - Date.parse(start + '+05:30')) / 60000
}
export function Block({ slot }: { slot: Round }) {
  const { open } = useApp()
  return (
    <div className="notice warn stack">
      <b className="row">
        <TriangleAlert />
        Schedule conflict
      </b>
      {slot.hits.map((h) => (
        <div key={h.id}>
          <strong>{h.title}</strong>
          <p>
            {range(h)} · {overlapMinutes(slot, h)} min overlap
          </p>
          <button className="link" onClick={() => open(h.event)}>
            View existing registration
          </button>
        </div>
      ))}
      <p>Resolve the existing commitment before joining this live session.</p>
    </div>
  )
}
function TicketPass({ code, id }: { code: string; id: number }) {
  const { actor } = useApp()
  const [url, set] = useState('')
  useEffect(() => {
    let active = true
    import('qrcode')
      .then((q) =>
        q.default.toDataURL(id + ':' + code, { width: 260, margin: 2, color: { dark: '#15132f' } }),
      )
      .then((data) => {
        if (active) set(data)
      })
    return () => {
      active = false
    }
  }, [id, code])
  return (
    <div className="pass">
      <div>
        <b className="row">
          <Ticket /> Entry pass
        </b>
        <h3>{actor.name}</h3>
        <small>{roll(actor.id)}</small>
        <strong className="passcode">{code}</strong>
        <p>Show your pass and campus ID at the gate.</p>
        <button
          className="link"
          onClick={async (ev) => {
            const button = ev.currentTarget
            try {
              await navigator.clipboard.writeText(code)
              button.textContent = 'Copied'
            } catch {
              button.textContent = 'Select the code above to copy'
            }
          }}
        >
          Copy pass code
        </button>
      </div>
      {url && <img src={url} alt="QR for the displayed entry pass" />}
    </div>
  )
}
export function Clashes({ slot }: { slot: Place | Round }) {
  const { sessions } = useApp()
  const warnings = sessions.filter(
    (s) => s.day + 'T' + s.start < slot.ends && s.day + 'T' + s.end > slot.begins,
  )
  if (!warnings.length || slot.mode === 'Asynchronous') return null
  return (
    <div className="notice warn">
      <b className="row">
        <CalendarClock />
        Class overlap · private
      </b>
      {warnings.map((s) => (
        <p key={s.id}>
          {s.course} · {s.kind} · {s.start}–{s.end}
        </p>
      ))}
      <small>
        A class overlap alone won't block registration. Your instructor decides attendance.
      </small>
    </div>
  )
}
export function Passes({ event: e }: { event: Event }) {
  const { roster, send, busy } = useApp()
  const r = roster.find((r) => r.event === e.id)!
  const [switching, show] = useState<number>()
  return (
    <>
      {r.places.map((p) => (
        <section key={p.id} className="stack divider">
          <div className="row apart">
            <h3>{p.label}</h3>
            <Badge
              text={
                p.scan?.revoked ? 'Revoked' : p.scan ? 'Verified' : p.closed ? 'Ended' : p.status
              }
            />
          </div>
          <small>
            {range(p)} · {p.venue} · {p.mode}
          </small>
          {p.scan ? (
            <div className="notice">
              <b className="row">
                <CheckCircle2 />
                {p.scan.revoked ? 'Arrival revoked' : 'Arrival verified'} ·{' '}
                {instant(p.scan.arrival)}
              </b>
              <p>
                {p.scan.revoked
                  ? 'This check-in has been removed from active class lists.'
                  : 'Your arrival is recorded. Your instructor decides academic attendance separately.'}
              </p>
              <small>Report errors to {e.contact}</small>
            </div>
          ) : p.code ? (
            <TicketPass id={p.id} code={p.code} />
          ) : null}
          {p.expires && e.status === 'Live' && !p.closed && (
            <div className="notice warn stack">
              <b>Choose by {instant(p.expires)}</b>
              {p.hits.map((h) => (
                <p key={h.id}>
                  Overlaps {h.title} · {range(h)}
                </p>
              ))}
              {switching === p.id ? (
                <>
                  <p>
                    Switching withdraws your conflicting registrations, including team places. Your
                    teammates may need replacements.
                  </p>
                  <div className="row wraprow">
                    <button
                      className="btn danger"
                      disabled={busy}
                      onClick={() =>
                        send(
                          'choose',
                          {
                            event: e.id,
                            place: p.id,
                            accept: true,
                            release: p.hits.map((h) => h.id),
                          },
                          'Schedule updated',
                        )
                      }
                    >
                      Confirm switch
                    </button>
                    <button className="link" onClick={() => show(undefined)}>
                      Go back
                    </button>
                  </div>
                </>
              ) : (
                <div className="row wraprow">
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() =>
                      p.hits.length
                        ? show(p.id)
                        : send(
                            'choose',
                            { event: e.id, place: p.id, accept: true },
                            'Place confirmed',
                          )
                    }
                  >
                    {p.hits.length ? 'Switch to this round' : 'Accept place'}
                  </button>
                  <button
                    className="btn secondary"
                    disabled={busy}
                    onClick={() =>
                      send('choose', { event: e.id, place: p.id, accept: false }, 'Place declined')
                    }
                  >
                    Decline place
                  </button>
                </div>
              )}
            </div>
          )}
          {!p.closed && p.status === 'Confirmed' && <Clashes slot={p} />}
        </section>
      ))}
    </>
  )
}
