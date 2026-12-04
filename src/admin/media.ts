import type { SupabaseClient } from '@supabase/supabase-js';
import upload from 'lucide/icons/upload.svg?raw';
import { AdminSessionExpired } from '../services/admin-service';
import { listAdminImages, mediaAccept, mediaPageSize, uploadAdminImage, validateMediaFile } from '../services/admin-media';
import { escapeHtml as html } from '../utils/html';
import { icon } from './login';
import '../styles/admin-media.css';

export function renderMediaLibrary(client: SupabaseClient, target: HTMLElement, signal: AbortSignal, onExpired: () => void): void {
  target.innerHTML = `<form class="admin-panel media-upload">
    <div>
      <label for="media-file">Enviar imagem</label>
      <p id="media-hint">JPG, PNG, WebP, AVIF ou GIF. Até 20 MiB. As imagens enviadas têm endereço público.</p>
      <input id="media-file" type="file" class="file-input" accept="${mediaAccept}" aria-describedby="media-hint" required>
    </div>
    <button type="submit" class="btn btn-primary" disabled>${icon(upload)} Enviar imagem</button>
  </form>
  <p class="media-notice" data-media-status role="status"></p>
  <p class="media-notice admin-notice is-error" data-media-error role="alert" hidden></p>
  <section class="media-library" aria-labelledby="media-library-title">
    <div class="media-library-head">
      <div><h2 id="media-library-title">Imagens enviadas</h2><p>Copie a referência e cole no campo de imagem da página ou do curso.</p></div>
    </div>
    <div data-media-results></div>
  </section>`;
  const form = target.querySelector<HTMLFormElement>('form')!;
  const input = target.querySelector<HTMLInputElement>('#media-file')!;
  const submit = form.querySelector<HTMLButtonElement>('button')!;
  const results = target.querySelector<HTMLElement>('[data-media-results]')!;
  const status = target.querySelector<HTMLElement>('[data-media-status]')!;
  const feedback = target.querySelector<HTMLElement>('[data-media-error]')!;
  let uploading = false;
  let offset = 0;
  let revision = 0;

  function showError(error: unknown, fallback: string): void {
    if (signal.aborted) return;
    if (error instanceof AdminSessionExpired) { onExpired(); return; }
    feedback.textContent = error instanceof Error ? error.message : fallback;
    feedback.hidden = false;
  }

  async function refresh(focus = false): Promise<void> {
    const request = ++revision;
    results.setAttribute('aria-busy', 'true');
    results.innerHTML = '<p class="admin-feedback" role="status" tabindex="-1">Carregando imagens…</p>';
    if (focus) results.querySelector('p')?.focus();
    try {
      const { images, more } = await listAdminImages(client, offset);
      if (signal.aborted || request !== revision) return;
      results.innerHTML = `${images.length ? `<ul class="media-grid">${images.map((image) => `<li class="media-card">
        <a class="media-preview" href="${html(image.publicUrl)}" target="_blank" rel="noopener"
           aria-label="Abrir ${html(image.name)} em nova aba">
          <img src="${html(image.publicUrl)}" alt="" loading="lazy" decoding="async">
        </a>
        <div class="media-card-info">
          <strong>${html(image.name)}</strong>
          <input class="input input-sm" readonly value="${html(image.reference)}" aria-label="Referência de ${html(image.name)}">
          <button type="button" class="btn btn-outline btn-sm" data-copy-media aria-label="Copiar referência de ${html(image.name)}">Copiar referência</button>
        </div>
      </li>`).join('')}</ul>` : '<p class="admin-feedback">Nenhuma imagem nesta pasta.</p>'}
      ${offset || more ? `<nav class="media-pagination" aria-label="Páginas da biblioteca">
        <button type="button" class="btn btn-outline btn-sm" data-media-prev ${offset === 0 ? 'disabled' : ''}>Anterior</button>
        <span>Página ${offset / mediaPageSize + 1}</span>
        <button type="button" class="btn btn-outline btn-sm" data-media-next ${more ? '' : 'disabled'}>Próxima</button>
      </nav>` : ''}`;
      if (focus) {
        const heading = target.querySelector<HTMLElement>('#media-library-title')!;
        heading.tabIndex = -1;
        heading.focus();
      }
    } catch (error) {
      if (signal.aborted || request !== revision) return;
      showError(error, 'Não foi possível carregar a biblioteca.');
      results.innerHTML = '<button type="button" class="btn btn-outline" data-media-retry>Tentar novamente</button>';
    } finally {
      if (request === revision) results.removeAttribute('aria-busy');
    }
  }

  input.addEventListener('change', () => {
    const file = input.files?.[0];
    submit.disabled = true;
    feedback.hidden = true;
    if (!file) return;
    try {
      validateMediaFile(file);
      submit.disabled = uploading;
    } catch (error) {
      showError(error, 'Imagem inválida.');
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = input.files?.[0];
    if (!file || uploading || submit.disabled) return;
    uploading = true;
    input.disabled = true;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    feedback.hidden = true;
    status.textContent = 'Enviando imagem…';
    try {
      const reference = await uploadAdminImage(client, file);
      if (signal.aborted) return;
      form.reset();
      status.textContent = `Imagem enviada. Referência: ${reference}`;
      offset = 0;
      await refresh();
    } catch (error) {
      if (signal.aborted) return;
      status.textContent = '';
      showError(error, 'Não foi possível enviar a imagem. Tente novamente.');
    } finally {
      uploading = false;
      input.disabled = false;
      submit.disabled = !input.files?.length;
      form.removeAttribute('aria-busy');
    }
  });

  results.addEventListener('click', async (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.hasAttribute('data-copy-media')) {
      const reference = button.parentElement!.querySelector('input')!;
      try {
        await navigator.clipboard.writeText(reference.value);
        status.textContent = 'Referência copiada.';
      } catch {
        reference.focus();
        reference.select();
        status.textContent = 'Referência selecionada. Use o comando Copiar do dispositivo.';
      }
      return;
    }
    feedback.hidden = true;
    if (button.hasAttribute('data-media-prev')) offset -= mediaPageSize;
    if (button.hasAttribute('data-media-next')) offset += mediaPageSize;
    await refresh(true);
  });
  void refresh();
}
