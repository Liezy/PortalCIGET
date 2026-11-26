export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isReservedPageSlug = (slug: string) => slug === 'admin' || slug === 'assets';

export function slugFromTitle(title: string): string {
  return title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
