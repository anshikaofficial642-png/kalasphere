import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import ArtCard from './ArtCard'
import SectionHeader from './SectionHeader'

export default function Rail({ title, subtitle, items = [], to, wide = false }) {
  const ref = useRef(null)
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * 360, behavior: 'smooth' })
  if (!items.length) return null
  return (
    <section className="relative">
      <SectionHeader title={title} subtitle={subtitle} to={to} />
      <div className="group/rail relative">
        <button onClick={() => scroll(-1)} aria-label="Scroll left" className="absolute -left-3 top-1/2 z-10 hidden -translate-y-1/2 rounded-full border border-white/15 bg-ink/90 p-2 text-white shadow-lg hover:bg-violet-600 md:flex"><ChevronLeft className="h-5 w-5" /></button>
        <div ref={ref} className={`flex gap-4 overflow-x-auto pb-3 no-scrollbar snap-x ${wide ? 'snap-start' : ''}`}>
          {items.map((art) => <ArtCard key={art.id} art={art} wide={wide} />)}
        </div>
        <button onClick={() => scroll(1)} aria-label="Scroll right" className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 rounded-full border border-white/15 bg-ink/90 p-2 text-white shadow-lg hover:bg-violet-600 md:flex"><ChevronRight className="h-5 w-5" /></button>
      </div>
    </section>
  )
}
