import { Router } from 'express'
import { collection, findById } from '../db/store.js'
import { requireAuth } from '../lib/auth.js'
import { entitlementSummary, serializeArtwork } from '../lib/access.js'

const router = Router()
router.use(requireAuth)

router.get('/dashboard', (req, res) => {
  const s = global.__kalasphereStore
  const ser = (a) => serializeArtwork(a, req.user, s)
  const uid = req.user.id
  const likes = collection('likes').filter((l) => l.user_id === uid).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const bookmarks = collection('bookmarks').filter((b) => b.user_id === uid).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const history = collection('reading_history').filter((h) => h.user_id === uid).sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
  const follows = collection('follows').filter((f) => f.follower_id === uid).map((f) => ({ ...findById('creators', f.creator_id), following: true })).filter(Boolean)
  const subscriptions = collection('subscriptions').filter((x) => x.user_id === uid).map((x) => ({ ...x, creator: findById('creators', x.creator_id) }))
  const memberships = collection('platform_memberships').filter((m) => m.user_id === uid)
  const payments = collection('payments').filter((p) => p.user_id === uid).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const notifications = collection('notifications').filter((n) => n.user_id === uid).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 20)

  const followedIds = follows.map((c) => c.id)
  const subsIds = subscriptions.filter((x) => x.status === 'active').map((x) => x.creator_id)
  const preferredCats = [...new Set(likes.concat(bookmarks).map((x) => findById('artworks', x.artwork_id)?.category_id).filter(Boolean))]
  const recommended = collection('artworks')
    .filter((a) => a.published)
    .sort((a, b) => {
      const score = (x) => (followedIds.includes(x.creator_id) ? 500 : 0) + (preferredCats.includes(x.category_id) ? 200 : 0) + x.likes_count
      return score(b) - score(a)
    })
    .slice(0, 10)
    .map(ser)

  res.json({
    recommended,
    recentlyViewed: history.map((h) => ({ ...ser(findById('artworks', h.artwork_id)), progress: h.progress, updated_at: h.updated_at })).filter((a) => a.id),
    followedCreators: follows,
    subscriptions,
    memberships,
    liked: likes.map((l) => ser(findById('artworks', l.artwork_id))).filter((a) => a.id),
    saved: bookmarks.map((b) => ser(findById('artworks', b.artwork_id))).filter((a) => a.id),
    history: history.map((h) => ({ ...h, artwork: ser(findById('artworks', h.artwork_id)) })).filter((h) => h.artwork?.id),
    notifications,
    payments,
    entitlements: entitlementSummary(req.user),
    stats: {
      saved: bookmarks.length,
      liked: likes.length,
      following: follows.length,
      activeSubscriptions: subscriptions.filter((x) => x.status === 'active').length,
      allAccess: entitlementSummary(req.user).allAccess,
      unreadNotifications: notifications.filter((n) => !n.read).length,
    },
  })
})

export default router
