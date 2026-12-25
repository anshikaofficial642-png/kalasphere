import { Router } from 'express'
import * as repo from '../db/repository.js'
import { isActive } from '../lib/access.js'
import { requireAuth, requireRole } from '../lib/auth.js'
import { creatorStats } from '../lib/analytics.js'
import { createStorageUpload, saveDemoUpload } from '../lib/storage.js'
import { AppError, asyncHandler } from '../middleware/errors.js'

const router = Router()
const { all, find, first, where, insert, update, remove, uid, now, notify, getSettings } = repo

function requireApprovedCreator(req, res, next) {
  const creator = repo.creatorForUser(req.user.id)
  if (!creator) return res.status(403).json({ error: 'Create a creator profile first.', code: 'NO_CREATOR_PROFILE' })
  if (!creator.approved) return res.status(403).json({ error: 'Your creator application is pending approval.', code: 'NOT_APPROVED' })
  req.creator = creator
  next()
}

router.use(requireAuth, requireRole('creator'), requireApprovedCreator)

function serializeStudioArtwork(a) {
  return { ...a }
}

router.get('/overview', asyncHandler(async (req, res) => {
  const stats = creatorStats(req.creator.id)
  const works = where('artworks', (a) => a.creator_id === req.creator.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const earnings = where('creator_earnings', (e) => e.creator_id === req.creator.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10)
  res.json({
    creator: req.creator,
    stats,
    artworks: works.map(serializeStudioArtwork).slice(0, 8),
    earnings,
    notifications: where('notifications', (n) => n.user_id === req.user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 8),
  })
}))

router.get('/artworks', asyncHandler(async (req, res) => {
  const works = where('artworks', (a) => a.creator_id === req.creator.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  res.json({ data: works.map(serializeStudioArtwork) })
}))

function buildArtworkPayload(body, creator) {
  const title = String(body.title || '').trim()
  const categoryId = String(body.category_id || 'poetry')
  if (!title) throw new AppError(400, 'Title is required.', 'BAD_REQUEST')
  if (!first('categories', (c) => c.id === categoryId)) throw new AppError(400, 'Invalid category.', 'BAD_REQUEST')
  const access = body.access === 'premium' ? 'premium' : 'free'
  const typeMap = {
    poetry: 'poem', paintings: 'painting', photography: 'photo', music: 'music',
    stories: 'story', dance: 'video', digital: 'digital', films: 'video', crafts: 'tutorial', other: 'other',
  }
  const poem = categoryId === 'poetry' ? String(body.poem || '') : null
  const lines = poem ? poem.split('\n').filter(Boolean) : []
  const preview = poem
    ? lines.slice(0, 2).join('\n') + (access === 'premium' ? '\n\n…' : '')
    : (access === 'premium' ? String(body.preview || 'Subscribe to unlock this creation.').slice(0, 180) : '')
  const coverImage = saveDemoUpload(body.cover_data_url) || body.cover_image || '/art/art-1.svg'
  const mediaUrl = saveDemoUpload(body.media_data_url) || body.media_url || (categoryId === 'poetry' ? '/audio/recitation-1.wav' : null)
  const metadata = { ...(body.metadata || {}) }
  for (const key of ['duration', 'album', 'lyrics', 'medium', 'dimensions', 'year', 'camera', 'location', 'software']) {
    if (body[key] !== undefined) metadata[key] = body[key]
  }
  if (Array.isArray(body.chapters)) metadata.chapters = body.chapters
  if (Array.isArray(body.steps)) metadata.steps = body.steps
  if (Array.isArray(body.materials)) metadata.materials = body.materials
  const content = poem || String(body.content || '') || (metadata.chapters ? JSON.stringify(metadata.chapters) : (metadata.steps ? JSON.stringify(metadata.steps) : ''))
  return {
    creator_id: creator.id,
    creator_name: creator.stage_name,
    category_id: categoryId,
    title,
    description: String(body.description || '').slice(0, 600),
    type: typeMap[categoryId] || 'other',
    access,
    language: body.language || (categoryId === 'poetry' ? 'English' : null),
    tags: Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
      : String(body.tags || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10),
    cover_image: coverImage,
    poem,
    content,
    preview,
    media_url: mediaUrl,
    allow_download: access === 'free' && Boolean(body.allow_download),
    metadata,
    status: body.status === 'draft' ? 'draft' : 'published',
    moderation_status: 'approved',
    featured: false,
    editor_pick: false,
    views: 0,
    likes_count: 0,
    comments_count: 0,
    published_at: body.status === 'draft' ? null : now(),
  }
}

router.post('/artworks', asyncHandler(async (req, res) => {
  const payload = buildArtworkPayload(req.body || {}, req.creator)
  const artwork = insert('artworks', { id: uid('art'), created_at: now(), ...payload })
  insert('artwork_media', {
    id: uid('med'), artwork_id: artwork.id,
    url: artwork.media_url || artwork.cover_image,
    kind: artwork.media_url ? 'audio' : 'image',
    mime: artwork.media_url ? 'audio/wav' : 'image/svg+xml',
    is_preview: artwork.access === 'premium',
    created_at: now(),
  })
  notify(req.user.id, 'content', 'Artwork published', `“${artwork.title}” is now ${artwork.status}.`, `/art/${artwork.id}`)
  res.status(201).json({ data: artwork })
}))

router.patch('/artworks/:id', asyncHandler(async (req, res) => {
  const artwork = find('artworks', req.params.id)
  if (!artwork || artwork.creator_id !== req.creator.id) throw new AppError(404, 'Artwork not found.', 'NOT_FOUND')
  const merged = { ...artwork, ...(req.body || {}) }
  const rebuilt = buildArtworkPayload(merged, req.creator)
  const patch = { ...rebuilt, updated_at: now() }
  if (req.body?.status === 'published' && !artwork.published_at) patch.published_at = now()
  res.json({ data: update('artworks', artwork.id, patch) })
}))

router.delete('/artworks/:id', asyncHandler(async (req, res) => {
  const artwork = find('artworks', req.params.id)
  if (!artwork || artwork.creator_id !== req.creator.id) throw new AppError(404, 'Artwork not found.', 'NOT_FOUND')
  remove('artworks', artwork.id)
  remove('artwork_media', (m) => m.artwork_id === artwork.id)
  res.json({ ok: true })
}))

router.patch('/pricing', asyncHandler(async (req, res) => {
  const s = getSettings()
  const price = Number(req.body?.subscription_price)
  if (!Number.isFinite(price) || price < s.creatorMin || price > s.creatorMax) {
    throw new AppError(400, `Price must be between ₹${s.creatorMin} and ₹${s.creatorMax}.`, 'BAD_REQUEST')
  }
  res.json({ creator: update('creators', req.creator.id, { subscription_price: Math.round(price) }) })
}))

router.patch('/profile', asyncHandler(async (req, res) => {
  const allowed = ['stage_name', 'bio', 'categories', 'cover_image', 'avatar', 'social_links', 'portfolio', 'payout_details', 'all_access_eligible']
  const patch = {}
  for (const key of allowed) if (req.body?.[key] !== undefined) patch[key] = req.body[key]
  res.json({ creator: update('creators', req.creator.id, patch) })
}))

router.get('/subscribers', asyncHandler(async (req, res) => {
  const subs = where('subscriptions', (s) => s.creator_id === req.creator.id)
    .map((s) => ({ ...s, user_name: find('profiles', s.user_id)?.full_name || 'Art lover', user_email: find('profiles', s.user_id)?.email || '' }))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const followers = where('follows', (f) => f.creator_id === req.creator.id)
    .map((f) => ({ ...f, user_name: find('profiles', f.follower_id)?.full_name || 'Art lover' }))
  res.json({ data: { active: subs.filter(isActive), all: subs, followers } })
}))

router.get('/analytics', asyncHandler(async (req, res) => {
  const stats = creatorStats(req.creator.id)
  const works = where('artworks', (a) => a.creator_id === req.creator.id)
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 10)
    .map((a) => ({ id: a.id, title: a.title, views: a.views, likes_count: a.likes_count, comments_count: a.comments_count, access: a.access }))
  res.json({ data: { stats, topArtworks: works } })
}))

router.get('/earnings', asyncHandler(async (req, res) => {
  const earnings = where('creator_earnings', (e) => e.creator_id === req.creator.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((e) => ({ ...e, source_label: e.source === 'all_access_pool' ? 'All-Access Pool' : 'Direct Subscription' }))
  res.json({ data: earnings, stats: creatorStats(req.creator.id) })
}))

router.get('/payouts', asyncHandler(async (req, res) => {
  res.json({ data: where('payouts', (p) => p.creator_id === req.creator.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)) })
}))

router.post('/payouts', asyncHandler(async (req, res) => {
  const stats = creatorStats(req.creator.id)
  const requested = Number(req.body?.amount_inr)
  if (!Number.isFinite(requested) || requested < 100) throw new AppError(400, 'Minimum payout is ₹100.', 'BAD_REQUEST')
  if (requested > stats.balance) throw new AppError(400, 'Requested amount exceeds your available balance.', 'INSUFFICIENT_BALANCE')
  const payout = insert('payouts', {
    id: uid('po'),
    creator_id: req.creator.id,
    amount_inr: Math.round(requested),
    status: 'pending',
    method: req.creator.payout_details ? `Bank transfer •••• ${String(req.creator.payout_details.bank || '4412').slice(-4)}` : 'Bank transfer (pending details)',
    created_at: now(),
    processed_at: null,
  })
  notify(req.user.id, 'earnings', 'Payout requested', `₹${payout.amount_inr} payout is queued for review.`, '/studio?tab=payouts')
  res.status(201).json({ data: payout })
}))

router.post('/uploads/signed-url', asyncHandler(async (req, res) => {
  const result = await createStorageUpload({
    fileName: req.body?.fileName,
    contentType: req.body?.contentType,
    isPremium: req.body?.isPremium,
    userId: req.user.id,
  })
  res.json(result)
}))

export default router
