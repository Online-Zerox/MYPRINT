create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

alter table public.shops
  alter column owner_id drop not null,
  alter column phone drop not null,
  add column if not exists pincode text,
  add column if not exists source text,
  add column if not exists listing_status text not null default 'verified',
  add column if not exists claimed_by uuid references public.profiles(id) on delete set null,
  add column if not exists imported_at timestamptz,
  add column if not exists is_hidden boolean not null default false,
  add column if not exists needs_manual_pin boolean not null default false,
  add column if not exists location extensions.geography(point, 4326);

alter table public.shops
  drop constraint if exists shops_listing_status_check;
alter table public.shops
  add constraint shops_listing_status_check
  check (listing_status in ('unclaimed', 'claimed', 'verified'));

alter table public.shops
  drop constraint if exists shops_claimed_by_owner_check;
alter table public.shops
  add constraint shops_claimed_by_owner_check
  check (claimed_by is null or owner_id is null or claimed_by = owner_id);

create unique index if not exists shops_manual_import_name_pincode_idx
  on public.shops(name, pincode)
  where source = 'manual_import' and pincode is not null;

create index if not exists shops_public_imported_listings_idx
  on public.shops(listing_status, is_hidden, city)
  where source = 'manual_import';

create table if not exists public.shop_listing_requests (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  request_type text not null check (request_type in ('correction', 'removal')),
  contact_name text not null,
  contact_email text,
  contact_phone text,
  details text not null check (length(details) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shop_listing_requests_status_created_idx
  on public.shop_listing_requests(status, created_at desc);

alter table public.shop_listing_requests enable row level security;

drop policy if exists "Admins manage shop listing requests" on public.shop_listing_requests;
create policy "Admins manage shop listing requests" on public.shop_listing_requests
  for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.shop_claim_requests (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  verified_phone text not null,
  profile jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shop_claim_requests_status_created_idx
  on public.shop_claim_requests(status, created_at desc);
create unique index if not exists shop_claim_requests_one_pending_per_owner_idx
  on public.shop_claim_requests(shop_id, user_id)
  where status = 'pending';

alter table public.shop_claim_requests enable row level security;

drop policy if exists "Admins manage shop claim requests" on public.shop_claim_requests;
create policy "Admins manage shop claim requests" on public.shop_claim_requests
  for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.update_imported_shop_location()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.latitude is not null and new.longitude is not null
      and new.latitude between -90 and 90 and new.longitude between -180 and 180 then
    new.location := extensions.st_setsrid(
      extensions.st_makepoint(new.longitude, new.latitude), 4326
    )::extensions.geography;
  else
    new.location := null;
  end if;
  return new;
end;
$$;

drop trigger if exists shops_update_imported_shop_location on public.shops;
create trigger shops_update_imported_shop_location
  before insert or update of latitude, longitude on public.shops
  for each row execute function public.update_imported_shop_location();

update public.shops
set latitude = latitude
where latitude is not null and longitude is not null;
