import crypto from 'node:crypto'
import { config } from '../config.js'
import * as repo from '../db/repository.js'
import { AppError } from '../middleware/errors.js'
import { allAccessEligible, hasAllAccess, hasCreatorSubscription, isActive } from './access.js'

const { find, first, where, insert, update, getSettings, notify } = repo

export function listPlans() {
  const s = getSettings()
  return {
    allAccess: {
      monthly: { price: s.allAccessMonthly, period: 'month', label: 'Monthly', savings: null },
      yearly: { price: s.allAccessYearly, period: 'year', label: 'Yearly', savings: Math.round((1 - s.allAccessYearly / (s.allAccessMonthly * 12)) * 100) },
    },
    creatorMin: s.creatorMin,
    creatorMax: s.creatorMax,
    platformFeePercent: s.platformFeePercent,
    currency: 'INR',
  }
}

export function createOrder({ user, purpose, creatorId, plan, idempotencyKey }) {
  if (idempotencyKey) {
    const existing = first('payments', (p) => p.idempotency_key === idempotencyKey)
    if (existing) {
      if (existing.user_id !== user.id) throw new AppError(403, 'Order belongs to another user.', 'FORBIDDEN')
      return {
        payment: existing,
        simulated: existing.provider === 'simulated',
        razorpayKeyId: existing.provider === 'razorpay' ? config.razorpay.keyId : null,
        reused: true,
      }
    }
  }

  let amount = 0
  let targetCreator = null
  const s = getSettings()

  if (purpose === 'all_access') {
    if (hasAllAccess(user)) {
      throw new AppError(409, 'You already have an active KALASPHERE All-Access membership.', 'ALREADY_ACTIVE')
    }
    amount = plan === 'yearly' ? s.allAccessYearly : s.allAccessMonthly
  } else if (purpose === 'creator_subscription') {
    targetCreator = find('creators', creatorId)
    if (!targetCreator || !targetCreator.approved) throw new AppError(404, 'Creator not found.', 'NOT_FOUND')
    if (hasAllAccess(user) && allAccessEligible(creatorId)) {
      throw new AppError(409, 'Your All-Access membership already includes this creator’s premium work.', 'ALREADY_INCLUDED')
    }
    if (hasCreatorSubscription(user, creatorId)) {
      throw new AppError(409, 'You already subscribe to this creator.', 'ALREADY_ACTIVE')
    }
    amount = targetCreator.subscription_price
  } else {
    throw new AppError(400, 'Invalid payment purpose.', 'BAD_REQUEST')
  }

  const providerOrderId = `order_${config.razorpay.configured ? 'rzp' : 'demo'}_${crypto.randomBytes(6).toString('hex')}`
  const payment = insert('payments', {
    id: repo.uid('pay'),
    user_id: user.id,
    amount_inr: amount,
    currency: 'INR',
    purpose,
    creator_id: creatorId || null,
    plan: purpose === 'all_access' ? (plan === 'yearly' ? 'yearly' : 'monthly') : 'monthly',
    status: 'created',
    provider: config.razorpay.configured ? 'razorpay' : 'simulated',
    provider_order_id: providerOrderId,
    provider_payment_id: null,
    provider_signature: null,
    idempotency_key: idempotencyKey || null,
    created_at: repo.now(),
    paid_at: null,
  })

  return {
    payment,
    simulated: !config.razorpay.configured,
    razorpayKeyId: config.razorpay.configured ? config.razorpay.keyId : null,
  }
}

function verifyRazorpaySignature(orderId, paymentId, signature) {
  const expected = crypto.createHmac('sha256', config.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(String(signature || ''))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

function distributeAllAccessPool(payment) {
  const s = getSettings()
  const pool = Math.round(payment.amount_inr * (1 - s.platformFeePercent / 100))
  const eligible = where('creators', (c) => c.approved && c.all_access_eligible !== false)
  const weightTotal = eligible.reduce((sum, c) => sum + Math.max(1, Number(c.monthly_views || c.total_views || 1)), 0)
  if (!weightTotal) return
  for (const creator of eligible) {
    const weight = Math.max(1, Number(creator.monthly_views || creator.total_views || 1))
    const net = Math.round((pool * weight) / weightTotal)
    if (net <= 0) continue
    insert('creator_earnings', {
      id: repo.uid('ce'),
      creator_id: creator.id,
      payment_id: payment.id,
      gross_inr: net,
      platform_fee_inr: 0,
      net_inr: net,
      source: 'all_access_pool',
      created_at: repo.now(),
    })
  }
}

export function verifyPayment({ user, paymentId, outcome = 'success', paymentIdFromProvider, signature }) {
  const payment = find('payments', paymentId)
  if (!payment || payment.user_id !== user.id) throw new AppError(404, 'Payment not found.', 'NOT_FOUND')
  if (payment.status === 'paid') return { payment, activated: true, alreadyPaid: true }

  if (outcome !== 'success') {
    update('payments', payment.id, { status: 'failed' })
    return { payment: find('payments', payment.id), activated: false }
  }

  if (payment.provider === 'razorpay') {
    if (!verifyRazorpaySignature(payment.provider_order_id, paymentIdFromProvider, signature)) {
      throw new AppError(400, 'Invalid payment signature.', 'INVALID_SIGNATURE')
    }
  }

  // Re-check entitlement at confirmation time to prevent duplicate charges
  if (payment.purpose === 'all_access' && hasAllAccess(user)) {
    update('payments', payment.id, { status: 'failed', failure_reason: 'ALREADY_ACTIVE' })
    throw new AppError(409, 'An active All-Access membership already exists.', 'ALREADY_ACTIVE')
  }
  if (payment.purpose === 'creator_subscription' &&
      (hasCreatorSubscription(user, payment.creator_id) || (hasAllAccess(user) && allAccessEligible(payment.creator_id)))) {
    update('payments', payment.id, { status: 'failed', failure_reason: 'ALREADY_INCLUDED' })
    throw new AppError(409, 'Premium access for this creator is already active.', 'ALREADY_ACTIVE')
  }

  const providerPaymentId = paymentIdFromProvider || `pay_demo_${crypto.randomBytes(5).toString('hex')}`
  update('payments', payment.id, {
    status: 'paid',
    provider_payment_id: providerPaymentId,
    provider_signature: signature || `sim_${crypto.randomBytes(8).toString('hex')}`,
    paid_at: repo.now(),
  })

  const s = getSettings()
  if (payment.purpose === 'all_access') {
    const days = payment.plan === 'yearly' ? 365 : 30
    insert('platform_memberships', {
      id: repo.uid('pm'),
      user_id: user.id,
      plan: payment.plan,
      amount_inr: payment.amount_inr,
      status: 'active',
      current_period_end: repo.now(days),
      auto_renew: true,
      created_at: repo.now(),
    })
    // Supersede any active creator subscriptions so they never auto-renew or double-charge
    for (const sub of where('subscriptions', (x) => x.user_id === user.id && isActive(x))) {
      update('subscriptions', sub.id, { status: 'superseded', auto_renew: false })
    }
    distributeAllAccessPool(payment)
    notify(user.id, 'subscription', 'Welcome to All-Access',
      `Your ${payment.plan} KALASPHERE membership is active until ${new Date(repo.now(days)).toLocaleDateString('en-IN')}.`,
      '/dashboard?tab=subscriptions')
  } else {
    const creator = find('creators', payment.creator_id)
    const existing = first('subscriptions', (x) => x.user_id === user.id && x.creator_id === payment.creator_id)
    if (existing) {
      update('subscriptions', existing.id, { status: 'active', price_inr: payment.amount_inr, current_period_end: repo.now(30), auto_renew: true })
    } else {
      insert('subscriptions', {
        id: repo.uid('sub'),
        user_id: user.id,
        creator_id: payment.creator_id,
        price_inr: payment.amount_inr,
        status: 'active',
        current_period_end: repo.now(30),
        auto_renew: true,
        created_at: repo.now(),
      })
    }
    if (creator) {
      const net = Math.round(payment.amount_inr * (1 - s.platformFeePercent / 100))
      insert('creator_earnings', {
        id: repo.uid('ce'),
        creator_id: creator.id,
        payment_id: payment.id,
        gross_inr: payment.amount_inr,
        platform_fee_inr: payment.amount_inr - net,
        net_inr: net,
        source: 'direct',
        created_at: repo.now(),
      })
      update('creators', creator.id, { subscribers_count: (creator.subscribers_count || 0) + 1 })
      notify(creator.user_id || creator.id, 'earnings', 'New subscriber',
        `${user.full_name} subscribed for ₹${payment.amount_inr}/month.`, '/studio?tab=monetization')
    }
    notify(user.id, 'subscription', 'Subscription active',
      `You now have full access to ${creator ? creator.stage_name : 'this creator'}’s premium work.`,
      `/creator/${payment.creator_id}`)
  }

  return { payment: find('payments', payment.id), activated: true }
}

export function cancelAutoRenew({ user, kind, id }) {
  const table = kind === 'membership' ? 'platform_memberships' : 'subscriptions'
  const row = find(table, id)
  if (!row || row.user_id !== user.id) throw new AppError(404, 'Subscription not found.', 'NOT_FOUND')
  update(table, id, { auto_renew: false })
  return find(table, id)
}
