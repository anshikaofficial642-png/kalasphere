import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildSeed } from './seed.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '..', 'data')
const dataFile = path.join(dataDir, 'demo-db.json')

const COLLECTIONS = [
  'profiles', 'creators', 'categories', 'artworks', 'artwork_media',
  'subscriptions', 'platform_memberships', 'payments', 'likes',
  'comments', 'follows', 'bookmarks', 'notifications', 'reading_history',
  'playlists', 'creator_earnings', 'payouts', 'reports', 'settings',
]

let state = null

function persist() {
  fs.mkdirSync(dataDir, { recursive: true })
  const tmp = `${dataFile}.${process.pid}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8')
  fs.renameSync(tmp, dataFile)
}

export function getStore() {
  if (state) return state
  if (fs.existsSync(dataFile)) {
    try {
      state = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
      for (const c of COLLECTIONS) if (!state[c]) state[c] = []
    } catch {
      state = buildSeed()
      persist()
    }
  } else {
    state = buildSeed()
    persist()
  }
  global.__kalasphereStore = state
  return state
}

export function resetStore() {
  state = buildSeed()
  persist()
  global.__kalasphereStore = state
  return state
}

export function collection(name) {
  if (!COLLECTIONS.includes(name)) throw new Error(`Unknown collection: ${name}`)
  return getStore()[name]
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`
}

export function now(offsetDays = 0) {
  return new Date(Date.now() + offsetDays * 86400000).toISOString()
}

export function findById(name, id) {
  return collection(name).find((item) => item.id === id) || null
}

export function insert(name, item) {
  collection(name).push(item)
  persist()
  return item
}

export function update(name, id, patch) {
  const item = findById(name, id)
  if (!item) return null
  Object.assign(item, patch, { updated_at: now() })
  persist()
  return item
}

export function remove(name, predicate) {
  const list = collection(name)
  const idx = list.findIndex(predicate)
  if (idx === -1) return false
  list.splice(idx, 1)
  persist()
  return true
}

export function notify(userId, type, title, body, link = '/') {
  if (!userId) return
  insert('notifications', {
    id: uid('ntf'),
    user_id: userId,
    type,
    title,
    body,
    link,
    read: false,
    created_at: now(),
  })
}
