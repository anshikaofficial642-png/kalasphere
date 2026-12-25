import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Crown, Users, Sparkles } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { Avatar, Badge, SectionHeading, Skeleton } from '../components/ui/Primitives'
import { formatCompact } from '../lib/constants'

export default function Creators() {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('followers')
  const { data, loading } = useFetch(`/creators?q=${encodeURIComponent(q)}&sort=${sort}`, [q, sort])
  const list = data?.data || []

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <SectionHeading title="The Artists of KALASPHERE" subtitle="Independent voices across poetry, music, visual art, film and craft" action={<Link to="/become-creator" className="btn-ghost !py-2 !text-sm"><Sparkles className="h-4 w-4 text-amber-200" /> Become a Creator</Link>} />
      <div className="panel mb-6 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input className="input !py-2 !pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, bio or discipline…" />
        </div>
        <select className="input !w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="followers" className="bg-[#171124]">Most followed</option>
          <option value="newest" className="bg-[#171124]">Newest</option>
        </select>
      </div>
      {loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}</div> : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <Link key={c.id} to={`/creator/${c.id}`} className="panel card-hover group overflow-hidden">
              <div className="relative h-28 bg-plum">
                <img src={c.cover_image} alt="" className="h-full w-full object-cover opacity-75" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#14101f] to-transparent" />
                {c.included_in_all_access && <span className="absolute right-3 top-3 badge bg-amber-400/20 text-amber-100 backdrop-blur"><Crown className="h-3 w-3" /> All-Access</span>}
              </div>
              <div className="-mt-8 px-5 pb-5">
                <Avatar src={c.avatar} name={c.stage_name} size="lg" className="ring-4 ring-[#14101f]" />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <h3 className="truncate font-serif text-2xl text-white">{c.stage_name}</h3>
                  <span className="shrink-0 text-sm font-semibold text-amber-200">₹{c.subscription_price}<span className="text-xs font-normal text-zinc-500">/mo</span></span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1">{(c.categories || []).map((cat) => <Badge key={cat} tone="muted" className="capitalize">{cat}</Badge>)}</div>
                <p className="mt-3 line-clamp-2 text-xs muted">{c.bio}</p>
                <div className="mt-4 flex items-center gap-4 border-t border-white/10 pt-3 text-[11px] text-zinc-400">
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {formatCompact(c.followers_count)} followers</span>
                  <span>{c.artworks_count} works</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
      {!loading && list.length === 0 && <div className="panel py-16 text-center muted">No artists match “{q}”.</div>}
    </div>
  )
}
