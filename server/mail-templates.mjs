// Keep layout tables and inline styles usable without scripts, fonts or remote images.
const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const line = (value) => value.replace(/[\r\n]+/g, ' ').trim()
const time = (iso) =>
  new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(iso + '+05:30')) + ' IST'

function template({ subject, label, heading, copy, facts = [], code, note, action, link }) {
  if (link && !['http:', 'https:'].includes(new URL(link).protocol))
    throw Error('Invalid Rally link')
  const text = [
    heading,
    copy,
    code,
    ...facts.map(([key, value]) => key + ': ' + value),
    note,
    action,
    link,
  ]
    .filter(Boolean)
    .join('\n\n')
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(subject)}</title>
<style>@media only screen and (max-width:520px){.outer{padding:10px 0!important}.pad{padding:22px 18px!important}.heading{font-size:24px!important}}</style></head>
<body style="margin:0;background:#f2f5fa;color:#172945;font:15px Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escape(copy)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f2f5fa"><tr>
<td class="outer" align="center" style="padding:26px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#ffffff" style="max-width:560px;border:1px solid #dce4ee;border-radius:14px;border-collapse:separate;overflow:hidden;text-align:left">
<tr><td bgcolor="#112b51" style="background:#112b51;border-radius:13px 13px 0 0;padding:17px 24px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
<td style="color:white;font:bold 26px Arial,sans-serif;letter-spacing:-1px"><span style="color:#86baff;font:bold italic 25px Arial,sans-serif;letter-spacing:-3px">❯❯</span>&nbsp; Rally</td>
<td align="right" style="color:#d2e4ff;font:bold 11px Arial,sans-serif;letter-spacing:1.2px;text-transform:uppercase">${escape(label)}</td></tr></table></td></tr>
<tr><td class="pad" style="padding:30px 32px 26px;font:15px/1.55 Arial,sans-serif;word-break:break-word;overflow-wrap:anywhere">
<h1 class="heading" style="margin:0 0 12px;color:#142d50;font:bold 28px/1.2 Arial,sans-serif;letter-spacing:-.7px">${escape(heading)}</h1>
<p style="margin:0;color:#3b4e67">${escape(copy).replace(/\r?\n/g, '<br>')}</p>
${code ? `<div style="margin:22px 0;padding:17px 0;text-align:center;background:#eef4ff;color:#123e86;border-radius:8px;font:bold 28px monospace;letter-spacing:4px">${escape(code)}</div>` : ''}
${
  facts.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;border-top:1px solid #e2e8f0">${facts
        .map(
          ([key, value]) => `<tr>
<td valign="top" width="32%" style="border-bottom:1px solid #e2e8f0;color:#5c6b80;font:14px/1.5 Arial,sans-serif;padding:10px 8px 10px 0">${escape(key)}</td>
<td style="border-bottom:1px solid #e2e8f0;color:#162c4f;font:bold 14px/1.5 Arial,sans-serif;padding:10px 0">${escape(value)}</td></tr>`,
        )
        .join('')}</table>`
    : ''
}
${link ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:22px 0 18px"><tr><td bgcolor="#1759c9" style="border-radius:7px"><a href="${escape(link)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 21px;font:bold 15px Arial,sans-serif;color:#fff;text-decoration:none">${escape(action)} &nbsp;→</a></td></tr></table>` : ''}
<p style="margin:16px 0 0;font:13px/1.55 Arial,sans-serif;color:#60718a">${escape(note)}</p>
</td></tr></table>
<p style="margin:16px 0 0;color:#66778f;font:12px/1.5 Arial,sans-serif">Rally &nbsp;·&nbsp; Campus events and clubs</p>
</td></tr></table></body></html>`
  return { subject: line(subject), html, text, preview: copy }
}

export function invitationMail({ address, team, captain, event, begins, expires, link }) {
  return template({
    subject: `${captain} invited you to join ${team} for ${event}`,
    label: 'Team invitation',
    heading: 'Join ' + team,
    copy: `${captain} invited you to their team for ${event}. Review the invitation in Rally and decide whether to join.`,
    facts: [
      ['Event', event],
      ['Starts', time(begins)],
      ['Respond by', time(expires)],
    ],
    action: 'Review invitation',
    link,
    note: `Sign in or create an account with ${address} to respond. This invitation doesn’t reserve a place.`,
  })
}

export function alertMail({ subject, message, event, club, kind, link }) {
  return template({
    subject: 'Rally · ' + subject,
    label: kind === 'Venue' ? 'Venue update' : 'Urgent notice',
    heading: subject,
    copy: message,
    facts: [
      ['Event', event],
      ['Organizer', club],
    ],
    action: 'View notification',
    link,
    note: 'Please acknowledge this update in Rally so the organizers know you received it.',
  })
}

export function accountMail({ address, use, value, exists }) {
  const reset = use === 'reset'
  const label = 'Account security'
  const note = 'If you didn’t request this email, you can safely ignore it.'
  if (reset !== exists)
    return template({
      subject: 'Your Rally account',
      label,
      heading: exists ? 'You already have an account' : 'No account found',
      copy: exists
        ? 'This email is already registered. Sign in or request a password reset.'
        : 'There is no Rally account for this address. Create an account to get started.',
      note,
    })
  const heading = reset ? 'Reset your password' : 'Verify your email'
  return template({
    subject: reset ? 'Your Rally password reset code' : 'Your Rally verification code',
    label,
    heading,
    copy: `Enter this code in Rally to ${reset ? 'reset the password for' : use === 'link'
      ? 'link your existing username account to' : 'finish creating your account with'} ${address}.`,
    code: value,
    note: 'Your code expires in 10 minutes. Never share it with anyone. ' + note,
  })
}
