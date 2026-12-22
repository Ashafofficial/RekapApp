(function () {
    if (window.__hmrOfflineEngineLoaded) return;
    window.__hmrOfflineEngineLoaded = true;

    const DB_NAME = "HMR_Offline_Cache_DB";
    const STORE_CACHE = "http_cache";
    const STORE_QUEUE = "write_queue";
    const DEXIE_MANAGED = ["/rest/v1/orders", "/rest/v1/master", "/rest/v1/pembukuan", "/rest/v1/logs", "/rest/v1/setoran_pusat", "/rest/v1/akses_perangkat", "/rest/v1/rpc/get_db_size"];

    let dbPromise = null;
    function openDB() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise(function (resolve, reject) {
            const req = indexedDB.open(DB_NAME, 1);
            req.onupgradeneeded = function (e) {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(STORE_CACHE)) db.createObjectStore(STORE_CACHE, { keyPath: "key" });
                if (!db.objectStoreNames.contains(STORE_QUEUE)) db.createObjectStore(STORE_QUEUE, { keyPath: "id", autoIncrement: true });
            };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { dbPromise = null; reject(req.error); };
        });
        return dbPromise;
    }

    async function cacheGet(key) {
        try {
            const db = await openDB();
            return await new Promise(function (resolve) {
                const tx = db.transaction(STORE_CACHE, "readonly");
                const req = tx.objectStore(STORE_CACHE).get(key);
                req.onsuccess = function () { resolve(req.result || null); };
                req.onerror = function () { resolve(null); };
            });
        } catch (e) { return null; }
    }

    async function cachePut(key, body, contentType) {
        try {
            const db = await openDB();
            await new Promise(function (resolve) {
                const tx = db.transaction(STORE_CACHE, "readwrite");
                tx.objectStore(STORE_CACHE).put({ key: key, body: body, contentType: contentType || "application/json", ts: Date.now() });
                tx.oncomplete = resolve;
                tx.onerror = resolve;
            });
        } catch (e) {}
    }

    async function queueAdd(item) {
        try {
            const db = await openDB();
            await new Promise(function (resolve) {
                const tx = db.transaction(STORE_QUEUE, "readwrite");
                tx.objectStore(STORE_QUEUE).add(item);
                tx.oncomplete = resolve;
                tx.onerror = resolve;
            });
            updateQueueBadge();
        } catch (e) {}
    }

    async function queueAll() {
        try {
            const db = await openDB();
            return await new Promise(function (resolve) {
                const tx = db.transaction(STORE_QUEUE, "readonly");
                const req = tx.objectStore(STORE_QUEUE).getAll();
                req.onsuccess = function () { resolve(req.result || []); };
                req.onerror = function () { resolve([]); };
            });
        } catch (e) { return []; }
    }

    async function queueDelete(id) {
        try {
            const db = await openDB();
            await new Promise(function (resolve) {
                const tx = db.transaction(STORE_QUEUE, "readwrite");
                tx.objectStore(STORE_QUEUE).delete(id);
                tx.oncomplete = resolve;
                tx.onerror = resolve;
            });
        } catch (e) {}
    }

    function headersToObj(h) {
        const out = {};
        if (!h) return out;
        if (typeof Headers !== "undefined" && h instanceof Headers) {
            h.forEach(function (v, k) { out[k] = v; });
        } else if (Array.isArray(h)) {
            h.forEach(function (p) { if (p && p[0]) out[p[0]] = p[1]; });
        } else if (typeof h === "object") {
            Object.keys(h).forEach(function (k) { out[k] = h[k]; });
        }
        return out;
    }

    function buildOfflineJsonResponse(bodyStr, contentType) {
        return new Response(bodyStr, {
            status: 200,
            statusText: "OK",
            headers: { "Content-Type": contentType || "application/json; charset=utf-8", "X-Offline-Cache": "1" }
        });
    }

    function isManagedByDexie(urlStr) {
        for (let i = 0; i < DEXIE_MANAGED.length; i++) {
            if (urlStr.indexOf(DEXIE_MANAGED[i]) !== -1) return true;
        }
        return false;
    }

    async function updateQueueBadge() {
        const list = await queueAll();
        let el = document.getElementById("hmr-offline-queue-badge");
        if (!list.length) {
            if (el) el.remove();
            return;
        }
        if (!document.body) return;
        if (!el) {
            el = document.createElement("button");
            el.id = "hmr-offline-queue-badge";
            el.type = "button";
            el.setAttribute("style", "position:fixed;bottom:16px;right:16px;z-index:99999;background:#f59e0b;color:#fff;border:2px solid #fff;border-radius:999px;padding:8px 14px;font-size:11px;font-weight:800;font-family:sans-serif;box-shadow:0 8px 24px rgba(245,158,11,0.4);cursor:pointer;");
            el.onclick = function () { window.syncAntreanOfflineUniversal(true); };
            document.body.appendChild(el);
        }
        el.textContent = list.length + " Antrean Offline (Klik Sync)";
    }

    const rawFetch = window.fetch.bind(window);
    window.__hmrRawFetch = rawFetch;

    let syncingQueue = false;
    window.syncAntreanOfflineUniversal = async function (manual) {
        if (syncingQueue || !navigator.onLine) return;
        const list = await queueAll();
        if (!list.length) { updateQueueBadge(); return; }
        syncingQueue = true;
        let sukses = 0;
        try {
            for (let i = 0; i < list.length; i++) {
                const item = list[i];
                try {
                    const r = await rawFetch(item.url, { method: item.method, headers: item.headers, body: item.body });
                    const isTransient4xx = r.status === 401 || r.status === 403 || r.status === 408 || r.status === 409 || r.status === 429;
                    if (r.ok) {
                        await queueDelete(item.id);
                        sukses++;
                    } else if (r.status >= 400 && r.status < 500 && !isTransient4xx) {
                        await queueDelete(item.id);
                        console.warn("[offline-engine] Antrean gagal permanen (" + r.status + "):", item.method, item.url);
                    } else {
                        break;
                    }
                } catch (e) {
                    break;
                }
            }
        } finally {
            syncingQueue = false;
            updateQueueBadge();
            if (sukses > 0) {
                if (typeof showToast === "function") showToast("Sinkronisasi " + sukses + " data offline selesai!", "success");
                if (typeof window.refreshData === "function") setTimeout(function () { window.refreshData(); }, 350);
            } else if (manual && typeof showToast === "function") {
                showToast("Masih offline, antrean tetap aman tersimpan.", "danger");
            }
        }
    };

    window.fetch = async function (input, init) {
        const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
        const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
        const isSupaRest = urlStr.indexOf("supabase.co/rest/v1/") !== -1;

        if (!isSupaRest) {
            return rawFetch(input, init);
        }
        // __stripSachaToken: cegah blokir CORS Safari pada Supabase REST
        if (init && init.headers) {
            if (typeof Headers !== "undefined" && init.headers instanceof Headers) {
                init.headers.delete("x-sacha-token");
            } else if (typeof init.headers === "object") {
                delete init.headers["x-sacha-token"];
                delete init.headers["X-Sacha-Token"];
            }
        }

        // 1. GET Supabase REST -> Cache-First saat offline, Network-with-Fallback saat online
        if (method === "GET") {
            const isHealthPing = urlStr.indexOf("select=id&limit=1") !== -1;
            if (isHealthPing) return rawFetch(input, init);
            const isDeltaQuery = urlStr.indexOf("updated_at=gt.") !== -1 || urlStr.indexOf("updated_at=gte.") !== -1 || urlStr.indexOf("syncstatus=neq.-1") !== -1 || urlStr.indexOf("id=in.") !== -1;
            if (isDeltaQuery) return rawFetch(input, init);

            const cacheKey = "GET:" + urlStr;
            if (!navigator.onLine) {
                const hit = await cacheGet(cacheKey);
                if (hit) return buildOfflineJsonResponse(hit.body, hit.contentType);
                return buildOfflineJsonResponse("[]", "application/json");
            }

            const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
            const timer = ac ? setTimeout(function () { ac.abort(); }, 9000) : null;
            try {
                const reqInit = init ? Object.assign({}, init) : {};
                if (ac && !reqInit.signal) reqInit.signal = ac.signal;
                const res = await rawFetch(input, reqInit);
                if (timer) clearTimeout(timer);
                if (res.ok) {
                    const clone = res.clone();
                    clone.text().then(function (txt) {
                        if (txt) cachePut(cacheKey, txt, res.headers.get("content-type"));
                    }).catch(function () {});
                }
                return res;
            } catch (err) {
                if (timer) clearTimeout(timer);
                try {
                    const topW = window.top || window;
                    if (typeof topW.periksaSinyal === "function") setTimeout(function () { topW.periksaSinyal(true); }, 50);
                } catch (eSig) {}
                const hit = await cacheGet(cacheKey);
                if (hit) return buildOfflineJsonResponse(hit.body, hit.contentType);
                throw err;
            }
        }

        // 2. Write Supabase REST (POST/PATCH/PUT/DELETE) untuk modul non-Dexie (Stok Sacha, Logistik, dll.)
        if (["POST", "PATCH", "PUT", "DELETE"].indexOf(method) !== -1 && !isManagedByDexie(urlStr)) {
            const hdrObj = headersToObj((init && init.headers) || (input && input.headers));
            const bodyText = init && typeof init.body === "string" ? init.body : null;

            const simpanKeAntrean = async function () {
                await queueAdd({ url: urlStr, method: method, headers: hdrObj, body: bodyText, ts: Date.now() });
                if (typeof showToast === "function") showToast("Mode Offline: Data disimpan di antrean lokal, otomatis terkirim saat online.", "success");
                let synth = "[]";
                try {
                    const parsed = bodyText ? JSON.parse(bodyText) : [];
                    const wantObj = String(hdrObj["Accept"] || hdrObj["accept"] || "").indexOf("vnd.pgrst.object") !== -1;
                    if (wantObj) synth = JSON.stringify(Array.isArray(parsed) ? (parsed[0] || {}) : parsed);
                    else synth = JSON.stringify(Array.isArray(parsed) ? parsed : [parsed]);
                } catch (e) {}
                return buildOfflineJsonResponse(synth, "application/json");
            };

            if (!navigator.onLine) {
                return await simpanKeAntrean();
            }

            try {
                return await rawFetch(input, init);
            } catch (err) {
                return await simpanKeAntrean();
            }
        }

        return rawFetch(input, init);
    };

    window.addEventListener("online", function () {
        setTimeout(function () { window.syncAntreanOfflineUniversal(false); }, 1000);
    });
    document.addEventListener("DOMContentLoaded", function () {
        updateQueueBadge();
        if (navigator.onLine) setTimeout(function () { window.syncAntreanOfflineUniversal(false); }, 1500);
    });
})();
