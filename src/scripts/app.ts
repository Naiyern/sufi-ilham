import { initGo } from './amazon';
import { initAudio } from './audio';
import { initCatalogue } from './catalogue.js';
import { initCmdk } from './cmdk';
import { initBook3D, bookRatio } from './books3d';
import { loadBooks, prefetchBooks, type Book } from './store';
import { setDialogOpen } from './dialog';
import { initMarkets } from './market';
import { initShelf } from './shelf';
import { initQuotes } from './quotes';
import { initCurtain } from './transition';
import { initFlow } from './flow';
import { initSeam, initPortraitLook } from './author';
import { initWelcome } from './welcome';
import { initLive } from './live';
import { initSky } from './sky';
import { initAtlas } from './atlas';
import { initSignal } from './signal';
import { initMedia } from './media';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) =>
  Array.from(r.querySelectorAll(s)) as T[];

/* ---------- first-visit cinematic welcome ---------- */
initWelcome();

/* ---------- cinematic pointer depth ---------- */
const initCinematicParallax = () => {
  const stages = $$<HTMLElement>('.editorial-hero, .book-hero, .s-hero');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const allowed = () => finePointer.matches && !reducedMotion.matches;
  if (!stages.length || !allowed()) return;

  const reset = (stage: HTMLElement) => {
    stage.style.removeProperty('--cinema-glow-x');
    stage.style.removeProperty('--cinema-glow-y');
    stage.querySelector<HTMLElement>('.hero-visual')?.style.removeProperty('--cinema-light-x');
    stage.querySelector<HTMLElement>('.hero-visual')?.style.removeProperty('--cinema-light-y');
    const portrait = stage.querySelector<HTMLImageElement>('.hero-image-wrap img');
    portrait?.style.removeProperty('--cinema-image-x');
    portrait?.style.removeProperty('--cinema-image-y');
  };

  stages.forEach((stage) => {
    let frame = 0;
    let clientX = 0;
    let clientY = 0;
    const spotlight = stage.querySelector<HTMLElement>('.hero-visual');
    const portrait = stage.querySelector<HTMLImageElement>('.hero-image-wrap img');

    const onMove = (event: PointerEvent) => {
      if (!allowed() || event.pointerType === 'touch') return;
      clientX = event.clientX;
      clientY = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!allowed()) return;

        const bounds = stage.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width));
        const y = Math.max(0, Math.min(1, (clientY - bounds.top) / bounds.height));
        stage.style.setProperty('--cinema-glow-x', `${Math.round(18 + x * 64)}%`);
        stage.style.setProperty('--cinema-glow-y', `${Math.round(16 + y * 66)}%`);

        if (spotlight) {
          const lightBounds = spotlight.getBoundingClientRect();
          const lightX = Math.max(0, Math.min(1, (clientX - lightBounds.left) / lightBounds.width));
          const lightY = Math.max(0, Math.min(1, (clientY - lightBounds.top) / lightBounds.height));
          spotlight.style.setProperty('--cinema-light-x', `${Math.round(25 + lightX * 50)}%`);
          spotlight.style.setProperty('--cinema-light-y', `${Math.round(22 + lightY * 56)}%`);
        }

        if (portrait) {
          portrait.style.setProperty('--cinema-image-x', `${((.5 - x) * 12).toFixed(1)}px`);
          portrait.style.setProperty('--cinema-image-y', `${((.5 - y) * 9).toFixed(1)}px`);
        }
      });
    };

    const onLeave = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      reset(stage);
    };
    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerleave', onLeave, { passive: true });
    reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) onLeave(); });
    finePointer.addEventListener('change', () => { if (!finePointer.matches) onLeave(); });
  });
};
initCinematicParallax();

/* Reveal the closing words once, only when motion and observation are available.
   Without either, the quote stays readable immediately. */
const initQuoteScene = () => {
  const scene = document.querySelector<HTMLElement>('.closing-quote');
  if (!scene || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  scene.classList.add('quote-ready');
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      scene.classList.add('quote-entered');
      observer.disconnect();
    }
  }, { threshold: 0.2 });
  observer.observe(scene);
};
initQuoteScene();

/* ---------- marketplaces ---------- */
// Promote the visitor's own Amazon store everywhere a buy link appears.
initMarkets();

/* ---------- images that fail, fail quietly ---------- */
initMedia();

/* ---------- the living sky, the atlas and the telemetry ---------- */
initSky();
initAtlas();
initSignal();

/* ---------- the reading room's wall ---------- */
// One line on the page, a different one on every visit, and a slow turn while
// you read. Fetches the deck only if a stage is actually present.
initQuotes();
initSeam();
initPortraitLook();

/* ---------- the shelf ---------- */
// The site remembers which books you opened, on this device only.
initShelf();

/* ---------- the reader's passage through the existing scenes ---------- */
initFlow();

/* ---------- buy bar ---------- */
/* On a phone the hero's buy button scrolls away within a screen. Once it has
   gone, the same action floats at the bottom. Marked inert while off-screen,
   so it is never an invisible tab stop. */
const initBuyBar = () => {
  const bar = $('#buyBar');
  const actions = $('.book-hero-actions');
  if (!bar || !actions || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(([entry]) => {
    const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    bar.classList.toggle('show', show);
    bar.setAttribute('aria-hidden', String(!show));
    bar.toggleAttribute('inert', !show);
  }, { threshold: 0 });
  observer.observe(actions);
};
initBuyBar();

/* ---------- nav ---------- */
const nav = $('#nav');
const menu = $('#menu');
const burger = $('#burger');
const compactNav = () => matchMedia('(max-width: 1180px)').matches;
const setMenu = (open: boolean, restoreFocus = false) => {
  const compact = compactNav();
  const visible = compact && open;
  menu?.classList.toggle('open', visible);
  menu?.setAttribute('aria-hidden', String(compact && !visible));
  if (menu) menu.inert = compact && !visible;
  document.body.classList.toggle('menu-open', visible);
  burger?.setAttribute('aria-expanded', String(visible));
  burger?.setAttribute('aria-label', visible ? 'Close navigation menu' : 'Open navigation menu');
  if (visible) requestAnimationFrame(() => menu?.querySelector('a')?.focus({ preventScroll: true }));
  else if (restoreFocus) burger?.focus();
};
if (menu) setMenu(false);
burger?.addEventListener('click', () => setMenu(!menu?.classList.contains('open')));
$$('#menu a').forEach((a) => a.addEventListener('click', () => setMenu(false, true)));
/* tap on the scrim (or anywhere outside) closes the menu */
document.addEventListener('click', (e) => {
  if (!menu?.classList.contains('open')) return;
  const t = e.target as Node;
  if (menu.contains(t) || (burger && burger.contains(t))) return;
  setMenu(false);
});
addEventListener('keydown', (e) => {
  if (!menu?.classList.contains('open')) return;
  if (e.key === 'Escape') { setMenu(false, true); return; }
  if (e.key === 'Tab') {
    const focusable = [
      ...$$<HTMLElement>('a[href]', menu),
      ...(burger ? [burger] : []),
    ];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  }
});
addEventListener('resize', () => setMenu(false));

/* ---------- scroll: progress, sticky nav, to-top ---------- */
const progress = $('#progress');
const toTop = $('#toTop');
let ticking = false;
const onScroll = () => {
  const y = window.scrollY;
  const h = document.documentElement.scrollHeight - window.innerHeight;
  progress?.style.setProperty('--p', String(h > 0 ? y / h : 0));
  nav?.classList.toggle('stuck', y > 40);
  toTop?.classList.toggle('show', y > 700);
  ticking = false;
};
addEventListener(
  'scroll',
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  },
  { passive: true },
);
onScroll();
toTop?.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));

/* ---------- reveal + animated counters ---------- */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e, i) => {
        if (e.isIntersecting) {
          /* Brothers caught in the same frame arrive together: stagger them
             a hand's breadth apart so a wall of tiles rises like a wave
             instead of a curtain. Capped so a fast flick never lags. */
          if (i > 0 && i <= 8) (e.target as HTMLElement).style.setProperty('--d', `${i * 55}ms`);
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }),
    /* A fraction of the element is the wrong measure: the catalogue grid is
       taller than ten phone screens, so 12% of it can never be on screen at
       once and the whole wall stayed invisible. Any intersection will do; the
       bottom margin keeps the cue where it was. */
    { threshold: 0, rootMargin: '0px 0px -8% 0px' },
  );
  $$('.reveal').forEach((el) => io.observe(el));

  /* A hard flick of the thumb can carry a block past the observer between two
     frames; that block would then sit at opacity 0 above the fold for ever.
     Once scrolling settles — and not on every frame — anything already at or
     above the fold is shown. */
  const settle = () =>
    $$('.reveal:not(.in)').forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in');
    });
  let settleTimer: number | undefined;
  addEventListener(
    'scroll',
    () => {
      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, 180);
    },
    { passive: true },
  );
  addEventListener('scrollend', settle);
  addEventListener('load', settle);

  const counters = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        const target = Number(el.dataset.count || 0);
        const suffix = el.dataset.suffix || '';
        const dur = 1400;
        const t0 = performance.now();
        const tick = (t: number) => {
          const p = Math.min(1, (t - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased).toLocaleString() + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        counters.unobserve(el);
      }),
    { threshold: 0.6 },
  );
  $$('[data-count]').forEach((el) => counters.observe(el));
} else {
  $$('.reveal').forEach((el) => el.classList.add('in'));
}

/* ---------- catalogue filters, rich search, sort + live count ---------- */
initCatalogue();

/* Book shelves use native links; the details dialog is an optional enhancement. */
/* ---------- modal ---------- */
const modal = $('#modal');
let lastFocus: HTMLElement | null = null;

/* Prefetch the lazy book store on idle so a modal opens instantly on click. */
if (modal) prefetchBooks();

const openModal = (b: Book, slug: string, trigger?: HTMLElement | null) => {
  if (!modal) return;
  lastFocus = trigger ?? document.activeElement as HTMLElement;
  const img = $<HTMLImageElement>('#mImg')!;
  /* The cover may not arrive: the plate underneath carries the title, so the
     sheet never shows a torn frame. */
  const cover = $<HTMLElement>('#mCover');
  const initials = (b.altTitle || b.title).replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean)
    .slice(0, 2).map((x: string) => x[0].toUpperCase()).join('');
  const initEl = $('#mInitials');
  if (initEl) initEl.textContent = initials;
  const initTitle = $('#mInitialsTitle');
  if (initTitle) initTitle.textContent = b.title;
  cover?.classList.remove('failed');
  img.classList.remove('is-broken');
  img.src = b.img;
  img.alt = `${b.altTitle || b.title} cover`;
  /* the sheet shows the same object as the shelf: same bulk, same spine */
  const book = $<HTMLElement>('.modal .b3d');
  book?.style.setProperty('--b3d-ratio', bookRatio(b.pages ?? 280).toFixed(3));
  const spine = $('.modal .b3d-spine-title');
  if (spine) spine.textContent = b.altTitle || b.title;
  $('#mKicker')!.textContent = b.kicker || '';

  const status = $<HTMLElement>('#mStatus')!;
  status.textContent = b.comingSoon ? 'Forthcoming' : b.free ? 'Free to read online' : 'Available now';
  status.hidden = false;
  const titleEl = $('#mTitle')!;
  titleEl.textContent = b.title;
  titleEl.setAttribute('lang', b.language || 'en');
  if (b.dir) titleEl.setAttribute('dir', b.dir); else titleEl.removeAttribute('dir');

  const alt = $<HTMLElement>('#mAltTitle')!;
  alt.textContent = b.altTitle || '';
  alt.hidden = !b.altTitle;
  const sub = $<HTMLParagraphElement>('#mSub')!;
  sub.textContent = b.sub || '';
  sub.hidden = !b.sub;
  sub.setAttribute('lang', b.language || 'en');
  const quote = $<HTMLParagraphElement>('#mQuote')!;
  quote.textContent = b.quote || '';
  quote.hidden = !b.quote;
  quote.setAttribute('lang', b.language || 'en');
  if (b.dir) quote.setAttribute('dir', b.dir); else quote.removeAttribute('dir');
  $('#mDesc')!.innerHTML = b.desc || '';

  const specList = $<HTMLUListElement>('#mSpec')!;
  specList.replaceChildren(...(b.spec || []).map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));

  const buy = $('#mBuy')!;
  // every marketplace the title is listed in, in the same order as the book
  // page; the visitor's own store (detected by market.ts) leads
  const stores = [
    { id: 'us', label: 'Amazon.com', url: b.us },
    { id: 'uk', label: 'Amazon.co.uk', url: b.uk },
    { id: 'in', label: 'Amazon.in', url: b.in },
    { id: 'ca', label: 'Amazon.ca', url: b.ca },
    { id: 'au', label: 'Amazon.com.au', url: b.au },
    { id: 'paperback', label: 'Paperback', url: b.paperback },
  ].filter((store): store is { id: string; label: string; url: string } => Boolean(store.url));
  if (b.free && b.read) stores.unshift({ id: 'read', label: 'Read free online', url: b.read });
  const localMarket = document.documentElement.dataset.market;
  if (localMarket) {
    stores.sort((a, z) => (a.id === localMarket ? -1 : z.id === localMarket ? 1 : 0));
  }
  buy.replaceChildren(...stores.map((store, index) => {
    const link = document.createElement('a');
    link.className = `btn${index === 0 ? ' pri' : ''}`;
    link.dataset.market = store.id;
    link.href = store.url;
    link.textContent = store.label;
    const external = new URL(store.url, location.href).origin !== location.origin;
    if (external) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
    return link;
  }));

  const pageLink = $<HTMLAnchorElement>('#mPage')!;
  pageLink.href = `${modal.getAttribute('data-base') || ''}/books/${encodeURIComponent(slug)}/`;
  pageLink.textContent = 'Open full book page →';

  setDialogOpen(modal, true);
  document.body.style.overflow = 'hidden';
  $('#modalClose')?.focus();
};

const closeModal = () => {
  setDialogOpen(modal, false);
  document.body.style.overflow = '';
  lastFocus?.focus({ preventScroll: true });
};

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const bookLink = t.closest('a.book-tile, a.spine, a.release-cover-link') as HTMLAnchorElement | null;
  const mouse = e as MouseEvent;
  if (bookLink && (mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.button !== 0)) return;
  if (bookLink) e.preventDefault();

  if (t.closest('.js-open, .book-tile, .spine')) {
    const card = t.closest('[data-slug]') as HTMLElement | null;
    const slug = card?.dataset.slug;
    if (slug) {
      const candidate = t.closest('a.book-tile, a.spine, a.release-cover-link, button.js-open') as HTMLElement | null;
      const trigger = candidate?.matches('a[href], button, [tabindex]:not([tabindex="-1"])')
        ? candidate
        : document.activeElement as HTMLElement;
      loadBooks().then((db) => {
        const b = db[slug];
        if (b) openModal(b, slug, trigger);
        else {
          const fallback = bookLink?.href || `${modal?.getAttribute('data-base') || ''}/books/${encodeURIComponent(slug)}/`;
          window.location.assign(fallback);
        }
      });
    }
  }
  if (t.closest('#modalClose') || t === modal) closeModal();
});
addEventListener('keydown', (e) => {
  if (!modal?.classList.contains('open')) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeModal();
    return;
  }
  if (e.key === 'Tab') {
    const focusable = Array.from(modal.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  }
});

/* ---------- contact fields → WhatsApp (never submitted to this server) ---------- */
const contactGroup = $<HTMLElement>('#waForm');
const contactSend = $<HTMLButtonElement>('#waSend');
const showWhatsAppDraft = (note: HTMLElement | null, url: string) => {
  if (!note) return;
  note.replaceChildren(document.createTextNode('WhatsApp should open with your draft. If it did not, '));
  const fallback = document.createElement('a');
  fallback.href = url;
  fallback.target = '_blank';
  fallback.rel = 'noopener';
  fallback.textContent = 'open the draft here';
  note.append(fallback, document.createTextNode('. Choose Send in WhatsApp only if you want to contact the author.'));
};
const sendContactMessage = () => {
  if (!contactGroup) return;
  const fields = Array.from(contactGroup.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[name]'));
  const data = new FormData();
  for (const field of fields) {
    if (!field.reportValidity()) return;
    data.set(field.name, field.value);
  }
  const message = [
    'Hello Sufi Ilham,',
    '',
    `Name: ${data.get('name') || ''}`,
    `Email: ${data.get('email') || ''}`,
    `Subject: ${data.get('subject') || ''}`,
    '',
    `${data.get('message') || ''}`,
  ].join('\n');
  const url = new URL(`https://wa.me/${contactGroup.dataset.phone}`);
  url.searchParams.set('text', message);
  window.open(url.href, '_blank', 'noopener');
  showWhatsAppDraft($('#waNote'), url.href);
};
contactSend?.addEventListener('click', sendContactMessage);
contactGroup?.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); sendContactMessage(); }
  });
});

/* ---------- new-release request → WhatsApp ---------- */
const news = $<HTMLElement>('#newsForm');
const newsEmail = $<HTMLInputElement>('#newsEmail');
const newsSend = $<HTMLButtonElement>('#newsSend');
const sendReleaseRequest = () => {
  if (!news || !newsEmail?.reportValidity()) return;
  const email = newsEmail.value.trim();
  if (!email) return;
  (window as any).plausible?.('New Release Request');
  const url = new URL(`https://wa.me/${news.dataset.phone}`);
  url.searchParams.set('text', `Hello Sufi Ilham,\n\nI would like to hear about new releases.\nEmail: ${email}`);
  window.open(url.href, '_blank', 'noopener');
  showWhatsAppDraft($('#newsNote'), url.href);
  newsEmail.value = '';
};
newsSend?.addEventListener('click', sendReleaseRequest);
newsEmail?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); sendReleaseRequest(); }
});

/* ---------- soundtrack, Amazon interstitial ---------- */
initGo();
initAudio();
initCmdk();

/* ---------- physical books: pointer depth on every cover ---------- */
initBook3D();

/* ---------- per-article reading progress ---------- */
const bp = $('#bpBar');
if (bp) {
  const article = $('#bookBody');
  const onBp = () => {
    if (!article) return;
    const r = article.getBoundingClientRect();
    const total = r.height - innerHeight;
    const done = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
    bp.style.setProperty('--bp', String(done));
  };
  addEventListener('scroll', onBp, { passive: true });
  onBp();
}

/* ---------- ZENITH: passive furniture on every page ---------- */
/* Section spy: the masthead quietly marks the chapter on screen. Purely
   decorative — it never moves focus and never claims aria-current. */
const initNavSpy = () => {
  if (!('IntersectionObserver' in window)) return;
  const links = $$<HTMLAnchorElement>('.mast nav a[href*="#"]');
  if (!links.length) return;
  const byId = new Map<string, HTMLAnchorElement>();
  links.forEach((a) => {
    const id = a.hash.slice(1);
    if (id) byId.set(id, a);
  });
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const link = byId.get(e.target.id);
      if (!link) return;
      links.forEach((l) => l.classList.remove('is-current'));
      link.classList.add('is-current');
    });
  }, { rootMargin: '-38% 0px -55% 0px', threshold: 0 });
  for (const id of byId.keys()) {
    const target = document.getElementById(id);
    if (target) spy.observe(target);
  }
};
initNavSpy();

/* The author's local time in the colophon — Talwara, Punjab keeps IST. */
const initAuthorTime = () => {
  const el = $('[data-author-time]');
  if (!el) return;
  const fmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
  const tick = () => {
    const time = fmt.format(new Date()).replace(/\s+/g, ' ').trim();
    el.textContent = `Talwara, Punjab · ${time} IST · the author's time`;
  };
  tick();
  setInterval(tick, 30000);
};
initAuthorTime();

/* Character counts for the message fields (600 cap matches maxlength). */
const initCharCounts = () => {
  $$<HTMLElement>('[data-charcount]').forEach((wrap) => {
    const id = wrap.dataset.charcount;
    const field = id ? document.getElementById(id) as HTMLTextAreaElement | null : null;
    const num = wrap.querySelector('[data-charcount-n]');
    if (!field || !num) return;
    const update = () => {
      num.textContent = String(field.value.length);
      wrap.classList.toggle('near', field.value.length >= 540);
    };
    field.addEventListener('input', update);
    update();
  });
};
initCharCounts();
initLive();

/* ---------- the cut between pages ----------
   Registered last on purpose: a click that opens the dialog or the palette is
   already handled by then, and those must never raise the curtain. */
initCurtain();

export {};
