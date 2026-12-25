import { useEffect, useState } from 'react'
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Bookmark, Share2, Download, Image as ImageIcon } from 'lucide-react'
import { Modal, Badge, Button } from '../ui/Primitives'
import { getArtworkMedia } from './compat'
import LockedCard from './LockedCard'

const META_FIELDS = [
  ['medium', 'Medium'], ['dimensions', 'Dimensions'], ['year', 'Year'],
  ['camera', 'Camera / Settings'], ['location', 'Location'], ['software', 'Software'],
]

export default function ImageViewer({ artwork, creator, onSubscribe, onBookmark, bookmarked, onShare }) {
  const [zoom, setZoom] = useState(1)
  const [lightbox, setLightbox] = useState(false)
  const [lightboxZoom, setLightboxZoom] = useState(1)
  const [src, setSrc] = useState(artwork?.cover_image || '')
  const locked = Boolean(artwork?.locked)

  useEffect(() => {
    setZoom(1); setLightbox(false); setLightboxZoom(1); setSrc(artwork?.cover_image || '')
    if (!locked && artwork?.id) {
      let active = true
      getArtworkMedia(artwork).then((url) => { if (active && url) setSrc(url) })
      return () => { active = false }
    }
  }, [artwork?.id, artwork?.cover_image, locked])

  const metadata = artwork?.metadata || {}
  const metaRows = META_FIELDS.map(([key, label]) => [label, metadata[key]]).filter(([, value]) => Boolean(value))
  const zoomBy = (delta, setter, current) => setter(Math.min(3, Math.max(1, Number((current + delta).toFixed(2)))))
  const reset = () => { setZoom(1); setLightboxZoom(1) }

  const controls = (value, setter) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <button onClick={() => zoomBy(-0.25, setter, value)} disabled={value <= 1} className="rounded-lg border border-white/15 bg-black/50 p-2 text-white backdrop-blur transition hover:border-violet-400/60 disabled:opacity-40" title="Zoom out"><ZoomOut className="h-4 w-4" /></button>
      <span className="min-w-[46px] text-center font-mono text-xs text-zinc-200">{Math.round(value * 100)}%</span>
      <button onClick={() => zoomBy(0.25, setter, value)} disabled={value >= 3} className="rounded-lg border border-white/15 bg-black/50 p-2 text-white backdrop-blur transition hover:border-violet-400/60 disabled:opacity-40" title="Zoom in"><ZoomIn className="h-4 w-4" /></button>
      <button onClick={reset} className="rounded-lg border border-white/15 bg-black/50 p-2 text-white backdrop-blur transition hover:border-violet-400/60" title="Reset zoom"><RotateCcw className="h-4 w-4" /></button>
      {!locked && <button onClick={() => { setLightbox(true); setLightboxZoom(zoom) }} className="rounded-lg border border-white/15 bg-black/50 p-2 text-white backdrop-blur transition hover:border-violet-400/60" title="Full-screen viewer"><Maximize2 className="h-4 w-4" /></button>}
    </div>
  )

  return (
    <div className="space-y-5">
      <div className="panel overflow-hidden">
        <div className="relative flex min-h-[320px] items-center justify-center overflow-auto bg-[#0c0914] sm:min-h-[520px]">
          <div className="relative overflow-auto p-4 sm:p-6" style={{ maxHeight: '72vh' }}>
            <img
              src={src || artwork?.cover_image}
              alt={artwork?.title}
              className={`max-w-none rounded-lg object-contain transition-transform duration-200 ${locked ? 'paywall-blur scale-105' : ''}`}
              style={{
                width: locked ? 'min(80vw, 640px)' : `${zoom * 100}%`,
                maxWidth: locked ? 'min(80vw, 640px)' : 'none',
                transform: locked ? undefined : `scale(${zoom})`,
              }}
            />
          </div>
          {locked && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/50">
              <Badge tone="gold">Full-resolution preview locked</Badge>
            </div>
          )}
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3">
            <Badge tone="muted"><ImageIcon className="h-3 w-3" />{locked ? 'Preview' : 'High-resolution viewer'} · {artwork?.category_id === 'photography' ? 'Full-screen ready' : 'Zoom to inspect detail'}</Badge>
            {!locked && controls(zoom, setZoom)}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5">
          <p className="text-xs text-zinc-400">{locked ? 'Subscribe to view the original in full detail' : 'Use zoom or full-screen to study brushwork, texture and composition'}</p>
          <div className="flex flex-wrap items-center gap-2">
            {!locked && artwork?.allow_download && src && (
              <a href={src} download className="btn-ghost !px-3 !py-2 text-xs"><Download className="h-3.5 w-3.5" />Download</a>
            )}
            <Button variant="ghost" size="sm" onClick={onBookmark} className={bookmarked ? '!border-violet-400/60 !text-violet-200' : ''}>
              <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />{bookmarked ? 'Saved' : 'Save'}
            </Button>
            <Button variant="ghost" size="sm" onClick={onShare}><Share2 className="h-3.5 w-3.5" />Share</Button>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="panel p-5 sm:p-6">
          <h3 className="mb-4 font-serif text-2xl font-semibold text-white">About this work</h3>
          <p className="text-sm leading-relaxed text-zinc-300">{artwork?.description}</p>
          {artwork?.tags?.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {artwork.tags.map((t) => <Badge key={t} tone="muted">#{t}</Badge>)}
            </div>
          )}
        </div>
        <div className="panel p-5 sm:p-6">
          <h3 className="mb-4 font-serif text-2xl font-semibold text-white">Details &amp; metadata</h3>
          {metaRows.length ? (
            <dl className="space-y-3">
              {metaRows.map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 border-b border-white/[0.06] pb-2.5 text-sm last:border-0">
                  <dt className="text-zinc-500">{label}</dt>
                  <dd className="text-right text-zinc-100">{value}</dd>
                </div>
              ))}
            </dl>
          ) : <p className="text-sm text-zinc-400">The artist has not added technical notes for this piece.</p>}
          {creator && (
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <img src={creator.avatar || '/art/av-1.svg'} alt="" className="h-10 w-10 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-zinc-500">Artist portfolio</p>
                <p className="truncate text-sm font-medium text-white">{creator.stage_name || creator.full_name}</p>
              </div>
              {creator.portfolio && /^https?:\/\//i.test(creator.portfolio) && <a href={creator.portfolio} target="_blank" rel="noreferrer" className="text-xs font-medium text-violet-300 hover:text-white">Visit ↗</a>}
            </div>
          )}
        </div>
      </div>

      {locked && <LockedCard artwork={artwork} creator={creator} onSubscribe={onSubscribe} />}

      <Modal open={lightbox} onClose={() => setLightbox(false)} title={artwork?.title} wide>
        <div className="relative flex min-h-[50vh] items-center justify-center overflow-auto rounded-xl bg-black/70">
          <img src={src || artwork?.cover_image} alt={artwork?.title} className="max-w-none rounded-lg object-contain transition-transform duration-200" style={{ transform: `scale(${lightboxZoom})` }} />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-xl border border-white/15 bg-black/75 px-3 py-2 backdrop-blur">
            {controls(lightboxZoom, setLightboxZoom)}
          </div>
        </div>
      </Modal>
    </div>
  )
}
