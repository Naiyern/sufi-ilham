import { booksNow } from './store';
import { setDialogOpen } from './dialog';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Cinematic interstitial before handing the reader to Amazon. The tab is
   opened synchronously inside the click so it is never popup-blocked. */
export function initGo() {
  const ov = document.getElementById('goOv');
  if (!ov) return;

  const titleEl = ov.querySelector<HTMLElement>('.go-title')!;
  const subEl = ov.querySelector<HTMLElement>('.go-sub')!;
  const bookEl = ov.querySelector<HTMLElement>('.go-book')!;
  const cancel = ov.querySelector<HTMLElement>('.go-cancel')!;

  let timer: number | null = null;
  let target: string | null = null;
  let popup: Window | null = null;
  let returnFocus: HTMLElement | null = null;

  const hide = () => setDialogOpen(ov, false);
  const restoreFocus = () => {
    returnFocus?.focus({ preventScroll: true });
    returnFocus = null;
  };
  const close = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    hide();
    if (popup && !popup.closed) { try { popup.close(); } catch { /* ignore */ } }
    popup = null;
    restoreFocus();
  };

  const show = (url: string, cover: string, name: string, win: Window | null, trigger: HTMLElement) => {
    if (timer !== null) clearTimeout(timer);
    /* A second click must not orphan the first blank tab. */
    if (popup && win && popup !== win && !popup.closed) { try { popup.close(); } catch { /* ignore */ } }
    target = url;
    popup = win;
    returnFocus = trigger;
    (window as any).plausible?.('Amazon Click', { props: { book: name || url, url } });

    titleEl.textContent = name || 'Opening Amazon';
    subEl.textContent = 'Taking you to the secure Amazon store…';
    bookEl.replaceChildren();
    if (cover) {
      const image = document.createElement('img');
      image.src = cover;
      image.alt = '';
      bookEl.append(image);
    }
    cancel.textContent = 'Cancel';
    setDialogOpen(ov, true);
    cancel.focus({ preventScroll: true });

    timer = window.setTimeout(() => {
      /* If there is no live popup the reader closed it (or it was blocked):
         never navigate the current tab away as a fallback — that would
         destroy the page they were reading without their consent. They can
         simply click the store link again. */
      if (popup && !popup.closed) {
        try { (popup as any).opener = null; } catch { /* ignore */ }
        try { popup.location.replace(target!); popup.focus(); } catch { /* reader can re-click */ }
      }
      popup = null;
      timer = null;
      hide();
      restoreFocus();
    }, RM ? 200 : 1500);
  };

  cancel.addEventListener('click', close);
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
  addEventListener('keydown', (e) => {
    if (!ov.classList.contains('open')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') { e.preventDefault(); cancel.focus({ preventScroll: true }); }
  });

  document.addEventListener('click', (e) => {
    const me = e as MouseEvent;
    const a = (me.target as HTMLElement)?.closest?.('a[href*="amazon."]') as HTMLAnchorElement | null;
    if (!a) return;
    if (me.metaKey || me.ctrlKey || me.shiftKey || me.button !== 0) return;

    /* Open the placeholder tab synchronously inside the click (popup
       blockers allow that) BEFORE preventing the default navigation. If
       the popup is blocked we return without preventDefault, so the
       browser opens the Amazon link in a new tab as usual instead of the
       timer later hijacking this tab. */
    let win: Window | null = null;
    try { win = window.open('', '_blank'); } catch { win = null; }
    if (!win) return;
    e.preventDefault();
    try {
      (win as any).opener = null;
      const doc = win.document;
      doc.title = 'Opening Amazon…';
      doc.body.style.cssText =
        'margin:0;background:#07070a;color:#d9b45e;font:14px/1.6 system-ui;' +
        'display:grid;place-items:center;height:100vh';
      doc.body.textContent = 'Opening Amazon…';
    } catch { /* ignore — the redirect below still happens */ }

    const card = a.closest('[data-slug]') as HTMLElement | null;
    let cover = '';
    let nm = a.getAttribute('data-go-name') || '';
    if (card?.dataset.slug) {
      const d = booksNow()?.[card.dataset.slug];
      if (d) { cover = d.img; nm = nm || d.title; }
    }
    const mim = document.querySelector<HTMLImageElement>('#modal.open #mImg');
    if (!cover && mim) {
      cover = mim.src;
      nm = nm || document.getElementById('mTitle')?.textContent || '';
    }
    show(a.href, cover, nm, win, a);
  }, true);
}
