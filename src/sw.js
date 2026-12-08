const CACHE_NAME = "sarimbit-pro-v-0.1.29-mxevii50-1796744885143";
const ASSETS_TO_CACHE = [
  "./",
  "./LOGISTIK.PNG",
  "./admin.html",
  "./akses-dual-slot.js",
  "./android-slip.css",
  "./android-slip.js",
  "./audit-ceklis.js",
  "./batch-resi-ocr.js",
  "./cloud-storage-modal.js",
  "./dashboard.html",
  "./database.js",
  "./databsejs.html",
  "./datadouble.html",
  "./dexie.js",
  "./index.html",
  "./initial-sync-popup.js",
  "./kunci-rahasia.html",
  "./log-diff.js",
  "./logistik.html",
  "./logo-habiba.png",
  "./logo-masara.png",
  "./logo-toko.png",
  "./manifest.json",
  "./manifest_logistik.json",
  "./offline-engine.js",
  "./onboarding-tour.js",
  "./ota-updater.js",
  "./pdf-stat-master.js",
  "./pembukuan.html",
  "./perf-fix.js",
  "./simulasidatabse.html",
  "./stok-sacha.html",
  "./swipe-back.js",
  "./universal-download.js",
  "./vendor/cdn-jsdelivr-net-npm-chart-js-3-7-0-dist-c-1a424ce5.js",
  "./vendor/cdn-jsdelivr-net-npm-flatpickr-4fcdbf4c.js",
  "./vendor/cdn-jsdelivr-net-npm-flatpickr-dist-flatpi-01e5beab.css",
  "./vendor/cdn-jsdelivr-net-npm-flatpickr-dist-l10n-i-2c3baf7c.js",
  "./vendor/cdn-jsdelivr-net-npm-jsbarcode-3-11-5-dist-e20cf5ae.js",
  "./vendor/cdn-jsdelivr-net-npm-supabase-supabase-js--d220ebb7.js",
  "./vendor/cdn-jsdelivr-net-npm-xlsx-js-style-1-2-0-d-f9b40e46.js",
  "./vendor/cdn-tailwindcss-com-3fa48481.js",
  "./vendor/cdnjs-cloudflare-com-ajax-libs-Chart-js-4--a4da8a35.js",
  "./vendor/cdnjs-cloudflare-com-ajax-libs-FileSaver-j-2b340f29.js",
  "./vendor/cdnjs-cloudflare-com-ajax-libs-flatpickr-4-606569e7.js",
  "./vendor/cdnjs-cloudflare-com-ajax-libs-font-awesom-50a9bdd3.css",
  "./vendor/cdnjs-cloudflare-com-ajax-libs-html2canvas-d493ecf0.js",
  "./vendor/cdnjs-cloudflare-com-ajax-libs-jspdf-2-5-1-56d48944.js",
  "./vendor/cdnjs-cloudflare-com-ajax-libs-jspdf-autot-068054cc.js",
  "./vendor/cdnjs-cloudflare-com-ajax-libs-jspdf-autot-e9b2dafb.js",
  "./vendor/npmcdn-com-flatpickr-dist-l10n-id-js-1ce246be.js",
  "./vendor/tesseract/eng.traineddata.gz",
  "./vendor/tesseract/tesseract-core-lstm.wasm",
  "./vendor/tesseract/tesseract-core-lstm.wasm.js",
  "./vendor/tesseract/tesseract.min.js",
  "./vendor/tesseract/worker.min.js",
  "./vendor/unpkg-com-dexie-dist-dexie-js-b76946ca.js",
  "./vendor/unpkg-com-docx-7-1-0-build-index-js-2826594e.js",
  "./vendor/unpkg-com-html5-qrcode-7b80a98c.js",
  "./vendor/unpkg-com-zxing-library-latest-c2b935b4.js",
  "./vendor/webfonts/fa-brands-400.ttf",
  "./vendor/webfonts/fa-brands-400.woff2",
  "./vendor/webfonts/fa-regular-400.ttf",
  "./vendor/webfonts/fa-regular-400.woff2",
  "./vendor/webfonts/fa-solid-900.ttf",
  "./vendor/webfonts/fa-solid-900.woff2",
  "./vendor/webfonts/fa-v4compatibility.ttf",
  "./vendor/webfonts/fa-v4compatibility.woff2",
  "./widget-kpi.html"
];

function isStaticVendorOrMedia(relPath) {
  return /(^.?/vendor/|.(png|jpe?g|webp|svg|ico|woff2?|ttf|eot)$)/i.test(relPath);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        ASSETS_TO_CACHE.map(async (relPath) => {
          try {
            const url = new URL(relPath, self.location.href).href;
            if (isStaticVendorOrMedia(relPath)) {
              const existing = await caches.match(url);
              if (existing) {
                await cache.put(url, existing.clone());
                return;
              }
            }
            const res = await fetch(url, { cache: "reload" });
            if (res && res.ok) await cache.put(url, res);
          } catch (e) {}
        })
      );
    })
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : null))))
      .then(() => self.clients.claim())
  );
});

async function fetchWithTimeout(req, ms) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(req, { cache: "no-cache", signal: ctrl.signal });
  } finally {
    clearTimeout(id);
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/version.json") || url.pathname === "/version.json") {
    event.respondWith(fetch(req, { cache: "no-store" }));
    return;
  }

  const isCoreAppFile = req.mode === "navigate" || (/.(html|js|css)$/i.test(url.pathname) && !url.pathname.includes("/vendor/"));
  if (isCoreAppFile) {
    event.respondWith(
      fetchWithTimeout(req, 4500)
        .then((netRes) => {
          if (netRes && netRes.ok) {
            const clone = netRes.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return netRes;
        })
        .catch(async () => {
          const cached = (await caches.match(req, { ignoreSearch: false })) || (await caches.match(req, { ignoreSearch: true }));
          if (cached) return cached;
          if (req.mode === "navigate") {
            return caches.match(new URL("./index.html", self.location.href).href);
          }
          throw new Error("Offline");
        })
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: false }).then(async (cached) => {
      if (cached) return cached;
      const cachedNoQuery = await caches.match(req, { ignoreSearch: true });
      if (cachedNoQuery) return cachedNoQuery;
      const netRes = await fetch(req);
      if (netRes && netRes.ok) {
        const clone = netRes.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
      }
      return netRes;
    })
  );
});
