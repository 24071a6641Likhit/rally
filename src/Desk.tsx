import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ScanLine,
  Users,
  Camera,
  Clock3,
} from 'lucide-react'
import {
  useApp,
  roll,
  time,
  date,
  span,
  instant,
  fields,
  range,
  type Meeting,
  type Place,
  type Row,
} from './model'
import { Badge } from './Workflow'

function Evidence({ meeting: m }: { meeting: Meeting }) {
  const [query, search] = useState('')
  const people = m.students.filter((p) =>
    (p.name + ' ' + roll(p.student)).toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <section className="sheet panel stack">
      <div className="row apart">
        <div>
          <div className="overline">
            {m.kind} · SECTION {m.section}
          </div>
          <h3>{m.course}</h3>
          <p>
            {span(m.start, m.end)} · {date(m.day)}
          </p>
        </div>
        <Badge text={m.cancelled ? 'Cancelled' : m.students.length + ' checked in'} />
      </div>
      <p className="guide">
        A check-in verifies arrival. Overlap uses the remaining event schedule and cannot establish
        continuous presence. Use your usual attendance register.
      </p>
      {m.students.length > 0 && (
        <input
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Find by name or roll number"
          aria-label="Search checked-in students"
        />
      )}
      {people.map((p) => (
        <article key={p.student} className="stack evidence">
          <div className="row apart">
            <div>
              <h4>{p.name}</h4>
              <small>{roll(p.student)}</small>
            </div>
            <Badge text="Verified" />
          </div>
          {p.sources.map((s) => (
            <div className="evidenceDetail" key={s.scan}>
              <div>
                <b>
                  {s.title} · {s.label}
                </b>
                <p>
                  {s.club} · {s.duty}
                </p>
                <small>
                  {instant(s.scheduled)} – {instant(s.finish)} IST
                </small>
              </div>
              <div className="pair">
                <div>
                  <small>Arrival</small>
                  <b>{instant(s.arrival)}</b>
                </div>
                <div>
                  <small>{s.full ? 'Full' : 'Partial'} scheduled overlap</small>
                  <b>
                    {span(s.begins.slice(11), s.ends.slice(11))} ·{' '}
                    {(Date.parse(s.ends + 'Z') - Date.parse(s.begins + 'Z')) / 60000} min
                  </b>
                </div>
              </div>
              {s.changed && <small>Corrected · {instant(s.changed)}</small>}
            </div>
          ))}
        </article>
      ))}
      {!people.length && (
        <div className="empty">
          <Users />
          <p>
            {query ? 'No students match your search.' : 'No matching arrivals for this period.'}
          </p>
        </div>
      )}
      {m.removed.length > 0 && (
        <details>
          <summary>Corrected entries ({m.removed.length})</summary>
          {m.removed.map((s) => (
            <p key={s.scan}>
              {s.name} · {s.title} · removed {s.changed && instant(s.changed)}
            </p>
          ))}
        </details>
      )}
    </section>
  )
}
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
    <section className="stack">
      <div className="row apart wraprow">
        <div>
          <div className="overline">Instructor workspace</div>
          <h2>My classes</h2>
        </div>
        <div className="row wraprow datepicker">
          <button className="icon ghost" aria-label="Previous day" onClick={() => offset(-1)}>
            <ChevronLeft />
          </button>
          <input
            value={day}
            aria-label="Class date"
            type="date"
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
      <div className="row apart wraprow">
        <strong>
          {date(day, true)} · {periods.length} periods
        </strong>
        <small aria-live="polite">
          {offline ? 'Offline · last update' : 'Updated'} {synced}
        </small>
      </div>
      <div className="deskLayout">
        <section className="sheet periodList">
          {periods.map((m) => (
            <button
              key={m.id}
              className={m.id === current?.id ? 'chosen' : ''}
              onClick={() => pick(m.id)}
            >
              <div className="row apart">
                <small>{span(m.start, m.end)}</small>
                <span className="row">
                  <Users />
                  {m.students.length}
                </span>
              </div>
              <b>{m.course}</b>
              <small>
                {m.cancelled ? 'Cancelled' : m.kind} · Section {m.section} · Segments {m.segment}
              </small>
            </button>
          ))}
          {!periods.length && (
            <div className="empty">
              <CalendarDays />
              <p>No classes scheduled.</p>
            </div>
          )}
        </section>
        {current ? (
          <Evidence key={current.id} meeting={current} />
        ) : (
          <section className="sheet empty">
            <BookOpen />
            <p>Choose another date to review your classes.</p>
          </section>
        )}
      </div>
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
  const slots = events.flatMap((e) =>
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
          Student
          <select value={active} onChange={(e) => choose(+e.target.value)}>
            <option value={0}>Choose from the roster</option>
            {list.map(({ p, r }) => (
              <option key={p.id} value={p.id}>
                {r.name}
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
                {person.r.name} · {roll(person.r.student)}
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
        {list.map(({ r, p }) => (
          <button className="row apart rosterline" key={p.id} onClick={() => choose(p.id)}>
            <div>
              <b>{r.name}</b>
              <small>
                {roll(r.student)} · {r.duty}
              </small>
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
        {!list.length && <p>No assigned students.</p>}
      </section>
    </div>
  )
}
export function CalendarAdmin() {
  const { sessions, now, accounts, busy, send } = useApp()
  return (
    <section className="stack proposal">
      <h2>Academic calendar</h2>
      <details className="sheet panel">
        <summary>Advance the shared demo clock</summary>
        <form
          className="stack"
          onSubmit={(ev) => {
            ev.preventDefault()
            send('advance', fields(ev.currentTarget), 'Demo clock advanced')
          }}
        >
          <p>
            All roles use this simulated IST clock. It only moves forward. Advancing can close gates
            and expire offers.
          </p>
          <input type="datetime-local" name="now" min={now} required aria-label="New demo time" />
          <button className="btn" disabled={busy}>
            <Clock3 />
            Advance clock
          </button>
        </form>
      </details>
      <p>Changing a dated class recalculates the relevant check-ins for its enrolled students.</p>
      {sessions.map((s) => (
        <details className="sheet panel" key={JSON.stringify(s)}>
          <summary>
            {s.course} · {date(s.day)} · {s.start} {s.cancelled ? ' · Cancelled' : ''}
          </summary>
          <form
            className="stack"
            onSubmit={(ev) => {
              ev.preventDefault()
              const f = fields(ev.currentTarget)
              send('meeting', { ...f, meeting: s.id, cancelled: !!f.cancelled }, 'Class updated')
            }}
          >
            <label>
              Instructor
              <select name="instructor" defaultValue={s.instructor}>
                {accounts
                  .filter((a) => a.role === 'Instructor')
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Date
              <input type="date" name="day" defaultValue={s.day} required />
            </label>
            <div className="pair">
              <label>
                Start
                <input type="time" name="start" required defaultValue={s.start} />
              </label>
              <label>
                End
                <input type="time" name="end" required defaultValue={s.end} />
              </label>
            </div>
            <label className="check">
              <input type="checkbox" name="cancelled" defaultChecked={!!s.cancelled} />
              Class cancelled
            </label>
            <button className="btn" disabled={busy}>
              Update class
            </button>
          </form>
        </details>
      ))}
    </section>
  )
}
