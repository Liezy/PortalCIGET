import type { ContentImage } from '../types/catalog';
import { escapeHtml as html } from '../utils/html';

export function imageCredit({ caption, creditUrl, license }: ContentImage): string {
  const credit = html(caption ?? '');
  const source = creditUrl ? `<a href="${html(creditUrl)}">${credit}</a>` : credit;
  return license ? `${source} · <a href="${html(license.url)}">${html(license.label)}</a>` : source;
}
