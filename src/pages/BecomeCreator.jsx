import { Link } from 'react-router-dom'
import { Crown, Feather, Sparkles, UploadCloud, Wallet, BarChart3, ArrowRight } from 'lucide-react'

const STEPS = [
  { icon: Feather, title: '1. Apply', text: 'Sign up as a creator with your stage name, disciplines and a short bio. Admin review usually takes minutes in demo mode.' },
  { icon: UploadCloud, title: '2. Publish', text: 'Upload poems, recitations, paintings, music, stories, tutorials or films — free or premium. Your Studio handles drafts and edits.' },
  { icon: Wallet, title: '3. Earn', text: 'Set your monthly subscription price (₹29–₹299). Keep 80% of direct subscriptions and share the All-Access revenue pool pro-rata.' },
  { icon: BarChart3, title: '4. Grow', text: 'Track views, likes, subscribers, earnings and payouts from a single creator dashboard.' },
]

export default function BecomeCreator() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <section className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-sphere-glow p-8 sm:p-14">
        <div className="relative max-w-2xl">
          <span className="badge bg-amber-400/15 text-amber-200"><Sparkles className="h-3 w-3" /> For Independent Artists</span>
          <h1 className="mt-5 font-serif text-5xl font-semibold text-white sm:text-6xl">Your art deserves a stage of its own.</h1>
          <p className="mt-4 text-base text-zinc-300">Bring your verses, your voice, your brush or your camera. KALASPHERE gives you a cinematic storefront, an audience that cares, and a transparent revenue share.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/signup?role=creator" className="btn-primary">Apply as a Creator <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/creators" className="btn-ghost">Meet our artists</Link>
          </div>
        </div>
      </section>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s) => (
          <div key={s.title} className="panel p-6">
            <span className="inline-flex rounded-xl bg-violet-500/10 p-3 text-violet-300"><s.icon className="h-5 w-5" /></span>
            <h3 className="mt-4 font-serif text-2xl text-white">{s.title}</h3>
            <p className="mt-2 text-sm muted">{s.text}</p>
          </div>
        ))}
      </div>
      <div className="panel mt-10 flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-3"><Crown className="h-6 w-6 text-amber-300" /><p className="text-sm text-zinc-300">All-Access-eligible creators also receive a share of every All-Access membership, weighted by views.</p></div>
        <Link to="/membership" className="text-sm font-medium text-amber-200 hover:underline">How memberships work →</Link>
      </div>
    </div>
  )
}
