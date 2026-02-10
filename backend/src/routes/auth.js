const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const prisma = require('../prisma')
const { createNotification } = require('../services/notificationService')

const router = express.Router()

function isEmail(v) {
  return /^[\w.-]+@([\w-]+\.)+[\w-]{2,4}$/.test(v)
}

function isMobile(v) {
  return /^\d{10}$/.test(v)
}

function isStrongPassword(v) {
  return /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(v)
}

router.post('/register/user', async (req, res) => {
  try {
    const { fullName, email, mobile, password, confirmPassword } = req.body
    if (!fullName || !email || !mobile || !password || !confirmPassword) {
      return res.status(400).json({ error: 'Missing fields' })
    }
    if (!isEmail(email)) return res.status(400).json({ error: 'Invalid email' })
    if (!isMobile(mobile)) return res.status(400).json({ error: 'Invalid mobile' })
    if (!isStrongPassword(password)) return res.status(400).json({ error: 'Weak password' })
    if (password !== confirmPassword) return res.status(400).json({ error: 'Passwords do not match' })
    const existingAccount = await prisma.user.findFirst({ where: { OR: [{ email }, { mobile }] } })
    if (existingAccount) return res.status(409).json({ error: 'User already exists' })
    const existingRequest = await prisma.registrationRequest.findFirst({ where: { role: 'user', OR: [{ email }, { mobile }] } })
    if (existingRequest && existingRequest.expiresAt > new Date()) {
      return res.status(409).json({ error: 'Pending verification already exists' })
    }
    const hashed = await bcrypt.hash(password, 10)
    const payload = JSON.stringify({ fullName, email, mobile, password: hashed })
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
    await prisma.registrationRequest.create({ data: { role: 'user', email, mobile, payload, expiresAt } })
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    await prisma.otp.create({ data: { role: 'user', email, mobile, code, expiresAt } })
    const dev = process.env.NODE_ENV !== 'production'
    return res.json({ message: 'OTP sent', code: dev ? code : undefined })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/register/lawyer', async (req, res) => {
  try {
    const { fullName, email, mobile, password, confirmPassword, barCouncilNumber, experience, city, primarySpecialization, secondarySpecialization } = req.body
    if (!fullName || !email || !mobile || !password || !confirmPassword || !barCouncilNumber || experience === undefined || !city) {
      return res.status(400).json({ error: 'Missing fields' })
    }
    if (!isEmail(email)) return res.status(400).json({ error: 'Invalid email' })
    if (!isMobile(mobile)) return res.status(400).json({ error: 'Invalid mobile' })
    if (!isStrongPassword(password)) return res.status(400).json({ error: 'Weak password' })
    if (password !== confirmPassword) return res.status(400).json({ error: 'Passwords do not match' })
    const existingAccount = await prisma.lawyer.findFirst({ where: { OR: [{ email }, { mobile }, { barCouncilNumber }] } })
    if (existingAccount) return res.status(409).json({ error: 'Lawyer already exists' })
    const existingRequest = await prisma.registrationRequest.findFirst({ where: { role: 'lawyer', OR: [{ email }, { mobile }] } })
    if (existingRequest && existingRequest.expiresAt > new Date()) {
      return res.status(409).json({ error: 'Pending verification already exists' })
    }
    const hashed = await bcrypt.hash(password, 10)
    const specialization = [primarySpecialization, secondarySpecialization].filter(Boolean).join(', ')
    const payload = JSON.stringify({
      fullName, email, mobile, password: hashed, barCouncilNumber, experience: Number(experience), city, specialization,
      chatFee: 0, audioFee: 0, videoFee: 0, languages: ''
    })
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
    await prisma.registrationRequest.create({ data: { role: 'lawyer', email, mobile, payload, expiresAt } })
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    await prisma.otp.create({ data: { role: 'lawyer', email, mobile, code, expiresAt } })
    const dev = process.env.NODE_ENV !== 'production'
    return res.json({ message: 'OTP sent', code: dev ? code : undefined })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/verify-otp', async (req, res) => {
  try {
    const { role, emailOrMobile, code } = req.body
    if (!role || !emailOrMobile || !code) return res.status(400).json({ error: 'Missing fields' })
    const where = isEmail(emailOrMobile) ? { email: emailOrMobile, role } : { mobile: emailOrMobile, role }
    const otp = await prisma.otp.findFirst({ where: { ...where, code, verified: false } })
    if (!otp) return res.status(400).json({ error: 'Invalid OTP' })
    if (otp.expiresAt < new Date()) return res.status(400).json({ error: 'OTP expired' })
    const reqWhere = isEmail(emailOrMobile) ? { role, email: emailOrMobile } : { role, mobile: emailOrMobile }
    const regReq = await prisma.registrationRequest.findFirst({ where: reqWhere })
    if (!regReq || regReq.expiresAt < new Date()) return res.status(400).json({ error: 'Registration request expired' })
    const data = JSON.parse(regReq.payload || '{}')
    await prisma.otp.update({ where: { id: otp.id }, data: { verified: true } })
    if (role === 'user') {
      const user = await prisma.user.create({
        data: {
          fullName: data.fullName,
          email: data.email,
          mobile: data.mobile,
          password: data.password,
          isVerified: true
        }
      })
      await prisma.registrationRequest.delete({ where: { id: regReq.id } })
      await createNotification(user.id, 'user', 'REGISTRATION_SUCCESS', 'Registration successful', 'Welcome to Go Legal.')
      return res.json({ message: 'Verified', userId: user.id, next: '/login' })
    }
    if (role === 'lawyer') {
      const lawyer = await prisma.lawyer.create({
        data: {
          fullName: data.fullName,
          email: data.email,
          mobile: data.mobile,
          password: data.password,
          barCouncilNumber: data.barCouncilNumber,
          specialization: data.specialization || '',
          experience: Number(data.experience),
          city: data.city,
          status: 'PENDING',
          chatFee: Number(data.chatFee || 0),
          audioFee: Number(data.audioFee || 0),
          videoFee: Number(data.videoFee || 0),
          isVerified: true,
          languages: data.languages || ''
        }
      })
      await prisma.registrationRequest.delete({ where: { id: regReq.id } })
      await createNotification(lawyer.id, 'lawyer', 'REGISTRATION_SUBMITTED', 'Registration submitted', 'Your application is pending review.')
      const admins = await prisma.admin.findMany()
      await Promise.all(admins.map(a => createNotification(a.id, 'admin', 'NEW_LAWYER_REGISTRATION', 'New lawyer registration', `Lawyer ${lawyer.fullName} submitted registration.`)))
      return res.json({ message: 'Verified', lawyerId: lawyer.id, next: '/lawyer/documents' })
    }
    return res.status(400).json({ error: 'Invalid role' })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/login/user', async (req, res) => {
  try {
    const { emailOrMobile, password } = req.body
    if (!emailOrMobile || !password) return res.status(400).json({ error: 'Missing fields' })
    const where = isEmail(emailOrMobile) ? { email: emailOrMobile } : { mobile: emailOrMobile }
    const user = await prisma.user.findFirst({ where })
    if (!user) return res.status(404).json({ error: 'User not found' })
    if (!user.isVerified) return res.status(403).json({ error: 'Account not verified' })
    const ok = await bcrypt.compare(password, user.password)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' })
    const token = jwt.sign({ id: user.id, role: 'user' }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' })
    return res.json({ token, user })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/login/lawyer', async (req, res) => {
  try {
    const { emailOrMobile, password } = req.body
    if (!emailOrMobile || !password) return res.status(400).json({ error: 'Missing fields' })
    const where = isEmail(emailOrMobile) ? { email: emailOrMobile } : { mobile: emailOrMobile }
    const lawyer = await prisma.lawyer.findFirst({ where })
    if (!lawyer) return res.status(404).json({ error: 'Lawyer not found' })
    if (!lawyer.isVerified) return res.status(403).json({ error: 'Account not verified' })
    const ok = await bcrypt.compare(password, lawyer.password)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' })
    const token = jwt.sign({ id: lawyer.id, role: 'lawyer' }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' })
    return res.json({ token, lawyer })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/forgot-password', async (req, res) => {
  try {
    const { role, emailOrMobile } = req.body
    if (!role || !emailOrMobile) return res.status(400).json({ error: 'Missing fields' })
    const exists =
      role === 'user'
        ? isEmail(emailOrMobile)
          ? await prisma.user.findUnique({ where: { email: emailOrMobile } })
          : await prisma.user.findUnique({ where: { mobile: emailOrMobile } })
        : isEmail(emailOrMobile)
          ? await prisma.lawyer.findUnique({ where: { email: emailOrMobile } })
          : await prisma.lawyer.findUnique({ where: { mobile: emailOrMobile } })
    if (!exists) return res.status(404).json({ error: 'Account not found' })
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
    await prisma.otp.create({ data: { role, email: isEmail(emailOrMobile) ? emailOrMobile : null, mobile: isMobile(emailOrMobile) ? emailOrMobile : null, code, expiresAt } })
    const dev = process.env.NODE_ENV !== 'production'
    return res.json({ message: 'OTP sent', code: dev ? code : undefined })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/reset-password', async (req, res) => {
  try {
    const { role, emailOrMobile, code, newPassword } = req.body
    if (!role || !emailOrMobile || !code || !newPassword) return res.status(400).json({ error: 'Missing fields' })
    if (!isStrongPassword(newPassword)) return res.status(400).json({ error: 'Weak password' })
    const where = isEmail(emailOrMobile) ? { email: emailOrMobile, role } : { mobile: emailOrMobile, role }
    const otp = await prisma.otp.findFirst({ where: { ...where, code, verified: false } })
    if (!otp) return res.status(400).json({ error: 'Invalid OTP' })
    if (otp.expiresAt < new Date()) return res.status(400).json({ error: 'OTP expired' })
    const hashed = await bcrypt.hash(newPassword, 10)
    if (role === 'user') {
      const user = isEmail(emailOrMobile)
        ? await prisma.user.update({ where: { email: emailOrMobile }, data: { password: hashed } })
        : await prisma.user.update({ where: { mobile: emailOrMobile }, data: { password: hashed } })
      await prisma.otp.update({ where: { id: otp.id }, data: { verified: true } })
      return res.json({ message: 'Password updated', userId: user.id })
    }
    if (role === 'lawyer') {
      const lawyer = isEmail(emailOrMobile)
        ? await prisma.lawyer.update({ where: { email: emailOrMobile }, data: { password: hashed } })
        : await prisma.lawyer.update({ where: { mobile: emailOrMobile }, data: { password: hashed } })
      await prisma.otp.update({ where: { id: otp.id }, data: { verified: true } })
      return res.json({ message: 'Password updated', lawyerId: lawyer.id })
    }
    return res.status(400).json({ error: 'Invalid role' })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/admin/login', async (req, res) => {
  try {
    const { usernameOrEmail, password } = req.body
    if (!usernameOrEmail || !password) return res.status(400).json({ error: 'Missing fields' })
    const admin = await prisma.admin.findFirst({
      where: {
        OR: [{ username: usernameOrEmail }, { email: usernameOrEmail }]
      }
    })
    if (!admin) return res.status(404).json({ error: 'Admin not found' })
    const ok = await bcrypt.compare(password, admin.password)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' })
    const token = jwt.sign({ id: admin.id, role: 'admin' }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' })
    return res.json({ token, admin: { id: admin.id, username: admin.username, email: admin.email, role: admin.role } })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/admin/bootstrap', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') return res.status(403).json({ error: 'Not allowed in production' })
    const exists = await prisma.admin.findFirst({ where: { OR: [{ username: 'admin' }, { email: 'admin@example.com' }] } })
    if (exists) return res.json({ created: false, message: 'Admin already exists' })
    const hashed = await bcrypt.hash('Admin@123', 10)
    const admin = await prisma.admin.create({
      data: { username: 'admin', email: 'admin@example.com', password: hashed, role: 'ADMIN' }
    })
    return res.json({ created: true, credentials: { usernameOrEmail: 'admin', password: 'Admin@123' }, admin: { id: admin.id } })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.get('/admin/bootstrap', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') return res.status(403).json({ error: 'Not allowed in production' })
    const exists = await prisma.admin.findFirst({ where: { OR: [{ username: 'admin' }, { email: 'admin@example.com' }] } })
    if (exists) return res.json({ created: false, message: 'Admin already exists' })
    const hashed = await bcrypt.hash('Admin@123', 10)
    const admin = await prisma.admin.create({
      data: { username: 'admin', email: 'admin@example.com', password: hashed, role: 'ADMIN' }
    })
    return res.json({ created: true, credentials: { usernameOrEmail: 'admin', password: 'Admin@123' }, admin: { id: admin.id } })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})
router.get('/dev/otp', async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') return res.status(404).json({ error: 'Not found' })
    const { role, emailOrMobile } = req.query
    if (!role || !emailOrMobile) return res.status(400).json({ error: 'Missing fields' })
    const where =
      emailOrMobile.includes('@')
        ? { role, email: emailOrMobile }
        : { role, mobile: emailOrMobile }
    const otp = await prisma.otp.findFirst({ where, orderBy: { createdAt: 'desc' } })
    if (!otp) return res.status(404).json({ error: 'OTP not found' })
    return res.json({ code: otp.code, expiresAt: otp.expiresAt })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/resend-otp', async (req, res) => {
  try {
    const { role, emailOrMobile } = req.body
    if (!role || !emailOrMobile) return res.status(400).json({ error: 'Missing fields' })
    const isEmailAddr = isEmail(emailOrMobile)
    const isMobileNo = isMobile(emailOrMobile)
    let exists = null
    if (role === 'user') {
      exists = isEmailAddr
        ? await prisma.user.findUnique({ where: { email: emailOrMobile } })
        : isMobileNo
          ? await prisma.user.findUnique({ where: { mobile: emailOrMobile } })
          : null
    } else if (role === 'lawyer') {
      exists = isEmailAddr
        ? await prisma.lawyer.findUnique({ where: { email: emailOrMobile } })
        : isMobileNo
          ? await prisma.lawyer.findUnique({ where: { mobile: emailOrMobile } })
          : null
    }
    if (!exists) return res.status(404).json({ error: 'Account not found' })
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
    await prisma.otp.create({
      data: {
        role,
        email: isEmailAddr ? emailOrMobile : null,
        mobile: isMobileNo ? emailOrMobile : null,
        code,
        expiresAt
      }
    })
    const dev = process.env.NODE_ENV !== 'production'
    return res.json({ message: 'OTP resent', code: dev ? code : undefined })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
