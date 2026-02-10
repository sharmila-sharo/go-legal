const express = require('express')
const prisma = require('../prisma')
const { verifyToken } = require('../middleware/auth')
const { createNotification } = require('../services/notificationService')

const router = express.Router()

router.use((req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
    next()
  })
})

router.get('/dashboard', async (req, res) => {
  try {
    const totalUsers = await prisma.user.count()
    const totalLawyers = await prisma.lawyer.count()
    const pendingLawyers = await prisma.lawyer.count({ where: { status: 'PENDING' } })
    const activeLawyers = await prisma.lawyer.count({ where: { status: 'APPROVED' } })
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const todayEnd = new Date()
    todayEnd.setHours(23, 59, 59, 999)
    const consultationsToday = await prisma.consultation.count({ where: { createdAt: { gte: todayStart, lte: todayEnd } } })
    const consultationsMonth = await prisma.consultation.count({ where: { createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } } })
    const consultationsAll = await prisma.consultation.count()
    const ongoingConsultations = await prisma.consultation.count({ where: { status: 'ACTIVE' } })
    const totalRevenueAgg = await prisma.payment.aggregate({ _sum: { totalAmount: true } })
    const todaysRevenueAgg = await prisma.payment.aggregate({ _sum: { totalAmount: true }, where: { createdAt: { gte: todayStart, lte: todayEnd }, status: 'SUCCESS' } })
    const platformCommissionAgg = await prisma.payment.aggregate({ _sum: { platformFee: true }, where: { status: 'SUCCESS' } })
    const pendingPayoutAgg = await prisma.earning.aggregate({ _sum: { netAmount: true }, where: { status: { in: ['PENDING', 'REQUESTED'] } } })
    return res.json({
      totals: {
        users: totalUsers,
        lawyers: totalLawyers,
        pendingLawyers,
        activeLawyers
      },
      consultations: {
        today: consultationsToday,
        month: consultationsMonth,
        all: consultationsAll,
        ongoing: ongoingConsultations
      },
      revenue: {
        total: totalRevenueAgg._sum.totalAmount || 0,
        today: todaysRevenueAgg._sum.totalAmount || 0,
        commission: platformCommissionAgg._sum.platformFee || 0,
        pendingPayout: pendingPayoutAgg._sum.netAmount || 0
      }
    })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/lawyers/pending', async (req, res) => {
  try {
    const items = await prisma.lawyer.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'asc' }, include: { documents: true } })
    return res.json({ lawyers: items })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/lawyers/:id', async (req, res) => {
  try {
    const { id } = req.params
    const lawyer = await prisma.lawyer.findUnique({ where: { id }, include: { documents: true, consultations: true, earnings: true } })
    if (!lawyer) return res.status(404).json({ error: 'Not found' })
    return res.json({ lawyer })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/lawyers/:id/approve', async (req, res) => {
  try {
    const { id } = req.params
    const updated = await prisma.lawyer.update({ where: { id }, data: { status: 'APPROVED' } })
    await createNotification(id, 'lawyer', 'ACCOUNT_APPROVED', 'Account approved', 'Your account has been approved.')
    return res.json({ lawyer: updated })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/lawyers/:id/reject', async (req, res) => {
  try {
    const { id } = req.params
    const updated = await prisma.lawyer.update({ where: { id }, data: { status: 'REJECTED' } })
    await createNotification(id, 'lawyer', 'ACCOUNT_REJECTED', 'Account rejected', 'Your account was rejected.')
    return res.json({ lawyer: updated })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/lawyers/:id/suspend', async (req, res) => {
  try {
    const { id } = req.params
    const updated = await prisma.lawyer.update({ where: { id }, data: { status: 'SUSPENDED' } })
    await createNotification(id, 'lawyer', 'ACCOUNT_SUSPENDED', 'Account suspended', 'Your account has been suspended temporarily.')
    return res.json({ lawyer: updated })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/lawyers/:id/deactivate', async (req, res) => {
  try {
    const { id } = req.params
    const updated = await prisma.lawyer.update({ where: { id }, data: { status: 'DEACTIVATED' } })
    await createNotification(id, 'lawyer', 'ACCOUNT_DEACTIVATED', 'Account deactivated', 'Your account has been deactivated.')
    return res.json({ lawyer: updated })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/lawyers/:id/reactivate', async (req, res) => {
  try {
    const { id } = req.params
    const updated = await prisma.lawyer.update({ where: { id }, data: { status: 'APPROVED' } })
    await createNotification(id, 'lawyer', 'ACCOUNT_REACTIVATED', 'Account reactivated', 'Your account has been reactivated.')
    return res.json({ lawyer: updated })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/lawyers/:id/notes', async (req, res) => {
  try {
    const { id } = req.params
    const { note } = req.body
    const updated = await prisma.lawyer.update({ where: { id }, data: { adminNotes: (note || '').slice(0, 2000) } })
    return res.json({ lawyer: updated })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' } })
    return res.json({ users })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params
    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) return res.status(404).json({ error: 'Not found' })
    return res.json({ user })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/users/:id/suspend', async (req, res) => {
  try {
    const { id } = req.params
    const user = await prisma.user.update({ where: { id }, data: { isVerified: false } })
    return res.json({ user })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.put('/users/:id/activate', async (req, res) => {
  try {
    const { id } = req.params
    const user = await prisma.user.update({ where: { id }, data: { isVerified: true } })
    return res.json({ user })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/lawyers', async (req, res) => {
  try {
    const lawyers = await prisma.lawyer.findMany({ orderBy: { createdAt: 'desc' } })
    return res.json({ lawyers })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/consultations', async (req, res) => {
  try {
    const { status, lawyerId, userId, startDate, endDate } = req.query
    const where = {}
    if (status) where.status = status
    if (lawyerId) where.lawyerId = lawyerId
    if (userId) where.userId = userId
    if (startDate || endDate) where.createdAt = {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined
    }
    const items = await prisma.consultation.findMany({ where, orderBy: { createdAt: 'desc' }, include: { user: true, lawyer: true } })
    const result = items.map(c => ({
      id: c.id,
      userName: c.user.fullName,
      lawyerName: c.lawyer.fullName,
      mode: c.mode,
      scheduledAt: c.scheduledAt,
      duration: c.duration,
      status: c.status
    }))
    return res.json({ consultations: result })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/consultations/:id/logs', async (req, res) => {
  try {
    const { id } = req.params
    const c = await prisma.consultation.findUnique({ where: { id } })
    if (!c) return res.status(404).json({ error: 'Not found' })
    const messages = await prisma.message.findMany({ where: { consultationId: id }, orderBy: { createdAt: 'asc' } })
    return res.json({ logs: messages })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/consultations/active', async (req, res) => {
  try {
    const items = await prisma.consultation.findMany({ where: { status: 'ACTIVE' }, include: { user: true, lawyer: true } })
    const result = items.map(c => ({
      id: c.id,
      userName: c.user.fullName,
      lawyerName: c.lawyer.fullName,
      startedAt: c.startedAt,
      duration: c.duration
    }))
    return res.json({ active: result })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/reports/revenue', async (req, res) => {
  try {
    const { startDate, endDate } = req.query
    const where = {}
    if (startDate || endDate) where.createdAt = {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined
    }
    const payments = await prisma.payment.findMany({ where: { ...where, status: 'SUCCESS' } })
    const totals = payments.reduce((acc, p) => {
      acc.consultations += 1
      acc.revenue += p.totalAmount
      acc.platformFee += p.platformFee
      return acc
    }, { consultations: 0, revenue: 0, platformFee: 0 })
    const payoutsAgg = await prisma.earning.aggregate({ _sum: { netAmount: true }, where: { status: 'SETTLED' } })
    const profit = totals.revenue - (payoutsAgg._sum.netAmount || 0)
    return res.json({ totals: { ...totals, profit } })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/payments', async (req, res) => {
  try {
    const { startDate, endDate, lawyerId, userId, status, format } = req.query
    const where = {}
    if (status) where.status = status
    if (startDate || endDate) where.createdAt = {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined
    }
    const items = await prisma.payment.findMany({ where, orderBy: { createdAt: 'desc' }, include: { user: true, consultation: true } })
    const filtered = items.filter(p => {
      const okLawyer = lawyerId ? (p.consultation?.lawyerId === lawyerId) : true
      const okUser = userId ? (p.userId === userId) : true
      return okLawyer && okUser
    }).map(p => ({
      id: p.id,
      userName: p.user?.fullName || '',
      lawyerId: p.consultation?.lawyerId || '',
      consultationId: p.consultationId,
      amount: p.amount,
      platformFee: p.platformFee,
      totalAmount: p.totalAmount,
      paymentMethod: p.paymentMethod,
      status: p.status,
      createdAt: p.createdAt
    }))
    if (format === 'csv') {
      const header = 'Payment ID,User,Lawyer ID,Consultation ID,Amount,Platform Fee,Total,Method,Status,Created At\n'
      const rows = filtered.map(r => `${r.id},${r.userName},${r.lawyerId},${r.consultationId},${r.amount},${r.platformFee},${r.totalAmount},${r.paymentMethod},${r.status},${r.createdAt.toISOString()}`).join('\n')
      res.setHeader('Content-Type', 'text/csv')
      return res.send(header + rows)
    }
    return res.json({ payments: filtered })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/payouts', async (req, res) => {
  try {
    const { startDate, endDate, lawyerId, status, format } = req.query
    const where = {}
    if (status) where.status = status
    if (lawyerId) where.lawyerId = lawyerId
    if (startDate || endDate) where.createdAt = {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined
    }
    const items = await prisma.earning.findMany({ where, orderBy: { createdAt: 'desc' } })
    if (format === 'csv') {
      const header = 'Earning ID,Lawyer ID,Amount,Commission,Net,Status,Created At,Settled At\n'
      const rows = items.map(r => `${r.id},${r.lawyerId},${r.amount},${r.commission},${r.netAmount},${r.status},${r.createdAt.toISOString()},${r.settledAt ? r.settledAt.toISOString() : ''}`).join('\n')
      res.setHeader('Content-Type', 'text/csv')
      return res.send(header + rows)
    }
    return res.json({ payouts: items })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
