import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300"><Compass className="h-8 w-8" /></div>
      <p className="mt-6 text-xs uppercase tracking-[0.3em] text-amber-200">404 · Off the map</p>
      <h1 className="mt-2 font-serif text-5xl text-white">This gallery is empty</h1>
      <p className="mt-3 text-sm muted">The page you’re looking for may have moved. There is plenty more art to discover.</p>
      <div className="mt-7 flex justify-center gap-3">
        <Link to="/" className="btn-primary">Back home</Link>
        <Link to="/explore" className="btn-ghost">Explore art</Link>
      </div>
    </div>
  )
}
