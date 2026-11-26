import sign from 'lucide/icons/log-in.svg?raw';
import arrowLeft from 'lucide/icons/arrow-left.svg?raw';
import mark from '../assets/logo-ciget.png';
import { escapeHtml as html } from '../utils/html';

export const adminBrand = `<span class="admin-brand"><img src="${mark}" alt="" width="34" height="34"><strong>Portal CIGET</strong></span>`;
export const icon = (svg: string) => `<span class="admin-icon" aria-hidden="true">${svg}</span>`;

export function renderLogin(main: HTMLElement, message = '', error = false): HTMLFormElement {
  main.innerHTML = `<div class="admin-login">
    <div class="admin-login-scene">
      ${adminBrand}
      <div class="admin-login-heading">
        <p>UNIVERSIDADE FEDERAL DO TOCANTINS</p>
        <span>Administração<br>do portal<span>.</span></span>
      </div>
      <a href="/">${icon(arrowLeft)} Voltar ao portal</a>
    </div>
    <section class="admin-login-content" aria-labelledby="login-title">
      <form class="admin-login-form" method="post">
        <h1 id="login-title">Acesso administrativo</h1>
        <p>Entre com sua conta autorizada do Portal CIGET.</p>
        <label for="admin-email">E-mail</label>
        <input class="input" type="email" name="email" id="admin-email" autocomplete="username" required>
        <label for="admin-password">Senha</label>
        <input class="input" type="password" name="password" id="admin-password" autocomplete="current-password" required>
        <button class="btn btn-primary" type="submit">${icon(sign)} Entrar</button>
        <p class="admin-notice${error ? ' is-error' : ''}" ${error ? 'role="alert"' : 'role="status"'} data-login-message ${message ? '' : 'hidden'}>${html(message)}</p>
      </form>
    </section>
  </div>`;
  return main.querySelector('form')!;
}

export function renderAuthNotice(main: HTMLElement, title: string, description: string, action?: { label: string; run: () => void }): void {
  main.innerHTML = `<div class="admin-auth-notice">
    ${adminBrand}
    <h1>${html(title)}</h1><p role="status">${html(description)}</p>
    <div class="admin-notice-actions">
      ${action ? `<button class="btn btn-primary" type="button" data-auth-action>${html(action.label)}</button>` : ''}
      <a href="/">${icon(arrowLeft)} Voltar ao portal</a>
    </div>
  </div>`;
  if (action) main.querySelector('[data-auth-action]')!.addEventListener('click', action.run, { once: true });
}
