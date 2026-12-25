export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`
export const compact = (n) => {
  const v = Number(n || 0)
  if (v >= 100000) return `${(v / 100000).toFixed(1)}L`
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`
  return String(v)
}
export const timeAgo = (iso) => {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
export const dateLabel = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
export const categoryLabel = (id) => ({
  poetry: 'Poetry & Shayari', paintings: 'Paintings & Sketches', photography: 'Photography',
  music: 'Music & Singing', stories: 'Creative Writing', dance: 'Dance & Performance',
  digital: 'Digital Art', films: 'Short Films', crafts: 'Crafts & DIY', other: 'Other Creative Arts',
})[id] || id
export const shareUrl = (path) => `${window.location.origin}${path}`
