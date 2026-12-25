import { createClient } from '@supabase/supabase-js'
import { config } from '../config.js'

let client = null

export function getSupabase() {
  if (client) return client
  if (!config.supabase.url || !config.supabase.serviceKey) return null
  client = createClient(config.supabase.url, config.supabase.serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  return client
}

export function getSupabaseAdmin() {
  return getSupabase()
}
