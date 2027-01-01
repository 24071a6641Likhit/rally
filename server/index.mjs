import { rateLimit } from 'express-rate-limit'
import { candidates } from './invitations.mjs'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import express from 'express'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ZodError } from 'zod'
import { openStore } from './database.mjs'
import { openCloudStore, supabase } from './cloud-store.mjs'
import { prepareFiles, downloadFile } from './files.mjs'
import { academicActions, previewAcademicImport } from './academic.mjs'
import { registerAccountRoutes, accountChange, resolveSession } from './accounts.mjs'
import { mailSettings } from './mail.mjs'
import { clock, reconcile } from './attendance.mjs'
import { snapshot } from './read.mjs'
import { mutate, Problem, processScheduledWork } from './actions.mjs'
import { certificate, site, previewPublishingSlug } from './sites.mjs'
import { randomUUID } from 'node:crypto'
import { autosave, loadDraft } from './drafts.mjs'
import { changeClub, clubActions, clubMemberCandidates, previewClubTemplate, workspaceActor } from './clubs.mjs'
import { drainAlertMail, markInterruptedMail, previewEventAlert } from './event-alerts.mjs'
import { drainInviteMail } from './email-invites.mjs'
import { clubReport, reportCsv } from './reports.mjs'

export function api(store, options) {
  const app = express()
  store.inAppOnly = !!options.inAppOnly
  store.pilotDirectory = !!store.refresh
  app.disable('x-powered-by')
  app.get('/healthz', async (_req, res) => {
    try {
      if (store.refresh) await store.refresh()
      res.set('Cache-Control', 'no-store').json({ ok: !!store.one('SELECT 1 FROM config'), inAppOnly: !!options.inAppOnly })
    } catch {
      res.status(503).json({ ok: false })
    }
  })
  if (store.refresh) app.use(['/api', '/verify'], async (req, res, next) => {
    await store.refresh()
    next()
  })
  if (options.inAppOnly) app.use(['/api/auth/code', '/api/auth/reset'], (_req, res) =>
    res.status(403).json({ error: 'Email delivery and password recovery are unavailable in this demo.' }))
  app.use('/api/auth', express.json({ limit: '16kb' }))
  registerAccountRoutes(app, store, options)
  if (store.download) app.get('/api/files/:key', (req, res) =>
    downloadFile(store, workspaceActor(store, res.locals.actor, req.get('x-rally-club'), true), req.params.key, res))
  app.use('/api/action', express.json({ limit: store.stage ? '12mb' : '64mb' }))
  app.post('/api/alerts/preview', express.json({ limit: '8kb' }), (req, res) => {
    const actor = workspaceActor(store, res.locals.actor, req.get('x-rally-club'), true)
    res.set('Cache-Control', 'no-store').json(previewEventAlert(store, actor, req.body))
  })
  app.post('/api/clubs/:club/template-preview', express.json({ limit: '2kb' }), (req, res) => {
    const actor = workspaceActor(store, res.locals.actor, req.get('x-rally-club'), true)
    const preview = previewClubTemplate(store, actor, req.params.club, req.body)
    res.set('Cache-Control', 'no-store').json(preview)
  })
  app.post('/api/publishing/slug', express.json({ limit: '2kb' }), (req, res) => {
    const actor = workspaceActor(store, res.locals.actor, req.get('x-rally-club'), true)
    res.set('Cache-Control', 'no-store').json(previewPublishingSlug(store, actor, req.body))
  })
  app.post('/api/clubs/report', express.json({ limit: '2kb' }), (req, res) => {
    const actor = workspaceActor(store, res.locals.actor, req.get('x-rally-club'), true)
    const { rows, format } = clubReport(store, actor, req.body)
    res.set('Cache-Control', 'no-store')
    if (format === 'csv') return res.attachment('rally-club-report.csv').type('text/csv').send(reportCsv(rows))
    res.json(rows)
  })
  app.post('/api/academic/preview', express.json({ limit: '2mb' }), (req, res) => {
    const preview = previewAcademicImport(store, workspaceActor(store, res.locals.actor, req.get('x-rally-club'), true), req.body)
    res.set('Cache-Control', 'no-store').json(preview)
  })
  const instance = randomUUID()
  app.post(
    '/api/clubs/:club/candidates',
    rateLimit({
      windowMs: 60000,
      limit: 30,
      keyGenerator: (_req, res) => res.locals.actor.id,
      message: { error: 'Too many searches. Please try again in a minute.' },
    }),
    express.json({ limit: '2kb' }),
    (req, res) => {
      const actor = workspaceActor(store, res.locals.actor, req.get('x-rally-club'), true)
      res.set('Cache-Control', 'no-store').json(clubMemberCandidates(store, actor, req.params.club, req.body?.query))
    },
  )
  app.get(
    '/api/teams/:team/candidates',
    rateLimit({
      windowMs: 60000,
      limit: 90,
      keyGenerator: (_req, res) => res.locals.actor.id,
      message: { error: 'Too many searches. Please try again in a minute.' },
    }),
    (req, res) => {
      res
        .set('Cache-Control', 'no-store')
        .json(candidates(store, workspaceActor(store, res.locals.actor, req.get('x-rally-club'), true),
          req.params.team, { query: req.query.q }).people)
    },
  )
  app.get('/api/drafts/:id', (req, res) =>
    res.set('Cache-Control', 'no-store').json(loadDraft(store,
      workspaceActor(store, res.locals.actor, req.get('x-rally-club'), true), req.params.id)),
  )
  app.get('/api/state', (req, res) => {
    const actor = workspaceActor(store, res.locals.actor, req.get('x-rally-club'))
    const version =
      instance +
      '-' +
      actor.id + '-' + (actor.workspaceId ?? 'personal') + '-' + actor.role +
      '-' +
      (store.revision ?? store.one('SELECT total_changes() n').n) +
      '-' +
      store.one('PRAGMA data_version').data_version +
      '-' +
      clock(store)
    if (req.get('x-rally-version') === version) return res.sendStatus(204)
    res.set('x-rally-version', version).set('Cache-Control', 'no-store').json(snapshot(store, actor))
  })
  app.get('/verify/:registration/:code', (req, res) => {
    const r = store.one(
      'SELECT r.*,p.name FROM roster r JOIN people p ON r.student=p.id WHERE r.id=?',
      req.params.registration,
    )
    const e = r && store.one('SELECT * FROM events WHERE id=?', r.event)
    const cfg = e && site(store, e.id).cfg
    res.type('text/plain')
    if (!e || certificate(store, e, r, cfg) !== req.params.code)
      return res.status(404).send('No active certificate matches this link.')
    res.send(
      [
        'Rally · Verified certificate',
        r.name,
        e.title,
        e.club,
        cfg.certificates,
        req.params.code,
      ].join('\n'),
    )
  })
  app.post('/api/action', async (req, res) => {
    if (!req.body?.action) throw new Problem('Expected an action.', 400)
    if (options.inAppOnly && req.body.action === 'inviteEmail')
      throw new Problem('Email is disabled for this pilot. Invite the student in Rally.', 409)
    if (store.pilotDirectory && req.body.action === 'inviteEmail' &&
      !store.one('SELECT 1 FROM identities WHERE person=? AND verifiedAt IS NOT NULL', res.locals.actor.id))
      throw new Problem('Verify your email before sending invitations by email.', 403)
    const person = res.locals.actor.id
    const selector = req.get('x-rally-club')
    const effects = { scheduledChanged: false }
    const result = await store.write(() => {
      const session = resolveSession(
        store,
        req.get('x-rally-tab'),
        req.headers.cookie,
        options.origin.startsWith('https://'),
      )
      if (session?.person !== person) throw new Problem('Please sign in again.', 401)
      const actor = workspaceActor(store, store.one('SELECT * FROM people WHERE id=?', person), selector, true)
      if (store.stage) prepareFiles(store, actor, req.body)
      if (clubActions.includes(req.body.action)) return changeClub(store, actor, req.body)
      if (req.body.action === 'autosave') return autosave(store, actor, req.body)
      if (['profile', 'access'].includes(req.body.action))
        return accountChange(store, actor, req.body)
      if (
        (actor.role === 'Member' && !['read', 'acknowledgeAlert'].includes(req.body.action)) ||
        (actor.role === 'Administrator' &&
          !['read', 'advance', 'acknowledgeAlert', ...academicActions].includes(req.body.action))
      )
        throw new Problem('Access denied.', 403)
      return mutate(store, actor, req.body, effects)
    })
    if (req.body.action === 'autosave') {
      if (result.id.startsWith('event-')) app.emit('updated')
      else app.emit('draftSaved', person, result)
      return res.json(result)
    }
    app.emit(
      'updated',
      !effects.scheduledChanged &&
        ['bookmark', 'importBookmarks', 'discardDraft', 'read'].includes(req.body.action)
        ? person
        : undefined,
    )
    const actor = workspaceActor(store, store.one('SELECT * FROM people WHERE id=?', person), selector)
    res.json({ result, state: snapshot(store, actor) })
  })
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' })
    if (err.status === 413)
      return res
        .status(413)
        .json({ error: 'Uploads exceed the request limit. Choose smaller files.' })
    if (err instanceof ZodError)
      return res.status(400).json({
        error: 'Please check ' + err.issues[0].path.join('.') + '. ' + err.issues[0].message,
      })
    if (err instanceof Problem) return res.status(err.status).json({ error: err.message })
    console.error('Request failed', err.name, err.code)
    res.status(500).json({ error: 'Could not complete that action.' })
  })
  return app
}
export function attachUpdates(app, store, origin) {
  const server = createServer(app)
  const io = new Server(server, {
    serveClient: false,
    allowRequest: (req, done) => done(null, req.headers.origin === origin),
  })
  io.use(async (socket, next) => {
    if (store.refresh) {
      try { await store.refresh() } catch { return next(new Error('Storage unavailable')) }
    }
    const session = resolveSession(
      store,
      socket.handshake.auth?.slot,
      socket.handshake.headers.cookie,
      origin.startsWith('https://'),
    )
    if (!session) return next(new Error('Sign in required'))
    socket.data.session = session
    next()
  })
  io.on('connection', (socket) => {
    const timer = setTimeout(
      () => socket.disconnect(true),
      Math.max(0, socket.data.session.expires - Date.now()),
    )
    socket.on('disconnect', () => clearTimeout(timer))
  })
  function notify(target, kind, payload) {
    for (const socket of io.sockets.sockets.values()) {
      const { person, digest, expires } = socket.data.session
      if (target && person !== target) continue
      if (
        expires <= Date.now() ||
        !store.one('SELECT 1 FROM login_sessions WHERE digest=?', digest)
      )
        socket.disconnect(true)
      else if (payload === undefined) socket.emit(kind)
      else socket.emit(kind, payload)
    }
  }
  app.on('updated', (target) => notify(target, 'refresh'))
  app.on('draftSaved', (owner, summary) => notify(owner, 'draftSaved', summary))
  return server
}

export function startScheduledWork(app, store, intervalMs = 15_000) {
  let busy = false
  async function tick() {
    if (busy) return
    busy = true
    try {
      const job = store.write(() => {
        if (!processScheduledWork(store)) return false
        reconcile(store)
        return true
      })
      if (job instanceof Promise ? await job : job) app.emit('updated')
    } catch (err) {
      console.error('Scheduled work failed', err.name, err.code)
    } finally {
      busy = false
    }
  }

  tick()
  if (store.simulated) return () => {}
  const timer = setInterval(tick, intervalMs).unref()
  return () => clearInterval(timer)
}

function startAlertMail(app, store, options) {
  let running = false
  let stopped = false
  async function pump() {
    if (running || stopped) return
    running = true
    try {
      const delivery = { ...options, changed: () => app.emit('updated') }
      await drainAlertMail(store, delivery)
      await drainInviteMail(store, delivery)
    } catch (error) {
      console.error('Alert delivery worker failed', error.name, error.code)
    } finally {
      running = false
    }
  }
  const kick = () => queueMicrotask(pump)
  app.on('updated', kick)
  const timer = setInterval(pump, 15_000).unref()
  kick()
  return () => {
    stopped = true
    clearInterval(timer)
    app.off('updated', kick)
  }
}

async function start() {
  const mailDemo = process.argv.includes('--mail-demo')
  const port = Number(process.env.PORT || (mailDemo ? 4174 : 4173))
  const render = process.env.RENDER === 'true'
  const cloud = render || !!process.env.RALLY_SUPABASE_URL
  const local = !cloud && !process.env.RALLY_ORIGIN && process.env.NODE_ENV !== 'production'
  if (!local && process.argv.includes('--dev')) throw Error('Development mode is local only.')
  if (mailDemo && (!local || process.env.RALLY_SMTP_URL || process.argv.includes('--dev')))
    throw Error('Run the mail demo locally without SMTP, a hosted origin or the dev server.')
  const origin = local ? 'http://127.0.0.1:' + port :
    process.env.RALLY_ORIGIN || (render && process.env.RENDER_EXTERNAL_URL)
  if (!local && (!origin?.startsWith('https://') || new URL(origin).origin !== origin))
    throw Error('Set RALLY_ORIGIN to the public HTTPS origin.')
  if (!local && !cloud && (!process.env.RALLY_DB || process.env.RALLY_DB === ':memory:'))
    throw Error('Set a persistent database path or configure Supabase.')
  const store = cloud ? await openCloudStore(supabase()) : openStore(mailDemo ? ':memory:' : process.env.RALLY_DB || 'rally-v2.sqlite', {
    fixtures: mailDemo || (local && process.env.RALLY_FIXTURES === '1'),
  })
  if (!local && store.simulated)
    throw Error('Use a separate database without fixtures for deployment.')
  const demo = mailDemo ? await (await import('./demo-mail.mjs')).mailDemo(store, origin) : null
  const options = demo?.options ?? { origin, ...mailSettings(local) }
  const app = api(store, options)
  demo?.mount(app)
  if (demo) console.log('Local inbox · ' + origin + '/mail')
  if (!local) app.set('trust proxy', render ? 1 : 'loopback')
  if (process.argv.includes('--dev')) {
    const { createServer } = await import('vite')
    const vite = await createServer({
      server: {
        middlewareMode: true,
        fs: {
          deny: [
            '.env',
            '.env.*',
            '*.{crt,pem}',
            '**/.git/**',
            '**/*.sqlite*',
            '**/.rally-local/**',
          ],
        },
      },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  } else {
    app.get('/mail.html', (_, res) => demo ? res.redirect('/mail') : res.sendStatus(404))
    app.use(express.static('dist'))
    app.get(['/', '/events/:slug', '/manage/:id'], (_, res) =>
      res.sendFile(resolve('dist/index.html')),
    )
  }
  const server = attachUpdates(app, store, origin)
  await store.write(() => {
    markInterruptedMail(store)
    store.run("UPDATE email_invites SET status='Uncertain',pendingToken=NULL WHERE status='Sending'")
  })
  server.once('close', startScheduledWork(app, store))
  server.once('close', startAlertMail(app, store, options))
  server.listen(port, render ? '0.0.0.0' : '127.0.0.1', () => console.log('Rally · ' + origin))
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await start()
