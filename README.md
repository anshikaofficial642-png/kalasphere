# KALASPHERE

### *Where Every Art Finds Its Audience.*

KALASPHERE is a complete, subscription-based OTT-style digital art platform for independent poets, musicians, painters, photographers, storytellers, dancers, filmmakers, digital artists and makers. Audiences discover and experience art for free or through individual creator subscriptions and an All-Access membership; creators publish work, grow an audience and earn revenue.

---

## 1. Problem Statement

Independent artists struggle to reach an audience and earn sustainably from their work. Existing platforms are either general-purpose social feeds (where art is buried), marketplaces (one-off sales, no recurring support), or streaming services that exclude independent creators and niche art forms such as poetry and shayari.

## 2. Solution

KALASPHERE brings the browsing delight of Netflix, the creator–audience relationship of Spotify, the visual discovery of Pinterest and the portfolio elegance of Behance into one art-first ecosystem:

- **10 dedicated art categories**, each with a category-specific experience (Poetry & Shayari is the flagship, developed deepest).
- **Three access levels**: Free, Individual Creator Subscriptions, and KALASPHERE All-Access — with server-side entitlement checks and no double charging.
- **Three roles** with separate dashboards: Art Explorer, Creator, and Admin.
- **KALA**, an art concierge chatbot, plus an interactive poem word-meaning tool and translation.
- **Demo mode** that is completely functional without any third-party credentials, with a clear label so simulated data/payments are never mistaken for real ones.

---

## 3. Main Features

### For Art Explorers
- Cinematic homepage with curated rails: Hero Spotlight, Popular Poetry & Shayari, Trending This Week, Editor's Picks, Free Highlights, Featured Creators and Art Categories.
- Explore, category pages, creator profiles, unified search with filters (category, language, free/premium, popularity, recency, creator).
- Like, comment (with replies), follow, save/bookmark, share, notifications, reading/watch history, playlists.
- Personalised dashboard: recommended art, recently viewed, followed creators, subscriptions, saved & liked art, membership details, payment history, account settings.

### For Creators
- Creator registration with stage name, categories, cover/profile images, bio, location, social links, portfolio and subscription price (₹29–₹299).
- Creator Studio: overview metrics, content upload & management (free/premium, preview, tags, metadata), monetisation, subscribers, transactions, estimated earnings, payout history & requests, payment onboarding, analytics charts.

### For Admins
- Platform overview (users, creators, uploads, subscriptions, revenue, pending approvals, open reports).
- User and creator management, creator approvals, content moderation, comment & report resolution, payout processing, revenue/transaction overview, configurable pricing & integration status.

---

## 4. Advanced Features

### Poetry & Shayari Experience (flagship category)
- Beautiful serif reading view with Hindi, English, Urdu, Sanskrit and other languages.
- Language selection, poem translation, creator audio recitation with play/pause, speed, volume, restart and optional download.
- Distraction-free Reading Mode and font-size controls.
- **Word Meaning Tool**: click or select any word to see meaning, synonyms, simple English & Hindi explanation, contextual meaning and translation. Curated dictionary fallback (try *Serenity*, *monsoon*, *longing*, *ghazal*, *सन्नाटा*, *ख़ुशबू*) with optional Gemini AI enrichment.
- Free poems are fully readable; premium poems show an attractive preview and subscription prompt — **premium text and media are never returned in public API responses**.

### Category-Specific Experiences
| Category | Experience |
| --- | --- |
| Poetry & Shayari | Serif reading, word meanings, translation, recitation audio, reading mode |
| Paintings & Sketches | High-resolution view, zoom, full-screen lightbox, medium/dimensions |
| Photography | Full-screen gallery viewer, camera/location metadata, premium collections |
| Music & Singing | Audio player, lyrics, album & track details, recently played |
| Creative Writing & Stories | Chapter navigation, reading progress, font controls, premium chapters |
| Dance & Performance | Performance previews, categories, full access for subscribers |
| Digital Art | Interactive zoomable gallery, software/portfolio metadata |
| Short Films & Cinematography | Film stage, duration, credits, subscriber access |
| Crafts & DIY | Step-by-step tutorials, checkable material lists, video demo |
| Other Creative Arts | Mixed-media gallery and process documentation |

### KALA — AI Chatbot
Floating concierge that helps users navigate, find artists and art, understand membership plans and payments, become a creator, get poetry recommendations and explain difficult words. Uses Gemini API when `GEMINI_API_KEY` is set, otherwise a functional predefined + catalog-aware assistant.

### Subscription & Payment Logic
- `Free` → free content and previews only.
- `Creator subscription` → unlocks that creator's premium content.
- `All-Access` (monthly / yearly) → unlocks eligible premium content across participating creators.
- Duplicate entitlements are rejected before order creation and again before activation; expired subscriptions automatically lose access.
- Simulated Razorpay-ready checkout in demo mode with explicit labelling; transaction records, payment history and failure handling. Production path verifies HMAC signatures server-side and keeps secrets out of frontend code.

---

## 5. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 6, Tailwind CSS 3, React Router 7, Lucide React, Recharts |
| Backend | Node.js, Express 4, CORS, dotenv |
| Database | Supabase PostgreSQL (with 18-table migration + RLS); JSON-backed persistent store in demo mode |
| Auth | Supabase Auth ready; HMAC-signed demo sessions with scrypt password hashing |
| Storage | Supabase Storage ready; locally generated SVG artwork & WAV recitation placeholders in demo mode |
| AI | Gemini API (optional) with dictionary/predefined fallback |
| Payments | Razorpay-ready architecture + simulated checkout |
| Deployment | Vercel (frontend), any Node host / Render (Express API) |

---

## 6. Installation & Local Run

Requirements: **Node.js 18+** and npm.

```bash
# 1. Install dependencies
npm install

# 2. (Optional) copy env template and fill credentials
cp .env.example .env

# 3. Generate local demo artwork & audio assets (already included)
node scripts/generate-assets.js

# 4. Run frontend + backend together
npm run dev
```

- Frontend: **http://127.0.0.1:5173**
- API: **http://127.0.0.1:4000/api**
- Vite proxies `/api` → `http://127.0.0.1:4000` automatically.

Production build:

```bash
npm run build
npm start          # Express serves dist/ + API on PORT (default 4000)
```

Reset demo data at any time:

```bash
npm run seed
```

---

## 7. Environment Variables

See `.env.example`. Never commit real keys.

| Variable | Purpose |
| --- | --- |
| `PORT` | Express API port (default 4000) |
| `JWT_SECRET` | Demo session signing secret (change in production) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Supabase client (frontend) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase admin key; its absence activates demo mode |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional Gemini AI for KALA, word meanings & translation |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Optional live Razorpay payments (server-only secrets) |
| `PRICE_ALL_ACCESS_MONTHLY`, `PRICE_ALL_ACCESS_YEARLY` | Default ₹199 / ₹1,499 |

---

## 8. Demo Mode Instructions

Demo mode is active when `SUPABASE_SERVICE_ROLE_KEY` is not set. A visible banner labels the app as DEMO MODE, simulated payments and KALA's fallback mode.

**Demo accounts (sign-in page has quick-fill buttons):**

| Role | Email | Password |
| --- | --- | --- |
| Art Explorer (All-Access active) | `user@kalasphere.app` | `Demo@123` |
| Creator — Ananya Sharma | `ananya@kalasphere.app` | `Creator@123` |
| Admin | `admin@kalasphere.app` | `Admin@123` |

Additional demo creators (`zoya@`, `devansh@`, `meera@`, `rohan@`, `isha@`, `kabir@`, `tara@`, `arjun@`, `priya@`, `sanskriti@`, `neil@` + `@kalasphere.app`) all use `Creator@123`.

Demo writes (likes, comments, follows, uploads, subscriptions, simulated payments, moderation) are saved to `server/data/demo-db.json` so interactions survive a refresh — they are **demo data, not a permanent production database**. Run `npm run seed` to reset.

---

## 9. Database Setup (Supabase / Production)

1. Create a Supabase project.
2. Run `server/db/schema.sql` in the SQL Editor. It creates all 18 tables, constraints, foreign keys, indexes, updated-at triggers, helper functions, RLS policies and the secure `artworks_public` view that strips premium fields.
3. Enable Supabase Auth (email/password) and Storage buckets for `covers`, `media`, `avatars`.
4. Set environment variables in your hosting provider.
5. Server-side premium access checks live in `server/lib/access.js`; payment signature verification in `server/lib/payments.js`. Never expose `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, or `GEMINI_API_KEY` to the browser.

### Tables
`profiles`, `creators`, `categories`, `artworks`, `artwork_media`, `subscriptions`, `platform_memberships`, `payments`, `likes`, `comments`, `follows`, `bookmarks`, `notifications`, `reading_history`, `playlists`, `creator_earnings`, `payouts`, `reports`.

---

## 10. API Documentation

See [`server/docs/API.md`](server/docs/API.md) for the complete endpoint reference and premium-content security rules.

---

## 11. Deployment

**Frontend (Vercel):** import repo, framework preset Vite, build command `npm run build`, output `dist`, set `VITE_*` env vars. `vercel.json` contains SPA rewrites and an API rewrite placeholder — point `/api/(.*)` to your deployed Express service.

**Backend (Render / Railway / Fly.io):** Node environment, start command `npm start`, set `PORT`, `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, `GEMINI_API_KEY`. Enable CORS for your Vercel origin.

---

## 12. Future Scope

- Native iOS/Android apps and offline poem download.
- Live streaming concerts and virtual artist studios.
- Multi-currency pricing and regional payment gateways.
- Creator collaborative collections and community curation.
- Advanced AI discovery embeddings, automated moderation and accessibility captions.

---

*KALASPHERE — Where Every Art Finds Its Audience.*
