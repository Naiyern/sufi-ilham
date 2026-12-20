#!/usr/bin/env node
/* Direct photo intake server (byte-for-byte, zero processing).
 *
 * Receives the ORIGINAL photo bytes from a browser and writes them untouched
 * to public/images/sufi-ilham-portrait.<ext>, removing any stale portrait
 * variants in other extensions (which would otherwise compete at build
 * time). Nothing is resized, cropped, recompressed or AI-processed.
 *
 *   node scripts/upload-server.mjs            (127.0.0.1:8080)
 *   PORT=8080 HOST=0.0.0.0 UPLOAD_TOKEN=secret node scripts/upload-server.mjs
 *
 * Safety: binds loopback by default. Binding a non-loopback interface
 * REQUIRES UPLOAD_TOKEN (send it as the `x-upload-token` header, or open
 * the page once with ?token=... — it is kept in sessionStorage). Uploads
 * are capped (UPLOAD_MAX_BYTES, default 25 MB) and the file type is
 * sniffed from magic bytes — the filename extension is never trusted.
 * Exported as createUploadServer() for tests; listening only happens when
 * run directly.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const DEFAULT_DIR = path.join(ROOT, 'public', 'images');
const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost']);
const MAX_DEFAULT = 25 * 1024 * 1024;

/** Sniff the real image type from magic bytes; null when not PNG/JPEG/WebP. */
export function sniffImageType(buf) {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return '.webp';
  return null;
}

function tokenOk(provided, expected) {
  if (!expected) return true;
  if (!provided) return false;
  const a = Buffer.from(String(provided));
  const b = Buffer.from(String(expected));
  return a.length === b.length && timingSafeEqual(a, b);
}

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Upload author photo — exact bytes</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin:0; min-height:100vh; display:grid; place-items:center; padding:2rem 1rem;
         font:16px/1.6 ui-sans-serif,system-ui,Segoe UI,Roboto,sans-serif;
         background:#f3f0e9; color:#191713; }
  .card { width:min(560px,100%); background:#fbf9f4; border:1px solid #d8d2c4; padding:2rem; }
  h1 { font-size:1.5rem; margin:0 0 .4rem; }
  p  { margin:.4rem 0; color:#5c564a; }
  #drop { margin-top:1.2rem; border:2px dashed #b3a98f; background:#f6f3ea; padding:2.4rem 1rem;
          text-align:center; cursor:pointer; }
  #drop.hot { border-color:#8a6d1f; background:#f1ecd9; }
  img#prev { max-width:100%; display:none; margin-top:1rem; border:1px solid #d8d2c4; }
  #status { margin-top:1rem; font-weight:600; }
  .ok { color:#2c6e31; } .err { color:#a12626; }
  code { background:#eee8d9; padding:.1rem .35rem; border:1px solid #d8d2c4; font-size:.85em; }
</style>
</head>
<body>
  <div class="card">
    <h1>Author photo — exact upload</h1>
    <p>Drop the photo here. It is sent <b>byte-for-byte</b> to the website folder:
       no crop, no resize, no compression, no AI.</p>
    <p>Saved as <code>public/images/sufi-ilham-portrait.&lt;ext&gt;</code> — publishing finishes automatically.</p>
    <div id="drop">
      <b>Drop your photo here</b><br />
      <span>or click to browse (PNG / JPG / WebP, any size)</span>
      <input id="file" type="file" accept="image/png,image/jpeg,image/webp" hidden />
    </div>
    <img id="prev" alt="preview of your exact photo" />
    <div id="status"></div>
  </div>
<script>
  const drop = document.getElementById('drop');
  const file = document.getElementById('file');
  const prev = document.getElementById('prev');
  const status = document.getElementById('status');
  const show = (msg, cls) => { status.textContent = msg; status.className = cls || ''; };
  const token = new URLSearchParams(location.search).get('token')
    || sessionStorage.getItem('upload-token') || '';
  if (token) sessionStorage.setItem('upload-token', token);

  const send = async (f) => {
    show('Uploading ' + f.name + ' …');
    prev.src = URL.createObjectURL(f);
    prev.style.display = 'block';
    try {
      const headers = token ? { 'x-upload-token': token } : {};
      const r = await fetch('/upload', { method: 'POST', body: f, headers });
      const j = await r.json().catch(() => ({}));
      if (j.ok) show('Received ' + j.bytes.toLocaleString() + ' bytes as ' + j.name + '. Publishing now — done when the site shows it.', 'ok');
      else show('Upload failed: ' + (j.error || r.status), 'err');
    } catch (e) { show('Upload failed: ' + e.message, 'err'); }
  };

  drop.addEventListener('click', () => file.click());
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('hot'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('hot'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault(); drop.classList.remove('hot');
    const f = e.dataTransfer.files?.[0];
    if (f) send(f);
  });
  file.addEventListener('change', () => { if (file.files[0]) send(file.files[0]); });
</script>
</body>
</html>`;

function json(res, code, obj) {
  res.statusCode = code;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(obj));
}

export function createUploadServer({ dir = DEFAULT_DIR, token = '', maxBytes = MAX_DEFAULT } = {}) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.setHeader('cache-control', 'no-store');
      res.end(PAGE);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/upload') {
      const provided = req.headers['x-upload-token'] || url.searchParams.get('token') || '';
      if (!tokenOk(provided, token)) {
        json(res, 401, { ok: false, error: 'missing or invalid upload token' });
        return;
      }
      const chunks = [];
      let total = 0;
      let tooLarge = false;
      req.on('data', (c) => {
        total += c.length;
        if (total > maxBytes) {
          if (!tooLarge) { tooLarge = true; chunks.length = 0; }
          return; // drain without buffering so memory stays bounded
        }
        chunks.push(c);
      });
      req.on('end', () => {
        if (tooLarge) {
          json(res, 413, { ok: false, error: `file exceeds ${maxBytes} bytes` });
          return;
        }
        try {
          const buf = Buffer.concat(chunks);
          if (buf.length < 1024) throw new Error('file too small — nothing received');
          const ext = sniffImageType(buf);
          if (!ext) {
            json(res, 400, { ok: false, error: 'not a PNG, JPEG or WebP image (by content)' });
            return;
          }
          const name = `sufi-ilham-portrait${ext}`;
          fs.mkdirSync(dir, { recursive: true });
          /* Remove stale variants so exactly one portrait remains — the
             build-time resolver must never face a choice between files. */
          for (const f of fs.readdirSync(dir)) {
            if (/^sufi-ilham-portrait(-?\d*)\.(png|jpe?g|webp)$/i.test(f) && f !== name) {
              fs.rmSync(path.join(dir, f), { force: true });
            }
          }
          const tmp = path.join(dir, `.portrait-upload-${process.pid}.tmp`);
          fs.writeFileSync(tmp, buf);
          fs.renameSync(tmp, path.join(dir, name));
          console.log(`PORTRAIT_RECEIVED file=${name} bytes=${buf.length}`);
          json(res, 200, { ok: true, name, bytes: buf.length });
        } catch (err) {
          console.log(`PORTRAIT_FAILED ${String((err && err.message) || err)}`);
          json(res, 500, { ok: false, error: String((err && err.message) || err) });
        }
      });
      req.on('error', () => { /* client went away; nothing written yet */ });
      return;
    }

    res.statusCode = 404;
    res.end('not found');
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const host = process.env.HOST || '127.0.0.1';
  const token = process.env.UPLOAD_TOKEN || '';
  if (!LOOPBACK_HOSTS.has(host) && !token) {
    console.error(`Refusing to bind ${host} without UPLOAD_TOKEN set.`);
    process.exit(1);
  }
  const port = Number(process.env.PORT || 8080);
  createUploadServer({
    token,
    maxBytes: Number(process.env.UPLOAD_MAX_BYTES || MAX_DEFAULT),
  }).listen(port, host, () => {
    console.log(`UPLOAD_SERVER_LISTENING host=${host} port=${port} auth=${token ? 'on' : 'loopback-only'}`);
  });
}
