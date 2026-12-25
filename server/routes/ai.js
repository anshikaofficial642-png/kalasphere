import { Router } from 'express'
import { chatWithKala } from '../lib/ai.js'
import { optionalAuth } from '../lib/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { asyncHandler } from '../middleware/errors.js'

const router = Router()

router.post('/kala', optionalAuth, rateLimit({ windowMs: 60000, max: 30, prefix: 'kala' }), asyncHandler(async (req, res) => {
  const message = String(req.body?.message || '').slice(0, 600)
  const result = await chatWithKala(message, req.user)
  res.json({ data: { ...result, sender: 'KALA', created_at: new Date().toISOString() } })
}))

export default router
