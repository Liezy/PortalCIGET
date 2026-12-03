import compass from 'lucide/icons/compass.svg?raw';
import reset from 'lucide/icons/rotate-ccw.svg?raw';
import down from 'lucide/icons/arrow-down.svg?raw';
import maximize from 'lucide/icons/maximize.svg?raw';
import minimize from 'lucide/icons/minimize.svg?raw';
import close from 'lucide/icons/x.svg?raw';
import { escapeHtml } from '../utils/html';
import '../styles/home-panorama.css';

const imageDirectory = `${import.meta.env.BASE_URL}panoramas/`;
const points = [
  { label: 'Cerrado', pitch: -6, yaw: -27, description: 'O Cerrado reúne campos, savanas e florestas. Essa diversidade de ambientes abriga espécies adaptadas a diferentes condições de solo e umidade.' },
  { label: 'Rios e nascentes', pitch: -9, yaw: -120.4, description: 'A vegetação nas margens de rios e nascentes ajuda a conter a erosão, proteger a qualidade da água e oferecer abrigo à fauna.' },
  { label: 'Uso da terra', pitch: -12, yaw: -153, description: 'Comparar imagens de satélite de épocas diferentes ajuda a acompanhar mudanças nas áreas de vegetação, lavoura e pastagem.' },
] as const;

export const panoramaSection = (fullName: string) => `<section class="atlas-hero atlas-panorama" aria-labelledby="panorama-title">
  <div class="panorama-stage" aria-busy="false">
    <img class="panorama-preview" src="${imageDirectory}paisagem-previa.jpg" alt="Vista aérea com vegetação, áreas abertas e um caminho sinuoso" fetchpriority="high" width="1440" height="720">
    <div class="panorama-viewer" role="region" aria-label="Panorama de 360 graus" aria-describedby="panorama-instructions" hidden></div>
  </div>
  <div class="shell panorama-layout">
    <div class="panorama-top">
      <span class="panorama-tag" hidden>${compass} Vista aérea em 360°</span>
      <div class="panorama-tools" hidden>
        <button type="button" data-panorama-reset title="Voltar à vista inicial" aria-label="Voltar à vista inicial">${reset}</button>
        <button type="button" data-panorama-fullscreen title="Tela cheia" aria-label="Tela cheia" hidden>${maximize}</button>
        <button type="button" data-panorama-close title="Voltar à abertura" aria-label="Voltar à abertura">${close}</button>
      </div>
    </div>
    <div class="panorama-intro">
      <p class="atlas-index">${escapeHtml(fullName)}</p>
      <h1 id="panorama-title">Inteligência <br>territorial<span>.</span></h1>
      <p>Um portal da UFT para explorar o território, conhecer iniciativas e acessar recursos de análise.</p>
      <button type="button" class="atlas-action" data-panorama-start>Explorar em 360° ${compass}</button>
    </div>
    <div class="panorama-console">
      <div class="panorama-tray">
        <div class="panorama-controls" role="group" aria-label="Temas ambientais" hidden>
          ${points.map(({ label }, index) => `<button type="button" data-panorama-point="${index}" aria-pressed="false"><span aria-hidden="true">${index + 1}</span>${label}</button>`).join('')}
        </div>
        <p id="panorama-instructions" hidden>Os pontos abrem textos sobre o meio ambiente. Gire a cena ou selecione um tema.</p>
        <p data-panorama-status role="status"></p>
      </div>
      <button class="panorama-scroll" type="button" data-explore>Conheça o portal ${down}</button>
    </div>
  </div>
</section>`;

export function bindHomePanorama(section: HTMLElement): () => void {
  const events = new AbortController();
  const { signal } = events;
  const start = section.querySelector<HTMLButtonElement>('[data-panorama-start]')!;
  const resetButton = section.querySelector<HTMLButtonElement>('[data-panorama-reset]')!;
  const buttons = [...section.querySelectorAll<HTMLButtonElement>('[data-panorama-point]')];
  const intro = section.querySelector<HTMLElement>('.panorama-intro')!;
  const tools = section.querySelector<HTMLElement>('.panorama-tools')!;
  const tag = section.querySelector<HTMLElement>('.panorama-tag')!;
  const controls = section.querySelector<HTMLElement>('.panorama-controls')!;
  const instructions = section.querySelector<HTMLElement>('#panorama-instructions')!;
  const fullscreen = section.querySelector<HTMLButtonElement>('[data-panorama-fullscreen]')!;
  const stage = section.querySelector<HTMLElement>('.panorama-stage')!;
  const container = section.querySelector<HTMLElement>('.panorama-viewer')!;
  const status = section.querySelector<HTMLElement>('[data-panorama-status]')!;
  let viewer: import('../utils/panorama-viewer').PanoramaViewer | undefined;
  let observer: ResizeObserver | undefined;
  let loading = false;
  let activateOnLoad = false;
  let pendingPoint: number | undefined;
  let moveFocus = false;
  let blocked: HTMLElement[] = [];
  let cameraFrame = 0;
  let selectedPoint: number | undefined;
  const initial = { pitch: -9, yaw: 0, hfov: 86 };

  function cancelCameraSequence(): void {
    if (cameraFrame) {
      window.cancelAnimationFrame(cameraFrame);
      cameraFrame = 0;
      viewer?.stopMovement();
    }
  }

  function lookAt(index?: number): void {
    cancelCameraSequence();
    const previous = selectedPoint;
    selectedPoint = index;
    const point = index === undefined ? undefined : points[index];
    const view = point ?? initial;
    const camera = viewer;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const closeHfov = 48;
    if (camera) {
      camera.stopMovement();
      const target = { pitch: view.pitch, yaw: view.yaw, hfov: point ? closeHfov : initial.hfov };
      if (reduced) {
        camera.lookAt(target.pitch, target.yaw, target.hfov, false);
      } else {
        const from = { pitch: camera.getPitch(), yaw: camera.getYaw(), hfov: camera.getHfov() };
        const wideHfov = Math.max(from.hfov, initial.hfov);
        const zoomOut = Boolean(point && previous !== undefined && previous !== index);
        const stages = zoomOut
          ? [
              { view: { ...from, hfov: wideHfov }, duration: 260 },
              { view: { ...target, hfov: wideHfov }, duration: 470 },
              { view: target, duration: 390 },
            ]
          : [{ view: target, duration: 550 }];
        const interpolate = (a: number, b: number, progress: number) => a + (b - a) * progress;
        const wrap = (degrees: number) => ((degrees + 180) % 360 + 360) % 360 - 180;
        const started = performance.now();
        const frame = (now: number) => {
          let elapsed = Math.max(0, now - started);
          let origin = from;
          for (const stage of stages) {
            if (elapsed < stage.duration) {
              const time = elapsed / stage.duration;
              const progress = time * time * (3 - 2 * time);
              camera.lookAt(
                interpolate(origin.pitch, stage.view.pitch, progress),
                wrap(origin.yaw + wrap(stage.view.yaw - origin.yaw) * progress),
                interpolate(origin.hfov, stage.view.hfov, progress), false,
              );
              cameraFrame = window.requestAnimationFrame(frame);
              return;
            }
            elapsed -= stage.duration;
            origin = stage.view;
          }
          cameraFrame = 0;
          camera.lookAt(target.pitch, target.yaw, target.hfov, false);
        };
        cameraFrame = window.requestAnimationFrame(frame);
      }
    }
    buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    status.textContent = point?.description ?? '';
  }

  function closeViewer(): void {
    cancelCameraSequence();
    observer?.disconnect();
    viewer?.destroy();
    viewer = undefined;
    loading = false;
    activateOnLoad = false;
    stage.setAttribute('aria-busy', 'false');
    container.hidden = true;
    intro.classList.remove('is-condensed');
    start.hidden = false;
    tools.hidden = true;
    tag.hidden = true;
    controls.hidden = true;
    instructions.hidden = true;
    section.classList.remove('is-exploring');
    lookAt();
  }

  function fail(): void {
    closeViewer();
    start.textContent = 'Tentar carregar novamente';
    status.textContent = 'O panorama não pôde ser aberto neste navegador. A prévia continua disponível.';
  }

  function activate(): void {
    section.classList.add('is-exploring');
    intro.classList.add('is-condensed');
    start.hidden = true;
    tools.hidden = false;
    tag.hidden = false;
    controls.hidden = false;
    instructions.hidden = false;
  }

  async function open(index?: number, preload = false): Promise<void> {
    if (loading) {
      if (index !== undefined) pendingPoint = index;
      if (!preload) {
        activateOnLoad = true;
        moveFocus = index === undefined;
        status.textContent = 'Carregando panorama…';
      }
      return;
    }
    if (viewer) {
      activate();
      lookAt(index);
      if (index === undefined) container.focus({ preventScroll: true });
      return;
    }
    pendingPoint = index;
    activateOnLoad = !preload;
    moveFocus = !preload && index === undefined;
    loading = true;
    stage.setAttribute('aria-busy', 'true');
    if (!preload) status.textContent = 'Carregando panorama…';
    try {
      const { createPanorama } = await import('../utils/panorama-viewer');
      if (signal.aborted) return;
      container.hidden = false;
      viewer = createPanorama(container, {
        ...initial,
        panorama: `${imageDirectory}paisagem-360.jpg`,
        hotSpots: points.map((point, position) => ({
          pitch: point.pitch, yaw: point.yaw, type: 'info', text: point.label,
          createTooltipFunc: (marker) => {
            marker.classList.add('panorama-marker');
            marker.textContent = String(position + 1);
            marker.title = point.label;
          },
          clickHandlerFunc: () => lookAt(position),
        })),
      });
      viewer.on('error', fail);
      viewer.on('load', () => {
        const shouldFocus = moveFocus && document.activeElement === start;
        loading = false;
        stage.setAttribute('aria-busy', 'false');
        if (activateOnLoad) activate();
        lookAt(pendingPoint);
        if (shouldFocus) container.focus({ preventScroll: true });
      });
      observer = new ResizeObserver(() => viewer?.resize());
      observer.observe(container);
    } catch {
      if (!signal.aborted) fail();
    }
  }

  start.addEventListener('click', () => void open(), { signal });
  container.addEventListener('pointerdown', () => {
    if (viewer && !loading) {
      cancelCameraSequence();
      activate();
    }
  }, { signal });
  container.addEventListener('keydown', (event) => {
    if (viewer && !loading && event.key.startsWith('Arrow')) {
      cancelCameraSequence();
      activate();
    }
  }, { signal });
  buttons.forEach((button, index) => button.addEventListener('click', () => void open(index), { signal }));
  resetButton.addEventListener('click', () => lookAt(), { signal });
  function expand(active: boolean): void {
    section.classList.toggle('is-expanded', active);
    document.documentElement.classList.toggle('panorama-expanded', active);
    if (active) {
      for (let node: HTMLElement = section; node.parentElement && node !== document.body; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
          if (sibling instanceof HTMLElement && sibling !== node && !sibling.inert) {
            sibling.inert = true;
            blocked.push(sibling);
          }
        }
      }
    } else {
      blocked.forEach((element) => { element.inert = false; });
      blocked = [];
    }
    const label = active ? 'Sair da tela cheia' : 'Tela cheia';
    fullscreen.innerHTML = active ? minimize : maximize;
    fullscreen.title = label;
    fullscreen.setAttribute('aria-label', label);
  }
  fullscreen.hidden = false;
  fullscreen.addEventListener('click', () => expand(!section.classList.contains('is-expanded')), { signal });
  function leave(): void {
    if (section.classList.contains('is-expanded')) expand(false);
    closeViewer();
    start.focus({ preventScroll: true });
  }
  section.querySelector('[data-panorama-close]')!.addEventListener('click', leave, { signal });
  section.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (section.classList.contains('is-expanded')) {
      expand(false);
      fullscreen.focus();
    } else if (viewer) leave();
  }, { signal });
  section.querySelector('[data-explore]')!.addEventListener('click', () => {
    if (section.classList.contains('is-expanded')) expand(false);
  }, { signal });
  // Keep the lightweight preview available while the first scene initializes.
  const preload = window.setTimeout(() => { if (!viewer && !loading) void open(undefined, true); }, 0);
  return () => {
    window.clearTimeout(preload);
    cancelCameraSequence();
    if (section.classList.contains('is-expanded')) expand(false);
    events.abort();
    observer?.disconnect();
    viewer?.destroy();
  };
}
