import layout from 'lucide/icons/layout-dashboard.svg?raw';
import files from 'lucide/icons/files.svg?raw';
import image from 'lucide/icons/images.svg?raw';
import settings from 'lucide/icons/settings.svg?raw';
import panel from 'lucide/icons/panel-left.svg?raw';
import external from 'lucide/icons/arrow-up-right.svg?raw';
import logout from 'lucide/icons/log-out.svg?raw';
import account from 'lucide/icons/circle-user-round.svg?raw';
import type { User } from '@supabase/supabase-js';
import { adminBrand, icon } from './login';
import { escapeHtml as html } from '../utils/html';

export const modules = [
  { path: '/admin', label: 'Visão geral', description: 'Acompanhe as páginas dinâmicas e os recursos cadastrados.', icon: layout },
  { path: '/admin/paginas', label: 'Páginas', description: 'Gerencie os layouts, a publicação e a ordem de navegação do portal.', icon: files },
  { path: '/admin/midias', label: 'Biblioteca de mídias', description: 'Envie imagens para reutilizar nas páginas e nos cursos do portal.', icon: image },
  { path: '/admin/configuracoes', label: 'Configurações', description: 'Consulte as informações da conta conectada.', icon: settings },
] as const;

export function renderAdminShell(main: HTMLElement, user: User, onLogout: () => void): HTMLElement {
  main.innerHTML = `<div class="admin-shell">
    <aside class="admin-sidebar" id="admin-sidebar">
      <div class="admin-sidebar-top">${adminBrand}</div>
      <nav aria-label="Módulos administrativos">
        ${modules.map(({ path, label, icon: svg }) => `<a href="${path}" data-admin-route title="${label}">${icon(svg)} <span>${label}</span></a>`).join('')}
      </nav>
      <a class="admin-public-link" href="/" title="Abrir portal público">${icon(external)} <span>Portal público</span></a>
    </aside>
    <div class="admin-workspace">
      <header class="admin-topbar">
        <button class="btn btn-ghost admin-toggle" aria-controls="admin-sidebar" aria-expanded="false" type="button">${icon(panel)}<span class="sr-only">Menu administrativo</span></button>
        <span class="admin-topbar-title">Administração</span>
        <div class="admin-account">${icon(account)} <span title="${html(user.email ?? '')}">${html(user.email ?? 'Administrador')}</span></div>
        <button class="btn btn-ghost admin-logout" type="button">${icon(logout)} <span>Sair</span></button>
      </header>
      <div class="admin-content" data-admin-content tabindex="-1"></div>
    </div>
  </div>`;
  const shell = main.querySelector<HTMLElement>('.admin-shell')!;
  const sidebar = shell.querySelector<HTMLElement>('.admin-sidebar')!;
  const toggle = shell.querySelector<HTMLButtonElement>('.admin-toggle')!;
  const desktop = matchMedia('(min-width: 56rem)');

  const setExpanded = (expanded: boolean) => {
    shell.classList.toggle('admin-menu-open', !desktop.matches && expanded);
    shell.classList.toggle('admin-collapsed', desktop.matches && !expanded);
    sidebar.inert = !desktop.matches && !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
  };
  setExpanded(desktop.matches);
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'false';
    setExpanded(expanded);
    if (!desktop.matches && expanded) sidebar.querySelector<HTMLElement>('nav a')?.focus();
  });
  shell.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !desktop.matches && toggle.getAttribute('aria-expanded') === 'true') {
      setExpanded(false);
      toggle.focus();
    }
  });
  shell.addEventListener('admin-route', () => { if (!desktop.matches) setExpanded(false); });
  desktop.addEventListener('change', () => {
    if (shell.isConnected) setExpanded(desktop.matches);
  }, { signal: shellEvents.signal });
  shell.querySelector('.admin-logout')!.addEventListener('click', onLogout);
  return shell;
}

// Replaced when the authenticated shell is removed so media listeners do not accumulate.
let shellEvents = new AbortController();
export function releaseAdminShell(): void {
  shellEvents.abort();
  shellEvents = new AbortController();
}
