import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  LayoutDashboard, Users, Palette, Image as ImageIcon, Flag, Wallet, Settings2,
  CheckCircle2, XCircle, Eye, Trash2, Star, Shield, Crown, TrendingUp, Clock,
} from 'lucide-react'
import { api } from '../api/client'
import { useToast } from '../context/ToastContext'
import { useFetch } from '../hooks/useFetch'
import { MiniBarChart } from '../components/Charts'
import { Avatar, Badge, Button, Field, Modal, SectionHeading, StatCard, Tabs } from '../components/ui/Primitives'
import { formatDate, formatINR, timeAgo } from '../lib/constants'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'creators', label: 'Creator Approvals' },
  { id: 'artworks', label: 'Moderation' },
  { id: 'users', label: 'Users' },
  { id: 'reports', label: 'Reports' },
  { id: 'revenue', label: 'Revenue & Payouts' },
  { id: 'settings', label: 'Platform Settings' },
]

export default function AdminDashboard() {
  const { toast } = useToast()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'overview'
  const [q, setQ] = useState('')
  const [confirming, setConfirming] = useState(null)

  const { data: overview, reload: reloadOverview } = useFetch('/admin/overview')
  const { data: creators, reload: reloadCreators } = useFetch('/admin/creators', [tab])
  const { data: artworks, reload: reloadArtworks } = useFetch(`/admin/artworks?q=${encodeURIComponent(q)}`, [q, tab])
  const { data: users, reload: reloadUsers } = useFetch(`/admin/users?q=${encodeURIComponent(q)}`, [q, tab])
  const { data: reports, reload: reloadReports } = useFetch('/admin/reports', [tab])
  const { data: revenue, reload: reloadRevenue } = useFetch('/admin/revenue', [tab])
  const { data: settings, reload: reloadSettings } = useFetch('/admin/settings', [tab])
  const [settingsForm, setSettingsForm] = useState(null)

  const s = overview?.stats || {}
  const pending = creators?.data?.filter((c) => !c.approved) || []

  async function run(fn, message) {
    try { await fn(); toast(message); reloadOverview(); reloadCreators(); reloadArtworks(); reloadUsers(); reloadReports(); reloadRevenue() }
    catch (err) { toast(err.message, 'error') }
  }

  async function approveCreator(id, approved) {
    await run(() => api.patch(`/admin/creators/${id}/approve`, { approved }), approved ? 'Creator approved.' : 'Creator approval revoked.')
  }

  async function moderate(id, patch) {
    await run(() => api.patch(`/admin/artworks/${id}/moderation`, patch), 'Artwork updated.')
  }

  async function setUser(id, patch) {
    await run(() => api.patch(`/admin/users/${id}`, patch), 'User updated.')
  }

  async function resolveReport(id, status) {
    await run(() => api.patch(`/admin/reports/${id}`, { status }), `Report marked ${status}.`)
  }

  async function processPayout(id, status) {
    await run(() => api.patch(`/admin/payouts/${id}`, { status }), `Payout marked ${status}.`)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <SectionHeading title="Admin Console" subtitle="Platform health, creator approvals, moderation, revenue and settings" action={<Badge tone="gold"><Shield className="h-3 w-3" /> Administrator</Badge>} />

      <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total GMV" value={formatINR(s.gmv || 0)} sub={`${s.allAccessSales || 0} All-Access · ${s.directSubscriptions || 0} direct`} icon={TrendingUp} tone="gold" />
        <StatCard label="Active memberships" value={(s.activeAllAccess || 0) + (s.activeSubscriptions || 0)} sub={`${s.activeAllAccess || 0} All-Access · ${s.activeSubscriptions || 0} creator`} icon={Crown} tone="violet" />
        <StatCard label="Creators" value={s.creators || 0} sub={`${s.pendingCreators || 0} awaiting approval`} icon={Palette} tone="rose" />
        <StatCard label="Creations" value={s.artworks || 0} sub={`${s.premiumArtworks || 0} premium · ${s.openReports || 0} open reports`} icon={ImageIcon} />
      </div>

      <Tabs tabs={TABS} active={tab} onChange={(v) => setParams({ tab: v })} className="mb-7" />

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="panel p-6">
              <h3 className="mb-4 font-serif text-2xl text-white">Platform revenue breakdown</h3>
              <MiniBarChart data={[
                { label: 'GMV', revenue: s.gmv || 0 },
                { label: 'Platform fee', revenue: s.platformRevenue || 0 },
                { label: 'Creator earnings', revenue: s.creatorPayouts || 0 },
              ]} />
            </div>
            <div className="panel p-6">
              <h3 className="mb-4 font-serif text-2xl text-white">Pending creator applications ({pending.length})</h3>
              <div className="space-y-3">
                {pending.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 rounded-xl border border-amber-300/20 bg-amber-400/5 p-3">
                    <Avatar src={c.avatar} name={c.stage_name} size="sm" />
                    <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-white">{c.stage_name}</div><div className="truncate text-xs muted">{c.email} · {(c.categories || []).join(', ')}</div></div>
                    <Button size="sm" onClick={() => approveCreator(c.id, true)}><CheckCircle2 className="h-3.5 w-3.5" /> Approve</Button>
                  </div>
                ))}
                {!pending.length && <p className="text-sm muted">All creator applications reviewed. 🎉</p>}
              </div>
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="panel p-6">
              <h3 className="mb-4 font-serif text-2xl text-white">Latest payments</h3>
              <div className="space-y-2">
                {(overview?.recentPayments || []).map((p) => (
                  <div key={p.id} className="flex items-center gap-3 text-sm"><span className={`h-2 w-2 rounded-full ${p.status === 'paid' ? 'bg-emerald-400' : 'bg-zinc-500'}`} /><span className="min-w-0 flex-1 truncate text-zinc-200">{p.user_name} · {p.purpose === 'all_access' ? 'All-Access' : 'Creator sub'}</span><span className="font-semibold text-white">{formatINR(p.amount_inr)}</span><span className="text-xs muted">{timeAgo(p.created_at)}</span></div>
                ))}
              </div>
            </div>
            <div className="panel p-6">
              <h3 className="mb-4 font-serif text-2xl text-white">Open reports</h3>
              <div className="space-y-3">
                {(overview?.openReports || []).map((r) => (
                  <div key={r.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-white">{r.reason}</span><Badge tone="gold" className="capitalize">{r.status}</Badge></div><p className="mt-1 text-xs muted">{r.details || 'No details provided'} · by {r.reporter_name}</p></div>
                ))}
                {!overview?.openReports?.length && <p className="text-sm muted">No open reports.</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'creators' && (
        <div className="panel overflow-hidden">
          <div className="border-b border-white/10 p-5"><h3 className="font-serif text-2xl text-white">Creator directory</h3></div>
          <div className="divide-y divide-white/5">
            {(creators?.data || []).map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-4 p-4">
                <Avatar src={c.avatar} name={c.stage_name} size="sm" />
                <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="font-semibold text-white">{c.stage_name}</span>{c.approved ? <Badge tone="green">Approved</Badge> : <Badge tone="gold">Pending</Badge>}{c.all_access_eligible !== false && <Badge tone="violet">All-Access</Badge>}</div><div className="text-xs muted">{c.email} · {c.artworks_count} works · ₹{c.subscription_price}/mo</div></div>
                <Button size="sm" variant={c.approved ? 'subtle' : 'primary'} onClick={() => approveCreator(c.id, !c.approved)}>{c.approved ? 'Revoke' : 'Approve'}</Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'artworks' && (
        <div className="space-y-4">
          <input className="input max-w-md" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search artwork titles or artists…" />
          <div className="panel divide-y divide-white/5">
            {(artworks?.data || []).map((a) => (
              <div key={a.id} className="flex flex-wrap items-center gap-4 p-4">
                <img src={a.cover_image} alt="" className="h-14 w-20 rounded-lg object-cover" />
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Link to={`/art/${a.id}`} className="font-serif text-lg text-white hover:text-violet-300">{a.title}</Link><Badge tone={a.access === 'premium' ? 'gold' : 'green'} className="capitalize">{a.access}</Badge>{a.featured && <Badge tone="violet">Featured</Badge>}{a.editor_pick && <Badge tone="rose">Editor's Pick</Badge>}{a.moderation_status === 'rejected' && <Badge tone="red">Flagged</Badge>}</div><div className="text-xs muted">{a.creator_name} · {a.category_id} · {formatDate(a.created_at)}</div></div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="subtle" onClick={() => moderate(a.id, { featured: !a.featured })}><Star className={`h-3.5 w-3.5 ${a.featured ? 'fill-amber-300 text-amber-300' : ''}`} /></Button>
                  <Button size="sm" variant="subtle" onClick={() => moderate(a.id, { editor_pick: !a.editor_pick })}>Pick</Button>
                  <Button size="sm" variant={a.moderation_status === 'rejected' ? 'subtle' : 'danger'} onClick={() => moderate(a.id, { moderation_status: a.moderation_status === 'rejected' ? 'approved' : 'rejected' })}>{a.moderation_status === 'rejected' ? 'Restore' : 'Flag'}</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <input className="input max-w-md" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email…" />
          <div className="panel divide-y divide-white/5">
            {(users?.data || []).map((u) => (
              <div key={u.id} className="flex flex-wrap items-center gap-4 p-4">
                <Avatar src={u.avatar} name={u.full_name} size="sm" />
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-white">{u.full_name} <span className="badge bg-white/5 capitalize">{u.role}</span></div><div className="text-xs muted">{u.email} · joined {formatDate(u.created_at)}</div></div>
                <select className="input !w-auto !py-1.5 !text-xs" value={u.role} onChange={(e) => setUser(u.id, { role: e.target.value })}>
                  {['user', 'creator', 'admin'].map((r) => <option key={r} value={r} className="bg-[#171124]">{r}</option>)}
                </select>
                <Button size="sm" variant={u.status === 'suspended' ? 'primary' : 'danger'} onClick={() => setUser(u.id, { status: u.status === 'suspended' ? 'active' : 'suspended' })}>{u.status === 'suspended' ? 'Restore' : 'Suspend'}</Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="panel divide-y divide-white/5">
          {(reports?.data || []).map((r) => (
            <div key={r.id} className="flex flex-wrap items-start gap-4 p-5">
              <Flag className="mt-1 h-5 w-5 text-rose-300" />
              <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="font-semibold text-white">{r.reason}</span><Badge tone={r.status === 'resolved' || r.status === 'dismissed' ? 'green' : 'gold'} className="capitalize">{r.status}</Badge></div><p className="mt-1 text-sm text-zinc-300">{r.details || 'No details provided.'}</p><p className="mt-1 text-xs muted">Reported by {r.reporter_name} {r.artwork_title && `on “${r.artwork_title}”`} · {timeAgo(r.created_at)}</p></div>
              <div className="flex gap-2"><Button size="sm" onClick={() => resolveReport(r.id, 'resolved')}>Resolve</Button><Button size="sm" variant="subtle" onClick={() => resolveReport(r.id, 'dismissed')}>Dismiss</Button></div>
            </div>
          ))}
          {!reports?.data?.length && <div className="p-10 text-center text-sm muted">No reports.</div>}
        </div>
      )}

      {tab === 'revenue' && (
        <div className="space-y-6">
          <div className="panel overflow-hidden">
            <div className="border-b border-white/10 p-5"><h3 className="font-serif text-2xl text-white">Payout queue</h3></div>
            {(revenue?.data?.payouts || []).map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-4 border-b border-white/5 p-4 last:border-0">
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-white">{p.creator_name} · {formatINR(p.amount_inr)}</div><div className="text-xs muted">{p.method} · requested {formatDate(p.created_at)}</div></div>
                <Badge tone={p.status === 'processed' ? 'green' : 'gold'} className="capitalize">{p.status}</Badge>
                {p.status === 'pending' && <Button size="sm" onClick={() => processPayout(p.id, 'processed')}><CheckCircle2 className="h-3.5 w-3.5" /> Process</Button>}
              </div>
            ))}
            {!revenue?.data?.payouts?.length && <div className="p-8 text-center text-sm muted">No payout requests.</div>}
          </div>
          <div className="panel overflow-hidden">
            <div className="border-b border-white/10 p-5"><h3 className="font-serif text-2xl text-white">All transactions</h3></div>
            {(revenue?.data?.payments || []).slice(0, 40).map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-4 border-b border-white/5 p-3 text-sm last:border-0">
                <span className="min-w-0 flex-1 truncate text-zinc-200">{p.user_name} · {p.purpose === 'all_access' ? `All-Access (${p.plan})` : 'Creator subscription'}</span>
                <span className="text-xs muted">{formatDate(p.created_at)}</span>
                <span className="font-semibold text-white">{formatINR(p.amount_inr)}</span>
                <Badge tone={p.status === 'paid' ? 'green' : 'muted'} className="capitalize">{p.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <PlatformSettings settings={settings} reload={() => { reloadSettings(); reloadOverview() }} toast={toast} />
      )}
    </div>
  )
}

function PlatformSettings({ settings, reload, toast }) {
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const data = settings?.data
  const current = form || data || null
  if (!current) return <div className="panel p-8 muted">Loading settings…</div>
  const set = (k, v) => setForm({ ...current, [k]: v })

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try { await api.patch('/admin/settings', current); setForm(null); toast('Platform settings updated.'); reload() }
    catch (err) { toast(err.message, 'error') } finally { setBusy(false) }
  }

  return (
    <form onSubmit={save} className="panel max-w-2xl space-y-4 p-7">
      <h3 className="font-serif text-3xl text-white">Platform settings</h3>
      <p className="text-sm muted">Prices and revenue split apply immediately to new orders.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="All-Access monthly (₹)"><input className="input" type="number" min="1" required value={current.allAccessMonthly} onChange={(e) => set('allAccessMonthly', Number(e.target.value))} /></Field>
        <Field label="All-Access yearly (₹)"><input className="input" type="number" min="1" required value={current.allAccessYearly} onChange={(e) => set('allAccessYearly', Number(e.target.value))} /></Field>
        <Field label="Creator min price (₹)"><input className="input" type="number" min="1" required value={current.creatorMin} onChange={(e) => set('creatorMin', Number(e.target.value))} /></Field>
        <Field label="Creator max price (₹)"><input className="input" type="number" min="1" required value={current.creatorMax} onChange={(e) => set('creatorMax', Number(e.target.value))} /></Field>
        <Field label="Platform fee (%)" hint="Creators receive the remaining share."><input className="input" type="number" min="0" max="90" required value={current.platformFeePercent} onChange={(e) => set('platformFeePercent', Number(e.target.value))} /></Field>
      </div>
      <Button type="submit" loading={busy}>Save settings</Button>
    </form>
  )
}
