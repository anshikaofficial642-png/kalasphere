import { Router } from 'express'
import { config } from '../config.js'
import * as repo from '../db/repository.js'
import { getSupabase } from '../db/supabase.js'
import { entitlementSummary } from '../lib/access.js'
import { checkPassword, hashPassword, requireAuth, signToken } from '../lib/auth.js'
import { AppError, asyncHandler } from '../middleware/errors.js'

const router = Router()
const { all, first, find, insert, update, uid, now } = repo

function publicProfile(user) {
  if (!user) return null
  const { password_hash, ...safe } = user
  return safe
}

function sessionFor(user) {
  const creator = repo.creatorForUser(user.id)
  return {
    token: signToken({ sub: user.id, role: user.role }),
    user: publicProfile(user),
    creator: creator || null,
    entitlements: entitlementSummary(user),
    demoMode: config.demoMode,
  }
}

router.post('/signup', asyncHandler(async (req, res) => {
  const { email, password, fullName, role = 'user', stageName, bio, location, categories } = req.body || {}
  if (!email || !password || !fullName) {
    throw new AppError(400, 'Name, email and password are required.', 'BAD_REQUEST')
  }
  if (String(password).length < 6) throw new AppError(400, 'Password must be at least 6 characters.', 'WEAK_PASSWORD')
  const cleanEmail = String(email).trim().toLowerCase()
  if (first('profiles', (p) => String(p.email).toLowerCase() === cleanEmail)) {
    throw new AppError(409, 'An account with this email already exists.', 'EMAIL_EXISTS')
  }
  if (!['user', 'creator'].includes(role)) throw new AppError(400, 'Invalid account type.', 'BAD_REQUEST')

  let userId = uid('usr')
  let passwordHash = hashPassword(password)
  if (!config.demoMode) {
    const sb = getSupabase()
    const { data, error } = await sb.auth.admin.createUser({
      email: cleanEmail, password, email_confirm: true,
      user_metadata: { full_name: fullName, role },
    })
    if (error) throw new AppError(400, error.message, 'AUTH_ERROR')
    userId = data.user.id
    passwordHash = null
  }

  const profileData = {
    id: userId,
    email: cleanEmail,
    password_hash: passwordHash,
    full_name: String(fullName).trim(),
    role,
    location: location || '',
    bio: bio || '',
    avatar: '/art/av-1.svg',
    status: 'active',
    created_at: now(),
  }
  const profile = (!config.demoMode && find('profiles', userId))
    ? update('profiles', userId, profileData)
    : insert('profiles', profileData)

  let creator = null
  if (role === 'creator') {
    creator = insert('creators', {
      id: uid('cr'),
      user_id: userId,
      stage_name: String(stageName || fullName).trim(),
      bio: bio || '',
      categories: Array.isArray(categories) && categories.length ? categories : ['poetry'],
      cover_image: '/art/cover-1.svg',
      avatar: '/art/av-1.svg',
      social_links: {},
      portfolio: '',
      subscription_price: 49,
      approved: false,
      onboarding_complete: false,
      all_access_eligible: true,
      payout_details: null,
      followers_count: 0,
      subscribers_count: 0,
      monthly_views: 0,
      total_views: 0,
      created_at: now(),
    })
    repo.notify(userId, 'creator', 'Application received',
      'Your creator application is under review. Our team usually approves within a few hours.', '/studio')
  }
  res.status(201).json(sessionFor(profile))
}))

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body || {}
  const cleanEmail = String(email || '').trim().toLowerCase()
  const profile = first('profiles', (p) => String(p.email).toLowerCase() === cleanEmail)
  if (!profile) throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS')

  if (!config.demoMode) {
    const sb = getSupabase()
    const { data, error } = await sb.auth.signInWithPassword({ email: cleanEmail, password })
    if (error) throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS')
    return res.json({ ...sessionFor(profile), token: data.session.access_token })
  }
  if (!checkPassword(password, profile.password_hash)) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS')
  }
  res.json(sessionFor(profile))
}))

router.post('/demo-login', asyncHandler(async (req, res) => {
  if (!config.demoMode) throw new AppError(403, 'Demo login is unavailable in production mode.', 'FORBIDDEN')
  const role = req.body?.role || 'user'
  const emails = {
    user: 'user@kalasphere.app',
    creator: 'ananya@kalasphere.app',
    admin: 'admin@kalasphere.app',
  }
  const profile = first('profiles', (p) => p.email === emails[role])
  if (!profile) throw new AppError(404, 'Demo account not found.', 'NOT_FOUND')
  res.json(sessionFor(profile))
}))

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const creator = repo.creatorForUser(req.user.id)
  res.json({
    user: publicProfile(req.user),
    creator,
    entitlements: entitlementSummary(req.user),
    demoMode: config.demoMode,
  })
}))

router.patch('/profile', requireAuth, asyncHandler(async (req, res) => {
  const allowed = ['full_name', 'mobile', 'location', 'bio', 'avatar']
  const patch = {}
  for (const key of allowed) if (req.body?.[key] !== undefined) patch[key] = req.body[key]
  const user = update('profiles', req.user.id, patch)
  res.json({ user: publicProfile(user) })
}))

router.get('/creators-directory', asyncHandler(async (_req, res) => {
  res.json({ data: all('creators').filter((c) => c.approved).map((c) => ({ id: c.id, stage_name: c.stage_name })) })
}))

export default router
