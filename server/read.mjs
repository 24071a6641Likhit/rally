export function clashes(store, row) {
  return store.all(
    `SELECT s.*,
    max(s.start,?) AS overlapStart, min(s.end,?) AS overlapEnd
    FROM sessions s JOIN events e ON e.day=s.day
    WHERE e.id=? AND s.student=? AND s.start < ? AND s.end > ?
    ORDER BY s.start`,
    row.start,
    row.end,
    row.event,
    row.student,
    row.end,
    row.start,
  )
}

export function ready(store, row) {
  return (
    !row.team ||
    store.one(
      `SELECT count(*)>=min(e.minimum) ok
    FROM roster r JOIN events e ON e.id=r.event WHERE r.team=?`,
      row.team,
    ).ok === 1
  )
}

export function snapshot(store, actor) {
  const { all, one } = store
  const accounts = all('SELECT * FROM people')
  const events = all(
    `SELECT e.*, (SELECT count(*) FROM roster WHERE event=e.id) taken
    FROM events e WHERE status IN ('Live','Ended') OR owner=? OR ?='Reviewer' ORDER BY day,start`,
    actor.id,
    actor.role,
  )
  const notices = all('SELECT * FROM notices WHERE recipient=? ORDER BY id DESC', actor.id)
  const teams = all(
    `SELECT t.*,count(r.id) size,group_concat(p.name,', ') members,
    max(r.student=?) mine FROM teams t JOIN roster r ON r.team=t.id JOIN people p ON p.id=r.student
    JOIN events e ON t.event=e.id GROUP BY t.id HAVING t.public=1 OR mine OR e.owner=?`,
    actor.id,
    actor.id,
  ).map((t) => ({
    ...t,
    code: t.mine ? t.code : null,
    members:
      t.mine || events.some((e) => e.id === t.event && e.owner === actor.id) ? t.members : null,
  }))
  const roster = all(
    `SELECT r.*,p.name FROM roster r JOIN people p ON r.student=p.id
     JOIN events e ON r.event=e.id WHERE r.student=? OR e.owner=? OR ?='Reviewer'`,
    actor.id,
    actor.id,
    actor.role,
  ).map((r) => ({
    ...r,
    ready: ready(store, r),
    conflicts: r.student === actor.id ? clashes(store, r) : [],
  }))
  const sessions = all('SELECT * FROM sessions WHERE student=? ORDER BY day,start', actor.id)
  const requests = all(
    `SELECT a.*,r.event,r.student,r.start dutyStart,r.end dutyEnd,r.present,r.duty,p.name,
    s.course,s.kind,s.start,s.end,s.day,s.instructor,max(r.start,s.start) overlapStart,min(r.end,s.end) overlapEnd
    FROM requests a JOIN roster r ON r.id=a.registration JOIN sessions s ON s.id=a.session
    JOIN people p ON p.id=r.student
    WHERE r.student=? OR ?='Reviewer' OR (s.instructor=? AND a.status IN ('Approved','Partial'))
    ORDER BY a.id DESC`,
    actor.id,
    actor.role,
    actor.id,
  ).map((q) => {
    const log = all(
      `SELECT h.*,p.name FROM history h JOIN people p ON p.id=h.actor
      WHERE h.request=? ORDER BY h.id`,
      q.id,
    )
    if (actor.role === 'Reviewer') {
      const { outcome, explanation, correction, recorded, ...permission } = q
      return {
        ...permission,
        log: log.filter(
          (l) => l.detail.startsWith('Submitted ·') || l.detail.startsWith('Permission ·'),
        ),
      }
    }
    return { ...q, log }
  })
  // Organizers receive permission states only, never courses or grading decisions.
  const progress = all(
    `SELECT a.registration,a.status FROM requests a JOIN roster r ON r.id=a.registration
    JOIN events e ON r.event=e.id WHERE e.owner=?`,
    actor.id,
  )
  return { actor, accounts, events, notices, teams, roster, sessions, requests, progress }
}
