import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { CategoryIcon, SectionHeading, Skeleton } from '../components/ui/Primitives'

export default function Categories() {
  const { data, loading } = useFetch('/categories')
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <SectionHeading title="Art Forms on KALASPHERE" subtitle="Ten worlds of independent creativity — each with its own rhythm" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-60 w-full" />)
          : (data?.data || []).map((c) => (
            <Link key={c.id} to={`/category/${c.id}`} className="panel card-hover group relative overflow-hidden">
              <div className="relative h-44 bg-plum overflow-hidden">
                <img src={c.banner} alt={c.name} className="art-cover h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#14101f] via-transparent to-transparent" />
                <span className="absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl bg-black/50 backdrop-blur" style={{ color: c.accent }}>
                  <CategoryIcon name={c.icon} className="h-5 w-5" />
                </span>
                <span className="absolute bottom-3 left-4 text-xs font-medium text-zinc-300">{c.artwork_count} works</span>
              </div>
              <div className="p-5">
                <h3 className="font-serif text-2xl font-semibold text-white">{c.name}</h3>
                <p className="mt-1 text-xs uppercase tracking-widest" style={{ color: c.accent }}>{c.tagline}</p>
                <p className="mt-3 text-sm muted">{c.description}</p>
                <div className="mt-4 flex items-center gap-1 text-sm font-medium text-violet-300 group-hover:text-white">Explore <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></div>
              </div>
            </Link>
          ))}
      </div>
    </div>
  )
}
