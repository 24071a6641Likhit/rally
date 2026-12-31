import test from 'node:test'
import assert from 'node:assert/strict'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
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
test('QR image round trip preserves the personal session credential', (t) => {
  const { scan, doAs } = arrival(t)
  const payload = scan.place + ':' + scan.code
  const matrix = QRCode.create(payload).modules
  const width = (matrix.size + 4) * 6
  const rgba = new Uint8ClampedArray(width * width * 4).fill(255)
  for (let y = 12; y < width - 12; y++)
    for (let x = 12; x < width - 12; x++) {
      if (!matrix.get(Math.floor(y / 6) - 2, Math.floor(x / 6) - 2)) continue
      rgba.set([21, 19, 47], (y * width + x) * 4)
    }
  const result = jsQR(rgba, width, width)
  assert.equal(result.data, payload)
  const [place, code] = result.data.split(':')
  doAs('gate', 'scan', { ...scan, place: Number(place), code })
})
test('only the organizer can use a supervised fallback with a reason', (t) => {
  const { scan, doAs, see } = arrival(t)
  const entry = { ...scan, code: '', method: 'Staffed desk', reason: 'Phone battery flat' }
  assert.throws(() => doAs('gate', 'scan', entry), /supervisor/)
  assert.throws(() => doAs('club', 'scan', { ...entry, reason: '' }), /reason/)
  doAs('club', 'scan', entry)
  assert.equal(see('anika').roster[0].places[0].scan.method, 'Staffed desk')
})
test('team participants cannot shorten a mandatory session to evade a clash', (t) => {
  const { doAs } = arrival(t)
  assert.throws(
    () =>
      doAs('club', 'duty', { student: 'anika', duty: 'Participant', start: '16:00', end: '17:30' }),
    /full session/,
  )
  assert.throws(() => doAs('anika', 'join', { event: 2, mode: 'solo' }), /Schedule conflict/)
})
for (const decision of ['decline', 'expire'])
  test('rescheduled place releases its seat on ' + decision, (t) => {
    const { doAs, see } = arrival(t)
    doAs('anika', 'join', { event: 6, mode: 'solo' })
    const expires = '2027-01-08T17:00'
    doAs('club', 'move', {
      event: 6,
      round: 6,
      begins: '2027-01-08T17:30',
      ends: '2027-01-08T19:00',
      expires,
    })
    const p = see('anika').roster.find((r) => r.event === 6).places[0]
    assert.equal(p.status, 'Resolve')
    if (decision === 'decline') doAs('anika', 'choose', { event: 6, place: p.id, accept: false })
    else doAs('office', 'advance', { now: expires })
    assert.equal(see('anika').events.find((e) => e.id === 6).taken, 0)
    assert.equal(see('anika').roster.length, 1)
  })
function arrival(t) {
  const a = scenario(t)
  a.doAs('anika', 'join', open)
  const p = a.see('anika').roster[0].places[0]
  const scan = { place: p.id, code: p.code, confirmed: true, method: 'QR' }
  return { ...a, scan }
}
test('only valid individual arrival triggers read-only scoped records and replay is harmless', (t) => {
  const { see, doAs, scan } = arrival(t)
  assert.equal(see('faculty').classes[1].students.length, 1)
  assert.equal(see('math').classes[0].students.length, 0)
  assert.throws(() => doAs('anika', 'scan', scan), /unavailable/)
  assert.throws(() => doAs('gate', 'scan', { ...scan, code: 'invalid' }), /Invalid/)
  assert.throws(() => doAs('gate', 'scan', { ...scan, confirmed: false }), /Confirm/)
  doAs('gate', 'scan', scan)
  assert.match(doAs('gate', 'scan', scan).message, /Already/)
  const classes = see('faculty').classes
  assert.equal(classes[0].students.length, 0)
  assert.equal(classes[1].students.length, 2)
  const src = classes[1].students[0].sources[0]
  assert.equal(src.begins, '2027-01-08T16:20')
  assert.equal(src.full, false)
  assert.ok(see('math').classes[0].students[0].sources[0].full)
  assert.equal(see('gate').classes.length, 0)
  assert.throws(() => doAs('faculty', 'result', { outcome: 'Granted' }), /Unknown/)
  assert.equal(see('club').roster[0].places[0].code, undefined)
})
test('end early corrects partial overlap and removes future matches, revocation retains correction', (t) => {
  const { doAs, see, scan } = arrival(t)
  doAs('gate', 'scan', scan)
  doAs('office', 'advance', { now: '2027-01-08T16:35' })
  doAs('club', 'end', { round: 1 })
  assert.equal(see('faculty').classes[1].students[0].sources[0].ends, '2027-01-08T16:35')
  assert.equal(see('math').classes[0].removed.length, 1)
  doAs('club', 'revoke', { scan: 2, reason: 'Incorrect campus ID' })
  assert.equal(see('faculty').classes[1].students.length, 1)
  assert.ok(see('anika').roster[0].places[0].scan.revoked)
})
test('live conflict blocks without taking a seat, touching boundaries and asynchronous windows allowed', (t) => {
  const { db, doAs } = arrival(t)
  const join = () => doAs('anika', 'join', { event: 2, mode: 'solo' })
  assert.throws(join, /Schedule conflict/)
  assert.equal(db.one('SELECT count(*) n FROM roster WHERE event=2').n, 0)
  db.run("UPDATE rounds SET mode='Live online' WHERE id=2")
  assert.throws(join, /Schedule conflict/)
  db.run("UPDATE rounds SET mode='Asynchronous' WHERE id=2")
  join()
  doAs('anika', 'leave', { event: 2 })
  db.run("UPDATE rounds SET begins='2027-01-08T20:30',mode='In person' WHERE id=2")
  join()
})
test('explicit invite cannot bypass a conflict and private details stay with student', (t) => {
  const { doAs, see } = scenario(t)
  doAs('anika', 'join', { event: 2, mode: 'solo' })
  doAs('dev', 'invite', { team: 1, student: 'anika' })
  assert.throws(() => doAs('anika', 'join', { team: 1, mode: 'invite' }), /Schedule conflict/)
  assert.equal(see('dev').invites[0].hits, undefined)
  doAs('anika', 'leave', { event: 2 })
  doAs('anika', 'join', { team: 1, mode: 'invite' })
  assert.equal(see('anika').invites.length, 0)
})
test('conditional final protects existing commitment until explicit atomic switch', (t) => {
  const { doAs, see } = arrival(t)
  doAs('anika', 'join', { event: 3, mode: 'open', team: 3 })
  doAs('club', 'shortlist', {
    round: 8,
    registrations: [see('anika').roster[0].id],
    expires: '2027-01-09T09:00',
  })
  const offer = see('anika').roster[0].places[1]
  assert.equal(offer.status, 'Offered')
  assert.throws(
    () => doAs('anika', 'choose', { place: offer.id, accept: true }),
    /Schedule changed/,
  )
  assert.equal(see('anika').roster.length, 2)
  doAs('anika', 'choose', { place: offer.id, accept: true, release: [offer.hits[0].id] })
  assert.equal(see('anika').roster.length, 1)
  assert.equal(see('anika').roster[0].places[1].status, 'Confirmed')
})
test('moving a session into and out of a clash reconciles the affected place', (t) => {
  const { doAs, see } = scenario(t)
  doAs('anika', 'join', open)
  doAs('anika', 'join', { event: 6, mode: 'solo' })
  const move = (day) =>
    doAs('club', 'move', {
      event: 6,
      round: 6,
      begins: day + 'T17:30',
      ends: day + 'T19:00',
      expires: '2027-01-08T17:00',
    })
  move('2027-01-08')
  assert.equal(see('anika').roster.find((r) => r.event === 6).places[0].status, 'Resolve')
  move('2027-01-11')
  assert.equal(see('anika').roster.find((r) => r.event === 6).places[0].status, 'Confirmed')
})
test('changed teaching assignments, cancelled classes, and cancelled events recalculate evidence', (t) => {
  const { doAs, see, scan } = arrival(t)
  doAs('gate', 'scan', scan)
  const edit = {
    meeting: 2,
    instructor: 'math',
    day: '2027-01-08',
    start: '15:00',
    end: '17:00',
    cancelled: false,
  }
  doAs('office', 'meeting', edit)
  assert.ok(!see('faculty').classes.some((c) => c.id === 2))
  assert.equal(see('math').classes[0].students.length, 2)
  doAs('office', 'meeting', { ...edit, cancelled: true })
  assert.equal(see('math').classes[0].students.length, 0)
  doAs('club', 'cancel', { reason: 'Rain' })
  assert.equal(see('math').classes[1].students.length, 0)
  assert.throws(() => doAs('gate', 'scan', scan), /not accepting/)
})
test('overnight session carries original arrival into next date', (t) => {
  const { doAs, see } = scenario(t)
  const { event } = doAs('club', 'create', {
    ...see('club').events[0],
    site: { ...see('club').events[0].site, slug: 'night' },
    minimum: 1,
    maximum: 1,
    title: 'Night',
    day: '2027-01-08',
    start: '16:00',
    endDay: '2027-01-09',
    end: '11:20',
    deadline: '2027-01-08T17:00',
  })
  doAs('office', 'publish', { event, status: 'Live' })
  doAs('anika', 'join', { event, mode: 'solo' })
  const p = see('anika').roster[0].places[0]
  doAs('gate', 'scan', { event, place: p.id, code: p.code, method: 'QR', confirmed: true })
  const source = see('faculty').classes.at(-1).students[0].sources[0]
  assert.equal(source.arrival, '2027-01-08T16:20')
  assert.equal(source.ends, '2027-01-09T11:20')
})

function competition(t) {
  const a = scenario(t)
  const base = a.see('club').events.find((e) => e.id === 1)
  const proposal = {
    ...base,
    title: 'Launch day',
    minimum: 1,
    maximum: 1,
    day: '2027-01-08',
    endDay: '2027-01-08',
    start: '16:00',
    end: '19:00',
    deadline: '2027-01-08T17:00',
    site: {
      ...base.site,
      slug: 'launch-day',
      visibility: 'Invite only',
      audience: ['anika'],
      questions: [{ name: 'Why?', kind: 'Text', options: '', required: true }],
      review: true,
      submissions: true,
      submitBy: '2027-01-08T18:00',
      judges: ['judge'],
      leaderboard: true,
      gallery: true,
      requireRepo: true,
    },
  }
  const { event } = a.doAs('club', 'create', proposal)
  const view = (id) => a.see(id).events.find((e) => e.id === event)
  return { ...a, proposal, event, view }
}
test('drafts and restricted events stay isolated and slug collisions fail atomically', (t) => {
  const { doAs, see, event, proposal, view } = competition(t)
  assert.equal(view('anika'), undefined)
  assert.throws(() => doAs('music', 'create', proposal), /URL is taken/)
  assert.throws(() =>
    doAs('club', 'create', { ...proposal, site: { ...proposal.site, slug: 'invalid/link' } }),
  )
  const draft = doAs('club', 'draft', {
    ...proposal,
    event: undefined,
    draft: true,
    description: '',
    contact: '',
    site: { ...proposal.site, slug: 'second-draft' },
  })
  assert.ok(!see('office').events.some((e) => e.id === draft.event))
  assert.throws(() => doAs('music', 'revise', { ...proposal, event: draft.event }))
  doAs('office', 'publish', { event, status: 'Live' })
  assert.equal(view('dev'), undefined)
  assert.throws(() => doAs('dev', 'apply', { event, answers: ['no'] }))
  assert.deepEqual(view('anika').site.audience, [])
  assert.throws(() => doAs('anika', 'join', { event, mode: 'solo' }), /application/)
  assert.throws(() => doAs('anika', 'apply', { event, answers: [''] }), /Required/)
  doAs('anika', 'apply', { event, answers: ['A private answer'] })
  assert.throws(() => doAs('music', 'decide', { event, student: 'anika', approve: true }))
  assert.equal(view('club').applications[0].answers[0], 'A private answer')
  assert.equal(view('anika').applications.length, 0)
  doAs('club', 'decide', { event, student: 'anika', approve: true })
  doAs('anika', 'join', { event, mode: 'solo' })
  assert.equal(view('anika').participants, 1)
  assert.throws(() => doAs('club', 'revise', { ...proposal, event, capacity: 0 }))
})
test('only assigned judges can score and published summaries exclude files, links and feedback', (t) => {
  const { doAs, event, view } = competition(t)
  doAs('office', 'publish', { event, status: 'Live' })
  doAs('anika', 'apply', { event, answers: ['yes'] })
  doAs('club', 'decide', { event, student: 'anika', approve: true })
  doAs('anika', 'join', { event, mode: 'solo' })
  const round = view('anika').rounds[0].id
  const payload = {
    event,
    round,
    title: 'Field notes',
    summary: 'A project',
    repo: 'https://example.org/private',
    video: '',
    file: '',
  }
  assert.throws(() => doAs('anika', 'submit', { ...payload, repo: 'javascript:alert(1)' }))
  doAs('anika', 'submit', payload)
  assert.equal(view('judge2'), undefined)
  const project = view('judge').projects[0].id
  const marks = { event, project, marks: [90, 80], feedback: 'private review' }
  assert.throws(() => doAs('judge2', 'grade', marks))
  doAs('judge', 'grade', marks)
  assert.equal(view('club').projects[0].score, 86)
  assert.equal(view('anika').projects[0].score, undefined)
  assert.equal(view('anika').results.length, 0)
  doAs('club', 'curate', { event, project, approve: true })
  assert.throws(() => doAs('club', 'release', { event }))
  doAs('office', 'advance', { now: '2027-01-08T18:00' })
  doAs('club', 'release', { event })
  assert.deepEqual(view('anika').results, [{ title: 'Field notes', score: 86, round }])
  assert.deepEqual(view('anika').gallery, [{ title: 'Field notes', summary: 'A project', round }])
  assert.throws(() => doAs('judge', 'grade', marks))
})

test('scheduled updates respect the clock and staff messages stay private', (t) => {
  const { doAs, see } = arrival(t)
  const due = '2027-01-08T16:40'
  doAs('club', 'announce', { title: 'Weather', message: 'Rain plan', due, audience: 'Public' })
  doAs('club', 'announce', { message: 'Gate briefing', audience: 'Staff' })
  assert.ok(see('isha').notices.some((n) => n.message === 'Gate briefing'))
  assert.ok(!see('anika').notices.some((n) => n.message === 'Gate briefing'))
  const posts = () => see('arjun').events.find((e) => e.id === 1).posts
  assert.equal(posts().length, 0)
  assert.equal(see('club').events[0].scheduled.length, 1)
  doAs('office', 'advance', { now: due })
  assert.equal(posts().length, 1)
  assert.equal(posts()[0].message, 'Weather · Rain plan')
  assert.equal(see('club').events[0].scheduled.length, 0)
})
test('published changes keep links stable and verified arrival certificates respond to revocation', (t) => {
  const { doAs, see, scan } = arrival(t)
  const e = see('club').events[0]
  const change = {
    ...e,
    deadline: '2027-01-08T19:00',
    endDay: e.day,
    site: {
      ...e.site,
      certificates: 'Verified arrival',
      resourceGuide:
        '## Get set up\n\n- **Install the tools.** Follow the [setup guide](https://example.org/setup).',
    },
  }
  assert.throws(
    () => doAs('club', 'revise', { ...change, site: { ...change.site, slug: 'renamed' } }),
    /permanent/,
  )
  doAs('club', 'revise', change)
  assert.throws(() => doAs('club', 'revise', change), /changed/)
  assert.equal(see('anika').events[0].deadline, change.deadline)
  assert.equal(see('anika').events[0].site.resourceGuide, change.site.resourceGuide)
  doAs('gate', 'scan', scan)
  assert.equal(see('anika').events[0].certificate, undefined)
  doAs('office', 'advance', { now: '2027-01-08T16:35' })
  doAs('club', 'end', { round: 1 })
  assert.match(see('anika').events[0].certificate, /^[a-f0-9]{24}$/)
  doAs('club', 'revoke', { scan: 2, reason: 'Incorrect student' })
  assert.equal(see('anika').events[0].certificate, undefined)
})

test('delegated staff rights are isolated by event and by operation', (t) => {
  const { doAs, see } = arrival(t)
  const e = see('club').events[0]
  doAs('club', 'revise', {
    ...e,
    endDay: e.day,
    deadline: '2027-01-08T19:00',
    site: { ...e.site, staff: { teja: 'Coordinator', alex: 'Editor', mina: 'Mentor' } },
  })
  const revision = see('alex').events[0].revision
  assert.equal(see('teja').events.length, 1)
  assert.ok(see('teja').roster.length > 0)
  assert.equal(see('alex').roster.length, 0)
  assert.equal(see('mina').roster.length, 0)
  assert.deepEqual(see('anika').events[0].site.staff, {})
  doAs('alex', 'editContent', { description: 'New introduction', tagline: 'Hello', revision })
  assert.equal(see('anika').events[0].description, 'New introduction')
  doAs('mina', 'post', { message: 'Happy to help.' })
  doAs('teja', 'announce', { message: 'Check in at the desk.' })
  assert.throws(() => doAs('alex', 'announce', { message: 'Unauthorized' }))
  assert.throws(() => doAs('teja', 'announce', { event: 6, message: 'Wrong event' }))
  assert.throws(() => doAs('teja', 'cancel', { reason: 'Not authorized' }))
})
