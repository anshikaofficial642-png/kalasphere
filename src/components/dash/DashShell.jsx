import { useSearchParams } from 'react-router-dom'
import { AlertCircle, RefreshCw } from 'lucide-react'
import Loading from '../Loading'

export function useDashTab(tabs, defaultTab) {
  const [params, setParams] = useSearchParams()
  const raw = params.get('tab')
  const tab = tabs.some((t) => t.id === raw) ? raw : (defaultTab || tabs[0]?.id)
  const setTab = (id) => setParams((prev) => {
    const next = new URLSearchParams(prev)
    next.set('tab', id)
    return next
  })
  return [tab, setTab]
}

export function StatusPill({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-white/10 text-zinc-200 border-white/15',
    success: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    warning: 'bg-amber-500/15 text-amber-200 border-amber-400/25',
    danger: 'bg-rose-500/15 text-rose-300 border-rose-400/25',
    violet: 'bg-violet-500/15 text-violet-200 border-violet-400/25',
    gold: 'bg-amber-400/15 text-amber-200 border-amber-300/30',
  }
  return <span className={`badge border ${tones[tone] || tones.neutral} ${className}`}>{children}</span>
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  )
}

export function ErrorBanner({ error, onRetry }) {
  return (
    <div className="panel flex flex-col items-start gap-3 border-rose-500/30 bg-rose-500/[0.07] p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
        <div>
          <h3 className="font-semibold text-white">Couldn’t load your studio data</h3>
          <p className="mt-0.5 text-sm text-rose-200/80">{error}</p>
        </div>
      </div>
      {onRetry && <button onClick={onRetry} className="btn-ghost shrink-0 text-sm"><RefreshCw className="h-4 w-4" />Retry</button>}
    </div>
  )
}

export default function DashShell({ eyebrow, title, subtitle, actions, tabs, tab, setTab, loading, error, onRetry, children }) {
  const active = tabs.find((t) => t.id === tab) || tabs[0]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          {eyebrow && <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-violet-300/90">{eyebrow}</p>}
          <h1 className="font-serif text-4xl font-semibold tracking-tight text-gradient sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl text-sm text-zinc-400">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>

      <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-7">
        <aside className="hidden lg:block">
          <nav className="panel sticky top-24 flex flex-col gap-1 p-2.5" aria-label="Dashboard sections">
            {tabs.map((item) => {
              const Icon = item.icon
              const isActive = item.id === active?.id
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition ${isActive
                    ? 'bg-gradient-to-r from-violet-500/25 to-pink-500/15 text-white shadow-[inset_0_0_0_1px_rgba(167,139,250,.35)]'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white'}`}
                >
                  {Icon && <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-violet-300' : 'text-zinc-500'}`} />}
                  <span className="flex-1 font-medium">{item.label}</span>
                  {item.badge > 0 && <span className="rounded-full bg-pink-500/25 px-2 py-0.5 text-[10px] font-bold text-pink-200">{item.badge}</span>}
                </button>
              )
            })}
          </nav>
        </aside>

        <div className="min-w-0">
          <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {tabs.map((item) => {
              const Icon = item.icon
              const isActive = item.id === active?.id
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${isActive
                    ? 'border-violet-400/50 bg-violet-500/20 text-white'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400'}`}
                >
                  {Icon && <Icon className="h-3.5 w-3.5" />}{item.label}
                  {item.badge > 0 && <span className="rounded-full bg-pink-500/30 px-1.5 text-[10px] text-pink-100">{item.badge}</span>}
                </button>
              )
            })}
          </div>

          {loading ? <Loading full label="Opening your space…" /> : error ? <ErrorBanner error={error} onRetry={onRetry} /> : children}
        </div>
      </div>
    </div>
  )
}
