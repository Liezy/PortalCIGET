import type { SupabaseClient } from '@supabase/supabase-js';
import grip from 'lucide/icons/grip-vertical.svg?raw';
import up from 'lucide/icons/chevron-up.svg?raw';
import down from 'lucide/icons/chevron-down.svg?raw';
import external from 'lucide/icons/arrow-up-right.svg?raw';
import plus from 'lucide/icons/plus.svg?raw';
import { AdminSessionExpired } from '../services/admin-service';
import { deleteAdminPage, listAdminPages, notifyPortalContentChanged, reorderAdminPages, saveAdminPage, type AdminPage } from '../services/admin-pages';
import { escapeHtml as html } from '../utils/html';
import { isReservedPageSlug } from '../utils/page-slug';
import { icon } from './login';
import { pageForm, statusOptions } from './page-form';
import { openPageContent } from './page-content';
import { layouts, statuses } from './page-labels';
import '../styles/admin-pages.css';

const button = (label: string, action: string) =>
  `<button type="button" class="btn btn-outline btn-sm" data-action="${action}">${label}</button>`;
const errorCode = (error: unknown) => error && typeof error === 'object' && 'code' in error ? error.code : undefined;
const searchText = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export function renderAdminPages(client: SupabaseClient, target: HTMLElement, signal: AbortSignal, onExpired: () => void): void {
  target.innerHTML = `<div class="page-tools">
    <label>Buscar por título<input class="input" type="search" data-search placeholder="Ex.: Capacitações"></label>
    <label>Status<select class="select" data-status-filter><option value="">Todos os status</option>${statusOptions()}</select></label>
    <label>Layout<select class="select" data-layout-filter><option value="">Todos os layouts</option>
      ${Object.entries(layouts).map(([key, { label }]) => `<option value="${key}">${label}</option>`).join('')}</select></label>
    <button type="button" class="btn btn-primary" data-new disabled>${icon(plus)} Nova página</button>
  </div>
  <p class="page-message" data-success role="status"></p>
  <p class="admin-notice is-error page-message" data-failure role="alert" hidden></p>
  <section class="admin-panel page-inventory" aria-labelledby="page-inventory-title">
    <div class="page-inventory-heading"><h2 id="page-inventory-title">Ordem das páginas</h2><span data-count></span></div>
    <p class="page-order-help" data-order-help></p>
    <div data-page-results></div>
  </section>
  <dialog class="modal page-dialog" aria-labelledby="page-dialog-title"><div class="modal-box"></div></dialog>`;
  const search = target.querySelector<HTMLInputElement>('[data-search]')!;
  const status = target.querySelector<HTMLSelectElement>('[data-status-filter]')!;
  const layout = target.querySelector<HTMLSelectElement>('[data-layout-filter]')!;
  const create = target.querySelector<HTMLButtonElement>('[data-new]')!;
  const results = target.querySelector<HTMLElement>('[data-page-results]')!;
  const success = target.querySelector<HTMLElement>('[data-success]')!;
  const failure = target.querySelector<HTMLElement>('[data-failure]')!;
  const count = target.querySelector<HTMLElement>('[data-count]')!;
  const help = target.querySelector<HTMLElement>('[data-order-help]')!;
  const dialog = target.querySelector<HTMLDialogElement>('dialog')!;
  const dialogBox = dialog.querySelector<HTMLElement>('.modal-box')!;
  let pages: AdminPage[] = [];
  let mode: 'loading' | 'ready' | 'error' = 'loading';
  let busy = false;
  let draggedId: string | undefined;
  let dropTarget: HTMLElement | undefined;
  const filtered = () => Boolean(searchText(search.value) || status.value || layout.value);

  function draw(): void {
    const visible = pages.filter((page) => searchText(page.title).includes(searchText(search.value))
      && (!status.value || page.status === status.value) && (!layout.value || page.layout === layout.value));
    const showOrder = !filtered();
    const reorderable = showOrder && !busy && mode === 'ready';
    create.disabled = busy || mode !== 'ready';
    results.setAttribute('aria-busy', String(mode === 'loading' || busy));
    count.textContent = mode === 'ready' ? `${visible.length} de ${pages.length} dinâmicas` : '';
    help.textContent = showOrder ? 'Arraste pelo ícone ou use as setas para alterar a ordem.' : 'Limpe os filtros para reorganizar as páginas.';
    const home = showOrder ? `<li class="page-row page-fixed">
      <div class="page-sequence">01</div><div class="page-row-title"><strong>Início</strong><small>/</small></div>
      <div class="page-row-meta"><span class="admin-status">Fixa</span><span>Na navegação</span></div>
      <div class="page-row-actions"><a href="/" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Ver ${icon(external)}<span class="sr-only"> Início (nova aba)</span></a></div>
    </li>` : '';
    const rows = mode === 'ready' ? visible.map((page) => {
      const index = pages.indexOf(page);
      const publicLink = page.status === 'published' && !isReservedPageSlug(page.slug)
        ? `<a class="btn btn-ghost btn-sm" href="/${html(page.slug)}" target="_blank" rel="noopener">Ver ${icon(external)}<span class="sr-only"> ${html(page.title)} (nova aba)</span></a>` : '';
      return `<li class="page-row" data-id="${html(page.id)}">
        <div class="page-sequence">${String(index + 2).padStart(2, '0')}${reorderable
          ? `<span class="page-grip" draggable="true" aria-hidden="true">${icon(grip)}</span>` : ''}</div>
        <div class="page-row-title"><strong>${html(page.title)}</strong><small>/${html(page.slug)}</small></div>
        <div class="page-row-meta"><span class="admin-status" data-status="${page.status}">${statuses[page.status]}</span>
          <span>${layouts[page.layout].label} · ${page.show_in_navbar ? (page.status === 'published' ? 'Na navegação' : 'No menu ao publicar') : 'Fora do menu'}</span></div>
        <div class="page-row-actions">
          ${reorderable && pages.length > 1 ? `<button type="button" class="btn btn-ghost btn-sm" data-action="up" aria-label="Subir ${html(page.title)}" ${index === 0 ? 'disabled' : ''}>${icon(up)}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="down" aria-label="Descer ${html(page.title)}" ${index === pages.length - 1 ? 'disabled' : ''}>${icon(down)}</button>` : ''}
          ${publicLink}
          ${button('Editar', 'edit')}
          ${button('Conteúdo', 'content')}
          ${button(page.status === 'published' ? 'Despublicar' : 'Publicar', 'toggle')}
          <button type="button" class="btn btn-ghost btn-sm page-delete" data-action="delete">Excluir</button>
        </div>
      </li>`;
    }).join('') : '';
    results.innerHTML = `<ol class="page-rows">${home}${rows}</ol>${
      mode === 'loading' ? '<p class="admin-feedback" role="status">Carregando páginas…</p>'
        : mode === 'error' ? '<div class="admin-feedback"><p role="alert">Não foi possível carregar as páginas.</p><button type="button" class="btn btn-outline" data-action="reload">Tentar novamente</button></div>'
          : !visible.length ? `<p class="admin-feedback">${showOrder ? 'Nenhuma página dinâmica cadastrada.' : 'Nenhuma página corresponde aos filtros.'}</p>` : ''}`;
    results.querySelectorAll<HTMLButtonElement>('button').forEach((control) => { if (busy) control.disabled = true; });
  }

  async function refresh(): Promise<void> {
    mode = 'loading';
    draw();
    try {
      pages = await listAdminPages(client, AbortSignal.any([signal, AbortSignal.timeout(15000)]));
      if (signal.aborted) return;
      mode = 'ready';
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof AdminSessionExpired) { onExpired(); return; }
      mode = 'error';
    }
    draw();
  }

  async function change(run: () => Promise<void>, confirmation: string): Promise<void> {
    if (busy) return;
    const inlineError = dialog.open ? dialog.querySelector<HTMLElement>('[data-dialog-error]') : null;
    const errorOutput = inlineError ?? failure;
    let reload = false;
    busy = true;
    create.disabled = true;
    results.inert = true;
    results.setAttribute('aria-busy', 'true');
    if (dialog.open) dialog.querySelector('fieldset[data-submit-lock]')!.setAttribute('disabled', '');
    failure.hidden = true;
    errorOutput.hidden = true;
    success.textContent = '';
    try {
      await run();
      notifyPortalContentChanged();
      if (signal.aborted) return;
      if (dialog.open) dialog.close();
      success.textContent = confirmation;
      reload = true;
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof AdminSessionExpired) { onExpired(); return; }
      const code = errorCode(error);
      const messages: Record<string, string> = {
        '23505': 'Já existe uma página com este slug.',
        '40001': 'A ordem mudou em outra sessão. A lista foi atualizada. Tente novamente.',
        '42501': 'Sua conta não tem permissão para esta operação.',
        PGRST116: 'A página não está mais disponível para esta operação. Confira a lista atualizada.',
        PGRST202: 'A ordenação está indisponível. Aplique a migration de ordenação no Supabase.',
      };
      errorOutput.textContent = messages[String(code)] ?? (error instanceof Error ? error.message : 'Não foi possível concluir a operação. Tente novamente.');
      errorOutput.hidden = false;
      reload = code === '40001' || code === 'PGRST116';
      if (reload && dialog.open) {
        failure.textContent = errorOutput.textContent;
        failure.hidden = false;
        dialog.close();
      }
    } finally {
      busy = false;
      if (!signal.aborted) {
        results.inert = false;
        results.setAttribute('aria-busy', 'false');
        create.disabled = mode !== 'ready';
        dialog.querySelector('fieldset[data-submit-lock]')?.removeAttribute('disabled');
        if (reload) await refresh();
      }
    }
  }

  function open(body: HTMLFormElement, submit: () => void): void {
    const lock = document.createElement('fieldset');
    lock.dataset.submitLock = '';
    lock.append(...body.childNodes);
    body.append(lock);
    dialogBox.replaceChildren(body);
    body.querySelector('[data-cancel]')!.addEventListener('click', () => dialog.close());
    body.addEventListener('submit', (event) => { event.preventDefault(); if (!busy) submit(); });
    dialog.showModal();
  }

  function edit(page?: AdminPage): void {
    const nextOrder = Math.min(2147483647, (pages.at(-1)?.display_order ?? 0) + 1);
    const { form, read } = pageForm(client, page, nextOrder);
    open(form, () => {
      const fields = new FormData(form);
      void change(async () => {
        const values = read(fields);
        if (pages.some((other) => other.slug === values.slug && other.id !== page?.id)) throw new Error('Já existe uma página com este slug.');
        await saveAdminPage(client, values, page?.id);
      }, page ? 'Página atualizada.' : 'Página criada.');
    });
  }

  function confirmDelete(page: AdminPage): void {
    const form = document.createElement('form');
    form.innerHTML = `<h2 id="page-dialog-title">Excluir página?</h2>
      <p>A página <strong>${html(page.title)}</strong> e todos os seus blocos e recursos vinculados serão excluídos permanentemente.</p>
      <p class="admin-notice is-error" data-dialog-error role="alert" hidden></p>
      <div class="page-dialog-actions"><button type="button" class="btn btn-ghost" data-cancel autofocus>Cancelar</button>
        <button type="submit" class="btn btn-error">Excluir página</button></div>`;
    open(form, () => void change(() => deleteAdminPage(client, page.id), 'Página excluída.'));
  }

  function move(id: string, destination: number, action?: string): void {
    const origin = pages.findIndex((page) => page.id === id);
    if (busy || filtered() || origin < 0 || destination < 0 || destination >= pages.length || destination === origin) return;
    const ordered = [...pages];
    const [page] = ordered.splice(origin, 1);
    ordered.splice(destination, 0, page);
    void change(() => reorderAdminPages(client, pages, ordered), `${page.title} movida para a posição ${destination + 2}.`)
      .then(() => {
        if (signal.aborted || !action) return;
        const row = results.querySelector(`[data-id="${CSS.escape(id)}"]`);
        (row?.querySelector<HTMLElement>(`[data-action="${action}"]:not(:disabled)`)
          ?? row?.querySelector<HTMLElement>('[data-action="edit"]'))?.focus();
      });
  }

  create.addEventListener('click', () => edit());
  search.addEventListener('input', draw);
  status.addEventListener('change', draw);
  layout.addEventListener('change', draw);
  dialog.addEventListener('cancel', (event) => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => {
    if (document.activeElement === document.body) create.focus();
  });
  signal.addEventListener('abort', () => { if (dialog.open) dialog.close(); }, { once: true });
  results.addEventListener('click', (event) => {
    const control = (event.target as Element).closest<HTMLButtonElement>('button[data-action]');
    if (!control || busy) return;
    const action = control.dataset.action;
    if (action === 'reload') { void refresh(); return; }
    const index = pages.findIndex((page) => page.id === control.closest<HTMLElement>('[data-id]')?.dataset.id);
    const page = pages[index];
    if (!page) return;
    if (action === 'edit') edit(page);
    if (action === 'content') openPageContent(client, page, pages, target, signal, onExpired);
    if (action === 'delete') confirmDelete(page);
    if (action === 'up' || action === 'down') move(page.id, index + (action === 'up' ? -1 : 1), action);
    if (action === 'toggle') {
      const publishing = page.status !== 'published';
      void change(async () => {
        if (publishing && isReservedPageSlug(page.slug)) throw new Error('Edite o slug reservado antes de publicar.');
        await saveAdminPage(client, { status: publishing ? 'published' : 'unpublished' }, page.id);
      }, publishing ? 'Página publicada.' : 'Página despublicada.');
    }
  });
  function clearDrag(): void {
    dropTarget?.classList.remove('page-drop-target');
    dropTarget = undefined;
    draggedId = undefined;
  }
  results.addEventListener('dragstart', (event) => {
    const handle = (event.target as Element).closest('.page-grip');
    if (!handle || !event.dataTransfer) return;
    draggedId = handle.closest<HTMLElement>('[data-id]')?.dataset.id;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', draggedId ?? '');
  });
  results.addEventListener('dragover', (event) => {
    if (!draggedId || busy || filtered()) return;
    const row = (event.target as Element).closest<HTMLElement>('[data-id]');
    dropTarget?.classList.remove('page-drop-target');
    dropTarget = row ?? undefined;
    if (!row) return;
    event.preventDefault();
    row.classList.add('page-drop-target');
  });
  results.addEventListener('drop', (event) => {
    if (!draggedId || !dropTarget) return;
    event.preventDefault();
    move(draggedId, pages.findIndex((page) => page.id === dropTarget?.dataset.id));
    clearDrag();
  });
  results.addEventListener('dragend', clearDrag);
  void refresh();
}
