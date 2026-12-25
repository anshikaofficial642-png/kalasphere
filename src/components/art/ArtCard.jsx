import { Link } from 'react-router-dom'
import { Lock, Heart, Eye, Play, Feather, Crown, Sparkles } from 'lucide-react'
import { Badge, EmptyState, PremiumBadge, Skeleton } from '../ui/Primitives'
import { formatCompact, typeLabel } from '../../lib/constants'

export function ArtCard({ artwork, compact = false }) {
  const locked = artwork.locked
  return (
    <Link to={`/art/${artwork.id}`} className="group panel card-hover relative block overflow-hidden">
      <div className={`relative overflow-hidden bg-plum ${compact ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}>
        <img src={artwork.cover_image} alt={artwork.title} loading="lazy" className="art-cover h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0812] via-[#0b0812]/25 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <PremiumBadge free={artwork.access === 'free'} />
          {artwork.editor_pick && <Badge tone="rose"><Sparkles className="h-3 w-3" /> Editor's Pick</Badge>}
          {artwork.language && artwork.language !== 'English' && <Badge tone="muted">{artwork.language}</Badge>}
        </div>
        {locked && (
          <div className="absolute right-3 top-3 rounded-full bg-black/65 p-2 text-amber-300 backdrop-blur">
            <Lock className="h-4 w-4" />
          </div>
        )}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 backdrop-blur-md ring-1 ring-white/30">
            {artwork.type === 'poem' ? <Feather className="h-5 w-5 text-white" /> : <Play className="h-5 w-5 translate-x-0.5 text-white" />}
          </span>
        </div>
        <div className="absolute bottom-3 left-3 right-3">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-amber-200/90">{typeLabel(artwork.type)}</div>
          <h3 className="mt-0.5 truncate font-serif text-xl font-semibold text-white">{artwork.title}</h3>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-zinc-200">{artwork.creator_name}</div>
          <div className="mt-0.5 flex items-center gap-3 text-[11px] text-zinc-500">
            <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{formatCompact(artwork.views)}</span>
            <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{formatCompact(artwork.likes_count)}</span>
          </div>
        </div>
        {locked ? <span className="flex items-center gap-1 rounded-full bg-amber-400/10 px-2 py-1 text-[10px] font-semibold text-amber-200"><Crown className="h-3 w-3" />Unlock</span>
          : <span className="text-[10px] font-medium text-emerald-300">Open access</span>}
      </div>
    </Link>
  )
}

export function ArtGrid({ artworks, loading = false, columns = 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4', emptyTitle, emptyDescription }) {
  if (loading) {
    return <div className={`grid gap-5 ${columns}`}>{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-72 w-full" />)}</div>
  }
  if (!artworks?.length) return <EmptyState title={emptyTitle || 'No artworks found'} description={emptyDescription || 'Try a different category or filter.'} />
  return <div className={`grid gap-5 ${columns}`}>{artworks.map((a) => <ArtCard key={a.id} artwork={a} />)}</div>
}

export function PaywallOverlay({ artwork, creator, plans, onSubscribe }) {
  return (
    <div className="panel relative mt-6 overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-violet-600/20 blur-3xl" />
      <div className="relative grid gap-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <Badge tone="gold"><Crown className="h-3 w-3" /> Premium Creation</Badge>
          <h3 className="mt-3 font-serif text-3xl font-semibold text-white">Unlock the full experience</h3>
          <p className="mt-2 text-sm muted">
            {artwork.preview || 'This creation is exclusive to subscribers.'}
          </p>
          <div className="paywall-blur mt-4 space-y-2 font-serif text-lg text-zinc-300 select-none" aria-hidden="true">
            <p>Every verse, every note, every detail awaits you behind this veil…</p>
            <p>Subscribe once and enjoy the complete collection without limits.</p>
          </div>
        </div>
        <div className="space-y-3">
          {creator && (
            <button onClick={() => onSubscribe({ purpose: 'creator_subscription', creatorId: creator.id })}
              className="w-full rounded-xl border border-violet-400/40 bg-violet-600/15 p-4 text-left transition hover:bg-violet-600/25">
              <div className="text-xs uppercase tracking-wider text-violet-300">Support {creator.stage_name}</div>
              <div className="mt-1 text-lg font-semibold text-white">₹{creator.subscription_price}<span className="text-xs font-normal text-zinc-400"> / month</span></div>
              <div className="mt-1 text-xs muted">All premium work by {creator.stage_name}</div>
            </button>
          )}
          <button onClick={() => onSubscribe({ purpose: 'all_access', plan: 'monthly' })}
            className="w-full rounded-xl border border-amber-300/40 bg-gradient-to-r from-amber-400/15 to-pink-500/10 p-4 text-left transition hover:from-amber-400/25">
            <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-amber-200"><Crown className="h-3.5 w-3.5" /> KALASPHERE All-Access</div>
            <div className="mt-1 text-lg font-semibold text-white">₹{plans?.data?.allAccess?.monthly?.price || 199}<span className="text-xs font-normal text-zinc-400"> / month</span></div>
            <div className="mt-1 text-xs muted">Every eligible creator, one membership</div>
          </button>
          <p className="text-[11px] text-zinc-500">You are never charged twice for content already included in an active subscription.</p>
        </div>
      </div>
    </div>
  )
}
