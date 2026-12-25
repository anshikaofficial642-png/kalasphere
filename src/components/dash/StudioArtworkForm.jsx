import { useEffect, useRef, useState } from 'react'
import { Upload, X, UploadCloud, Image as ImageIcon, Music2, Check } from 'lucide-react'
import { api } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { Button, Field, Modal } from '../ui/Primitives'

const COVER_CHOICES = Array.from({ length: 16 }, (_, i) => `/art/art-${i + 1}.svg`)
const LANGUAGES = ['English', 'Hindi', 'Urdu', 'Sanskrit', 'Other']

function emptyForm() {
  return {
    title: '', category_id: 'poetry', description: '', language: 'English', tags: '',
    access: 'free', status: 'published', cover_image: '/art/art-1.svg',
    cover_data_url: '', media_data_url: '', media_url: '', poem: '', content: '', preview: '',
    duration: '', album: '', lyrics: '', medium: '', dimensions: '', year: '', camera: '', location: '', software: '',
    materials: '', steps: '', chapters: '', allow_download: true,
  }
}

function fromArtwork(a) {
  const m = a?.metadata || {}
  return {
    ...emptyForm(),
    title: a?.title || '',
    category_id: a?.category_id || 'poetry',
    description: a?.description || '',
    language: a?.language || 'English',
    tags: Array.isArray(a?.tags) ? a.tags.join(', ') : (a?.tags || ''),
    access: a?.access || 'free',
    status: a?.status === 'draft' ? 'draft' : 'published',
    cover_image: a?.cover_image || '/art/art-1.svg',
    media_url: a?.media_url || '',
    poem: a?.poem || '',
    content: a?.content || '',
    preview: a?.preview || '',
    allow_download: Boolean(a?.allow_download),
    duration: m.duration || '', album: m.album || '', lyrics: m.lyrics || '',
    medium: m.medium || '', dimensions: m.dimensions || '', year: m.year || '',
    camera: m.camera || '', location: m.location || '', software: m.software || '',
    materials: Array.isArray(m.materials) ? m.materials.join(', ') : '',
    steps: Array.isArray(m.steps) ? m.steps.join('\n') : '',
    chapters: Array.isArray(m.chapters) ? JSON.stringify(m.chapters, null, 2) : '',
  }
}

export function ArtworkFormModal({ open, onClose, initial = null, onSaved }) {
  const { toast } = useToast()
  const { data: cats } = useFetch('/categories')
  const [form, setForm] = useState(() => initial ? fromArtwork(initial) : emptyForm())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const coverRef = useRef(null)
  const mediaRef = useRef(null)

  useEffect(() => {
    if (open) { setForm(initial ? fromArtwork(initial) : emptyForm()); setError('') }
  }, [open, initial])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const isPoetry = form.category_id === 'poetry'

  function readFile(file, key) {
    if (!file) return
    if (file.size > 8 * 1024 * 1024) { setError('File must be under 8 MB.'); return }
    const reader = new FileReader()
    reader.onload = () => { set(key, String(reader.result)); setError('') }
    reader.onerror = () => setError('Could not read file.')
    reader.readAsDataURL(file)
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (form.title.trim().length < 2) return setError('Give your creation a title.')
    if (isPoetry && form.poem.trim().length < 10) return setError('Add the poem text (at least 10 characters).')
    let chapters = null
    if (form.chapters.trim()) {
      try {
        const parsed = JSON.parse(form.chapters)
        if (!Array.isArray(parsed)) throw new Error()
        chapters = parsed
      } catch { return setError('Chapters must be a JSON array like [{"title":"Part 1","text":"…"}].') }
    }
    const payload = {
      title: form.title.trim(),
      category_id: form.category_id,
      description: form.description.trim(),
      language: form.category_id === 'poetry' ? form.language : (form.language === 'English' ? null : form.language),
      tags: form.tags,
      access: form.access,
      status: form.status,
      cover_image: form.cover_image,
      poem: isPoetry ? form.poem : null,
      preview: form.preview,
      allow_download: form.allow_download,
      duration: form.duration,
      medium: form.medium,
      dimensions: form.dimensions,
      year: form.year,
      camera: form.camera,
      location: form.location,
      album: form.album,
      lyrics: form.lyrics,
      software: form.software,
      materials: form.materials ? form.materials.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
      steps: form.steps ? form.steps.split('\n').map((s) => s.trim()).filter(Boolean) : undefined,
      chapters,
    }
    if (form.cover_data_url) payload.cover_data_url = form.cover_data_url
    if (form.media_data_url) payload.media_data_url = form.media_data_url
    else if (form.media_url.trim()) payload.media_url = form.media_url.trim()

    setBusy(true)
    try {
      if (initial) await api.patch(`/studio/artworks/${initial.id}`, payload)
      else await api.post('/studio/artworks', payload)
      toast(initial ? 'Creation updated.' : 'Creation published!')
      onSaved?.()
      onClose()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit creation' : 'Publish a new creation'} wide>
      <form onSubmit={submit} className="space-y-5">
        {error && <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title"><input className="input" required value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="A title that lingers…" /></Field>
          <Field label="Category">
            <select className="input" value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
              {(cats?.data || []).map((c) => <option key={c.id} value={c.id} className="bg-[#171124]">{c.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Description"><textarea className="input min-h-20" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="A short note about this work…" /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Access">
            <select className="input" value={form.access} onChange={(e) => set('access', e.target.value)}>
              <option value="free" className="bg-[#171124]">Free for everyone</option>
              <option value="premium" className="bg-[#171124]">Premium (subscribers)</option>
            </select>
          </Field>
          <Field label="Status">
            <select className="input" value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="published" className="bg-[#171124]">Published</option>
              <option value="draft" className="bg-[#171124]">Draft</option>
            </select>
          </Field>
          {isPoetry && <Field label="Language"><select className="input" value={form.language} onChange={(e) => set('language', e.target.value)}>{LANGUAGES.map((l) => <option key={l} className="bg-[#171124]">{l}</option>)}</select></Field>}
        </div>
        <Field label="Tags" hint="Comma-separated, up to 10"><input className="input" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="monsoon, romantic, hindi" /></Field>

        {isPoetry && (
          <Field label="Poem / Shayari" hint="Each line will be interactive with word meanings, translation and reading modes.">
            <textarea className="input font-devanagari min-h-40 text-lg leading-loose" value={form.poem} onChange={(e) => set('poem', e.target.value)} placeholder="Write your verses here…" />
          </Field>
        )}
        {!isPoetry && (
          <Field label="Full content / story text" hint="For stories, serialized chapters or written notes.">
            <textarea className="input min-h-28" value={form.content} onChange={(e) => set('content', e.target.value)} />
          </Field>
        )}
        <Field label="Preview snippet" hint={form.access === 'premium' ? 'Shown to non-subscribers as a taste of the work.' : 'Optional.'}>
          <textarea className="input min-h-16" value={form.preview} onChange={(e) => set('preview', e.target.value)} placeholder="First two lines or a short teaser…" />
        </Field>

        {/* Cover */}
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div className="flex items-center justify-between"><span className="label !mb-0 flex items-center gap-2"><ImageIcon className="h-4 w-4 text-violet-300" /> Cover artwork</span><button type="button" onClick={() => coverRef.current?.click()} className="btn-ghost !px-3 !py-1.5 !text-xs"><Upload className="h-3.5 w-3.5" /> Upload image</button></div>
          <input ref={coverRef} type="file" accept="image/*" className="hidden" onChange={(e) => readFile(e.target.files?.[0], 'cover_data_url')} />
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {COVER_CHOICES.map((c) => (
              <button type="button" key={c} onClick={() => { set('cover_image', c); set('cover_data_url', '') }} className={`relative aspect-[4/3] overflow-hidden rounded-lg border-2 transition ${form.cover_image === c && !form.cover_data_url ? 'border-amber-300' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                <img src={c} alt="" className="h-full w-full object-cover" />
                {form.cover_image === c && !form.cover_data_url && <Check className="absolute right-1 top-1 h-3.5 w-3.5 rounded-full bg-amber-300 p-0.5 text-[#1a1020]" />}
              </button>
            ))}
          </div>
          {form.cover_data_url && <div className="flex items-center gap-3 rounded-lg bg-violet-500/10 p-2 text-xs text-violet-200"><img src={form.cover_data_url} alt="Custom cover" className="h-12 w-16 rounded object-cover" /> Custom cover uploaded <button type="button" onClick={() => set('cover_data_url', '')} className="ml-auto text-zinc-400 hover:text-white"><X className="h-4 w-4" /></button></div>}
        </div>

        {/* Media */}
        <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="label !mb-0 flex items-center gap-2"><Music2 className="h-4 w-4 text-amber-300" /> Audio / media upload</span><button type="button" onClick={() => mediaRef.current?.click()} className="btn-ghost !px-3 !py-1.5 !text-xs"><UploadCloud className="h-3.5 w-3.5" /> Upload file (max 8 MB)</button></div>
          <input ref={mediaRef} type="file" accept="audio/*,video/*" className="hidden" onChange={(e) => readFile(e.target.files?.[0], 'media_data_url')} />
          <input className="input !text-xs" value={form.media_url} onChange={(e) => set('media_url', e.target.value)} placeholder="Or paste a media URL like /audio/recitation-1.wav" />
          {form.media_data_url && <div className="text-xs text-emerald-300">✓ New media file attached — it will be saved on publish.</div>}
        </div>

        {/* Extra metadata */}
        <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div className="label !mb-2">Optional details by medium</div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[['duration', 'Duration'], ['album', 'Album / Series'], ['year', 'Year'], ['medium', 'Medium'], ['dimensions', 'Dimensions'], ['camera', 'Camera / Settings'], ['location', 'Location'], ['software', 'Software'], ['lyrics', 'Lyrics']].map(([k, label]) => (
              <Field key={k} label={label}><input className="input !text-xs" value={form[k]} onChange={(e) => set(k, e.target.value)} /></Field>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Materials (comma-separated)"><input className="input !text-xs" value={form.materials} onChange={(e) => set('materials', e.target.value)} placeholder="Cotton fabric, Indigo dye…" /></Field>
            <Field label="Steps (one per line)"><textarea className="input min-h-20 !text-xs" value={form.steps} onChange={(e) => set('steps', e.target.value)} placeholder="Wash fabric&#10;Dip block in dye" /></Field>
          </div>
          {form.category_id === 'stories' && (
            <Field label="Chapters (JSON array)" hint='Example: [{"title":"Chapter 1","text":"Once upon a time…"}]'>
              <textarea className="input min-h-24 font-mono !text-xs" value={form.chapters} onChange={(e) => set('chapters', e.target.value)} />
            </Field>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs text-zinc-300"><input type="checkbox" checked={form.allow_download} onChange={(e) => set('allow_download', e.target.checked)} className="accent-violet-500" /> Allow download (free works only)</label>

        <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>{initial ? 'Save changes' : 'Publish creation'}</Button>
        </div>
      </form>
    </Modal>
  )
}
