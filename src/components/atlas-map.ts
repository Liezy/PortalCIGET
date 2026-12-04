import { territoryImages } from '../data/home';
import { imageCredit } from './image-credit';
import '../styles/atlas-map.css';

const image = territoryImages.bananal;

// Traçados interpretativos sobrepostos ao mesmo recorte da cena Landsat.
const channels = [
  'M580 -20 C587 32 549 63 519 87 S468 133 477 165 S521 222 550 272 S574 368 623 411 S675 468 671 525 S669 596 731 616 S856 618 881 673 S872 741 830 787 S771 848 806 881 S875 938 847 1044',
  'M563 -20 C564 37 529 67 486 92 S417 148 410 174 S456 200 479 224 S465 267 447 295 S432 341 402 363 S392 413 406 442 S399 484 374 514 S318 559 276 548 S209 526 215 559 S261 585 277 605 S309 651 299 702 S275 757 271 795 S271 843 258 873 S244 908 256 949 S239 981 215 1004 L195 1044',
  'M401 365 C363 348 331 351 300 359 S244 361 239 389 S263 424 251 451 S202 486 195 526',
];
const channelPaths = channels.map((path) => `<path d="${path}"/>`).join('');
export const atlasWaterLayer = `<svg class="story-water-layer" viewBox="0 0 1024 1024" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round">${channelPaths}</g>
</svg>`;

export const atlasMap = `<section id="atlas-map" class="atlas-map" aria-labelledby="atlas-map-title">
  <div class="shell atlas-map-layout">
    <div class="atlas-map-copy">
      <p class="atlas-index">Norte da Ilha do Bananal · TO</p>
      <h2 id="atlas-map-title">Por onde<br>a água passa.</h2>
      <p>Compare o traçado dos canais com a imagem Landsat do mesmo recorte. Mova o cursor ou arraste a lupa sobre o mapa.</p>
      <ul class="atlas-map-key"><li><span></span>Canais esquemáticos</li><li><span></span>Imagem de satélite</li></ul>
      <div class="atlas-map-controls" aria-label="Posição da lupa">
        <label>Horizontal<input type="range" min="0" max="100" value="52" data-lens-axis="x"></label>
        <label>Vertical<input type="range" min="0" max="100" value="47" data-lens-axis="y"></label>
      </div>
    </div>
    <figure class="atlas-map-figure">
      <div class="atlas-map-canvas" data-map-canvas>
        <svg viewBox="0 0 1024 1024" role="img" aria-label="Mapa esquemático dos canais no norte da Ilha do Bananal">
          <defs><pattern id="bananal-grid" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M 64 0 H 0 V 64" fill="none" stroke="#778f76" opacity=".28"/></pattern></defs>
          <path fill="#e2e6ce" d="M0 0h1024v1024H0z"/>
          <path fill="#c7d5b7" d="M512 0 702 0 766 189 700 382 767 563 980 664 930 1024 698 1024 672 808 554 654 526 484 385 281Z M0 434 157 418 230 544 167 731 229 887 177 1024 0 1024Z"/>
          <path fill="url(#bananal-grid)" d="M0 0h1024v1024H0z"/>
          <g fill="none" stroke="#7ea197" stroke-width="38" stroke-linecap="round" opacity=".25">${channelPaths}</g>
          <g fill="none" stroke="#397977" stroke-width="12" stroke-linecap="round">${channelPaths}</g>
          <g fill="#294a3c" font-size="23" letter-spacing="3" font-family="system-ui, sans-serif"><text x="255" y="755">ILHA DO BANANAL</text></g>
        </svg>
        <img src="${image.src}" alt="" loading="lazy" decoding="async">
        <span class="atlas-map-ring" aria-hidden="true"></span>
      </div>
      <figcaption>Traçado interpretativo sobre a cena de 1992. ${imageCredit(image)}</figcaption>
    </figure>
  </div>
</section>`;

export function bindAtlasMap(root: HTMLElement): () => void {
  const map = root.querySelector<HTMLElement>('[data-map-canvas]')!;
  const horizontal = root.querySelector<HTMLInputElement>('[data-lens-axis=x]')!;
  const vertical = root.querySelector<HTMLInputElement>('[data-lens-axis=y]')!;
  const events = new AbortController();
  const { signal } = events;
  let activePointer: number | undefined;

  function position(x: number, y: number): void {
    map.style.setProperty('--lens-x', `${x}%`);
    map.style.setProperty('--lens-y', `${y}%`);
  }
  function follow(event: PointerEvent): void {
    const bounds = map.getBoundingClientRect();
    const clamp = (value: number) => Math.round(Math.max(0, Math.min(100, value)));
    const x = clamp((event.clientX - bounds.left) / bounds.width * 100);
    const y = clamp((event.clientY - bounds.top) / bounds.height * 100);
    horizontal.value = String(x);
    vertical.value = String(y);
    position(x, y);
  }
  map.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) return;
    activePointer = event.pointerId;
    map.setPointerCapture(event.pointerId);
    follow(event);
  }, { signal });
  map.addEventListener('pointermove', (event) => {
    if ((event.pointerType === 'mouse' && activePointer === undefined) || activePointer === event.pointerId) follow(event);
  }, { signal });
  map.addEventListener('lostpointercapture', () => { activePointer = undefined; }, { signal });
  for (const input of [horizontal, vertical]) {
    input.addEventListener('input', () => position(horizontal.valueAsNumber, vertical.valueAsNumber), { signal });
  }
  return () => events.abort();
}
