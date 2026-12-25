import { Router } from 'express'
import * as repo from '../db/repository.js'
import { requireAuth } from '../lib/auth.js'
import { asyncHandler } from '../middleware/errors.js'

const router = Router()
const { where, find, update, remove } = repo

router.use(requireAuth)

router.get('/', asyncHandler(async (req, res) => {
  const data = where('notifications', (n) => n.user_id === req.user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  res.json({ data, unread: data.filter((n) => !n.read).length })
}))

router.patch('/read', asyncHandler(async (req, res) => {
  for (const n of where('notifications', (x) => x.user_id === req.user.id && !x.read)) {
    update('notifications', n.id, { read: true })
  }
  res.json({ ok: true })
}))

router.patch('/:id/read', asyncHandler(async (req, res) => {
  const n = find('notifications', req.params.id)
  if (!n || n.user_id !== req.user.id) return res.status(404).json({ error: 'Notification not found.' })
  res.json({ data: update('notifications', n.id, { read: true }) })
}))

router.delete('/:id', asyncHandler(async (req, res) => {
  const n = find('notifications', req.params.id)
  if (!n || n.user_id !== req.user.id) return res.status(404).json({ error: 'Notification not found.' })
  remove('notifications', n.id)
  res.json({ ok: true })
}))

export default router
