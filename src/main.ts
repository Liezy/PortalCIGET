import './styles/global.css';
import { renderFooter } from './components/footer';
import { renderHeader } from './components/header';
import { navigationLinks } from './components/navigation';
import { loadPublishedPages } from './services/page-service';
import { SupabaseConfigurationError } from './services/supabase';
import { startRouter } from './utils/router';

const header = document.querySelector<HTMLElement>('#cabecalho')!;
const main = document.querySelector<HTMLElement>('#conteudo')!;
const footer = document.querySelector<HTMLElement>('#rodape')!;

document.querySelector('.skip-link')!.addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView({ block: 'start' });
});

async function loadPortal(moveFocus = false): Promise<void> {
  if (!main.querySelector('.portal-first-paint') || !('portalHome' in document.documentElement.dataset)) {
    main.innerHTML = `<section class="shell page-intro">
      <h1>Carregando o portal</h1><p role="status">Buscando as páginas publicadas.</p>
    </section>`;
  }
  if (moveFocus) main.focus();
  main.setAttribute('aria-busy', 'true');

  try {
    const pages = await loadPublishedPages();
    const syncNavigation = (repository: typeof pages) => {
      const links = navigationLinks(repository.navigation());
      header.querySelector('nav')!.innerHTML = links;
      footer.querySelector('nav')!.innerHTML = links;
    };
    syncNavigation(pages);
    const updateRouter = startRouter(main, header, pages);
    const channel = new BroadcastChannel('ciget:pages');
    let revision = 0;
    channel.addEventListener('message', async () => {
      const request = ++revision;
      try {
        const updated = await loadPublishedPages();
        if (request !== revision) return;
        syncNavigation(updated);
        updateRouter(updated);
      } catch {
        // Keep the current portal available until the next refresh.
      }
    });
    if (moveFocus) main.focus();
  } catch (error) {
    const description = error instanceof SupabaseConfigurationError
      ? 'A conexão com o banco de conteúdo precisa ser configurada.'
      : 'Não foi possível acessar o banco de conteúdo. Tente novamente.';
    main.innerHTML = `<section class="shell page-intro">
      <h1>Conteúdo indisponível</h1>
      <p role="alert">${description}</p>
      <button class="btn btn-primary mt-6" type="button">Tentar novamente</button>
    </section>`;
    main.querySelector('button')!.addEventListener('click', () => void loadPortal(true), { once: true });
  } finally {
    main.removeAttribute('aria-busy');
  }
}

if (/^\/admin(?:\/|$)/.test(location.pathname)) {
  header.hidden = true;
  footer.hidden = true;
  void import('./admin/index').then(({ startAdmin }) => startAdmin(main));
} else {
  renderHeader(header);
  renderFooter(footer);
  void loadPortal();
}
