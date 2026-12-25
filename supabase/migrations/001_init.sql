-- KALASPHERE initial schema (Supabase PostgreSQL)
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text unique,
  mobile text,
  avatar text,
  bio text,
  location text,
  preferred_languages text[] default '{}',
  favorite_categories text[] default '{}',
  role text not null default 'user' check (role in ('user','creator','admin')),
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  name text not null,
  slug text unique not null,
  icon text,
  tagline text,
  description text,
  accent text,
  sort_order int not null default 0,
  banner text
);

create table if not exists public.creators (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  stage_name text not null,
  bio text,
  categories text[] default '{}',
  cover_image text,
  avatar text,
  social_links jsonb default '{}'::jsonb,
  portfolio text,
  location text,
  subscription_price int not null default 49 check (subscription_price between 29 and 299),
  payout_details jsonb default '{}'::jsonb,
  approved boolean not null default false,
  onboarding_complete boolean not null default false,
  all_access_eligible boolean not null default true,
  followers_count int not null default 0,
  subscribers_count int not null default 0,
  monthly_views int not null default 0,
  total_views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.artworks (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete cascade,
  creator_name text,
  category_id text not null references public.categories(id),
  title text not null,
  description text,
  type text not null default 'other',
  access text not null default 'free' check (access in ('free','premium')),
  language text,
  tags text[] default '{}',
  cover_image text,
  poem text,      -- MUST be redacted by API when locked
  content text,   -- MUST be redacted by API when locked
  preview text,
  media_url text, -- MUST be redacted by API when locked
  allow_download boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  status text not null default 'published' check (status in ('draft','published','rejected','deleted')),
  moderation_status text not null default 'approved' check (moderation_status in ('pending','approved','rejected')),
  featured boolean not null default false,
  editor_pick boolean not null default false,
  views int not null default 0,
  likes_count int not null default 0,
  comments_count int not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.artwork_media (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  url text not null,
  kind text not null default 'image',
  mime text,
  is_preview boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan text not null check (plan in ('monthly','yearly')),
  amount_inr int not null,
  status text not null default 'active' check (status in ('active','expired','cancelled')),
  current_period_end timestamptz not null,
  auto_renew boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.creators(id) on delete cascade,
  price_inr int not null,
  status text not null default 'active' check (status in ('active','expired','cancelled','superseded')),
  current_period_end timestamptz not null,
  auto_renew boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, creator_id)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount_inr int not null,
  currency text not null default 'INR',
  purpose text not null check (purpose in ('creator_subscription','all_access')),
  creator_id uuid references public.creators(id) on delete set null,
  plan text not null default 'monthly',
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  provider text not null default 'simulated',
  provider_order_id text,
  provider_payment_id text,
  provider_signature text,
  idempotency_key text unique,
  failure_reason text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.creator_earnings (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete cascade,
  payment_id uuid references public.payments(id) on delete set null,
  gross_inr int not null default 0,
  platform_fee_inr int not null default 0,
  net_inr int not null default 0,
  source text not null check (source in ('direct','all_access_pool')),
  created_at timestamptz not null default now()
);

create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete cascade,
  amount_inr int not null check (amount_inr >= 100),
  status text not null default 'pending' check (status in ('pending','processed','failed')),
  method text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create table if not exists public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artwork_id)
);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null,
  status text not null default 'visible',
  created_at timestamptz not null default now()
);
create table if not exists public.bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artwork_id)
);
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.creators(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, creator_id)
);
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  artwork_id uuid references public.artworks(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open',
  resolution text,
  created_at timestamptz not null default now()
);
create table if not exists public.reading_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  progress int not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, artwork_id)
);
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);
create table if not exists public.playlist_items (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (playlist_id, artwork_id)
);
create table if not exists public.word_meanings (
  id uuid primary key default gen_random_uuid(),
  word text not null,
  language text not null default 'English',
  meaning text,
  synonyms text[] default '{}',
  english_explanation text,
  hindi_explanation text,
  contextual_meaning text,
  translation text,
  unique (word, language)
);
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null
);

create index if not exists idx_artworks_category on public.artworks(category_id);
create index if not exists idx_artworks_creator on public.artworks(creator_id);
create index if not exists idx_payments_user on public.payments(user_id);
create index if not exists idx_subscriptions_user on public.subscriptions(user_id);

-- RLS baseline (service-role API enforces premium redaction/entitlements).
alter table public.profiles enable row level security;
alter table public.creators enable row level security;
alter table public.artworks enable row level security;
alter table public.categories enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.platform_memberships enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.bookmarks enable row level security;
alter table public.follows enable row level security;
alter table public.notifications enable row level security;
alter table public.reading_history enable row level security;
alter table public.playlists enable row level security;

create policy "public read categories" on public.categories for select using (true);
create policy "public read approved creators" on public.creators for select using (approved = true);
create policy "public read published artworks" on public.artworks for select using (status = 'published' and moderation_status = 'approved');
create policy "self profile" on public.profiles for select using (auth.uid() = id);
create policy "self profile update" on public.profiles for update using (auth.uid() = id);
create policy "own payments" on public.payments for select using (auth.uid() = user_id);
create policy "own subs" on public.subscriptions for select using (auth.uid() = user_id);
create policy "own memberships" on public.platform_memberships for select using (auth.uid() = user_id);
create policy "own likes" on public.likes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own bookmarks" on public.bookmarks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own follows" on public.follows for all using (auth.uid() = follower_id) with check (auth.uid() = follower_id);
create policy "read visible comments" on public.comments for select using (status = 'visible');
create policy "insert own comments" on public.comments for insert with check (auth.uid() = user_id);
create policy "own notifications" on public.notifications for select using (auth.uid() = user_id);
create policy "own history" on public.reading_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own playlists" on public.playlists for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
