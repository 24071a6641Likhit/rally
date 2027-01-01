import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { hash } from '@node-rs/argon2'
import { io } from 'socket.io-client'
import { openStore } from '../server/database.mjs'
import { api, attachUpdates } from '../server/index.mjs'
import { initial } from '../shared/site.js'
import { drainInviteMail } from '../server/email-invites.mjs'

const origin = 'https://campus.example'
const details = {
  name: 'Test Student',
  phone: '+919999000123',
  institution: 'College',
  programme: 'B.Tech',
  branch: 'CSE',
  rollNumber: '0012',
  studyYear: '1',
  graduationYear: '2029',
}
const newSlot = () => randomBytes(16).toString('hex')

test('a required PDF answer rejects missing and invalid files and accepts a PDF', async t => {
  const { db, signup, query } = await setup(t, true)
  const { slot } = await signup()
  const config = JSON.parse(db.one('SELECT config FROM sites WHERE event=1').config)
  config.questions = [{ name: 'Brief', kind: 'PDF', options: '', required: true }]
  db.run('UPDATE sites SET config=? WHERE event=1', JSON.stringify(config))
  const apply = answer => query(slot, 'action', { action: 'apply', event: 1, answers: [answer] })
  assert.equal((await apply('')).status, 400)
  assert.equal((await apply('plain text')).status, 400)
  const result = await apply('data:application/pdf;base64,JVBERi0xLjQK')
  assert.equal(result.status, 200, result.error)
})

test('pilot signup gives a persistent student login without claiming a real email', async t => {
  const { query, db, mail } = await setup(t, true, true)
  const slot = newSlot()
  const body = { username: 'Sky_Reader', name: 'Sky Reader', password: newSlot() }
  const create = data => query(slot, 'auth/signup', data)
  for (const bad of [{ role: 'Administrator' }, { email: 'sky@example.com' }, { username: 'a@b.com' },
    { name: '  ' }, { password: 'short' }, { username: 'ab' }])
    assert.equal((await create({ ...body, ...bad })).status, 400)
  assert.equal((await create(body)).status, 200)
  const state = await query(slot)
  assert.equal(state.actor.role, 'Student')
  assert.equal(state.actor.name, body.name)
  assert.equal(state.profile.verifiedAt, null)
  assert.equal(state.profile.email, 'sky_reader@rally.example')
  assert.equal((await create({ ...body, username: 'sky_reader' })).status, 409)
  assert.equal((await query(slot, 'logout', {})).status, 200)
  assert.equal((await query(slot)).status, 401)
  const login = email => query(slot, 'auth/login', { email, password: body.password })
  assert.equal((await login('SKY_READER')).status, 200)
  assert.equal((await query(slot)).actor.id, state.actor.id)
  assert.equal((await login(state.profile.email)).status, 200)
  assert.equal((await query(slot, 'auth/code', {})).status, 403)
  assert.equal((await query(slot, 'auth/reset', {})).status, 403)
  assert.equal(mail.size, 0)
  assert.equal(db.one('SELECT count(*) n FROM identities').n, 1)
})

test('a personal pilot login can verify email without changing the account or losing its username', async t => {
  const { db, query, mail } = await setup(t, true)
  const secret = newSlot()
  const proof = await hash(secret)
  const person = randomBytes(12).toString('hex')
  db.run("INSERT INTO people VALUES(?, 'Reader', 'Student', NULL)", person)
  for (const [id, login] of [[person, 'reader'], ['anika', 'anika']])
    db.run("INSERT INTO identities(person,email,passwordHash,profile,requested,created) VALUES(?,?,?,'{}','Student',0)",
      id, login + '@rally.example', proof)
  const slot = newSlot(), fixture = newSlot(), second = newSlot()
  const login = (slot, email, password = secret) => query(slot, 'auth/login', { email, password })
  assert.equal((await login(slot, 'reader')).status, 200)
  assert.equal((await login(second, 'reader@rally.example')).status, 200)
  assert.equal((await login(fixture, 'anika')).status, 200)
  const email = 'reader@campus.example'
  assert.equal((await query(fixture, 'auth/link-code', { email })).status, 403)
  assert.equal((await query(slot, 'auth/link-code', { email })).status, 200)
  const body = { email, password: secret, code: mail.get(email) }
  assert.equal((await query(slot, 'auth/link', { ...body, code: '00000000' })).status, 400)
  assert.equal((await query(slot, 'auth/link', { ...body, password: newSlot() })).status, 400)
  assert.equal((await query(slot, 'auth/link', body)).status, 200)
  assert.equal((await query(second)).status, 401)
  assert.equal((await query(slot)).actor.id, person)
  assert.ok((await query(slot)).profile.verifiedAt)
  assert.equal((await query(slot, 'auth/link', body)).status, 403)
  assert.equal((await login(second, email)).status, 200)
  assert.equal((await login(second, 'Reader')).status, 200)
  assert.equal((await query(second)).actor.id, person)
  assert.equal((await query(slot, 'auth/code', { email, purpose: 'reset' })).status, 200)
  const password = newSlot()
  assert.equal((await query(slot, 'auth/reset', { email, code: mail.get(email), password })).status, 200)
  assert.equal((await login(second, 'reader')).status, 401)
  assert.equal((await login(second, 'reader', password)).status, 200)
})

test('username signup cannot bypass verification outside the pilot', async t => {
  const { query } = await setup(t)
  const result = await query(newSlot(), 'auth/signup', { username: 'reader', name: 'Sky', password: newSlot() })
  assert.equal(result.status, 400)
})

async function setup(t, fixtures = false, inAppOnly = false) {
  const db = openStore(':memory:', { fixtures })
  const mail = new Map(),
    cookies = new Map()
  const app = api(db, {
    origin,
    inAppOnly,
    deliverCode: async ({ address, value }) => mail.set(address, value),
  })
  const server = attachUpdates(app, db, origin).listen(0, '127.0.0.1')
  const clients = []
  t.after(() => {
    clients.forEach((client) => client.disconnect())
    server.close()
    db.db.close()
  })
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const jar = () => [...cookies.values()].join('; ')
  async function query(slot, path = 'state', body, extra = {}) {
    const res = await fetch(base + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        origin,
        'x-rally-tab': slot,
        cookie: jar(),
        'content-type': 'application/json',
        ...extra,
      },
      body: JSON.stringify(body),
    })
    const cookie = res.headers.get('set-cookie')
    if (cookie) {
      assert.match(cookie, /HttpOnly/i)
      assert.match(cookie, /Secure/i)
      assert.match(cookie, /SameSite=Strict/i)
      cookies.set(slot, cookie.split(';')[0])
    }
    return { status: res.status, ...(await res.json()) }
  }
  const signup = async (name = details.name, userDetails = details, address) => {
    const slot = newSlot(),
      email = address ?? slot + '@student.example',
      password = randomBytes(20).toString('hex')
    const sent = await query(slot, 'auth/code', { email, purpose: 'signup' })
    assert.equal(sent.status, 200)
    assert.equal(sent.code, undefined)
    const res = await query(slot, 'auth/signup', {
      email,
      password,
      details: { ...userDetails, name },
      code: mail.get(email),
    })
    assert.equal(res.status, 200, res.error)
    const state = await query(slot)
    return { slot, email, password, id: state.actor.id }
  }
  const connect = (slot) => {
    const sock = io(base, {
      extraHeaders: { Origin: origin, Cookie: jar() },
      transports: ['websocket'],
      auth: { slot },
      forceNew: true,
      reconnection: false,
    })
    clients.push(sock)
    return sock
  }
  return { db, query, signup, mail, jar, connect }
}

test('a first-time verified signup can open the emailed request and accept the intended team', async (t) => {
  const { db, query, signup } = await setup(t, true)
  const captain = await signup('New captain')
  const email = 'new-teammate@campus.example'
  const action = (slot, input) => query(slot, 'action', input)
  const made = await action(captain.slot, { action: 'join', event: 1, mode: 'new', name: 'Moon Team', public: false })
  assert.equal(made.status, 200, made.error)
  const team = made.state.teams.find(({ mine }) => mine).id
  assert.equal((await action(captain.slot, { action: 'inviteEmail', event: 1, team, email })).status, 200)
  assert.equal(db.one('SELECT person FROM identities WHERE email=?', email), undefined)
  let link
  await drainInviteMail(db, { origin, deliverInvite: async (mail) => { link = new URL(mail.link) } })
  const token = new URLSearchParams(link.hash.slice(1)).get('invite')
  const recipient = await signup('New teammate', details, email)
  const claimed = await action(recipient.slot, { action: 'claimEmailInvite', token })
  assert.equal(claimed.status, 200, claimed.error)
  assert.equal(claimed.result.event, 1)
  const [invite] = claimed.state.invites
  assert.equal(invite.team, team)
  const joined = await action(recipient.slot, { action: 'join', event: 1, team, mode: 'invite', requestId: invite.requestId })
  assert.equal(joined.status, 200, joined.error)
  assert.ok(joined.state.roster.some((row) => row.team === team))
})

test('academic CSV preview and apply require an administrator session', async (t) => {
  const { db, query, signup } = await setup(t)
  const admin = await signup('Campus Admin')
  const organizer = await signup('Club Organizer')
  const instructor = await signup('Instructor')
  db.run("UPDATE people SET role='Administrator' WHERE id=?", admin.id)
  db.run("UPDATE people SET role='Organizer',club='Test Club' WHERE id=?", organizer.id)
  db.run("UPDATE people SET role='Instructor' WHERE id=?", instructor.id)
  const input = {
    kind: 'timetable',
    mode: 'merge',
    csv: 'Course,Section,Instructor,Date,Start,End,Type\nCS203,B,F-01,08-Jan-2027,15:00,17:00,Lab\n',
  }
  const identifier = { action: 'academicIdentifier', person: instructor.id, previous: '', value: 'F-01' }
  assert.equal((await query(organizer.slot, 'action', identifier)).status, 403)
  assert.equal((await query(admin.slot, 'action', identifier)).status, 200)
  assert.equal((await query(organizer.slot, 'academic/preview', input)).status, 403)
  const review = await query(admin.slot, 'academic/preview', input)
  assert.equal(review.status, 200)
  assert.equal(review.changes[0].operation, 'Add')
  assert.equal((await query(admin.slot)).sessions.length, 0)
  const apply = { ...input, action: 'academicImport', token: review.token }
  assert.equal((await query(organizer.slot, 'action', apply)).status, 403)
  assert.equal((await query(admin.slot, 'action', apply)).status, 200)
  assert.equal((await query(admin.slot)).sessions[0].course, 'CS203')
  assert.equal((await query(instructor.slot)).classes[0].course, 'CS203')
  assert.deepEqual((await query(organizer.slot)).sessions, [])
  assert.equal((await query(admin.slot, 'action', { action: 'advance', now: '2099-01-01T00:00' })).status, 403)
})

test('campus IDs and enrollments remain manageable after a student role change', async (t) => {
  const { db, query, signup } = await setup(t, true)
  const admin = await signup('Campus Admin')
  const original = await signup('Club volunteer')
  const replacement = await signup('New student')
  db.run("UPDATE people SET role='Administrator' WHERE id=?", admin.id)
  const call = (action, fields) => query(admin.slot, 'action', { action, ...fields })
  const terms = { student: original.id, course: 'CS 203 · Algorithms', section: 'B',
    effectiveFrom: '2027-01-08', effectiveUntil: '2027-01-09' }
  assert.equal((await call('academicIdentifier', {
    person: original.id, previous: '', value: 'RALLY-01',
  })).status, 200)
  assert.equal((await call('enrollment', terms)).status, 200)
  assert.equal((await call('access', {
    person: original.id, role: 'Member', revision: 1,
  })).status, 200)
  const state = await query(admin.slot)
  assert.equal(state.academicPeople.find((person) => person.id === original.id).studentRoll, 'RALLY-01')
  const range = state.enrollmentRanges.find((record) => record.student === original.id)
  assert.equal((await call('enrollment', {
    ...range, enrollment: range.id, effectiveUntil: '2027-01-08',
  })).status, 200)
  const id = { kind: 'Student', value: 'RALLY-01' }
  assert.equal((await call('academicIdentifier', { person: replacement.id, previous: '', ...id })).status, 409)
  assert.equal((await call('academicIdentifier', {
    person: original.id, kind: id.kind, previous: id.value, value: '',
  })).status, 200)
  assert.equal((await call('academicIdentifier', { person: replacement.id, previous: '', ...id })).status, 200)
  assert.equal((await call('enrollment', {
    enrollment: range.id, revision: range.revision + 1, remove: true,
  })).status, 200)
  assert.equal((await query(admin.slot)).academicPeople.some((person) => person.id === original.id), false)
})

test('a private bookmark action refreshes announcement recipients when it processes due work', async (t) => {
  const { db, query, signup, connect } = await setup(t, true)
  const recipient = await signup('Registered student')
  const organizer = await signup('Club organizer')
  const bookmarker = await signup('Other student')
  db.run("UPDATE people SET role='Organizer',club='Astronomy Club' WHERE id=?", organizer.id)
  db.run("INSERT INTO club_members(club,person,role) SELECT id,?,'Organizer' FROM clubs WHERE name='Astronomy Club'", organizer.id)
  db.run("INSERT INTO event_assignments(event,person,role) VALUES(1,?,'Organizer')", organizer.id)
  assert.equal((await query(recipient.slot, 'action', {
    action: 'join', event: 1, mode: 'open', team: 1,
  })).status, 200)
  const message = 'Room briefing due during bookmark'
  const due = '2027-01-08T16:30'
  assert.equal((await query(organizer.slot, 'action', {
    action: 'announce', event: 1, message, due, audience: 'Roster',
  })).status, 200)
  const socket = connect(recipient.slot)
  await once(socket, 'connect')
  db.run('UPDATE config SET clock=?', due)
  const refreshed = once(socket, 'refresh', { signal: AbortSignal.timeout(2500) })
  const bookmark = await query(bookmarker.slot, 'action', { action: 'bookmark', event: 2, saved: true })
  assert.equal(bookmark.status, 200)
  await refreshed
  assert.ok((await query(recipient.slot)).notices.some((notice) => notice.message === message))
  assert.ok(!bookmark.state.notices.some((notice) => notice.message === message))
})

test('a venue alert can be previewed by the organizer, reaches the student live, and records acknowledgment', async (t) => {
  const { db, query, signup, connect } = await setup(t, true)
  const recipient = await signup('Registered student')
  const organizer = await signup('Assigned organizer')
  const club = db.one('SELECT clubId FROM events WHERE id=1').clubId
  db.run("INSERT INTO club_members VALUES(?,?,'Member')", club, organizer.id)
  db.run("INSERT INTO event_assignments VALUES(1,?,'Organizer')", organizer.id)
  const headers = { 'x-rally-club': String(club) }
  const joined = await query(recipient.slot, 'action', { action: 'join', event: 1, mode: 'open', team: 1 })
  assert.equal(joined.status, 200)
  const oldPass = joined.state.roster.find((item) => item.event === 1).places[0]
  const input = {
    action: 'changeVenue', event: 1, round: 1, revision: 1, venueRevision: 1,
    audience: 'Session', venue: 'Innovation Hall', reason: 'Rain',
  }
  assert.equal((await query(recipient.slot, 'alerts/preview', input)).status, 403)
  const preview = await query(organizer.slot, 'alerts/preview', input, headers)
  assert.equal(preview.status, 200, preview.error)
  assert.equal(preview.previous, oldPass.venue)
  assert.equal(preview.next, input.venue)

  const socket = connect(recipient.slot)
  await once(socket, 'connect', { signal: AbortSignal.timeout(2500) })
  const refreshed = once(socket, 'refresh', { signal: AbortSignal.timeout(2500) })
  const [updated] = await Promise.all([
    query(organizer.slot, 'action', { ...input, expectedCount: preview.count }, headers),
    refreshed,
  ])
  assert.equal(updated.status, 200, updated.error)
  const student = await query(recipient.slot)
  assert.equal(student.events.find((event) => event.id === 1).venue, input.venue)
  assert.equal(student.roster.find((item) => item.event === 1).places[0].code, oldPass.code)
  const notice = student.notices.find((item) => item.alertId)
  assert.match(notice.message, /Innovation Hall/)
  assert.equal((await query(recipient.slot, 'action', {
    action: 'acknowledgeAlert', notice: notice.id,
  })).status, 200)
  const workspace = await query(organizer.slot, 'state', undefined, headers)
  const alert = workspace.events.find((event) => event.id === 1).alerts[0]
  assert.equal(alert.id, notice.alertId)
  assert.ok(alert.recipients.find((person) => person.person === recipient.id).acknowledged)
})

test('club delegation shares one versioned draft, scopes operational data, and survives handover', async (t) => {
  const { db, query, signup, connect } = await setup(t, true)
  const people = []
  for (const name of ['Administrator', 'Mohan', 'Priya', 'Successor', 'Verifier', 'Participant', 'Outsider'])
    people.push(await signup(name))
  const [admin, mohan, priya, successor, gate, participant, outsider] = people
  db.run("UPDATE people SET role='Administrator' WHERE id=?", admin.id)
  const action = (person, action, fields, club) =>
    query(person.slot, 'action', { ...fields, action }, club ? { 'x-rally-club': String(club) } : {})
  const state = (person, club) =>
    query(person.slot, 'state', undefined, club ? { 'x-rally-club': String(club) } : {})
  const created = await action(admin, 'clubCreate', { name: 'Bridge Coding Club', lead: mohan.id, reason: 'Founding lead' })
  assert.equal(created.status, 200, created.error)
  const club = created.result.club
  const outside = (await action(admin, 'clubCreate', {
    name: 'Outside Club', lead: outsider.id, reason: 'Founding lead',
  })).result.club
  const member = (person, role, previous = null) =>
    action(mohan, 'clubMember', { club, person: person.id, role, previous }, club)
  assert.equal((await state(mohan)).actor.role, 'Student')
  assert.equal((await state(mohan, club)).actor.role, 'Organizer')
  assert.equal((await member(priya, 'Member')).status, 200)
  assert.equal((await member(gate, 'Member')).status, 200)
  assert.equal((await member(mohan, null, 'Lead')).status, 409)
  assert.equal((await member(successor, 'Lead')).status, 200)
  assert.equal((await action(outsider, 'clubMember', { club: outside, person: priya.id, role: 'Member', previous: null }, outside)).status, 200)
  const branding = { club, revision: 1, contact: mohan.email, logo: '', accent: 'Clay', eventCopy: 'Club workshop copy.' }
  assert.equal((await action(priya, 'clubSettings', branding, club)).status, 403)
  assert.equal((await action(mohan, 'clubSettings', branding, club)).status, 200)
  assert.equal((await action(mohan, 'clubSettings', branding, club)).status, 409)
  assert.equal((await action(mohan, 'clubTemplate', {
    club, name: 'Workshop', tagline: 'Workshop tagline', description: 'Reusable copy', rules: 'Bring a laptop.',
  }, club)).status, 200)
  assert.equal((await action(mohan, 'clubAnnounce', { club, message: 'Members-only briefing' }, club)).status, 200)
  assert.ok((await state(priya)).notices.some((notice) => notice.message.includes('Members-only briefing')))
  assert.ok(!(await state(outsider)).notices.some((notice) => notice.message.includes('Members-only briefing')))

  const proposal = {
    title: 'Build Sprint handover', category: 'Technical', art: 'build', venue: 'Test venue',
    day: '2027-01-08', endDay: '2027-01-08', start: '16:00', end: '19:00',
    deadline: '2027-01-08T18:00', contact: mohan.email, capacity: 8, minimum: 1, maximum: 1,
    description: 'Confidential draft description', rules: 'Bring a laptop.',
    site: { ...initial('Build Sprint handover'), tagline: 'Build something useful.',
      visibility: 'Private', audience: [participant.id, priya.id], review: true },
  }
  const saved = await action(mohan, 'draft', { ...proposal, draft: true }, club)
  assert.equal(saved.status, 200, saved.error)
  const event = saved.result.event
  const assign = (by, person, role, previous = null) => action(by, 'clubAssign', {
    club, event, person: person.id, role, previous,
  }, club)
  assert.equal((await assign(mohan, priya, 'Organizer')).status, 200)
  assert.equal((await state(priya, club)).workspace.templates[0].name, 'Workshop')
  assert.equal((await state(priya, club)).workspace.accent, 'Clay')
  assert.equal((await assign(priya, gate, 'Verifier')).status, 200)
  assert.equal((await assign(priya, gate, 'Organizer', 'Verifier')).status, 403)
  const draftId = 'event-' + event
  const scopedDraft = (person, workspace) => query(person.slot, 'drafts/' + draftId, undefined, {
    'x-rally-club': String(workspace),
  })
  const coEditor = connect(priya.slot)
  await once(coEditor, 'connect')
  const reload = once(coEditor, 'refresh', { signal: AbortSignal.timeout(2500) })
  const draftForm = (await state(mohan, club)).events.find((item) => item.id === event)
  const input = { draftId, draftVersion: 0, changeId: crypto.randomUUID(), form: draftForm, customSlug: false }
  assert.equal((await action(mohan, 'autosave', input, club)).status, 200)
  assert.deepEqual(await reload, [])
  assert.equal((await scopedDraft(priya, club)).form.description, proposal.description)
  assert.equal((await scopedDraft(priya, outside)).status, 403)
  assert.equal((await scopedDraft(outsider, outside)).status, 403)
  assert.equal((await scopedDraft(gate, club)).status, 403)
  const edited = await action(priya, 'autosave', {
    ...input, draftVersion: 1, changeId: crypto.randomUUID(), form: { ...draftForm, description: 'Replacement working draft' },
  }, club)
  assert.equal(edited.version, 2)
  assert.equal((await action(mohan, 'autosave', {
    ...input, draftVersion: 1, changeId: crypto.randomUUID(),
  }, club)).status, 409)
  const published = await action(priya, 'revise', {
    ...draftForm, event, draftId, draftVersion: 2, description: 'Replacement working draft', draft: false,
  }, club)
  assert.equal(published.status, 200, published.error)
  assert.equal(published.state.events.find((item) => item.id === event).owner, mohan.id)
  assert.equal((await action(priya, 'apply', { event, answers: [] })).status, 200)
  const ownApplication = { event, student: priya.id, approve: true }
  assert.equal((await action(priya, 'decide', ownApplication, club)).status, 403)
  assert.equal((await state(priya)).events.find((item) => item.id === event).application, 'Pending')
  assert.equal((await action(priya, 'join', { event, mode: 'solo' })).status, 409)
  assert.equal((await action(mohan, 'decide', ownApplication, club)).status, 200)
  assert.equal((await action(participant, 'apply', { event, answers: [] })).status, 200)
  assert.equal((await action(priya, 'decide', { ...ownApplication, student: participant.id }, club)).status, 200)
  assert.equal((await action(participant, 'join', { event, mode: 'solo' })).status, 200)
  assert.deepEqual((await state(outsider, outside)).roster, [])
  assert.equal((await state(priya, club)).roster.some((row) => row.student === participant.id), true)
  assert.equal((await state(gate, club)).events.find((item) => item.id === event).canManage, false)
  assert.equal((await state(gate, club)).roster.some((row) => row.student === participant.id), true)

  const former = connect(mohan.slot)
  await once(former, 'connect')
  const revoked = once(former, 'refresh', { signal: AbortSignal.timeout(2500) })
  assert.equal((await member(mohan, null, 'Lead')).status, 200)
  await revoked
  assert.equal((await state(mohan, club)).workspace, undefined)
  assert.equal((await state(mohan, club)).events.some((item) => item.id === event), false)
  assert.ok(!(await state(mohan)).notices.some((notice) => notice.message.includes('Members-only briefing')))
  assert.equal((await action(mohan, 'announce', { event, message: 'Stale access' }, club)).status, 403)
  assert.equal((await action(priya, 'announce', { event, message: 'Handover complete' }, club)).status, 200)
  assert.ok((await state(participant)).notices.some((notice) => notice.message === 'Handover complete'))
  const place = (await state(participant)).roster.find((row) => row.event === event).places[0]
  assert.equal((await action(gate, 'scan', {
    event, place: place.id, code: place.code, confirmed: true, method: 'QR',
  }, club)).status, 200)
  assert.equal((await assign(priya, gate, null, 'Verifier')).status, 200)
  assert.deepEqual((await state(gate, club)).roster, [])
  assert.equal((await action(gate, 'scan', {
    event, place: place.id, code: place.code, confirmed: true, method: 'QR',
  }, club)).status, 403)
  assert.equal(db.one('SELECT owner FROM events WHERE id=?', event).owner, mohan.id)
})

test('club member search returns a bounded list without campus email addresses', async (t) => {
  const { db, query, signup } = await setup(t)
  const admin = await signup('Administrator')
  const lead = await signup('Club Lead')
  const organizer = await signup('Assigned Organizer')
  const match = await signup('Searching Name')
  db.run("UPDATE people SET role='Administrator' WHERE id=?", admin.id)
  const create = await query(admin.slot, 'action', {
    action: 'clubCreate', name: 'Search Club', lead: lead.id, reason: 'Club search test',
  })
  const club = create.result.club
  const headers = { 'x-rally-club': String(club) }
  await query(lead.slot, 'action', {
    action: 'clubMember', club, person: organizer.id, role: 'Organizer', previous: null,
  }, headers)
  for (let n = 0; n < 10; n++) {
    const id = 'campus-search-' + n
    db.run("INSERT INTO people(id,name,role) VALUES(?,?,'Student')", id, 'Searching Name')
    db.run(
      "INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created) VALUES(?,?,?,1,'{}','Student',0)",
      id, id + '@campus.example', 'unused',
    )
  }
  const search = (by, term) => query(by.slot, 'clubs/' + club + '/candidates', { query: term }, headers)
  const workspace = await query(lead.slot, 'state', undefined, headers)
  assert.equal(workspace.workspace.directory, undefined)
  assert.ok(!JSON.stringify(workspace).includes(match.email))
  assert.equal((await search(organizer, 'Searching')).status, 403)
  assert.equal((await search(lead, 'Se')).status, 400)
  const result = await search(lead, 'Searching')
  assert.equal(result.status, 200)
  assert.equal(Object.keys(result).length - 1, 8)
  assert.deepEqual(Object.keys(result[0]).sort(), ['id', 'name'])
  assert.deepEqual((await search(lead, match.email))[0], { id: match.id, name: 'Searching Name' })
  assert.equal((await search(lead, '@campus.example'))[0], undefined)
  assert.equal((await search(lead, organizer.email))[0], undefined)
})

test('Account access cannot grant club permissions and a former creator can return to Student', async (t) => {
  const { db, query, signup } = await setup(t, true)
  const admin = await signup('Campus Admin')
  const former = await signup('Former Organizer')
  const next = await signup('New Lead')
  db.run("UPDATE people SET role='Administrator' WHERE id=?", admin.id)
  const club = db.one("SELECT id FROM clubs WHERE name='Astronomy Club'").id
  const headers = { 'x-rally-club': String(club) }
  const access = (person, role, name) => query(admin.slot, 'action', {
    action: 'access', person, role, club: name, revision: 1,
  })
  for (const role of ['Organizer', 'Verifier']) {
    assert.equal((await access(former.id, role, 'Unapproved Club')).status, 403)
  }
  assert.equal(db.one("SELECT 1 FROM clubs WHERE name='Unapproved Club'"), undefined)
  assert.deepEqual((await query(former.slot)).workspaces, [])

  db.run("UPDATE people SET role='Organizer',club='Astronomy Club' WHERE id=?", former.id)
  db.run("INSERT INTO club_members VALUES(?,?,'Lead')", club, former.id)
  db.run("DELETE FROM club_members WHERE club=? AND person='club'", club)
  db.run("DELETE FROM event_assignments WHERE event=1 AND person='club'")
  db.run("UPDATE events SET owner=? WHERE id=1", former.id)
  db.run("INSERT INTO event_assignments VALUES(1,?,'Organizer')", former.id)
  const membership = (person, role, previous) =>
    query(former.slot, 'action', { action: 'clubMember', club, person, role, previous }, headers)
  assert.equal((await membership(former.id, null, 'Lead')).status, 409)
  assert.equal((await membership(next.id, 'Lead', null)).status, 200)
  assert.equal((await membership(former.id, null, 'Lead')).status, 200)
  assert.equal((await access(former.id, 'Student')).status, 200)
  assert.equal((await query(former.slot, 'auth/login', former)).status, 200)
  assert.deepEqual((await query(former.slot)).workspaces, [])
  assert.equal((await query(next.slot, 'state', undefined, headers)).events.find((event) => event.id === 1).canManage, true)
  assert.equal(db.one('SELECT owner FROM events WHERE id=1').owner, former.id)
  assert.equal((await access(next.id, 'Instructor')).status, 200)
  assert.equal((await query(next.slot, 'auth/login', next)).status, 200)
  const nextState = await query(next.slot, 'state', undefined, headers)
  assert.equal(nextState.campusRole, 'Instructor')
  assert.equal(nextState.events.find((event) => event.id === 1).canManage, true)
})

test('concurrent organizers cannot move a session twice with the same revision', async (t) => {
  const { db, query, signup } = await setup(t, true)
  const first = await signup('First Organizer')
  const second = await signup('Second Organizer')
  const student = await signup('Registered Student')
  const { clubId: club } = db.one('SELECT clubId FROM events WHERE id=6')
  const headers = { 'x-rally-club': String(club) }
  for (const organizer of [first, second]) {
    db.run("INSERT INTO club_members VALUES(?,?,'Member')", club, organizer.id)
    db.run("INSERT INTO event_assignments VALUES(6,?,'Organizer')", organizer.id)
  }
  const join = await query(student.slot, 'action', { action: 'join', event: 6, mode: 'solo' })
  assert.equal(join.status, 200)
  const move = (organizer, revision, time) => query(organizer.slot, 'action', {
    action: 'move', event: 6, round: 6, revision, begins: '2027-01-08T' + time,
    ends: '2027-01-08T20:00', expires: '2027-01-08T17:00',
  }, headers)
  assert.equal((await move(first, undefined, '18:00')).status, 400)
  const results = await Promise.all([move(first, 1, '18:00'), move(second, 1, '19:00')])
  assert.deepEqual(results.map(({ status }) => status).sort(), [200, 409])
  const round = db.one('SELECT revision,begins FROM rounds WHERE id=6')
  assert.equal(round.revision, 2)
  const notices = (await query(student.slot)).notices.filter((notice) => notice.message.includes('moved to'))
  assert.equal(notices.length, 1)
  assert.ok(notices[0].message.includes(round.begins))
})

test('verified sign-up, private profile, stale edits, reset and session expiry', async (t) => {
  const { db, query, signup, mail, jar } = await setup(t)
  assert.equal(db.one('SELECT count(*) n FROM people').n, 0)
  assert.equal((await query(newSlot(), 'state', undefined, { 'x-demo-actor': 'club' })).status, 401)
  const alice = await signup()
  const { slot, email, password } = alice
  assert.equal(
    (await query(slot, 'state', undefined, { origin: 'https://other.example' })).status,
    403,
  )
  assert.equal(
    (
      await query(newSlot(), 'auth/signup', {
        email,
        password,
        details,
        code: mail.get(email),
      })
    ).status,
    400,
  )
  assert.equal((await query(slot)).profile.rollNumber, '0012')
  const edit = { action: 'profile', details: { ...details, branch: 'Mechanical' }, revision: 1 }
  const update = await query(slot, 'action', edit)
  assert.equal(update.state.profile.branch, 'Mechanical')
  assert.equal((await query(slot, 'action', edit)).status, 409)
  const bob = await signup()
  const other = await query(bob.slot)
  assert.equal(JSON.stringify(other).includes(alice.email), false)
  assert.equal(other.users, undefined)
  assert.equal(other.profile.branch, 'CSE')
  assert.equal(
    (
      await query(slot, 'action', {
        action: 'access',
        role: 'Administrator',
        person: bob.id,
        revision: 1,
      })
    ).status,
    403,
  )
  assert.equal((await query(newSlot(), 'auth/login', { email, password: 'incorrect' })).status, 401)
  const second = newSlot()
  assert.equal((await query(second, 'auth/login', { email, password })).status, 200)
  const reset = newSlot()
  await query(reset, 'auth/code', { email, purpose: 'reset' })
  const change = { email, password: randomBytes(20).toString('hex'), code: mail.get(email) }
  assert.equal((await query(reset, 'auth/reset', { ...change, code: '00000000' })).status, 400)
  assert.equal((await query(reset, 'auth/reset', change)).status, 200)
  for (const s of [slot, second]) assert.equal((await query(s)).status, 401)
  assert.equal((await query(reset, 'auth/login', { email, password })).status, 401)
  assert.equal((await query(reset, 'auth/login', change)).status, 200)
  const previous = jar()
  db.run('UPDATE login_sessions SET expires=0 WHERE person=?', alice.id)
  assert.equal((await query(reset, 'state', undefined, { cookie: previous })).status, 401)
  assert.equal((await query(bob.slot)).status, 200)
})

test(
  'four roles in one cookie jar, live refresh and revocation scoped to the correct session',
  { timeout: 60000 },
  async (t) => {
    const { db, signup, query, connect, jar } = await setup(t)
    const admin = await signup()
    db.run("UPDATE people SET role='Administrator' WHERE id=?", admin.id)
    const student = await signup()
    const org = await signup()
    const faculty = await signup()
    const pending = await signup()
    db.run("UPDATE people SET role='Member' WHERE id=?", pending.id)
    db.run("UPDATE identities SET requested='Organizer' WHERE person=?", pending.id)
    assert.equal((await query(pending.slot)).actor.role, 'Member')
    assert.equal((await query(pending.slot)).profile.requested, 'Organizer')
    const grant = async (account, role) => {
      assert.equal((await query(account.slot)).actor.role, 'Student')
      assert.equal(
        (await query(account.slot, 'action', { action: 'advance', now: '2030-01-01T00:00' }))
          .status,
        403,
      )
      const access = { action: 'access', person: account.id, revision: 1, role }
      assert.equal((await query(admin.slot, 'action', access)).status, 200)
      assert.equal((await query(admin.slot, 'action', access)).status, 409)
      assert.equal((await query(account.slot)).status, 401)
      assert.equal((await query(account.slot, 'auth/login', account)).status, 200)
    }
    const created = await query(admin.slot, 'action', {
      action: 'clubCreate', name: 'Astronomy', lead: org.id, reason: 'Test club',
    })
    assert.equal(created.status, 200)
    const clubHeaders = { 'x-rally-club': String(created.result.club) }
    await grant(faculty, 'Instructor')
    assert.equal(
      (
        await query(admin.slot, 'action', {
          action: 'access',
          person: pending.id,
          revision: 1,
          role: 'Organizer',
          club: 'Astronomy',
        })
      ).status,
      403,
    )
    assert.equal((await query(pending.slot)).profile.requested, 'Organizer')
    for (const [account, role] of [
      [admin, 'Administrator'],
      [org, 'Student'],
      [faculty, 'Instructor'],
      [student, 'Student'],
    ])
      assert.equal((await query(account.slot)).actor.role, role)
    assert.equal((await query(newSlot())).status, 401)
    const unauthorized = connect(newSlot())
    await once(unauthorized, 'connect_error')
    const watching = connect(org.slot)
    await once(watching, 'connect')
    const studentSocket = connect(student.slot)
    await once(studentSocket, 'connect')
    const refresh = once(watching, 'refresh')
    await query(student.slot, 'action', {
      action: 'profile',
      revision: 1,
      details: { ...details, name: 'New name' },
    })
    await refresh
    const organizerView = await query(org.slot, 'state', undefined, clubHeaders)
    assert.equal(organizerView.actor.role, 'Organizer')
    assert.equal(organizerView.accounts[0].name, 'New name')
    assert.equal(organizerView.accounts[0].phone, undefined)
    const before = jar()
    const disconnected = once(studentSocket, 'disconnect')
    assert.equal((await query(student.slot, 'logout', {})).status, 200)
    await disconnected
    assert.equal((await query(student.slot, 'state', undefined, { cookie: before })).status, 401)
    assert.ok(watching.connected)
    assert.equal((await query(org.slot, 'auth/login', student)).status, 200)
    assert.equal((await query(org.slot)).actor.id, student.id)
    assert.equal((await query(org.slot, 'state', undefined, { cookie: before })).status, 401)
    assert.equal((await query(admin.slot)).actor.id, admin.id)
    assert.equal((await query(faculty.slot)).actor.id, faculty.id)
  },
)

test(
  'matching organizer tabs get private draft updates and simultaneous writers cannot overwrite each other',
  { timeout: 30000 },
  async (t) => {
    const { db, query, signup, connect } = await setup(t)
    const organizer = await signup()
    db.run("UPDATE people SET role='Organizer',club='Robotics' WHERE id=?", organizer.id)
    const club = db.run("INSERT INTO clubs(name) VALUES('Robotics')")
    db.run("INSERT INTO club_members VALUES(?,?,'Organizer')", club, organizer.id)
    const second = newSlot()
    assert.equal((await query(second, 'auth/login', organizer)).status, 200)
    const student = await signup()
    const listener = connect(second)
    const outsider = connect(student.slot)
    await Promise.all([once(listener, 'connect'), once(outsider, 'connect')])
    let exposed = false
    outsider.on('draftSaved', () => {
      exposed = true
    })
    const draftId = 'new-' + crypto.randomUUID()
    const save = {
      action: 'autosave',
      draftId,
      draftVersion: 0,
      changeId: crypto.randomUUID(),
      customSlug: false,
      form: {
        id: 0,
        revision: 1,
        title: 'Robotics',
        art: 'build',
        day: '',
        venue: '',
        site: { slug: 'robotics' },
        description: 'Private details',
      },
    }
    const received = once(listener, 'draftSaved')
    assert.equal((await query(organizer.slot, 'action', save)).status, 200)
    const [notice] = await received
    assert.equal(notice.title, 'Robotics')
    assert.equal(notice.form, undefined)
    assert.equal((await query(student.slot, 'drafts/' + draftId)).status, 403)
    assert.equal((await query(second, 'drafts/' + draftId)).form.description, 'Private details')
    const edits = await Promise.all(
      [organizer.slot, second].map((slot, i) =>
        query(slot, 'action', {
          ...save,
          changeId: crypto.randomUUID(),
          draftVersion: 1,
          form: { ...save.form, title: 'Version ' + i },
        }),
      ),
    )
    assert.deepEqual(edits.map((x) => x.status).sort(), [200, 409])
    const winner = edits.find((x) => x.status === 200)
    assert.equal((await query(second, 'drafts/' + draftId)).form.title, winner.title)
    const copy = 'new-' + crypto.randomUUID()
    const alternate = winner.title === 'Version 0' ? 'Version 1' : 'Version 0'
    assert.equal(
      (
        await query(second, 'action', {
          ...save,
          draftId: copy,
          changeId: crypto.randomUUID(),
          form: { ...save.form, title: alternate },
        })
      ).status,
      200,
    )
    assert.deepEqual((await query(second)).drafts.map((x) => x.title).sort(), [
      'Version 0',
      'Version 1',
    ])
    const discarded = await query(second, 'action', {
      action: 'discardDraft',
      draftId,
      draftVersion: 2,
    })
    assert.deepEqual(
      discarded.state.drafts.map((x) => x.id),
      [copy],
    )
    assert.equal((await query(organizer.slot, 'action', save)).status, 409)
    assert.equal(exposed, false)
  },
)

test('signup rejects any requested role and judge role is removed', async (t) => {
  const { db, query, signup, mail } = await setup(t)
  const admin = await signup()
  db.run("UPDATE people SET role='Administrator' WHERE id=?", admin.id)
  const slot = newSlot(),
    email = slot + '@campus.example'
  const response = await query(slot, 'auth/code', { email, purpose: 'signup' })
  assert.equal(response.judging, undefined)
  const request = {
    email,
    details,
    code: mail.get(email),
    password: randomBytes(20).toString('hex'),
  }
  for (const requested of ['Student', 'Organizer', 'Instructor', 'Verifier', 'Judge', 'Administrator', 'Staff', 'Reviewer'])
    assert.equal((await query(slot, 'auth/signup', { ...request, requested })).status, 400, requested)
  assert.equal((await query(slot, 'auth/signup', { ...request, role: 'Administrator' })).status, 400)
  assert.equal((await query(slot, 'auth/signup', request)).status, 200)
  assert.equal((await query(slot)).actor.role, 'Student')
  const grant = {
    action: 'access',
    role: 'Judge',
    person: (await query(slot)).actor.id,
    revision: 1,
  }
  assert.equal((await query(admin.slot, 'action', grant)).status, 400)
})

test('retired roles cannot be granted by an administrator', async (t) => {
  const { db, query, signup } = await setup(t)
  const admin = await signup()
  db.run("UPDATE people SET role='Administrator' WHERE id=?", admin.id)
  const student = await signup()
  for (const role of ['Staff', 'Reviewer']) {
    const grant = { action: 'access', person: student.id, role, revision: 1 }
    assert.equal((await query(admin.slot, 'action', grant)).status, 400)
  }
  assert.equal((await query(student.slot)).actor.role, 'Student')
})

test(
  'verified student search and private invitation lifecycle across live sessions',
  { timeout: 15000 },
  async (t) => {
    const { query, signup, connect, db } = await setup(t, true)
    const captain = await signup('Lee Captain')
    const student = await signup('Lee Candidate')
    const other = await signup('Lee Candidate')
    const send = (person, action, data) =>
      query(person.slot, 'action', { event: 1, action, ...data })
    const created = await send(captain, 'join', {
      mode: 'new',
      name: 'Private team',
      public: false,
    })
    assert.equal(created.status, 200, created.error)
    const team = created.state.teams.find((t) => t.mine).id
    assert.deepEqual(created.state.accounts, [])
    const search = (who, q) =>
      query(who.slot, 'teams/' + team + '/candidates?q=' + encodeURIComponent(q))
    assert.equal((await search(student, 'Lee')).status, 403)
    assert.equal((await search(captain, 'Anika'))[0], undefined)
    assert.equal((await send(captain, 'invite', { team, student: 'anika' })).status, 409)
    const hits = await search(captain, 'CAND')
    assert.equal(hits.status, 200, hits.error)
    assert.deepEqual(new Set([hits[0].id, hits[1].id]), new Set([student.id, other.id]))
    assert.deepEqual(Object.keys(hits[0]).sort(), ['id', 'name'])
    const byId = await search(captain, student.id.slice(-8).toUpperCase())
    assert.equal(byId[0].id, student.id)
    assert.equal(byId[1], undefined)
    const socket = connect(student.slot)
    await once(socket, 'connect')
    const refresh = once(socket, 'refresh')
    const invite = () => send(captain, 'invite', { team, student: student.id })
    const sent = await invite()
    assert.equal(sent.status, 200, sent.error)
    assert.equal(sent.state.invites[0].student, student.id)
    assert.deepEqual(
      sent.state.teams.find((t) => t.id === team).memberList.map((p) => p.id),
      [captain.id],
    )
    assert.ok(sent.state.teams.filter((t) => !t.mine).every((t) => !t.memberList))
    await refresh
    const incoming = await query(student.slot)
    assert.equal(incoming.invites[0].captainName, 'Lee Captain')
    assert.ok(incoming.notices[0].message.includes('Private team'))
    assert.equal(
      incoming.teams.some((t) => t.id === team),
      false,
    )
    assert.deepEqual((await query(other.slot)).invites, [])
    assert.equal((await search(captain, 'Lee'))[1], undefined)
    assert.equal((await invite()).status, 409)
    const first = { team, requestId: incoming.invites[0].requestId }
    assert.equal((await send(other, 'decline', first)).status, 409)
    assert.equal((await send(student, 'cancelInvite', first)).status, 409)
    assert.equal((await send(student, 'decline', first)).status, 200)
    assert.match((await query(captain.slot)).notices[0].message, /declined/)
    const second = { team, requestId: (await invite()).state.invites[0].requestId }
    assert.equal((await send(captain, 'cancelInvite', second)).status, 200)
    assert.deepEqual((await query(student.slot)).invites, [])
    const third = { team, requestId: (await invite()).state.invites[0].requestId }
    assert.equal((await send(student, 'join', { mode: 'invite', ...second })).status, 400)
    const race = await Promise.all([
      send(student, 'join', { mode: 'invite', ...third }),
      send(student, 'join', { mode: 'invite', ...third }),
    ])
    assert.deepEqual(race.map((r) => r.status).sort(), [200, 409])
    const state = await query(captain.slot)
    assert.deepEqual(state.invites, [])
    assert.equal(state.teams.find((t) => t.id === team).size, 2)
    assert.deepEqual(state.teams.find((t) => t.id === team).memberList, [
      { id: captain.id, name: 'Lee Captain' },
      { id: student.id, name: 'Lee Candidate' },
    ])
    assert.match(state.notices[0].message, /joined/)
    assert.equal(
      db.one('SELECT count(*) n FROM roster WHERE student=? AND team=?', student.id, team).n,
      1,
    )
  },
)

test('role changes guard active records, notify team captains and survive legacy expired resolves', async (t) => {
  const { db, query, signup } = await setup(t, true)
  const admin = await signup('Campus Admin')
  db.run("UPDATE people SET role='Administrator' WHERE id=?", admin.id)
  const captain = await signup('Team Captain')
  const invited = await signup('Invited Lecturer')
  const solo = await signup('Active Student')
  const org = await signup('Club Owner')
  db.run("UPDATE people SET role='Organizer',club='Astronomy Club' WHERE id=?", org.id)
  db.run("UPDATE events SET owner=? WHERE id=1", org.id)
  const faculty = await signup('Course Faculty')
  db.run("UPDATE people SET role='Instructor' WHERE id=?", faculty.id)
  db.run('UPDATE meetings SET instructor=? WHERE id=1', faculty.id)

  const changeRole = (person, role, club = '') =>
    query(admin.slot, 'action', { action: 'access', person, revision: 1, role, club })

  // Creator attribution has no effect on access. Teaching assignments still constrain campus roles.
  assert.equal((await changeRole(org.id, 'Student')).status, 200)
  assert.equal(db.one('SELECT owner FROM events WHERE id=1').owner, org.id)
  assert.equal((await query(org.slot, 'auth/login', org)).status, 200)
  assert.equal((await changeRole(faculty.id, 'Student')).status, 409)
  assert.equal(db.one('SELECT role FROM people WHERE id=?', org.id).role, 'Student')
  assert.equal(db.one('SELECT role FROM people WHERE id=?', faculty.id).role, 'Instructor')

  // Student with live registration cannot change role.
  assert.equal((await query(solo.slot, 'action', { action: 'join', event: 6, mode: 'solo' })).status, 200)
  assert.equal((await changeRole(solo.id, 'Instructor')).status, 409)

  // Student with pending invite can be promoted; invite is removed and captain notified.
  const created = await query(captain.slot, 'action', {
    action: 'join',
    event: 1,
    mode: 'new',
    name: 'Role Guard Team',
    public: false,
  })
  assert.equal(created.status, 200)
  const team = created.state.teams.find((x) => x.mine).id
  assert.equal(
    (await query(captain.slot, 'action', { action: 'invite', event: 1, team, student: invited.id }))
      .status,
    200,
  )
  assert.equal((await changeRole(invited.id, 'Instructor')).status, 200)
  assert.equal(db.one('SELECT count(*) n FROM invites WHERE student=?', invited.id).n, 0)
  assert.match((await query(captain.slot)).notices[0].message, /no longer available/)

  // Legacy non-Student with an expired Resolve place must not brick unrelated mutations.
  db.run("UPDATE people SET role='Organizer',club='Photography Club' WHERE id=?", solo.id)
  db.run(
    "UPDATE places SET status='Resolve',expires='2027-01-08T16:30' WHERE registration=(SELECT id FROM roster WHERE student=? AND event=6)",
    solo.id,
  )
  assert.equal((await query(org.slot, 'action', { action: 'advance', now: '2027-01-08T16:40' })).status, 403)
  assert.equal((await query(admin.slot, 'action', { action: 'advance', now: '2027-01-08T16:40' })).status, 200)
  assert.equal(db.one('SELECT count(*) n FROM roster WHERE student=? AND event=6', solo.id).n, 0)
})

test('signup requires a valid email code and core profile while allowing optional student fields', async (t) => {
  const { query, mail } = await setup(t)
  const slot = newSlot(),
    email = slot + '@campus.example'
  await query(slot, 'auth/code', { email, purpose: 'signup' })
  const body = {
    email,
    password: randomBytes(20).toString('hex'),
    details,
    code: mail.get(email),
  }
  const register = (override) => query(slot, 'auth/signup', { ...body, ...override })
  assert.equal(
    (await register({ code: body.code === '12345678' ? '12345679' : '12345678' })).status,
    400,
  )
  for (const key of ['name', 'phone', 'institution', 'branch'])
    assert.equal((await register({ details: { ...details, [key]: '' } })).status, 400, key)
  assert.equal((await register({ details: { ...details, studyYear: '99' } })).status, 400)
  assert.equal((await register({ details: { ...details, graduationYear: '1999' } })).status, 400)
  const withoutStudentFields = {
    ...details,
    programme: '',
    rollNumber: '',
    studyYear: '',
    graduationYear: '',
  }
  assert.equal((await register({ details: withoutStudentFields })).status, 200)
  const { actor, profile } = await query(slot)
  assert.equal(actor.role, 'Student')
  assert.ok(profile.verifiedAt)
  for (const key of Object.keys(withoutStudentFields))
    assert.equal(profile[key], withoutStudentFields[key])
})
