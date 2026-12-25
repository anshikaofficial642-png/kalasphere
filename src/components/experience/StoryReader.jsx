import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Bookmark, Type, CheckCircle2, Sparkles } from 'lucide-react'
import { saveProgress } from './compat'
import LockedCard from './LockedCard'

const SIZES = { small: 'text-base', medium: 'text-lg', large: 'text-xl', xl: 'text-2xl' }
const STORE_KEY = 'kalasphere_bookmarked_chapters'

function parseChapters(artwork) {
  const raw = artwork?.metadata?.chapters || artwork?.content
  if (Array.isArray(raw)) return raw.filter((c) => c && (c.title || c.text))
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.filter((c) => c && (c.title || c.text))
    } catch { /* prose text, not JSON */ }
    if (raw.trim()) return [{ title: 'Chapter 1', text: raw }]
  }
  return []
}

function readBookmarks(id) {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}')[id] || [] } catch { return [] }
}

export default function StoryReader({ artwork, creator, entitled, allAccess, onSubscribe, onProgress, progress = 0, lastPosition = 0 }) {
  const locked = Boolean(artwork?.locked)
  const chapters = useMemo(() => (locked ? [] : parseChapters(artwork)), [artwork, locked])
  const [chapter, setChapter] = useState(Math.min(Math.max(0, lastPosition), Math.max(0, chapters.length - 1)))
  const [size, setSize] = useState('medium')
  const [bookmarks, setBookmarks] = useState(() => readBookmarks(artwork?.id))
  const current = chapters[chapter]

  useEffect(() => {
    setChapter(Math.min(Math.max(0, lastPosition), Math.max(0, chapters.length - 1)))
    setBookmarks(readBookmarks(artwork?.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artwork?.id, locked])

  useEffect(() => {
    if (!current || chapters.length === 0) return
    const pct = Math.round(((chapter + 1) / chapters.length) * 100)
    onProgress?.(pct, chapter)
    saveProgress(artwork.id, pct, chapter).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter, artwork?.id, chapters.length])

  function toggleBookmark() {
    const next = bookmarks.includes(chapter) ? bookmarks.filter((i) => i !== chapter) : [...bookmarks, chapter]
    setBookmarks(next)
    try {
      const all = JSON.parse(localStorage.getItem(STORE_KEY) || '{}')
      all[artwork.id] = next
      localStorage.setItem(STORE_KEY, JSON.stringify(all))
    } catch { /* ignore storage errors */ }
  }

  if (locked || chapters.length === 0) {
    return (
      <div className="space-y-5">
        <div className="panel p-6 sm:p-10">
          <span className="badge border border-violet-400/30 bg-violet-500/15 text-violet-200"><BookOpen className="h-3 w-3" />Chaptered reading</span>
          <h3 className="mt-3 font-serif text-2xl font-semibold text-white">Begin the story</h3>
          <p className="poem-text mt-4 whitespace-pre-line text-xl text-zinc-300">{artwork?.preview || 'Subscribe to read this story.'}</p>
        </div>
        {locked && <LockedCard artwork={artwork} creator={creator} entitled={entitled} allAccess={allAccess} onSubscribe={onSubscribe} />}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="panel p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-zinc-500">Chapters · {chapters.length}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {chapters.map((c, i) => (
                <button key={i} onClick={() => setChapter(i)} className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${chapter === i ? 'border-violet-400/60 bg-violet-500/20 text-white' : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25 hover:text-white'}`}>
                  <span className="font-mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className="max-w-[180px] truncate">{c.title || `Chapter ${i + 1}`}</span>
                  {bookmarks.includes(i) && <Bookmark className="h-3 w-3 fill-current text-gold" />}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] p-1">
            <Type className="ml-1.5 h-3.5 w-3.5 text-zinc-500" />
            {Object.entries(SIZES).map(([key, cls]) => (
              <button key={key} onClick={() => setSize(key)} className={`rounded-md px-2.5 py-1 text-xs font-semibold ${size === key ? 'bg-violet-500/40 text-white' : 'text-zinc-400 hover:text-white'}`}>{key.toUpperCase()}</button>
            ))}
          </div>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-pink-400 transition-all" style={{ width: `${progress || Math.round(((chapter + 1) / chapters.length) * 100)}%` }} />
        </div>
      </div>

      <article className="panel p-7 sm:p-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs uppercase tracking-widest text-violet-300">Part {chapter + 1} of {chapters.length}</p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-white">{current.title || `Chapter ${chapter + 1}`}</h2>
          </div>
          <button onClick={toggleBookmark} className={`btn-ghost !px-3 !py-2 text-xs ${bookmarks.includes(chapter) ? '!border-gold/60 !text-gold' : ''}`}>
            <Bookmark className={`h-3.5 w-3.5 ${bookmarks.includes(chapter) ? 'fill-current' : ''}`} />
            {bookmarks.includes(chapter) ? 'Chapter bookmarked' : 'Bookmark chapter'}
          </button>
        </div>
        <div className={`font-serif leading-[1.95] text-zinc-100 ${SIZES[size]}`}>
          {String(current.text || '').split('\n').filter(Boolean).map((p, i) => <p key={i} className="mb-5">{p}</p>)}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <button disabled={chapter === 0} onClick={() => setChapter((c) => c - 1)} className="btn-ghost !px-4 !py-2 text-xs disabled:opacity-40">← Previous chapter</button>
          <span className="flex items-center gap-1.5 text-xs text-emerald-300/80"><CheckCircle2 className="h-3.5 w-3.5" />Progress saved</span>
          {chapter < chapters.length - 1 ? (
            <button onClick={() => setChapter((c) => c + 1)} className="btn-primary !px-4 !py-2 text-xs">Next chapter →</button>
          ) : (
            <span className="badge border border-amber-300/30 bg-amber-500/10 text-amber-200"><Sparkles className="h-3 w-3" />End of current chapters</span>
          )}
        </div>
      </article>
    </div>
  )
}
