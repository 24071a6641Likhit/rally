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
  kinds,
  useApp,
  type Event,
  type Row,
} from './model'
import { CaseCard, Badge } from './Workflow'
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
              e.status === 'Ended'
                ? 'Ended'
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
      (!available || (e.taken < e.capacity && e.status === 'Live')) &&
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
          {span(e.start, e.end)}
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
function Permission({ event: e, row: r }: { event: Event; row: Row }) {
  const { requests, busy, send } = useApp()
  const cases = requests.filter((q) => q.registration === r.id)
  const pending = r.conflicts.filter(
    (s) => !cases.some((q) => q.session === s.id && q.status !== 'Changes'),
  )
  const approved = cases.filter((q) => q.allowedStart)
  const needsReview = cases.some((q) => q.status === 'Pending')
  const next = pending.length
    ? 0
    : needsReview
      ? 1
      : r.present === 'Unverified'
        ? 2
        : approved.some((q) => !q.outcome || q.correction || !q.recorded)
          ? 3
          : 4
  const steps = ['Request', 'Permission', 'Participation', 'Outcome']
  return (
    <section className="stack divider">
      <h3>Academic permissions</h3>
      {r.conflicts.length > 0 &&
        (approved.length || pending.length || needsReview ? (
          <ol className="progress">
            {steps.map((label, i) => (
              <li
                key={label}
                className={i < next ? 'done' : i === next ? 'now' : ''}
                aria-current={i === next ? 'step' : undefined}
              >
                <b>{i < next ? <Check /> : i + 1}</b>
                {label}
              </li>
            ))}
          </ol>
        ) : (
          <p className="notice warn">No permission was granted. Review the decisions below.</p>
        ))}
      {needsReview && (
        <p className="notice">
          Waiting for the reviewer. You’ll receive a separate decision for each session.
        </p>
      )}
      <p>
        Your duty runs from {span(r.start, r.end)}. Permission to miss a class and attendance credit
        are separate decisions.
      </p>
      {r.conflicts.length === 0 && (
        <p className="notice">
          No overlap on your saved timetable. Check that all your classes and assessments are
          listed.
        </p>
      )}
      {pending.length > 0 && (
        <div className="stack">
          {pending.map((s) => (
            <p key={s.id} className="notice warn">
              <b>
                {s.course} · {s.kind}
              </b>
              <br />
              Overlap from {span(s.overlapStart, s.overlapEnd)}
            </p>
          ))}
          {!r.ready ? (
            <p>Reach the team minimum before requesting permission.</p>
          ) : e.status === 'Live' ? (
            <>
              <form
                className="stack"
                onSubmit={(ev) => {
                  ev.preventDefault()
                  send(
                    'submit',
                    { event: e.id, ...fields(ev.currentTarget) },
                    'Permission request sent',
                  )
                }}
              >
                <label>
                  Supporting details
                  <textarea
                    name="note"
                    maxLength={500}
                    required
                    placeholder="Explain your role and why you need this time."
                  />
                </label>
                <button className="btn" disabled={busy}>
                  Request permission for {pending.length} session{pending.length === 1 ? '' : 's'}
                </button>
              </form>
              <small>
                Submitting locks your event registration. Each session is reviewed separately.
              </small>
              <label className="check">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={!!r.delegated}
                  onChange={(ev) =>
                    send(
                      'delegate',
                      { event: e.id, enabled: ev.target.checked },
                      'Preference saved',
                    )
                  }
                />{' '}
                Allow the club to submit new conflicts on my behalf
              </label>
            </>
          ) : (
            <p>Requests are closed for this event.</p>
          )}
        </div>
      )}
      {cases.map((q) => (
        <CaseCard key={q.id} request={q} />
      ))}
    </section>
  )
}
export function EventDetail({ event: e }: { event: Event }) {
  const { roster, teams, sessions, send, requests, busy, navigate } = useApp()
  const r = roster.find((r) => r.event === e.id)
  const team = teams.find((t) => t.id === r?.team)
  const conflicts = sessions.filter((s) => s.day === e.day && s.start < e.end && s.end > e.start)
  const [leaving, ask] = useState(false)
  return (
    <div className="stack">
      <div className="largecover">
        <Art art={e.art} />
        <Save event={e} />
      </div>
      <EventFacts event={e} />
      {r ? (
        <>
          <div className="box stack">
            <div className="row apart">
              <b className="row">
                <Check />
                {r.duty} · {r.ready ? 'Registered' : 'Team forming'}
              </b>
              <Badge text={r.present} />
            </div>
            {team && (
              <>
                <b>
                  {team.name} · {team.size}/{e.maximum}
                </b>
                <p>{team.members}</p>
                <p>
                  Invite code <strong>{team.code}</strong> ·{' '}
                  {team.public ? 'Open team' : 'Private team'}
                </p>
                {!r.ready && <small>Still need {e.minimum - team.size} more to compete.</small>}
              </>
            )}
          </div>
          <Permission event={e} row={r} />
          {e.status === 'Live' &&
            !requests.some((q) => q.event === e.id) &&
            (leaving ? (
              <div className="row">
                <button className="btn secondary" onClick={() => ask(false)}>
                  Keep my place
                </button>
                <button
                  className="btn danger"
                  disabled={busy}
                  onClick={async () => {
                    if (await send('leave', { event: e.id }, 'Registration withdrawn')) ask(false)
                  }}
                >
                  Confirm withdrawal
                </button>
              </div>
            ) : (
              <button className="link" onClick={() => ask(true)}>
                Withdraw registration
              </button>
            ))}
        </>
      ) : e.status === 'Live' ? (
        <>
          {conflicts.length ? (
            <div className="notice warn">
              <b className="row">
                <TriangleAlert /> {conflicts.length} academic conflict
                {conflicts.length > 1 ? 's' : ''}
              </b>
              {conflicts.map((s) => (
                <p key={s.id}>
                  {s.course} · {s.kind} · {span(s.start, s.end)}
                </p>
              ))}
              <p>You can register and then request permission.</p>
            </div>
          ) : (
            <div className="notice">
              No overlaps found in your{' '}
              <button className="link" onClick={() => navigate('Timetable')}>
                saved timetable
              </button>
              .
            </div>
          )}
          <Join event={e} />
        </>
      ) : null}
    </div>
  )
}
export function MyEvents() {
  const { roster, events, requests, open, navigate } = useApp()
  return (
    <section className="stack">
      <h2>My events</h2>
      {roster.map((r) => {
        const e = events.find((e) => e.id === r.event)!
        return (
          <button key={r.id} className="box row apart listing" onClick={() => open(r.event)}>
            <div className="row">
              <div className="tile">
                <Art art={e.art} />
              </div>
              <div>
                <h3>{e.title}</h3>
                <p>
                  {date(e.day)} · {r.duty} · {span(r.start, r.end)}
                </p>
                <div className="row wraprow">
                  <Badge
                    text={r.ready ? (e.status === 'Ended' ? r.present : 'Registered') : 'Forming'}
                  />
                  {r.conflicts.map((s) => (
                    <Badge
                      key={s.id}
                      text={
                        requests.find((q) => q.session === s.id && q.event === e.id)?.outcome ||
                        requests.find((q) => q.session === s.id && q.event === e.id)?.status ||
                        s.kind + ' conflict'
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
          No registrations yet.{' '}
          <button className="link" onClick={() => navigate('Discover')}>
            Explore events
          </button>
        </div>
      )}
    </section>
  )
}
export function Timetable() {
  const { sessions, accounts, send, busy } = useApp()
  const [adding, add] = useState(false)
  return (
    <section className="stack">
      <div className="row apart">
        <h2>Timetable</h2>
        <button className="btn" onClick={() => add(!adding)}>
          {adding ? (
            'Cancel'
          ) : (
            <>
              <Plus />
              Add session
            </>
          )}
        </button>
      </div>
      <p>
        These one-off classes are used for conflict checks. In this demo, Dr. A. Mehta handles all
        courses.
      </p>
      {adding && (
        <form
          className="stack box"
          onSubmit={async (ev) => {
            ev.preventDefault()
            if (await send('session', fields(ev.currentTarget), 'Session added')) add(false)
          }}
        >
          <div className="pair">
            <label>
              Course
              <input name="course" placeholder="CS 203 · Algorithms" required />
            </label>
            <label>
              Type
              <select name="kind">
                {kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Date
              <input type="date" name="day" required />
            </label>
            <label>
              Start
              <input type="time" name="start" required />
            </label>
            <label>
              End
              <input type="time" name="end" required />
            </label>
          </div>
          <button className="btn" disabled={busy}>
            Save session
          </button>
        </form>
      )}
      {!sessions.length && (
        <div className="empty">Add your first class to check for conflicts.</div>
      )}
      {sessions.map((s) => (
        <div className="box row apart" key={s.id}>
          <div>
            <b>{s.course}</b>
            <p>
              {s.kind} · {accounts.find((a) => a.id === s.instructor)?.name}
            </p>
          </div>
          <div>
            {date(s.day)}
            <p>{span(s.start, s.end)}</p>
          </div>
        </div>
      ))}
    </section>
  )
}
