-- ============================================================================
-- Lemon Music Group — Supabase PostgreSQL Schema, RLS Policies & Storage
-- Hardened for Production (Postgres 17 + Supabase Free Tier)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (extends auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'organizer' check (role in ('user', 'organizer', 'admin')),
  stripe_account_id text unique,
  stripe_onboarding_complete boolean not null default false,
  stripe_charges_enabled boolean not null default false,
  stripe_payouts_enabled boolean not null default false,
  zero_fee_tickets_remaining integer not null default 0 check (zero_fee_tickets_remaining >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically provision a profile when a user signs up via Email or Google
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    case
      when lower(coalesce(new.email, '')) in ('contact@lemonmusicgroup.com', 'kingsley.poku19@gmail.com') then 'admin'
      else 'organizer'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any auth.users created before this schema was applied
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', ''),
  case
    when lower(coalesce(u.email, '')) = 'contact@lemonmusicgroup.com' then 'admin'
    else 'organizer'
  end
from auth.users u
on conflict (id) do update
set role = case
  when lower(excluded.email) = 'contact@lemonmusicgroup.com' then 'admin'
  else public.profiles.role
end;

-- ----------------------------------------------------------------------------
-- 2. STUDIO INQUIRIES (Creative Direction / Executive Production / Brand Psychology)
-- ----------------------------------------------------------------------------
create table if not exists public.studio_inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  name text not null,
  email text not null,
  identity_type text not null,
  bottleneck text not null,
  target_scale text,
  diagnosis_summary text,
  message text not null,
  priority_unlocked boolean not null default false,
  status text not null default 'new' check (status in ('new', 'reviewing', 'accepted', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists idx_studio_inquiries_created_at
  on public.studio_inquiries (created_at desc);
create index if not exists idx_studio_inquiries_user_id
  on public.studio_inquiries (user_id);

-- ----------------------------------------------------------------------------
-- 3. EVENTS (Event Drops & Ticketing)
-- ----------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles (id) on delete cascade,
  slug text not null unique,
  title text not null,
  subtitle text,
  description text not null default '',
  event_date timestamptz not null,
  doors_time text,
  venue_name text not null,
  city text not null,
  country text not null default 'Germany',
  cover_image_url text,
  currency text not null default 'EUR',
  min_age integer not null default 0 check (min_age >= 0 and min_age <= 99),
  country_code text not null default 'DE' check (country_code in ('DE', 'AT_CH', 'UK', 'US', 'INTL')),
  age_policy_code text not null default 'de_18_plus',
  guardian_pass_enabled boolean not null default false,
  max_minors_per_adult integer not null default 1 check (max_minors_per_adult >= 1 and max_minors_per_adult <= 4),
  curfew_time text,
  refund_policy_summary text,
  pass_fees_to_buyer boolean not null default true,
  status text not null default 'published' check (status in ('draft', 'published', 'sold_out', 'archived')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_events_organizer on public.events (organizer_id);
create index if not exists idx_events_status_date on public.events (status, event_date asc);

-- ----------------------------------------------------------------------------
-- 4. TICKET TIERS
-- ----------------------------------------------------------------------------
create table if not exists public.ticket_tiers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  description text,
  price_cents integer not null check (price_cents >= 0),
  quantity_total integer not null check (quantity_total > 0),
  quantity_sold integer not null default 0 check (quantity_sold >= 0 and quantity_sold <= quantity_total),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_ticket_tiers_event on public.ticket_tiers (event_id, sort_order asc);

-- Atomic ticket tier reservation (service_role only — called from checkout/webhook)
create or replace function public.increment_tier_sold(p_tier_id uuid, p_quantity integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_rows integer;
begin
  if p_quantity is null or p_quantity <= 0 then
    return false;
  end if;

  update public.ticket_tiers
  set quantity_sold = quantity_sold + p_quantity
  where id = p_tier_id
    and quantity_sold + p_quantity <= quantity_total;

  get diagnostics updated_rows = row_count;
  return updated_rows > 0;
end;
$$;

revoke execute on function public.increment_tier_sold(uuid, integer) from public, anon, authenticated;
grant execute on function public.increment_tier_sold(uuid, integer) to service_role;

-- ----------------------------------------------------------------------------
-- 5. ORDERS (Stripe Checkout & Connect Sessions)
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  buyer_name text not null,
  buyer_email text not null,
  buyer_dob date,
  is_minor_ticket boolean not null default false,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  subtotal_cents integer not null default 0,
  platform_fee_cents integer not null default 0,
  processing_fee_cents integer not null default 0 check (processing_fee_cents >= 0),
  fees_passed_to_buyer boolean not null default true,
  total_cents integer not null default 0,
  currency text not null default 'EUR',
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded', 'failed')),
  ticket_email_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_event on public.orders (event_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 6. TICKETS (Unique Scannable QR Passes)
-- ----------------------------------------------------------------------------
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  tier_id uuid not null references public.ticket_tiers (id) on delete restrict,
  ticket_code text not null unique,
  attendee_name text not null,
  attendee_email text not null,
  attendee_dob date,
  is_minor_ticket boolean not null default false,
  requires_guardian_pass boolean not null default false,
  status text not null default 'valid' check (status in ('valid', 'checked_in', 'cancelled')),
  checked_in_at timestamptz,
  checked_in_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_tickets_event on public.tickets (event_id, created_at desc);
create index if not exists idx_tickets_order on public.tickets (order_id);
create index if not exists idx_tickets_tier on public.tickets (tier_id);
create index if not exists idx_tickets_checked_in_by on public.tickets (checked_in_by);

-- ----------------------------------------------------------------------------
-- 7. UPDATED_AT TIMESTAMP HELPER
-- ----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_profiles_updated_at on public.profiles;
create trigger touch_profiles_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists touch_events_updated_at on public.events;
create trigger touch_events_updated_at
  before update on public.events
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 8. ROW-LEVEL SECURITY (RLS) POLICIES & LEAST-PRIVILEGE GRANTS
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.studio_inquiries enable row level security;
alter table public.events enable row level security;
alter table public.ticket_tiers enable row level security;
alter table public.orders enable row level security;
alter table public.tickets enable row level security;

grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant insert on public.studio_inquiries to anon, authenticated;
grant select, update on public.studio_inquiries to authenticated;
grant select on public.events to anon;
grant select, insert, update, delete on public.events to authenticated;
grant select on public.ticket_tiers to anon;
grant select, insert, update, delete on public.ticket_tiers to authenticated;
grant select on public.orders to authenticated;
grant select, update on public.tickets to authenticated;

-- PROFILES
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    and zero_fee_tickets_remaining = (
      select p.zero_fee_tickets_remaining from public.profiles p where p.id = (select auth.uid())
    )
    and stripe_onboarding_complete = (
      select p.stripe_onboarding_complete from public.profiles p where p.id = (select auth.uid())
    )
    and stripe_charges_enabled = (
      select p.stripe_charges_enabled from public.profiles p where p.id = (select auth.uid())
    )
    and stripe_payouts_enabled = (
      select p.stripe_payouts_enabled from public.profiles p where p.id = (select auth.uid())
    )
  );

-- STUDIO INQUIRIES
drop policy if exists "Anyone can submit studio inquiry" on public.studio_inquiries;
create policy "Anyone can submit studio inquiry"
  on public.studio_inquiries for insert
  to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

drop policy if exists "Admins read studio inquiries" on public.studio_inquiries;
create policy "Admins read studio inquiries"
  on public.studio_inquiries for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

drop policy if exists "Admins update studio inquiries" on public.studio_inquiries;
create policy "Admins update studio inquiries"
  on public.studio_inquiries for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

-- EVENTS
drop policy if exists "Public reads published events" on public.events;
create policy "Public reads published events"
  on public.events for select
  to anon, authenticated
  using (status in ('published', 'sold_out') or organizer_id = (select auth.uid()));

drop policy if exists "Organizers create own events" on public.events;
create policy "Organizers create own events"
  on public.events for insert
  to authenticated
  with check (organizer_id = (select auth.uid()));

drop policy if exists "Organizers update own events" on public.events;
create policy "Organizers update own events"
  on public.events for update
  to authenticated
  using (organizer_id = (select auth.uid()))
  with check (organizer_id = (select auth.uid()));

drop policy if exists "Organizers delete own events" on public.events;
create policy "Organizers delete own events"
  on public.events for delete
  to authenticated
  using (organizer_id = (select auth.uid()));

-- TICKET TIERS
drop policy if exists "Public reads tiers of visible events" on public.ticket_tiers;
create policy "Public reads tiers of visible events"
  on public.ticket_tiers for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = ticket_tiers.event_id
        and (e.status in ('published', 'sold_out') or e.organizer_id = (select auth.uid()))
    )
  );

drop policy if exists "Organizers insert own event tiers" on public.ticket_tiers;
create policy "Organizers insert own event tiers"
  on public.ticket_tiers for insert
  to authenticated
  with check (
    exists (
      select 1 from public.events e
      where e.id = ticket_tiers.event_id and e.organizer_id = (select auth.uid())
    )
  );

drop policy if exists "Organizers update own event tiers" on public.ticket_tiers;
create policy "Organizers update own event tiers"
  on public.ticket_tiers for update
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = ticket_tiers.event_id and e.organizer_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = ticket_tiers.event_id and e.organizer_id = (select auth.uid())
    )
  );

drop policy if exists "Organizers delete own event tiers" on public.ticket_tiers;
create policy "Organizers delete own event tiers"
  on public.ticket_tiers for delete
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = ticket_tiers.event_id and e.organizer_id = (select auth.uid())
    )
  );

-- ORDERS (Organizers read orders for their own events; writes via service_role)
drop policy if exists "Organizers read own event orders" on public.orders;
create policy "Organizers read own event orders"
  on public.orders for select
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = orders.event_id and e.organizer_id = (select auth.uid())
    )
  );

-- TICKETS (Organizers read & check-in tickets for their own events)
drop policy if exists "Organizers read own event tickets" on public.tickets;
create policy "Organizers read own event tickets"
  on public.tickets for select
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = tickets.event_id and e.organizer_id = (select auth.uid())
    )
  );

drop policy if exists "Organizers update check-in status on own events" on public.tickets;
create policy "Organizers update check-in status on own events"
  on public.tickets for update
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = tickets.event_id and e.organizer_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = tickets.event_id and e.organizer_id = (select auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- 9. SUPABASE STORAGE BUCKET FOR EVENT COVERS
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-covers',
  'event-covers',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

drop policy if exists "Public reads event cover images" on storage.objects;
create policy "Public reads event cover images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'event-covers');

drop policy if exists "Authenticated organizers upload own event covers" on storage.objects;
create policy "Authenticated organizers upload own event covers"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'event-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Authenticated organizers update own event covers" on storage.objects;
create policy "Authenticated organizers update own event covers"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'event-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'event-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ----------------------------------------------------------------------------
-- 10. PROMO CODES (Single-Use & Limited Discount Codes)
-- ----------------------------------------------------------------------------
create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  code text not null unique,
  percent_off integer not null check (percent_off >= 1 and percent_off <= 100),
  max_redemptions integer not null default 1 check (max_redemptions >= 1),
  times_redeemed integer not null default 0 check (times_redeemed >= 0 and times_redeemed <= max_redemptions),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_promo_codes_event_id on public.promo_codes (event_id);
create index if not exists idx_promo_codes_created_by on public.promo_codes (created_by);

alter table public.promo_codes enable row level security;
grant select, insert, update, delete on public.promo_codes to authenticated;

drop policy if exists "Admins manage promo codes" on public.promo_codes;
create policy "Admins manage promo codes"
  on public.promo_codes for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
    or (
      event_id is not null
      and exists (
        select 1 from public.events e
        where e.id = promo_codes.event_id and e.organizer_id = (select auth.uid())
      )
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
    or (
      event_id is not null
      and percent_off = 100
      and exists (
        select 1 from public.events e
        where e.id = promo_codes.event_id and e.organizer_id = (select auth.uid())
      )
    )
  );

create or replace function public.redeem_promo_code(p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_rows integer;
begin
  update public.promo_codes
  set
    times_redeemed = times_redeemed + 1,
    is_active = case when times_redeemed + 1 >= max_redemptions then false else is_active end
  where upper(code) = upper(trim(p_code))
    and is_active = true
    and times_redeemed < max_redemptions;

  get diagnostics updated_rows = row_count;
  return updated_rows > 0;
end;
$$;

revoke execute on function public.redeem_promo_code(text) from public, anon, authenticated;
grant execute on function public.redeem_promo_code(text) to service_role;

create or replace function public.redeem_promo_code_quantity(p_code text, p_quantity integer default 1)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_rows integer;
  qty integer := greatest(1, coalesce(p_quantity, 1));
begin
  update public.promo_codes
  set
    times_redeemed = times_redeemed + qty,
    is_active = case when times_redeemed + qty >= max_redemptions then false else is_active end
  where upper(code) = upper(trim(p_code))
    and is_active = true
    and times_redeemed + qty <= max_redemptions;

  get diagnostics updated_rows = row_count;
  return updated_rows > 0;
end;
$$;

revoke execute on function public.redeem_promo_code_quantity(text, integer) from public, anon, authenticated;
grant execute on function public.redeem_promo_code_quantity(text, integer) to service_role;

drop policy if exists "Organizers delete own event covers" on storage.objects;
create policy "Organizers delete own event covers"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'event-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ----------------------------------------------------------------------------
-- 11. UNIVERSAL DIGITAL GUARDIAN PASSES & GERMAN MUTTIZETTEL (NO ID PHOTOS)
-- ----------------------------------------------------------------------------
create table if not exists public.guardian_passes (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references public.tickets (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  country_code text not null default 'DE' check (country_code in ('DE', 'AT_CH', 'UK', 'US', 'INTL')),
  minor_full_name text not null,
  minor_dob date not null,
  minor_address text not null,
  parent_full_name text not null,
  parent_phone text not null,
  parent_email text,
  parent_address text not null,
  parent_confirmation_token text not null unique,
  parent_confirmed_at timestamptz,
  companion_full_name text not null,
  companion_dob date not null,
  companion_email text not null,
  companion_ticket_id uuid references public.tickets (id) on delete set null,
  companion_ticket_code text,
  status text not null default 'draft' check (status in ('draft', 'companion_linked', 'parent_confirmed', 'verified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_guardian_passes_event on public.guardian_passes (event_id);
create index if not exists idx_guardian_passes_companion_ticket on public.guardian_passes (companion_ticket_id);

drop trigger if exists touch_guardian_passes_updated_at on public.guardian_passes;
create trigger touch_guardian_passes_updated_at
  before update on public.guardian_passes
  for each row execute function public.touch_updated_at();

alter table public.guardian_passes enable row level security;
grant select on public.guardian_passes to authenticated;

drop policy if exists "Organizers read own event guardian passes" on public.guardian_passes;
create policy "Organizers read own event guardian passes"
  on public.guardian_passes for select
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = guardian_passes.event_id and e.organizer_id = (select auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- 12. PRIVATE DROP WAITLIST SUBSCRIBERS (Buyer Storefront Alerts)
-- ----------------------------------------------------------------------------
create table if not exists public.drop_waitlist_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.drop_waitlist_subscribers enable row level security;
grant insert on public.drop_waitlist_subscribers to anon, authenticated;
grant select on public.drop_waitlist_subscribers to authenticated;

drop policy if exists "Public subscribes to drop waitlist" on public.drop_waitlist_subscribers;
create policy "Public subscribes to drop waitlist"
  on public.drop_waitlist_subscribers for insert
  to anon, authenticated
  with check (char_length(trim(email)) >= 5 and position('@' in email) > 1);

drop policy if exists "Admins read drop waitlist" on public.drop_waitlist_subscribers;
create policy "Admins read drop waitlist"
  on public.drop_waitlist_subscribers for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

-- ----------------------------------------------------------------------------
-- 13. SELECTIVE DISTRIBUTION DEAL APPLICATIONS (Private Track Links Only)
-- ----------------------------------------------------------------------------
create table if not exists public.distribution_applications (
  id uuid primary key default gen_random_uuid(),
  artist_name text not null,
  email text not null,
  track_url text not null,
  profile_url text not null,
  deal_type text not null check (
    deal_type in (
      'Distribution Deal (Royalty Split)',
      'Distribution + Creative Direction',
      'Paid Brand / Creative Direction'
    )
  ),
  pitch text not null check (char_length(pitch) <= 280),
  status text not null default 'new' check (status in ('new', 'reviewing', 'shortlisted', 'declined')),
  created_at timestamptz not null default now()
);

create index if not exists idx_distribution_applications_status_created
  on public.distribution_applications (status, created_at desc);

alter table public.distribution_applications enable row level security;
grant insert on public.distribution_applications to anon, authenticated;
grant select, update on public.distribution_applications to authenticated;

drop policy if exists "Public submits distribution application" on public.distribution_applications;
create policy "Public submits distribution application"
  on public.distribution_applications for insert
  to anon, authenticated
  with check (
    char_length(trim(artist_name)) >= 2
    and char_length(trim(email)) >= 5
    and char_length(trim(track_url)) >= 10
    and status = 'new'
  );

drop policy if exists "Admins read distribution applications" on public.distribution_applications;
create policy "Admins read distribution applications"
  on public.distribution_applications for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

drop policy if exists "Admins update distribution applications" on public.distribution_applications;
create policy "Admins update distribution applications"
  on public.distribution_applications for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );
