import { site } from '../config/site';
import { homeLink } from '../data/page-repository';
import { navigationLinks } from './navigation';
import mark from '../assets/logo-ciget.png';

export function renderFooter(footer: HTMLElement): void {
  footer.innerHTML = `
    <div class="shell footer-inner">
      <div>
        <a class="footer-brand" href="/">
          <img src="${mark}" alt="" width="36" height="36">
          <strong>${site.name}</strong>
        </a>
        <p>${site.fullName}</p>
      </div>
      <nav aria-label="Navegação no rodapé">
        ${navigationLinks([homeLink])}
      </nav>
    </div>
  `;
}
