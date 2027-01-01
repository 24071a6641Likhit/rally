// PostgreSQL owns the records. SQLite runs the existing synchronous domain
// rules in memory. Only committed data is visible while a remote write awaits.
import { createHash } from 'node:crypto'
import { openStore } from './database.mjs'
import { Problem } from './attendance.mjs'

const unavailable = () => new Problem('Rally storage is unavailable. Please retry.', 503)

export function supabase(env = process.env) {
  const { RALLY_SUPABASE_URL: base, RALLY_SUPABASE_KEY: apikey, RALLY_SERVER_KEY: key } = env
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base) || !apikey || !key || key.length < 48)
    throw Error('Missing or invalid Rally cloud settings.')
  async function request(path, method, body, type = 'application/json') {
    const response = await fetch(base + path, {
      method, body, redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { apikey, 'x-rally-server': key, 'content-type': type },
    }).catch(() => { throw unavailable() })
    if (method === 'POST' && path.startsWith('/storage/') && [400,409].includes(response.status)) {
      // A prior ambiguous write may have uploaded this immutable content already.
      const prior = await request(path, 'GET')
      const hash = b => createHash('sha256').update(b).digest('hex')
      if (hash(Buffer.from(await prior.arrayBuffer())) === hash(body)) return prior
    }
    if (!response.ok) {
      console.error('Cloud request failed', method, response.status)
      throw unavailable()
    }
    return response
  }
  const bucket = '/storage/v1/object/rally-files'
  return {
    async exchange(payload) {
      const res = await request('/rest/v1/rpc/rally_exchange', 'POST', JSON.stringify(payload))
      return res.json()
    },
    put: (key, bytes, mime) => request(bucket + '/' + key, 'POST', bytes, mime),
    async get(key) {
      const res = await request(bucket + '/' + key, 'GET')
      return Buffer.from(await res.arrayBuffer())
    },
    remove: prefixes => request(bucket, 'DELETE', JSON.stringify({ prefixes })),
  }
}

function workingStore(rows, sequences, readOnly = false) {
  const local = openStore(':memory:', { fixtures: false })
  const { db, all, one } = local
  db.exec('CREATE TABLE cloud_files (key TEXT PRIMARY KEY, size INTEGER NOT NULL, created INTEGER NOT NULL)')
  const tables = new Map(all("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'")
    .map(({ name }) => [name, all('PRAGMA table_info("' + name + '")').map(c => c.name)]))
  if (rows) {
    // Load exactly the stored rows, including IDs for tables without a primary
    // key. Do not replay invitation side effects or regenerate signing keys.
    const triggers = all("SELECT name,sql FROM sqlite_schema WHERE type='trigger'")
    db.exec('PRAGMA foreign_keys=OFF; DELETE FROM config;')
    for (const { name } of triggers) db.exec('DROP TRIGGER "' + name + '"')
    const inserts = new Map()
    for (const { relation, row_id, fields } of rows) {
      const cols = tables.get(relation)
      if (!cols || !cols.every(col => Object.hasOwn(fields, col)) || Object.keys(fields).length !== cols.length)
        throw Error('Cloud schema mismatch. Apply the matching migration.')
      if (!inserts.has(relation))
        inserts.set(relation, db.prepare('INSERT INTO "' + relation + '"(rowid,"' + cols.join('","') +
          '") VALUES(?,' + cols.map(() => '?').join(',') + ')'))
      inserts.get(relation).run(row_id, ...cols.map(col => fields[col]))
    }
    db.exec('DELETE FROM sqlite_sequence')
    for (const { name, seq } of sequences) local.run('INSERT INTO sqlite_sequence VALUES(?,?)', name, seq)
    if (!readOnly) {
      for (const { sql } of triggers) db.exec(sql)
      db.exec('PRAGMA foreign_keys=ON')
    }
    if (one('PRAGMA foreign_key_check') || all('SELECT * FROM config').length !== 1 ||
        !one('SELECT secret FROM config WHERE clock IS NULL')?.secret)
      throw Error('Invalid cloud records. Refusing to start.')
  }
  if (readOnly) {
    db.exec('PRAGMA query_only=ON')
    return db
  }
  db.exec('PRAGMA recursive_triggers=ON; CREATE TEMP TABLE changed (relation TEXT, row_id INTEGER, PRIMARY KEY(relation,row_id))')
  for (const name of tables.keys()) {
    for (const event of ['INSERT', 'UPDATE', 'DELETE']) {
      const id = event === 'DELETE' ? 'old.rowid' : 'new.rowid'
      db.exec(`CREATE TEMP TRIGGER track_${name}_${event} AFTER ${event} ON "${name}"
        BEGIN INSERT INTO changed VALUES('${name}',${id}) ON CONFLICT DO NOTHING; END;`)
    }
  }
  return local
}

export async function openCloudStore(remote, { initialize = false } = {}) {
  let local, revision = null, writing = false, uploads
  let committed
  // Keep prepared statements on a stable SQLite connection. Apply the same
  // row delta without replaying triggers or exposing uncommitted changes.
  function publish(delta, counters) {
    committed.exec('PRAGMA query_only=OFF; BEGIN')
    try {
      for (const { relation, row_id } of delta)
        committed.prepare('DELETE FROM "' + relation + '" WHERE rowid=?').run(row_id)
      for (const { relation, row_id, fields } of delta) {
        if (!fields) continue
        const cols = Object.keys(fields)
        committed.prepare('INSERT INTO "' + relation + '"(rowid,"' + cols.join('","') +
          '") VALUES(?,' + cols.map(() => '?').join(',') + ')').run(row_id, ...Object.values(fields))
      }
      committed.exec('DELETE FROM sqlite_sequence')
      for (const { name, seq } of counters)
        committed.prepare('INSERT INTO sqlite_sequence VALUES(?,?)').run(name, seq)
      committed.exec('COMMIT')
    } finally {
      if (committed.isTransaction) committed.exec('ROLLBACK')
      committed.exec('PRAGMA query_only=ON')
    }
  }
  async function refresh() {
    const head = await remote.exchange({ op: 'read', expected: revision })
    if (head?.format !== 1 || !Number.isSafeInteger(head.revision)) throw unavailable()
    if (local && head.revision === revision) return
    if (!Array.isArray(head.rows)) throw unavailable()
    if (head.revision === 0) {
      if (!initialize || head.rows.length) throw Error('Initialize the new Rally project explicitly first.')
      const blank = workingStore()
      const fields = blank.one('SELECT * FROM config')
      blank.db.close()
      const result = await remote.exchange({ op: 'write', expected: 0, counters: [],
        delta: [{ relation: 'config', row_id: 1, fields }] })
      if (result.revision !== 1 && !result.conflict) throw unavailable()
      return refresh()
    }
    const loaded = workingStore(head.rows, head.sequences)
    const view = workingStore(head.rows, head.sequences, true)
    local?.db.close()
    committed?.close()
    local = loaded
    committed = view
    revision = head.revision
  }
  await refresh()
  let tail = Promise.resolve()
  function queue(task) {
    const job = tail.then(task)
    tail = job.catch(() => {})
    return job
  }
  const current = () => writing ? local.db : committed
  const store = {
    simulated: false,
    get revision() { return revision },
    get db() { return current() },
    all: (sql, ...args) => current().prepare(sql).all(...args),
    one: (sql, ...args) => current().prepare(sql).get(...args),
    run(sql, ...args) {
      if (!writing) throw Error('Cloud writes require a transaction.')
      return local.run(sql, ...args)
    },
    stage(key, bytes, mime) {
      if (!writing) throw Error('File uploads require a transaction.')
      if (store.one('SELECT 1 FROM cloud_files WHERE key=?', key)) return
      if (store.one('SELECT coalesce(sum(size),0) n FROM cloud_files').n + bytes.length > 850_000_000)
        throw new Problem('File storage is full. Contact the organizer.', 413)
      store.run('INSERT INTO cloud_files VALUES(?,?,?)', key, bytes.length, Date.now())
      uploads.push({ key, bytes, mime })
    },
    download: key => remote.get(key),
    refresh: () => queue(refresh),
    close: () => queue(() => { committed.close(); local.db.close() }),
    write: fn => queue(async () => {
      const { db, all, one } = local
      db.exec('BEGIN IMMEDIATE')
      try {
        uploads = []
        writing = true
        const value = fn()
        writing = false
        if (value?.then) throw Error('Rally transaction callbacks must be synchronous.')
        const delta = all('SELECT * FROM changed').map(({ relation, row_id }) => ({
          relation, row_id, fields: one('SELECT * FROM "' + relation + '" WHERE rowid=?', row_id) ?? null,
        }))
        if (!delta.length) {
          db.exec('ROLLBACK')
          return value
        }
        if (one('PRAGMA foreign_key_check')) throw Error('Invalid relational change.')
        for (const { key, bytes, mime } of uploads) await remote.put(key, bytes, mime)
        const counters = all('SELECT * FROM sqlite_sequence')
        const result = await remote.exchange({ op: 'write', expected: revision, delta, counters })
        if (result.conflict) {
          db.exec('ROLLBACK')
          await refresh()
          throw new Problem('Another session saved changes. Reload and try again.', 409)
        }
        if (result.revision !== revision + 1) throw unavailable()
        db.exec('DELETE FROM changed; COMMIT')
        publish(delta, counters)
        revision = result.revision
        return value
      } catch (err) {
        writing = false
        if (db.isOpen && db.isTransaction) db.exec('ROLLBACK')
        throw err
      } finally {
        uploads = null
      }
    }),
  }
  return store
}
