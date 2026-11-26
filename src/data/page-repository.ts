import type { Course, Project } from '../types/catalog';
import type { Page, ResourcePage } from '../types/page';
import { isReservedPageSlug, slugPattern } from '../utils/page-slug';

export const homeLink = { path: '/', label: 'Início' };

export function pagePath(page: Page): string {
  return `/${page.slug}`;
}

export function createPageRepository(records: readonly Page[], resources: readonly (Course | Project)[]) {
  const items = new Map(resources.map((item) => [item.id, item]));
  const slugCounts = new Map<string, number>();
  for (const { slug } of records) slugCounts.set(slug, (slugCounts.get(slug) ?? 0) + 1);
  const published = records.filter((page) =>
    page.status === 'published' && !isReservedPageSlug(page.slug) && slugPattern.test(page.slug) && slugCounts.get(page.slug) === 1);

  return {
    isEmpty: published.length === 0,
    findById: (id: string) => published.find((page) => page.id === id),
    findBySlug: (slug: string) => slugPattern.test(slug) ? published.find((page) => page.slug === slug) : undefined,
    navigation: () => [
      homeLink,
      ...published.filter((page) => page.showInNavbar)
        .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug))
        .map((page) => ({ path: pagePath(page), label: page.navigationLabel ?? page.title })),
    ],
    itemsFor: (page: ResourcePage) => page.itemIds.flatMap((id) => {
      const item = items.get(id);
      return item && slugPattern.test(item.slug) ? [item] : [];
    }),
  };
}

export type PageRepository = ReturnType<typeof createPageRepository>;
