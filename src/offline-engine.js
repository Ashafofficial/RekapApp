(function () {
    if (window.__hmrOfflineEngineLoaded) return;
    window.__hmrOfflineEngineLoaded = true;

    const DB_NAME = "HMR_Offline_Cache_DB";
    const STORE_CACHE = "http_cache";
    const STORE_QUEUE = "write_queue";
    const HTTP_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari
    const HTTP_CACHE_MAX_ENTRIES = 150;
    const LOCK_STORAGE_KEY = "hmr_offline_queue_lock_v1";
    const LOCK_LEASE_MS = 20000;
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
            const hit = await new Promise(function (resolve) {
                const tx = db.transaction(STORE_CACHE, "readonly");
                const req = tx.objectStore(STORE_CACHE).get(key);
                req.onsuccess = function () { resolve(req.result || null); };
                req.onerror = function () { resolve(null); };
            });
            if (hit && hit.ts && (Date.now() - Number(hit.ts)) > HTTP_CACHE_TTL_MS) {
                try {
                    const txDel = db.transaction(STORE_CACHE, "readwrite");
                    txDel.objectStore(STORE_CACHE).delete(key);
                } catch (eDel) {}
                return null;
            }
            return hit;
        } catch (e) { return null; }
    }

    async function pruneHttpCache() {
        try {
            const db = await openDB();
            const all = await new Promise(function (resolve) {
                const tx = db.transaction(STORE_CACHE, "readonly");
                const req = tx.objectStore(STORE_CACHE).getAll();
                req.onsuccess = function () { resolve(req.result || []); };
                req.onerror = function () { resolve([]); };
            });
            if (!all.length) return;
            const now = Date.now();
            const toDelete = [];
            const valid = [];
            for (let i = 0; i < all.length; i++) {
                const r = all[i];
                if (!r || !r.key || !r.ts || (now - Number(r.ts)) > HTTP_CACHE_TTL_MS) {
                    if (r && r.key) toDelete.push(r.key);
                } else {
                    valid.push(r);
                }
            }
            if (valid.length > HTTP_CACHE_MAX_ENTRIES) {
                valid.sort(function (a, b) { return Number(a.ts || 0) - Number(b.ts || 0); });
                const excess = valid.length - HTTP_CACHE_MAX_ENTRIES;
                for (let j = 0; j < excess; j++) toDelete.push(valid[j].key);
            }
            if (toDelete.length > 0) {
                await new Promise(function (resolve) {
                    const tx = db.transaction(STORE_CACHE, "readwrite");
                    const store = tx.objectStore(STORE_CACHE);
                    toDelete.forEach(function (k) { store.delete(k); });
                    tx.oncomplete = resolve;
                    tx.onerror = resolve;
                });
            }
        } catch (e) {}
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

    /* HMR_OFFLINE_QUEUE_SAFE_V2 */
    const FAILED_QUEUE_KEY = "hmr_offline_queue_failed_v1";
    function bacaAntreanGagal() {
        try {
            const arr = JSON.parse(localStorage.getItem(FAILED_QUEUE_KEY) || "[]");
            return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
    }
    function simpanAntreanGagal(item, status, errText) {
        try {
            const list = bacaAntreanGagal();
            list.push({
                url: item.url,
                method: item.method,
                headers: item.headers,
                body: item.body,
                ts: item.ts || Date.now(),
                failedAt: Date.now(),
                status: status,
                errorText: String(errText || "").slice(0, 400)
            });
            if (list.length > 200) list.splice(0, list.length - 200);
            localStorage.setItem(FAILED_QUEUE_KEY, JSON.stringify(list));
            renderFailedQueueBadge();
            return true;
        } catch (e) {
            return false;
        }
    }
    function queueAddStrict(item) {
        return openDB().then(function (db) {
            return new Promise(function (resolve) {
                try {
                    const tx = db.transaction(STORE_QUEUE, "readwrite");
                    tx.objectStore(STORE_QUEUE).add(item);
                    tx.oncomplete = function () { resolve(true); };
                    tx.onerror = function () { resolve(false); };
                    tx.onabort = function () { resolve(false); };
                } catch (e) { resolve(false); }
            });
        }).catch(function () { return false; });
    }
    function bukaPanelAntreanGagal() {
        let m = document.getElementById("hmr-offline-failed-modal");
        if (m) m.remove();
        const list = bacaAntreanGagal();
        if (!list.length) { renderFailedQueueBadge(); return; }
        m = document.createElement("div");
        m.id = "hmr-offline-failed-modal";
        m.style.cssText = "position:fixed;inset:0;z-index:10090;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;";
        const card = document.createElement("div");
        card.style.cssText = "background:#fff;border-radius:20px;max-width:440px;width:100%;max-height:78vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.3);font-family:system-ui,sans-serif;";
        const head = document.createElement("div");
        head.style.cssText = "padding:14px 18px;background:#e11d48;color:#fff;display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:13px;";
        head.textContent = list.length + " Antrean Ditolak Server";
        const btnX = document.createElement("button");
        btnX.type = "button"; btnX.textContent = "✕";
        btnX.style.cssText = "background:rgba(255,255,255,.2);color:#fff;border:none;border-radius:99px;width:28px;height:28px;cursor:pointer;font-weight:800;";
        btnX.onclick = function () { m.remove(); };
        head.appendChild(btnX);
        const body = document.createElement("div");
        body.style.cssText = "padding:12px 16px;overflow-y:auto;font-size:11px;color:#334155;display:flex;flex-direction:column;gap:8px;";
        list.slice().reverse().slice(0, 30).forEach(function (it) {
            const row = document.createElement("div");
            row.style.cssText = "border:1px solid #fecdd3;background:#fff1f2;border-radius:12px;padding:8px 10px;word-break:break-word;";
            const tbl = (String(it.url || "").match(/\/rest\/v1\/([^?]+)/) || [])[1] || "rest";
            const t1 = document.createElement("div");
            t1.style.cssText = "font-weight:800;color:#9f1239;";
            t1.textContent = "HTTP " + it.status + " · " + (it.method || "") + " " + tbl;
            const t2 = document.createElement("div");
            t2.style.cssText = "color:#475569;margin-top:2px;";
            t2.textContent = it.errorText || "(tanpa detail server)";
            row.appendChild(t1); row.appendChild(t2); body.appendChild(row);
        });
        const foot = document.createElement("div");
        foot.style.cssText = "padding:12px 16px;border-top:1px solid #e2e8f0;display:flex;gap:8px;justify-content:flex-end;";
        const btnRetry = document.createElement("button");
        btnRetry.type = "button"; btnRetry.textContent = "Coba Kirim Lagi";
        btnRetry.style.cssText = "background:#2563eb;color:#fff;border:none;border-radius:99px;padding:8px 14px;font-weight:800;font-size:11px;cursor:pointer;";
        btnRetry.onclick = async function () { m.remove(); await window.hmrRetryFailedOfflineQueue(); };
        let armedClr = false;
        const btnClr = document.createElement("button");
        btnClr.type = "button"; btnClr.textContent = "Hapus Arsip";
        btnClr.style.cssText = "background:#f1f5f9;color:#475569;border:1px solid #cbd5e1;border-radius:99px;padding:8px 14px;font-weight:800;font-size:11px;cursor:pointer;";
        btnClr.onclick = function () {
            if (!armedClr) { armedClr = true; btnClr.textContent = "Yakin Hapus?"; btnClr.style.background = "#fee2e2"; btnClr.style.color = "#be123c"; return; }
            window.hmrClearFailedOfflineQueue(); m.remove();
        };
        foot.appendChild(btnClr); foot.appendChild(btnRetry);
        card.appendChild(head); card.appendChild(body); card.appendChild(foot);
        m.appendChild(card); document.body.appendChild(m);
    }
    function renderFailedQueueBadge() {
        try {
            if (!document.body) return;
            const n = bacaAntreanGagal().length;
            let el = document.getElementById("hmr-offline-failed-badge");
            if (!n) { if (el) el.remove(); return; }
            if (!el) {
                el = document.createElement("button");
                el.id = "hmr-offline-failed-badge";
                el.type = "button";
                el.style.cssText = "position:fixed;bottom:62px;right:16px;z-index:99998;background:#e11d48;color:#fff;border:none;border-radius:99px;padding:8px 14px;font-size:11px;font-weight:800;box-shadow:0 8px 20px rgba(225,29,72,.35);cursor:pointer;";
                el.onclick = bukaPanelAntreanGagal;
                document.body.appendChild(el);
            }
            el.textContent = n + " Antrean Gagal (Cek)";
        } catch (e) {}
    }
    window.hmrGetFailedOfflineQueue = function () { return bacaAntreanGagal(); };
    window.hmrClearFailedOfflineQueue = function () {
        try { localStorage.removeItem(FAILED_QUEUE_KEY); } catch (e) {}
        renderFailedQueueBadge();
    };
    window.hmrRetryFailedOfflineQueue = async function () {
        const failed = bacaAntreanGagal();
        if (!failed.length) return 0;
        const sisa = [];
        let dipindah = 0;
        for (let i = 0; i < failed.length; i++) {
            const f = failed[i];
            const okAdd = await queueAddStrict({ url: f.url, method: f.method, headers: f.headers, body: f.body, ts: f.ts || Date.now() });
            if (okAdd) dipindah++; else sisa.push(f);
        }
        try { localStorage.setItem(FAILED_QUEUE_KEY, JSON.stringify(sisa)); } catch (e) {}
        updateQueueBadge();
        renderFailedQueueBadge();
        if (dipindah > 0 && navigator.onLine) await window.syncAntreanOfflineUniversal(true);
        return dipindah;
    };
    if (typeof document !== "undefined") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", renderFailedQueueBadge);
        else setTimeout(renderFailedQueueBadge, 300);
    }

    async function jalankanDenganLockAntrean(fn) {
        if (typeof navigator !== "undefined" && navigator.locks && typeof navigator.locks.request === "function") {
            return await navigator.locks.request("hmr_offline_queue_sync_v1", { ifAvailable: true }, async function (lock) {
                if (!lock) return { skippedByLock: true };
                return await fn();
            });
        }
        const myToken = "L-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
        const now = Date.now();
        try {
            const raw = localStorage.getItem(LOCK_STORAGE_KEY);
            if (raw) {
                const cur = JSON.parse(raw);
                if (cur && cur.exp && now < Number(cur.exp) && cur.token !== myToken) {
                    return { skippedByLock: true };
                }
            }
            localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify({ token: myToken, exp: now + LOCK_LEASE_MS }));
        } catch (e) {}
        try {
            return await fn();
        } finally {
            try {
                const rawAfter = localStorage.getItem(LOCK_STORAGE_KEY);
                if (rawAfter && JSON.parse(rawAfter).token === myToken) {
                    localStorage.removeItem(LOCK_STORAGE_KEY);
                }
            } catch (e) {}
        }
    }

    let syncingQueue = false;
    window.syncAntreanOfflineUniversal = async function (manual) {
        if (syncingQueue) return;
        if (!navigator.onLine) {
            if (manual && typeof showToast === "function") {
                showToast("Masih offline, antrean tetap aman tersimpan.", "danger");
            }
            return;
        }
        return await jalankanDenganLockAntrean(async function () {
            const list = await queueAll();
            if (!list.length) { updateQueueBadge(); renderFailedQueueBadge(); return { sukses: 0, gagalPermanen: 0, tertunda: 0 }; }
            syncingQueue = true;
            let sukses = 0, gagalPermanen = 0, tertunda = 0, putusJaringan = false, alasan = "";
            try {
                for (let i = 0; i < list.length; i++) {
                    const item = list[i];
                    try {
                        const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
                        const tm = ac ? setTimeout(function () { ac.abort(); }, 15000) : null;
                        let r;
                        try {
                            r = await rawFetch(item.url, {
                                method: item.method, headers: item.headers, body: item.body,
                                signal: ac ? ac.signal : undefined
                            });
                        } finally { if (tm) clearTimeout(tm); }
                        if (r.ok) {
                            await queueDelete(item.id);
                            sukses++;
                        } else if (r.status === 409) {
                            // Cegah head-of-line blocking: arsipkan konflik 409 lalu lanjutkan item antrean berikutnya!
                            const errTxt409 = await r.text().catch(function () { return ""; });
                            simpanAntreanGagal(item, 409, errTxt409 || "Konflik versi server (HTTP 409)");
                            await queueDelete(item.id);
                            gagalPermanen++;
                            alasan = "HTTP 409 (Konflik)";
                            continue;
                        } else if (r.status === 401 || r.status === 403 || r.status === 408 || r.status === 429) {
                            tertunda++; alasan = "HTTP " + r.status; break;
                        } else if (r.status >= 400 && r.status < 500) {
                            const errTxt = await r.text().catch(function () { return ""; });
                            if (simpanAntreanGagal(item, r.status, errTxt)) {
                                await queueDelete(item.id);
                                gagalPermanen++; alasan = "HTTP " + r.status;
                            } else {
                                tertunda++; alasan = "Arsip penuh HTTP " + r.status; break;
                            }
                        } else {
                            tertunda++; alasan = "HTTP " + r.status; break;
                        }
                    } catch (e) {
                        putusJaringan = true; break;
                    }
                }
            } finally {
                syncingQueue = false;
                updateQueueBadge();
                renderFailedQueueBadge();
                if (sukses > 0 && typeof window.refreshData === "function") {
                    setTimeout(function () { window.refreshData(); }, 350);
                }
                if (typeof showToast === "function") {
                    const parts = [];
                    if (sukses > 0) parts.push(sukses + " terkirim");
                    if (gagalPermanen > 0) parts.push(gagalPermanen + " ditolak (" + alasan + ", cek tombol merah)");
                    if (tertunda > 0) parts.push(tertunda + " tertahan (" + alasan + ")");
                    if (parts.length > 0) showToast("Antrean: " + parts.join(", "), (gagalPermanen || tertunda) ? "danger" : "success");
                    else if (manual && putusJaringan) showToast("Koneksi macet/offline, antrean tetap aman tersimpan.", "danger");
                }
            }
            return { sukses: sukses, gagalPermanen: gagalPermanen, tertunda: tertunda };
        });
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
            // Tabel yang sudah dikelola Dexie (orders/master/pembukuan/logs/setoran) tidak perlu dikloning ke http_cache kedua
            if (isManagedByDexie(urlStr)) return rawFetch(input, init);
            const isDeltaQuery = urlStr.indexOf("updated_at=gt.") !== -1 || urlStr.indexOf("updated_at=gte.") !== -1 || urlStr.indexOf("syncstatus=neq.-1") !== -1 || urlStr.indexOf("id=in.") !== -1 || urlStr.indexOf("select=id,updated_at") !== -1 || urlStr.indexOf("idcustomer=eq.") !== -1 || urlStr.indexOf("id=eq.") !== -1;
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

    window.hmrPruneOfflineHttpCache = pruneHttpCache;
    window.addEventListener("online", function () {
        try { if (window.self !== window.top) return; } catch (e) {}
        setTimeout(function () { window.syncAntreanOfflineUniversal(false); }, 1000);
    });
    document.addEventListener("DOMContentLoaded", function () {
        updateQueueBadge();
        var isTopWin = false;
        try { isTopWin = window.self === window.top; } catch (e) {}
        if (isTopWin) {
            if (navigator.onLine) setTimeout(function () { window.syncAntreanOfflineUniversal(false); }, 1500);
            setTimeout(pruneHttpCache, 4000);
        }
    });
})();
