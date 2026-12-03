import 'pannellum';
import 'pannellum/build/pannellum.css';

interface PanoramaOptions {
  panorama: string;
  pitch: number;
  yaw: number;
  hfov: number;
  hotSpots: {
    pitch: number; yaw: number; type: 'info'; text: string;
    createTooltipFunc: (marker: HTMLElement) => void;
    clickHandlerFunc: () => void;
  }[];
}

export interface PanoramaViewer {
  on(event: 'load' | 'error', callback: () => void): void;
  lookAt(pitch: number, yaw: number, hfov: number, animated: number | false): void;
  getPitch(): number;
  getYaw(): number;
  getHfov(): number;
  stopMovement(): void;
  resize(): void;
  destroy(): void;
}

declare global {
  interface Window {
    pannellum: { viewer(element: HTMLElement, config: PanoramaOptions & Record<string, unknown>): PanoramaViewer };
  }
}

export function createPanorama(container: HTMLElement, options: PanoramaOptions): PanoramaViewer {
  return window.pannellum.viewer(container, {
    ...options,
    type: 'equirectangular',
    autoLoad: true,
    showControls: false,
    mouseZoom: false,
    minHfov: 42,
    showFullscreenCtrl: false,
    ignoreGPanoXMP: true,
    compass: false,
    friction: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : .35,
    escapeHTML: true,
    strings: { loadingLabel: 'Carregando panorama…' },
  });
}
