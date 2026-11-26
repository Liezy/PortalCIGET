import type { PageRepository } from '../data/page-repository';
import type { Page } from '../types/page';
import { renderResources } from './catalog';
import { renderEditorial } from './editorial';

export function renderDynamicPage(main: HTMLElement, page: Page, itemSlug: string | undefined, query: URLSearchParams, pages: PageRepository): boolean {
  switch (page.layout) {
    case 'editorial':
      if (itemSlug) return false;
      renderEditorial(main, page, pages);
      return true;
    case 'catalog':
    case 'visual-grid':
    case 'list':
      return renderResources(main, page, pages.itemsFor(page), itemSlug, query);
  }
}
