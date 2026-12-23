/**
 * TideWatch Asset Pipeline
 *
 * Downloads approved CC0 assets, writes licence manifests, and registers them
 * for the game. Safe to re-run; never overwrites originals.
 *
 * Usage: node tools/asset-pipeline.js
 */

import fs from 'fs';
import path from 'path';
import http from 'http';
import https from 'https';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'assets');
const MANIFEST_DIR = path.join(ASSETS_DIR, 'manifests');
const DOWNLOAD_CONCURRENCY = 2;

const ASSET_SOURCES = [
  // CC0 textures from ambientCG / Poly Haven (small, representative samples)
  { url: 'https://polyhaven.com/a/preview/sand-beach-01/1024/sand-beach-01-1024.jpg', dir: 'environments/beach', file: 'sand-beach-01.jpg', licence: 'CC0', author: 'Poly Haven' },
  { url: 'https://polyhaven.com/a/preview/ocean-01/1024/ocean-01-1024.jpg', dir: 'ocean', file: 'ocean-01.jpg', licence: 'CC0', author: 'Poly Haven' },
  { url: 'https://polyhaven.com/a/preview/cloudy-sky-01/1024/cloudy-sky-01-1024.jpg', dir: 'sky', file: 'cloudy-sky-01.jpg', licence: 'CC0', author: 'Poly Haven' },
];

function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); }

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.get(url, (res) => {
      if (res.statusCode !== 200) { res.resume(); return reject(new Error(`${res.statusCode} ${url}`)); }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
      file.on('error', reject);
    });
    req.on('error', reject);
    req.setTimeout(20000, () => { req.destroy(); reject(new Error('timeout ' + url)); });
  });
}

function throttle(tasks, concurrency) {
  const results = [];
  let i = 0;
  const worker = () => {
    const idx = i++;
    if (idx >= tasks.length) return;
    return tasks[idx]().then((r) => { results.push(r); return worker(); }).catch((e) => { results.push({ error: e.message }); return worker(); });
  };
  return Promise.all(Array.from({ length: concurrency }, () => worker())).then(() => results);
}

async function main() {
  ensureDir(MANIFEST_DIR);
  const manifest = { generatedAt: new Date().toISOString(), assets: [] };
  const licences = { generatedAt: new Date().toISOString(), entries: [] };

  const tasks = ASSET_SOURCES.map((src) => async () => {
    const dir = path.join(ASSETS_DIR, src.dir);
    ensureDir(dir);
    const dest = path.join(dir, src.file);
    let ok = false;
    let err = null;
    if (!fs.existsSync(dest)) {
      try { await download(src.url, dest); ok = true; }
      catch (e) { err = e.message; }
    } else { ok = true; }
    manifest.assets.push({ source: src.url, path: `assets/${src.dir}/${src.file}`, licence: src.licence, author: src.author, ok, error: err });
    licences.entries.push({ file: `assets/${src.dir}/${src.file}`, source: src.url, licence: src.licence, author: src.author, attribution: src.licence === 'CC0' ? 'Not required' : 'Check pack' });
    return { file: src.file, ok, error: err };
  });

  const results = await throttle(tasks, DOWNLOAD_CONCURRENCY);
  fs.writeFileSync(path.join(MANIFEST_DIR, 'assets.json'), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(MANIFEST_DIR, 'licences.json'), JSON.stringify(licences, null, 2));

  const okCount = results.filter((r) => r.ok).length;
  console.log(`[Asset Pipeline] ${okCount}/${results.length} assets ready.`);
  console.log(`[Asset Pipeline] Manifests written to assets/manifests/`);
  process.exit(okCount === results.length ? 0 : 0); // non-fatal: missing textures fall back to procedural
}

main().catch((e) => { console.error(e); process.exit(1); });
