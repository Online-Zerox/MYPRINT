create extension if not exists pgcrypto;

create type public.user_role as enum ('customer', 'shop_owner', 'admin');
create type public.shop_review_status as enum ('pending', 'approved', 'rejected');
create type public.order_status as enum ('pending_payment', 'received', 'printing', 'ready', 'collected', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  address text not null,
  college_name text,
  city text not null,
  latitude double precision,
  longitude double precision,
  phone text not null,
  opening_hours jsonb not null default '{}'::jsonb,
  status public.shop_review_status not null default 'pending',
  accepting_orders boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shop_prices (
  shop_id uuid primary key references public.shops(id) on delete cascade,
  bw_per_page numeric(10,2) not null check (bw_per_page >= 0),
  color_per_page numeric(10,2) not null check (color_per_page >= 0),
  a3_multiplier numeric(5,2) not null default 2 check (a3_multiplier >= 1),
  double_sided_discount numeric(5,4) not null default 0.1 check (double_sided_discount between 0 and 1),
  binding_price numeric(10,2) not null default 0 check (binding_price >= 0),
  lamination_price numeric(10,2) not null default 0 check (lamination_price >= 0),
  updated_at timestamptz not null default now()
);

create table public.platform_config (
  singleton boolean primary key default true check (singleton),
  fee_type text not null default 'percentage' check (fee_type in ('flat', 'percentage')),
  fee_value numeric(10,4) not null default 3 check (fee_value >= 0),
  updated_at timestamptz not null default now()
);
insert into public.platform_config(singleton) values (true);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  shop_id uuid not null references public.shops(id),
  status public.order_status not null default 'pending_payment',
  print_options jsonb not null,
  price_breakdown jsonb not null,
  total_amount numeric(10,2) not null check (total_amount >= 0),
  pickup_code_hash text not null,
  files_purged_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  storage_path text not null unique,
  original_name text not null,
  content_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  page_count integer not null check (page_count > 0),
  uploaded boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_id uuid not null references public.profiles(id),
  provider text not null default 'razorpay',
  provider_order_id text unique,
  provider_payment_id text unique,
  amount numeric(10,2) not null check (amount >= 0),
  status text not null default 'created' check (status in ('created', 'paid', 'failed', 'refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id),
  amount numeric(10,2) not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending', 'processing', 'paid', 'failed')),
  period_start date not null,
  period_end date not null,
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id),
  customer_id uuid not null references public.profiles(id),
  shop_id uuid not null references public.shops(id),
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  customer_id uuid not null references public.profiles(id),
  category text not null check (category in ('print_quality', 'late_order', 'payment', 'shop_behavior', 'other')),
  description text not null check (length(description) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shops_status_city_idx on public.shops(status, city);
create index shops_owner_id_idx on public.shops(owner_id);
create unique index shops_one_per_owner_idx on public.shops(owner_id);
create index orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index orders_shop_status_idx on public.orders(shop_id, status, created_at desc);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index complaints_status_created_idx on public.complaints(status, created_at desc);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.phone
  ) on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.shop_prices enable row level security;
alter table public.platform_config enable row level security;
alter table public.orders enable row level security;
alter table public.order_files enable row level security;
alter table public.payments enable row level security;
alter table public.payouts enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.complaints enable row level security;

create policy "Profiles are visible to their owner and admins" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "Users update only their profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid() and role = 'customer');
create policy "Approved shops are public" on public.shops
  for select using (status = 'approved' or owner_id = auth.uid() or public.is_admin());
create policy "Shop owners read their prices" on public.shop_prices
  for select using (
    exists (select 1 from public.shops s where s.id = shop_id and (s.owner_id = auth.uid() or s.status = 'approved'))
    or public.is_admin()
  );
create policy "Platform config is readable" on public.platform_config
  for select using (true);
create policy "Customers and relevant shop owners read orders" on public.orders
  for select using (
    customer_id = auth.uid()
    or exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid())
    or public.is_admin()
  );
create policy "Customers and relevant shop owners read order files" on public.order_files
  for select using (
    exists (
      select 1 from public.orders o
      join public.shops s on s.id = o.shop_id
      where o.id = order_id and (o.customer_id = auth.uid() or s.owner_id = auth.uid() or public.is_admin())
    )
    and uploaded
  );
create policy "Customers and admins read payments" on public.payments
  for select using (customer_id = auth.uid() or public.is_admin());
create policy "Shop owners and admins read payouts" on public.payouts
  for select using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()) or public.is_admin());
create policy "Customers and relevant shop owners read reviews" on public.reviews
  for select using (
    customer_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid())
  );
create policy "Customers create their own reviews" on public.reviews
  for insert with check (
    customer_id = auth.uid()
    and exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid() and o.status = 'collected')
  );
create policy "Users manage their notifications" on public.notifications
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Customers and admins read complaints" on public.complaints
  for select using (customer_id = auth.uid() or public.is_admin());
create policy "Customers create complaints for their orders" on public.complaints
  for insert with check (
    customer_id = auth.uid()
    and exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid())
  );

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values (
  'print-files',
  'print-files',
  false,
  20971520,
  array['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Customers and owning shops read order documents" on storage.objects
  for select using (
    bucket_id = 'print-files'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
      or exists (
        select 1 from public.order_files f
        join public.orders o on o.id = f.order_id
        join public.shops s on s.id = o.shop_id
        where f.storage_path = storage.objects.name and s.owner_id = auth.uid()
      )
    )
  );
