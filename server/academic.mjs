import { createHash } from 'node:crypto'
import { z } from 'zod'
import { academicColumns, classTypes } from '../shared/academic.js'
import { csvRecords } from './academic-csv.mjs'
import { check } from './attendance.mjs'

const identifier = z.string().trim().min(1).max(100)
const dates = z.iso.date()
const times = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const id = z.number().int().positive()
const sourceFields = z.object({
  course: identifier,
  section: identifier,
})
const meetingFields = sourceFields.extend({
  instructor: identifier,
  day: dates,
  start: times,
  end: times,
  kind: z.enum(classTypes),
})
const enrollmentFields = sourceFields.extend({
  student: identifier,
  effectiveFrom: dates,
  effectiveUntil: dates,
})
const uploadFields = z.object({
  kind: z.enum(['timetable', 'enrollment']),
  mode: z.enum(['merge', 'replace']),
  csv: z.string().max(1_500_000),
})
const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export const academicActions = [
  'meeting',
  'removeDatedEnrollment',
  'enrollment',
  'academicIdentifier',
  'academicImport',
]

export function installAcademic(store) {
  store.write(() => {
    if (!store.all('PRAGMA table_info(meetings)').some((column) => column.name === 'imported'))
      store.db.exec('ALTER TABLE meetings ADD COLUMN imported INTEGER NOT NULL DEFAULT 0')
    store.db.exec(`
      CREATE TABLE IF NOT EXISTS academic_identifiers (
        person TEXT REFERENCES people, kind TEXT NOT NULL, value TEXT NOT NULL COLLATE NOCASE,
        PRIMARY KEY(person,kind), UNIQUE(kind,value)
      );
      CREATE TABLE IF NOT EXISTS academic_enrollments (
        id INTEGER PRIMARY KEY AUTOINCREMENT, student TEXT NOT NULL REFERENCES people,
        course TEXT NOT NULL COLLATE NOCASE, section TEXT NOT NULL COLLATE NOCASE,
        effectiveFrom TEXT NOT NULL, effectiveUntil TEXT NOT NULL,
        imported INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1,
        UNIQUE(student,course,section,effectiveFrom)
      );
      CREATE INDEX IF NOT EXISTS academic_section_dates ON academic_enrollments(course,section,effectiveFrom,effectiveUntil);
      CREATE VIEW IF NOT EXISTS dated_enrollments AS
        SELECT meeting,student FROM enrollments
        UNION
        SELECT m.id,n.student FROM academic_enrollments n
        JOIN meetings m ON n.course=m.course AND n.section=m.section
          AND m.day BETWEEN n.effectiveFrom AND n.effectiveUntil;
    `)
  })
}

export function academicState(store) {
  return {
    academicPeople: store.all(`
      SELECT p.id,p.name,p.role,i.email,f.value facultyId,s.value studentRoll,
        json_extract(i.profile,'$.rollNumber') profileRoll
      FROM people p LEFT JOIN identities i ON i.person=p.id
      LEFT JOIN academic_identifiers f ON f.person=p.id AND f.kind='Instructor'
      LEFT JOIN academic_identifiers s ON s.person=p.id AND s.kind='Student'
      WHERE p.role IN ('Instructor','Student') OR f.value IS NOT NULL OR s.value IS NOT NULL
        OR EXISTS (SELECT 1 FROM academic_enrollments e WHERE e.student=p.id)
        OR EXISTS (SELECT 1 FROM enrollments n WHERE n.student=p.id)
      ORDER BY p.name,p.id`),
    datedEnrollmentRecords: store.all(
      'SELECT meeting,student FROM enrollments ORDER BY meeting,student',
    ),
    enrollmentRanges: store.all(
      'SELECT * FROM academic_enrollments ORDER BY course,section,effectiveFrom,student',
    ),
  }
}

function isoDate(value) {
  const parts = /^(\d{2})-([a-z]{3})-(\d{4})$/i.exec(value)
  if (!parts) return value
  const index = months.indexOf(parts[2].toLowerCase())
  return parts[3] + '-' + String(index + 1).padStart(2, '0') + '-' + parts[1]
}

function sectionKey(row) {
  return JSON.stringify([row.course.toUpperCase(), row.section.toUpperCase()])
}

function meetingKey(row) {
  return JSON.stringify([sectionKey(row), row.day, row.start])
}

function enrollmentKey(row) {
  return JSON.stringify([row.student, sectionKey(row), row.effectiveFrom])
}

function personFor(store, value, role) {
  return store.one(
    'SELECT p.id FROM academic_identifiers a JOIN people p ON p.id=a.person WHERE a.kind=? AND a.value=? AND p.role=?',
    role,
    value,
    role,
  )?.id
}

// Format adapters normalize uploaded rows before they reach the diff and write paths.
function timetableRow(store, [course, section, faculty, day, start, end, type]) {
  const instructor = personFor(store, faculty, 'Instructor')
  check(instructor, 'Unknown faculty ID. Assign it to an instructor first.', 400)
  const kind = classTypes.find((item) => item.toLowerCase() === type.toLowerCase())
  const parsed = meetingFields.safeParse({
    course,
    section,
    instructor,
    day: isoDate(day),
    start,
    end,
    kind,
  })
  check(parsed.success, 'Enter a course, section, valid date, times and class type.', 400)
  check(start < end, 'End time must follow start time.', 400)
  return parsed.data
}

function enrollmentRow(store, [roll, course, section, from, until], sections) {
  const student = personFor(store, roll, 'Student')
  check(student, 'Unknown roll number. Assign it to a student first.', 400)
  const parsed = enrollmentFields.safeParse({
    student,
    course,
    section,
    effectiveFrom: isoDate(from),
    effectiveUntil: isoDate(until),
  })
  check(parsed.success, 'Enter a course, section and valid effective dates.', 400)
  validEnrollment(parsed.data, sections)
  return parsed.data
}

function validEnrollment(row, sections) {
  check(
    row.effectiveFrom <= row.effectiveUntil,
    'Effective until must be on or after effective from.',
    400,
  )
  check(
    sections.has(sectionKey(row)),
    'Course and section not found. Add the timetable first.',
    400,
  )
}

function sectionsIn(store) {
  return new Set(
    store.all('SELECT DISTINCT course,section FROM meetings WHERE cancelled=0').map(sectionKey),
  )
}

function changed(before, after) {
  return Object.entries(after).some(([key, value]) => before[key] !== value)
}

export function previewAcademicImport(store, actor, body) {
  check(actor.role === 'Administrator')
  const { kind, mode, csv } = uploadFields.parse(body)
  const timetable = kind === 'timetable'
  const key = timetable ? meetingKey : enrollmentKey
  const existing = timetable
    ? store.all('SELECT * FROM meetings ORDER BY id')
    : store.all('SELECT * FROM academic_enrollments ORDER BY id')
  const byKey = new Map()
  for (const record of existing) {
    const recordKey = key(record)
    const matches = byKey.get(recordKey) ?? []
    matches.push(record)
    byKey.set(recordKey, matches)
  }
  const sections = timetable ? null : sectionsIn(store)
  const issues = []
  const changes = []
  const seen = new Set()
  let unchanged = 0

  for (const { row, values } of csvRecords(csv, academicColumns[kind])) {
    try {
      check(values, 'Number of fields does not match the CSV header.', 400)
      const after = timetable
        ? { ...timetableRow(store, values), cancelled: 0 }
        : enrollmentRow(store, values, sections)
      const recordKey = key(after)
      check(!seen.has(recordKey), 'Duplicate record in this file.', 400)
      seen.add(recordKey)
      const history = byKey.get(recordKey) ?? []
      const active = timetable ? history.filter((record) => !record.cancelled) : history
      // An active replacement takes precedence. Otherwise restore the latest cancelled record.
      const matches = timetable && !active.length ? history.slice(-1) : active
      check(
        matches.length <= 1,
        'More than one existing record matches. Correct the records individually.',
        400,
      )
      const before = matches[0]
      if (!before) changes.push({ operation: 'Add', row, after })
      else if (changed(before, after)) changes.push({ operation: 'Modify', row, before, after })
      else unchanged++
    } catch (error) {
      if (error.status !== 400) throw error
      issues.push({ row, message: error.message })
    }
  }
  if (mode === 'replace')
    for (const before of existing) {
      if (before.imported && !before.cancelled && !seen.has(key(before)))
        changes.push({ operation: 'Remove', before })
    }
  const token = createHash('sha256')
    .update(JSON.stringify({ kind, mode, csv, changes, unchanged, issues }))
    .digest('hex')
  return { changes, issues, unchanged, token }
}

function saveMeeting(store, row, previous, imported) {
  const values = [
    row.course,
    row.section,
    row.instructor,
    row.day,
    row.start,
    row.end,
    row.kind,
    Number(row.cancelled),
    imported,
  ]
  if (previous) {
    store.run(
      `UPDATE meetings SET course=?,section=?,instructor=?,day=?,start=?,end=?,kind=?,cancelled=?,imported=?,
       revision=revision+1 WHERE id=?`,
      ...values,
      previous.id,
    )
  } else {
    store.run(
      'INSERT INTO meetings(course,section,instructor,day,start,end,kind,cancelled,imported) VALUES(?,?,?,?,?,?,?,?,?)',
      ...values,
    )
  }
}

function saveEnrollment(store, row, previous, imported) {
  const values = [
    row.student,
    row.course,
    row.section,
    row.effectiveFrom,
    row.effectiveUntil,
    imported,
  ]
  if (previous) {
    store.run(
      `UPDATE academic_enrollments SET student=?,course=?,section=?,effectiveFrom=?,effectiveUntil=?,
       imported=?,revision=revision+1 WHERE id=?`,
      ...values,
      previous.id,
    )
  } else {
    store.run(
      'INSERT INTO academic_enrollments(student,course,section,effectiveFrom,effectiveUntil,imported) VALUES(?,?,?,?,?,?)',
      ...values,
    )
  }
}

function recordChange(store, actor, detail, subject = null) {
  store.run('INSERT INTO history(actor,subject,detail) VALUES(?,?,?)', actor.id, subject, detail)
}

export function changeAcademic(store, actor, body) {
  check(actor.role === 'Administrator')
  if (body.action === 'academicImport') {
    const { kind, token } = uploadFields.extend({ token: z.string().length(64) }).parse(body)
    const preview = previewAcademicImport(store, actor, body)
    check(!preview.issues.length, 'Fix the CSV errors before applying the import.', 400)
    check(
      preview.token === token,
      'The import preview changed. Review the file again before applying it.',
      409,
    )
    for (const { operation, before, after } of preview.changes) {
      if (kind === 'timetable') {
        saveMeeting(
          store,
          operation === 'Remove' ? { ...before, cancelled: 1 } : after,
          before,
          before?.imported ?? 1,
        )
      } else if (operation === 'Remove') {
        store.run('DELETE FROM academic_enrollments WHERE id=?', before.id)
      } else {
        saveEnrollment(store, after, before, before?.imported ?? 1)
      }
    }
    if (preview.changes.length)
      recordChange(
        store,
        actor,
        'Applied ' + kind + ' import · ' + preview.changes.length + ' changes',
      )
    return { message: preview.changes.length + ' academic records changed.' }
  }

  if (body.action === 'academicIdentifier') {
    const { person, previous, value, kind } = z
      .object({
        person: identifier,
        previous: z.string().max(100),
        value: z.string().trim().max(100),
        kind: z.enum(['Student', 'Instructor']).optional(),
      })
      .parse(body)
    const target = store.one('SELECT role FROM people WHERE id=?', person)
    const identifierKind = kind ?? target?.role
    check(
      target && ['Student', 'Instructor'].includes(identifierKind),
      'Choose a campus identifier type.',
      400,
    )
    const current = store.one(
      'SELECT value FROM academic_identifiers WHERE person=? AND kind=?',
      person,
      identifierKind,
    )
    check(
      current || identifierKind === target.role,
      'Only an existing identifier can be edited for this role.',
      400,
    )
    check(
      (current?.value ?? '') === previous,
      'This identifier changed. Reload before editing again.',
      409,
    )
    if (value) {
      check(
        !store.one(
          'SELECT 1 FROM academic_identifiers WHERE kind=? AND value=? AND person<>?',
          identifierKind,
          value,
          person,
        ),
        'This identifier is already assigned.',
        409,
      )
      store.run(
        `
        INSERT INTO academic_identifiers(person,kind,value) VALUES(?,?,?)
        ON CONFLICT(person,kind) DO UPDATE SET value=excluded.value`,
        person,
        identifierKind,
        value,
      )
    } else {
      store.run(
        'DELETE FROM academic_identifiers WHERE person=? AND kind=?',
        person,
        identifierKind,
      )
    }
    recordChange(store, actor, 'Updated campus identifier', person)
    return
  }

  if (body.action === 'removeDatedEnrollment') {
    const { meeting, revision, student } = z
      .object({ meeting: id, revision: id, student: identifier })
      .parse(body)
    check(
      store.one('SELECT 1 FROM meetings WHERE id=? AND revision=?', meeting, revision),
      'This class changed. Check the latest schedule before saving again.',
      409,
    )
    check(
      store.one('SELECT 1 FROM enrollments WHERE meeting=? AND student=?', meeting, student),
      'This dated enrollment was already removed.',
      409,
    )
    store.run('DELETE FROM enrollments WHERE meeting=? AND student=?', meeting, student)
    store.run('UPDATE meetings SET revision=revision+1 WHERE id=?', meeting)
    recordChange(store, actor, 'Removed dated enrollment from meeting ' + meeting, student)
    return
  }

  if (body.action === 'meeting') {
    const input = meetingFields
      .partial({ course: true, section: true, kind: true })
      .extend({
        meeting: id.optional(),
        revision: id.optional(),
        cancelled: z.boolean(),
      })
      .parse(body)
    const previous = input.meeting && store.one('SELECT * FROM meetings WHERE id=?', input.meeting)
    check(
      !input.meeting || (previous && previous.revision === input.revision),
      'This class changed. Check the latest schedule before saving again.',
      409,
    )
    const fields = meetingFields.parse({ ...previous, ...input })
    if (previous && sectionKey(previous) !== sectionKey(fields))
      check(
        !store.one('SELECT 1 FROM enrollments WHERE meeting=?', previous.id),
        'Review and remove the dated enrollments before changing this class’s course or section.',
        409,
      )
    check(fields.start < fields.end, 'End time must follow start time on the same day.', 400)
    check(
      store.one("SELECT id FROM people WHERE role='Instructor' AND id=?", fields.instructor),
      'Select an instructor.',
      400,
    )
    if (!input.cancelled) {
      const matches = store.all(
        'SELECT * FROM meetings WHERE day=? AND start=? AND cancelled=0 AND id<>?',
        fields.day,
        fields.start,
        input.meeting ?? 0,
      )
      check(
        !matches.some((item) => meetingKey(item) === meetingKey(fields)),
        'This class already exists.',
        409,
      )
    }
    const after = { ...fields, cancelled: input.cancelled }
    saveMeeting(store, after, previous, previous?.imported ?? 0)
    recordChange(
      store,
      actor,
      (input.meeting ? 'Updated meeting ' + input.meeting : 'Added meeting') +
        ' · ' +
        JSON.stringify(after),
    )
    return
  }

  const { enrollment, revision, remove } = z
    .object({
      enrollment: id.optional(),
      revision: id.optional(),
      remove: z.boolean().default(false),
    })
    .parse(body)
  const previous =
    enrollment && store.one('SELECT * FROM academic_enrollments WHERE id=?', enrollment)
  check(
    !enrollment || (previous && previous.revision === revision),
    'This enrollment changed. Review the latest record before saving again.',
    409,
  )
  if (remove) {
    check(previous, 'Enrollment not found.', 404)
    store.run('DELETE FROM academic_enrollments WHERE id=?', previous.id)
    recordChange(store, actor, 'Removed academic enrollment ' + previous.id, previous.student)
    return
  }
  const fields = enrollmentFields.parse(body)
  validEnrollment(fields, sectionsIn(store))
  check(
    previous?.student === fields.student ||
      store.one("SELECT id FROM people WHERE role='Student' AND id=?", fields.student),
    'Select a student.',
    400,
  )
  check(
    !store.one(
      `
    SELECT id FROM academic_enrollments WHERE student=? AND course=? AND section=? AND effectiveFrom=? AND id<>?`,
      fields.student,
      fields.course,
      fields.section,
      fields.effectiveFrom,
      enrollment ?? 0,
    ),
    'This enrollment already exists.',
    409,
  )
  saveEnrollment(store, fields, previous, previous?.imported ?? 0)
  recordChange(
    store,
    actor,
    enrollment ? 'Updated academic enrollment ' + enrollment : 'Added academic enrollment',
    fields.student,
  )
}
