/* DECODE — type resolving out of noise.
 *
 * A line of text is briefly scrambled and then resolves, character by
 * character, left to right. It is an ornament: the real text is always
 * in the element, and the effect is skipped entirely when the visitor
 * has asked for reduced motion.
 */

const GLYPHS = '▚▞░▒▓█▛▜◢◣◤◥01/\\|<>{}[]()=+*#$%&@ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const calmMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* One element decodes one line at a time. Moving on cancels the line that
   was still resolving, so a fast sweep across the sky never leaves a stale
   title behind. */
const pending = new WeakMap<HTMLElement, number>();
const timers = new WeakMap<HTMLElement, number>();

export function decodeText(element: HTMLElement, text: string, duration = 900): void {
  if (!element || !text) return;
  const running = pending.get(element);
  if (running !== undefined) {
    cancelAnimationFrame(running);
    pending.delete(element);
  }
  const timer = timers.get(element);
  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(element);
  }
  if (calmMotion()) {
    element.textContent = text;
    return;
  }

  const letters = text.split('');
  const slots = letters.map((char) => (/[A-Za-z0-9]/.test(char) ? 1 : 0));
  const total = slots.reduce<number>((sum, value) => sum + value, 0);
  if (!total) {
    element.textContent = text;
    return;
  }

  element.classList.add('is-decoding');
  const started = performance.now();

  /* The line always ends in its real words, even if the browser throttles
     animation frames: a timer settles it whether or not the last frame
     was ever drawn. */
  const settle = () => {
    pending.delete(element);
    timers.delete(element);
    element.textContent = text;
    element.classList.remove('is-decoding');
  };
  timers.set(element, window.setTimeout(settle, duration + 120));

  const frame = () => {
    const elapsed = performance.now() - started;
    const p = Math.min(1, elapsed / duration);
    const settled = Math.floor(p * total);
    let seen = 0;
    element.textContent = letters
      .map((char, index) => {
        if (!slots[index]) return char;
        seen += 1;
        if (seen <= settled) return char;
        return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      })
      .join('');
    if (p < 1) {
      pending.set(element, requestAnimationFrame(frame));
    } else {
      settle();
    }
  };
  pending.set(element, requestAnimationFrame(frame));
}
