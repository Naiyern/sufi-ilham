import booksRaw from './books.json';
import { validateCatalogue } from './catalogue-schema';

export { GENRES, GENRE_LABELS, LANGUAGE_NAMES, validateCatalogue } from './catalogue-schema';

export type Book = {
  slug: string;
  title: string;
  sub?: string;
  kicker?: string;
  quote?: string;
  desc?: string;
  img: string;
  spec?: string[];
  us?: string;
  in?: string;
  uk?: string;
  ca?: string;
  au?: string;
  paperback?: string;
  seriesUrl?: string;
  comingSoon?: boolean;
  series?: 'maple' | 'tithe' | 'carto' | 'song' | 'nine-hours' | 'raven-ridge';
  order?: number;
  genre?: string;
  ku?: boolean;
  pages?: number | null;
  blurb?: string;
  /** ISO date (YYYY-MM-DD) or month (YYYY-MM) when the day is not verified. */
  published?: string;
  /** Free titles are read/downloaded on-site instead of sold on Amazon. */
  free?: boolean;
  /** Repo-relative path to the downloadable/readable PDF (e.g. reads/foo.pdf). */
  pdf?: string;
  /** Optional text-free cover artwork used for the animated cover treatment. */
  coverArt?: string;
  /** Text direction for the title/description, e.g. 'rtl' for Urdu/Arabic. */
  dir?: 'rtl' | 'ltr';
  /** BCP-47 language code for structured data and reader metadata. */
  language?: string;
  /** Optional romanised/alternate title for search and English UI. */
  altTitle?: string;
};

/**
 * Cache-busting tag appended to PDF URLs. Bump this whenever a manuscript
 * file is replaced so returning visitors never get a stale cached copy
 * (e.g. an old placeholder) from their browser.
 */
export const PDF_VERSION = '2';

/** Resolve a free book's PDF to a usable URL (same rules as coverUrl). */
export function pdfUrl(pdf: string, base = import.meta.env.BASE_URL): string {
  if (/^(https?:|data:)/.test(pdf)) return pdf;
  const url = `${base.replace(/\/$/, '')}/${pdf.replace(/^\//, '')}`;
  return `${url}?v=${PDF_VERSION}`;
}

export const books = booksRaw as Book[];

export const bookBySlug = (slug: string) => books.find((b) => b.slug === slug);

export const seriesBooks = (id: Book['series']) =>
  books.filter((b) => b.series === id).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

export const standalone = books.filter((b) => !b.series);

export type Series = {
  id: NonNullable<Book['series']>;
  name: string;
  tagline: string;
  hook?: string;
  lede: string;
  accent: string;
  note: string;
};

export const series: Series[] = [
  {
    id: 'nine-hours',
    name: 'The Nine Hours',
    tagline: 'A story of love, grief and the courage to be found.',
    lede: 'On the island of Santa Luzia, a letter writer and a bell restorer meet amid grief, unanswered words and the sound of bells above the sea.',
    accent: '#8199b8',
    note: 'Begin with The Ninth Bell, book one of The Nine Hours. The edition includes the companion story The First Letter.',
  },
  {
    id: 'maple',
    name: 'The Maple Falls Romance Series',
    tagline: 'Five love stories. One town that never lets go.',
    hook: 'Some towns change your life. This one will steal your heart.',
    lede:
      'Welcome to Maple Falls, Vermont — a small town at the end of a maple-lined street, where the bookshop keeps its lights on, the bakery keeps its ovens warm, and every love story gets the happily-ever-after it deserves.',
    accent: '#c9713f',
    note:
      'Grumpy sunshine. Enemies to lovers. Second chances. Snowdrifts. Fireworks. One town where everyone gets their ending — all five books are included in Kindle Unlimited.',
  },
  {
    id: 'tithe',
    name: 'The Tithe Crown Trilogy',
    tagline: 'Three books. One Crown that never lets go.',
    lede:
      'A completed adult gothic dark romantasy trilogy. The Crown cuts magic out of a soul that will not declare it — and sends its collectors to hunt down every shadow that hides.',
    accent: '#8d6bd6',
    note:
      'Enemies to lovers. Forced proximity. A morally grey collector who falls first. Obsessive devotion. Touch-her-and-die stakes. A slow burn that turns open-door only after it costs them something — all three books are included in Kindle Unlimited.',
  },
  {
    id: 'carto',
    name: 'The Cartographers of Lost Tomorrows · A Seven-Book Saga',
    tagline: 'Seven books. One harbor.',
    lede:
      'A slow-burn romance and impossible mystery in a fog-bound harbor city that files its secrets under water. Chart-restorer Cassia Merel finds a map that predicts her own death — and the name of Elias Rooke, a man officially dead for twenty-seven years.',
    accent: '#3f9fc9',
    note:
      'Impossible cartography. Debts that outlive their debtors. A guild that trades in tomorrows. Books 1–3 are available now and included in Kindle Unlimited — Books 4–7 are coming soon.',
  },
  {
    id: 'song',
    name: 'The Song of the Unbroken Sky',
    tagline: 'Three books. One unbroken song.',
    lede:
      'A luminous mythic romance of Valen and Elora — devotion, destiny, and the melody that awakens the living earth. From the pastoral valley of Sunspire to the wall-less citadel of Aethelgard and the fate of thirty nations on the Plain of Sundered Vows.',
    accent: '#d8b45e',
    note:
      'No grim darkness — light, music, philosophy and a love that proves the mind cannot contain the infinite. All three books are complete and included in Kindle Unlimited.',
  },
  {
    id: 'raven-ridge',
    name: 'The Raven Ridge Pack',
    tagline: 'Three books. One pack. One bond that cannot break.',
    hook: 'She came for a photograph. She stayed for the pack.',
    lede:
      'In Silver Creek, Colorado, photographer Lila Vance came to photograph a mystery wolf — and found her fated mate, Alpha Kaelan Blackwood, a pack rebuilding after tragedy, and an old prophecy that says the moon-born will be the end of the packs.',
    accent: '#7a5fb5',
    note:
      'Fated mates. A possessive alpha. A moon-born heroine. Rescue missions, forced proximity and found family — Books 1 and 3 are included in Kindle Unlimited, and every book ends happily.',
  },
];

/* Fail the build on catalogue typos (unknown genre/series, duplicate slug
   or series order, unreal dates, missing store links) instead of silently
   publishing a book that matches no filter or series page. */
validateCatalogue(books, series.map((s) => s.id));

/** Structured series metadata derived from the same catalogue as the pages. */
export function seriesStructuredData(s: Series, origin: string) {
  const titles = seriesBooks(s.id);
  return {
    '@context': 'https://schema.org', '@type': 'BookSeries',
    name: s.name, description: s.lede,
    url: `${origin}/series/${s.id}/`,
    author: { '@type': 'Person', name: 'Sufi Ilham' },
    numberOfItems: titles.length,
    hasPart: titles.map((book) => ({
      '@type': 'Book', name: book.title, position: book.order,
      url: `${origin}/books/${book.slug}/`,
      ...(book.pages ? { numberOfPages: book.pages } : {}),
      ...(book.published && book.published.length > 7 ? { datePublished: book.published } : {}),
      inLanguage: book.language ?? 'en',
    })),
  };
}

/**
 * Absolute public URL of the site, *including* the deploy base path.
 *
 * GitHub Pages serves this repository at https://naiyern.github.io/sufi-ilham/,
 * so absolute URLs must keep the /sufi-ilham/ prefix: `${site.url}/books/x/`
 * has to point at .../sufi-ilham/books/x/, not the domain root (where GitHub
 * Pages knows nothing about this repository).
 */
const SITE_ORIGIN = (
  import.meta.env.PUBLIC_SITE_ORIGIN ?? 'https://naiyern.github.io'
).replace(/\/+$/, '');
const SITE_BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');
export const siteUrl = `${SITE_ORIGIN}${SITE_BASE}`;

export const site = {
  name: 'Sufi Ilham',
  altName: 'MD Naiyer Alam',
  url: siteUrl,
  phone: '+91 62017 57330',
  phoneRaw: '916201757330',
  instagram: 'https://instagram.com/Sufiilham07',
  instagram2: 'https://instagram.com/naiyer_fx',
  amazonUS: 'https://www.amazon.com/author/sufibookauthor',
  amazonIN: 'https://www.amazon.in/stores/Sufi-ilham/author/B0DK9YXXMV/allbooks',
  location: 'Bihar, India',
};

export const published = books.filter((b) => !b.comingSoon);

/** Sort key: exact days outrank a month-only date in the same month; undated books sink. */
function dateKey(iso?: string): string {
  if (!iso) return '';
  return /^\d{4}-\d{2}$/.test(iso) ? `${iso}-00` : iso;
}

/** Newest verified publication first. Ties keep catalogue order (stable). */
export const byNewest = [...published].sort((a, b) => {
  const da = dateKey(a.published);
  const db = dateKey(b.published);
  if (da && db && da !== db) return db.localeCompare(da);
  if (da && !db) return -1;
  if (!da && db) return 1;
  return 0;
});

/** Newest exact day on the list — month-only dates never win “new release”. */
export const latestPublished = byNewest.find((b) => /^\d{4}-\d{2}-\d{2}$/.test(b.published ?? ''))?.published ?? '';

/**
 * Every title that shares that day. Derived from `published`, so the next
 * book does not require a hardcoded homepage feature.
 */
export const newReleases = latestPublished
  ? byNewest.filter((b) => b.published === latestPublished)
  : byNewest.slice(0, 1);

export function isNewRelease(book: Book): boolean {
  return !!book.published && book.published === latestPublished;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];

/* A search result truncates the description near 155–160 characters. Cutting
   on a word boundary (and behind a dash) keeps a blurb from ending mid-word,
   which is what the raw 180-character slice used to do. */
export function metaDescription(text: string, max = 155): string {
  const flat = String(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  const head = (space > max * 0.55 ? cut.slice(0, space) : cut).replace(/[\s,;:.\u2013\u2014-]+$/, '');
  return `${head}…`;
}

export function formatPublished(iso?: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m) return iso;
  const month = MONTHS[m - 1] ?? '';
  return d ? `${d} ${month} ${y}` : `${month} ${y}`;
}

export const pageCount = published.reduce((a, b) => a + (b.pages ?? 0), 0);

export const stats = [
  { n: published.length, label: 'Published Titles', key: 'stat.titles' },
  { n: pageCount, label: 'Pages across titles', key: 'stat.pages' },
  { n: published.filter((b) => b.ku).length, label: 'In Kindle Unlimited', key: 'stat.ku' },
  { n: 5, label: 'Amazon Marketplaces', key: 'stat.markets' },
];

export const themes = [
  {
    n: '01',
    name: 'Belief',
    text:
      'The hidden architecture beneath your relationships, career and happiness — and the fact that architecture can be rebuilt.',
  },
  {
    n: '02',
    name: 'Time',
    text:
      'Why the obsession with past and future silently steals a life, and what remains when the clock loses its authority.',
  },
  {
    n: '03',
    name: 'Attention',
    text:
      'A thread one breath long. The whole art is the returning — in meditation, in focus, in ordinary Tuesday afternoons.',
  },
  {
    n: '04',
    name: 'Seeing',
    text:
      'Not doctrine, not self-help. Something older: philosophy with a heartbeat, offered without asking you to believe anything.',
  },
];

export const journey = [
  {
    date: 'Oct 2024',
    title: 'Belief Unveiled',
    text: 'The debut. A journey into the hidden architecture of the mind — and how to rewrite it.',
  },
  {
    date: 'Nov 2024',
    title: 'Fractured Time',
    text: 'An exploration of time, memory, anticipation and the pull of the present moment.',
  },
  {
    date: 'Feb 2025',
    title: 'The Infinite Classroom',
    text: 'Learning from birth to beyond — for those brave enough to keep attending.',
  },
  {
    date: 'Jul 2026',
    title: 'The Human Operating Manual',
    text: 'The long-form systems manual — 383 pages, still in print, no longer the newest book on the shelf.',
  },
  {
    date: 'Aug 2026',
    title: "Maple Falls, the Tithe Crown, The River's Portion",
    text: 'Five small-town romances, a finished gothic trilogy, and a standalone novel of debt and tawbah.',
  },
  {
    date: '29 Sept 2026',
    title: 'Darya Ka Aik Hissa & Nasruddin Ki Tedhi Tarazu',
    text: 'A free Urdu novella to read online, and a Hindi historical-folkloric novel included in Kindle Unlimited.',
  },
  {
    date: '5 Nov 2026',
    title: 'More Than a Symbol',
    text: 'Four fictional lives across four cities, intertwined with social reflection on women, belief, dignity and the right to choose.',
  },
  {
    date: '17 Dec 2026',
    title: "Moon's Legacy",
    text: 'The Raven Ridge Pack trilogy reaches its finale: Nova Blackwood, the Obsidian Conclave, and a choice that could break the packs apart — or change them forever.',
  },
];

/** Resolve a cover to a usable URL. Remote (http) and inline (data:) sources
 *  are already absolute; only repo-relative paths get the base prefix. */
export function coverUrl(img: string, base = import.meta.env.BASE_URL): string {
  if (/^(https?:|data:)/.test(img)) return img;
  return `${base.replace(/\/$/, '')}/${img.replace(/^\//, '')}`;
}

/* ------------------------------------------------------------------ *
 * Amazon marketplaces
 * Every title is published into the same five stores; the per-book
 * links live in books.json. One list here means a new marketplace is
 * added in a single place and appears on every page that sells.
 * ------------------------------------------------------------------ */

export type MarketId = 'us' | 'uk' | 'in' | 'ca' | 'au';

export type Market = {
  id: MarketId;
  /** The store as Amazon names it. */
  label: string;
  domain: string;
  /** ISO region code used to recognise the visitor's own store. */
  region: string;
};

export const MARKETS: Market[] = [
  { id: 'us', label: 'Amazon.com', domain: 'amazon.com', region: 'US' },
  { id: 'uk', label: 'Amazon.co.uk', domain: 'amazon.co.uk', region: 'GB' },
  { id: 'in', label: 'Amazon.in', domain: 'amazon.in', region: 'IN' },
  { id: 'ca', label: 'Amazon.ca', domain: 'amazon.ca', region: 'CA' },
  { id: 'au', label: 'Amazon.com.au', domain: 'amazon.com.au', region: 'AU' },
];

export type StoreLink = {
  id: MarketId | 'paperback';
  label: string;
  domain: string;
  region?: string;
  url: string;
};

/** Every store a given book can be bought from, in marketplace order. */
export function bookStores(book: Book): StoreLink[] {
  const out: StoreLink[] = [];
  for (const market of MARKETS) {
    const url = book[market.id];
    if (url) out.push({ id: market.id, label: market.label, domain: market.domain, region: market.region, url });
  }
  if (book.paperback) {
    let domain = 'print edition';
    try { domain = new URL(book.paperback).host.replace(/^www\./, ''); } catch { /* keep the label */ }
    out.push({ id: 'paperback', label: 'Paperback', domain, url: book.paperback });
  }
  return out;
}

/** The stores a visitor can actually buy from across a set of books. */
export function marketsAcross(list: Book[]): StoreLink[] {
  const seen = new Map<string, StoreLink>();
  for (const book of list) {
    for (const store of bookStores(book)) {
      if (store.id === 'paperback' || seen.has(store.id)) continue;
      seen.set(store.id, store);
    }
  }
  return MARKETS.map((m) => seen.get(m.id)).filter((s): s is StoreLink => Boolean(s));
}
