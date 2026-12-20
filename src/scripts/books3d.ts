/**
 * Pointer-driven depth for the `.b3d` book objects.
 *
 * The resting 3D pose comes from CSS, so the covers still look like physical
 * books with no JavaScript at all. This module only adds the small parallax
 * that makes them feel like objects on a table: the board turns a few degrees
 * toward the pointer and the sheen follows it.
 *
 * It is deliberately conservative:
 *  - skipped entirely for `prefers-reduced-motion: reduce`;
 *  - pointer tracking only for fine pointers (touch scrolling is untouched);
 *  - one rAF per book, values clamped by the constants below;
 *  - keyboard focus tilts the book on the wrapping link, then resets on blur.
 */

/** Bulk, measured in the book's own width the way a real one is: roughly a
 *  sixth of its width at 300 pages, and clamped so nothing becomes a wafer or
 *  a brick. Used by the component at build time and by the dialog at run time,
 *  so a book is exactly as thick in both places. */
export function bookRatio(pages?: number | null): number {
  // a book whose length is not known yet gets a middling spine, never a wafer
  const count = typeof pages === 'number' && Number.isFinite(pages) && pages > 0 ? pages : 280;
  return Math.max(0.07, Math.min(0.22, 0.05 + count / 3000));
}

const REST_Y = 22;
const REST_X = -6;
const REACH_Y = 9;
const REACH_X = 7;

export function initBook3D(): void {
  const books = document.querySelectorAll<HTMLElement>('[data-book3d]');
  if (!books.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  books.forEach((book) => {
    const obj = book.querySelector<HTMLElement>('.b3d-obj');
    if (!obj) return;

    /* Inertia: the board does not snap to the pointer — it chases it,
       easing out as it arrives, and glides home on leave the way a real
       book settles back on the table. The loop stops itself at rest. */
    let frame = 0;
    let cx = 0;
    let cy = 0;
    let tx = 0;
    let ty = 0;

    const clearPose = () => {
      obj.style.removeProperty('--b3d-ry');
      obj.style.removeProperty('--b3d-rx');
      book.style.removeProperty('--gx');
      book.style.removeProperty('--gy');
    };

    const paint = () => {
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;
      if (Math.abs(tx - cx) < 0.0006) cx = tx;
      if (Math.abs(ty - cy) < 0.0006) cy = ty;
      obj.style.setProperty('--b3d-ry', `${(REST_Y - cx * REACH_Y).toFixed(2)}deg`);
      obj.style.setProperty('--b3d-rx', `${(REST_X + cy * REACH_X).toFixed(2)}deg`);
      book.style.setProperty('--gx', `${(22 + (cx + 0.5) * 56).toFixed(1)}%`);
      book.style.setProperty('--gy', `${(6 + (cy + 0.5) * 52).toFixed(1)}%`);
      if (cx !== tx || cy !== ty) {
        frame = requestAnimationFrame(paint);
      } else {
        frame = 0;
        if (tx === 0 && ty === 0) clearPose();
      }
    };

    const aim = (nx: number, ny: number) => {
      tx = nx;
      ty = ny;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const rest = () => aim(0, 0);

    if (finePointer) {
      book.addEventListener('pointermove', (event) => {
        const rect = book.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        aim(
          Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5)),
          Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5)),
        );
      });
      book.addEventListener('pointerleave', rest);
    }

    const link = book.closest('a');
    if (link) {
      /* Keyboard focus leans the book in the same way, then lets it rest. */
      link.addEventListener('focus', () => aim(-0.5, 0.285));
      link.addEventListener('blur', rest);
    }
  });
}
