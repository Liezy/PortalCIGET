import { navigation, site } from '../config/site';
import mark from '../assets/marca-cartografica.svg';

export function renderFooter(footer: HTMLElement): void {
  footer.innerHTML = `
    <div class="shell footer-inner">
      <div>
        <a class="footer-brand" href="#/">
          <img src="${mark}" alt="" width="36" height="36">
          <strong>${site.name}</strong>
        </a>
        <p>${site.fullName}</p>
      </div>
      <nav aria-label="Navegação no rodapé">
        ${navigation.map(({ path, label }) => `<a href="#${path}">${label}</a>`).join('')}
      </nav>
      <p class="footer-note">Proposta institucional demonstrativa</p>
    </div>
  `;
}
