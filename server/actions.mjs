import { randomBytes } from 'node:crypto'
import { deliver } from './sites.mjs'
import { z } from 'zod'
import { schema } from '../shared/site.js'
import { site, saveConfig, extra, perform, registrationGuard, permitted } from './sites.mjs'
import {
  Problem,
  check,
  eligible,
  clock,
  checkIn,
  place,
  enforce,
  conflicts,
  rowsSQL,
  reconcile,
  reconcileChoices,
} from './attendance.mjs'
export { Problem }
const mode = z.enum(['In person', 'Live online', 'Asynchronous', 'Hybrid'])
const moment = z.iso.datetime({ local: true, precision: -1 }).refine((t) => t.length === 16)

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
  endDay: day.optional(),
  deadline: moment.optional(),
  mode: mode.default('In person'),
  start: time,
  end: time,
  capacity: id.max(5000),
  minimum: id.max(8),
  maximum: id.max(8),
  venue: required(90),
  description: required(9000),
  rules: z.string().trim().max(9000).default(''),
  site: schema.optional(),
  draft: z.boolean().default(false),
  revision: id.optional(),
  contact: z.email().max(140),
})
const schemas = {
  ...extra,
  draft: eventForm.extend({
    event: id.optional(),
    draft: z.literal(true),
    venue: z.string().max(90),
    description: z.string().max(9000),
    contact: z.string().max(140),
  }),
  create: eventForm,
  revise: eventForm.extend({ event: id }),
  publish: z.object({ event: id, status: z.enum(['Live', 'Changes', 'Rejected']), reason: text }),
  join: z.object({
    event: id,
    mode: z.enum(['solo', 'new', 'open', 'code', 'invite']),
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
  scan: z.object({
    event: id,
    place: id,
    code: text,
    confirmed: z.boolean(),
    method: z.enum(['QR', 'Staffed desk']),
    reason: text,
  }),
  revoke: z.object({ event: id, scan: id, reason: required() }),
  end: z.object({ event: id, round: id }),
  cancel: z.object({ event: id, reason: required() }),
  advance: z.object({ now: moment }),
  meeting: z.object({
    meeting: id,
    day,
    start: time,
    end: time,
    cancelled: z.boolean(),
    instructor: required(50),
  }),
  invite: z.object({ event: id, team: id, student: required(30) }),
  decline: z.object({ event: id, team: id }),
  addRound: z.object({
    event: id,
    label: required(60),
    instructions: text,
    begins: moment,
    ends: moment,
    mode,
    venue: required(80),
  }),
  shortlist: z.object({ event: id, round: id, registrations: z.array(id).min(1), expires: moment }),
  move: z.object({ event: id, round: id, begins: moment, ends: moment, expires: moment }),
  choose: z.object({ event: id, place: id, accept: z.boolean(), release: z.array(id).default([]) }),
  announce: z.object({
    event: id,
    message: required(),
    title: text,
    due: z.union([moment, z.literal('')]).default(''),
    audience: z.enum(['Public', 'Roster', 'Staff', 'Participants']).default('Roster'),
  }),
  read: z.object({ id }),
}
export function mutate(store, actor, body) {
  const response = apply(store, actor, body)
  deliver(store)
  for (const p of reconcileChoices(store)) {
    const student = store.one('SELECT * FROM people WHERE id=?', p.student)
    apply(store, student, { action: 'leave', event: p.event }, true)
  }
  reconcile(store)
  return response
}
function apply(store, actor, body, expired = false) {
  const { all, one, run } = store
  const action = body?.action
  check(Object.hasOwn(schemas, action), 'Unknown action', 400)
  const b = schemas[action].parse(body)
  const who = actor.id
  const role = (expected) => check(actor.role === expected)
  const now = clock(store)
  let event = b.event
  const e = event && one('SELECT * FROM events WHERE id=?', event)
  if (event) check(e, 'Event not found.', 404)
  const slot = event && one('SELECT * FROM rounds WHERE event=? AND primaryRound=1', event)
  const round = b.round && one('SELECT * FROM rounds WHERE event=? AND id=?', event, b.round)
  if (b.round) check(round && (!round.closed || action === 'submit'), 'Session unavailable.', 409)
  const owns = () => {
    if (
      actor.role === 'Staff' &&
      ['Live', 'Ended'].includes(e.status) &&
      ['decide', 'moderate', 'duty', 'addRound', 'shortlist', 'move', 'announce', 'end'].includes(
        action,
      )
    ) {
      check(site(store, event).cfg.staff[who] === 'Coordinator')
      return
    }
    role('Organizer')
    check(e.owner === who)
  }
  const live = () => check(e.status === 'Live', 'This event is not accepting changes.', 409)
  const valid = () =>
    check(b.start < b.end, 'End time must follow start time on the same day.', 400)
  const log = (detail, subject = null) =>
    run(
      'INSERT INTO history(actor,event,subject,detail) VALUES(?,?,?,?)',
      who,
      event || null,
      subject,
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
  const locked = (r) =>
    one('SELECT a.id FROM scans a JOIN places p ON p.id=a.place WHERE p.registration=?', r.id)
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
  const registrationOpen = () =>
    check(slot && !slot.closed && now < (e.deadline || slot.ends), 'Registration has closed.', 409)
  if (Object.hasOwn(extra, action))
    return perform(store, actor, e, b, {
      live,
      role,
      owns,
      registrationOpen,
      myRow,
      notify,
      broadcast,
      log,
      action,
    })
  switch (action) {
    case 'read':
      run('UPDATE notices SET seen=1 WHERE id=? AND recipient=?', b.id, who)
      return
    case 'draft':
    case 'create':
    case 'revise': {
      role('Organizer')
      b.endDay ||= b.day
      check(b.day + 'T' + b.start < b.endDay + 'T' + b.end, 'End must be after the start.', 400)
      b.deadline ||= b.endDay + 'T' + b.end
      check(
        (b.draft || e?.status === 'Live' || now < b.deadline) &&
          b.deadline <= b.endDay + 'T' + b.end,
        'Choose a future deadline by the end of the session.',
        400,
      )
      check(b.minimum <= b.maximum && b.maximum <= b.capacity, 'Check team size and capacity.', 400)
      const fields = [
        'title',
        'category',
        'art',
        'venue',
        'day',
        'endDay',
        'deadline',
        'mode',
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
      if (action === 'create' || (action === 'draft' && !event)) {
        event = run(
          `INSERT INTO events(owner,club,status,${fields.join(',')}) VALUES(?,?,'Pending',${fields.map(() => '?')})`,
          who,
          actor.club,
          ...values,
        )
      } else {
        owns()
        if (e.status === 'Live') {
          check(b.site && !b.draft, 'Use published event settings.', 400)
          check(
            b.day === e.day &&
              b.start === e.start &&
              b.end === e.end &&
              b.endDay === (e.endDay || e.day) &&
              b.mode === e.mode &&
              b.venue === e.venue,
            'Use round operations to move a published session.',
            409,
          )
          check(
            b.minimum === e.minimum &&
              b.maximum === e.maximum &&
              b.capacity >= one('SELECT count(*) n FROM roster WHERE event=?', event).n,
            'Keep existing team limits and registered places.',
            409,
          )
          saveConfig(store, e, b, true, notify)
          run(
            'UPDATE events SET ' + fields.map((f) => f + '=?').join(',') + ' WHERE id=?',
            ...values,
            event,
          )
          run('UPDATE rounds SET label=? WHERE id=?', b.site.mainLabel, slot.id)
          log('Published changes · ' + b.title + ' · deadline ' + b.deadline)
          broadcast('Event details updated. Review the rules and schedule for ' + b.title + '.')
          return { event }
        }
        check(['Draft', 'Changes'].includes(e.status), 'This proposal cannot be revised now.', 409)
        run(
          `UPDATE events SET status='Pending', reason='',${fields.map((f) => f + '=?')} WHERE id=?`,
          ...values,
          event,
        )
      }
      run('DELETE FROM rounds WHERE event=?', event)
      run(
        "INSERT INTO rounds(event,label,venue,begins,ends,mode,primaryRound,published) VALUES(?,'Main session',?,?,?,?,1,1)",
        event,
        b.venue,
        b.day + 'T' + b.start,
        b.endDay + 'T' + b.end,
        b.mode,
      )
      saveConfig(store, { id: event }, b, false, () => {})
      if (b.site)
        run('UPDATE rounds SET label=? WHERE event=? AND primaryRound=1', b.site.mainLabel, event)
      if (b.draft) {
        run("UPDATE events SET status='Draft' WHERE id=?", event)
        log('Saved event draft')
        return { event }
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
      if (b.status === 'Live') {
        const cfg = site(store, event).cfg
        if (cfg.visibility !== 'Public')
          for (const user of cfg.audience) notify(user, 'You have access to ' + e.title + '.')
      }
      notify(e.owner, 'Event review · ' + b.status + ' ' + b.reason)
      log('Event review · ' + b.status + ' ' + b.reason)
      return
    case 'join': {
      role('Student')
      live()
      check(!myRow(), 'You already have a place in this event.', 409)
      registrationGuard(store, e, who)
      registrationOpen()
      enforce(store, who, { ...slot, id: 0 })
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
            : b.mode === 'invite' && b.team
              ? one(
                  'SELECT t.* FROM invites i JOIN teams t ON t.id=i.team WHERE i.student=? AND t.event=? AND t.id=?',
                  who,
                  event,
                  b.team,
                )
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
      place(store, myRow(), slot)
      run(
        'DELETE FROM invites WHERE student=? AND team IN (SELECT id FROM teams WHERE event=?)',
        who,
        event,
      )
      log('Registered', who)
      return
    }
    case 'leave': {
      live()
      const r = enrolled()
      check(
        !one(
          'SELECT id FROM projects WHERE event=? AND entrant=?',
          event,
          r.team ? 'team-' + r.team : 'person-' + r.id,
        ),
        'A submission locks this registration.',
        409,
      )
      check(!locked(r), 'Check-in history locks this registration.', 409)
      const rest = all('SELECT * FROM roster WHERE team=? AND student<>? ORDER BY id', r.team, who)
      check(
        rest.length >= e.minimum || !rest.some(locked),
        'A teammate has checked in. Contact the club.',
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
      log(expired ? 'Rescheduled place expired' : 'Withdrew', who)
      return
    }
    case 'duty': {
      owns()
      live()
      check(
        b.duty !== 'Participant' || (b.start === e.start && b.end === e.end),
        'Participants must keep the full session times.',
        409,
      )
      valid()
      check(one("SELECT id FROM people WHERE id=? AND role='Student'", b.student))
      const r = one('SELECT * FROM roster WHERE event=? AND student=?', event, b.student)
      if (r) {
        check(!locked(r), 'Already checked in.', 409)
        check(!r.team || b.duty === 'Participant', 'Team members keep their participant role.', 409)
        run('UPDATE roster SET duty=?,start=?,end=? WHERE id=?', b.duty, b.start, b.end, r.id)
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
      check(!slot.closed, 'Session closed.', 409)
      const dutyRow = one('SELECT * FROM roster WHERE event=? AND student=?', event, b.student)
      run('DELETE FROM places WHERE registration=? AND round=?', dutyRow.id, slot.id)
      place(store, dutyRow, { ...slot, begins: e.day + 'T' + b.start, ends: e.day + 'T' + b.end })
      notify(
        b.student,
        'Duty assigned · ' + b.duty + ' ' + b.start + '–' + b.end + '. Review any conflicts.',
      )
      log(b.duty + ' ' + b.start + '–' + b.end, b.student)
      return
    }
    case 'invite': {
      live()
      check(
        permitted(store, e, b.student, site(store, event).cfg),
        'This person cannot access the event.',
        409,
      )
      registrationOpen()
      const r = enrolled()
      check(r.team === b.team && one('SELECT id FROM teams WHERE id=? AND captain=?', b.team, who))
      check(
        b.student !== who && one("SELECT id FROM people WHERE id=? AND role='Student'", b.student),
        'Choose a student.',
        400,
      )
      check(
        !one('SELECT id FROM roster WHERE event=? AND student=?', event, b.student),
        'Already on this roster.',
        409,
      )
      check(
        !one('SELECT * FROM invites WHERE team=? AND student=?', b.team, b.student),
        'Invitation already pending.',
        409,
      )
      run('INSERT INTO invites VALUES(?,?)', b.team, b.student)
      notify(
        b.student,
        actor.name + ' invited you to join a team. Review your schedule before accepting.',
      )
      return
    }
    case 'decline':
      role('Student')
      run(
        'DELETE FROM invites WHERE student=? AND team=? AND team IN (SELECT id FROM teams WHERE event=?)',
        who,
        b.team,
        event,
      )
      return
    case 'scan': {
      live()
      const result = checkIn(store, actor, e, b)
      log(result.message + ' · place ' + b.place)
      return result
    }
    case 'revoke': {
      owns()
      const scan = one(
        'SELECT a.*,r.student FROM scans a JOIN places p ON a.place=p.id JOIN roster r ON r.id=p.registration WHERE a.id=? AND r.event=? AND a.revoked IS NULL',
        b.scan,
        event,
      )
      check(scan, 'Arrival unavailable.', 409)
      run('UPDATE scans SET revoked=?,reason=? WHERE id=?', now, b.reason, b.scan)
      log('Revoked ' + b.scan + ' · ' + b.reason, scan.student)
      notify(scan.student, 'Your arrival was corrected. Contact the club for details.')
      return
    }
    case 'end':
      owns()
      live()
      check(now >= round.begins, 'This session has not started.', 409)
      run('UPDATE rounds SET closed=? WHERE id=?', now, round.id)
      if (!one('SELECT id FROM rounds WHERE event=? AND closed IS NULL', event))
        run("UPDATE events SET status='Ended' WHERE id=?", event)
      log('Ended ' + round.label + ' at ' + now)
      broadcast(round.label + ' ended at ' + now.slice(11) + ' IST.')
      return
    case 'cancel':
      owns()
      live()
      run("UPDATE events SET status='Cancelled' WHERE id=?", event)
      run(
        "UPDATE places SET status='Cancelled' WHERE round IN (SELECT id FROM rounds WHERE event=?)",
        event,
      )
      run('UPDATE rounds SET closed=COALESCE(closed,?) WHERE event=?', now, event)
      log('Cancelled · ' + b.reason)
      broadcast('Event cancelled · ' + b.reason)
      return
    case 'advance':
      role('Reviewer')
      check(b.now > now, 'The shared demo clock can only move forward.', 409)
      run('UPDATE config SET clock=?', b.now)
      log('Demo clock advanced to ' + b.now)
      return
    case 'meeting':
      role('Reviewer')
      valid()
      check(
        one("SELECT id FROM people WHERE role='Instructor' AND id=?", b.instructor) &&
          one('SELECT id FROM meetings WHERE id=?', b.meeting),
      )
      run(
        'UPDATE meetings SET day=?,start=?,end=?,cancelled=?,instructor=? WHERE id=?',
        b.day,
        b.start,
        b.end,
        Number(b.cancelled),
        b.instructor,
        b.meeting,
      )
      log('Updated meeting ' + b.meeting + ' · ' + JSON.stringify(b))
      return
    case 'addRound':
      owns()
      live()
      check(
        !one('SELECT id FROM rounds WHERE event=? AND label=?', event, b.label),
        'Choose a unique round name.',
        409,
      )
      check(
        b.begins >= slot.ends && b.begins > now && b.ends > b.begins,
        'Choose a later round after the first session.',
        400,
      )
      run(
        'INSERT INTO rounds(event,label,venue,begins,ends,mode,primaryRound,instructions) VALUES(?,?,?,?,?,?,0,?)',
        event,
        b.label,
        b.venue,
        b.begins,
        b.ends,
        b.mode,
        b.instructions,
      )
      broadcast('New session · ' + b.label + ' · ' + b.begins)
      log('Added ' + b.label)
      return
    case 'shortlist': {
      owns()
      live()
      check(
        !round.primaryRound && !round.published && b.expires > now && b.expires <= round.begins,
        'Check the selection and response deadline.',
        409,
      )
      const roster = all('SELECT * FROM roster WHERE event=?', event)
      check(
        !one("SELECT id FROM places WHERE round=? AND status='Resolve'", slot.id),
        'Wait for rescheduling decisions before publishing a shortlist.',
        409,
      )
      const chosen = roster.filter(
        (r) => r.duty === 'Participant' && b.registrations.includes(r.id),
      )
      check(chosen.length === new Set(b.registrations).size, 'Invalid shortlist.', 409)
      for (const r of roster) {
        if (!chosen.some((c) => c.id === r.id || (r.team && c.team === r.team))) continue
        check(eligible(store, r), 'A selected team is still forming.', 409)
        place(store, r, round, 'Offered', b.expires)
        notify(r.student, 'Shortlisted for ' + round.label + '. Choose by ' + b.expires + ' IST.')
      }
      run('UPDATE rounds SET published=1 WHERE id=?', round.id)
      log('Published shortlist ' + round.id)
      return
    }
    case 'move': {
      owns()
      live()
      if (round.primaryRound) {
        check(
          !one('SELECT id FROM rounds WHERE event=? AND primaryRound=0 AND published=1', event),
          'The qualifying session cannot move after a shortlist is published.',
          409,
        )
      }
      check(
        b.begins > now && b.begins < b.ends && b.expires > now && b.expires <= b.begins,
        'Set a response deadline before the new start.',
        400,
      )
      check(
        !one('SELECT a.id FROM scans a JOIN places p ON p.id=a.place WHERE p.round=?', round.id),
        'Arrivals already exist. Use early end instead.',
        409,
      )
      check(
        !one(
          "SELECT p.id FROM places p JOIN roster r ON p.registration=r.id WHERE p.round=? AND r.duty!='Participant'",
          round.id,
        ),
        'Reassign customized shifts before moving this session.',
        409,
      )
      run(
        'UPDATE rounds SET begins=?,ends=?,revision=revision+1 WHERE id=?',
        b.begins,
        b.ends,
        round.id,
      )
      if (round.primaryRound) {
        run(
          'UPDATE events SET day=?,endDay=?,start=?,end=?,deadline=min(coalesce(deadline,?),?) WHERE id=?',
          b.begins.slice(0, 10),
          b.ends.slice(0, 10),
          b.begins.slice(11),
          b.ends.slice(11),
          b.ends,
          b.ends,
          event,
        )
        run(
          'UPDATE roster SET start=?,end=? WHERE event=?',
          b.begins.slice(11),
          b.ends.slice(11),
          event,
        )
      }
      run('UPDATE places SET begins=?,ends=? WHERE round=?', b.begins, b.ends, round.id)
      for (const p of all(
        rowsSQL + " WHERE p.round=? AND p.status IN ('Confirmed','Resolve')",
        round.id,
      )) {
        if (conflicts(store, p.student, p).length)
          run("UPDATE places SET status='Resolve',expires=? WHERE id=?", b.expires, p.id)
      }
      broadcast(round.label + ' moved to ' + b.begins + '. Check My schedule.')
      log('Moved session ' + round.id + ' to ' + b.begins)
      return
    }
    case 'choose': {
      const row = enrolled()
      live()
      const p = one(
        rowsSQL + " WHERE p.id=? AND p.registration=? AND p.status IN ('Offered','Resolve')",
        b.place,
        row.id,
      )
      check(p && !p.closed && now < p.expires, 'Choice expired or already resolved.', 409)
      if (b.accept) {
        const hits = conflicts(store, who, p)
        check(
          hits.length === b.release.length && hits.every((x) => b.release.includes(x.id)),
          'Schedule changed. Review the clashes again.',
          409,
        )
        for (const hit of hits) {
          check(
            !one('SELECT id FROM scans WHERE place=?', hit.id),
            'An existing check-in prevents switching.',
            409,
          )
          if (hit.primaryRound) {
            check(hit.event !== event, 'Cannot drop the qualifying session.', 409)
            apply(store, actor, { action: 'leave', event: hit.event })
          } else run("UPDATE places SET status='Declined' WHERE id=?", hit.id)
        }
        enforce(store, who, p)
      }
      if (!b.accept && p.primaryRound) return apply(store, actor, { action: 'leave', event })
      run(
        'UPDATE places SET status=?,expires=NULL WHERE id=?',
        b.accept ? 'Confirmed' : 'Declined',
        p.id,
      )
      log('Round choice ' + b.place + ' · ' + b.accept, who)
      notify(e.owner, actor.name + ' ' + (b.accept ? 'accepted ' : 'declined ') + p.label)
      return
    }
    case 'announce':
      owns()
      check(['Live', 'Ended'].includes(e.status))
      check(!b.due || b.due >= now, 'Choose a future time or leave it blank.', 400)
      check(
        b.audience !== 'Public' || site(store, event).cfg.updates,
        'Enable Updates before posting publicly.',
        409,
      )
      run(
        'INSERT INTO outbox(event,author,message,due,audience) VALUES(?,?,?,?,?)',
        event,
        who,
        (b.title ? b.title + ' · ' : '') + b.message,
        b.due || now,
        b.audience,
      )
      log('Announcement · ' + b.message)
      return
  }
}
