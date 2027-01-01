import { Requests } from './Invitations'
import { SignIn, AccountPanel, Access, claimTab, roleName } from './Accounts'
import { io } from 'socket.io-client'
import { personalWorkspacePath } from './workspaceNavigation'
import { Gate, Faculty } from './Desk'
import { CalendarAdmin, DemoClock } from './Academic'
import { CampusClubs, ClubAnnouncements, ClubMembers, ClubReports, ClubSettings } from './Clubs'
import { instant } from './model'
import { useEffect, useRef, useState, lazy, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  Settings,
  ArrowRight,
  UserRound,
  Bookmark,
  Compass,
  CalendarDays,
  Clock3,
} from 'lucide-react'
import { Context, initials, stamp, useApp, type State, type DraftSummary } from './model'
import { MyEvents, Timetable } from './Student'
import { Discover, Microsite } from './Microsite'
const Studio = lazy(() => import('./Studio').then((m) => ({ default: m.Studio })))
import { Organizer } from './Staff'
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
  Organizer: ['Club events'],
  Verifier: ['Check-in desk'],
  Instructor: ['My classes'],
  Administrator: ['Account access', 'Academic calendar', 'Campus clubs'],
  Member: ['Access request'],
}
function SettingsPage({ section, logout }: { section: string; logout: () => void }) {
  const { actor, invites, navigate, notices } = useApp()
  const incoming = invites.filter((i) => i.student === actor.id).length
  return (
    <section className="settingsPage stack">
      <h1>Settings</h1>
      <div className="settingsGrid">
        <aside aria-label="Settings sections">
          {['Profile', ...(actor.role === 'Student' ? ['Requests'] : []), 'Notifications'].map(
            (name) => {
              const count =
                name === 'Requests'
                  ? incoming
                  : name === 'Notifications'
                    ? notices.filter((n) => !n.seen).length
                    : 0
              return (
                <button
                  className="row apart"
                  key={name}
                  aria-current={section === name ? 'page' : undefined}
                  onClick={() => navigate(name === 'Profile' ? 'Settings' : name)}
                >
                  {name}
                  {count > 0 && <strong>{count}</strong>}
                </button>
              )
            },
          )}
        </aside>
        <div className="stack settingsContent">
          <h2>{section}</h2>
          {section === 'Requests' ? (
            <Requests />
          ) : section === 'Notifications' ? (
            <Inbox />
          ) : (
            <AccountPanel logout={logout} />
          )}
        </div>
      </div>
    </section>
  )
}
function Inbox() {
  const { notices, send, events, actor, open, navigate, invites, busy } = useApp()
  return (
    <div className="stack">
      {notices.length === 0 && <p>Your inbox is empty.</p>}
      {notices.map((n) => {
        const e = events.find((e) => e.id === n.event)
        if (n.alertId)
          return (
            <article key={n.id} className={'box stack ' + (n.seen ? '' : 'selected')}>
              <small>{stamp(n.created)} IST · {n.supersededBy ? 'Superseded' : n.obsolete ? 'Closed' : 'Urgent'}</small>
              <strong>{n.subject}</strong>
              <p>{n.message}</p>
              <div className="row wraprow">
                {n.acknowledged ? <small>Acknowledged</small> : !n.obsolete && (
                  <button className="btn secondary" disabled={busy} onClick={() => void send('acknowledgeAlert', { notice: n.id })}>
                    Acknowledge
                  </button>
                )}
                {e && <button className="link" onClick={async () => {
                  if (n.seen || await send('read', { id: n.id })) open(e.id)
                }}>Open event</button>}
                {!e && n.obsolete && !n.seen && <button className="link" onClick={() =>
                  void send('read', { id: n.id })}>Mark read</button>}
              </div>
            </article>
          )
        return (
          <button
            key={n.id}
            className={'box row apart ' + (n.seen ? '' : 'selected')}
            onClick={async () => {
              if (!n.seen && !(await send('read', { id: n.id }))) return
              if (e && invites.some((i) => i.event === e.id && i.student === actor.id))
                navigate('Requests')
              else if (e && ['Organizer', 'Student'].includes(actor.role)) open(e.id)
              else navigate(pages[actor.role][0])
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
function App({ slot }: { slot: string }) {
  const [synced, sync] = useState('')
  const [state, set] = useState<State>()
  const [path, setPath] = useState(location.pathname + location.search)
  const selector = new URL(path, location.origin).searchParams.get('club') ?? ''
  const requestHeaders = {
    'x-rally-tab': slot,
    ...(selector && { 'x-rally-club': selector }),
  }
  const [loadedSelector, markLoaded] = useState<string>()
  useEffect(() => {
    const back = () => {
      setPath(location.pathname + location.search)
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  const [busy, working] = useState(false)
  const [error, setError] = useState('')
  const [toast, flash] = useState('')
  const [signedOut, signOut] = useState(false)
  const actor = state?.actor.id
  function expired() {
    serial.current++
    set(undefined)
    signOut(true)
  }
  function draftSaved(draft: DraftSummary) {
    set((last) => {
      if (
        !last ||
        last.actor.id !== actor ||
        (last.drafts.find((d) => d.id === draft.id)?.version ?? 0) >= draft.version
      )
        return last
      return { ...last, drafts: [draft, ...last.drafts.filter((d) => d.id !== draft.id)] }
    })
  }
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
    if (signedOut) return
    async function load() {
      const version = ++serial.current
      try {
        const res = await fetch('/api/state', {
          headers: { ...requestHeaders, 'x-rally-version': seenVersion },
          signal: abort.signal,
        })
        if (res.status === 401 && !abort.signal.aborted && version === serial.current)
          return expired()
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
          if (selector && selector !== 'personal' && !data.workspace) {
            const destination = personalWorkspacePath(location.href)
            history.replaceState(null, '', destination)
            setPath(destination)
            return
          }
          set(data)
          markLoaded(selector)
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
      void load()
    }
    const tick = window.setInterval(refresh, 15000)
    const socket = actor ? io({ transports: ['websocket'], auth: { slot }, forceNew: true }) : null
    socket?.on('refresh', refresh)
    socket?.on('draftSaved', refresh)
    socket?.on('connect', refresh)
    socket?.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') refresh()
    })
    socket?.on('connect_error', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      socket?.disconnect()
      abort.abort()
      window.clearInterval(tick)
      window.removeEventListener('focus', refresh)
    }
  }, [actor, slot, selector, signedOut])
  useEffect(() => {
    if (!actor || state?.actor.role !== 'Student') return
    const key = 'saved-' + actor
    try {
      const old = JSON.parse(localStorage.getItem(key) || '[]')
      if (!Array.isArray(old) || !old.length) return
      const ids = state.events.filter((e) => old.includes(e.id)).map((e) => e.id)
      if (ids.length)
        void send('importBookmarks', { ids })
          .then((ok) => {
            if (!ok) return
            const remaining = old.filter((id: number) => !ids.includes(id))
            if (remaining.length) localStorage.setItem(key, JSON.stringify(remaining))
            else localStorage.removeItem(key)
          })
          .catch(() => {})
    } catch {
      /* Browser storage may be disabled. */
    }
  }, [actor, state?.actor.role])
  async function send(action: string, fields: object, success?: string) {
    if (busy) return false
    serial.current++
    working(true)
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...requestHeaders },
        body: JSON.stringify({ ...fields, action }),
      })
      const data = await res.json()
      if (res.status === 401) {
        expired()
        return false
      }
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
  if (signedOut) return <SignIn slot={slot} done={() => location.reload()} />
  if (!state || loadedSelector !== selector) return <main>{error || 'Opening Rally…'}</main>
  const me = state.actor,
    incoming = state.invites.filter((i) => i.student === me.id).length,
    nav =
      state.workspace && me.role === 'Organizer'
          ? [
              'Club events',
              ...(state.workspace.canCreate ? ['New event'] : []),
              'Members',
              'Announcements',
              'Reports',
              ...(state.workspace.role === 'Lead' ? ['Club settings'] : []),
              ...(state.events.some((event) => event.canVerify) ? ['Check-in desk'] : []),
            ]
        : state.workspace && me.role === 'Verifier'
          ? [...(state.events.some((event) => event.canVerify) ? ['Check-in desk'] : []), 'Announcements']
        : me.role === 'Administrator' && state.simulated
          ? [...pages.Administrator, 'Demo clock']
          : pages[me.role],
    query = new URLSearchParams(location.search),
    view = query.get('view') || '',
    settings =
      view === 'Settings'
        ? 'Profile'
        : view === 'Notifications' || (view === 'Requests' && me.role === 'Student')
          ? view
          : null,
    page = settings || (nav.includes(view) ? view : nav[0])
  const route = location.pathname.split('/'),
    managing = route[1] === 'manage',
    detail = route[1] === 'events' || managing
  const event = detail
    ? state.events.find((e) => (managing ? e.canManage && String(e.id) === route[2] : !!e.site.slug && e.site.slug === route[2]))
    : undefined
  function go(dest: string) {
    if (location.pathname + location.search !== dest) history.pushState(null, '', dest)
    setPath(dest)
    setError('')
    window.scrollTo(0, 0)
  }
  function open(id: number, registration = false) {
    const e = state!.events.find((e) => e.id === id)
    if (e?.canVerify && !e.canManage) return navigate('Check-in desk')
    if (e)
      go(
        (e.canManage ? '/manage/' + id : '/events/' + e.site.slug) +
          (selector ? '?club=' + encodeURIComponent(selector) : '') +
          (registration ? '#Registration' : ''),
      )
  }
  document.title = (event?.title || page) + ' · Rally'
  function navigate(p: string, draftId?: string) {
    const params = new URLSearchParams()
    if (selector) params.set('club', selector)
    if (p && p !== nav[0]) params.set('view', p)
    if (p === 'New event') params.set('draft', draftId ?? 'new-' + crypto.randomUUID())
    go(params.size ? '/?' + params : '/')
  }
  async function logout() {
    if (busy) return
    working(true)
    try {
      const res = await fetch('/api/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-rally-tab': slot },
        body: '{}',
      })
      if (!res.ok && res.status !== 401) throw Error()
      expired()
      location.replace('/')
    } catch {
      message('Sign out failed. Reconnect and try again.', true)
    } finally {
      working(false)
    }
  }
  function save(id: number) {
    const saved = !state!.saved.includes(id)
    void send(
      'bookmark',
      { event: id, saved },
      saved ? 'Saved to your events' : 'Removed from saved events',
    )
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

        open,
        navigate,
        save,
        slot,
        requestHeaders,
        draftSaved,
      }}
    >
      <div className={me.role === 'Student' ? 'campus' : 'staff'}>
        <header>
          <div className={'wrap topbar' + (state.workspaces.length ? ' clubTopbar' : '')}>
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
              {!!state.workspaces.length && (
                <label className="workspacePicker">
                  Workspace
                  <select
                    disabled={busy}
                    value={state.workspace?.id ?? 'personal'}
                    onChange={(event) => go('/?club=' + encodeURIComponent(event.target.value))}
                  >
                    <option value="personal">Personal</option>
                    {state.workspaces.map((workspace) => (
                      <option value={workspace.id} key={workspace.id}>{workspace.name}</option>
                    ))}
                  </select>
                </label>
              )}
              <button
                className="icon bell ghost"
                onClick={() => navigate('Notifications')}
                aria-label="Notifications"
              >
                <Bell />
                {state.notices.some((n) => !n.seen) && <i />}
              </button>
              <button
                className="row account"
                aria-label={
                  'Settings, ' + me.name + (incoming ? ', pending requests: ' + incoming : '')
                }
                onClick={() => navigate('Settings')}
              >
                <b className="avatar">{initials(me.name)}</b>
                <span>
                  {me.name}
                  <small>{incoming ? 'Requests · ' + incoming : 'Settings'}</small>
                </span>
                <Settings aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
        <Suspense fallback={<main className="wrap">Opening workspace…</main>}>
          <main className="wrap" key={actor + path}>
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
            ) : settings ? (
              <SettingsPage section={settings} logout={logout} />
            ) : page === 'Account access' ? (
              <Access />
            ) : page === 'Campus clubs' ? (
              <CampusClubs />
            ) : page === 'Members' ? (
              <ClubMembers />
            ) : page === 'Announcements' ? (
              <ClubAnnouncements />
            ) : page === 'Reports' ? (
              <ClubReports />
            ) : page === 'Club settings' ? (
              <ClubSettings />
            ) : page === 'Access request' ? (
              <section className="stack box">
                <h2>Access requested</h2>
                <p>
                  Your email is verified. A campus administrator needs to approve your{' '}
                  {roleName(state.profile.requested).toLowerCase()} access. Sign in
                  again after approval.
                </p>
                <button className="link" onClick={() => navigate('Settings')}>
                  Manage account
                </button>
              </section>
            ) : page === 'My account' ? (
              <section className="stack box">
                <h2>Role inactive</h2>
                <p>Contact your campus administrator if you need a different role.</p>
                <button className="link" onClick={() => navigate('Settings')}>
                  Manage account
                </button>
              </section>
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
            ) : page === 'Demo clock' ? (
              <DemoClock />
            ) : null}
          </main>
        </Suspense>
        <footer className="wrap row apart">
          <span>
            Rally / {state.simulated ? 'Sample campus' : 'Campus'} · {instant(state.now)} IST
          </span>
          <button className="link" onClick={() => navigate('Settings')}>
            <UserRound /> Settings
          </button>
        </footer>
        {info}
      </div>
    </Context.Provider>
  )
}
const root = createRoot(document.getElementById('root')!)
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
claimTab()
  .then((slot) => root.render(<App slot={slot} />))
  .catch(() =>
    root.render(
      <main className="wrap">Enable browser storage and open Rally on localhost or HTTPS.</main>,
    ),
  )
