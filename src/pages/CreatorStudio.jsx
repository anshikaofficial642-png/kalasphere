import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  LayoutDashboard, UploadCloud, Users, Wallet, Banknote, Settings2,
  Plus, Edit3, Trash2, Eye, Heart, Crown, Lock, CheckCircle2,
  Clock, Upload, Image as ImageIcon, Music2, Sparkles, BarChart3,
} from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useFetch } from '../hooks/useFetch'
import { MiniAreaChart, MiniBarChart } from '../components/Charts'
import { ArtworkFormModal } from '../components/dash/StudioArtworkForm'
import { Avatar, Badge, Button, EmptyState, Field, LoadingBlock, Modal, SectionHeading, StatCard, Tabs } from '../components/ui/Primitives'
import { formatDate, formatINR, timeAgo } from '../lib/constants'

const STUDIO_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'uploads', label: 'My Creations', icon: UploadCloud },
  { id: 'subscribers', label: 'Audience', icon: Users },
  { id: 'monetization', label: 'Earnings', icon: Wallet },
  { id: 'payouts', label: 'Payouts', icon: Banknote },
  { id: 'profile', label: 'Profile & Pricing', icon: Settings2 },
]

export default function CreatorStudio() {
  const { creator, refreshMe } = useAuth()
  const { toast } = useToast()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'overview'
  const { data, loading, reload } = useFetch('/studio/overview')
  const { data: worksData, reload: reloadWorks } = useFetch('/studio/artworks')
  const { data: subsData, reload: reloadSubs } = useFetch('/studio/subscribers')
  const { data: earningsData, reload: reloadEarnings } = useFetch('/studio/earnings')
  const { data: payoutsData, reload: reloadPayouts } = useFetch('/studio/payouts')
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [payoutAmount, setPayoutAmount] = useState('')
  const [profileForm, setProfileForm] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (data?.creator) setProfileForm({ stage_name: data.creator.stage_name || '', bio: data.creator.bio || '', location: data.creator.location || '', subscription_price: data.creator.subscription_price || 49, all_access_eligible: data.creator.all_access_eligible !== false }) }, [data?.creator])

  if (loading) return <LoadingBlock label="Opening your studio…" />
  if (!creator && data?.creator === undefined) return <LoadingBlock label="Checking creator profile…" />
  if (!data?.creator?.approved) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <Clock className="mx-auto h-12 w-12 text-amber-300" />
        <h1 className="mt-4 font-serif text-4xl text-white">{data?.creator ? 'Application under review' : 'Creator profile required'}</h1>
        <p className="mt-3 text-sm muted">{data?.creator ? 'An admin will approve your creator profile shortly. In the meantime, explore KALASPHERE or use the demo creator login.' : 'Sign up with the Creator role to apply, or use the demo creator account on the Login page.'}</p>
        <div className="mt-6 flex justify-center gap-3"><Link to="/login" className="btn-primary">Demo creator login</Link><Link to="/become-creator" className="btn-ghost">How it works</Link></div>
      </div>
    )
  }

  const stats = data.stats || {}
  const works = worksData?.data || []
  const earnings = earningsData?.data || []
  const payouts = payoutsData?.data || []

  async function removeWork(id, title) {
    if (!window.confirm(`Delete “${title}”? This cannot be undone.`)) return
    try { await api.delete(`/studio/artworks/${id}`); toast('Creation deleted.'); reload(); reloadWorks() }
    catch (err) { toast(err.message, 'error') }
  }

  async function requestPayout(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await api.post('/studio/payouts', { amount_inr: Number(payoutAmount) })
      setPayoutAmount(''); toast('Payout requested.'); reloadPayouts(); reload()
    } catch (err) { toast(err.message, 'error') } finally { setBusy(false) }
  }

  async function saveProfile(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await api.patch('/studio/pricing', { subscription_price: Number(profileForm.subscription_price) })
      await api.patch('/studio/profile', {
        stage_name: profileForm.stage_name, bio: profileForm.bio, location: profileForm.location,
        all_access_eligible: profileForm.all_access_eligible,
      })
      await refreshMe(); toast('Studio profile and pricing saved.'); reload()
    } catch (err) { toast(err.message, 'error') } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="panel mb-7 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <Avatar src={data.creator.avatar} name={data.creator.stage_name} size="lg" />
          <div><div className="text-[11px] uppercase tracking-widest text-violet-300">Creator Studio</div><h1 className="font-serif text-3xl text-white">{data.creator.stage_name}</h1><div className="text-xs muted">{formatINR(data.creator.subscription_price)}/month · {data.creator.all_access_eligible !== false ? 'All-Access eligible' : 'Independent'}</div></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/creator/${data.creator.id}`} className="btn-ghost !py-2 !text-sm">Public profile</Link>
          <Button onClick={() => { setEditing(null); setFormOpen(true) }}><Plus className="h-4 w-4" /> New creation</Button>
        </div>
      </div>

      <Tabs tabs={STUDIO_TABS.map((t) => ({ id: t.id, label: t.label }))} active={tab} onChange={(v) => setParams({ tab: v })} className="mb-7 max-w-3xl" />

      {tab === 'overview' && (
        <div className="space-y-7">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total views" value={stats.totalViews?.toLocaleString('en-IN') || '0'} icon={Eye} />
            <StatCard label="Creations" value={stats.artworksCount || 0} sub={`${stats.premiumCount || 0} premium · ${stats.freeCount || 0} free`} icon={UploadCloud} tone="rose" />
            <StatCard label="Subscribers" value={stats.activeSubscribers || 0} sub={`${stats.followersCount || 0} followers`} icon={Users} tone="violet" />
            <StatCard label="Available balance" value={formatINR(stats.balance || 0)} sub={`${formatINR(stats.totalEarned || 0)} earned`} icon={Wallet} tone="gold" />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="panel p-6">
              <h3 className="mb-4 font-serif text-2xl text-white">Earnings over time</h3>
              <MiniAreaChart data={(stats.monthlySeries || []).map((m) => ({ label: m.month, value: m.earnings }))} />
            </div>
            <div className="panel p-6">
              <h3 className="mb-4 font-serif text-2xl text-white">Recent activity</h3>
              <div className="space-y-3">
                {(data.notifications || []).slice(0, 6).map((n) => (
                  <div key={n.id} className="border-l-2 border-violet-500/40 pl-3"><div className="text-sm text-zinc-200">{n.title}</div><div className="text-xs muted">{n.body}</div><div className="text-[10px] text-zinc-500">{timeAgo(n.created_at)}</div></div>
                ))}
                {!data.notifications?.length && <p className="text-sm muted">Nothing new yet.</p>}
              </div>
            </div>
          </div>
          <div>
            <div className="mb-4 flex items-center justify-between"><h3 className="font-serif text-2xl text-white">Your latest creations</h3><button onClick={() => setParams({ tab: 'uploads' })} className="text-sm text-violet-300 hover:underline">Manage all →</button></div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(data.artworks || []).slice(0, 6).map((a) => <WorkRow key={a.id} work={a} editable={false} />)}
            </div>
          </div>
        </div>
      )}

      {tab === 'uploads' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-serif text-3xl text-white">My Creations</h2><p className="text-sm muted">{works.length} published or draft works</p></div>
            <Button onClick={() => { setEditing(null); setFormOpen(true) }}><Plus className="h-4 w-4" /> Publish new</Button>
          </div>
          {works.length ? <div className="grid gap-4 md:grid-cols-2">
            {works.map((w) => <WorkRow key={w.id} work={w} onEdit={() => { setEditing(w); setFormOpen(true) }} onDelete={() => removeWork(w.id, w.title)} editable />)}
          </div> : <EmptyState title="Nothing published yet" description="Your first creation is a few clicks away." icon={UploadCloud} action={<Button onClick={() => setFormOpen(true)}>Create your first work</Button>} />}
        </div>
      )}

      {tab === 'subscribers' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Active subscribers" value={subsData?.data?.active?.length || 0} icon={Crown} tone="gold" />
            <StatCard label="All-time subscribers" value={subsData?.data?.all?.length || 0} icon={Users} />
            <StatCard label="Followers" value={subsData?.data?.followers?.length || 0} icon={Heart} tone="rose" />
          </div>
          <div className="panel overflow-hidden">
            <div className="border-b border-white/10 p-5"><h3 className="font-serif text-2xl text-white">Your subscribers</h3></div>
            {(subsData?.data?.active || []).length ? <div className="divide-y divide-white/5">
              {subsData.data.active.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center gap-4 p-4 text-sm"><Avatar src="/art/av-1.svg" name={s.user_name} size="sm" /><div className="min-w-0 flex-1"><div className="text-zinc-100">{s.user_name}</div><div className="text-xs muted">{s.user_email}</div></div><span className="text-xs text-amber-200">{formatINR(s.price_inr)}/mo</span><span className="text-xs muted">until {formatDate(s.current_period_end)}</span><Badge tone={s.auto_renew ? 'green' : 'muted'}>{s.auto_renew ? 'Auto-renew' : 'Ending'}</Badge></div>
              ))}
            </div> : <div className="p-10 text-center text-sm muted">No active subscribers yet. Share your public profile to grow your audience.</div>}
          </div>
        </div>
      )}

      {tab === 'monetization' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total earned" value={formatINR(stats.totalEarned || 0)} icon={Wallet} tone="gold" />
            <StatCard label="Paid out" value={formatINR(stats.paidOut || 0)} icon={Banknote} tone="green" />
            <StatCard label="Available balance" value={formatINR(stats.balance || 0)} icon={Crown} tone="violet" />
          </div>
          <div className="panel p-6">
            <div className="mb-4 flex items-center gap-2"><BarChart3 className="h-5 w-5 text-violet-300" /><h3 className="font-serif text-2xl text-white">Monthly earnings</h3></div>
            <MiniBarChart data={(stats.monthlySeries || []).map((m) => ({ label: m.month, revenue: m.earnings }))} />
            <p className="mt-3 text-xs muted">Direct subscriptions return 80% to you. All-Access revenue is distributed pro-rata across eligible creators based on views.</p>
          </div>
          <div className="panel overflow-hidden">
            <div className="border-b border-white/10 p-5"><h3 className="font-serif text-2xl text-white">Earnings ledger</h3></div>
            {earnings.length ? <div className="divide-y divide-white/5">
              {earnings.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                  <div className="min-w-0 flex-1"><div className="text-zinc-100">{e.source === 'all_access_pool' ? 'All-Access revenue pool' : 'Direct subscription'}</div><div className="text-xs muted">{formatDate(e.created_at)} · gross {formatINR(e.gross_inr)}{e.platform_fee_inr ? ` · platform fee ${formatINR(e.platform_fee_inr)}` : ''}</div></div>
                  <span className="font-semibold text-emerald-300">+{formatINR(e.net_inr)}</span>
                </div>
              ))}
            </div> : <div className="p-10 text-center text-sm muted">No earnings recorded yet.</div>}
          </div>
        </div>
      )}

      {tab === 'payouts' && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="panel overflow-hidden">
            <div className="border-b border-white/10 p-5"><h3 className="font-serif text-2xl text-white">Payout history</h3></div>
            {payouts.length ? <div className="divide-y divide-white/5">
              {payouts.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-3 p-4 text-sm"><div className="min-w-0 flex-1"><div className="text-zinc-100">{formatINR(p.amount_inr)}</div><div className="text-xs muted">{p.method} · {formatDate(p.created_at)}</div></div><Badge tone={p.status === 'processed' ? 'green' : p.status === 'failed' ? 'red' : 'gold'} className="capitalize">{p.status}</Badge></div>
              ))}
            </div> : <div className="p-10 text-center text-sm muted">No payouts yet.</div>}
          </div>
          <form onSubmit={requestPayout} className="panel h-fit space-y-4 p-6">
            <h3 className="font-serif text-2xl text-white">Request a payout</h3>
            <div className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-4"><div className="text-xs uppercase tracking-wider text-violet-200">Available balance</div><div className="mt-1 font-serif text-3xl text-white">{formatINR(stats.balance || 0)}</div></div>
            <Field label="Amount (INR)" hint="Minimum ₹100 · processed by admin review"><input className="input" type="number" min="100" max={stats.balance || 0} required value={payoutAmount} onChange={(e) => setPayoutAmount(e.target.value)} placeholder="500" /></Field>
            <Button type="submit" className="w-full" loading={busy} disabled={!stats.balance || stats.balance < 100}>Request payout</Button>
          </form>
        </div>
      )}

      {tab === 'profile' && profileForm && (
        <form onSubmit={saveProfile} className="panel max-w-2xl space-y-4 p-7">
          <h2 className="font-serif text-3xl text-white">Studio profile & pricing</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Stage name"><input className="input" required value={profileForm.stage_name} onChange={(e) => setProfileForm({ ...profileForm, stage_name: e.target.value })} /></Field>
            <Field label="Location"><input className="input" value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} /></Field>
          </div>
          <Field label="Bio"><textarea className="input min-h-24" value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} /></Field>
          <Field label="Monthly subscription price" hint="Between ₹29 and ₹299 · creators keep 80%">
            <div className="flex items-center gap-3"><input className="input max-w-48" type="number" min="29" max="299" required value={profileForm.subscription_price} onChange={(e) => setProfileForm({ ...profileForm, subscription_price: e.target.value })} /><span className="text-sm muted">₹ / month</span></div>
          </Field>
          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
            <input type="checkbox" checked={profileForm.all_access_eligible} onChange={(e) => setProfileForm({ ...profileForm, all_access_eligible: e.target.checked })} className="h-4 w-4 accent-violet-500" />
            <span><b className="text-zinc-100">Include my work in KALASPHERE All-Access</b><br /><span className="text-xs muted">Receive a share of every All-Access membership, weighted by views.</span></span>
          </label>
          <Button type="submit" loading={busy}>Save changes</Button>
        </form>
      )}

      <ArtworkFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null) }}
        initial={editing}
        onSaved={() => { reload(); reloadWorks(); reloadEarnings() }}
      />
    </div>
  )
}

function WorkRow({ work, editable = false, onEdit, onDelete }) {
  return (
    <div className="panel flex gap-4 p-3">
      <Link to={`/art/${work.id}`} className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-plum"><img src={work.cover_image} alt="" className="h-full w-full object-cover" /></Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link to={`/art/${work.id}`} className="truncate font-serif text-xl text-white hover:text-violet-300">{work.title}</Link>
          <Badge tone={work.access === 'premium' ? 'gold' : 'green'}>{work.access === 'premium' ? <Lock className="h-3 w-3" /> : null} {work.access}</Badge>
          {work.status === 'draft' && <Badge tone="muted">Draft</Badge>}
        </div>
        <div className="mt-1 text-xs muted">{work.category_id} · {work.language || '—'} · {formatDate(work.created_at)}</div>
        <div className="mt-2 flex items-center gap-4 text-xs text-zinc-400"><span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{work.views || 0}</span><span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" />{work.likes_count || 0}</span></div>
        {editable && <div className="mt-2 flex gap-2"><Button size="sm" variant="subtle" onClick={onEdit}><Edit3 className="h-3.5 w-3.5" /> Edit</Button><Button size="sm" variant="danger" onClick={onDelete}><Trash2 className="h-3.5 w-3.5" /> Delete</Button></div>}
      </div>
    </div>
  )
}
