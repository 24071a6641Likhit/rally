import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { api } from '../server/index.mjs'
import { openStore } from '../server/database.mjs'

test('simultaneous HTTP joins cannot overfill a single remaining place', async (t) => {
  const db = openStore()
  db.run('UPDATE events SET capacity=1 WHERE id=6')
  const server = api(db).listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
    db.db.close()
  })
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const post = (actor, fields) =>
    fetch(base + '/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-demo-actor': actor },
      body: JSON.stringify(fields),
    })
  const requests = ['anika', 'lia'].map((actor) =>
    post(actor, { action: 'join', mode: 'solo', event: 6 }),
  )
  const codes = (await Promise.all(requests)).map((r) => r.status)
  assert.deepEqual(codes.sort(), [200, 409])
  assert.equal(db.one('SELECT count(*) n FROM roster WHERE event=6').n, 1)
  const race = await Promise.all([
    post('arjun', { action: 'join', mode: 'open', team: 3, event: 3 }),
    post('arjun', { action: 'join', mode: 'new', name: 'BB', event: 4 }),
  ])
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409])
  const denied = await post('music', { action: 'cancel', event: 6, reason: 'test' })
  assert.equal(denied.status, 403)
  const bad = await post('lia', { action: 'join', mode: 'solo', event: '6' })
  assert.equal(bad.status, 400)
  const res = await fetch(base + '/api/state', { headers: { 'x-demo-actor': 'club' } })
  const snapshot = await res.json()
  assert.equal(snapshot.events.find((e) => e.id === 6).taken, 1)
  assert.equal(snapshot.roster.filter((r) => r.event === 6).length, 1)
})
