-- =============================================================================
-- KALASPHERE — Supabase PostgreSQL schema
-- 18 domain tables + platform_settings + RLS + indexes + secure public view
-- Run in the Supabase SQL Editor or via `supabase db push`.
-- Mirrors server/db/seed.js and server/db/repository.js exactly.
-- Premium protection is enforced in the database via RLS AND in the Express API.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Security-definer helpers (avoid recursive RLS)
-- -----------------------------------------------------------------------------
create or replace function public.kala_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.kala_creator_id(uid uuid)
returns text language sql stable security definer set search_path = public as $$
  select c.id::text from public.creators c where c.user_id = uid or c.id::text = uid::text limit 1;
$$;

create or replace function public.kala_active_all_access(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.kala_is_admin()
      or exists (
        select 1 from public.platform_memberships
        where user_id = uid and status = 'active' and current_period_end > now()
      );
$$;

create or replace function public.kala_active_creator_sub(uid uuid, creator_uuid text)
returns boolean language sql stable security definer set search_path = public as $$
  select uid is not null and (
    public.kala_is_admin()
    or uid::text = creator_uuid
    or public.kala_creator_id(uid) = creator_uuid
    or public.kala_active_all_access(uid)
      and exists (select 1 from public.creators c where c.id::text = creator_uuid and c.approved and c.all_access_eligible)
    or exists (
      select 1 from public.subscriptions s
      where s.user_id = uid and s.creator_id::text = creator_uuid
        and s.status = 'active' and s.current_period_end > now()
    )
  );
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles (Supabase auth.users mirror)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id text primary key,
  email text unique not null,
  password_hash text,
  full_name text not null check (char_length(full_name) >= 2),
  mobile text,
  avatar text,
  role text not null default 'user' check (role in ('user', 'creator', 'admin')),
  location text,
  bio text,
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. creators
-- -----------------------------------------------------------------------------
create table if not exists public.creators (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  stage_name text not null,
  cover_image text,
  avatar text,
  categories text[] not null default '{}',
  bio text,
  location text,
  social_links jsonb not null default '{}'::jsonb,
  portfolio text,
  subscription_price numeric(10,2) not null default 49 check (subscription_price between 29 and 299),
  approved boolean not null default false,
  onboarding_complete boolean not null default false,
  all_access_eligible boolean not null default true,
  payout_details jsonb,
  followers_count integer not null default 0,
  subscribers_count integer not null default 0,
  monthly_views integer not null default 0,
  total_views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. categories (10 art forms)
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id text primary key,
  name text not null unique,
  tagline text,
  description text,
  banner text,
  accent text,
  icon text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. artworks
-- -----------------------------------------------------------------------------
create table if not exists public.artworks (
  id text primary key,
  creator_id text not null references public.creators(id) on delete cascade,
  creator_name text,
  category_id text not null references public.categories(id) on delete restrict,
  title text not null,
  description text,
  type text not null check (type in ('poem','painting','photo','music','story','video','digital','tutorial','other')),
  access text not null default 'free' check (access in ('free','premium')),
  language text,
  tags text[] not null default '{}',
  cover_image text,
  preview text,
  content text,
  poem text,
  media_url text,
  allow_download boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  views integer not null default 0,
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  featured boolean not null default false,
  editor_pick boolean not null default false,
  status text not null default 'published' check (status in ('published','draft','archived')),
  moderation_status text not null default 'approved' check (moderation_status in ('approved','pending','rejected')),
  published boolean not null default true,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. artwork_media
-- -----------------------------------------------------------------------------
create table if not exists public.artwork_media (
  id text primary key,
  artwork_id text not null references public.artworks(id) on delete cascade,
  url text not null,
  kind text not null check (kind in ('image','audio','video','document')),
  mime text,
  is_preview boolean not null default false,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. subscriptions (individual creator)
-- -----------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  creator_id text not null references public.creators(id) on delete cascade,
  price_inr numeric(10,2) not null check (price_inr >= 0),
  status text not null default 'active' check (status in ('active','expired','cancelled','superseded','failed')),
  current_period_end timestamptz not null,
  auto_renew boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, creator_id)
);

-- -----------------------------------------------------------------------------
-- 7. platform_memberships (All-Access)
-- -----------------------------------------------------------------------------
create table if not exists public.platform_memberships (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  plan text not null check (plan in ('monthly','yearly')),
  amount_inr numeric(10,2) not null check (amount_inr >= 0),
  status text not null default 'active' check (status in ('active','expired','cancelled','failed')),
  current_period_end timestamptz not null,
  auto_renew boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 8. payments (Razorpay-ready; secrets only server-side)
-- -----------------------------------------------------------------------------
create table if not exists public.payments (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  amount_inr numeric(10,2) not null check (amount_inr >= 0),
  currency text not null default 'INR',
  purpose text not null check (purpose in ('creator_subscription','all_access')),
  creator_id text references public.creators(id) on delete set null,
  plan text,
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  provider text not null default 'simulated' check (provider in ('simulated','razorpay')),
  provider_order_id text unique,
  provider_payment_id text,
  provider_signature text,
  idempotency_key text unique,
  failure_reason text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- -----------------------------------------------------------------------------
-- 9. likes
-- -----------------------------------------------------------------------------
create table if not exists public.likes (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  artwork_id text not null references public.artworks(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, artwork_id)
);

-- -----------------------------------------------------------------------------
-- 10. comments (nested replies via parent_id)
-- -----------------------------------------------------------------------------
create table if not exists public.comments (
  id text primary key,
  artwork_id text not null references public.artworks(id) on delete cascade,
  user_id text not null references public.profiles(id) on delete cascade,
  parent_id text references public.comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1200),
  status text not null default 'visible' check (status in ('visible','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 11. follows
-- -----------------------------------------------------------------------------
create table if not exists public.follows (
  id text primary key,
  follower_id text not null references public.profiles(id) on delete cascade,
  creator_id text not null references public.creators(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (follower_id, creator_id),
  check (follower_id <> creator_id)
);

-- -----------------------------------------------------------------------------
-- 12. bookmarks
-- -----------------------------------------------------------------------------
create table if not exists public.bookmarks (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  artwork_id text not null references public.artworks(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, artwork_id)
);

-- -----------------------------------------------------------------------------
-- 13. notifications
-- -----------------------------------------------------------------------------
create table if not exists public.notifications (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 14. reading_history
-- -----------------------------------------------------------------------------
create table if not exists public.reading_history (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  artwork_id text not null references public.artworks(id) on delete cascade,
  progress numeric(5,2) not null default 0 check (progress between 0 and 100),
  last_position integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, artwork_id)
);

-- -----------------------------------------------------------------------------
-- 15. playlists
-- -----------------------------------------------------------------------------
create table if not exists public.playlists (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  artwork_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 16. creator_earnings
-- -----------------------------------------------------------------------------
create table if not exists public.creator_earnings (
  id text primary key,
  creator_id text not null references public.creators(id) on delete cascade,
  payment_id text not null references public.payments(id) on delete cascade,
  gross_inr numeric(10,2) not null,
  platform_fee_inr numeric(10,2) not null,
  net_inr numeric(10,2) not null,
  source text not null default 'direct' check (source in ('direct','all_access_pool')),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 17. payouts
-- -----------------------------------------------------------------------------
create table if not exists public.payouts (
  id text primary key,
  creator_id text not null references public.creators(id) on delete cascade,
  amount_inr numeric(10,2) not null check (amount_inr >= 100),
  status text not null default 'pending' check (status in ('pending','processed','failed')),
  method text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

-- -----------------------------------------------------------------------------
-- 18. reports
-- -----------------------------------------------------------------------------
create table if not exists public.reports (
  id text primary key,
  artwork_id text references public.artworks(id) on delete cascade,
  comment_id text references public.comments(id) on delete cascade,
  reporter_id text not null references public.profiles(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  resolution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- platform_settings (configurable pricing / platform fee)
-- -----------------------------------------------------------------------------
create table if not exists public.platform_settings (
  id text primary key default 'platform',
  all_access_monthly numeric(10,2) not null default 199,
  all_access_yearly numeric(10,2) not null default 1499,
  creator_min numeric(10,2) not null default 29,
  creator_max numeric(10,2) not null default 299,
  platform_fee_percent numeric(5,2) not null default 20,
  updated_at timestamptz not null default now()
);
insert into public.platform_settings (id) values ('platform') on conflict do nothing;

-- -----------------------------------------------------------------------------
-- Secure view for public catalog reads — hides premium content unless entitled
-- -----------------------------------------------------------------------------
create or replace view public.artworks_public as
select
  a.id, a.creator_id, a.creator_name, a.category_id, a.title, a.description,
  a.type, a.access, a.language, a.tags, a.cover_image, a.preview, a.metadata,
  a.views, a.likes_count, a.comments_count, a.featured, a.editor_pick,
  a.status, a.moderation_status, a.published_at, a.created_at, a.updated_at,
  case when a.access = 'free' or public.kala_active_creator_sub(auth.uid(), a.creator_id) then a.poem else null end as poem,
  case when a.access = 'free' or public.kala_active_creator_sub(auth.uid(), a.creator_id) then a.content else null end as content,
  case when a.access = 'free' or public.kala_active_creator_sub(auth.uid(), a.creator_id) then a.media_url else null end as media_url,
  case when a.access = 'free' or public.kala_active_creator_sub(auth.uid(), a.creator_id) then a.allow_download else false end as allow_download,
  (a.access = 'premium' and not public.kala_active_creator_sub(auth.uid(), a.creator_id)) as locked
from public.artworks a
where (a.status = 'published' and a.moderation_status <> 'rejected' and a.published)
   or public.kala_is_admin()
   or exists (select 1 from public.creators c where c.id = a.creator_id and c.user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------
create index if not exists idx_artworks_category on public.artworks(category_id, published_at desc);
create index if not exists idx_artworks_creator on public.artworks(creator_id, created_at desc);
create index if not exists idx_artworks_access on public.artworks(access);
create index if not exists idx_artworks_trending on public.artworks(views desc, likes_count desc);
create index if not exists idx_artworks_tags on public.artworks using gin(tags);
create index if not exists idx_creators_categories on public.creators using gin(categories);
create index if not exists idx_creators_approved on public.creators(approved, followers_count desc);
create index if not exists idx_subscriptions_user on public.subscriptions(user_id, status, current_period_end);
create index if not exists idx_subscriptions_creator on public.subscriptions(creator_id, status);
create index if not exists idx_memberships_user on public.platform_memberships(user_id, status, current_period_end);
create index if not exists idx_payments_user on public.payments(user_id, created_at desc);
create index if not exists idx_payments_status on public.payments(status, created_at desc);
create index if not exists idx_comments_artwork on public.comments(artwork_id, created_at);
create index if not exists idx_likes_artwork on public.likes(artwork_id);
create index if not exists idx_bookmarks_user on public.bookmarks(user_id, created_at desc);
create index if not exists idx_follows_creator on public.follows(creator_id);
create index if not exists idx_notifications_user on public.notifications(user_id, read, created_at desc);
create index if not exists idx_history_user on public.reading_history(user_id, updated_at desc);
create index if not exists idx_earnings_creator on public.creator_earnings(creator_id, created_at desc);
create index if not exists idx_reports_status on public.reports(status, created_at desc);

-- -----------------------------------------------------------------------------
-- Updated-at trigger
-- -----------------------------------------------------------------------------
create or replace function public.kala_touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','creators','artworks','subscriptions','platform_memberships','comments','reading_history','playlists','reports','platform_settings']
  loop
    execute format('drop trigger if exists kala_touch_%s on public.%I', t, t);
    execute format('create trigger kala_touch_%s before update on public.%I for each row execute function public.kala_touch_updated_at()', t, t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.creators enable row level security;
alter table public.categories enable row level security;
alter table public.artworks enable row level security;
alter table public.artwork_media enable row level security;
alter table public.subscriptions enable row level security;
alter table public.platform_memberships enable row level security;
alter table public.payments enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.bookmarks enable row level security;
alter table public.notifications enable row level security;
alter table public.reading_history enable row level security;
alter table public.playlists enable row level security;
alter table public.creator_earnings enable row level security;
alter table public.payouts enable row level security;
alter table public.reports enable row level security;
alter table public.platform_settings enable row level security;

create policy "profiles_read" on public.profiles for select using (true);
create policy "profiles_self_update" on public.profiles for update using (id = auth.uid()::text or public.kala_is_admin())
  with check (role = (select role from public.profiles where id = auth.uid()::text) or public.kala_is_admin());

create policy "creators_read" on public.creators for select using (approved or user_id = auth.uid()::text or public.kala_is_admin());
create policy "creators_owner_update" on public.creators for update using (user_id = auth.uid()::text or public.kala_is_admin());
create policy "creators_self_insert" on public.creators for insert with check (user_id = auth.uid()::text);

create policy "categories_read" on public.categories for select using (true);
create policy "categories_admin_write" on public.categories for all using (public.kala_is_admin());

-- Direct reads to artworks are restricted to owner/admin; public reads use artworks_public view
create policy "artworks_select_own_or_admin" on public.artworks for select using (
  exists (select 1 from public.creators c where c.id = artworks.creator_id and c.user_id = auth.uid()::text)
  or public.kala_is_admin()
);
create policy "artworks_insert_own" on public.artworks for insert with check (
  exists (select 1 from public.creators c where c.id = artworks.creator_id and c.user_id = auth.uid()::text and c.approved)
);
create policy "artworks_update_own" on public.artworks for update using (
  exists (select 1 from public.creators c where c.id = artworks.creator_id and c.user_id = auth.uid()::text)
  or public.kala_is_admin()
);
create policy "artworks_delete_own" on public.artworks for delete using (
  exists (select 1 from public.creators c where c.id = artworks.creator_id and c.user_id = auth.uid()::text)
  or public.kala_is_admin()
);
grant select on public.artworks_public to anon, authenticated;

create policy "media_select" on public.artwork_media for select using (
  exists (
    select 1 from public.artworks a
    where a.id = artwork_id and (
      a.access = 'free'
      or exists (select 1 from public.creators c where c.id = a.creator_id and c.user_id = auth.uid()::text)
      or public.kala_active_creator_sub(auth.uid(), a.creator_id)
    )
  )
);
create policy "media_manage" on public.artwork_media for all using (
  public.kala_is_admin() or exists (
    select 1 from public.artworks a join public.creators c on c.id = a.creator_id
    where a.id = artwork_id and c.user_id = auth.uid()::text
  )
);

create policy "subs_select" on public.subscriptions for select using (
  user_id = auth.uid()::text
  or exists (select 1 from public.creators c where c.id = subscriptions.creator_id and c.user_id = auth.uid()::text)
  or public.kala_is_admin()
);
create policy "subs_insert_self" on public.subscriptions for insert with check (user_id = auth.uid()::text or public.kala_is_admin());
create policy "subs_update_self" on public.subscriptions for update using (user_id = auth.uid()::text or public.kala_is_admin());
create policy "members_select" on public.platform_memberships for select using (user_id = auth.uid()::text or public.kala_is_admin());
create policy "members_insert_self" on public.platform_memberships for insert with check (user_id = auth.uid()::text or public.kala_is_admin());
create policy "members_update_self" on public.platform_memberships for update using (user_id = auth.uid()::text or public.kala_is_admin());

-- Payment writes are server-only (service role); clients can only read their own
create policy "payments_select" on public.payments for select using (
  user_id = auth.uid()::text
  or exists (select 1 from public.creators c where c.id = payments.creator_id and c.user_id = auth.uid()::text)
  or public.kala_is_admin()
);
create policy "payments_read_only" on public.payments for insert with check (false);
create policy "payments_update_server" on public.payments for update using (false);

create policy "likes_all" on public.likes for select using (true);
create policy "likes_self" on public.likes for insert with check (user_id = auth.uid()::text);
create policy "likes_self_del" on public.likes for delete using (user_id = auth.uid()::text);
create policy "comments_read" on public.comments for select using (true);
create policy "comments_insert" on public.comments for insert with check (user_id = auth.uid()::text);
create policy "comments_delete" on public.comments for delete using (user_id = auth.uid()::text or public.kala_is_admin());
create policy "follows_all" on public.follows for select using (true);
create policy "follows_self" on public.follows for insert with check (follower_id = auth.uid()::text);
create policy "follows_self_del" on public.follows for delete using (follower_id = auth.uid()::text);
create policy "bookmarks_self" on public.bookmarks for all using (user_id = auth.uid()::text);

create policy "notifications_self" on public.notifications for all using (user_id = auth.uid()::text);
create policy "history_self" on public.reading_history for all using (user_id = auth.uid()::text);
create policy "playlists_self" on public.playlists for all using (user_id = auth.uid()::text);

create policy "earnings_owner" on public.creator_earnings for select using (
  exists (select 1 from public.creators c where c.id = creator_earnings.creator_id and c.user_id = auth.uid()::text)
  or public.kala_is_admin()
);
create policy "payouts_owner" on public.payouts for select using (
  exists (select 1 from public.creators c where c.id = payouts.creator_id and c.user_id = auth.uid()::text)
  or public.kala_is_admin()
);
create policy "payouts_request" on public.payouts for insert with check (
  exists (select 1 from public.creators c where c.id = payouts.creator_id and c.user_id = auth.uid()::text)
);
create policy "reports_insert" on public.reports for insert with check (reporter_id = auth.uid()::text);
create policy "reports_select" on public.reports for select using (reporter_id = auth.uid()::text or public.kala_is_admin());
create policy "reports_admin_update" on public.reports for update using (public.kala_is_admin());
create policy "settings_read" on public.platform_settings for select using (true);
create policy "settings_admin_write" on public.platform_settings for all using (public.kala_is_admin());

-- Realtime (optional)
alter publication supabase_realtime add table public.notifications;
