# KALASPHERE REST API

Base URL (local dev): `http://127.0.0.1:4000/api` (Vite proxies `/api` to port 4000).
All responses are JSON. Authenticated endpoints expect `Authorization: Bearer <token>`.
Collections are generally wrapped in `{ "data": [...] }`; detail routes use named keys (`data`, `creator`, `related`, `entitlements`).

## Status & Catalog (public)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Service health, store mode, demo mode |
| GET | `/status` | Demo mode, db/payments/ai/storage providers |
| GET | `/categories` | All 10 categories with `artwork_count` |
| GET | `/artworks?category=&q=&language=&access=&creator=&tag=&sort=&page=&limit=` | Filtered catalog + `meta` pagination. Premium fields stripped unless entitled |
| GET | `/artworks/trending?limit=` · `/artworks/featured` | Trending / featured rails |
| GET | `/artworks/:id` | Artwork (`data`), `creator`, `related`, `entitlements`; increments views |
| GET | `/creators?category=&q=&sort=` | Approved creators with `followed`, `subscribed`, `included_in_all_access`, `artworks_count` |
| GET | `/creators/:id` | Creator (`data`), `artworks`, `entitlements` |
| GET | `/search?q=` | `{ query, artworks, creators }` |
| GET | `/home` | `categories`, `hero`, `poetry`, `trending`, `editorsPicks`, `freeHighlights`, `creators`, `allAccessActive`, `stats` |
| GET | `/membership/plans` | `data: { allAccess: { monthly, yearly }, creatorMin, creatorMax, platformFeePercent, currency }` |
| GET | `/auth/creators-directory` | Approved creator id + stage name directory |

## Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/signup` | `{ fullName, email, password, role: 'user'|'creator', stageName?, bio?, location?, categories? }` → token, user, creator, entitlements |
| POST | `/auth/login` | `{ email, password }` → token, user, creator, entitlements, demoMode |
| POST | `/auth/demo-login` | `{ role: 'user'|'creator'|'admin' }` (demo mode only) |
| GET | `/auth/me` | Current profile, creator record, entitlements, demoMode |
| PATCH | `/auth/profile` | Update `full_name`, `mobile`, `location`, `bio`, `avatar` |

Demo credentials: `user@kalasphere.app` / `Demo@123` (All-Access), `ananya@kalasphere.app` / `Creator@123`, `admin@kalasphere.app` / `Admin@123`.

## Social & Activity (authenticated)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST / DELETE | `/artworks/:id/like` | Toggle / remove like → `{ liked, likes_count }` |
| GET / POST | `/artworks/:id/comments` | List / add comment (`{ body, parent_id }`) |
| PATCH / DELETE | `/comments/:id` | Edit / delete own comment (or admin) |
| POST / DELETE | `/creators/:id/follow` | Toggle / remove follow → `{ followed, followers_count }` |
| POST / DELETE | `/artworks/:id/bookmark` | Toggle / remove bookmark → `{ bookmarked }` |
| PUT | `/artworks/:id/progress` | `{ progress, last_position }` reading/playback history |
| GET | `/me/library` | `bookmarks`, `liked`, `history`, `playlists` with serialized artworks |
| GET / POST | `/playlists` · `/playlists/:id` | List / create / update / delete playlists |
| POST | `/reports` | `{ artworkId?, commentId?, reason, details }` |
| GET | `/notifications` | `{ data, unread }` |
| PATCH | `/notifications/read` · `/notifications/:id/read` | Mark all / one read |
| DELETE | `/notifications/:id` | Delete notification |

## Subscriptions & Payments (authenticated)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/me/entitlements` | `{ data: { allAccess, creatorIds, activeSubscriptions, eligibleCreatorIds } }` |
| GET | `/me/subscriptions` | `data: { subscriptions, memberships, entitlements }` |
| GET | `/me/payments` | Payment receipts with `receipt_id` |
| PATCH | `/subscriptions/:id/cancel-renew` · `/memberships/:id/cancel-renew` | Turn off auto-renew (access remains until period end) |
| POST | `/payments/create-order` | `{ purpose: 'creator_subscription'|'all_access', creatorId?, plan?: 'monthly'|'yearly', idempotencyKey? }` → `{ payment, simulated, razorpayKeyId, reused }`. Rejects duplicate entitlements with 409 |
| POST | `/payments/verify` | `{ paymentId, outcome: 'success'|'failed', razorpay_payment_id?, razorpay_signature? }` → `{ payment, activated, entitlements }` |
| POST | `/payments/razorpay/webhook` | HMAC-verified raw-body webhook for live Razorpay |

> In demo mode `provider: 'simulated'` and no real charge occurs. With Razorpay keys, order creation and HMAC signature verification happen server-side; secrets are never sent to the browser. Entitlements are re-checked at verification to prevent double charging.

## Poetry & Language

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/poetry/word-meaning` | `{ word, artworkId? }` → meaning, synonyms, pronunciation, Hindi gloss, context, translation |
| POST | `/poetry/translate` | `{ text?, artworkId?, targetLanguage: 'English'|'Hindi'|'Urdu'|'Sanskrit' }` (402 if premium artwork locked) |
| GET | `/poetry/recitation/:artworkId` | Signed/recitation URL (402 if premium artwork locked) |
| POST | `/ai/kala` | `{ message }` → KALA art concierge reply (rate-limited; Gemini when configured) |

## Creator Studio (`/studio/*`, `creator` role, approved creator)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/studio/overview` | `creator`, `stats`, `artworks`, `earnings`, `notifications` |
| GET / POST | `/studio/artworks` | List own works / create (`title`, `category_id`, `access`, `poem`, `content`, `cover_data_url`, `media_data_url`, metadata…) |
| PATCH / DELETE | `/studio/artworks/:id` | Edit / delete own artwork |
| PATCH | `/studio/pricing` | `{ subscription_price }` within configured limits |
| PATCH | `/studio/profile` | Stage name, bio, categories, social links, payout details, All-Access eligibility |
| GET | `/studio/subscribers` · `/studio/analytics` · `/studio/earnings` · `/studio/payouts` | Audience, analytics, earnings, payouts |
| POST | `/studio/payouts` | `{ amount_inr }` (minimum ₹100, within balance) |
| POST | `/studio/uploads/signed-url` | Supabase Storage signed upload target when configured |

## Admin (`/admin/*`, `admin` role only)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/admin/overview` | `stats`, `recentPayments`, `pendingCreators`, `openReports` |
| GET / PATCH | `/admin/users` · `/admin/users/:id` | User directory / status & role updates |
| GET / PATCH | `/admin/creators` · `/admin/creators/:id/approve` | Approve creators, set price & All-Access eligibility |
| GET / PATCH | `/admin/artworks` · `/admin/artworks/:id/moderation` | Moderation, status, featured / editor pick |
| GET / PATCH | `/admin/comments` · `/admin/comments/:id` | Comment moderation |
| GET / PATCH | `/admin/reports` · `/admin/reports/:id` | Resolve / dismiss reports |
| GET | `/admin/subscriptions` · `/admin/revenue` | Subscriptions, payments, earnings, payouts |
| PATCH | `/admin/payouts/:id` | Mark payout processed / failed |
| GET / PATCH | `/admin/settings` | Configurable membership prices, creator price limits, platform fee |

## Premium Content Security

- `serializeArtwork` in `server/lib/access.js` omits `poem`, `content`, `media_url`, and premium `metadata` keys (`chapters`, `steps`, `lyrics`, `materials`, `text`, `gallery`, `sourceUrl`, `downloadUrl`) whenever `locked: true`.
- `/poetry/recitation/:id` and `/poetry/translate` refuse locked premium poems with HTTP 402.
- Payment verification re-checks active entitlements to prevent duplicate charges; idempotency keys prevent duplicate order creation.
- Supabase deployment adds table-level RLS plus the `artworks_public` view (`server/db/schema.sql`).
