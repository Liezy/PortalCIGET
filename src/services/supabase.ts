import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const publicBucket = 'portal-public';
let client: SupabaseClient | undefined;

export class SupabaseConfigurationError extends Error {}

export function getSupabaseClient(): SupabaseClient {
  if (client) return client;
  const address = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  const url = address && URL.canParse(address) ? new URL(address) : undefined;
  const local = url && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!url || url.username || url.password || (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
      || !key?.startsWith('sb_publishable_') || key === 'sb_publishable_SUBSTITUA') {
    throw new SupabaseConfigurationError('Configure a URL e a chave publicável do Supabase.');
  }

  client = createClient(url.href, key);
  return client;
}
