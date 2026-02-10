const express = require('express')
const prisma = require('../prisma')
const { verifyToken } = require('../middleware/auth')

const router = express.Router()

router.get('/dashboard', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'user') return res.status(403).json({ error: 'Forbidden' })
    const upcoming = await prisma.consultation.findMany({
      where: { userId: req.user.id, status: 'SCHEDULED' },
      orderBy: { scheduledAt: 'asc' }
    })
    const past = await prisma.consultation.findMany({
      where: { userId: req.user.id, status: { in: ['COMPLETED', 'CANCELLED', 'NO_SHOW'] } },
      orderBy: { endedAt: 'desc' }
    })
    const categories = ['Family Law', 'Criminal Law', 'Corporate Law', 'Property Law']
    return res.json({ upcoming, past, categories })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/consultations', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'user') return res.status(403).json({ error: 'Forbidden' })
    const items = await prisma.consultation.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    })
    return res.json({ consultations: items })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
