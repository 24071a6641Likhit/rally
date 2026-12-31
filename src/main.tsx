import { io } from 'socket.io-client'
import { motion, MotionConfig } from 'motion/react'
import { Gate, Faculty, CalendarAdmin } from './Desk'
import { instant } from './model'
import { useEffect, useRef, useState, lazy, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  ChevronDown,
  Check,
  X,
  ArrowRight,
  UserRound,
  Bookmark,
  Compass,
  CalendarDays,
  Clock3,
} from 'lucide-react'
import { Context, initials, stamp, useApp, type State } from './model'
import { MyEvents, Timetable } from './Student'
import { Discover, Microsite } from './Microsite'
const Studio = lazy(() => import('./Studio').then((m) => ({ default: m.Studio })))
const JudgeDesk = lazy(() => import('./Studio').then((m) => ({ default: m.JudgeDesk })))
const StaffDesk = lazy(() => import('./Studio').then((m) => ({ default: m.StaffDesk })))
import { Organizer, Review } from './Staff'
import './style.css'
import './hybrid.css'
import '@fontsource-variable/inter'
import '@fontsource/ibm-plex-mono/500.css'
import './editorial.css'

const icons: Record<string, ReactNode> = {
  Discover: <Compass />,
  'My events': <CalendarDays />,
  'My schedule': <Clock3 />,
  Saved: <Bookmark />,
}
const pages = {
  Student: ['Discover', 'My events', 'My schedule', 'Saved'],
  Organizer: ['Club events', 'New event'],
  Reviewer: ['Proposals', 'Academic calendar'],
  Verifier: ['Check-in desk'],
  Instructor: ['My classes'],
  Judge: ['Assignments'],
  Staff: ['Event staff'],
}
function Modal({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { dismiss } = useApp()
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={dismiss}
      onClick={(ev) => {
        if (ev.target === ref.current) dismiss()
      }}
    >
      <section className="dialogBox">
        <div className="row apart modalTop">
          <h2>{title}</h2>
          <button className="icon ghost" aria-label="Close" onClick={dismiss}>
            <X />
          </button>
        </div>
        {children}
      </section>
      <div id="dialogToast" aria-live="polite" />
    </dialog>
  )
}
function Accounts() {
  const { actor, accounts, switchUser } = useApp()
  return (
    <div className="stack">
      <p>
        Switch demo accounts to follow the same event. All people and records here are fictional.
      </p>
      {['Student', 'Verifier', 'Instructor', 'Organizer', 'Reviewer', 'Judge', 'Staff'].map(
        (role) => (
          <div key={role}>
            <h4>{role}</h4>
            <div className="accountlist">
              {accounts
                .filter((p) => p.role === role)
                .map((p) => (
                  <button
                    key={p.id}
                    className={'box row ' + (p.id === actor.id ? 'selected' : '')}
                    onClick={() => switchUser(p.id)}
                  >
                    <b className="avatar">{initials(p.name)}</b>
                    <span>
                      {p.name}
                      {p.club && <small>{p.club}</small>}
                    </span>
                    {p.id === actor.id && <Check />}
                  </button>
                ))}
            </div>
          </div>
        ),
      )}
    </div>
  )
}
function Inbox() {
  const { notices, send, events, actor, open, navigate } = useApp()
  return (
    <div className="stack">
      {notices.length === 0 && <p>Your inbox is empty.</p>}
      {notices.map((n) => {
        const e = events.find((e) => e.id === n.event)
        return (
          <button
            key={n.id}
            className={'box row apart ' + (n.seen ? '' : 'selected')}
            onClick={async () => {
              if (!n.seen && !(await send('read', { id: n.id }))) return
              if (e && ['Organizer', 'Student'].includes(actor.role)) open(e.id)
              else
                navigate(
                  actor.role === 'Reviewer' && e?.status === 'Pending'
                    ? 'Proposals'
                    : pages[actor.role][0],
                )
            }}
          >
            <div>
              <small>
                {stamp(n.created)} IST {n.seen ? '' : '· New'}
              </small>
              <b>{e?.title}</b>
              <p>{n.message}</p>
            </div>
            <ArrowRight />
          </button>
        )
      })}
    </div>
  )
}
function App() {
  const [synced, sync] = useState('')
  const [state, set] = useState<State>()
  const [path, setPath] = useState(location.pathname + location.search)
  useEffect(() => {
    const back = () => {
      show('')
      setPath(location.pathname + location.search)
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  const [pane, show] = useState<string>('')
  const [busy, working] = useState(false)
  const [error, setError] = useState('')
  const [toast, flash] = useState('')
  const [actor, choose] = useState(sessionStorage.getItem('rally-user') || 'anika')
  const [saved, store] = useState<number[]>([])
  const timer = useRef<number>(0)
  const serial = useRef(0)
  function message(msg: string, bad = false) {
    clearTimeout(timer.current)
    flash(bad ? '' : msg)
    setError(bad ? msg : '')
    timer.current = window.setTimeout(() => {
      flash('')
      setError('')
    }, 5000)
  }
  useEffect(() => {
    const abort = new AbortController()
    let seenVersion = ''
    store(JSON.parse(localStorage.getItem('saved-' + actor) || '[]'))
    async function load() {
      const version = ++serial.current
      try {
        const res = await fetch('/api/state', {
          headers: { 'x-demo-actor': actor, 'x-rally-version': seenVersion },
          signal: abort.signal,
        })
        if (!res.ok) throw Error()
        if (res.status === 204) {
          if (!abort.signal.aborted && version === serial.current) {
            sync(new Date().toLocaleTimeString('en-IN'))
            setError((last) => (last.startsWith('Cannot reach Rally') ? '' : last))
          }
          return
        }
        const data = await res.json()
        if (!abort.signal.aborted && version === serial.current) {
          seenVersion = res.headers.get('x-rally-version') || ''
          set(data)
          sync(new Date().toLocaleTimeString('en-IN'))
          setError((last) => (last.startsWith('Cannot reach Rally') ? '' : last))
        }
      } catch {
        if (!abort.signal.aborted && version === serial.current)
          setError('Cannot reach Rally. Reconnecting…')
      }
    }
    load()
    const refresh = () => {
      if (!document.hidden) load()
    }
    const tick = window.setInterval(refresh, 4500)
    const socket = io({ transports: ['websocket'] })
    socket.on('refresh', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      socket.disconnect()
      abort.abort()
      window.clearInterval(tick)
      window.removeEventListener('focus', refresh)
    }
  }, [actor])
  async function send(action: string, fields: object, success?: string) {
    if (busy) return false
    serial.current++
    working(true)
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-demo-actor': actor },
        body: JSON.stringify({ ...fields, action }),
      })
      const data = await res.json()
      if (!res.ok) {
        message(data.error, true)
        return false
      }
      serial.current++
      set(data.state)
      message(data.result?.message || success || '')
      return true
    } catch {
      message('Connection lost. Refresh before trying again.', true)
      return false
    } finally {
      working(false)
    }
  }
  if (!state) return <main>{error || 'Opening Rally…'}</main>
  const me = state.actor,
    nav = pages[me.role],
    query = new URLSearchParams(location.search),
    view = query.get('view') || '',
    page = nav.includes(view) ? view : nav[0]
  const route = location.pathname.split('/'),
    managing = route[1] === 'manage' && me.role === 'Organizer',
    detail = route[1] === 'events' || managing
  const event = detail
    ? state.events.find((e) => (managing ? String(e.id) === route[2] : e.site.slug === route[2]))
    : undefined
  function go(dest: string) {
    if (location.pathname + location.search !== dest) history.pushState(null, '', dest)
    setPath(dest)
    dismiss()
    window.scrollTo(0, 0)
  }
  function open(id: number) {
    const e = state!.events.find((e) => e.id === id)
    if (e) go(me.role === 'Organizer' ? '/manage/' + id : '/events/' + e.site.slug)
  }
  document.title = (event?.title || page) + ' · Rally'
  function dismiss() {
    show('')
    setError('')
  }
  function navigate(p: string) {
    go(p && p !== nav[0] ? '/?view=' + encodeURIComponent(p) : '/')
  }
  function switchUser(user: string) {
    if (busy) return
    message('')
    if (actor !== user) set(undefined)
    sessionStorage.setItem('rally-user', user)
    choose(user)
    navigate('')
  }
  function save(id: number) {
    const next = saved.includes(id) ? saved.filter((v) => v !== id) : [...saved, id]
    store(next)
    localStorage.setItem('saved-' + actor, JSON.stringify(next))
    message(next.includes(id) ? 'Saved to your events' : 'Removed from saved events')
  }

  const info = (error || toast) && (
    <div className={'toast ' + (error ? 'bad' : '')} role="status">
      {error || toast}
    </div>
  )
  return (
    <Context.Provider
      value={{
        ...state,
        synced,
        offline: error.startsWith('Cannot reach'),
        busy,
        send,
        dismiss,
        open,
        navigate,
        save,
        saved,
        switchUser,
      }}
    >
      <MotionConfig reducedMotion="user">
        <div className={me.role === 'Student' ? 'campus' : 'staff'}>
          <header>
            <div className="wrap topbar">
              <button className="logo" onClick={() => navigate('')}>
                <img src="/mark.svg" alt="" />
                Rally
              </button>
              <nav>
                {nav.map((p) => (
                  <button
                    key={p}
                    aria-current={!detail && page === p ? 'page' : undefined}
                    onClick={() => navigate(p)}
                  >
                    {icons[p]}
                    {p}
                  </button>
                ))}
              </nav>
              <div className="tools row">
                <button
                  className="icon bell ghost"
                  onClick={() => show('Notifications')}
                  aria-label="Notifications"
                >
                  <Bell />
                  {state.notices.some((n) => !n.seen) && <i />}
                </button>
                <button
                  className="row account"
                  aria-label={'Switch demo account, ' + me.name}
                  onClick={() => show('Demo accounts')}
                >
                  <b className="avatar">{initials(me.name)}</b>
                  <span>
                    {me.name}
                    <small>{me.role} · Demo</small>
                  </span>
                  <ChevronDown />
                </button>
              </div>
            </div>
          </header>
          <Suspense fallback={<main className="wrap">Opening workspace…</main>}>
            <motion.main
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="wrap"
              key={actor + path}
            >
              {detail ? (
                event ? (
                  managing ? (
                    <Studio event={event} />
                  ) : (
                    <Microsite event={event} preview={me.role !== 'Student'} />
                  )
                ) : (
                  <div className="empty">
                    <h2>Event unavailable</h2>
                    <p>This link may be private or unpublished for this account.</p>
                    <button className="btn" onClick={() => navigate('')}>
                      Return home
                    </button>
                  </div>
                )
              ) : page === 'Event staff' ? (
                <StaffDesk />
              ) : page === 'Assignments' ? (
                <JudgeDesk />
              ) : page === 'Discover' || page === 'Saved' ? (
                <Discover onlySaved={page === 'Saved'} />
              ) : page === 'My events' ? (
                <MyEvents />
              ) : page === 'My schedule' ? (
                <Timetable />
              ) : page === 'Club events' ? (
                <Organizer />
              ) : page === 'New event' ? (
                <Studio />
              ) : page === 'Check-in desk' ? (
                <Gate />
              ) : page === 'My classes' ? (
                <Faculty />
              ) : page === 'Academic calendar' ? (
                <CalendarAdmin />
              ) : (
                <Review />
              )}
            </motion.main>
          </Suspense>
          <footer className="wrap row apart">
            <span>Rally / Campus demo · {instant(state.now)} IST</span>
            <button className="link" onClick={() => show('Demo accounts')}>
              <UserRound /> Switch demo account
            </button>
          </footer>
          {pane ? (
            <Modal title={pane} key={pane}>
              {pane === 'Notifications' ? (
                <Inbox />
              ) : pane === 'Demo accounts' ? (
                <Accounts />
              ) : null}
              {info}
            </Modal>
          ) : (
            info
          )}
        </div>
      </MotionConfig>
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
