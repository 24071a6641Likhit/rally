import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mutate, processScheduledWork } from '../server/actions.mjs'
import { openStore } from '../server/database.mjs'
import { drainAlertMail, markInterruptedMail, previewEventAlert } from '../server/event-alerts.mjs'
import { mailSettings } from '../server/mail.mjs'
import { snapshot } from '../server/read.mjs'

function setup(t) {
  const store = openStore()
  t.after(() => store.db.close())
  const actor = (id) => store.one('SELECT * FROM people WHERE id=?', id)
  const write = (person, action, fields) =>
    store.write(() => mutate(store, actor(person), { action, ...fields }))
  const view = (person) => snapshot(store, actor(person))
  const tick = () => store.write(() => processScheduledWork(store))
  const announce = (fields) =>
    write('club', 'urgentAnnounce', {
      event: 1,
      subject: 'Gate briefing',
      message: 'Please review the updated instructions.',
      audience: 'Session',
      round: 1,
      ...fields,
    })
  for (const person of ['anika', 'isha', 'arjun', 'gate', 'club', 'dev'])
    store.run(
      `INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created)
      VALUES(?,?,?,1,'{}','Student',0)`,
      person,
      person + '@test.example',
      'unused',
    )
  write('anika', 'join', { event: 1, mode: 'open', team: 1 })
  const alerts = () => view('club').events.find((event) => event.id === 1).alerts
  return { store, actor, write, view, tick, announce, alerts }
}

test('an authorized coordinator moves the venue and alerts the session without invalidating passes or changing arrival history', async (t) => {
  const { store, actor, write, view, tick, alerts } = setup(t)
  const old = view('anika').roster[0].places[0]
  const round = view('club').events.find((event) => event.id === 1).rounds[0]
  const input = {
    action: 'changeVenue',
    event: 1,
    round: 1,
    revision: round.revision,
    venueRevision: round.venueRevision,
    venue: 'Innovation Hall',
    reason: 'Rain',
    audience: 'Session',
  }
  assert.throws(() => previewEventAlert(store, actor('gate'), input), { status: 403 })
  const preview = previewEventAlert(store, actor('club'), input)
  assert.equal(preview.previous, old.venue)
  assert.equal(preview.next, input.venue)
  assert.throws(() => write('club', 'changeVenue', { ...input, expectedCount: 999 }), {
    status: 409,
  })
  assert.deepEqual(alerts(), [])
  assert.equal(view('anika').events.find((event) => event.id === 1).venue, old.venue)
  const dir = await mkdtemp(join(tmpdir(), 'rally-urgent-mail-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  write('club', 'changeVenue', { ...input, expectedCount: preview.count })
  assert.throws(() => write('club', 'changeVenue', { ...input, venue: 'Another room' }), {
    status: 409,
  })
  assert.equal(tick(), false)
  assert.equal(view('anika').events.find((event) => event.id === 1).venue, input.venue)
  assert.equal(view('gate').events.find((event) => event.id === 1).rounds[0].venue, input.venue)
  const place = view('anika').roster[0].places[0]
  assert.equal(place.code, old.code)
  assert.equal(place.venue, input.venue)
  assert.equal(
    view('gate').roster.find((row) => row.student === 'isha').places[0].scan.venue,
    old.venue,
  )
  write('gate', 'scan', {
    event: 1,
    place: place.id,
    code: old.code,
    method: 'QR',
    confirmed: true,
  })
  assert.equal(view('anika').roster[0].places[0].scan.venue, input.venue)
  const venueNotice = view('anika').notices.find((notice) => notice.alertId)
  assert.throws(() => write('arjun', 'acknowledgeAlert', { notice: venueNotice.id }), {
    status: 404,
  })
  write('anika', 'acknowledgeAlert', { notice: venueNotice.id })
  const { deliverOperational } = mailSettings(true, dir)
  await drainAlertMail(store, {
    origin: 'http://127.0.0.1:4174',
    deliverOperational: (mail) => {
      assert.equal(store.db.isTransaction, false)
      return deliverOperational(mail)
    },
  })
  const messages = (await readFile(join(dir, 'event-alerts.txt'), 'utf8'))
    .trim()
    .split('\n')
    .map(JSON.parse)
  assert.ok(
    messages.some(
      (mail) => mail.address === 'gate@test.example' && mail.text.includes('Innovation Hall'),
    ),
  )
  assert.ok(messages.some((mail) => mail.address === 'arjun@test.example'))
  assert.ok(!messages.some((mail) => mail.address === 'anika@test.example'))
  assert.equal(
    alerts()[0].recipients.find((person) => person.person === 'gate').status,
    'Test mailbox',
  )
  assert.equal(
    alerts()[0].recipients.find((person) => person.person === 'anika').acknowledged,
    '2027-01-08T16:20',
  )
  assert.equal(view('anika').notices.filter((notice) => notice.alertId).length, 1)
  assert.equal(
    view('lia').notices.some((notice) => notice.alertId),
    false,
  )
})

test('venue changes and notifications roll back together on inbox failure', (t) => {
  const { store, write, view, alerts } = setup(t)
  const before = view('anika').events.find((event) => event.id === 1)
  store.db
    .exec(`CREATE TRIGGER fail_venue_notice BEFORE INSERT ON notices WHEN NEW.alertId IS NOT NULL
    BEGIN SELECT raise(ABORT, 'forced inbox failure'); END`)
  assert.throws(
    () =>
      write('club', 'changeVenue', {
        event: 1,
        round: 1,
        revision: 1,
        venueRevision: 1,
        venue: 'Innovation Hall',
        reason: 'Rain',
        audience: 'Session',
      }),
    /forced inbox failure/,
  )
  const after = view('anika').events.find((event) => event.id === 1)
  assert.equal(after.venue, before.venue)
  assert.deepEqual(after.rounds, before.rounds)
  assert.deepEqual(alerts(), [])
  assert.equal(store.one('SELECT count(*) AS count FROM alert_recipients').count, 0)
})

test('venue changes supersede queued notifications and SMTP failures do not block the rest of the queue', async (t) => {
  const { store, write, view, alerts } = setup(t)
  const move = (venue, venueRevision) =>
    write('club', 'changeVenue', {
      event: 1,
      round: 1,
      revision: 1,
      venueRevision,
      venue,
      audience: 'Roster',
      reason: 'Room booking changed',
    })
  move('First room', 1)
  move('Final room', 2)
  const { id: latest } = alerts()[0]
  assert.equal(alerts()[1].supersededBy, latest)
  assert.ok(alerts()[1].recipients.every((item) => item.status === 'Suppressed'))
  const delivered = []
  const drain = () =>
    drainAlertMail(store, {
      origin: 'https://campus.example',
      deliverOperational: async (mail) => {
        delivered.push(mail)
        if (mail.address === 'arjun@test.example')
          throw Object.assign(Error(), { responseCode: 550 })
        if (mail.address === 'anika@test.example')
          throw Object.assign(Error(), { responseCode: 450 })
        if (mail.address === 'isha@test.example')
          throw Object.assign(Error(), { code: 'ETIMEDOUT' })
      },
    })
  await drain()
  const status = () =>
    Object.fromEntries(alerts()[0].recipients.map((item) => [item.person, item.status]))
  assert.equal(status().arjun, 'Failed')
  assert.equal(status().anika, 'Queued')
  assert.equal(status().isha, 'Uncertain')
  assert.equal(status().gate, 'Accepted')
  assert.ok(delivered.every((mail) => mail.deliveryKey.startsWith(latest + '.')))
  for (let i = 0; i < 2; i++) {
    store.run('UPDATE alert_recipients SET nextAttempt=0 WHERE alert=?', latest)
    await drain()
  }
  assert.equal(status().anika, 'Failed')
  assert.equal(delivered.filter((mail) => mail.address === 'anika@test.example').length, 3)
  assert.equal(view('anika').notices.filter((notice) => notice.alertId === latest).length, 1)
  store.run("UPDATE alert_recipients SET status='Sending' WHERE alert=? AND person='gate'", latest)
  markInterruptedMail(store)
  assert.equal(status().gate, 'Uncertain')
})

test('urgent alerts support scheduling, revision checks, cancellation and one follow-up', async (t) => {
  const { store, write, view, announce, alerts, tick } = setup(t)
  announce({ due: '2027-01-08T16:40' })
  const pending = alerts()[0]
  assert.equal(
    view('anika').notices.some((notice) => notice.alertId),
    false,
  )
  write('club', 'editUrgent', {
    alert: pending.id,
    revision: pending.revision,
    subject: 'Updated briefing',
    message: 'Check the new instructions.',
    audience: 'Session',
    round: 1,
    due: '2027-01-08T16:35',
  })
  assert.throws(
    () => write('club', 'cancelUrgent', { alert: pending.id, revision: pending.revision }),
    { status: 409 },
  )
  announce({ due: '2027-01-08T16:30', subject: 'Cancelled briefing' })
  const cancelled = alerts()[0]
  write('club', 'cancelUrgent', { alert: cancelled.id, revision: cancelled.revision })
  store.run("UPDATE config SET clock='2027-01-08T16:35'")
  assert.equal(tick(), true)
  assert.equal(tick(), false)
  let active = alerts().find((alert) => alert.id === pending.id)
  assert.equal(active.subject, 'Updated briefing')
  assert.ok(active.published)
  const sent = []
  const drain = () =>
    drainAlertMail(store, {
      origin: 'https://campus.example',
      deliverOperational: async (mail) => {
        sent.push(mail)
      },
    })
  await drain()
  const notice = view('anika').notices.find((item) => item.alertId === active.id)
  write('anika', 'acknowledgeAlert', { notice: notice.id })
  write('club', 'followUpAlert', { alert: active.id, revision: active.revision })
  await drain()
  active = alerts().find((alert) => alert.id === pending.id)
  assert.throws(
    () => write('club', 'followUpAlert', { alert: active.id, revision: active.revision }),
    { status: 409 },
  )
  assert.equal(sent.filter((mail) => mail.address === 'anika@test.example').length, 1)
  assert.ok(sent.some((mail) => mail.subject.startsWith('Reminder')))
  assert.equal(view('isha').notices.filter((item) => item.alertId === active.id).length, 1)
  assert.ok(!sent.some((mail) => mail.subject.includes('Cancelled briefing')))
})

test('a former participant loses access to the urgent inbox, queued email and follow-up', async (t) => {
  const { store, write, view, alerts } = setup(t)
  const setAudience = (audience) =>
    store.run(
      `UPDATE sites SET config=json_set(config,'$.visibility','Private','$.audience',json(?)) WHERE event=1`,
      JSON.stringify(audience),
    )
  setAudience(['anika', 'isha'])
  write('club', 'changeVenue', {
    event: 1,
    round: 1,
    revision: 1,
    venueRevision: 1,
    audience: 'Session',
    venue: 'Private rehearsal room',
    reason: 'Rebooking',
  })
  const original = view('anika').notices.find((notice) => notice.alertId)
  assert.ok(original)
  write('anika', 'leave', { event: 1 })
  setAudience(['isha'])
  assert.ok(!view('anika').events.some(({ id }) => id === 1))
  assert.ok(!view('anika').notices.some(({ id }) => id === original.id))
  assert.throws(() => write('anika', 'acknowledgeAlert', { notice: original.id }), { status: 404 })
  const { id: alert, revision } = alerts()[0]
  write('club', 'followUpAlert', { alert, revision })
  const sent = []
  await drainAlertMail(store, {
    origin: 'https://campus.example',
    deliverOperational: async (mail) => sent.push(mail),
  })
  assert.ok(sent.some(({ address }) => address === 'isha@test.example'))
  assert.ok(!sent.some(({ address }) => address === 'anika@test.example'))
  const former = alerts()[0].recipients.find(({ person }) => person === 'anika')
  assert.equal(former.status, 'Suppressed')
  assert.equal(former.reminderRequested, 0)
})

test('venue delivery and follow-up stop when the session ends', async (t) => {
  const { store, write, view, alerts } = setup(t)
  write('club', 'changeVenue', {
    event: 1,
    round: 1,
    revision: 1,
    venueRevision: 1,
    audience: 'Session',
    venue: 'Earlier rehearsal room',
    reason: 'Rebooking',
  })
  const { id: alert, revision } = alerts()[0]
  write('club', 'end', { event: 1, round: 1 })
  assert.throws(() => write('club', 'followUpAlert', { alert, revision }), { status: 409 })
  const notice = view('anika').notices.find((notice) => notice.alertId === alert)
  assert.equal(notice.obsolete, true)
  await drainAlertMail(store, {
    origin: 'https://campus.example',
    deliverOperational: async () => assert.fail('Venue alert sent after the session ended'),
  })
  assert.ok(alerts()[0].recipients.every(({ status }) => status === 'Suppressed'))
})

test('one follow-up reaches every eligible recipient across initial delivery batches', async (t) => {
  const { store, write, announce, alerts, view } = setup(t)
  for (let index = 0; index < 30; index++) {
    const person = 'test-student-' + index
    store.run("INSERT INTO people VALUES(?,?,'Student',NULL)", person, person)
    store.run(
      `INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created)
      VALUES(?,?,?,1,'{}','Student',0)`,
      person,
      person + '@test.example',
      'unused',
    )
    store.run(
      "INSERT INTO roster(event,student,duty,start,end) VALUES(1,?,'Participant','15:30','18:00')",
      person,
    )
  }
  const { alert } = announce({ audience: 'Roster' })
  const sent = []
  const drain = () =>
    drainAlertMail(store, {
      origin: 'https://campus.example',
      deliverOperational: async (mail) => sent.push(mail),
    })
  await drain()
  assert.equal(sent.length, 25)
  const count = alerts()[0].recipients.length
  assert.ok(count > 25)
  write('club', 'followUpAlert', { alert, revision: alerts()[0].revision })
  assert.equal(
    alerts()[0].recipients.filter((person) => person.reminderRequested).length,
    count - 25,
  )
  while (alerts()[0].recipients.some(({ status }) => status === 'Queued')) await drain()
  const addresses = new Set(sent.map(({ address }) => address))
  const unavailable = alerts()[0].recipients.filter(({ status }) => status === 'Unavailable')
  assert.equal(addresses.size, count - unavailable.length)
  assert.ok(addresses.has('test-student-29@test.example'))
  for (const address of addresses) {
    const deliveries = sent.filter((item) => item.address === address)
    assert.equal(deliveries.length, 2)
    assert.match(deliveries[1].subject, /^Reminder/)
  }
  assert.equal(view('test-student-29').notices.filter(({ alertId }) => alertId === alert).length, 1)
  assert.throws(() => write('club', 'followUpAlert', { alert, revision: alerts()[0].revision }), {
    status: 409,
  })
})

test('replayed submissions produce one alert and urgent text is independent of judging', async (t) => {
  const { store, announce, view, write, alerts } = setup(t)
  const input = {
    requestId: randomUUID(),
    message: 'Results released for a different campus programme.',
  }
  const initial = announce(input)
  store.run("UPDATE config SET clock='2027-01-08T16:21'")
  assert.equal(announce(input).alert, initial.alert)
  const legacy = { subject: 'Second alert' }
  assert.equal(announce(legacy).alert, announce(legacy).alert)
  const notices = view('anika').notices.filter(({ alertId }) => alertId === initial.alert)
  assert.equal(notices.length, 1)
  assert.equal(notices[0].message, input.message)
  const scheduled = announce({ subject: 'Run of show', due: '2027-01-08T17:00' })
  const club = store.one('SELECT clubId FROM events WHERE id=1').clubId
  store.run("INSERT INTO club_members VALUES(?, 'lia', 'Member')", club)
  store.run("INSERT INTO event_assignments VALUES(1, 'lia', 'Organizer')")
  write('lia', 'editUrgent', {
    alert: scheduled.alert,
    revision: 1,
    audience: 'Session',
    round: 1,
    subject: 'Updated run of show',
    message: 'Use the new order.',
    due: '2027-01-08T17:05',
  })
  const edited = alerts().find(({ id }) => id === scheduled.alert)
  assert.equal(edited.author, view('club').actor.name)
  assert.equal(edited.editor, view('lia').actor.name)
  assert.equal(edited.editedAt, '2027-01-08T16:21')
})
