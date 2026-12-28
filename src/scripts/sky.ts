/* SKY — a living canvas behind the night scenes.
 *
 * The site already paints a static star texture in CSS. This adds the
 * moving half: three parallax layers of stars, slow drifting nebula
 * blooms and the occasional comet with a tail.
 *
 * Ground rules (the same ones the rest of the site obeys):
 *   • one requestAnimationFrame loop drives every canvas on the page;
 *   • a canvas that scrolls out of view stops drawing;
 *   • the loop stops entirely when the tab is hidden;
 *   • with prefers-reduced-motion the sky is drawn once and then frozen;
 *   • nothing here is interactive, so it is aria-hidden by its author.
 */

type Star = {
  x: number;
  y: number;
  r: number;
  depth: number;
  phase: number;
  hue: string;
};

type Blob = {
  x: number;
  y: number;
  r: number;
  color: [number, number, number];
  drift: number;
  phase: number;
};

type Comet = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
};

type Sky = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  dpr: number;
  stars: Star[];
  blobs: Blob[];
  comets: Comet[];
  nextComet: number;
  visible: boolean;
  t: number;
};

const HUES: string[] = [
  'rgba(255, 252, 240, ',
  'rgba(196, 224, 255, ',
  'rgba(255, 228, 190, ',
  'rgba(214, 200, 255, ',
];

/* Deterministic pseudo-random: the sky is the same every visit, so the
   scene never reshuffles itself under the reader. */
const makeRandom = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const skies: Sky[] = [];
let frame = 0;
let last = 0;
let running = false;

const reduced = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const buildStars = (random: () => number, count: number): Star[] => {
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    const depth = random();
    stars.push({
      x: random() * 100,
      y: random() * 100,
      r: 0.35 + depth * 1.25,
      depth,
      phase: random() * Math.PI * 2,
      hue: HUES[Math.floor(random() * HUES.length)],
    });
  }
  return stars;
};

const buildBlobs = (random: () => number): Blob[] => {
  const palette: [number, number, number][] = [
    [116, 233, 255],
    [183, 156, 255],
    [255, 143, 176],
    [255, 201, 120],
  ];
  const blobs: Blob[] = [];
  const count = 3 + Math.floor(random() * 2);
  for (let i = 0; i < count; i++) {
    blobs.push({
      x: random() * 100,
      y: random() * 100,
      r: 18 + random() * 26,
      color: palette[Math.floor(random() * palette.length)],
      drift: 0.06 + random() * 0.16,
      phase: random() * Math.PI * 2,
    });
  }
  return blobs;
};

/* A full-bleed canvas at devicePixelRatio 2 would clear millions of pixels
   every frame. The sky is a soft field of points, so it is rendered at a
   capped resolution and scaled up — the fill rate stays small and the
   picture stays smooth. */
const MAX_PIXELS = 1_200_000;

/* The sky is a slow field. Drawing it at the display's refresh rate buys
   nothing visible and costs a lot of fill, so it is refreshed on its own
   clock: thirty times a second is more than the eye can read here. */
const FRAME_MS = 1000 / 30;

const resize = (sky: Sky) => {
  const rect = sky.canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  let dpr = Math.min(2, window.devicePixelRatio || 1);
  const area = w * h * dpr * dpr;
  if (area > MAX_PIXELS) dpr = Math.max(0.5, dpr * Math.sqrt(MAX_PIXELS / area));
  if (sky.w === w && sky.h === h && Math.abs(sky.dpr - dpr) < 0.01) return;
  sky.w = w;
  sky.h = h;
  sky.dpr = dpr;
  sky.canvas.width = Math.round(w * dpr);
  sky.canvas.height = Math.round(h * dpr);
  sky.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
};

const spawnComet = (sky: Sky, random: () => number) => {
  const angle = random() * Math.PI * 2;
  const speed = 0.18 + random() * 0.22;
  sky.comets.push({
    x: random() * 120 - 10,
    y: random() * 60 - 10,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: 1,
  });
};

const draw = (sky: Sky, dt: number, random: () => number) => {
  const { ctx, w, h } = sky;
  if (!w || !h) return;
  ctx.clearRect(0, 0, w, h);
  sky.t += dt;

  /* nebula — soft blooms that breathe */
  ctx.globalCompositeOperation = 'screen';
  for (const blob of sky.blobs) {
    const breathe = 1 + Math.sin(sky.t * blob.drift + blob.phase) * 0.16;
    const x = (blob.x + Math.sin(sky.t * blob.drift * 0.6 + blob.phase) * 3) * (w / 100);
    const y = (blob.y + Math.cos(sky.t * blob.drift * 0.5 + blob.phase) * 2) * (h / 100);
    const radius = blob.r * breathe * (Math.min(w, h) / 100);
    const [r, g, b] = blob.color;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, .085)`);
    gradient.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, .035)`);
    gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  /* stars — three depths, the near ones drifting a little faster */
  for (const star of sky.stars) {
    const drift = Math.sin(sky.t * 0.05 + star.phase) * star.depth * 0.6;
    const x = ((star.x + drift) % 100) * (w / 100);
    const y = star.y * (h / 100);
    const twinkle = 0.55 + Math.sin(sky.t * (0.6 + star.depth) + star.phase) * 0.45;
    const alpha = (0.25 + star.depth * 0.6) * twinkle;
    ctx.fillStyle = `${star.hue}${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, star.r * (0.7 + star.depth * 0.7), 0, Math.PI * 2);
    ctx.fill();
  }

  /* comets — one at a time, with a fading tail */
  if (sky.comets.length === 0) {
    sky.nextComet -= dt;
    if (sky.nextComet <= 0) {
      spawnComet(sky, random);
      sky.nextComet = 9 + random() * 12;
    }
  }
  for (let i = sky.comets.length - 1; i >= 0; i--) {
    const comet = sky.comets[i];
    comet.x += comet.vx * dt;
    comet.y += comet.vy * dt;
    comet.life -= dt * 0.16;
    if (comet.life <= 0 || comet.x < -20 || comet.x > 120 || comet.y < -20 || comet.y > 120) {
      sky.comets.splice(i, 1);
      continue;
    }
    const x = comet.x * (w / 100);
    const y = comet.y * (h / 100);
    const tail = 14 * comet.life;
    const gradient = ctx.createLinearGradient(x, y, x - comet.vx * tail * 4, y - comet.vy * tail * 4);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${(0.85 * comet.life).toFixed(3)})`);
    gradient.addColorStop(0.4, `rgba(150, 210, 255, ${(0.28 * comet.life).toFixed(3)})`);
    gradient.addColorStop(1, 'rgba(120, 180, 255, 0)');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - comet.vx * tail * 4, y - comet.vy * tail * 4);
    ctx.stroke();
  }

  ctx.globalCompositeOperation = 'source-over';
};

const tick = (now: number) => {
  frame = 0;
  /* The sky keeps its own clock: a slow field does not need every frame
     the display offers, and the saved frames are the difference between a
     smooth page and a hot one on a laptop. */
  if (last && now - last < FRAME_MS - 1) {
    if (running) frame = requestAnimationFrame(tick);
    return;
  }
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
  last = now;
  for (const sky of skies) {
    if (!sky.visible) continue;
    draw(sky, dt, Math.random);
  }
  if (running) frame = requestAnimationFrame(tick);
};

const wake = () => {
  if (running || !skies.length) return;
  running = true;
  last = 0;
  frame = requestAnimationFrame(tick);
};

const sleep = () => {
  running = false;
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
};

export function initSky(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const canvases = Array.from(document.querySelectorAll<HTMLCanvasElement>('canvas[data-sky]'));
  if (!canvases.length) return;

  canvases.forEach((canvas, index) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const random = makeRandom(20260104 + index * 7919);
    const sky: Sky = {
      canvas,
      ctx,
      w: 0,
      h: 0,
      dpr: 0,
      stars: buildStars(random, 190),
      blobs: buildBlobs(random),
      comets: [],
      nextComet: 3 + random() * 6,
      visible: true,
      t: 0,
    };
    skies.push(sky);
    resize(sky);

    /* A canvas inside a section that is laid out late (or resized by the
       fonts arriving) still has to end up the right size. */
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(() => {
        resize(sky);
        /* a still sky has to be repainted when its box changes — resizing
           a canvas clears it */
        if (reduced()) draw(sky, 0, Math.random);
      });
      observer.observe(canvas);
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          sky.visible = entries.some((entry) => entry.isIntersecting);
          if (sky.visible) wake();
        },
        { rootMargin: '120px' },
      );
      observer.observe(canvas);
    }
  });

  const onResize = () => {
    for (const sky of skies) resize(sky);
    if (reduced()) for (const sky of skies) draw(sky, 0, Math.random);
  };
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sleep();
    else wake();
  });

  if (reduced()) {
    /* one still frame, then nothing */
    for (const sky of skies) draw(sky, 0, Math.random);
    return;
  }

  wake();
}
