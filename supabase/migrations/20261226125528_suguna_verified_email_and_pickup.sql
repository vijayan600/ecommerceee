alter table public.profiles alter column phone drop not null;
alter table public.profiles add column email text;
alter table public.orders add column pickup_phone text check (pickup_phone ~ '^[+]91[6-9][0-9]{9}$');
create or replace function public.suguna_verified_phone() returns trigger language plpgsql security definer set search_path='' as $$
declare
  verified_email text := case when new.email_confirmed_at is not null then nullif(new.email,'') end;
  verified_phone text := case when new.phone_confirmed_at is not null then nullif(new.phone,'') end;
begin
  if verified_email is not null or verified_phone is not null then
    insert into public.profiles(id,email,phone) values(new.id,verified_email,verified_phone)
    on conflict(id) do update set email=excluded.email,phone=excluded.phone;
  else
    update public.profiles set phone=null,email=null where id=new.id;
  end if;
  return new;
end;$$;
revoke all on function public.suguna_verified_phone() from public,anon,authenticated;
create or replace trigger suguna_verified after insert or update of email,email_confirmed_at,phone,phone_confirmed_at on auth.users
for each row execute function public.suguna_verified_phone();
insert into public.profiles(id,email)
select id,email from auth.users where email_confirmed_at is not null and nullif(email,'') is not null
on conflict(id) do update set email=excluded.email;
comment on column public.orders.pickup_phone is 'Customer supplied store pickup contact. Never used for authentication.';
