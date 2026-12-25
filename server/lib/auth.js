import crypto from 'node:crypto'
import { config } from '../config.js'
import { find, isSupabase } from '../db/repository.js'
import { getSupabase } from '../db/supabase.js'
import { asyncHandler } from '../middleware/errors.js'

function base64url(input) {
  return Buffer.from(input).toString('base64url')
}

export function signToken(payload) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = base64url(JSON.stringify({ ...payload, iat: Date.now(), exp: Date.now() + 1000 * 60 * 60 * 24 * 30 }))
  const sig = crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${body}`).digest('base64url')
  return `${header}.${body}.${sig}`
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, body, sig] = parts
  const expected = crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${body}`).digest('base64url')
  try {
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    if (payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(String(password), salt, 32).toString('hex')}`
}

export function checkPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false
  const [salt, hash] = String(stored).split(':')
  const computed = crypto.scryptSync(String(password), salt, 32).toString('hex')
  const a = Buffer.from(hash, 'hex')
  const b = Buffer.from(computed, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export function tokenFromRequest(req) {
  const header = req.headers.authorization || ''
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null
}

export async function getAuthUser(req) {
  const token = tokenFromRequest(req)
  if (!token) return null
  // Supabase-issued JWTs are three dot-separated parts but signed by Supabase; verify via Auth API.
  const looksLikeSupabase = isSupabase && token.split('.').length === 3 && token.startsWith('eyJ')
  if (looksLikeSupabase) {
    try {
      const sb = getSupabase()
      const { data, error } = await sb.auth.getUser(token)
      if (error || !data?.user) return null
      return find('profiles', data.user.id)
    } catch {
      return null
    }
  }
  const payload = verifyToken(token)
  if (!payload) return null
  return find('profiles', payload.sub)
}

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  req.user = await getAuthUser(req)
  next()
})

export const requireAuth = asyncHandler(async (req, res, next) => {
  const user = await getAuthUser(req)
  if (!user) return res.status(401).json({ error: 'Sign in to continue.', code: 'UNAUTHENTICATED' })
  req.user = user
  next()
})

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Sign in to continue.', code: 'UNAUTHENTICATED' })
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission for this action.', code: 'FORBIDDEN' })
    }
    next()
  }
}
