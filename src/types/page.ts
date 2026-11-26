import type { ContentImage } from './catalog';

export interface PageAction {
  pageId: string;
  label: string;
}

export type ContentBlock =
  | { type: 'points'; title: string; description: string; items: readonly string[] }
  | { type: 'definitions'; title: string; description?: string; items: readonly { term: string; definition: string }[] }
  | { type: 'callout'; title: string; description: string; actions: readonly PageAction[] };

interface PageBase {
  id: string;
  title: string;
  slug: string;
  description: string;
  order: number;
  status: 'published' | 'draft' | 'unpublished';
  showInNavbar: boolean;
  navigationLabel?: string;
}

export interface ResourcePage extends PageBase {
  layout: 'catalog' | 'visual-grid' | 'list';
  itemIds: readonly string[];
}

export interface EditorialPage extends PageBase {
  layout: 'editorial';
  eyebrow?: string;
  lead?: string;
  image?: ContentImage;
  blocks: readonly ContentBlock[];
}

export type Page = ResourcePage | EditorialPage;
