import searchIcon from 'lucide/icons/search.svg?raw';
import externalIcon from 'lucide/icons/external-link.svg?raw';
import { imageCredit } from '../components/image-credit';
import { site } from '../config/site';
import { pagePath } from '../data/page-repository';
import type { ResourcePage } from '../types/page';
import { escapeHtml as html } from '../utils/html';
import type { Course, Project } from '../types/catalog';
import '../styles/catalog.css';

type Item = Course | Project;

function breadcrumb(path: string, title: string, detail?: string): string {
  return `<nav class="breadcrumb" aria-label="Localização"><ol>
    <li><a href="/">Início</a></li>
    ${detail ? `<li><a href="${path}">${html(title)}</a></li><li aria-current="page">${html(detail)}</li>` : `<li aria-current="page">${html(title)}</li>`}
  </ol></nav>`;
}

function itemMeta(item: Item): string {
  return 'type' in item ? item.type : item.modality;
}

function externalAccess(item: Item): string {
  const label = 'type' in item ? 'Acessar recurso original' : 'Acessar plataforma';
  const url = item.url && URL.canParse(item.url) ? new URL(item.url) : undefined;
  if (item.status === 'disponível' && url && ['https:', 'http:'].includes(url.protocol)) {
    const link = document.createElement('a');
    link.className = 'btn btn-primary';
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    link.setAttribute('aria-label', `${label} (link externo, abre em nova aba)`);
    return `${link.outerHTML}<span class="catalog-external" aria-hidden="true">${externalIcon} Link externo</span>`;
  }
  return `<button class="btn" disabled>${label}</button>
    <p class="catalog-access-note">Acesso externo indisponível.</p>`;
}

function renderDetail(main: HTMLElement, path: string, title: string, item: Item, query: URLSearchParams): void {
  document.title = `${item.title} | ${site.name}`;
  const facts = 'type' in item
    ? [['Tipo', item.type], ['Instituição responsável', item.institution]]
    : [['Modalidade', item.modality], ['Carga horária', item.hours ? `${item.hours} h` : undefined], ['Plataforma', item.platform]];
  const catalogLink = `${path}${query.size ? `?${query}` : ''}`;
  main.innerHTML = `<div class="catalog shell catalog-detail">
    ${breadcrumb(catalogLink, title, item.title)}
    <div class="catalog-detail-grid">
      <section>
        <p class="catalog-label">${html(item.category)}</p>
        <h1>${html(item.title)}</h1>
        <p class="catalog-lead catalog-resource-description">${html(item.description)}</p>
        <dl class="catalog-facts">
          ${facts.filter(([, value]) => value).map(([label, value]) => `<div><dt>${label}</dt><dd>${html(value ?? '')}</dd></div>`).join('')}
        </dl>
        <div class="catalog-access">${externalAccess(item)}</div>
      </section>
      <figure><img src="${html(item.image.src)}" alt="${html(item.image.alt)}">
        ${item.image.caption ? `<figcaption>${imageCredit(item.image)}</figcaption>` : ''}
      </figure>
    </div>
  </div>`;
}

const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim();

export function renderResources(main: HTMLElement, page: ResourcePage, items: readonly Item[], slug: string | undefined, query: URLSearchParams): boolean {
  const { title, description, layout } = page;
  const path = pagePath(page);
  const hasFilters = layout === 'catalog';
  if (slug) {
    const item = items.find((entry) => entry.slug === slug);
    if (!item) return false;
    renderDetail(main, path, title, item, query);
    return true;
  }

  const categories = [...new Set(items.map((item) => item.category))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const types = [...new Set(items.filter((item): item is Project => 'type' in item).map((item) => item.type))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  document.title = `${title} | ${site.name}`;
  main.innerHTML = `<div class="catalog">
    <section class="catalog-masthead"><div class="shell">
      ${breadcrumb(path, title)}
      <h1>${html(title)}</h1>
      <p class="catalog-lead">${html(description)}</p>
    </div></section>
    <section class="shell catalog-body" aria-label="Recursos da página">
      ${hasFilters ? `<form class="catalog-filters surface-card" role="search" aria-label="Pesquisar no catálogo">
        <label>Buscar por nome <span class="catalog-search"><span aria-hidden="true">${searchIcon}</span><input class="input" name="busca" type="search" placeholder="Digite um nome"></span></label>
        <label>Categoria <select class="select" name="categoria"><option value="">Todas as categorias</option>${categories.map((value) => `<option>${html(value)}</option>`).join('')}</select></label>
        ${types.length ? `<label>Tipo de recurso <select class="select" name="tipo"><option value="">Todos os tipos</option>${types.map((value) => `<option>${html(value)}</option>`).join('')}</select></label>` : ''}
        <button class="btn btn-ghost" type="reset">Limpar filtros</button>
      </form>` : ''}
      <p class="catalog-count" role="status"></p>
      <div class="catalog-results"></div>
    </section>
  </div>`;

  const form = main.querySelector<HTMLFormElement>('form');
  const search = form?.querySelector<HTMLInputElement>('input');
  const category = form?.querySelector<HTMLSelectElement>('[name="categoria"]');
  const type = form?.querySelector<HTMLSelectElement>('[name="tipo"]');
  const count = main.querySelector<HTMLElement>('.catalog-count')!;
  const results = main.querySelector<HTMLElement>('.catalog-results')!;
  if (search) search.value = query.get('busca') ?? '';
  if (category) category.value = categories.includes(query.get('categoria') ?? '') ? query.get('categoria')! : '';
  if (type && types.includes(query.get('tipo') ?? '')) type.value = query.get('tipo')!;

  function updateResults(updateUrl: boolean): void {
    const term = normalize(search?.value ?? '');
    const selected = items.filter((item) =>
      normalize(item.title).includes(term)
      && (!category?.value || item.category === category.value)
      && (!type?.value || itemMeta(item) === type.value));
    const filters = new URLSearchParams();
    const searchValue = search?.value.trim();
    if (searchValue) filters.set('busca', searchValue);
    if (category?.value) filters.set('categoria', category.value);
    if (type?.value) filters.set('tipo', type.value);
    const suffix = filters.size ? `?${filters}` : '';
    if (updateUrl) history.replaceState(history.state, '', `${path}${suffix}`);
    count.textContent = `${selected.length} ${selected.length === 1 ? 'resultado' : 'resultados'}`;
    results.innerHTML = selected.length ? `<ul class="${layout === 'list' ? 'catalog-list' : 'catalog-grid'}">
      ${selected.map((item) => `<li><article class="catalog-card surface-card">
        ${layout !== 'list' ? `<img src="${html(item.image.src)}" alt="${html(item.image.alt)}" loading="lazy">` : ''}
        <div class="catalog-card-body">
          <p class="catalog-label">${html(item.category)} · ${html(itemMeta(item))}</p>
          <h2><a href="${path}/${item.slug}${suffix}">${html(item.title)}</a></h2>
          <p>${html(item.description)}</p>
          ${item.status === 'disponível' && item.url ? '<span class="catalog-status" data-status="disponível">Acesso externo</span>' : ''}
        </div>
      </article></li>`).join('')}
    </ul>` : `<div class="catalog-empty surface-card"><h2>Nenhum resultado encontrado</h2>
      <p>${hasFilters ? 'Experimente outro nome ou ajuste os filtros.' : 'Nenhum recurso está listado nesta página.'}</p></div>`;
  }

  form?.addEventListener('submit', (event) => event.preventDefault());
  form?.addEventListener('input', () => updateResults(true));
  form?.addEventListener('reset', (event) => {
    event.preventDefault();
    if (search) search.value = '';
    if (category) category.value = '';
    if (type) type.value = '';
    updateResults(true);
    search?.focus();
  });
  updateResults(false);
  return true;
}
