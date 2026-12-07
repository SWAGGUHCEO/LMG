import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { createClient as createRawClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

function getServerSupabaseKeys() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  return { url, anonKey, serviceKey };
}

export function isServerSupabaseConfigured(): boolean {
  const { url, anonKey } = getServerSupabaseKeys();
  return Boolean(url && anonKey && !url.includes('your-project-id'));
}

export async function createServerSupabase(): Promise<SupabaseClient | null> {
  const { url, anonKey } = getServerSupabaseKeys();
  if (!url || !anonKey || url.includes('your-project-id')) return null;

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Ignored when called from a Server Component
        }
      },
    },
  });
}

/**
 * Service-role client for trusted server routes (Stripe webhooks, atomic ticket issuance, admin reads).
 */
export function createAdminSupabase(): SupabaseClient | null {
  const { url, serviceKey } = getServerSupabaseKeys();
  if (!url || !serviceKey || url.includes('your-project-id')) return null;

  return createRawClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
