import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  const url = Deno.env.get('SUPABASE_URL'); const anon = Deno.env.get('SUPABASE_ANON_KEY'); const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !service) return reply({ error: 'Server environment is not configured' }, 500);
  let body: Record<string, unknown>; try { body = await req.json(); } catch { return reply({ error: 'Invalid request' }, 400); }
  const identifier = String(body.identifier || body.username || '').trim();
  const password = String(body.password || '');
  if (identifier.length < 3 || identifier.length > 254 || !password) return reply({ error: 'Invalid username or password' }, 400);
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  let credentials: { email: string; password: string } | { phone: string; password: string } | null = null;
  if (identifier.includes('@')) {
    credentials = { email: identifier.toLowerCase(), password };
  } else {
    const normalizedPhone = identifier.replace(/[\s()-]/g, '');
    const isPhone = /^\+?[0-9]{8,15}$/.test(normalizedPhone);
    const admin = createClient(url, service);
    let query = admin.from('apex_profiles').select('user_id,active,phone').eq('active', true);
    query = isPhone ? query.eq('phone', normalizedPhone) : query.ilike('username', identifier);
    const { data: profile, error: profileError } = await query.maybeSingle();
    if (profileError || !profile?.active) return reply({ error: 'Invalid username or password' }, 401);
    const { data: userData, error: userError } = await admin.auth.admin.getUserById(profile.user_id);
    if (userError || !userData?.user) return reply({ error: 'Invalid username or password' }, 401);
    const email = userData.user.email;
    const phone = userData.user.phone || profile.phone;
    if (email) credentials = { email, password };
    else if (phone) credentials = { phone, password };
  }
  if (!credentials) return reply({ error: 'Invalid username or password' }, 401);
  const { data, error } = await auth.auth.signInWithPassword(credentials);
  if (error || !data.session) return reply({ error: 'Invalid username or password' }, 401);
  return reply({ session: data.session, user: data.user });
});
