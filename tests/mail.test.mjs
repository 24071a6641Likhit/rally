import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { api } from '../server/index.mjs'
import { mailDemo } from '../server/demo-mail.mjs'
import { openStore } from '../server/database.mjs'
import { accountMail, alertMail, invitationMail } from '../server/mail-templates.mjs'
import { mailSettings } from '../server/mail.mjs'

// Node runs this file in a separate process. Never use a developer's mail provider.
delete process.env.RALLY_SMTP_URL
delete process.env.RALLY_ORIGIN
delete process.env.RALLY_MAIL_MODE
delete process.env.RALLY_BREVO_KEY
delete process.env.RALLY_MAIL_FROM
delete process.env.RALLY_ALERT_FROM
process.env.NODE_ENV = 'test'

test('hosted Brevo transport sends account codes, team links and alerts and reports failed delivery', async t => {
  const deliveries = []
  let status = 201
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.brevo.com/v3/smtp/email')
    assert.equal(options.method, 'POST')
    assert.equal(options.headers['api-key'], 'test-only')
    deliveries.push(JSON.parse(options.body))
    return new Response('{}', { status })
  })
  process.env.RALLY_BREVO_KEY = 'test-only'
  process.env.RALLY_MAIL_FROM = 'rally@campus.example'
  t.after(() => {
    delete process.env.RALLY_BREVO_KEY
    delete process.env.RALLY_MAIL_FROM
  })
  const mail = mailSettings(false)
  const address = 'recipient@campus.example'
  const link = 'https://campus.example/?view=Requests#invite=token'
  const code = { address, value: '12345678', use: 'link', exists: false }
  await mail.deliverCode(code)
  await mail.deliverInvite({ id: 1, address, link, captain: 'Dev', event: 'Sprint', team: 'Sky',
    begins: '2027-01-09T10:00', expires: '2027-01-09T09:00' })
  await mail.deliverOperational({ address, link, subject: 'New venue', message: 'Meet at the library',
    deliveryKey: '1.2.3', event: 'Sprint', club: 'Coding Club' })
  for (const msg of deliveries) {
    assert.equal(msg.sender.email, 'rally@campus.example')
    assert.deepEqual(msg.to, [{ email: address }])
    assert.ok(msg.subject && msg.htmlContent && msg.textContent)
  }
  assert.match(deliveries[0].textContent, /link your existing username/)
  assert.match(deliveries[0].htmlContent, /12345678/)
  assert.ok(deliveries[1].textContent.includes(link))
  assert.match(deliveries[2].htmlContent, /Meet at the library/)
  status = 429
  await assert.rejects(mail.deliverCode(code), { responseCode: 451 })
  status = 401
  await assert.rejects(mail.deliverCode(code), { responseCode: 550 })
})

test('account templates include a code only for a valid sign-up or reset', () => {
  for (const use of ['signup', 'reset'])
    for (const exists of [true, false]) {
      const mail = accountMail({ address: 'sam@campus.example', value: '42358701', use, exists })
      for (const part of [mail.html, mail.text]) {
        const valid = exists === (use === 'reset')
        assert.equal(part.includes('42358701'), valid)
        assert.equal(part.includes('10 minutes'), valid)
      }
    }
})

test('email markup escapes user content while preserving links and readable alternatives', () => {
  const link = 'https://rally.example/?view=Requests&club=personal#invite=example'
  const team = 'R&D <b>Team</b>'
  const mail = invitationMail({
    link,
    captain: 'Sam',
    team,
    event: 'Build',
    address: 'lee@campus.example',
    begins: '2027-01-09T10:00',
    expires: '2027-01-09T09:15',
  })
  assert.ok(mail.text.endsWith(link))
  assert.ok(mail.text.includes(team))
  assert.match(mail.html, /R&amp;D &lt;b&gt;Team&lt;\/b&gt;/)
  assert.ok(mail.html.includes(link.replace('&', '&amp;')))
  assert.match(mail.html, /9:15 am IST/i)
  const alert = alertMail({
    subject: 'Changes\r\nnow',
    message: '<img src=x>\nNew venue',
    link,
    club: team,
    event: 'Build',
  })
  assert.doesNotMatch(alert.subject, /[\r\n]/)
  assert.doesNotMatch(alert.html, /<img|<b>Team/)
  assert.match(alert.html, /&lt;img src=x&gt;<br>New venue/)
  assert.throws(() => alertMail({ link: 'file:///example' }))
})

test('demo mail stays separate from SMTP and hosted or non-sample databases', async (t) => {
  const db = openStore(':memory:', { fixtures: false })
  t.after(() => db.db.close())
  await assert.rejects(mailDemo(db, 'http://127.0.0.1:4174'), /isolated/)
  assert.throws(() => mailSettings(false, undefined, () => {}), /local delivery/)
  process.env.RALLY_SMTP_URL = 'smtp://example.invalid'
  try {
    assert.throws(() => mailSettings(true, undefined, () => {}), /local delivery/)
  } finally {
    delete process.env.RALLY_SMTP_URL
  }
})

test('README logins cover every fictional user in the disposable demo', async (t) => {
  const db = openStore(':memory:', { fixtures: true })
  const server = createServer().listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
    db.db.close()
  })
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  process.argv.push('--readme-logins')
  let demo
  try {
    demo = await mailDemo(db, origin)
  } finally {
    process.argv.pop()
  }
  server.on('request', api(db, demo.options))
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const rows = [...readme.matchAll(/`(\w+@campus\.example)` \| `([^`]+)`/g)]
  assert.deepEqual(rows.map(([, email]) => email).sort(),
    db.all('SELECT id FROM people').map(({ id }) => id + '@campus.example').sort())
  for (const [, email, password] of rows) {
    const response = await fetch(origin + '/api/auth/login', {
      method: 'POST',
      headers: { origin, 'x-rally-tab': randomBytes(16).toString('hex'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    assert.equal(response.status, 200, email)
  }
})

test('the local inbox captures multipart team, event and account mail and a working reset code', async (t) => {
  const db = openStore()
  const server = createServer().listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
    db.db.close()
  })
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  const { mount, options } = await mailDemo(db, origin)
  const app = api(db, options)
  server.on('request', app)
  mount(app)
  const fetchMail = (path = '', extra = {}) =>
    fetch(origin + '/mail/messages' + path, { headers: { 'X-Rally-Inbox': 'local', ...extra } })
  assert.equal((await fetch(origin + '/mail/messages')).status, 403)
  assert.equal((await fetchMail('', { origin: 'https://elsewhere.example' })).status, 403)
  const inbox = async () =>
    (await (await fetchMail()).json()).messages.filter((m) => m.to === 'anika@campus.example')
  const received = await inbox()
  assert.deepEqual(
    received.map((m) => m.category),
    ['Teams', 'Events', 'Events'],
  )
  assert.ok(received.every((m) => !m.raw && !m.html && !m.text))
  const invitation = await (await fetchMail('/' + received[0].id)).json()
  assert.ok(invitation.html.includes('Pixel Pushers'))
  assert.ok(invitation.html.includes(origin + '/?view=Requests&amp;club=personal#invite='))
  const venue = await (await fetchMail('/' + received[1].id)).json()
  assert.ok(venue.html.includes('Innovation Hall'))
  const slot = randomBytes(16).toString('hex')
  const post = (path, body) =>
    fetch(origin + '/api/auth/' + path, {
      method: 'POST',
      headers: { origin, 'x-rally-tab': slot, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const email = 'anika@campus.example'
  const sent = await post('code', { email, purpose: 'reset' })
  assert.equal((await sent.json()).demoMail, true)
  const [message] = await inbox()
  assert.equal(message.category, 'Account')
  const body = await (await fetchMail('/' + message.id)).json()
  const code = body.text.match(/\b\d{8}\b/)[0]
  assert.ok(body.html.includes(code))
  const password = randomBytes(16).toString('hex')
  assert.equal((await post('reset', { email, password, code })).status, 200)
  assert.equal((await post('login', { email, password })).status, 200)
  for (const m of await inbox()) {
    const file = await fetchMail('/' + m.id + '?format=eml')
    assert.equal(file.headers.get('cache-control'), 'no-store')
    const raw = await file.text()
    assert.match(raw, /To: anika@campus.example/)
    for (const part of ['multipart/alternative', 'text/plain', 'text/html'])
      assert.ok(raw.includes('Content-Type: ' + part))
  }
})
