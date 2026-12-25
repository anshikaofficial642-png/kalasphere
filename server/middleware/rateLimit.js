const buckets = new Map()

export function rateLimit({ windowMs = 60000, max = 60, prefix = 'generic' } = {}) {
  return (req, res, next) => {
    const key = `${prefix}:${req.ip || req.socket?.remoteAddress || 'local'}`
    const entry = buckets.get(key)
    const nowTs = Date.now()
    if (!entry || nowTs > entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: nowTs + windowMs })
      return next()
    }
    entry.count += 1
    if (entry.count > max) {
      return res.status(429).json({ error: 'Too many requests. Please slow down.', code: 'RATE_LIMITED' })
    }
    return next()
  }
}

// Periodic cleanup so long-running processes do not leak memory
setInterval(() => {
  const nowTs = Date.now()
  for (const [key, entry] of buckets) if (nowTs > entry.resetAt) buckets.delete(key)
}, 300000).unref?.()
