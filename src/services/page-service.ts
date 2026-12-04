import type { SupabaseClient } from '@supabase/supabase-js';
import { territoryImages } from '../data/home';
import { createPageRepository, type PageRepository } from '../data/page-repository';
import type { ContentImage, Course, Project } from '../types/catalog';
import type { ContentBlock, Page, PageAction, ResourcePage } from '../types/page';
import { getSupabaseClient, publicBucket } from './supabase';

export interface BlockRow {
  id: string;
  kind: ContentBlock['type'];
  title: string;
  description: string | null;
  payload: unknown;
  display_order: number;
}

export interface ItemRow {
  id: string;
  slug: string;
  kind: 'course' | 'project';
  title: string;
  description: string;
  category: string;
  image: ContentImage;
  access_url: string | null;
  availability: 'unavailable' | 'available';
  featured: boolean;
  modality: string | null;
  hours: number | null;
  platform: string | null;
  resource_type: string | null;
  institution: string | null;
  display_order: number;
}

interface PageRow {
  id: string;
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
  page_blocks: BlockRow[];
  page_items: ItemRow[];
}

const bundledImages = new Map(Object.entries(territoryImages).map(([key, image]) => ['asset:' + key, image.src]));
const byOrder = (a: { id: string; display_order: number }, b: typeof a) =>
  a.display_order - b.display_order || a.id.localeCompare(b.id);

export function safeHttpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !URL.canParse(value)) return;
  const url = new URL(value);
  if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href;
}

export function resolveImageSource(client: SupabaseClient, source: string): string | undefined {
  if (source.startsWith('storage:')) {
    const path = source.slice('storage:'.length);
    if (path.split('/').every((segment) => /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(segment))) {
      return client.storage.from(publicBucket).getPublicUrl(path).data.publicUrl;
    }
  }
  return bundledImages.get(source) ?? safeHttpUrl(source);
}

function resolveImage(client: SupabaseClient, image: ContentImage): ContentImage {
  if (typeof image.src !== 'string' || typeof image.alt !== 'string') throw new Error('Imagem do CMS inválida.');
  const src = resolveImageSource(client, image.src);
  if (!src) throw new Error('Origem de imagem do CMS inválida.');
  const licenseUrl = safeHttpUrl(image.license?.url);
  return {
    src,
    alt: image.alt,
    caption: typeof image.caption === 'string' ? image.caption : undefined,
    creditUrl: safeHttpUrl(image.creditUrl),
    license: licenseUrl && typeof image.license?.label === 'string' ? { label: image.license.label, url: licenseUrl } : undefined,
  };
}

function toBlock(row: BlockRow): ContentBlock {
  const common = { title: row.title, description: row.description ?? '' };
  switch (row.kind) {
    case 'points': return { ...common, type: row.kind, items: row.payload as string[] };
    case 'definitions': return {
      type: row.kind,
      title: row.title,
      description: row.description ?? undefined,
      items: row.payload as { term: string; definition: string }[],
    };
    case 'callout': return { ...common, type: row.kind, actions: row.payload as PageAction[] };
  }
}

function toItem(client: SupabaseClient, row: ItemRow): Course | Project {
  const url = safeHttpUrl(row.access_url);
  const common = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    description: row.description,
    image: resolveImage(client, row.image),
    status: row.availability === 'available' && url ? 'disponível' as const : 'demonstrativo' as const,
    featured: row.featured,
    url,
  };
  if (row.kind === 'course' && row.modality) {
    return { ...common, modality: row.modality, hours: row.hours ?? undefined, platform: row.platform ?? undefined };
  }
  if (row.kind === 'project' && row.resource_type) {
    return { ...common, type: row.resource_type, institution: row.institution ?? undefined };
  }
  throw new Error('Tipo de recurso do CMS inválido.');
}

export async function loadPublishedPages(): Promise<PageRepository> {
  const client = getSupabaseClient();
  const { data, error } = await client.from('pages')
    .select(`
      id, slug, title, description, layout, status, show_in_navbar, display_order, navigation_label, eyebrow, lead, image,
      page_blocks(id, kind, title, description, payload, display_order),
      page_items(id, slug, kind, title, description, category, image, access_url, availability, featured, modality, hours, platform, resource_type, institution, display_order)
    `)
    .eq('status', 'published')
    .eq('page_blocks.status', 'published')
    .eq('page_items.status', 'published')
    .order('display_order')
    .order('id')
    .abortSignal(AbortSignal.timeout(12000))
    .overrideTypes<PageRow[], { merge: false }>();
  if (error) throw error;

  const resources: (Course | Project)[] = [];
  const pages = data.map((row): Page => {
    const common = {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      order: row.display_order,
      status: row.status,
      showInNavbar: row.show_in_navbar,
      navigationLabel: row.navigation_label ?? undefined,
    };
    if (row.layout === 'editorial') {
      return {
        ...common,
        layout: row.layout,
        eyebrow: row.eyebrow ?? undefined,
        lead: row.lead ?? undefined,
        image: row.image ? resolveImage(client, row.image) : undefined,
        blocks: [...row.page_blocks].sort(byOrder).map(toBlock),
      };
    }
    const items = [...row.page_items].sort(byOrder).map((item) => toItem(client, item));
    resources.push(...items);
    return { ...common, layout: row.layout, itemIds: items.map(({ id }) => id) } satisfies ResourcePage;
  });

  return createPageRepository(pages, resources);
}
