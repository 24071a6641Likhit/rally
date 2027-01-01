import { candidates } from '../server/invitations.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import { openStore } from '../server/database.mjs'
import { mutate } from '../server/actions.mjs'
import { snapshot } from '../server/read.mjs'
import { install } from '../server/sites.mjs'
import { workspaceActor } from '../server/clubs.mjs'

function scenario(t, options) {
  const db = openStore(':memory:', options)
  db.run("INSERT INTO people(id,name,role) VALUES('admin','Campus Admin','Administrator')")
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
      revision: 1,
      begins: '2027-01-08T17:30',
      ends: '2027-01-08T19:00',
      expires,
    })
    const p = see('anika').roster.find((r) => r.event === 6).places[0]
    assert.equal(p.status, 'Resolve')
    if (decision === 'decline') doAs('anika', 'choose', { event: 6, place: p.id, accept: false })
    else doAs('admin', 'advance', { now: expires })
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
  const { db, doAs, see, scan } = arrival(t)
  doAs('gate', 'scan', scan)
  doAs('admin', 'advance', { now: '2027-01-08T16:35' })
  doAs('club', 'end', { round: 1 })
  assert.equal(see('faculty').classes[1].students[0].sources[0].ends, '2027-01-08T16:35')
  const quiz = see('math').classes[0]
  assert.deepEqual(quiz.students, [])
  assert.equal(quiz.removed, undefined)
  assert.equal(db.one('SELECT count(*) n FROM matches WHERE meeting=? AND active=0', quiz.id).n, 1)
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
  const { doAs, see, db } = scenario(t)
  db.run(
    "INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created) VALUES('anika','anika@campus.example','unused',1,'{}','Student',0)",
  )
  doAs('anika', 'join', { event: 2, mode: 'solo' })
  doAs('dev', 'invite', { team: 1, student: 'anika' })
  assert.throws(
    () =>
      doAs('anika', 'join', {
        team: 1,
        mode: 'invite',
        requestId: see('anika').invites[0].requestId,
      }),
    /Schedule conflict/,
  )
  assert.equal(see('dev').invites[0].hits, undefined)
  doAs('anika', 'leave', { event: 2 })
  doAs('anika', 'join', { team: 1, mode: 'invite', requestId: see('anika').invites[0].requestId })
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
  const move = (day, revision) =>
    doAs('club', 'move', {
      event: 6,
      round: 6,
      revision,
      begins: day + 'T17:30',
      ends: day + 'T19:00',
      expires: '2027-01-08T17:00',
    })
  move('2027-01-08', 1)
  assert.equal(see('anika').roster.find((r) => r.event === 6).places[0].status, 'Resolve')
  move('2027-01-11', 2)
  assert.equal(see('anika').roster.find((r) => r.event === 6).places[0].status, 'Confirmed')
})
test('changed teaching assignments, cancelled classes, and cancelled events recalculate evidence', (t) => {
  const { doAs, see, scan } = arrival(t)
  doAs('gate', 'scan', scan)
  const edit = {
    meeting: 2,
    revision: 1,
    instructor: 'math',
    day: '2027-01-08',
    start: '15:00',
    end: '17:00',
    cancelled: false,
  }
  assert.throws(() => doAs('faculty', 'meeting', edit), /unavailable/)
  assert.throws(() => doAs('club', 'meeting', edit), /unavailable/)
  assert.deepEqual(see('club').sessions, [])
  assert.ok(see('admin').sessions.some((classMeeting) => classMeeting.id === 2))
  doAs('admin', 'meeting', edit)
  assert.ok(!see('faculty').classes.some((c) => c.id === 2))
  assert.equal(see('math').classes[0].students.length, 2)
  assert.throws(() => doAs('admin', 'meeting', { ...edit, cancelled: true }), /class changed/)
  doAs('admin', 'meeting', { ...edit, revision: 2, cancelled: true })
  assert.equal(see('math').classes[0].students.length, 0)
  doAs('club', 'cancel', { reason: 'Rain' })
  assert.equal(see('math').classes[1].students.length, 0)
  assert.throws(() => doAs('gate', 'scan', scan), /not accepting/)
})
test('overnight session carries original arrival into next date', (t) => {
  const { db, doAs, see } = scenario(t)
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
  db.run("INSERT INTO event_assignments(event,person,role) VALUES(?,'gate','Verifier')", event)
  doAs('anika', 'join', { event, mode: 'solo' })
  const p = see('anika').roster[0].places[0]
  doAs('gate', 'scan', { event, place: p.id, code: p.code, method: 'QR', confirmed: true })
  const source = see('faculty').classes.at(-1).students[0].sources[0]
  assert.equal(source.arrival, '2027-01-08T16:20')
  assert.equal(source.ends, '2027-01-09T11:20')
})

function competition(t, draft = false) {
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
      gallery: true,
      requireRepo: true,
    },
  }
  const { event } = a.doAs('club', draft ? 'draft' : 'create', {
    ...proposal,
    event: undefined,
    draft,
  })
  const view = (id) => a.see(id).events.find((e) => e.id === event)
  return { ...a, proposal, event, view }
}
test('a competing organizer cannot shortlist the round or curate their team’s project', (t) => {
  const { db, doAs, event, view, proposal, see } = competition(t, true)
  const club = db.one('SELECT clubId FROM events WHERE id=?', event).clubId
  db.run("INSERT INTO club_members VALUES(?,'anika','Member')", club)
  db.run("INSERT INTO event_assignments VALUES(?,'anika','Organizer')", event)
  const organize = (action, body) => db.write(() => {
    const person = db.one("SELECT * FROM people WHERE id='anika'")
    return mutate(db, workspaceActor(db, person, club, true), { ...body, action, event })
  })
  doAs('club', 'revise', {
    ...proposal, event, revision: 1, minimum: 2, maximum: 2, site: { ...proposal.site, audience: ['anika', 'lia'] },
  })
  for (const student of ['anika', 'lia']) {
    doAs(student, 'apply', { event, answers: ['yes'] })
    doAs('club', 'decide', { event, student, approve: true })
  }
  doAs('anika', 'join', { event, mode: 'new', name: 'Shared entry', public: true })
  const team = see('anika').teams.find((item) => item.event === event).id
  doAs('lia', 'join', { event, mode: 'open', team })
  const round = view('anika').rounds[0].id
  doAs('lia', 'submit', {
    event, round, title: 'Teammate submission', summary: 'Submitted by Lia',
    repo: 'https://example.org/repo', file: '', video: '',
  })
  const project = view('club').projects[0].id
  assert.throws(() => organize('curate', { project, approve: true }), /own entry or team entry/)
  assert.equal(view('club').projects[0].approved, 0)
  doAs('club', 'curate', { event, project, approve: true })
  doAs('club', 'addRound', {
    event, label: 'Final', mode: 'In person', venue: 'Hall',
    begins: '2027-01-08T19:30', ends: '2027-01-08T20:30',
  })
  const shortlist = {
    event, round: view('club').rounds[1].id, expires: '2027-01-08T17:00',
    registrations: [see('club').roster.find((row) => row.event === event && row.student === 'lia').id],
  }
  assert.throws(() => organize('shortlist', shortlist), /when you are competing/)
  assert.equal(view('club').rounds[1].published, 0)
  doAs('club', 'shortlist', shortlist)
  assert.equal(view('club').rounds[1].published, 1)
})

test('only the owner can delete the current draft and its URL is reusable', (t) => {
  const { db, doAs, see, proposal } = competition(t)
  const input = {
    ...proposal,
    event: undefined,
    draft: true,
    site: { ...proposal.site, slug: 'discard-me' },
  }
  const { event } = doAs('club', 'draft', input)
  const request = { event, status: 'Draft', revision: 1 }
  for (const actor of ['music', 'anika', 'faculty', 'gate'])
    assert.throws(() => doAs(actor, 'deleteEvent', request), /unavailable/)
  doAs('club', 'draft', { ...input, event, revision: 1, title: 'Edited elsewhere' })
  assert.throws(() => doAs('club', 'deleteEvent', request), /changed/)
  assert.equal(see('club').events.find((e) => e.id === event).title, 'Edited elsewhere')
  doAs('club', 'deleteEvent', { ...request, revision: 2 })
  install(db)
  assert.ok(!see('club').events.some((e) => e.id === event))
  for (const table of ['sites', 'rounds', 'notices'])
    assert.equal(db.one('SELECT * FROM ' + table + ' WHERE event=?', event), undefined)
  assert.notEqual(doAs('club', 'draft', input).event, event)
  assert.throws(() => doAs('club', 'draft', { ...input, event, revision: 2 }), /not found/)
})
test('only the organizer who owns a draft can publish it directly', (t) => {
  const { doAs, event, proposal, view, see } = competition(t, true)
  const input = { ...proposal, event, revision: view('club').revision }
  assert.equal(view('club').status, 'Draft')
  assert.equal(view('anika'), undefined)
  assert.ok(!see('anika').notices.some((n) => n.event === event))
  assert.throws(() => doAs('music', 'revise', input), /unavailable/)
  assert.throws(() => doAs('anika', 'revise', input), /unavailable/)
  doAs('club', 'revise', input)
  assert.equal(view('anika').status, 'Live')
  assert.equal(see('anika').notices.filter((n) => n.event === event).length, 1)
  assert.throws(() => doAs('club', 'revise', input), /event changed/)
  assert.throws(() =>
    doAs('club', 'deleteEvent', { event, status: 'Draft', revision: view('club').revision }),
  )
  assert.equal(view('club').status, 'Live')
})
test('drafts and restricted events stay isolated and slug collisions fail atomically', (t) => {
  const { doAs, see, event, proposal, view } = competition(t)
  assert.equal(view('anika').status, 'Live')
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
  assert.ok(!see('music').events.some((e) => e.id === draft.event))
  assert.throws(() => doAs('music', 'revise', { ...proposal, event: draft.event }))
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
test('a revised draft and shared project reject stale writes and removed judging actions fail', (t) => {
  const { doAs, view, proposal, event, see } = competition(t, true)
  const site = { ...proposal.site, audience: ['anika', 'lia'] }
  doAs('club', 'draft', { ...proposal, event, site, maximum: 2, revision: 1, draft: true })
  assert.throws(
    () => doAs('club', 'revise', { ...proposal, event, site, maximum: 2, revision: 1 }),
    /event changed/,
  )
  doAs('club', 'revise', { ...proposal, event, site, maximum: 2, revision: 2 })
  for (const student of ['anika', 'lia']) {
    doAs(student, 'apply', { event, answers: ['yes'] })
    doAs('club', 'decide', { event, student, approve: true })
  }
  doAs('anika', 'join', { event, mode: 'new', name: 'Shared', public: true })
  const team = see('anika').teams.find((t) => t.event === event).id
  doAs('lia', 'join', { event, mode: 'open', team })
  const round = view('anika').rounds[0].id
  const pptx = 'data:application/vnd.openxmlformats-officedocument.presentationml.presentation;base64,UEsDBAoAAAAAA'
  const entry = {
    event,
    round,
    title: 'First version',
    summary: 'Shared',
    repo: 'https://example.org/repo',
    video: 'https://example.org/demo',
    file: pptx,
    fileName: 'pitch.pptx',
  }
  doAs('anika', 'submit', entry)
  assert.throws(() => doAs('lia', 'submit', entry), /newer submission/)
  const project = view('club').projects[0].id
  doAs('lia', 'submit', { ...entry, title: 'Second version', revision: 1 })
  assert.equal(view('anika').projects[0].title, 'Second version')
  assert.equal(view('club').projects[0].fileName, 'pitch.pptx')
  assert.equal(view('club').projects[0].teamName, 'Shared')
  assert.throws(() => doAs('club', 'grade', { event, project, marks: [80], feedback: 'x' }), /Unknown action/)
  assert.throws(() => doAs('club', 'release', { event }), /Unknown action/)
})

test('multiple organizers can inspect all submissions and files while gallery stays summary-only', (t) => {
  const { db, doAs, event, view, see } = competition(t)
  const clubId = db.one('SELECT clubId FROM events WHERE id=?', event).clubId
  db.run("INSERT INTO club_members VALUES(?,'music','Organizer')", clubId)
  db.run("INSERT INTO event_assignments VALUES(?,'music','Organizer')", event)
  doAs('anika', 'apply', { event, answers: ['yes'] })
  doAs('club', 'decide', { event, student: 'anika', approve: true })
  doAs('anika', 'join', { event, mode: 'solo' })
  const round = view('anika').rounds[0].id
  const pdf = 'data:application/pdf;base64,JVBERi0xLjQK'
  const payload = {
    event,
    round,
    title: 'Field notes',
    summary: 'A project',
    repo: 'https://example.org/private',
    video: 'https://example.org/video',
    file: pdf,
    fileName: 'notes.pdf',
  }
  assert.throws(() => doAs('anika', 'submit', { ...payload, repo: 'javascript:alert(1)' }))
  doAs('anika', 'submit', payload)
  const coOrg = snapshot(db, workspaceActor(db, db.one("SELECT * FROM people WHERE id='music'"), clubId, true))
    .events.find((e) => e.id === event)
  for (const orgView of [view('club'), coOrg]) {
    assert.equal(orgView.projects[0].repo, 'https://example.org/private')
    assert.equal(orgView.projects[0].video, 'https://example.org/video')
    assert.equal(orgView.projects[0].file, pdf)
    assert.equal(orgView.projects[0].fileName, 'notes.pdf')
    assert.equal(orgView.projects[0].submitterName, 'Anika Rao')
  }
  assert.ok(!see('club').accounts.some((p) => p.role === 'Judge'))
  assert.equal(see('club').judging, undefined)
  const project = view('club').projects[0].id
  assert.throws(() => doAs('club', 'publishGallery', { event }), /deadline/)
  doAs('admin', 'advance', { now: '2027-01-08T18:00' })
  assert.throws(() => doAs('club', 'publishGallery', { event }), /Approve/)
  doAs('club', 'curate', { event, project, approve: true })
  doAs('club', 'publishGallery', { event })
  assert.deepEqual(view('anika').gallery, [{ title: 'Field notes', summary: 'A project', round }])
  assert.equal(view('anika').results, undefined)
  assert.throws(() => doAs('club', 'curate', { event, project, approve: false }))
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
  assert.throws(() => doAs('club', 'advance', { now: due }), /unavailable/)
  doAs('admin', 'advance', { now: due })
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
  doAs('admin', 'advance', { now: '2027-01-08T16:35' })
  doAs('club', 'end', { round: 1 })
  assert.match(see('anika').events[0].certificate, /^[a-f0-9]{24}$/)
  doAs('club', 'revoke', { scan: 2, reason: 'Incorrect student' })
  assert.equal(see('anika').events[0].certificate, undefined)
})

test('the event owner edits the introduction, answers questions and runs operations', (t) => {
  const { doAs, see, db } = arrival(t)
  const event = see('club').events[0]
  const intro = { description: 'New introduction', tagline: 'Hello', revision: event.revision }
  for (const outsider of ['music', 'gate', 'anika'])
    assert.throws(() => doAs(outsider, 'editContent', intro), /unavailable/)
  doAs('club', 'editContent', intro)
  assert.equal(see('anika').events[0].description, 'New introduction')
  assert.throws(() => doAs('club', 'editContent', intro), /Content changed/)

  doAs('anika', 'post', { message: 'Where is the gate?' })
  const question = see('club').events[0].posts[0].id
  doAs('club', 'post', { message: 'Use the front entrance.', parent: question })
  assert.equal(see('anika').events[0].posts[0].message, 'Use the front entrance.')
  assert.throws(() => doAs('music', 'moderate', { post: question }), /unavailable/)
  doAs('club', 'moderate', { post: question })
  assert.equal(
    see('anika').events[0].posts.some((p) => p.id === question || p.parent === question),
    false,
  )
  assert.throws(() => doAs('music', 'announce', { message: 'Wrong event.' }), /unavailable/)
  doAs('club', 'announce', { message: 'Check in at the desk.' })
  assert.ok(see('anika').notices.some((n) => n.message === 'Check in at the desk.'))
  assert.equal(
    db.one("SELECT json_type(config,'$.staff') AS type FROM sites WHERE event=1").type,
    null,
  )
})

test('a full team clears other invitations and cannot invite beyond capacity', (t) => {
  const { db, see, doAs } = scenario(t)
  db.run('UPDATE events SET maximum=2 WHERE id=1')
  for (const id of ['lia', 'anika']) {
    db.run(
      "INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created) VALUES(?,?,'unused',1,'{}','Student',0)",
      id,
      id + '@campus.example',
    )
    doAs('dev', 'invite', { team: 1, student: id })
  }
  const accept = (id) => ({ mode: 'invite', team: 1, requestId: see(id).invites[0].requestId })
  const stale = accept('anika')
  doAs('lia', 'join', accept('lia'))
  assert.deepEqual(see('anika').invites, [])
  assert.throws(() => doAs('anika', 'join', stale), /no longer pending/)
  assert.throws(() => doAs('dev', 'invite', { team: 1, student: 'anika' }), /No places/)
})

test('sample logins are searchable only on a simulated campus or assigned-account pilot', (t) => {
  const { db, see, doAs } = scenario(t)
  const captain = see('dev').actor
  const find = (query) => candidates(db, captain, 3, { query }).people
  assert.deepEqual(find('lia'), [])
  db.run(
    "INSERT INTO identities(person,email,passwordHash,profile,requested,created) VALUES('lia','lia@campus.example','unused','{}','Student',0)",
  )
  assert.deepEqual(find('lia'), [])
  db.run("UPDATE identities SET email='lia@rally.example' WHERE person='lia'")
  db.simulated = false
  assert.deepEqual(find('LIA'), [])
  assert.throws(() => doAs('dev', 'invite', { event: 3, team: 3, student: 'lia' }), /eligible/)
  db.inAppOnly = true
  assert.equal(find('lia')[0].name, 'Lia Dey')
  db.inAppOnly = false
  db.simulated = true
  for (const query of ['lia', 'LIA', 'Lia Dey', '  lia  '])
    assert.deepEqual(
      find(query).map((p) => p.name),
      ['Lia Dey'],
    )
  doAs('dev', 'invite', { event: 3, team: 3, student: 'lia' })
  assert.deepEqual(find('lia'), [])
  const { requestId } = see('lia').invites[0]
  doAs('lia', 'join', { event: 3, team: 3, mode: 'invite', requestId })
  assert.equal(see('lia').roster.find((r) => r.event === 3).team, 3)
  assert.deepEqual(find('lia'), [])
  assert.equal(db.one("SELECT verifiedAt FROM identities WHERE person='lia'").verifiedAt, null)
})
