import { escapeHtml as html } from '../utils/html';

export function navigationLinks(links: readonly { path: string; label: string }[]): string {
  return links.map(({ path, label }) => `<a href="${html(path)}">${html(label)}</a>`).join('');
}
