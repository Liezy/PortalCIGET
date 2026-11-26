import { site } from '../config/site';
import { homeLink, pagePath, type PageRepository } from '../data/page-repository';
import { renderNotFound } from '../pages/foundation';
import { renderHome } from '../pages/home';
import { renderDynamicPage } from '../pages/dynamic';

export function startRouter(main: HTMLElement, header: HTMLElement, pageRepository: PageRepository): (pages: PageRepository) => void {
  const migrateLegacyUrl = () => {
    const fragment = location.hash.slice(1);
    if (location.pathname !== '/' || !fragment.startsWith('/') || fragment.startsWith('//')) return false;
    const destination = new URL(fragment, location.origin);
    if (destination.origin !== location.origin || fragment.includes('\\')) return false;
    history.replaceState(history.state, '', destination.pathname + (destination.search || location.search) + destination.hash);
    return true;
  };

  let cleanupPage: (() => void) | undefined;
  const render = (moveFocus: boolean) => {
    cleanupPage?.();
    cleanupPage = undefined;
    const path = location.pathname.replace(/\/+$/, '') || '/';
    const route = /^\/([^/]+)(?:\/([^/]+))?$/.exec(path);
    const page = route ? pageRepository.findBySlug(route[1]) : undefined;
    let activePath: string | undefined;
    if (path === homeLink.path) {
      cleanupPage = renderHome(main, pageRepository);
      activePath = homeLink.path;
    } else if (page && renderDynamicPage(main, page, route?.[2], new URLSearchParams(location.search), pageRepository)) {
      activePath = pagePath(page);
    } else {
      renderNotFound(main);
      document.title = `Página não encontrada | ${site.name}`;
    }

    for (const link of header.querySelectorAll('nav a')) {
      if (link.getAttribute('href') === activePath) {
        link.setAttribute('aria-current', activePath === path ? 'page' : 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }

    if (moveFocus) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      main.focus({ preventScroll: true });
    }
  };

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    const destination = new URL(link.href);
    if (destination.origin !== location.origin || destination.hash || /^\/admin(?:\/|$)/.test(destination.pathname)) return;

    event.preventDefault();
    if (destination.href === location.href) return;
    history.pushState(null, '', destination.pathname + destination.search);
    render(true);
  });
  window.addEventListener('popstate', () => {
    migrateLegacyUrl();
    render(true);
  });
  migrateLegacyUrl();
  render(false);
  return (pages) => {
    pageRepository = pages;
    render(false);
  };
}
