import type { SupabaseClient } from '@supabase/supabase-js';
import { slugFromTitle } from '../utils/page-slug';
import { AdminSessionExpired } from './admin-service';
import { publicBucket } from './supabase';

const imageFolder = 'imagens';
const imageTypes = new Map([
  ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'], ['image/avif', 'avif'], ['image/gif', 'gif'],
]);
export const mediaAccept = [...imageTypes.keys()].join(',');
export const mediaPageSize = 24;

function checkStorage(error: unknown): void {
  if (!error) return;
  if (typeof error === 'object') {
    const status = 'status' in error ? error.status : 'statusCode' in error ? error.statusCode : undefined;
    if (Number(status) === 401) throw new AdminSessionExpired();
  }
  throw error;
}

export function validateMediaFile(file: File): void {
  if (!imageTypes.has(file.type)) throw new Error('Selecione uma imagem JPG, PNG, WebP, AVIF ou GIF.');
  if (!file.size) throw new Error('A imagem selecionada está vazia.');
  if (file.size > 20 * 1024 * 1024) throw new Error('O tamanho máximo por imagem é de 20 MiB.');
}

export async function uploadAdminImage(client: SupabaseClient, file: File): Promise<string> {
  validateMediaFile(file);
  const name = slugFromTitle(file.name.replace(/\.[^.]+$/, '')).slice(0, 75).replace(/-$/, '') || 'imagem';
  const suffix = [...crypto.getRandomValues(new Uint32Array(2))].map((part) => part.toString(16).padStart(8, '0')).join('');
  const path = `${imageFolder}/${name}-${suffix}.${imageTypes.get(file.type)}`;
  const { error } = await client.storage.from(publicBucket).upload(path, file, {
    contentType: file.type, cacheControl: '3600', upsert: false,
  });
  checkStorage(error);
  return `storage:${path}`;
}

export async function listAdminImages(client: SupabaseClient, offset: number) {
  const bucket = client.storage.from(publicBucket);
  const { data, error } = await bucket.list(imageFolder, {
    limit: mediaPageSize + 1,
    offset,
    sortBy: { column: 'created_at', order: 'desc' },
  });
  checkStorage(error);
  const entries = data ?? [];
  return {
    more: entries.length > mediaPageSize,
    images: entries.slice(0, mediaPageSize).flatMap((file) => {
      if (!file.id || !/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(jpe?g|png|webp|avif|gif)$/i.test(file.name)) return [];
      const path = `${imageFolder}/${file.name}`;
      const { publicUrl } = bucket.getPublicUrl(path).data;
      return { name: file.name.replace(/-[a-f0-9]{16}(?=\.[^.]+$)/, ''), reference: `storage:${path}`, publicUrl };
    }),
  };
}
