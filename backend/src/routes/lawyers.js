const express = require('express')
const prisma = require('../prisma')
const { verifyToken } = require('../middleware/auth')
const { createNotification } = require('../services/notificationService')

const router = express.Router()

router.get('/search', async (req, res) => {
  try {
    const { name, specialization, city, minExperience, minRating, minFee, maxFee, sort = 'rating', page = 1 } = req.query
    const where = {
      status: 'APPROVED',
      isVerified: true
    }
    if (name) where.fullName = { contains: name }
    if (specialization) where.specialization = { contains: specialization }
    if (city) where.city = { equals: city }
    if (minExperience) where.experience = { gte: Number(minExperience) }
    if (minRating) where.rating = { gte: Number(minRating) }
    if (minFee || maxFee) {
      where.OR = [
        { chatFee: { gte: minFee ? Number(minFee) : undefined, lte: maxFee ? Number(maxFee) : undefined } },
        { audioFee: { gte: minFee ? Number(minFee) : undefined, lte: maxFee ? Number(maxFee) : undefined } },
        { videoFee: { gte: minFee ? Number(minFee) : undefined, lte: maxFee ? Number(maxFee) : undefined } }
      ]
    }
    let orderBy
    if (sort === 'rating') orderBy = { rating: 'desc' }
    else if (sort === 'experience') orderBy = { experience: 'desc' }
    else if (sort === 'fee') orderBy = { chatFee: 'asc' }
    const take = 10
    const skip = (Number(page) - 1) * take
    const lawyers = await prisma.lawyer.findMany({ where, orderBy, skip, take })
    return res.json({ lawyers })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const lawyer = await prisma.lawyer.findUnique({ where: { id }, include: { consultations: true, documents: true } })
    if (!lawyer || !lawyer.isVerified || lawyer.status !== 'APPROVED') return res.status(404).json({ error: 'Not found' })
    return res.json({ lawyer })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/:id/availability', async (req, res) => {
  try {
    const { id } = req.params
    const slots = await prisma.availability.findMany({ where: { lawyerId: id, isActive: true }, orderBy: { dayOfWeek: 'asc' } })
    return res.json({ availability: slots })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})
router.post('/upload-documents', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'lawyer') return res.status(403).json({ error: 'Forbidden' })
    const { documents } = req.body
    if (!Array.isArray(documents) || documents.length === 0) return res.status(400).json({ error: 'No documents' })
    const allowedTypes = ['BAR_COUNCIL_CERTIFICATE', 'GOVT_ID_PROOF', 'PRACTICE_CERTIFICATE']
    const allowedExts = ['.pdf', '.jpg', '.jpeg', '.png']
    const maxBytes = 5 * 1024 * 1024
    for (const d of documents) {
      if (!allowedTypes.includes(d.type)) {
        return res.status(400).json({ error: `Unsupported document type: ${d.type}` })
      }
      if (!d.fileUrl || typeof d.fileUrl !== 'string') {
        return res.status(400).json({ error: 'Missing fileUrl for document' })
      }
      const lower = d.fileUrl.toLowerCase()
      const hasExt = allowedExts.some(ext => lower.endsWith(ext))
      if (!hasExt) {
        return res.status(400).json({ error: 'Unsupported format. Allowed: PDF/JPG/PNG' })
      }
      const size = Number(d.size ?? d.fileSize ?? 0)
      if (!size || size > maxBytes) {
        return res.status(413).json({ error: 'File too large or size missing (≤5MB)' })
      }
    }
    const hasBar = documents.some(d => d.type === 'BAR_COUNCIL_CERTIFICATE')
    const hasGovt = documents.some(d => d.type === 'GOVT_ID_PROOF')
    if (!hasBar || !hasGovt) return res.status(400).json({ error: 'Mandatory documents missing' })
    const lawyer = await prisma.lawyer.findUnique({ where: { id: req.user.id } })
    if (!lawyer) return res.status(404).json({ error: 'Lawyer not found' })
    const created = await Promise.all(
      documents.map(d =>
        prisma.document.create({ data: { lawyerId: req.user.id, type: d.type, fileUrl: d.fileUrl } })
      )
    )
    return res.json({ documents: created })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/availability', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'lawyer') return res.status(403).json({ error: 'Forbidden' })
    const { slots } = req.body
    if (!Array.isArray(slots)) return res.status(400).json({ error: 'Invalid slots' })
    await prisma.availability.deleteMany({ where: { lawyerId: req.user.id } })
    const created = await Promise.all(
      slots.map(s =>
        prisma.availability.create({
          data: {
            lawyerId: req.user.id,
            dayOfWeek: Number(s.dayOfWeek),
            startTime: s.startTime,
            endTime: s.endTime,
            isActive: s.isActive !== false
          }
        })
      )
    )
    return res.json({ availability: created })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/fees', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'lawyer') return res.status(403).json({ error: 'Forbidden' })
    const { chatFee, audioFee, videoFee } = req.body
    const lawyer = await prisma.lawyer.update({
      where: { id: req.user.id },
      data: { chatFee: Number(chatFee), audioFee: Number(audioFee), videoFee: Number(videoFee) }
    })
    await createNotification(req.user.id, 'lawyer', 'FEES_UPDATED', 'Fees updated', 'Your consultation fees were updated.')
    return res.json({ lawyer })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/dashboard', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'lawyer') return res.status(403).json({ error: 'Forbidden' })
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date()
    endOfDay.setHours(23, 59, 59, 999)
    const todayAppointments = await prisma.consultation.findMany({
      where: { lawyerId: req.user.id, scheduledAt: { gte: startOfDay, lte: endOfDay } },
      orderBy: { scheduledAt: 'asc' }
    })
    const upcoming = await prisma.consultation.findMany({
      where: { lawyerId: req.user.id, scheduledAt: { gt: endOfDay }, status: 'SCHEDULED' },
      orderBy: { scheduledAt: 'asc' }
    })
    const completed = await prisma.consultation.findMany({
      where: { lawyerId: req.user.id, status: 'COMPLETED' },
      orderBy: { endedAt: 'desc' }
    })
    const earningsToday = await prisma.earning.aggregate({
      _sum: { netAmount: true },
      where: { lawyerId: req.user.id, createdAt: { gte: startOfDay, lte: endOfDay } }
    })
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)
    const earningsMonth = await prisma.earning.aggregate({
      _sum: { netAmount: true },
      where: { lawyerId: req.user.id, createdAt: { gte: startOfMonth } }
    })
    const earningsTotal = await prisma.earning.aggregate({
      _sum: { netAmount: true },
      where: { lawyerId: req.user.id }
    })
    const pendingPayout = await prisma.earning.aggregate({
      _sum: { netAmount: true },
      where: { lawyerId: req.user.id, status: 'PENDING' }
    })
    return res.json({
      todayAppointments,
      upcoming,
      completed,
      earnings: {
        today: earningsToday._sum.netAmount || 0,
        month: earningsMonth._sum.netAmount || 0,
        total: earningsTotal._sum.netAmount || 0,
        pendingPayout: pendingPayout._sum.netAmount || 0
      }
    })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/earnings', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'lawyer') return res.status(403).json({ error: 'Forbidden' })
    const items = await prisma.earning.findMany({ where: { lawyerId: req.user.id }, orderBy: { createdAt: 'desc' } })
    return res.json({ earnings: items })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/request-payout', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'lawyer') return res.status(403).json({ error: 'Forbidden' })
    const threshold = 1000
    const pending = await prisma.earning.aggregate({
      _sum: { netAmount: true },
      where: { lawyerId: req.user.id, status: 'PENDING' }
    })
    const balance = pending._sum.netAmount || 0
    if (balance < threshold) return res.status(400).json({ error: 'Balance below threshold' })
    await prisma.earning.updateMany({
      where: { lawyerId: req.user.id, status: 'PENDING' },
      data: { status: 'REQUESTED' }
    })
    return res.json({ message: 'Payout requested' })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/payout-history', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'lawyer') return res.status(403).json({ error: 'Forbidden' })
    const items = await prisma.earning.findMany({
      where: { lawyerId: req.user.id, status: { in: ['REQUESTED', 'SETTLED'] } },
      orderBy: { createdAt: 'desc' }
    })
    return res.json({ payouts: items })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
