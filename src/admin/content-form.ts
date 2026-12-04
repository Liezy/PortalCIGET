import type { SupabaseClient } from '@supabase/supabase-js';
import type { AdminPage } from '../services/admin-pages';
import type { AdminBlock, AdminItem } from '../services/admin-content';
import type { ContentImage } from '../types/catalog';
import { territoryImages } from '../data/home';
import { resolveImageSource, safeHttpUrl } from '../services/page-service';
import { escapeHtml as html } from '../utils/html';
import { slugFromTitle, slugPattern } from '../utils/page-slug';
import { statusOptions } from './page-form';
import { bindMediaPicker } from './media-picker';

const field = (name: string, label: string, value: string | number | null | undefined, attrs = '') =>
  `<label>${label}<input class="input" name="${name}" value="${html(String(value ?? ''))}" ${attrs}></label>`;
const textArea = (name: string, label: string, value: string | null | undefined) =>
  `<label class="page-wide">${label}<textarea class="textarea" name="${name}" rows="3">${html(value ?? '')}</textarea></label>`;
const option = (key: string, label: string, selected: string) =>
  `<option value="${html(key)}" ${key === selected ? 'selected' : ''}>${html(label)}</option>`;
const readFields = (form: HTMLFormElement) => {
  const fields = new FormData(form);
  return (name: string) => String(fields.get(name) ?? '').trim();
};

export function contentFields(record: AdminItem | AdminBlock | undefined, nextOrder: number): string {
  return field('title', 'Título', record?.title, 'required autofocus')
    + `<label>Status<select class="select" name="status">${statusOptions(record?.status ?? 'draft')}</select></label>`
    + textArea('description', 'Descrição', record?.description)
    + field('display_order', 'Ordem de exibição', record?.display_order ?? nextOrder, 'type="number" min="0" max="2147483647" step="1" required');
}

export function itemFields(item: AdminItem | undefined, defaultKind: AdminItem['kind']): string {
  const kind = item?.kind ?? defaultKind;
  return `<label>Tipo<select class="select" name="kind">${option('course', 'Curso', kind)}${option('project', 'Projeto ou solução', kind)}</select></label>
    ${field('slug', 'Slug', item?.slug, 'required spellcheck="false"')}
    ${field('category', 'Categoria', item?.category, 'required')}
    <fieldset class="page-wide page-form-grid" data-kind="course">
      ${field('modality', 'Modalidade', item?.modality, 'required placeholder="Ex.: Autoinstrucional"')}
      ${field('hours', 'Carga horária em horas', item?.hours, 'type="number" min="1" max="2147483647" step="1"')}
      ${field('platform', 'Plataforma', item?.platform)}
    </fieldset>
    <fieldset class="page-wide page-form-grid" data-kind="project">
      ${field('resource_type', 'Tipo de recurso', item?.resource_type, 'required placeholder="Ex.: Painel"')}
      ${field('institution', 'Instituição', item?.institution)}
    </fieldset>
    ${field('access_url', 'URL de acesso', item?.access_url, 'type="url"')}
    <label>Acesso<select class="select" name="availability">
      ${option('unavailable', 'Sem acesso disponível', item?.availability ?? 'unavailable')}
      ${option('available', 'Link disponível', item?.availability ?? 'unavailable')}
    </select></label>
    ${field('image_src', 'Imagem de capa', item?.image.src, 'required list="content-images" placeholder="URL HTTPS ou imagem do portal"')}
    <datalist id="content-images">${Object.entries(territoryImages).map(([key, image]) =>
      option('asset:' + key, image.place, '')).join('')}</datalist>
    ${field('image_alt', 'Texto alternativo da imagem', item?.image.alt)}
    ${field('image_caption', 'Legenda da imagem', item?.image.caption)}
    <label class="page-wide page-navbar-switch"><input class="checkbox checkbox-primary" name="featured"
      type="checkbox" ${item?.featured ? 'checked' : ''}> Destacar na página inicial quando publicado</label>`;
}

export function bindItemForm(client: SupabaseClient, form: HTMLFormElement, original?: AdminItem) {
  bindMediaPicker(client, form);
  const kind = form.querySelector<HTMLSelectElement>('[name=kind]')!;
  const title = form.querySelector<HTMLInputElement>('[name=title]')!;
  const slug = form.querySelector<HTMLInputElement>('[name=slug]')!;
  let automatic = !original;
  slug.addEventListener('input', () => { automatic = slug.value === ''; });
  title.addEventListener('input', () => { if (automatic) slug.value = slugFromTitle(title.value); });
  function syncKind(): void {
    for (const fields of form.querySelectorAll<HTMLFieldSetElement>('[data-kind]')) {
      fields.hidden = fields.dataset.kind !== kind.value;
      fields.disabled = fields.hidden;
    }
  }
  kind.addEventListener('change', syncKind);
  syncKind();
  return (): Omit<AdminItem, 'id'> => {
    const value = readFields(form);
    const source = value('image_src');
    const accessUrl = value('access_url');
    const availability = value('availability') as AdminItem['availability'];
    const course = kind.value === 'course';
    if (!value('title') || !value('category') || !(course ? value('modality') : value('resource_type'))) {
      throw new Error('Preencha o título, a categoria e a modalidade ou o tipo de recurso.');
    }
    if (!slugPattern.test(value('slug'))) throw new Error('Use letras minúsculas, números e hífens no slug.');
    if (!resolveImageSource(client, source)) throw new Error('Informe uma imagem do portal ou uma URL HTTP(S) válida.');
    if ((accessUrl && !safeHttpUrl(accessUrl)) || (!accessUrl && availability === 'available')) {
      throw new Error('Informe uma URL HTTP(S) válida para disponibilizar o link.');
    }
    const asset: ContentImage | undefined = Object.entries(territoryImages).find(([key]) => `asset:${key}` === source)?.[1];
    const existingImage = source === original?.image.src ? original.image : undefined;
    return {
      kind: kind.value as AdminItem['kind'], title: value('title'), slug: value('slug'),
      description: value('description'), category: value('category'),
      status: value('status') as AdminItem['status'], display_order: Number(value('display_order')),
      access_url: accessUrl || null, availability,
      featured: new FormData(form).has('featured'),
      image: {
        ...existingImage, src: source,
        alt: value('image_alt') || asset?.alt || '',
        caption: value('image_caption') || asset?.caption || undefined,
        creditUrl: existingImage?.creditUrl ?? asset?.creditUrl,
        license: existingImage?.license ?? asset?.license,
      },
      modality: course ? value('modality') : null,
      hours: course && value('hours') ? Number(value('hours')) : null,
      platform: course ? value('platform') || null : null,
      resource_type: course ? null : value('resource_type'),
      institution: course ? null : value('institution') || null,
    };
  };
}

const blockKinds = { points: 'Texto e tópicos', definitions: 'Definições', callout: 'Links para páginas' } as const;

export function blockFields(block?: AdminBlock): string {
  return `<label>Formato<select name="kind" class="select">${Object.entries(blockKinds).map(([key, label]) =>
    option(key, label, block?.kind ?? 'points')).join('')}</select></label>
    <fieldset class="page-wide content-payload">
      <legend data-payload-label></legend>
      <div data-payload></div>
      <button type="button" class="btn btn-outline btn-sm" data-add-entry>Adicionar linha</button>
    </fieldset>`;
}

export function bindBlockForm(form: HTMLFormElement, pages: AdminPage[], original?: AdminBlock) {
  const kind = form.querySelector<HTMLSelectElement>('[name=kind]')!;
  const rows = form.querySelector<HTMLElement>('[data-payload]')!;
  const label = form.querySelector<HTMLElement>('[data-payload-label]')!;
  const drafts = new Map<string, unknown[]>([[original?.kind ?? 'points', (original?.payload as unknown[] | undefined) ?? []]]);
  let activeKind = kind.value;

  function append(raw?: unknown): void {
    const data = raw as Partial<{ term: string; definition: string; pageId: string; label: string }> | undefined;
    const row = document.createElement('div');
    row.className = 'content-payload-row page-form-grid';
    const target = data?.pageId ?? '';
    const options = [
      option('', 'Selecione uma página', target),
      ...pages.map((page) => option(page.id, page.title, target)),
      ...(target && !pages.some((page) => page.id === target) ? [option(target, 'Página removida ou indisponível', target)] : []),
    ].join('');
    row.innerHTML = (activeKind === 'points' ? field('point', 'Tópico', typeof raw === 'string' ? raw : '', 'required')
      : activeKind === 'definitions' ? field('term', 'Termo', data?.term, 'required') + field('definition', 'Definição', data?.definition, 'required')
        : field('label', 'Texto do link', data?.label, 'required')
          + `<label>Página de destino<select class="select" name="pageId" required>${options}</select></label>`)
      + '<button type="button" class="btn btn-ghost btn-sm page-delete" data-remove-entry>Remover linha</button>';
    row.querySelector('[data-remove-entry]')!.addEventListener('click', () => row.remove());
    rows.append(row);
  }

  function entries(): unknown[] {
    return [...rows.children].map((row) => {
      const fieldValue = (name: string) => row.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`)!.value.trim();
      if (activeKind === 'points') return fieldValue('point');
      if (activeKind === 'definitions') return { term: fieldValue('term'), definition: fieldValue('definition') };
      return { pageId: fieldValue('pageId'), label: fieldValue('label') };
    });
  }

  function draw(): void {
    label.textContent = activeKind === 'points' ? 'Tópicos opcionais' : blockKinds[activeKind as AdminBlock['kind']];
    rows.replaceChildren();
    drafts.get(activeKind)?.forEach(append);
  }
  kind.addEventListener('change', () => {
    drafts.set(activeKind, entries());
    activeKind = kind.value;
    draw();
  });
  form.querySelector('[data-add-entry]')!.addEventListener('click', () => {
    append();
    rows.lastElementChild?.querySelector('input')?.focus();
  });
  draw();
  return (): Omit<AdminBlock, 'id'> => {
    const value = readFields(form);
    const payload = entries();
    if (!value('title')) throw new Error('Informe o título do bloco.');
    if ((activeKind !== 'points' && !payload.length) || payload.some((entry) =>
      typeof entry === 'string' ? !entry : Object.values(entry as Record<string, string>).some((part) => !part))) {
      throw new Error('Preencha os campos das linhas adicionadas.');
    }
    if (activeKind === 'points' && !payload.length && !value('description')) throw new Error('Escreva um texto ou adicione um tópico.');
    return {
      kind: activeKind as AdminBlock['kind'], title: value('title'),
      description: activeKind === 'definitions' ? value('description') || null : value('description'),
      payload, status: value('status') as AdminBlock['status'], display_order: Number(value('display_order')),
    };
  };
}
