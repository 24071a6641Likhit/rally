// Explicit first setup only. This command never opens the operator's local database.
import { randomBytes } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { hash } from '@node-rs/argon2'
import { openStore } from './database.mjs'
import { openCloudStore, supabase } from './cloud-store.mjs'
import { localDir } from './mail.mjs'

if (process.argv[2] !== '--new-demo' || process.env.RENDER)
  throw Error('Run locally with --new-demo for an empty pilot project only.')
const db = await openCloudStore(supabase(), { initialize: true })
const sample = openStore(':memory:', { fixtures: true })
try {
  if (db.revision !== 1 || db.one('SELECT 1 FROM people')) throw Error('Pilot already initialized.')
  const accounts = []
  const lines = ['Rally pilot | Private demo accounts | Keep administrator access private', '',
    'Name | Role | Email | Password']
  sample.run("INSERT INTO people VALUES('pilotadmin','Rally Admin','Administrator',NULL)")
  for (const person of sample.all('SELECT * FROM people ORDER BY role,name')) {
    const email = person.id + '@rally.example'
    const password = randomBytes(18).toString('base64url')
    accounts.push({ ...person, email, passwordHash: await hash(password) })
    lines.push([person.name,person.role,email,password].join(' | '))
  }
  await mkdir(localDir, { recursive: true, mode: 0o700 })
  const file = join(localDir, 'pilot-' + Date.now() + '.txt')
  await writeFile(file, lines.join('\n'), { mode: 0o600, flag: 'wx' })
  await db.write(() => {
    db.db.exec('PRAGMA defer_foreign_keys=ON')
    for (const { name } of sample.all("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name!='config'")) {
      for (const row of sample.all('SELECT * FROM "' + name + '"')) {
        const values = Object.values(row)
        db.run('INSERT INTO "' + name + '" VALUES(' + values.map(() => '?').join(',') + ')', ...values)
      }
    }
    for (const p of accounts)
      db.run('INSERT INTO identities(person,email,passwordHash,profile,requested,created) VALUES(?,?,?,?,?,?)',
        p.id,p.email,p.passwordHash,JSON.stringify({ name: p.name }),p.role,Date.now())
  })
  console.log('Private account list saved to', file)
} finally {
  sample.db.close()
  await db.close()
}
