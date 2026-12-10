(function () {
    if (window.__hmrInitialSyncPopupLoaded) return;
    window.__hmrInitialSyncPopupLoaded = true;

    const DONE_KEY = "sarimbit_initial_sync_done";
    let sudahCekBoot = false;
    let trackingSync = false;
    let currentPct = 0;
    let estMaster = 0, estOrders = 0, estBuku = 0;
    let gotMaster = 0, gotOrders = 0, gotBuku = 0;
    let adaErrorUnduh = false, pesanErrorUnduh = "";
    let punyaDataLokal = false;
    let pulseTimer = null;

    window.__resetCekBootPopupSync = function () {
        sudahCekBoot = false;
    };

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
            '<div class="w-full max-w-sm rounded-[2rem] bg-white/95 backdrop-blur-2xl border border-white shadow-[0_24px_60px_rgba(15,23,42,0.3)] p-6 text-center space-y-4">' +
                '<div class="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-[0_8px_22px_rgba(79,70,229,0.4)]" id="sync-pop-icon">' +
                    '<i class="fa-solid fa-cloud-arrow-down text-xl animate-bounce"></i>' +
                "</div>" +
                '<div>' +
                    '<h3 class="font-black text-base text-slate-800 tracking-tight" id="sync-pop-title">Mengunduh Data Terbaru</h3>' +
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
                    'Menyelaraskan data terbaru dari server agar tampilan Anda selalu akurat dan siap dipakai secara <b>offline</b>.' +
                "</div>" +
                '<div id="sync-pop-actions" class="hidden pt-1 flex gap-2">' +
                    '<button type="button" id="sync-pop-retry" class="flex-1 h-10 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-black uppercase tracking-wider shadow-md active:scale-95">Coba Lagi</button>' +
                    '<button type="button" id="sync-pop-close" class="hidden flex-1 h-10 rounded-full bg-slate-100 text-slate-600 text-xs font-bold active:scale-95">Lanjut Offline</button>' +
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
        ensurePopupDom();
        window.__hmrInitialDownloadActive = true;
        currentPct = 0;
        const m = document.getElementById("modal-unduh-awal-data");
        const act = document.getElementById("sync-pop-actions");
        const ic = document.getElementById("sync-pop-icon");
        const ttl = document.getElementById("sync-pop-title");
        const bar = document.getElementById("sync-pop-bar");
        if (act) act.classList.add("hidden");
        if (ttl) ttl.textContent = judul || "Mengunduh Data Terbaru";
        if (bar) bar.className = "h-full rounded-full hmr-sync-bar transition-all duration-300 ease-out";
        if (ic) {
            ic.className = "mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-[0_8px_22px_rgba(79,70,229,0.4)]";
            ic.innerHTML = '<i class="fa-solid fa-cloud-arrow-down text-xl animate-bounce"></i>';
        }
        setProgress(5, stage || "Menghubungkan ke server cloud...", subInfo || "Memeriksa data terbaru...");
        if (m) {
            m.classList.remove("hidden");
            m.classList.add("flex");
            requestAnimationFrame(function () { m.classList.remove("opacity-0"); });
        }
        clearInterval(pulseTimer);
        pulseTimer = setInterval(function () {
            if (!trackingSync) return;
            if (currentPct < 93) setProgress(currentPct + 1);
        }, 1200);
    }

    function showFailState(alasan) {
        ensurePopupDom();
        clearInterval(pulseTimer);
        trackingSync = false;
        const ic = document.getElementById("sync-pop-icon");
        const ttl = document.getElementById("sync-pop-title");
        const act = document.getElementById("sync-pop-actions");
        const bClose = document.getElementById("sync-pop-close");
        const bar = document.getElementById("sync-pop-bar");
        if (ttl) ttl.textContent = "Gagal Mengunduh Data";
        if (bar) bar.className = "h-full rounded-full bg-gradient-to-r from-rose-500 to-red-600 transition-all duration-300";
        if (ic) {
            ic.className = "mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center shadow-lg";
            ic.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-xl"></i>';
        }
        setProgress(currentPct, "Proses unduhan dari server cloud gagal.", alasan || "Periksa koneksi internet lalu tekan Coba Lagi.");
        if (act) act.classList.remove("hidden");
        if (bClose) bClose.classList.toggle("hidden", !punyaDataLokal);
        if (typeof showToast === "function") showToast("❌ Gagal mengunduh data: " + (alasan || "koneksi terputus"));
    }

    function finishPopup(ringkasan) {
        clearInterval(pulseTimer);
        trackingSync = false;
        const ic = document.getElementById("sync-pop-icon");
        const ttl = document.getElementById("sync-pop-title");
        const act = document.getElementById("sync-pop-actions");
        const bar = document.getElementById("sync-pop-bar");
        if (act) act.classList.add("hidden");
        if (ttl) ttl.textContent = "Data Berhasil Diunduh!";
        if (bar) bar.className = "h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300";
        if (ic) {
            ic.className = "mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-[0_8px_22px_rgba(16,185,129,0.4)]";
            ic.innerHTML = '<i class="fa-solid fa-check text-2xl"></i>';
        }
        setProgress(100, "Seluruh data terbaru sudah tersimpan di perangkat.", ringkasan);
        try { localStorage.setItem(DONE_KEY, "1"); } catch (e) {}
        if (typeof showToast === "function") showToast("✅ Unduhan data terbaru selesai!");
        setTimeout(hidePopup, 900);
    }

    function hidePopup() {
        clearInterval(pulseTimer);
        trackingSync = false;
        window.__hmrInitialDownloadActive = false;
        const m = document.getElementById("modal-unduh-awal-data");
        if (!m) return;
        m.classList.add("opacity-0");
        setTimeout(function () { m.classList.add("hidden"); m.classList.remove("flex"); }, 280);
    }

    const origFetch = window.fetch.bind(window);

    async function ambilJumlahBaru(tabel, lastSync) {
        if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") return 0;
        const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
        const tm = ac ? setTimeout(function () { ac.abort(); }, 4500) : null;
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
        const isSupaGet = url.indexOf("supabase.co/rest/v1/") !== -1 && method === "GET";

        let res;
        try {
            res = await origFetch(input, init);
        } catch (errNet) {
            if (trackingSync && isSupaGet) {
                adaErrorUnduh = true;
                pesanErrorUnduh = errNet.message || "Jaringan terputus saat mengunduh";
            }
            throw errNet;
        }

        if (!trackingSync || !isSupaGet) return res;

        if (!res.ok) {
            adaErrorUnduh = true;
            pesanErrorUnduh = "Server menolak permintaan (HTTP " + res.status + ")";
            return res;
        }

        try {
            if (url.indexOf("/rest/v1/master") !== -1) {
                const arr = await res.clone().json().catch(function () { return []; });
                if (Array.isArray(arr)) gotMaster += arr.length;
                const frac = estMaster > 0 ? Math.min(1, gotMaster / estMaster) : 1;
                setProgress(12 + frac * 22, "Mengunduh Master Barang...", "Master: " + gotMaster.toLocaleString("id-ID") + (estMaster > 0 ? " / " + estMaster.toLocaleString("id-ID") : "") + " item");
            } else if (url.indexOf("/rest/v1/orders") !== -1) {
                const arr = await res.clone().json().catch(function () { return []; });
                if (Array.isArray(arr)) gotOrders += arr.length;
                const frac = estOrders > 0 ? Math.min(1, gotOrders / estOrders) : 1;
                setProgress(35 + frac * 48, "Mengunduh Data Pesanan...", "Pesanan: " + gotOrders.toLocaleString("id-ID") + (estOrders > 0 ? " / " + estOrders.toLocaleString("id-ID") : "") + " baris");
            } else if (url.indexOf("/rest/v1/pembukuan") !== -1) {
                const arr = await res.clone().json().catch(function () { return []; });
                if (Array.isArray(arr)) gotBuku += arr.length;
                setProgress(88, "Mengunduh Data Pembukuan...", "Pembukuan: " + gotBuku.toLocaleString("id-ID") + (estBuku > 0 ? " / " + estBuku.toLocaleString("id-ID") : "") + " sarimbit");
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
                    isAwalKosong = (cOrd === 0 && cMst === 0) || (cOrd === 0 && localStorage.getItem(DONE_KEY) !== "1");

                    if (isAwalKosong) {
                        butuhPop = true;
                    } else if (!sudahCekBoot && navigator.onLine) {
                        const lastO = (await dbLokal.metadata.get("last_sync_order"))?.value || "1970-01-01T00:00:00Z";
                        const lastM = (await dbLokal.metadata.get("last_sync_master"))?.value || "1970-01-01T00:00:00Z";
                        const lastP = (await dbLokal.metadata.get("last_sync_pembukuan"))?.value || "1970-01-01T00:00:00Z";
                        const [nM, nO, nP] = await Promise.all([
                            ambilJumlahBaru("master", lastM),
                            ambilJumlahBaru("orders", lastO),
                            ambilJumlahBaru("pembukuan", lastP)
                        ]);
                        estMaster = nM; estOrders = nO; estBuku = nP;
                        if (estMaster + estOrders + estBuku > 0) {
                            butuhPop = true;
                        }
                    }
                }
            } catch (e) {}

            sudahCekBoot = true;

            if (!butuhPop) {
                return await origGetAll(onSuccess, onFailure);
            }

            if (isAwalKosong && navigator.onLine) {
                ambilJumlahBaru("master", "").then(function (n) { estMaster = n; });
                ambilJumlahBaru("orders", "").then(function (n) { estOrders = n; });
                ambilJumlahBaru("pembukuan", "").then(function (n) { estBuku = n; });
            }

            const totalEstimasi = estMaster + estOrders + estBuku;
            trackingSync = true;
            window.__lastCloudSyncOk = false;
            showPopup(
                isAwalKosong ? "Mengunduh Data Aplikasi" : "Mengunduh Data Terbaru",
                isAwalKosong ? "Menghubungkan ke server cloud..." : ("Ditemukan " + totalEstimasi.toLocaleString("id-ID") + " pembaruan data di server..."),
                isAwalKosong ? "Menyiapkan seluruh data untuk pertama kali..." : ("Master: " + estMaster + " • Pesanan: " + estOrders + " • Pembukuan: " + estBuku)
            );

            if (!navigator.onLine) {
                showFailState("Perangkat sedang offline. Sambungkan internet lalu tekan Coba Lagi.");
                return await origGetAll(onSuccess, onFailure);
            }

            try {
                await origGetAll(onSuccess, onFailure);
                if (adaErrorUnduh || !navigator.onLine) {
                    window.__lastCloudSyncOk = false;
                    showFailState(pesanErrorUnduh || "Koneksi terputus saat mengunduh data.");
                    return;
                }
                window.__lastCloudSyncOk = true;
                const teksRingkas = isAwalKosong
                    ? (gotOrders.toLocaleString("id-ID") + " pesanan & " + gotMaster.toLocaleString("id-ID") + " master barang tersimpan.")
                    : ("Diunduh: " + gotOrders.toLocaleString("id-ID") + " pesanan, " + gotMaster.toLocaleString("id-ID") + " master, " + gotBuku.toLocaleString("id-ID") + " pembukuan.");
                finishPopup(teksRingkas);
            } catch (err) {
                window.__lastCloudSyncOk = false;
                showFailState((err && err.message) ? err.message : "Gagal mengunduh data dari server.");
            }
        };
        wrappedGetAll.__wrappedInitialPop = true;
        window.DatabaseAPI.getAllData = wrappedGetAll;
    }

    pasangPembungkusDatabaseAPI();
    document.addEventListener("DOMContentLoaded", function () {
        ensurePopupDom();
        pasangPembungkusDatabaseAPI();
    });
})();
