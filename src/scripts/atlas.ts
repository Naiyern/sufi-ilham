/* ATLAS — the catalogue map answers the pointer.
 *
 * The map is drawn and linked at build time; this script only adds the
 * narration. Pointing at (or tabbing to) a star fills the readout panel
 * with that book's facts, and the whole field leans a little toward the
 * cursor so the map feels like an instrument rather than a picture.
 *
 * Nothing here is required to use the map: every star is a real link to
 * its book page, and the readout is decorative (aria-hidden), so with
 * JavaScript off the map still works, it simply stays quiet.
 */

import { decodeText } from './decode';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) =>
  r.querySelector(s) as T | null;

const finePointer = () =>
  typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;

const calmMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initAtlas(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const field = $<HTMLElement>('[data-atlas]');
  if (!field) return;

  /* the readout sits beside the map, so it is looked up from the map's
     own wrapper rather than from inside the field */
  const map = field.closest('.atlas-map') ?? field;
  const readout = $<HTMLElement>('[data-atlas-readout]', map);
  const kicker = $<HTMLElement>('[data-atlas-kicker]', map);
  const title = $<HTMLElement>('[data-atlas-title]', map);
  const meta = $<HTMLElement>('[data-atlas-meta]', map);
  const nodes = Array.from(field.querySelectorAll<HTMLAnchorElement>('[data-atlas-node]'));

  const idle = () => {
    if (!readout || !title || !meta) return;
    readout.classList.add('is-idle');
    if (kicker) kicker.textContent = 'Live map';
    title.textContent = `${nodes.length} books, one sky`;
    meta.textContent = 'Point at a star to read it';
  };

  const show = (node: HTMLAnchorElement) => {
    if (!readout || !title || !meta) return;
    readout.classList.remove('is-idle');
    if (kicker) kicker.textContent = node.dataset.group ?? 'Title';
    /* the title resolves out of the noise as you arrive at it */
    decodeText(title, node.dataset.title ?? '', 620);
    meta.textContent = node.dataset.meta ?? '';
  };

  nodes.forEach((node) => {
    node.addEventListener('pointerenter', () => show(node));
    node.addEventListener('focus', () => show(node));
  });
  field.addEventListener('pointerleave', idle);
  field.addEventListener('focusout', (event) => {
    if (!(event as FocusEvent).relatedTarget) idle();
  });

  /* The field leans toward the cursor — a few degrees, no more. */
  if (finePointer() && !calmMotion()) {
    let frame = 0;
    let px = 0;
    let py = 0;
    const paint = () => {
      frame = 0;
      field.style.setProperty('--tilt-x', `${((0.5 - py) * 5).toFixed(2)}deg`);
      field.style.setProperty('--tilt-y', `${((px - 0.5) * 6).toFixed(2)}deg`);
    };
    field.addEventListener('pointermove', (event) => {
      const pointer = event as PointerEvent;
      if (pointer.pointerType === 'touch') return;
      const rect = field.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      px = (pointer.clientX - rect.left) / rect.width;
      py = (pointer.clientY - rect.top) / rect.height;
      if (!frame) frame = requestAnimationFrame(paint);
    });
    field.addEventListener('pointerleave', () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      field.style.setProperty('--tilt-x', '0deg');
      field.style.setProperty('--tilt-y', '0deg');
    });
  }

  idle();
}
