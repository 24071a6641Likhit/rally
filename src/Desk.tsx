import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, ScanLine, Camera } from 'lucide-react'
import {
  useApp,
  roll,
  time,
  date,
  span,
  instant,
  range,
  type Place,
  type Row,
} from './model'
import { Badge } from './Workflow'

export function Faculty() {
  const { classes, now, synced, offline } = useApp()
  const today = now.slice(0, 10)
  const [chosen, select] = useState('')
  const day = chosen || today
  const [selected, pick] = useState(0)
  const periods = classes.filter((c) => c.day === day)
  const current =
    periods.find((p) => p.id === selected) || periods.find((p) => p.students.length) || periods[0]
  function offset(n: number) {
    select(new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10))
  }
  return (
    <section className="classRoster" aria-label="Class roster">
      <div className="classRosterControls">
        <div>
          <label htmlFor="class-roster-date">Date</label>
          <div className="classRosterDate">
            <button className="icon ghost" aria-label="Previous day" onClick={() => offset(-1)}>
              <ChevronLeft />
            </button>
            <input
              id="class-roster-date"
              type="date"
              value={day}
              onChange={(e) => select(e.target.value)}
            />
            <button className="icon ghost" aria-label="Next day" onClick={() => offset(1)}>
              <ChevronRight />
            </button>
            <button className="btn secondary" onClick={() => select('')}>
              Today
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="class-roster-period">Class</label>
          <select
            id="class-roster-period"
            value={current?.id ?? ''}
            onChange={(e) => pick(Number(e.target.value))}
            disabled={!current}
          >
            {!current && <option value="">No classes scheduled</option>}
            {periods.map((m) => (
              <option key={m.id} value={m.id}>
                {span(m.start, m.end)}, {m.course.replace(/\s*·\s*/g, ' ')}
                {m.cancelled ? ' (Cancelled)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>
      {offline && <small role="status">Offline · last update {synced}</small>}
      {current && (
        <table aria-label="Checked-in students">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Roll no.</th>
            </tr>
          </thead>
          <tbody>
            {current.students.map((student) => (
              <tr key={student.student}>
                <td>{student.name}</td>
                <td>{student.rollNumber || roll(student.student)}</td>
              </tr>
            ))}
            {!current.students.length && (
              <tr>
                <td colSpan={2}>
                  {current.cancelled ? 'Class cancelled.' : 'No checked-in students.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </section>
  )
}

function CameraReader({ found }: { found: (value: string) => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [message, set] = useState('Point your camera at an individual entry pass.')
  useEffect(() => {
    let stop = false,
      timer = 0,
      stream: MediaStream | undefined
    const cleanup = () => {
      stop = true
      window.clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stop || !ref.current) return cleanup()
        const video = ref.current
        video.srcObject = stream
        await video.play()
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        const jsQR = (await import('jsqr')).default
        function read() {
          if (stop) return
          const w = (canvas.width = 480),
            h = (canvas.height = Math.round((480 * video.videoHeight) / video.videoWidth))
          ctx.drawImage(video, 0, 0, w, h)
          const qr = jsQR(ctx.getImageData(0, 0, w, h).data, w, h)
          if (qr && /^\d+:[A-F0-9]{12}$/.test(qr.data)) {
            cleanup()
            found(qr.data)
          } else timer = window.setTimeout(read, 240)
        }
        read()
      } catch {
        cleanup()
        set('Camera unavailable. Select the student and enter the printed pass code.')
      }
    }
    start()
    return cleanup
  }, [])
  return (
    <>
      <video ref={ref} muted playsInline className="camera" />
      <p>{message}</p>
    </>
  )
}
export function Gate() {
  const { events, roster, now } = useApp()
  const slots = events.filter((event) => event.canVerify).flatMap((e) =>
    e.rounds
      .filter((r) => ['In person', 'Hybrid'].includes(r.mode) && e.status === 'Live' && !r.closed)
      .map((r) => ({ ...r, title: e.title })),
  )
  const [id, choose] = useState(0)
  const slot =
    slots.find((s) => s.id === id) || slots.find((s) => s.begins <= now && s.ends > now) || slots[0]
  return (
    <section className="stack">
      <div className="row apart wraprow">
        <div>
          <div className="overline">Verifier workspace</div>
          <h2>Check-in desk</h2>
        </div>
        {slot && (
          <select
            aria-label="Assigned session"
            style={{ maxWidth: 330 }}
            value={slot.id}
            onChange={(e) => choose(+e.target.value)}
          >
            {slots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} · {s.label}
              </option>
            ))}
          </select>
        )}
      </div>
      {!slot ? (
        <p className="empty">No assigned sessions.</p>
      ) : (
        <>
          <p>
            {slot.venue} · {range(slot)}
          </p>
          <GateSession
            key={slot.id}
            list={roster.flatMap((r) =>
              r.places.filter((p) => p.round === slot.id).map((p) => ({ r, p })),
            )}
          />
        </>
      )}
    </section>
  )
}
function GateSession({ list }: { list: { r: Row; p: Place }[] }) {
  const { send, busy } = useApp()
  const [active, pick] = useState(0)
  const [code, setCode] = useState('')
  const [camera, start] = useState(false)
  const [error, warn] = useState('')
  const [query, search] = useState('')
  const term = query.trim().toLowerCase()
  const matches = list.filter(({ r }) =>
    `${r.name} ${r.rollNumber || roll(r.student)}`.toLowerCase().includes(term),
  )
  const person = list.find((x) => x.p.id === active)
  const choose = (id: number, value = '') => {
    pick(id)
    setCode(value)
    start(false)
    warn('')
  }
  return (
    <div className="deskLayout">
      <section className="sheet panel stack">
        <ScanLine />
        <h3>Verify a pass</h3>
        <button className="btn secondary" onClick={() => start(!camera)}>
          <Camera />
          {camera ? 'Close camera' : 'Scan QR code'}
        </button>
        {camera && (
          <CameraReader
            found={(value) => {
              const [id, key] = value.split(':')
              if (!list.some((x) => x.p.id === +id)) {
                start(false)
                warn('Wrong session. Check the pass.')
              } else choose(+id, key)
            }}
          />
        )}
        {error && <p className="notice warn">{error}</p>}
        <label>
          Search roster
          <input
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Name or roll number"
          />
        </label>
        <label>
          Student
          <select value={active} onChange={(e) => choose(+e.target.value)}>
            <option value={0}>Choose from the roster</option>
            {person && !matches.includes(person) && (
              <option value={active} hidden>
                {person.r.name} · {person.r.rollNumber || roll(person.r.student)}
              </option>
            )}
            {matches.map(({ p, r }) => (
              <option key={p.id} value={p.id}>
                {r.name} · {r.rollNumber || roll(r.student)}
              </option>
            ))}
          </select>
        </label>
        {person && (
          <form
            key={person.p.id}
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault()
              if (
                await send('scan', {
                  event: person.r.event,
                  place: active,
                  code,
                  method: 'QR',
                  confirmed: true,
                })
              )
                choose(0)
            }}
          >
            <div className="notice">
              <b>
                {person.r.name} · {person.r.rollNumber || roll(person.r.student)}
              </b>
              <p>
                {person.r.duty} · {range(person.p)}
              </p>
            </div>
            {person.p.canScan ? (
              <>
                <label>
                  Pass code
                  <input
                    required
                    pattern="[0-9A-F]{12}"
                    maxLength={12}
                    value={code}
                    onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
                  />
                </label>
                <label className="check">
                  <input type="checkbox" required />I verified the student’s campus ID in person.
                </label>
                <button className="btn" disabled={busy}>
                  <CheckCircle2 />
                  Confirm arrival
                </button>
              </>
            ) : (
              <p>
                {person.p.scan
                  ? person.p.scan.revoked
                    ? 'Arrival revoked'
                    : 'Already checked in at ' + instant(person.p.scan.arrival)
                  : 'Not eligible at the current time. Check the session and team status.'}
              </p>
            )}
          </form>
        )}
      </section>
      <section className="sheet panel stack">
        <div className="row apart">
          <h3>Session roster</h3>
          <Badge
            text={
              list.filter((x) => x.p.scan && !x.p.scan.revoked).length +
              ' / ' +
              list.length +
              ' arrived'
            }
          />
        </div>
        {matches.map(({ r, p }) => (
          <button className="row apart rosterline" key={p.id} onClick={() => choose(p.id)}>
            <div>
              <b>{r.name}</b>
              <small>
                {r.rollNumber || roll(r.student)} · {r.duty}
              </small>
              {p.scan?.venue && p.scan.venue !== p.venue && <small>Checked in at {p.scan.venue}</small>}
            </div>
            <Badge
              text={
                p.scan?.revoked
                  ? 'Revoked'
                  : p.scan
                    ? time(p.scan.arrival.slice(11))
                    : p.canScan
                      ? 'Ready'
                      : 'Unavailable'
              }
            />
          </button>
        ))}
        {!matches.length && (
          <p>{list.length ? 'No students match your search.' : 'No assigned students.'}</p>
        )}
      </section>
    </div>
  )
}
