import { Link } from 'react-router-dom'
import { Lock, Crown, Sparkles, ArrowRight, LogIn } from 'lucide-react'
import { Badge, Button } from '../ui/Primitives'
import { formatINR } from '../../lib/constants'

export default function LockedCard({ artwork, creator, onSubscribe, compact = false }) {
  const price = creator?.subscription_price || 49
  const creatorName = creator?.stage_name || 'this creator'

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-amber-300/30 bg-gradient-to-br from-[#241833] via-[#1b1328] to-[#2a1c22] ${compact ? 'p-5' : 'p-6 sm:p-8'}`}>
      <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-amber-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-violet-500/15 blur-3xl" />
      <div className="relative flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/40 bg-amber-400/15 text-amber-200 shadow-glow">
          <Lock className="h-6 w-6" />
        </div>
        <Badge tone="gold"><Crown className="h-3 w-3" /> Creator Exclusive</Badge>
        <h3 className="mt-3 font-serif text-2xl font-semibold text-white sm:text-3xl">Unlock the full experience</h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-300">
          Subscribe to <strong className="text-white">{creatorName}</strong> for “{artwork?.title || 'this creation'}” — plus their entire premium catalogue.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button variant="gold" onClick={onSubscribe}>
            <Sparkles className="h-4 w-4" />
            Subscribe · {formatINR(price)}/mo
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" onClick={() => onSubscribe?.({ purpose: 'all_access', plan: 'monthly' })}>
            <Crown className="h-4 w-4 text-amber-300" /> All-Access
          </Button>
        </div>
        <p className="mt-4 text-[11px] text-zinc-500">
          Already a subscriber? <Link to="/login" className="inline-flex items-center gap-1 text-violet-300 hover:text-white"><LogIn className="h-3 w-3" />Sign in</Link>
          {' · '}Simulated payments in demo mode
        </p>
      </div>
    </div>
  )
}
