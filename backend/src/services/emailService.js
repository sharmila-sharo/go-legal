const fetch = require('node-fetch')

async function sendEmail(to, subject, html) {
  const apiKey = process.env.SENDGRID_API_KEY || ''
  const from = process.env.FROM_EMAIL || 'noreply@example.com'
  if (!apiKey) return { sent: false }
  const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: from },
      subject,
      content: [{ type: 'text/html', value: html }]
    })
  })
  return { sent: res.status >= 200 && res.status < 300 }
}

module.exports = { sendEmail }
