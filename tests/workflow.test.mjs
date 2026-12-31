import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore } from '../server/database.mjs'
import { mutate } from '../server/actions.mjs'
import { snapshot } from '../server/read.mjs'

function scenario(t) {
  const db = openStore()
  t.after(() => db.db.close())
  const user = (id) => db.one('SELECT * FROM people WHERE id=?', id)
  return {
    db,
    doAs: (id, action, body = {}) =>
      db.write(() => mutate(db, user(id), { event: 1, ...body, action })),
    see: (id) => snapshot(db, user(id)),
  }
}
const open = { mode: 'open', team: 1 }
const note = 'I am responsible for the telescope station.'
const result = { outcome: 'Make-up session', explanation: 'Join section B on Tuesday.' }
test('separate decisions per session, course authority, external acknowledgment and corrections', (t) => {
  const { see, doAs } = scenario(t)
  doAs('anika', 'join', open)
  assert.equal(see('anika').roster[0].ready, true)
  assert.deepEqual(
    see('anika').roster[0].conflicts.map((c) => [c.kind, c.overlapStart, c.overlapEnd]),
    [
      ['Lab', '16:00', '17:00'],
      ['Quiz', '17:15', '17:45'],
    ],
  )
  assert.equal(doAs('anika', 'submit', { note }).count, 2)
  assert.equal(see('faculty').requests.length, 0)
  assert.throws(() => doAs('anika', 'submit', { note }), /No new eligible/)
  const cases = see('office').requests
  const request = cases.find((q) => q.kind === 'Lab').id
  const quiz = cases.find((q) => q.kind === 'Quiz').id
  assert.throws(() => doAs('club', 'decide', { request, status: 'Approved' }), /unavailable/)
  assert.throws(
    () =>
      doAs('office', 'decide', {
        request,
        status: 'Partial',
        reason: 'Invalid',
        start: '15:50',
        end: '16:30',
      }),
    /shorter/,
  )
  doAs('office', 'decide', {
    request,
    status: 'Partial',
    reason: 'Attend first portion',
    start: '16:30',
    end: '17:00',
  })
  assert.throws(() => doAs('office', 'decide', { request, status: 'Approved' }), /already/)
  doAs('office', 'decide', { request: quiz, status: 'Rejected', reason: 'Quiz must be taken' })
  assert.equal(see('faculty').requests.length, 1)
  assert.equal(see('faculty').requests[0].allowedStart, '16:30')
  assert.throws(() => doAs('faculty', 'result', { request, ...result }), /participation/)
  const registration = see('anika').roster[0].id
  assert.throws(() => doAs('club', 'verify', { registration, status: 'Present' }), /End the event/)
  doAs('club', 'close')
  doAs('club', 'verify', { registration, status: 'Present' })
  assert.throws(() => doAs('faculty', 'result', { request: quiz, ...result }), /unavailable/)
  assert.throws(() => doAs('club', 'result', { request, ...result }), /unavailable/)
  doAs('faculty', 'result', { request, ...result })
  assert.throws(() => doAs('club', 'verify', { registration, status: 'Absent' }), /already/)
  doAs('faculty', 'record', { request })
  assert.throws(() => doAs('dev', 'correct', { request, note }), /unavailable/)
  doAs('anika', 'correct', { request, note: 'Tuesday conflicts with lecture' })
  doAs('faculty', 'result', { request, ...result, explanation: 'Join section C on Friday.' })
  const lab = see('anika').requests.find((q) => q.id === request)
  assert.equal(lab.explanation, 'Join section C on Friday.')
  assert.equal(lab.recorded, 0)
  assert.equal(lab.correction, null)
  assert.ok(lab.log.some((h) => h.detail.includes('Tuesday conflicts')))
  assert.equal(see('club').requests.length, 0)
  assert.equal(see('music').teams.find((t) => t.id === 1).members, null)
  assert.equal(
    see('office').requests.some((q) => q.outcome),
    false,
  )
  assert.ok(!JSON.stringify(see('office').requests).includes('Tuesday conflicts'))
  assert.equal(see('club').roster.flatMap((r) => r.conflicts).length, 0)
})
test('only consenting people with a real conflict are included in bulk', (t) => {
  const { see, doAs } = scenario(t)
  doAs('anika', 'join', open)
  assert.equal(doAs('club', 'bulk', { note }).count, 1)
  assert.equal(see('anika').requests.length, 0)
  doAs('anika', 'delegate', { enabled: true })
  assert.equal(doAs('club', 'bulk', { note }).count, 2)
  assert.throws(() => doAs('club', 'bulk', { note }), /No new/)
  assert.equal(see('office').requests.length, 3)
  assert.throws(() => doAs('club', 'close'), /outstanding/)
  const request = see('isha').requests[0].id
  doAs('office', 'decide', { request, status: 'Changes', reason: 'Specify setup duties.' })
  doAs('isha', 'submit', { note: 'Setting up the projector.' })
  assert.equal(see('isha').requests[0].status, 'Pending')
  assert.ok(see('isha').requests[0].log.some((l) => l.detail.includes('setup duties')))
})
test('touching time boundaries are excluded and duty hours can differ from event hours', (t) => {
  const { see, doAs } = scenario(t)
  doAs('anika', 'join', { event: 3, mode: 'open', team: 3 })
  assert.equal(see('anika').roster[0].conflicts.length, 0)
  doAs('club', 'duty', { student: 'anika', duty: 'Performer', start: '17:00', end: '17:15' })
  assert.throws(() => doAs('anika', 'submit', { note }), /No new/)
  doAs('club', 'duty', { student: 'anika', duty: 'Performer', start: '17:00', end: '17:16' })
  assert.equal(doAs('anika', 'submit', { note }).count, 1)
  assert.equal(see('anika').requests[0].kind, 'Quiz')
  assert.throws(
    () =>
      doAs('club', 'duty', { student: 'anika', duty: 'Organizer', start: '14:00', end: '17:00' }),
    /already/,
  )
})
test('private team, invitation isolation, cap, membership transfer and minimum size', (t) => {
  const { see, doAs } = scenario(t)
  doAs('anika', 'join', { mode: 'new', event: 3, name: 'Hidden', public: false })
  const team = see('anika').teams.find((t) => t.name === 'Hidden')
  assert.equal(see('anika').roster[0].ready, false)
  assert.ok(!see('lia').teams.some((t) => t.id === team.id))
  assert.throws(
    () => doAs('lia', 'join', { event: 3, mode: 'open', team: team.id }),
    /valid invite/,
  )
  assert.throws(
    () => doAs('lia', 'join', { event: 1, mode: 'code', code: team.code }),
    /valid invite/,
  )
  for (const student of ['lia', 'isha'])
    doAs(student, 'join', { event: 3, mode: 'code', code: team.code })
  assert.throws(() => doAs('arjun', 'join', { event: 3, mode: 'code', code: team.code }), /full/)
  assert.throws(() => doAs('lia', 'join', { event: 3, mode: 'code', code: team.code }), /already/)
  doAs('anika', 'leave', { event: 3 })
  assert.equal(see('lia').teams.find((t) => t.id === team.id).captain, 'lia')
  assert.equal(see('lia').roster[0].ready, true)
})
test('unapproved proposals cannot accept registrations, revisions must be reviewed', (t) => {
  const { see, doAs } = scenario(t)
  const proposal = { ...see('club').events.find((e) => e.id === 6), title: 'Workshop', capacity: 1 }
  const { event } = doAs('club', 'create', proposal)
  assert.ok(!see('anika').events.some((e) => e.id === event))
  assert.throws(() => doAs('anika', 'join', { mode: 'solo', event }), /not accepting/)
  doAs('office', 'publish', { event, status: 'Changes', reason: 'Update venue' })
  doAs('club', 'revise', { ...proposal, event, venue: 'Lab 2' })
  doAs('office', 'publish', { event, status: 'Live' })
  assert.equal(see('anika').events.find((e) => e.id === event).venue, 'Lab 2')
  doAs('anika', 'join', { event, mode: 'solo' })
  assert.throws(() => doAs('lia', 'join', { event, mode: 'solo' }), /filled/)
  doAs('anika', 'leave', { event })
  doAs('lia', 'join', { event, mode: 'solo' })
  assert.equal(see('lia').events.find((e) => e.id === event).taken, 1)
})
test('no-show cannot get credit, and members cannot leave to invalidate a pending request', (t) => {
  const { see, doAs } = scenario(t)
  doAs('anika', 'join', open)
  doAs('anika', 'submit', { note })
  assert.throws(() => doAs('dev', 'leave'), /invalidate/)
  const [lab, quiz] = see('office').requests
  for (const q of [lab, quiz]) doAs('office', 'decide', { request: q.id, status: 'Approved' })
  doAs('club', 'close')
  doAs('club', 'verify', { registration: lab.registration, status: 'Absent' })
  assert.throws(() => doAs('faculty', 'result', { request: lab.id, ...result }), /participation/)
  doAs('faculty', 'result', {
    request: lab.id,
    outcome: 'No adjustment',
    explanation: 'Did not participate.',
  })
  assert.equal(see('anika').requests[0].outcome, 'No adjustment')
})
test('announcements go to the roster and are acknowledged by their owner only', (t) => {
  const { see, doAs } = scenario(t)
  const message = 'Meet at the south gate'
  doAs('club', 'announce', { message })
  const notice = see('dev').notices[0]
  assert.equal(notice.message, message)
  assert.ok(!see('anika').notices.some((n) => n.message === message))
  doAs('anika', 'read', { id: notice.id })
  assert.equal(see('dev').notices[0].seen, 0)
  doAs('dev', 'read', { id: notice.id })
  assert.equal(see('dev').notices[0].seen, 1)
})
