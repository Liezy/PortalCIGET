import { site } from '../config/site';
import { renderNotFound } from '../pages/foundation';
import { renderAbout } from '../pages/about';
import { renderHome } from '../pages/home';
import { renderCatalog } from '../pages/catalog';

export function startRouter(main: HTMLElement, header: HTMLElement): void {
  const render = (moveFocus: boolean) => {
    const [rawPath, filters] = window.location.hash.slice(1).split('?', 2);
    const path = rawPath || '/';
    const catalogRoute = /^\/(capacitacoes|projetos-e-solucoes)(?:\/([^/]+))?$/.exec(path);
    let activePath = path;
    if (path === '/') {
      renderHome(main);
    } else if (path === '/sobre') {
      renderAbout(main);
    } else if (catalogRoute && renderCatalog(main, `/${catalogRoute[1]}`, catalogRoute[2], new URLSearchParams(filters))) {
      activePath = `/${catalogRoute[1]}`;
    } else {
      renderNotFound(main);
      document.title = `Página não encontrada | ${site.name}`;
    }

    for (const link of header.querySelectorAll('nav a')) {
      if (link.getAttribute('href') === `#${activePath}`) {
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

  window.addEventListener('hashchange', () => render(true));
  render(false);
}
