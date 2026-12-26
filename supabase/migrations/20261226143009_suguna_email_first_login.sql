-- Return only the next sign-in step. Do not expose the Auth user table.
create schema if not exists suguna_private;
revoke all on schema suguna_private from public;
grant usage on schema suguna_private to anon, authenticated;
create table suguna_private.login_limits (
  source text primary key,
  window_start timestamptz not null,
  attempts integer not null
);
alter table suguna_private.login_limits enable row level security;
revoke all on suguna_private.login_limits from public, anon, authenticated;

create function suguna_private.signin_step(address text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  normalized text := lower(btrim(address));
  headers jsonb := coalesce(nullif(current_setting('request.headers',true),''),'{}')::jsonb;
  origin text := coalesce(nullif(headers->>'cf-connecting-ip',''),nullif(btrim(split_part(headers->>'x-forwarded-for',',',1)),''),'local');
  started timestamptz := statement_timestamp();
  hits integer;
begin
  if normalized is null or length(normalized)>254 or normalized !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then
    return 'invalid';
  end if;
  delete from suguna_private.login_limits where window_start < started - interval '1 hour';
  insert into suguna_private.login_limits as lim(source,window_start,attempts)
    values(left(origin,64),started,1)
  on conflict(source) do update set
    attempts=case when lim.window_start <= started-interval '1 minute' then 1 else least(lim.attempts+1,13) end,
    window_start=case when lim.window_start <= started-interval '1 minute' then started else lim.window_start end
  returning attempts into hits;
  if hits>12 then return 'limited'; end if;
  if exists (select 1 from auth.users u where lower(u.email)=normalized and u.email_confirmed_at is not null
     and u.deleted_at is null and coalesce(u.encrypted_password,'') <> '') then
    return 'password';
  end if;
  return 'verify';
end;
$$;
revoke all on function suguna_private.signin_step(text) from public;
grant execute on function suguna_private.signin_step(text) to anon, authenticated;

create function public.suguna_signin_step(address text)
returns text language sql volatile security invoker set search_path = ''
as $$select suguna_private.signin_step(address)$$;
revoke all on function public.suguna_signin_step(text) from public;
grant execute on function public.suguna_signin_step(text) to anon, authenticated;
