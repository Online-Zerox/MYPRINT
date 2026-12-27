-- Run after schema.sql. Supabase places optional extensions in the extensions schema.
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;

alter table public.shops
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists opening_hours jsonb not null default '{}'::jsonb,
  add column if not exists accepting_orders boolean not null default false,
  add column if not exists location extensions.geography(point, 4326),
  add column if not exists services text[] not null default '{}',
  add column if not exists keywords text[] not null default '{}',
  add column if not exists photo_url text,
  add column if not exists is_open boolean not null default true,
  add column if not exists ready_in_minutes integer not null default 30
    check (ready_in_minutes between 1 and 1440),
  add column if not exists search_document tsvector not null default ''::tsvector;

create or replace function public.update_shop_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists shops_update_updated_at on public.shops;
create trigger shops_update_updated_at
  before update on public.shops
  for each row execute function public.update_shop_updated_at();

drop index if exists public.shops_one_per_owner_idx;
create index if not exists shops_owner_id_idx on public.shops(owner_id);
create index if not exists shops_location_gist_idx on public.shops using gist(location);
create index if not exists shops_latitude_longitude_idx on public.shops(latitude, longitude);
create index if not exists shops_search_document_idx on public.shops using gin(search_document);
create index if not exists shops_name_trgm_idx on public.shops using gin (lower(name) extensions.gin_trgm_ops);
create index if not exists shops_address_trgm_idx on public.shops using gin (lower(address) extensions.gin_trgm_ops);
create index if not exists shops_city_trgm_idx on public.shops using gin (lower(city) extensions.gin_trgm_ops);

create or replace function public.update_shop_search_fields()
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

  new.search_document :=
    setweight(to_tsvector('simple', coalesce(new.name, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(new.address, '') || ' ' || coalesce(new.college_name, '') || ' ' || coalesce(new.city, '')), 'B') ||
    setweight(to_tsvector('simple', array_to_string(new.services, ' ') || ' ' || array_to_string(new.keywords, ' ')), 'C');
  return new;
end;
$$;

drop trigger if exists shops_update_search_fields on public.shops;
create trigger shops_update_search_fields
  before insert or update of name, address, college_name, city, latitude, longitude, services, keywords
  on public.shops
  for each row execute function public.update_shop_search_fields();

update public.shops
set latitude = latitude
where latitude is not null and longitude is not null;
update public.shops
set search_document =
  setweight(to_tsvector('simple', coalesce(name, '')), 'A') ||
  setweight(to_tsvector('simple', coalesce(address, '') || ' ' || coalesce(college_name, '') || ' ' || coalesce(city, '')), 'B') ||
  setweight(to_tsvector('simple', array_to_string(services, ' ') || ' ' || array_to_string(keywords, ' ')));

create table if not exists public.shop_search_rate_limits (
  key_hash text primary key,
  window_start timestamptz not null,
  request_count integer not null default 0
);
alter table public.shop_search_rate_limits enable row level security;

create or replace function public.consume_shop_search_rate_limit(p_key_hash text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_count integer;
  current_window timestamptz := date_trunc('minute', now());
begin
  insert into public.shop_search_rate_limits(key_hash, window_start, request_count)
  values (p_key_hash, current_window, 1)
  on conflict (key_hash) do update
    set window_start = current_window,
        request_count = case
          when public.shop_search_rate_limits.window_start < current_window then 1
          else public.shop_search_rate_limits.request_count + 1
        end
  returning request_count into new_count;
  return new_count;
end;
$$;
revoke all on function public.consume_shop_search_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_shop_search_rate_limit(text) to service_role;

create or replace function public.is_shop_open_now(p_is_open boolean, p_hours jsonb)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
declare
  local_time time := (now() at time zone 'Asia/Kolkata')::time;
  opens_at time;
  closes_at time;
begin
  if not p_is_open then return false; end if;
  if p_hours is null or jsonb_typeof(p_hours) <> 'object' then return p_is_open; end if;
  if coalesce(p_hours ->> 'open', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      or coalesce(p_hours ->> 'close', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    return p_is_open;
  end if;
  opens_at := (p_hours ->> 'open')::time;
  closes_at := (p_hours ->> 'close')::time;
  if opens_at <= closes_at then
    return local_time >= opens_at and local_time < closes_at;
  end if;
  return local_time >= opens_at or local_time < closes_at;
end;
$$;

create or replace function public.search_shops_nearby(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer default 10000,
  p_query text default null,
  p_include_closed boolean default false,
  p_open_now boolean default false,
  p_colour boolean default false,
  p_a3 boolean default false,
  p_binding boolean default false,
  p_lamination boolean default false,
  p_min_rating numeric default 0,
  p_max_price numeric default null,
  p_sort text default 'nearest',
  p_page integer default 1,
  p_page_size integer default 12
)
returns table (
  id uuid,
  name text,
  address text,
  college_name text,
  city text,
  latitude double precision,
  longitude double precision,
  distance_meters double precision,
  total_count bigint,
  services text[],
  keywords text[],
  photo_url text,
  is_open boolean,
  accepting_orders boolean,
  closing_time text,
  rating numeric,
  reviews bigint,
  bw numeric,
  color numeric,
  a3 numeric,
  binding numeric,
  lamination numeric,
  ready_in_minutes integer
)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  with origin as (
    -- PostGIS points are longitude first, while API coordinates are accepted as latitude, longitude.
    select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography as point
  ),
  matching_shops as (
    select
      s.id, s.name, s.address, s.college_name, s.city, s.latitude, s.longitude,
      st_distance(s.location, origin.point) as distance_meters,
      s.services, s.keywords, s.photo_url,
      public.is_shop_open_now(s.is_open, s.opening_hours) as is_open,
      s.accepting_orders,
      s.opening_hours ->> 'close' as closing_time,
      coalesce(reviews.rating, 0)::numeric as rating,
      coalesce(reviews.review_count, 0)::bigint as reviews,
      coalesce(prices.bw_per_page, 0)::numeric as bw,
      coalesce(prices.color_per_page, 0)::numeric as color,
      (coalesce(prices.bw_per_page, 0) * coalesce(prices.a3_multiplier, 2))::numeric as a3,
      coalesce(prices.binding_price, 0)::numeric as binding,
      coalesce(prices.lamination_price, 0)::numeric as lamination,
      s.ready_in_minutes
    from public.shops s
    cross join origin
    left join public.shop_prices prices on prices.shop_id = s.id
    left join lateral (
      select avg(r.rating) as rating, count(*) as review_count
      from public.reviews r where r.shop_id = s.id
    ) reviews on true
    where s.status = 'approved'
      and s.location is not null
      and st_dwithin(s.location, origin.point, p_radius_m)
      and (p_include_closed or (public.is_shop_open_now(s.is_open, s.opening_hours) and s.accepting_orders))
      and (not p_open_now or public.is_shop_open_now(s.is_open, s.opening_hours))
      and (not p_colour or 'Colour Print' = any(s.services))
      and (not p_a3 or 'A3 Print' = any(s.services))
      and (not p_binding or 'Binding' = any(s.services) or 'Spiral Binding' = any(s.services))
      and (not p_lamination or 'Lamination' = any(s.services))
      and (p_min_rating <= 0 or coalesce(reviews.rating, 0) >= p_min_rating)
      and (p_max_price is null or prices.bw_per_page <= p_max_price)
      and (
        nullif(trim(p_query), '') is null
        or s.search_document @@ plainto_tsquery('simple', p_query)
        or lower(s.name) % lower(p_query)
        or lower(s.address) % lower(p_query)
        or lower(s.city) % lower(p_query)
        or exists (
          select 1
          from unnest(s.services || s.keywords) as term
          where lower(term) like '%' || lower(trim(p_query)) || '%'
             or lower(term) % lower(trim(p_query))
        )
      )
  ),
  counted as (
    select matching_shops.*, count(*) over() as total_count
    from matching_shops
  )
  select
    counted.id, counted.name, counted.address, counted.college_name, counted.city,
    counted.latitude, counted.longitude, counted.distance_meters, counted.total_count,
    counted.services, counted.keywords, counted.photo_url, counted.is_open,
    counted.accepting_orders, counted.closing_time, counted.rating, counted.reviews,
    counted.bw, counted.color, counted.a3, counted.binding, counted.lamination,
    counted.ready_in_minutes
  from counted
  order by
    case when p_sort = 'cheapest' then counted.bw end asc,
    case when p_sort = 'top_rated' then counted.rating end desc,
    case when p_sort = 'fastest' then counted.ready_in_minutes end asc,
    case when p_sort = 'nearest' or p_sort not in ('cheapest', 'top_rated', 'fastest')
      then counted.distance_meters end asc,
    counted.id
  limit p_page_size
  offset (p_page - 1) * p_page_size;
$$;

grant execute on function public.search_shops_nearby(
  double precision, double precision, integer, text, boolean, boolean, boolean,
  boolean, boolean, boolean, numeric, numeric, text, integer, integer
) to anon, authenticated, service_role;

create table if not exists public.shop_area_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  area text not null check (length(area) between 2 and 160),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null default now(),
  unique(user_id, area)
);
alter table public.shop_area_notifications enable row level security;
create index if not exists shop_area_notifications_user_idx on public.shop_area_notifications(user_id);

-- Google place text/details are never stored. Invites retain only the provider ID and source.
create table if not exists public.shop_invites (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('google', 'osm')),
  external_id text not null check (length(external_id) between 1 and 200),
  created_at timestamptz not null default now()
);
alter table public.shop_invites enable row level security;
create index if not exists shop_invites_created_at_idx on public.shop_invites(created_at desc);
create index if not exists shop_invites_external_id_idx on public.shop_invites(source, external_id);

-- Persistent cross-instance cap for server-side Places Text Search requests.
create table if not exists public.google_places_daily_quota (
  quota_date date primary key,
  request_count integer not null default 0 check (request_count >= 0)
);
alter table public.google_places_daily_quota enable row level security;

create or replace function public.consume_google_places_daily_quota(p_daily_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  reserved_count integer;
begin
  if p_daily_limit < 1 or p_daily_limit > 10000 then
    raise exception 'Daily Places quota must be between 1 and 10000.';
  end if;

  insert into public.google_places_daily_quota(quota_date, request_count)
  values ((now() at time zone 'UTC')::date, 1)
  on conflict (quota_date) do update
    set request_count = public.google_places_daily_quota.request_count + 1
    where public.google_places_daily_quota.request_count < p_daily_limit
  returning request_count into reserved_count;

  return reserved_count is not null;
end;
$$;
revoke all on function public.consume_google_places_daily_quota(integer) from public, anon, authenticated;
grant execute on function public.consume_google_places_daily_quota(integer) to service_role;
