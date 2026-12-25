import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api/client'

/**
 * Data helpers for the category, artwork and creator experiences.
 * They talk to the active `/api` server (server/index.js) through the shared
 * `api` client and normalize responses into a predictable shape.
 */

export function useAsync(fetcher, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [nonce, setNonce] = useState(0)
  const reload = useCallback(() => setNonce((n) => n + 1), [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    Promise.resolve()
      .then(fetcher)
      .then((res) => { if (active) setData(res) })
      .catch((err) => { if (active) setError(err) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce])

  return { data, loading, error, reload, setData }
}

const list = (value, ...keys) => {
  if (Array.isArray(value)) return value
  for (const key of keys) if (Array.isArray(value?.[key])) return value[key]
  return []
}

export async function getCategoryBundle(id) {
  const [catRes, creatorRes, worksRes] = await Promise.all([
    api.get('/categories'),
    api.get(`/creators?category=${encodeURIComponent(id)}`),
    api.get(`/artworks?category=${encodeURIComponent(id)}&limit=100`),
  ])
  const category = list(catRes, 'data').find((c) => c.id === id)
  if (!category) throw new Error('This category could not be found.')
  const creators = list(creatorRes, 'data')
  const artworks = list(worksRes, 'data')
  const free = artworks.filter((a) => a.access === 'free')
  const premium = artworks.filter((a) => a.access === 'premium')
  const trending = [...artworks].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 12)
  const languages = [...new Set(artworks.map((a) => a.language).filter(Boolean))].sort()
  return { category, creators, free, premium, trending, artworks, languages }
}

export async function getArtworkBundle(id) {
  const [detail, commentsRes] = await Promise.all([
    api.get(`/artworks/${id}`),
    api.get(`/artworks/${id}/comments`).catch(() => ({ data: [] })),
  ])
  const artwork = detail?.data || detail?.artwork
  if (!artwork) throw new Error('Artwork not found.')
  const creator = detail?.creator ? { ...detail.creator } : null
  if (creator) creator.following = creator.following ?? creator.followed ?? false
  return {
    artwork,
    creator,
    comments: list(commentsRes, 'data'),
    related: list(detail?.related, 'data'),
    entitlements: detail?.entitlements || {},
  }
}

export async function getCreatorBundle(id) {
  const res = await api.get(`/creators/${id}`)
  const creator = res?.data || res?.creator
  if (!creator) throw new Error('Creator not found.')
  creator.following = creator.following ?? creator.followed ?? false
  return {
    creator,
    artworks: list(res?.artworks, 'data'),
    entitlements: res?.entitlements || {},
  }
}

export async function getSubscriptionBundle() {
  const res = await api.get('/me/subscriptions')
  return res?.data || res || {}
}

export async function getWordMeaning(word, _poemText, artworkId) {
  // The server derives context from artworkId itself and strips locked poem text.
  const res = await api.post('/poetry/word-meaning', { word, artworkId })
  return res?.data || res
}

export async function translateText(text, targetLanguage, artworkId, unlocked = true) {
  const res = await api.post('/poetry/translate', {
    text: unlocked ? text : '',
    artworkId,
    targetLanguage,
  })
  return res?.data || res
}

export async function saveProgress(artworkId, progress, lastPosition = 0) {
  return api.put(`/artworks/${artworkId}/progress`, { progress, last_position: lastPosition })
}

export async function getRecitation(artworkId) {
  const res = await api.get(`/poetry/recitation/${artworkId}`)
  return res?.data?.url || null
}

export async function getArtworkMedia(artwork) {
  if (!artwork || artwork.locked) return null
  if (artwork.media_url) return artwork.media_url
  // Alternate deployments expose a dedicated media endpoint.
  try {
    const res = await api.get(`/artworks/${artwork.id}/media`)
    return res?.media?.url || res?.data?.url || null
  } catch {
    return null
  }
}

export async function postComment(artworkId, body) {
  const res = await api.post(`/artworks/${artworkId}/comments`, body)
  return res?.data || res
}

export async function removeComment(commentId) {
  return api.delete(`/comments/${commentId}`)
}

export async function cancelSubscription(subscriptionId, creatorId) {
  if (subscriptionId) {
    try {
      return await api.patch(`/subscriptions/${subscriptionId}/cancel-renew`)
    } catch (err) {
      if (err.status !== 404) throw err
    }
  }
  return api.delete(`/subscriptions/${creatorId}`)
}
