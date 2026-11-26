import type { SupabaseClient } from '@supabase/supabase-js';
import { AdminSessionExpired, loadDashboard } from '../services/admin-service';
import { escapeHtml as html } from '../utils/html';
import { layouts, statuses } from './page-labels';

const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
const number = new Intl.NumberFormat('pt-BR');

export function renderDashboard(client: SupabaseClient, target: HTMLElement, signal: AbortSignal, onExpired: () => void): void {
  async function refresh(): Promise<void> {
    target.setAttribute('aria-busy', 'true');
    target.innerHTML = '<p class="admin-feedback" role="status">Carregando indicadores…</p>';
    try {
      const { stats, recent } = await loadDashboard(client, AbortSignal.any([signal, AbortSignal.timeout(15000)]));
      if (signal.aborted) return;
      target.innerHTML = `
        <dl class="admin-stats" aria-label="Indicadores do portal">
          ${stats.map(({ label, value }) => `<div><dt>${label}</dt><dd>${number.format(value)}</dd></div>`).join('')}
        </dl>
        <section class="admin-panel" aria-labelledby="recent-title">
          <h2 id="recent-title">Páginas atualizadas recentemente</h2>
          ${recent.length ? `
            <div class="admin-table-wrap" role="region" aria-labelledby="recent-title" tabindex="0"><table class="table">
              <thead><tr><th scope="col">Página</th><th scope="col">Layout</th><th scope="col">Status</th><th scope="col">Atualização <span class="sr-only">em horário de Brasília</span></th></tr></thead>
              <tbody>${recent.map((page) => `<tr>
                <th scope="row"><strong>${html(page.title)}</strong><small>/${html(page.slug)}</small></th>
                <td>${html(layouts[page.layout]?.label ?? page.layout)}</td>
                <td><span class="admin-status" data-status="${html(page.status)}">${html(statuses[page.status] ?? page.status)}</span></td>
                <td><time datetime="${html(page.updated_at)}">${date.format(new Date(page.updated_at))}</time></td>
              </tr>`).join('')}</tbody>
            </table></div>` : '<p class="admin-feedback">Nenhuma página cadastrada.</p>'}
        </section>`;
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof AdminSessionExpired) {
        onExpired();
        return;
      }
      target.innerHTML = '<div class="admin-feedback"><p role="alert">Não foi possível carregar os indicadores.</p><button class="btn btn-outline" type="button">Tentar novamente</button></div>';
      target.querySelector('button')!.addEventListener('click', () => void refresh(), { once: true });
    } finally {
      target.removeAttribute('aria-busy');
    }
  }
  void refresh();
}
