import { Router } from 'express'
import { find } from '../db/repository.js'
import { canAccessArtwork } from '../lib/access.js'
import { getWordMeaning, translateText } from '../lib/ai.js'
import { resolveMediaUrl } from '../lib/storage.js'
import { AppError, asyncHandler } from '../middleware/errors.js'

const router = Router()

function poemContext(artworkId, user) {
  if (!artworkId) return ''
  const artwork = find('artworks', artworkId)
  if (!artwork || artwork.category_id !== 'poetry') return ''
  // Never pass locked premium poem text to any AI provider or glossary response
  return canAccessArtwork(user, artwork) ? String(artwork.poem || '').slice(0, 600) : ''
}

router.post('/word-meaning', asyncHandler(async (req, res) => {
  const { word, artworkId } = req.body || {}
  if (!word) throw new AppError(400, 'Select a word first.', 'BAD_REQUEST')
  const context = poemContext(artworkId, req.user)
  const data = await getWordMeaning(word, artworkId && !context ? '' : context)
  res.json({ data })
}))

router.post('/translate', asyncHandler(async (req, res) => {
  const { text, artworkId, targetLanguage = 'English' } = req.body || {}
  const allowed = ['English', 'Hindi', 'Urdu', 'Sanskrit']
  if (!allowed.includes(targetLanguage)) throw new AppError(400, 'Unsupported target language.', 'BAD_REQUEST')
  const artwork = artworkId ? find('artworks', artworkId) : null
  if (artwork && artwork.category_id === 'poetry' && !canAccessArtwork(req.user, artwork)) {
    throw new AppError(402, 'Subscribe to translate this premium poem.', 'PAYMENT_REQUIRED')
  }
  const content = text || (artwork ? canAccessArtwork(req.user, artwork) ? artwork.poem : '' : '')
  if (!content) throw new AppError(400, 'Nothing to translate.', 'BAD_REQUEST')
  const data = await translateText(content, targetLanguage)
  res.json({ data })
}))

router.get('/recitation/:artworkId', asyncHandler(async (req, res) => {
  const artwork = find('artworks', req.params.artworkId)
  if (!artwork || artwork.category_id !== 'poetry') throw new AppError(404, 'Recitation not found.', 'NOT_FOUND')
  if (!canAccessArtwork(req.user, artwork)) {
    throw new AppError(402, 'Subscribe to listen to this recitation.', 'PAYMENT_REQUIRED')
  }
  const url = resolveMediaUrl(artwork.media_url, artwork.access === 'premium')
  if (!url) throw new AppError(404, 'No recitation uploaded for this poem.', 'NOT_FOUND')
  res.json({ data: { url, title: artwork.title, duration: artwork.metadata?.duration || null } })
}))

export default router
