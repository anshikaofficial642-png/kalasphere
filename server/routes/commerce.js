import crypto from 'node:crypto'
import { Router } from 'express'
import { config } from '../config.js'
import * as repo from '../db/repository.js'
import { entitlementSummary } from '../lib/access.js'
import { requireAuth } from '../lib/auth.js'
import { cancelAutoRenew, createOrder, listPlans, verifyPayment } from '../lib/payments.js'
import { AppError, asyncHandler } from '../middleware/errors.js'

const router = Router()
const { all, where, find } = repo

router.get('/membership/plans', asyncHandler(async (_req, res) => {
  res.json({ data: listPlans(), demoMode: config.demoMode })
}))

router.get('/me/entitlements', requireAuth, asyncHandler(async (req, res) => {
  res.json({ data: entitlementSummary(req.user) })
}))

router.post('/payments/create-order', requireAuth, asyncHandler(async (req, res) => {
  const { purpose, creatorId, plan, idempotencyKey } = req.body || {}
  const result = createOrder({ user: req.user, purpose, creatorId, plan, idempotencyKey })
  res.status(result.reused ? 200 : 201).json(result)
}))

router.post('/payments/verify', requireAuth, asyncHandler(async (req, res) => {
  const { paymentId, outcome, razorpay_payment_id, razorpay_signature } = req.body || {}
  if (!paymentId) throw new AppError(400, 'paymentId is required.', 'BAD_REQUEST')
  const result = verifyPayment({
    user: req.user,
    paymentId,
    outcome,
    paymentIdFromProvider: razorpay_payment_id,
    signature: razorpay_signature,
  })
  res.json({ ...result, entitlements: entitlementSummary(find('profiles', req.user.id)) })
}))

router.post('/payments/razorpay/webhook', asyncHandler(async (req, res) => {
  const secret = config.razorpay.webhookSecret
  if (!secret) throw new AppError(403, 'Webhook is not configured.', 'FORBIDDEN')
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body || {})
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex')
  const received = String(req.headers['x-razorpay-signature'] || '')
  const a = Buffer.from(expected)
  const b = Buffer.from(received)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new AppError(400, 'Invalid webhook signature.', 'INVALID_SIGNATURE')
  }
  let event
  try { event = JSON.parse(raw) } catch { throw new AppError(400, 'Invalid payload.', 'BAD_REQUEST') }
  const entity = event?.payload?.payment?.entity
  if (event.event === 'payment.captured' && entity) {
    const payment = repo.first('payments', (p) => p.provider_order_id === entity.order_id)
    if (payment && payment.status !== 'paid') {
      const owner = find('profiles', payment.user_id)
      if (owner) verifyPayment({ user: owner, paymentId: payment.id, paymentIdFromProvider: entity.id })
    }
  }
  res.json({ received: true })
}))

router.get('/me/payments', requireAuth, asyncHandler(async (req, res) => {
  const payments = where('payments', (p) => p.user_id === req.user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((p) => ({
      ...p,
      creator_name: p.creator_id ? repo.find('creators', p.creator_id)?.stage_name || 'Creator' : 'KALASPHERE',
      receipt_id: `KS-${String(p.id).slice(-8).toUpperCase()}`,
    }))
  res.json({ data: payments })
}))

router.get('/me/subscriptions', requireAuth, asyncHandler(async (req, res) => {
  const subscriptions = where('subscriptions', (s) => s.user_id === req.user.id)
    .map((s) => ({ ...s, creator_name: repo.find('creators', s.creator_id)?.stage_name || 'Creator', creator: repo.find('creators', s.creator_id) }))
  const memberships = where('platform_memberships', (m) => m.user_id === req.user.id)
  res.json({ data: { subscriptions, memberships, entitlements: entitlementSummary(req.user) } })
}))

router.patch('/subscriptions/:id/cancel-renew', requireAuth, asyncHandler(async (req, res) => {
  res.json({ data: cancelAutoRenew({ user: req.user, kind: 'creator', id: req.params.id }) })
}))

router.patch('/memberships/:id/cancel-renew', requireAuth, asyncHandler(async (req, res) => {
  res.json({ data: cancelAutoRenew({ user: req.user, kind: 'membership', id: req.params.id }) })
}))

router.get('/admin/revenue-snapshot', requireAuth, asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') throw new AppError(403, 'Admin only.', 'FORBIDDEN')
  res.json({ data: all('payments') })
}))

export default router
