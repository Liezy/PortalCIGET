import arrow from 'lucide/icons/arrow-up-right.svg?raw';
import down from 'lucide/icons/arrow-down.svg?raw';
import { site } from '../config/site';
import { pagePath, type PageRepository } from '../data/page-repository';
import { escapeHtml as html } from '../utils/html';
import { imageCredit } from '../components/image-credit';
import { territoryImages } from '../data/home';
import '../styles/home.css';

const layers = [
  { name: 'Território', title: 'Observe o território', copy: 'Imagens de satélite mostram como rios, áreas urbanas e atividades rurais ocupam o espaço. Comparar datas ajuda a identificar mudanças.', image: territoryImages.palmas },
  { name: 'Dados', title: 'Combine informações', copy: 'Sobrepor mapas de uso da terra e indicadores econômicos ajuda a comparar regiões e investigar relações entre atividade produtiva e mudanças na paisagem.', image: territoryImages.bananal },
  { name: 'Conhecimento', title: 'Coloque em prática', copy: 'Métodos de análise e visualização ajudam a formular perguntas, testar interpretações e comunicar o que os dados mostram.', image: territoryImages.jalapao },
];

function contours(): string {
  const lines = Array.from({ length: 16 }, (_, ring) => {
    const radius = 42 + ring * 12;
    const points = Array.from({ length: 72 }, (_, index) => {
      const angle = index * Math.PI / 36;
      const ripple = 1 + .17 * Math.sin(angle * 3 + ring * .045) + .1 * Math.cos(angle * 5 - .7);
      const x = 330 + Math.cos(angle) * radius * ripple * 1.22 + ring * 2;
      const y = 300 + Math.sin(angle) * radius * ripple;
      return `${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    return `<path d="M${points.join('L')}Z" vector-effect="non-scaling-stroke"/>`;
  });
  return `<svg class="terrain-contours" viewBox="0 0 720 600" fill="none" aria-hidden="true">${lines.join('')}</svg>`;
}

const externalArrow = `<span aria-hidden="true" class="atlas-arrow">${arrow}</span>`;
const terrainGraphic = contours();

export function renderHome(main: HTMLElement, pageRepository: PageRepository): () => void {
  const about = pageRepository.findById('about');
  const projects = pageRepository.findById('projects');
  const courses = pageRepository.findById('courses');
  const featuredProjects = projects && projects.layout !== 'editorial'
    ? pageRepository.itemsFor(projects).filter(({ featured }) => featured) : [];
  const featuredCourses = courses && courses.layout !== 'editorial'
    ? pageRepository.itemsFor(courses).filter(({ featured }) => featured) : [];
  document.title = site.name;
  main.innerHTML = `
    <div class="atlas-home">
      <section class="atlas-hero" aria-labelledby="atlas-title">
        <div class="hero-photo"><img src="${territoryImages.palmas.src}" alt="" fetchpriority="high"></div>
        <div class="hero-terrain">${terrainGraphic}</div>
        <div class="shell atlas-hero-content">
          <p class="atlas-index">${site.fullName}</p>
          <h1 id="atlas-title"><span><b>Inteligência</b></span><span><b>territorial<span class="atlas-dot">.</span></b></span></h1>
          <div class="atlas-hero-foot">
            <p>Um portal da UFT para consultar informações, conhecer iniciativas e acessar recursos de análise territorial.</p>
            <button type="button" class="atlas-action" data-explore>Conheça o portal <span aria-hidden="true">${down}</span></button>
            <small>${territoryImages.palmas.place}<br>${imageCredit({ ...territoryImages.palmas, caption: territoryImages.palmas.credit })}</small>
          </div>
        </div>
      </section>

      <section class="shell atlas-editorial" aria-labelledby="atlas-editorial-title">
        <div class="editorial-copy">
          <p class="atlas-index">O Portal CIGET</p>
          <h2 id="atlas-editorial-title" tabindex="-1">Informação em<br>um só lugar</h2>
          <p>O Portal CIGET é um ambiente digital da ${site.university.name} (UFT). Organiza materiais de estudo, dados, iniciativas e ferramentas por tema. Reúne conteúdo próprio e referências a recursos de outras plataformas.</p>
          ${about ? `<a class="atlas-text-link" href="${pagePath(about)}">Sobre o CIGET ${externalArrow}</a>` : ''}
        </div>
        <figure class="editorial-image">
          <div><img src="${territoryImages.jalapao.src}" alt="${territoryImages.jalapao.alt}" loading="lazy"></div>
          <figcaption>${imageCredit(territoryImages.jalapao)}</figcaption>
        </figure>
        <div class="editorial-lines">${terrainGraphic}</div>
      </section>

      <section class="atlas-story" aria-labelledby="atlas-story-title">
        <div class="shell">
          <h2 id="atlas-story-title">Um território, várias camadas.</h2>
          <div class="story-layout">
            <figure class="story-stage" aria-hidden="true">
              <div class="story-frame">
                ${layers.map(({ image }, index) => `<img class="story-image" data-image="${index}" src="${image.src}" alt="" loading="lazy">`).join('')}
                ${terrainGraphic}
              </div>
              <figcaption><span data-story-label>${layers[0].image.place}</span><span data-story-credit>${layers[0].image.credit}</span></figcaption>
              <div class="story-progress"><span></span></div>
            </figure>
            <ol class="story-chapters">
              ${layers.map(({ name, title, copy, image }, index) => `
                <li class="story-chapter" data-chapter="${index}">
                  <span class="atlas-index">0${index + 1} / ${name}</span>
                  <h3>${html(title)}</h3>
                  <p>${copy}</p>
                  <figure class="story-fallback"><img src="${image.src}" alt="${image.alt}" loading="lazy"><figcaption>${imageCredit(image)}</figcaption></figure>
                </li>`).join('')}
            </ol>
          </div>
        </div>
      </section>

      ${pageRepository.isEmpty ? '<p class="shell section-space" role="status">Nenhuma página publicada para consulta.</p>' : ''}

      ${projects ? `<section class="shell atlas-projects" aria-labelledby="atlas-projects-title">
        <div class="atlas-section-heading">
          <div><h2 id="atlas-projects-title">Projetos e soluções</h2><p>Mapas, painéis e ferramentas para consultar dados e acompanhar mudanças no território.</p></div>
          <a class="atlas-text-link" href="${pagePath(projects)}">Ver todos os projetos ${externalArrow}</a>
        </div>
        <div class="project-spread">
          ${featuredProjects.map(({ image, category, title, slug, description }) => `
            <article><a href="${pagePath(projects)}/${slug}">
              <div class="project-picture"><img src="${html(image.src)}" alt="" loading="lazy">${externalArrow}</div>
              <p class="atlas-index">${html(category)}</p><h3>${html(title)}</h3><p>${html(description)}</p>
            </a></article>`).join('')}
        </div>
      </section>` : ''}

      ${courses ? `<section class="atlas-courses" aria-labelledby="atlas-courses-title">
        <div class="shell course-layout">
          <div><h2 id="atlas-courses-title">Capacitações</h2><p>Percursos de estudo em geoprocessamento e análise de dados. Abra um item para consultar o conteúdo.</p>
            <a class="atlas-text-link" href="${pagePath(courses)}">Ver catálogo completo ${externalArrow}</a>
          </div>
          <div>
            ${featuredCourses.map(({ title, category, description, slug }) => `
              <details class="course-entry"><summary><span><small>${html(category)}</small><strong>${html(title)}</strong></span><span class="course-plus" aria-hidden="true"></span></summary>
                <p>${html(description)}</p><a class="atlas-text-link" href="${pagePath(courses)}/${slug}">Detalhes da capacitação ${externalArrow}</a>
              </details>`).join('')}
          </div>
        </div>
      </section>` : ''}

      ${projects || courses ? `<section class="atlas-close" aria-labelledby="atlas-close-title">
        ${terrainGraphic}
        <div class="shell">
          <h2 id="atlas-close-title">Explore os<br>catálogos</h2>
          <div class="atlas-close-actions">
            ${projects ? `<a class="atlas-action" href="${pagePath(projects)}">Projetos e soluções ${externalArrow}</a>` : ''}
            ${courses ? `<a class="atlas-text-link" href="${pagePath(courses)}">Capacitações ${externalArrow}</a>` : ''}
          </div>
        </div>
      </section>` : ''}
    </div>`;

  const home = main.firstElementChild as HTMLElement;
  home.querySelector('[data-explore]')!.addEventListener('click', () => {
    const heading = home.querySelector<HTMLElement>('#atlas-editorial-title')!;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
  let cleanup: (() => void) | undefined;
  let idle: number | undefined;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    void import('../utils/atlas-motion').then(({ animateAtlas }) => {
      if (!home.isConnected) return;
      const start = () => {
        if (home.isConnected) cleanup = animateAtlas(home, layers.map(({ image }) => image));
      };
      if ('requestIdleCallback' in window) {
        idle = window.requestIdleCallback(start, { timeout: 700 });
      } else {
        start();
      }
    }).catch((error: unknown) => console.error('Falha ao carregar a animação do atlas.', error));
  }
  return () => {
    if (idle !== undefined) window.cancelIdleCallback(idle);
    cleanup?.();
  };
}
