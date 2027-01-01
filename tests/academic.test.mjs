import test from 'node:test'
import assert from 'node:assert/strict'
import { previewAcademicImport } from '../server/academic.mjs'
import { mutate } from '../server/actions.mjs'
import { openStore } from '../server/database.mjs'
import { snapshot } from '../server/read.mjs'

const timetable = 'Course,Section,Instructor,Date,Start,End,Type\r\n'
const enrollment = 'Roll number,Course,Section,Effective from,Effective until\r\n'

function setup(t) {
  const store = openStore()
  t.after(() => store.db.close())
  store.run("INSERT INTO people(id,name,role) VALUES('admin','Campus Admin','Administrator')")
  const person = (id) => store.one('SELECT * FROM people WHERE id=?', id)
  const send = (actor, action, fields = {}) =>
    store.write(() => mutate(store, person(actor), { action, ...fields }))
  const view = (actor) => snapshot(store, person(actor))
  const preview = (input, actor = 'admin') => previewAcademicImport(store, person(actor), input)
  const apply = (input, result = preview(input)) =>
    send('admin', 'academicImport', { ...input, token: result.token })
  const identify = (person, value, previous = '') =>
    send('admin', 'academicIdentifier', { person, value, previous })
  return { store, send, view, preview, apply, identify }
}

test('timetable CSV supports preview, duplicate detection, stale review, and repeat imports', (t) => {
  const { store, send, view, preview, apply, identify } = setup(t)
  const row = '"CS,210",B,F-01,08-Jan-2027,16:00,17:00,Lab\r\n'
  const file = { kind: 'timetable', mode: 'merge', csv: '\uFEFF' + timetable + row }
  assert.throws(() => preview(file, 'club'), { status: 403 })
  assert.equal(preview(file).issues[0].row, 2)
  identify('faculty', 'F-01')
  assert.throws(() => identify('math', 'f-01'), { status: 409 })
  const invalid = { ...file, csv: timetable + row + row + 'XX,B,F-01,30-Feb-2027,16:00,17:00,Lab\r\n' }
  const blocked = preview(invalid)
  assert.deepEqual(blocked.issues.map((issue) => issue.row), [3, 4])
  assert.throws(() => apply(invalid, blocked), { status: 400 })
  const add = preview(file)
  assert.deepEqual(add.changes.map((item) => item.operation), ['Add'])
  assert.equal(store.one("SELECT count(*) n FROM meetings WHERE course='CS,210'").n, 0)
  apply(file, add)
  assert.equal(preview(file).unchanged, 1)
  assert.deepEqual(preview(file).changes, [])
  const cls = view('admin').sessions.find((item) => item.course === 'CS,210')
  assert.equal(cls.day, '2027-01-08')
  assert.equal(view('club').sessions.length, 0)
  assert.equal(view('club').academicPeople, undefined)
  assert.equal(view('math').classes.some((item) => item.id === cls.id), false)

  const revision = { ...file, csv: file.csv.replace('17:00', '18:00') }
  const edit = preview(revision)
  assert.equal(edit.changes[0].operation, 'Modify')
  send('admin', 'meeting', { ...cls, meeting: cls.id, end: '19:00', cancelled: false })
  assert.throws(() => apply(revision, edit), { status: 409 })
  apply(revision)
  assert.equal(view('faculty').classes.find((item) => item.id === cls.id).end, '18:00')

  const remove = { ...file, mode: 'replace', csv: timetable }
  assert.deepEqual(preview(remove).changes.map((item) => item.operation), ['Remove'])
  apply(remove)
  assert.equal(store.one('SELECT cancelled FROM meetings WHERE id=?', cls.id).cancelled, 1)
  assert.deepEqual(preview(remove).changes, [])
  assert.ok(view('faculty').classes.some((item) => item.id !== cls.id && !item.cancelled))
})

test('enrollment CSV uses assigned rolls and recalculates verified evidence when dates or mappings change', (t) => {
  const { store, send, view, preview, apply, identify } = setup(t)
  identify('faculty', 'F-01')
  identify('anika', 'CS24B001')
  store.run(
    "INSERT INTO identities(person,email,passwordHash,profile,requested,created) VALUES('anika','anika@test.example','unused',?,'Student',0)",
    JSON.stringify({ rollNumber: ' PROFILE-01 ' }),
  )
  const meetings = {
    kind: 'timetable', mode: 'merge', csv: timetable +
      'CS900,B,F-01,2027-01-08,16:00,17:00,Lab\nCS900,B,F-01,2027-01-09,16:00,17:00,Lab\n',
  }
  apply(meetings)
  const file = {
    kind: 'enrollment', mode: 'merge',
    csv: enrollment + 'cs24b001,CS900,B,08-Jan-2027,08-Jan-2027\n',
  }
  const invalid = { ...file, csv: file.csv.replace('CS900', 'NONE') }
  assert.match(preview(invalid).issues[0].message, /section not found/)
  apply(file)
  assert.equal(preview(file).unchanged, 1)
  assert.equal(view('anika').sessions.filter((item) => item.course === 'CS900').length, 1)
  assert.equal(view('isha').sessions.some((item) => item.course === 'CS900'), false)
  send('anika', 'join', { event: 1, mode: 'open', team: 1 })
  const roster = view('anika').roster[0]
  const verifierRoll = () => view('gate').roster.find((item) => item.student === 'anika').rollNumber
  assert.equal(roster.rollNumber, 'CS24B001')
  assert.equal(verifierRoll(), roster.rollNumber)
  const cls = () => view('faculty').classes.find((item) => item.course === 'CS900' && item.day === '2027-01-08')
  assert.deepEqual(cls().students, [])
  send('gate', 'scan', { event: 1, place: roster.places[0].id, code: roster.places[0].code, confirmed: true, method: 'QR' })
  assert.equal(cls().students[0].rollNumber, 'CS24B001')
  identify('anika', '', 'CS24B001')
  assert.equal(view('anika').roster[0].rollNumber, 'PROFILE-01')
  assert.equal(verifierRoll(), 'PROFILE-01')
  assert.equal(cls().students[0].rollNumber, 'PROFILE-01')

  const [item] = view('admin').enrollmentRanges
  send('admin', 'enrollment', { ...item, enrollment: item.id, effectiveUntil: '2027-01-09' })
  assert.equal(view('anika').sessions.filter((meeting) => meeting.course === 'CS900').length, 2)
  const remove = { ...file, mode: 'replace', csv: enrollment }
  apply(remove)
  assert.deepEqual(cls().students, [])
  const meeting = cls()
  assert.equal(meeting.removed, undefined)
  assert.equal(store.one('SELECT count(*) n FROM matches WHERE meeting=? AND active=0', meeting.id).n, 1)
  send('admin', 'meeting', { ...meeting, meeting: meeting.id, instructor: 'math', cancelled: false })
  const reassigned = view('math').classes.find((item) => item.id === meeting.id)
  assert.deepEqual(reassigned.students, [])
  assert.equal(reassigned.removed, undefined)
  assert.doesNotMatch(JSON.stringify(reassigned), /Anika|PROFILE-01|Cosmic Quest|Observatory Lawn/)
  assert.equal(view('anika').sessions.some((meeting) => meeting.course === 'CS900'), false)
  assert.ok(view('anika').sessions.length, 'existing dated enrollments are preserved')
})

test('redefining a legacy class requires reviewing and removing its dated enrollments', (t) => {
  const { send, view, store } = setup(t)
  const initial = view('admin')
  const cls = initial.sessions.find((item) => item.id === 2)
  const enrollmentRows = initial.datedEnrollmentRecords.filter((item) => item.meeting === cls.id)
  assert.ok(enrollmentRows.some((item) => item.student === 'isha'))
  assert.ok(view('faculty').classes.find((item) => item.id === cls.id).students.some((item) => item.student === 'isha'))
  assert.equal(view('faculty').datedEnrollmentRecords, undefined)
  const edit = { ...cls, meeting: cls.id, course: 'Unrelated course', section: 'Z', instructor: 'math', cancelled: false }
  assert.throws(() => send('admin', 'meeting', edit), /review and remove/i)
  assert.equal(view('math').classes.find((item) => item.id === cls.id), undefined)
  assert.throws(() => send('club', 'removeDatedEnrollment', {
    meeting: cls.id, revision: cls.revision, student: 'isha',
  }), { status: 403 })
  for (const [index, { student }] of enrollmentRows.entries()) {
    send('admin', 'removeDatedEnrollment', { meeting: cls.id, revision: cls.revision + index, student })
  }
  assert.throws(() => send('admin', 'meeting', edit), /class changed/i)
  send('admin', 'meeting', { ...edit, revision: cls.revision + enrollmentRows.length })
  assert.deepEqual(view('math').classes.find((item) => item.id === cls.id).students, [])
  assert.equal(store.one('SELECT count(*) n FROM matches WHERE meeting=? AND active=0', cls.id).n, 1)
})

test('timetable reimports prefer an active manual replacement over cancelled history', (t) => {
  const { send, view, preview, apply, identify } = setup(t)
  identify('faculty', 'F-01')
  const input = { kind: 'timetable', mode: 'merge', csv: timetable + 'CS300,Z,F-01,2027-01-08,15:00,17:00,Lab\n' }
  apply(input)
  const cls = view('admin').sessions.find((item) => item.course === 'CS300')
  send('admin', 'meeting', { ...cls, meeting: cls.id, cancelled: true })
  send('admin', 'meeting', { ...cls, end: '16:00', cancelled: false })
  const result = preview(input)
  const active = view('admin').sessions.find((item) => item.course === 'CS300' && !item.cancelled)
  assert.deepEqual(result.issues, [])
  assert.equal(result.changes[0].before.id, active.id)
  apply(input, result)
  assert.equal(preview(input).unchanged, 1)
  assert.equal(view('admin').sessions.find((item) => item.id === cls.id).cancelled, 1)
})
