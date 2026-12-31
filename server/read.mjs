import {
  eligible,
  conflicts,
  canVerify,
  pass,
  clock,
  rowsSQL,
  instructorView,
} from './attendance.mjs'
export function snapshot(db, actor) {
  const { all } = db
  const accounts = all('SELECT * FROM people')
  const now = clock(db)
  const notices = all('SELECT * FROM notices WHERE recipient=? ORDER BY id DESC', actor.id)
  const state = {
    actor,
    accounts,
    notices,
    now,
    events: [],
    teams: [],
    roster: [],
    sessions: [],
    invites: [],
    classes: [],
  }
  if (actor.role === 'Instructor') return { ...state, classes: instructorView(db, actor) }
  const student = actor.role === 'Student'
  const review = actor.role === 'Reviewer'
  if (review) state.sessions = all('SELECT * FROM meetings ORDER BY day,start')
  if (student)
    state.sessions = all(
      'SELECT m.* FROM meetings m JOIN enrollments n ON m.id=n.meeting WHERE n.student=? AND m.cancelled=0 ORDER BY day,start',
      actor.id,
    )
  const hits = (p) =>
    student
      ? conflicts(db, actor.id, p).map(({ title, event, begins, ends, id }) => ({
          title,
          event,
          begins,
          ends,
          id,
        }))
      : []
  state.events = all(
    `SELECT e.*, (SELECT count(*) FROM roster WHERE event=e.id) taken FROM events e ORDER BY day,start`,
  )
    .filter((e) =>
      review
        ? e.status === 'Pending'
        : student
          ? ['Live', 'Cancelled', 'Ended'].includes(e.status)
          : canVerify(actor, e),
    )
    .map((e) => {
      const rounds = all(
        'SELECT * FROM rounds WHERE event=? ORDER BY primaryRound DESC,begins',
        e.id,
      )
      const first = rounds[0]
      return {
        ...e,
        rounds: rounds.map((s) => ({ ...s, hits: hits({ ...s, id: 0 }) })),
        available: e.status === 'Live' && !first.closed && now < (e.deadline || first.ends),
      }
    })
  if (review) return state
  if (student || actor.role === 'Organizer') {
    state.teams = all(
      `SELECT t.*,e.owner,count(r.id) size,group_concat(p.name,', ') members,max(r.student=?) mine
 FROM teams t JOIN roster r ON r.team=t.id JOIN people p ON p.id=r.student JOIN events e ON t.event=e.id GROUP BY t.id
 HAVING t.public=1 OR mine OR e.owner=?`,
      actor.id,
      actor.id,
    ).map((t) => ({
      ...t,
      code: t.mine ? t.code : null,
      members: t.mine || t.owner === actor.id ? t.members : null,
    }))
    state.invites = all(
      `SELECT i.*,t.event,t.name FROM invites i JOIN teams t ON i.team=t.id WHERE i.student=? OR t.captain=?`,
      actor.id,
      actor.id,
    )
  }
  state.roster = all(
    `SELECT r.*,p.name FROM roster r JOIN people p ON r.student=p.id
  JOIN events e ON r.event=e.id WHERE r.student=? OR e.owner=? OR (e.club=? AND ?='Verifier')`,
    actor.id,
    actor.id,
    actor.club,
    actor.role,
  ).map((r) => {
    const ready = eligible(db, r)
    const places = all(rowsSQL + ' WHERE p.registration=? ORDER BY s.begins', r.id).map((p) => {
      const scan = db.one('SELECT id,arrival,revoked,method FROM scans WHERE place=?', p.id)
      const allowed =
        ready &&
        p.status === 'Confirmed' &&
        p.mode === 'In person' &&
        !p.closed &&
        p.eventStatus === 'Live' &&
        now < p.ends &&
        !scan
      return {
        ...p,
        scan,
        code: allowed && student ? pass(db, p) : undefined,
        canScan: allowed && p.begins <= now,
        hits: hits(p),
      }
    })
    return { ...r, ready, places }
  })
  return state
}
