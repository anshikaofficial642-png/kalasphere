import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bookmark, Heart, History, Crown, CreditCard, User, ListMusic, Plus, Trash2, CheckCircle2, XCircle } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useFetch } from '../hooks/useFetch'
import { ArtGrid } from '../components/art/ArtCard'
import { CheckoutModal } from '../components/commerce/CheckoutModal'
import { Avatar, Badge, Button, EmptyState, Field, Modal, SectionHeading, StatCard, Tabs } from '../components/ui/Primitives'
import { formatDate, formatINR, timeAgo } from '../lib/constants'

export default function UserDashboard() {
  const { user, entitlements, refreshEntitlements, refreshMe } = useAuth()
  const { toast } = useToast()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'library'
  const [libraryTab, setLibraryTab] = useState('bookmarks')
  const { data: library, loading, reload: reloadLibrary } = useFetch('/me/library')
  const { data: subs, reload: reloadSubs } = useFetch('/me/subscriptions')
  const { data: payments } = useFetch('/me/payments')
  const { data: plans } = useFetch('/membership/plans')
  const [checkout, setCheckout] = useState(null)
  const [playlistName, setPlaylistName] = useState('')
  const [newPlaylist, setNewPlaylist] = useState(false)
  const [profile, setProfile] = useState({ full_name: '', mobile: '', location: '', bio: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) setProfile({ full_name: user.full_name || '', mobile: user.mobile || '', location: user.location || '', bio: user.bio || '' })
  }, [user])

  async function saveProfile(e) {
    e.preventDefault()
    setSaving(true)
    try { await api.patch('/auth/profile', profile); await refreshMe(); toast('Profile updated.') }
    catch (err) { toast(err.message, 'error') } finally { setSaving(false) }
  }

  async function createPlaylist(e) {
    e.preventDefault()
    if (!playlistName.trim()) return
    try {
      await api.post('/playlists', { name: playlistName.trim() })
      setPlaylistName(''); setNewPlaylist(false)
      reloadLibrary(); toast('Playlist created.')
    } catch (err) { toast(err.message, 'error') }
  }

  async function deletePlaylist(id) {
    try { await api.delete(`/playlists/${id}`); reloadLibrary(); toast('Playlist deleted.') }
    catch (err) { toast(err.message, 'error') }
  }

  async function cancelRenew(kind, id) {
    try {
      await api.patch(`/${kind === 'membership' ? 'memberships' : 'subscriptions'}/${id}/cancel-renew`)
      reloadSubs(); toast('Auto-renew turned off. Your access stays active until the end of the period.')
    } catch (err) { toast(err.message, 'error') }
  }

  const activeSubs = subs?.data?.subscriptions?.filter((s) => s.status === 'active') || []
  const memberships = subs?.data?.memberships || []

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <SectionHeading title={`Hello, ${user?.full_name?.split(' ')[0]}`} subtitle="Your personal art library, memberships and account" />
      <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Saved works" value={library?.bookmarks?.length ?? 'â€”'} icon={Bookmark} />
        <StatCard label="Liked" value={library?.liked?.length ?? 'â€”'} icon={Heart} tone="rose" />
        <StatCard label="Active subscriptions" value={entitlements.creatorIds.length} icon={Crown} tone="gold" />
        <StatCard label="All-Access" value={entitlements.allAccess ? 'ACTIVE' : 'Not active'} icon={Crown} tone="green" />
      </div>

      <Tabs
        tabs={[
          { id: 'library', label: 'My Library' },
          { id: 'subscriptions', label: 'Subscriptions' },
          { id: 'payments', label: 'Payments' },
          { id: 'profile', label: 'Profile' },
        ]}
        active={tab}
        onChange={(v) => setParams({ tab: v })}
        className="mb-7 max-w-2xl"
      />

      {tab === 'library' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              tabs={[
                { id: 'bookmarks', label: `Bookmarks (${library?.bookmarks?.length || 0})` },
                { id: 'liked', label: `Liked (${library?.liked?.length || 0})` },
                { id: 'history', label: 'History' },
                { id: 'playlists', label: 'Playlists' },
              ]}
              active={libraryTab}
              onChange={setLibraryTab}
            />
          </div>
          {libraryTab === 'bookmarks' && <ArtGrid artworks={library?.bookmarks} loading={loading} emptyTitle="No bookmarks yet" emptyDescription="Tap Save on any creation to keep it here." />}
          {libraryTab === 'liked' && <ArtGrid artworks={library?.liked} loading={loading} emptyTitle="No likes yet" emptyDescription="Tap the heart on any creation you love." />}
          {libraryTab === 'history' && (
            <div className="space-y-3">
              {(library?.history || []).length ? library.history.map((h) => h.artwork && (
                <Link key={h.id} to={`/art/${h.artwork.id}`} className="panel card-hover flex items-center gap-4 p-3">
                  <img src={h.artwork.cover_image} alt="" className="h-16 w-24 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1"><div className="truncate font-serif text-xl text-white">{h.artwork.title}</div><div className="text-xs muted">{h.artwork.creator_name} Â· {timeAgo(h.updated_at)}</div></div>
                  <div className="w-28"><div className="text-right text-[11px] text-zinc-400">{h.progress}%</div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-violet-500" style={{ width: `${h.progress}%` }} /></div></div>
                </Link>
              )) : <EmptyState title="No reading history yet" description="Open a poem or story to start tracking your progress." icon={History} />}
            </div>
          )}
          {libraryTab === 'playlists' && (
            <div className="space-y-5">
              <div className="flex justify-end"><Button size="sm" onClick={() => setNewPlaylist(true)}><Plus className="h-4 w-4" /> New playlist</Button></div>
              {(library?.playlists || []).length ? library.playlists.map((p) => (
                <div key={p.id} className="panel p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div><h3 className="flex items-center gap-2 font-serif text-2xl text-white"><ListMusic className="h-5 w-5 text-violet-300" />{p.name}</h3>{p.description && <p className="mt-1 text-xs muted">{p.description}</p>}</div>
                    <button onClick={() => deletePlaylist(p.id)} className="rounded-lg p-2 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <div className="mt-4"><ArtGrid artworks={p.artworks} columns="grid-cols-2 md:grid-cols-4" emptyTitle="This playlist is empty" /></div>
                </div>
              )) : <EmptyState title="No playlists yet" description="Group your favourite poems and tracks into collections." icon={Playlist} />}
            </div>
          )}
        </div>
      )}

      {tab === 'subscriptions' && (
        <div className="space-y-6">
          {entitlements.allAccess && (
            <div className="panel border-amber-300/30 bg-gradient-to-r from-amber-400/10 to-violet-600/10 p-6">
              <Badge tone="gold"><Crown className="h-3 w-3" /> KALASPHERE All-Access</Badge>
              <h3 className="mt-3 font-serif text-3xl text-white">Every eligible creator, unlocked</h3>
              <p className="mt-1 text-sm muted">Individual creator subscriptions are unnecessary while All-Access is active.</p>
              {memberships.filter((m) => m.status === 'active').map((m) => (
                <div key={m.id} className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
                  <span className="text-zinc-300">{m.plan === 'yearly' ? 'Yearly plan' : 'Monthly plan'} Â· {formatINR(m.amount_inr)} Â· renews {formatDate(m.current_period_end)}</span>
                  {m.auto_renew ? <Button size="sm" variant="subtle" onClick={() => cancelRenew('membership', m.id)}>Cancel auto-renew</Button> : <Badge tone="muted">Auto-renew off</Badge>}
                </div>
              ))}
            </div>
          )}
          {!entitlements.allAccess && (
            <div className="panel flex flex-wrap items-center justify-between gap-4 p-6">
              <div><h3 className="font-serif text-2xl text-white">Upgrade to All-Access</h3><p className="mt-1 text-xs muted">Unlock every participating creator with one membership â€” we stop duplicate subscriptions automatically.</p></div>
              <Button variant="gold" onClick={() => setCheckout({ purpose: 'all_access', plan: 'monthly' })}>Get All-Access {formatINR(plans?.data?.allAccess?.monthly?.price || 199)}/mo</Button>
            </div>
          )}
          <div>
            <h3 className="section-title mb-4 text-2xl">Creator Subscriptions</h3>
            {activeSubs.length ? <div className="grid gap-4 md:grid-cols-2">
              {activeSubs.map((s) => (
                <div key={s.id} className="panel flex items-center gap-4 p-4">
                  <img src={s.creator?.avatar || '/art/av-1.svg'} alt="" className="h-14 w-14 rounded-full object-cover ring-1 ring-violet-400/30" />
                  <div className="min-w-0 flex-1"><Link to={`/creator/${s.creator_id}`} className="font-serif text-xl text-white hover:text-violet-300">{s.creator_name}</Link><div className="text-xs muted">{formatINR(s.price_inr)}/mo Â· until {formatDate(s.current_period_end)}</div></div>
                  {s.auto_renew && entitlements.allAccess ? <Badge tone="gold">Included</Badge>
                    : s.auto_renew ? <Button size="sm" variant="subtle" onClick={() => cancelRenew('creator', s.id)}>Cancel renew</Button> : <Badge tone="muted">Auto-renew off</Badge>}
                </div>
              ))}
            </div> : <EmptyState title="No active creator subscriptions" description="Support an artist directly to unlock their premium collection." action={<Link to="/creators" className="btn-primary">Browse creators</Link>} />}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div className="panel overflow-hidden">
          <div className="border-b border-white/10 p-5"><h3 className="font-serif text-2xl text-white">Payment history</h3></div>
          {(payments?.data || []).length ? (
            <div className="divide-y divide-white/5">
              {payments.data.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-4 p-4 text-sm">
                  <span className={p.status === 'paid' ? 'text-emerald-400' : 'text-zinc-500'}>{p.status === 'paid' ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}</span>
                  <div className="min-w-0 flex-1"><div className="text-zinc-100">{p.purpose === 'all_access' ? `All-Access (${p.plan})` : `${p.creator_name} subscription`}</div><div className="text-xs muted">{formatDate(p.created_at)} Â· {p.receipt_id} Â· {p.provider}</div></div>
                  <span className="font-semibold text-white">{formatINR(p.amount_inr)}</span>
                  <Badge tone={p.status === 'paid' ? 'green' : 'muted'} className="capitalize">{p.status}</Badge>
                </div>
              ))}
            </div>
          ) : <div className="p-10 text-center text-sm muted">No payments yet.</div>}
        </div>
      )}

      {tab === 'profile' && (
        <div className="panel max-w-2xl p-7">
          <div className="flex items-center gap-4"><Avatar src={user?.avatar} name={user?.full_name} size="lg" /><div><h3 className="font-serif text-2xl text-white">{user?.full_name}</h3><div className="text-xs muted">{user?.email} Â· <span className="capitalize">{user?.role}</span></div></div></div>
          <form onSubmit={saveProfile} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name"><input className="input" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} /></Field>
              <Field label="Mobile"><input className="input" value={profile.mobile} onChange={(e) => setProfile({ ...profile, mobile: e.target.value })} placeholder="+91 â€¦" /></Field>
            </div>
            <Field label="Location"><input className="input" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} /></Field>
            <Field label="Bio"><textarea className="input min-h-24" value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} /></Field>
            <Button type="submit" loading={saving}>Save changes</Button>
          </form>
        </div>
      )}

      <Modal open={newPlaylist} onClose={() => setNewPlaylist(false)} title="New playlist">
        <form onSubmit={createPlaylist} className="space-y-4">
          <Field label="Playlist name"><input autoFocus className="input" value={playlistName} onChange={(e) => setPlaylistName(e.target.value)} placeholder="Rainy Evening" /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setNewPlaylist(false)}>Cancel</Button><Button type="submit">Create</Button></div>
        </form>
      </Modal>

      <CheckoutModal
        open={Boolean(checkout)}
        onClose={() => setCheckout(null)}
        order={checkout}
        plans={plans}
        onSuccess={async () => { await refreshMe(); await refreshEntitlements(); reloadSubs() }}
      />
    </div>
  )
}

