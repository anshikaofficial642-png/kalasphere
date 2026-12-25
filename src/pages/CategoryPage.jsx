import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Crown, Feather } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { ArtGrid } from '../components/art/ArtCard'
import { Badge, CategoryIcon, LoadingBlock } from '../components/ui/Primitives'

export default function CategoryPage() {
  const { id } = useParams()
  const [lang, setLang] = useState('all')
  const [access, setAccess] = useState('all')
  const { data: cats } = useFetch('/categories')
  const { data, loading } = useFetch(`/artworks?category=${encodeURIComponent(id)}&limit=60`)
  const category = cats?.data?.find((c) => c.id === id)
  const filtered = (data?.data || []).filter((a) =>
    (lang === 'all' || a.language === lang) && (access === 'all' || a.access === access)
  )

  if (loading || !cats) return <LoadingBlock label="Opening this gallery…" />
  if (!category) {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-center"><h1 className="font-serif text-4xl text-white">Category not found</h1><Link to="/categories" className="btn-primary mt-6 inline-flex">All categories</Link></div>
  }
  return (
    <div>
      <section className="relative overflow-hidden border-b border-white/10">
        <img src={category.banner} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0810] via-[#0a0810]/70 to-[#0a0810]/40" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <Link to="/categories" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> All categories</Link>
          <div className="mt-6 flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-black/40 backdrop-blur" style={{ color: category.accent }}>
              <CategoryIcon name={category.icon} className="h-7 w-7" />
            </span>
            <div>
              <Badge tone="gold">{category.tagline}</Badge>
              <h1 className="mt-2 font-serif text-4xl font-semibold text-white sm:text-5xl">{category.name}</h1>
            </div>
          </div>
          <p className="mt-4 max-w-2xl text-sm text-zinc-300">{category.description}</p>
          {id === 'poetry' && (
            <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-amber-300/25 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-100">
              <Feather className="h-4 w-4" /> Tap any word in the reader for meanings & synonyms · Listen to creator recitations · Translate between Hindi, English, Urdu & Sanskrit
            </div>
          )}
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['all', 'Hindi', 'English', 'Urdu', 'Sanskrit'].map((l) => (
              <button key={l} onClick={() => setLang(l)} className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${lang === l ? 'bg-violet-600 text-white' : 'border border-white/10 bg-white/5 text-zinc-300 hover:border-violet-400/40'}`}>
                {l === 'all' ? 'All languages' : l}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {['all', 'free', 'premium'].map((a) => (
              <button key={a} onClick={() => setAccess(a)} className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition ${access === a ? 'bg-amber-300 text-[#1a1020]' : 'border border-white/10 bg-white/5 text-zinc-300'}`}>
                {a}
              </button>
            ))}
          </div>
        </div>
        <div className="mb-4 flex items-center justify-between text-xs muted">
          <span>{filtered.length} creations</span>
          <Link to="/membership" className="flex items-center gap-1 text-amber-200 hover:underline"><Crown className="h-3.5 w-3.5" /> Unlock all premium with All-Access</Link>
        </div>
        <ArtGrid artworks={filtered} emptyTitle="Nothing here with those filters" />
      </div>
    </div>
  )
}
