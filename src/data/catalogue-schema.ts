/**
 * The catalogue's controlled vocabularies and build-time validation.
 *
 * `books.json` is cast to `Book[]` in site.ts with no runtime checking, so
 * a typo'd genre or series id would otherwise fail silently: the book would
 * match no filter chip and no series page, with no error anywhere. This
 * module is the single list of genres/languages, and `validateCatalogue`
 * turns those mistakes into a build failure with the offending slug named.
 * Local asset existence (cover/PDF files) is checked in tests, which have
 * the filesystem; everything structural is checked here so plain `astro
 * build` catches it too.
 */
import type { Book } from './site';

export const GENRES = ['philosophy', 'self-help', 'fiction', 'romance', 'romantasy', 'thriller'] as const;
export type Genre = (typeof GENRES)[number];

export const GENRE_LABELS: Record<string, string> = {
  philosophy: 'Philosophy',
  'self-help': 'Self-Help',
  fiction: 'Fiction',
  romance: 'Romance',
  romantasy: 'Romantasy',
  thriller: 'Thriller',
};

export const LANGUAGE_NAMES: Record<string, string> = { ur: 'Urdu', hi: 'Hindi', en: 'English' };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/;

function isRealDate(y: number, m: number, d?: number): boolean {
  if (m < 1 || m > 12) return false;
  if (d === undefined) return true;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function validateCatalogue(list: Book[], knownSeries: readonly string[]): void {
  const problems: string[] = [];
  const seenSlugs = new Set<string>();
  const seriesOrders = new Map<string, Set<number>>();

  for (const book of list) {
    const at = book.slug || '(missing slug)';
    if (!SLUG_RE.test(book.slug ?? '')) problems.push(`${at}: slug is missing or not kebab-case`);
    if (seenSlugs.has(book.slug)) problems.push(`${at}: duplicate slug`);
    seenSlugs.add(book.slug);

    if (!book.title?.trim()) problems.push(`${at}: missing title`);
    if (!book.img?.trim()) problems.push(`${at}: missing cover image (img)`);
    if (book.genre && !(GENRES as readonly string[]).includes(book.genre)) {
      problems.push(`${at}: unknown genre "${book.genre}" (known: ${GENRES.join(', ')})`);
    }
    if (book.series && !knownSeries.includes(book.series)) {
      problems.push(`${at}: unknown series "${book.series}" (known: ${knownSeries.join(', ')})`);
    }
    if (book.series) {
      if (book.order === undefined) problems.push(`${at}: series book without an order`);
      else {
        const orders = seriesOrders.get(book.series) ?? new Set<number>();
        if (orders.has(book.order)) problems.push(`${at}: duplicate order ${book.order} in series "${book.series}"`);
        orders.add(book.order);
        seriesOrders.set(book.series, orders);
      }
    }
    if (book.pages !== undefined && book.pages !== null && (!Number.isInteger(book.pages) || book.pages <= 0)) {
      problems.push(`${at}: pages must be a positive integer or null, got ${book.pages}`);
    }
    if (book.published) {
      const m = DATE_RE.exec(book.published);
      if (!m || !isRealDate(Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : undefined)) {
        problems.push(`${at}: published "${book.published}" is not a real YYYY-MM(-DD) date`);
      }
    }
    for (const field of ['us', 'in', 'uk', 'ca', 'au', 'paperback', 'seriesUrl'] as const) {
      const url = book[field];
      if (url && !/^https:\/\//.test(url)) problems.push(`${at}: ${field} is not an https URL: ${url}`);
    }
    if (book.free && !book.pdf) problems.push(`${at}: free title without a pdf path`);
    if (!book.comingSoon && !book.free && !book.us) {
      problems.push(`${at}: published, non-free title without a US store link (us)`);
    }
    if (book.comingSoon && book.us) {
      problems.push(`${at}: comingSoon title already has a US store link — drop comingSoon when it publishes`);
    }
  }

  if (problems.length) {
    throw new Error(`Catalogue validation failed (${problems.length}):\n  • ${problems.join('\n  • ')}`);
  }
}
