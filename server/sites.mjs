import { z } from 'zod'
import { createHmac } from 'node:crypto'
import { schema, initial, short, long, pdf, url } from '../shared/site.js'
import { check, clock, eligible } from './attendance.mjs'
export function install(db) {
  db.db.exec(`
 CREATE TABLE IF NOT EXISTS sites(event INTEGER PRIMARY KEY REFERENCES events,slug TEXT NOT NULL UNIQUE,config TEXT NOT NULL,revision INTEGER DEFAULT 1,released TEXT);
 CREATE TABLE IF NOT EXISTS applications(event INTEGER REFERENCES events,student TEXT REFERENCES people,answers TEXT,state TEXT,PRIMARY KEY(event,student));
 CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY,event INTEGER REFERENCES events,round INTEGER REFERENCES rounds,entrant TEXT,student TEXT REFERENCES people,content TEXT,created TEXT,approved INTEGER DEFAULT 0,UNIQUE(event,round,entrant));
 CREATE TABLE IF NOT EXISTS grades(project INTEGER REFERENCES projects,judge TEXT REFERENCES people,score REAL,marks TEXT,feedback TEXT,PRIMARY KEY(project,judge));
 CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,event INTEGER REFERENCES events,author TEXT REFERENCES people,kind TEXT,message TEXT,created TEXT,parent INTEGER);
 CREATE TABLE IF NOT EXISTS outbox(id INTEGER PRIMARY KEY,event INTEGER REFERENCES events,author TEXT REFERENCES people,message TEXT,due TEXT,audience TEXT);
 INSERT OR IGNORE INTO people VALUES('judge','Aditi Sen','Judge',NULL),('judge2','Rohan Paul','Judge',NULL);
 INSERT OR IGNORE INTO people VALUES('alex','Alex Jain','Staff',NULL),('mina','Mina Shah','Staff',NULL),('teja','Teja Roy','Staff',NULL);
 `)
  db.write(() => {
    for (const e of db.all('SELECT * FROM events WHERE id NOT IN (SELECT event FROM sites)')) {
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
export function saveConfig(db, e, b, live, notify) {
  const prior = site(db, e.id)
  const cfg = b.site || initial(e.title)
  if (!b.site && db.one('SELECT event FROM sites WHERE slug=? AND event!=?', cfg.slug, e.id))
    cfg.slug += '-' + e.id
  check(
    !db.one('SELECT event FROM sites WHERE slug=? AND event!=?', cfg.slug, e.id),
    'That URL is taken. Choose another slug.',
    409,
  )
  if (prior && b.site)
    check(prior.revision === b.revision, 'This event changed. Reload before editing.', 409)
  const bytes = JSON.stringify(cfg)
  check(
    bytes.length <= 8500000,
    'Use smaller uploads. Combined event media must be under 6 MB.',
    400,
  )
  if (!b.draft && b.site) {
    check(
      cfg.certificates !== 'Submitted project' || cfg.submissions,
      'Enable submissions to issue project certificates.',
      400,
    )
    check(
      !cfg.leaderboard || cfg.judges.length,
      'Assign a judge before enabling the leaderboard.',
      400,
    )
    check(!cfg.gallery || cfg.submissions, 'Enable submissions before enabling the gallery.', 400)
    check(
      cfg.tagline &&
        cfg.type &&
        cfg.eligibility &&
        cfg.mainLabel &&
        b.rules &&
        b.description &&
        b.contact,
      'Add a tagline, type, description, eligibility, rules, main round name and contact.',
      400,
    )
    check(!cfg.banner || cfg.alt, 'Add alternative text for the banner.', 400)
    check(!cfg.aboutImage || cfg.aboutAlt, 'Add alternative text for the overview image.', 400)
    for (const id of Object.keys(cfg.staff))
      check(
        db.one("SELECT id FROM people WHERE id=? AND role='Staff'", id),
        'Invalid staff member.',
        400,
      )
    for (const id of cfg.audience)
      check(
        db.one("SELECT id FROM people WHERE id=? AND role='Student'", id),
        'Invalid invitation recipient.',
        400,
      )
    check(!cfg.opens || cfg.opens < b.deadline, 'Registration must open before it closes.', 400)
    check(
      !cfg.submissions || (cfg.submitBy && (!cfg.submitFrom || cfg.submitFrom < cfg.submitBy)),
      'Check submission opening and deadline.',
      400,
    )
    check(
      !cfg.judges.length || (cfg.submissions && cfg.criteria.length),
      'Enable submissions and add scoring criteria for judges.',
      400,
    )
    check(
      !cfg.criteria.length || cfg.criteria.reduce((s, c) => s + c.weight, 0) === 100,
      'Scoring weights must add up to 100%.',
      400,
    )
    for (const key of [
      'themes',
      'awards',
      'experts',
      'sponsors',
      'faqs',
      'resources',
      'questions',
      'criteria',
      'stages',
    ])
      check(
        cfg[key].every((x) => x.name),
        'Complete the names in ' + key + '.',
        400,
      )
    check(
      cfg.resources.every((x) => x.link || x.file) && cfg.faqs.every((x) => x.detail),
      'Each resource needs a link or file and each FAQ needs an answer.',
      400,
    )
    check(
      cfg.questions.every(
        (x) => x.kind !== 'Choice' || x.options.split(',').filter((a) => a.trim()).length >= 2,
      ),
      'Add at least two comma-separated options.',
      400,
    )
    check(
      cfg.visibility === 'Public' || cfg.audience.length,
      'Select the students who can access this event.',
      400,
    )
    for (const j of cfg.judges)
      check(db.one("SELECT id FROM people WHERE id=? AND role='Judge'", j))
    if (!live)
      for (const s of cfg.stages)
        check(
          s.begins >= b.endDay + 'T' + b.end && s.ends > s.begins && s.venue,
          'Each later round needs a venue and times after the main round.',
          400,
        )
  }
  if (live) {
    check(!prior.released, 'Published results lock the microsite.', 409)
    check(prior.slug === cfg.slug, 'Published links are permanent.', 409)
    if (db.one('SELECT id FROM projects WHERE event=?', e.id)) {
      for (const k of [
        'criteria',
        'judges',
        'requireVideo',
        'requireFile',
        'requireRepo',
        'submissions',
      ])
        check(
          JSON.stringify(cfg[k]) === JSON.stringify(prior.cfg[k]),
          'Submission and scoring requirements are locked after the first submission.',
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
    'INSERT INTO sites(event,slug,config) VALUES(?,?,?) ON CONFLICT(event) DO UPDATE SET slug=excluded.slug,config=excluded.config,revision=revision+1',
    e.id,
    cfg.slug,
    bytes,
  )
  if (!live)
    for (const s of cfg.stages)
      db.run(
        'INSERT INTO rounds(event,label,venue,begins,ends,mode,primaryRound) VALUES(?,?,?,?,?,?,0)',
        e.id,
        s.name,
        s.venue,
        s.begins,
        s.ends,
        s.mode,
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
  editContent: z.object({
    event: id,
    description: long.min(1),
    tagline: short.min(1),
    revision: id,
  }),
  apply: z.object({ event: id, answers: z.array(z.string()).max(30) }),
  decide: z.object({ event: id, student: short, approve: z.boolean() }),
  submit: z.object({
    event: id,
    round: id,
    title: short.min(1),
    summary: long.min(1),
    repo: url,
    video: url,
    file: pdf,
  }),
  grade: z.object({
    event: id,
    project: id,
    marks: z.array(z.number().min(0).max(100)),
    feedback: long,
  }),
  curate: z.object({ event: id, project: id, approve: z.boolean() }),
  release: z.object({ event: id }),
  post: z.object({ event: id, message: long.min(1), parent: id.optional() }),
  moderate: z.object({ event: id, post: id }),
  archive: z.object({ event: id }),
}
const entrant = (r) => (r.team ? 'team-' + r.team : 'person-' + r.id)
export function deliver(db) {
  for (const a of db.all('SELECT * FROM outbox WHERE due<=? ORDER BY due,id', clock(db))) {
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
          'INSERT INTO notices(recipient,event,message) VALUES(?,?,?)',
          r.student,
          a.event,
          a.message,
        )
      }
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
  switch (ctx.action) {
    case 'editContent':
      live()
      check(actor.role === 'Staff' && cfg.staff[who] === 'Editor')
      check(rec.revision === b.revision, 'Content changed. Reload to see the latest version.', 409)
      run('UPDATE events SET description=? WHERE id=?', b.description, event)
      run(
        'UPDATE sites SET config=?,revision=revision+1 WHERE event=?',
        JSON.stringify({ ...cfg, tagline: b.tagline }),
        event,
      )
      notify(e.owner, 'Overview updated by ' + actor.name)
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
      if (cfg.review) notify(e.owner, 'New application for ' + e.title)
      break
    }
    case 'decide':
      owns()
      live()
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
      check(
        !one(
          'SELECT g.project FROM grades g JOIN projects p ON g.project=p.id WHERE p.event=? AND p.round=? AND p.entrant=?',
          event,
          b.round,
          key,
        ),
        'This entry is being evaluated.',
        409,
      )
      run(
        'INSERT INTO projects(event,round,entrant,student,content,created) VALUES(?,?,?,?,?,?) ON CONFLICT(event,round,entrant) DO UPDATE SET content=excluded.content,student=excluded.student,created=excluded.created,approved=0',
        event,
        b.round,
        key,
        who,
        JSON.stringify(b),
        now,
      )
      notify(e.owner, 'Project submitted for ' + e.title)
      break
    }
    case 'grade': {
      role('Judge')
      check(cfg.judges.includes(who) && !rec.released && ['Live', 'Ended'].includes(e.status))
      check(b.marks.length === cfg.criteria.length && b.marks.length, 'Score every criterion.', 400)
      const score = b.marks.reduce((s, m, i) => s + (m * cfg.criteria[i].weight) / 100, 0)
      run(
        'INSERT OR REPLACE INTO grades VALUES(?,?,?,?,?)',
        b.project,
        who,
        score,
        JSON.stringify(b.marks),
        b.feedback,
      )
      log('Evaluation for ' + b.project + ' ' + JSON.stringify(b.marks))
      return
    }
    case 'curate':
      owns()
      check(['Live', 'Ended'].includes(e.status) && !rec.released && cfg.gallery)
      run('UPDATE projects SET approved=? WHERE id=?', Number(b.approve), b.project)
      break
    case 'release':
      owns()
      check(
        !rec.released &&
          ['Live', 'Ended'].includes(e.status) &&
          cfg.submissions &&
          now >= cfg.submitBy,
        'Wait until the submission deadline.',
        409,
      )
      check(
        one('SELECT id FROM projects WHERE event=?', event) &&
          !one(
            'SELECT id FROM projects WHERE event=? AND (SELECT count(*) FROM grades WHERE project=projects.id)<?',
            event,
            cfg.judges.length,
          ),
        'Wait for all assigned reviews.',
        409,
      )
      check(cfg.judges.length || cfg.gallery, 'Assign judges or enable a gallery.', 400)
      run('UPDATE sites SET released=? WHERE event=?', now, event)
      broadcast('Results released for ' + e.title)
      break
    case 'post':
      live()
      check(
        cfg.discussion &&
          (actor.id === e.owner ||
            (actor.role === 'Staff' && ['Mentor', 'Coordinator'].includes(cfg.staff[who])) ||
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
          (!cfg.submissions || rec.released || now >= cfg.submitBy),
        'Finish the event before archiving.',
        409,
      )
      run("UPDATE events SET status='Archived' WHERE id=?", event)
      break
  }
  log(ctx.action + ' · ' + (b.project || b.student || b.post || ''))
}
export function extraView(db, actor, e, rec) {
  const owner = actor.id === e.owner,
    judge = actor.role === 'Judge',
    cfg = rec.cfg
  const self = db.one('SELECT * FROM roster WHERE event=? AND student=?', e.id, actor.id)
  const assignment = actor.role === 'Staff' ? cfg.staff[actor.id] : undefined
  const applications =
    owner || assignment === 'Coordinator'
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
    results = [],
    gallery = []
  for (const row of db.all(
    'SELECT p.*,round(avg(g.score),2) score,count(g.judge) reviews FROM projects p LEFT JOIN grades g ON p.id=g.project WHERE p.event=? GROUP BY p.id ORDER BY score DESC,p.id',
    e.id,
  )) {
    const body = JSON.parse(row.content)
    if (owner || judge || (self && row.entrant === entrant(self))) {
      const marks = judge
        ? db.one('SELECT marks,feedback FROM grades WHERE project=? AND judge=?', row.id, actor.id)
        : null
      projects.push({
        ...body,
        id: row.id,
        created: row.created,
        locked: !!row.reviews,
        marks: marks && JSON.parse(marks.marks),
        feedback: marks?.feedback,
        ...(owner
          ? { approved: row.approved, score: row.score, reviews: row.reviews, student: row.student }
          : {}),
      })
    }
    if (rec.released) {
      if (row.score != null) results.push({ title: body.title, score: row.score, round: row.round })
      if (cfg.gallery && row.approved)
        gallery.push({ title: body.title, summary: body.summary, round: row.round })
    }
  }
  const directory = cfg.participants
    ? db.all(
        'SELECT t.name,count(r.id) size FROM teams t JOIN roster r ON r.team=t.id WHERE t.public=1 AND t.event=? GROUP BY t.id',
        e.id,
      )
    : []
  return {
    site:
      owner || actor.role === 'Reviewer' ? cfg : { ...cfg, audience: [], judges: [], staff: {} },
    assignment,
    certificate: certificate(db, e, self, cfg),
    scheduled: owner
      ? db.all('SELECT due,audience,message FROM outbox WHERE event=? ORDER BY due', e.id)
      : [],
    revision: rec.revision,
    released: rec.released,
    applications,
    application: db.one(
      'SELECT state FROM applications WHERE event=? AND student=?',
      e.id,
      actor.id,
    )?.state,
    posts,
    projects,
    results,
    gallery,
    directory,
    participants: db.one("SELECT count(*) n FROM roster WHERE event=? AND duty='Participant'", e.id)
      .n,
    audit: owner
      ? db.all('SELECT detail,created FROM history WHERE event=? ORDER BY id DESC LIMIT 35', e.id)
      : [],
  }
}
