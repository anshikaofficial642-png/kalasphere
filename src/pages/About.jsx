import { Link } from 'react-router-dom'
import { Crown, Feather, HeartHandshake, Sparkles, ShieldCheck, Globe2 } from 'lucide-react'

const VALUES = [
  { icon: Feather, title: 'Art first', text: 'Poetry and shayari get a home of their own — with word meanings, translation, recitation and reading modes built for verse.' },
  { icon: HeartHandshake, title: 'Fair to creators', text: 'Keep 80% of direct subscriptions, join the pro-rata All-Access revenue pool, and set your own price within platform bounds.' },
  { icon: Crown, title: 'No double charges', text: 'All-Access includes eligible creators; already-covered subscriptions are superseded automatically. You never pay twice.' },
  { icon: ShieldCheck, title: 'Protected premium', text: 'Locked poems, chapters, lyrics and media never leave the server without a verified entitlement.' },
  { icon: Globe2, title: 'Multilingual by design', text: 'Hindi, English, Urdu and Sanskrit with native scripts, Devanagari and Nastaliq typography and curated glossaries.' },
  { icon: Sparkles, title: 'KALA, your companion', text: 'An AI art concierge that recommends creations, explains words, and helps you navigate the platform.' },
]

export default function About() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <span className="badge bg-violet-500/15 text-violet-200"><Sparkles className="h-3 w-3" /> Our Manifesto</span>
        <h1 className="mt-5 font-serif text-5xl font-semibold text-white sm:text-6xl">Where Every Art Finds Its Audience</h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-zinc-300">
          KALASPHERE is a subscription-based OTT stage for independent artists. No gatekeepers, no algorithmic noise — just poetry, music, paintings, cinema, craft and the people who make them.
        </p>
      </div>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {VALUES.map((v) => (
          <div key={v.title} className="panel card-hover p-6">
            <span className="inline-flex rounded-xl bg-violet-500/10 p-3 text-violet-300"><v.icon className="h-5 w-5" /></span>
            <h3 className="mt-4 font-serif text-2xl text-white">{v.title}</h3>
            <p className="mt-2 text-sm muted">{v.text}</p>
          </div>
        ))}
      </div>
      <div className="panel mt-12 flex flex-wrap items-center justify-between gap-6 p-8">
        <div>
          <h2 className="font-serif text-3xl text-white">Ready to explore?</h2>
          <p className="mt-1 text-sm muted">Start free. Fall in love with an artist. Subscribe when you’re ready.</p>
        </div>
        <div className="flex gap-3"><Link to="/explore" className="btn-primary">Explore art</Link><Link to="/become-creator" className="btn-ghost">Join as a creator</Link></div>
      </div>
    </div>
  )
}
