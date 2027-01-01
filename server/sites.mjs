import { z } from 'zod'
import { createHmac } from 'node:crypto'
import { schema, initial, short, long, eventCopy, pdf, submissionFile, url } from '../shared/site.js'
import { publicationContentIssues } from '../shared/publishing.js'
import { check, clock, eligible } from './attendance.mjs'
import { canManageEvent, creationClub, eventStaff, notifyEventStaff } from './clubs.mjs'

export function install(db) {
  db.db.exec(`
 CREATE TABLE IF NOT EXISTS sites(event INTEGER PRIMARY KEY REFERENCES events,slug TEXT NOT NULL UNIQUE,config TEXT NOT NULL,revision INTEGER DEFAULT 1,released TEXT);
 CREATE TABLE IF NOT EXISTS applications(event INTEGER REFERENCES events,student TEXT REFERENCES people,answers TEXT,state TEXT,PRIMARY KEY(event,student));
 CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY,event INTEGER REFERENCES events,round INTEGER REFERENCES rounds,entrant TEXT,student TEXT REFERENCES people,content TEXT,created TEXT,approved INTEGER DEFAULT 0,UNIQUE(event,round,entrant));
 CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,event INTEGER REFERENCES events,author TEXT REFERENCES people,kind TEXT,message TEXT,created TEXT,parent INTEGER);
 CREATE TABLE IF NOT EXISTS outbox(id INTEGER PRIMARY KEY,event INTEGER REFERENCES events,author TEXT REFERENCES people,message TEXT,due TEXT,audience TEXT);
 `)
  db.write(() => {
    if (!db.all('PRAGMA table_info(outbox)').some((column) => column.name === 'announcementKey'))
      db.db.exec('ALTER TABLE outbox ADD COLUMN announcementKey TEXT')
    if (!db.all('PRAGMA table_info(notices)').some((column) => column.name === 'announcementKey'))
      db.db.exec('ALTER TABLE notices ADD COLUMN announcementKey TEXT')
    db.db.exec(`
      UPDATE outbox SET announcementKey=lower(hex(randomblob(16))) WHERE announcementKey IS NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS announcement_recipient ON notices(announcementKey,recipient);
      CREATE INDEX IF NOT EXISTS outbox_due ON outbox(due);
    `)
  })
  if (!db.all('PRAGMA table_info(sites)').some((col) => col.name === 'galleryReleased'))
    db.db.exec('ALTER TABLE sites ADD COLUMN galleryReleased TEXT')
  if (!db.all('PRAGMA table_info(sites)').some((col) => col.name === 'contentRevision'))
    db.db.exec('ALTER TABLE sites ADD COLUMN contentRevision INTEGER NOT NULL DEFAULT 1')
  if (!db.all('PRAGMA table_info(projects)').some((col) => col.name === 'revision'))
    db.db.exec('ALTER TABLE projects ADD COLUMN revision INTEGER NOT NULL DEFAULT 1')
  db.write(() => {
    for (const e of db.all(
      "SELECT * FROM events WHERE status!='Deleted' AND id NOT IN (SELECT event FROM sites)",
    )) {
      const cfg = initial(e.title, e.id <= 7 ? e.art : '')
      const main = db.one('SELECT * FROM rounds WHERE event=? AND primaryRound=1', e.id)
      if (main) cfg.mainLabel = main.label
      let i = e.id
      const stem = cfg.slug
      while (db.one('SELECT slug FROM sites WHERE slug=?', cfg.slug)) cfg.slug = stem + '-' + i++
      db.run(
        'INSERT INTO sites(event,slug,config) VALUES(?,?,?)',
        e.id,
        cfg.slug,
        JSON.stringify(cfg),
      )
    }
  })
}
export function site(db, id) {
  const row = db.one('SELECT * FROM sites WHERE event=?', id)
  return row ? { ...row, cfg: schema.parse(JSON.parse(row.config)) } : null
}
export function permitted(db, e, who, cfg) {
  return (
    cfg.visibility === 'Public' ||
    cfg.audience.includes(who) ||
    !!db.one('SELECT id FROM roster WHERE event=? AND student=?', e.id, who)
  )
}
function slugAvailable(db, slug, event = 0) {
  return !db.one('SELECT event FROM sites WHERE slug=? AND event!=?', slug, event)
}

export function previewPublishingSlug(db, actor, body) {
  const { slug, event } = schema.pick({ slug: true })
    .extend({ event: z.number().int().positive().optional() }).parse(body)
  if (event) check(canManageEvent(db, actor, db.one("SELECT * FROM events WHERE id=? AND status IN ('Draft','Live')", event)))
  else creationClub(db, actor)
  return { available: slugAvailable(db, slug, event) }
}

export function saveConfig(db, e, b, live, notify) {
  const prior = site(db, e.id)
  const cfg = b.site || initial(e.title)
  if (!b.site && !slugAvailable(db, cfg.slug, e.id))
    cfg.slug += '-' + e.id
  check(
    slugAvailable(db, cfg.slug, e.id),
    'That URL is taken. Choose another slug.',
    409,
  )
  if (prior && b.site)
    check(prior.revision === b.revision, 'This event changed. Reload before editing.', 409)
  const bytes = JSON.stringify(cfg)
  if (!b.draft && b.site) {
    const [issue] = publicationContentIssues(b, cfg, { live })
    check(!issue, issue?.message, 400)
    for (const id of cfg.audience)
      check(
        db.one("SELECT id FROM people WHERE id=? AND role='Student'", id),
        'Invalid invitation recipient.',
        400,
      )
  }
  if (live) {
    check(!prior.released && !prior.galleryReleased, 'Publication locks the microsite.', 409)
    check(prior.slug === cfg.slug, 'Published links are permanent.', 409)
    if (db.one('SELECT id FROM projects WHERE event=?', e.id)) {
      for (const k of [
        'requireVideo',
        'requireFile',
        'requireRepo',
        'submissions',
      ])
        check(
          JSON.stringify(cfg[k]) === JSON.stringify(prior.cfg[k]),
          'Submission requirements are locked after the first submission.',
          409,
        )
    }
    if (db.one('SELECT student FROM applications WHERE event=?', e.id))
      check(
        JSON.stringify(cfg.questions) === JSON.stringify(prior.cfg.questions) &&
          cfg.review === prior.cfg.review,
        'Registration questions are locked after the first response.',
        409,
      )
  }
  if (cfg.visibility !== 'Public')
    for (const id of cfg.audience)
      if (!prior?.cfg.audience.includes(id)) notify(id, 'You have access to ' + b.title + '.')
  db.run(
    'INSERT INTO sites(event,slug,config) VALUES(?,?,?) ON CONFLICT(event) DO UPDATE SET slug=excluded.slug,config=excluded.config,revision=revision+1,contentRevision=contentRevision+1',
    e.id,
    cfg.slug,
    bytes,
  )
  if (!live)
    for (const s of cfg.stages)
      db.run(
        'INSERT INTO rounds(event,label,venue,begins,ends,mode,primaryRound,instructions) VALUES(?,?,?,?,?,?,0,?)',
        e.id,
        s.name,
        s.venue,
        s.begins,
        s.ends,
        s.mode,
        s.detail,
      )
}
export function registrationGuard(db, e, who, joining = true) {
  const { cfg } = site(db, e.id)
  check(permitted(db, e, who, cfg))
  check(!cfg.opens || clock(db) >= cfg.opens, 'Registration has not opened.', 409)
  if (joining && (cfg.questions.length || cfg.review))
    check(
      db.one('SELECT state FROM applications WHERE event=? AND student=?', e.id, who)?.state ===
        'Approved',
      'Complete the application first.',
      409,
    )
}
const id = z.number().int().positive()
export const extra = {
  saveResource: z.object({
    event: id, revision: id, index: z.number().int().nonnegative().optional(),
    resource: schema.shape.resources.unwrap().element.nullable(),
  }),
  editContent: z.object({
    event: id,
    description: eventCopy.min(1),
    tagline: short.min(1),
    revision: id,
  }),
  apply: z.object({ event: id, answers: z.array(z.string()).max(30) }),
  decide: z.object({ event: id, student: short, approve: z.boolean() }),
  submit: z.object({
    revision: z.number().int().nonnegative().default(0),
    event: id,
    round: id,
    title: short.min(1),
    summary: long.min(1),
    repo: url,
    video: url,
    file: submissionFile,
    fileName: short.default(''),
  }),
  curate: z.object({ event: id, project: id, revision: id.default(1), approve: z.boolean() }),
  publishGallery: z.object({ event: id }),
  post: z.object({ event: id, message: long.min(1), parent: id.optional() }),
  moderate: z.object({ event: id, post: id }),
  archive: z.object({ event: id }),
}
const entrant = (r) => (r.team ? 'team-' + r.team : 'person-' + r.id)
export function deliver(db, now = clock(db)) {
  for (const a of db.all('SELECT * FROM outbox WHERE due<=? ORDER BY due,id', now)) {
    const event = db.one('SELECT status FROM events WHERE id=?', a.event)
    if (['Live', 'Ended'].includes(event.status)) {
      if (a.audience === 'Public')
        db.run(
          "INSERT INTO posts(event,author,kind,message,created) VALUES(?,?,'Update',?,?)",
          a.event,
          a.author,
          a.message,
          a.due,
        )
      for (const r of db.all('SELECT student,duty FROM roster WHERE event=?', a.event)) {
        if (a.audience === 'Staff' && r.duty === 'Participant') continue
        if (a.audience === 'Participants' && r.duty !== 'Participant') continue
        db.run(
          `INSERT INTO notices(recipient,event,message,announcementKey) VALUES(?,?,?,?)
           ON CONFLICT(announcementKey,recipient) DO NOTHING`,
          r.student,
          a.event,
          a.message,
          a.announcementKey,
        )
      }
      if (a.audience === 'Staff')
        for (const person of eventStaff(db, a.event, true))
          db.run(`
            INSERT INTO notices(recipient,event,message,announcementKey,staffEvent,staffGate) VALUES(?,?,?,?,?,1)
            ON CONFLICT(announcementKey,recipient) DO NOTHING
          `, person, a.event, a.message, a.announcementKey, a.event)
    }
    db.run('DELETE FROM outbox WHERE id=?', a.id)
  }
}
export function certificate(db, e, r, cfg) {
  if (!r || !cfg.certificates || cfg.certificates === 'Off' || e.status === 'Cancelled') return
  const proof =
    cfg.certificates === 'Verified arrival'
      ? db.one(
          'SELECT a.id FROM scans a JOIN places p ON p.id=a.place JOIN rounds s ON s.id=p.round WHERE p.registration=? AND a.revoked IS NULL AND (s.closed IS NOT NULL OR p.ends<=?) ORDER BY a.id LIMIT 1',
          r.id,
          clock(db),
        )
      : clock(db) >= cfg.submitBy &&
        db.one(
          'SELECT id FROM projects WHERE event=? AND entrant=? ORDER BY id LIMIT 1',
          e.id,
          entrant(r),
        )
  if (proof)
    return createHmac('sha256', db.one('SELECT secret FROM config').secret)
      .update(JSON.stringify(['certificate', e.id, r.id, r.student, cfg.certificates, proof.id]))
      .digest('hex')
      .slice(0, 24)
}
export function perform(db, actor, e, b, ctx) {
  const { one, run } = db,
    { live, role, owns, registrationOpen, myRow, notify, broadcast, log } = ctx
  const now = clock(db),
    who = actor.id,
    event = e.id,
    rec = site(db, event),
    cfg = rec.cfg
  const project =
    b.project && one('SELECT * FROM projects WHERE id=? AND event=?', b.project, event)
  if (b.project) check(project, 'Unknown submission.', 404)
  const reviewAnotherEntry = () => {
    const registration = myRow()
    check(project.student !== who && (!registration || project.entrant !== entrant(registration)),
      'Another reviewer must decide on your own entry or team entry.')
  }
  if (project && ctx.action === 'curate')
    check(
      project.revision === b.revision,
      'The submission changed. Review the latest version.',
      409,
    )
  switch (ctx.action) {
    case 'saveResource': {
      owns()
      check(['Live', 'Ended'].includes(e.status), 'This event is unavailable for resource edits.', 409)
      check(rec.revision === b.revision, 'Resources changed. Review the latest version.', 409)
      const resources = [...cfg.resources]
      check(b.index === undefined ? b.resource : resources[b.index], 'This resource is unavailable.', 404)
      if (b.resource) {
        check(b.resource.name && (b.resource.link || b.resource.file), 'Enter a name and add a link or PDF.', 400)
        if (b.index === undefined) resources.push(b.resource)
        else resources[b.index] = b.resource
      } else resources.splice(b.index, 1)
      const next = schema.parse({ ...cfg, resources })
      run('UPDATE sites SET config=?,revision=revision+1 WHERE event=?', JSON.stringify(next), event)
      log('Updated event resources')
      return { message: 'Resources updated.' }
    }
    case 'editContent':
      owns()
      live()
      check(rec.revision === b.revision, 'Content changed. Reload to see the latest version.', 409)
      run('UPDATE events SET description=? WHERE id=?', b.description, event)
      run(
        'UPDATE sites SET config=?,revision=revision+1,contentRevision=contentRevision+1 WHERE event=?',
        JSON.stringify({ ...cfg, tagline: b.tagline }),
        event,
      )
      break
    case 'apply': {
      role('Student')
      live()
      registrationOpen()
      registrationGuard(db, e, who, false)
      check(cfg.questions.length || cfg.review, 'This registration has no application form.', 409)
      check(
        !myRow() &&
          !one('SELECT student FROM applications WHERE event=? AND student=?', event, who),
        'Application already recorded.',
        409,
      )
      check(b.answers.length === cfg.questions.length, 'Answer all required questions.', 400)
      cfg.questions.forEach((q, i) => {
        const value = b.answers[i].trim()
        check(!q.required || value, 'Required answer missing.', 400)
        if (!value) return
        if (q.kind === 'URL') url.parse(value)
        else if (q.kind === 'PDF') pdf.parse(value)
        else if (q.kind === 'Choice')
          check(
            q.options
              .split(',')
              .map((o) => o.trim())
              .includes(value),
            'Choose an available answer.',
            400,
          )
        else short.parse(value)
      })
      run(
        'INSERT INTO applications VALUES(?,?,?,?)',
        event,
        who,
        JSON.stringify(b.answers),
        cfg.review ? 'Pending' : 'Approved',
      )
      if (cfg.review) notifyEventStaff(db, event, 'New application for ' + e.title)
      break
    }
    case 'decide':
      owns()
      live()
      check(b.student !== who, 'Another organizer must decide on your application.')
      check(
        one(
          "SELECT student FROM applications WHERE event=? AND student=? AND state='Pending'",
          event,
          b.student,
        ),
        'No pending application.',
        409,
      )
      run(
        'UPDATE applications SET state=? WHERE event=? AND student=?',
        b.approve ? 'Approved' : 'Rejected',
        event,
        b.student,
      )
      notify(
        b.student,
        b.approve
          ? 'Application approved. Complete your registration to claim a place.'
          : 'Application declined.',
      )
      break
    case 'submit': {
      role('Student')
      const r = myRow()
      check(
        ['Live', 'Ended'].includes(e.status) &&
          cfg.submissions &&
          !rec.released &&
          !rec.galleryReleased &&
          r &&
          r.duty === 'Participant' &&
          eligible(db, r) &&
          one(
            "SELECT id FROM places WHERE registration=? AND round=? AND status='Confirmed'",
            r.id,
            b.round,
          ),
        'This round is unavailable.',
        409,
      )
      check(now >= cfg.submitFrom && now < cfg.submitBy, 'Outside the submission window.', 409)
      check(
        (!cfg.requireRepo || b.repo) &&
          (!cfg.requireFile || b.file) &&
          (!cfg.requireVideo || b.video),
        'Complete all required submission fields.',
        400,
      )
      const key = entrant(r)
      const prior = one(
        'SELECT revision FROM projects WHERE event=? AND round=? AND entrant=?',
        event,
        b.round,
        key,
      )
      check(
        (prior?.revision ?? 0) === b.revision,
        'A newer submission exists. Compare the latest version before updating.',
        409,
      )
      run(
        'INSERT INTO projects(event,round,entrant,student,content,created) VALUES(?,?,?,?,?,?) ON CONFLICT(event,round,entrant) DO UPDATE SET content=excluded.content,student=excluded.student,created=excluded.created,approved=0,revision=revision+1',
        event,
        b.round,
        key,
        who,
        JSON.stringify(b),
        now,
      )
      notifyEventStaff(db, event, 'Project submitted for ' + e.title)
      break
    }
    case 'curate':
      owns()
      reviewAnotherEntry()
      check(
        ['Live', 'Ended'].includes(e.status) &&
          !rec.released &&
          !rec.galleryReleased &&
          cfg.gallery,
      )
      run('UPDATE projects SET approved=? WHERE id=?', Number(b.approve), b.project)
      break
    case 'publishGallery':
      owns()
      check(!rec.released && !rec.galleryReleased && cfg.gallery && cfg.submissions)
      check(
        ['Live', 'Ended'].includes(e.status) && now >= cfg.submitBy,
        'Wait until the submission deadline.',
        409,
      )
      check(
        one('SELECT id FROM projects WHERE event=? AND approved=1', event),
        'Approve a summary before publishing.',
        409,
      )
      run('UPDATE sites SET galleryReleased=? WHERE event=?', now, event)
      broadcast('Project gallery published for ' + e.title)
      break
    case 'post':
      live()
      check(
        cfg.discussion &&
          (canManageEvent(db, actor, e) ||
            (actor.role === 'Student' && permitted(db, e, who, cfg))),
      )
      if (b.parent)
        check(
          one(
            "SELECT id FROM posts WHERE event=? AND id=? AND kind='Discussion' AND parent IS NULL",
            event,
            b.parent,
          ),
        )
      run(
        "INSERT INTO posts(event,author,kind,message,created,parent) VALUES(?,?,'Discussion',?,?,?)",
        event,
        who,
        b.message,
        now,
        b.parent || null,
      )
      break
    case 'moderate':
      owns()
      run(
        "DELETE FROM posts WHERE event=? AND kind='Discussion' AND (id=? OR parent=?)",
        event,
        b.post,
        b.post,
      )
      break
    case 'archive':
      owns()
      check(
        e.status === 'Ended' ||
          e.status === 'Cancelled' ||
          !one('SELECT id FROM rounds WHERE event=? AND closed IS NULL AND ends>?', event, now),
        'End active sessions before archiving.',
        409,
      )
      check(
        ['Live', 'Ended'].includes(e.status) &&
          (!cfg.submissions || rec.galleryReleased || rec.released || now >= cfg.submitBy),
        'Finish the event before archiving.',
        409,
      )
      run("UPDATE events SET status='Archived' WHERE id=?", event)
      break
  }
  log(ctx.action + ' · ' + (b.project || b.student || b.post || ''))
}
export function extraView(db, actor, e, rec) {
  const owner = actor.role === 'Organizer' && canManageEvent(db, actor, e),
    cfg = rec.cfg
  const self = actor.role === 'Student' &&
    db.one('SELECT * FROM roster WHERE event=? AND student=?', e.id, actor.id)
  const applications = owner
    ? db
        .all(
          'SELECT a.*,p.name FROM applications a JOIN people p ON p.id=a.student WHERE event=?',
          e.id,
        )
        .map((x) => ({ ...x, answers: JSON.parse(x.answers) }))
    : []
  const posts = db
    .all(
      'SELECT x.id,x.kind,x.parent,x.message,x.created,p.name FROM posts x JOIN people p ON x.author=p.id WHERE event=? ORDER BY x.id DESC',
      e.id,
    )
    .filter((p) => owner || (p.kind === 'Discussion' ? cfg.discussion : cfg.updates))
  const projects = [],
    gallery = []
  for (const row of db.all(
    `SELECT p.*, s.name submitterName,
      (SELECT t.name FROM teams t WHERE p.entrant='team-'||t.id) teamName
     FROM projects p JOIN people s ON s.id=p.student WHERE p.event=? ORDER BY p.id`,
    e.id,
  )) {
    const body = JSON.parse(row.content)
    if (owner || (self && row.entrant === entrant(self))) {
      projects.push({
        ...body,
        revision: row.revision,
        id: row.id,
        created: row.created,
        locked: !!(rec.released || rec.galleryReleased),
        ...(owner && {
          approved: row.approved,
          student: row.student,
          submitterName: row.submitterName,
          teamName: row.teamName || '',
        }),
      })
    }
    if ((rec.released || rec.galleryReleased) && cfg.gallery && row.approved)
      gallery.push({ title: body.title, summary: body.summary, round: row.round })
  }
  const directory = cfg.participants
    ? db.all(
        'SELECT t.name,count(r.id) size FROM teams t JOIN roster r ON r.team=t.id WHERE t.public=1 AND t.event=? GROUP BY t.id',
        e.id,
      )
    : []
  return {
    site: {
      ...cfg,
      ...(!owner && { audience: [] }),
    },
    certificate: certificate(db, e, self, cfg),
    scheduled: owner
      ? db.all('SELECT due,audience,message FROM outbox WHERE event=? ORDER BY due', e.id)
      : [],
    revision: rec.revision,
    contentRevision: rec.contentRevision,
    released: rec.released,
    galleryReleased: rec.galleryReleased,
    applications,
    application: db.one(
      'SELECT state FROM applications WHERE event=? AND student=?',
      e.id,
      actor.id,
    )?.state,
    posts,
    projects,
    gallery,
    directory,
    participants: db.one("SELECT count(*) n FROM roster WHERE event=? AND duty='Participant'", e.id)
      .n,
    audit: owner
      ? db.all(
          'SELECT detail,created FROM history WHERE event=? ORDER BY id DESC LIMIT 35',
          e.id,
        )
      : [],
  }
}
