import type { SupabaseClient } from '@supabase/supabase-js';
import { AdminSessionExpired } from '../services/admin-service';
import { deletePageContent, listPageContent, savePageContent, type AdminBlock, type AdminItem, type ContentRecord } from '../services/admin-content';
import type { AdminPage } from '../services/admin-pages';
import { escapeHtml as html } from '../utils/html';
import { bindBlockForm, bindItemForm, blockFields, contentFields, itemFields } from './content-form';
import { statuses } from './page-labels';

const kinds: Record<ContentRecord['kind'], string> = {
  course: 'Curso', project: 'Projeto ou solução', points: 'Texto e tópicos', definitions: 'Definições', callout: 'Links para páginas',
};

export function openPageContent(
  client: SupabaseClient, page: AdminPage, pages: AdminPage[], target: HTMLElement, signal: AbortSignal, onExpired: () => void,
): void {
  const editorial = page.layout === 'editorial';
  const table = editorial ? 'page_blocks' : 'page_items';
  const coursePage = page.id === 'courses' || page.slug === 'capacitacoes';
  const createLabel = editorial ? 'Novo bloco' : coursePage ? 'Novo curso' : 'Novo recurso';
  const dialog = document.createElement('dialog');
  dialog.className = 'modal page-dialog';
  dialog.setAttribute('aria-labelledby', 'content-title');
  dialog.innerHTML = `<div class="modal-box">
    <div class="content-dialog-head">
      <div><p>${html(page.title)}</p><h2 id="content-title">Conteúdo da página</h2></div>
      <button class="btn btn-ghost btn-sm" type="button" data-content-close>Fechar</button>
    </div>
    <p data-content-success role="status"></p>
    <p data-content-error role="alert" class="admin-notice is-error" hidden></p>
    <div data-content-body></div>
  </div>`;
  const body = dialog.querySelector<HTMLElement>('[data-content-body]')!;
  const notice = dialog.querySelector<HTMLElement>('[data-content-success]')!;
  const errorBox = dialog.querySelector<HTMLElement>('[data-content-error]')!;
  const close = dialog.querySelector<HTMLButtonElement>('[data-content-close]')!;
  const lifecycle = new AbortController();
  let records: ContentRecord[] = [];
  let busy = false;
  const finish = () => dialog.close();
  const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  function errorMessage(error: unknown): void {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    errorBox.textContent = code === '23505' ? 'Já existe um recurso com este slug nesta página.'
      : code === '42501' ? 'Sua conta não tem permissão para alterar este conteúdo.'
        : code === 'PGRST116' ? 'O registro foi removido ou já não pode ser alterado. Feche e abra o conteúdo novamente.'
          : error instanceof Error ? error.message : 'Não foi possível concluir a operação. Tente novamente.';
    errorBox.hidden = false;
  }

  function draw(): void {
    body.innerHTML = `<div class="content-list-top">
      <p>${records.length} ${records.length === 1 ? 'registro' : 'registros'}</p>
      <button class="btn btn-primary btn-sm" type="button" data-create-content>${createLabel}</button>
    </div>
    ${records.length ? `<ul class="content-list">${records.map((record, index) => `<li>
      <div><strong>${html(record.title)}</strong><small>${kinds[record.kind]} · Ordem ${record.display_order}</small>
        <span class="admin-status" data-status="${record.status}">${statuses[record.status]}</span></div>
      <div class="content-row-actions">
        <button type="button" class="btn btn-outline btn-sm" data-content-action="edit" data-record="${index}">Editar</button>
        <button type="button" class="btn btn-outline btn-sm" data-content-action="toggle" data-record="${index}">${record.status === 'published' ? 'Despublicar' : 'Publicar'}</button>
        <button type="button" class="btn btn-ghost btn-sm page-delete" data-content-action="delete" data-record="${index}">Excluir</button>
      </div>
    </li>`).join('')}</ul>` : '<p class="content-empty">Ainda não há conteúdo cadastrado para esta página.</p>'}`;
    body.querySelector('[data-create-content]')!.addEventListener('click', () => showForm());
    for (const button of body.querySelectorAll<HTMLButtonElement>('[data-content-action]')) {
      button.addEventListener('click', () => {
        if (busy) return;
        const record = records[Number(button.dataset.record)];
        if (button.dataset.contentAction === 'edit') showForm(record);
        if (button.dataset.contentAction === 'delete') confirmDelete(record);
        if (button.dataset.contentAction === 'toggle') {
          const status = record.status === 'published' ? 'unpublished' : 'published';
          void mutate(() => savePageContent(client, table, page.id, { status }, record.id),
            status === 'published' ? 'Conteúdo publicado.' : 'Conteúdo despublicado.');
        }
      });
    }
  }

  async function refresh(): Promise<void> {
    body.setAttribute('aria-busy', 'true');
    body.innerHTML = '<p role="status">Carregando conteúdo…</p>';
    try {
      records = await listPageContent(client, table, page.id,
        AbortSignal.any([lifecycle.signal, AbortSignal.timeout(15000)]));
      if (!lifecycle.signal.aborted) draw();
    } catch (error) {
      if (lifecycle.signal.aborted) return;
      if (error instanceof AdminSessionExpired) { onExpired(); return; }
      errorMessage(error);
      body.innerHTML = '<button class="btn btn-outline" type="button">Tentar novamente</button>';
      body.querySelector('button')!.addEventListener('click', () => { errorBox.hidden = true; void refresh(); });
    } finally {
      body.removeAttribute('aria-busy');
    }
  }

  async function mutate(run: () => Promise<void>, message: string): Promise<void> {
    if (busy) return;
    busy = true;
    close.disabled = true;
    body.inert = true;
    body.setAttribute('aria-busy', 'true');
    errorBox.hidden = true;
    notice.textContent = 'Salvando…';
    try {
      await run();
      if (lifecycle.signal.aborted) return;
      notice.textContent = message;
      await refresh();
    } catch (error) {
      if (lifecycle.signal.aborted) return;
      notice.textContent = '';
      if (error instanceof AdminSessionExpired) onExpired();
      else errorMessage(error);
    } finally {
      busy = false;
      close.disabled = false;
      body.inert = false;
      body.removeAttribute('aria-busy');
      if (!dialog.contains(document.activeElement) && dialog.open) {
        (body.querySelector<HTMLElement>('[data-create-content]') ?? body.querySelector<HTMLElement>('button[type=submit]') ?? close).focus();
      }
    }
  }

  function attachForm(markup: string): HTMLFormElement {
    notice.textContent = '';
    errorBox.hidden = true;
    body.innerHTML = `<form>${markup}</form>`;
    const form = body.querySelector('form')!;
    form.querySelector('[data-back]')!.addEventListener('click', () => {
      errorBox.hidden = true;
      draw();
      body.querySelector<HTMLButtonElement>('[data-create-content]')?.focus();
    });
    form.querySelector<HTMLElement>('[autofocus]')?.focus();
    return form;
  }

  function showForm(record?: ContentRecord): void {
    const order = Math.min(2147483647, (records.at(-1)?.display_order ?? 0) + 1);
    const form = attachForm(`<h3>${record ? 'Editar conteúdo' : createLabel}</h3>
      <div class="page-form-grid">${contentFields(record, order)}
        ${editorial ? blockFields(record as AdminBlock | undefined) : itemFields(record as AdminItem | undefined, coursePage ? 'course' : 'project')}
      </div>
      <div class="page-dialog-actions"><button class="btn btn-ghost" type="button" data-back>Cancelar</button>
        <button class="btn btn-primary" type="submit">Salvar conteúdo</button></div>`);
    const read = editorial ? bindBlockForm(form, pages, record as AdminBlock | undefined)
      : bindItemForm(client, form, record as AdminItem | undefined);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void mutate(async () => {
        const values = read();
        await savePageContent(client, table, page.id, values, record?.id);
      }, 'Conteúdo salvo.');
    });
  }

  function confirmDelete(record: ContentRecord): void {
    const form = attachForm(`<h3>Excluir conteúdo?</h3>
      <p>O conteúdo <strong>${html(record.title)}</strong> será removido permanentemente desta página.</p>
      <div class="page-dialog-actions"><button class="btn btn-ghost" type="button" data-back autofocus>Cancelar</button>
        <button class="btn btn-error" type="submit">Excluir conteúdo</button></div>`);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void mutate(() => deletePageContent(client, table, page.id, record.id), 'Conteúdo excluído.');
    });
  }

  close.addEventListener('click', finish);
  dialog.addEventListener('cancel', (event) => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => {
    lifecycle.abort();
    dialog.remove();
    trigger?.focus();
  }, { once: true });
  signal.addEventListener('abort', finish, { once: true, signal: lifecycle.signal });
  target.append(dialog);
  dialog.showModal();
  void refresh();
}
