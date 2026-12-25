export default function StatCard({ label, value, icon: Icon, accent = 'violet', hint }) {
  const tones = {
    violet: 'text-violet-300 bg-violet-500/10 border-violet-400/20',
    pink: 'text-pink-300 bg-pink-500/10 border-pink-400/20',
    gold: 'text-amber-200 bg-amber-500/10 border-amber-400/20',
    green: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20',
    blue: 'text-sky-300 bg-sky-500/10 border-sky-400/20',
  }
  return (
    <div className="panel p-4 sm:p-5 card-hover">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-zinc-400">{label}</p>
          <p className="mt-2 text-2xl font-bold text-white sm:text-3xl">{value}</p>
          {hint && <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
        </div>
        {Icon && <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${tones[accent] || tones.violet}`}><Icon className="h-5 w-5" /></span>}
      </div>
    </div>
  )
}
