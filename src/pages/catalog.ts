import searchIcon from 'lucide/icons/search.svg?raw';
import externalIcon from 'lucide/icons/external-link.svg?raw';
import { site } from '../config/site';
import { courses, projects } from '../data/catalog';
import type { Course, Project } from '../types/catalog';
import '../styles/catalog.css';

type Item = Course | Project;

export const catalogs = new Map<string, { title: string; description: string; items: Item[] }>([
  ['/capacitacoes', {
    title: 'Capacitações',
    description: 'Explore propostas de formação em geotecnologias, análise e visualização de dados.',
    items: courses,
  }],
  ['/projetos-e-solucoes', {
    title: 'Projetos e soluções',
    description: 'Conheça propostas de painéis, plataformas e ferramentas para interpretar dados e compreender o território.',
    items: projects,
  }],
]);

function breadcrumb(path: string, title: string, detail?: string): string {
  return `<nav class="catalog-crumb" aria-label="Localização"><ol>
    <li><a href="#/">Início</a></li>
    ${detail ? `<li><a href="${path}">${title}</a></li><li aria-current="page">${detail}</li>` : `<li aria-current="page">${title}</li>`}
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
    <p class="catalog-access-note">Acesso externo indisponível para este item.</p>`;
}

function renderDetail(main: HTMLElement, path: string, title: string, item: Item, query: URLSearchParams): void {
  document.title = `${item.title} | ${site.name}`;
  const facts = 'type' in item
    ? [['Tipo', item.type], ['Instituição responsável', item.institution]]
    : [['Modalidade proposta', item.modality], ['Carga horária', item.hours ? `${item.hours} h` : undefined], ['Plataforma', item.platform]];
  const catalogLink = `#${path}${query.size ? `?${query}` : ''}`;
  main.innerHTML = `<div class="catalog shell catalog-detail">
    ${breadcrumb(catalogLink, title, item.title)}
    <div class="catalog-detail-grid">
      <section>
        <p class="catalog-label">${item.category} · ${item.status}</p>
        <h1>${item.title}</h1>
        <p class="catalog-lead">${item.description}</p>
        <dl class="catalog-facts">
          ${facts.filter(([, value]) => value).map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
        </dl>
        <div class="catalog-access">${externalAccess(item)}</div>
      </section>
      <figure><img src="${item.image.src}" alt="${item.image.alt}">
        <figcaption>Imagem ilustrativa · NASA Earth Observatory</figcaption>
      </figure>
    </div>
  </div>`;
}

const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim();

export function renderCatalog(main: HTMLElement, path: string, slug: string | undefined, query: URLSearchParams): boolean {
  const catalog = catalogs.get(path);
  if (!catalog) return false;
  const { title, description, items } = catalog;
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
      ${breadcrumb(`#${path}`, title)}
      <h1>${title}</h1>
      <p class="catalog-lead">${description}</p>
    </div></section>
    <section class="shell catalog-body" aria-label="Itens do catálogo">
      <form class="catalog-filters" role="search" aria-label="Pesquisar no catálogo">
        <label>Buscar por nome <span class="catalog-search"><span aria-hidden="true">${searchIcon}</span><input class="input" name="busca" type="search" placeholder="Digite um nome"></span></label>
        <label>Categoria <select class="select" name="categoria"><option value="">Todas as categorias</option>${categories.map((value) => `<option>${value}</option>`).join('')}</select></label>
        ${types.length ? `<label>Tipo de recurso <select class="select" name="tipo"><option value="">Todos os tipos</option>${types.map((value) => `<option>${value}</option>`).join('')}</select></label>` : ''}
        <button class="btn btn-ghost" type="reset">Limpar filtros</button>
      </form>
      <p class="catalog-count" role="status"></p>
      <div class="catalog-results"></div>
    </section>
  </div>`;

  const form = main.querySelector<HTMLFormElement>('form')!;
  const search = form.querySelector<HTMLInputElement>('input')!;
  const category = form.querySelector<HTMLSelectElement>('[name="categoria"]')!;
  const type = form.querySelector<HTMLSelectElement>('[name="tipo"]');
  const count = main.querySelector<HTMLElement>('.catalog-count')!;
  const results = main.querySelector<HTMLElement>('.catalog-results')!;
  search.value = query.get('busca') ?? '';
  category.value = categories.includes(query.get('categoria') ?? '') ? query.get('categoria')! : '';
  if (type && types.includes(query.get('tipo') ?? '')) type.value = query.get('tipo')!;

  function updateResults(updateUrl: boolean): void {
    const term = normalize(search.value);
    const selected = items.filter((item) =>
      normalize(item.title).includes(term)
      && (!category.value || item.category === category.value)
      && (!type?.value || itemMeta(item) === type.value));
    const filters = new URLSearchParams();
    if (search.value.trim()) filters.set('busca', search.value.trim());
    if (category.value) filters.set('categoria', category.value);
    if (type?.value) filters.set('tipo', type.value);
    const suffix = filters.size ? `?${filters}` : '';
    if (updateUrl) history.replaceState(history.state, '', `#${path}${suffix}`);
    count.textContent = `${selected.length} ${selected.length === 1 ? 'resultado' : 'resultados'}`;
    results.innerHTML = selected.length ? `<ul class="catalog-grid">
      ${selected.map((item) => `<li><article class="catalog-card">
        <img src="${item.image.src}" alt="${item.image.alt}" loading="lazy">
        <div class="catalog-card-body">
          <p class="catalog-label">${item.category} · ${itemMeta(item)}</p>
          <h2><a href="#${path}/${item.slug}${suffix}">${item.title}</a></h2>
          <p>${item.description}</p>
          <span class="catalog-status">${item.status}</span>
        </div>
      </article></li>`).join('')}
    </ul>` : `<div class="catalog-empty"><h2>Nenhum resultado encontrado</h2>
      <p>Experimente outro nome ou ajuste os filtros.</p></div>`;
  }

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', () => updateResults(true));
  form.addEventListener('reset', (event) => {
    event.preventDefault();
    search.value = '';
    category.value = '';
    if (type) type.value = '';
    updateResults(true);
    search.focus();
  });
  updateResults(false);
  return true;
}
