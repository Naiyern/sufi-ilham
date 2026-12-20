/**
 * Unit/fixture tests for the pieces catalogue.test.mjs does not cover:
 * HTML sanitisation, JSON embedding, catalogue schema validation, the
 * portrait resolver, the photo upload server, and the build verifier's
 * link extraction. Run via `npm test` (which builds dist/ first).
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { sanitizeHtml, embedJson } from '../src/data/safe-html.ts';
import { validateCatalogue, GENRES } from '../src/data/catalogue-schema.ts';
import { resolvePortrait } from '../src/data/portrait.ts';
import { createUploadServer, sniffImageType } from '../scripts/upload-server.mjs';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const books = JSON.parse(readFileSync(join(projectRoot, 'src/data/books.json'), 'utf8'));

/* ---------------------------------------------------------- sanitiser */

test('sanitiser keeps catalogue formatting and drops active content', () => {
  const dirty = '<p onclick="evil()">Hi <b>there</b></p><script>alert(1)</script>' +
    '<img src=x onerror="alert(2)"><a href="javascript:alert(3)">click</a>' +
    '<a href="https://example.com">ok</a><p lang="ur" dir="rtl">اردو</p>';
  const clean = sanitizeHtml(dirty);
  assert.match(clean, /<p>Hi <b>there<\/b><\/p>/);
  assert.match(clean, /href="https:\/\/example\.com"/);
  assert.match(clean, /lang="ur" dir="rtl"/);
  assert.doesNotMatch(clean, /script|onerror|onclick|javascript:/i);
});

test('embedded JSON cannot break out of its script block', () => {
  const payload = { title: '</script><script>alert(1)</script>' };
  const embedded = embedJson(payload);
  assert.doesNotMatch(embedded, /<\/script>/i);
  assert.deepEqual(JSON.parse(embedded), payload);
});

/* ------------------------------------------------------- schema rules */

test('the real catalogue passes schema validation', () => {
  assert.doesNotThrow(() => validateCatalogue(books, ['maple', 'tithe', 'carto', 'song', 'nine-hours', 'raven-ridge']));
  for (const book of books) assert.ok(GENRES.includes(book.genre), `${book.slug} genre ${book.genre}`);
});

test('validation names a typo instead of publishing it silently', () => {
  const broken = structuredClone(books);
  broken[0].genre = 'philosphy';
  broken[1].slug = broken[0].slug;
  broken[2].series = 'unknown-series';
  assert.throws(
    () => validateCatalogue(broken, ['maple', 'tithe', 'carto', 'song', 'nine-hours', 'raven-ridge']),
    /unknown genre "philosphy"|duplicate slug|unknown series "unknown-series"/,
  );
});

test('every local cover/PDF path in the catalogue exists in public/', () => {
  for (const book of books) {
    for (const rel of [book.img, book.coverArt, book.pdf]) {
      if (!rel || rel.startsWith('http') || rel.startsWith('data:')) continue;
      assert.ok(existsSync(join(projectRoot, 'public', rel)), `${book.slug}: missing public/${rel}`);
    }
  }
});

test('the modal payload carries pages for every paged book (regression)', () => {
  const store = JSON.parse(readFileSync(join(projectRoot, 'dist/book-store.json'), 'utf8'));
  for (const book of books) {
    assert.equal(store[book.slug]?.pages ?? null, book.pages ?? null, `${book.slug} payload pages`);
    /* desc must already be sanitised when the modal assigns it via innerHTML */
    assert.doesNotMatch(store[book.slug]?.desc ?? '', /<script|on\w+\s*=/i, `${book.slug} desc`);
  }
});

/* ------------------------------------------------------ portrait pick */

test('portrait resolution is deterministic, not mtime-based', () => {
  const dir = mkdtempSync(join(tmpdir(), 'portrait-'));
  try {
    writeFileSync(join(dir, 'sufi-ilham-portrait.png'), Buffer.alloc(64, 1));
    writeFileSync(join(dir, 'sufi-ilham-portrait.jpg'), Buffer.alloc(64, 2));
    const old = new Date('2020-01-01');
    const newer = new Date('2026-01-01');
    utimesSync(join(dir, 'sufi-ilham-portrait.png'), old, old);
    utimesSync(join(dir, 'sufi-ilham-portrait.jpg'), newer, newer);
    /* The .jpg is newer, but .png has priority — clones do not preserve
       mtimes, so "newest wins" would be a coin flip after checkout. */
    assert.equal(resolvePortrait(dir).ext, '.png');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

/* --------------------------------------------------------- PDF.js sync */

test('vendored PDF.js reports the version package.json asks for', () => {
  const wanted = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf8'))
    .dependencies['pdfjs-dist'].match(/\d+\.\d+\.\d+/)[0];
  assert.ok(
    readFileSync(join(projectRoot, 'public/vendor/pdfjs/pdf.min.js'), 'utf8').includes(wanted),
    `public/vendor/pdfjs/pdf.min.js should report ${wanted} — run npm run sync:pdfjs`,
  );
});

/* ------------------------------------------------------- upload server */

test('upload server: auth, magic-byte sniffing, size cap, stale cleanup', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'upload-'));
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(2048, 7)]);
  assert.equal(sniffImageType(png), '.png');
  assert.equal(sniffImageType(Buffer.from('definitely not an image')), null);

  const server = createUploadServer({ dir, token: 's3cret', maxBytes: 4096 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    /* no token -> 401, and nothing written */
    let res = await fetch(`${base}/upload`, { method: 'POST', body: png });
    assert.equal(res.status, 401);
    assert.equal(existsSync(join(dir, 'sufi-ilham-portrait.png')), false);

    /* text bytes with a valid token -> sniffed and rejected */
    res = await fetch(`${base}/upload`, {
      method: 'POST', headers: { 'x-upload-token': 's3cret' }, body: Buffer.alloc(2048, 65),
    });
    assert.equal(res.status, 400);

    /* oversize -> 413 */
    res = await fetch(`${base}/upload`, {
      method: 'POST', headers: { 'x-upload-token': 's3cret' }, body: Buffer.alloc(8192, 9),
    });
    assert.equal(res.status, 413);

    /* valid PNG + stale .jpg variant present -> stored, stale removed */
    writeFileSync(join(dir, 'sufi-ilham-portrait.jpg'), Buffer.alloc(10, 3));
    res = await fetch(`${base}/upload`, {
      method: 'POST', headers: { 'x-upload-token': 's3cret' }, body: png,
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.name, 'sufi-ilham-portrait.png');
    assert.equal(statSync(join(dir, 'sufi-ilham-portrait.png')).size, png.length);
    assert.equal(existsSync(join(dir, 'sufi-ilham-portrait.jpg')), false);
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------ verifier */

test('verify-build catches single-quoted and srcset internal links', () => {
  const dir = mkdtempSync(join(tmpdir(), 'verify-'));
  try {
    writeFileSync(join(dir, 'index.html'), [
      '<!doctype html><html><head>',
      '<link rel="canonical" href="https://example.test/">',
      '</head><body><h1>Fixture</h1>',
      "<a href='/missing-page/'>single-quoted broken link</a>",
      '<img src="/also-missing.jpg" alt="" srcset="/missing-from-srcset.jpg 480w">',
      '</body></html>',
    ].join('\n'));
    let output = '';
    try {
      execFileSync(process.execPath, [join(projectRoot, 'scripts/verify-build.mjs')], {
        cwd: projectRoot,
        env: { ...process.env, DIST_DIR: dir },
        encoding: 'utf8',
      });
    } catch (err) {
      output = `${err.stdout ?? ''}${err.stderr ?? ''}`;
    }
    assert.match(output, /\/missing-page\//);
    assert.match(output, /missing-from-srcset\.jpg/);
    assert.match(output, /also-missing\.jpg/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('verify-build --root does not require dist/ to exist (regression)', () => {
  /* The deployed tree is the repo root itself; dist/ is a build artefact
     that may be absent (fresh clone, post-deploy cleanup). */
  execFileSync(process.execPath, [join(projectRoot, 'scripts/verify-build.mjs'), '--root'], {
    cwd: projectRoot,
    env: { ...process.env, DIST_DIR: join(projectRoot, 'no-such-dist') },
    encoding: 'utf8',
  });
});
