import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execSync } from 'child_process';

const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a, true];
}));
const srcDir = path.resolve(args.src || 'src');
const outDir = path.resolve(args.out || '_site');
const channel = args.channel === 'beta' ? 'beta' : 'stable';
const gitDir = path.resolve(args.gitdir || '.');

if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

function copyClean(from, to) {
  for (const ent of fs.readdirSync(from, { withFileTypes: true })) {
    if (ent.name === '.DS_Store' || /\.bak/i.test(ent.name) || ent.name.endsWith('.map')) continue;
    const sp = path.join(from, ent.name), dp = path.join(to, ent.name);
    if (ent.isDirectory()) { fs.mkdirSync(dp, { recursive: true }); copyClean(sp, dp); }
    else fs.copyFileSync(sp, dp);
  }
}
copyClean(srcDir, outDir);

const assets = ['./'];
const assetManifest = [];
const lazyAssets = [];
const checksums = {};
let totalBytes = 0;
let lazyBytes = 0;
// File besar opsional dikeluarkan dari precache wajib SW install (tetap di-cache on-demand saat dipakai)
const LAZY_ASSET_RE = /^(?:\.\/)?(?:master-katalog\.json|vendor\/tesseract\/)/i;

function sha256File(filePath) {
  try {
    return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
  } catch (e) {
    return '';
  }
}

function collect(dir, base = '') {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.nojekyll', 'sw.js', 'version.json', 'beta'].includes(ent.name)) continue;
    const rel = base ? base + '/' + ent.name : ent.name;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      collect(full, rel);
    } else {
      const p = './' + rel;
      let size = 0;
      try { size = fs.statSync(full).size; } catch (e) {}
      if (LAZY_ASSET_RE.test(p)) {
        lazyBytes += size;
        lazyAssets.push({ path: p, size });
        continue;
      }
      assets.push(p);
      totalBytes += size;
      assetManifest.push({ path: p, size, full });
    }
  }
}
collect(outDir);

let appVersion = '1.0.0', sha = Date.now().toString(36), notes = 'Pembaruan sistem';
try {
  const c = JSON.parse(fs.readFileSync(path.join(gitDir, 'src-tauri/tauri.conf.json'), 'utf8'));
  appVersion = (c.package && c.package.version) || c.version || appVersion;
} catch (e) {}
try { sha = execSync('git rev-parse --short=7 HEAD', { cwd: gitDir, encoding: 'utf8' }).trim() || sha; } catch (e) {}
try { notes = execSync('git log -1 --pretty=%s', { cwd: gitDir, encoding: 'utf8' }).trim() || notes; } catch (e) {}

let otaTargetCfg = { lastTarget: 'semua', targets: { hp: 1, mac: 1, windows: 1 } };
try {
  const rawT = fs.readFileSync(path.join(gitDir, 'ota-targets.json'), 'utf8');
  otaTargetCfg = JSON.parse(rawT);
} catch (e) {}
const versionId = `${appVersion}-${sha}`;
// Tanamkan penanda versi build ke semua file HTML hasil build agar ota-updater.js dapat mendeteksi cache SW lama
function stampBuildVersionHtml(dir) {
  const tag = `<meta name="hmr-build-version" content="${versionId}"><script>window.__HMR_BUILD_VERSION__=${JSON.stringify(versionId)};</script>`;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      stampBuildVersionHtml(full);
    } else if (/\.html$/i.test(ent.name)) {
      let html = fs.readFileSync(full, 'utf8');
      if (html.includes('name="hmr-build-version"')) continue;
      if (/<head[^>]*>/i.test(html)) {
        html = html.replace(/<head([^>]*)>/i, `<head$1>\n  ${tag}`);
      } else {
        html = tag + '\n' + html;
      }
      fs.writeFileSync(full, html, 'utf8');
    }
  }
}
stampBuildVersionHtml(outDir);
// Hitung SHA-256 SETELAH stampBuildVersionHtml agar hash HTML cocok 100% dengan file yang disajikan
const finalAssetManifest = assetManifest.map(a => {
  const hash = sha256File(a.full);
  if (hash) checksums[a.path] = hash;
  let finalSize = a.size;
  try { finalSize = fs.statSync(a.full).size; } catch (e) {}
  return { path: a.path, size: finalSize, sha256: hash };
});
const finalTotalBytes = finalAssetManifest.reduce((s, a) => s + (a.size || 0), 0);
fs.writeFileSync(path.join(outDir, 'version.json'), JSON.stringify({
  version: versionId,
  appVersion,
  commit: sha,
  channel,
  target: otaTargetCfg.lastTarget || 'semua',
  deviceTargets: otaTargetCfg.targets || { hp: 1, mac: 1, windows: 1 },
  notes,
  builtAt: new Date().toISOString(),
  totalFiles: finalAssetManifest.length,
  totalBytes: finalTotalBytes,
  lazyFiles: lazyAssets.length,
  lazyBytes,
  checksums,
  assets: finalAssetManifest,
  lazyAssets
}, null, 2) + '\n');
if (channel === 'stable') fs.writeFileSync(path.join(outDir, '.nojekyll'), '');

const prefix = channel === 'beta' ? 'rekap-app-beta-' : 'rekap-app-';
const sw = [
  `const CACHE_NAME = ${JSON.stringify(prefix + versionId)};`,
  `const CACHE_PREFIX = ${JSON.stringify(prefix)};`,
  `const CHANNEL = ${JSON.stringify(channel)};`,
  `const ASSETS = ${JSON.stringify(assets, null, 2)};`,
  'const isStatic = p => /(^\\.?\\/vendor\\/|\\.(png|jpe?g|webp|svg|ico|woff2?|ttf|eot)$)/i.test(p);',
  'const isLazyRuntime = p => /(?:master-katalog\\.json|\\/vendor\\/tesseract\\/)/i.test(p);',
  'self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE_NAME).then(async c => { await Promise.allSettled(ASSETS.map(async p => { try { const u = new URL(p, self.location.href).href; if (isStatic(p)) { const ex = await caches.match(u); if (ex) { await c.put(u, ex.clone()); return; } } const r = await fetch(u, { cache: "reload" }); if (r && r.ok) await c.put(u, r); } catch (err) {} })); })); });',
  'self.addEventListener("message", e => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });',
  'self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.map(k => (k !== CACHE_NAME ? caches.delete(k) : null)))).then(() => self.clients.claim()).then(() => self.clients.matchAll({ includeUncontrolled: true, type: "window" })).then(cls => Promise.all(cls.map(cl => { try { cl.postMessage({ type: "HMR_SW_UPDATED", cacheName: CACHE_NAME }); } catch (err) {} })))); });',
  'async function fetchTO(req, ms) { const ac = new AbortController(), id = setTimeout(() => ac.abort(), ms); try { return await fetch(req, { cache: "no-cache", signal: ac.signal }); } finally { clearTimeout(id); } }',
  'self.addEventListener("fetch", e => { const req = e.request; if (req.method !== "GET") return; const u = new URL(req.url); if (u.origin !== self.location.origin) return; if (CHANNEL === "stable" && u.pathname.includes("/beta/")) return; if (u.pathname.endsWith("/version.json")) { e.respondWith(fetch(req, { cache: "no-store" })); return; } if (isLazyRuntime(u.pathname)) { e.respondWith(caches.match(req).then(async hit => { if (hit) return hit; const hitNoQ = await caches.match(req, { ignoreSearch: true }); if (hitNoQ) return hitNoQ; const r = await fetch(req); if (r && r.ok) { const cl = r.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cl)).catch(() => {}); } return r; }).catch(() => Response.error())); return; } const isCore = req.mode === "navigate" || (/\\.(html|js|css)$/i.test(u.pathname) && !u.pathname.includes("/vendor/")); if (isCore) { e.respondWith(fetchTO(req, 4000).then(r => { if (r && r.ok) { const cl = r.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cl)).catch(() => {}); } return r; }).catch(async () => (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? caches.match(new URL("./index.html", self.location.href).href) : Response.error()))); return; } e.respondWith(caches.match(req).then(async hit => hit || (await caches.match(req, { ignoreSearch: true })) || fetch(req).then(r => { if (r && r.ok) { const cl = r.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cl)).catch(() => {}); } return r; }).catch(() => Response.error()))); });'
].join('\n') + '\n';

fs.writeFileSync(path.join(outDir, 'sw.js'), sw);
console.log(`✅ [${channel.toUpperCase()}] siap | ${versionId} | ${assets.length} aset precache (${(finalTotalBytes / 1024).toFixed(0)} KB) | ${lazyAssets.length} aset on-demand (${(lazyBytes / 1024).toFixed(0)} KB)`);
