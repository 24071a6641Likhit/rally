import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mutate } from '../server/actions.mjs'
import { openStore } from '../server/database.mjs'
import { startScheduledWork } from '../server/index.mjs'

const due = '2027-01-08T17:00'

function setup(t) {
  const store = openStore()
  t.after(() => store.db.close())
  const send = (actor, action, fields) =>
    store.write(() => mutate(store, store.one('SELECT * FROM people WHERE id=?', actor), { action, ...fields }))
  send('anika', 'join', { event: 1, mode: 'open', team: 1 })
  send('anika', 'join', { event: 6, mode: 'solo' })
  send('club', 'move', {
    event: 6, round: 6, revision: 1, begins: '2027-01-08T17:30', ends: '2027-01-08T19:00', expires: due,
  })
  send('club', 'announce', { event: 1, message: 'Scheduled room briefing', due, audience: 'Roster' })
  const seats = () => store.one('SELECT count(*) n FROM roster WHERE event=6').n
  const notices = () => store.one("SELECT count(*) n FROM notices WHERE recipient='anika' AND message='Scheduled room briefing'").n
  return { store, send, seats, notices }
}

test('scheduled work runs during inactivity and startup retries cannot redeliver it', (t) => {
  const { store, seats, notices } = setup(t)
  const app = new EventEmitter()
  const updates = []
  app.on('updated', () => updates.push({ inTransaction: store.db.isTransaction, seats: seats() }))
  t.mock.timers.enable({ apis: ['setInterval'] })
  // Give the worker a deterministic clock while exercising the live interval.
  store.simulated = false
  const stop = startScheduledWork(app, store, 50)
  assert.equal(seats(), 1)
  assert.equal(notices(), 0)
  store.run('UPDATE config SET clock=?', due)
  t.mock.timers.tick(50)
  assert.equal(seats(), 0)
  assert.equal(notices(), 1)
  assert.deepEqual(updates, [{ inTransaction: false, seats: 0 }])
  stop()
  startScheduledWork(app, store, 50)()
  assert.equal(updates.length, 1)
  assert.equal(notices(), 1)
})

test('registration releases an expired seat even if the scheduled worker has not run', (t) => {
  const { store, send, seats } = setup(t)
  store.run('UPDATE events SET capacity=1 WHERE id=6')
  store.run('UPDATE config SET clock=?', due)
  send('lia', 'join', { event: 6, mode: 'solo' })
  assert.equal(seats(), 1)
  assert.equal(store.one('SELECT student FROM roster WHERE event=6').student, 'lia')
})

test('a second move cannot revive an overdue decision while the worker is idle', (t) => {
  const { store, send, seats } = setup(t)
  const old = store.one("SELECT id FROM places WHERE round=6 AND status='Resolve'")
  store.run("UPDATE config SET clock='2027-01-08T17:01'")
  send('club', 'move', {
    event: 6, round: 6, revision: 2, begins: '2027-01-08T18:00', ends: '2027-01-08T19:30',
    expires: '2027-01-08T17:45',
  })
  assert.equal(seats(), 0)
  assert.throws(() => send('anika', 'choose', {
    event: 6, place: old.id, accept: true,
  }), { status: 409 })
})

test('an overdue registration locked by a submission stays expired after a move', (t) => {
  const { store, send, seats } = setup(t)
  const roster = store.one("SELECT id FROM roster WHERE event=6 AND student='anika'")
  store.run(
    "INSERT INTO projects(event,round,entrant,student,content,created) VALUES(6,6,?,'anika','{}',?)",
    'person-' + roster.id, due,
  )
  store.run("UPDATE config SET clock='2027-01-08T17:01'")
  send('club', 'move', {
    event: 6, round: 6, revision: 2, begins: '2027-01-08T18:00', ends: '2027-01-08T19:30',
    expires: '2027-01-08T17:45',
  })
  assert.equal(seats(), 1)
  const place = store.one('SELECT id,status,expires,begins FROM places WHERE registration=?', roster.id)
  assert.equal(place.status, 'Expired')
  assert.equal(place.expires, null)
  assert.equal(place.begins, '2027-01-08T17:30')
  assert.throws(() => send('anika', 'choose', {
    event: 6, place: place.id, accept: true,
  }), { status: 409 })
  assert.throws(() => send('club', 'duty', {
    event: 6, student: 'anika', duty: 'Participant', start: '18:00', end: '19:30',
  }), /manual review/)
})
