import { Router } from 'express'
import { config } from '../config.js'
import { collection, findById, notify, now, remove, update } from '../db/store.js'
import { requireAuth } from '../lib/auth.js'
import { entitlementSummary, hasAllAccess } from '../lib/access.js'
import { createOrder, verifyPayment } from '../lib/payments.js'

const router = Router()
const r = {
  get: (...args) => router.get(args[0], requireAuth, ...args.slice(1)),
  post: (...args) => router.post(args[0], requireAuth, ...args.slice(1)),
  patch: (...args) => router.patch(args[0], requireAuth, ...args.slice(1)),
  delete: (...args) => router.delete(args[0], requireAuth, ...args.slice(1)),
}

r.get('/subscriptions', (req, res) => {
  const subs = collection('subscriptions')
    .filter((s) => s.user_id === req.user.id)
    .map((s) => ({ ...s, creator: findById('creators', s.creator_id) }))
  const memberships = collection('platform_memberships').filter((m) => m.user_id === req.user.id)
  res.json({ subscriptions: subs, memberships, entitlements: entitlementSummary(req.user) })
})

r.delete('/subscriptions/:creatorId', (req, res) => {
  const sub = collection('subscriptions').find((s) => s.user_id === req.user.id && s.creator_id === req.params.creatorId && s.status === 'active')
  if (!sub) return res.status(404).json({ error: 'Active subscription not found.' })
  update('subscriptions', sub.id, { status: 'cancelled', auto_renew: false })
  notify(req.user.id, 'subscription', 'Subscription cancelled', 'Your premium access to this creator ends at the end of the billing period (immediately in demo mode).', '/dashboard?tab=subscriptions')
  res.json({ cancelled: true })
})

r.delete('/membership', (req, res) => {
  const membership = collection('platform_memberships').find((m) => m.user_id === req.user.id && m.status === 'active')
  if (!membership) return res.status(404).json({ error: 'Active All-Access membership not found.' })
  update('platform_memberships', membership.id, { status: 'cancelled', auto_renew: false })
  notify(req.user.id, 'subscription', 'All-Access cancelled', 'Premium All-Access benefits are now inactive.', '/dashboard?tab=membership')
  res.json({ cancelled: true })
})

r.get('/payments/history', (req, res) => {
  const payments = collection('payments')
    .filter((p) => p.user_id === req.user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((p) => ({ ...p, creator_name: p.creator_id ? findById('creators', p.creator_id)?.stage_name : null }))
  res.json({ payments, simulated: !config.razorpay.configured })
})

r.post('/payments/create-order', (req, res) => {
  const { purpose, creatorId, plan } = req.body || {}
  const result = createOrder({ user: req.user, purpose, creatorId, plan })
  if (result.error) return res.status(result.code === 'NOT_FOUND' || result.code === 'BAD_REQUEST' ? 400 : 409).json({ error: result.error, code: result.code })
  res.status(201).json(result)
})

r.post('/payments/verify', (req, res) => {
  const { paymentId, outcome, razorpay_payment_id, razorpay_signature } = req.body || {}
  const result = verifyPayment({
    user: req.user, paymentId, outcome,
    paymentIdFromProvider: razorpay_payment_id,
    signature: razorpay_signature,
  })
  if (result.error) return res.status(result.code === 'ALREADY_ACTIVE' ? 409 : 400).json({ error: result.error, code: result.code })
  res.json({ ...result, entitlements: entitlementSummary(req.user), allAccess: hasAllAccess(req.user) })
})

export default router
