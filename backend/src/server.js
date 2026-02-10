const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const http = require('http')
const { Server } = require('socket.io')
const prisma = require('./prisma')
const authRoutes = require('./routes/auth')
const lawyerRoutes = require('./routes/lawyers')
const consultationRoutes = require('./routes/consultations')
const adminRoutes = require('./routes/admin')
const notificationRoutes = require('./routes/notifications')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const paymentRoutes = require('./routes/payments')
const userRoutes = require('./routes/users')
const uploadRoutes = require('./routes/uploads')
const { errorHandler } = require('./middleware/errorHandler')
const { sendEmail } = require('./services/emailService')
const { sendSMS } = require('./services/smsService')

dotenv.config()

const app = express()
app.use(helmet())
const dev = process.env.NODE_ENV !== 'production'
app.use(cors({ origin: dev ? true : (process.env.FRONTEND_URL || '*'), credentials: false }))
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50 })
const paymentLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 })
app.use(express.json())

app.get('/health', (_, res) => res.json({ ok: true }))
app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/lawyers', lawyerRoutes)
app.use('/api/consultations', consultationRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/payments', paymentLimiter, paymentRoutes)
app.use('/api/users', userRoutes)
app.use('/api/uploads', uploadRoutes)
app.use(errorHandler)

const server = http.createServer(app)
const io = new Server(server, { cors: { origin: '*' } })

io.on('connection', socket => {
  socket.on('join-consultation', consultationId => {
    socket.join(consultationId)
  })
  socket.on('send-message', async data => {
    const { consultationId, senderId, senderType, message } = data || {}
    if (!consultationId || !senderId || !senderType || !message) return
    const saved = await prisma.message.create({
      data: { consultationId, senderId, senderType, message }
    })
    io.to(consultationId).emit('new-message', saved)
  })
})

// Auto-end scheduler: completes overdue ACTIVE consultations and creates earnings
async function autoEndConsultations() {
  const now = new Date()
  const active = await prisma.consultation.findMany({ where: { status: 'ACTIVE' } })
  for (const c of active) {
    const start = c.startedAt || c.scheduledAt
    const endTime = new Date(start.getTime() + c.duration * 60000)
    if (endTime <= now) {
      await prisma.consultation.update({ where: { id: c.id }, data: { status: 'COMPLETED', endedAt: now } })
      const commission = Math.round(c.amount * 0.2 * 100) / 100
      const netAmount = c.amount - commission
      await prisma.earning.create({
        data: { lawyerId: c.lawyerId, amount: c.amount, commission, netAmount, status: 'PENDING' }
      })
    }
  }
}
setInterval(() => autoEndConsultations().catch(() => {}), 60 * 1000)

// Reminder scheduler: send 15-min and start-time notifications (and optional SMS/email)
async function sendReminders() {
  const now = new Date()
  const fifteenStart = new Date(now.getTime() + 15 * 60 * 1000 - 60 * 1000)
  const fifteenEnd = new Date(now.getTime() + 15 * 60 * 1000)
  const startStart = new Date(now.getTime() - 60 * 1000)
  const startEnd = now
  const upcomingFifteen = await prisma.consultation.findMany({
    where: { status: 'SCHEDULED', scheduledAt: { gte: fifteenStart, lte: fifteenEnd } },
    include: { user: true, lawyer: true }
  })
  const startingNow = await prisma.consultation.findMany({
    where: { status: 'SCHEDULED', scheduledAt: { gte: startStart, lte: startEnd } },
    include: { user: true, lawyer: true }
  })
  for (const c of upcomingFifteen) {
    const exists = await prisma.notification.findFirst({
      where: { recipientId: c.lawyerId, recipientType: 'lawyer', type: 'CONSULTATION_REMINDER_15', title: { contains: c.id } }
    })
    if (!exists) {
      const joinPath = `/consultations/${c.id}/join`
      await prisma.notification.create({
        data: {
          recipientId: c.lawyerId,
          recipientType: 'lawyer',
          type: 'CONSULTATION_REMINDER_15',
          title: `Reminder (15m) #${c.id}`,
          body: `Client: ${c.user.fullName} • Mode: ${c.mode} • Join: ${joinPath}`
        }
      })
      if (c.lawyer.email) sendEmail(c.lawyer.email, 'Consultation in 15 minutes', `Your session with ${c.user.fullName} (${c.mode}) starts soon. Join: ${joinPath}`).catch(() => {})
      if (c.lawyer.mobile) sendSMS(c.lawyer.mobile, `Consultation in 15m with ${c.user.fullName}. Join: ${joinPath}`).catch(() => {})
    }
  }
  for (const c of startingNow) {
    const exists = await prisma.notification.findFirst({
      where: { recipientId: c.lawyerId, recipientType: 'lawyer', type: 'CONSULTATION_START', title: { contains: c.id } }
    })
    if (!exists) {
      const joinPath = `/consultations/${c.id}/join`
      await prisma.notification.create({
        data: {
          recipientId: c.lawyerId,
          recipientType: 'lawyer',
          type: 'CONSULTATION_START',
          title: `Starts now #${c.id}`,
          body: `Client: ${c.user.fullName} • Mode: ${c.mode} • Join: ${joinPath}`
        }
      })
      if (c.lawyer.email) sendEmail(c.lawyer.email, 'Consultation starting now', `Your session with ${c.user.fullName} (${c.mode}) starts now. Join: ${joinPath}`).catch(() => {})
      if (c.lawyer.mobile) sendSMS(c.lawyer.mobile, `Consultation starting now with ${c.user.fullName}. Join: ${joinPath}`).catch(() => {})
    }
  }
}
setInterval(() => sendReminders().catch(() => {}), 60 * 1000)

const port = process.env.PORT || 4000
server.listen(port, () => {
  process.stdout.write(`Go Legal API listening on port ${port}\n`)
})
