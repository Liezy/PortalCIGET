import type { SupabaseClient } from '@supabase/supabase-js';
import type { Page } from '../types/page';
import { checkAdminResult, notifyPortalContentChanged } from './admin-pages';
import type { BlockRow, ItemRow } from './page-service';

type ContentStatus = { status: Page['status'] };
export type AdminItem = ItemRow & ContentStatus;
export type AdminBlock = BlockRow & ContentStatus;
export type ContentRecord = AdminItem | AdminBlock;
export type ContentTable = 'page_items' | 'page_blocks';

export async function listPageContent(client: SupabaseClient, table: ContentTable, pageId: string, signal: AbortSignal) {
  const records: ContentRecord[] = [];
  const size = 200;
  for (let offset = 0; ; offset += size) {
    const result = await client.from(table).select('*').eq('page_id', pageId)
      .order('display_order').order('id').range(offset, offset + size - 1)
      .abortSignal(signal).overrideTypes<ContentRecord[], { merge: false }>();
    checkAdminResult(result);
    const batch = result.data!;
    records.push(...batch);
    if (batch.length < size) return records;
  }
}

export async function savePageContent(
  client: SupabaseClient, table: ContentTable, pageId: string, values: Partial<Omit<AdminItem, 'id'>> | Partial<Omit<AdminBlock, 'id'>>, id?: string,
): Promise<void> {
  const mutation = id
    ? client.from(table).update(values).eq('page_id', pageId).eq('id', id)
    : client.from(table).insert({
      ...values, page_id: pageId,
      id: Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(16).padStart(8, '0')).join(''),
    });
  checkAdminResult(await mutation.select('id').single());
  notifyPortalContentChanged();
}

export async function deletePageContent(client: SupabaseClient, table: ContentTable, pageId: string, id: string): Promise<void> {
  checkAdminResult(await client.from(table).delete().eq('page_id', pageId).eq('id', id).select('id').single());
  notifyPortalContentChanged();
}
