import type { SupabaseClient } from '@supabase/supabase-js';
import { AdminSessionExpired } from '../services/admin-service';
import { listAdminImages, mediaPageSize } from '../services/admin-media';
import { resolveImageSource } from '../services/page-service';
import { escapeHtml as html } from '../utils/html';
import '../styles/admin-media.css';

let nextPickerId = 0;

export function bindMediaPicker(client: SupabaseClient, form: HTMLFormElement): void {
  const source = form.querySelector<HTMLInputElement>('[name=image_src]')!;
  const picker = document.createElement('div');
  picker.className = 'page-wide media-picker';
  const panelId = `form-media-library-${++nextPickerId}`;
  picker.innerHTML = `<div class="media-picker-head">
    <img data-media-selected alt="" width="112" height="70" hidden>
    <button type="button" class="btn btn-outline btn-sm" aria-expanded="false" aria-controls="${panelId}">Escolher da biblioteca</button>
  </div>
  <section id="${panelId}" class="media-picker-panel" aria-label="Imagens da biblioteca" hidden></section>
  <p data-picker-status class="sr-only" role="status"></p>`;
  source.closest('label')!.after(picker);
  const toggle = picker.querySelector('button')!;
  const preview = picker.querySelector<HTMLImageElement>('img')!;
  const panel = picker.querySelector<HTMLElement>('section')!;
  const status = picker.querySelector<HTMLElement>('[data-picker-status]')!;
  let offset = 0;
  let revision = 0;

  function previewSource(): void {
    const url = resolveImageSource(client, source.value.trim());
    preview.hidden = !url;
    if (url) preview.src = url;
    else preview.removeAttribute('src');
  }

  function collapse(): void {
    revision++;
    panel.hidden = true;
    panel.removeAttribute('aria-busy');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = 'Escolher da biblioteca';
  }

  async function load(moveFocus = false): Promise<void> {
    const request = ++revision;
    panel.setAttribute('aria-busy', 'true');
    panel.innerHTML = '<p role="status">Carregando imagens…</p>';
    try {
      const { images, more } = await listAdminImages(client, offset);
      if (!form.isConnected || request !== revision || panel.hidden) return;
      panel.innerHTML = images.length
        ? `<div class="media-picker-grid">${images.map(({ name, reference, publicUrl }) => `
            <button type="button" data-media-choice="${html(reference)}" aria-pressed="${source.value.trim() === reference}">
              <img src="${html(publicUrl)}" alt="" loading="lazy" decoding="async">
              <span>${html(name)}</span>
            </button>`).join('')}</div>`
        : '<p>Nenhuma imagem encontrada nesta página da biblioteca.</p>';
      if (offset || more) {
        panel.insertAdjacentHTML('beforeend', `<nav class="media-pagination" aria-label="Páginas da biblioteca">
          <button type="button" class="btn btn-outline btn-sm" data-media-step="-1" ${offset ? '' : 'disabled'}>Anterior</button>
          <span>Página ${offset / mediaPageSize + 1}</span>
          <button type="button" class="btn btn-outline btn-sm" data-media-step="1" ${more ? '' : 'disabled'}>Próxima</button>
        </nav>`);
      }
      if (moveFocus) (panel.querySelector<HTMLButtonElement>('button:not(:disabled)') ?? toggle).focus();
    } catch (error) {
      if (!form.isConnected || request !== revision || panel.hidden) return;
      panel.innerHTML = error instanceof AdminSessionExpired
        ? '<p role="alert">Sua sessão expirou. Entre novamente para acessar a biblioteca.</p>'
        : '<p role="alert">Não foi possível carregar a biblioteca.</p><button type="button" class="btn btn-outline btn-sm" data-media-reload>Tentar novamente</button>';
    } finally {
      if (request === revision) panel.removeAttribute('aria-busy');
    }
  }

  toggle.addEventListener('click', () => {
    if (!panel.hidden) { collapse(); return; }
    panel.hidden = false;
    toggle.textContent = 'Fechar biblioteca';
    toggle.setAttribute('aria-expanded', 'true');
    offset = 0;
    void load();
  });
  panel.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    const choice = button.dataset.mediaChoice;
    if (choice) {
      if (source.value.trim() !== choice) {
        for (const name of ['image_alt', 'image_caption', 'image_credit', 'license_label', 'license_url']) {
          const input = form.querySelector<HTMLInputElement>(`[name="${name}"]`);
          if (input) input.value = '';
        }
        source.value = choice;
        source.dispatchEvent(new Event('change', { bubbles: true }));
      }
      status.textContent = `Imagem selecionada: ${button.textContent?.trim()}.`;
      collapse();
      toggle.focus();
    } else if (button.dataset.mediaStep) {
      offset += Number(button.dataset.mediaStep) * mediaPageSize;
      void load(true);
    } else if (button.hasAttribute('data-media-reload')) {
      void load(true);
    }
  });
  source.addEventListener('change', previewSource);
  source.addEventListener('input', () => {
    preview.hidden = true;
    if (!panel.hidden) collapse();
  });
  preview.addEventListener('error', () => { preview.hidden = true; });
  previewSource();
}
