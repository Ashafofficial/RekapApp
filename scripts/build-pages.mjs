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

// Kumpulkan seluruh file nyata untuk cache offline (anti gagal cache.addAll)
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
const versionId = `${appVersion}-${sha}-${stamp}`;
const versionData = {
  version: versionId,
  appVersion,
  commit: sha,
  notes: commitMsg,
  builtAt: new Date().toISOString()
};

fs.writeFileSync(path.join(outDir, 'version.json'), JSON.stringify(versionData, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, '.nojekyll'), '');

const swContent = `const CACHE_NAME = 'sarimbit-pro-v-${versionId}';
const ASSETS_TO_CACHE = ${JSON.stringify(assets, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        ASSETS_TO_CACHE.map(async (relPath) => {
          try {
            const url = new URL(relPath, self.location.href).href;
            const res = await fetch(url, { cache: 'reload' });
            if (res && res.ok) await cache.put(url, res);
          } catch (e) {}
        })
      );
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : null))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Biarkan API eksternal (Supabase, pengecekan sinyal, dll.) langsung ke jaringan
  if (url.origin !== self.location.origin) return;
  // version.json wajib selalu cek langsung ke server (tidak pernah di-cache)
  if (url.pathname.endsWith('/version.json') || url.pathname === '/version.json') {
    event.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: false }).then(async (cached) => {
      if (cached) return cached;
      const cachedNoQuery = await caches.match(req, { ignoreSearch: true });
      if (cachedNoQuery) return cachedNoQuery;

      try {
        const netRes = await fetch(req);
        if (netRes && netRes.ok) {
          const clone = netRes.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
        }
        return netRes;
      } catch (err) {
        if (req.mode === 'navigate') {
          return caches.match(new URL('./index.html', self.location.href).href);
        }
        throw err;
      }
    })
  );
});
`;

fs.writeFileSync(path.join(outDir, 'sw.js'), swContent);
console.log(`✅ _site siap untuk GitHub Pages | Versi: ${versionId} | Total aset offline: ${assets.length}`);
