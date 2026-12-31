import { useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  Orbit,
  Trophy,
  Mic2,
  Code2,
  Palette,
  Camera,
  Plus,
  TriangleAlert,
  X,
} from 'lucide-react'
import {
  date,
  size,
  time,
  span,
  fields,
  categories,
  range,
  instant,
  roll,
  useApp,
  type Event,
  type Row,
} from './model'
import { Block, Passes, Clashes, Badge } from './Workflow'
import Art from './Art'

function Save({ event: e }: { event: Event }) {
  const { saved, save } = useApp()
  const active = saved.includes(e.id)
  return (
    <button
      className={'icon save ' + (active ? 'active' : '')}
      aria-pressed={active}
      aria-label={'Save ' + e.title}
      onClick={() => save(e.id)}
    >
      <Bookmark fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
function Club({ event: e }: { event: Event }) {
  const Icon =
    (
      {
        cosmos: Orbit,
        orbit: Orbit,
        sonic: Mic2,
        build: Code2,
        court: Trophy,
        light: Camera,
        ink: Palette,
      } as const
    )[e.art as 'cosmos'] || Orbit
  return (
    <span className="club row">
      <Icon />
      {e.club}
    </span>
  )
}
function Hero() {
  const { events, open } = useApp()
  const featured = [1, 6, 5]
    .map((id) => events.find((e) => e.id === id))
    .filter((e): e is Event => !!e && e.status === 'Live')
  const [index, goto] = useState(0)
  const e = featured[index % featured.length]
  if (!e) return null
  return (
    <section className={'hero ' + e.art} aria-label="Featured events">
      <Art art={e.art} />
      <div className="heroText">
        <div className="row featured">
          <Sparkles /> Featured event
        </div>
        <h1>{e.title}</h1>
        <Club event={e} />
        <div className="row heroFacts">
          <span>
            <CalendarDays />
            {date(e.day)} · {time(e.start)}
          </span>
          <span>
            <MapPin />
            {e.venue}
          </span>
        </div>
        <button className="btn white" onClick={() => open(e.id)}>
          View event <ArrowRight />
        </button>
      </div>
      {featured.length > 1 && (
        <div className="row carousel">
          <div className="dots">
            {featured.map((f, i) => (
              <button
                key={f.id}
                aria-label={'Show ' + f.title}
                className={e.id === f.id ? 'current' : ''}
                onClick={() => goto(i)}
              />
            ))}
          </div>
          <button
            className="icon"
            aria-label="Previous event"
            onClick={() => goto((index - 1 + featured.length) % featured.length)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label="Next event"
            onClick={() => goto((index + 1) % featured.length)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  )
}
function Card({ event: e }: { event: Event }) {
  const { open, roster } = useApp()
  const mine = roster.find((r) => r.event === e.id)
  return (
    <article className="card">
      <div className="cover">
        <Art art={e.art} />
        <Save event={e} />
      </div>
      <div className="cardbody">
        <Club event={e} />
        <h3>
          <button className="stretch" onClick={() => open(e.id)}>
            {e.title}
          </button>
        </h3>
        <div className="fact">
          <CalendarDays />
          {date(e.day)} · {time(e.start)}
        </div>
        <div className="fact">
          <MapPin />
          {e.venue}
        </div>
        <div className="row apart foot">
          <span className="row">
            <Users />
            {size(e)}
          </span>
          <Badge
            text={
              !e.available && !mine
                ? 'Closed'
                : mine
                  ? mine.ready
                    ? 'Registered'
                    : 'Forming'
                  : e.taken === e.capacity
                    ? 'Full'
                    : 'Open'
            }
          />
        </div>
      </div>
    </article>
  )
}
export function Discover({ onlySaved }: { onlySaved: boolean }) {
  const { events, saved } = useApp()
  const [search, find] = useState('')
  const [filter, select] = useState('All events')
  const [format, mode] = useState('Any format')
  const [on, when] = useState('')
  const [available, toggle] = useState(false)
  const [panel, expand] = useState(false)
  const count = Number(format !== 'Any format') + Number(!!on) + Number(available)
  const filtered = events.filter(
    (e) =>
      (onlySaved ? saved.includes(e.id) : e.status === 'Live') &&
      (filter === 'All events' || e.category === filter) &&
      (!on || e.day === on) &&
      (!available || (e.taken < e.capacity && e.available)) &&
      (format === 'Any format' || (e.maximum > 1 ? 'Teams' : 'Individual') === format) &&
      [e.title, e.club, e.venue, e.category]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  if (!onlySaved && !count && !search && filter === 'All events') {
    // Avoid duplicating the lead story in the first row while keeping it searchable.
    filtered.sort((a, b) => Number(a.id === 1) - Number(b.id === 1))
  }
  const reset = () => {
    find('')
    when('')
    mode('Any format')
    select('All events')
    toggle(false)
  }
  return (
    <>
      {!onlySaved && <Hero />}
      <section className="explore">
        <div className="row apart sectionHead">
          <h2>{onlySaved ? 'Saved events' : 'Explore events'}</h2>
          <div className="row controls">
            <label className="search">
              <Search />
              <input
                type="search"
                aria-label="Search events or clubs"
                placeholder="Search events or clubs"
                value={search}
                onChange={(ev) => find(ev.target.value)}
              />
            </label>
            <button
              className={'btn secondary ' + (panel || count ? 'selected' : '')}
              onClick={() => expand(!panel)}
              aria-expanded={panel}
            >
              <SlidersHorizontal />
              Filters{count ? ' (' + count + ')' : ''}
            </button>
          </div>
        </div>
        <div className="row chips">
          {['All events', ...categories].map((item) => (
            <button key={item} aria-pressed={filter === item} onClick={() => select(item)}>
              {item === 'Workshop' ? 'Workshops' : item}
            </button>
          ))}
        </div>
        {panel && (
          <div className="box row wraprow filter">
            <label>
              Registration
              <select value={format} onChange={(ev) => mode(ev.target.value)}>
                {['Any format', 'Teams', 'Individual'].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Event date
              <input type="date" value={on} onChange={(ev) => when(ev.target.value)} />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={available}
                onChange={(ev) => toggle(ev.target.checked)}
              />{' '}
              Places available
            </label>
            <button className="link" onClick={reset}>
              Reset filters
            </button>
            <button aria-label="Close filters" className="icon ghost" onClick={() => expand(false)}>
              <X />
            </button>
          </div>
        )}
        <div className="grid">
          {filtered.map((e) => (
            <Card event={e} key={e.id} />
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="empty">
            {onlySaved && !saved.length ? (
              'Tap a bookmark to save an event here.'
            ) : (
              <>
                No matching events.{' '}
                <button className="link" onClick={reset}>
                  Clear filters
                </button>
              </>
            )}
          </div>
        )}
      </section>
    </>
  )
}

export function EventFacts({ event: e }: { event: Event }) {
  return (
    <div className="stack">
      <div className="row apart">
        <Club event={e} />
        <Badge text={e.status} />
      </div>
      <p>{e.description}</p>
      <div className="pair facts">
        <span className="fact">
          <CalendarDays />
          {date(e.day, true)}
        </span>
        <span className="fact">
          <Clock3 />
          {span(e.start, e.end)} {e.endDay && e.endDay !== e.day && ' · ends ' + date(e.endDay)}
        </span>
        <span className="fact">
          <MapPin />
          {e.venue}
        </span>
        <span className="fact">
          <Users />
          {size(e)} · {e.capacity - e.taken} places left
        </span>
      </div>
      <small>
        {e.mode} · Registration closes {instant(e.deadline || e.rounds[0].ends)} IST
      </small>
      {e.rounds.slice(1).map((s) => (
        <div className="notice" key={s.id}>
          <b>
            {s.label} · {s.published ? 'Shortlist published' : 'If selected'}
          </b>
          <p>
            {range(s)} · {s.venue}
          </p>
          {!!s.hits.length && !s.published && (
            <p>
              Possible clash with {s.hits.map((x) => x.title).join(', ')}. This later round only
              affects your schedule if you accept a place.
            </p>
          )}
        </div>
      ))}
      <details>
        <summary>Rules and contact</summary>
        <p>{e.rules || 'No extra requirements.'}</p>
        <p>{e.contact}</p>
      </details>
    </div>
  )
}
function Join({ event: e }: { event: Event }) {
  const { teams, send, busy } = useApp()
  const [tab, change] = useState('Open teams')
  if (e.capacity <= e.taken) return <p className="notice">All places have been taken.</p>
  if (e.maximum === 1)
    return (
      <button
        className="btn"
        disabled={busy}
        onClick={() => send('join', { event: e.id, mode: 'solo' }, 'Registration confirmed')}
      >
        Register for event <ArrowRight />
      </button>
    )
  const open = teams.filter((t) => t.event === e.id && t.public && t.size < e.maximum)
  return (
    <section className="stack divider">
      <h3>Find your team</h3>
      <div className="row chips">
        {['Open teams', 'Create team', 'Invite code'].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => change(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Open teams' ? (
        open.length ? (
          open.map((t) => (
            <div className="row apart box" key={t.id}>
              <div>
                <b>{t.name}</b>{' '}
                <small>
                  {t.size}/{e.maximum} members
                </small>
                <p>{t.need}</p>
              </div>
              <button
                className="btn"
                disabled={busy}
                onClick={() =>
                  send('join', { event: e.id, mode: 'open', team: t.id }, 'You joined ' + t.name)
                }
              >
                Join team
              </button>
            </div>
          ))
        ) : (
          <p>No teams are recruiting yet. Start a team or use a private code.</p>
        )
      ) : (
        <form
          className="stack"
          key={tab}
          onSubmit={(ev) => {
            ev.preventDefault()
            const f = fields(ev.currentTarget)
            send(
              'join',
              {
                ...f,
                public: !!f.public,
                event: e.id,
                mode: tab === 'Invite code' ? 'code' : 'new',
              },
              'Team registration saved',
            )
          }}
        >
          {tab === 'Create team' ? (
            <>
              <label>
                Team name
                <input required name="name" maxLength={40} />
              </label>
              <label>
                Who would you like to join?
                <input
                  name="need"
                  maxLength={120}
                  placeholder="e.g. Someone who can read a star chart"
                />
              </label>
              <label className="check">
                <input type="checkbox" defaultChecked name="public" /> List publicly for students to
                join without a code
              </label>
              <p>
                Each member takes one place. You need {e.minimum} members to compete. Creating a
                team does not reserve extra places.
              </p>
            </>
          ) : (
            <label>
              Invite code
              <input name="code" placeholder="Enter your teammate’s code" required />
            </label>
          )}
          <button className="btn" disabled={busy}>
            {tab === 'Create team' ? 'Create and join' : 'Join team'}
          </button>
        </form>
      )}
    </section>
  )
}

export function EventDetail({ event: e }: { event: Event }) {
  const { actor, roster, teams, accounts, invites, send, busy, dismiss } = useApp()
  const r = roster.find((r) => r.event === e.id)
  const t = teams.find((t) => t.id === r?.team)
  const [confirm, set] = useState(false)
  const slot = e.rounds[0]
  const pending = invites.filter((i) => i.event === e.id && i.student === actor.id)
  return (
    <div className="stack">
      {r ? (
        <>
          <div className="row apart">
            <b>
              {r.duty} · {e.club}
            </b>
            <Badge text={e.status !== 'Live' ? e.status : r.ready ? 'Registered' : 'Forming'} />
          </div>
          {!r.ready && (
            <p className="notice warn">Your team needs {e.minimum} members to unlock passes.</p>
          )}
          <Passes event={e} />
          {t && (
            <div className="box stack">
              <div className="row apart">
                <h3>{t.name}</h3>
                <Badge text={t.size + ' / ' + e.maximum} />
              </div>
              <p>{t.members}</p>
              <p>
                Invite code <b>{t.code}</b> · {t.public ? 'Open' : 'Private'}
              </p>
              {actor.id === t.captain && e.available && t.size < e.maximum && (
                <form
                  className="stack"
                  onSubmit={(ev) => {
                    ev.preventDefault()
                    send(
                      'invite',
                      { event: e.id, team: t.id, ...fields(ev.currentTarget) },
                      'Invitation sent',
                    )
                  }}
                >
                  <label>
                    Invite a student
                    <select name="student" required>
                      <option value="">Select demo student</option>
                      {accounts
                        .filter(
                          (a) =>
                            a.role === 'Student' &&
                            a.id !== actor.id &&
                            !t.members?.split(', ').includes(a.name),
                        )
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} · {roll(a.id)}
                          </option>
                        ))}
                    </select>
                  </label>
                  <button className="btn secondary" disabled={busy}>
                    Send invitation
                  </button>
                  {invites
                    .filter((i) => i.team === t.id)
                    .map((i) => (
                      <small key={i.student}>
                        Pending · {accounts.find((a) => a.id === i.student)?.name}
                      </small>
                    ))}
                </form>
              )}
            </div>
          )}
          <EventFacts event={e} />
          {e.status === 'Live' &&
            !r.places.some((p) => p.scan) &&
            (confirm ? (
              <div className="row wraprow">
                <button
                  className="btn danger"
                  disabled={busy}
                  onClick={async () => {
                    if (await send('leave', { event: e.id }, 'Registration withdrawn')) dismiss()
                  }}
                >
                  Confirm withdrawal
                </button>
                <button className="link" onClick={() => set(false)}>
                  Keep my place
                </button>
              </div>
            ) : (
              <button className="link" onClick={() => set(true)}>
                Withdraw registration
              </button>
            ))}
        </>
      ) : (
        <>
          <div className="largecover">
            <Art art={e.art} />
            <Save event={e} />
          </div>
          <EventFacts event={e} />
          {!e.available ? (
            <p className="notice">Registration is closed.</p>
          ) : (
            <>
              {slot.hits.length ? <Block slot={slot} /> : <Clashes slot={slot} />}
              {pending.map((i) => (
                <div key={i.team} className="box stack">
                  <b>Invitation to {i.name}</b>
                  <div className="row">
                    <button
                      disabled={busy || !!slot.hits.length}
                      className="btn"
                      onClick={() =>
                        send('join', { event: e.id, team: i.team, mode: 'invite' }, 'Team joined')
                      }
                    >
                      Accept invite
                    </button>
                    <button
                      className="link"
                      onClick={() => send('decline', { event: e.id, team: i.team }, 'Declined')}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
              {!slot.hits.length && <Join event={e} />}
            </>
          )}
        </>
      )}
    </div>
  )
}
export function MyEvents() {
  const { events, roster, actor, invites, open, navigate } = useApp()
  const pending = invites.filter((i) => i.student === actor.id)
  return (
    <section className="stack">
      <h2>My events</h2>
      {pending.map((i) => (
        <button className="notice row apart" key={i.team} onClick={() => open(i.event)}>
          Join {i.name} · {events.find((e) => e.id === i.event)?.title} <ArrowRight />
        </button>
      ))}
      {roster.map((r) => {
        const e = events.find((e) => e.id === r.event)!
        return (
          <button key={e.id} className="box row apart listing" onClick={() => open(e.id)}>
            <div className="row">
              <div className="tile">
                <Art art={e.art} />
              </div>
              <div>
                <h3>{e.title}</h3>
                <p>
                  {date(e.day)} · {r.duty} · {e.venue}
                </p>
                <div className="row wraprow">
                  {r.places.map((p) => (
                    <Badge
                      key={p.id}
                      text={
                        p.scan?.revoked
                          ? 'Revoked'
                          : p.scan
                            ? 'Verified'
                            : p.code
                              ? 'View pass'
                              : !r.ready
                                ? 'Forming'
                                : p.closed
                                  ? 'Ended'
                                  : p.status
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
            <ChevronRight />
          </button>
        )
      })}
      {!roster.length && (
        <div className="empty">
          <CalendarDays />
          <h3>No registrations yet</h3>
          <p>Join an event to see your team and entry pass here.</p>
          <button className="link" onClick={() => navigate('Discover')}>
            Explore events <ArrowRight />
          </button>
        </div>
      )}
    </section>
  )
}
export function Timetable() {
  const { sessions, events, roster, open, now } = useApp()
  const items = [
    ...sessions.map((s) => ({
      begins: s.day + 'T' + s.start,
      ends: s.day + 'T' + s.end,
      title: s.course,
      sub: s.kind + ' · Section ' + s.section,
      kind: 'Class',
      event: 0,
    })),
    ...roster.flatMap((r) => {
      const e = events.find((e) => e.id === r.event)!
      const choices = e.rounds
        .filter((x) => !x.primaryRound && !x.published && e.status === 'Live')
        .map((x) => ({ ...x, title: e.title, sub: x.label, kind: 'Conditional' }))
      return [
        ...choices,
        ...r.places.map((p) => ({
          ...p,
          sub: p.label + ' · ' + r.duty,
          kind: p.scan?.revoked ? 'Revoked' : p.scan ? 'Verified' : p.status,
        })),
      ]
    }),
  ].sort((a, b) => a.begins.localeCompare(b.begins))
  return (
    <section className="stack">
      <h2>My schedule</h2>
      <p>Classes and event commitments · Demo timetable · IST</p>
      {Array.from(new Set(items.map((x) => x.begins.slice(0, 10)))).map((day) => (
        <section className="stack" key={day}>
          <h3>
            {day === now.slice(0, 10) ? 'Today · ' : ''}
            {date(day, true)}
          </h3>
          <div className="sheet">
            {items
              .filter((x) => x.begins.startsWith(day))
              .map((x, i) => {
                const content = (
                  <>
                    <b>
                      {span(x.begins.slice(11), x.ends.slice(11))}
                      {x.ends.slice(0, 10) !== day ? ' ' + date(x.ends.slice(0, 10)) : ''}
                    </b>
                    <div>
                      <strong>{x.title}</strong>
                      <small>{x.sub}</small>
                    </div>
                    <Badge text={x.kind} />
                  </>
                )
                return x.event ? (
                  <button key={i} className="line" onClick={() => open(x.event)}>
                    {content}
                  </button>
                ) : (
                  <div key={i} className="line">
                    {content}
                  </div>
                )
              })}
          </div>
        </section>
      ))}
      {!items.length && (
        <p className="notice">
          No classes loaded. Confirm your timetable with the academic office.
        </p>
      )}
    </section>
  )
}
