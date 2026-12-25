export const CATEGORY_ICONS = {
  poetry: 'Feather', paintings: 'Palette', photography: 'Camera', music: 'Music2',
  stories: 'BookOpen', dance: 'Sparkles', digital: 'Monitor', films: 'Clapperboard',
  crafts: 'Hammer', other: 'Shapes',
}

export const LANGUAGES = ['all', 'Hindi', 'English', 'Urdu', 'Sanskrit']

export const DEMO_ACCOUNTS = [
  { role: 'user', label: 'Art Explorer', email: 'user@kalasphere.app', password: 'Demo@123', note: 'All-Access active' },
  { role: 'creator', label: 'Creator / Artist', email: 'ananya@kalasphere.app', password: 'Creator@123', note: 'Studio + earnings' },
  { role: 'admin', label: 'Platform Admin', email: 'admin@kalasphere.app', password: 'Admin@123', note: 'Approvals + revenue' },
]

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`
}

export function formatCompact(num) {
  const n = Number(num || 0)
  if (n >= 100000) return `${(n / 100000).toFixed(1)}L`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return String(n)
}

export function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function timeAgo(value) {
  if (!value) return ''
  const ms = Date.now() - new Date(value).getTime()
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return formatDate(value)
}

export function artworkClass(artwork) {
  if (artwork?.language === 'Hindi' || artwork?.language === 'Sanskrit') return 'font-devanagari'
  if (artwork?.language === 'Urdu') return 'font-urdu'
  return 'poem-text'
}

export function typeLabel(type) {
  return ({
    poem: 'Poem', painting: 'Painting', photo: 'Photograph', music: 'Music',
    story: 'Story', video: 'Performance', digital: 'Digital Art',
    tutorial: 'Tutorial', other: 'Creation',
  })[type] || 'Artwork'
}
