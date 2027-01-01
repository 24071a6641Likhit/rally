import { createHmac } from 'node:crypto'
import { canManageEvent, canVerifyEvent, notifyEventStaff } from './clubs.mjs'

export class Problem extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
export function check(ok, msg = 'This action is unavailable for this account.', status = 403) {
  if (!ok) throw new Problem(msg, status)
}
export const clock = (db) =>
  db.one('SELECT clock FROM config').clock ??
  new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16)
export const later = (a, b) => (a > b ? a : b)
export const earlier = (a, b) => (a < b ? a : b)
export const overlap = (a, b) => a.begins < b.ends && b.begins < a.ends
export const eligible = (db, r) =>
  !r.team ||
  db.one('SELECT count(*) n FROM roster WHERE team=?', r.team).n >=
    db.one('SELECT minimum FROM events WHERE id=?', r.event).minimum
export const rowsSQL = `SELECT p.*,r.student,r.duty,r.team,r.event,s.venue,s.mode,s.label,s.revision,s.primaryRound,s.closed,e.title,e.club,e.owner,e.status eventStatus
FROM places p JOIN rounds s ON s.id=p.round JOIN roster r ON r.id=p.registration JOIN events e ON e.id=r.event`

export function conflicts(db, student, slot) {
  if (slot.mode === 'Asynchronous') return []
  return db.all(
    rowsSQL +
      ` WHERE r.student=? AND p.status='Confirmed' AND s.closed IS NULL AND e.status='Live'
 AND s.mode!='Asynchronous' AND p.id!=? AND p.begins<? AND p.ends>?`,
    student,
    slot.id || 0,
    slot.ends,
    slot.begins,
  )
}
export function enforce(db, student, slot, privateView = true) {
  const hit = conflicts(db, student, slot)[0]
  check(
    !hit,
    privateView
      ? 'Schedule conflict with ' + hit?.title + '. Resolve the existing registration first.'
      : 'This person is unavailable for that shift.',
    409,
  )
}
export function place(db, r, slot, status = 'Confirmed', expires = null) {
  if (status === 'Confirmed') enforce(db, r.student, { ...slot, id: 0 }, false)
  db.run(
    'INSERT INTO places(registration,round,begins,ends,status,expires) VALUES(?,?,?,?,?,?)',
    r.id,
    slot.id,
    slot.begins,
    slot.ends,
    status,
    expires,
  )
}
export function reconcileChoices(db, now = clock(db)) {
  const expired = []
  for (const p of db.all(rowsSQL + " WHERE p.status IN ('Offered','Resolve') ORDER BY p.id")) {
    const next =
      p.expires <= now
        ? 'Expired'
        : p.status === 'Resolve' && !conflicts(db, p.student, p).length
          ? 'Confirmed'
          : null
    if (next) {
      if (next === 'Expired' && p.primaryRound && p.eventStatus === 'Live') expired.push(p)
      db.run('UPDATE places SET status=?,expires=NULL WHERE id=?', next, p.id)
      const message = p.label + ' · ' + next
      db.run('INSERT INTO notices(recipient,event,message) VALUES(?,?,?)', p.student, p.event, message)
      notifyEventStaff(db, p.event, message)
    }
  }
  return expired
}
export function pass(db, p) {
  return createHmac('sha256', db.one('SELECT secret FROM config').secret)
    .update([p.id, p.round, p.student, p.revision, p.begins, p.ends].join('|'))
    .digest('hex')
    .slice(0, 12)
    .toUpperCase()
}
export function checkIn(db, actor, e, b) {
  check(canVerifyEvent(db, actor, e))
  const p = db.one(rowsSQL + ' WHERE p.id=? AND r.event=?', b.place, e.id)
  check(
    p &&
      actor.id !== p.student &&
      ['In person', 'Hybrid'].includes(p.mode) &&
      p.status === 'Confirmed' &&
      eligible(db, p),
    'No eligible pass for this session.',
    409,
  )
  check(b.confirmed, 'Confirm the campus ID in person.', 400)
  if (b.method === 'QR') check(b.code === pass(db, p), 'Invalid or outdated pass.', 400)
  else check(canManageEvent(db, actor, e) && b.reason, 'A supervisor and reason are required.')
  const existing = db.one('SELECT * FROM scans WHERE place=?', p.id)
  if (existing) {
    check(!existing.revoked, 'This arrival has been revoked.', 409)
    return { message: 'Already checked in · ' + existing.arrival.slice(11) }
  }
  const now = clock(db)
  check(
    !p.closed && e.status === 'Live' && p.begins <= now && now < p.ends,
    'Outside the assigned arrival window.',
    409,
  )
  const clash = db.one(
    `SELECT a.id FROM scans a JOIN places p ON p.id=a.place JOIN roster r ON r.id=p.registration JOIN rounds s ON s.id=p.round WHERE r.student=? AND a.revoked IS NULL AND s.closed IS NULL AND p.ends>?`,
    p.student,
    now,
  )
  check(!clash, 'Conflicting arrival. Ask the coordinator to check the earlier entry.', 409)
  db.run(
    'INSERT INTO scans(place,arrival,verifier,method,reason,venue) VALUES(?,?,?,?,?,?)',
    p.id,
    now,
    actor.id,
    b.method,
    b.reason,
    p.venue,
  )
  db.run(
    'INSERT INTO notices(recipient,event,message) VALUES(?,?,?)',
    p.student,
    e.id,
    'Arrival verified · ' + now.slice(11) + ' IST',
  )
  return { message: 'Checked in · ' + now.slice(11) + ' IST' }
}

// Rebuild small demo projections within the write transaction. Keep removed keys for corrections.
export function reconcile(db) {
  const now = clock(db)
  const current = new Map()
  const evidence =
    db.all(`SELECT a.id,a.arrival,r.student,min(p.ends,coalesce(s.closed,p.ends)) finish
   FROM scans a JOIN places p ON p.id=a.place JOIN rounds s ON s.id=p.round
   JOIN roster r ON r.id=p.registration JOIN events e ON e.id=r.event
   WHERE a.revoked IS NULL AND e.status!='Cancelled'`)
  for (const a of evidence) {
    for (const m of db.all(
      `SELECT m.* FROM meetings m JOIN dated_enrollments n ON n.meeting=m.id
    WHERE n.student=? AND m.cancelled=0 AND m.day BETWEEN ? AND ?`,
      a.student,
      a.arrival.slice(0, 10),
      a.finish.slice(0, 10),
    )) {
      const begins = later(a.arrival, m.day + 'T' + m.start)
      const ends = earlier(a.finish, m.day + 'T' + m.end)
      if (begins < ends) current.set(a.id + '-' + m.id, { scan: a.id, meeting: m.id, begins, ends })
    }
  }
  for (const old of db.all('SELECT * FROM matches')) {
    const key = old.scan + '-' + old.meeting
    const fresh = current.get(key)
    if (fresh && (!old.active || old.begins !== fresh.begins || old.ends !== fresh.ends))
      db.run(
        'UPDATE matches SET begins=?,ends=?,active=1,changed=? WHERE scan=? AND meeting=?',
        fresh.begins,
        fresh.ends,
        now,
        old.scan,
        old.meeting,
      )
    if (!fresh && old.active)
      db.run(
        'UPDATE matches SET active=0,changed=? WHERE scan=? AND meeting=?',
        now,
        old.scan,
        old.meeting,
      )
    current.delete(key)
  }
  for (const x of current.values())
    db.run('INSERT INTO matches VALUES(?,?,?,?,1,NULL)', x.scan, x.meeting, x.begins, x.ends)
}

export function instructorView(db, actor) {
  return db
    .all('SELECT * FROM meetings WHERE instructor=? ORDER BY day,start', actor.id)
    .map((m) => {
      const rows = db.all(
        `SELECT x.*,a.arrival,a.method,r.student,r.duty,u.name,
    coalesce(academic.value,nullif(trim(json_extract(i.profile,'$.rollNumber')),'')) rollNumber,e.title,e.club,s.label,a.venue,s.begins scheduled,s.ends finish,s.closed
    FROM matches x JOIN scans a ON a.id=x.scan JOIN places p ON p.id=a.place
    JOIN roster r ON r.id=p.registration JOIN people u ON u.id=r.student LEFT JOIN identities i ON i.person=u.id
    LEFT JOIN academic_identifiers academic ON academic.person=r.student AND academic.kind='Student'
    JOIN rounds s ON s.id=p.round JOIN events e ON e.id=r.event
    WHERE x.meeting=? AND x.active=1 AND a.revoked IS NULL AND ?=0
      AND EXISTS (SELECT 1 FROM dated_enrollments n WHERE n.meeting=x.meeting AND n.student=r.student)
    ORDER BY u.name,a.arrival`,
        m.id,
        m.cancelled,
      )
      const groups = new Map()
      for (const row of rows) {
        if (!groups.has(row.student))
          groups.set(row.student, {
            name: row.name,
            student: row.student,
            rollNumber: row.rollNumber,
            sources: [],
          })
        groups.get(row.student).sources.push({
          ...row,
          full: row.begins === m.day + 'T' + m.start && row.ends === m.day + 'T' + m.end,
        })
      }
      return { ...m, students: Array.from(groups.values()) }
    })
}
