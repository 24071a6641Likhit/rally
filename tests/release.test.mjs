import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { backup } from 'node:sqlite'
import { openStore } from '../server/database.mjs'
import { mutate } from '../server/actions.mjs'
import { snapshot } from '../server/read.mjs'

test('a backup restores a Phase 4 campus and upgrades pending invitations and live resource revisions', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'rally-restore-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const before = openStore(join(directory, 'before.sqlite'), { fixtures: true })
  const copied = join(directory, 'restored.sqlite')
  const actor = (db, id) => db.one('SELECT * FROM people WHERE id=?', id)
  const unopenedToken = randomBytes(32).toString('hex')
  const withdrawnToken = randomBytes(32).toString('hex')
  const digest = (token) => createHash('sha256').update(token).digest('hex')
  try {
    before.run("INSERT INTO people VALUES('nisha','Nisha','Student',NULL)")
    for (const person of ['dev', 'anika', 'lia', 'nisha'])
      before.run(
        "INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created) VALUES(?,?,'fixture',1,'{}','Student',0)",
        person,
        person + '@test.example',
      )
    before.write(() =>
      mutate(before, actor(before, 'dev'), {
        action: 'invite',
        event: 1,
        team: 1,
        student: 'anika',
      }),
    )
    before.db
      .exec(`DROP TRIGGER email_invite_request_added; DROP TRIGGER email_invite_request_removed;
      DROP TABLE email_invite_sends; ALTER TABLE sites DROP COLUMN contentRevision;`)
    before.run(
      "INSERT INTO email_invites(team,author,email,tokenHash,expires,created,status) VALUES(1,'dev','anika@test.example','old-digest','2027-01-08T17:00',?,'Accepted')",
      Date.now(),
    )
    before.run(
      `INSERT INTO email_invites(team,author,email,tokenHash,expires,created,status,revoked)
      VALUES(1,'dev','lia@test.example',?,'2027-01-08T17:00',?,'Accepted',NULL),
            (1,'dev','nisha@test.example',?,'2027-01-08T17:00',?,'Accepted','2027-01-08T16:10')`,
      digest(unopenedToken),
      Date.now(),
      digest(withdrawnToken),
      Date.now(),
    )
    await backup(before.db, copied)
  } finally {
    before.db.close()
  }

  for (let restart = 0; restart < 2; restart++) {
    const restored = openStore(copied)
    try {
      assert.equal(restored.one('PRAGMA integrity_check').integrity_check, 'ok')
      assert.deepEqual(restored.all('PRAGMA foreign_key_check'), [])
      assert.equal(restored.one('SELECT count(*) n FROM email_invite_sends').n, 3)
      const invite = restored.one(
        "SELECT claimedBy,requestId FROM email_invites WHERE email='anika@test.example'",
      )
      assert.equal(invite.claimedBy, 'anika')
      assert.equal(
        invite.requestId,
        restored.one("SELECT requestId FROM invites WHERE student='anika'").requestId,
      )
      assert.equal(
        snapshot(restored, actor(restored, 'club')).events.find(({ id }) => id === 1)
          .contentRevision,
        1,
      )
      assert.ok(
        snapshot(restored, actor(restored, 'gate')).roster.some(
          ({ student, places }) => student === 'isha' && places.some(({ scan }) => scan?.venue),
        ),
      )
      const claim = (person, token) =>
        restored.write(() =>
          mutate(restored, actor(restored, person), {
            action: 'claimEmailInvite',
            token,
          }),
        )
      const unopened = restored.one(
        "SELECT revoked,claimedBy FROM email_invites WHERE email='lia@test.example'",
      )
      assert.equal(unopened.revoked, null)
      assert.equal(unopened.claimedBy, restart === 0 ? null : 'lia')
      assert.equal(claim('lia', unopenedToken).event, 1)
      assert.equal(snapshot(restored, actor(restored, 'lia')).invites[0].team, 1)
      assert.throws(() => claim('nisha', withdrawnToken), { status: 404 })
    } finally {
      restored.db.close()
    }
  }
})
