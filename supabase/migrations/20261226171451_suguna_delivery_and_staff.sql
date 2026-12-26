alter table public.orders add column delivery jsonb,
 add column fulfillment text not null default 'new' check(fulfillment in ('new','approved','dispatched','delivered')),
 add column courier_fee integer check(courier_fee between 0 and 10000000),
 add column alert_state text not null default 'pending' check(alert_state in ('pending','sending','sent','failed')),
 add column alert_attempt timestamptz;
create index suguna_order_time on public.orders(created_at desc);
create table public.suguna_staff_sessions(
 token_hash text primary key, expires_at timestamptz not null);
alter table public.suguna_staff_sessions enable row level security;
revoke all on public.suguna_staff_sessions from public,anon,authenticated;
grant select,delete,insert on public.suguna_staff_sessions to service_role;
create table suguna_private.staff (
 singleton boolean primary key default true check(singleton), pass_hash text not null,
 started timestamptz default now(), tries integer default 0);
alter table suguna_private.staff enable row level security;
revoke all on suguna_private.staff from public,anon,authenticated;
create function public.suguna_staff_check(candidate text) returns boolean
language plpgsql security definer set search_path='' as $$
declare h text; n int;
begin
 update suguna_private.staff set tries=case when started<now()-interval '5 min' then 1 else tries+1 end,
 started=case when started<now()-interval '5 min' then now() else started end where singleton returning pass_hash,tries into h,n;
 if n>12 or h is null or octet_length(candidate)>72 then return false; end if;
 return coalesce(extensions.crypt(candidate,h)=h,false);
end $$;
revoke all on function public.suguna_staff_check(text) from public,anon,authenticated;
grant execute on function public.suguna_staff_check(text) to service_role;
