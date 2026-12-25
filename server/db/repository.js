import { config } from '../config.js'
import { collection, findById, getStore, insert as demoInsert, now, notify as demoNotify, remove as demoRemove, uid, update as demoUpdate } from './store.js'
import { getSupabase } from './supabase.js'

export const dbMode = config.supabase.serviceKey && config.supabase.url ? 'supabase' : 'demo'
export const isSupabase = dbMode === 'supabase'

const VALID_TABLES = new Set([
  'profiles', 'creators', 'categories', 'artworks', 'artwork_media',
  'subscriptions', 'platform_memberships', 'payments', 'likes',
  'comments', 'follows', 'bookmarks', 'notifications', 'reading_history',
  'playlists', 'creator_earnings', 'payouts', 'reports', 'settings',
])

function table(name) {
  if (!VALID_TABLES.has(name)) throw new Error(`Unknown collection: ${name}`)
  return getSupabase().from(name === 'settings' ? 'platform_settings' : name)
}

function check(res) {
  if (res.error) throw new Error(res.error.message)
  return res
}

export function all(name) {
  if (!isSupabase) {
    if (name === 'settings') return [getStore().settings]
    return [...collection(name)]
  }
  const res = check(table(name).select('*'))
  return res.data || []
}

export function find(name, id) {
  if (!isSupabase) {
    if (name === 'settings') return getStore().settings
    return findById(name, id)
  }
  const res = check(table(name).select('*').eq('id', id).maybeSingle())
  return res.data || null
}

export function where(name, predicate) {
  return all(name).filter(predicate)
}

export function first(name, predicate) {
  return all(name).find(predicate) || null
}

export function creatorForUser(userId) {
  if (!userId) return null
  return first('creators', (c) => c.user_id === userId || c.id === userId)
}

export function isPublishedArtwork(a) {
  return Boolean(a && (a.status ? a.status === 'published' : a.published !== false) && a.moderation_status !== 'rejected')
}

export function insert(name, item) {
  const row = { ...item }
  if (!row.id) row.id = uid(name.slice(0, 3))
  if (!row.created_at) row.created_at = now()
  if (!isSupabase) {
    if (name === 'settings') {
      Object.assign(getStore().settings, row)
      return getStore().settings
    }
    return demoInsert(name, row)
  }
  if (name === 'settings') {
    const res = check(table(name).upsert({ id: 'platform', ...row }).select('*').single())
    return res.data
  }
  const res = check(table(name).insert(row).select('*').single())
  return res.data
}

export function update(name, id, patch) {
  if (!isSupabase) {
    if (name === 'settings') {
      Object.assign(getStore().settings, patch)
      return getStore().settings
    }
    return demoUpdate(name, id, patch)
  }
  if (name === 'settings') {
    const res = check(table(name).upsert({ id: 'platform', ...patch }).select('*').single())
    return res.data
  }
  const changes = { ...patch, updated_at: now() }
  const res = check(table(name).update(changes).eq('id', id).select('*').maybeSingle())
  return res.data || null
}

export function remove(name, predicateOrId) {
  if (!isSupabase) {
    if (typeof predicateOrId === 'function') return demoRemove(name, predicateOrId)
    return demoRemove(name, (item) => item.id === predicateOrId)
  }
  const target = typeof predicateOrId === 'function'
    ? first(name, predicateOrId)
    : find(name, predicateOrId)
  if (!target) return false
  check(table(name).delete().eq('id', target.id))
  return true
}

export function getSettings() {
  if (!isSupabase) return { ...getStore().settings }
  const row = find('settings', 'platform')
  return {
    allAccessMonthly: Number(row?.all_access_monthly ?? config.prices.allAccessMonthly),
    allAccessYearly: Number(row?.all_access_yearly ?? config.prices.allAccessYearly),
    creatorMin: Number(row?.creator_min ?? config.prices.creatorMin),
    creatorMax: Number(row?.creator_max ?? config.prices.creatorMax),
    platformFeePercent: Number(row?.platform_fee_percent ?? config.prices.platformFeePercent),
  }
}

export function updateSettings(patch) {
  if (!isSupabase) {
    Object.assign(getStore().settings, patch)
    return getSettings()
  }
  const mapped = {}
  if (patch.allAccessMonthly != null) mapped.all_access_monthly = Number(patch.allAccessMonthly)
  if (patch.allAccessYearly != null) mapped.all_access_yearly = Number(patch.allAccessYearly)
  if (patch.creatorMin != null) mapped.creator_min = Number(patch.creatorMin)
  if (patch.creatorMax != null) mapped.creator_max = Number(patch.creatorMax)
  if (patch.platformFeePercent != null) mapped.platform_fee_percent = Number(patch.platformFeePercent)
  check(table('settings').upsert({ id: 'platform', ...mapped }))
  return getSettings()
}

export function notify(userId, type, title, body, link = '/') {
  if (!userId) return
  if (!isSupabase) return demoNotify(userId, type, title, body, link)
  insert('notifications', {
    user_id: userId, type, title, body, link, read: false, created_at: now(),
  })
}

export { uid, now, getStore }
