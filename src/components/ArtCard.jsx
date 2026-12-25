import { Link } from 'react-router-dom'
import { Heart, Bookmark, Lock, Play, Eye, Share2, Feather, Music2, Camera, Palette, BookOpen, Clapperboard, Sparkles, Hammer, Shapes } from 'lucide-react'
import { compact, categoryLabel, shareUrl } from '../utils/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { endpoints } from '../services/api'
import { useState } from 'react'

const ICONS = { poetry: Feather, paintings: Palette, photography: Camera, music: Music2, stories: BookOpen, dance: Sparkles, digital: Sparkles, films: Clapperboard, crafts: Hammer, other: Shapes }

export default function ArtCard({ art, wide = false, onUpdate }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [liked, setLiked] = useState(Boolean(art.liked))
  const [bookmarked, setBookmarked] = useState(Boolean(art.bookmarked))
  const [busy, setBusy] = useState(false)
  const Icon = ICONS[art.category_id] || Sparkles

  async function toggleLike(e) {
    e.preventDefault(); e.stopPropagation()
    if (!user) return toast('Sign in to like creations.', 'info')
    if (busy) return
    setBusy(true)
    try {
      const res = liked ? await endpoints.unlike(art.id) : await endpoints.like(art.id)
      setLiked(res.liked)
      art.likes_count = res.likes_count
      onUpdate?.()
      toast(res.liked ? 'Added to Liked Content' : 'Removed from Liked Content')
    } catch (err) { toast(err.message, 'error') } finally { setBusy(false) }
  }

  async function toggleBookmark(e) {
    e.preventDefault(); e.stopPropagation()
    if (!user) return toast('Sign in to save artwork.', 'info')
    setBookmarked(!bookmarked)
    try {
      if (bookmarked) await endpoints.unbookmark(art.id)
      else await endpoints.bookmark(art.id)
      toast(bookmarked ? 'Removed from Saved Artwork' : 'Saved to your collection')
    } catch (err) { setBookmarked(bookmarked); toast(err.message, 'error') }
  }

  function share(e) {
    e.preventDefault(); e.stopPropagation()
    navigator.clipboard?.writeText(shareUrl(`/art/${art.id}`))
    toast('Link copied to clipboard.', 'info')
  }

  return (
    <Link to={`/art/${art.id}`} className={`group relative block overflow-hidden rounded-2xl border border-white/10 bg-coal card-hover ${wide ? 'w-[290px] sm:w-[330px] shrink-0' : ''}`}>
      <div className="relative aspect-[4/3] overflow-hidden bg-plum">
        <img src={art.cover_image} alt={art.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className="badge bg-black/55 backdrop-blur border border-white/15 text-zinc-100"><Icon className="h-3 w-3" />{categoryLabel(art.category_id).split(' ')[0]}</span>
          {art.access === 'premium' ? (
            <span className="badge bg-amber-500/20 backdrop-blur border border-amber-300/30 text-amber-200"><Lock className="h-3 w-3" />Premium</span>
          ) : (
            <span className="badge bg-emerald-500/20 backdrop-blur border border-emerald-300/30 text-emerald-200">Free</span>
          )}
        </div>
        {art.language && <span className="absolute right-3 top-3 badge bg-black/55 backdrop-blur border border-white/15 text-zinc-200">{art.language}</span>}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-ink shadow-glow"><Play className="h-5 w-5 fill-current ml-0.5" /></span>
        </div>
        <div className="absolute bottom-3 right-3 flex gap-1.5 opacity-0 transition group-hover:opacity-100">
          <button onClick={toggleLike} title="Like" className={`rounded-full p-2 backdrop-blur border ${liked ? 'bg-rose-500/80 border-rose-300/50 text-white' : 'bg-black/60 border-white/20 text-white hover:bg-rose-500/70'}`}><Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} /></button>
          <button onClick={toggleBookmark} title="Save" className={`rounded-full p-2 backdrop-blur border ${bookmarked ? 'bg-violet-500/80 border-violet-300/50 text-white' : 'bg-black/60 border-white/20 text-white hover:bg-violet-500/70'}`}><Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} /></button>
          <button onClick={share} title="Share" className="rounded-full p-2 bg-black/60 backdrop-blur border border-white/20 text-white hover:bg-white/20"><Share2 className="h-4 w-4" /></button>
        </div>
      </div>
      <div className="p-3.5">
        <h3 className="line-clamp-1 font-semibold text-white group-hover:text-violet-200 transition">{art.title}</h3>
        <p className="mt-0.5 text-xs text-zinc-400">by <span className="text-zinc-200">{art.creator_name || 'Artist'}</span> · {categoryLabel(art.category_id)}</p>
        <div className="mt-2.5 flex items-center gap-3 text-[11px] text-zinc-500">
          <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{compact(art.views)}</span>
          <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{compact(art.likes_count)}</span>
          {art.metadata?.duration && <span>{art.metadata.duration}</span>}
          {art.locked && <span className="ml-auto text-amber-300/80">Subscribe to unlock</span>}
        </div>
      </div>
    </Link>
  )
}
