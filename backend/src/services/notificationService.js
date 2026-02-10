const prisma = require('../prisma')

async function createNotification(recipientId, recipientType, type, title, body) {
  return prisma.notification.create({
    data: { recipientId, recipientType, type, title, body }
  })
}

async function listNotifications(recipientId, recipientType) {
  return prisma.notification.findMany({
    where: { recipientId, recipientType },
    orderBy: { createdAt: 'desc' }
  })
}

async function markRead(id) {
  return prisma.notification.update({ where: { id }, data: { read: true } })
}

module.exports = { createNotification, listNotifications, markRead }
