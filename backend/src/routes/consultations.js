const express = require('express')
const prisma = require('../prisma')
const { verifyToken } = require('../middleware/auth')
const { createRoom, deleteRoom } = require('../utils/daily')
const { createNotification } = require('../services/notificationService')

const router = express.Router()

router.post('/book', verifyToken, async (req, res) => {
  try {
    const { lawyerId, mode, scheduledAt, duration } = req.body
    if (!lawyerId || !mode || !scheduledAt || !duration) return res.status(400).json({ error: 'Missing fields' })
    const lawyer = await prisma.lawyer.findUnique({ where: { id: lawyerId } })
    if (!lawyer || lawyer.status !== 'APPROVED' || !lawyer.isVerified) return res.status(400).json({ error: 'Lawyer unavailable' })
    const fee =
      mode === 'CHAT' ? lawyer.chatFee :
      mode === 'AUDIO' ? lawyer.audioFee :
      mode === 'VIDEO' ? lawyer.videoFee : null
    if (fee === null) return res.status(400).json({ error: 'Invalid mode' })
    const scheduledDate = new Date(scheduledAt)
    const minutes = Number(duration)
    const lockMinutes = 15
    const start = scheduledDate
    const end = new Date(start.getTime() + minutes * 60 * 1000)
    const day = start.getDay()
    const slots = await prisma.availability.findMany({ where: { lawyerId, dayOfWeek: day, isActive: true } })
    function toMin(t) {
      const [h, m] = (t || '').split(':').map(Number)
      return h * 60 + (m || 0)
    }
    const startMin = start.getHours() * 60 + start.getMinutes()
    const endMin = startMin + minutes
    const withinAvailability = slots.some(s => startMin >= toMin(s.startTime) && endMin <= toMin(s.endTime))
    if (!withinAvailability) return res.status(400).json({ error: 'Slot not in availability' })
    const overlapping = await prisma.consultation.findMany({
      where: {
        lawyerId,
        status: { in: ['SCHEDULED', 'LOCKED', 'ACTIVE'] },
        scheduledAt: { lt: end }
      },
      orderBy: { scheduledAt: 'asc' }
    })
    const hasOverlap = overlapping.some(c => {
      const cStart = new Date(c.scheduledAt)
      const cEnd = new Date(cStart.getTime() + c.duration * 60 * 1000)
      return start < cEnd && cStart < end
    })
    if (hasOverlap) return res.status(409).json({ error: 'Slot already booked' })
    const userOverlapping = await prisma.consultation.findMany({
      where: {
        userId: req.user.id,
        status: { in: ['SCHEDULED', 'LOCKED', 'ACTIVE'] },
        scheduledAt: { lt: end }
      }
    })
    const userHasOverlap = userOverlapping.some(c => {
      const cStart = new Date(c.scheduledAt)
      const cEnd = new Date(cStart.getTime() + c.duration * 60 * 1000)
      return start < cEnd && cStart < end
    })
    if (userHasOverlap) return res.status(409).json({ error: 'You have another booking at this time' })
    const consultation = await prisma.consultation.create({
      data: {
        userId: req.user.id,
        lawyerId,
        mode,
        scheduledAt: scheduledDate,
        duration: minutes,
        status: 'LOCKED',
        amount: fee,
        commission: 0
      }
    })
    const platformFee = Math.round(fee * 0.05 * 100) / 100
    const totalAmount = fee + platformFee
    return res.json({
      consultationId: consultation.id,
      feeBreakdown: { lawyerFee: fee, platformFee, total: totalAmount },
      lock: { expiresInMinutes: lockMinutes },
      nextRoute: '/fee-summary'
    })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/:id/messages', verifyToken, async (req, res) => {
  try {
    const { id } = req.params
    const messages = await prisma.message.findMany({
      where: { consultationId: id },
      orderBy: { createdAt: 'asc' }
    })
    return res.json({ messages })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/:id/join', verifyToken, async (req, res) => {
  try {
    const { id } = req.params
    const c = await prisma.consultation.findUnique({ where: { id } })
    if (!c) return res.status(404).json({ error: 'Consultation not found' })
    if (c.userId !== req.user.id && c.lawyerId !== req.user.id) return res.status(403).json({ error: 'Forbidden' })
    if (c.status !== 'SCHEDULED') return res.status(400).json({ error: 'Invalid status' })
    const now = new Date()
    const start = new Date(c.scheduledAt)
    const end = new Date(start.getTime() + c.duration * 60 * 1000)
    if (now < start || now > end) return res.status(403).json({ error: 'Not within scheduled time window' })
    await prisma.consultation.update({ where: { id }, data: { status: 'ACTIVE', startedAt: now } })
    return res.json({ message: 'Joined' })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/:id/create-room', verifyToken, async (req, res) => {
  try {
    const { id } = req.params
    const c = await prisma.consultation.findUnique({ where: { id } })
    if (!c) return res.status(404).json({ error: 'Consultation not found' })
    const room = await createRoom(id)
    return res.json({ room })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/:id/end', verifyToken, async (req, res) => {
  try {
    const { id } = req.params
    if (req.user.role !== 'lawyer') return res.status(403).json({ error: 'Forbidden' })
    const c = await prisma.consultation.findUnique({ where: { id } })
    if (!c) return res.status(404).json({ error: 'Consultation not found' })
    await prisma.consultation.update({ where: { id }, data: { status: 'COMPLETED', endedAt: new Date() } })
    const commission = Math.round(c.amount * 0.2 * 100) / 100
    const netAmount = c.amount - commission
    await prisma.earning.create({
      data: {
        lawyerId: c.lawyerId,
        amount: c.amount,
        commission,
        netAmount,
        status: 'PENDING'
      }
    })
    await deleteRoom(id)
    await createNotification(c.userId, 'user', 'CONSULTATION_ENDED', 'Consultation ended', 'Your consultation has ended.')
    await createNotification(c.lawyerId, 'lawyer', 'CONSULTATION_ENDED', 'Consultation ended', 'The consultation has ended.')
    return res.json({ message: 'Ended' })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
