import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, ArrowLeft, Eye, EyeOff, LogOut, ArrowLeftRight } from 'lucide-react'
import { useApp, roll, type Profile, type Person, type ManagedAccount } from './model'
import './accounts.css'

const roles = ['Student', 'Instructor'] as const
export const roleName = (role: string) =>
  role === 'Instructor'
    ? 'Faculty'
    : role === 'Member'
      ? 'Awaiting approval'
      : role

// Only the selector is stored in the tab. Its cookie stays HttpOnly.
export async function claimTab(): Promise<string> {
  const key = 'rally-tab'
  const fresh = () => crypto.randomUUID().replaceAll('-', '')
  let slot = sessionStorage.getItem(key) || ''
  const navigation = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined
  if (!/^[a-f0-9]{32}$/.test(slot) || (!navigator.locks && navigation?.type !== 'reload'))
    slot = fresh()
  if (navigator.locks) {
    const claim = (id: string) =>
      new Promise<boolean>((resolve, reject) => {
        navigator.locks
          .request('rally-tab-' + id, { ifAvailable: true }, (lock) => {
            resolve(!!lock)
            if (lock)
              return new Promise<void>((release) =>
                window.addEventListener('pagehide', () => release(), { once: true }),
              )
          })
          .catch(reject)
      })
    while (!(await claim(slot))) slot = fresh()
  }
  sessionStorage.setItem(key, slot)
  return slot
}

function PersonalFields({ role, values }: { role: string; values?: Profile }) {
  const student = role === 'Student'
  return (
    <div className="profileFields">
      <label>
        Full name
        <input
          name="name"
          autoComplete="name"
          required
          maxLength={100}
          defaultValue={values?.name}
        />
      </label>
      <label>
        Phone number
        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          required
          placeholder="+91…"
          pattern="[+]?[0-9]{7,15}"
          title="Use 7–15 digits, optionally starting with +"
          defaultValue={values?.phone}
        />
      </label>
      <label>
        Institution
        <input
          name="institution"
          autoComplete="organization"
          required
          maxLength={100}
          defaultValue={values?.institution}
        />
      </label>
      <label>
        Branch or department
        <input name="branch" required maxLength={100} defaultValue={values?.branch} />
      </label>
      {(student || values) && (
        <>
          <label>
            Programme (optional)
            <input
              name="programme"
              maxLength={100}
              placeholder="B.Tech"
              defaultValue={values?.programme}
            />
          </label>
          <label>
            Roll number (optional)
            <input name="rollNumber" maxLength={100} defaultValue={values?.rollNumber} />
          </label>
          <label>
            Year of study (optional)
            <input
              type="number"
              name="studyYear"
              min={1}
              max={12}
              defaultValue={values?.studyYear}
            />
          </label>
          <label>
            Graduation year (optional)
            <input
              type="number"
              name="graduationYear"
              min={2000}
              max={2099}
              defaultValue={values?.graduationYear}
            />
          </label>
        </>
      )}
    </div>
  )
}
function Password({ login }: { login: boolean }) {
  const [visible, toggle] = useState(false)
  return (
    <div>
      <label htmlFor="password">{login ? 'Password' : 'New password'}</label>
      <div className="passwordField">
        <input
          id="password"
          name="password"
          autoComplete={login ? 'current-password' : 'new-password'}
          minLength={login ? 1 : 15}
          maxLength={256}
          type={visible ? 'text' : 'password'}
          required
        />
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => toggle(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {!login && <small>Use at least 15 characters.</small>}
    </div>
  )
}
type Mode = 'login' | 'signup' | 'reset'
export function SignIn({ slot, done }: { slot: string; done: () => void }) {
  const [mode, setMode] = useState<Mode>('login')
  const [inAppOnly, setInAppOnly] = useState<boolean>()
  useEffect(() => {
    fetch('/healthz').then(res => res.json()).then(info => {
      if (typeof info.inAppOnly !== 'boolean') throw Error()
      setInAppOnly(info.inAppOnly)
    }).catch(() => fail('Could not load account options. Refresh the page to try again.'))
  }, [])
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [local, setLocal] = useState(false)
  const [demoMail, setDemoMail] = useState(false)
  const [busy, working] = useState(false)
  const [error, fail] = useState('')
  const [note, inform] = useState('')
  const login = mode === 'login',
    signup = mode === 'signup'
  const pilotSignup = signup && inAppOnly
  const title = login
    ? 'Sign in to Rally'
    : signup
      ? sent
        ? 'Your campus profile'
        : 'Create your account'
      : 'Reset your password'
  function go(next: Mode) {
    if (next !== 'login' && (inAppOnly || !email.includes('@') || /@rally\.example$/i.test(email))) setEmail('')
    setMode(next)
    setSent(false)
    fail('')
    inform('')
  }
  async function request(path: string, body: object) {
    const res = await fetch('/api/auth/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-rally-tab': slot },
      body: JSON.stringify(body),
    })
    const result = await res.json()
    if (!res.ok) throw Error(result.error || 'Try again later.')
    return result
  }
  async function submit(ev?: FormEvent<HTMLFormElement>) {
    ev?.preventDefault()
    if (busy) return
    working(true)
    fail('')
    inform('')
    try {
      if (pilotSignup && ev) {
        const form = new FormData(ev.currentTarget)
        await request('signup', { username: email, name: form.get('name'), password: form.get('password') })
        done()
        return
      }
      if (!ev || (!login && !sent)) {
        const result = await request('code', { email, purpose: mode })
        setSent(true)
        setLocal(result.localMail)
        setDemoMail(result.demoMail)
        if (!ev) inform('A new code was sent.')
        return
      }
      const { password, code, ...details } = Object.fromEntries(new FormData(ev.currentTarget))
      await request(mode, {
        email,
        password,
        code,
        ...(signup ? { details } : {}),
      })
      if (mode === 'reset') {
        go('login')
        inform('Password updated. Sign in with your new password.')
      } else done()
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Unable to connect.')
    } finally {
      working(false)
    }
  }
  return (
    <main className="authPage">
      <aside className="authArt" aria-hidden="true">
        <div className="authPrint">
          <img src="/sonic.webp" alt="" />
          <img src="/build.webp" alt="" />
          <img src="/court.webp" alt="" />
          <img src="/cosmos.webp" alt="" />
        </div>
        <div className="authCaption">
          <span>Rally</span>
          <span>Campus events</span>
        </div>
      </aside>
      <section className="authBody">
        <div className={'authForm' + (sent && signup ? ' wide' : '')}>
          <div className="logo">
            <img src="/mark.svg" alt="" />
            Rally
          </div>
          <h1>{title}</h1>
          {login ? (
            <p>Find events, meet teammates and manage your schedule.</p>
          ) : pilotSignup ? (
            <p>Join the demo as a student. Choose a display name others can see and a password you can save. Email recovery is unavailable.</p>
          ) : sent ? (
            <p>
              {demoMail ? (
                <>Check the <a href={'/mail#' + encodeURIComponent(email.trim().toLowerCase())} target="_blank" rel="noopener noreferrer">local inbox</a> for your code.</>
              ) : local
                ? 'Local delivery is active. Check the latest message in your home folder under .rally-local/inbox.txt.'
                : 'Check your email for an 8-digit code.'}{' '}
              Codes expire in 10 minutes.
            </p>
          ) : (
            <p>
              {signup
                ? 'Start with the email you’ll use for Rally.'
                : 'Enter the email you used to create your account.'}
            </p>
          )}
          <form className="stack" key={mode + sent} onSubmit={submit}>
            {pilotSignup && (
              <label>
                Display name
                <input name="name" autoComplete="nickname" maxLength={100} required />
              </label>
            )}
            <label>
              {pilotSignup ? 'Username' : login ? 'Username or email address' : 'Email address'}
              <input
                type={login || pilotSignup ? 'text' : 'email'}
                name={login || pilotSignup ? 'username' : undefined}
                autoCapitalize="none"
                spellCheck={false}
                autoComplete="username"
                placeholder={pilotSignup ? 'e.g. sky_reader' : login ? 'Username or email' : 'you@campus.edu'}
                maxLength={pilotSignup ? 30 : 254}
                pattern={pilotSignup ? '[A-Za-z0-9][A-Za-z0-9_]{2,29}' : undefined}
                value={email}
                required
                readOnly={sent}
                onChange={(e) => setEmail(e.target.value)}
              />
              {pilotSignup && <small>Use 3–30 letters, numbers or underscores. Start with a letter or number.</small>}
            </label>
            {sent && (
              <div className="codeRow">
                <label>
                  Email code
                  <input
                    name="code"
                    autoComplete="one-time-code"
                    pattern="[0-9]{8}"
                    maxLength={8}
                    required
                    inputMode="numeric"
                    placeholder="8 digits"
                  />
                </label>
                <button className="link" type="button" disabled={busy} onClick={() => submit()}>
                  Resend code
                </button>
              </div>
            )}
            {signup && sent && (
              <>
                <small>
                  New accounts start as Student accounts. An administrator grants organizer, faculty
                  or verifier access. Students can add their programme, roll number and years now or
                  later in Settings.
                </small>
                <PersonalFields role="Student" />
              </>
            )}
            {(login || sent || pilotSignup) && <Password login={login} />}
            {login && inAppOnly === false && (
              <button
                className="link forgot"
                disabled={busy}
                type="button"
                onClick={() => go('reset')}
              >
                Forgot password?
              </button>
            )}
            {error && (
              <p className="notice warn" role="alert">
                {error}
              </p>
            )}
            {note && <p role="status">{note}</p>}
            <button className="btn" disabled={busy}>
              {busy
                ? 'Please wait…'
                : login
                  ? 'Sign in'
                  : sent || pilotSignup
                    ? signup
                      ? 'Create account'
                      : 'Update password'
                    : 'Send email code'}{' '}
              <ArrowRight />
            </button>
            {mode === 'reset' && !sent && (
              <button className="link" type="button" disabled={busy} onClick={(e) => {
                if (!e.currentTarget.form?.reportValidity()) return
                fail('')
                setLocal(false)
                setDemoMail(false)
                setSent(true)
              }}>
                I already have a code
              </button>
            )}
          </form>
          <div className="authSwitch">
            {login ? (
              <>
                New to Rally?{' '}
                <button className="link" disabled={busy || inAppOnly === undefined} onClick={() => go('signup')}>
                  Create account
                </button>
              </>
            ) : (
              <button className="link" disabled={busy} onClick={() => go('login')}>
                <ArrowLeft /> Back to sign in
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}

function LinkEmail() {
  const { requestHeaders } = useApp()
  const [sent, setSent] = useState(false)
  const [busy, working] = useState(false)
  const [error, fail] = useState('')
  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (busy) return
    const fields = Object.fromEntries(new FormData(ev.currentTarget))
    working(true)
    fail('')
    try {
      const res = await fetch('/api/auth/' + (sent ? 'link' : 'link-code'), {
        method: 'POST',
        headers: { ...requestHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      })
      if (!res.ok) throw Error((await res.json()).error || 'Please try again.')
      if (sent) location.reload()
      else setSent(true)
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Unable to connect.')
    } finally {
      working(false)
    }
  }
  return (
    <form className="stack divider" onSubmit={submit}>
      <h3>Add a verified email</h3>
      <p>Use email for password recovery, team invitations and urgent alerts. Your username will still work.</p>
      <label>
        Email address
        <input name="email" type="email" autoComplete="email" maxLength={254} readOnly={sent || busy} required />
      </label>
      {sent && <>
        <p role="status">Check your inbox for an 8-digit code. It expires in 10 minutes.</p>
        <label>Email code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" required /></label>
        <label>Current Rally password<input name="password" type="password" autoComplete="current-password" required /></label>
        <small>Verifying signs you out of other sessions. Save any profile edits first.</small>
        <button type="button" className="link" disabled={busy} onClick={() => { setSent(false); fail('') }}>
          Change email or request another code
        </button>
      </>}
      {error && <p role="alert" className="notice warn">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : sent ? 'Verify email' : 'Send verification code'}</button>
    </form>
  )
}

export function AccountPanel({ logout }: { logout: () => void }) {
  const { actor, campusRole, profile, send, busy, inAppOnly } = useApp()
  const [original, reset] = useState(profile)
  const personalLogin = !profile.verifiedAt && profile.email.endsWith('@rally.example') && /^[a-f0-9]{24}$/.test(actor.id)
  return (
    <section className="stack">
      <div>
        <h3>{actor.name}</h3>
        {campusRole === 'Student' && <small>Rally {roll(actor.id)}</small>}
        <p>
          {inAppOnly ? original.email.replace(/@rally\.example$/, '') : original.email} · {roleName(campusRole)}
        </p>
        <small>{original.verifiedAt ? 'Email verified' : personalLogin ? 'Username account' : 'Sample account'}</small>
      </div>
      <div className="row wraprow">
        <button className="btn secondary" disabled={busy} onClick={logout}>
          <ArrowLeftRight />
          Switch account
        </button>
        <button className="link" disabled={busy} onClick={logout}>
          <LogOut />
          Sign out of this tab
        </button>
      </div>
      <p>Switching signs you out here. Other tabs stay signed in.</p>
      {!inAppOnly && personalLogin && <LinkEmail />}
      <form
        key={original.revision}
        className="stack divider"
        onSubmit={async (ev) => {
          ev.preventDefault()
          const details = Object.fromEntries(new FormData(ev.currentTarget))
          if (await send('profile', { details, revision: original.revision }, 'Profile saved'))
            reset({
              ...original,
              ...Object.fromEntries(
                Object.entries(details).map(([key, value]) => [key, String(value).trim()]),
              ),
              revision: original.revision + 1,
            })
        }}
      >
        <h3>Profile details</h3>
        {!original.verifiedAt && !original.phone && (
          <p className="notice">
            Your account is ready to use. If you edit this profile, complete the required fields below.
          </p>
        )}
        {profile.revision !== original.revision && (
          <div className="notice warn">
            Your profile changed elsewhere.{' '}
            <button type="button" className="link" onClick={() => reset(profile)}>
              Discard my edits and load latest
            </button>
          </div>
        )}
        <PersonalFields role={campusRole} values={original} />
        <button className="btn" disabled={busy}>
          Save profile
        </button>
      </form>
    </section>
  )
}

function AccessRow({ user }: { user: ManagedAccount }) {
  const { actor, send, busy } = useApp()
  const legacy = user.role === 'Organizer' || user.role === 'Verifier'
  const [role, choose] = useState<Person['role']>(
    user.role === 'Member' && roles.some((allowed) => allowed === user.requested)
      ? user.requested : user.role,
  )
  return (
    <article className="box accessRow">
      <div>
        <h3>{user.name}</h3>
        <p>{user.email}</p>
        <small>
          {roleName(user.role)}
          {user.role === 'Member'
            ? ' · Requested ' + roleName(user.requested)
            : user.club
              ? ' · ' + user.club
              : ''}
        </small>
      </div>
      {user.id === actor.id ? (
        <small>Your account</small>
      ) : (
        <form
          className="row wraprow"
          onSubmit={(ev) => {
            ev.preventDefault()
            if (
              window.confirm(
                'Give ' +
                  user.name +
                  ' ' +
                  roleName(role) +
                  ' access' +
                  '? They will need to sign in again. Club access is managed separately.',
              )
            )
              void send(
                'access',
                { person: user.id, revision: user.revision, role },
                'Access updated',
              )
          }}
        >
          <label>
            Role
            <select value={role} onChange={(e) => choose(e.target.value as Person['role'])}>
              {legacy && <option disabled value={user.role}>{roleName(user.role)} (legacy)</option>}
              {[...roles, 'Administrator', 'Member'].map((r) => (
                <option value={r} key={r}>
                  {roleName(r)}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn"
            disabled={busy || role === user.role}
          >
            Save access
          </button>
        </form>
      )}
    </article>
  )
}
export function Access() {
  const { users = [] } = useApp()
  const [query, set] = useState('')
  return (
    <section className="stack">
      <h2>Account access</h2>
      <p>Manage campus roles here. Use Campus clubs for memberships and Event access for organizer and verifier assignments.</p>
      <input
        aria-label="Search accounts"
        type="search"
        placeholder="Search by name, email or role"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {users
        .filter((u) =>
          [u.name, u.email, roleName(u.role), roleName(u.requested)]
            .join(' ')
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )
        .map((user) => (
          <AccessRow user={user} key={user.id + '-' + user.revision} />
        ))}
    </section>
  )
}
