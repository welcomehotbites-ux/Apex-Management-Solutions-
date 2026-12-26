import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  const url = Deno.env.get('SUPABASE_URL'); const anon = Deno.env.get('SUPABASE_ANON_KEY'); const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !service) return reply({ error: 'Server environment is not configured' }, 500);
  const authHeader = req.headers.get('Authorization') || '';
  const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: { user } } = await caller.auth.getUser();
  if (!user) return reply({ error: 'Unauthorized' }, 401);
  const admin = createClient(url, service);
  const { data: profile } = await admin.from('apex_profiles').select('org_id,role,active').eq('user_id', user.id).single();
  if (!profile || profile.role !== 'admin' || profile.active !== true) return reply({ error: 'Active admin account required' }, 403);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
  const username = String(body.username || '').trim(); const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').trim(); const password = String(body.password || ''); const displayName = String(body.display_name || username).trim();
  const role = 'member'; const memberId = String(body.member_id || '').trim(); const manualPhoneVerified = body.manual_phone_verified === true;
  if (!memberId || username.length < 3 || username.length > 40 || !/^[a-zA-Z0-9._-]+$/.test(username) || password.length < 8 || (!email && !phone) || (phone && !/^\+?[0-9]{8,15}$/.test(phone)) || (!email && phone && !manualPhoneVerified)) return reply({ error: 'Use a 3–40 character username (letters, numbers, dot, underscore, hyphen), password (8+), and a valid email or phone.' }, 400);
  const { data: existing } = await admin.from('apex_profiles').select('user_id').ilike('username', username).maybeSingle();
  if (existing) return reply({ error: 'This username is already in use.' }, 409);
  const { data: state } = await admin.from('apex_app_state').select('data').eq('org_id', profile.org_id).single();
  const memberExists = Array.isArray(state?.data?.members) && state.data.members.some((m: {id?: string}) => String(m.id) === memberId);
  if (!memberExists) return reply({ error: 'Select a valid member from this organization.' }, 400);
  const { data: created, error } = await admin.auth.admin.createUser({ email: email || undefined, phone: phone || undefined, password, email_confirm: !!email, phone_confirm: !!phone && manualPhoneVerified, user_metadata: { username } });
  if (error || !created.user) return reply({ error: error?.message || 'Could not create user' }, 400);
  const { error: insertError } = await admin.from('apex_profiles').insert({ user_id: created.user.id, org_id: profile.org_id, username, display_name: displayName, phone: phone || null, role, member_id: memberId });
  if (insertError) { await admin.auth.admin.deleteUser(created.user.id); return reply({ error: insertError.message }, 400); }
  return reply({ success: true, user_id: created.user.id, username });
});
