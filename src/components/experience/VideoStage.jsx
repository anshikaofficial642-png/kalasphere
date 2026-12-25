import { useEffect, useState } from 'react'
import { Play, Pause, Film, Clock, Sparkles, Lock } from 'lucide-react'
import { Badge, Button } from '../ui/Primitives'
import LockedCard from './LockedCard'

export default function VideoStage({ artwork, creator, onSubscribe, label = 'Play full performance', compact = false }) {
  const locked = Boolean(artwork?.locked)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const videoUrl = !locked && artwork?.media_url && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(artwork.media_url) ? artwork.media_url : null

  useEffect(() => { setPlaying(false); setProgress(0) }, [artwork?.id])
  useEffect(() => {
    if (!playing || videoUrl) return
    const id = setInterval(() => setProgress((p) => (p >= 100 ? (setPlaying(false), 0) : p + 2)), 450)
    return () => clearInterval(id)
  }, [playing, videoUrl])

  const credits = [creator?.stage_name || creator?.full_name || 'Artist', artwork?.metadata?.year, artwork?.category_id === 'dance' ? 'Choreography & performance' : 'Direction & cinematography'].filter(Boolean).join(' · ')

  return (
    <div className="space-y-5">
      <div className="panel overflow-hidden">
        <div className={`relative flex items-center justify-center overflow-hidden bg-[#09070f] ${compact ? 'min-h-[280px]' : 'min-h-[360px] sm:min-h-[520px]'}`}>
          {videoUrl ? (
            <video src={videoUrl} poster={artwork?.cover_image} controls className="h-full max-h-[70vh] w-full object-contain" />
          ) : (
            <>
              <img src={artwork?.cover_image} alt={artwork?.title} className={`absolute inset-0 h-full w-full object-cover ${locked ? 'paywall-blur' : 'brightness-75'}`} />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-ink/40" />
              <div className="relative z-10 flex max-w-md flex-col items-center px-6 text-center">
                {locked ? (
                  <>
                    <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-amber-300/40 bg-amber-400/15 text-amber-200"><Lock className="h-7 w-7" /></span>
                    <h3 className="font-serif text-2xl font-semibold text-white sm:text-3xl">{artwork?.title}</h3>
                    <p className="mt-2 text-sm text-zinc-300">This {artwork?.category_id === 'dance' ? 'performance' : 'film'} is reserved for subscribers.</p>
                    <Button variant="gold" className="mt-5" onClick={onSubscribe}><Sparkles className="h-4 w-4" />{label}</Button>
                    <span className="mt-3 text-[11px] text-amber-200/70">Subscribe to unlock full playback &amp; credits</span>
                  </>
                ) : playing ? (
                  <div className="w-full">
                    <Badge tone="violet"><Film className="h-3 w-3" />Preview stage</Badge>
                    <h3 className="mt-4 font-serif text-2xl font-semibold text-white">{artwork?.title}</h3>
                    <p className="mt-2 text-xs text-zinc-300">Demo preview is playing — the full {artwork?.category_id === 'dance' ? 'performance' : 'film'} streams from the creator’s media vault.</p>
                    <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet-400 via-pink-400 to-gold transition-all" style={{ width: `${progress}%` }} />
                    </div>
                    <Button variant="ghost" className="mt-5 !py-2 !text-xs" onClick={() => setPlaying(false)}><Pause className="h-4 w-4" />Pause preview</Button>
                  </div>
                ) : (
                  <>
                    <button onClick={() => setPlaying(true)} className="group flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-white/95 text-ink shadow-glow transition hover:scale-105">
                      <Play className="ml-1 h-8 w-8 fill-current" />
                    </button>
                    <h3 className="mt-5 font-serif text-2xl font-semibold text-white">{label}</h3>
                    <p className="mt-2 text-sm text-zinc-300">{artwork?.metadata?.duration ? `${artwork.metadata.duration} · ` : ''}Preview stage with poster art</p>
                  </>
                )}
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
                <Badge tone="muted"><Clock className="h-3 w-3" />{artwork?.metadata?.duration || 'Full length'}</Badge>
                {artwork?.category_id === 'dance' && <Badge tone="rose">Stage performance</Badge>}
              </div>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4 text-xs text-zinc-400">
          <span><strong className="text-zinc-200">Credits</strong> · {credits}</span>
          {!locked && !videoUrl && <span className="text-zinc-500">Simulated preview player · No external video linked</span>}
        </div>
      </div>
      {locked && <LockedCard artwork={artwork} creator={creator} onSubscribe={onSubscribe} />}
    </div>
  )
}
