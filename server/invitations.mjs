import { z } from 'zod'
import { check, clock } from './attendance.mjs'
import { site } from './sites.mjs'

// Search and delivery share eligibility checks. A hit never reserves a seat.
export function candidates(db, actor, team, { query, student, event }) {
  const { row, cfg } = openTeamForInvitation(db, actor, team, event)
  const now = clock(db)
  const match = student
    ? 'p.id=?'
    : '(instr(lower(p.name),lower(?)) > 0 OR lower(substr(p.id,-8))=lower(?))'
  const value = student || z.string().trim().min(1).max(100).parse(query)
  const people = db.all(
    `SELECT p.id,p.name FROM people p JOIN identities a ON a.person=p.id
    WHERE p.role='Student' AND (a.verifiedAt IS NOT NULL OR (? AND a.email=p.id||'@rally.example')
      OR (? AND a.email LIKE '%@rally.example')) AND p.id<>? AND ${match}
    AND (? OR p.id IN (SELECT value FROM json_each(?)))
    AND NOT EXISTS (SELECT 1 FROM roster WHERE event=? AND student=p.id)
    AND NOT EXISTS (SELECT 1 FROM invites i LEFT JOIN email_invites m ON m.requestId=i.requestId
      WHERE i.team=? AND i.student=p.id AND (m.id IS NULL OR (m.revoked IS NULL AND m.expires>?)))
    ORDER BY p.name COLLATE NOCASE,p.id LIMIT 12`,
    Number(db.simulated), Number(!!(db.inAppOnly || db.pilotDirectory)), actor.id, value, ...(student ? [] : [value]), Number(cfg.visibility === 'Public'),
    JSON.stringify(cfg.audience), row.id, team, now,
  )
  return { people, teamName: row.teamName }
}

export function openTeamForInvitation(db, actor, team, event) {
  check(actor?.role === 'Student')
  const row = db.one(
    `SELECT e.*,s.closed,s.ends,t.name teamName,
    (SELECT count(*) FROM roster WHERE team=t.id) size,
    (SELECT count(*) FROM roster WHERE event=e.id) taken
    FROM teams t JOIN events e ON e.id=t.event JOIN rounds s ON s.event=e.id AND s.primaryRound=1
    JOIN roster r ON r.team=t.id AND r.student=t.captain
    WHERE t.id=? AND t.captain=?`,
    z.coerce.number().int().positive().parse(team),
    actor.id,
  )
  check(row && (!event || row.id === event))
  const { cfg } = site(db, row.id)
  const now = clock(db)
  check(
    row.status === 'Live' && !row.closed && now >= cfg.opens && now < (row.deadline || row.ends),
    'Registration is closed.',
    409,
  )
  check(row.size < row.maximum && row.taken < row.capacity, 'No places left.', 409)
  return { row, cfg }
}
