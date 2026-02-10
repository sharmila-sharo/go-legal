const fetch = require('node-fetch')

async function createRoom(name) {
  const key = process.env.DAILY_API_KEY || ''
  const res = await fetch('https://api.daily.co/v1/rooms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name,
      privacy: 'private',
      properties: {
        enable_chat: true,
        enable_screenshare: false,
        max_participants: 2
      }
    })
  })
  const json = await res.json()
  return json
}

async function deleteRoom(name) {
  const key = process.env.DAILY_API_KEY || ''
  const res = await fetch(`https://api.daily.co/v1/rooms/${encodeURIComponent(name)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${key}`
    }
  })
  if (res.status === 204) return { deleted: true }
  const json = await res.json().catch(() => ({}))
  return { deleted: false, ...json }
}

module.exports = { createRoom, deleteRoom }
