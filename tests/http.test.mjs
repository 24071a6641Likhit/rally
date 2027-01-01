import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { hash } from '@node-rs/argon2'
import { randomBytes } from 'node:crypto'
import { api } from '../server/index.mjs'
import { openStore } from '../server/database.mjs'

test('simultaneous HTTP joins cannot overfill a single remaining place', async (t) => {
  const db = openStore()
  db.run('UPDATE events SET capacity=1 WHERE id=6')
  const server = api(db, { origin: 'http://127.0.0.1' }).listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
    db.db.close()
  })
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const headers = {}
  for (const actor of ['anika', 'lia', 'arjun', 'music', 'club']) {
    const email = actor + '@campus.example'
    const password = randomBytes(18).toString('hex')
    db.run(
      "INSERT INTO identities(person,email,passwordHash,profile,requested,created) VALUES(?,?,?,'{}','Student',0)",
      actor,
      email,
      await hash(password),
    )
    const slot = randomBytes(16).toString('hex')
    const login = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-rally-tab': slot },
      body: JSON.stringify({ email, password }),
    })
    assert.equal(login.status, 200)
    headers[actor] = {
      'Content-Type': 'application/json',
      'x-rally-tab': slot,
      cookie: login.headers.get('set-cookie').split(';')[0],
    }
  }
  const post = (actor, fields) =>
    fetch(base + '/api/action', {
      method: 'POST',
      headers: headers[actor],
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
  const res = await fetch(base + '/api/state', { headers: headers.club })
  const snapshot = await res.json()
  assert.equal(snapshot.events.find((e) => e.id === 6).taken, 1)
  assert.equal(snapshot.roster.filter((r) => r.event === 6).length, 1)
})
