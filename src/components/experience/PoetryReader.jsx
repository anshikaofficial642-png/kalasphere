import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Headphones, Languages, Maximize2, Minimize2, Type, Volume2, X, Sparkles, Loader2 } from 'lucide-react'
import AudioPlayer from '../AudioPlayer'
import { useToast } from '../../context/ToastContext'
import { Badge, Button } from '../ui/Primitives'
import { artworkClass } from '../../lib/constants'
import { getRecitation, getWordMeaning, translateText } from './compat'
import LockedCard from './LockedCard'
import WordPopover from './WordPopover'

const SIZES = {
  small: 'text-lg sm:text-xl',
  medium: 'text-xl sm:text-2xl',
  large: 'text-2xl sm:text-3xl',
  xl: 'text-3xl sm:text-4xl',
}
const TARGETS = ['Hindi', 'English', 'Urdu', 'Sanskrit']

/** Split a line into clickable word spans while preserving punctuation & Indic marks. */
function tokenize(line) {
  return line.split(/(\s+)/).map((chunk, idx) => {
    if (!chunk) return null
    if (/^\s+$/.test(chunk)) return { kind: 'space', text: chunk, key: `s${idx}` }
    const m = chunk.match(/^([^\p{L}\p{M}\p{N}]*)([\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}’'\-]*)(.*)$/u)
    if (!m) return { kind: 'plain', text: chunk, key: `p${idx}` }
    return { kind: 'word', before: m[1], word: m[2], after: m[3], key: `w${idx}` }
  }).filter(Boolean)
}

const cleanWord = (w) => String(w || '').trim().replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '')

export default function PoetryReader({ artwork, creator, onSubscribe, onProgress, progress = 25 }) {
  const { toast } = useToast()
  const [size, setSize] = useState('medium')
  const [readingMode, setReadingMode] = useState(false)
  const [selected, setSelected] = useState('')
  const [wordInfo, setWordInfo] = useState(null)
  const [wordLoading, setWordLoading] = useState(false)
  const [wordError, setWordError] = useState('')
  const [targetLang, setTargetLang] = useState(
    ['Hindi', 'Urdu', 'Sanskrit'].includes(artwork?.language) ? 'English' : 'Hindi'
  )
  const [translation, setTranslation] = useState(null)
  const [translateLoading, setTranslateLoading] = useState(false)
  const [recitation, setRecitation] = useState('')
  const poemRef = useRef(null)

  const locked = Boolean(artwork?.locked)
  const poemText = !locked ? (artwork?.poem || artwork?.content || '') : ''
  const lines = useMemo(
    () => (locked ? String(artwork?.preview || '').split('\n') : poemText.split('\n')),
    [locked, artwork?.preview, poemText]
  )
  const scriptClass = artworkClass(artwork)

  useEffect(() => {
    setWordInfo(null); setSelected(''); setTranslation(null); setWordError(''); setReadingMode(false); setRecitation('')
    onProgress?.(locked ? 10 : 25)
    if (!locked && artwork?.id) {
      let active = true
      getRecitation(artwork.id)
        .then((url) => { if (active && url) setRecitation(url) })
        .catch(() => {})
      return () => { active = false }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artwork?.id, locked])

  useEffect(() => {
    if (!readingMode) return
    const onKey = (e) => { if (e.key === 'Escape') setReadingMode(false) }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [readingMode])

  const lookup = useCallback(async (raw) => {
    const word = cleanWord(raw)
    if (!word || locked || word.length > 45) return
    setSelected(word); setWordInfo(null); setWordError(''); setWordLoading(true)
    try {
      const info = await getWordMeaning(word, poemText.slice(0, 600), artwork.id)
      if (info?.error) throw new Error(info.error)
      setWordInfo(info)
    } catch (err) {
      setWordError(err.message || 'Could not load this word right now.')
    } finally {
      setWordLoading(false)
    }
  }, [artwork?.id, locked, poemText])

  async function handleTranslate(text, scope) {
    if (locked || !text?.trim()) return
    setTranslateLoading(true); setTranslation(null)
    try {
      const res = await translateText(text, targetLang, artwork.id, true)
      setTranslation({ ...res, scope })
      toast(`Translated to ${targetLang}${res?.source === 'demo-fallback' ? ' (demo glossary)' : ''}`, 'info')
    } catch (err) {
      toast(err.message || 'Translation is unavailable right now.', 'error')
    } finally {
      setTranslateLoading(false)
    }
  }

  function handleSelection() {
    const sel = window.getSelection()?.toString().trim()
    if (!sel || sel.length > 60) return
    const first = cleanWord(sel.split(/\s+/)[0] || sel)
    if (first && first !== selected) lookup(first)
  }

  const renderLines = (className) => (
    <div ref={poemRef} className={`${scriptClass} ${className}`} onMouseUp={handleSelection} onTouchEnd={handleSelection}>
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={`gap-${i}`} className="h-5" />
        return (
          <div key={`line-${i}`} className="group relative">
            <p className="inline">
              {locked
                ? line
                : tokenize(line).map((t) => t.kind === 'word' ? (
                  <span key={t.key}>
                    {t.before}
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={() => lookup(t.word)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lookup(t.word) } }}
                      className={`poem-word ${selected.toLowerCase() === t.word.toLowerCase() ? 'active' : ''}`}
                      title={`Meaning of “${t.word}”`}
                    >{t.word}</span>
                    {t.after}
                  </span>
                ) : t.text)}
            </p>
            {!locked && (
              <button
                onClick={() => handleTranslate(line.trim(), `Line ${i + 1}`)}
                className="ml-2 inline-flex translate-y-[-2px] items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-400 opacity-0 transition hover:border-violet-400/50 hover:text-violet-200 group-hover:opacity-100 focus:opacity-100"
                title="Translate this line"
              ><Languages className="h-3 w-3" />Translate</button>
            )}
          </div>
        )
      })}
    </div>
  )

  return (
    <div className="space-y-5">
      {!locked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-400"><Type className="h-3.5 w-3.5" />Text size</span>
            <div className="flex overflow-hidden rounded-lg border border-white/10">
              {Object.entries(SIZES).map(([key]) => (
                <button key={key} onClick={() => setSize(key)} className={`px-2.5 py-1 text-xs font-semibold uppercase transition ${size === key ? 'bg-violet-500/40 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}>{key}</button>
              ))}
            </div>
            <Button variant="subtle" size="sm" onClick={() => setReadingMode(true)}><Maximize2 className="h-3.5 w-3.5" />Reading mode</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Languages className="h-3.5 w-3.5 text-violet-300" />
            <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-zinc-200 outline-none">
              {TARGETS.map((l) => <option key={l} value={l} className="bg-coal">{l}</option>)}
            </select>
            <Button variant="subtle" size="sm" onClick={() => handleTranslate(poemText, 'Full poem')} disabled={translateLoading}>
              {translateLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Translate poem
            </Button>
          </div>
        </div>
      )}

      <div className="panel relative overflow-hidden p-6 sm:p-10">
        <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-pink-500/10 blur-3xl" />
        <div className="relative">
          <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-white/10 pb-4 text-xs text-zinc-400">
            <Badge tone="violet"><BookOpen className="h-3 w-3" />Read &amp; annotate</Badge>
            {artwork?.language && <Badge tone="muted">{artwork.language}</Badge>}
            {artwork?.metadata?.duration && <span className="inline-flex items-center gap-1 text-amber-200/90"><Headphones className="h-3.5 w-3.5" />Recitation · {artwork.metadata.duration}</span>}
            {!locked && <span className="ml-auto hidden text-[11px] text-zinc-500 sm:inline">Click a word or select text for meaning</span>}
          </div>

          <div className="relative">
            {renderLines(`${SIZES[size]} text-zinc-100`)}
            {locked && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#14101f] via-[#14101f]/85 to-transparent" />}
          </div>
          {locked && (
            <p className="mt-4 flex items-center gap-2 text-xs text-amber-200/80"><Sparkles className="h-3.5 w-3.5" />A glimpse of the opening lines — subscribe for the complete poem, recitation and annotations.</p>
          )}
        </div>
      </div>

      {!locked && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <AudioPlayer src={recitation || artwork.media_url} allowDownload={Boolean(artwork.allow_download)} title={`${artwork.title} · Recitation`} />
            {!recitation && !artwork.media_url && (
              <p className="flex items-center gap-2 text-xs text-zinc-500"><Volume2 className="h-3.5 w-3.5" />Audio recitation is not available for this poem yet.</p>
            )}
            {translation && (
              <div className="panel animate-fadeUp p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 font-serif text-xl text-gold"><Languages className="h-4 w-4" />{translation.scope} · {targetLang}</h4>
                  <button onClick={() => setTranslation(null)} className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
                </div>
                <p className="poem-text whitespace-pre-line text-lg text-zinc-200">{translation.translation}</p>
                {translation.source && <p className="mt-3 text-[11px] text-zinc-500">Source: {translation.source}</p>}
              </div>
            )}
            <div className="flex items-center gap-3 px-1 text-xs text-zinc-500">
              <span>Reading progress</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-pink-400 transition-all" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
              </div>
            </div>
          </div>
          <WordPopover
            word={selected}
            info={wordInfo}
            loading={wordLoading}
            error={wordError}
            onClose={() => { setSelected(''); setWordInfo(null); setWordError('') }}
            onWordClick={(w) => lookup(w)}
          />
        </div>
      )}

      {locked && <LockedCard artwork={artwork} creator={creator} onSubscribe={onSubscribe} />}

      {readingMode && !locked && (
        <div className="poem-focus fixed inset-0 z-[95] overflow-y-auto bg-[#08060d]/[0.98] backdrop-blur-2xl">
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#08060d]/85 px-5 py-3 backdrop-blur">
            <div className="flex items-center gap-3">
              <span className="font-serif text-xl text-white">{artwork.title}</span>
              <span className="text-xs text-zinc-500">Reading mode</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex overflow-hidden rounded-lg border border-white/10">
                {Object.entries(SIZES).map(([key]) => (
                  <button key={key} onClick={() => setSize(key)} className={`px-2.5 py-1 text-xs font-semibold uppercase ${size === key ? 'bg-violet-500/40 text-white' : 'text-zinc-400 hover:text-white'}`}>{key}</button>
                ))}
              </div>
              <Button variant="ghost" size="sm" onClick={() => setReadingMode(false)}><Minimize2 className="h-3.5 w-3.5" />Exit</Button>
            </div>
          </div>
          <div className="mx-auto grid max-w-5xl gap-6 px-5 py-10 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="mx-auto w-full max-w-2xl">
              {renderLines(`${SIZES[size]} text-zinc-100`)}
              <p className="mt-10 border-t border-white/10 pt-4 text-center text-xs text-zinc-500">Press Esc or Exit to return · Click any word for its meaning</p>
            </div>
            <div className="lg:sticky lg:top-20 lg:self-start">
              <WordPopover
                word={selected}
                info={wordInfo}
                loading={wordLoading}
                error={wordError}
                onClose={() => { setSelected(''); setWordInfo(null) }}
                onWordClick={(w) => lookup(w)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
