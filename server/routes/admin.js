import { Router } from 'express'
import * as repo from '../db/repository.js'
import { platformStats } from '../lib/analytics.js'
import { requireAuth, requireRole } from '../lib/auth.js'
import { AppError, asyncHandler } from '../middleware/errors.js'

const router = Router()
const { all, find, first, where, update, notify, getSettings, updateSettings } = repo

router.use(requireAuth, requireRole('admin'))

router.get('/overview', asyncHandler(async (_req, res) => {
  const stats = platformStats()
  const recentPayments = all('payments').sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 8)
    .map((p) => ({ ...p, user_name: find('profiles', p.user_id)?.full_name || 'Art lover' }))
  const pending = all('creators').filter((c) => !c.approved)
  res.json({
    stats,
    recentPayments,
    pendingCreators: pending,
    openReports: all('reports').filter((r) => r.status === 'open' || r.status === 'reviewing')
      .map((r) => ({ ...r, reporter_name: find('profiles', r.reporter_id)?.full_name || 'Art lover' })),
  })
}))

router.get('/users', asyncHandler(async (req, res) => {
  const { q, role } = req.query
  let users = all('profiles')
  if (role && role !== 'all') users = users.filter((u) => u.role === role)
  if (q) {
    const needle = String(q).toLowerCase()
    users = users.filter((u) => `${u.full_name} ${u.email}`.toLowerCase().includes(needle))
  }
  res.json({
    data: users.map((u) => {
      const { password_hash, ...safe } = u
      return { ...safe, creator: repo.creatorForUser(u.id) }
    }),
  })
}))

router.patch('/users/:id', asyncHandler(async (req, res) => {
  const user = find('profiles', req.params.id)
  if (!user) throw new AppError(404, 'User not found.', 'NOT_FOUND')
  if (user.id === req.user.id && req.body?.role && req.body.role !== 'admin') {
    throw new AppError(400, 'You cannot demote your own admin account.', 'BAD_REQUEST')
  }
  const patch = {}
  if (req.body?.status) patch.status = req.body.status
  if (req.body?.role && ['user', 'creator', 'admin'].includes(req.body.role)) patch.role = req.body.role
  const updated = update('profiles', user.id, patch)
  const { password_hash, ...safe } = updated
  res.json({ data: safe })
}))

router.get('/creators', asyncHandler(async (req, res) => {
  const { status } = req.query
  let creators = all('creators')
  if (status === 'pending') creators = creators.filter((c) => !c.approved)
  if (status === 'approved') creators = creators.filter((c) => c.approved)
  res.json({
    data: creators.map((c) => ({
      ...c,
      email: find('profiles', c.user_id)?.email || '',
      artworks_count: where('artworks', (a) => a.creator_id === c.id).length,
    })),
  })
}))

router.patch('/creators/:id/approve', asyncHandler(async (req, res) => {
  const creator = find('creators', req.params.id)
  if (!creator) throw new AppError(404, 'Creator not found.', 'NOT_FOUND')
  const approved = req.body?.approved === undefined ? !creator.approved : Boolean(req.body.approved)
  const patch = { approved, onboarding_complete: approved || creator.onboarding_complete }
  if (req.body?.all_access_eligible !== undefined) patch.all_access_eligible = Boolean(req.body.all_access_eligible)
  const s = getSettings()
  if (req.body?.subscription_price !== undefined) {
    const price = Number(req.body.subscription_price)
    if (!Number.isFinite(price) || price < s.creatorMin || price > s.creatorMax) {
      throw new AppError(400, `Price must be between ₹${s.creatorMin} and ₹${s.creatorMax}.`, 'BAD_REQUEST')
    }
    patch.subscription_price = Math.round(price)
  }
  const updated = update('creators', creator.id, patch)
  notify(creator.user_id, 'creator', approved ? 'You are approved!' : 'Application update',
    approved ? 'Your creator profile is live. Start uploading your art in Studio.' : 'Please review your profile and resubmit.',
    '/studio')
  res.json({ data: updated })
}))

router.get('/artworks', asyncHandler(async (req, res) => {
  const { q, status } = req.query
  let works = all('artworks')
  if (status && status !== 'all') works = works.filter((a) => (a.moderation_status || a.status) === status)
  if (q) {
    const needle = String(q).toLowerCase()
    works = works.filter((a) => `${a.title} ${a.creator_name}`.toLowerCase().includes(needle))
  }
  res.json({ data: works.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)) })
}))

router.patch('/artworks/:id/moderation', asyncHandler(async (req, res) => {
  const artwork = find('artworks', req.params.id)
  if (!artwork) throw new AppError(404, 'Artwork not found.', 'NOT_FOUND')
  const patch = {}
  for (const key of ['status', 'moderation_status', 'featured', 'editor_pick']) {
    if (req.body?.[key] !== undefined) patch[key] = req.body[key]
  }
  const updated = update('artworks', artwork.id, patch)
  if (patch.moderation_status === 'rejected' || patch.status === 'rejected') {
    const creator = first('creators', (c) => c.id === artwork.creator_id)
    notify(creator?.user_id, 'moderation', 'Artwork flagged', `“${artwork.title}” was flagged for review.`, '/studio?tab=uploads')
  }
  res.json({ data: updated })
}))

router.get('/comments', asyncHandler(async (_req, res) => {
  res.json({
    data: all('comments').sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((c) => ({ ...c, author_name: find('profiles', c.user_id)?.full_name || 'Art lover', artwork_title: find('artworks', c.artwork_id)?.title || '' })),
  })
}))

router.patch('/comments/:id', asyncHandler(async (req, res) => {
  const comment = find('comments', req.params.id)
  if (!comment) throw new AppError(404, 'Comment not found.', 'NOT_FOUND')
  res.json({ data: update('comments', comment.id, { status: req.body?.status || 'visible' }) })
}))

router.get('/reports', asyncHandler(async (_req, res) => {
  res.json({
    data: all('reports').sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((r) => ({
        ...r,
        reporter_name: find('profiles', r.reporter_id)?.full_name || 'Art lover',
        artwork_title: r.artwork_id ? find('artworks', r.artwork_id)?.title || '' : '',
      })),
  })
}))

router.patch('/reports/:id', asyncHandler(async (req, res) => {
  const report = find('reports', req.params.id)
  if (!report) throw new AppError(404, 'Report not found.', 'NOT_FOUND')
  const status = ['open', 'reviewing', 'resolved', 'dismissed'].includes(req.body?.status) ? req.body.status : 'resolved'
  res.json({ data: update('reports', report.id, { status, resolution: String(req.body?.resolution || '') }) })
}))

router.get('/subscriptions', asyncHandler(async (_req, res) => {
  const subscriptions = all('subscriptions').map((s) => ({
    ...s,
    user_name: find('profiles', s.user_id)?.full_name || '',
    creator_name: find('creators', s.creator_id)?.stage_name || '',
  }))
  const memberships = all('platform_memberships').map((m) => ({
    ...m,
    user_name: find('profiles', m.user_id)?.full_name || '',
  }))
  res.json({ data: { subscriptions, memberships } })
}))

router.get('/revenue', asyncHandler(async (_req, res) => {
  const payments = all('payments').sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((p) => ({ ...p, user_name: find('profiles', p.user_id)?.full_name || '' }))
  const earnings = all('creator_earnings').map((e) => ({ ...e, creator_name: find('creators', e.creator_id)?.stage_name || '' }))
  const payouts = all('payouts').sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((p) => ({ ...p, creator_name: find('creators', p.creator_id)?.stage_name || '' }))
  res.json({ data: { stats: platformStats(), payments, earnings, payouts } })
}))

router.patch('/payouts/:id', asyncHandler(async (req, res) => {
  const payout = find('payouts', req.params.id)
  if (!payout) throw new AppError(404, 'Payout not found.', 'NOT_FOUND')
  const status = ['pending', 'processed', 'failed'].includes(req.body?.status) ? req.body.status : 'processed'
  const updated = update('payouts', payout.id, { status, processed_at: status === 'processed' ? repo.now() : null })
  const creator = first('creators', (c) => c.id === payout.creator_id)
  notify(creator?.user_id, 'earnings', 'Payout processed', `₹${payout.amount_inr} has been transferred.`, '/studio?tab=payouts')
  res.json({ data: updated })
}))

router.get('/settings', asyncHandler(async (_req, res) => {
  res.json({ data: getSettings() })
}))

router.patch('/settings', asyncHandler(async (req, res) => {
  const patch = {}
  for (const key of ['allAccessMonthly', 'allAccessYearly', 'creatorMin', 'creatorMax', 'platformFeePercent']) {
    if (req.body?.[key] !== undefined) patch[key] = Number(req.body[key])
  }
  res.json({ data: updateSettings(patch) })
}))

export default router
