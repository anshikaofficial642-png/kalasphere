import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CreditCard, ShieldCheck, Lock, CheckCircle2, XCircle, AlertTriangle, Sparkles } from 'lucide-react'
import Modal from './Modal'
import { endpoints } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { inr } from '../utils/format'

export default function CheckoutModal({ open, onClose, purpose, creator, plan = 'monthly', amount, onSuccess }) {
  const { refreshEntitlements, status } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [step, setStep] = useState('review') // review | processing | success | failed
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [method, setMethod] = useState('UPI')

  const simulated = status.payments === 'simulated'
  const title = purpose === 'all_access'
    ? `KALASPHERE All-Access (${plan === 'yearly' ? 'Yearly' : 'Monthly'})`
    : `Subscribe to ${creator?.stage_name || 'Creator'}`

  async function startCheckout() {
    setError(''); setStep('processing')
    try {
      const res = await endpoints.createOrder({ purpose, creatorId: creator?.id, plan })
      setOrder(res.payment)
      if (!res.simulated) {
        // Razorpay Checkout integration point — requires RAZORPAY_KEY_ID configured on server.
        toast('Live Razorpay checkout is not wired in this demo build; using simulated completion.', 'info')
      }
      setTimeout(() => setStep('confirm'), 650)
    } catch (err) {
      setError(err.message); setStep('review')
    }
  }

  async function complete(outcome) {
    if (!order) return
    setStep('processing'); setError('')
    try {
      const res = await endpoints.verifyPayment({ paymentId: order.id, outcome })
      await refreshEntitlements()
      if (res.activated) {
        setStep('success')
        toast('Premium access unlocked!')
        onSuccess?.()
      } else {
        setStep('failed'); setError('Payment was not completed. No access was granted.')
      }
    } catch (err) {
      setStep('failed'); setError(err.message)
    }
  }

  function close() {
    setStep('review'); setOrder(null); setError(''); onClose()
  }

  return (
    <Modal open={open} onClose={close} title={step === 'success' ? 'Welcome to Premium' : 'Secure Checkout'}>
      {simulated && step !== 'success' && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span><strong>Simulated payment flow.</strong> No real money is charged and no Razorpay transaction is created. Razorpay-ready server hooks are in place for production.</span>
        </div>
      )}

      {step === 'success' ? (
        <div className="py-4 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400"><CheckCircle2 className="h-9 w-9" /></div>
          <h4 className="text-xl font-semibold text-white">Access Unlocked</h4>
          <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-400">{title} is now active. You can enjoy all eligible premium creations immediately.</p>
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={close} className="btn-primary">Start Exploring</button>
            <button onClick={() => { close(); navigate('/dashboard?tab=subscriptions') }} className="btn-ghost">View Subscriptions</button>
          </div>
        </div>
      ) : step === 'failed' ? (
        <div className="py-4 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/20 text-rose-400"><XCircle className="h-9 w-9" /></div>
          <h4 className="text-xl font-semibold text-white">Payment Not Completed</h4>
          <p className="mt-2 text-sm text-zinc-400">{error || 'No charge was made and no subscription was activated.'}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => { setStep('review'); setOrder(null) }} className="btn-primary">Try Again</button>
            <button onClick={close} className="btn-ghost">Close</button>
          </div>
        </div>
      ) : step === 'confirm' && order ? (
        <div>
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex justify-between text-sm"><span className="text-zinc-400">Order ID</span><span className="font-mono text-xs text-zinc-200">{order.provider_order_id}</span></div>
            <div className="mt-2 flex justify-between text-sm"><span className="text-zinc-400">Amount</span><span className="font-semibold text-white">{inr(order.amount_inr)}</span></div>
            <div className="mt-2 flex justify-between text-sm"><span className="text-zinc-400">Method</span><span className="text-zinc-200">{method}</span></div>
          </div>
          <p className="mt-4 text-xs text-zinc-400">Complete the simulated payment confirmation to activate your access.</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button onClick={() => complete('success')} className="btn-primary"><CheckCircle2 className="h-4 w-4" />Complete Payment</button>
            <button onClick={() => complete('failed')} className="btn-ghost"><XCircle className="h-4 w-4" />Simulate Failure</button>
          </div>
        </div>
      ) : (
        <div>
          <div className="flex items-center gap-3 rounded-xl border border-violet-400/25 bg-violet-500/10 p-4">
            {creator ? <img src={creator.avatar || '/art/av-1.svg'} alt="" className="h-12 w-12 rounded-xl object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-pink-500"><Sparkles className="h-6 w-6 text-white" /></span>}
            <div className="flex-1"><p className="font-semibold text-white">{title}</p><p className="text-xs text-zinc-400">{purpose === 'all_access' ? 'Eligible premium art across participating creators' : `Exclusive premium work by ${creator?.stage_name}`}</p></div>
            <span className="text-xl font-bold text-white">{inr(amount ?? (purpose === 'all_access' ? (plan === 'yearly' ? 1499 : 199) : creator?.subscription_price || 49))}</span>
          </div>
          <div className="mt-4">
            <p className="label">Payment method (simulated)</p>
            <div className="grid grid-cols-3 gap-2">
              {['UPI', 'Card', 'Netbanking'].map((m) => <button key={m} onClick={() => setMethod(m)} className={`rounded-xl border px-3 py-2.5 text-sm transition ${method === m ? 'border-violet-400 bg-violet-500/20 text-white' : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25'}`}>{m}</button>)}
            </div>
          </div>
          {error && <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}
          <button onClick={startCheckout} disabled={step === 'processing'} className="btn-primary mt-5 w-full disabled:opacity-60">
            <CreditCard className="h-4 w-4" />{step === 'processing' ? 'Creating order…' : `Continue to Pay ${inr(amount ?? (purpose === 'all_access' ? (plan === 'yearly' ? 1499 : 199) : creator?.subscription_price || 49))}`}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500"><ShieldCheck className="h-3.5 w-3.5" />Server-side entitlement checks · No double charging · <Lock className="h-3 w-3" />Secure by design</p>
        </div>
      )}
    </Modal>
  )
}
