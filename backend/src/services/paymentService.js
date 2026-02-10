const Razorpay = require('razorpay')
const crypto = require('crypto')
const prisma = require('../prisma')

function createClient() {
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || '',
    key_secret: process.env.RAZORPAY_KEY_SECRET || ''
  })
}

async function createOrder(consultationId) {
  const consultation = await prisma.consultation.findUnique({ where: { id: consultationId } })
  if (!consultation) throw new Error('CONSULTATION_NOT_FOUND')
  const amountPaise = Math.round((consultation.amount + consultation.amount * 0.05) * 100)
  const client = createClient()
  const order = await client.orders.create({ amount: amountPaise, currency: 'INR', receipt: consultationId })
  return order
}

function verifySignature(orderId, paymentId, signature) {
  const secret = process.env.RAZORPAY_KEY_SECRET || ''
  const hmac = crypto.createHmac('sha256', secret)
  hmac.update(orderId + '|' + paymentId)
  const digest = hmac.digest('hex')
  return digest === signature
}

module.exports = { createOrder, verifySignature }
