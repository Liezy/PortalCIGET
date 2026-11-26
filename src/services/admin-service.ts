import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Page } from '../types/page';

export class AdminSessionExpired extends Error {}

export async function getAuthorizedAdmin(client: SupabaseClient): Promise<User | null> {
  const { data, error } = await client.auth.getUser();
  if (error) {
    if ([401, 403].includes(error.status ?? 0) || error.name === 'AuthSessionMissingError'
      || error.code === 'session_not_found') throw new AdminSessionExpired();
    throw error;
  }
  if (!data.user) throw new AdminSessionExpired();
  const { data: profile, error: profileError } = await client.from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .abortSignal(AbortSignal.timeout(10000))
    .maybeSingle();
  if (profileError) {
    if (profileError.code === 'PGRST301' || profileError.code === 'PGRST303') throw new AdminSessionExpired();
    throw profileError;
  }
  return profile?.role === 'admin' ? data.user : null;
}

interface RecentPage {
  title: string;
  slug: string;
  layout: Page['layout'];
  status: Page['status'];
  updated_at: string;
}

export async function loadDashboard(client: SupabaseClient, signal: AbortSignal) {
  const countPages = () => client.from('pages').select('id', { count: 'exact', head: true });
  const [all, published, drafts, resources, recent] = await Promise.all([
    countPages().abortSignal(signal),
    countPages().eq('status', 'published').abortSignal(signal),
    countPages().eq('status', 'draft').abortSignal(signal),
    client.from('page_items').select('id', { count: 'exact', head: true }).abortSignal(signal),
    client.from('pages')
      .select('title,slug,layout,status,updated_at')
      .order('updated_at', { ascending: false }).order('id').limit(6)
      .abortSignal(signal).overrideTypes<RecentPage[], { merge: false }>(),
  ]);
  for (const result of [all, published, drafts, resources, recent]) {
    if (result.status === 401 || ['PGRST301', 'PGRST303'].includes(result.error?.code ?? '')) throw new AdminSessionExpired();
    if (result.error) throw result.error;
  }
  if ([all.count, published.count, drafts.count, resources.count].some((count) => count === null) || !recent.data) {
    throw new Error('O Supabase não devolveu todos os indicadores.');
  }
  return {
    stats: [
      { label: 'Páginas dinâmicas', value: all.count! },
      { label: 'Páginas publicadas', value: published.count! },
      { label: 'Páginas em rascunho', value: drafts.count! },
      { label: 'Recursos cadastrados', value: resources.count! },
    ],
    recent: recent.data,
  };
}
