import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

const getKey = (pluralEnvName: string, legacyEnvName: string): string | undefined => {
  // Prefer the legacy JWT service-role key when it is available. It is
  // explicitly recognized by PostgREST as the service_role JWT.
  const legacy = Deno.env.get(legacyEnvName);
  if (legacy) return legacy;

  const raw = Deno.env.get(pluralEnvName);
  if (!raw) return undefined;

  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'string') return parsed;
    return parsed?.default as string | undefined;
  } catch {
    return raw;
  }
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const publishableKey = getKey('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
  const secretKey = getKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');

  if (!url || !publishableKey || !secretKey) {
    console.error('Required Supabase URL or API key is unavailable.');
    return reply({ error: 'Server environment is not configured.' }, 500);
  }

  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return reply({ error: 'Unauthorized' }, 401);

  const clientOptions = {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  };

  const caller = createClient(url, publishableKey, {
    ...clientOptions,
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return reply({ error: 'Unauthorized' }, 401);

  // This client must use the server-only service-role/secret key.
  // Never send this key to the browser or return it in a response.
  const admin = createClient(url, secretKey, clientOptions);

  const { data: profile, error: profileError } = await admin
    .from('apex_profiles')
    .select('org_id,role,active')
    .eq('user_id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('Admin profile lookup failed:', {
      message: profileError.message,
      code: profileError.code,
      details: profileError.details,
      hint: profileError.hint,
    });
    return reply({ error: 'Could not verify admin profile.' }, 500);
  }

  if (!profile || profile.role !== 'admin' || profile.active !== true || !profile.org_id) {
    return reply({ error: 'Active admin account required' }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply({ error: 'Invalid JSON' }, 400);
  }

  const username = String(body.username || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').trim();
  const password = String(body.password || '');
  const displayName = String(body.display_name || username).trim();
  const role = 'member';
  const memberId = String(body.member_id || '').trim();
  const manualPhoneVerified = body.manual_phone_verified === true;

  if (
    !memberId ||
    username.length < 3 ||
    username.length > 40 ||
    !/^[a-zA-Z0-9._-]+$/.test(username) ||
    password.length < 8 ||
    (!email && !phone) ||
    (phone && !/^\+?[0-9]{8,15}$/.test(phone)) ||
    (!email && phone && !manualPhoneVerified)
  ) {
    return reply({
      error: 'Use a 3–40 character username (letters, numbers, dot, underscore, hyphen), password (8+), and a valid email or phone.',
    }, 400);
  }

  const { data: existing, error: existingError } = await admin
    .from('apex_profiles')
    .select('user_id')
    .ilike('username', username)
    .maybeSingle();

  if (existingError) {
    console.error('Username lookup failed:', existingError.message);
    return reply({ error: 'Could not validate username.' }, 500);
  }
  if (existing) return reply({ error: 'This username is already in use.' }, 409);

  const { data: state, error: stateError } = await admin
    .from('apex_app_state')
    .select('data')
    .eq('org_id', profile.org_id)
    .maybeSingle();

  if (stateError) {
    console.error('Organization state lookup failed:', stateError.message);
    return reply({ error: 'Could not verify organization member.' }, 500);
  }

  const memberExists =
    Array.isArray(state?.data?.members) &&
    state.data.members.some((member: { id?: string }) => String(member.id) === memberId);

  if (!memberExists) {
    return reply({ error: 'Select a valid member from this organization.' }, 400);
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: email || undefined,
    phone: phone || undefined,
    password,
    email_confirm: !!email,
    phone_confirm: !!phone && manualPhoneVerified,
    user_metadata: { username },
  });

  if (createError || !created.user) {
    return reply({ error: createError?.message || 'Could not create user' }, 400);
  }

  const { error: insertError } = await admin.from('apex_profiles').insert({
    user_id: created.user.id,
    org_id: profile.org_id,
    username,
    display_name: displayName,
    phone: phone || null,
    role,
    member_id: memberId,
  });

  if (insertError) {
    console.error('Profile insert failed:', insertError.message);
    const { error: rollbackError } = await admin.auth.admin.deleteUser(created.user.id);
    if (rollbackError) console.error('User rollback failed:', rollbackError.message);
    return reply({ error: insertError.message }, 400);
  }

  return reply({ success: true, user_id: created.user.id, username });
});
