import type { SupabaseClient, User } from '@supabase/supabase-js';
import { site } from '../config/site';
import { AdminSessionExpired, getAuthorizedAdmin } from '../services/admin-service';
import { getSupabaseClient } from '../services/supabase';
import { escapeHtml as html } from '../utils/html';
import { renderDashboard } from './dashboard';
import { renderAuthNotice, renderLogin } from './login';
import { renderAdminPages } from './pages';
import { renderMediaLibrary } from './media';
import { modules, releaseAdminShell, renderAdminShell } from './shell';
import '../styles/admin.css';

const adminSessionMarker = 'ciget:admin-session';

export function startAdmin(main: HTMLElement): void {
  main.classList.add('admin-root');
  document.title = `Administração | ${site.name}`;
  let client: SupabaseClient;
  try {
    client = getSupabaseClient();
  } catch {
    renderAuthNotice(main, 'Acesso indisponível', 'A conexão com o serviço de autenticação precisa ser configurada.');
    return;
  }

  let admin: User | null = null;
  let revision = 0;
  let observedToken: string | undefined;
  let moduleRequest: AbortController | undefined;
  let signingOut = false;

  function clearWorkspace(): void {
    admin = null;
    moduleRequest?.abort();
    releaseAdminShell();
  }

  function showLogin(message = '', error = false): void {
    clearWorkspace();
    document.title = `Entrar | ${site.name}`;
    const form = renderLogin(main, message, error);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = form.querySelector('button')!;
      if (button.disabled) return;
      const values = new FormData(form);
      const notice = form.querySelector<HTMLElement>('[data-login-message]')!;
      button.disabled = true;
      form.setAttribute('aria-busy', 'true');
      notice.hidden = true;
      try {
        const { data, error: loginError } = await client.auth.signInWithPassword({
          email: String(values.get('email')).trim(),
          password: String(values.get('password')),
        });
        if (loginError) throw loginError;
        observedToken = data.session?.access_token;
        await authorize(true);
      } catch (loginError) {
        if (!form.isConnected) return;
        const errorCode = loginError && typeof loginError === 'object' && 'code' in loginError ? loginError.code : undefined;
        notice.textContent = errorCode === 'invalid_credentials'
          ? 'E-mail ou senha inválidos.'
          : 'Não foi possível entrar. Verifique sua conexão e tente novamente.';
        notice.classList.add('is-error');
        notice.setAttribute('role', 'alert');
        notice.hidden = false;
      } finally {
        button.disabled = false;
        form.removeAttribute('aria-busy');
      }
    });
  }

  async function endSession(message: string): Promise<void> {
    if (signingOut) return;
    signingOut = true;
    revision++;
    clearWorkspace();
    sessionStorage.removeItem(adminSessionMarker);
    renderAuthNotice(main, 'Encerrando sessão', 'Aguarde…');
    try {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) message = 'Sessão encerrada neste navegador. O servidor não confirmou a revogação.';
    } catch {
      message = 'Não foi possível confirmar o encerramento da sessão. Tente entrar novamente.';
    } finally {
      signingOut = false;
      observedToken = undefined;
      showLogin(message);
      main.querySelector<HTMLInputElement>('#admin-email')?.focus();
    }
  }

  function showModule(moveFocus = false): void {
    if (!admin) return;
    moduleRequest?.abort();
    moduleRequest = new AbortController();
    const current = modules.find(({ path }) => path === (location.pathname.replace(/\/+$/, '') || '/'));
    const label = current?.label ?? 'Módulo não encontrado';
    document.title = `${label} | Administração | ${site.name}`;
    const content = main.querySelector<HTMLElement>('[data-admin-content]')!;
    for (const link of main.querySelectorAll('a[data-admin-route]')) {
      if (current?.path === link.getAttribute('href')) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    content.innerHTML = `<nav class="breadcrumb" aria-label="Localização"><ol>
      <li>${current?.path === '/admin' ? 'Administração' : '<a href="/admin" data-admin-route>Administração</a>'}</li>
      <li aria-current="page">${label}</li>
    </ol></nav>
    <div class="admin-heading"><h1>${label}</h1>${current ? `<p>${current.description}</p>` : ''}</div>
    <div data-admin-module></div>`;
    const module = content.querySelector<HTMLElement>('[data-admin-module]')!;
    if (current?.path === '/admin') {
      renderDashboard(client, module, moduleRequest.signal, () => void endSession('Sua sessão expirou. Entre novamente.'));
    } else if (current?.path === '/admin/paginas') {
      renderAdminPages(client, module, moduleRequest.signal, () => void endSession('Sua sessão expirou. Entre novamente.'));
    } else if (current?.path === '/admin/midias') {
      renderMediaLibrary(client, module, moduleRequest.signal, () => void endSession('Sua sessão expirou. Entre novamente.'));
    } else if (current?.path === '/admin/configuracoes') {
      module.innerHTML = `<section class="admin-panel admin-module-panel"><h2>Conta conectada</h2>
        <dl class="admin-profile"><div><dt>E-mail</dt><dd>${html(admin.email ?? 'Indisponível')}</dd></div>
          <div><dt>Perfil</dt><dd>Administrador</dd></div></dl></section>`;
    }
    if (moveFocus) {
      main.querySelector('.admin-shell')!.dispatchEvent(new Event('admin-route'));
      window.scrollTo({ top: 0, behavior: 'instant' });
      content.focus({ preventScroll: true });
    }
  }

  async function authorize(afterLogin: boolean): Promise<void> {
    const attempt = ++revision;
    if (!admin) renderAuthNotice(main, 'Verificando acesso', 'Validando a sessão e o perfil administrativo.');
    try {
      const user = await getAuthorizedAdmin(client);
      if (attempt !== revision) return;
      if (!user) {
        clearWorkspace();
        sessionStorage.removeItem(adminSessionMarker);
        renderAuthNotice(main, 'Acesso restrito', 'Esta conta não tem permissão para acessar a administração.', {
          label: 'Trocar de conta', run: () => void endSession(''),
        });
        main.focus();
        return;
      }
      if (admin?.id === user.id && admin.email === user.email) return;
      clearWorkspace();
      admin = user;
      sessionStorage.setItem(adminSessionMarker, 'active');
      renderAdminShell(main, user, () => void endSession('Sessão encerrada.'));
      showModule(afterLogin);
    } catch (error) {
      if (attempt !== revision) return;
      if (error instanceof AdminSessionExpired) {
        await endSession('Sua sessão expirou. Entre novamente.');
        return;
      }
      clearWorkspace();
      renderAuthNotice(main, 'Não foi possível validar o acesso', 'Verifique sua conexão e tente novamente.', {
        label: 'Tentar novamente', run: () => void authorize(true),
      });
    }
  }

  main.addEventListener('click', (event) => {
    if (!admin || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('[data-admin-route]') : null;
    if (!link) return;
    event.preventDefault();
    if (location.pathname !== link.pathname) history.pushState(null, '', link.pathname);
    showModule(true);
  });
  window.addEventListener('popstate', () => showModule(true));
  window.addEventListener('focus', () => { if (admin && !signingOut) void authorize(false); });

  renderAuthNotice(main, 'Verificando acesso', 'Consultando a sessão administrativa.');
  client.auth.onAuthStateChange((event, session) => {
    if (signingOut) return;
    // Supabase API calls run outside the auth callback.
    window.setTimeout(() => {
      if (signingOut) return;
      if (!session) {
        const expired = !!admin || !!observedToken || sessionStorage.getItem(adminSessionMarker) === 'active';
        if (!expired && main.querySelector('.admin-login-form')) return;
        revision++;
        observedToken = undefined;
        sessionStorage.removeItem(adminSessionMarker);
        showLogin(expired ? 'Sua sessão expirou. Entre novamente.' : '');
      } else if (observedToken !== session.access_token) {
        observedToken = session.access_token;
        void authorize(event === 'SIGNED_IN');
      }
    }, 0);
  });
}
