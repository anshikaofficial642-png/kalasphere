import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Crown, Feather, Play, Sparkles, TrendingUp, Star, Quote } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { ArtCard, ArtGrid } from '../components/art/ArtCard'
import { Avatar, Badge, Button, CategoryIcon, SectionHeading, Skeleton } from '../components/ui/Primitives'
import { LANGUAGES, formatCompact } from '../lib/constants'

const HERO_TAGLINES = ['Verses that linger.', 'Art without borders.', 'Where every creator belongs.']

export default function Home() {
  const { data, loading } = useFetch('/home')
  const { user, entitlements } = useAuth()
  const [heroIndex, setHeroIndex] = useState(0)
  const [poemLang, setPoemLang] = useState('all')
  const { data: poetryData } = useFetch(`/artworks?category=poetry&language=${poemLang}&limit=8&sort=trending`, [poemLang])

  const hero = data?.hero || []
  const activeHero = hero[heroIndex % Math.max(1, hero.length)]

  useEffect(() => {
    if (hero.length < 2) return
    const t = setInterval(() => setHeroIndex((i) => (i + 1) % hero.length), 6500)
    return () => clearInterval(t)
  }, [hero.length])

  return (
    <div className="pb-10">
      {/* Cinematic hero */}
      <section className="relative overflow-hidden border-b border-white/5 bg-sphere-glow">
        <div className="orb pointer-events-none absolute -left-20 top-10 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div className="relative z-10 animate-fadeUp">
            <Badge tone="gold"><Sparkles className="h-3 w-3" /> Where Every Art Finds Its Audience</Badge>
            <h1 className="mt-5 font-serif text-5xl font-semibold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {HERO_TAGLINES[heroIndex % HERO_TAGLINES.length]}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
              An OTT home for independent poetry, shayari, music, paintings, photography, stories, film and craft. Preview freely. Subscribe to the artists you love.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/explore" className="btn-primary"><Play className="h-4 w-4" /> Start Exploring</Link>
              <Link to="/category/poetry" className="btn-ghost"><Feather className="h-4 w-4 text-amber-200" /> Poetry & Shayari</Link>
              {!entitlements.allAccess && <Link to="/membership" className="btn-gold"><Crown className="h-4 w-4" /> All-Access</Link>}
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-xs text-zinc-400">
              <span><b className="text-white font-serif text-xl">{data?.stats?.artworks || 52}</b> creations</span>
              <span><b className="text-white font-serif text-xl">{data?.stats?.creators || 12}</b> artists</span>
              <span><b className="text-white font-serif text-xl">{data?.stats?.poems || 18}</b> poems</span>
              <span>4 languages · Hindi / English / Urdu / Sanskrit</span>
            </div>
          </div>
          <div className="relative animate-fadeUp">
            {activeHero ? (
              <Link to={`/art/${activeHero.id}`} className="group relative block overflow-hidden rounded-3xl border border-white/15 shadow-card">
                <div className="aspect-[16/11] bg-plum">
                  <img src={activeHero.cover_image} alt={activeHero.title} className="art-cover h-full w-full object-cover" />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0810] via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <div className="flex gap-2"><Badge tone="gold">Featured</Badge>{activeHero.language && <Badge tone="muted">{activeHero.language}</Badge>}</div>
                  <h3 className="mt-3 font-serif text-3xl font-semibold text-white">{activeHero.title}</h3>
                  <p className="mt-1 text-sm text-zinc-300">by {activeHero.creator_name} · {formatCompact(activeHero.views)} views</p>
                </div>
              </Link>
            ) : <Skeleton className="aspect-[16/11] w-full rounded-3xl" />}
            {hero.length > 1 && (
              <div className="mt-3 flex justify-center gap-1.5">
                {hero.map((h, i) => <button key={h.id} onClick={() => setHeroIndex(i)} className={`h-1.5 rounded-full transition-all ${i === heroIndex % hero.length ? 'w-8 bg-violet-400' : 'w-2 bg-white/20'}`} aria-label={`Slide ${i + 1}`} />)}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-14 sm:px-6">
        {/* Poetry spotlight — special priority */}
        <section className="relative overflow-hidden rounded-3xl border border-amber-300/20 bg-gradient-to-br from-violet-950/60 via-[#171124] to-pink-950/30 p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge tone="gold"><Feather className="h-3 w-3" /> Special Priority</Badge>
              <h2 className="mt-3 font-serif text-3xl font-semibold text-white sm:text-4xl">Poetry & Shayari</h2>
              <p className="mt-2 max-w-2xl text-sm text-zinc-300">
                Read Hindi, English, Urdu and Sanskrit verse with word meanings, translations, audio recitation and a distraction-free reading mode.
              </p>
            </div>
            <Link to="/category/poetry" className="btn-gold">Enter Poetry Hall <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="relative mt-6 flex flex-wrap gap-2">
            {LANGUAGES.map((lang) => (
              <button key={lang} onClick={() => setPoemLang(lang)} className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${poemLang === lang ? 'bg-amber-300 text-[#1a1020]' : 'border border-white/15 bg-white/5 text-zinc-300 hover:border-amber-300/40'}`}>
                {lang === 'all' ? 'All Languages' : lang}
              </button>
            ))}
          </div>
          <div className="relative mt-6">
            <ArtGrid artworks={poetryData?.data} loading={!poetryData} columns="grid-cols-2 md:grid-cols-4" />
          </div>
        </section>

        {/* Categories */}
        <section>
          <SectionHeading title="Explore Every Art Form" subtitle="Nine disciplines and a world beyond definition" action={<Link to="/categories" className="text-sm font-medium text-violet-300 hover:text-white">All categories →</Link>} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {(data?.categories || []).map((c) => (
              <Link key={c.id} to={`/category/${c.id}`} className="panel card-hover group relative overflow-hidden p-4">
                <img src={c.banner} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35 transition group-hover:opacity-50" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0812] via-[#0b0812]/40 to-transparent" />
                <div className="relative">
                  <span className="inline-flex rounded-xl bg-white/10 p-2 backdrop-blur" style={{ color: c.accent }}><CategoryIcon name={c.icon} className="h-5 w-5" /></span>
                  <h3 className="mt-6 font-serif text-lg font-semibold text-white">{c.name}</h3>
                  <p className="mt-0.5 text-[11px] text-zinc-400">{c.artwork_count} works</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Trending */}
        <section>
          <SectionHeading title="Trending This Week" subtitle="Most-watched creations across KALASPHERE" action={<Link to="/explore?sort=views" className="text-sm font-medium text-violet-300 hover:text-white">See all →</Link>} />
          <ArtGrid artworks={data?.trending?.slice(0, 8)} loading={loading} />
        </section>

        {/* Editor's picks */}
        <section>
          <SectionHeading title="Editor's Picks" subtitle="Handpicked for the love of craft" icon={Star} />
          <ArtGrid artworks={data?.editorsPicks} loading={loading} />
        </section>

        {/* Creators */}
        <section>
          <SectionHeading title="Meet the Artists" subtitle="Independent voices building their audience" action={<Link to="/creators" className="text-sm font-medium text-violet-300 hover:text-white">Browse creators →</Link>} />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {(data?.creators || []).map((c) => (
              <Link key={c.id} to={`/creator/${c.id}`} className="panel card-hover overflow-hidden">
                <div className="h-24 bg-plum"><img src={c.cover_image} alt="" className="h-full w-full object-cover opacity-80" /></div>
                <div className="-mt-7 px-4 pb-4">
                  <Avatar src={c.avatar} name={c.stage_name} size="lg" className="ring-4 ring-[#14101f]" />
                  <h3 className="mt-2 truncate font-serif text-xl text-white">{c.stage_name}</h3>
                  <p className="truncate text-xs muted">{(c.categories || []).join(' · ')}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>{formatCompact(c.followers_count)} followers</span>
                    <span className="text-amber-200">₹{c.subscription_price}/mo</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* All-Access banner */}
        <section className="relative overflow-hidden rounded-3xl border border-amber-300/30 bg-gradient-to-r from-violet-900/50 via-fuchsia-900/30 to-amber-800/20 p-8 sm:p-12">
          <div className="orb pointer-events-none absolute -right-10 -top-10 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <Badge tone="gold"><Crown className="h-3 w-3" /> KALASPHERE All-Access</Badge>
              <h2 className="mt-4 font-serif text-4xl font-semibold text-white">One membership. Every universe.</h2>
              <p className="mt-3 text-sm text-zinc-300">Unlock eligible premium creations across all participating artists — poems, recitations, music, films and more. Never pay twice for included work.</p>
            </div>
            <div className="text-center">
              <div className="font-serif text-5xl font-semibold text-gradient">₹199<span className="text-lg text-zinc-400">/mo</span></div>
              <div className="mt-1 text-xs text-amber-200">or ₹1,499/year · save 37%</div>
              <Link to="/membership" className="btn-gold mt-5 inline-flex">{entitlements.allAccess ? 'Manage membership' : 'Get All-Access'} <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </section>

        {!user && (
          <section className="panel flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3"><Quote className="h-6 w-6 text-violet-300" /><p className="text-sm text-zinc-300">Join free to save poems, follow artists, comment and build your personal art library.</p></div>
            <Link to="/signup" className="btn-primary">Create free account</Link>
          </section>
        )}
      </div>
    </div>
  )
}
