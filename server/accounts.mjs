import { randomBytes, createHash, randomInt } from 'node:crypto'
import { hash, verify } from '@node-rs/argon2'
import { parseCookie } from 'cookie'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { check, Problem } from './attendance.mjs'

export function installAccounts(store) {
  store.db.exec(`
    CREATE TABLE IF NOT EXISTS identities(
      person TEXT PRIMARY KEY REFERENCES people, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      passwordHash TEXT NOT NULL, verifiedAt INTEGER, profile TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1, requested TEXT NOT NULL, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS login_sessions(
      digest TEXT PRIMARY KEY, slot TEXT NOT NULL, person TEXT NOT NULL REFERENCES identities(person),
      expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS session_person ON login_sessions(person);
    CREATE TABLE IF NOT EXISTS pilot_aliases(
      address TEXT PRIMARY KEY COLLATE NOCASE,
      person TEXT NOT NULL UNIQUE REFERENCES identities(person) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS email_codes(
      email TEXT COLLATE NOCASE, purpose TEXT, digest TEXT NOT NULL, expires INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(email,purpose)
    );
  `)
}

const text = z.string().trim().min(1).max(100)
const optional = z.string().trim().max(100).default('')
const email = z.string().trim().toLowerCase().pipe(z.email().max(254))
// A reserved, non-deliverable address lets pilot usernames share the existing
// unique login index without making any claim about a real mailbox.
const pilotUsername = z.string().trim().toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_]{2,29}$/, 'Use 3–30 letters, digits or underscores. Start with a letter or digit.')
  .transform(name => name + '@rally.example')
const code = z.string().regex(/^\d{8}$/, 'Enter the 8-digit code.')
const password = z.string().min(15).max(256)
const purpose = z.enum(['signup', 'reset'])
const roles = z.enum(['Student', 'Organizer', 'Instructor', 'Verifier', 'Administrator', 'Member'])
const profile = z.object({
  name: text,
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{7,15}$/, 'Use 7–15 digits with an optional + prefix.'),
  institution: text,
  branch: text,
  programme: optional,
  rollNumber: optional,
  studyYear: z
    .string()
    .regex(/^(?:[1-9]|1[0-2])?$/)
    .default(''),
  graduationYear: z
    .string()
    .regex(/^(?:20\d{2})?$/)
    .default(''),
})
const digest = (value) => createHash('sha256').update(value).digest('hex')
const ttl = 12 * 60 * 60 * 1000
const newToken = () => randomBytes(32).toString('base64url')
const dummy = hash(newToken())
const validSlot = (value) => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value)
const cookieName = (slot, secure) => (secure ? '__Host-' : '') + 'rally-' + slot
export function resolveSession(store, slot, cookies, secure) {
  if (!validSlot(slot)) return
  const token = parseCookie(cookies || '')[cookieName(slot, secure)]
  if (!token) return
  return store.one(
    `SELECT digest,person,expires FROM login_sessions
    WHERE digest=? AND slot=? AND expires>?`,
    digest(token),
    slot,
    Date.now(),
  )
}

export function registerAccountRoutes(app, store, { origin, deliverCode, localMail = false, demoMail = false }) {
  const secure = origin.startsWith('https://')
  const { one, run, write } = store
  const ipLimit = (limit) =>
    rateLimit({
      windowMs: 15 * 60_000,
      limit,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: 'Too many attempts. Try again in 15 minutes.' },
    })
  const addressLimit = (limit) =>
    rateLimit({
      windowMs: 15 * 60_000,
      limit,
      keyGenerator: (req) => email.parse(req.body?.email),
      legacyHeaders: false,
      message: { error: 'Too many attempts for this email. Try again in 15 minutes.' },
    })
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    check(!req.get('origin') || req.get('origin') === origin, 'Unexpected request origin.')
    check(validSlot(req.get('x-rally-tab')), 'Open Rally in a new tab.', 401)
    if (req.method !== 'GET') check(req.is('application/json'), 'Expected JSON.', 400)
    next()
  })
  async function issue(req, res, person, passwordHash, createAccount) {
    const slot = req.get('x-rally-tab')
    const prior = resolveSession(store, slot, req.headers.cookie, secure)
    const token = newToken()
    await write(() => {
      createAccount?.()
      if (passwordHash) check(one('SELECT 1 FROM identities WHERE person=? AND passwordHash=?', person, passwordHash),
        'Please sign in again.', 401)
      run(
        'DELETE FROM login_sessions WHERE expires<=? OR digest=?',
        Date.now(),
        prior?.digest ?? '',
      )
      run(
        'INSERT INTO login_sessions VALUES(?,?,?,?)',
        digest(token),
        slot,
        person,
        Date.now() + ttl,
      )
    })
    res.cookie(cookieName(slot, secure), token, {
      secure,
      httpOnly: true,
      sameSite: 'strict',
      path: '/',
      maxAge: ttl,
    })
    app.emit('updated')
    res.json({ ok: true })
  }
  app.use('/api/auth', ipLimit(80))
  if (store.inAppOnly) {
    app.post('/api/auth/signup', ipLimit(25), async (req, res) => {
      const { username: address, name, password: secret } = z.object({
        username: pilotUsername,
        name: text,
        password,
      }).strict().parse(req.body)
      const person = randomBytes(12).toString('hex')
      const passwordHash = await hash(secret)
      await issue(req, res, person, passwordHash, () => {
        check(!one('SELECT 1 FROM identities WHERE email=?', address) &&
          !one('SELECT 1 FROM pilot_aliases WHERE address=?', address),
          'That username is taken. Try another or sign in.', 409)
        run("INSERT INTO people VALUES(?,?,'Student',NULL)", person, name)
        run("INSERT INTO identities(person,email,passwordHash,profile,requested,created) VALUES(?,?,?,?,'Student',?)",
          person, address, passwordHash, JSON.stringify({ name }), Date.now())
      })
    })
  }
  // Existing usernames keep working after enabling email and after linking a mailbox.
  app.post('/api/auth/login', (req, res, next) => {
    const login = req.body?.email
    if (typeof login === 'string') {
      const address = login.includes('@') ? email.parse(login) : pilotUsername.parse(login)
      req.body.email = one(`SELECT i.email FROM pilot_aliases a JOIN identities i ON i.person=a.person
        WHERE a.address=?`, address)?.email ?? address
    }
    next()
  })
  const codeLimit = addressLimit(5)
  async function sendCode(address, use, key = use) {
    check(
      !address.endsWith('@rally.example'),
      'Use a real email address. Demo addresses cannot receive mail.',
      400,
    )
    const value = String(randomInt(10000000, 100000000))
    const exists = !!one('SELECT 1 FROM identities WHERE email=?', address)
    const now = Date.now()
    const proof = await hash(value)
    await write(() => {
      run('DELETE FROM email_codes WHERE expires<=?', now)
      const last = one('SELECT expires FROM email_codes WHERE email=? AND purpose=?', address, key)
      check(
        !last || last.expires <= now + 540000,
        'Wait a minute before requesting another code.',
        429,
      )
      run(
        'INSERT OR REPLACE INTO email_codes(email,purpose,digest,expires) VALUES(?,?,?,?)',
        address,
        key,
        proof,
        now + 600000,
      )
    })
    try {
      await deliverCode({ address, use, value, exists })
    } catch {
      await write(() => run('DELETE FROM email_codes WHERE digest=?', proof))
      throw new Problem('Unable to deliver email. Please try again later.', 503)
    }
  }
  app.post('/api/auth/code', codeLimit, async (req, res) => {
    const { email: address, purpose: use } = z.object({ email, purpose }).parse(req.body)
    await sendCode(address, use)
    res.json({ localMail, demoMail })
  })
  async function verifyCode(address, use, value) {
    const row = one(
      'SELECT * FROM email_codes WHERE email=? AND purpose=? AND expires>? AND attempts<5',
      address,
      use,
      Date.now(),
    )
    const invalid = 'That code is invalid or expired. Request a new code.'
    check(row, invalid, 400)
    await write(() => {
      const attempted = store.db.prepare('UPDATE email_codes SET attempts=attempts+1 WHERE digest=? AND attempts<5 AND expires>?').run(row.digest, Date.now())
      check(attempted.changes === 1, invalid, 400)
    })
    check(await verify(row.digest, value), invalid, 400)
    return () => {
      const result = store.db
        .prepare('DELETE FROM email_codes WHERE digest=? AND expires>?')
        .run(row.digest, Date.now())
      check(result.changes === 1, invalid, 400)
    }
  }
  app.post('/api/auth/signup', addressLimit(10), async (req, res) => {
    const {
      email: address,
      password: secret,
      code: value,
      details,
    } = z
      .object({
        email,
        password,
        code,
        details: profile,
      })
      .strict()
      .parse(req.body)
    const consume = await verifyCode(address, 'signup', value)
    const person = randomBytes(12).toString('hex')
    const passwordHash = await hash(secret)
    await write(() => {
      consume()
      check(
        !one('SELECT 1 FROM identities WHERE email=?', address),
        'This address is registered. Sign in instead.',
        409,
      )
      run('INSERT INTO people VALUES(?,?,?,NULL)', person, details.name, 'Student')
      run(
        'INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created) VALUES(?,?,?,?,?,?,?)',
        person,
        address,
        passwordHash,
        Date.now(),
        JSON.stringify(details),
        'Student',
        Date.now(),
      )
    })
    await issue(req, res, person, passwordHash)
  })
  app.post('/api/auth/login', addressLimit(12), async (req, res) => {
    const { email: address, password: secret } = z
      .object({ email, password: z.string().min(1).max(256) })
      .parse(req.body)
    const row = one('SELECT person,passwordHash FROM identities WHERE email=?', address)
    const ok = await verify(row?.passwordHash ?? (await dummy), secret)
    check(
      ok &&
        row &&
        one(
          'SELECT 1 FROM identities WHERE person=? AND passwordHash=?',
          row.person,
          row.passwordHash,
        ),
      'Incorrect email or password.',
      401,
    )
    await issue(req, res, row.person, row.passwordHash)
  })
  app.post('/api/auth/reset', addressLimit(10), async (req, res) => {
    const {
      email: address,
      password: secret,
      code: value,
    } = z.object({ email, password, code }).parse(req.body)
    const consume = await verifyCode(address, 'reset', value)
    const passwordHash = await hash(secret)
    await write(() => {
      consume()
      const row = one('SELECT person FROM identities WHERE email=?', address)
      check(row, 'No account found for this email.', 400)
      run('UPDATE identities SET passwordHash=? WHERE person=?', passwordHash, row.person)
      run('DELETE FROM login_sessions WHERE person=?', row.person)
    })
    app.emit('updated')
    res.json({ ok: true })
  })
  app.use('/api', async (req, res, next) => {
    const slot = req.get('x-rally-tab')
    const session = resolveSession(store, slot, req.headers.cookie, secure)
    check(session, 'Please sign in again.', 401)
    if (req.method === 'POST' && req.path === '/logout') {
      await write(() => run('DELETE FROM login_sessions WHERE digest=?', session.digest))
      res.clearCookie(cookieName(slot, secure), {
        secure,
        httpOnly: true,
        sameSite: 'strict',
        path: '/',
      })
      app.emit('updated')
      return res.json({ ok: true })
    }
    res.locals.actor = one('SELECT id,name,club,role FROM people WHERE id=?', session.person)
    next()
  })
  if (!store.inAppOnly) {
    // Shared fixture accounts can never be converted to personal recovery addresses.
    function eligible(person) {
      const row = one('SELECT email,passwordHash,verifiedAt FROM identities WHERE person=?', person)
      check(/^[a-f0-9]{24}$/.test(person) && row?.verifiedAt == null && row?.email.endsWith('@rally.example'),
        'Only personal username accounts can add an email.', 403)
      return row
    }
    app.post('/api/auth/link-code', codeLimit, async (req, res) => {
      const person = res.locals.actor.id
      eligible(person)
      await sendCode(email.parse(req.body.email), 'link', 'link-' + person)
      res.json({ ok: true })
    })
    app.post('/api/auth/link', ipLimit(12), async (req, res) => {
      const { email: address, password: secret, code: value } =
        z.object({ email, password, code }).strict().parse(req.body)
      const person = res.locals.actor.id
      const row = eligible(person)
      const consume = await verifyCode(address, 'link-' + person, value)
      check(await verify(row.passwordHash, secret), 'Incorrect password.', 400)
      await write(() => {
        const session = resolveSession(store, req.get('x-rally-tab'), req.headers.cookie, secure)
        check(session?.person === person && eligible(person).passwordHash === row.passwordHash,
          'Please sign in again.', 401)
        consume()
        check(!one('SELECT 1 FROM identities WHERE email=?', address), 'This address is already registered.', 409)
        run('INSERT INTO pilot_aliases(address,person) VALUES(?,?)', row.email, person)
        run('UPDATE identities SET email=?,verifiedAt=?,revision=revision+1 WHERE person=?', address, Date.now(), person)
        run('DELETE FROM email_codes WHERE email=? OR purpose=?', address, 'link-' + person)
        run('DELETE FROM login_sessions WHERE person=? AND digest<>?', person, session.digest)
      })
      app.emit('updated')
      res.json({ ok: true })
    })
  }
}

export function accountChange(store, actor, body) {
  if (body.action === 'profile') {
    const { details, revision } = z
      .object({ details: profile, revision: z.number().int().positive() })
      .parse(body)
    const result = store.db
      .prepare('UPDATE identities SET profile=?,revision=revision+1 WHERE person=? AND revision=?')
      .run(JSON.stringify(details), actor.id, revision)
    check(result.changes === 1, 'Your profile changed. Reopen it to see the latest details.', 409)
    store.run('UPDATE people SET name=? WHERE id=?', details.name, actor.id)
    actor.name = details.name
    return
  }
  check(actor.role === 'Administrator')
  const { person, role, club, revision } = z
    .object({ person: text, role: roles, club: optional, revision: z.number().int().positive() })
    .parse(body)
  check(person !== actor.id, 'Another administrator must change your role.')
  const target = store.one(
    'SELECT role,club,revision FROM people JOIN identities ON person=id WHERE id=?',
    person,
  )
  check(
    target && target.revision === revision,
    'The account changed. Review its latest settings.',
    409,
  )
  check(
    !['Organizer', 'Verifier'].includes(role) && !club,
    'Use Campus clubs and Event access to grant organizer or verifier permissions.',
  )
  // Memberships and event assignments are independent of campus roles.
  if (target.role === 'Instructor' && role !== 'Instructor')
    check(
      !store.one('SELECT 1 FROM meetings WHERE instructor=?', person),
      'Reassign this instructor’s classes before changing their role.',
      409,
    )
  if (target.role === 'Student' && role !== 'Student') {
    check(
      !store.one(
        `SELECT 1 FROM roster r JOIN events e ON e.id=r.event
        WHERE r.student=? AND e.status='Live'`,
        person,
      ) &&
        !store.one(
          `SELECT 1 FROM teams t JOIN events e ON e.id=t.event
          WHERE t.captain=? AND e.status='Live'`,
          person,
        ),
      'Withdraw this student from active events and teams before changing their role.',
      409,
    )
    for (const inv of store.all(
      `SELECT i.requestId,t.event,t.captain,t.name teamName,p.name studentName
      FROM invites i JOIN teams t ON t.id=i.team JOIN people p ON p.id=i.student
      WHERE i.student=?`,
      person,
    )) {
      store.run('DELETE FROM invites WHERE requestId=?', inv.requestId)
      store.run(
        'INSERT INTO notices(recipient,event,message) VALUES(?,?,?)',
        inv.captain,
        inv.event,
        inv.studentName + ' is no longer available to join ' + inv.teamName + '.',
      )
    }
    store.run(
      `DELETE FROM applications WHERE student=? AND state='Pending'
      AND event IN (SELECT id FROM events WHERE status='Live')`,
      person,
    )
  }
  if (role !== 'Student') store.run('DELETE FROM invites WHERE student=?', person)
  store.run('UPDATE people SET role=?, club=NULL WHERE id=?', role, person)
  store.run('UPDATE identities SET revision=revision+1 WHERE person=?', person)
  store.run('DELETE FROM login_sessions WHERE person=?', person)
  store.run(
    'INSERT INTO history(actor,subject,detail) VALUES(?,?,?)',
    actor.id,
    person,
    'Access changed from ' + target.role + ' to ' + role,
  )
}
