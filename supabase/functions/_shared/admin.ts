import { createClient, SupabaseClient, User } from 'https://esm.sh/@supabase/supabase-js@2'
import { jsonResponse } from './razorpay.ts'

export interface AdminContext {
  user: User
  adminClient: SupabaseClient
}

export async function requireAdmin(
  req: Request
): Promise<{ ok: true; ctx: AdminContext } | { ok: false; response: Response }> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Server Supabase configuration missing.' }, 500),
    }
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  if (!authHeader) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Authentication required.' }, 401),
    }
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser()

  if (authError || !user) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Authentication required.' }, 401),
    }
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey)

  // CHECK: confirm whether `admin_users` also has an `is_active` column to filter on
  const { data: adminRow, error: adminErr } = await adminClient
    .from('admin_users')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (adminErr) {
    return {
      ok: false,
      response: jsonResponse({ error: adminErr.message }, 500),
    }
  }

  if (!adminRow?.user_id) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Admin access required.' }, 403),
    }
  }

  return { ok: true, ctx: { user, adminClient } }
}
