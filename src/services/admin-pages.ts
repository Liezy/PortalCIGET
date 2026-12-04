import type { SupabaseClient } from '@supabase/supabase-js';
import type { ContentImage } from '../types/catalog';
import type { Page } from '../types/page';
import { AdminSessionExpired } from './admin-service';

export interface PageSettings {
  slug: string;
  title: string;
  description: string;
  layout: Page['layout'];
  status: Page['status'];
  show_in_navbar: boolean;
  display_order: number;
  navigation_label: string | null;
  eyebrow: string | null;
  lead: string | null;
  image: ContentImage | null;
}

export interface AdminPage extends PageSettings {
  id: string;
}

const columns = 'id,slug,title,description,layout,status,show_in_navbar,display_order,navigation_label,eyebrow,lead,image';

export function checkAdminResult({ status, error }: { status: number; error: { code: string } | null }): void {
  if (status === 401 || ['PGRST301', 'PGRST303'].includes(error?.code ?? '')) throw new AdminSessionExpired();
  if (error) throw error;
}

export function notifyPortalContentChanged(): void {
  const channel = new BroadcastChannel('ciget:pages');
  channel.postMessage('changed');
  channel.close();
}

export async function listAdminPages(client: SupabaseClient, signal: AbortSignal): Promise<AdminPage[]> {
  const pages: AdminPage[] = [];
  const size = 200;
  for (let offset = 0; ; offset += size) {
    const result = await client.from('pages').select(columns).order('display_order').order('slug')
      .range(offset, offset + size - 1).abortSignal(signal).overrideTypes<AdminPage[], { merge: false }>();
    checkAdminResult(result);
    pages.push(...result.data!);
    if (result.data!.length < size) return pages;
  }
}

export async function saveAdminPage(client: SupabaseClient, values: Partial<PageSettings>, id?: string): Promise<void> {
  const mutation = id
    ? client.from('pages').update(values).eq('id', id)
    : client.from('pages').insert({
      ...values,
      id: 'page-' + Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(16).padStart(8, '0')).join(''),
    });
  checkAdminResult(await mutation.select('id').single());
}

export async function deleteAdminPage(client: SupabaseClient, id: string): Promise<void> {
  checkAdminResult(await client.from('pages').delete().eq('id', id).select('id').single());
}

export async function reorderAdminPages(client: SupabaseClient, expected: AdminPage[], ordered: AdminPage[]): Promise<void> {
  checkAdminResult(await client.rpc('reorder_pages', {
    expected_ids: expected.map(({ id }) => id),
    ordered_ids: ordered.map(({ id }) => id),
  }));
}
