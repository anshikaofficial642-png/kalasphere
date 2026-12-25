import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Filter, SlidersHorizontal, X, Search as SearchIcon } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { ArtGrid } from '../components/art/ArtCard'
import { Button, SectionHeading, Tabs } from '../components/ui/Primitives'
import { LANGUAGES } from '../lib/constants'

export default function Explore() {
  const [params, setParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const category = params.get('category') || 'all'
  const language = params.get('language') || 'all'
  const access = params.get('access') || 'all'
  const sort = params.get('sort') || 'trending'
  const q = params.get('q') || ''
  const page = Number(params.get('page') || 1)

  const { data: cats } = useFetch('/categories')
  const query = useMemo(() => {
    const p = new URLSearchParams({ sort, page: String(page), limit: '24' })
    if (category !== 'all') p.set('category', category)
    if (language !== 'all') p.set('language', language)
    if (access !== 'all') p.set('access', access)
    if (q) p.set('q', q)
    return `/artworks?${p}`
  }, [category, language, access, sort, q, page])

  const { data, loading } = useFetch(query)
  const update = (key, value) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'all' || (key === 'page' && value === 1)) next.delete(key)
    else next.set(key, String(value))
    if (key !== 'page') next.delete('page')
    setParams(next)
  }
  const activeFilters = [category !== 'all', language !== 'all', access !== 'all', Boolean(q)].filter(Boolean).length

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <SectionHeading title="Explore KALASPHERE" subtitle="Every medium, every mood — preview freely, subscribe for the full experience" />
      <div className="panel mb-6 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              defaultValue={q}
              key={q}
              onKeyDown={(e) => { if (e.key === 'Enter') update('q', e.target.value.trim()) }}
              placeholder="Search titles, tags, languages, artists…"
              className="input !py-2 !pl-10"
            />
          </div>
          <Tabs
            tabs={[
              { id: 'trending', label: 'Trending' },
              { id: 'newest', label: 'Newest' },
              { id: 'liked', label: 'Most Loved' },
              { id: 'views', label: 'Most Viewed' },
            ]}
            active={sort}
            onChange={(v) => update('sort', v)}
            className="min-w-[280px] flex-1"
          />
          <Button variant="subtle" onClick={() => setShowFilters((s) => !s)}>
            <SlidersHorizontal className="h-4 w-4" /> Filters {activeFilters > 0 && <span className="rounded-full bg-violet-500 px-1.5 text-[10px]">{activeFilters}</span>}
          </Button>
        </div>
        {showFilters && (
          <div className="mt-4 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-3">
            <div>
              <label className="label">Category</label>
              <select className="input" value={category} onChange={(e) => update('category', e.target.value)}>
                <option value="all" className="bg-[#171124]">All categories</option>
                {(cats?.data || []).map((c) => <option key={c.id} value={c.id} className="bg-[#171124]">{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Language</label>
              <select className="input" value={language} onChange={(e) => update('language', e.target.value)}>
                {LANGUAGES.map((l) => <option key={l} value={l} className="bg-[#171124]">{l === 'all' ? 'All languages' : l}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Access</label>
              <select className="input" value={access} onChange={(e) => update('access', e.target.value)}>
                <option value="all" className="bg-[#171124]">Free & Premium</option>
                <option value="free" className="bg-[#171124]">Free only</option>
                <option value="premium" className="bg-[#171124]">Premium only</option>
              </select>
            </div>
          </div>
        )}
        {activeFilters > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <Filter className="h-3.5 w-3.5 text-zinc-500" />
            {category !== 'all' && <button onClick={() => update('category', 'all')} className="badge bg-violet-500/15 text-violet-200">{cats?.data?.find((c) => c.id === category)?.name || category} <X className="h-3 w-3" /></button>}
            {language !== 'all' && <button onClick={() => update('language', 'all')} className="badge bg-violet-500/15 text-violet-200">{language} <X className="h-3 w-3" /></button>}
            {access !== 'all' && <button onClick={() => update('access', 'all')} className="badge bg-violet-500/15 text-violet-200 capitalize">{access} <X className="h-3 w-3" /></button>}
            {q && <button onClick={() => update('q', '')} className="badge bg-violet-500/15 text-violet-200">“{q}” <X className="h-3 w-3" /></button>}
            <button onClick={() => setParams({})} className="ml-1 text-zinc-500 hover:text-white">Clear all</button>
          </div>
        )}
      </div>
      <div className="mb-4 flex items-center justify-between text-xs muted">
        <span>{data?.meta?.total ?? '…'} creations</span>
        <span>Page {data?.meta?.page || 1} of {data?.meta?.pages || 1}</span>
      </div>
      <ArtGrid artworks={data?.data} loading={loading} emptyTitle="No creations match those filters" />
      {data?.meta?.pages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          <Button variant="subtle" disabled={page <= 1} onClick={() => update('page', page - 1)}>← Previous</Button>
          <Button variant="subtle" disabled={page >= data.meta.pages} onClick={() => update('page', page + 1)}>Next →</Button>
        </div>
      )}
    </div>
  )
}
