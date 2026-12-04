import { site } from '../config/site';
import { imageCredit } from '../components/image-credit';
import { pagePath, type PageRepository } from '../data/page-repository';
import type { ContentBlock, EditorialPage } from '../types/page';
import { escapeHtml as html } from '../utils/html';
import '../styles/about.css';

function renderBlock(block: ContentBlock, index: number, pages: PageRepository): string {
  const id = `editorial-section-${index}`;
  const heading = `<h2 class="section-title" id="${id}">${html(block.title)}</h2>`;
  const lead = block.description ? `<p class="section-lead">${html(block.description)}</p>` : '';

  if (block.type === 'callout') {
    const links = block.actions.flatMap(({ pageId, label }) => {
      const page = pages.findById(pageId);
      return page ? [{ path: pagePath(page), label }] : [];
    });
    if (!links.length) return '';
    return `<section class="portal-callout" aria-labelledby="${id}">
      <div class="shell section-space">
        ${heading}${lead}
        <div class="portal-actions">${links.map(({ path, label }, index) =>
          `<a class="btn portal-button ${index === 0 ? 'portal-button-accent' : 'portal-button-outline'}" href="${path}">${html(label)}</a>`).join('')}</div>
      </div>
    </section>`;
  }

  if (block.type === 'points') {
    return `<section class="shell section-space about-purpose" aria-labelledby="${id}">
      <div>${heading}${lead}</div>
      ${block.items.length ? `<ul class="about-list">${block.items.map((item) => `<li>${html(item)}</li>`).join('')}</ul>` : ''}
    </section>`;
  }

  const definitions = `<dl class="about-definition ${block.description ? 'about-areas' : ''}">
    ${block.items.map(({ term, definition }) => `<div><dt>${html(term)}</dt><dd>${html(definition)}</dd></div>`).join('')}
  </dl>`;
  return block.description
    ? `<section class="shell section-space about-purpose" aria-labelledby="${id}"><div>${heading}${lead}</div>${definitions}</section>`
    : `<section class="about-principles" aria-labelledby="${id}"><div class="shell section-space">${heading}${definitions}</div></section>`;
}

export function renderEditorial(main: HTMLElement, page: EditorialPage, pages: PageRepository): void {
  document.title = `${page.navigationLabel ?? page.title} | ${site.name}`;
  const image = page.image;
  main.innerHTML = `
    <div class="about">
      <section class="about-opening" aria-labelledby="editorial-title">
        <div class="shell">
          <nav class="breadcrumb" aria-label="Localização">
            <ol><li><a href="/">Início</a></li><li aria-current="page">${html(page.navigationLabel ?? page.title)}</li></ol>
          </nav>
          <div class="about-intro${image ? '' : ' about-intro-text'}">
            <div>
              ${page.eyebrow ? `<p class="eyebrow">${html(page.eyebrow)}</p>` : ''}
              <h1 id="editorial-title">${html(page.title)}</h1>
              ${page.lead ? `<p class="section-lead">${html(page.lead)}</p>` : ''}
              <p>${html(page.description)}</p>
            </div>
            ${image ? `<figure>
              <img src="${html(image.src)}" alt="${html(image.alt)}" fetchpriority="high">
              ${image.caption ? `<figcaption>${imageCredit(image)}</figcaption>` : ''}
            </figure>` : ''}
          </div>
        </div>
      </section>
      ${page.blocks.map((block, index) => renderBlock(block, index, pages)).join('')}
    </div>`;
}
