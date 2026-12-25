import { Router } from 'express'
import { config } from '../config.js'
import { collection, findById, insert, notify, now, remove, uid, update } from '../db/store.js'
import { requireAuth } from '../lib/auth.js'
import { serializeArtwork } from '../lib/access.js'

const router = Router()
router.use(requireAuth, (req, res, next) => {
  if (!['creator', 'admin'].includes(req.user.role)) return res.status(403).json({ error: 'Creator Studio is for creators only.' })
  next()
})

function myCreator(req) {
  if (req.user.role === 'admin') return null
  return findById('creators', req.user.id)
}

function series(seed, length = 8, base = 100, growth = 1.25) {
  return Array.from({ length }, (_, i) => {
    const d = new Date(Date.now() - (length - 1 - i) * 7 * 86400000)
    const wobble = 1 + 0.18 * Math.sin((i + seed) * 1.7)
    return {
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      value: Math.round(base * Math.pow(growth, i / 3) * wobble),
    }
  })
}

router.get('/dashboard', (req, res) => {
  const creator = myCreator(req)
  if (!creator) return res.status(400).json({ error: 'Open a creator account to use Creator Studio.' })
  const works = collection('artworks').filter((a) => a.creator_id === creator.id)
  const earnings = collection('creator_earnings').filter((e) => e.creator_id === creator.id)
  const payouts = collection('payouts').filter((p) => p.creator_id === creator.id)
  const subscribers = collection('subscriptions').filter((s) => s.creator_id === creator.id && s.status === 'active')
  const recentComments = collection('comments')
    .filter((c) => works.some((w) => w.id === c.artwork_id))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 8)
    .map((c) => ({ ...c, author: findById('profiles', c.user_id)?.full_name || 'Art Explorer', artwork_title: findById('artworks', c.artwork_id)?.title }))

  const totalEarnings = earnings.reduce((sum, e) => sum + e.net_inr, 0)
  const monthAgo = Date.now() - 30 * 86400000
  const monthlyRevenue = earnings.filter((e) => new Date(e.created_at).getTime() >= monthAgo).reduce((sum, e) => sum + e.gross_inr, 0) || (creator.subscribers_count || 0) * creator.subscription_price

  res.json({
    creator,
    stats: {
      followers: creator.followers_count || 0,
      subscribers: creator.subscribers_count || 0,
      totalViews: works.reduce((s, w) => s + w.views, 0) || creator.total_views || 0,
      totalLikes: works.reduce((s, w) => s + w.likes_count, 0),
      monthlyRevenue,
      totalEarnings,
      artworks: works.length,
      premiumArtworks: works.filter((w) => w.access === 'premium').length,
      activeSubscriptions: subscribers.length,
      engagementRate: works.length ? Number(((works.reduce((s, w) => s + w.likes_count, 0) / Math.max(1, works.reduce((s, w) => s + w.views, 0))) * 100).toFixed(1)) : 0,
    },
    charts: {
      views: series(1, 8, Math.max(1200, Math.round((creator.monthly_views || 8000) / 8)), 1.35).map((p) => ({ label: p.label, views: p.value })),
      earnings: series(3, 8, Math.max(400, Math.round(monthlyRevenue / 6)), 1.28).map((p) => ({ label: p.label, earnings: p.value })),
      subscribers: series(5, 8, Math.max(8, Math.round((creator.subscribers_count || 50) / 6)), 1.22).map((p) => ({ label: p.label, subscribers: p.value })),
    },
    topArtworks: [...works].sort((a, b) => b.views - a.views).slice(0, 5).map((a) => serializeArtwork(a, req.user)),
    recentComments,
    recentEarnings: [...earnings].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 8),
    payouts: payouts.slice(0, 6),
    transactions: collection('payments').filter((p) => p.creator_id === creator.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
  })
})

router.get('/artworks', (req, res) => {
  const creator = myCreator(req)
  if (!creator) return res.json({ artworks: [] })
  const works = collection('artworks').filter((a) => a.creator_id === creator.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  res.json({ artworks: works.map((a) => serializeArtwork(a, req.user)) })
})

function buildArtworkPayload(body, creator) {
  const title = String(body.title || '').trim()
  if (title.length < 2) throw new Error('Give your artwork a title.')
  const category = findById('categories', body.category_id)
  if (!category) throw new Error('Choose a valid category.')
  const access = body.access === 'premium' ? 'premium' : 'free'
  const categoryType = ({ poetry: 'poem', paintings: 'painting', photography: 'photo', music: 'music', stories: 'story', dance: 'video', digital: 'digital', films: 'video', crafts: 'tutorial', other: 'other' })[category.id]
  const poem = category.id === 'poetry' ? String(body.poem || body.content || '').trim() : null
  const language = body.language || (category.id === 'poetry' ? 'English' : null)
  const lines = poem ? poem.split('\n').filter(Boolean) : []
  const preview = access === 'premium'
    ? (lines.length ? lines.slice(0, 2).join('\n') + '\n\n…' : 'Preview available — subscribe to experience the full work.')
    : (lines.length ? poem : '')

  return {
    creator_id: creator.id,
    creator_name: creator.stage_name,
    category_id: category.id,
    title,
    description: String(body.description || '').trim() || `${category.name} by ${creator.stage_name}.`,
    type: categoryType,
    access,
    language,
    tags: Array.isArray(body.tags) ? body.tags : String(body.tags || '').split(',').map((t) => t.trim()).filter(Boolean),
    cover_image: body.cover_image || '/art/cover-1.svg',
    poem,
    preview,
    content: poem || (body.content ? String(body.content).trim() : String(body.description || '').trim()),
    media_url: body.media_url || (category.id === 'poetry' ? '/audio/recitation-1.wav' : null),
    allow_download: access === 'free' && body.allow_download !== false,
    metadata: {
      duration: body.duration || null,
      medium: body.medium || null,
      camera: body.camera || null,
      album: body.album || null,
      lyrics: body.lyrics || null,
      materials: Array.isArray(body.materials) ? body.materials : body.materials ? String(body.materials).split(',').map((s) => s.trim()) : null,
      steps: Array.isArray(body.steps) ? body.steps : body.steps ? String(body.steps).split('\n').map((s) => s.trim()).filter(Boolean) : null,
      chapters: Array.isArray(body.chapters) ? body.chapters : null,
      software: body.software || null,
    },
    views: 0, likes_count: 0, comments_count: 0,
    featured: false, editor_pick: false, published: body.published !== false,
    created_at: now(), updated_at: now(),
  }
}

router.post('/artworks', (req, res) => {
  const creator = myCreator(req)
  if (!creator) return res.status(400).json({ error: 'Creator profile required.' })
  try {
    const payload = buildArtworkPayload(req.body || {}, creator)
    const art = insert('artworks', { id: uid('art'), ...payload })
    insert('artwork_media', { id: uid('med'), artwork_id: art.id, url: art.media_url || art.cover_image, kind: art.media_url ? 'audio' : 'image', mime: art.media_url ? 'audio/wav' : 'image/svg+xml', is_preview: art.access === 'premium', created_at: now() })
    res.status(201).json({ artwork: serializeArtwork(art, req.user) })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.put('/artworks/:id', (req, res) => {
  const creator = myCreator(req)
  const art = findById('artworks', req.params.id)
  if (!art || (creator && art.creator_id !== creator.id)) return res.status(404).json({ error: 'Artwork not found.' })
  try {
    const payload = buildArtworkPayload({ ...art, ...req.body }, { id: art.creator_id, stage_name: art.creator_name })
    const updated = update('artworks', art.id, payload)
    res.json({ artwork: serializeArtwork(updated, req.user) })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.delete('/artworks/:id', (req, res) => {
  const creator = myCreator(req)
  const art = findById('artworks', req.params.id)
  if (!art || (creator && art.creator_id !== creator.id)) return res.status(404).json({ error: 'Artwork not found.' })
  remove('artworks', (a) => a.id === art.id)
  remove('artwork_media', (m) => m.artwork_id === art.id)
  res.json({ deleted: true })
})

router.patch('/profile', (req, res) => {
  const creator = myCreator(req)
  if (!creator) return res.status(400).json({ error: 'Creator profile required.' })
  const allowed = ['stage_name', 'bio', 'location', 'categories', 'social_links', 'portfolio', 'subscription_price', 'cover_image', 'avatar']
  const patch = {}
  for (const key of allowed) if (req.body[key] !== undefined) patch[key] = req.body[key]
  if (patch.subscription_price !== undefined) {
    const price = Number(patch.subscription_price)
    if (price < config.prices.creatorMin || price > config.prices.creatorMax) {
      return res.status(400).json({ error: `Price must be between ₹${config.prices.creatorMin} and ₹${config.prices.creatorMax}.` })
    }
    patch.subscription_price = price
  }
  const updated = update('creators', creator.id, patch)
  if (patch.stage_name || patch.avatar) {
    update('profiles', req.user.id, { ...(patch.stage_name ? { full_name: patch.stage_name } : {}), ...(patch.avatar ? { avatar: patch.avatar } : {}) })
    const arts = collection('artworks').filter((a) => a.creator_id === creator.id)
    arts.forEach((a) => update('artworks', a.id, { creator_name: updated.stage_name }))
  }
  res.json({ creator: updated })
})

router.post('/onboarding', (req, res) => {
  const creator = myCreator(req)
  if (!creator) return res.status(400).json({ error: 'Creator profile required.' })
  const { account_holder, bank_name, account_number, ifsc, upi } = req.body || {}
  if (!account_holder || !bank_name || (!account_number && !upi)) {
    return res.status(400).json({ error: 'Provide payout holder name, bank/UPI and account details.' })
  }
  const updated = update('creators', creator.id, {
    onboarding_complete: true,
    payout_details: {
      method: upi ? 'upi' : 'bank',
      bank: bank_name,
      account_holder,
      account: account_number ? `•••• ${String(account_number).slice(-4)}` : upi,
      ifsc,
    },
  })
  res.json({ creator: updated, message: 'Payment onboarding saved for demo mode.' })
})

router.get('/subscribers', (req, res) => {
  const creator = myCreator(req)
  if (!creator) return res.json({ subscribers: [] })
  const list = collection('subscriptions')
    .filter((s) => s.creator_id === creator.id)
    .map((s) => ({ ...s, user: findById('profiles', s.user_id)?.full_name, email: findById('profiles', s.user_id)?.email }))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  res.json({ subscribers: list })
})

router.get('/earnings', (req, res) => {
  const creator = myCreator(req)
  if (!creator) return res.json({ earnings: [], transactions: [] })
  const earnings = collection('creator_earnings').filter((e) => e.creator_id === creator.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const transactions = collection('payments').filter((p) => p.creator_id === creator.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  res.json({
    earnings, transactions,
    summary: {
      gross: earnings.reduce((s, e) => s + e.gross_inr, 0),
      fees: earnings.reduce((s, e) => s + e.platform_fee_inr, 0),
      net: earnings.reduce((s, e) => s + e.net_inr, 0),
      pendingPayout: earnings.reduce((s, e) => s + e.net_inr, 0) - collection('payouts').filter((p) => p.creator_id === creator.id && p.status === 'processed').reduce((s, p) => s + p.amount_inr, 0),
    },
  })
})

router.get('/payouts', (req, res) => {
  const creator = myCreator(req)
  if (!creator) return res.json({ payouts: [] })
  res.json({ payouts: collection('payouts').filter((p) => p.creator_id === creator.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)) })
})

router.post('/payouts/request', (req, res) => {
  const creator = myCreator(req)
  if (!creator) return res.status(400).json({ error: 'Creator profile required.' })
  if (!creator.onboarding_complete) return res.status(400).json({ error: 'Complete payment onboarding before requesting a payout.' })
  const amount = Number(req.body?.amount_inr)
  if (!amount || amount < 100) return res.status(400).json({ error: 'Minimum payout is ₹100.' })
  const payout = insert('payouts', {
    id: uid('po'), creator_id: creator.id, amount_inr: amount,
    status: 'pending', method: creator.payout_details?.method === 'upi' ? 'UPI' : `Bank •••• ${creator.payout_details?.account || ''}`,
    created_at: now(), processed_at: null,
  })
  notify(req.user.id, 'payout', 'Payout requested', `₹${amount} payout is queued for review.`, '/studio?tab=monetization')
  res.status(201).json({ payout })
})

export default router
