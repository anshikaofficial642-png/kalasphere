import { all, creatorForUser, find, where } from '../db/repository.js'

export function isActive(record) {
  return Boolean(
    record &&
    record.status === 'active' &&
    record.current_period_end &&
    new Date(record.current_period_end).getTime() > Date.now()
  )
}

export function hasAllAccess(user) {
  if (!user) return false
  if (user.role === 'admin') return true
  return where('platform_memberships', (m) => m.user_id === user.id && isActive(m)).length > 0
}

export function hasCreatorSubscription(user, creatorId) {
  if (!user || !creatorId) return false
  const ownCreator = creatorForUser(user.id)
  if (user.role === 'admin' || user.id === creatorId || (ownCreator && ownCreator.id === creatorId)) return true
  return where('subscriptions', (s) =>
    s.user_id === user.id && s.creator_id === creatorId && isActive(s)
  ).length > 0
}

export function allAccessEligible(creatorId) {
  const creator = find('creators', creatorId)
  return Boolean(creator && creator.approved && creator.all_access_eligible !== false)
}

export function canAccessArtwork(user, artwork) {
  if (!artwork) return false
  if (artwork.access === 'free') return true
  if (!user) return false
  const ownCreator = creatorForUser(user.id)
  if (user.role === 'admin' || user.id === artwork.creator_id || (ownCreator && ownCreator.id === artwork.creator_id)) return true
  if (hasCreatorSubscription(user, artwork.creator_id)) return true
  return hasAllAccess(user) && allAccessEligible(artwork.creator_id)
}

const PREMIUM_METADATA_KEYS = ['chapters', 'steps', 'lyrics', 'materials', 'text', 'fullText', 'gallery', 'sourceUrl', 'downloadUrl']

/**
 * Serializes an artwork for API output.
 * SECURITY: premium poem bodies, chapter content, steps, lyrics and media URLs are
 * NEVER included in responses to users without an active entitlement.
 */
export function serializeArtwork(artwork, user = null, db = null) {
  const likes = (db?.likes || all('likes'))
  const bookmarks = (db?.bookmarks || all('bookmarks'))
  const allowed = canAccessArtwork(user, artwork)
  const locked = artwork.access === 'premium' && !allowed
  const meta = { ...(artwork.metadata || {}) }
  if (locked) for (const key of PREMIUM_METADATA_KEYS) delete meta[key]

  const rawPreview = String(artwork.preview || (locked ? 'Subscribe to unlock this creation.' : ''))
  const preview = locked && artwork.category_id === 'poetry'
    ? rawPreview.slice(0, 260)
    : locked ? rawPreview.slice(0, 180) : rawPreview

  const result = {
    id: artwork.id,
    creator_id: artwork.creator_id,
    creator_name: artwork.creator_name,
    category_id: artwork.category_id,
    title: artwork.title,
    description: artwork.description,
    type: artwork.type,
    access: artwork.access,
    language: artwork.language,
    tags: artwork.tags || [],
    cover_image: artwork.cover_image,
    preview,
    metadata: meta,
    views: artwork.views || 0,
    likes_count: artwork.likes_count || 0,
    comments_count: artwork.comments_count || 0,
    featured: Boolean(artwork.featured),
    editor_pick: Boolean(artwork.editor_pick),
    status: artwork.status || 'published',
    moderation_status: artwork.moderation_status || 'approved',
    created_at: artwork.created_at,
    updated_at: artwork.updated_at,
    published_at: artwork.published_at || artwork.created_at,
    locked,
    has_access: allowed,
    allow_download: Boolean(artwork.allow_download && allowed),
  }
  if (!locked) {
    result.poem = artwork.poem ?? null
    result.content = artwork.content ?? null
    result.media_url = artwork.media_url ?? null
  }
  if (user) {
    result.liked = likes.some((l) => l.user_id === user.id && l.artwork_id === artwork.id)
    result.bookmarked = bookmarks.some((b) => b.user_id === user.id && b.artwork_id === artwork.id)
  }
  return result
}

export function serializeArtworks(artworks, user = null) {
  const db = { likes: all('likes'), bookmarks: all('bookmarks') }
  return artworks.map((a) => serializeArtwork(a, user, db))
}

export function entitlementSummary(user) {
  if (!user) return { allAccess: false, creatorIds: [], activeSubscriptions: [] }
  const activeSubs = where('subscriptions', (s) => s.user_id === user.id && isActive(s))
  return {
    allAccess: hasAllAccess(user),
    creatorIds: activeSubs.map((s) => s.creator_id),
    activeSubscriptions: activeSubs,
    eligibleCreatorIds: all('creators')
      .filter((c) => c.approved && c.all_access_eligible !== false)
      .map((c) => c.id),
  }
}
