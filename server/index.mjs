import { createServer } from 'node:http'
import { Server } from 'socket.io'
import express from 'express'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ZodError } from 'zod'
import { openStore } from './database.mjs'
import { snapshot } from './read.mjs'
import { mutate, Problem } from './actions.mjs'
import { certificate, site } from './sites.mjs'
import { randomUUID } from 'node:crypto'

export function api(store) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '10mb' }))
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const actor = store.one('SELECT * FROM people WHERE id=?', req.get('x-demo-actor') || 'anika')
    if (!actor) throw new Problem('Choose a demo account.', 401)
    res.locals.actor = actor
    next()
  })
  const instance = randomUUID()
  app.get('/api/state', (req, res) => {
    const version =
      instance + '-' + res.locals.actor.id + '-' + store.one('SELECT total_changes() n').n
    if (req.get('x-rally-version') === version) return res.sendStatus(204)
    res.set('x-rally-version', version).json(snapshot(store, res.locals.actor))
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
        'Rally · Verified demo certificate',
        r.name,
        e.title,
        e.club,
        cfg.certificates,
        req.params.code,
      ].join('\n'),
    )
  })
  app.post('/api/action', (req, res) => {
    if (!req.is('application/json') || !req.get('x-demo-actor'))
      throw new Problem('Expected a demo account and JSON.', 400)
    const actor = res.locals.actor
    const result = store.write(() => mutate(store, actor, req.body))
    if (req.body.action !== 'read') app.emit('updated')
    res.json({ result, state: snapshot(store, actor) })
  })
  app.use((err, req, res, next) => {
    if (err.status === 413)
      return res
        .status(413)
        .json({ error: 'Uploads exceed the request limit. Choose smaller files.' })
    if (err instanceof ZodError)
      return res.status(400).json({
        error: 'Please check ' + err.issues[0].path.join('.') + '. ' + err.issues[0].message,
      })
    if (err instanceof Problem) return res.status(err.status).json({ error: err.message })
    console.error(err)
    res.status(500).json({ error: 'Could not complete that action.' })
  })
  return app
}
async function start() {
  const app = api(openStore(process.env.RALLY_DB || 'rally-v2.sqlite'))
  if (process.argv.includes('--dev')) {
    const { createServer } = await import('vite')
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' })
    app.use(vite.middlewares)
  } else {
    app.use(express.static('dist'))
    app.get(['/', '/events/:slug', '/manage/:id'], (_, res) =>
      res.sendFile(resolve('dist/index.html')),
    )
  }
  const port = Number(process.env.PORT || 4173)
  const server = createServer(app)
  const io = new Server(server, { serveClient: false })
  app.on('updated', () => io.emit('refresh'))
  server.listen(port, '127.0.0.1', () => console.log('Rally · http://127.0.0.1:' + port))
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await start()
