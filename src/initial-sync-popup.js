(function () {
    if (window.__hmrInitialSyncPopupLoaded) return;
    window.__hmrInitialSyncPopupLoaded = true;

    const DONE_KEY = "sarimbit_initial_sync_done";
    let sudahCekBoot = false;
    let trackingMode = "none"; // "none" | "popup" | "silent"
    let currentPct = 0;
    let estMaster = 0, estOrders = 0, estBuku = 0;
    let gotMaster = 0, gotOrders = 0, gotBuku = 0;
    let adaErrorUnduh = false, pesanErrorUnduh = "";
    let punyaDataLokal = false;
    let pulseTimer = null;
    let watchdogTimer = null;
    let hidePopupTimer = null;

    window.__resetCekBootPopupSync = function () {
        sudahCekBoot = false;
    };

    function kirimKePusatNotif(ringkasan, detailAngka) {
        const detail = {
            judul: "Data Terbaru Tersinkron",
            ringkasan: ringkasan,
            orders: detailAngka.orders || 0,
            master: detailAngka.master || 0,
            pembukuan: detailAngka.pembukuan || 0,
            ts: Date.now()
        };
        window.__hmrLastDataSyncNotif = detail;
        try {
            window.dispatchEvent(new CustomEvent("hmr-data-sync-baru", { detail: detail }));
        } catch (e) {}
    }

    function ensurePopupDom() {
        if (document.getElementById("modal-unduh-awal-data") || !document.body) return;
        const st = document.createElement("style");
        st.id = "hmr-sync-pop-css";
        st.textContent = "@keyframes hmrBarShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}.hmr-sync-bar{background:linear-gradient(90deg,#4f46e5,#2563eb,#4f46e5);background-size:200% 100%;animation:hmrBarShimmer 1.8s linear infinite;}";
        document.head.appendChild(st);

        const wrap = document.createElement("div");
        wrap.id = "modal-unduh-awal-data";
        wrap.className = "fixed inset-0 z-[195] bg-slate-900/50 backdrop-blur-md hidden items-center justify-center p-5 transition-opacity duration-300 opacity-0 pointer-events-none";
        wrap.innerHTML =
            '<div class="w-full max-w-sm rounded-[2rem] bg-white/95 backdrop-blur-2xl border border-white shadow-[0_24px_60px_rgba(15,23,42,0.3)] p-6 text-center space-y-4">' +
                '<div id="sync-pop-icon" class="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-[0_8px_22px_rgba(79,70,229,0.35)]">' +
                    '<i class="fa-solid fa-cloud-arrow-down text-xl animate-bounce"></i>' +
                "</div>" +
                '<div>' +
                    '<h3 class="font-black text-base text-slate-800 tracking-tight" id="sync-pop-title">Mengunduh Data Aplikasi</h3>' +
                    '<p class="text-[11px] font-bold text-slate-500 mt-1 leading-snug" id="sync-pop-stage">Menghubungkan ke server cloud...</p>' +
                "</div>" +
                '<div class="space-y-2">' +
                    '<div class="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-600 tabular-nums" id="sync-pop-pct">0%</div>' +
                    '<div class="w-full h-3.5 rounded-full bg-slate-200/80 overflow-hidden shadow-inner border border-white">' +
                        '<div id="sync-pop-bar" class="h-full rounded-full hmr-sync-bar transition-all duration-300 ease-out" style="width:0%"></div>' +
                    "</div>" +
                    '<div class="text-[10px] font-bold text-indigo-600/90 tabular-nums leading-snug" id="sync-pop-count">Menyiapkan database lokal...</div>' +
                "</div>" +
                '<div class="px-3.5 py-2.5 rounded-2xl bg-indigo-50/80 border border-indigo-100 text-[10px] font-semibold text-indigo-800 leading-relaxed" id="sync-pop-note">' +
                    'Menyiapkan data awal agar aplikasi siap dipakai secara cepat dan <b>offline</b>.' +
                "</div>" +
                '<div id="sync-pop-actions" class="hidden pt-1 flex gap-2">' +
                    '<button type="button" id="sync-pop-retry" class="flex-1 h-10 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-black active:scale-95">Coba Lagi</button>' +
                    '<button type="button" id="sync-pop-close" class="flex-1 h-10 rounded-full bg-slate-100 text-slate-600 text-xs font-bold active:scale-95">Lanjutkan</button>' +
                "</div>" +
            "</div>";
        document.body.appendChild(wrap);

        const bRetry = document.getElementById("sync-pop-retry");
        if (bRetry) bRetry.onclick = function () {
            sudahCekBoot = false;
            hidePopup();
            if (typeof window.loadAllData === "function") window.loadAllData(false);
            else if (window.DatabaseAPI && typeof window.DatabaseAPI.getAllData === "function") window.DatabaseAPI.getAllData(window.segarkanTampilanSemuaHalaman);
            else window.location.reload();
        };
        const bClose = document.getElementById("sync-pop-close");
        if (bClose) bClose.onclick = function () { hidePopup(); };
    }

    function setProgress(pct, stage, countTxt) {
        if (trackingMode !== "popup") return;
        ensurePopupDom();
        currentPct = Math.max(currentPct, Math.min(100, Math.round(pct)));
        const elPct = document.getElementById("sync-pop-pct");
        const elBar = document.getElementById("sync-pop-bar");
        const elStage = document.getElementById("sync-pop-stage");
        const elCount = document.getElementById("sync-pop-count");
        if (elPct) elPct.textContent = currentPct + "%";
        if (elBar) elBar.style.width = currentPct + "%";
        if (stage && elStage) elStage.textContent = stage;
        if (countTxt && elCount) elCount.textContent = countTxt;
    }

    function showPopup(judul, stage, subInfo) {
    if (window.__hmrManualSyncPopupActive) return;
        ensurePopupDom();
        window.__hmrInitialDownloadActive = true;
        currentPct = 0;
        const m = document.getElementById("modal-unduh-awal-data");
        const act = document.getElementById("sync-pop-actions");
        const ic = document.getElementById("sync-pop-icon");
        const ttl = document.getElementById("sync-pop-title");
        const bar = document.getElementById("sync-pop-bar");
        if (act) act.classList.add("hidden");
        if (ttl) ttl.textContent = judul || "Mengunduh Data Aplikasi";
        if (bar) bar.className = "h-full rounded-full hmr-sync-bar transition-all duration-300 ease-out";
        if (ic) {
            ic.className = "mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-[0_8px_22px_rgba(79,70,229,0.35)]";
            ic.innerHTML = '<i class="fa-solid fa-cloud-arrow-down text-xl animate-bounce"></i>';
        }
        setProgress(5, stage || "Menghubungkan ke server cloud...", subInfo || "Memeriksa data terbaru...");
        if (hidePopupTimer) { clearTimeout(hidePopupTimer); hidePopupTimer = null; }
        if (m) {
            m.classList.remove("hidden", "pointer-events-none");
            m.classList.add("flex", "pointer-events-auto");
            requestAnimationFrame(function () { m.classList.remove("opacity-0"); });
        }
        clearInterval(pulseTimer);
        pulseTimer = setInterval(function () {
      if (document.hidden) return;
            if (trackingMode !== "popup") return;
            if (currentPct < 92) setProgress(currentPct + 1);
        }, 1200);

        // Pengaman anti-macet 25 detik: buka tombol Lanjutkan agar layar tidak pernah terkunci
        clearTimeout(watchdogTimer);
        watchdogTimer = setTimeout(function () {
            if (trackingMode === "popup") {
                const a = document.getElementById("sync-pop-actions");
                const st = document.getElementById("sync-pop-stage");
                if (a) a.classList.remove("hidden");
                if (st) st.textContent = "Unduhan masih berjalan di latar. Anda bisa langsung klik Lanjutkan.";
            }
        }, 25000);
    }

    function showFailState(alasan) {
        ensurePopupDom();
        clearInterval(pulseTimer);
        clearTimeout(watchdogTimer);
        trackingMode = "none";
        const ic = document.getElementById("sync-pop-icon");
        const ttl = document.getElementById("sync-pop-title");
        const act = document.getElementById("sync-pop-actions");
        const bar = document.getElementById("sync-pop-bar");
        if (ttl) ttl.textContent = "Gagal Mengunduh Data";
        if (bar) bar.className = "h-full rounded-full bg-gradient-to-r from-rose-500 to-red-600 transition-all duration-300";
        if (ic) {
            ic.className = "mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center shadow-lg";
            ic.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-xl"></i>';
        }
        const elStage = document.getElementById("sync-pop-stage");
        const elCount = document.getElementById("sync-pop-count");
        if (elStage) elStage.textContent = "Proses unduhan dari server cloud terhenti.";
        if (elCount) elCount.textContent = alasan || "Periksa koneksi internet lalu tekan Coba Lagi atau Lanjutkan.";
        if (act) act.classList.remove("hidden");
    }

    function finishPopup(ringkasan) {
        clearInterval(pulseTimer);
        clearTimeout(watchdogTimer);
        setProgress(100, "Seluruh data awal sudah tersimpan di perangkat.", ringkasan);
        trackingMode = "none";
        const ic = document.getElementById("sync-pop-icon");
        const ttl = document.getElementById("sync-pop-title");
        const act = document.getElementById("sync-pop-actions");
        const bar = document.getElementById("sync-pop-bar");
        if (act) act.classList.add("hidden");
        if (ttl) ttl.textContent = "Data Berhasil Diunduh!";
        if (bar) bar.className = "h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300";
        if (ic) {
            ic.className = "mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-[0_8px_22px_rgba(16,185,129,0.35)]";
            ic.innerHTML = '<i class="fa-solid fa-check text-2xl"></i>';
        }
        try { localStorage.setItem(DONE_KEY, "1"); } catch (e) {}
        setTimeout(hidePopup, 700);
    }

    function hidePopup() {
        clearInterval(pulseTimer);
        clearTimeout(watchdogTimer);
        if (hidePopupTimer) { clearTimeout(hidePopupTimer); hidePopupTimer = null; }
        trackingMode = "none";
        window.__hmrInitialDownloadActive = false;
        const m = document.getElementById("modal-unduh-awal-data");
        if (!m) return;
        m.classList.remove("pointer-events-auto");
        m.classList.add("opacity-0", "pointer-events-none");
        hidePopupTimer = setTimeout(function () {
            hidePopupTimer = null;
            m.classList.add("hidden");
            m.classList.remove("flex");
        }, 250);
    }

    const origFetch = window.fetch.bind(window);

    async function ambilJumlahBaru(tabel, lastSync) {
        if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") return 0;
        const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
        const tm = ac ? setTimeout(function () { ac.abort(); }, 4000) : null;
        try {
            const filter = lastSync ? ("&updated_at=gt." + encodeURIComponent(lastSync)) : "";
            const res = await origFetch(SUPABASE_URL + "/rest/v1/" + tabel + "?select=id" + filter + "&limit=1", {
                method: "HEAD",
                signal: ac ? ac.signal : undefined,
                headers: {
                    apikey: SUPABASE_KEY,
                    Authorization: "Bearer " + SUPABASE_KEY,
                    Prefer: "count=exact"
                }
            });
            if (!res.ok) return 0;
            const cr = res.headers.get("content-range") || "";
            const tot = parseInt(cr.split("/")[1], 10);
            return isNaN(tot) ? 0 : tot;
        } catch (e) {
            return 0;
        } finally {
            if (tm) clearTimeout(tm);
        }
    }

    window.fetch = async function (input, init) {
        const url = typeof input === "string" ? input : (input && input.url ? input.url : "");
        const method = ((init && init.method) || "GET").toUpperCase();
        const isCloudGet = (url.indexOf("supabase.co/rest/v1/") !== -1 || url.indexOf("appwrite.io/v1/tablesdb/") !== -1 || url.indexOf("master-katalog.json") !== -1) && method === "GET" && url.indexOf("select=id&limit=1") === -1;

        let res;
        try {
            res = await origFetch(input, init);
        } catch (errNet) {
            if (trackingMode !== "none" && isCloudGet) {
                adaErrorUnduh = true;
                pesanErrorUnduh = errNet.message || "Jaringan terputus saat mengunduh";
            }
            throw errNet;
        }

        if (trackingMode === "none" || !isCloudGet) return res;

        if (!res.ok) {
            adaErrorUnduh = true;
            pesanErrorUnduh = "Server menolak permintaan (HTTP " + res.status + ")";
            return res;
        }

        try {
            const hitungLen = function (payload) {
                if (Array.isArray(payload)) return payload.length;
                if (payload && Array.isArray(payload.rows)) return payload.rows.length;
                if (payload && Array.isArray(payload.documents)) return payload.documents.length;
                return 0;
            };
            if (url.indexOf("master-katalog.json") !== -1) {
                if (trackingMode === "popup") {
                    setProgress(88, "Mengunduh Katalog Master...", "Menyimpan katalog ke perangkat...");
                }
            } else if (url.indexOf("/rest/v1/master") !== -1 || url.indexOf("/tables/master/rows") !== -1) {
                const payload = await res.clone().json().catch(function () { return []; });
                gotMaster += hitungLen(payload);
                if (trackingMode === "popup") {
                    const frac = estMaster > 0 ? Math.min(1, gotMaster / estMaster) : 1;
                    const pctMaster = Math.min(95, 89 + frac * 6);
                    setProgress(pctMaster, pctMaster >= 95 ? "Menyusun tampilan aplikasi..." : "Mengunduh Master Barang...", "Master: " + gotMaster.toLocaleString("id-ID") + (estMaster > 0 ? " / " + estMaster.toLocaleString("id-ID") : ""));
                }
            } else if (url.indexOf("/rest/v1/orders") !== -1 || url.indexOf("/tables/orders/rows") !== -1) {
                const payload = await res.clone().json().catch(function () { return []; });
                gotOrders += hitungLen(payload);
                if (trackingMode === "popup") {
                    const frac = estOrders > 0 ? Math.min(1, gotOrders / estOrders) : 1;
                    setProgress(18 + frac * 44, "Mengunduh Data Pesanan...", "Pesanan: " + gotOrders.toLocaleString("id-ID") + (estOrders > 0 ? " / " + estOrders.toLocaleString("id-ID") : ""));
                }
            } else if (url.indexOf("/rest/v1/pembukuan") !== -1 || url.indexOf("/tables/pembukuan/rows") !== -1) {
                const payload = await res.clone().json().catch(function () { return []; });
                gotBuku += hitungLen(payload);
                if (trackingMode === "popup") {
                    setProgress(72, "Mengunduh Data Pembukuan...", "Pembukuan: " + gotBuku.toLocaleString("id-ID") + (estBuku > 0 ? " / " + estBuku.toLocaleString("id-ID") : ""));
                }
            } else if ((url.indexOf("/rest/v1/setoran_pusat") !== -1 || url.indexOf("/tables/setoran_pusat/rows") !== -1) && trackingMode === "popup") {
                setProgress(82, "Mengunduh Setoran Pusat...", "Menyiapkan katalog master...");
            }
        } catch (e) {}
        return res;
    };

    function formatRingkasMasuk(o, m, b) {
        const parts = [];
        if (o > 0) parts.push(o.toLocaleString("id-ID") + " pesanan");
        if (m > 0) parts.push(m.toLocaleString("id-ID") + " master");
        if (b > 0) parts.push(b.toLocaleString("id-ID") + " pembukuan");
        return parts.length ? ("Diperbarui: " + parts.join(", ")) : "Data aplikasi sudah paling baru.";
    }

    function pasangPembungkusDatabaseAPI() {
        if (!window.DatabaseAPI || typeof window.DatabaseAPI.getAllData !== "function" || window.DatabaseAPI.getAllData.__wrappedInitialPop) return;
        const origGetAll = window.DatabaseAPI.getAllData.bind(window.DatabaseAPI);

        const wrappedGetAll = async function (onSuccess, onFailure) {
            if (window.__hmrSkipLocalRenderInGetAllData || window.__hmrManualSyncPopupActive) {
                return await origGetAll(onSuccess, onFailure);
            }
            let isAwalKosong = false;
            estMaster = 0; estOrders = 0; estBuku = 0;
            gotMaster = 0; gotOrders = 0; gotBuku = 0;
            adaErrorUnduh = false; pesanErrorUnduh = "";

            try {
                if (typeof dbLokal !== "undefined") {
                    if (!dbLokal.isOpen()) await dbLokal.open();
                    const cOrd = await dbLokal.orders.count();
                    const cMst = await dbLokal.master.count();
                    punyaDataLokal = (cOrd > 0 || cMst > 0);
                    isAwalKosong = (cOrd === 0 && cMst === 0);
                }
            } catch (e) {}

            sudahCekBoot = true;

            // JALUR 1: PERANGKAT SUDAH PUNYA DATA LOKAL -> JALAN SENYAP DI LATAR, MASUK KE PUSAT NOTIFIKASI SAJA
            if (!isAwalKosong) {
                trackingMode = "silent";
                window.__hmrInitialDownloadActive = false;
                try {
                    const out = await origGetAll(onSuccess, onFailure);
                    trackingMode = "none";
                    const dSync = window.__hmrLastCommittedSyncDelta;
                    const realOrd = (dSync && typeof dSync.orders === "number") ? dSync.orders : 0;
                    const realMst = (dSync && typeof dSync.master === "number") ? dSync.master : 0;
                    const realBku = (dSync && typeof dSync.pembukuan === "number") ? dSync.pembukuan : 0;
                    const totalMasuk = realOrd + realMst + realBku;
                    if (!adaErrorUnduh) {
                        window.__lastCloudSyncOk = true;
                        try { localStorage.setItem(DONE_KEY, "1"); } catch (e) {}
                        if (totalMasuk > 0) {
                            const ringkas = formatRingkasMasuk(realOrd, realMst, realBku);
                            kirimKePusatNotif(ringkas, { orders: realOrd, master: realMst, pembukuan: realBku });
                        }
                    }
                    return out;
                } catch (err) {
                    trackingMode = "none";
                    throw err;
                }
            }

            // JALUR 2: KHUSUS PERANGKAT BENAR-BENAR KOSONG (PERTAMA KALI INSTALL)
            if (navigator.onLine) {
                ambilJumlahBaru("master", "").then(function (n) { estMaster = n; });
                ambilJumlahBaru("orders", "").then(function (n) { estOrders = n; });
                ambilJumlahBaru("pembukuan", "").then(function (n) { estBuku = n; });
            }

            trackingMode = "popup";
            window.__lastCloudSyncOk = false;
            showPopup(
                "Mengunduh Data Aplikasi",
                "Menghubungkan ke server cloud...",
                "Menyiapkan data pertama kali..."
            );

            if (!navigator.onLine) {
                showFailState("Perangkat sedang offline. Sambungkan internet lalu tekan Coba Lagi.");
                return await origGetAll(onSuccess, onFailure);
            }

            let hardTimer = null;
            let timedOut = false;
            let selesaiNormal = false;
            try {
                const out = await Promise.race([
                    origGetAll(onSuccess, onFailure),
                    new Promise(function (resolve) {
                        hardTimer = setTimeout(function () {
                            timedOut = true;
                            resolve(undefined);
                        }, 60000);
                    })
                ]);
                if (timedOut) {
                    window.__lastCloudSyncOk = false;
                    showFailState("Waktu tunggu habis (60 detik). Unduhan dilanjutkan di latar — klik Lanjutkan atau Coba Lagi.");
                    return out;
                }
                if (adaErrorUnduh && (gotOrders + gotMaster + gotBuku) === 0) {
                    window.__lastCloudSyncOk = false;
                    showFailState(pesanErrorUnduh || "Koneksi terputus saat mengunduh data.");
                    return out;
                }
                window.__lastCloudSyncOk = true;
                selesaiNormal = true;
                const teksRingkas = gotOrders.toLocaleString("id-ID") + " pesanan & " + gotMaster.toLocaleString("id-ID") + " master barang tersimpan.";
                finishPopup(teksRingkas);
                return out;
            } catch (err) {
                window.__lastCloudSyncOk = false;
                showFailState((err && err.message) ? err.message : "Gagal mengunduh data dari server.");
                throw err;
            } finally {
                if (hardTimer) clearTimeout(hardTimer);
                clearInterval(pulseTimer);
                clearTimeout(watchdogTimer);
                trackingMode = "none";
                if (!selesaiNormal) {
                    window.__hmrInitialDownloadActive = false;
                    const actEl = document.getElementById("sync-pop-actions");
                    if (actEl) actEl.classList.remove("hidden");
                }
            }
        };
        wrappedGetAll.__wrappedInitialPop = true;
        window.DatabaseAPI.getAllData = wrappedGetAll;
    }

    pasangPembungkusDatabaseAPI();
    document.addEventListener("DOMContentLoaded", function () {
        pasangPembungkusDatabaseAPI();
    });
})();
