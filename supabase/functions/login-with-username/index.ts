import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  const url = Deno.env.get('SUPABASE_URL'); const anon = Deno.env.get('SUPABASE_ANON_KEY'); const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !service) return reply({ error: 'Server environment is not configured' }, 500);
  let body: Record<string, unknown>; try { body = await req.json(); } catch { return reply({ error: 'Invalid request' }, 400); }
  const username = String(body.username || '').trim(); const password = String(body.password || '');
  if (username.length < 3 || password.length < 1) return reply({ error: 'Invalid username or password' }, 400);
  const admin = createClient(url, service);
  const { data: profile } = await admin.from('apex_profiles').select('user_id,active').ilike('username', username).maybeSingle();
  if (!profile?.active) return reply({ error: 'Invalid username or password' }, 401);
  const { data: userData, error: userError } = await admin.auth.admin.getUserById(profile.user_id);
  const email = userData?.user?.email; const phone = userData?.user?.phone;
  if (userError || (!email && !phone)) return reply({ error: 'Invalid username or password' }, 401);
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const credentials = email ? { email, password } : { phone: phone!, password };
  const { data, error } = await auth.auth.signInWithPassword(credentials);
  if (error || !data.session) return reply({ error: 'Invalid username or password' }, 401);
  return reply({ session: data.session, user: data.user });
});
