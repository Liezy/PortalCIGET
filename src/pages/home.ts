import mapIcon from 'lucide/icons/map.svg?raw';
import chartIcon from 'lucide/icons/chart-no-axes-column.svg?raw';
import bookIcon from 'lucide/icons/book-open.svg?raw';
import layersIcon from 'lucide/icons/layers.svg?raw';
import { site } from '../config/site';
import { courses, projects } from '../data/catalog';
import { territoryImages } from '../data/home';
import '../styles/home.css';

const pillars = [
  { icon: mapIcon, title: 'Inteligência territorial', description: 'Ler o território em diferentes escalas, relacionando mapas, paisagens e atividades econômicas.' },
  { icon: chartIcon, title: 'Análise de dados', description: 'Organizar indicadores e transformar conjuntos de dados em informações que possam ser interpretadas.' },
  { icon: bookIcon, title: 'Capacitação', description: 'Reunir percursos de formação em geotecnologias, análise e visualização.' },
  { icon: layersIcon, title: 'Soluções tecnológicas', description: 'Facilitar a descoberta de painéis, ferramentas geográficas e plataformas especializadas.' },
];

export function renderHome(main: HTMLElement): void {
  document.title = site.name;
  main.innerHTML = `
    <div class="home">
      <section class="home-hero" aria-labelledby="home-title">
        <img class="home-hero-image" src="${territoryImages.cerrado.src}" alt="" fetchpriority="high">
        <div class="shell home-hero-inner">
          <p class="home-kicker">${site.fullName}</p>
          <h1 id="home-title">Inteligência territorial, conhecimento e inovação.</h1>
          <p class="home-hero-lead">Capacitações, projetos e ferramentas para compreender o território e trabalhar com informações geográficas e econômicas.</p>
          <div class="home-actions">
            <a class="btn home-button home-button-light" href="#/projetos-e-solucoes">Explorar projetos</a>
            <a class="btn home-button home-button-outline" href="#/sobre">Conhecer o portal</a>
          </div>
        </div>
        <small class="home-image-credit">Serra de Caldas, GO · NASA Earth Observatory / Landsat</small>
      </section>

      <section class="shell home-section home-overview" aria-labelledby="home-overview-title">
        <div>
          <p class="home-kicker">Sobre a iniciativa</p>
          <h2 id="home-overview-title">O que é o Portal CIGET?</h2>
          <p class="home-lead">O Portal CIGET é uma proposta de ponto de acesso a recursos de inteligência geográfica, econômica e territorial.</p>
          <p>Em um mesmo ambiente, reúne a apresentação de cursos, projetos, mapas e painéis, com caminhos para consultar os recursos em suas plataformas de origem.</p>
        </div>
        <figure class="home-composition">
          <img src="${territoryImages.para.src}" alt="${territoryImages.para.alt}" loading="lazy">
          <img src="${territoryImages.amazonia.src}" alt="${territoryImages.amazonia.alt}" loading="lazy">
          <figcaption>Observação da Amazônia por satélite · NASA Earth Observatory</figcaption>
        </figure>
      </section>

      <section class="home-pillar-section" aria-labelledby="home-pillars-title">
        <div class="shell home-section">
          <h2 id="home-pillars-title">Conhecimento e tecnologia conectados</h2>
          <ul class="home-pillars">
            ${pillars.map(({ icon, title, description }) => `
              <li>
                <span aria-hidden="true">${icon}</span>
                <h3>${title}</h3>
                <p>${description}</p>
              </li>`).join('')}
          </ul>
        </div>
      </section>

      <section class="shell home-section" aria-labelledby="home-projects-title">
        <div class="home-section-heading">
          <div>
            <h2 id="home-projects-title">Projetos e soluções</h2>
            <p class="home-lead">Exemplos demonstrativos de como mapas e dados podem apoiar a análise do território.</p>
          </div>
          <a class="home-text-link" href="#/projetos-e-solucoes">Ver catálogo de projetos e soluções</a>
        </div>
        <div class="home-projects">
          ${projects.filter((project) => project.featured).map(({ image, category, title, description }) => `
            <article class="home-project">
              <img src="${image.src}" alt="${image.alt}" loading="lazy">
              <div>
                <p class="home-kicker">${category}</p>
                <h3>${title}</h3>
                <p>${description}</p>
              </div>
            </article>`).join('')}
        </div>
      </section>

      <section class="home-training" aria-labelledby="home-training-title">
        <div class="shell home-section home-training-inner">
          <div>
            <h2 id="home-training-title">Capacitações</h2>
            <p class="home-lead">Exemplos de formação em análise de dados, geoprocessamento e sistemas de informação geográfica.</p>
            <a class="home-text-link" href="#/capacitacoes">Ver catálogo de capacitações</a>
          </div>
          <ul class="home-course-list">
            ${courses.filter((course) => course.featured).map(({ title, category }) => `
              <li><span class="home-kicker">${category}</span><h3>${title}</h3></li>`).join('')}
          </ul>
        </div>
      </section>

      <section class="home-callout" aria-labelledby="home-callout-title">
        <div class="shell home-section">
          <h2 id="home-callout-title">Um portal. Diferentes possibilidades.</h2>
          <p class="home-lead">Explore propostas de formação, ferramentas de informação geográfica e soluções para trabalhar com dados territoriais.</p>
          <div class="home-actions">
            <a class="btn home-button home-button-light" href="#/capacitacoes">Explorar capacitações</a>
            <a class="btn home-button home-button-outline" href="#/projetos-e-solucoes">Ver projetos e soluções</a>
          </div>
        </div>
      </section>
    </div>
  `;
}
