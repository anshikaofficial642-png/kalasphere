import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Sparkles, Crown, Palette, Shield, ArrowRight, Lock, Mail } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Button, Field } from '../components/ui/Primitives'
import { DEMO_ACCOUNTS } from '../lib/constants'

const DEMO_ICONS = { user: Crown, creator: Palette, admin: Shield }

export default function Login() {
  const { login, demoLogin, demoMode } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') || '/'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await login(email, password)
      toast(`Welcome back, ${res.user.full_name.split(' ')[0]}!`)
      navigate(next, { replace: true })
    } catch (err) {
      toast(err.message, 'error')
    } finally { setBusy(false) }
  }

  async function quickLogin(role) {
    setBusy(true)
    try {
      const res = await demoLogin(role)
      toast(`Signed in as ${res.user.full_name} (${role})`)
      navigate(role === 'admin' ? '/admin' : role === 'creator' ? '/studio' : next, { replace: true })
    } catch (err) {
      toast(err.message, 'error')
    } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1fr] lg:py-20">
      <div className="panel p-7 sm:p-9">
        <span className="badge bg-violet-500/15 text-violet-200"><Sparkles className="h-3 w-3" /> Welcome back</span>
        <h1 className="mt-4 font-serif text-4xl font-semibold text-white">Sign in to KALASPHERE</h1>
        <p className="mt-2 text-sm muted">Your library, subscriptions and favourite artists are waiting.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <Field label="Email">
            <div className="relative"><Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" /><input className="input !pl-10" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div>
          </Field>
          <Field label="Password">
            <div className="relative"><Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" /><input className="input !pl-10" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></div>
          </Field>
          <Button type="submit" className="w-full" loading={busy}>Sign in <ArrowRight className="h-4 w-4" /></Button>
        </form>
        <p className="mt-6 text-center text-sm muted">New here? <Link to="/signup" className="font-medium text-violet-300 hover:underline">Create a free account</Link></p>
      </div>

      <div className="space-y-5">
        <div className="panel p-7">
          <span className="badge bg-amber-400/15 text-amber-200">{demoMode ? 'One-click Demo Access' : 'Demo Mode Unavailable'}</span>
          <h2 className="mt-3 font-serif text-2xl text-white">Explore every role instantly</h2>
          <p className="mt-1 text-xs muted">No keys or signup needed — jump straight into the full experience.</p>
          <div className="mt-5 space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = DEMO_ICONS[acc.role]
              return (
                <button key={acc.role} disabled={!demoMode || busy} onClick={() => quickLogin(acc.role)} className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-left transition hover:border-violet-400/50 hover:bg-violet-500/10 disabled:opacity-40">
                  <span className="rounded-xl bg-violet-500/15 p-2.5 text-violet-300"><Icon className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white">{acc.label}</div>
                    <div className="truncate text-[11px] muted">{acc.email} · {acc.note}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-500" />
                </button>
              )
            })}
          </div>
        </div>
        <div className="panel p-5 text-xs muted">
          <div className="font-semibold text-zinc-200">Demo credentials</div>
          <div className="mt-2 space-y-1">
            {DEMO_ACCOUNTS.map((a) => <div key={a.role} className="flex justify-between gap-2"><span>{a.email}</span><span className="text-violet-300">{a.password}</span></div>)}
          </div>
        </div>
      </div>
    </div>
  )
}
