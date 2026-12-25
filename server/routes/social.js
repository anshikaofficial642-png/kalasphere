import { Router } from 'express'
import * as repo from '../db/repository.js'
import { serializeArtworks } from '../lib/access.js'
import { requireAuth } from '../lib/auth.js'
import { AppError, asyncHandler } from '../middleware/errors.js'

const router = Router()
const { all, find, first, insert, where, update, remove, uid, now, notify } = repo

function artworkOr404(id) {
  const a = find('artworks', id)
  if (!repo.isPublishedArtwork(a)) throw new AppError(404, 'Artwork not found.', 'NOT_FOUND')
  return a
}

function creatorUserId(artwork) {
  return find('creators', artwork.creator_id)?.user_id || artwork.creator_id
}

router.post('/artworks/:id/like', requireAuth, asyncHandler(async (req, res) => {
  const artwork = artworkOr404(req.params.id)
  const existing = first('likes', (l) => l.user_id === req.user.id && l.artwork_id === artwork.id)
  let liked = true
  if (existing) {
    remove('likes', existing.id)
    liked = false
  } else {
    insert('likes', { user_id: req.user.id, artwork_id: artwork.id, created_at: now() })
    notify(creatorUserId(artwork), 'social', 'New like', `${req.user.full_name} liked “${artwork.title}”.`, `/art/${artwork.id}`)
  }
  const likesCount = where('likes', (l) => l.artwork_id === artwork.id).length
  update('artworks', artwork.id, { likes_count: likesCount })
  res.json({ liked, likes_count: likesCount })
}))

router.delete('/artworks/:id/like', requireAuth, asyncHandler(async (req, res) => {
  const artwork = artworkOr404(req.params.id)
  remove('likes', (l) => l.user_id === req.user.id && l.artwork_id === artwork.id)
  const likesCount = where('likes', (l) => l.artwork_id === artwork.id).length
  update('artworks', artwork.id, { likes_count: likesCount })
  res.json({ liked: false, likes_count: likesCount })
}))

router.get('/artworks/:id/comments', asyncHandler(async (req, res) => {
  artworkOr404(req.params.id)
  const comments = where('comments', (c) => c.artwork_id === req.params.id && c.status !== 'hidden')
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .map((c) => ({
      ...c,
      author_name: find('profiles', c.user_id)?.full_name || 'Art lover',
      author_avatar: find('profiles', c.user_id)?.avatar || '/art/av-1.svg',
      author_role: find('profiles', c.user_id)?.role || 'user',
    }))
  res.json({ data: comments })
}))

router.post('/artworks/:id/comments', requireAuth, asyncHandler(async (req, res) => {
  const artwork = artworkOr404(req.params.id)
  const body = String(req.body?.body || '').trim()
  if (!body || body.length > 1200) throw new AppError(400, 'Comment must be between 1 and 1200 characters.', 'BAD_REQUEST')
  const comment = insert('comments', {
    id: uid('cm'),
    artwork_id: artwork.id,
    user_id: req.user.id,
    parent_id: req.body?.parent_id || null,
    body,
    status: 'visible',
    created_at: now(),
  })
  update('artworks', artwork.id, { comments_count: where('comments', (c) => c.artwork_id === artwork.id).length })
  notify(creatorUserId(artwork), 'social', 'New comment', `${req.user.full_name} commented on “${artwork.title}”.`, `/art/${artwork.id}`)
  res.status(201).json({
    data: {
      ...comment,
      author_name: req.user.full_name,
      author_avatar: req.user.avatar,
      author_role: req.user.role,
    },
  })
}))

router.patch('/comments/:id', requireAuth, asyncHandler(async (req, res) => {
  const comment = find('comments', req.params.id)
  if (!comment) throw new AppError(404, 'Comment not found.', 'NOT_FOUND')
  if (comment.user_id !== req.user.id && req.user.role !== 'admin') throw new AppError(403, 'Not allowed.', 'FORBIDDEN')
  const body = String(req.body?.body || '').trim()
  if (!body || body.length > 1200) throw new AppError(400, 'Invalid comment.', 'BAD_REQUEST')
  res.json({ data: update('comments', comment.id, { body }) })
}))

router.delete('/comments/:id', requireAuth, asyncHandler(async (req, res) => {
  const comment = find('comments', req.params.id)
  if (!comment) throw new AppError(404, 'Comment not found.', 'NOT_FOUND')
  if (comment.user_id !== req.user.id && req.user.role !== 'admin') throw new AppError(403, 'Not allowed.', 'FORBIDDEN')
  remove('comments', comment.id)
  update('artworks', comment.artwork_id, { comments_count: where('comments', (c) => c.artwork_id === comment.artwork_id).length })
  res.json({ ok: true })
}))

router.post('/creators/:id/follow', requireAuth, asyncHandler(async (req, res) => {
  const creator = find('creators', req.params.id)
  if (!creator || !creator.approved) throw new AppError(404, 'Creator not found.', 'NOT_FOUND')
  const existing = first('follows', (f) => f.follower_id === req.user.id && f.creator_id === creator.id)
  let followed = true
  if (existing) {
    remove('follows', existing.id)
    followed = false
  } else {
    insert('follows', { follower_id: req.user.id, creator_id: creator.id, created_at: now() })
    notify(creator.user_id, 'social', 'New follower', `${req.user.full_name} started following you.`, `/creator/${creator.id}`)
  }
  const followersCount = where('follows', (f) => f.creator_id === creator.id).length
  update('creators', creator.id, { followers_count: followersCount })
  res.json({ followed, followers_count: followersCount })
}))

router.delete('/creators/:id/follow', requireAuth, asyncHandler(async (req, res) => {
  remove('follows', (f) => f.follower_id === req.user.id && f.creator_id === req.params.id)
  const followersCount = where('follows', (f) => f.creator_id === req.params.id).length
  update('creators', req.params.id, { followers_count: followersCount })
  res.json({ followed: false, followers_count: followersCount })
}))

router.post('/artworks/:id/bookmark', requireAuth, asyncHandler(async (req, res) => {
  const artwork = artworkOr404(req.params.id)
  const existing = first('bookmarks', (b) => b.user_id === req.user.id && b.artwork_id === artwork.id)
  let bookmarked = true
  if (existing) {
    remove('bookmarks', existing.id)
    bookmarked = false
  } else {
    insert('bookmarks', { user_id: req.user.id, artwork_id: artwork.id, created_at: now() })
  }
  res.json({ bookmarked })
}))

router.delete('/artworks/:id/bookmark', requireAuth, asyncHandler(async (req, res) => {
  remove('bookmarks', (b) => b.user_id === req.user.id && b.artwork_id === req.params.id)
  res.json({ bookmarked: false })
}))

router.put('/artworks/:id/progress', requireAuth, asyncHandler(async (req, res) => {
  const artwork = artworkOr404(req.params.id)
  const progress = Math.max(0, Math.min(100, Number(req.body?.progress) || 0))
  const lastPosition = Number(req.body?.last_position) || 0
  const existing = first('reading_history', (h) => h.user_id === req.user.id && h.artwork_id === artwork.id)
  if (existing) {
    update('reading_history', existing.id, { progress, last_position: lastPosition, updated_at: now() })
  } else {
    insert('reading_history', { user_id: req.user.id, artwork_id: artwork.id, progress, last_position: lastPosition, updated_at: now() })
  }
  res.json({ ok: true, progress })
}))

router.get('/me/library', requireAuth, asyncHandler(async (req, res) => {
  const bookmarks = where('bookmarks', (b) => b.user_id === req.user.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const likes = where('likes', (l) => l.user_id === req.user.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const history = where('reading_history', (h) => h.user_id === req.user.id).sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
  const playlists = where('playlists', (p) => p.user_id === req.user.id)
  const byId = (id) => find('artworks', id)
  const wrap = (items) => serializeArtworks(items.map(byId).filter(repo.isPublishedArtwork), req.user)
  res.json({
    bookmarks: wrap(bookmarks.map((b) => b.artwork_id)),
    liked: wrap(likes.map((l) => l.artwork_id)),
    history: history.map((h) => ({ ...h, artwork: serializeArtworks([byId(h.artwork_id)].filter(repo.isPublishedArtwork), req.user)[0] || null })),
    playlists: playlists.map((p) => ({
      ...p,
      artworks: serializeArtworks((p.artwork_ids || []).map(byId).filter(repo.isPublishedArtwork), req.user),
    })),
  })
}))

router.get('/playlists', requireAuth, asyncHandler(async (req, res) => {
  res.json({ data: where('playlists', (p) => p.user_id === req.user.id) })
}))

router.post('/playlists', requireAuth, asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  if (!name) throw new AppError(400, 'Playlist name is required.', 'BAD_REQUEST')
  const playlist = insert('playlists', {
    id: uid('pl'),
    user_id: req.user.id,
    name,
    description: String(req.body?.description || ''),
    artwork_ids: Array.isArray(req.body?.artwork_ids) ? req.body.artwork_ids : [],
    created_at: now(),
  })
  res.status(201).json({ data: playlist })
}))

router.patch('/playlists/:id', requireAuth, asyncHandler(async (req, res) => {
  const playlist = find('playlists', req.params.id)
  if (!playlist || playlist.user_id !== req.user.id) throw new AppError(404, 'Playlist not found.', 'NOT_FOUND')
  const patch = {}
  if (req.body?.name) patch.name = String(req.body.name).trim()
  if (req.body?.description !== undefined) patch.description = String(req.body.description)
  if (Array.isArray(req.body?.artwork_ids)) patch.artwork_ids = req.body.artwork_ids
  res.json({ data: update('playlists', playlist.id, patch) })
}))

router.delete('/playlists/:id', requireAuth, asyncHandler(async (req, res) => {
  const playlist = find('playlists', req.params.id)
  if (!playlist || playlist.user_id !== req.user.id) throw new AppError(404, 'Playlist not found.', 'NOT_FOUND')
  remove('playlists', playlist.id)
  res.json({ ok: true })
}))

router.post('/reports', requireAuth, asyncHandler(async (req, res) => {
  const { artworkId, commentId, reason, details } = req.body || {}
  if (!reason) throw new AppError(400, 'Please choose a reason.', 'BAD_REQUEST')
  const report = insert('reports', {
    id: uid('rp'),
    artwork_id: artworkId || null,
    comment_id: commentId || null,
    reporter_id: req.user.id,
    reason: String(reason),
    details: String(details || ''),
    status: 'open',
    resolution: '',
    created_at: now(),
  })
  res.status(201).json({ data: report })
}))

export default router
