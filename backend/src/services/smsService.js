const fetch = require('node-fetch')

async function sendSMS(mobile, text) {
  const apiKey = process.env.FAST2SMS_API_KEY || ''
  if (!apiKey) return { sent: false }
  const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
    method: 'POST',
    headers: {
      authorization: apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      route: 'v3',
      sender_id: 'TXTIND',
      message: text,
      language: 'english',
      numbers: mobile
    })
  })
  return { sent: res.status >= 200 && res.status < 300 }
}

module.exports = { sendSMS }
