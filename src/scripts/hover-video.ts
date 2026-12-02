/**
 * Video die bij hover afspeelt ([data-hover-video] > video[data-src]: teamtegels, casekaarten).
 * De bron laadt vooraf zodra het element bijna in beeld is (alleen de eerste stukjes, preload),
 * zodat hij bij hover meteen start; was dat nog niet gebeurd, dan laadt hij bij de hover.
 * Bij verlaten pauzeert hij (Webflow team-hover-video). `.is-playing` op de video zodra hij
 * echt speelt, weg bij verlaten (voor een fade zonder zwart beeld ertussen).
 * Alleen met een muis en als beweging aan staat: op touch wordt er niets geladen.
 */
import { motionEnabled } from './env';

export function initHoverVideos(): void {
  const items = [...document.querySelectorAll<HTMLElement>('[data-hover-video]')];
  if (!items.length || !motionEnabled || !window.matchMedia('(hover: hover)').matches) return;

  const load = (video: HTMLVideoElement) => {
    if (video.src || !video.dataset.src) return;
    video.preload = 'auto';
    video.src = video.dataset.src;
  };

  const preload =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries, observer) =>
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              observer.unobserve(entry.target);
              const video = entry.target.querySelector<HTMLVideoElement>('video[data-src]');
              if (video) load(video);
            }),
          { rootMargin: '300px 0px' },
        )
      : null;

  items.forEach((item) => {
    const video = item.querySelector<HTMLVideoElement>('video[data-src]');
    if (!video) return;
    preload?.observe(item);
    let hovered = false;
    video.addEventListener('playing', () => {
      if (hovered) video.classList.add('is-playing');
    });
    item.addEventListener('mouseenter', () => {
      hovered = true;
      load(video);
      video.currentTime = 0;
      video.play().catch(() => {
        /* afspelen geweigerd: foto blijft staan */
      });
    });
    item.addEventListener('mouseleave', () => {
      hovered = false;
      video.pause();
      video.classList.remove('is-playing');
    });
  });
}
