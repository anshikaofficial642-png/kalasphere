import { useState } from 'react'
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Menu, X, Bell, ChevronDown, Sparkles, User, LayoutDashboard, Mic2, Shield, LogOut, Crown } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore' },
  { to: '/categories', label: 'Categories' },
  { to: '/creators', label: 'Creators' },
  { to: '/membership', label: 'Membership' },
  { to: '/about', label: 'About Us' },
]

export default function Navbar() {
  const { user, isAdmin, isCreator, logout, entitlements } = useAuth()
  const [mobile, setMobile] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menu, setMenu] = useState(false)
  const navigate = useNavigate()

  function submitSearch(e) {
    e.preventDefault()
    navigate(`/search?q=${encodeURIComponent(query)}`)
    setSearchOpen(false); setMobile(false)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-ink/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-5 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-300 shadow-glow">
            <Sparkles className="h-5 w-5 text-white" />
          </span>
          <span className="font-serif text-2xl font-semibold tracking-wide text-white">KALA<span className="text-gradient">SPHERE</span></span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) => `rounded-lg px-3 py-2 text-[13px] font-medium transition ${isActive ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white'}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <form onSubmit={submitSearch} className={`hidden items-center md:flex ${searchOpen ? 'w-56' : 'w-9'} transition-all`}>
            {searchOpen ? (
              <div className="flex w-full items-center gap-1 rounded-xl border border-violet-400/40 bg-white/[0.06] px-2.5 py-1.5">
                <Search className="h-4 w-4 text-violet-300" />
                <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onBlur={() => !query && setSearchOpen(false)} placeholder="Artists, poems, art…" className="w-full bg-transparent text-sm text-white outline-none placeholder-zinc-500" />
              </div>
            ) : (
              <button onClick={() => setSearchOpen(true)} className="rounded-lg p-2 text-zinc-300 hover:bg-white/10 hover:text-white"><Search className="h-5 w-5" /></button>
            )}
          </form>

          {user ? (
            <div className="relative">
              <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-1 pl-1 pr-2.5 hover:border-violet-400/40">
                <img src={user.avatar || '/art/av-1.svg'} alt="" className="h-7 w-7 rounded-lg object-cover" />
                <span className="hidden max-w-[100px] truncate text-xs font-medium text-white sm:block">{user.full_name.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              </button>
              {menu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                  <div className="glass-strong absolute right-0 mt-2 w-60 rounded-2xl p-2 shadow-card z-20 animate-fadeUp">
                    <div className="border-b border-white/10 px-3 py-2">
                      <p className="truncate text-sm font-semibold text-white">{user.full_name}</p>
                      <p className="truncate text-xs text-zinc-400">{user.email}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        <span className="badge bg-violet-500/20 text-violet-200 capitalize">{user.role}</span>
                        {entitlements?.allAccess && <span className="badge bg-amber-500/20 text-amber-200"><Crown className="h-3 w-3" />All-Access</span>}
                      </div>
                    </div>
                    <div className="py-1">
                      <Link to="/dashboard" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"><LayoutDashboard className="h-4 w-4 text-violet-300" />My Dashboard</Link>
                      {isCreator && <Link to="/studio" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"><Mic2 className="h-4 w-4 text-pink-300" />Creator Studio</Link>}
                      {isAdmin && <Link to="/admin" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"><Shield className="h-4 w-4 text-amber-300" />Admin Console</Link>}
                      <Link to="/dashboard?tab=notifications" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"><Bell className="h-4 w-4 text-sky-300" />Notifications</Link>
                      <Link to="/dashboard?tab=settings" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"><User className="h-4 w-4 text-zinc-300" />Account Settings</Link>
                    </div>
                    <button onClick={() => { logout(); setMenu(false); navigate('/') }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10"><LogOut className="h-4 w-4" />Sign out</button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 hover:text-white">Login</Link>
              <Link to="/signup" className="btn-primary !px-4 !py-2 text-sm">Sign Up</Link>
            </div>
          )}

          <button onClick={() => setMobile(!mobile)} className="rounded-lg p-2 text-zinc-300 hover:bg-white/10 lg:hidden"><Menu className="h-5 w-5" /></button>
        </div>
      </div>

      {mobile && (
        <div className="border-t border-white/10 bg-[#120e1b] px-4 pb-5 pt-3 lg:hidden animate-fadeUp">
          <form onSubmit={submitSearch} className="mb-3 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2">
            <Search className="h-4 w-4 text-zinc-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search KALASPHERE…" className="w-full bg-transparent text-sm outline-none placeholder-zinc-500" />
          </form>
          <nav className="grid gap-1">
            {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.to === '/'} onClick={() => setMobile(false)} className={({ isActive }) => `rounded-lg px-3 py-2.5 text-sm ${isActive ? 'bg-violet-500/20 text-white' : 'text-zinc-300'}`}>{l.label}</NavLink>)}
            <Link to="/signup?role=creator" onClick={() => setMobile(false)} className="mt-2 btn-primary justify-center">Become a Creator</Link>
            {!user && <Link to="/login" onClick={() => setMobile(false)} className="btn-ghost justify-center">Login / Sign Up</Link>}
          </nav>
          <button onClick={() => setMobile(false)} className="sr-only"><X /></button>
        </div>
      )}
    </header>
  )
}
