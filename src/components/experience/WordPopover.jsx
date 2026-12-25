import { BookOpen, Languages, Sparkles, X, Quote } from 'lucide-react'
import { Badge } from '../ui/Primitives'

const SOURCE_TONE = {
  dictionary: 'green',
  gemini: 'violet',
  'demo-fallback': 'gold',
}
const SOURCE_LABEL = {
  dictionary: 'Curated dictionary',
  gemini: 'Gemini AI',
  'demo-fallback': 'Demo glossary',
}

function Row({ label, children }) {
  if (!children) return null
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">{label}</p>
      <div className="mt-1 text-sm leading-relaxed text-zinc-200">{children}</div>
    </div>
  )
}

export default function WordPopover({ word, info, loading, error, onClose, onWordClick }) {
  const source = info?.source || 'dictionary'
  const translation = info?.translation || {}
  const synonyms = Array.isArray(info?.synonyms) ? info.synonyms : []

  return (
    <div className="panel animate-fadeUp p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-serif text-3xl font-semibold text-gold">{info?.word || word || 'Word meaning'}</h4>
            {info?.partOfSpeech && <Badge tone="muted">{info.partOfSpeech}</Badge>}
          </div>
          {info?.pronunciation && <p className="mt-1 font-mono text-xs text-zinc-400">{info.pronunciation}</p>}
        </div>
        <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white" title="Close word meaning"><X className="h-5 w-5" /></button>
      </div>

      {loading ? (
        <div className="flex items-center gap-3 py-6 text-sm text-zinc-400">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-violet-400 border-t-transparent" />
          Looking up “{word}” in context…
        </div>
      ) : error ? (
        <p className="py-5 text-sm text-rose-300">{error}</p>
      ) : info ? (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={SOURCE_TONE[source] || 'gold'}><Sparkles className="h-3 w-3" />{SOURCE_LABEL[source] || source}</Badge>
            <span className="text-[11px] text-zinc-500">Tap another highlighted word to explore it</span>
          </div>

          <Row label="Meaning">{info.meaning}</Row>
          <Row label="Simple explanation">{info.simple}</Row>
          <Row label="Hindi explanation">{info.hindi}</Row>
          {synonyms.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Synonyms</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {synonyms.map((s) => (
                  <button key={s} onClick={() => onWordClick?.(s)} className="rounded-full border border-violet-400/25 bg-violet-500/10 px-2.5 py-1 text-xs text-violet-200 transition hover:border-violet-400/60 hover:bg-violet-500/20">{s}</button>
                ))}
              </div>
            </div>
          )}
          {info.context && (
            <Row label="Contextual meaning">
              <span className="flex items-start gap-2"><Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300/70" />{info.context}</span>
            </Row>
          )}
          {(translation.hi || translation.ur || translation.en) && (
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500"><Languages className="h-3 w-3" />Translation</p>
              <div className="grid grid-cols-3 gap-2">
                {[['hi', 'Hindi'], ['ur', 'Urdu'], ['en', 'English']].map(([k, label]) => (
                  <div key={k} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
                    <p className="mt-0.5 text-sm text-zinc-100">{translation[k] || '—'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="flex items-center gap-1.5 border-t border-white/10 pt-3 text-[11px] text-zinc-500"><BookOpen className="h-3.5 w-3.5" />Word meanings use the poem’s context — never locked premium text.</p>
        </div>
      ) : (
        <p className="py-5 text-sm text-zinc-400">Choose a highlighted word or select text in the poem to see its meaning, synonyms and translation.</p>
      )}
    </div>
  )
}
