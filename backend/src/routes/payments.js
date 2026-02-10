const express = require('express')
const { verifyToken } = require('../middleware/auth')
const prisma = require('../prisma')
const { createOrder, verifySignature } = require('../services/paymentService')
const { createNotification } = require('../services/notificationService')

const router = express.Router()

router.post('/create-order', verifyToken, async (req, res) => {
  try {
    const { consultationId } = req.body
    if (!consultationId) return res.status(400).json({ error: 'Missing consultationId' })
    const c = await prisma.consultation.findUnique({ where: { id: consultationId } })
    if (!c) return res.status(404).json({ error: 'Consultation not found' })
    if (c.userId !== req.user.id) return res.status(403).json({ error: 'Forbidden' })
    if (c.status !== 'LOCKED') return res.status(400).json({ error: 'Slot not locked or already booked' })
    const lockMinutes = 15
    const ageMs = Date.now() - new Date(c.createdAt).getTime()
    if (ageMs > lockMinutes * 60 * 1000) {
      await prisma.consultation.update({ where: { id: consultationId }, data: { status: 'EXPIRED' } })
      return res.status(410).json({ error: 'Slot lock expired' })
    }
    const order = await createOrder(consultationId)
    return res.json({ orderId: order.id, amount: order.amount, keyId: process.env.RAZORPAY_KEY_ID })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

router.post('/verify', verifyToken, async (req, res) => {
  try {
    const { consultationId, razorpay_order_id, razorpay_payment_id, razorpay_signature, method } = req.body
    if (!consultationId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing fields' })
    }
    const ok = verifySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)
    if (!ok) return res.status(400).json({ error: 'Invalid signature' })
    const existing = await prisma.consultation.findUnique({ where: { id: consultationId } })
    if (!existing) return res.status(404).json({ error: 'Consultation not found' })
    if (existing.userId !== req.user.id) return res.status(403).json({ error: 'Forbidden' })
    if (existing.status !== 'LOCKED') return res.status(400).json({ error: 'Invalid status for payment' })
    const consultation = await prisma.consultation.update({
      where: { id: consultationId },
      data: { status: 'SCHEDULED' }
    })
    await prisma.payment.create({
      data: {
        userId: consultation.userId,
        consultationId,
        amount: consultation.amount,
        platformFee: Math.round(consultation.amount * 0.05 * 100) / 100,
        totalAmount: consultation.amount + Math.round(consultation.amount * 0.05 * 100) / 100,
        paymentMethod: method || 'Razorpay',
        status: 'SUCCESS',
        transactionId: razorpay_payment_id
      }
    })
    await createNotification(consultation.userId, 'user', 'PAYMENT_SUCCESS', 'Payment successful', 'Your consultation payment was successful.')
    await createNotification(consultation.lawyerId, 'lawyer', 'PAYMENT_RECEIVED', 'Payment received', 'A new consultation has been paid and scheduled.')
    return res.json({ success: true })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
