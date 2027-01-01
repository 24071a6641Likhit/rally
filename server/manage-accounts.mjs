import { randomBytes } from 'node:crypto'
import { hash } from '@node-rs/argon2'
import { join } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { openStore } from './database.mjs'
import { localDir } from './mail.mjs'

const [mode, address] = process.argv.slice(2)
const db = openStore(process.env.RALLY_DB || 'rally-v2.sqlite')
try {
  if (mode === 'admin' && address) {
    db.write(() => {
      const row = db.one(
        'SELECT person FROM identities WHERE email=? AND verifiedAt IS NOT NULL',
        address,
      )
      if (!row) throw Error('Register and verify this address before granting access.')
      db.run("UPDATE people SET role='Administrator',club=NULL WHERE id=?", row.person)
      db.run('UPDATE identities SET revision=revision+1 WHERE person=?', row.person)
      db.run('DELETE FROM login_sessions WHERE person=?', row.person)
      db.run(
        "INSERT INTO history(subject,detail) VALUES(?,'Administrator granted by deployment operator')",
        row.person,
      )
    })
    console.log('Administrator access granted. Sign in again.')
  } else if (
    mode === 'fixtures' &&
    db.simulated &&
    process.env.NODE_ENV !== 'production' &&
    !process.env.RALLY_ORIGIN
  ) {
    const people = db.all(
      "SELECT * FROM people WHERE id NOT IN (SELECT person FROM identities) AND length(id)<20 AND role!='Member'",
    )
    if (!db.one("SELECT 1 FROM people WHERE id='localadmin'"))
      people.push({ id: 'localadmin', name: 'Rally Admin', role: 'Administrator', club: null })
    if (people.length) {
      const lines = ['Local Rally sample accounts only. Keep this file private.', '']
      const records = []
      for (const p of people) {
        const email = p.id + '@rally.example'
        const password = randomBytes(18).toString('base64url')
        lines.push(p.name + '  |  ' + p.role + '  |  ' + email + '  |  ' + password)
        records.push({ p, email, passwordHash: await hash(password) })
      }
      await mkdir(localDir, { recursive: true, mode: 0o700 })
      const file = join(localDir, 'accounts-' + Date.now() + '.txt')
      await writeFile(file, lines.join('\n'), { mode: 0o600, flag: 'wx' })
      db.write(() => {
        for (const { p, email, passwordHash } of records) {
          if (p.id === 'localadmin')
            db.run('INSERT INTO people VALUES(?,?,?,NULL)', p.id, p.name, p.role)
          db.run(
            'INSERT INTO identities(person,email,passwordHash,profile,requested,created) VALUES(?,?,?,?,?,?)',
            p.id,
            email,
            passwordHash,
            JSON.stringify({ name: p.name }),
            p.role,
            Date.now(),
          )
        }
      })
      console.log('Local account details saved to', file)
    } else console.log('No new sample accounts.')
  } else throw Error('Use admin <verified-email> or fixtures (only for a local sample database).')
} finally {
  db.db.close()
}
