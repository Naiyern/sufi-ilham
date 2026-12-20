#!/usr/bin/env node
/**
 * Guard against silent PDF.js version drift.
 *
 * The reader page loads a classic-script (UMD) PDF.js build from
 * public/vendor/pdfjs/, but the npm pdfjs-dist package (>= 4.x) only ships
 * ESM builds (build/pdf.min.mjs), so the vendored browser files cannot be
 * copied from node_modules — they came from the pdf.js release build.
 * scripts/pdf-to-chapters.mjs, meanwhile, imports the npm package.
 * Without a check, bumping pdfjs-dist updates the collection script while
 * every reader's browser keeps the old parser, unnoticed.
 *
 * This script (also asserted in tests) verifies the vendored build reports
 * exactly the version package.json asks for. If a future pdfjs-dist ships
 * UMD builds again under legacy/build/, they are copied automatically;
 * otherwise refresh public/vendor/pdfjs/ from the matching pdf.js release
 * and re-run. Run after any pdfjs-dist bump: `npm run sync:pdfjs`.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const wanted = (pkg.dependencies?.['pdfjs-dist'] ?? '').match(/\d+\.\d+\.\d+/)?.[0];
if (!wanted) {
  console.error('✗ could not read a pdfjs-dist version from package.json');
  process.exit(1);
}

const legacy = path.join(root, 'node_modules', 'pdfjs-dist', 'legacy', 'build');
const to = path.join(root, 'public', 'vendor', 'pdfjs');
let copied = false;
for (const file of ['pdf.min.js', 'pdf.worker.min.js']) {
  const src = path.join(legacy, file);
  if (fs.existsSync(src)) {
    fs.mkdirSync(to, { recursive: true });
    fs.copyFileSync(src, path.join(to, file));
    copied = true;
  }
}
if (copied) console.log('✓ refreshed public/vendor/pdfjs/ from node_modules/pdfjs-dist');

const main = path.join(to, 'pdf.min.js');
if (!fs.existsSync(main)) {
  console.error(`✗ ${path.relative(root, main)} missing`);
  process.exit(1);
}
const body = fs.readFileSync(main, 'utf8');
if (!body.includes(wanted)) {
  console.error(
    `✗ vendored PDF.js does not report version ${wanted} (package.json asks for pdfjs-dist ${pkg.dependencies['pdfjs-dist']}).\n` +
    '  Refresh public/vendor/pdfjs/ from the matching pdf.js release build, then re-run `npm run sync:pdfjs`.',
  );
  process.exit(1);
}
console.log(`✓ vendored PDF.js matches pdfjs-dist ${wanted}`);
