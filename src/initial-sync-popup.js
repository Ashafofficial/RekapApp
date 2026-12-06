(function () {
    if (window.__hmrInitialSyncPopupLoaded) return;
    window.__hmrInitialSyncPopupLoaded = true;

    const DONE_KEY = "sarimbit_initial_sync_done";
    let trackingSync = false;
    let currentPct = 0;
    let estMaster = 0, estOrders = 0;
    let gotMaster = 0, gotOrders = 0;
    let pulseTimer = null, showHideBtnTimer = null;

    function ensurePopupDom() {
        if (document.getElementById("modal-unduh-awal-data") || !document.body) return;
        const st = document.createElement("style");
        st.id = "hmr-sync-pop-css";
        st.textContent = "@keyframes hmrBarShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}.hmr-sync-bar{background:linear-gradient(90deg,#4f46e5,#06b6d4,#4f46e5);background-size:200% 100%;animation:hmrBarShimmer 2s linear infinite}";
        document.head.appendChild(st);

        const wrap = document.createElement("div");
        wrap.id = "modal-unduh-awal-data";
        wrap.className = "fixed inset-0 z-[195] bg-slate-900/50 backdrop-blur-md hidden items-center justify-center p-5 transition-opacity duration-300 opacity-0";
        wrap.innerHTML =
            '<div class="w-full max-w-sm rounded-[2rem] bg-white/90 backdrop-blur-2xl border border-white shadow-[0_24px_60px_rgba(15,23,42,0.3)] p-6 text-center space-y-4">' +
                '<div class="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-[0_8px_22px_rgba(79,70,229,0.4)]" id="sync-pop-icon">' +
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
                    '<div class="text-[10px] font-bold text-indigo-600/90 tabular-nums" id="sync-pop-count">Menyiapkan database lokal...</div>' +
                "</div>" +
                '<div class="px-3.5 py-2.5 rounded-2xl bg-indigo-50/80 border border-indigo-100 text-[10px] font-semibold text-indigo-800 leading-relaxed" id="sync-pop-note">' +
                    'Unduhan awal hanya dilakukan <b>sekali</b> agar seluruh data siap dibuka cepat dan bisa digunakan secara <b>offline</b>. Mohon jangan tutup aplikasi.' +
                "</div>" +
                '<div id="sync-pop-actions" class="hidden pt-1 flex gap-2">' +
                    '<button type="button" id="sync-pop-retry" class="flex-1 h-10 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-black uppercase tracking-wider shadow-md active:scale-95">Coba Lagi</button>' +
                    '<button type="button" id="sync-pop-close" class="flex-1 h-10 rounded-full bg-slate-100 text-slate-600 text-xs font-bold active:scale-95">Sembunyikan</button>' +
                "</div>" +
            "</div>";
        document.body.appendChild(wrap);

        const bClose = document.getElementById("sync-pop-close");
        const bRetry = document.getElementById("sync-pop-retry");
        if (bClose) bClose.onclick = function () { hidePopup(); };
        if (bRetry) bRetry.onclick = function () {
            hidePopup();
            if (typeof window.loadAllData === "function") window.loadAllData(false);
            else window.location.reload();
        };
    }

    function setProgress(pct, stage, countTxt) {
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

    function showPopup(stage) {
        ensurePopupDom();
        window.__hmrInitialDownloadActive = true;
        currentPct = 0;
        const m = document.getElementById("modal-unduh-awal-data");
        const act = document.getElementById("sync-pop-actions");
        const ic = document.getElementById("sync-pop-icon");
        const ttl = document.getElementById("sync-pop-title");
        if (act) act.classList.add("hidden");
        if (ttl) ttl.textContent = "Mengunduh Data Aplikasi";
        if (ic) {
            ic.className = "mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-[0_8px_22px_rgba(79,70,229,0.4)]";
            ic.innerHTML = '<i class="fa-solid fa-cloud-arrow-down text-xl animate-bounce"></i>';
        }
        setProgress(5, stage || "Menghubungkan ke server cloud...", "Memeriksa data terbaru...");
        if (m) {
            m.classList.remove("hidden");
            m.classList.add("flex");
            requestAnimationFrame(function () { m.classList.remove("opacity-0"); });
        }
        clearInterval(pulseTimer);
        pulseTimer = setInterval(function () {
            if (!trackingSync) return;
            if (currentPct < 94) setProgress(currentPct + 1);
        }, 1200);
        clearTimeout(showHideBtnTimer);
        showHideBtnTimer = setTimeout(function () {
            const a = document.getElementById("sync-pop-actions");
            const r = document.getElementById("sync-pop-retry");
            if (trackingSync && a) {
                a.classList.remove("hidden");
                if (r) r.classList.add("hidden");
            }
        }, 15000);
    }

    function showOfflineState() {
        ensurePopupDom();
        clearInterval(pulseTimer);
        clearTimeout(showHideBtnTimer);
        const ic = document.getElementById("sync-pop-icon");
        const ttl = document.getElementById("sync-pop-title");
        const act = document.getElementById("sync-pop-actions");
        const r = document.getElementById("sync-pop-retry");
        if (ttl) ttl.textContent = "Koneksi Internet Diperlukan";
        if (ic) {
            ic.className = "mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-amber-500 to-rose-500 text-white flex items-center justify-center shadow-lg";
            ic.innerHTML = '<i class="fa-solid fa-wifi text-xl"></i>';
        }
        setProgress(currentPct, "Gagal mengunduh data awal karena perangkat sedang offline.", "Sambungkan WiFi/data seluler lalu tekan Coba Lagi.");
        if (act) act.classList.remove("hidden");
        if (r) r.classList.remove("hidden");
    }

    function finishPopup(totalOrders, totalMaster) {
        clearInterval(pulseTimer);
        clearTimeout(showHideBtnTimer);
        trackingSync = false;
        const ic = document.getElementById("sync-pop-icon");
        const ttl = document.getElementById("sync-pop-title");
        const act = document.getElementById("sync-pop-actions");
        if (act) act.classList.add("hidden");
        if (ttl) ttl.textContent = "Data Siap Digunakan!";
        if (ic) {
            ic.className = "mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-[0_8px_22px_rgba(16,185,129,0.4)]";
            ic.innerHTML = '<i class="fa-solid fa-check text-2xl"></i>';
        }
        setProgress(100, "Semua data berhasil diunduh ke perangkat.", totalOrders.toLocaleString("id-ID") + " pesanan & " + totalMaster.toLocaleString("id-ID") + " master barang tersimpan.");
        try { localStorage.setItem(DONE_KEY, "1"); } catch (e) {}
        setTimeout(hidePopup, 750);
    }

    function hidePopup() {
        clearInterval(pulseTimer);
        clearTimeout(showHideBtnTimer);
        trackingSync = false;
        window.__hmrInitialDownloadActive = false;
        const m = document.getElementById("modal-unduh-awal-data");
        if (!m) return;
        m.classList.add("opacity-0");
        setTimeout(function () { m.classList.add("hidden"); m.classList.remove("flex"); }, 280);
    }

    async function ambilTotalBaris(tabel) {
        if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") return 0;
        const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
        const tm = ac ? setTimeout(function () { ac.abort(); }, 4000) : null;
        try {
            const res = await origFetch(SUPABASE_URL + "/rest/v1/" + tabel + "?select=id&limit=1", {
                method: "HEAD",
                signal: ac ? ac.signal : undefined,
                headers: {
                    apikey: SUPABASE_KEY,
                    Authorization: "Bearer " + SUPABASE_KEY,
                    Prefer: "count=exact",
                    "x-sacha-token": typeof tokenPerangkat !== "undefined" ? tokenPerangkat : ""
                }
            });
            const cr = res.headers.get("content-range") || "";
            const tot = parseInt(cr.split("/")[1], 10);
            return isNaN(tot) ? 0 : tot;
        } catch (e) {
            return 0;
        } finally {
            if (tm) clearTimeout(tm);
        }
    }

    const origFetch = window.fetch.bind(window);
    window.fetch = async function (input, init) {
        const res = await origFetch(input, init);
        if (!trackingSync) return res;
        const url = typeof input === "string" ? input : (input && input.url ? input.url : "");
        if (url.indexOf("supabase.co/rest/v1/") === -1 || ((init && init.method) || "GET").toUpperCase() !== "GET") return res;

        try {
            if (url.indexOf("/rest/v1/master") !== -1) {
                const arr = await res.clone().json().catch(function () { return []; });
                if (Array.isArray(arr)) gotMaster += arr.length;
                const frac = estMaster > 0 ? Math.min(1, gotMaster / estMaster) : (1 - Math.exp(-gotMaster / 1500));
                setProgress(12 + frac * 18, "Mengunduh Master Barang...", gotMaster.toLocaleString("id-ID") + (estMaster > 0 ? " / " + estMaster.toLocaleString("id-ID") : "") + " data barang");
            } else if (url.indexOf("/rest/v1/orders") !== -1) {
                const arr = await res.clone().json().catch(function () { return []; });
                if (Array.isArray(arr)) gotOrders += arr.length;
                const frac = estOrders > 0 ? Math.min(1, gotOrders / estOrders) : (1 - Math.exp(-gotOrders / 4500));
                setProgress(32 + frac * 54, "Mengunduh Data Pesanan...", gotOrders.toLocaleString("id-ID") + (estOrders > 0 ? " / " + estOrders.toLocaleString("id-ID") : "") + " baris pesanan");
            } else if (url.indexOf("/rest/v1/pembukuan") !== -1) {
                setProgress(90, "Mengunduh Data Pembukuan...", "Menyimpan jadwal & status sarimbit...");
            } else if (url.indexOf("/rest/v1/setoran_pusat") !== -1) {
                setProgress(95, "Mengunduh Setoran Pusat...", "Menyusun tampilan aplikasi...");
            }
        } catch (e) {}
        return res;
    };

    function pasangPembungkusDatabaseAPI() {
        if (!window.DatabaseAPI || typeof window.DatabaseAPI.getAllData !== "function" || window.DatabaseAPI.getAllData.__wrappedInitialPop) return;
        const origGetAll = window.DatabaseAPI.getAllData.bind(window.DatabaseAPI);

        const wrappedGetAll = async function (onSuccess, onFailure) {
            let butuhPop = false;
            try {
                if (typeof dbLokal !== "undefined") {
                    if (!dbLokal.isOpen()) await dbLokal.open();
                    const cOrd = await dbLokal.orders.count();
                    const cMst = await dbLokal.master.count();
                    butuhPop = (cOrd === 0 && cMst === 0) || (cOrd === 0 && localStorage.getItem(DONE_KEY) !== "1");
                }
            } catch (e) {}

            if (!butuhPop) {
                try { localStorage.setItem(DONE_KEY, "1"); } catch (e) {}
                return await origGetAll(onSuccess, onFailure);
            }

            gotMaster = 0; gotOrders = 0; estMaster = 0; estOrders = 0;
            trackingSync = true;
            showPopup("Menghubungkan ke server cloud...");

            if (!navigator.onLine) {
                trackingSync = false;
                showOfflineState();
                return await origGetAll(onSuccess, onFailure);
            }

            ambilTotalBaris("master").then(function (n) { estMaster = n; });
            ambilTotalBaris("orders").then(function (n) { estOrders = n; });

            try {
                await origGetAll(onSuccess, onFailure);
                let finalOrd = gotOrders, finalMst = gotMaster;
                try {
                    if (typeof dbLokal !== "undefined") {
                        finalOrd = await dbLokal.orders.count();
                        finalMst = await dbLokal.master.count();
                    }
                } catch (e) {}

                if (finalOrd === 0 && finalMst === 0 && !navigator.onLine) {
                    showOfflineState();
                } else {
                    finishPopup(finalOrd, finalMst);
                }
            } catch (err) {
                if (!navigator.onLine) showOfflineState();
                else hidePopup();
            }
        };
        wrappedGetAll.__wrappedInitialPop = true;
        window.DatabaseAPI.getAllData = wrappedGetAll;
    }

    // Fungsi opsional untuk uji tampilan di Console: ujiPopupUnduhAwal()
    window.ujiPopupUnduhAwal = function () {
        trackingSync = true;
        showPopup("Simulasi mengunduh data awal...");
        let p = 10;
        const t = setInterval(function () {
            p += 15;
            if (p < 40) setProgress(p, "Mengunduh Master Barang...", (p * 30) + " data barang");
            else if (p < 90) setProgress(p, "Mengunduh Data Pesanan...", (p * 95) + " baris pesanan");
            else { clearInterval(t); finishPopup(8540, 1120); }
        }, 450);
    };

    pasangPembungkusDatabaseAPI();
    document.addEventListener("DOMContentLoaded", function () {
        ensurePopupDom();
        pasangPembungkusDatabaseAPI();
    });
})();
