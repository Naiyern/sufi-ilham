/* SIGNAL — the small live instruments on the page.
 *
 *   • the telemetry console in the hero: the author's local time, the
 *     visitor's own store, how deep they have read, and a rotating log;
 *   • the decode effect: a line of type resolving out of noise as it
 *     enters the frame.
 *
 * Both are ornaments. The console is a set of live regions the reader
 * never has to read, and the decode leaves the real text in place the
 * moment it finishes.
 */

import { decodeText } from './decode';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) =>
  r.querySelector(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) =>
  Array.from(r.querySelectorAll<T>(s));

/* ------------------------------------------------------------------ *
 * the console
 * ------------------------------------------------------------------ */
const initConsole = () => {
  const console_ = $<HTMLElement>('[data-console]');
  if (!console_) return;

  const timeEl = $<HTMLElement>('[data-console-time]');
  const storeEl = $<HTMLElement>('[data-console-store]');
  const depthEl = $<HTMLElement>('[data-console-depth]');
  const logEl = $<HTMLElement>('[data-console-log]');
  const stateEl = $<HTMLElement>('[data-console-state]');

  /* The author's own clock — Talwara, Punjab keeps IST. */
  if (timeEl) {
    const fmt = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const tick = () => {
      timeEl.textContent = `${fmt.format(new Date())} IST`;
    };
    tick();
    setInterval(tick, 20000);
  }

  /* The visitor's own store, detected elsewhere on the page. */
  const MARKET_LABELS: Record<string, string> = {
    us: 'AMAZON.COM',
    uk: 'AMAZON.CO.UK',
    in: 'AMAZON.IN',
    ca: 'AMAZON.CA',
    au: 'AMAZON.COM.AU',
  };
  const paintStore = () => {
    if (!storeEl) return;
    const market = document.documentElement.dataset.market || '';
    storeEl.textContent = MARKET_LABELS[market] ?? 'GLOBAL';
  };
  paintStore();
  window.addEventListener('sufi:market', paintStore);

  /* How far down the archive they are. */
  if (depthEl) {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100))) : 0;
      depthEl.textContent = `${String(pct).padStart(3, '0')}%`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
  }

  /* A rotating log — the instrument never sits still. */
  if (logEl) {
    let lines: string[] = [];
    try {
      const raw = console_.dataset.log;
      if (raw) lines = JSON.parse(raw) as string[];
    } catch { /* malformed data: the console simply stays quiet */ }
    if (lines.length) {
      let index = 0;
      const show = () => {
        const line = lines[index % lines.length];
        index += 1;
        logEl.innerHTML = '';
        const label = document.createElement('b');
        label.textContent = '▸ ';
        logEl.append(label, document.createTextNode(line));
      };
      show();
      setInterval(show, 4200);
    }
  }

  /* The soundtrack lights the console when it is actually playing. */
  const audio = document.getElementById('bgm') as HTMLAudioElement | null;
  const sound = document.getElementById('sndBtn');
  const paintLive = () => {
    const on = Boolean(audio && !audio.paused);
    console_.classList.toggle('is-live', on);
    if (stateEl) stateEl.textContent = on ? 'SOUND ON' : 'LINKED';
  };
  audio?.addEventListener('play', paintLive);
  audio?.addEventListener('pause', paintLive);
  sound?.addEventListener('click', () => setTimeout(paintLive, 60));
  paintLive();
};

/* ------------------------------------------------------------------ *
 * decode — type resolving out of noise
 * ------------------------------------------------------------------ */
const initDecode = () => {
  const targets = $$<HTMLElement>('[data-decode]');
  if (!targets.length) return;

  const run = (element: HTMLElement) => {
    const original = element.dataset.decodeText ?? element.textContent ?? '';
    if (!original) return;
    element.dataset.decodeText = original;
    decodeText(element, original, 1100);
  };

  if (!('IntersectionObserver' in window)) {
    targets.forEach(run);
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target as HTMLElement);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.35 },
  );
  targets.forEach((element) => observer.observe(element));
};

export function initSignal(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  initConsole();
  initDecode();
}
