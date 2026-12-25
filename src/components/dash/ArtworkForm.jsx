import { useRef, useState } from 'react'
import { ImagePlus, UploadCloud, Check, Lock, Unlock, Music2, Info } from 'lucide-react'
import { Field, StatusPill } from './DashShell'

const COVER_CHOICES = Array.from({ length: 16 }, (_, i) => `/art/art-${i + 1}.svg`)
const LANGUAGES = ['English', 'Hindi', 'Urdu', 'Sanskrit', 'Bengali', 'Tamil', 'Marathi', 'Other']

function emptyForm() {
  return {
    title: '', category_id: 'poetry', description: '', language: 'English', tags: '',
    access: 'free', cover_image: '/art/art-1.svg', poem: '', content: '',
    media_url: '', allow_download: true, published: true,
    duration: '', medium: '', camera: '', album: '', lyrics: '', materials: '', steps: '',
  }
}

function formFromArtwork(art) {
  const meta = art?.metadata || {}
  const pick = (...keys) => keys.find((k) => art?.[k] !== undefined && art[k] !== null) ?? keys[0]
  return {
    title: art?.title || '',
    category_id: art?.category_id || 'poetry',
    description: art?.description || '',
    language: art?.language || 'English',
    tags: Array.isArray(art?.tags) ? art.tags.join(', ') : (art?.tags || ''),
    access: art?.access === 'premium' ? 'premium' : 'free',
    cover_image: art?.cover_image || '/art/art-1.svg',
    poem: art?.poem || '',
    content: art?.content || '',
    media_url: art?.media_url || '',
    allow_download: art?.allow_download !== false,
    published: art?.published !== false && art?.status !== 'draft',
    duration: String(meta.duration ?? art?.[pick('duration')] ?? ''),
    medium: String(meta.medium ?? art?.[pick('medium')] ?? ''),
    camera: String(meta.camera ?? art?.[pick('camera')] ?? ''),
    album: String(meta.album ?? art?.[pick('album')] ?? ''),
    lyrics: String(meta.lyrics ?? art?.[pick('lyrics')] ?? ''),
    materials: Array.isArray(meta.materials) ? meta.materials.join(', ') : String(meta.materials ?? ''),
    steps: Array.isArray(meta.steps) ? meta.steps.join('\n') : String(meta.steps ?? ''),
  }
}

export default function ArtworkForm({ initial = null, categories = [], onSubmit, busy = false, submitLabel }) {
  const [form, setForm] = useState(() => initial ? formFromArtwork(initial) : emptyForm())
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const isPoetry = form.category_id === 'poetry'
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Please choose an image file for the cover.'); return }
    if (file.size > 6 * 1024 * 1024) { setError('Cover image must be under 6 MB.'); return }
    const reader = new FileReader()
    reader.onload = () => { set('cover_image', String(reader.result)); setError('') }
    reader.onerror = () => setError('Could not read that image file.')
    reader.readAsDataURL(file)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (form.title.trim().length < 2) return setError('Give your artwork a title (at least 2 characters).')
    if (!categories.some((c) => c.id === form.category_id)) return setError('Choose a valid category.')
    if (isPoetry && form.poem.trim().length < 10) return setError('Add the poem text (at least 10 characters) so readers can experience it.')
    if (form.media_url.trim() && !/^(\/|https?:\/\/|data:)/.test(form.media_url.trim())) {
      return setError('Media URL must be a path (/audio/…) or an http(s) link.')
    }
    const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10)
    const meta = {
      duration: form.duration.trim() || null,
      medium: form.medium.trim() || null,
      camera: form.camera.trim() || null,
      album: form.album.trim() || null,
      lyrics: form.lyrics.trim() || null,
      materials: form.materials.trim() ? form.materials.split(',').map((s) => s.trim()).filter(Boolean) : null,
      steps: form.steps.trim() ? form.steps.split('\n').map((s) => s.trim()).filter(Boolean) : null,
    }
    const payload = {
      title: form.title.trim(),
      category_id: form.category_id,
      description: form.description.trim(),
      language: isPoetry ? (form.language || 'English') : (form.language.trim() || null),
      tags,
      access: form.access,
      cover_image: form.cover_image,
      poem: isPoetry ? form.poem.trim() : null,
      content: isPoetry ? form.poem.trim() : (form.content.trim() || form.description.trim()),
      media_url: form.media_url.trim() || (isPoetry ? '/audio/recitation-1.wav' : null),
      allow_download: form.access === 'free' && form.allow_download,
      published: form.published,
      ...meta,
      metadata: meta,
    }
    try { await onSubmit(payload) } catch (err) { setError(err.message || 'Could not save this artwork.') }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" className="sm:col-span-2">
          <input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Barish Ka Intezaar" maxLength={120} required />
        </Field>
        <Field label="Category">
          <select className="input" value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
            {categories.length === 0 && <option value={form.category_id}>{form.category_id}</option>}
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name || c.id}</option>)}
          </select>
        </Field>
        <Field label="Language" hint={isPoetry ? 'Language of the verses & recitation' : 'Optional'}>
          <select className="input" value={form.language} onChange={(e) => set('language', e.target.value)}>
            {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </Field>
        <Field label="Tags" hint="Comma-separated, up to 10" className="sm:col-span-2">
          <input className="input" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="monsoon, hindi, shayari" />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <textarea rows={3} maxLength={600} className="input resize-none" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="A short note about this piece…" />
        </Field>
      </div>

      <div>
        <p className="label">Access & permissions</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => set('access', 'free')} className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${form.access === 'free' ? 'border-emerald-400/50 bg-emerald-500/10' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
            <Unlock className="h-5 w-5 text-emerald-300" />
            <div><p className="text-sm font-semibold text-white">Free</p><p className="text-[11px] text-zinc-400">Open to everyone</p></div>
            {form.access === 'free' && <Check className="ml-auto h-4 w-4 text-emerald-300" />}
          </button>
          <button type="button" onClick={() => set('access', 'premium')} className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${form.access === 'premium' ? 'border-amber-300/50 bg-amber-500/10' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
            <Lock className="h-5 w-5 text-amber-300" />
            <div><p className="text-sm font-semibold text-white">Premium</p><p className="text-[11px] text-zinc-400">For subscribers & All-Access</p></div>
            {form.access === 'premium' && <Check className="ml-auto h-4 w-4 text-amber-300" />}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-5">
          <label className="flex items-center gap-2 text-xs text-zinc-300">
            <input type="checkbox" checked={form.published} onChange={(e) => set('published', e.target.checked)} className="h-4 w-4 accent-violet-500" />
            Publish immediately
          </label>
          <label className={`flex items-center gap-2 text-xs ${form.access === 'premium' ? 'text-zinc-600' : 'text-zinc-300'}`}>
            <input type="checkbox" disabled={form.access === 'premium'} checked={form.access === 'free' && form.allow_download} onChange={(e) => set('allow_download', e.target.checked)} className="h-4 w-4 accent-violet-500" />
            Allow downloads {form.access === 'premium' && '(free works only)'}
          </label>
        </div>
      </div>

      {isPoetry ? (
        <Field label="Poem / verses" hint="The full text. Premium works automatically show a two-line preview.">
          <textarea rows={8} className="input poem-text text-base" value={form.poem} onChange={(e) => set('poem', e.target.value)} placeholder="Write your poem… one line per line" />
        </Field>
      ) : (
        <Field label="Written content / notes" hint="Optional full text, story excerpt, lyrics or process notes.">
          <textarea rows={5} className="input resize-none" value={form.content} onChange={(e) => set('content', e.target.value)} placeholder="Add written content for this work…" />
        </Field>
      )}

      <Field label="Audio / media URL" hint="Optional — poetry defaults to /audio/recitation-1.wav">
        <div className="flex flex-wrap gap-2">
          <input className="input flex-1" value={form.media_url} onChange={(e) => set('media_url', e.target.value)} placeholder="/audio/recitation-1.wav or https://…" />
          <button type="button" onClick={() => set('media_url', '/audio/recitation-1.wav')} className="btn-ghost shrink-0 text-xs"><Music2 className="h-4 w-4" />Use recitation</button>
          <button type="button" onClick={() => set('media_url', '')} className="btn-ghost shrink-0 text-xs">Clear</button>
        </div>
      </Field>

      <div>
        <p className="label">Cover artwork</p>
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-plum">
            <img src={form.cover_image} alt="Cover preview" className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs text-zinc-400">Pick a studio cover or upload your own:</p>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost text-xs"><ImagePlus className="h-4 w-4" />Upload cover image</button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {COVER_CHOICES.map((src) => (
            <button type="button" key={src} onClick={() => set('cover_image', src)} className={`rounded-lg border-2 p-0.5 transition ${form.cover_image === src ? 'border-violet-400 shadow-glow' : 'border-transparent hover:border-white/30'}`}>
              <img src={src} alt="" className="h-12 w-14 rounded-md object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300"><Info className="h-4 w-4 text-violet-300" />Category metadata (optional)</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Duration"><input className="input" value={form.duration} onChange={(e) => set('duration', e.target.value)} placeholder="2:45" /></Field>
          <Field label="Medium"><input className="input" value={form.medium} onChange={(e) => set('medium', e.target.value)} placeholder="Watercolour on paper" /></Field>
          <Field label="Camera / gear"><input className="input" value={form.camera} onChange={(e) => set('camera', e.target.value)} placeholder="Leica Q2 · 28mm" /></Field>
          <Field label="Album"><input className="input" value={form.album} onChange={(e) => set('album', e.target.value)} placeholder="Room Recordings" /></Field>
          <Field label="Lyrics"><input className="input" value={form.lyrics} onChange={(e) => set('lyrics', e.target.value)} placeholder="First line…" /></Field>
          <Field label="Materials" hint="Comma-separated"><input className="input" value={form.materials} onChange={(e) => set('materials', e.target.value)} placeholder="Cotton, Indigo, Salt" /></Field>
          <Field label="Steps" hint="One step per line" className="sm:col-span-2 lg:col-span-3">
            <textarea rows={3} className="input resize-none" value={form.steps} onChange={(e) => set('steps', e.target.value)} placeholder={'Wash and dry the fabric\nPress the block evenly'} />
          </Field>
        </div>
      </div>

      {error && <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <StatusPill tone={form.access === 'premium' ? 'gold' : 'success'}>{form.access === 'premium' ? 'Premium' : 'Free'}</StatusPill>
          <StatusPill tone={form.published ? 'success' : 'warning'}>{form.published ? 'Published' : 'Draft'}</StatusPill>
        </div>
        <button type="submit" disabled={busy} className="btn-primary text-sm disabled:opacity-60">
          <UploadCloud className="h-4 w-4" />{busy ? 'Saving…' : (submitLabel || (initial ? 'Save changes' : 'Publish artwork'))}
        </button>
      </div>
    </form>
  )
}
