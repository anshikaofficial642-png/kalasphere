import { useEffect, useState } from 'react'
import { CheckSquare, Square, Hammer, RotateCcw, BookOpen, Sparkles } from 'lucide-react'
import VideoStage from './VideoStage'
import LockedCard from './LockedCard'

const STORE_KEY = 'kalasphere_crafts_progress'

function load(key) {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}')[key] || { materials: [], steps: [] } }
  catch { return { materials: [], steps: [] } }
}

export default function CraftsGuide({ artwork, creator, entitled, allAccess, onSubscribe }) {
  const locked = Boolean(artwork?.locked)
  const meta = artwork?.metadata || {}
  const materials = locked ? [] : (Array.isArray(meta.materials) ? meta.materials : [])
  const steps = locked ? [] : (Array.isArray(meta.steps) ? meta.steps : [])

  const [checked, setChecked] = useState(() => load(artwork?.id))
  useEffect(() => { setChecked(load(artwork?.id)) }, [artwork?.id, locked])

  function toggle(kind, index) {
    const current = checked[kind] || []
    const next = { ...checked, [kind]: current.includes(index) ? current.filter((i) => i !== index) : [...current, index] }
    setChecked(next)
    try {
      const all = JSON.parse(localStorage.getItem(STORE_KEY) || '{}')
      all[artwork.id] = next
      localStorage.setItem(STORE_KEY, JSON.stringify(all))
    } catch { /* ignore */ }
  }

  function reset() {
    setChecked({ materials: [], steps: [] })
    try {
      const all = JSON.parse(localStorage.getItem(STORE_KEY) || '{}')
      delete all[artwork.id]
      localStorage.setItem(STORE_KEY, JSON.stringify(all))
    } catch { /* ignore */ }
  }

  const checkedMaterials = (checked.materials || []).length
  const checkedSteps = (checked.steps || []).length

  return (
    <div className="space-y-5">
      {locked ? (
        <>
          <div className="panel p-6 sm:p-10">
            <span className="badge border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"><Hammer className="h-3 w-3" />Hands-on tutorial</span>
            <h3 className="mt-3 font-serif text-2xl font-semibold text-white">Materials &amp; step-by-step guide</h3>
            <p className="mt-3 whitespace-pre-line text-sm text-zinc-300">{artwork?.preview || 'Subscribe to unlock the full tutorial.'}</p>
          </div>
          <LockedCard artwork={artwork} creator={creator} entitled={entitled} allAccess={allAccess} onSubscribe={onSubscribe} />
        </>
      ) : (
        <>
          <VideoStage artwork={artwork} creator={creator} entitled={entitled} allAccess={allAccess} onSubscribe={onSubscribe} label="Watch studio demo" compact />
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="panel p-5 sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-serif text-2xl font-semibold text-white"><BookOpen className="h-5 w-5 text-emerald-300" />Materials checklist</h3>
                <span className="badge border border-white/10 bg-white/5 text-zinc-300">{checkedMaterials}/{materials.length} ready</span>
              </div>
              {materials.length ? (
                <ul className="space-y-2">
                  {materials.map((m, i) => {
                    const done = (checked.materials || []).includes(i)
                    return (
                      <li key={i}>
                        <button onClick={() => toggle('materials', i)} className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${done ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100' : 'border-white/10 bg-white/[0.03] text-zinc-200 hover:border-violet-400/40'}`}>
                          {done ? <CheckSquare className="h-4 w-4 shrink-0 text-emerald-300" /> : <Square className="h-4 w-4 shrink-0 text-zinc-500" />}
                          <span className={done ? 'line-through opacity-75' : ''}>{m}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : <p className="text-sm text-zinc-400">No materials list provided for this tutorial.</p>}
            </section>

            <section className="panel p-5 sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-serif text-2xl font-semibold text-white"><Hammer className="h-5 w-5 text-amber-300" />Step-by-step tutorial</h3>
                <button onClick={reset} className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-white"><RotateCcw className="h-3 w-3" />Reset checklist</button>
              </div>
              {steps.length ? (
                <ol className="space-y-3">
                  {steps.map((s, i) => {
                    const done = (checked.steps || []).includes(i)
                    return (
                      <li key={i}>
                        <button onClick={() => toggle('steps', i)} className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition ${done ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100' : 'border-white/10 bg-white/[0.03] text-zinc-200 hover:border-violet-400/40'}`}>
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${done ? 'bg-emerald-500/30 text-emerald-200' : 'bg-violet-500/20 text-violet-200'}`}>{String(i + 1).padStart(2, '0')}</span>
                          <span className={`flex-1 leading-relaxed ${done ? 'line-through opacity-75' : ''}`}>{s}</span>
                          {done ? <CheckSquare className="h-4 w-4 shrink-0 text-emerald-300" /> : <Square className="h-4 w-4 shrink-0 text-zinc-500" />}
                        </button>
                      </li>
                    )
                  })}
                </ol>
              ) : <p className="text-sm text-zinc-400">Step notes are not available for this tutorial yet.</p>}
              <p className="mt-4 text-xs text-zinc-500">{checkedSteps}/{steps.length} steps completed · Your checklist is saved on this device.</p>
            </section>
          </div>
          {checkedSteps === steps.length && steps.length > 0 && (
            <div className="panel flex items-center gap-3 border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-100"><Sparkles className="h-5 w-5 shrink-0" />Lovely work — you’ve completed every step of “{artwork.title}”.</div>
          )}
        </>
      )}
    </div>
  )
}
