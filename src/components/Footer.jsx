import { Link } from 'react-router-dom'
import { Sparkles, Instagram, Youtube, Mail, Heart } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Footer() {
  const { status } = useAuth()
  return (
    <footer className="mt-20 border-t border-white/10 bg-[#0d0915]">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-300"><Sparkles className="h-5 w-5 text-white" /></span>
              <span className="font-serif text-2xl font-semibold text-white">KALASPHERE</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-zinc-400">Where Every Art Finds Its Audience. A home for independent poets, musicians, painters, storytellers and makers.</p>
            <div className="mt-4 flex gap-2 text-zinc-400">
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="rounded-lg border border-white/10 p-2 hover:border-violet-400 hover:text-white"><Instagram className="h-4 w-4" /></a>
              <a href="https://youtube.com" target="_blank" rel="noreferrer" className="rounded-lg border border-white/10 p-2 hover:border-violet-400 hover:text-white"><Youtube className="h-4 w-4" /></a>
              <a href="mailto:hello@kalasphere.app" className="rounded-lg border border-white/10 p-2 hover:border-violet-400 hover:text-white"><Mail className="h-4 w-4" /></a>
            </div>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-300">Discover</h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li><Link to="/explore" className="hover:text-white">Explore Art</Link></li>
              <li><Link to="/categories" className="hover:text-white">All Categories</Link></li>
              <li><Link to="/category/poetry" className="hover:text-white">Poetry & Shayari</Link></li>
              <li><Link to="/creators" className="hover:text-white">Featured Creators</Link></li>
              <li><Link to="/search" className="hover:text-white">Search</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-300">For Creators</h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li><Link to="/signup?role=creator" className="hover:text-white">Become a Creator</Link></li>
              <li><Link to="/studio" className="hover:text-white">Creator Studio</Link></li>
              <li><Link to="/membership" className="hover:text-white">Membership Plans</Link></li>
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-300">Account</h4>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
              <li><Link to="/signup" className="hover:text-white">Create Account</Link></li>
              <li><Link to="/dashboard" className="hover:text-white">My Dashboard</Link></li>
              <li><Link to="/admin" className="hover:text-white">Admin Console</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} KALASPHERE. Crafted for art that deserves an audience.</p>
          <p className="flex items-center gap-2">Made with <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" /> · {status.payments === 'simulated' ? 'Demo payments are simulated (no real charges)' : 'Live payments'}</p>
        </div>
      </div>
    </footer>
  )
}
