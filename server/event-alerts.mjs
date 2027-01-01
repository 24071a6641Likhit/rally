import { z } from 'zod'
import { check, clock } from './attendance.mjs'
import { canManageEvent, canVerifyEvent, eventStaff } from './clubs.mjs'

const id = z.number().int().positive()
const text = (max) => z.string().trim().min(1).max(max)
const moment = z.iso.datetime({ local: true, precision: -1 }).length(16)
const audiences = z.enum(['Session', 'Participants', 'Captains', 'Volunteers', 'Staff', 'Roster'])
const audienceFields = z.object({
  audience: audiences,
  round: id.optional(),
})
const messageFields = audienceFields.extend({
  event: id,
  subject: text(100),
  message: text(1000),
  due: z.union([moment, z.literal('')]).default(''),
  expectedCount: z.number().int().nonnegative().optional(),
  requestId: z.uuid().optional(),
})
const venueFields = audienceFields.extend({
  event: id,
  round: id,
  venue: text(90),
  reason: text(500),
  revision: id,
  venueRevision: id,
  expectedCount: z.number().int().nonnegative().optional(),
})

export const alertActions = [
  'urgentAnnounce',
  'editUrgent',
  'cancelUrgent',
  'changeVenue',
  'acknowledgeAlert',
  'followUpAlert',
]

export function installEventAlerts(db) {
  db.write(() => {
    if (!db.all('PRAGMA table_info(rounds)').some((column) => column.name === 'venueRevision'))
      db.db.exec('ALTER TABLE rounds ADD COLUMN venueRevision INTEGER NOT NULL DEFAULT 1')
    if (!db.all('PRAGMA table_info(scans)').some((column) => column.name === 'venue'))
      db.db.exec(`
        ALTER TABLE scans ADD COLUMN venue TEXT;
        UPDATE scans SET venue=(SELECT r.venue FROM places p JOIN rounds r ON r.id=p.round WHERE p.id=scans.place);
      `)
    db.db.exec(`
      CREATE TABLE IF NOT EXISTS event_alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT, event INTEGER NOT NULL REFERENCES events,
        round INTEGER REFERENCES rounds, author TEXT NOT NULL REFERENCES people,
        kind TEXT NOT NULL, subject TEXT NOT NULL, message TEXT NOT NULL, audience TEXT NOT NULL,
        due TEXT NOT NULL, published TEXT, cancelled TEXT, supersededBy INTEGER REFERENCES event_alerts,
        revision INTEGER NOT NULL DEFAULT 1, followedUp TEXT
      );
      CREATE INDEX IF NOT EXISTS event_alerts_due ON event_alerts(due) WHERE published IS NULL AND cancelled IS NULL;
      CREATE INDEX IF NOT EXISTS event_alerts_event ON event_alerts(event);
      CREATE TABLE IF NOT EXISTS alert_recipients (
        alert INTEGER NOT NULL REFERENCES event_alerts, person TEXT NOT NULL REFERENCES people,
        staffOnly INTEGER NOT NULL, acknowledged TEXT, status TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0, nextAttempt INTEGER NOT NULL DEFAULT 0,
        generation INTEGER NOT NULL DEFAULT 1, sentAt TEXT,
        PRIMARY KEY(alert,person)
      );
      CREATE INDEX IF NOT EXISTS alert_mail_due ON alert_recipients(status,nextAttempt);
    `)
    if (!db.all('PRAGMA table_info(notices)').some((column) => column.name === 'alertId'))
      db.db.exec('ALTER TABLE notices ADD COLUMN alertId INTEGER REFERENCES event_alerts')
    const columns = db.all('PRAGMA table_info(event_alerts)').map(({ name }) => name)
    if (!columns.includes('requestId'))
      db.db.exec('ALTER TABLE event_alerts ADD COLUMN requestId TEXT')
    if (!columns.includes('editedBy'))
      db.db.exec(
        'ALTER TABLE event_alerts ADD COLUMN editedBy TEXT REFERENCES people; ALTER TABLE event_alerts ADD COLUMN editedAt TEXT',
      )
    if (
      !db
        .all('PRAGMA table_info(alert_recipients)')
        .some(({ name }) => name === 'reminderRequested')
    )
      db.db.exec(
        'ALTER TABLE alert_recipients ADD COLUMN reminderRequested INTEGER NOT NULL DEFAULT 0',
      )
    db.db.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS alert_request ON event_alerts(event,author,requestId) WHERE requestId IS NOT NULL',
    )
    db.db.exec('CREATE UNIQUE INDEX IF NOT EXISTS alert_notice ON notices(alertId,recipient)')
  })
}

function getEvent(db, actor, event) {
  const record = db.one("SELECT * FROM events WHERE id=? AND status!='Deleted'", event)
  check(canManageEvent(db, actor, record))
  check(
    ['Live', 'Ended'].includes(record.status),
    'Publish the event before sending announcements.',
    409,
  )
  return record
}

function session(db, event, input) {
  check(input.round || input.audience !== 'Session', 'Select a session.', 400)
  if (!input.round) return null
  const round = db.one('SELECT * FROM rounds WHERE id=? AND event=?', input.round, event.id)
  check(round, 'Session unavailable.', 409)
  return round
}

function recipients(db, event, round, audience, venueChange, person = null) {
  const result = new Map()
  if (venueChange || audience === 'Staff')
    if (person) {
      const record = db.one('SELECT id,clubId FROM events WHERE id=?', event)
      if (canVerifyEvent(db, { id: person }, record)) result.set(person, true)
    } else {
      for (const staff of eventStaff(db, event, true)) result.set(staff, true)
    }
  const roster = db.all(
    `SELECT r.student,r.duty,t.captain,
       EXISTS (SELECT 1 FROM places p WHERE p.registration=r.id AND p.round=? AND p.status='Confirmed') session
     FROM roster r LEFT JOIN teams t ON t.id=r.team WHERE r.event=? AND (? IS NULL OR r.student=?)`,
    round,
    event,
    person,
    person,
  )
  for (const row of roster) {
    if (
      audience === 'Roster' ||
      (audience === 'Session' && row.session) ||
      (audience === 'Participants' && row.duty === 'Participant') ||
      (audience === 'Captains' && row.student === row.captain) ||
      (audience === 'Volunteers' && row.duty === 'Volunteer') ||
      (audience === 'Staff' && row.duty !== 'Participant') ||
      (venueChange && row.session)
    )
      result.set(row.student, false)
  }
  return result
}

function venueChange(db, actor, input) {
  const event = getEvent(db, actor, input.event)
  const round = session(db, event, input)
  check(
    event.status === 'Live' && !round.closed && clock(db) < round.ends,
    'This session has ended.',
    409,
  )
  check(
    round.revision === input.revision && round.venueRevision === input.venueRevision,
    'The session changed. Review the latest schedule and venue.',
    409,
  )
  check(round.venue !== input.venue, 'Enter a different location.', 400)
  const subject = 'Venue change for ' + event.title
  const message =
    round.label +
    ' has moved from ' +
    round.venue +
    ' to ' +
    input.venue +
    '. Reason: ' +
    input.reason
  const count = recipients(db, event.id, round.id, input.audience, true).size
  return { event, round, subject, message, count }
}

function checkAudience(input, count) {
  check(
    input.expectedCount === undefined || input.expectedCount === count,
    'The audience changed. Preview the current recipients before sending.',
    409,
  )
}

export function previewEventAlert(db, actor, body) {
  if (body?.action === 'changeVenue') {
    const input = venueFields.parse(body)
    const { round, subject, message, count } = venueChange(db, actor, input)
    return {
      subject,
      message,
      count,
      previous: round.venue,
      next: input.venue,
      session: round.label,
    }
  }
  const input = messageFields.parse(body)
  const event = getEvent(db, actor, input.event)
  const round = session(db, event, input)
  return {
    subject: input.subject,
    message: input.message,
    count: recipients(db, event.id, round?.id ?? null, input.audience, false).size,
  }
}

function saveAlert(db, actor, input, now, kind) {
  return db.run(
    'INSERT INTO event_alerts(event,round,author,kind,subject,message,audience,due,requestId) VALUES(?,?,?,?,?,?,?,?,?)',
    input.event,
    input.round ?? null,
    actor.id,
    kind,
    input.subject,
    input.message,
    input.audience,
    input.due || now,
    input.requestId ?? null,
  )
}

function log(db, actor, event, detail) {
  db.run('INSERT INTO history(actor,event,detail) VALUES(?,?,?)', actor.id, event, detail)
}

export function changeEventAlert(db, actor, body, now) {
  if (body.action === 'acknowledgeAlert') {
    const { notice } = z.object({ notice: id }).parse(body)
    const item = db.one(
      `
      SELECT a.* FROM notices n JOIN event_alerts a ON a.id=n.alertId
      JOIN alert_recipients r ON r.alert=a.id AND r.person=n.recipient
      WHERE n.id=? AND n.recipient=? AND a.published IS NOT NULL AND a.supersededBy IS NULL
    `,
      notice,
      actor.id,
    )
    check(
      item && alertRecipientAllowed(db, item, actor.id) && deliveryActive(db, item, now),
      'This alert is unavailable.',
      404,
    )
    db.run(
      'UPDATE alert_recipients SET acknowledged=coalesce(acknowledged,?),reminderRequested=0 WHERE alert=? AND person=?',
      now,
      item.id,
      actor.id,
    )
    db.run('UPDATE notices SET seen=1 WHERE id=?', notice)
    return { message: 'Acknowledged.' }
  }

  if (body.action === 'changeVenue') {
    const input = venueFields.parse(body)
    const { event, round, subject, message, count } = venueChange(db, actor, input)
    checkAudience(input, count)
    const alert = saveAlert(db, actor, { ...input, subject, message }, now, 'Venue')
    db.run(
      'UPDATE rounds SET venue=?,venueRevision=venueRevision+1 WHERE id=?',
      input.venue,
      round.id,
    )
    if (round.primaryRound) db.run('UPDATE events SET venue=? WHERE id=?', input.venue, event.id)
    db.run(
      "UPDATE event_alerts SET supersededBy=? WHERE event=? AND round=? AND kind='Venue' AND id<>? AND supersededBy IS NULL",
      alert,
      event.id,
      round.id,
      alert,
    )
    db.run(
      `
      UPDATE alert_recipients SET status='Suppressed',reminderRequested=0
      WHERE status='Queued' AND alert IN (SELECT id FROM event_alerts WHERE supersededBy=?)
    `,
      alert,
    )
    log(db, actor, event.id, 'Changed venue · ' + message)
    return { message: 'Venue updated and urgent alert queued.' }
  }

  if (body.action === 'urgentAnnounce') {
    const input = messageFields.parse(body)
    const event = getEvent(db, actor, input.event)
    const existing = input.requestId
      ? db.one(
          'SELECT id FROM event_alerts WHERE event=? AND author=? AND requestId=?',
          event.id,
          actor.id,
          input.requestId,
        )
      : db.one(
          `SELECT id FROM event_alerts WHERE event=? AND author=? AND kind='Urgent'
        AND round IS ? AND audience=? AND subject=? AND message=? AND due=? AND cancelled IS NULL`,
          event.id,
          actor.id,
          input.round ?? null,
          input.audience,
          input.subject,
          input.message,
          input.due || now,
        )
    if (existing) return { message: 'Urgent alert saved.', alert: existing.id }
    const round = session(db, event, input)
    checkAudience(input, recipients(db, event.id, round?.id ?? null, input.audience, false).size)
    check(!input.due || input.due >= now, 'Choose a future time or send now.', 400)
    const alert = saveAlert(db, actor, input, now, 'Urgent')
    log(db, actor, event.id, 'Queued urgent alert · ' + input.subject)
    return { message: 'Urgent alert saved.', alert }
  }

  const { alert, revision } = z.object({ alert: id, revision: id }).parse(body)
  const previous = db.one('SELECT * FROM event_alerts WHERE id=?', alert)
  check(previous, 'Alert unavailable.', 404)
  const event = getEvent(db, actor, previous.event)
  check(previous.revision === revision, 'This alert changed. Reload before continuing.', 409)
  if (body.action === 'followUpAlert') {
    check(
      previous.published && deliveryActive(db, previous, now),
      'This alert is unavailable for follow-up.',
      409,
    )
    const audience = recipients(
      db,
      previous.event,
      previous.round,
      previous.audience,
      previous.kind === 'Venue',
    )
    const eligible = reminderCandidates(db, alert).filter(({ person }) => audience.has(person))
    check(eligible.length, 'There are no eligible recipients to follow up with.', 409)
    for (const item of eligible) {
      if (['Queued', 'Sending'].includes(item.status))
        db.run(
          'UPDATE alert_recipients SET reminderRequested=1 WHERE alert=? AND person=?',
          alert,
          item.person,
        )
      else queueReminder(db, alert, item.person)
    }
    db.run('UPDATE event_alerts SET followedUp=?,revision=revision+1 WHERE id=?', now, alert)
    log(db, actor, event.id, 'Queued urgent alert follow-up · ' + previous.subject)
    return { message: 'Follow-up queued.' }
  }
  check(
    !previous.published && !previous.cancelled && !previous.supersededBy && previous.due > now,
    'Only pending alerts can be edited or cancelled.',
    409,
  )
  if (body.action === 'cancelUrgent') {
    db.run('UPDATE event_alerts SET cancelled=?,revision=revision+1 WHERE id=?', now, alert)
    log(db, actor, event.id, 'Cancelled urgent alert · ' + previous.subject)
    return { message: 'Scheduled alert cancelled.' }
  }
  const input = messageFields.parse({ ...body, event: event.id })
  const round = session(db, event, input)
  checkAudience(input, recipients(db, event.id, round?.id ?? null, input.audience, false).size)
  check(!input.due || input.due >= now, 'Choose a future time or send now.', 400)
  db.run(
    `UPDATE event_alerts SET round=?,subject=?,message=?,audience=?,due=?,editedBy=?,editedAt=?,revision=revision+1 WHERE id=?`,
    input.round ?? null,
    input.subject,
    input.message,
    input.audience,
    input.due || now,
    actor.id,
    now,
    alert,
  )
  log(db, actor, event.id, 'Updated urgent alert · ' + input.subject)
  return { message: 'Scheduled alert updated.' }
}

export function publishDueAlerts(db, now) {
  for (const alert of db.all(
    `
    SELECT a.*,e.status eventStatus FROM event_alerts a JOIN events e ON e.id=a.event
    WHERE a.published IS NULL AND a.cancelled IS NULL AND a.due<=? ORDER BY a.due,a.id
  `,
    now,
  )) {
    if (!['Live', 'Ended'].includes(alert.eventStatus) || alert.supersededBy) {
      db.run('UPDATE event_alerts SET cancelled=?,revision=revision+1 WHERE id=?', now, alert.id)
      continue
    }
    for (const [person, staffOnly] of recipients(
      db,
      alert.event,
      alert.round,
      alert.audience,
      alert.kind === 'Venue',
    )) {
      db.run(
        "INSERT INTO alert_recipients(alert,person,staffOnly,status) VALUES(?,?,?,'Queued')",
        alert.id,
        person,
        Number(staffOnly),
      )
      db.run(
        'INSERT INTO notices(recipient,event,message,alertId,staffEvent,staffGate) VALUES(?,?,?,?,?,?)',
        person,
        alert.event,
        alert.message,
        alert.id,
        staffOnly ? alert.event : null,
        Number(staffOnly),
      )
    }
    db.run('UPDATE event_alerts SET published=?,revision=revision+1 WHERE id=?', now, alert.id)
  }
}

export function alertRecipientAllowed(db, alert, person) {
  return recipients(
    db,
    alert.event,
    alert.round,
    alert.audience,
    alert.kind === 'Venue',
    person,
  ).has(person)
}

export function deliveryActive(db, alert, now) {
  if (alert.cancelled || alert.supersededBy) return false
  const status =
    alert.eventStatus ?? db.one('SELECT status FROM events WHERE id=?', alert.event)?.status
  if (alert.kind !== 'Venue') return ['Live', 'Ended', 'Archived'].includes(status)
  const round = db.one(
    'SELECT ends,closed FROM rounds WHERE id=? AND event=?',
    alert.round,
    alert.event,
  )
  return status === 'Live' && !!round && !round.closed && now < round.ends
}

function reminderCandidates(db, alert) {
  return db.all(
    `SELECT person,status FROM alert_recipients WHERE alert=? AND acknowledged IS NULL
    AND generation=1 AND reminderRequested=0 AND status NOT IN ('Suppressed','Uncertain')`,
    alert,
  )
}

function queueReminder(db, alert, person) {
  db.run(
    `UPDATE alert_recipients SET status='Queued',attempts=0,nextAttempt=0,
    generation=2,reminderRequested=0,sentAt=NULL WHERE alert=? AND person=?`,
    alert,
    person,
  )
  db.run('UPDATE notices SET seen=0 WHERE alertId=? AND recipient=?', alert, person)
}

export function alertReports(db, event) {
  const now = clock(db)
  return db
    .all(
      `
    SELECT a.id,a.event,a.round,a.kind,a.subject,a.message,a.audience,a.due,a.published,a.cancelled,
      a.supersededBy,a.revision,a.followedUp,a.editedAt,p.name author,editor.name editor
    FROM event_alerts a JOIN people p ON p.id=a.author LEFT JOIN people editor ON editor.id=a.editedBy
    WHERE a.event=? ORDER BY a.id DESC
  `,
      event,
    )
    .map((alert) => ({
      ...alert,
      canFollowUp:
        !!alert.published &&
        deliveryActive(db, alert, now) &&
        reminderCandidates(db, alert.id).some(({ person }) =>
          alertRecipientAllowed(db, alert, person),
        ),
      recipients: alert.published
        ? db.all(
            `
      SELECT p.name,r.person,r.status,r.acknowledged,r.sentAt,r.generation,r.reminderRequested FROM alert_recipients r
      JOIN people p ON p.id=r.person WHERE r.alert=? ORDER BY p.name,p.id
    `,
            alert.id,
          )
        : [],
    }))
}

function takeMail(db) {
  const item = db.one(
    `
    SELECT r.*,a.event,a.round,a.kind,a.audience,a.subject,a.message,a.supersededBy,a.cancelled,e.status eventStatus,
      e.title eventName,e.club,i.email,i.verifiedAt FROM alert_recipients r
    JOIN event_alerts a ON a.id=r.alert JOIN events e ON e.id=a.event
    LEFT JOIN identities i ON i.person=r.person
    WHERE r.status='Queued' AND r.nextAttempt<=? ORDER BY r.nextAttempt,r.alert,r.person LIMIT 1
  `,
    Date.now(),
  )
  if (!item) return null
  const allowed =
    !item.acknowledged &&
    deliveryActive(db, item, clock(db)) &&
    alertRecipientAllowed(db, item, item.person)
  const status = !allowed
    ? 'Suppressed'
    : !db.inAppOnly && item.email && (item.verifiedAt != null || db.simulated)
      ? 'Sending'
      : 'Unavailable'
  db.run(
    `UPDATE alert_recipients SET status=?,attempts=attempts+1,
      reminderRequested=CASE WHEN ?='Suppressed' THEN 0 ELSE reminderRequested END
      WHERE alert=? AND person=?`,
    status,
    status,
    item.alert,
    item.person,
  )
  if (status === 'Unavailable' && item.reminderRequested) queueReminder(db, item.alert, item.person)
  return { ...item, status, attempts: item.attempts + 1 }
}

export function mailFailure(error, attempts) {
  if (error?.responseCode >= 500) return 'Failed'
  if (
    (error?.responseCode >= 400 && error.responseCode < 500) ||
    ['ECONNREFUSED', 'EDNS'].includes(error?.code)
  )
    return attempts < 3 ? 'Queued' : 'Failed'
  return 'Uncertain'
}

export async function drainAlertMail(db, { origin, deliverOperational, changed, limit = 25 }) {
  let processed = false
  for (let i = 0; i < limit; i++) {
    const item = await db.write(() => takeMail(db))
    if (!item) break
    processed = true
    if (item.status === 'Sending') {
      let status = 'Accepted'
      try {
        const delivery = await deliverOperational({
          address: item.email,
          event: item.eventName,
          club: item.club,
          kind: item.kind,
          subject: (item.generation > 1 ? 'Reminder · ' : '') + item.subject,
          message: item.message,
          link: origin + '/?view=Notifications',
          deliveryKey: [item.alert, item.person, item.generation].join('.'),
        })
        if (delivery?.local) status = 'Test mailbox'
      } catch (error) {
        status = mailFailure(error, item.attempts)
      }
      await db.write(() => {
        const active = db.one('SELECT * FROM event_alerts WHERE id=?', item.alert)
        const current = db.one(
          'SELECT acknowledged,reminderRequested FROM alert_recipients WHERE alert=? AND person=?',
          item.alert,
          item.person,
        )
        const allowed =
          !current.acknowledged &&
          deliveryActive(db, active, clock(db)) &&
          alertRecipientAllowed(db, active, item.person)
        if (!allowed && status === 'Queued') status = 'Suppressed'
        db.run(
          `UPDATE alert_recipients SET status=?,nextAttempt=?,sentAt=coalesce(?,sentAt)
          WHERE alert=? AND person=? AND status='Sending'`,
          status,
          status === 'Queued' ? Date.now() + 30_000 * 2 ** (item.attempts - 1) : 0,
          ['Accepted', 'Test mailbox'].includes(status) ? new Date().toISOString() : null,
          item.alert,
          item.person,
        )
        if (current.reminderRequested && status !== 'Queued') {
          if (allowed && status !== 'Uncertain') queueReminder(db, item.alert, item.person)
          else
            db.run(
              'UPDATE alert_recipients SET reminderRequested=0 WHERE alert=? AND person=?',
              item.alert,
              item.person,
            )
        }
      })
    }
  }
  if (processed) changed?.()
}

// A restart cannot determine whether the provider accepted an interrupted send.
export function markInterruptedMail(db) {
  db.run(
    "UPDATE alert_recipients SET status='Uncertain',reminderRequested=0 WHERE status='Sending'",
  )
}
