import Message from '../models/Message.js'
import { asyncHandler, HttpError } from '../middleware/errorHandler.js'
import { isEmail } from '../middleware/validate.js'
import { sendContactReply } from '../services/notificationService.js'

// POST /api/messages   public contact form. body: { name, email, subject?, message }
export const createMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body
  if (!String(name || '').trim()) throw new HttpError(400, 'Please enter your name')
  if (!isEmail(email)) throw new HttpError(400, 'Please enter a valid email')
  if (!String(message || '').trim()) throw new HttpError(400, 'Please write a message')

  await Message.create({
    name: String(name).slice(0, 100),
    email: String(email).slice(0, 200),
    subject: String(subject || '').slice(0, 150),
    message: String(message).slice(0, 5000),
  })
  res.status(201).json({ ok: true })
})

// GET /api/messages   admin. ?unread=true to filter. Also returns the unread count.
export const listMessages = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
  const filter = req.query.unread === 'true' ? { read: false } : {}

  const [messages, total, unread] = await Promise.all([
    Message.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    Message.countDocuments(filter),
    Message.countDocuments({ read: false }),
  ])
  res.json({ messages, total, unread, page, pages: Math.ceil(total / limit) })
})

// GET /api/messages/unread-count   admin
export const unreadCount = asyncHandler(async (req, res) => {
  res.json({ unread: await Message.countDocuments({ read: false }) })
})

// PATCH /api/messages/:id   admin. body: { read: true|false }
export const setRead = asyncHandler(async (req, res) => {
  const msg = await Message.findByIdAndUpdate(req.params.id, { read: Boolean(req.body.read) }, { returnDocument: 'after' })
  if (!msg) throw new HttpError(404, 'Message not found')
  res.json({ message: msg })
})

// DELETE /api/messages/:id   admin
export const deleteMessage = asyncHandler(async (req, res) => {
  const msg = await Message.findByIdAndDelete(req.params.id)
  if (!msg) throw new HttpError(404, 'Message not found')
  res.json({ deleted: 1 })
})

// POST /api/messages/bulk-delete   admin. body: { ids: [...] } or { all: true, confirm: 'DELETE' }
export const bulkDeleteMessages = asyncHandler(async (req, res) => {
  const { ids, all, confirm } = req.body
  let filter
  if (all === true) {
    if (confirm !== 'DELETE') throw new HttpError(400, 'Type DELETE to confirm')
    filter = {}
  } else if (Array.isArray(ids) && ids.length > 0) {
    filter = { _id: { $in: ids } }
  } else {
    throw new HttpError(400, 'Provide ids, or all: true with confirm')
  }
  const result = await Message.deleteMany(filter)
  res.json({ deleted: result.deletedCount })
})

// POST /api/messages/:id/reply   admin. body: { body }  emails the sender and saves the reply
export const replyToMessage = asyncHandler(async (req, res) => {
  const text = String(req.body.body || '').trim()
  if (!text) throw new HttpError(400, 'Write a reply first')

  const msg = await Message.findById(req.params.id)
  if (!msg) throw new HttpError(404, 'Message not found')

  const subject = `Re: ${msg.subject || 'Your message to Wones Baby'}`
  const full = [
    `Hi ${msg.name},`,
    '',
    text,
    '',
    'Wones Baby',
    '',
    '---',
    'Your original message:',
    msg.message,
  ].join('\n')

  const sent = await sendContactReply(msg.email, subject, full)
  if (!sent) throw new HttpError(502, 'The email could not be sent. Check your SendGrid settings and the server log.')

  msg.replyText = text
  msg.repliedAt = new Date()
  msg.read = true
  await msg.save()
  res.json({ message: msg })
})
