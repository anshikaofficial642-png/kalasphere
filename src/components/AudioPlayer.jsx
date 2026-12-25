import { useEffect, useRef, useState } from 'react'
import { Play, Pause, Volume2, VolumeX, Download, RotateCcw, Gauge } from 'lucide-react'

export default function AudioPlayer({ src, title = 'Recitation', allowDownload = false, compact = false }) {
  const ref = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [volume, setVolume] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    if (!ref.current) return
    ref.current.playbackRate = speed
    ref.current.volume = muted ? 0 : volume
  }, [speed, volume, muted])

  useEffect(() => {
    setPlaying(false); setProgress(0)
  }, [src])

  function toggle() {
    const a = ref.current
    if (!a) return
    if (playing) { a.pause(); setPlaying(false) }
    else { a.play().then(() => setPlaying(true)).catch(() => setPlaying(false)) }
  }

  const fmt = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`

  return (
    <div className={`rounded-2xl border border-violet-400/20 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent ${compact ? 'p-3' : 'p-4 sm:p-5'}`}>
      <audio
        ref={ref} src={src || '/audio/recitation-1.wav'} preload="metadata"
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => setPlaying(false)}
      />
      <div className="flex items-center gap-3">
        <button onClick={toggle} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 text-white shadow-glow hover:scale-105 transition">
          {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current ml-0.5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{title}</p>
          <p className="text-[11px] text-zinc-400">{playing ? 'Now playing · creator recitation' : 'Creator audio recitation'}</p>
        </div>
        {allowDownload && src && (
          <a href={src} download className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:text-white hover:border-violet-400/50" title="Download recitation"><Download className="h-4 w-4" /></a>
        )}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="text-[11px] tabular-nums text-zinc-400">{fmt(progress)}</span>
        <input type="range" min="0" max={duration || 5} step="0.05" value={Math.min(progress, duration || 5)} onChange={(e) => { if (ref.current) ref.current.currentTime = Number(e.target.value); setProgress(Number(e.target.value)) }} className="h-1.5 flex-1 cursor-pointer accent-violet-400" />
        <span className="text-[11px] tabular-nums text-zinc-400">{fmt(duration)}</span>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gauge className="h-3.5 w-3.5 text-zinc-500" />
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-zinc-200 outline-none">
            {[0.75, 1, 1.25, 1.5, 2].map((s) => <option key={s} value={s} className="bg-coal">{s}×</option>)}
          </select>
          <button onClick={() => { if (ref.current) ref.current.currentTime = 0; setProgress(0) }} className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:text-white" title="Restart"><RotateCcw className="h-3.5 w-3.5" /></button>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMuted(!muted)} className="text-zinc-400 hover:text-white">{muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}</button>
          <input type="range" min="0" max="1" step="0.05" value={muted ? 0 : volume} onChange={(e) => { setVolume(Number(e.target.value)); setMuted(false) }} className="h-1 w-20 cursor-pointer accent-violet-400" />
        </div>
      </div>
    </div>
  )
}
