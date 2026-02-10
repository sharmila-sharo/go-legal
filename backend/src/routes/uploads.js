const express = require('express')
const { verifyToken } = require('../middleware/auth')
const { uploadBase64 } = require('../services/cloudinaryService')
const prisma = require('../prisma')

const router = express.Router()

router.post('/cloudinary', verifyToken, async (req, res) => {
  try {
    const { base64, type } = req.body
    if (!base64) return res.status(400).json({ error: 'Missing base64' })
    const prefixMatch = /^data:([a-zA-Z0-9\/.+-]+);base64,/.exec(base64)
    const mime = prefixMatch ? prefixMatch[1] : null
    const dataPart = prefixMatch ? base64.slice(prefixMatch[0].length) : base64
    const padding = (dataPart.match(/=+$/) || [''])[0].length
    const sizeBytes = Math.floor(dataPart.length * 0.75) - padding
    const maxBytes = 5 * 1024 * 1024
    const allowed = ['application/pdf', 'image/jpeg', 'image/png']
    if (!mime || !allowed.includes(mime)) return res.status(400).json({ error: 'Unsupported format' })
    if (sizeBytes > maxBytes) return res.status(413).json({ error: 'File too large' })
    const { url } = await uploadBase64(base64)
    if (req.user.role === 'lawyer' && type) {
      await prisma.document.create({ data: { lawyerId: req.user.id, type, fileUrl: url } })
    }
    return res.json({ url })
  } catch {
    return res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
