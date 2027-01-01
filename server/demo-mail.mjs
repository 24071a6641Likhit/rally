import { randomBytes, randomUUID } from 'node:crypto'
import { hash } from '@node-rs/argon2'
import { resolve } from 'node:path'
import { mutate } from './actions.mjs'
import { mailSettings } from './mail.mjs'
import { drainInviteMail } from './email-invites.mjs'
import { drainAlertMail } from './event-alerts.mjs'

// Only called by the dedicated loopback demo with its own disposable campus.
export async function mailDemo(store, origin) {
  if (
    !store.simulated ||
    store.db.location() !== null ||
    process.env.NODE_ENV === 'production' ||
    process.env.RALLY_ORIGIN ||
    new URL(origin).hostname !== '127.0.0.1'
  )
    throw Error('The mail demo requires an isolated local campus.')
  const messages = []
  const options = {
    origin,
    ...mailSettings(true, undefined, (mail) => {
      messages.unshift({ ...mail, id: randomUUID(), date: new Date().toISOString() })
      if (messages.length > 200) messages.pop()
    }),
  }
  // Public example credentials apply only to this disposable loopback campus.
  const password = process.argv.includes('--readme-logins')
    ? 'RallyDemo2027!'
    : randomBytes(12).toString('base64url')
  const passwordHash = await hash(password)
  const accounts = store
    .all('SELECT id,name,role FROM people')
    .map((p) => ({ ...p, email: p.id + '@campus.example' }))
  const act = (id, action, data) =>
    store.write(() =>
      mutate(store, store.one('SELECT * FROM people WHERE id=?', id), { action, ...data }),
    )
  for (const p of accounts)
    store.run(
      'INSERT INTO identities(person,email,passwordHash,verifiedAt,profile,requested,created) VALUES(?,?,?,1,?,?,?)',
      p.id,
      p.email,
      passwordHash,
      JSON.stringify({ name: p.name }),
      p.role,
      Date.now(),
    )
  act('anika', 'join', { event: 1, mode: 'open', team: 1 })
  act('club', 'urgentAnnounce', {
    event: 1,
    round: 1,
    audience: 'Session',
    subject: 'Check-in instructions for Cosmic Quest',
    message:
      'Please bring your campus ID and have your Rally pass ready. Each teammate needs to check in separately at the welcome desk.',
  })
  act('club', 'changeVenue', {
    event: 1,
    round: 1,
    revision: 1,
    venueRevision: 1,
    audience: 'Session',
    venue: 'Innovation Hall',
    reason: 'Rain is expected this evening. Please use the east entrance.',
  })
  act('dev', 'inviteEmail', { event: 3, team: 3, email: 'anika@campus.example' })
  await drainAlertMail(store, options)
  await drainInviteMail(store, options)
  function mount(app) {
    app.use('/mail', (req, res, next) => {
      res.set({
        'Cache-Control': 'no-store',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Content-Type-Options': 'nosniff',
      })
      if (
        req.get('host') !== new URL(origin).host ||
        (req.get('origin') && req.get('origin') !== origin)
      )
        return res.sendStatus(403)
      next()
    })
    app.get('/mail', (_, res) => res.sendFile(resolve('dist/mail.html')))
    app.get('/mail/messages', (req, res) => {
      if (req.get('X-Rally-Inbox') !== 'local') return res.sendStatus(403)
      res.json({
        accounts,
        password,
        messages: messages.map(({ raw, html, text, ...summary }) => summary),
      })
    })
    app.get('/mail/messages/:id', (req, res) => {
      if (req.get('X-Rally-Inbox') !== 'local') return res.sendStatus(403)
      const mail = messages.find((m) => m.id === req.params.id)
      if (!mail) return res.sendStatus(404)
      if (req.query.format === 'eml')
        return res.attachment('Rally.eml').type('message/rfc822').send(mail.raw)
      res.json({ html: mail.html, text: mail.text })
    })
  }
  return { options, mount }
}
