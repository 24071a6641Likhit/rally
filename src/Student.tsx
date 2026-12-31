import { useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock3,
  MapPin,
  Users,
  Orbit,
  Trophy,
  Mic2,
  Code2,
  Palette,
  Camera,
} from 'lucide-react'
import { date, size, span, fields, range, instant, roll, useApp, type Event } from './model'
import { Block, Passes, Clashes, Badge } from './Workflow'
import Art from './Art'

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

export function EventDetail({ event: e, close }: { event: Event; close: () => void }) {
  const { actor, roster, teams, accounts, invites, send, busy } = useApp()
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
          {e.certificate && (
            <div className="certificate stack">
              <div className="eyebrow">Rally · {e.club}</div>
              <h3>Certificate of participation</h3>
              <strong>{actor.name}</strong>
              <p>
                {e.title} · {date(e.day, true)}
              </p>
              <a href={'/verify/' + r.id + '/' + e.certificate} target="_blank" rel="noreferrer">
                Verify demo certificate · {e.certificate}
              </a>
              <button className="btn" onClick={() => window.print()}>
                Print or save as PDF
              </button>
            </div>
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

          {e.status === 'Live' &&
            !r.places.some((p) => p.scan) &&
            (confirm ? (
              <div className="row wraprow">
                <button
                  className="btn danger"
                  disabled={busy}
                  onClick={async () => {
                    if (await send('leave', { event: e.id }, 'Registration withdrawn')) close()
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
                <Art art={e.art} image={e.site.thumbnail || e.site.banner} />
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
