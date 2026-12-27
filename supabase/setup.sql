-- AI Mastery Hub: run once in the Supabase SQL Editor. Safe to run again.

create sequence if not exists public.sync_rev;

create table if not exists public.sync_items (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  key        text        not null check (length(key) between 1 and 300),
  value      jsonb       check (octet_length(value::text) < 2000000),
  deleted    boolean     not null default false,
  rev        bigint      not null default nextval('public.sync_rev'),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
create index if not exists sync_items_rev on public.sync_items (user_id, rev);

-- Each account can reach only its own rows, and signed-out visitors reach nothing.
alter table public.sync_items enable row level security;
drop policy if exists "own rows" on public.sync_items;
create policy "own rows" on public.sync_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.sync_items from anon, authenticated;
grant select, insert, update on public.sync_items to authenticated;
revoke all on sequence public.sync_rev from anon, authenticated;
grant usage on sequence public.sync_rev to authenticated;

-- Writes a batch. A row changed by another device since base_rev is left alone and returned with ok = false.
create or replace function public.sync_push(items jsonb)
returns table (key text, rev bigint, ok boolean)
language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := auth.uid();
  it jsonb;
  cur bigint;
  new_rev bigint;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if jsonb_array_length(items) > 200 then raise exception 'too many items'; end if;
  -- One batch at a time, so revisions become visible in order.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  for it in select * from jsonb_array_elements(items) loop
    select s.rev into cur from public.sync_items s where s.user_id = uid and s.key = it->>'key';
    if coalesce(cur, 0) <> (it->>'base_rev')::bigint then
      return query select it->>'key', coalesce(cur, 0), false;
      continue;
    end if;
    new_rev := nextval('public.sync_rev');
    insert into public.sync_items as s (user_id, key, value, deleted, rev, updated_at)
      values (uid, it->>'key', it->'value', (it->>'deleted')::boolean, new_rev, now())
      on conflict (user_id, key) do update
        set value = excluded.value, deleted = excluded.deleted, rev = excluded.rev, updated_at = excluded.updated_at;
    return query select it->>'key', new_rev, true;
  end loop;
end $$;
revoke all on function public.sync_push(jsonb) from public, anon;
grant execute on function public.sync_push(jsonb) to authenticated;

-- One owner: once an account exists, no one can create another, whatever the dashboard sign-up setting is.
create or replace function public.only_one_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users) then raise exception 'This site is private.'; end if;
  return new;
end $$;
revoke all on function public.only_one_user() from public, anon, authenticated;
drop trigger if exists only_one_user on auth.users;
create trigger only_one_user before insert on auth.users for each row execute function public.only_one_user();
