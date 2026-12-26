-- Public read-only access to the organization branding only.
-- Does not expose members, payments, or the full app state.
create or replace function public.apex_get_public_brand()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(data->'brand', '{}'::jsonb)
  from public.apex_app_state
  order by updated_at desc
  limit 1;
$$;

revoke all on function public.apex_get_public_brand() from public;
grant execute on function public.apex_get_public_brand() to anon, authenticated;
