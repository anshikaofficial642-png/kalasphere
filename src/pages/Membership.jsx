import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Crown, Check, Sparkles, ShieldCheck, HeartHandshake, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { CheckoutModal } from '../components/commerce/CheckoutModal'
import { Badge, Button, LoadingBlock, SectionHeading } from '../components/ui/Primitives'
import { formatINR } from '../lib/constants'

const FEATURES = [
  'Unlimited free art & poetry',
  'Word meanings, translations & recitations',
  'Follow creators & build playlists',
  'All premium work by individual creators',
  'Eligible premium work across ALL creators',
  'Pro-rata support to your favourite artists',
  'Cancel auto-renew anytime',
]

export default function Membership() {
  const { user, entitlements, refreshMe, refreshEntitlements } = useAuth()
  const { data: plans, loading } = useFetch('/membership/plans')
  const { data: mySubs } = useFetch(user ? '/me/subscriptions' : null)
  const [checkout, setCheckout] = useState(null)
  const [selectedCreator, setSelectedCreator] = useState(null)

  const a = plans?.data?.allAccess
  const creatorPrice = plans?.data?.creatorMin || 29
  const feePercent = plans?.data?.platformFeePercent || 20

  async function onPaid() {
    await refreshMe()
    await refreshEntitlements()
    setCheckout(null)
  }

  if (loading) return <LoadingBlock label="Loading membership plans…" />

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <Badge tone="gold"><Crown className="h-3 w-3" /> Memberships</Badge>
        <h1 className="mt-4 font-serif text-5xl font-semibold text-white sm:text-6xl">Support art. Unlock everything.</h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-zinc-300 sm:text-base">
          Three simple access levels: enjoy free creations, back one artist directly, or take KALASPHERE All-Access. We make sure you never pay twice for content already included.
        </p>
      </div>

      {entitlements.allAccess && (
        <div className="panel mt-8 flex flex-wrap items-center justify-between gap-4 border-amber-300/30 bg-gradient-to-r from-amber-400/10 to-violet-600/10 p-5">
          <div className="flex items-center gap-3"><Crown className="h-6 w-6 text-amber-300" /><div><div className="font-serif text-xl text-white">Your All-Access membership is active</div><div className="text-xs muted">Every eligible creator’s premium work is unlocked. Individual creator subscriptions are not needed.</div></div></div>
          <Link to="/dashboard?tab=subscriptions" className="btn-ghost !py-2 !text-sm">Manage membership</Link>
        </div>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {/* Free */}
        <div className="panel flex flex-col p-7">
          <span className="badge bg-emerald-500/15 text-emerald-200 w-fit">Access Level 1</span>
          <h2 className="mt-4 font-serif text-3xl text-white">Art Explorer</h2>
          <div className="mt-4 font-serif text-5xl font-semibold text-white">₹0</div>
          <p className="mt-1 text-xs muted">Always free</p>
          <p className="mt-4 text-sm muted">Browse the collection, read free verse and preview every creation.</p>
          <ul className="mt-6 flex-1 space-y-2.5 text-sm text-zinc-300">
            {FEATURES.slice(0, 3).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{f}</li>)}
          </ul>
          <Link to="/explore" className="btn-ghost mt-8 w-full">Explore free art</Link>
        </div>

        {/* Creator */}
        <div className="panel card-hover flex flex-col border-violet-400/30 p-7">
          <span className="badge bg-violet-500/15 text-violet-200 w-fit">Access Level 2</span>
          <h2 className="mt-4 font-serif text-3xl text-white">Support a Creator</h2>
          <div className="mt-4 font-serif text-5xl font-semibold text-white">₹{creatorPrice}–₹299<span className="text-base font-normal text-zinc-400">/mo</span></div>
          <p className="mt-1 text-xs muted">Price set by each artist</p>
          <p className="mt-4 text-sm muted">Subscribe directly to one artist and unlock every premium work they publish.</p>
          <ul className="mt-6 flex-1 space-y-2.5 text-sm text-zinc-300">
            {FEATURES.slice(0, 4).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />{f}</li>)}
          </ul>
          <Button className="mt-8 w-full" onClick={() => user ? setCheckout({ purpose: 'demo_creator' }) : (window.location.href = '/login?next=/membership')}>
            <HeartHandshake className="h-4 w-4" /> Pick an artist
          </Button>
          <p className="mt-2 text-center text-[11px] muted">Artists keep 80% of direct subscriptions</p>
        </div>

        {/* All-Access */}
        <div className="panel card-hover relative flex flex-col overflow-hidden border-amber-300/40 bg-gradient-to-b from-amber-400/10 via-violet-900/20 to-[#14101f] p-7">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-amber-400/20 blur-3xl" />
          <span className="badge bg-amber-400/20 text-amber-100 w-fit"><Sparkles className="h-3 w-3" /> Best Value · Access Level 3</span>
          <h2 className="mt-4 font-serif text-3xl text-white">KALASPHERE All-Access</h2>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-serif text-5xl font-semibold text-gradient">{formatINR(a?.monthly?.price || 199)}</span>
            <span className="text-sm text-zinc-400">/month</span>
          </div>
          <p className="mt-1 text-xs text-amber-200">or {formatINR(a?.yearly?.price || 1499)}/year · save {a?.yearly?.savings || 37}%</p>
          <p className="mt-4 text-sm muted">One membership unlocks all participating creators — with revenue shared fairly by views.</p>
          <ul className="mt-6 flex-1 space-y-2.5 text-sm text-zinc-200">
            {FEATURES.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />{f}</li>)}
          </ul>
          {entitlements.allAccess ? (
            <Button variant="gold" className="mt-8 w-full" disabled><Check className="h-4 w-4" /> Active</Button>
          ) : (
            <div className="mt-8 space-y-2">
              <Button variant="gold" className="w-full" onClick={() => user ? setCheckout({ purpose: 'all_access', plan: 'monthly' }) : (window.location.href = '/login?next=/membership')}>Get Monthly All-Access</Button>
              <Button variant="subtle" className="w-full !text-xs" onClick={() => user ? setCheckout({ purpose: 'all_access', plan: 'yearly' }) : (window.location.href = '/login?next=/membership')}>Get Yearly — save {a?.yearly?.savings || 37}%</Button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {[
          { icon: ShieldCheck, title: 'No double charging', text: 'Our server checks your entitlements at order creation and again at payment confirmation. All-Access automatically supersedes overlapping creator subscriptions.' },
          { icon: Users, title: 'Creators are paid fairly', text: `Direct subscriptions return ${100 - feePercent}% to the artist. All-Access memberships flow into a view-weighted revenue pool for eligible creators.` },
          { icon: Crown, title: 'One click to upgrade', text: 'Already subscribing to an artist? Switching to All-Access covers that artist immediately and stops duplicate renewals.' },
        ].map((item) => (
          <div key={item.title} className="panel p-6">
            <span className="inline-flex rounded-xl bg-violet-500/10 p-3 text-violet-300"><item.icon className="h-5 w-5" /></span>
            <h3 className="mt-4 font-serif text-2xl text-white">{item.title}</h3>
            <p className="mt-2 text-sm muted">{item.text}</p>
          </div>
        ))}
      </div>

      {checkout?.purpose === 'demo_creator' ? (
        <div className="panel mt-8 p-6">
          <h3 className="font-serif text-2xl text-white">Choose an artist to support</h3>
          <CreatorPicker onPick={(creator) => { setSelectedCreator(creator); setCheckout({ purpose: 'creator_subscription', creatorId: creator.id }) }} />
        </div>
      ) : null}

      <CheckoutModal
        open={Boolean(checkout) && checkout.purpose !== 'demo_creator'}
        onClose={() => setCheckout(null)}
        order={checkout}
        creator={selectedCreator}
        plans={plans}
        onSuccess={onPaid}
      />
    </div>
  )
}

function CreatorPicker({ onPick }) {
  const { data } = useFetch('/creators')
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {(data?.data || []).map((c) => (
        <button key={c.id} onClick={() => onPick(c)} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-violet-400/50 hover:bg-white/[0.06]">
          <AvatarSmall src={c.avatar} name={c.stage_name} />
          <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-white">{c.stage_name}</div><div className="truncate text-xs muted">{(c.categories || []).join(' · ')}</div></div>
          <span className="text-sm font-semibold text-amber-200">₹{c.subscription_price}</span>
        </button>
      ))}
    </div>
  )
}

function AvatarSmall({ src, name }) {
  return <img src={src} alt={name} className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-violet-400/30" />
}
