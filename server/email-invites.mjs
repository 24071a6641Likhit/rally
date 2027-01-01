import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import { check, clock } from './attendance.mjs'
import { openTeamForInvitation } from './invitations.mjs'
import { permitted, site } from './sites.mjs'
import { mailFailure } from './event-alerts.mjs'

const id = z.number().int().positive()
const address = z.string().trim().toLowerCase().pipe(z.email().max(254))
const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/)
const digest = (token) => createHash('sha256').update(token).digest('hex')
const lookup = `SELECT m.*,t.event,t.captain,t.name teamName,e.status eventStatus,e.deadline,s.ends,s.closed,
  e.title eventName,p.name captainName,s.begins
  FROM email_invites m JOIN teams t ON t.id=m.team JOIN events e ON e.id=t.event
  JOIN people p ON p.id=t.captain
  JOIN rounds s ON s.event=e.id AND s.primaryRound=1`

export const emailInviteActions = ['inviteEmail', 'claimEmailInvite', 'withdrawEmailInvite']

export function installEmailInvites(db) {
  const hasSendHistory = db.one(
    "SELECT 1 FROM sqlite_master WHERE type='table' AND name='email_invite_sends'",
  )
  db.db.exec(`CREATE TABLE IF NOT EXISTS email_invites (
    id INTEGER PRIMARY KEY AUTOINCREMENT, team INTEGER NOT NULL REFERENCES teams ON DELETE CASCADE,
    author TEXT NOT NULL REFERENCES people, email TEXT NOT NULL, tokenHash TEXT NOT NULL UNIQUE,
    pendingToken TEXT, expires TEXT NOT NULL, created INTEGER NOT NULL, revoked TEXT,
    claimedBy TEXT REFERENCES people, requestId TEXT UNIQUE, status TEXT NOT NULL DEFAULT 'Queued',
    attempts INTEGER NOT NULL DEFAULT 0, nextAttempt INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS email_invites_team ON email_invites(team,email);
  CREATE INDEX IF NOT EXISTS email_invites_mail ON email_invites(status,nextAttempt);
  CREATE INDEX IF NOT EXISTS email_invites_expiry ON email_invites(expires) WHERE revoked IS NULL;
  CREATE TABLE IF NOT EXISTS email_invite_sends (author TEXT NOT NULL, created INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS email_invite_send_rate ON email_invite_sends(author,created);
  CREATE TRIGGER IF NOT EXISTS email_invite_request_added AFTER INSERT ON invites BEGIN
    UPDATE email_invites SET requestId=NEW.requestId,claimedBy=NEW.student WHERE id=(
      SELECT id FROM email_invites WHERE team=NEW.team AND revoked IS NULL AND requestId IS NULL
      AND email=(SELECT email FROM identities WHERE person=NEW.student) ORDER BY id DESC LIMIT 1
    );
  END;
  CREATE TRIGGER IF NOT EXISTS email_invite_request_removed AFTER DELETE ON invites BEGIN
    UPDATE email_invites SET revoked=coalesce(revoked,(SELECT clock FROM config),datetime('now')),
      pendingToken=NULL, status=CASE WHEN status IN ('Queued','Sending') THEN 'Suppressed' ELSE status END
    WHERE revoked IS NULL AND (requestId=OLD.requestId OR
      (team=OLD.team AND email=(SELECT email FROM identities WHERE person=OLD.student)));
  END;`)
  if (!hasSendHistory)
    db.run(
      'INSERT INTO email_invite_sends SELECT author,created FROM email_invites WHERE created>?',
      Date.now() - 3600000,
    )
  // Suppressed sends from earlier versions can be replaced without touching the in-app request.
  db.run(
    `UPDATE email_invites SET revoked=?,requestId=NULL,claimedBy=NULL
    WHERE status='Suppressed' AND revoked IS NULL`,
    clock(db),
  )
  // Link existing requests and preserve invitations that have not been opened yet.
  db.run(`UPDATE email_invites AS m SET requestId=i.requestId,claimedBy=i.student
    FROM invites i JOIN identities a ON a.person=i.student WHERE m.team=i.team AND m.email=a.email
      AND m.revoked IS NULL AND m.requestId IS NULL AND NOT EXISTS (SELECT 1 FROM email_invites WHERE requestId=i.requestId)
      AND m.id=(SELECT max(id) FROM email_invites WHERE team=i.team AND email=a.email AND revoked IS NULL)`)
}

export function revokeTeamEmailInvites(db, team, now) {
  db.run(
    `UPDATE email_invites SET revoked=?,pendingToken=NULL,
    status=CASE WHEN status IN ('Queued','Sending') THEN 'Suppressed' ELSE status END
    WHERE team=? AND revoked IS NULL`,
    now,
    team,
  )
}

function open(item, now) {
  return (
    item &&
    !item.revoked &&
    item.eventStatus === 'Live' &&
    !item.closed &&
    item.expires > now &&
    (item.deadline || item.ends) > now
  )
}

function recipientCanJoin(db, item, person) {
  const { cfg } = site(db, item.event)
  return (
    permitted(db, { id: item.event }, person ?? '', cfg) &&
    !db.one('SELECT 1 FROM roster WHERE event=? AND student=?', item.event, person ?? '')
  )
}

export function clearExpiredInviteLinks(db, now) {
  db.run(`UPDATE email_invites AS m SET expires=min(m.expires,coalesce(e.deadline,s.ends))
    FROM teams t JOIN events e ON e.id=t.event JOIN rounds s ON s.event=e.id AND s.primaryRound=1
    WHERE m.team=t.id AND m.revoked IS NULL AND coalesce(e.deadline,s.ends)<m.expires`)
  db.run(
    `UPDATE email_invites AS m SET revoked=?,pendingToken=NULL,
    status=CASE WHEN m.status IN ('Queued','Sending') THEN 'Suppressed' ELSE m.status END
    FROM teams t JOIN events e ON e.id=t.event JOIN rounds s ON s.event=e.id AND s.primaryRound=1
    WHERE m.team=t.id AND m.revoked IS NULL AND (m.expires<=? OR e.status!='Live' OR s.closed IS NOT NULL)`,
    now,
    now,
  )
  db.run(
    `DELETE FROM invites WHERE requestId IN (SELECT requestId FROM email_invites WHERE expires<=? OR revoked IS NOT NULL)`,
    now,
  )
}

export function changeEmailInvite(db, actor, body, now) {
  check(actor.role === 'Student')
  if (body.action === 'inviteEmail') {
    const { event, team, email } = z.object({ event: id, team: id, email: address }).parse(body)
    check(!email.endsWith('@rally.example'), 'Use Rally search to invite a demo account.', 400)
    const { row, cfg } = openTeamForInvitation(db, actor, team, event)
    clearExpiredInviteLinks(db, now)
    const ownEmail = db.one('SELECT email FROM identities WHERE person=?', actor.id)?.email
    check(ownEmail && ownEmail !== email, 'Enter a classmate’s email address.', 400)
    const recipient = db.one('SELECT person FROM identities WHERE email=?', email)?.person
    check(
      cfg.visibility === 'Public' || cfg.audience.includes(recipient),
      'For restricted events, the invited account must already have access.',
      409,
    )
    const active = db.one(
      `SELECT id FROM email_invites WHERE team=? AND email=? AND revoked IS NULL AND expires>?`,
      team,
      email,
      now,
    )
    if (active) return { message: 'An email invitation is already pending.' }
    const created = Date.now()
    check(
      db.one(
        'SELECT count(*) n FROM email_invite_sends WHERE author=? AND created>?',
        actor.id,
        created - 3600000,
      ).n < 10,
      'Too many email invitations. Try again in an hour.',
      429,
    )
    const tomorrow = new Date(Date.parse(now + 'Z') + 86400000).toISOString().slice(0, 16)
    const expires = [tomorrow, row.deadline || row.ends].sort()[0]
    const token = randomBytes(32).toString('hex')
    const existing =
      recipient &&
      db.one('SELECT student,requestId FROM invites WHERE team=? AND student=?', team, recipient)
    db.run('DELETE FROM email_invite_sends WHERE created<=?', created - 3600000)
    db.run('INSERT INTO email_invite_sends(author,created) VALUES(?,?)', actor.id, created)
    db.run(
      'INSERT INTO email_invites(team,author,email,tokenHash,pendingToken,expires,created,claimedBy,requestId) VALUES(?,?,?,?,?,?,?,?,?)',
      team,
      actor.id,
      email,
      digest(token),
      token,
      expires,
      created,
      existing?.student ?? null,
      existing?.requestId ?? null,
    )
    return { message: 'Email invitation queued.' }
  }
  if (body.action === 'withdrawEmailInvite') {
    const { invitation } = z.object({ invitation: id }).parse(body)
    const item = db.one(lookup + ' WHERE m.id=?', invitation)
    check(item?.captain === actor.id, 'Invitation unavailable.', 404)
    db.run(
      `UPDATE email_invites SET revoked=?,pendingToken=NULL,
      status=CASE WHEN status IN ('Queued','Sending') THEN 'Suppressed' ELSE status END WHERE id=?`,
      now,
      item.id,
    )
    if (item.requestId) db.run('DELETE FROM invites WHERE requestId=?', item.requestId)
    return { message: 'Email invitation withdrawn.' }
  }
  const { token } = z.object({ token: tokenSchema }).parse(body)
  const item = db.one(lookup + ' WHERE m.tokenHash=?', digest(token))
  const identity = db.one('SELECT email,verifiedAt FROM identities WHERE person=?', actor.id)
  check(
    open(item, now) &&
      identity?.verifiedAt != null &&
      identity.email === item.email &&
      recipientCanJoin(db, item, actor.id),
    'This invitation is unavailable. Use a verified Rally account for the invited address.',
    404,
  )
  const captain = db.one('SELECT * FROM people WHERE id=?', item.captain)
  openTeamForInvitation(db, captain, item.team, item.event)
  if (item.claimedBy) {
    check(
      item.claimedBy === actor.id &&
        db.one('SELECT 1 FROM invites WHERE requestId=?', item.requestId),
      'This invitation is no longer pending.',
      409,
    )
    return { event: item.event }
  }
  clearExpiredInviteLinks(db, now)
  const existing = db.one(
    'SELECT requestId FROM invites WHERE team=? AND student=?',
    item.team,
    actor.id,
  )
  if (existing) {
    db.run(
      'UPDATE email_invites SET claimedBy=?,requestId=? WHERE id=?',
      actor.id,
      existing.requestId,
      item.id,
    )
    return { event: item.event }
  }
  const requestId = randomBytes(16).toString('hex')
  db.run(
    'INSERT INTO invites(team,student,requestId) VALUES(?,?,?)',
    item.team,
    actor.id,
    requestId,
  )
  db.run(
    'UPDATE email_invites SET claimedBy=?,requestId=? WHERE id=?',
    actor.id,
    requestId,
    item.id,
  )
  return { event: item.event }
}

export function sentEmailInvites(db, actor, now) {
  return db.all(
    `SELECT m.id,m.team,t.event,t.name,CASE WHEN m.author=t.captain THEN m.email END email,
      min(m.expires,coalesce(e.deadline,s.ends)) expires,m.status mailStatus
    FROM email_invites m JOIN teams t ON t.id=m.team
    JOIN events e ON e.id=t.event JOIN rounds s ON s.event=e.id AND s.primaryRound=1
    WHERE t.captain=? AND e.status='Live' AND s.closed IS NULL AND m.revoked IS NULL AND min(m.expires,coalesce(e.deadline,s.ends))>? AND (m.claimedBy IS NULL OR
      EXISTS(SELECT 1 FROM invites WHERE requestId=m.requestId)) ORDER BY m.id DESC`,
    actor.id,
    now,
  )
}

function canDeliver(db, item) {
  if (!open(item, clock(db))) return false
  const captain = db.one('SELECT * FROM people WHERE id=?', item.captain)
  try {
    openTeamForInvitation(db, captain, item.team, item.event)
  } catch (error) {
    if ([403, 409].includes(error.status)) return false
    throw error
  }
  const person = db.one('SELECT person FROM identities WHERE email=?', item.email)?.person
  return !!item.pendingToken && recipientCanJoin(db, item, person)
}

export async function drainInviteMail(db, { origin, deliverInvite, limit = 25, changed }) {
  let processed = false
  for (let i = 0; i < limit; i++) {
    const item = await db.write(() => {
      const next = db.one(
        lookup + " WHERE m.status='Queued' AND m.nextAttempt<=? ORDER BY m.id LIMIT 1",
        Date.now(),
      )
      if (!next) return
      const allowed = canDeliver(db, next)
      if (allowed)
        db.run("UPDATE email_invites SET status='Sending',attempts=attempts+1 WHERE id=?", next.id)
      else
        db.run(
          `UPDATE email_invites SET status='Suppressed',revoked=?,pendingToken=NULL,
        requestId=NULL,claimedBy=NULL WHERE id=?`,
          clock(db),
          next.id,
        )
      return { ...next, allowed }
    })
    if (!item) break
    processed = true
    if (!item.allowed) continue
    let status = 'Accepted'
    try {
      const delivery = await deliverInvite({
        address: item.email,
        team: item.teamName,
        captain: item.captainName,
        event: item.eventName,
        begins: item.begins,
        expires: item.expires,
        link: origin + '/?view=Requests&club=personal#invite=' + item.pendingToken,
        id: item.id,
      })
      if (delivery?.local) status = 'Test mailbox'
    } catch (error) {
      status = mailFailure(error, item.attempts + 1)
    }
    await db.write(() => db.run(
      `UPDATE email_invites SET status=?,nextAttempt=?,pendingToken=CASE WHEN ?='Queued' THEN pendingToken END
      WHERE id=? AND status='Sending'`,
      status,
      Date.now() + 30000 * 2 ** item.attempts,
      status,
      item.id,
    ))
  }
  if (processed) changed?.()
}
