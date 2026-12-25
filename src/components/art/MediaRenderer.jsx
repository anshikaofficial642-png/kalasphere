import { useState } from 'react'
import { ZoomIn, ZoomOut, Volume2, ListOrdered, CheckCircle2, BookOpen, Gauge, Image as ImageIcon } from 'lucide-react'
import { PoemReader } from '../poetry/PoemReader'
import { Badge } from '../ui/Primitives'

function SpeedSelect({ value, onChange }) {
  return (
    <label className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-zinc-300">
      <Gauge className="h-3.5 w-3.5" />
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className="bg-transparent outline-none">
        {[0.75, 1, 1.25, 1.5, 2].map((s) => <option key={s} value={s} className="bg-[#171124]">{s}×</option>)}
      </select>
    </label>
  )
}

export function MediaRenderer({ artwork, creator }) {
  const [zoom, setZoom] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [chapter, setChapter] = useState(0)
  const meta = artwork.metadata || {}

  if (artwork.type === 'poem' || artwork.category_id === 'poetry') {
    return <PoemReader artwork={artwork} creator={creator} />
  }

  if (artwork.type === 'story' || meta.chapters?.length) {
    const chapters = Array.isArray(meta.chapters) ? meta.chapters : []
    const current = chapters[chapter]
    return (
      <div className="panel p-6 sm:p-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Badge tone="violet"><BookOpen className="h-3 w-3" /> Story Reader</Badge>
          {chapters.length > 1 && (
            <div className="flex gap-1.5">
              {chapters.map((c, i) => (
                <button key={i} onClick={() => setChapter(i)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${chapter === i ? 'bg-violet-600 text-white' : 'bg-white/5 text-zinc-400 hover:text-white'}`}>
                  {c.title || `Part ${i + 1}`}
                </button>
              ))}
            </div>
          )}
        </div>
        {current ? (
          <article className="mx-auto max-w-2xl">
            <h3 className="mb-5 font-serif text-3xl text-white">{current.title}</h3>
            <div className="poem-text whitespace-pre-line text-lg text-zinc-200">{current.text}</div>
            <div className="mt-8 flex justify-between">
              <button disabled={chapter === 0} onClick={() => setChapter((c) => c - 1)} className="btn-ghost disabled:opacity-40">← Previous</button>
              <button disabled={chapter >= chapters.length - 1} onClick={() => setChapter((c) => c + 1)} className="btn-primary disabled:opacity-40">Next →</button>
            </div>
          </article>
        ) : <p className="poem-text whitespace-pre-line text-lg text-zinc-200">{artwork.content}</p>}
      </div>
    )
  }

  if (artwork.type === 'music') {
    return (
      <div className="panel overflow-hidden">
        <div className="relative aspect-[16/7] bg-plum">
          <img src={artwork.cover_image} alt={artwork.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120e1b] via-transparent to-transparent" />
        </div>
        <div className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-violet-200"><Volume2 className="h-4 w-4" /> {meta.album || 'Original Audio'} · {meta.duration || 'Track'}</div>
            <SpeedSelect value={speed} onChange={setSpeed} />
          </div>
          {artwork.media_url
            ? <audio controls src={artwork.media_url} onLoadedMetadata={(e) => { e.currentTarget.playbackRate = speed }} className="w-full" />
            : <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm muted">Audio preview will appear here once uploaded.</div>}
          {meta.lyrics && <div className="poem-text whitespace-pre-line rounded-xl bg-white/[0.03] p-5 text-lg text-zinc-200">{meta.lyrics}</div>}
        </div>
      </div>
    )
  }

  if (artwork.type === 'video' || artwork.type === 'tutorial' || artwork.media_url?.match(/\.(mp4|webm)$/i)) {
    return (
      <div className="panel overflow-hidden">
        <div className="relative aspect-video bg-black">
          {artwork.media_url?.match(/\.(mp4|webm)$/i)
            ? <video controls src={artwork.media_url} onLoadedMetadata={(e) => { e.currentTarget.playbackRate = speed }} className="h-full w-full" />
            : <img src={artwork.cover_image} alt={artwork.title} className="h-full w-full object-cover opacity-70" />}
          {!artwork.media_url?.match(/\.(mp4|webm)$/i) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
              <Badge tone="gold">Premium Stream</Badge>
              <p className="text-sm text-zinc-300">Video playback unlocks with your subscription.</p>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <span className="text-sm muted">{meta.duration ? `Duration ${meta.duration}` : 'Performance'}</span>
          <SpeedSelect value={speed} onChange={setSpeed} />
        </div>
        {artwork.type === 'tutorial' && (
          <div className="grid gap-6 border-t border-white/10 p-6 md:grid-cols-2">
            {meta.materials?.length > 0 && (
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-amber-200"><CheckCircle2 className="h-4 w-4" /> Materials</h4>
                <ul className="space-y-1.5 text-sm muted">{meta.materials.map((m, i) => <li key={i}>• {m}</li>)}</ul>
              </div>
            )}
            {meta.steps?.length > 0 && (
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-violet-200"><ListOrdered className="h-4 w-4" /> Steps</h4>
                <ol className="space-y-2 text-sm muted">{meta.steps.map((s, i) => <li key={i}><b className="text-zinc-200">{i + 1}.</b> {s}</li>)}</ol>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  // Visual artworks (paintings, photography, digital art, other)
  const details = Object.entries(meta).filter(([, v]) => v && typeof v !== 'object' && !['chapters', 'steps', 'materials', 'lyrics', 'preview'].includes(v[0]))
  return (
    <div className="space-y-4">
      <div className={`panel relative overflow-hidden ${zoom ? 'cursor-zoom-out' : 'cursor-zoom-in'}`} onClick={() => setZoom((z) => !z)}>
        <div className={zoom ? 'overflow-auto' : ''}>
          <img src={artwork.cover_image} alt={artwork.title} className={`w-full object-contain transition-all duration-300 ${zoom ? 'max-w-none scale-125' : 'max-h-[72vh]'}`} />
        </div>
        <button className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs text-zinc-200 backdrop-blur">
          {zoom ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}{zoom ? 'Zoom out' : 'Inspect detail'}
        </button>
      </div>
      {details.length > 0 && (
        <div className="panel flex flex-wrap gap-x-8 gap-y-3 p-5 text-xs">
          {details.map(([k, v]) => (
            <div key={k}><span className="uppercase tracking-wider text-zinc-500">{k}: </span><span className="text-zinc-200">{String(v)}</span></div>
          ))}
          <span className="ml-auto flex items-center gap-1 text-zinc-500"><ImageIcon className="h-3.5 w-3.5" /> High-resolution view</span>
        </div>
      )}
    </div>
  )
}
