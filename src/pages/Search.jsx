import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search as SearchIcon } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { ArtGrid } from '../components/art/ArtCard'
import { Avatar, EmptyState, SectionHeading } from '../components/ui/Primitives'
import { formatCompact } from '../lib/constants'

export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const [input, setInput] = useState(q)
  const { data, loading } = useFetch(q ? `/search?q=${encodeURIComponent(q)}` : null, [q])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <SectionHeading title="Search KALASPHERE" subtitle="Find a verse, a voice, a medium, or a moment" />
      <form onSubmit={(e) => { e.preventDefault(); setParams({ q: input.trim() }) }} className="panel mb-8 flex gap-2 p-3">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input autoFocus className="input !pl-10" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Try “shayari”, “Ananya”, “monsoon”, “Sanskrit”…" />
        </div>
        <button type="submit" className="btn-primary">Search</button>
      </form>
      {!q ? (
        <EmptyState title="What are you in the mood for?" description="Search across 50+ creations, 12 creators, 4 poetry languages and 10 art forms." />
      ) : (
        <div className="space-y-10">
          {data?.creators?.length > 0 && (
            <section>
              <h2 className="section-title mb-4 text-2xl">Creators</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.creators.map((c) => (
                  <Link key={c.id} to={`/creator/${c.id}`} className="panel card-hover flex items-center gap-3 p-3">
                    <Avatar src={c.avatar} name={c.stage_name} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-serif text-lg text-white">{c.stage_name}</div>
                      <div className="truncate text-xs muted">{(c.categories || []).join(' · ')}</div>
                    </div>
                    <span className="text-[11px] muted">{formatCompact(c.followers_count)} followers</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
          <section>
            <h2 className="section-title mb-4 text-2xl">Creations {data && <span className="text-zinc-500">({data.artworks.length})</span>}</h2>
            <ArtGrid artworks={data?.artworks} loading={loading} emptyTitle={`No results for “${q}”`} />
          </section>
        </div>
      )}
    </div>
  )
}
