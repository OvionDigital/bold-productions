/**
 * Split-hero op de homepage ([data-split-half]): bij hover of focus (≥1280, muis) krijgt de
 * helft .is-hovered en speelt haar Vimeo-video vanaf het begin; bij verlaten pauzeert hij
 * (hover-vimeo.ts). Uit bij ?static=1 en prefers-reduced-motion: de foto blijft staan.
 */
import { motionEnabled } from './env';
import { bindHoverVimeo } from './hover-vimeo';

export function initSplitHero(): void {
  const halves = [...document.querySelectorAll<HTMLElement>('[data-split-half]')];
  if (!halves.length || !motionEnabled) return;

  const desktop = window.matchMedia('(min-width: 1280px) and (hover: hover)');
  halves.forEach((half) =>
    bindHoverVimeo(half, {
      enabled: () => desktop.matches,
      onEnter: () => half.classList.add('is-hovered'),
      onLeave: () => half.classList.remove('is-hovered'),
    }),
  );
}
