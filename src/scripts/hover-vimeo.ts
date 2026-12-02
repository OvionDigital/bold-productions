/**
 * Vimeo-achtergrondvideo die bij hover afspeelt (VimeoBackground `playOnHover`).
 * Het iframe krijgt pas een src bij de eerste hover, en nooit vóór window.load; daarna
 * speelt hij bij elke hover vanaf het begin en pauzeert hij bij verlaten. Fade-in zodra
 * Vimeo 'play' meldt (CSS: .vimeo-bg.is-playing). Via postMessage, zonder player.js.
 * Gebruikt door split-hero.ts en initHoverVimeos (casekaarten, [data-hover-vimeo]).
 */
import { motionEnabled } from './env';

const VIMEO_ORIGIN = 'https://player.vimeo.com';

interface Player {
  wrapper: HTMLElement | null;
  iframe: HTMLIFrameElement | null;
  ready: boolean;
  wanted: boolean;
}

const players: Player[] = [];
let listening = false;
let pageLoaded = document.readyState === 'complete';
if (!pageLoaded) window.addEventListener('load', () => (pageLoaded = true), { once: true });

const post = (iframe: HTMLIFrameElement | null, method: string, value?: unknown) =>
  iframe?.contentWindow?.postMessage(JSON.stringify(value === undefined ? { method } : { method, value }), VIMEO_ORIGIN);

function listen(): void {
  if (listening) return;
  listening = true;
  window.addEventListener('message', (event) => {
    if (event.origin !== VIMEO_ORIGIN || typeof event.data !== 'string') return;
    const player = players.find((p) => p.iframe?.contentWindow === event.source);
    if (!player) return;
    let data: { event?: string };
    try {
      data = JSON.parse(event.data);
    } catch {
      return;
    }
    if (data.event === 'ready') {
      player.ready = true;
      post(player.iframe, 'addEventListener', 'play');
      // Muis is al weg voordat de speler klaar was: niet laten doorspelen
      if (!player.wanted) post(player.iframe, 'pause');
    }
    if (data.event === 'play' && player.wanted) player.wrapper?.classList.add('is-playing');
  });
}

/**
 * Koppelt de hover-video in `trigger` ([data-play-on-hover]) aan hover en focus van `trigger`.
 * `enabled()` bepaalt per hover of het mag (bijv. alleen ≥1280 met muis); `onEnter`/`onLeave`
 * voor extra klassen. Zonder video werken `onEnter`/`onLeave` gewoon. `hideOnLeave`: bij
 * verlaten fadet de video weg en is de foto weer te zien (anders blijft het stilstaande beeld).
 */
export function bindHoverVimeo(
  trigger: HTMLElement,
  {
    enabled = () => true,
    onEnter,
    onLeave,
    hideOnLeave = false,
  }: { enabled?: () => boolean; onEnter?: () => void; onLeave?: () => void; hideOnLeave?: boolean } = {},
): void {
  listen();
  const wrapper = trigger.querySelector<HTMLElement>('[data-play-on-hover]');
  const player: Player = { wrapper, iframe: wrapper?.querySelector('iframe') ?? null, ready: false, wanted: false };
  players.push(player);

  const enter = () => {
    if (!enabled()) return;
    onEnter?.();
    player.wanted = true;
    if (!player.iframe || !pageLoaded) return;
    if (!player.iframe.src && player.iframe.dataset.src) {
      player.iframe.src = player.iframe.dataset.src; // autoplay=1: start vanzelf
    } else if (player.ready) {
      post(player.iframe, 'setCurrentTime', 0);
      post(player.iframe, 'play');
    }
  };
  const leave = () => {
    onLeave?.();
    player.wanted = false;
    if (hideOnLeave) player.wrapper?.classList.remove('is-playing');
    if (player.ready) post(player.iframe, 'pause');
  };
  trigger.addEventListener('mouseenter', enter);
  trigger.addEventListener('focus', enter);
  trigger.addEventListener('mouseleave', leave);
  trigger.addEventListener('blur', leave);
}

/** Casekaarten e.d.: [data-hover-vimeo] met een VimeoBackground `playOnHover` erin. Alleen met een muis. */
export function initHoverVimeos(): void {
  const triggers = [...document.querySelectorAll<HTMLElement>('[data-hover-vimeo]')];
  if (!triggers.length || !motionEnabled) return;
  const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
  triggers.forEach((trigger) => bindHoverVimeo(trigger, { enabled: () => mouse.matches, hideOnLeave: true }));
}
