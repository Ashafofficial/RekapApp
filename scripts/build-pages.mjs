import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const srcDir = path.resolve('src');
const outDir = path.resolve('_site');

if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

function copyClean(from, to) {
  for (const ent of fs.readdirSync(from, { withFileTypes: true })) {
    if (ent.name === '.DS_Store' || /\.bak/i.test(ent.name) || ent.name.endsWith('.map')) continue;
    const srcPath = path.join(from, ent.name);
    const dstPath = path.join(to, ent.name);
    if (ent.isDirectory()) {
      fs.mkdirSync(dstPath, { recursive: true });
      copyClean(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}
copyClean(srcDir, outDir);

const assets = ['./'];
function collectAssets(dir, base = '') {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === '.nojekyll' || ent.name === 'sw.js' || ent.name === 'version.json') continue;
    const rel = base ? base + '/' + ent.name : ent.name;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) collectAssets(full, rel);
    else assets.push('./' + rel);
  }
}
collectAssets(outDir);

let appVersion = '1.0.0';
try {
  const conf = JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json', 'utf8'));
  appVersion = (conf.package && conf.package.version) || conf.version || appVersion;
} catch (e) {}

const sha = (process.env.GITHUB_SHA || '').slice(0, 7) || Date.now().toString(36);
let commitMsg = 'Pembaruan fitur dan perbaikan sistem';
try {
  commitMsg = execSync('git log -1 --pretty=%s', { encoding: 'utf8' }).trim() || commitMsg;
} catch (e) {}

const stamp = Date.now();
const versionId = appVersion + '-' + sha + '-' + stamp;
const versionData = {
  version: versionId,
  appVersion,
  commit: sha,
  notes: commitMsg,
  builtAt: new Date().toISOString()
};

fs.writeFileSync(path.join(outDir, 'version.json'), JSON.stringify(versionData, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, '.nojekyll'), '');

const swLines = [
  'const CACHE_NAME = ' + JSON.stringify('sarimbit-pro-v-' + versionId) + ';',
  'const ASSETS_TO_CACHE = ' + JSON.stringify(assets, null, 2) + ';',
  '',
  'function isStaticVendorOrMedia(relPath) {',
  '  return /(^\.?\/vendor\/|\.(png|jpe?g|webp|svg|ico|woff2?|ttf|eot)$)/i.test(relPath);',
  '}',
  '',
  'self.addEventListener("install", (event) => {',
  '  event.waitUntil(',
  '    caches.open(CACHE_NAME).then(async (cache) => {',
  '      await Promise.allSettled(',
  '        ASSETS_TO_CACHE.map(async (relPath) => {',
  '          try {',
  '            const url = new URL(relPath, self.location.href).href;',
  '            if (isStaticVendorOrMedia(relPath)) {',
  '              const existing = await caches.match(url);',
  '              if (existing) {',
  '                await cache.put(url, existing.clone());',
  '                return;',
  '              }',
  '            }',
  '            const res = await fetch(url, { cache: "reload" });',
  '            if (res && res.ok) await cache.put(url, res);',
  '          } catch (e) {}',
  '        })',
  '      );',
  '    })',
  '  );',
  '});',
  '',
  'self.addEventListener("message", (event) => {',
  '  if (event.data && event.data.type === "SKIP_WAITING") {',
  '    self.skipWaiting();',
  '  }',
  '});',
  '',
  'self.addEventListener("activate", (event) => {',
  '  event.waitUntil(',
  '    caches.keys()',
  '      .then((keys) => Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : null))))',
  '      .then(() => self.clients.claim())',
  '  );',
  '});',
  '',
  'async function fetchWithTimeout(req, ms) {',
  '  const ctrl = new AbortController();',
  '  const id = setTimeout(() => ctrl.abort(), ms);',
  '  try {',
  '    return await fetch(req, { cache: "no-cache", signal: ctrl.signal });',
  '  } finally {',
  '    clearTimeout(id);',
  '  }',
  '}',
  '',
  'self.addEventListener("fetch", (event) => {',
  '  const req = event.request;',
  '  if (req.method !== "GET") return;',
  '',
  '  const url = new URL(req.url);',
  '  if (url.origin !== self.location.origin) return;',
  '  if (url.pathname.endsWith("/version.json") || url.pathname === "/version.json") {',
  '    event.respondWith(fetch(req, { cache: "no-store" }));',
  '    return;',
  '  }',
  '',
  '  const isCoreAppFile = req.mode === "navigate" || (/\.(html|js|css)$/i.test(url.pathname) && !url.pathname.includes("/vendor/"));',
  '  if (isCoreAppFile) {',
  '    event.respondWith(',
  '      fetchWithTimeout(req, 4500)',
  '        .then((netRes) => {',
  '          if (netRes && netRes.ok) {',
  '            const clone = netRes.clone();',
  '            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});',
  '          }',
  '          return netRes;',
  '        })',
  '        .catch(async () => {',
  '          const cached = (await caches.match(req, { ignoreSearch: false })) || (await caches.match(req, { ignoreSearch: true }));',
  '          if (cached) return cached;',
  '          if (req.mode === "navigate") {',
  '            return caches.match(new URL("./index.html", self.location.href).href);',
  '          }',
  '          throw new Error("Offline");',
  '        })',
  '    );',
  '    return;',
  '  }',
  '',
  '  event.respondWith(',
  '    caches.match(req, { ignoreSearch: false }).then(async (cached) => {',
  '      if (cached) return cached;',
  '      const cachedNoQuery = await caches.match(req, { ignoreSearch: true });',
  '      if (cachedNoQuery) return cachedNoQuery;',
  '      const netRes = await fetch(req);',
  '      if (netRes && netRes.ok) {',
  '        const clone = netRes.clone();',
  '        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});',
  '      }',
  '      return netRes;',
  '    })',
  '  );',
  '});'
];

fs.writeFileSync(path.join(outDir, 'sw.js'), swLines.join('\n') + '\n');
console.log('✅ _site siap untuk GitHub Pages | Versi: ' + versionId + ' | Total aset offline: ' + assets.length);
