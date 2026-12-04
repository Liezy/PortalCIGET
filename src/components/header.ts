import menuIcon from 'lucide/icons/menu.svg?raw';
import mark from '../assets/logo-ciget.png';
import universityCrest from '../assets/brasao-uft.png';
import { site } from '../config/site';
import { homeLink } from '../data/page-repository';
import { navigationLinks } from './navigation';

export function renderHeader(header: HTMLElement): void {
  header.innerHTML = `
    <div class="shell header-inner">
      <div class="header-brands">
        <a class="brand citi-signature" href="/" aria-label="CiTi — ${site.fullName} — Início">
          <img src="${mark}" alt="" width="44" height="44">
          <span class="citi-signature-wordmark">CiTi</span>
          <span class="citi-signature-name"><span>Centro de</span><strong>Inteligência Territorial e Inovação</strong></span>
        </a>
        <a class="header-university" href="${site.university.url}" aria-label="${site.university.name}" title="${site.university.name}">
          <img src="${universityCrest}" alt="" width="44" height="44">
        </a>
      </div>
      <button class="btn btn-ghost menu-button" type="button" aria-expanded="false" aria-controls="navegacao">
        <span aria-hidden="true">${menuIcon}</span> Menu
      </button>
      <nav class="site-nav" id="navegacao" aria-label="Navegação principal">
        ${navigationLinks([homeLink])}
      </nav>
    </div>
  `;

  const button = header.querySelector<HTMLButtonElement>('.menu-button')!;
  const nav = header.querySelector('nav')!;

  const setExpanded = (expanded: boolean) => {
    button.setAttribute('aria-expanded', String(expanded));
    nav.classList.toggle('is-open', expanded);
  };

  button.addEventListener('click', () => setExpanded(button.getAttribute('aria-expanded') === 'false'));
  nav.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) {
      if (button.getAttribute('aria-expanded') === 'true') button.focus();
      setExpanded(false);
    }
  });
  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      setExpanded(false);
      button.focus();
    }
  });
  window.matchMedia('(min-width: 58rem)').addEventListener('change', () => setExpanded(false));
}
