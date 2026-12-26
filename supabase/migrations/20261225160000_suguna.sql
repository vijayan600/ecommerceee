-- Already applied to suguna-ecommerce. For new Supabase projects only.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 phone text not null unique,
 created_at timestamptz not null default now()
);
create table public.carts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 items jsonb not null default '{}'::jsonb check (jsonb_typeof(items)='object' and octet_length(items::text)<=8192),
 updated_at timestamptz not null default now()
);
create table public.orders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id),
 items jsonb not null check (jsonb_typeof(items)='array' and jsonb_array_length(items)>0),
 amount integer not null check(amount>0),
 currency text not null default 'INR' check(currency='INR'),
 status text not null default 'pending' check(status in ('pending','paid','refunded')),
 test_mode boolean not null,
 razorpay_order_id text not null unique,
 razorpay_payment_id text unique,
 created_at timestamptz not null default now(),
 paid_at timestamptz,
 check(status='pending' or (razorpay_payment_id is not null and paid_at is not null))
);
create index orders_customer_time on public.orders(user_id,created_at desc);
alter table public.profiles enable row level security;
alter table public.carts enable row level security;
alter table public.orders enable row level security;
revoke all on public.profiles,public.carts,public.orders from anon,authenticated,public;
grant select on public.profiles,public.orders to authenticated;
grant select,insert,update on public.carts to authenticated;
grant select,insert,update on public.orders to service_role;
create policy own_profile on public.profiles for select to authenticated using ((select auth.uid())=id);
create policy own_orders on public.orders for select to authenticated using ((select auth.uid())=user_id);
create policy own_cart on public.carts for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create function public.suguna_verified_phone() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.phone_confirmed_at is not null and nullif(new.phone,'') is not null then
 insert into public.profiles(id,phone) values(new.id,new.phone) on conflict(id) do update set phone=excluded.phone;
 end if;
 return new;
end; $$;
revoke all on function public.suguna_verified_phone() from public,anon,authenticated;
create trigger suguna_verified after insert or update of phone,phone_confirmed_at on auth.users for each row execute function public.suguna_verified_phone();
insert into public.profiles(id,phone) select id,phone from auth.users where phone_confirmed_at is not null and nullif(phone,'') is not null on conflict(id) do nothing;
commit;
