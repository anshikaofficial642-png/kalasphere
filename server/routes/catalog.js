import { Router } from 'express'
import * as repo from '../db/repository.js'
import { allAccessEligible, entitlementSummary, hasAllAccess, hasCreatorSubscription, serializeArtwork, serializeArtworks } from '../lib/access.js'
import { resolveMediaUrl } from '../lib/storage.js'
import { AppError, asyncHandler } from '../middleware/errors.js'

const router = Router()
const { all, find, first, where, update } = repo

function publishedArtworks() {
  return where('artworks', repo.isPublishedArtwork)
}

function sorted(list, sort) {
  const arr = [...list]
  if (sort === 'newest') return arr.sort((a, b) => new Date(b.published_at || b.created_at) - new Date(a.published_at || a.created_at))
  if (sort === 'liked') return arr.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0))
  if (sort === 'views') return arr.sort((a, b) => (b.views || 0) - (a.views || 0))
  return arr.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.views || 0) - (a.views || 0))
}

function decorateCreator(creator, user) {
  if (!creator) return null
  return {
    ...creator,
    payout_details: user && (user.id === creator.user_id || user.role === 'admin') ? creator.payout_details : undefined,
    followed: Boolean(user && first('follows', (f) => f.follower_id === user.id && f.creator_id === creator.id)),
    subscribed: hasCreatorSubscription(user, creator.id),
    included_in_all_access: allAccessEligible(creator.id),
    artworks_count: where('artworks', (a) => a.creator_id === creator.id && repo.isPublishedArtwork(a)).length,
  }
}

router.get('/categories', asyncHandler(async (_req, res) => {
  const categories = [...all('categories')].sort((a, b) => a.sort_order - b.sort_order)
  res.json({
    data: categories.map((c) => ({
      ...c,
      artwork_count: publishedArtworks().filter((a) => a.category_id === c.id).length,
    })),
  })
}))

router.get('/artworks/trending', asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 12, 50)
  const list = sorted(publishedArtworks(), 'views').slice(0, limit)
  res.json({ data: serializeArtworks(list, req.user) })
}))

router.get('/artworks/featured', asyncHandler(async (req, res) => {
  const list = publishedArtworks().filter((a) => a.featured || a.editor_pick).slice(0, 16)
  res.json({ data: serializeArtworks(list, req.user) })
}))

router.get('/artworks', asyncHandler(async (req, res) => {
  const { category, q, language, access, creator, tag, sort = 'trending', page = 1, limit = 24 } = req.query
  let list = publishedArtworks()

  if (category && category !== 'all') list = list.filter((a) => a.category_id === category)
  if (creator) list = list.filter((a) => a.creator_id === creator)
  if (language && language !== 'all') list = list.filter((a) => (a.language || '').toLowerCase() === String(language).toLowerCase())
  if (access && access !== 'all') list = list.filter((a) => a.access === access)
  if (tag) list = list.filter((a) => (a.tags || []).includes(tag))
  if (q) {
    const needle = String(q).trim().toLowerCase()
    const matchingCreatorIds = all('creators').filter((c) => String(c.stage_name || '').toLowerCase().includes(needle)).map((c) => c.id)
    list = list.filter((a) =>
      String(a.title || '').toLowerCase().includes(needle) ||
      String(a.description || '').toLowerCase().includes(needle) ||
      String(a.language || '').toLowerCase().includes(needle) ||
      (a.tags || []).some((t) => String(t).toLowerCase().includes(needle)) ||
      matchingCreatorIds.includes(a.creator_id)
    )
  }
  list = sorted(list, sort)
  const pageNum = Math.max(1, Number(page) || 1)
  const pageSize = Math.min(Math.max(1, Number(limit) || 24), 100)
  const start = (pageNum - 1) * pageSize
  res.json({
    data: serializeArtworks(list.slice(start, start + pageSize), req.user),
    meta: { total: list.length, page: pageNum, limit: pageSize, pages: Math.ceil(list.length / pageSize) },
  })
}))

router.get('/artworks/:id', asyncHandler(async (req, res) => {
  const artwork = find('artworks', req.params.id)
  if (!artwork || (!repo.isPublishedArtwork(artwork) && artwork.creator_id !== req.user?.id && req.user?.role !== 'admin')) {
    throw new AppError(404, 'Artwork not found.', 'NOT_FOUND')
  }
  const serialized = serializeArtwork(artwork, req.user)
  if (serialized.media_url) {
    serialized.media_url = resolveMediaUrl(serialized.media_url, artwork.access === 'premium')
  }
  const creator = find('creators', artwork.creator_id)
  const related = publishedArtworks()
    .filter((a) => a.id !== artwork.id && (a.category_id === artwork.category_id || a.creator_id === artwork.creator_id))
    .slice(0, 6)
  // Fire-and-forget view increment (demo store persists synchronously)
  try { update('artworks', artwork.id, { views: (artwork.views || 0) + 1 }) } catch { /* non-critical */ }
  res.json({
    data: serialized,
    creator: decorateCreator(creator, req.user),
    related: serializeArtworks(related, req.user),
    entitlements: entitlementSummary(req.user),
  })
}))

router.get('/creators', asyncHandler(async (req, res) => {
  const { q, category, sort = 'followers' } = req.query
  let list = all('creators').filter((c) => c.approved)
  if (q) {
    const needle = String(q).toLowerCase()
    list = list.filter((c) => `${c.stage_name} ${c.bio} ${(c.categories || []).join(' ')}`.toLowerCase().includes(needle))
  }
  if (category && category !== 'all') list = list.filter((c) => (c.categories || []).includes(category))
  list.sort((a, b) => sort === 'newest'
    ? new Date(b.created_at) - new Date(a.created_at)
    : (b.followers_count || 0) - (a.followers_count || 0))
  res.json({ data: list.map((c) => decorateCreator(c, req.user)) })
}))

router.get('/creators/:id', asyncHandler(async (req, res) => {
  const creator = find('creators', req.params.id)
  if (!creator || (!creator.approved && req.user?.role !== 'admin' && req.user?.id !== creator.user_id)) {
    throw new AppError(404, 'Creator not found.', 'NOT_FOUND')
  }
  const works = sorted(
    publishedArtworks().filter((a) => a.creator_id === creator.id),
    req.query.sort || 'newest'
  )
  res.json({
    data: decorateCreator(creator, req.user),
    artworks: serializeArtworks(works, req.user),
    entitlements: entitlementSummary(req.user),
  })
}))

router.get('/search', asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim()
  const works = q ? sorted(publishedArtworks().filter((a) =>
    `${a.title} ${a.description} ${(a.tags || []).join(' ')} ${a.language || ''}`.toLowerCase().includes(q.toLowerCase())
  ), 'views').slice(0, 24) : []
  const creators = q ? all('creators').filter((c) => c.approved &&
    `${c.stage_name} ${c.bio}`.toLowerCase().includes(q.toLowerCase())
  ).slice(0, 12).map((c) => decorateCreator(c, req.user)) : []
  res.json({ query: q, artworks: serializeArtworks(works, req.user), creators })
}))

router.get('/home', asyncHandler(async (req, res) => {
  const works = publishedArtworks()
  const categories = [...all('categories')].sort((a, b) => a.sort_order - b.sort_order)
  const creators = all('creators').filter((c) => c.approved)
  res.json({
    categories,
    hero: serializeArtworks(sorted(works, 'views').slice(0, 6), req.user),
    poetry: serializeArtworks(sorted(works.filter((a) => a.category_id === 'poetry'), 'views').slice(0, 12), req.user),
    trending: serializeArtworks(sorted(works, 'views').slice(0, 12), req.user),
    editorsPicks: serializeArtworks(works.filter((a) => a.editor_pick).slice(0, 8), req.user),
    freeHighlights: serializeArtworks(sorted(works.filter((a) => a.access === 'free'), 'liked').slice(0, 10), req.user),
    creators: creators.slice(0, 8).map((c) => decorateCreator(c, req.user)),
    allAccessActive: hasAllAccess(req.user),
    stats: {
      artworks: works.length,
      creators: creators.length,
      poems: works.filter((a) => a.category_id === 'poetry').length,
    },
  })
}))

export default router
export { decorateCreator, publishedArtworks }
