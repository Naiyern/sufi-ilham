/* MEDIA — images that fail, fail quietly.
 *
 * The covers live on a retailer's CDN. When that CDN is slow, blocked or
 * down, a page full of broken image icons is the worst thing a reader can
 * be shown. Every image on the site is therefore watched: if one fails it
 * is marked, and the surrounding surface paints a typographic plate
 * instead.
 *
 * This runs once, on load and on every new image, and never blocks
 * anything: an image that has already failed keeps its state.
 */

const BROKEN = 'is-broken';

const mark = (img: HTMLImageElement) => {
  if (img.dataset.broken === '1') return;
  img.dataset.broken = '1';
  img.classList.add(BROKEN);
  /* The shared <Cover> component paints its own plate; tell it to reveal. */
  const holder = img.closest('.cv');
  if (holder) holder.classList.add('failed');
  /* A cover that was only decoration can simply step aside. */
  if (img.closest('[data-cover-optional]')) img.remove();
};

/** Watch one image and any images added inside it later. */
const watch = (img: HTMLImageElement) => {
  if (img.dataset.watched === '1') return;
  img.dataset.watched = '1';
  /* An image that already failed before this ran. */
  if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) mark(img);
  img.addEventListener('error', () => mark(img), { once: true });
};

export function initMedia(): void {
  if (typeof document === 'undefined') return;

  const sweep = (root: ParentNode = document) => {
    root.querySelectorAll<HTMLImageElement>('img').forEach(watch);
  };
  sweep();

  /* `error` does not bubble, but it does capture. One listener on the
     document therefore sees every image that fails, including the ones
     created later by a script. */
  document.addEventListener(
    'error',
    (event) => {
      const target = event.target;
      if (target instanceof HTMLImageElement) mark(target);
    },
    true,
  );

  /* Images created after the first sweep (the command palette draws its
     own rows) are picked up by a mutation observer. */
  if ('MutationObserver' in window) {
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof HTMLImageElement) watch(node);
          else if (node instanceof Element) sweep(node);
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
}
