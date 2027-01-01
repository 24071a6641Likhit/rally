import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openStore } from '../server/database.mjs'
import { mutate } from '../server/actions.mjs'
import { mailSettings } from '../server/mail.mjs'
import { drainInviteMail } from '../server/email-invites.mjs'
import { snapshot } from '../server/read.mjs'
import { workspaceActor } from '../server/clubs.mjs'
import { clubReport, reportCsv } from '../server/reports.mjs'

function setup(t) {
  const db = openStore()
  t.after(() => db.db.close())
  const actor = (id) => workspaceActor(db, db.one('SELECT * FROM people WHERE id=?', id))
  const write = (id, action) => db.write(() => mutate(db, actor(id), action))
  const view = (id) => snapshot(db, actor(id))
  const captain = db.one('SELECT captain FROM teams WHERE id=1').captain
  const identity = (person, email, verifiedAt = 1) =>
    db.run(
      "INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created) VALUES(?,?,'test',?,'{}','Student',0)",
      person,
      email,
      verifiedAt,
    )
  return { db, actor, write, view, captain, identity }
}

test('emailed invites support later signup, bind to a verified address, and recheck requirements at acceptance', async (t) => {
  const { db, write, view, captain, identity } = setup(t)
  identity(captain, 'captain@example.test')
  identity('lia', 'different@example.test')
  const input = { action: 'inviteEmail', team: 1, event: 1, email: 'Future.Student@example.test' }
  assert.throws(() => write('lia', input), { status: 403 })
  write(captain, input)
  write(captain, input)
  assert.equal(view(captain).emailInvites.length, 1)
  assert.deepEqual(view('lia').emailInvites, [])
  const dir = await mkdtemp(join(tmpdir(), 'rally-team-mail-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const mail = mailSettings(true, dir)
  await drainInviteMail(db, { origin: 'http://127.0.0.1:4174', deliverInvite: mail.deliverInvite })
  await drainInviteMail(db, { origin: 'http://127.0.0.1:4174', deliverInvite: mail.deliverInvite })
  const records = (await readFile(join(dir, 'team-invitations.txt'), 'utf8'))
    .trim()
    .split('\n')
    .map(JSON.parse)
  assert.equal(records.length, 1)
  assert.equal(records[0].address, 'future.student@example.test')
  const link = new URL(records[0].text.split('\n').at(-1))
  const token = new URLSearchParams(link.hash.slice(1)).get('invite')
  assert.ok(token)
  assert.equal(db.one('SELECT pendingToken FROM email_invites').pendingToken, null)
  assert.throws(() => write('lia', { action: 'claimEmailInvite', token }), { status: 404 })
  identity('anika', 'future.student@example.test', null)
  assert.throws(() => write('anika', { action: 'claimEmailInvite', token }), { status: 404 })
  db.run("UPDATE identities SET verifiedAt=1 WHERE person='anika'")
  assert.equal(write('anika', { action: 'claimEmailInvite', token }).event, 1)
  assert.equal(write('anika', { action: 'claimEmailInvite', token }).event, 1)
  const [invite] = view('anika').invites
  const accept = {
    action: 'join',
    event: 1,
    mode: 'invite',
    team: invite.team,
    requestId: invite.requestId,
  }
  db.run("UPDATE sites SET config=json_set(config,'$.review',json('true')) WHERE event=1")
  assert.throws(() => write('anika', accept), { status: 409 })
  db.run("INSERT INTO applications VALUES(1,'anika','[]','Approved')")
  write('anika', accept)
  assert.equal(view('anika').roster.find(({ event }) => event === 1).team, 1)
  assert.throws(() => write('anika', { action: 'claimEmailInvite', token }), { status: 404 })
})

test('email invitation withdrawal and expiry invalidate claimed requests and suppress queued delivery', async (t) => {
  const { db, write, view, captain, identity } = setup(t)
  identity(captain, 'captain@example.test')
  identity('anika', 'anika@example.test')
  identity('lia', 'lia@example.test')
  const make = (email) => {
    write(captain, { action: 'inviteEmail', team: 1, event: 1, email })
    return db.one('SELECT * FROM email_invites ORDER BY id DESC LIMIT 1')
  }
  const first = make('anika@example.test')
  write('anika', { action: 'claimEmailInvite', token: first.pendingToken })
  const [invite] = view('anika').invites
  const accept = {
    action: 'join',
    event: 1,
    mode: 'invite',
    team: invite.team,
    requestId: invite.requestId,
  }
  assert.throws(() => write('lia', { action: 'withdrawEmailInvite', invitation: first.id }), {
    status: 404,
  })
  write(captain, { action: 'withdrawEmailInvite', invitation: first.id })
  assert.throws(() => write('anika', accept), { status: 400 })
  const second = make('anika@example.test')
  write('anika', { action: 'claimEmailInvite', token: second.pendingToken })
  const [secondInvite] = view('anika').invites
  db.run("UPDATE email_invites SET expires='2027-01-08T16:20' WHERE id=?", second.id)
  assert.throws(() => write('anika', { ...accept, requestId: secondInvite.requestId }), {
    status: 400,
  })
  assert.throws(() => write('anika', { action: 'claimEmailInvite', token: second.pendingToken }), {
    status: 404,
  })
  await drainInviteMail(db, {
    origin: 'http://127.0.0.1:4174',
    deliverInvite: async () => assert.fail('Expired invitation was sent'),
  })
  assert.equal(
    db.one('SELECT status FROM email_invites WHERE id=?', second.id).status,
    'Suppressed',
  )
  db.run(
    "UPDATE sites SET config=json_set(config,'$.visibility','Private','$.audience',json('[\"anika\"]')) WHERE event=1",
  )
  assert.throws(() => make('lia@example.test'), { status: 409 })
})

test('both delivery channels share withdrawal and decline, even before the email is opened', async (t) => {
  const { db, write, view, captain, identity } = setup(t)
  identity(captain, 'captain@example.test')
  identity('anika', 'anika@example.test')
  const inApp = { action: 'invite', event: 1, team: 1, student: 'anika' }
  const email = { action: 'inviteEmail', event: 1, team: 1, email: 'anika@example.test' }
  for (const [first, second, ending] of [
    [inApp, email, 'cancelInvite'],
    [email, inApp, 'decline'],
  ]) {
    write(captain, first)
    write(captain, second)
    const latest = db.one('SELECT * FROM email_invites ORDER BY id DESC LIMIT 1')
    const pending = view('anika').invites[0]
    assert.equal(latest.requestId, pending.requestId)
    if (ending === 'cancelInvite')
      write('anika', { action: 'claimEmailInvite', token: latest.pendingToken })
    write(ending === 'cancelInvite' ? captain : 'anika', { ...pending, action: ending })
    assert.throws(
      () => write('anika', { action: 'claimEmailInvite', token: latest.pendingToken }),
      { status: 404 },
    )
    assert.deepEqual(view('anika').invites, [])
    assert.deepEqual(view(captain).emailInvites, [])
  }
})

test('email delivery rechecks team capacity and deadline reductions never revive an invitation', async (t) => {
  const { db, write, view, captain, identity } = setup(t)
  identity(captain, 'captain@example.test')
  identity('anika', 'anika@example.test')
  const queue = (email) => write(captain, { action: 'inviteEmail', event: 1, team: 1, email })
  db.run('UPDATE events SET maximum=2 WHERE id=1')
  queue('new@example.test')
  write('anika', { action: 'join', mode: 'open', event: 1, team: 1 })
  await drainInviteMail(db, {
    origin: 'https://campus.example',
    deliverInvite: async () => assert.fail('Full team produced email'),
  })
  assert.equal(db.one('SELECT status FROM email_invites ORDER BY id DESC').status, 'Suppressed')
  write('anika', { action: 'leave', event: 1 })
  queue('anika@example.test')
  const old = db.one('SELECT * FROM email_invites ORDER BY id DESC LIMIT 1')
  const revise = (deadline) => {
    const event = view('club').events.find(({ id }) => id === 1)
    return write('club', {
      ...event,
      endDay: event.endDay ?? event.day,
      action: 'revise',
      event: 1,
      deadline,
    })
  }
  revise('2027-01-08T16:40')
  assert.equal(
    view(captain).emailInvites.find(({ id }) => id === old.id).expires,
    '2027-01-08T16:40',
  )
  db.run("UPDATE config SET clock='2027-01-08T16:41'")
  assert.deepEqual(view(captain).emailInvites, [])
  revise('2027-01-08T17:40')
  assert.deepEqual(view(captain).emailInvites, [])
  assert.throws(() => write('anika', { action: 'claimEmailInvite', token: old.pendingToken }), {
    status: 404,
  })
})

test('reopening a team permits a fresh invitation and does not revive links from either channel', async (t) => {
  const { db, write, view, captain, identity } = setup(t)
  db.run("INSERT INTO people VALUES('newstudent','New Student','Student',NULL)")
  for (const person of [captain, 'lia', 'newstudent']) identity(person, person + '@example.test')
  db.run('UPDATE events SET maximum=2 WHERE id=1')
  const queue = (student) =>
    write(captain, { action: 'inviteEmail', event: 1, team: 1, email: student + '@example.test' })
  const links = new Map()
  const drain = () =>
    drainInviteMail(db, {
      origin: 'https://campus.example',
      deliverInvite: async (item) => {
        links.set(item.address, new URLSearchParams(new URL(item.link).hash.slice(1)).get('invite'))
      },
    })
  const claim = (student, token) => write(student, { action: 'claimEmailInvite', token })
  queue('lia')
  queue('newstudent')
  queue('queued')
  // Leave one invitation queued while sending the first two.
  await drainInviteMail(db, {
    origin: 'https://campus.example',
    limit: 2,
    deliverInvite: async (item) => {
      links.set(item.address, new URLSearchParams(new URL(item.link).hash.slice(1)).get('invite'))
    },
  })
  const unopened = links.get('lia@example.test')
  const opened = links.get('newstudent@example.test')
  claim('newstudent', opened)
  assert.equal(view('newstudent').invites.length, 1)
  write('anika', { action: 'join', event: 1, team: 1, mode: 'open' })
  await drain()
  assert.ok(!links.has('queued@example.test'))
  assert.deepEqual(view(captain).emailInvites, [])
  assert.deepEqual(view('newstudent').invites, [])

  write('anika', { action: 'leave', event: 1 })
  assert.throws(() => claim('lia', unopened), { status: 404 })
  assert.throws(() => claim('newstudent', opened), { status: 404 })
  assert.equal(queue('lia').message, 'Email invitation queued.')
  assert.equal(queue('queued').message, 'Email invitation queued.')
  await drain()
  assert.ok(links.has('queued@example.test'))
  const replacement = links.get('lia@example.test')
  assert.notEqual(replacement, unopened)
  assert.equal(claim('lia', replacement).event, 1)
})

test('mail suppressed by event capacity can be sent again without withdrawing the in-app request', async (t) => {
  const { db, write, view, captain, identity } = setup(t)
  identity(captain, 'captain@example.test')
  identity('lia', 'lia@example.test')
  write(captain, { action: 'invite', event: 1, team: 1, student: 'lia' })
  const original = view('lia').invites[0].requestId
  const queue = () =>
    write(captain, { action: 'inviteEmail', event: 1, team: 1, email: 'lia@example.test' })
  assert.equal(queue().message, 'Email invitation queued.')
  const first = db.one('SELECT id,pendingToken FROM email_invites')
  const capacity = db.one('SELECT capacity FROM events WHERE id=1').capacity
  db.run('UPDATE events SET capacity=(SELECT count(*) FROM roster WHERE event=1) WHERE id=1')
  await drainInviteMail(db, {
    origin: 'https://campus.example',
    deliverInvite: async () => assert.fail('Full event sent email'),
  })
  assert.equal(db.one('SELECT status FROM email_invites WHERE id=?', first.id).status, 'Suppressed')
  assert.deepEqual(view(captain).emailInvites, [])
  assert.equal(view('lia').invites[0].requestId, original)

  db.run('UPDATE events SET capacity=? WHERE id=1', capacity)
  assert.throws(() => write('lia', { action: 'claimEmailInvite', token: first.pendingToken }), {
    status: 404,
  })
  assert.equal(queue().message, 'Email invitation queued.')
  let token
  await drainInviteMail(db, {
    origin: 'https://campus.example',
    deliverInvite: async ({ link }) => {
      token = new URLSearchParams(new URL(link).hash.slice(1)).get('invite')
    },
  })
  assert.ok(token)
  assert.notEqual(token, first.pendingToken)
  assert.equal(write('lia', { action: 'claimEmailInvite', token }).event, 1)
  assert.equal(view('lia').invites[0].requestId, original)
})

test('rate limiting survives team deletion and a new captain cannot retrieve the previous captain’s addresses', (t) => {
  const { db, write, view, identity } = setup(t)
  identity('anika', 'anika@example.test')
  const makeTeam = (name) => {
    write('anika', { action: 'join', mode: 'new', event: 1, name })
    return view('anika').roster.find(({ event }) => event === 1).team
  }
  const team = makeTeam('First team')
  const queue = (team, index) =>
    write('anika', { action: 'inviteEmail', event: 1, team, email: `invite-${index}@example.test` })
  for (let index = 0; index < 10; index++) queue(team, index)
  write('anika', { action: 'leave', event: 1 })
  assert.equal(db.one('SELECT count(*) n FROM email_invites WHERE team=?', team).n, 0)
  const replacement = makeTeam('Replacement team')
  assert.throws(() => queue(replacement, 11), { status: 429 })
  db.run('UPDATE email_invite_sends SET created=0')
  queue(replacement, 11)
  write('lia', { action: 'join', mode: 'open', event: 1, team: replacement })
  write('anika', { action: 'leave', event: 1 })
  assert.deepEqual(view('anika').emailInvites, [])
  const [inherited] = view('lia').emailInvites
  assert.equal(inherited.email, null)
  write('lia', { action: 'withdrawEmailInvite', invitation: inherited.id })
  assert.deepEqual(view('lia').emailInvites, [])
})

test('only assigned organizers can pin, replace or unpin a resource and stale edits do not overwrite it', (t) => {
  const { write, view } = setup(t)
  const event = () => view('club').events.find(({ id }) => id === 1)
  const before = event()
  const data = {
    action: 'saveResource',
    event: 1,
    revision: before.revision,
    resource: { name: 'Handbook', link: 'https://example.test/handbook', file: '', pinned: true },
  }
  assert.throws(() => write('anika', data), { status: 403 })
  assert.throws(() => write('music', data), { status: 403 })
  write('club', data)
  const index = before.site.resources.length
  assert.deepEqual(event().site.resources[index], data.resource)
  assert.equal(view('anika').events.find(({ id }) => id === 1).site.resources[index].pinned, true)
  assert.throws(() => write('club', { ...data, index }), { status: 409 })
  write('club', {
    ...data,
    index,
    revision: event().revision,
    resource: { ...data.resource, link: 'https://example.test/updated', pinned: false },
  })
  assert.equal(event().site.resources[index].link, 'https://example.test/updated')
  assert.equal(event().site.resources[index].pinned, false)
})

test('publishing keeps independently saved resources and rejects concurrent page edits', (t) => {
  const { write, view } = setup(t)
  const state = () => view('club').events.find(({ id }) => id === 1)
  const original = state()
  write('club', {
    action: 'saveResource',
    event: 1,
    revision: original.revision,
    resource: {
      name: 'Last-minute handbook',
      link: 'https://example.test/book',
      file: '',
      pinned: true,
    },
  })
  const update = {
    ...original,
    endDay: original.endDay ?? original.day,
    deadline: original.deadline ?? original.rounds[0].ends,
    action: 'revise',
    event: 1,
    description: 'Edited description stays.',
    keepResourcesAtContentRevision: original.contentRevision,
  }
  write('club', update)
  assert.equal(state().description, update.description)
  assert.ok(
    state().site.resources.some(({ name, pinned }) => name === 'Last-minute handbook' && pinned),
  )
  assert.throws(() => write('club', update), { status: 409 })
})

test('club reporting and CSV are scoped, use IST scheduled days, and deduplicate or correct arrivals', (t) => {
  const { db, actor, write, view } = setup(t)
  const report = (filter = {}) => clubReport(db, actor('club'), { event: 1, ...filter }).rows
  const [before] = report()
  assert.ok(before.arrivals >= 1)
  assert.ok(before.capacity >= before.registrations)
  assert.throws(() => clubReport(db, actor('anika'), {}), { status: 403 })
  assert.throws(() => clubReport(db, actor('music'), { event: 1 }), { status: 404 })
  assert.deepEqual(report({ from: '2027-02-01' }), [])
  assert.equal(report({ from: '2027-01-08', until: '2027-01-08', session: 1 })[0].capacity, null)
  write('anika', { action: 'join', mode: 'open', event: 1, team: 1 })
  const pass = view('anika').roster.find(({ event }) => event === 1).places[0]
  const scan = {
    action: 'scan',
    event: 1,
    place: pass.id,
    code: pass.code,
    confirmed: true,
    method: 'QR',
  }
  write('gate', scan)
  write('gate', scan)
  assert.equal(report()[0].arrivals, before.arrivals + 1)
  assert.equal(report({ session: 1 })[0].arrivals, before.arrivals + 1)
  const saved = view('anika').roster.find(({ event }) => event === 1).places[0].scan
  write('club', { action: 'revoke', event: 1, scan: saved.id, reason: 'Duplicate sample arrival' })
  write('club', {
    action: 'urgentAnnounce',
    event: 1,
    round: 1,
    audience: 'Session',
    subject: 'Read this',
    message: 'Rehearsal update.',
  })
  assert.equal(report()[0].arrivals, before.arrivals)
  assert.ok(report({ session: 1 })[0].intended > 0)
  const notice = view('anika').notices.find(({ alertId }) => alertId)
  write('anika', { action: 'acknowledgeAlert', notice: notice.id })
  assert.equal(report()[0].acknowledged, 1)
  db.run('UPDATE events SET title=? WHERE id=1', '=1+1')
  const csv = reportCsv(report())
  assert.match(csv, /Unique verified arrivals/)
  assert.match(csv, /"'=1\+1"/)
})

test('date reports identify later sessions, count actual arrivals on selected dates, and treat midnight as exclusive', (t) => {
  const { db, actor } = setup(t)
  const report = (filter) => clubReport(db, actor('club'), { event: 1, ...filter }).rows
  db.run("UPDATE rounds SET ends='2027-01-09T00:00' WHERE id=1")
  const [later] = report({ from: '2027-01-09', until: '2027-01-09' })
  assert.equal(later.scope, 'Event totals')
  assert.equal(later.eventStart.slice(0, 10), '2027-01-08')
  assert.equal(later.eventEnd.slice(0, 10), '2027-01-09')
  assert.deepEqual(
    later.matchingSessions.map(({ label }) => label),
    ['Sky map final'],
  )
  assert.equal(later.arrivals, 1)
  assert.equal(later.arrivalsInRange, 0)
  assert.deepEqual(report({ from: '2027-01-09', until: '2027-01-09', session: 1 }), [])
  const csv = reportCsv([later])
  assert.match(csv, /Unique verified arrivals on filtered dates/)
  assert.match(csv, /Sky map final/)
})
