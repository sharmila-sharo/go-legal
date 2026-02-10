const express = require('express')
const { verifyToken } = require('../middleware/auth')
const { listNotifications, markRead } = require('../services/notificationService')

const router = express.Router()

router.get('/', verifyToken, async (req, res) => {
  try {
    const items = await listNotifications(req.user.id, req.user.role)
    return res.json({ notifications: items })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/:id/read', verifyToken, async (req, res) => {
  try {
    const { id } = req.params
    const updated = await markRead(id)
    return res.json({ notification: updated })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
