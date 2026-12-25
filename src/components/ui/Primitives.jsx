import React from 'react'
import { X, Loader2, Inbox, Crown, Feather, Palette, Camera, Music2, BookOpen, Sparkles, Monitor, Clapperboard, Hammer, Shapes } from 'lucide-react'

const ICONS = { Feather, Palette, Camera, Music2, BookOpen, Sparkles, Monitor, Clapperboard, Hammer, Shapes }
export function CategoryIcon({ name, className = 'h-5 w-5' }) {
  const Icon = ICONS[name] || Shapes
  return <Icon className={className} />
}

export function Button({ children, variant = 'primary', size = 'md', className = '', loading = false, ...props }) {
  const variants = {
    primary: 'btn-primary',
    ghost: 'btn-ghost',
    gold: 'btn-gold',
    danger: 'inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-5 py-2.5 font-semibold text-rose-200 transition hover:bg-rose-500/25',
    subtle: 'inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.05] px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-white/10',
  }
  const sizes = { sm: 'px-3.5 py-1.5 text-xs', md: '', lg: 'px-7 py-3 text-base' }
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`${variants[variant] || variants.primary} ${sizes[size]} disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
}

export function Badge({ children, tone = 'violet', className = '' }) {
  const tones = {
    violet: 'bg-violet-500/20 text-violet-200 border border-violet-400/30',
    gold: 'bg-amber-400/15 text-amber-200 border border-amber-300/30',
    rose: 'bg-pink-500/15 text-pink-200 border border-pink-400/30',
    green: 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/30',
    muted: 'bg-white/5 text-zinc-300 border border-white/10',
    red: 'bg-rose-500/15 text-rose-200 border border-rose-400/30',
  }
  return <span className={`badge ${tones[tone] || tones.violet} ${className}`}>{children}</span>
}

export function PremiumBadge({ free = false }) {
  return free
    ? <Badge tone="green">FREE</Badge>
    : <Badge tone="gold"><Crown className="h-3 w-3" /> PREMIUM</Badge>
}

export function Modal({ open, onClose, title, children, wide = false }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div
        className={`panel animate-fadeUp max-h-[90vh] w-full overflow-y-auto p-6 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h3 className="font-serif text-2xl font-semibold text-white">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Tabs({ tabs, active, onChange, className = '' }) {
  return (
    <div className={`no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.03] p-1 ${className}`}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
            active === t.id ? 'bg-violet-600/80 text-white shadow-glow' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function Skeleton({ className = 'h-32 w-full' }) {
  return <div className={`animate-pulse rounded-xl bg-white/[0.06] ${className}`} />
}

export function EmptyState({ title = 'Nothing here yet', description = '', icon: Icon = Inbox, action }) {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 rounded-2xl bg-violet-500/10 p-4 text-violet-300"><Icon className="h-8 w-8" /></div>
      <h3 className="font-serif text-2xl text-white">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      {children}
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  )
}

export function Avatar({ src, name = 'K', size = 'md', className = '' }) {
  const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-11 w-11 text-base', lg: 'h-20 w-20 text-2xl', xl: 'h-28 w-28 text-4xl' }
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-full border border-violet-400/30 bg-violet-950 ${sizes[size]} ${className}`}>
      {src ? <img src={src} alt={name} className="h-full w-full object-cover" />
        : <span className="flex h-full w-full items-center justify-center font-serif text-violet-200">{String(name)[0]}</span>}
    </div>
  )
}

export function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="mt-1 text-sm muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function StatCard({ label, value, sub, icon: Icon, tone = 'violet' }) {
  const tones = { violet: 'text-violet-300 bg-violet-500/10', gold: 'text-amber-300 bg-amber-400/10', green: 'text-emerald-300 bg-emerald-500/10', rose: 'text-pink-300 bg-pink-500/10' }
  return (
    <div className="panel card-hover p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-zinc-400">{label}</span>
        {Icon && <span className={`rounded-lg p-2 ${tones[tone]}`}><Icon className="h-4 w-4" /></span>}
      </div>
      <div className="mt-3 font-serif text-3xl font-semibold text-white">{value}</div>
      {sub && <div className="mt-1 text-xs muted">{sub}</div>}
    </div>
  )
}

export function LoadingBlock({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-zinc-400">
      <Loader2 className="h-5 w-5 animate-spin text-violet-400" /> {label}
    </div>
  )
}
