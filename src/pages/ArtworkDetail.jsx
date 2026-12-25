import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Eye, Heart, Clock, Crown, Sparkles, Globe2 } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { ArtGrid, PaywallOverlay } from '../components/art/ArtCard'
import { MediaRenderer } from '../components/art/MediaRenderer'
import { CheckoutModal } from '../components/commerce/CheckoutModal'
import { CommentThread, SocialBar } from '../components/social/SocialBar'
import { Avatar, Badge, LoadingBlock } from '../components/ui/Primitives'
import { formatCompact, formatDate, typeLabel } from '../lib/constants'

export default function ArtworkDetail() {
  const { id } = useParams()
  const { refreshEntitlements, refreshMe } = useAuth()
  const { data, loading, error, reload } = useFetch(`/artworks/${encodeURIComponent(id)}`)
  const { data: plans } = useFetch('/membership/plans')
  const [checkout, setCheckout] = useState(null)

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [id])

  const onPaymentSuccess = useCallback(async () => {
    await refreshMe()
    await refreshEntitlements()
    reload()
  }, [refreshMe, refreshEntitlements, reload])

  if (loading) return <LoadingBlock label="Opening the creation…" />
  if (error || !data?.data) {
    return <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="font-serif text-4xl text-white">Artwork unavailable</h1><p className="mt-2 muted">{error?.message}</p><Link to="/explore" className="btn-primary mt-6 inline-flex">Explore art</Link></div>
  }

  const artwork = data.data
  const creator = data.creator
  const related = data.related || []

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link to={artwork.category_id === 'poetry' ? '/category/poetry' : `/category/${artwork.category_id}`} className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to gallery
      </Link>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="violet">{typeLabel(artwork.type)}</Badge>
            {artwork.access === 'premium' ? <Badge tone="gold"><Crown className="h-3 w-3" /> Premium</Badge> : <Badge tone="green">Free</Badge>}
            {artwork.language && <Badge tone="muted"><Globe2 className="h-3 w-3" /> {artwork.language}</Badge>}
            {artwork.editor_pick && <Badge tone="rose"><Sparkles className="h-3 w-3" /> Editor's Pick</Badge>}
          </div>
          <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight text-white sm:text-5xl">{artwork.title}</h1>
          <p className="mt-2 text-sm muted">{artwork.description}</p>
          <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-zinc-400">
            <span className="flex items-center gap-1.5"><Eye className="h-3.5 w-3.5" /> {formatCompact(artwork.views)} views</span>
            <span className="flex items-center gap-1.5"><Heart className="h-3.5 w-3.5" /> {formatCompact(artwork.likes_count)} likes</span>
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {formatDate(artwork.published_at)}</span>
          </div>
        </div>
        {creator && (
          <Link to={`/creator/${creator.id}`} className="panel card-hover flex items-center gap-3 p-3 pr-5">
            <Avatar src={creator.avatar} name={creator.stage_name} />
            <div>
              <div className="text-[10px] uppercase tracking-widest text-zinc-500">Created by</div>
              <div className="font-serif text-xl text-white">{creator.stage_name}</div>
              <div className="text-xs text-amber-200">₹{creator.subscription_price}/mo · {formatCompact(creator.followers_count)} followers</div>
            </div>
          </Link>
        )}
      </div>

      <div className="mt-7">
        {artwork.locked ? (
          <>
            <div className="panel relative overflow-hidden">
              <img src={artwork.cover_image} alt={artwork.title} className="h-56 w-full object-cover opacity-40 sm:h-72" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#14101f] via-[#14101f]/60 to-transparent" />
              {artwork.preview && (
                <div className="absolute bottom-5 left-5 right-5">
                  <span className="badge bg-black/60 text-amber-200">Preview</span>
                  <p className={`mt-2 max-w-2xl whitespace-pre-line text-lg text-zinc-200 ${artwork.language === 'Hindi' || artwork.language === 'Sanskrit' ? 'font-devanagari' : artwork.language === 'Urdu' ? 'font-urdu' : 'poem-text'}`}>{artwork.preview}</p>
                </div>
              )}
            </div>
            <PaywallOverlay
              artwork={artwork}
              creator={creator}
              plans={plans}
              onSubscribe={(order) => {
                if (!data.entitlements?.allAccess && !creator?.id) return
                setCheckout({ ...order, creator })
              }}
            />
          </>
        ) : (
          <MediaRenderer artwork={artwork} creator={creator} />
        )}
      </div>

      {artwork.tags?.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-1.5">
          {artwork.tags.map((t) => <Link key={t} to={`/explore?q=${encodeURIComponent(t)}`} className="badge bg-white/5 text-zinc-400 hover:bg-violet-500/15 hover:text-violet-200">#{t}</Link>)}
        </div>
      )}

      <div className="mt-5"><SocialBar artwork={artwork} creator={creator} onChanged={reload} /></div>
      <CommentThread artworkId={artwork.id} onChanged={reload} />

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="section-title mb-5 text-2xl">More to discover</h2>
          <ArtGrid artworks={related} columns="grid-cols-2 md:grid-cols-3" />
        </section>
      )}

      <CheckoutModal
        open={Boolean(checkout)}
        onClose={() => setCheckout(null)}
        order={checkout}
        creator={checkout?.creator}
        plans={plans}
        onSuccess={onPaymentSuccess}
      />
    </div>
  )
}
