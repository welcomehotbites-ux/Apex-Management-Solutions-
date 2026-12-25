-- APEX member privacy hardening. Apply after the original schema.
alter table public.apex_profiles add column if not exists member_id text;
alter table public.apex_profiles drop constraint if exists apex_profiles_role_check;
alter table public.apex_profiles add constraint apex_profiles_role_check check (role in ('admin','staff','viewer','member'));

-- Profiles: users see only themselves; admins see profiles in their organization.
drop policy if exists "members read own org" on public.apex_profiles;
drop policy if exists "admin manage profiles" on public.apex_profiles;
drop policy if exists "users update own username" on public.apex_profiles;
create policy "read own profile or admin org profiles" on public.apex_profiles for select to authenticated
using (user_id = auth.uid() or (org_id = public.apex_my_org() and public.apex_is_admin()));
create policy "admin manage profiles" on public.apex_profiles for all to authenticated
using (org_id = public.apex_my_org() and public.apex_is_admin())
with check (org_id = public.apex_my_org() and public.apex_is_admin());
-- Restrict ordinary users to changing only their own username column.
revoke update on table public.apex_profiles from authenticated;
grant update (username) on table public.apex_profiles to authenticated;
create policy "users update own username" on public.apex_profiles for update to authenticated
using (user_id = auth.uid() and org_id = public.apex_my_org())
with check (user_id = auth.uid() and org_id = public.apex_my_org());

-- The shared JSON document is administrator-only. Staff/member clients cannot fetch it.
drop policy if exists "org members read app state" on public.apex_app_state;
drop policy if exists "admins and staff write app state" on public.apex_app_state;
drop policy if exists "admins and staff update app state" on public.apex_app_state;
create policy "admins read app state" on public.apex_app_state for select to authenticated
using (org_id = public.apex_my_org() and public.apex_is_admin());
create policy "admins insert app state" on public.apex_app_state for insert to authenticated
with check (org_id = public.apex_my_org() and public.apex_is_admin());
create policy "admins update app state" on public.apex_app_state for update to authenticated
using (org_id = public.apex_my_org() and public.apex_is_admin())
with check (org_id = public.apex_my_org() and public.apex_is_admin());

create or replace function public.apex_get_my_member_data()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare v_profile public.apex_profiles%rowtype; v_state jsonb; v_member jsonb;
begin
  select * into v_profile from public.apex_profiles where user_id=auth.uid() and active=true;
  if not found then raise exception 'Active profile required'; end if;
  if v_profile.role='admin' then raise exception 'Admin accounts use the admin dashboard'; end if;
  if v_profile.member_id is null or length(trim(v_profile.member_id))=0 then raise exception 'Admin has not linked this login to a member record yet'; end if;
  select data into v_state from public.apex_app_state where org_id=v_profile.org_id;
  if v_state is null then return jsonb_build_object('members','[]'::jsonb,'payments','[]'::jsonb,'amounts','[]'::jsonb,'committees','[]'::jsonb); end if;
  select m into v_member from jsonb_array_elements(coalesce(v_state->'members','[]'::jsonb)) m where m->>'id'=v_profile.member_id limit 1;
  if v_member is null then raise exception 'Linked member record was not found'; end if;
  return jsonb_build_object(
    'members', jsonb_build_array(v_member),
    'payments', coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(v_state->'payments','[]'::jsonb)) x where x->>'memberId'=v_profile.member_id),'[]'::jsonb),
    'amounts','[]'::jsonb,
    'committees','[]'::jsonb
  );
end $$;
revoke all on function public.apex_get_my_member_data() from public;
grant execute on function public.apex_get_my_member_data() to authenticated;

-- Do not expose account email/phone through public username lookup.
revoke all on function public.apex_resolve_username(text) from public;
revoke all on function public.apex_resolve_username(text) from anon, authenticated;
