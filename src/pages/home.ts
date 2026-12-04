import arrow from 'lucide/icons/arrow-up-right.svg?raw';
import { site } from '../config/site';
import { pagePath, type PageRepository } from '../data/page-repository';
import { escapeHtml as html } from '../utils/html';
import { imageCredit } from '../components/image-credit';
import { bindHomePanorama, panoramaSection } from '../components/home-panorama';
import { atlasMap, atlasWaterLayer, bindAtlasMap } from '../components/atlas-map';
import { territoryImages } from '../data/home';
import '../styles/home.css';

const layers = [
  { name: 'Cerrado', title: 'O Cerrado muda de forma.', copy: 'Campos, savanas e matas compõem um mosaico. Nas veredas, a presença de água no solo favorece uma vegetação diferente da que cresce nos terrenos mais secos.', image: territoryImages.jalapao },
  { name: 'Águas', title: 'A água desenha o território.', copy: 'Vista do espaço, a rede de canais no norte da Ilha do Bananal ajuda a entender como a água atravessa e conecta diferentes partes da paisagem.', image: territoryImages.bananal },
  { name: 'Uso da terra', title: 'A ocupação deixa marcas.', copy: 'A imagem de Palmas e do Lago do Lajeado permite observar onde a cidade encontra a água e a vegetação. Imagens de outras datas ajudam a acompanhar mudanças nessa ocupação.', image: territoryImages.palmas },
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
const contourDivider = `<div class="atlas-divider" aria-hidden="true">${terrainGraphic}</div>`;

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
      <div class="atlas-opening">
      <div class="atlas-opening-scene">
      ${panoramaSection(site.fullName)}
      <section class="shell atlas-editorial" aria-labelledby="atlas-editorial-title">
        <div class="editorial-copy">
          <p class="atlas-index">O Portal CITI</p>
          <h2 id="atlas-editorial-title" tabindex="-1">Informação em<br>um só lugar</h2>
          <p>O Portal CITI é um ambiente digital da ${site.university.name} (UFT). Organiza materiais de estudo, dados, iniciativas e ferramentas por tema. Reúne conteúdo próprio e referências a recursos de outras plataformas.</p>
          ${about ? `<a class="atlas-text-link" href="${pagePath(about)}">Sobre o CITI ${externalArrow}</a>` : ''}
        </div>
        <figure class="editorial-image">
          <div><img src="${import.meta.env.BASE_URL}panoramas/paisagem-previa.jpg" alt="Vista aérea com vegetação e áreas abertas" loading="lazy"></div>
          <figcaption>Vista aérea do panorama de abertura</figcaption>
        </figure>
        <div class="editorial-lines">${terrainGraphic}</div>
      </section>
      <div class="atlas-opening-sweep" aria-hidden="true">${terrainGraphic}</div>
      </div>
      </div>

      ${contourDivider}
      <section class="atlas-story" aria-labelledby="atlas-story-title">
        <div class="shell">
          <h2 id="atlas-story-title">Um território, várias camadas.</h2>
          <div class="story-layout">
            <figure class="story-stage">
              <div class="story-frame">
                ${layers.map(({ image }, index) => `<img class="story-image" data-image="${index}" src="${image.src}" alt="" loading="lazy">`).join('')}
                ${atlasWaterLayer}
                ${terrainGraphic}
              </div>
              <figcaption><span data-story-label>${layers[0].image.place}</span><span data-story-credit>${imageCredit({ ...layers[0].image, caption: layers[0].image.credit })}</span></figcaption>
              <div class="story-progress"><span></span></div>
            </figure>
            <ol class="story-chapters">
              ${layers.map(({ name, title, copy, image }, index) => `
                <li class="story-chapter" data-chapter="${index}">
                  <span class="atlas-index">0${index + 1} / ${name}</span>
                  <h3>${html(title)}</h3>
                  <p>${copy}</p>
                  ${index === 1 ? `<a class="atlas-text-link story-link" href="#atlas-map">Comparar mapa e satélite ${externalArrow}</a>` : ''}
                  <figure class="story-fallback"><img src="${image.src}" alt="${image.alt}" loading="lazy"><figcaption>${imageCredit(image)}</figcaption></figure>
                </li>`).join('')}
            </ol>
          </div>
        </div>
      </section>
      ${atlasMap}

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

      ${courses ? `${contourDivider}<section class="atlas-courses" aria-labelledby="atlas-courses-title">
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

      ${projects || courses ? `${contourDivider}<section class="atlas-close" aria-labelledby="atlas-close-title">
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
  const cleanupPanorama = bindHomePanorama(home.querySelector<HTMLElement>('.atlas-panorama')!);
  const cleanupMap = bindAtlasMap(home);
  home.querySelector('[data-explore]')!.addEventListener('click', () => {
    const heading = home.querySelector<HTMLElement>('#atlas-editorial-title')!;
    if (!home.dispatchEvent(new Event('atlas-explore', { cancelable: true }))) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
  let cleanup: (() => void) | undefined;
  let idle: number | undefined;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    void import('../utils/atlas-motion').then(({ animateAtlas }) => {
      if (!home.isConnected) return;
      const start = () => {
        if (home.isConnected) cleanup = animateAtlas(home, layers.map(({ image }) => ({
          place: image.place, credit: imageCredit({ ...image, caption: image.credit }),
        })));
      };
      if ('requestIdleCallback' in window) {
        idle = window.requestIdleCallback(start, { timeout: 700 });
      } else {
        start();
      }
    }).catch((error: unknown) => console.error('Falha ao carregar a animação do atlas.', error));
  }
  return () => {
    cleanupPanorama();
    cleanupMap();
    if (idle !== undefined) window.cancelIdleCallback(idle);
    cleanup?.();
  };
}
