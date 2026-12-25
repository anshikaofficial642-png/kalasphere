import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { config } from '../config.js'
import { getSupabase } from '../db/supabase.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const uploadsDir = path.join(__dirname, '..', 'data', 'uploads')
const PUBLIC_BUCKET = 'artwork-previews'
const PRIVATE_BUCKET = 'artwork-premium'

const EXT_BY_MIME = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg',
  'audio/mpeg': '.mp3', 'audio/wav': '.wav', 'audio/ogg': '.ogg', 'audio/mp4': '.m4a',
  'video/mp4': '.mp4', 'video/webm': '.webm',
  'application/pdf': '.pdf', 'text/plain': '.txt',
}

export function saveDemoUpload(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null
  const match = dataUrl.match(/^data:([^;,]+);base64,(.+)$/)
  if (!match) return null
  const mime = match[1]
  const ext = EXT_BY_MIME[mime]
  if (!ext) return null
  const buffer = Buffer.from(match[2], 'base64')
  if (buffer.length > 12 * 1024 * 1024) throw new Error('File exceeds the 12 MB limit.')
  fs.mkdirSync(uploadsDir, { recursive: true })
  const name = `${Date.now()}_${crypto.randomBytes(5).toString('hex')}${ext}`
  fs.writeFileSync(path.join(uploadsDir, name), buffer)
  return `/uploads/${name}`
}

export function resolveMediaUrl(url, isPremium) {
  if (!url) return null
  if (!config.supabase.serviceKey || !url.startsWith('supabase://')) return url
  const key = url.replace('supabase://', '')
  const sb = getSupabase()
  if (!sb) return null
  const bucket = isPremium ? PRIVATE_BUCKET : PUBLIC_BUCKET
  // createSignedUrl takes a relative object path
  const { data, error } = sb.storage.from(bucket).createSignedUrl(key, 300)
  if (error) return null
  return data?.signedUrl || null
}

export async function createStorageUpload({ fileName, contentType, isPremium, userId }) {
  const sb = getSupabase()
  if (!sb) throw new Error('Supabase Storage is not configured.')
  const safe = String(fileName || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_')
  const key = `${userId}/${Date.now()}_${safe}`
  const bucket = isPremium ? PRIVATE_BUCKET : PUBLIC_BUCKET
  const { data, error } = await sb.storage.from(bucket).createSignedUploadUrl(key)
  if (error) throw new Error(error.message)
  return {
    bucket,
    path: key,
    token: data.token,
    signedUrl: `${config.supabase.url}/storage/v1/object/upload/sign/${bucket}/${key}?token=${data.token}`,
    storageRef: `supabase://${key}`,
  }
}
