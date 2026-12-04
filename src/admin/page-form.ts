import type { SupabaseClient } from '@supabase/supabase-js';
import type { ContentImage } from '../types/catalog';
import type { AdminPage, PageSettings } from '../services/admin-pages';
import { resolveImageSource, safeHttpUrl } from '../services/page-service';
import { escapeHtml as html } from '../utils/html';
import { isReservedPageSlug, slugFromTitle, slugPattern } from '../utils/page-slug';
import { layouts, statuses } from './page-labels';
import { bindMediaPicker } from './media-picker';

export function statusOptions(selected?: PageSettings['status']): string {
  return Object.entries(statuses).map(([value, label]) =>
    `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`).join('');
}

export function pageForm(client: SupabaseClient, page: AdminPage | undefined, nextOrder: number) {
  const form = document.createElement('form');
  const image = page?.image;
  form.innerHTML = `<h2 id="page-dialog-title">${page ? 'Editar página' : 'Nova página'}</h2>
    <div class="page-form-grid">
      <label>Título<input class="input" name="title" value="${html(page?.title ?? '')}" required autofocus></label>
      <label>Slug<input class="input" name="slug" value="${html(page?.slug ?? '')}" required aria-describedby="slug-hint" spellcheck="false">
        <small id="slug-hint">Use letras minúsculas, números e hífens.</small></label>
      <label class="page-wide">Descrição<textarea class="textarea" name="description" rows="3">${html(page?.description ?? '')}</textarea></label>
      <fieldset class="page-wide"><legend>Layout</legend><div class="page-layouts">
        ${Object.entries(layouts).map(([name, { label, description }]) => `<label>
          <input type="radio" class="radio radio-primary radio-sm" name="layout" value="${name}" required ${name === (page?.layout ?? 'catalog') ? 'checked' : ''}>
          <span class="page-layout-preview" data-layout="${name}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <strong>${label}</strong><small>${description}</small>
        </label>`).join('')}
      </div></fieldset>
      <label>Status<select class="select" name="status">${statusOptions(page?.status ?? 'draft')}</select></label>
      <label>Ordem de exibição<input class="input" name="display_order" type="number" min="0" max="2147483647" step="1" required value="${page?.display_order ?? nextOrder}"></label>
      <label class="page-wide page-navbar-switch"><input class="checkbox checkbox-primary" name="show_in_navbar" type="checkbox" ${page?.show_in_navbar ? 'checked' : ''}> Exibir na navegação quando publicada</label>
      <label class="page-wide">Rótulo na navegação <small>Se vazio, será usado o título da página.</small>
        <input class="input" name="navigation_label" value="${html(page?.navigation_label ?? '')}"></label>
    </div>
    <details class="page-editorial">
      <summary>Texto e imagem do layout editorial</summary>
      <div class="page-form-grid">
        <label>Antetítulo<input class="input" name="eyebrow" value="${html(page?.eyebrow ?? '')}"></label>
        <label>Texto de abertura<input class="input" name="lead" value="${html(page?.lead ?? '')}"></label>
        <label>Origem da imagem<input class="input" name="image_src" value="${html(image?.src ?? '')}" placeholder="https://…" aria-describedby="image-hint">
          <small id="image-hint">URL HTTP(S), referência asset: ou caminho storage:.</small></label>
        <label>Texto alternativo<input class="input" name="image_alt" value="${html(image?.alt ?? '')}"></label>
        <label>Legenda<input class="input" name="image_caption" value="${html(image?.caption ?? '')}"></label>
        <label>URL dos créditos<input class="input" name="image_credit" value="${html(image?.creditUrl ?? '')}"></label>
        <label>Nome da licença<input class="input" name="license_label" value="${html(image?.license?.label ?? '')}"></label>
        <label>URL da licença<input class="input" name="license_url" value="${html(image?.license?.url ?? '')}"></label>
      </div>
    </details>
    <p data-dialog-error role="alert" class="admin-notice is-error" hidden></p>
    <div class="page-dialog-actions"><button class="btn btn-ghost" type="button" data-cancel>Cancelar</button>
      <button class="btn btn-primary" type="submit">Salvar página</button></div>`;

  bindMediaPicker(client, form);
  const title = form.querySelector<HTMLInputElement>('[name=title]')!;
  const slug = form.querySelector<HTMLInputElement>('[name=slug]')!;
  let automatic = !page;
  slug.addEventListener('input', () => { automatic = slug.value === ''; });
  title.addEventListener('input', () => { if (automatic) slug.value = slugFromTitle(title.value); });

  function read(fields: FormData): PageSettings {
    const value = (name: string) => String(fields.get(name) ?? '').trim();
    if (!value('title')) throw new Error('Informe o título da página.');
    if (!slugPattern.test(value('slug'))) throw new Error('Informe um slug com letras minúsculas, números e hífens simples.');
    if (isReservedPageSlug(value('slug'))) throw new Error('Este slug é reservado pelo portal.');

    const source = value('image_src');
    const alt = value('image_alt');
    const caption = value('image_caption');
    const credit = value('image_credit');
    const licenseLabel = value('license_label');
    const licenseUrl = value('license_url');
    let image: ContentImage | null = null;
    if (source) {
      if (!resolveImageSource(client, source)) throw new Error('Informe uma origem de imagem válida.');
      if (credit && !safeHttpUrl(credit)) throw new Error('Informe uma URL HTTP(S) válida para os créditos.');
      if ((licenseLabel || licenseUrl) && (!licenseLabel || !safeHttpUrl(licenseUrl))) {
        throw new Error('Informe o nome e uma URL HTTP(S) válida para a licença.');
      }
      image = {
        src: source,
        alt,
        caption: caption || undefined,
        creditUrl: credit || undefined,
        license: licenseLabel ? { label: licenseLabel, url: licenseUrl } : undefined,
      };
    } else if (alt || caption || credit || licenseLabel || licenseUrl) {
      throw new Error('Informe a origem da imagem ou limpe os campos associados.');
    }
    return {
      title: value('title'),
      slug: value('slug'),
      description: value('description'),
      layout: value('layout') as PageSettings['layout'],
      status: value('status') as PageSettings['status'],
      show_in_navbar: fields.has('show_in_navbar'),
      display_order: Number(value('display_order')),
      navigation_label: value('navigation_label') || null,
      eyebrow: value('eyebrow') || null,
      lead: value('lead') || null,
      image,
    };
  }
  return { form, read };
}
