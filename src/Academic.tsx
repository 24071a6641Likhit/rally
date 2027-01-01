import { useState } from 'react'
import { academicColumns, classTypes } from '../shared/academic.js'
import {
  date,
  fields,
  instant,
  useApp,
  type AcademicPerson,
  type EnrollmentRange,
  type Slot,
} from './model'

type ImportKind = keyof typeof academicColumns
type ImportRow = Partial<Slot & EnrollmentRange> & { course: string; section: string }
type ImportPreview = {
  token: string
  issues: { row: number; message: string }[]
  changes: {
    operation: 'Add' | 'Modify' | 'Remove'
    row?: number
    before?: ImportRow
    after?: ImportRow
  }[]
  unchanged: number
}

function accountLabel(person: AcademicPerson, kind?: 'Instructor' | 'Student') {
  const identifier =
    kind === 'Instructor'
      ? person.facultyId
      : kind === 'Student'
        ? person.studentRoll
        : person.facultyId || person.studentRoll
  return [person.name, identifier || person.email || person.id].join(' · ')
}

function CampusIdentifiers({ people }: { people: AcademicPerson[] }) {
  const { send, busy } = useApp()
  const [selected, select] = useState('')
  const person = people.find((item) => item.id === selected)

  return (
    <details className="sheet panel">
      <summary>Campus identifiers</summary>
      <p>
        Assign faculty IDs and roll numbers before importing. Rally uses these to match records to
        accounts.
      </p>
      <label>
        Account
        <select value={selected} onChange={(event) => select(event.target.value)}>
          <option value="">Choose an account</option>
          {people.map((item) => (
            <option key={item.id} value={item.id}>
              {accountLabel(item)}
            </option>
          ))}
        </select>
      </label>
      {person &&
        (['Instructor', 'Student'] as const).map((kind) => {
          const previous = kind === 'Instructor' ? person.facultyId : person.studentRoll
          if (person.role !== kind && !previous) return null
          return (
            <form
              className="stack"
              key={person.id + ':' + kind + ':' + (previous ?? '')}
              onSubmit={(event) => {
                event.preventDefault()
                void send(
                  'academicIdentifier',
                  {
                    ...fields(event.currentTarget),
                    person: person.id,
                    kind,
                    previous: previous ?? '',
                  },
                  'Campus identifier updated.',
                )
              }}
            >
              <label>
                {kind === 'Instructor' ? 'Faculty ID' : 'Roll number'}
                <input name="value" defaultValue={previous ?? ''} maxLength={100} />
              </label>
              {kind === 'Student' && person.profileRoll && !previous && (
                <small>Roll number entered in profile · {person.profileRoll}</small>
              )}
              <button className="btn" disabled={busy}>
                Save identifier
              </button>
            </form>
          )
        })}
    </details>
  )
}

function AcademicImport({ people }: { people: AcademicPerson[] }) {
  const { slot, send, busy } = useApp()
  const [kind, chooseKind] = useState<ImportKind>('timetable')
  const [mode, chooseMode] = useState('merge')
  const [file, chooseFile] = useState<File>()
  const [review, setReview] = useState<{ csv: string; preview: ImportPreview }>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const byId = new Map(people.map((person) => [person.id, person]))
  const preview = review?.preview
  function personLabel(id: string | undefined, kind: 'Instructor' | 'Student') {
    if (!id) return ''
    const person = byId.get(id)
    return person ? accountLabel(person, kind) : id
  }

  function format(row?: ImportRow) {
    if (!row) return '—'
    return row.day
      ? [
          row.course,
          row.section,
          date(row.day),
          row.start + '–' + row.end,
          row.kind,
          personLabel(row.instructor, 'Instructor'),
          row.cancelled ? 'Cancelled' : '',
        ]
          .filter(Boolean)
          .join(' · ')
      : [
          row.course,
          row.section,
          personLabel(row.student, 'Student'),
          row.effectiveFrom && date(row.effectiveFrom),
          row.effectiveUntil && date(row.effectiveUntil),
        ]
          .filter(Boolean)
          .join(' · ')
  }

  async function showPreview() {
    if (!file) return
    setLoading(true)
    setReview(undefined)
    setError('')
    try {
      if (file.size > 1_500_000) throw Error('Choose a CSV file under 1.5 MB.')
      const csv = await file.text()
      const response = await fetch('/api/academic/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-rally-tab': slot },
        body: JSON.stringify({ kind, mode, csv }),
      })
      const result = await response.json()
      if (!response.ok)
        throw Error(result.error || 'Preview failed. Sign in again if your session expired.')
      setReview({ csv, preview: result })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not preview the CSV.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <details className="sheet panel" open>
      <summary>Import timetable or enrollments</summary>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault()
          void showPreview()
        }}
      >
        <div className="pair">
          <label>
            Record type
            <select
              value={kind}
              onChange={(event) => {
                chooseKind(event.target.value as ImportKind)
                setReview(undefined)
              }}
              disabled={loading || busy}
            >
              <option value="timetable">Timetable</option>
              <option value="enrollment">Enrollment</option>
            </select>
          </label>
          <label>
            Import mode
            <select
              value={mode}
              onChange={(event) => {
                chooseMode(event.target.value)
                setReview(undefined)
              }}
              disabled={loading || busy}
            >
              <option value="merge">Add and update</option>
              <option value="replace">Replace previous imports of this type</option>
            </select>
          </label>
        </div>
        <small>
          Replacement removes previously imported records missing from the file. It cancels omitted
          classes so their history remains available.
        </small>
        <a
          className="link"
          download={'rally-' + kind + '.csv'}
          href={
            'data:text/csv;charset=utf-8,' +
            encodeURIComponent(academicColumns[kind].join(',') + '\r\n')
          }
        >
          Download blank {kind} template
        </a>
        <label>
          CSV file
          <input
            type="file"
            accept=".csv,text/csv"
            required
            disabled={loading || busy}
            onChange={(event) => {
              chooseFile(event.target.files?.[0])
              setReview(undefined)
            }}
          />
        </label>
        <small>Dates may use YYYY-MM-DD or DD-Mmm-YYYY. Use 24-hour IST times.</small>
        <button className="btn" disabled={loading || busy || !file}>
          {loading ? 'Checking file…' : 'Preview changes'}
        </button>
      </form>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {preview && (
        <section className="stack">
          <p role="status">
            {preview.changes.length} changes, {preview.unchanged} unchanged, {preview.issues.length}{' '}
            errors
          </p>
          {!!preview.issues.length && (
            <ul>
              {preview.issues.map((issue) => (
                <li key={issue.row}>
                  Line {issue.row} · {issue.message}
                </li>
              ))}
            </ul>
          )}
          {preview.changes.map((change, index) => (
            <div className="divider" key={index}>
              <strong>
                {change.operation}
                {change.row ? ' · Line ' + change.row : ''}
              </strong>
              {change.before && <p>Before · {format(change.before)}</p>}
              {change.after && (
                <p>
                  {change.before ? 'After · ' : ''}
                  {format(change.after)}
                </p>
              )}
            </div>
          ))}
          <button
            className="btn"
            disabled={busy || loading || !preview.changes.length || !!preview.issues.length}
            onClick={async () => {
              if (
                await send('academicImport', { kind, mode, csv: review?.csv, token: preview.token })
              )
                setReview(undefined)
            }}
          >
            Apply validated changes
          </button>
        </section>
      )}
    </details>
  )
}

function MeetingForm({ meeting, instructors }: { meeting?: Slot; instructors: AcademicPerson[] }) {
  const { send, busy } = useApp()
  return (
    <form
      className="stack"
      onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        const values = fields(form)
        if (
          (await send(
            'meeting',
            {
              ...values,
              meeting: meeting?.id,
              revision: meeting?.revision,
              cancelled: !!values.cancelled,
            },
            meeting ? 'Class updated.' : 'Class added.',
          )) &&
          !meeting
        )
          form.reset()
      }}
    >
      <div className="pair">
        <label>
          Course
          <input name="course" defaultValue={meeting?.course} maxLength={100} required />
        </label>
        <label>
          Section
          <input name="section" defaultValue={meeting?.section} maxLength={100} required />
        </label>
      </div>
      <div className="pair">
        <label>
          Instructor
          <select name="instructor" required defaultValue={meeting?.instructor ?? ''}>
            <option value="">Choose an instructor</option>
            {instructors.map((person) => (
              <option key={person.id} value={person.id}>
                {accountLabel(person, 'Instructor')}
              </option>
            ))}
          </select>
        </label>
        <label>
          Type
          <select name="kind" defaultValue={meeting?.kind ?? 'Lecture'}>
            {classTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Date
        <input type="date" name="day" defaultValue={meeting?.day} required />
      </label>
      <div className="pair">
        <label>
          Start
          <input type="time" name="start" defaultValue={meeting?.start} required />
        </label>
        <label>
          End
          <input type="time" name="end" defaultValue={meeting?.end} required />
        </label>
      </div>
      {meeting && (
        <label className="check">
          <input type="checkbox" name="cancelled" defaultChecked={!!meeting.cancelled} />
          Class cancelled
        </label>
      )}
      <button className="btn" disabled={busy || !instructors.length}>
        {meeting ? 'Update class' : 'Add class'}
      </button>
    </form>
  )
}

function EnrollmentForm({
  enrollment,
  students,
}: {
  enrollment?: EnrollmentRange
  students: AcademicPerson[]
}) {
  const { send, busy } = useApp()
  return (
    <form
      className="stack"
      onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        const remove =
          (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'remove'
        if (remove && !window.confirm('Remove this enrollment range?')) return
        if (
          (await send(
            'enrollment',
            { ...fields(form), enrollment: enrollment?.id, revision: enrollment?.revision, remove },
            remove ? 'Enrollment removed.' : 'Enrollment saved.',
          )) &&
          !enrollment
        )
          form.reset()
      }}
    >
      <label>
        Student
        <select name="student" defaultValue={enrollment?.student ?? ''} required>
          <option value="">Choose a student</option>
          {students.map((person) => (
            <option key={person.id} value={person.id}>
              {accountLabel(person, 'Student')}
            </option>
          ))}
        </select>
      </label>
      <div className="pair">
        <label>
          Course
          <input name="course" defaultValue={enrollment?.course} maxLength={100} required />
        </label>
        <label>
          Section
          <input name="section" defaultValue={enrollment?.section} maxLength={100} required />
        </label>
      </div>
      <div className="pair">
        <label>
          Effective from
          <input
            type="date"
            name="effectiveFrom"
            defaultValue={enrollment?.effectiveFrom}
            required
          />
        </label>
        <label>
          Effective until
          <input
            type="date"
            name="effectiveUntil"
            defaultValue={enrollment?.effectiveUntil}
            required
          />
        </label>
      </div>
      <div className="row">
        <button className="btn" disabled={busy || !students.length}>
          Save enrollment
        </button>
        {enrollment && (
          <button className="link" value="remove" formNoValidate disabled={busy}>
            Remove enrollment
          </button>
        )}
      </div>
    </form>
  )
}

function DatedEnrollments({
  meeting,
  students,
  people,
}: {
  meeting: Slot
  students: string[]
  people: Map<string, AcademicPerson>
}) {
  const { send, busy } = useApp()
  if (!students.length) return null
  return (
    <section className="stack divider" aria-label="Dated enrollments">
      <h3>Dated enrollments</h3>
      <p>
        These enrollments are tied to this meeting. Review them before changing the course or
        section.
      </p>
      <ul>
        {students.map((student) => {
          const person = people.get(student)
          const name = person ? accountLabel(person, 'Student') : student
          return (
            <li key={student} className="row apart">
              <span>{name}</span>
              <button
                className="link"
                disabled={busy}
                aria-label={'Remove dated enrollment for ' + name}
                onClick={() => {
                  if (window.confirm('Remove this dated enrollment for ' + name + '?'))
                    void send(
                      'removeDatedEnrollment',
                      { meeting: meeting.id, revision: meeting.revision, student },
                      'Dated enrollment removed.',
                    )
                }}
              >
                Remove
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function EnrollmentList({
  people,
  enrollments,
}: {
  people: AcademicPerson[]
  enrollments: EnrollmentRange[]
}) {
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<number | 'new'>()
  const pageSize = 50
  const byId = new Map(people.map((person) => [person.id, person]))
  function label(id: string) {
    const person = byId.get(id)
    return person ? accountLabel(person, 'Student') : id
  }
  const term = filter.trim().toLowerCase()
  const filtered = term
    ? enrollments.filter((item) =>
        [label(item.student), item.course, item.section].join(' ').toLowerCase().includes(term),
      )
    : enrollments
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / pageSize) - 1))
  const first = currentPage * pageSize
  const shown = filtered.slice(first, first + pageSize)
  const students = people.filter((person) => person.role === 'Student')
  const toggle = (item: number | 'new') =>
    setEditing((current) => (current === item ? undefined : item))

  return (
    <section className="stack" aria-label="Enrollment ranges">
      <div className="sheet panel stack">
        <button className="link" aria-expanded={editing === 'new'} onClick={() => toggle('new')}>
          Add an enrollment
        </button>
        {editing === 'new' && <EnrollmentForm students={students} />}
        <label>
          Search enrollments
          <input
            type="search"
            value={filter}
            placeholder="Student, roll number, course or section"
            onChange={(event) => {
              setFilter(event.target.value)
              setPage(0)
            }}
          />
        </label>
        {!!filtered.length && (
          <div className="row apart">
            <button
              className="link"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              Previous
            </button>
            <small role="status">
              {first + 1}–{first + shown.length} of {filtered.length}
            </small>
            <button
              className="link"
              disabled={first + shown.length === filtered.length}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
            </button>
          </div>
        )}
        {!filtered.length && <p>No enrollment ranges found.</p>}
      </div>
      {shown.map((enrollment) => (
        <div className="sheet panel" key={enrollment.id}>
          <button
            className="link"
            aria-expanded={editing === enrollment.id}
            onClick={() => toggle(enrollment.id)}
          >
            {label(enrollment.student)} · {enrollment.course} · {enrollment.section} ·{' '}
            {date(enrollment.effectiveFrom)} to {date(enrollment.effectiveUntil)}
          </button>
          {editing === enrollment.id && (
            <EnrollmentForm
              key={enrollment.revision}
              enrollment={enrollment}
              students={people.filter(
                (person) => person.role === 'Student' || person.id === enrollment.student,
              )}
            />
          )}
        </div>
      ))}
    </section>
  )
}

export function CalendarAdmin() {
  const {
    sessions,
    academicPeople = [],
    enrollmentRanges = [],
    datedEnrollmentRecords = [],
  } = useApp()
  const [tab, show] = useState('Import')
  const [openMeeting, selectMeeting] = useState<number>()
  const instructors = academicPeople.filter((person) => person.role === 'Instructor')
  const people = new Map(academicPeople.map((person) => [person.id, person]))
  const datedByMeeting = new Map<number, string[]>()
  for (const record of datedEnrollmentRecords) {
    const students = datedByMeeting.get(record.meeting) ?? []
    students.push(record.student)
    datedByMeeting.set(record.meeting, students)
  }
  return (
    <section className="stack proposal">
      <h2>Academic calendar</h2>
      <div className="row">
        {['Import', 'Timetable', 'Enrollments'].map((option) => (
          <button
            key={option}
            className={option === tab ? 'btn' : 'link'}
            aria-pressed={option === tab}
            onClick={() => show(option)}
          >
            {option}
          </button>
        ))}
      </div>
      {tab === 'Import' && (
        <>
          <CampusIdentifiers people={academicPeople} />
          <AcademicImport people={academicPeople} />
        </>
      )}
      {tab === 'Timetable' && (
        <>
          <div className="sheet panel stack">
            <button
              className="link"
              aria-expanded={openMeeting === 0}
              onClick={() => selectMeeting(openMeeting === 0 ? undefined : 0)}
            >
              Add a class
            </button>
            {openMeeting === 0 && <MeetingForm instructors={instructors} />}
          </div>
          {sessions.map((meeting) => (
            <div className="sheet panel stack" key={meeting.id}>
              <button
                className="link"
                aria-expanded={openMeeting === meeting.id}
                onClick={() => selectMeeting(openMeeting === meeting.id ? undefined : meeting.id)}
              >
                {meeting.course} · {meeting.section} · {date(meeting.day)} · {meeting.start}
                {meeting.cancelled ? ' · Cancelled' : ''}
              </button>
              {openMeeting === meeting.id && (
                <>
                  <MeetingForm key={meeting.revision} meeting={meeting} instructors={instructors} />
                  <DatedEnrollments
                    meeting={meeting}
                    students={datedByMeeting.get(meeting.id) ?? []}
                    people={people}
                  />
                </>
              )}
            </div>
          ))}
        </>
      )}
      {tab === 'Enrollments' && (
        <EnrollmentList people={academicPeople} enrollments={enrollmentRanges} />
      )}
    </section>
  )
}

export function DemoClock() {
  const { now, busy, send } = useApp()
  return (
    <section className="stack proposal">
      <h2>Demo clock</h2>
      <p>Current sample campus time · {instant(now)} IST</p>
      <form
        className="sheet panel stack"
        onSubmit={(event) => {
          event.preventDefault()
          void send('advance', fields(event.currentTarget), 'Demo clock advanced.')
        }}
      >
        <label>
          New demo time
          <input type="datetime-local" name="now" min={now} required />
        </label>
        <small>Advancing the clock can close check-in and expire offers.</small>
        <button className="btn" disabled={busy}>
          Advance clock
        </button>
      </form>
    </section>
  )
}
