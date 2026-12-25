
-- APEX MANAGEMENT SOLUTIONS: initial cloud schema
-- Run once in Supabase SQL Editor. Never put the service_role key in the browser.

create extension if not exists pgcrypto;

create table if not exists public.apex_organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'APEX MANAGEMENT SOLUTIONS',
  created_at timestamptz not null default now()
);

create table if not exists public.apex_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid references public.apex_organizations(id) on delete cascade,
  username text unique,
  display_name text,
  phone text,
  role text not null default 'staff' check (role in ('admin','staff','viewer')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists apex_profiles_username_lower_idx
on public.apex_profiles (lower(username))
where username is not null;

create table if not exists public.apex_app_state (
  org_id uuid primary key references public.apex_organizations(id) on delete cascade,
  data jsonb not null default '{"members":[],"payments":[],"amounts":[],"committees":[]}'::jsonb,
  undo_data jsonb,
  reset_pending boolean not null default false,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

create or replace function public.apex_is_admin()
returns boolean language sql stable security definer set search_path = public
as $$
select exists(
  select 1 from public.apex_profiles
  where user_id=auth.uid() and role='admin' and active=true
)
$$;

create or replace function public.apex_my_org()
returns uuid language sql stable security definer set search_path = public
as $$
select org_id from public.apex_profiles
where user_id = auth.uid() and active = true
$$;

create or replace function public.apex_resolve_username(p_username text)
returns text language sql stable security definer set search_path = public
as $$
select coalesce(u.email,u.phone)
from public.apex_profiles p
join auth.users u on u.id=p.user_id
where lower(p.username)=lower(trim(p_username)) and p.active=true
limit 1
$$;

revoke all on function public.apex_resolve_username(text) from public;
grant execute on function public.apex_resolve_username(text) to anon, authenticated;

create or replace function public.apex_claim_first_admin(
  p_org_name text, p_username text, p_display_name text
)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_org uuid;
begin
  if auth.uid() is null then raise exception 'Login required'; end if;
  if exists(select 1 from public.apex_profiles where role='admin') then
    raise exception 'An administrator already exists';
  end if;
  if p_username is null or length(trim(p_username)) < 3 then
    raise exception 'Username must be at least 3 characters';
  end if;
  insert into public.apex_organizations(name)
  values(coalesce(nullif(trim(p_org_name),''),'APEX MANAGEMENT SOLUTIONS'))
  returning id into v_org;
  insert into public.apex_profiles(user_id,org_id,username,display_name,role)
  values(auth.uid(),v_org,trim(p_username),nullif(trim(p_display_name),''),'admin');
  insert into public.apex_app_state(org_id) values(v_org);
  return v_org;
end
$$;

revoke all on function public.apex_claim_first_admin(text,text,text) from public;
grant execute on function public.apex_claim_first_admin(text,text,text) to authenticated;

alter table public.apex_app_state add column if not exists undo_data jsonb;
alter table public.apex_app_state add column if not exists reset_pending boolean not null default false;

create or replace function public.apex_reset_app_data()
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.apex_is_admin() then raise exception 'Admin only'; end if;
  update public.apex_app_state
  set undo_data=data,
      data=jsonb_set(data,'{payments}','[]'::jsonb,true),
      reset_pending=true,
      updated_by=auth.uid(),
      updated_at=now()
  where org_id=public.apex_my_org() and reset_pending=false;
  if not found then raise exception 'Reset already pending or app state missing'; end if;
end
$$;

revoke all on function public.apex_reset_app_data() from public;
grant execute on function public.apex_reset_app_data() to authenticated;

create or replace function public.apex_undo_reset()
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.apex_is_admin() then raise exception 'Admin only'; end if;
  update public.apex_app_state
  set data=undo_data, undo_data=null, reset_pending=false,
      updated_by=auth.uid(), updated_at=now()
  where org_id=public.apex_my_org()
    and reset_pending=true and undo_data is not null;
  if not found then raise exception 'No pending reset to undo'; end if;
end
$$;

revoke all on function public.apex_undo_reset() from public;
grant execute on function public.apex_undo_reset() to authenticated;

create or replace function public.apex_finalize_reset()
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.apex_is_admin() then raise exception 'Admin only'; end if;
  update public.apex_app_state
  set undo_data=null, reset_pending=false,
      updated_by=auth.uid(), updated_at=now()
  where org_id=public.apex_my_org() and reset_pending=true;
  if not found then raise exception 'No pending reset to finalize'; end if;
end
$$;

revoke all on function public.apex_finalize_reset() from public;
grant execute on function public.apex_finalize_reset() to authenticated;

create or replace function public.apex_admin_set_user_active(
  p_user_id uuid, p_active boolean
)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.apex_is_admin() then raise exception 'Admin only'; end if;
  update public.apex_profiles set active=p_active
  where user_id=p_user_id and org_id=public.apex_my_org();
end
$$;

revoke all on function public.apex_admin_set_user_active(uuid,boolean) from public;
grant execute on function public.apex_admin_set_user_active(uuid,boolean) to authenticated;

create or replace function public.apex_admin_set_username(
  p_user_id uuid, p_username text
)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.apex_is_admin() then raise exception 'Admin only'; end if;
  if length(trim(p_username)) < 3 then
    raise exception 'Username must be at least 3 characters';
  end if;
  update public.apex_profiles set username=trim(p_username)
  where user_id=p_user_id and org_id=public.apex_my_org();
end
$$;

revoke all on function public.apex_admin_set_username(uuid,text) from public;
grant execute on function public.apex_admin_set_username(uuid,text) to authenticated;

create or replace function public.apex_get_my_username()
returns text language sql stable security definer set search_path = public
as $$
select username from public.apex_profiles
where user_id=auth.uid() and active=true
$$;

revoke all on function public.apex_get_my_username() from public;
grant execute on function public.apex_get_my_username() to authenticated;

alter table public.apex_organizations enable row level security;
alter table public.apex_profiles enable row level security;
alter table public.apex_app_state enable row level security;

drop policy if exists "members read own org" on public.apex_profiles;
create policy "members read own org" on public.apex_profiles
for select to authenticated
using (org_id = public.apex_my_org());

drop policy if exists "admin manage profiles" on public.apex_profiles;
create policy "admin manage profiles" on public.apex_profiles
for all to authenticated
using (org_id=public.apex_my_org() and public.apex_is_admin())
with check (org_id=public.apex_my_org() and public.apex_is_admin());

drop policy if exists "org members read org" on public.apex_organizations;
create policy "org members read org" on public.apex_organizations
for select to authenticated
using (id=public.apex_my_org());

drop policy if exists "org members read app state" on public.apex_app_state;
create policy "org members read app state" on public.apex_app_state
for select to authenticated
using (org_id=public.apex_my_org());

drop policy if exists "admins and staff write app state" on public.apex_app_state;
create policy "admins and staff write app state" on public.apex_app_state
for insert to authenticated
with check (
  org_id=public.apex_my_org()
  and exists(
    select 1 from public.apex_profiles me
    where me.user_id=auth.uid()
      and me.role in ('admin','staff') and me.active=true
  )
);

drop policy if exists "admins and staff update app state" on public.apex_app_state;
create policy "admins and staff update app state" on public.apex_app_state
for update to authenticated
using (
  org_id=public.apex_my_org()
  and exists(
    select 1 from public.apex_profiles me
    where me.user_id=auth.uid()
      and me.role in ('admin','staff') and me.active=true
  )
)
with check (
  org_id=public.apex_my_org()
  and exists(
    select 1 from public.apex_profiles me
    where me.user_id=auth.uid()
      and me.role in ('admin','staff') and me.active=true
  )
);

grant select on public.apex_profiles, public.apex_organizations to authenticated;
grant update(username) on public.apex_profiles to authenticated;

drop policy if exists "users update own username" on public.apex_profiles;
create policy "users update own username" on public.apex_profiles
for update to authenticated
using (user_id=auth.uid() and org_id=public.apex_my_org())
with check (user_id=auth.uid() and org_id=public.apex_my_org());

grant select, insert, update on public.apex_app_state to authenticated;
grant usage on schema public to anon, authenticated;

-- Enable Realtime changes for the shared app state, if not already enabled.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime'
      and schemaname='public'
      and tablename='apex_app_state'
  ) then
    execute 'alter publication supabase_realtime add table public.apex_app_state';
  end if;
end
$$;

