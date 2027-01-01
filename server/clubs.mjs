import { z } from 'zod'
import { createHash } from 'node:crypto'
import { image, schema } from '../shared/site.js'
import { check } from './attendance.mjs'

const id = z.number().int().positive()
const personId = z.string().trim().min(1).max(100)
const text = (max) => z.string().trim().min(1).max(max)
const optional = (max) => z.string().trim().max(max)
const memberRole = z.enum(['Lead', 'Organizer', 'Member'])
const eventRole = z.enum(['Organizer', 'Verifier'])
const identifier = z.object({ club: id })

export const clubActions = [
  'clubCreate',
  'clubMember',
  'clubAssign',
  'clubSettings',
  'clubAnnounce',
  'clubTemplate',
]

export function installClubs(db) {
  db.write(() => {
    db.db.exec(`
      CREATE TABLE IF NOT EXISTS clubs (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, contact TEXT NOT NULL DEFAULT '',
        logo TEXT NOT NULL DEFAULT '', accent TEXT NOT NULL DEFAULT 'Pine',
        eventCopy TEXT NOT NULL DEFAULT '', revision INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE IF NOT EXISTS club_members (
        club INTEGER REFERENCES clubs, person TEXT REFERENCES people, role TEXT NOT NULL,
        PRIMARY KEY(club,person)
      );
      CREATE INDEX IF NOT EXISTS member_person ON club_members(person,club);
      CREATE TABLE IF NOT EXISTS event_assignments (
        event INTEGER REFERENCES events, person TEXT REFERENCES people, role TEXT NOT NULL,
        PRIMARY KEY(event,person)
      );
      CREATE INDEX IF NOT EXISTS assignment_person ON event_assignments(person,event);
      CREATE TABLE IF NOT EXISTS club_announcements (
        id INTEGER PRIMARY KEY, club INTEGER REFERENCES clubs, author TEXT REFERENCES people,
        message TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS club_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT, club INTEGER REFERENCES clubs, name TEXT NOT NULL COLLATE NOCASE,
        tagline TEXT NOT NULL, description TEXT NOT NULL, rules TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
        UNIQUE(club,name)
      );
    `)
    if (!db.all('PRAGMA table_info(events)').some((column) => column.name === 'clubId')) {
      db.db.exec(`
        ALTER TABLE events ADD COLUMN clubId INTEGER REFERENCES clubs;
        INSERT OR IGNORE INTO clubs(name) SELECT DISTINCT club FROM events WHERE trim(club)!='';
        INSERT OR IGNORE INTO clubs(name)
          SELECT DISTINCT club FROM people WHERE role IN ('Organizer','Verifier') AND trim(club)!='';
        UPDATE events SET clubId=(SELECT id FROM clubs WHERE name=events.club);
        INSERT OR IGNORE INTO club_members(club,person,role)
          SELECT c.id,p.id,CASE WHEN p.role='Organizer' THEN 'Organizer' ELSE 'Member' END
          FROM people p JOIN clubs c ON c.name=p.club WHERE p.role IN ('Organizer','Verifier');
        INSERT OR IGNORE INTO club_members(club,person,role)
          SELECT clubId,owner,'Organizer' FROM events WHERE clubId IS NOT NULL AND owner IS NOT NULL;
        INSERT OR IGNORE INTO event_assignments(event,person,role)
          SELECT id,owner,'Organizer' FROM events WHERE clubId IS NOT NULL AND owner IS NOT NULL;
        INSERT OR IGNORE INTO event_assignments(event,person,role)
          SELECT e.id,p.id,'Verifier' FROM events e JOIN people p ON p.club=e.club
          WHERE e.clubId IS NOT NULL AND p.role='Verifier';
        UPDATE club_members SET role='Lead' WHERE role='Organizer'
          AND 1=(SELECT count(*) FROM club_members m WHERE m.club=club_members.club AND m.role='Organizer')
          AND NOT EXISTS (
            SELECT 1 FROM clubs c JOIN clubs other ON c.id<>other.id AND lower(trim(c.name))=lower(trim(other.name))
            WHERE c.id=club_members.club
          );
      `)
    }
    if (!db.all('PRAGMA table_info(event_drafts)').some((column) => column.name === 'clubId'))
      db.db.exec(`
        ALTER TABLE event_drafts ADD COLUMN clubId INTEGER REFERENCES clubs;
        UPDATE event_drafts SET clubId=(SELECT clubId FROM events WHERE 'event-' || id=event_drafts.id)
          WHERE id LIKE 'event-%';
      `)
    if (!db.all('PRAGMA table_info(notices)').some((column) => column.name === 'staffEvent'))
      db.db.exec(`
        ALTER TABLE notices ADD COLUMN staffEvent INTEGER REFERENCES events;
        UPDATE notices SET staffEvent=event
          WHERE recipient=(SELECT owner FROM events WHERE id=notices.event);
      `)
    if (!db.all('PRAGMA table_info(notices)').some((column) => column.name === 'clubNotice'))
      db.db.exec('ALTER TABLE notices ADD COLUMN clubNotice INTEGER REFERENCES clubs')
    if (!db.all('PRAGMA table_info(notices)').some((column) => column.name === 'staffGate'))
      db.db.exec('ALTER TABLE notices ADD COLUMN staffGate INTEGER NOT NULL DEFAULT 0')
    if (!db.all('PRAGMA table_info(club_templates)').some((column) => column.name === 'eventForm'))
      db.db.exec('ALTER TABLE club_templates ADD COLUMN eventForm TEXT')
    if (!db.all('PRAGMA table_info(club_templates)').some((column) => column.name === 'sharingReviewed'))
      db.db.exec('ALTER TABLE club_templates ADD COLUMN sharingReviewed INTEGER NOT NULL DEFAULT 0')
    db.db.exec('CREATE INDEX IF NOT EXISTS events_club ON events(clubId)')
  })
}

export function clubMembership(db, person, club) {
  return db.one('SELECT role FROM club_members WHERE person=? AND club=?', person, club)?.role
}

function assignment(db, person, event) {
  return db.one('SELECT role FROM event_assignments WHERE person=? AND event=?', person, event)
    ?.role
}

function accessToEvent(db, actor, event) {
  if (
    !event?.clubId ||
    actor.personalWorkspace ||
    (actor.workspaceId && actor.workspaceId !== event.clubId)
  )
    return
  const role = clubMembership(db, actor.id, event.clubId)
  if (!role) return
  return role === 'Lead' ? 'Organizer' : assignment(db, actor.id, event.id)
}

export function canManageEvent(db, actor, event) {
  return accessToEvent(db, actor, event) === 'Organizer'
}

export function canVerifyEvent(db, actor, event) {
  return !!accessToEvent(db, actor, event)
}

export function creationClub(db, actor) {
  check(!actor.personalWorkspace, 'Choose a club where you can create events.')
  const club = actor.workspaceId
    ? db.one('SELECT * FROM clubs WHERE id=?', actor.workspaceId)
    : actor.role === 'Organizer' && db.one('SELECT * FROM clubs WHERE name=?', actor.club)
  check(
    club && ['Lead', 'Organizer'].includes(clubMembership(db, actor.id, club.id)),
    'Choose a club where you can create events.',
  )
  return club
}

export function workspaces(db, person) {
  return db.all(
    `
    SELECT c.id,c.name,m.role,
      CASE WHEN m.role IN ('Lead','Organizer') OR EXISTS (
        SELECT 1 FROM event_assignments a JOIN events e ON e.id=a.event
        WHERE a.person=m.person AND e.clubId=c.id AND a.role='Organizer' AND e.status!='Deleted'
      ) THEN 'Organizer' ELSE 'Verifier' END AS viewRole
    FROM club_members m JOIN clubs c ON c.id=m.club WHERE m.person=? ORDER BY c.name,c.id
  `,
    person,
  )
}

export function workspaceActor(db, person, selector, required = false) {
  const spaces = workspaces(db, person.id)
  const explicit = selector !== undefined && selector !== ''
  const selected =
    explicit && String(selector) !== 'personal'
      ? spaces.find((space) => String(space.id) === String(selector))
      : !explicit && ['Organizer', 'Verifier'].includes(person.role)
        ? spaces.find((space) => space.name === person.club)
        : undefined
  if (required && explicit && String(selector) !== 'personal')
    check(selected, 'You no longer have access to this club.')
  return selected
    ? {
        ...person,
        campusRole: person.role,
        role: selected.viewRole,
        club: selected.name,
        workspaceId: selected.id,
      }
    : { ...person, personalWorkspace: true }
}

export function eventStaff(db, event, includeVerifiers = false) {
  return db
    .all(
      `
    SELECT m.person FROM events e JOIN club_members m ON m.club=e.clubId
    LEFT JOIN event_assignments a ON a.event=e.id AND a.person=m.person
    WHERE e.id=? AND (m.role='Lead' OR a.role='Organizer' OR (? AND a.role='Verifier')) ORDER BY m.person
  `,
      event,
      Number(includeVerifiers),
    )
    .map(({ person }) => person)
}

export function notifyEventStaff(db, event, message, includeVerifiers = false) {
  for (const recipient of eventStaff(db, event, includeVerifiers))
    db.run(
      'INSERT INTO notices(recipient,event,message,staffEvent,staffGate) VALUES(?,?,?,?,?)',
      recipient,
      event,
      message,
      event,
      Number(includeVerifiers),
    )
}

export function noticeVisible(db, actor, notice) {
  if (!notice.staffEvent)
    return !notice.clubNotice || !!clubMembership(db, actor.id, notice.clubNotice)
  const event = db.one(
    "SELECT id,clubId FROM events WHERE id=? AND status!='Deleted'",
    notice.staffEvent,
  )
  return notice.staffGate
    ? canVerifyEvent(db, { id: actor.id }, event)
    : canManageEvent(db, { id: actor.id }, event)
}

export function workspaceState(db, actor) {
  const spaces = workspaces(db, actor.id)
  const workspace = spaces.find((item) => item.id === actor.workspaceId)
  const state = { workspaces: spaces, campusRole: actor.campusRole ?? actor.role }
  if (!workspace && actor.role !== 'Administrator') return state
  const leads = (club) =>
    db.all(
      `
    SELECT m.person,p.name FROM club_members m JOIN people p ON p.id=m.person
    WHERE m.club=? AND m.role='Lead' ORDER BY p.name
  `,
      club,
    )
  if (!workspace)
    return {
      ...state,
      clubs: db.all('SELECT id,name FROM clubs ORDER BY name,id').map((club) => ({
        ...club,
        leads: leads(club.id),
        members: db.all(
          'SELECT m.person,m.role,p.name FROM club_members m JOIN people p ON p.id=m.person WHERE m.club=?',
          club.id,
        ),
      })),
    }
  const profile = db.one('SELECT * FROM clubs WHERE id=?', workspace.id)
  const members =
    actor.role === 'Organizer'
      ? db.all(
          `
    SELECT m.person,p.name,m.role FROM club_members m JOIN people p ON p.id=m.person
    WHERE m.club=? ORDER BY p.name,p.id
  `,
          workspace.id,
        )
      : []
  return {
    ...state,
    workspace: {
      ...workspace,
      ...profile,
      canCreate: ['Lead', 'Organizer'].includes(workspace.role),
      members,
      templates:
        actor.role === 'Organizer'
          ? db.all('SELECT * FROM club_templates WHERE club=? ORDER BY name', workspace.id)
              .map(({ eventForm, sharingReviewed, ...template }) => {
                const form = eventForm ? JSON.parse(eventForm) : undefined
                const leadOnly = !!form && form.site.visibility !== 'Public' && !sharingReviewed
                return { ...template, eventForm: form, leadOnly }
              })
              .filter((template) => !template.leadOnly || workspace.role === 'Lead')
          : [],
      announcements: db.all(
        `
        SELECT a.*,p.name FROM club_announcements a JOIN people p ON p.id=a.author
        WHERE a.club=? ORDER BY a.id DESC
      `,
        workspace.id,
      ),
    },
  }
}

export function previewClubTemplate(db, actor, club, input) {
  club = id.parse(Number(club))
  check(actor.workspaceId === club && clubMembership(db, actor.id, club) === 'Lead')
  const { event } = z.object({ event: id }).parse(input)
  const source = db.one(`
    SELECT e.title,e.day,e.endDay,e.start,e.end,e.deadline,e.category,e.art,e.venue,e.mode,
      e.capacity,e.minimum,e.maximum,e.description,e.rules,s.config FROM events e JOIN sites s ON s.event=e.id
    WHERE e.id=? AND e.clubId=? AND e.status IN ('Live','Ended','Archived','Cancelled')
  `, event, club)
  check(source, 'Choose an existing published event in this club.', 400)
  const { config, ...form } = source
  const configSite = schema.parse(JSON.parse(config))
  const site = {
    ...configSite, audience: [], banner: '', thumbnail: '', alt: '',
    logo: '', aboutImage: '', aboutAlt: '', contactName: '', phone: '', community: '',
    experts: configSite.experts.map((person) => ({ ...person, image: '' })),
    sponsors: configSite.sponsors.map((sponsor) => ({ ...sponsor, image: '' })),
    resources: configSite.resources.filter((resource) => resource.link).map((resource) => ({ ...resource, file: '' })),
    stages: db.all(`
      SELECT label name,instructions detail,venue,mode,begins,ends FROM rounds
      WHERE event=? AND primaryRound=0 ORDER BY begins,id
    `, event).map((stage) => ({
      ...stage, detail: stage.detail || configSite.stages.find((item) => item.name === stage.name)?.detail || '',
    })),
  }
  const content = { ...form, site }
  const token = createHash('sha256').update(JSON.stringify([club, event, content])).digest('hex')
  return { content, token }
}

export function clubMemberCandidates(db, actor, club, input) {
  const clubId = id.parse(Number(club))
  check(actor.workspaceId === clubId && clubMembership(db, actor.id, clubId) === 'Lead')
  const query = z.string().trim().min(3).max(254).parse(input)
  const email = query.includes('@')
  return db.all(
    `SELECT p.id,p.name FROM people p JOIN identities i ON i.person=p.id
      WHERE (i.verifiedAt IS NOT NULL OR ? OR (? AND i.email LIKE '%@rally.example'))
        AND NOT EXISTS (SELECT 1 FROM club_members m WHERE m.club=? AND m.person=p.id)
        AND ${email ? 'i.email=?' : 'instr(lower(p.name),lower(?))>0'}
      ORDER BY p.name,p.id LIMIT 8`,
    Number(db.simulated), Number(!!(db.inAppOnly || db.pilotDirectory)), clubId, query,
  )
}

function audit(db, actor, club, message, subject = null, event = null) {
  db.run(
    'INSERT INTO history(actor,event,subject,detail) VALUES(?,?,?,?)',
    actor.id,
    event,
    subject,
    'Club ' + club + ' · ' + message,
  )
}

function requireMemberAccount(db, person) {
  check(
    db.one(
      `
    SELECT p.id FROM people p LEFT JOIN identities i ON i.person=p.id
    WHERE p.id=? AND (i.verifiedAt IS NOT NULL OR ? OR (? AND i.email LIKE '%@rally.example'))
  `,
      person,
      Number(db.simulated),
      Number(!!(db.inAppOnly || db.pilotDirectory)),
    ),
    'Select a campus account.',
    400,
  )
}

export function changeClub(db, actor, body) {
  const admin = actor.role === 'Administrator'
  if (body.action === 'clubCreate') {
    check(admin)
    const { name, lead, reason } = z
      .object({ name: text(100), lead: personId, reason: text(500) })
      .parse(body)
    requireMemberAccount(db, lead)
    check(
      !db.one('SELECT id FROM clubs WHERE lower(trim(name))=lower(?)', name),
      'A club already uses this name.',
      409,
    )
    const club = db.run('INSERT INTO clubs(name) VALUES(?)', name)
    db.run("INSERT INTO club_members(club,person,role) VALUES(?,?,'Lead')", club, lead)
    audit(db, actor, club, 'Created club · ' + reason, lead)
    return { club }
  }

  const { club } = identifier.parse(body)
  const record = db.one('SELECT * FROM clubs WHERE id=?', club)
  check(record && (admin || actor.workspaceId === club))
  const lead = clubMembership(db, actor.id, club) === 'Lead'

  if (body.action === 'clubMember') {
    check(admin || lead)
    const { person, role, previous, reason } = z
      .object({
        person: personId,
        role: memberRole.nullable(),
        previous: memberRole.nullable(),
        reason: optional(500).default(''),
      })
      .parse(body)
    if (admin) check(reason, 'Record a reason for the campus administrator override.', 400)
    const current = clubMembership(db, person, club) ?? null
    check(current === previous, 'This membership changed. Reload before saving.', 409)
    if (role) requireMemberAccount(db, person)
    if (current === 'Lead' && role !== 'Lead')
      check(
        db.one(
          "SELECT 1 FROM club_members WHERE club=? AND role='Lead' AND person<>?",
          club,
          person,
        ),
        'Appoint another lead before removing the last lead.',
        409,
      )
    if (role)
      db.run(
        `
      INSERT INTO club_members(club,person,role) VALUES(?,?,?)
      ON CONFLICT(club,person) DO UPDATE SET role=excluded.role
    `,
        club,
        person,
        role,
      )
    else {
      check(
        !db.one(
          `
        SELECT 1 FROM events e JOIN event_assignments a ON a.event=e.id
        WHERE e.clubId=? AND e.status!='Deleted' AND a.person=? AND a.role='Organizer'
          AND NOT EXISTS (SELECT 1 FROM club_members m WHERE m.club=e.clubId AND m.role='Lead' AND m.person<>a.person)
          AND NOT EXISTS (
            SELECT 1 FROM event_assignments other JOIN club_members m ON m.person=other.person AND m.club=e.clubId
            WHERE other.event=e.id AND other.role='Organizer' AND other.person<>a.person
          )
      `,
          club,
          person,
        ),
        'Assign another organizer or a club lead before removing this member.',
        409,
      )
      db.run(
        'DELETE FROM event_assignments WHERE person=? AND event IN (SELECT id FROM events WHERE clubId=?)',
        person,
        club,
      )
      db.run('DELETE FROM club_members WHERE club=? AND person=?', club, person)
    }
    audit(
      db,
      actor,
      club,
      (role ? 'Granted ' + role : 'Removed membership') + (reason ? ' · ' + reason : ''),
      person,
    )
    return
  }

  if (body.action === 'clubAssign') {
    const { event, person, role, previous } = z
      .object({
        event: id,
        person: personId,
        role: eventRole.nullable(),
        previous: eventRole.nullable(),
      })
      .parse(body)
    const target = db.one(
      "SELECT * FROM events WHERE id=? AND clubId=? AND status!='Deleted'",
      event,
      club,
    )
    check(canManageEvent(db, actor, target))
    check(clubMembership(db, person, club), 'The account must first join this club.', 400)
    const current = assignment(db, person, event) ?? null
    check(current === previous, 'This assignment changed. Reload before saving.', 409)
    check(lead || (current !== 'Organizer' && role !== 'Organizer'))
    if (role)
      db.run(
        `
      INSERT INTO event_assignments(event,person,role) VALUES(?,?,?)
      ON CONFLICT(event,person) DO UPDATE SET role=excluded.role
    `,
        event,
        person,
        role,
      )
    else db.run('DELETE FROM event_assignments WHERE event=? AND person=?', event, person)
    audit(db, actor, club, role ? 'Assigned ' + role : 'Removed event assignment', person, event)
    return
  }

  check(lead)
  if (body.action === 'clubSettings') {
    const { contact, logo, accent, eventCopy, revision } = z
      .object({
        contact: z.union([z.literal(''), z.email().max(140)]),
        logo: image,
        accent: z.enum(['Pine', 'Clay', 'Ink', 'Slate']),
        eventCopy: optional(9000),
        revision: id,
      })
      .parse(body)
    check(record.revision === revision, 'Club settings changed. Reload before saving.', 409)
    db.run(
      'UPDATE clubs SET contact=?,logo=?,accent=?,eventCopy=?,revision=revision+1 WHERE id=?',
      contact,
      logo,
      accent,
      eventCopy,
      club,
    )
    audit(db, actor, club, 'Updated settings')
    return
  }
  if (body.action === 'clubAnnounce') {
    const { message } = z.object({ message: text(500) }).parse(body)
    db.run(
      'INSERT INTO club_announcements(club,author,message) VALUES(?,?,?)',
      club,
      actor.id,
      message,
    )
    db.run(
      'INSERT INTO notices(recipient,message,clubNotice) SELECT person,?,club FROM club_members WHERE club=?',
      record.name + ' · ' + message,
      club,
    )
    return
  }
  const { template, revision, remove, name, tagline, description, rules, fromEvent, reviewToken } = z
    .object({
      template: id.optional(),
      revision: id.optional(),
      remove: z.boolean().default(false),
      name: text(100),
      tagline: optional(180).default(''),
      description: optional(9000).default(''),
      rules: optional(9000).default(''),
      fromEvent: id.optional(),
      reviewToken: z.string().regex(/^[0-9a-f]{64}$/).optional(),
    })
    .parse(body)
  if (template) {
    check(
      db.one(
        'SELECT 1 FROM club_templates WHERE id=? AND club=? AND revision=?',
        template,
        club,
        revision,
      ),
      'This template changed. Reload before saving.',
      409,
    )
    if (remove) db.run('DELETE FROM club_templates WHERE id=? AND club=?', template, club)
    else {
      check(
        !db.one(
          'SELECT 1 FROM club_templates WHERE club=? AND name=? AND id<>?',
          club,
          name,
          template,
        ),
        'A template already uses this name.',
        409,
      )
      db.run(
        'UPDATE club_templates SET name=?,tagline=?,description=?,rules=?,revision=revision+1 WHERE id=?',
        name,
        tagline,
        description,
        rules,
        template,
      )
    }
  } else {
    check(
      !db.one('SELECT 1 FROM club_templates WHERE club=? AND name=?', club, name),
      'A template already uses this name.',
      409,
    )
    if (fromEvent) {
      const { content: { site, ...form }, token } = previewClubTemplate(db, actor, club, { event: fromEvent })
      check((site.visibility === 'Public' && !reviewToken) || reviewToken === token,
        'Review the current template content before sharing it with the club.', 409)
      db.run('INSERT INTO club_templates(club,name,tagline,description,rules,eventForm,sharingReviewed) VALUES(?,?,?,?,?,?,?)',
        club, name, site.tagline, form.description, form.rules,
        JSON.stringify({ ...form, description: '', rules: '', site: { ...site, tagline: '' } }), Number(reviewToken === token))
    } else db.run('INSERT INTO club_templates(club,name,tagline,description,rules) VALUES(?,?,?,?,?)',
      club, name, tagline, description, rules)
  }
  audit(db, actor, club, 'Changed reusable event copy · ' + name)
}
