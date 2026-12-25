import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Search, Bell, Crown, Menu, X, Feather, Compass, LayoutGrid, Users, Sparkles,
  Home, LogOut, Shield, Palette, Bookmark, ChevronDown, MessageCircle, FlaskConical,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useFetch, useDebounce } from '../../hooks/useFetch'
import { api } from '../../api/client'
import { Avatar, Button } from '../ui/Primitives'
import { timeAgo } from '../../lib/constants'
import { KalaWidget } from '../kala/KalaWidget'

const NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/category/poetry', label: 'Poetry', icon: Feather, highlight: true },
  { to: '/categories', label: 'Categories', icon: LayoutGrid },
  { to: '/creators', label: 'Creators', icon: Users },
  { to: '/membership', label: 'All-Access', icon: Crown },
]

function Brand() {
  return (
    <Link to="/" className="group flex items-center gap-2.5">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-300 shadow-glow">
        <Sparkles className="h-5 w-5 text-white" />
      </span>
      <span className="font-serif text-2xl font-bold tracking-wide text-gradient">KALASPHERE</span>
    </Link>
  )
}

function SearchBox() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const debounced = useDebounce(query, 260)
  const { data } = useFetch(debounced ? `/search?q=${encodeURIComponent(debounced)}` : null, [debounced])
  const navigate = useNavigate()
  const ref = useRef(null)

  useEffect(() => {
    const onDocClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const submit = (e) => {
    e.preventDefault()
    setOpen(false)
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <div ref={ref} className="relative hidden flex-1 max-w-md md:block">
      <form onSubmit={submit} className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          placeholder="Search poems, artists, music, art…"
          className="input !py-2 !pl-10 !pr-4 !text-sm"
        />
      </form>
      {open && debounced && (
        <div className="panel absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto p-2">
          {data && (data.artworks.length > 0 || data.creators.length > 0) ? (
            <>
              {data.creators.slice(0, 3).map((c) => (
                <Link key={c.id} to={`/creator/${c.id}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/5">
                  <Avatar src={c.avatar} name={c.stage_name} size="sm" />
                  <div className="min-w-0"><div className="truncate text-sm text-white">{c.stage_name}</div><div className="text-xs muted">Creator</div></div>
                </Link>
              ))}
              {data.artworks.slice(0, 6).map((a) => (
                <Link key={a.id} to={`/art/${a.id}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/5">
                  <img src={a.cover_image} alt="" className="h-10 w-14 rounded object-cover" />
                  <div className="min-w-0"><div className="truncate text-sm text-white">{a.title}</div><div className="text-xs muted">{a.creator_name} · {a.access}</div></div>
                </Link>
              ))}
              <button onClick={submit} className="mt-1 w-full rounded-lg bg-white/5 py-2 text-xs font-medium text-violet-300 hover:bg-white/10">
                See all results for “{debounced}”
              </button>
            </>
          ) : <div className="px-3 py-5 text-center text-sm muted">No matches yet — try “shayari”, “Ananya”, or “rain”.</div>}
        </div>
      )}
    </div>
  )
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const { data, reload } = useFetch(open ? '/notifications' : null)
  const navigate = useNavigate()
  const markAll = async () => {
    await api.patch('/notifications/read')
    reload()
  }
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="relative rounded-xl p-2 text-zinc-300 hover:bg-white/10 hover:text-white" aria-label="Notifications">
        <Bell className="h-5 w-5" />
        {data?.unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">{data.unread}</span>}
      </button>
      {open && (
        <div className="panel absolute right-0 top-full z-50 mt-2 w-80 p-2">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-sm font-semibold text-white">Notifications</span>
            {data?.unread > 0 && <button onClick={markAll} className="text-xs text-violet-300 hover:underline">Mark all read</button>}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {data?.data?.length ? data.data.map((n) => (
              <button key={n.id} onClick={() => { setOpen(false); navigate(n.link || '/') }} className={`block w-full rounded-lg px-3 py-2.5 text-left hover:bg-white/5 ${!n.read ? 'bg-violet-500/10' : ''}`}>
                <div className="text-sm font-medium text-white">{n.title}</div>
                <div className="mt-0.5 text-xs muted">{n.body}</div>
                <div className="mt-1 text-[10px] text-zinc-500">{timeAgo(n.created_at)}</div>
              </button>
            )) : <div className="px-3 py-6 text-center text-sm muted">You're all caught up.</div>}
          </div>
        </div>
      )}
    </div>
  )
}

function UserMenu() {
  const { user, creator, logout, entitlements } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const dashboardLink = user?.role === 'admin' ? '/admin' : user?.role === 'creator' ? '/studio' : '/dashboard'
  const dashboardLabel = user?.role === 'admin' ? 'Admin Console' : user?.role === 'creator' ? 'Creator Studio' : 'My Dashboard'

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-1 pl-1 pr-2.5 hover:border-violet-400/40">
        <Avatar src={user.avatar || creator?.avatar} name={user.full_name} size="sm" />
        <span className="hidden max-w-24 truncate text-sm text-zinc-200 sm:block">{user.full_name.split(' ')[0]}</span>
        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
      </button>
      {open && (
        <div className="panel absolute right-0 top-full z-50 mt-2 w-60 p-2">
          <div className="border-b border-white/10 px-3 py-2.5">
            <div className="truncate text-sm font-semibold text-white">{user.full_name}</div>
            <div className="truncate text-xs muted">{user.email}</div>
            <div className="mt-1.5 flex gap-1">
              <span className="badge bg-violet-500/15 text-violet-200 capitalize">{user.role}</span>
              {entitlements.allAccess && <span className="badge bg-amber-400/15 text-amber-200"><Crown className="h-3 w-3" /> All-Access</span>}
            </div>
          </div>
          <Link to={dashboardLink} onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"><Palette className="h-4 w-4 text-violet-300" />{dashboardLabel}</Link>
          <Link to="/dashboard?tab=library" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"><Bookmark className="h-4 w-4 text-violet-300" />My Library</Link>
          {user.role === 'admin' && <Link to="/studio" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"><Shield className="h-4 w-4 text-violet-300" />Creator View</Link>}
          <button onClick={() => { setOpen(false); logout(); navigate('/') }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10"><LogOut className="h-4 w-4" />Sign out</button>
        </div>
      )}
    </div>
  )
}

export function Layout() {
  const { user, loading, entitlements, demoMode } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  useEffect(() => { setMobileOpen(false) }, [location.pathname])

  return (
    <div className="flex min-h-screen flex-col">
      {demoMode && (
        <div className="flex items-center justify-center gap-2 border-b border-amber-400/20 bg-gradient-to-r from-amber-500/10 via-violet-500/10 to-amber-500/10 px-3 py-1.5 text-center text-[11px] text-amber-200/90">
          <FlaskConical className="h-3.5 w-3.5 shrink-0" />
          <span><strong>DEMO MODE</strong> · Sample data, simulated payments (no real charges), and local JSON persistence. Switch to Supabase/Gemini/Razorpay by setting env vars.</span>
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0810]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <button onClick={() => setMobileOpen((o) => !o)} className="rounded-lg p-1.5 text-zinc-300 hover:bg-white/10 lg:hidden" aria-label="Menu">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Brand />
          <nav className="ml-4 hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-white/10 text-white' : n.highlight ? 'text-amber-200 hover:bg-amber-400/10' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}>
                <n.icon className="h-4 w-4" />{n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex flex-1 items-center justify-end gap-2 sm:flex-none">
            <SearchBox />
            {!user && !loading && (
              <>
                <Link to="/login" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 hover:text-white sm:block">Sign in</Link>
                <Link to="/signup" className="btn-primary !px-4 !py-2 !text-sm">Join Free</Link>
              </>
            )}
            {user && (
              <>
                {entitlements.allAccess && <Link to="/membership" className="hidden items-center gap-1 rounded-lg border border-amber-300/30 bg-amber-400/10 px-2.5 py-1.5 text-xs font-semibold text-amber-200 xl:flex"><Crown className="h-3.5 w-3.5" /> All-Access</Link>}
                <Notifications />
                <UserMenu />
              </>
            )}
          </div>
        </div>
        {mobileOpen && (
          <div className="border-t border-white/10 bg-[#120e1b] px-4 py-3 lg:hidden">
            <form onSubmit={(e) => { e.preventDefault(); window.location.href = `/search?q=${encodeURIComponent(e.target.q.value)}` }} className="mb-3 flex gap-2">
              <input name="q" placeholder="Search art & artists…" className="input !py-2" />
              <Button type="submit" size="sm"><Search className="h-4 w-4" /></Button>
            </form>
            <div className="grid grid-cols-2 gap-1">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${isActive ? 'bg-violet-600/30 text-white' : 'text-zinc-300'}`}>
                  <n.icon className="h-4 w-4" />{n.label}
                </NavLink>
              ))}
              <Link to="/become-creator" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-amber-200"><Sparkles className="h-4 w-4" />Become a Creator</Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 pb-16 lg:pb-0"><Outlet /></main>

      <footer className="mt-20 border-t border-white/10 bg-[#0d0a15]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div>
            <Brand />
            <p className="mt-3 max-w-xs text-sm muted">Where Every Art Finds Its Audience. A home for independent poets, musicians, painters, storytellers and makers.</p>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-300">Discover</h4>
            <div className="space-y-2 text-sm muted">
              <Link to="/category/poetry" className="block hover:text-white">Poetry & Shayari</Link>
              <Link to="/explore" className="block hover:text-white">Explore All Art</Link>
              <Link to="/creators" className="block hover:text-white">Featured Creators</Link>
              <Link to="/membership" className="block hover:text-white">All-Access Membership</Link>
            </div>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-300">Create</h4>
            <div className="space-y-2 text-sm muted">
              <Link to="/become-creator" className="block hover:text-white">Become a Creator</Link>
              <Link to="/studio" className="block hover:text-white">Creator Studio</Link>
              <Link to="/dashboard" className="block hover:text-white">Collector Dashboard</Link>
              <Link to="/admin" className="block hover:text-white">Admin Console</Link>
            </div>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-300">KALA</h4>
            <p className="text-sm muted">Your art concierge is always available in the corner. Ask about poems, word meanings, artists or subscriptions.</p>
            <div className="mt-4 flex items-center gap-2 text-xs text-violet-300"><MessageCircle className="h-4 w-4" /> Crafted for artists everywhere</div>
          </div>
        </div>
        <div className="border-t border-white/5 py-5 text-center text-xs text-zinc-500">
          © {new Date().getFullYear()} KALASPHERE · Where Every Art Finds Its Audience · Demo mode uses simulated payments
        </div>
      </footer>

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex justify-around border-t border-white/10 bg-[#0d0a15]/95 py-2 backdrop-blur-xl lg:hidden">
        {[
          { to: '/', icon: Home, label: 'Home' },
          { to: '/explore', icon: Compass, label: 'Explore' },
          { to: '/category/poetry', icon: Feather, label: 'Poetry' },
          { to: user?.role === 'creator' ? '/studio' : user?.role === 'admin' ? '/admin' : '/dashboard', icon: Palette, label: 'Hub' },
          { to: '/membership', icon: Crown, label: 'Plans' },
        ].map((item) => (
          <NavLink key={item.label} to={item.to} end={item.to === '/'} className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2 text-[10px] ${isActive ? 'text-violet-300' : 'text-zinc-500'}`}>
            <item.icon className="h-5 w-5" />{item.label}
          </NavLink>
        ))}
      </nav>

      <KalaWidget />
    </div>
  )
}

export function RequireAuth({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="py-24 text-center muted">Checking your session…</div>
  if (!user) return <NavigateToLogin next={location.pathname + location.search} />
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <Shield className="mx-auto h-12 w-12 text-rose-400" />
        <h1 className="mt-4 font-serif text-3xl text-white">Access restricted</h1>
        <p className="mt-2 muted">This area is reserved for {roles.join(' or ')} accounts.</p>
        <Link to="/" className="btn-primary mt-6 inline-flex">Return home</Link>
      </div>
    )
  }
  return children
}

function NavigateToLogin({ next }) {
  const navigate = useNavigate()
  useEffect(() => { navigate(`/login?next=${encodeURIComponent(next)}`, { replace: true }) }, [navigate, next])
  return null
}
