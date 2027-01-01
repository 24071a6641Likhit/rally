import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Copy,
  Download,
  Inbox,
  KeyRound,
  Mail,
  MailOpen,
  Menu,
  RefreshCw,
  Search,
  Star,
  UsersRound,
  X,
  FileText,
  CodeXml,
} from 'lucide-react'
import '@fontsource-variable/inter'
import './mailbox.css'

type Message = {
  id: string
  date: string
  to: string
  from: string
  subject: string
  preview: string
  category: string
}
type Data = {
  accounts: { name: string; role: string; email: string }[]
  password: string
  messages: Message[]
}
type Content = { text: string; html: string }
const folders = [
  ['Inbox', Inbox],
  ['Starred', Star],
  ['Unread', Mail],
  ['Teams', UsersRound],
  ['Events', Bell],
  ['Account', KeyRound],
] as const
const headers = { 'X-Rally-Inbox': 'local' }
const format = (date: string) =>
  new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const defaultInbox = 'anika@campus.example'
function useMarks(key: string) {
  const [ids, set] = useState<string[]>(() => JSON.parse(sessionStorage.getItem(key) || '[]'))
  function mark(id: string, on: boolean) {
    set((prev) => (on ? [...new Set([...prev, id])].slice(-200) : prev.filter((x) => x !== id)))
  }
  useEffect(() => sessionStorage.setItem(key, JSON.stringify(ids)), [key, ids])
  return { has: (id: string) => ids.includes(id), mark }
}

function Letter({ item, plain }: { item: Message; plain: boolean }) {
  const [body, setBody] = useState<Content>()
  const [failed, fail] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const stop = new AbortController()
    fetch('/mail/messages/' + item.id, { headers, signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setBody)
      .catch(() => {
        if (!stop.signal.aborted) fail(true)
      })
    return () => stop.abort()
  }, [item.id])
  useEffect(() => {
    if (plain || !body) return
    const el = frame.current!
    function fit() {
      if (el.contentDocument?.body) el.style.height = el.contentDocument.body.offsetHeight + 'px'
    }
    const observer = new ResizeObserver(fit)
    el.onload = () => {
      fit()
      if (el.contentDocument?.body) observer.observe(el.contentDocument.body)
    }
    fit()
    return () => {
      el.onload = null
      observer.disconnect()
    }
  }, [plain, body])
  if (!body) return <p>{failed ? 'Message unavailable. Refresh the inbox.' : 'Opening message…'}</p>
  return plain ? (
    <pre>{body.text}</pre>
  ) : (
    <iframe
      title="Email content"
      ref={frame}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      srcDoc={body.html}
    />
  )
}

function Mailbox() {
  const [data, set] = useState<Data>()
  const [offline, disconnect] = useState(false)
  const [folder, select] = useState('Inbox')
  const [address, choose] = useState(() =>
    location.hash ? decodeURIComponent(location.hash.slice(1)) : defaultInbox,
  )
  const [query, search] = useState('')
  const [id, open] = useState('')
  const [plain, toggle] = useState(false)
  const [menu, show] = useState(false)
  const [refresh, update] = useState(0)
  const [hint, say] = useState('')
  const [copy, copied] = useState('')
  const [busy, wait] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const first = useRef(true)
  const read = useMarks('local-read'),
    stars = useMarks('local-stars')
  const messages = data?.messages || []
  const account = data?.accounts.find((a) => a.email === address)
  const recipients = [
    ...new Set([defaultInbox, ...messages.map((m) => m.to), ...(address ? [address] : [])]),
  ]
  const chosen = messages.filter((m) => !address || m.to === address)
  const inFolder = (m: Message, f: string) =>
    f === 'Inbox' ||
    (f === 'Starred' ? stars.has(m.id) : f === 'Unread' ? !read.has(m.id) : m.category === f)
  const filtered = chosen.filter(
    (m) =>
      (m.id === id || inFolder(m, folder)) &&
      [m.to, m.subject, m.preview, m.from]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  const index = filtered.findIndex((m) => m.id === id),
    item = filtered[index]
  const current = data?.accounts.find((a) => a.email === (item?.to || address))
  function view(id: string) {
    open(id)
    toggle(false)
    show(false)
    if (id) read.mark(id, true)
    document.querySelector('main')?.scrollTo(0, 0)
  }
  function go(f = 'Inbox', to = address) {
    view('')
    select(f)
    search('')
    choose(to)
    say('')
  }
  useEffect(() => {
    let stopped = false
    let timer: number
    async function load() {
      try {
        const r = await fetch('/mail/messages', { headers })
        if (!r.ok) throw Error()
        const result: Data = await r.json()
        if (stopped) return
        set(result)
        disconnect(false)
        if (first.current) {
          first.current = false
          const newest = result.messages.find((m) => m.to === address)
          if (newest) view(newest.id)
        }
      } catch {
        if (!stopped) disconnect(true)
      } finally {
        if (!stopped) timer = window.setTimeout(load, 3000)
      }
    }
    void load()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [refresh])
  async function download() {
    const res = await fetch('/mail/messages/' + id + '?format=eml', { headers })
    if (!res.ok) {
      disconnect(true)
      return
    }
    const link = document.createElement('a')
    link.download = 'Rally.eml'
    link.href = URL.createObjectURL(await res.blob())
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  async function sendCode() {
    if (!account) return
    wait(true)
    say('')
    try {
      const res = await fetch('/api/auth/code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rally-tab': crypto.randomUUID().replaceAll('-', ''),
        },
        body: JSON.stringify({ purpose: 'reset', email: address }),
      })
      const result = await res.json()
      if (!res.ok) {
        say(result.error)
        return
      }
      go()
      update((n) => n + 1)
      say('Reset code sent to this inbox.')
    } catch {
      say('Unable to reach Rally.')
    } finally {
      wait(false)
    }
  }
  const star = (m: Message) => (
    <button
      title={stars.has(m.id) ? 'Remove star' : 'Star message'}
      className={stars.has(m.id) ? 'gold' : ''}
      onClick={() => stars.mark(m.id, !stars.has(m.id))}
    >
      <Star />
    </button>
  )
  function copyValue(value: string) {
    void navigator.clipboard.writeText(value).then(() => {
      copied(value)
      setTimeout(() => copied(''), 1800)
    })
  }
  return (
    <>
      <header>
        <button className="hamburger" title="Mailbox menu" onClick={() => show(!menu)}>
          <Menu />
        </button>
        <a className="brand" href="/mail">
          <Mail />
          Rally Mail
        </a>
        <label className="search">
          <Search />
          <input
            type="search"
            placeholder="Search mail"
            aria-label="Search mail"
            value={query}
            onChange={(e) => {
              view('')
              search(e.target.value)
            }}
          />
        </label>
        <div className="tools">
          <span className="status">Local demo</span>
          <button
            className="logins"
            onClick={() => dialog.current?.showModal()}
            title="Demo logins"
          >
            <CircleUserRound />
            <span>Demo logins</span>
          </button>
        </div>
      </header>
      {menu && (
        <button className="shade" aria-label="Close mailbox menu" onClick={() => show(false)} />
      )}
      <aside className={menu ? 'shown' : ''}>
        <a className="launch" href="/" target="_blank" rel="noopener noreferrer">
          Open Rally <ArrowUpRight />
        </a>
        {folders.map(([f, Icon], i) => (
          <div key={f}>
            {i === 3 && <h3>Categories</h3>}
            <button className={f === folder ? 'folder active' : 'folder'} onClick={() => go(f)}>
              <Icon />
              {f}
              <b>{chosen.filter((m) => inFolder(m, f) && !read.has(m.id)).length || ''}</b>
            </button>
          </div>
        ))}
        <section className="try">
          <strong>Test delivery</strong>
          {account && (
            <button disabled={busy} onClick={sendCode}>
              <KeyRound />
              Send reset code
            </button>
          )}
          <p>Only this local inbox receives mail. Restarting the demo clears it.</p>
        </section>
      </aside>
      <main>
        <section className="bar">
          {item ? (
            <button title="Back to inbox" onClick={() => view('')}>
              <ArrowLeft />
            </button>
          ) : (
            <button title="Refresh" onClick={() => update((n) => n + 1)}>
              <RefreshCw key={refresh} className="spin" />
            </button>
          )}
          <select
            aria-label="Recipient inbox"
            value={address}
            onChange={(e) => go('Inbox', e.target.value)}
          >
            <option value="">All recipients</option>
            {recipients.map((to) => (
              <option key={to}>{to}</option>
            ))}
          </select>
          <div className="spacer" />
          {item && (
            <>
              <button
                title="Mark unread"
                onClick={() => {
                  read.mark(id, false)
                  view('')
                }}
              >
                <MailOpen />
              </button>
              <button
                title={plain ? 'Show HTML' : 'Show plain text'}
                onClick={() => toggle(!plain)}
              >
                {plain ? <CodeXml /> : <FileText />}
              </button>
              <button title="Download original (.eml)" onClick={download}>
                <Download />
              </button>
            </>
          )}
          <span className="position">
            {item ? index + 1 + ' of ' + filtered.length : filtered.length + ' messages'}
          </span>
          {item && (
            <>
              <button title="Newer" disabled={!index} onClick={() => view(filtered[index - 1].id)}>
                <ChevronLeft />
              </button>
              <button
                title="Older"
                disabled={index === filtered.length - 1}
                onClick={() => view(filtered[index + 1].id)}
              >
                <ChevronRight />
              </button>
            </>
          )}
        </section>
        {(offline || hint) && (
          <p role="status">{offline ? 'Local mail is offline. Reconnecting…' : hint}</p>
        )}
        {item ? (
          <article>
            <h1>{item.subject}</h1>
            <div className="sender">
              <span className="avatar">
                <img src="/mark.svg" alt="" />
              </span>
              <div className="senderInfo">
                <strong>Rally</strong> <span>&lt;notifications@rally.example&gt;</span>
                <div>to {item.to}</div>
              </div>
              <time title={new Date(item.date).toLocaleString()}>{format(item.date)}</time>
              {star(item)}
            </div>
            <Letter key={id} item={item} plain={plain} />
          </article>
        ) : (
          <section className="list">
            {data && !filtered.length && <p>No messages here yet.</p>}
            {filtered.map((m) => (
              <div key={m.id} className={read.has(m.id) ? 'row' : 'row unread'}>
                {star(m)}
                <button
                  onClick={() => {
                    say('')
                    view(m.id)
                  }}
                >
                  <span>Rally</span>
                  <span className="subject">
                    {m.subject} <span> — {m.preview}</span>
                  </span>
                  {!address && <small>{m.to}</small>}
                  <time>{format(m.date)}</time>
                </button>
              </div>
            ))}
          </section>
        )}
      </main>
      <dialog ref={dialog}>
        <button className="close" title="Close" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <h2>Demo logins</h2>
        <p>
          Use the recipient’s email and this temporary password when following a message link. A
          password reset changes it for that account.
        </p>
        {data && (
          <>
            <button className="secret" onClick={() => copyValue(data.password)}>
              {data.password}
              {copy === data.password ? <Check /> : <Copy />}
            </button>
            {[...data.accounts]
              .sort((a, b) => Number(b === current) - Number(a === current))
              .map((a) => (
                <button
                  key={a.email}
                  className={a === current ? 'user selected' : 'user'}
                  onClick={() => copyValue(a.email)}
                >
                  <span>
                    {a.name}
                    <small>{a.role}</small>
                  </span>
                  {a.email}
                  {copy === a.email ? <Check /> : <Copy />}
                </button>
              ))}
          </>
        )}
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<Mailbox />)
