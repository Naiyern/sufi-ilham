/* Build-time only. Resolves the current main portrait deterministically:
   the first existing extension in EXTS priority order wins, regardless of
   file timestamps (git checkouts do not preserve mtimes, so "newest file
   wins" could pick a stale variant after a clone). `replace-portrait.mjs`
   and the upload server remove other variants, so normally exactly one
   file exists; if several do, the ignored ones are named in a warning.
   width/height attributes are read from the real file by publicImageSize. */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const EXTS = ['.png', '.jpg', '.jpeg', '.webp'];

export interface PortraitRef {
  /** path relative to public/, e.g. "images/sufi-ilham-portrait.png" */
  rel: string;
  ext: string;
  /** Changes when the image changes, avoiding stale cached portraits. */
  version: string;
}

export function portraitDir(): string {
  return path.join(process.cwd(), 'public', 'images');
}

export function resolvePortrait(dir: string = portraitDir()): PortraitRef {
  const found: string[] = [];
  for (const ext of EXTS) {
    if (fs.existsSync(path.join(dir, `sufi-ilham-portrait${ext}`))) found.push(ext);
  }
  if (found.length > 1) {
    console.warn(
      `[portrait] multiple portrait variants in ${dir}; using ${found[0]} (priority: ${EXTS.join(' > ')}), ignoring ${found.slice(1).join(', ')}. ` +
      'Run node scripts/replace-portrait.mjs <photo> to keep exactly one.',
    );
  }
  const ext = found[0];
  if (!ext) return { rel: 'images/sufi-ilham-portrait.jpg', ext: '.jpg', version: 'missing' };
  const file = path.join(dir, `sufi-ilham-portrait${ext}`);
  return {
    rel: `images/sufi-ilham-portrait${ext}`,
    ext,
    version: createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 12),
  };
}
