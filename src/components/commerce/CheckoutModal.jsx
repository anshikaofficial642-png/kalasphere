import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Crown, ShieldCheck, CreditCard, Loader2, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react'
import { api } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { Button, Modal, Badge } from '../ui/Primitives'
import { formatINR } from '../../lib/constants'

export function CheckoutModal({ open, onClose, order, creator, plans, onSuccess }) {
  const { toast } = useToast()
  const [payment, setPayment] = useState(null)
  const [simulated, setSimulated] = useState(true)
  const [razorpayKeyId, setRazorpayKeyId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [blocked, setBlocked] = useState(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!open || !order) return
    let active = true
    setLoading(true); setBlocked(null); setDone(false); setPayment(null)
    api.post('/payments/create-order', order)
      .then((res) => {
        if (!active) return
        setPayment(res.payment)
        setSimulated(res.simulated)
        setRazorpayKeyId(res.razorpayKeyId)
      })
      .catch((err) => { if (active) setBlocked(err.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [open, order?.purpose, order?.creatorId, order?.plan])

  async function complete(outcome = 'success', providerPaymentId, signature) {
    setProcessing(true)
    try {
      const res = await api.post('/payments/verify', {
        paymentId: payment.id,
        outcome,
        razorpay_payment_id: providerPaymentId,
        razorpay_signature: signature,
      })
      if (outcome !== 'success') { toast('Simulated payment failed. No charge was applied.', 'info'); onClose(); return }
      setDone(true)
      toast('Payment successful — premium access unlocked!')
      setTimeout(() => { onSuccess?.(res); onClose() }, 900)
    } catch (err) {
      toast(err.message, 'error')
      setBlocked(err.message)
    } finally { setProcessing(false) }
  }

  function startRazorpay() {
    if (!window.Razorpay) {
      toast('Razorpay SDK not loaded; use simulated checkout for the demo.', 'info')
      return
    }
    const rzp = new window.Razorpay({
      key: razorpayKeyId,
      amount: payment.amount_inr * 100,
      currency: 'INR',
      name: 'KALASPHERE',
      description: order.purpose === 'all_access' ? 'All-Access Membership' : `${creator?.stage_name || 'Creator'} Subscription`,
      order_id: payment.provider_order_id,
      handler: (response) => complete('success', response.razorpay_payment_id, response.razorpay_signature),
      theme: { color: '#7c3aed' },
    })
    rzp.on('payment.failed', () => complete('failed'))
    rzp.open()
  }

  const title = order?.purpose === 'all_access' ? 'KALASPHERE All-Access' : `Support ${creator?.stage_name || 'Creator'}`
  const planData = plans?.data || plans
  const price = payment?.amount_inr ?? (order?.purpose === 'all_access'
    ? (order.plan === 'yearly' ? planData?.allAccess?.yearly?.price : planData?.allAccess?.monthly?.price)
    : creator?.subscription_price)

  return (
    <Modal open={open} onClose={onClose} title={done ? 'Welcome to premium' : 'Complete your subscription'}>
      {loading ? (
        <div className="flex items-center justify-center gap-3 py-10 muted"><Loader2 className="h-5 w-5 animate-spin text-violet-400" /> Preparing secure checkout…</div>
      ) : blocked ? (
        <div className="space-y-5 text-center py-4">
          <AlertCircle className="mx-auto h-12 w-12 text-amber-300" />
          <p className="text-sm text-zinc-200">{blocked}</p>
          <p className="text-xs muted">We prevent duplicate charges automatically — your existing access is still active.</p>
          <Link to="/dashboard?tab=subscriptions" onClick={onClose} className="btn-primary inline-flex">View my subscriptions</Link>
        </div>
      ) : done ? (
        <div className="space-y-4 py-6 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
          <h4 className="font-serif text-2xl text-white">Access unlocked</h4>
          <p className="text-sm muted">Enjoy the complete collection. Your entitlement is active immediately.</p>
        </div>
      ) : payment ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-violet-400/25 bg-gradient-to-br from-violet-600/15 to-pink-500/10 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2"><Crown className="h-5 w-5 text-amber-300" /><span className="font-serif text-xl text-white">{title}</span></div>
              <Badge tone="gold">{order?.plan === 'yearly' ? 'Yearly' : 'Monthly'}</Badge>
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="font-serif text-4xl font-semibold text-white">{formatINR(price)}</span>
              <span className="text-sm muted">/ {order?.plan === 'yearly' ? 'year' : 'month'}</span>
            </div>
            <p className="mt-2 text-xs muted">
              {order?.purpose === 'all_access'
                ? 'Unlocks eligible premium creations across all participating artists.'
                : `Unlocks all premium creations by ${creator?.stage_name || 'this creator'}.`}
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs">
            <span className="flex items-center gap-2 text-zinc-300"><CreditCard className="h-4 w-4 text-violet-300" /> Payment method</span>
            <span className="font-medium text-white">{simulated ? 'Simulated Checkout (Demo)' : 'Razorpay'}</span>
          </div>

          {simulated ? (
            <div className="space-y-2">
              <Button className="w-full" loading={processing} onClick={() => complete('success')}>
                <Sparkles className="h-4 w-4" /> Pay {formatINR(price)} (Simulated)
              </Button>
              <Button variant="subtle" className="w-full !text-xs" disabled={processing} onClick={() => complete('failed')}>
                Test failed payment
              </Button>
              <p className="text-center text-[11px] text-zinc-500">No real money is charged. Razorpay activates automatically when keys are configured.</p>
            </div>
          ) : (
            <Button className="w-full" loading={processing} onClick={startRazorpay}>Pay {formatINR(price)} with Razorpay</Button>
          )}
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500"><ShieldCheck className="h-3.5 w-3.5" /> Duplicate-charge protection is enforced on the server</p>
        </div>
      ) : null}
    </Modal>
  )
}
