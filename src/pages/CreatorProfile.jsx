import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Crown, Users, Eye, MapPin, ExternalLink, CheckCircle2, Lock } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useFetch } from '../hooks/useFetch'
import { ArtGrid } from '../components/art/ArtCard'
import { CheckoutModal } from '../components/commerce/CheckoutModal'
import { Avatar, Badge, Button, LoadingBlock, Tabs } from '../components/ui/Primitives'
import { formatCompact } from '../lib/constants'

export default function CreatorProfile() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { user, entitlements, refreshMe, refreshEntitlements } = useAuth()
  const { toast } = useToast()
  const { data, loading } = useFetch(`/creators/${encodeURIComponent(id)}`)
  const { data: plans } = useFetch('/membership/plans')
  const [checkout, setCheckout] = useState(null)
  const [followed, setFollowed] = useState(false)
  const [followers, setFollowers] = useState(0)
  const tab = params.get('tab') || 'all'

  useEffect(() => {
    if (data?.data) {
      setFollowed(Boolean(data.data.followed))
      setFollowers(data.data.followers_count || 0)
    }
  }, [data?.data?.followed, data?.data?.followers_count])

  if (loading) return <LoadingBlock label="Opening creator profile…" />
  if (!data?.data) return <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="font-serif text-4xl text-white">Creator not found</h1><Link to="/creators" className="btn-primary mt-6 inline-flex">All creators</Link></div>

  const creator = data.data
  const artworks = data.artworks || []
  const filtered = artworks.filter((a) => tab === 'all' || (tab === 'free' && a.access === 'free') || (tab === 'premium' && a.access === 'premium'))
  const ownProfile = user?.id === creator.user_id

  async function toggleFollow() {
    if (!user) return toast('Sign in to follow artists.', 'info')
    try {
      const res = followed
        ? await api.delete(`/creators/${creator.id}/follow`)
        : await api.post(`/creators/${creator.id}/follow`)
      setFollowed(res.followed); setFollowers(res.followers_count)
      toast(res.followed ? `Following ${creator.stage_name}.` : `Unfollowed ${creator.stage_name}.`)
    } catch (err) { toast(err.message, 'error') }
  }

  async function onPaid() {
    await refreshMe(); await refreshEntitlements()
    setCheckout(null)
  }

  return (
    <div>
      <section className="relative overflow-hidden border-b border-white/10">
        <img src={creator.cover_image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0810] via-[#0a0810]/70 to-[#0a0810]/40" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <Link to="/creators" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> All creators</Link>
          <div className="mt-8 flex flex-wrap items-end gap-6">
            <Avatar src={creator.avatar} name={creator.stage_name} size="xl" className="ring-4 ring-violet-500/30" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-4xl font-semibold text-white sm:text-5xl">{creator.stage_name}</h1>
                {creator.included_in_all_access && <Badge tone="gold"><Crown className="h-3 w-3" /> All-Access</Badge>}
              </div>
              <p className="mt-2 max-w-2xl text-sm text-zinc-300">{creator.bio}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
                {creator.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {creator.location}</span>}
                <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {formatCompact(followers)} followers</span>
                <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {formatCompact(creator.total_views || creator.monthly_views)} views</span>
                {creator.portfolio && <a href={creator.portfolio} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-violet-300 hover:underline">Portfolio <ExternalLink className="h-3 w-3" /></a>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {!ownProfile && user && <Button variant="subtle" onClick={toggleFollow}>{followed ? 'Following ✓' : 'Follow'}</Button>}
              {!ownProfile && (
                creator.subscribed || (entitlements.allAccess && creator.included_in_all_access) || user?.role === 'admin'
                  ? <Button variant="gold" disabled><CheckCircle2 className="h-4 w-4" /> Access Included</Button>
                  : <Button variant="gold" onClick={() => setCheckout({ purpose: 'creator_subscription', creatorId: creator.id })}><Crown className="h-4 w-4" /> Subscribe ₹{creator.subscription_price}/mo</Button>
              )}
              {ownProfile && <Link to="/studio" className="btn-primary">Open Studio</Link>}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!creator.subscribed && !(entitlements.allAccess && creator.included_in_all_access) && user?.role !== 'admin' && !ownProfile && (
          <div className="panel mb-6 flex flex-wrap items-center justify-between gap-4 border-amber-300/20 bg-gradient-to-r from-amber-400/10 to-violet-600/10 p-5">
            <div className="flex items-center gap-3"><Lock className="h-5 w-5 text-amber-300" /><p className="text-sm text-zinc-200">Subscribe to {creator.stage_name} or get All-Access to unlock every premium creation here.</p></div>
            <Link to="/membership" className="text-sm font-semibold text-amber-200 hover:underline">Compare plans →</Link>
          </div>
        )}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Tabs
            tabs={[{ id: 'all', label: `All (${artworks.length})` }, { id: 'free', label: 'Free' }, { id: 'premium', label: 'Premium' }]}
            active={tab}
            onChange={(v) => setParams(v === 'all' ? {} : { tab: v })}
          />
          <span className="text-xs muted">{creator.stage_name}’s collection</span>
        </div>
        <ArtGrid artworks={filtered} emptyTitle="No creations in this collection yet" />
      </div>

      <CheckoutModal
        open={Boolean(checkout)}
        onClose={() => setCheckout(null)}
        order={checkout}
        creator={creator}
        plans={plans}
        onSuccess={onPaid}
      />
    </div>
  )
}
