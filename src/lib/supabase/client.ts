import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

function getBrowserSupabaseKeys() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getBrowserSupabaseKeys();
  return Boolean(url && anonKey && !url.includes('your-project-id'));
}

let cachedClient: SupabaseClient | null = null;

export function createClient(): SupabaseClient | null {
  const { url, anonKey } = getBrowserSupabaseKeys();
  if (!url || !anonKey || url.includes('your-project-id')) return null;
  if (!cachedClient) {
    cachedClient = createBrowserClient(url, anonKey);
  }
  return cachedClient;
}
