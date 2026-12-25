import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'
import { optionalAuth } from './lib/auth.js'
import { dbMode } from './db/repository.js'
import { uploadsDir } from './lib/storage.js'
import { errorHandler, notFound } from './middleware/errors.js'
import { rateLimit } from './middleware/rateLimit.js'

import authRoutes from './routes/auth.js'
import catalogRoutes from './routes/catalog.js'
import socialRoutes from './routes/social.js'
import poetryRoutes from './routes/poetry.js'
import commerceRoutes from './routes/commerce.js'
import studioRoutes from './routes/studio.js'
import adminRoutes from './routes/admin.js'
import aiRoutes from './routes/ai.js'
import notificationRoutes from './routes/notifications.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const app = express()

app.use(cors({ origin: config.nodeEnv === 'production' ? true : ['http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:4173'], credentials: true }))

// Razorpay webhook must receive the raw body for HMAC verification
app.use('/api/payments/razorpay/webhook', express.raw({ type: 'application/json' }))
app.use(express.json({ limit: '16mb' }))
app.use(express.urlencoded({ extended: true, limit: '16mb' }))

app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }))
app.use('/art', express.static(path.join(root, 'public', 'art'), { maxAge: '7d' }))
app.use('/audio', express.static(path.join(root, 'public', 'audio'), { maxAge: '7d' }))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'kalasphere-api', mode: dbMode, demoMode: config.demoMode, time: new Date().toISOString() })
})

app.get('/api/status', (_req, res) => {
  res.json({
    demoMode: config.demoMode,
    db: dbMode,
    payments: config.razorpay.configured ? 'razorpay' : 'simulated',
    ai: config.gemini.configured ? 'gemini' : 'predefined',
    storage: config.supabase.serviceKey ? 'supabase-storage' : 'local',
  })
})

app.use('/api', optionalAuth)
app.use('/api/auth', rateLimit({ windowMs: 60000, max: 80, prefix: 'auth' }), authRoutes)
app.use('/api', catalogRoutes)
app.use('/api', socialRoutes)
app.use('/api/poetry', poetryRoutes)
app.use('/api', commerceRoutes)
app.use('/api/studio', studioRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/notifications', notificationRoutes)

app.use('/api', notFound)
app.use(errorHandler)

// Serve built frontend if present (single-service production option)
const distDir = path.join(root, 'dist')
app.use(express.static(distDir))
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next()
  res.sendFile(path.join(distDir, 'index.html'), (err) => { if (err) next() })
})

app.listen(config.port, () => {
  console.log(`KALASPHERE API listening on http://127.0.0.1:${config.port} (db=${dbMode}, demo=${config.demoMode})`)
})

export default app
