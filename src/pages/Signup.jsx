import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Feather, Palette, Sparkles, ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Button, Field } from '../components/ui/Primitives'
import { LANGUAGES } from '../lib/constants'

export default function Signup() {
  const { signup } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [role, setRole] = useState(params.get('role') === 'creator' ? 'creator' : 'user')
  const [form, setForm] = useState({ fullName: '', email: '', password: '', stageName: '', location: '', bio: '', categories: ['poetry'] })
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  async function submit(e) {
    e.preventDefault()
    if (form.password.length < 6) return toast('Password must be at least 6 characters.', 'error')
    setBusy(true)
    try {
      const res = await signup({
        email: form.email,
        password: form.password,
        fullName: form.fullName,
        role,
        stageName: role === 'creator' ? (form.stageName || form.fullName) : undefined,
        bio: role === 'creator' ? form.bio : undefined,
        location: form.location,
        categories: role === 'creator' ? form.categories : undefined,
      })
      toast(role === 'creator' ? 'Application received! An admin will review your creator profile.' : `Welcome to KALASPHERE, ${res.user.full_name.split(' ')[0]}!`)
      navigate(role === 'creator' ? '/studio' : '/dashboard', { replace: true })
    } catch (err) {
      toast(err.message, 'error')
    } finally { setBusy(false) }
  }

  function toggleCategory(cat) {
    set('categories', form.categories.includes(cat) ? form.categories.filter((c) => c !== cat) : [...form.categories, cat])
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="panel p-7 sm:p-9">
        <span className="badge bg-violet-500/15 text-violet-200"><Sparkles className="h-3 w-3" /> Join the community</span>
        <h1 className="mt-4 font-serif text-4xl font-semibold text-white">Create your KALASPHERE account</h1>
        <p className="mt-2 text-sm muted">Art explorers discover and collect. Creators publish and earn.</p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setRole('user')} className={`rounded-xl border p-4 text-left transition ${role === 'user' ? 'border-violet-400 bg-violet-600/20' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
            <Feather className="h-5 w-5 text-violet-300" />
            <div className="mt-2 font-serif text-xl text-white">Art Explorer</div>
            <div className="text-xs muted">Discover, save & subscribe</div>
          </button>
          <button type="button" onClick={() => setRole('creator')} className={`rounded-xl border p-4 text-left transition ${role === 'creator' ? 'border-amber-300 bg-amber-400/15' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
            <Palette className="h-5 w-5 text-amber-300" />
            <div className="mt-2 font-serif text-xl text-white">Creator / Artist</div>
            <div className="text-xs muted">Publish your work & earn</div>
          </button>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><input className="input" required value={form.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="Your name" /></Field>
            <Field label="Email"><input className="input" type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" /></Field>
          </div>
          <Field label="Password" hint="At least 6 characters."><input className="input" type="password" required minLength={6} value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="••••••••" /></Field>
          {role === 'creator' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Stage name"><input className="input" value={form.stageName} onChange={(e) => set('stageName', e.target.value)} placeholder="How fans know you" /></Field>
                <Field label="Location"><input className="input" value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="City, Country" /></Field>
              </div>
              <Field label="Short bio"><textarea className="input min-h-20" value={form.bio} onChange={(e) => set('bio', e.target.value)} placeholder="Tell us about your art…" /></Field>
              <Field label="Primary disciplines">
                <div className="flex flex-wrap gap-1.5">
                  {['poetry', 'paintings', 'photography', 'music', 'stories', 'dance', 'digital', 'films', 'crafts', 'other'].map((c) => (
                    <button type="button" key={c} onClick={() => toggleCategory(c)} className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition ${form.categories.includes(c) ? 'bg-amber-300 text-[#1a1020]' : 'border border-white/10 bg-white/5 text-zinc-300'}`}>{c}</button>
                  ))}
                </div>
              </Field>
              <p className="rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-xs text-amber-100">Creator profiles are reviewed by an admin before publishing. In demo mode you can sign in with the approved creator account to explore Studio immediately.</p>
            </>
          )}
          <Button type="submit" className="w-full" loading={busy}>Create account <ArrowRight className="h-4 w-4" /></Button>
        </form>
        <p className="mt-6 text-center text-sm muted">Already have an account? <Link to="/login" className="font-medium text-violet-300 hover:underline">Sign in</Link></p>
      </div>
    </div>
  )
}
