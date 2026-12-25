import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowRight, AlertCircle, KeyRound, CheckCircle2, Sparkles, Eye, EyeOff } from 'lucide-react'
import { endpoints } from '../services/api'
import { useToast } from '../context/ToastContext'

const DEMOS = [
  { label: 'Art Explorer', email: 'user@kalasphere.app', password: 'Demo@123' },
  { label: 'Creator', email: 'ananya@kalasphere.app', password: 'Creator@123' },
  { label: 'Admin', email: 'admin@kalasphere.app', password: 'Admin@123' },
]

export default function ForgotPassword() {
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [showReset, setShowReset] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [resetBusy, setResetBusy] = useState(false)
  const [resetMsg, setResetMsg] = useState('')
  const [resetError, setResetError] = useState('')

  async function submitEmail(e) {
    e.preventDefault()
    setError(''); setMessage('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.')
    setBusy(true)
    try {
      const res = await endpoints.forgotPassword(email.trim())
      setMessage(res.message || 'If an account exists for that email, recovery instructions have been sent.')
      toast('Recovery request processed.', 'info')
      setShowReset(true)
    } catch (err) {
      // Demo builds may not expose the recovery endpoint; still show the demo guidance.
      if (err?.status === 404) {
        setMessage('Demo mode: server-side email delivery is not active. Use one of the demo credentials below to sign in.')
        setShowReset(true)
      } else {
        setError(err.message || 'Could not process your request.')
      }
    } finally { setBusy(false) }
  }

  async function submitReset(e) {
    e.preventDefault()
    setResetError(''); setResetMsg('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setResetError('Enter a valid email address.')
    if (newPassword.length < 6) return setResetError('New password must be at least 6 characters.')
    if (newPassword !== confirmPassword) return setResetError('Passwords do not match.')
    setResetBusy(true)
    try {
      const res = await endpoints.resetPassword({ email: email.trim(), password: newPassword, newPassword })
      setResetMsg(res.message || 'Password updated successfully.')
      toast('Password reset complete!')
    } catch (err) {
      if (err?.status === 404) {
        setResetError('Demo password reset is not enabled on this API build. Please sign in with a demo account below.')
      } else {
        setResetError(err.message || 'Could not reset password.')
      }
    } finally { setResetBusy(false) }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-160px)] max-w-xl items-center px-4 py-12 sm:px-6">
      <div className="w-full">
        <div className="text-center">
          <span className="badge border border-violet-300/30 bg-violet-500/10 text-violet-200"><KeyRound className="h-3 w-3" /> ACCOUNT RECOVERY</span>
          <h1 className="section-title mt-4">Forgot Password?</h1>
          <p className="mt-2 text-sm text-zinc-400">Enter your email and we’ll help you get back into your sphere.</p>
        </div>

        <div className="panel mt-8 p-6 sm:p-8">
          <form onSubmit={submitEmail} noValidate>
            <label htmlFor="fp-email" className="label">Email address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input id="fp-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={`input pl-10 ${error ? 'border-rose-500/60' : ''}`} />
            </div>
            {error && <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-300"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}
            <button type="submit" disabled={busy} className="btn-primary mt-5 w-full disabled:opacity-60">
              {busy ? 'Sending…' : 'Send recovery instructions'}<ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {message && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />{message}
            </div>
          )}

          {showReset && (
            <form onSubmit={submitReset} noValidate className="mt-6 border-t border-white/10 pt-6">
              <h2 className="font-serif text-lg font-semibold text-white">Demo Password Reset</h2>
              <p className="mt-1 text-xs text-zinc-400">Try resetting a password right here in demo mode.</p>
              <div className="mt-4 space-y-3">
                <div>
                  <label htmlFor="fp-new" className="label">New password</label>
                  <div className="relative">
                    <input id="fp-new" type={showPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 6 characters" className="input pr-10" />
                    <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label="Toggle password visibility" className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                  </div>
                </div>
                <div>
                  <label htmlFor="fp-confirm" className="label">Confirm new password</label>
                  <input id="fp-confirm" type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat new password" className="input" />
                </div>
              </div>
              {resetError && <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{resetError}</p>}
              {resetMsg && <p className="mt-3 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">{resetMsg}</p>}
              <button type="submit" disabled={resetBusy} className="btn-ghost mt-4 w-full disabled:opacity-60">{resetBusy ? 'Updating…' : 'Reset password'}</button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-zinc-400">
            Remembered it? <Link to="/login" className="font-semibold text-violet-300 hover:text-white">Back to sign in</Link>
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] p-5">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-amber-200"><Sparkles className="h-3.5 w-3.5" /> Demo Credentials</p>
          <p className="mt-1 text-xs text-zinc-400">Use any of these accounts to sign in directly.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {DEMOS.map((d) => (
              <button key={d.email} type="button" onClick={() => setEmail(d.email)} className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left transition hover:border-amber-300/50">
                <span className="block text-xs font-semibold text-white">{d.label} <span className="badge ml-1 bg-amber-500/20 text-[9px] text-amber-200">DEMO</span></span>
                <span className="mt-0.5 block truncate font-mono text-[10px] text-zinc-400">{d.email}</span>
                <span className="block font-mono text-[10px] text-zinc-500">{d.password}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
