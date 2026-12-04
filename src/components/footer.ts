import { site } from '../config/site';
import { homeLink } from '../data/page-repository';
import { navigationLinks } from './navigation';
import mark from '../assets/logo-ciget.png';
import up from 'lucide/icons/arrow-up.svg?raw';
import '../styles/footer.css';

export function renderFooter(footer: HTMLElement): void {
  footer.innerHTML = `
    <div class="shell footer-inner">
      <div class="footer-overview">
        <div class="footer-identity">
          <a class="footer-brand" href="/" aria-label="${site.name} — Início">
            <img src="${mark}" alt="" width="44" height="44" loading="lazy">
            <span><strong>CiTi</strong><span class="footer-name">${site.fullName}</span></span>
          </a>
        </div>
        <div class="footer-navigation">
          <h2 id="footer-navigation-title">Navegação</h2>
          <nav aria-labelledby="footer-navigation-title">
            ${navigationLinks([homeLink])}
          </nav>
        </div>
      </div>
      <div class="footer-end">
        <small>© ${new Date().getFullYear()} ${site.name}</small>
        <a class="footer-top" href="#cabecalho">Voltar ao topo <span aria-hidden="true">${up}</span></a>
      </div>
    </div>
  `;
}
