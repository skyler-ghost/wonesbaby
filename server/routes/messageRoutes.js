import { Router } from 'express'
import {
  createMessage,
  listMessages,
  unreadCount,
  setRead,
  deleteMessage,
  bulkDeleteMessages,
  replyToMessage,
} from '../controllers/messageController.js'
import { protectAdmin } from '../middleware/authMiddleware.js'
import { requireFields } from '../middleware/validate.js'
import { contactLimiter } from '../middleware/rateLimit.js'

const router = Router()

// Public contact form
router.post('/', contactLimiter, requireFields('name', 'email', 'message'), createMessage)

// Admin (fixed paths before '/:id')
router.get('/unread-count', protectAdmin, unreadCount)
router.post('/bulk-delete', protectAdmin, bulkDeleteMessages)
router.get('/', protectAdmin, listMessages)
router.post('/:id/reply', protectAdmin, requireFields('body'), replyToMessage)
router.patch('/:id', protectAdmin, setRead)
router.delete('/:id', protectAdmin, deleteMessage)

export default router
