import { createServer } from 'node:http'
import { Server } from 'socket.io'
import express from 'express'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ZodError } from 'zod'
import { openStore } from './database.mjs'
import { snapshot } from './read.mjs'
import { mutate, Problem } from './actions.mjs'

export function api(store) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '16kb' }))
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const actor = store.one('SELECT * FROM people WHERE id=?', req.get('x-demo-actor') || 'anika')
    if (!actor) throw new Problem('Choose a demo account.', 401)
    res.locals.actor = actor
    next()
  })
  app.get('/api/state', (_, res) => res.json(snapshot(store, res.locals.actor)))
  app.post('/api/action', (req, res) => {
    if (!req.is('application/json') || !req.get('x-demo-actor'))
      throw new Problem('Expected a demo account and JSON.', 400)
    const actor = res.locals.actor
    const result = store.write(() => mutate(store, actor, req.body))
    if (req.body.action !== 'read') app.emit('updated')
    res.json({ result, state: snapshot(store, actor) })
  })
  app.use((err, req, res, next) => {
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
    app.get('/', (_, res) => res.sendFile(resolve('dist/index.html')))
  }
  const port = Number(process.env.PORT || 4173)
  const server = createServer(app)
  const io = new Server(server, { serveClient: false })
  app.on('updated', () => io.emit('refresh'))
  server.listen(port, '127.0.0.1', () => console.log('Rally · http://127.0.0.1:' + port))
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await start()
