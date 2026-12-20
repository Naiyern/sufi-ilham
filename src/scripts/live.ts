/* LIVE — motion that answers the visitor in real time.
 *
 * Four small systems, one rule: nothing here moves unless a fine pointer
 * is present and the visitor has not asked for reduced motion, and every
 * loop stops itself the moment it settles. No scroll-jacking, no layout
 * work, no tab stops — transforms and custom properties only, so the
 * page is byte-identical in feel (and in DOM) with JavaScript off.
 *
 *  - spotlight: a pool of light follows the pointer across cards;
 *  - magnetic: primary buttons lean a few pixels toward the cursor and
 *    spring home on leave (the CSS transition supplies the spring);
 *  - parallax: [data-parallax] layers drift at different depths while
 *    ordinary scrolling does all the work;
 *  - cursor glow: one soft light trails the pointer with inertia.
 */

const finePointer = () =>
  typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;

const calmMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- a pool of light that follows the pointer over cards ---------- */
const initSpotlight = () => {
  const cards = document.querySelectorAll<HTMLElement>(
    '.book-tile, .release, .s-step, .edition-link, .path-card, .home-paths a',
  );
  cards.forEach((el) => {
    let frame = 0;
    let px = 0;
    let py = 0;
    const paint = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--mx', `${Math.round(px * 100)}%`);
      el.style.setProperty('--my', `${Math.round(py * 100)}%`);
    };
    el.addEventListener('pointermove', (e) => {
      if (!finePointer() || calmMotion() || e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      px = (e.clientX - r.left) / r.width;
      py = (e.clientY - r.top) / r.height;
      if (!frame) frame = requestAnimationFrame(paint);
    });
  });
};

/* ---------- primary buttons lean toward the cursor, then spring home ---------- */
const initMagnetic = () => {
  document.querySelectorAll<HTMLElement>('.btn.solid').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (!finePointer() || calmMotion() || e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      el.style.transform = `translate3d(${(dx * 7).toFixed(1)}px, ${(dy * 5).toFixed(1)}px, 0)`;
    });
    el.addEventListener('pointerleave', () => {
      /* Handing the transform back to CSS lets the spring transition
         carry it home with a whisper of overshoot. */
      el.style.transform = '';
    });
  });
};

/* ---------- depth while scrolling: layers drift at their own speed ---------- */
const initParallax = () => {
  const layers = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
  if (!layers.length) return;
  let frame = 0;
  const run = () => {
    frame = 0;
    if (calmMotion()) {
      layers.forEach((el) => el.style.removeProperty('transform'));
      return;
    }
    const mid = window.innerHeight / 2;
    layers.forEach((el) => {
      const speed = parseFloat(el.dataset.parallax || '0');
      if (!speed) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < -240 || r.top > window.innerHeight + 240) return;
      const delta = (r.top + r.height / 2 - mid) * speed;
      el.style.transform = `translate3d(0, ${delta.toFixed(1)}px, 0)`;
    });
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(run);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  run();
};

/* ---------- one soft light trailing the pointer, with inertia ---------- */
const initCursorGlow = () => {
  if (!finePointer() || calmMotion()) return;
  const glow = document.createElement('div');
  glow.className = 'cursor-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);

  let gx = window.innerWidth / 2;
  let gy = window.innerHeight / 2;
  let tx = gx;
  let ty = gy;
  let frame = 0;
  let shown = false;

  const loop = () => {
    if (calmMotion()) {
      glow.remove();
      frame = 0;
      return;
    }
    gx += (tx - gx) * 0.14;
    gy += (ty - gy) * 0.14;
    glow.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    if (Math.abs(tx - gx) > 0.4 || Math.abs(ty - gy) > 0.4) {
      frame = requestAnimationFrame(loop);
    } else {
      frame = 0;
    }
  };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || calmMotion()) return;
    tx = e.clientX;
    ty = e.clientY;
    if (!shown) {
      shown = true;
      gx = tx;
      gy = ty;
      glow.classList.add('on');
    }
    if (!frame) frame = requestAnimationFrame(loop);
  }, { passive: true });

  document.addEventListener('pointerleave', () => {
    shown = false;
    glow.classList.remove('on');
  });
};

export function initLive(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  initSpotlight();
  initMagnetic();
  initParallax();
  initCursorGlow();
}
