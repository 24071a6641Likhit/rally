import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { clashes, ready } from './read.mjs'

const required = (max = 500) => z.string().trim().min(1).max(max)
const id = z.number().int().positive()
const day = z.iso.date(),
  time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const text = z.string().trim().max(500).default('')
const eventForm = z.object({
  title: required(60),
  category: z.enum(['Technical', 'Cultural', 'Sports', 'Workshop']),
  art: z.enum(['cosmos', 'sonic', 'build', 'court', 'orbit', 'light', 'ink']),
  day,
  start: time,
  end: time,
  capacity: id.max(5000),
  minimum: id.max(8),
  maximum: id.max(8),
  venue: required(90),
  description: required(1200),
  rules: text,
  contact: z.email().max(140),
})
const schemas = {
  create: eventForm,
  revise: eventForm.extend({ event: id }),
  publish: z.object({ event: id, status: z.enum(['Live', 'Changes', 'Rejected']), reason: text }),
  join: z.object({
    event: id,
    mode: z.enum(['solo', 'new', 'open', 'code']),
    name: text,
    need: text,
    team: id.optional(),
    code: text,
    public: z.boolean().default(true),
  }),
  leave: z.object({ event: id }),
  duty: z.object({
    event: id,
    student: required(30),
    duty: z.enum(['Volunteer', 'Organizer', 'Performer', 'Participant']),
    start: time,
    end: time,
  }),
  delegate: z.object({ event: id, enabled: z.boolean() }),
  session: z.object({
    course: required(90),
    kind: z.enum(['Lecture', 'Lab', 'Quiz', 'Exam', 'Tutorial']),
    day,
    start: time,
    end: time,
  }),
  submit: z.object({ event: id, note: required() }),
  bulk: z.object({ event: id, note: required() }),
  decide: z.object({
    request: id,
    status: z.enum(['Approved', 'Partial', 'Changes', 'Rejected']),
    reason: text,
    start: time.optional(),
    end: time.optional(),
  }),
  close: z.object({ event: id }),
  verify: z.object({ event: id, registration: id, status: z.enum(['Present', 'Absent']) }),
  result: z.object({
    request: id,
    outcome: z.enum([
      'Attendance granted',
      'Session excluded',
      'Authorized absence',
      'Make-up session',
      'No adjustment',
    ]),
    explanation: required(),
  }),
  record: z.object({ request: id }),
  correct: z.object({ request: id, note: required() }),
  announce: z.object({ event: id, message: required() }),
  read: z.object({ id }),
}
export class Problem extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
function check(ok, msg = 'This action is unavailable for this account.', status = 403) {
  if (!ok) throw new Problem(msg, status)
}
export function mutate(store, actor, body) {
  const { all, one, run } = store
  const action = body?.action
  check(Object.hasOwn(schemas, action), 'Unknown action', 400)
  const b = schemas[action].parse(body)
  const who = actor.id
  const role = (expected) => check(actor.role === expected)
  const q =
    b.request &&
    one(
      `SELECT a.*,r.student,r.event,r.present,s.instructor,
    max(r.start,s.start) lo,min(r.end,s.end) hi
    FROM requests a JOIN roster r ON a.registration=r.id JOIN sessions s ON s.id=a.session WHERE a.id=?`,
      b.request,
    )
  if (b.request) check(q, 'Request not found.', 404)
  let event = b.event || q?.event
  const e = event && one('SELECT * FROM events WHERE id=?', event)
  if (event) check(e, 'Event not found.', 404)
  const owns = () => {
    role('Organizer')
    check(e.owner === who)
  }
  const live = () => check(e.status === 'Live', 'This event is not accepting changes.', 409)
  const valid = () =>
    check(b.start < b.end, 'End time must follow start time on the same day.', 400)
  const log = (detail, subject = null, request = null) =>
    run(
      'INSERT INTO history(actor,event,subject,request,detail) VALUES(?,?,?,?,?)',
      who,
      event,
      subject,
      request,
      detail,
    )
  const notify = (recipient, message) => {
    if (recipient)
      run('INSERT INTO notices(recipient,event,message) VALUES(?,?,?)', recipient, event, message)
  }
  const broadcast = (message) =>
    all('SELECT student FROM roster WHERE event=?', event).forEach((r) =>
      notify(r.student, message),
    )
  const myRow = () => one('SELECT * FROM roster WHERE student=? AND event=?', who, event)
  const hasCases = (r) => one('SELECT id FROM requests WHERE registration=?', r.id)
  const enrolled = () => {
    role('Student')
    const r = myRow()
    check(r, 'Register first.', 409)
    return r
  }
  const capacity = () =>
    check(
      one('SELECT count(*) n FROM roster WHERE event=?', event).n < e.capacity,
      'This event has filled up.',
      409,
    )
  const changed = () => check(!q.outcome, 'The academic decision has already been recorded.', 409)
  switch (action) {
    case 'read':
      run('UPDATE notices SET seen=1 WHERE id=? AND recipient=?', b.id, who)
      return
    case 'create':
    case 'revise': {
      role('Organizer')
      valid()
      check(b.minimum <= b.maximum && b.maximum <= b.capacity, 'Check team size and capacity.', 400)
      const fields = [
        'title',
        'category',
        'art',
        'venue',
        'day',
        'start',
        'end',
        'capacity',
        'minimum',
        'maximum',
        'description',
        'rules',
        'contact',
      ]
      const values = fields.map((f) => b[f])
      if (action === 'create') {
        event = run(
          `INSERT INTO events(owner,club,status,${fields.join(',')}) VALUES(?,?,'Pending',${fields.map(() => '?')})`,
          who,
          actor.club,
          ...values,
        )
      } else {
        owns()
        check(e.status === 'Changes', 'This proposal cannot be revised now.', 409)
        run(
          `UPDATE events SET status='Pending', reason='',${fields.map((f) => f + '=?')} WHERE id=?`,
          ...values,
          event,
        )
      }
      log('Submitted for event approval')
      notify('office', 'New event proposal for review.')
      return { event }
    }
    case 'publish':
      role('Reviewer')
      check(e.status === 'Pending', 'Proposal already handled.', 409)
      check(b.status === 'Live' || b.reason, 'Add a reason.', 400)
      run('UPDATE events SET status=?,reason=? WHERE id=?', b.status, b.reason, event)
      notify(e.owner, 'Event review · ' + b.status + ' ' + b.reason)
      log('Event review · ' + b.status + ' ' + b.reason)
      return
    case 'session': {
      role('Student')
      valid()
      check(
        !one(
          'SELECT 1 FROM sessions WHERE student=? AND course=? AND day=? AND start=?',
          who,
          b.course,
          b.day,
          b.start,
        ),
        'That class already exists.',
        409,
      )
      run(
        'INSERT INTO sessions(student,course,kind,day,start,end,instructor) VALUES(?,?,?,?,?,?,?)',
        who,
        b.course,
        b.kind,
        b.day,
        b.start,
        b.end,
        'faculty',
      )
      return
    }
    case 'join': {
      role('Student')
      live()
      check(!myRow(), 'You already have a place in this event.', 409)
      capacity()
      let team = null
      if (e.maximum === 1) check(b.mode === 'solo', 'This is an individual event.', 400)
      else if (b.mode === 'new') {
        check(
          b.name && b.name.length <= 40 && b.need.length <= 120,
          'Enter a short team name and description.',
          400,
        )
        check(
          !one('SELECT id FROM teams WHERE event=? AND name=?', event, b.name),
          'That team name is taken.',
          409,
        )
        const code = randomBytes(4).toString('hex').toUpperCase()
        team = run(
          'INSERT INTO teams(event,name,need,code,public,captain) VALUES(?,?,?,?,?,?)',
          event,
          b.name,
          b.need,
          code,
          Number(b.public),
          who,
        )
      } else {
        const t =
          b.mode === 'open' && b.team
            ? one('SELECT * FROM teams WHERE event=? AND id=? AND public=1', event, b.team)
            : b.mode === 'code' &&
              one('SELECT * FROM teams WHERE event=? AND code=?', event, b.code.toUpperCase())
        check(t, 'Enter a valid invite code or select an open team.', 400)
        team = t.id
        check(
          one('SELECT count(*) n FROM roster WHERE team=?', team).n < e.maximum,
          'Team is full.',
          409,
        )
        notify(t.captain, actor.name + ' joined ' + t.name + '.')
      }
      run(
        "INSERT INTO roster(event,student,team,duty,start,end) VALUES(?,?,?,'Participant',?,?)",
        event,
        who,
        team,
        e.start,
        e.end,
      )
      log('Registered', who)
      return
    }
    case 'leave': {
      live()
      const r = enrolled()
      check(
        !hasCases(r),
        'A submitted request locks your registration. Contact the organizer.',
        409,
      )
      const rest = all('SELECT * FROM roster WHERE team=? AND student<>? ORDER BY id', r.team, who)
      check(
        rest.length >= e.minimum || !rest.some(hasCases),
        'Leaving would invalidate a teammate’s request.',
        409,
      )
      run('DELETE FROM roster WHERE id=?', r.id)
      if (r.team) {
        if (!rest.length) run('DELETE FROM teams WHERE id=?', r.team)
        else {
          run('UPDATE teams SET captain=? WHERE id=? AND captain=?', rest[0].student, r.team, who)
          rest.forEach((m) =>
            notify(m.student, actor.name + ' left your team. Check the team size.'),
          )
        }
      }
      log('Withdrew', who)
      return
    }
    case 'delegate': {
      live()
      const r = enrolled()
      run('UPDATE roster SET delegated=? WHERE id=?', Number(b.enabled), r.id)
      return
    }
    case 'duty': {
      owns()
      live()
      valid()
      check(one("SELECT id FROM people WHERE id=? AND role='Student'", b.student))
      const r = one('SELECT * FROM roster WHERE event=? AND student=?', event, b.student)
      if (r) {
        check(!hasCases(r), 'This duty already has an academic request.', 409)
        check(!r.team || b.duty === 'Participant', 'Team members keep their participant role.', 409)
        run(
          'UPDATE roster SET duty=?,start=?,end=?,delegated=0 WHERE id=?',
          b.duty,
          b.start,
          b.end,
          r.id,
        )
      } else {
        check(b.duty !== 'Participant', 'Students register themselves as participants.', 400)
        capacity()
        run(
          'INSERT INTO roster(event,student,duty,start,end) VALUES(?,?,?,?,?)',
          event,
          b.student,
          b.duty,
          b.start,
          b.end,
        )
      }
      notify(
        b.student,
        'Duty assigned · ' + b.duty + ' ' + b.start + '–' + b.end + '. Review any conflicts.',
      )
      log(b.duty + ' ' + b.start + '–' + b.end, b.student)
      return
    }
    case 'submit':
    case 'bulk': {
      live()
      let rows
      if (action === 'bulk') {
        owns()
        rows = all('SELECT * FROM roster WHERE event=? AND delegated=1', event)
      } else rows = [enrolled()]
      let count = 0
      for (const row of rows) {
        if (!ready(store, row)) continue
        for (const s of clashes(store, row)) {
          const old = one('SELECT * FROM requests WHERE registration=? AND session=?', row.id, s.id)
          if (old && (old.status !== 'Changes' || action === 'bulk')) continue
          if (old)
            run("UPDATE requests SET note=?,status='Pending',reason='' WHERE id=?", b.note, old.id)
          const request =
            old?.id ||
            run(
              "INSERT INTO requests(registration,session,note,status) VALUES(?,?,?,'Pending')",
              row.id,
              s.id,
              b.note,
            )
          log('Submitted · ' + b.note, row.student, request)
          if (action === 'bulk')
            notify(row.student, 'Your coordinator submitted a request for ' + s.course + '.')
          count++
        }
      }
      check(count, 'No new eligible conflicts to submit.', 409)
      notify('office', count + ' session request(s) awaiting review.')
      return { count }
    }
    case 'decide': {
      role('Reviewer')
      check(q.status === 'Pending', 'A reviewer already processed this request.', 409)
      check(b.status === 'Approved' || b.reason, 'Add a reason for this decision.', 400)
      let lo = null,
        hi = null
      if (b.status === 'Approved') {
        lo = q.lo
        hi = q.hi
      }
      if (b.status === 'Partial') {
        valid()
        check(
          b.start >= q.lo && b.end <= q.hi && (b.start !== q.lo || b.end !== q.hi),
          'Select a shorter interval within the overlap.',
          400,
        )
        lo = b.start
        hi = b.end
      }
      run(
        'UPDATE requests SET status=?,reason=?,allowedStart=?,allowedEnd=? WHERE id=?',
        b.status,
        b.reason,
        lo,
        hi,
        q.id,
      )
      const decision = b.status + (lo ? ' ' + lo + '–' + hi : '')
      log('Permission · ' + decision + ' ' + b.reason, q.student, q.id)
      notify(q.student, 'Permission · ' + decision + ' ' + b.reason)
      notify(
        e.owner,
        one('SELECT name FROM people WHERE id=?', q.student).name + ' · permission ' + decision,
      )
      if (lo)
        notify(
          q.instructor,
          'Approved conflict · ' + lo + '–' + hi + '. Review the course session.',
        )
      return
    }
    case 'close':
      owns()
      live()
      check(
        !one(
          `SELECT 1 FROM requests a JOIN roster r ON a.registration=r.id
        WHERE r.event=? AND a.status IN ('Pending','Changes')`,
          event,
        ),
        'Resolve outstanding permission requests before closing the demo.',
        409,
      )
      run("UPDATE events SET status='Ended' WHERE id=?", event)
      broadcast('Event ended. The club can now confirm participation.')
      log('Ended event')
      return
    case 'verify': {
      owns()
      check(e.status === 'Ended', 'End the event before verifying attendance.', 409)
      const r = one('SELECT * FROM roster WHERE id=? AND event=?', b.registration, event)
      check(r && ready(store, r), 'Ineligible registration.', 409)
      check(
        !one('SELECT id FROM requests WHERE registration=? AND outcome IS NOT NULL', r.id),
        'A course decision has already been issued.',
        409,
      )
      run('UPDATE roster SET present=? WHERE id=?', b.status, r.id)
      log('Participation · ' + b.status, r.student)
      notify(r.student, 'Participation · ' + b.status)
      for (const a of all(
        'SELECT * FROM requests WHERE registration=? AND allowedStart IS NOT NULL',
        r.id,
      )) {
        log('Participation · ' + b.status, r.student, a.id)
        notify(
          one('SELECT instructor FROM sessions WHERE id=?', a.session).instructor,
          'Participation verified · ' + b.status,
        )
      }
      return
    }
    case 'result':
      role('Instructor')
      check(q.instructor === who && q.allowedStart)
      check(
        q.present === 'Present' || (q.present === 'Absent' && b.outcome === 'No adjustment'),
        'Check participation before deciding.',
        409,
      )
      if (!q.correction) changed()
      run(
        'UPDATE requests SET outcome=?,explanation=?,recorded=?,correction=NULL WHERE id=?',
        b.outcome,
        b.explanation,
        Number(b.outcome === 'No adjustment'),
        q.id,
      )
      log(b.outcome + ' · ' + b.explanation, q.student, q.id)
      notify(q.student, 'Course decision · ' + b.outcome + '.')
      return
    case 'record':
      role('Instructor')
      check(q.instructor === who && q.outcome && !q.recorded && !q.correction)
      run('UPDATE requests SET recorded=1 WHERE id=?', q.id)
      log('Instructor confirmed external record update', q.student, q.id)
      notify(q.student, 'Instructor confirmed the academic record update.')
      return
    case 'correct':
      role('Student')
      check(q.student === who && q.outcome && !q.correction)
      run('UPDATE requests SET correction=? WHERE id=?', b.note, q.id)
      log('Correction requested · ' + b.note, who, q.id)
      notify(q.instructor, 'Correction requested · ' + actor.name)
      return
    case 'announce':
      owns()
      check(['Live', 'Ended'].includes(e.status))
      broadcast(b.message)
      log('Announcement · ' + b.message)
      return
  }
}
