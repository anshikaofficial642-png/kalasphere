import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Play, Pause, Volume2, Languages, BookOpen, Bookmark, Maximize2, Minimize2,
  Type, Sun, Moon, Sparkles, Loader2, X, BookMarked, Gauge,
} from 'lucide-react'
import { api } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { Button, Badge } from '../ui/Primitives'
import { artworkClass } from '../../lib/constants'

const SPEEDS = [0.75, 1, 1.25, 1.5, 2]
const TARGET_LANGUAGES = ['English', 'Hindi', 'Urdu', 'Sanskrit']

function cleanToken(word) {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
}

export function PoemReader({ artwork, creator }) {
  const { toast } = useToast()
  const poem = artwork.poem || ''
  const [theme, setTheme] = useState('dark')
  const [focus, setFocus] = useState(false)
  const [fontSize, setFontSize] = useState(26)
  const [activeWord, setActiveWord] = useState(null)
  const [glossary, setGlossary] = useState(null)
  const [glossaryLoading, setGlossaryLoading] = useState(false)
  const [translation, setTranslation] = useState(null)
  const [translationLang, setTranslationLang] = useState('')
  const [translating, setTranslating] = useState(false)
  const [recitation, setRecitation] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [audioLoading, setAudioLoading] = useState(false)
  const [bookmarked, setBookmarked] = useState(Boolean(artwork.bookmarked))
  const audioRef = useRef(null)
  const containerRef = useRef(null)

  const lines = useMemo(() => poem.split('\n'), [poem])
  const scriptClass = artworkClass(artwork)

  useEffect(() => {
    // Report reading progress when the poem area is viewed
    const t = setTimeout(() => {
      api.put(`/artworks/${artwork.id}/progress`, { progress: 100 }).catch(() => {})
    }, 2500)
    return () => clearTimeout(t)
  }, [artwork.id])

  useEffect(() => {
    if (!focus) return
    const onKey = (e) => { if (e.key === 'Escape') setFocus(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [focus])

  async function handleWord(word) {
    const clean = cleanToken(word)
    if (!clean) return
    setActiveWord(clean)
    setGlossaryLoading(true)
    try {
      const res = await api.post('/poetry/word-meaning', { word: clean, artworkId: artwork.id })
      setGlossary(res.data)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setGlossaryLoading(false)
    }
  }

  async function handleTranslate(lang) {
    if (!lang) { setTranslation(null); setTranslationLang(''); return }
    setTranslating(true)
    setTranslationLang(lang)
    try {
      const res = await api.post('/poetry/translate', { artworkId: artwork.id, targetLanguage: lang })
      setTranslation(res.data)
    } catch (err) {
      toast(err.message, 'error')
      setTranslation(null)
    } finally {
      setTranslating(false)
    }
  }

  async function handlePlay() {
    if (audioRef.current) {
      if (playing) { audioRef.current.pause(); setPlaying(false) }
      else { await audioRef.current.play(); setPlaying(true) }
      return
    }
    setAudioLoading(true)
    try {
      const res = await api.get(`/poetry/recitation/${artwork.id}`)
      setRecitation(res.data.url)
    } catch (err) {
      toast(err.message || 'No recitation available.', 'error')
    } finally {
      setAudioLoading(false)
    }
  }

  useEffect(() => { if (audioRef.current) audioRef.current.playbackRate = speed }, [speed, recitation])

  async function handleBookmark() {
    try {
      const res = bookmarked
        ? await api.delete(`/artworks/${artwork.id}/bookmark`)
        : await api.post(`/artworks/${artwork.id}/bookmark`)
      setBookmarked(res.bookmarked)
      toast(res.bookmarked ? 'Saved to your library.' : 'Removed from library.')
    } catch (err) { toast(err.message, 'error') }
  }

  const shellClass = focus
    ? 'poem-focus fixed inset-0 z-[90] overflow-y-auto px-4 py-10'
    : `panel relative overflow-hidden ${theme === 'sepia' ? 'poem-sepia' : theme === 'focus' ? 'poem-focus' : ''}`

  return (
    <div ref={containerRef} className={shellClass}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge tone="violet"><BookOpen className="h-3 w-3" /> Poetry Reader</Badge>
            {artwork.language && <Badge tone="muted">{artwork.language}</Badge>}
            {artwork.metadata?.duration && <Badge tone="muted">{artwork.metadata.duration}</Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={() => setTheme(theme === 'sepia' ? 'dark' : 'sepia')} className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-300 hover:text-white" title="Toggle sepia">
              {theme === 'sepia' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button onClick={handleBookmark} className={`rounded-lg border border-white/10 bg-white/5 p-2 ${bookmarked ? 'text-amber-300' : 'text-zinc-300'} hover:text-white`} title="Bookmark">
              <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
            </button>
            <button onClick={() => setFocus((f) => !f)} className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-300 hover:text-white" title="Reading mode">
              {focus ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            {focus && <button onClick={() => setFocus(false)} className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-300"><X className="h-4 w-4" /></button>}
          </div>
        </div>

        {/* Audio recitation bar */}
        <div className={`mb-7 flex flex-wrap items-center gap-3 rounded-xl border p-3 ${theme === 'sepia' ? 'border-amber-900/20 bg-amber-900/5' : 'border-white/10 bg-white/[0.04]'}`}>
          <button onClick={handlePlay} disabled={audioLoading} className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-glow disabled:opacity-60">
            {audioLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
          </button>
          <div className="min-w-0 flex-1">
            <div className={`flex items-center gap-1.5 text-xs font-semibold ${theme === 'sepia' ? 'text-amber-900' : 'text-violet-200'}`}>
              <Volume2 className="h-3.5 w-3.5" /> {creator?.stage_name || artwork.creator_name} · Audio Recitation
            </div>
            <div className={`text-[11px] ${theme === 'sepia' ? 'text-amber-900/60' : 'text-zinc-500'}`}>
              {recitation ? 'Tap a word below for its meaning while you listen' : 'Creator-uploaded recitation with speed controls'}
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/20 px-2 py-1">
            <Gauge className="h-3.5 w-3.5 text-zinc-400" />
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="bg-transparent text-xs text-zinc-200 outline-none">
              {SPEEDS.map((s) => <option key={s} value={s} className="bg-[#171124]">{s}×</option>)}
            </select>
          </div>
          {recitation && <audio ref={audioRef} src={recitation} onEnded={() => setPlaying(false)} />}
        </div>

        {/* Reading controls */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 text-xs muted"><Type className="h-4 w-4" /> Text size
            <input type="range" min="18" max="38" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-24" />
          </div>
          <div className="flex items-center gap-2 text-xs muted"><Languages className="h-4 w-4" /> Translate to
            <select value={translationLang} onChange={(e) => handleTranslate(e.target.value)} className="rounded-lg border border-white/15 bg-[#171124] px-2 py-1 text-xs text-zinc-200 outline-none">
              <option value="">Original</option>
              {TARGET_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        {/* Poem body */}
        <div className="py-4" style={{ fontSize: `${fontSize}px` }}>
          {lines.map((line, i) => (
            <p key={i} className={`${scriptClass} ${theme === 'sepia' ? 'text-[#2b2118]' : 'text-zinc-100'} ${line.trim() === '' ? 'my-4' : 'my-1'}`}>
              {line.split(/(\s+)/).map((token, j) => {
                if (/^\s+$/.test(token)) return token
                const clean = cleanToken(token)
                return (
                  <span key={j} className={`poem-word ${activeWord === clean ? 'active' : ''}`} onClick={() => handleWord(token)} title="Tap for meaning">
                    {token}
                  </span>
                )
              })}
            </p>
          ))}
        </div>

        <p className={`mt-4 text-xs italic ${theme === 'sepia' ? 'text-amber-900/60' : 'text-zinc-500'}`}>
          <Sparkles className="mr-1 inline h-3.5 w-3.5" /> Tap any word to explore its meaning, synonyms and translation.
        </p>

        {/* Translation panel */}
        {translationLang && (
          <div className={`mt-6 rounded-xl border p-5 ${theme === 'sepia' ? 'border-amber-900/20 bg-amber-900/5' : 'border-violet-400/20 bg-violet-500/5'}`}>
            <div className="mb-3 flex items-center justify-between">
              <Badge tone="violet"><Languages className="h-3 w-3" /> {translationLang} Translation</Badge>
              {translation?.source && <span className="text-[10px] uppercase tracking-wider text-zinc-500">{translation.source}</span>}
            </div>
            {translating ? <div className="flex items-center gap-2 text-sm muted"><Loader2 className="h-4 w-4 animate-spin" /> Translating with care…</div>
              : <div className={`whitespace-pre-line text-base leading-relaxed ${theme === 'sepia' ? 'text-[#2b2118]' : 'text-zinc-200'}`}>{translation?.translation}</div>}
          </div>
        )}

        {/* Word glossary */}
        {(glossary || glossaryLoading) && (
          <div className={`mt-6 rounded-xl border p-5 ${theme === 'sepia' ? 'border-amber-900/20 bg-white/50' : 'border-amber-300/25 bg-gradient-to-br from-amber-400/10 to-violet-500/10'}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <BookMarked className="h-4 w-4 text-amber-300" />
                  <h4 className="font-serif text-2xl font-semibold text-white">{glossary?.word || activeWord}</h4>
                  {glossary?.partOfSpeech && <Badge tone="muted">{glossary.partOfSpeech}</Badge>}
                </div>
                {glossary?.pronunciation && <p className="mt-1 text-xs muted">{glossary.pronunciation}</p>}
              </div>
              <button onClick={() => { setGlossary(null); setActiveWord(null) }} className="text-zinc-400 hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            {glossaryLoading ? <div className="mt-3 flex items-center gap-2 text-sm muted"><Loader2 className="h-4 w-4 animate-spin" /> Looking up meaning…</div> : (
              <div className="mt-4 space-y-3 text-sm">
                <p className="text-zinc-100">{glossary.meaning}</p>
                {glossary.simple && <p className="muted">In simple words: {glossary.simple}</p>}
                {glossary.hindi && <p className="font-devanagari text-amber-200">{glossary.hindi}</p>}
                {glossary.synonyms?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {glossary.synonyms.map((s) => <span key={s} className="badge bg-white/5 text-zinc-200">{s}</span>)}
                  </div>
                )}
                {glossary.context && <p className="border-l-2 border-violet-400/50 pl-3 text-xs italic muted">{glossary.context}</p>}
                {glossary.translation && (
                  <div className="flex flex-wrap gap-3 text-xs text-violet-200">
                    {Object.entries(glossary.translation).map(([k, v]) => <span key={k}><b className="uppercase">{k}:</b> {v}</span>)}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {focus && <div className="mt-8 text-center"><Button variant="ghost" onClick={() => setFocus(false)}>Exit Reading Mode (Esc)</Button></div>}
      </div>
    </div>
  )
}
