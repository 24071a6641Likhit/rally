import { z } from 'zod'
import { check } from './attendance.mjs'
import { canManageEvent } from './clubs.mjs'

const id = z.number().int().positive()
const filters = z.object({
  event: id.optional(),
  session: id.optional(),
  from: z.iso.date().optional(),
  until: z.iso.date().optional(),
  format: z.enum(['json', 'csv']).default('json'),
})

function overlaps(start, end, filter) {
  return (
    (!filter.from || end > filter.from + 'T00:00') &&
    (!filter.until || start.slice(0, 10) <= filter.until)
  )
}

function counts(db, event, filter, session = null) {
  const registrations = db.one(
    `SELECT count(*) n FROM roster r WHERE r.event=? AND (? IS NULL OR EXISTS(
    SELECT 1 FROM places p WHERE p.registration=r.id AND p.round=? AND p.status='Confirmed'))`,
    event.id,
    session,
    session,
  ).n
  const incompleteTeams = db.one(
    `SELECT count(*) n FROM teams t WHERE t.event=? AND
    (SELECT count(*) FROM roster r WHERE r.team=t.id AND r.duty='Participant') < ? AND
    (? IS NULL OR EXISTS(SELECT 1 FROM roster r JOIN places p ON p.registration=r.id
      WHERE r.team=t.id AND p.round=? AND p.status='Confirmed'))`,
    event.id,
    event.minimum,
    session,
    session,
  ).n
  const submissions = db.one(
    'SELECT count(*) n FROM projects WHERE event=? AND (? IS NULL OR round=?)',
    event.id,
    session,
    session,
  ).n
  const arrivals = db.one(
    `SELECT count(DISTINCT r.student) total,
      count(DISTINCT CASE WHEN (? IS NULL OR a.arrival>=?) AND (? IS NULL OR substr(a.arrival,1,10)<=?) THEN r.student END) inRange
    FROM scans a JOIN places p ON p.id=a.place
    JOIN roster r ON r.id=p.registration WHERE r.event=? AND a.revoked IS NULL AND (? IS NULL OR p.round=?)`,
    filter.from ?? null,
    filter.from ? filter.from + 'T00:00' : null,
    filter.until ?? null,
    filter.until ?? null,
    event.id,
    session,
    session,
  )
  const { intended, acknowledged } = db.one(
    `SELECT count(*) intended,count(r.acknowledged) acknowledged
    FROM event_alerts a JOIN alert_recipients r ON r.alert=a.id WHERE a.event=? AND a.published IS NOT NULL
    AND a.supersededBy IS NULL AND a.cancelled IS NULL AND (? IS NULL OR a.round=?)`,
    event.id,
    session,
    session,
  )
  return {
    registrations,
    incompleteTeams,
    submissions,
    arrivals: arrivals.total,
    arrivalsInRange: filter.from || filter.until ? arrivals.inRange : null,
    intended,
    acknowledged,
  }
}

export function clubReport(db, actor, input) {
  const filter = filters.parse(input)
  check(actor.role === 'Organizer' && actor.workspaceId, 'Choose an organizer workspace.', 403)
  check(
    !filter.from || !filter.until || filter.from <= filter.until,
    'Choose an end date on or after the start date.',
    400,
  )
  const events = db
    .all(
      `SELECT * FROM events WHERE clubId=? AND status IN ('Live','Ended','Archived','Cancelled')
    AND (? IS NULL OR id=?) ORDER BY day,start,id`,
      actor.workspaceId,
      filter.event ?? null,
      filter.event ?? null,
    )
    .filter((event) => canManageEvent(db, actor, event))
  if (filter.event) check(events.length, 'Event report unavailable.', 404)
  const rows = events.flatMap((event) => {
    const sessions = db.all(
      'SELECT id,label,begins,ends FROM rounds WHERE event=? ORDER BY begins,id',
      event.id,
    )
    const matching = sessions.filter(
      ({ id, begins, ends }) =>
        (!filter.session || id === filter.session) && overlaps(begins, ends, filter),
    )
    const eventStart = sessions[0]?.begins ?? event.day + 'T' + event.start
    const eventEnd = sessions.reduce(
      (end, session) => (session.ends > end ? session.ends : end),
      (event.endDay || event.day) + 'T' + event.end,
    )
    const scope = filter.session
      ? matching
      : !filter.from && !filter.until
        ? [null]
        : matching.length
          ? [null]
          : []
    return scope.map((session) => ({
      event: event.id,
      title: event.title,
      status: event.status,
      scope: session ? 'Session totals' : 'Event totals',
      session: session?.label ?? '',
      eventStart,
      eventEnd,
      sessionStart: session?.begins ?? '',
      sessionEnd: session?.ends ?? '',
      matchingSessions: matching.map(({ label, begins, ends }) => ({ label, begins, ends })),
      from: filter.from ?? '',
      until: filter.until ?? '',
      capacity: session ? null : event.capacity,
      ...counts(db, event, filter, session?.id),
    }))
  })
  return { rows, format: filter.format }
}

export function reportCsv(rows) {
  const headings = [
    'Event ID',
    'Event',
    'Status',
    'Totals scope',
    'Session',
    'Event starts (IST)',
    'Event ends (IST)',
    'Session starts (IST)',
    'Session ends (IST)',
    'Matching scheduled sessions (IST)',
    'Filter from (IST)',
    'Filter through (IST)',
    'Event capacity',
    'Registrations',
    'Incomplete teams',
    'Submissions',
    'Unique verified arrivals',
    'Unique verified arrivals on filtered dates',
    'Alert recipients',
    'Acknowledgments',
  ]
  const quote = (value) => {
    let text = String(value ?? '')
    if (/^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text
    return '"' + text.replaceAll('"', '""') + '"'
  }
  return (
    [
      headings,
      ...rows.map((row) => [
        row.event,
        row.title,
        row.status,
        row.scope,
        row.session,
        row.eventStart,
        row.eventEnd,
        row.sessionStart,
        row.sessionEnd,
        row.matchingSessions
          .map(({ label, begins, ends }) => `${label} (${begins} to ${ends})`)
          .join('\n'),
        row.from,
        row.until,
        row.capacity,
        row.registrations,
        row.incompleteTeams,
        row.submissions,
        row.arrivals,
        row.arrivalsInRange,
        row.intended,
        row.acknowledged,
      ]),
    ]
      .map((record) => record.map(quote).join(','))
      .join('\r\n') + '\r\n'
  )
}
