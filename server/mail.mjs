import { createTransport } from 'nodemailer'
import { appendFile, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { accountMail, alertMail, invitationMail } from './mail-templates.mjs'

export const localDir = join(homedir(), '.rally-local')
export function mailSettings(local, directory = localDir, capture) {
  const { RALLY_SMTP_URL, RALLY_MAIL_FROM, RALLY_ALERT_FROM } = process.env
  const brevo = !local && process.env.RALLY_BREVO_KEY
  if (!local && process.env.RALLY_MAIL_MODE === 'in-app') {
    const disabled = async () => { throw Object.assign(Error('Email is disabled'), { responseCode: 550 }) }
    return { inAppOnly: true, deliverCode: disabled, deliverInvite: disabled, deliverOperational: disabled }
  }
  if (capture && (!local || RALLY_SMTP_URL)) throw Error('Demo mail requires local delivery.')
  const localMail = !RALLY_SMTP_URL && local
  if (!localMail && !((RALLY_SMTP_URL || brevo) && RALLY_MAIL_FROM))
    throw Error('Configure RALLY_MAIL_FROM and RALLY_BREVO_KEY or RALLY_SMTP_URL.')
  const transport = capture
    ? createTransport({ streamTransport: true, buffer: true, newline: 'windows' })
    : localMail || brevo
      ? null
      : createTransport({
          url: RALLY_SMTP_URL,
          requireTLS: true,
          disableFileAccess: true,
          disableUrlAccess: true,
          connectionTimeout: 15_000,
          greetingTimeout: 15_000,
          socketTimeout: 30_000,
        })
  async function send(category, address, content, file, legacyText, messageId) {
    // Keep local alerts and invitations out of real mail even when account SMTP is configured.
    const offline = local && (category !== 'Account' || localMail)
    if (offline && !capture) {
      await mkdir(directory, { recursive: true, mode: 0o700 })
      await appendFile(join(directory, file), legacyText + '\n', { mode: 0o600 })
      return { local: true }
    }
    const from = capture
      ? 'Rally <notifications@rally.example>'
      : (category === 'Events' && RALLY_ALERT_FROM) || RALLY_MAIL_FROM
    const { preview, ...body } = content
    if (brevo) {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
        headers: { 'api-key': brevo, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: { name: 'Rally', email: from }, to: [{ email: address }],
          subject: body.subject, htmlContent: body.html, textContent: body.text,
          ...(messageId && { headers: { 'X-Rally-Delivery': messageId } }),
        }),
      })
      if (!response.ok) throw Object.assign(Error('Email delivery failed'), {
        responseCode: response.status === 429 || response.status >= 500 ? 451 : 550,
      })
      return
    }
    const mail = { from, to: address, ...body, messageId }
    const info = await transport.sendMail(mail)
    if (capture) {
      capture({ ...mail, category, preview, raw: info.message })
      return { local: true }
    }
    if (!info.accepted.length)
      throw Object.assign(new Error('No recipient accepted.'), { responseCode: 550 })
  }
  return {
    localMail,
    demoMail: !!capture,
    deliverInvite(input) {
      const { address, link, id } = input
      const content = invitationMail(input)
      return send(
        'Teams',
        address,
        content,
        'team-invitations.txt',
        JSON.stringify({ address, subject: content.subject, text: content.text }),
        '<team-invite.' + id + '@' + new URL(link).hostname + '>',
      )
    },
    deliverOperational(input) {
      const { address, subject, deliveryKey, link } = input
      const content = alertMail(input)
      return send(
        'Events',
        address,
        content,
        'event-alerts.txt',
        JSON.stringify({
          address,
          subject,
          text: content.text,
          deliveryKey,
          sentAt: new Date().toISOString(),
        }),
        '<alert.' + deliveryKey + '@' + new URL(link).hostname + '>',
      )
    },
    deliverCode(input) {
      const content = accountMail(input)
      const { address, use, value, exists } = input
      const legacy =
        (use === 'reset') === exists
          ? 'Your Rally ' +
          (use === 'reset' ? 'password reset' : use === 'link' ? 'email verification' : 'sign-up') +
            ' code is ' +
            value +
            '. It expires in 10 minutes.'
          : content.preview
      return send(
        'Account',
        address,
        content,
        'inbox.txt',
        new Date().toISOString() + '  ' + address + '  ' + legacy,
      )
    },
  }
}
