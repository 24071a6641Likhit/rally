import {
  eligible,
  conflicts,
  pass,
  clock,
  rowsSQL,
  instructorView,
} from './attendance.mjs'
import { extraView, site, permitted } from './sites.mjs'
import { summaries } from './drafts.mjs'
import { academicState } from './academic.mjs'
import { alertRecipientAllowed, alertReports, deliveryActive } from './event-alerts.mjs'
import { sentEmailInvites } from './email-invites.mjs'
import { canManageEvent, canVerifyEvent, noticeVisible, workspaceActor, workspaceState } from './clubs.mjs'
export function snapshot(db, actor) {
  if (!actor.workspaceId && !actor.personalWorkspace) actor = workspaceActor(db, actor)
  const { all } = db
  const clubs = workspaceState(db, actor)
  const identity = db.one(
    'SELECT email,verifiedAt,profile,revision,requested FROM identities WHERE person=?',
    actor.id,
  )
  const directoryRoles = actor.role === 'Organizer' ? ['Student'] : []
  const accounts = directoryRoles.length
    ? all(
        `SELECT id,name,role,club FROM people WHERE role IN (${directoryRoles.map(() => '?')}) ORDER BY name`,
        ...directoryRoles,
      )
    : []
  const now = clock(db)
  const notices = all(
    `SELECT n.*,a.subject,a.supersededBy,a.kind,a.audience,a.round,a.cancelled,r.acknowledged FROM notices n
      LEFT JOIN event_alerts a ON a.id=n.alertId LEFT JOIN alert_recipients r ON r.alert=n.alertId AND r.person=n.recipient
      WHERE n.recipient=? ORDER BY n.id DESC`,
    actor.id,
  ).filter((notice) => notice.alertId ? alertRecipientAllowed(db, notice, actor.id) : noticeVisible(db, actor, notice))
    .map((notice) => notice.alertId ? { ...notice, obsolete: !deliveryActive(db, notice, now) } : notice)
  const state = {
    actor,
    ...clubs,
    profile: identity && {
      ...JSON.parse(identity.profile),
      email: identity.email,
      verifiedAt: identity.verifiedAt,
      revision: identity.revision,
      requested: identity.requested,
    },
    simulated: db.simulated,
    inAppOnly: !!db.inAppOnly,
    drafts: actor.role === 'Organizer' ? summaries(db, actor, clubs.workspace?.canCreate) : [],
    saved: [],
    accounts,
    notices,
    now,
    events: [],
    teams: [],
    roster: [],
    sessions: [],
    invites: [],
    emailInvites: [],
    classes: [],
  }
  if (actor.role === 'Administrator')
    return {
      ...state,
      ...academicState(db),
      sessions: all('SELECT * FROM meetings ORDER BY day,start'),
      users: all(`SELECT id,name,role,club,email,requested,revision,verifiedAt
    FROM people JOIN identities ON person=id ORDER BY created DESC, name`),
    }
  if (actor.role === 'Member') return state
  if (actor.role === 'Instructor') return { ...state, classes: instructorView(db, actor) }
  const student = actor.role === 'Student'
  const organizer = actor.role === 'Organizer'
  if (student)
    state.sessions = all(
      'SELECT m.* FROM meetings m JOIN dated_enrollments n ON m.id=n.meeting WHERE n.student=? AND m.cancelled=0 ORDER BY day,start',
      actor.id,
    )
  const hits = (p) =>
    student
      ? conflicts(db, actor.id, p).map(({ title, event, begins, ends, id }) => ({
          title,
          event,
          begins,
          ends,
          id,
        }))
      : []
  state.events = all(
    `SELECT e.*, (SELECT count(*) FROM roster WHERE event=e.id) taken FROM events e
     WHERE e.status!='Deleted' ORDER BY day,start`,
  )
    .filter((e) =>
      student
        ? ['Live', 'Cancelled', 'Ended', 'Archived'].includes(e.status) &&
          permitted(db, e, actor.id, site(db, e.id).cfg)
        : canManageEvent(db, actor, e) ||
          (canVerifyEvent(db, actor, e) && ['Live', 'Ended'].includes(e.status)),
    )
    .map((e) => {
      const rounds = all(
        'SELECT * FROM rounds WHERE event=? ORDER BY primaryRound DESC,begins',
        e.id,
      )
      const first = rounds[0]
      const canManage = organizer && canManageEvent(db, actor, e)
      const canVerify = !student && canVerifyEvent(db, actor, e)
      if (canVerify && !canManage)
        return {
          id: e.id, clubId: e.clubId, club: e.club, title: e.title, status: e.status,
          canManage: false, canVerify: true, site: { slug: '' },
          rounds: rounds.map(({ id, label, venue, begins, ends, mode, closed }) =>
            ({ id, label, venue, begins, ends, mode, closed })),
        }
      const rec = site(db, e.id)
      return {
        ...e,
        canManage,
        canVerify,
        assignments: canManage
          ? all('SELECT person,role FROM event_assignments WHERE event=? ORDER BY person', e.id)
          : [],
        ...extraView(db, actor, e, rec),
        ...(canManage && { alerts: alertReports(db, e.id) }),
        rounds: rounds.map((s) => ({ ...s, hits: hits({ ...s, id: 0 }) })),
        available:
          e.status === 'Live' &&
          first && !first.closed &&
          now >= rec.cfg.opens &&
          now < (e.deadline || first.ends),
      }
    })
  const visible = new Set(state.events.map((e) => e.id))
  const managed = new Set(state.events.filter((event) => event.canManage).map((event) => event.id))
  if (student) {
    state.emailInvites = sentEmailInvites(db, actor, now)
    state.saved = all('SELECT event FROM bookmarks WHERE student=?', actor.id)
      .map((x) => x.event)
      .filter((id) => visible.has(id))
  }
  if (student || organizer) {
    state.teams = all(
      `SELECT t.*,count(r.id) size,group_concat(p.name,', ') members,max(r.student=?) mine
 FROM teams t JOIN roster r ON r.team=t.id JOIN people p ON p.id=r.student
 WHERE t.event IN (SELECT value FROM json_each(?)) GROUP BY t.id`,
      student ? actor.id : '',
      JSON.stringify(Array.from(student ? visible : managed)),
    )
      .filter((t) => !student || t.public || t.mine)
      .map((t) => ({
        ...t,
        code: t.mine ? t.code : null,
        memberList: t.mine
          ? all(
              'SELECT p.id,p.name FROM roster r JOIN people p ON p.id=r.student WHERE r.team=? ORDER BY r.id',
              t.id,
            )
          : undefined,
        members: t.mine || managed.has(t.event) ? t.members : null,
      }))
    if (student)
      state.invites = all(
        `SELECT i.*,t.event,t.name,c.name captainName,p.name studentName FROM invites i JOIN teams t ON i.team=t.id
      JOIN people c ON c.id=t.captain JOIN people p ON p.id=i.student LEFT JOIN email_invites m ON m.requestId=i.requestId
      WHERE (i.student=? OR t.captain=?) AND (m.id IS NULL OR (m.revoked IS NULL AND m.expires>?))`,
        actor.id,
        actor.id,
        now,
      )
  }
  state.invites = state.invites.filter((i) =>
    state.events.some((e) => e.id === i.event && e.available),
  )
  state.roster = all(
    `SELECT r.*,p.name,coalesce(academic.value,nullif(trim(json_extract(i.profile,'$.rollNumber')),'')) rollNumber
    FROM roster r JOIN people p ON r.student=p.id LEFT JOIN identities i ON i.person=r.student
    LEFT JOIN academic_identifiers academic ON academic.person=r.student AND academic.kind='Student'
    WHERE r.event IN (SELECT value FROM json_each(?)) AND (?=0 OR r.student=?)`,
    JSON.stringify(state.events.filter((event) => student || event.canVerify).map((event) => event.id)),
    Number(student), actor.id,
  )
    .map((r) => {
      const ready = eligible(db, r)
      const places = all(rowsSQL + ' WHERE p.registration=? ORDER BY s.begins', r.id).map((p) => {
        const scan = db.one('SELECT id,arrival,revoked,method,venue FROM scans WHERE place=?', p.id)
        const allowed =
          ready &&
          p.status === 'Confirmed' &&
          ['In person', 'Hybrid'].includes(p.mode) &&
          !p.closed &&
          p.eventStatus === 'Live' &&
          now < p.ends &&
          !scan
        return {
          ...p,
          scan,
          code: allowed && student ? pass(db, p) : undefined,
          canScan: allowed && p.begins <= now,
          hits: hits(p),
        }
      })
      return { ...r, ready, places }
    })
  return state
}
