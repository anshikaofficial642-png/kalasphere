import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export default function SectionHeader({ title, subtitle, to, linkText = 'View all' }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {to && <Link to={to} className="group inline-flex shrink-0 items-center gap-1 text-sm font-medium text-violet-300 hover:text-white transition">{linkText}<ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>}
    </div>
  )
}
