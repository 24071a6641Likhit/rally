import test from 'node:test'
import assert from 'node:assert/strict'
import { openCloudStore } from '../server/cloud-store.mjs'
import { prepareFiles, downloadFile } from '../server/files.mjs'

function backend() {
  const rows = new Map(), objects = new Map()
  let revision = 0, sequences = []
  return {
    async exchange({ op, expected, delta, counters }) {
      if (op === 'read') return { format: 1, revision, sequences,
        rows: expected === revision ? null : [...rows.values()] }
      if (revision !== expected) return { conflict: true }
      if (this.beforeWrite) await this.beforeWrite()
      for (const row of delta) {
        const key = row.relation + '/' + row.row_id
        if (row.fields) rows.set(key, row)
        else rows.delete(key)
      }
      sequences = counters
      return { revision: ++revision }
    },
    put: async (key, data) => objects.set(key, data),
    get: async key => objects.get(key),
    objects,
  }
}

test('cold starts restore committed records, conflicts reload, and failed writes stay private', async t => {
  const remote = backend()
  const a = await openCloudStore(remote, { initialize: true })
  const b = await openCloudStore(remote)
  t.after(() => Promise.all([a.close(), b.close()]))
  const add = (db, id) => db.write(() => db.run("INSERT INTO people VALUES(?,?,'Student',NULL)", id, id))
  await add(a, 'first')
  await assert.rejects(add(b, 'stale'), { status: 409 })
  assert.equal(b.one('SELECT id FROM people').id, 'first')
  remote.beforeWrite = () => {
    assert.equal(a.one('SELECT count(*) n FROM people').n, 1)
    throw Error('offline')
  }
  await assert.rejects(add(a, 'lost'), /offline/)
  remote.beforeWrite = null
  await add(a, 'second')
  await a.write(() => a.run("DELETE FROM people WHERE id='first'"))
  const c = await openCloudStore(remote)
  t.after(() => c.close())
  assert.deepEqual(c.all('SELECT id FROM people').map(p => p.id), ['second'])
  assert.equal(c.one('SELECT secret FROM config').secret, a.one('SELECT secret FROM config').secret)
})

test('many session writes preserve the visible snapshot and survive reconstruction', async t => {
  const remote = backend()
  const db = await openCloudStore(remote, { initialize: true })
  t.after(() => db.close())
  await db.write(() => db.run("INSERT INTO people VALUES('a','Test','Student',NULL)"))
  await db.write(() => db.run("INSERT INTO identities(person,email,passwordHash,profile,requested,created) VALUES('a','a@example.org','test','{}','Student',0)"))
  for (let i = 0; i < 100; i++) {
    await db.write(() => {
      db.run('DELETE FROM login_sessions')
      db.run('INSERT INTO login_sessions VALUES(?,?,?,?)', 'session-' + i, 'tab', 'a', Date.now())
      db.run("UPDATE people SET name=? WHERE id='a'", 'Name ' + i)
    })
    assert.equal(db.one('SELECT name FROM people').name, 'Name ' + i)
    assert.equal(db.one('SELECT digest FROM login_sessions').digest, 'session-' + i)
  }
  const reloaded = await openCloudStore(remote)
  t.after(() => reloaded.close())
  assert.deepEqual(db.all('SELECT * FROM login_sessions'), reloaded.all('SELECT * FROM login_sessions'))
})

test('hosted uploads roll back on rejection and a file key alone never gives a student access', async t => {
  const remote = backend()
  const db = await openCloudStore(remote, { initialize: true })
  t.after(() => db.close())
  const actor = { id: 'one', role: 'Student', name: 'Student', club: null }
  const file = 'data:application/pdf;base64,JVBERi0xLjQK'
  const body = { action: 'submit', file }
  await assert.rejects(db.write(() => {
    prepareFiles(db, actor, { ...body })
    throw Error('rejected')
  }), /rejected/)
  assert.equal(remote.objects.size, 0)
  await db.write(() => {
    db.run("INSERT INTO people VALUES('one','Student','Student',NULL)")
    prepareFiles(db, actor, body)
  })
  assert.equal(remote.objects.size, 1)
  assert.match(body.file, /^rally-file:[a-f0-9]{64}\.pdf$/)
  await assert.rejects(downloadFile(db, actor, body.file.split(':')[1], {}), { status: 404 })
  await assert.rejects(db.write(() => prepareFiles(db, actor, body)), { status: 403 })
})
