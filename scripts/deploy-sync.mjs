#!/usr/bin/env node
/**
 * Sync a fresh Astro `dist/` into the repository root (GitHub Pages legacy
 * serving publishes the root of `main`).
 *
 * Cross-platform replacement for the old `rm -rf … && cp -r dist/. .`
 * shell pipeline: generated directories are removed first, so files the
 * build no longer produces (renamed pages, old hashed bundles, removed
 * images) do not linger on the live site forever — the previous additive
 * copy left exactly such orphans behind. Only generated paths are touched;
 * source trees (`src/`, `public/`, `scripts/`, …), the Google verification
 * file, and this script itself are never deleted.
 *
 *   node scripts/deploy-sync.mjs            # dist/ -> repo root
 *   DIST_DIR=path/to/build node scripts/deploy-sync.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.resolve(root, process.env.DIST_DIR ?? 'dist');

/** Directories at the root that exist only because a deploy put them there. */
const GENERATED_DIRS = [
  '_astro',        // hashed bundles/fonts
  'books', 'series', 'read', 'reads', 'contact', 'privacy', 'terms', 'discover', // routes
  'images',        // copied from public/images
  'vendor',        // copied from public/vendor (PDF.js)
];

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error(`✗ ${path.relative(root, dist)}/index.html not found — run \`npm run build\` first.`);
  process.exit(1);
}

for (const dir of GENERATED_DIRS) {
  fs.rmSync(path.join(root, dir), { recursive: true, force: true });
}
fs.cpSync(dist, root, { recursive: true, force: true });

const count = [];
for (const dir of GENERATED_DIRS) {
  const at = path.join(root, dir);
  if (fs.existsSync(at)) count.push(`${dir}/`);
}
console.log(`✓ synced ${path.relative(root, dist)}/ → repo root (refreshed ${count.join(' ')})`);
