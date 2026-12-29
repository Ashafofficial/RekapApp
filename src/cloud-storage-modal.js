(function () {
    if (window.__hmrCloudModalLoaded) return;
    window.__hmrCloudModalLoaded = true;

    const MAX_SUPA_BYTES = 500 * 1024 * 1024;       // 500 MB Free Supabase
    const MAX_AW_BYTES = 2 * 1024 * 1024 * 1024;    // 2 GB Free Appwrite
    const AW_TABLES = new Set(["master", "pembukuan", "setoran_pusat", "logs"]);

    const TABLE_META = {
        orders: { label: "Data Pesanan (Orderan)", icon: "fa-cart-shopping", color: "#3b82f6", grad: "from-blue-500 to-indigo-500", bg: "bg-blue-50 text-blue-600", cloud: "supa" },
        master: { label: "Master Barang", icon: "fa-box-open", color: "#10b981", grad: "from-emerald-500 to-teal-500", bg: "bg-emerald-50 text-emerald-600", cloud: "aw" },
        logs: { label: "Log Aktivitas Tim", icon: "fa-bell-concierge", color: "#f59e0b", grad: "from-amber-400 to-orange-500", bg: "bg-amber-50 text-amber-600", cloud: "aw" },
        pembukuan: { label: "Pembukuan PO", icon: "fa-book-open", color: "#06b6d4", grad: "from-cyan-500 to-blue-500", bg: "bg-cyan-50 text-cyan-600", cloud: "aw" },
        setoran_pusat: { label: "Setoran Pusat", icon: "fa-hand-holding-dollar", color: "#ec4899", grad: "from-pink-500 to-rose-500", bg: "bg-rose-50 text-rose-600", cloud: "aw" },
        akses_karyawan: { label: "Akses & Perangkat Tim", icon: "fa-user-shield", color: "#8b5cf6", grad: "from-violet-500 to-purple-500", bg: "bg-violet-50 text-violet-600", cloud: "supa" },
        akses_perangkat: { label: "Akses & Perangkat Tim", icon: "fa-user-shield", color: "#8b5cf6", grad: "from-violet-500 to-purple-500", bg: "bg-violet-50 text-violet-600", cloud: "supa" },
        __system__: { label: "Sistem & Engine Supabase", icon: "fa-microchip", color: "#94a3b8", grad: "from-slate-400 to-slate-500", bg: "bg-slate-100 text-slate-600", cloud: "supa" }
    };
    const FALLBACK_COLORS = [
        { color: "#06b6d4", grad: "from-cyan-400 to-sky-500", bg: "bg-cyan-50 text-cyan-600" },
        { color: "#f43f5e", grad: "from-rose-400 to-red-500", bg: "bg-rose-50 text-rose-600" },
        { color: "#14b8a6", grad: "from-teal-400 to-emerald-500", bg: "bg-teal-50 text-teal-600" },
        { color: "#a855f7", grad: "from-purple-400 to-fuchsia-500", bg: "bg-purple-50 text-purple-600" }
    ];

    function fmtSize(bytes) {
        const b = Math.max(0, Number(bytes) || 0);
        if (b >= 1024 * 1024 * 1024) return (b / (1024 * 1024 * 1024)).toFixed(2) + " GB";
        if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(2) + " MB";
        if (b >= 1024) return (b / 1024).toFixed(1) + " KB";
        return b + " B";
    }

    function esc(s) {
        return String(s || "").replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    function getMeta(tableName, idx) {
        const key = String(tableName || "").toLowerCase();
        if (TABLE_META[key]) return TABLE_META[key];
        const pal = FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
        const pretty = key.replace(/_/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
        return { label: pretty || "Tabel Lainnya", icon: "fa-database", color: pal.color, grad: pal.grad, bg: pal.bg, cloud: AW_TABLES.has(key) ? "aw" : "supa" };
    }

    function getAuthHeaders() {
        return {
            apikey: typeof SUPABASE_KEY !== "undefined" ? SUPABASE_KEY : "",
            Authorization: "Bearer " + (typeof SUPABASE_KEY !== "undefined" ? SUPABASE_KEY : ""),
            "Content-Type": "application/json"
        };
    }

    function injectStyles() {
        if (document.getElementById("style-cloud-storage-ios")) return;
        const st = document.createElement("style");
        st.id = "style-cloud-storage-ios";
        st.textContent = [
            "#modal-cloud-storage-ios .ios-sheet-card { background: rgba(255,255,255,0.82); backdrop-filter: blur(28px) saturate(190%); -webkit-backdrop-filter: blur(28px) saturate(190%); border: 1.5px solid rgba(255,255,255,0.92); box-shadow: 0 28px 70px -12px rgba(15,23,42,0.32), inset 0 1px 1px rgba(255,255,255,0.9); }",
            "body.theme-dark #modal-cloud-storage-ios .ios-sheet-card { background: rgba(15,23,42,0.88) !important; border-color: rgba(71,85,105,0.75) !important; }",
            "body.theme-dark #modal-cloud-storage-ios .ios-inner-glass { background: rgba(30,41,59,0.78) !important; border-color: rgba(51,65,85,0.8) !important; }",
            "#modal-cloud-storage-ios .ios-inner-glass { background: rgba(255,255,255,0.72); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1px solid rgba(255,255,255,0.9); }",
            "#modal-cloud-storage-ios .ios-scroll::-webkit-scrollbar { width: 4px; }",
            "#modal-cloud-storage-ios .ios-scroll::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.35); border-radius: 999px; }",
            ".cloud-widget-clickable { cursor: pointer; transition: transform 0.22s cubic-bezier(0.22,1,0.36,1), box-shadow 0.22s ease, border-color 0.22s ease; }",
            ".cloud-widget-clickable:hover { transform: translateY(-1px); box-shadow: 0 8px 20px -6px rgba(59,130,246,0.28); border-color: rgba(99,102,241,0.45) !important; }",
            ".cloud-widget-clickable:active { transform: scale(0.98); }"
        ].join("\n");
        document.head.appendChild(st);
    }

    function ensureModal() {
        injectStyles();
        let m = document.getElementById("modal-cloud-storage-ios");
        if (m) return m;

        m = document.createElement("div");
        m.id = "modal-cloud-storage-ios";
        m.className = "fixed inset-0 z-[250] hidden items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md transition-opacity duration-250 opacity-0";
        m.innerHTML =
            '<div class="ios-sheet-card w-full max-w-md max-h-[88vh] rounded-[2.2rem] flex flex-col overflow-hidden transform scale-95 transition-transform duration-250" id="cloud-ios-card">' +
                '<div class="px-5 pt-5 pb-3.5 flex items-center justify-between border-b border-white/60 shrink-0">' +
                    '<div class="flex items-center gap-3 min-w-0">' +
                        '<div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-[0_6px_16px_rgba(59,130,246,0.38)] shrink-0">' +
                            '<i class="fa-solid fa-cloud text-base"></i>' +
                        "</div>" +
                        '<div class="min-w-0">' +
                            '<h3 class="font-black text-[15px] text-slate-800 tracking-tight leading-tight">Penyimpanan Dual-Cloud</h3>' +
                            '<p class="text-[10.5px] font-bold text-slate-500 mt-0.5 truncate" id="cloud-ios-sub">Awan #1 Supabase · Awan #2 Appwrite</p>' +
                        "</div>" +
                    "</div>" +
                    '<div class="flex items-center gap-1.5 shrink-0">' +
                        '<button type="button" id="btn-refresh-cloud-ios" title="Segarkan" class="w-8 h-8 rounded-full bg-white/75 hover:bg-white text-slate-600 hover:text-indigo-600 border border-white shadow-sm flex items-center justify-center active:scale-90 transition-all"><i class="fa-solid fa-rotate-right text-xs"></i></button>' +
                        '<button type="button" id="btn-close-cloud-ios" title="Tutup" class="w-8 h-8 rounded-full bg-white/75 hover:bg-rose-50 text-slate-500 hover:text-rose-500 border border-white shadow-sm flex items-center justify-center active:scale-90 transition-all"><i class="fa-solid fa-xmark text-xs"></i></button>' +
                    "</div>" +
                "</div>" +
                '<div id="cloud-ios-body" class="p-5 overflow-y-auto ios-scroll space-y-4 flex-1"></div>' +
            "</div>";

        m.addEventListener("click", function (e) {
            if (e.target === m) tutupModalCloudStorage();
        });
        document.body.appendChild(m);
        document.getElementById("btn-close-cloud-ios").onclick = tutupModalCloudStorage;
        document.getElementById("btn-refresh-cloud-ios").onclick = function () { muatRincianCloud(true); };
        return m;
    }

    let closeCloudTimer = null;
    function tutupModalCloudStorage() {
        const m = document.getElementById("modal-cloud-storage-ios");
        const c = document.getElementById("cloud-ios-card");
        if (!m) return;
        m.classList.add("opacity-0");
        if (c) c.classList.add("scale-95");
        if (closeCloudTimer) clearTimeout(closeCloudTimer);
        closeCloudTimer = setTimeout(function () {
            closeCloudTimer = null;
            m.classList.add("hidden");
            m.classList.remove("flex");
        }, 230);
    }

    function bukaModalCloudStorage() {
        if (closeCloudTimer) { clearTimeout(closeCloudTimer); closeCloudTimer = null; }
        const sb = document.getElementById("main-sidebar");
        if (sb && window.innerWidth < 768 && !sb.classList.contains("-translate-x-full") && typeof window.toggleSidebar === "function") {
            try { window.toggleSidebar(); } catch (e) {}
        }
        const m = ensureModal();
        const c = document.getElementById("cloud-ios-card");
        m.classList.remove("hidden");
        m.classList.add("flex");
        requestAnimationFrame(function () {
            m.classList.remove("opacity-0");
            if (c) c.classList.remove("scale-95");
        });
        muatRincianCloud(false);
    }

    function sinkronWidgetSidebar(totalBytes) {
        const sizeMB = (totalBytes / (1024 * 1024)).toFixed(2);
        const pct = Math.min(100, (totalBytes / MAX_SUPA_BYTES) * 100);
        const bar = document.getElementById("db-usage-bar");
        const txt = document.getElementById("db-usage-text");
        const pctEl = document.getElementById("db-usage-percent");
        if (bar) bar.style.width = pct.toFixed(2) + "%";
        if (pctEl) pctEl.textContent = pct.toFixed(1) + "%";
        if (txt) txt.textContent = sizeMB + " MB (Supabase)";
    }

    async function ambilStatAppwrite() {
        const awNames = ["master", "pembukuan", "setoran_pusat", "logs"];
        const res = [];
        for (let i = 0; i < awNames.length; i++) {
            const n = awNames[i];
            let estBytes = 0;
            let rowCount = 0;
            if (typeof dbLokal !== "undefined" && dbLokal[n]) {
                try {
                    const rows = await dbLokal[n].toArray();
                    rowCount = rows.length;
                    for (let j = 0; j < rows.length; j++) estBytes += JSON.stringify(rows[j]).length;
                } catch (e) {}
            }
            const awAktifModal = typeof AW_ENABLED !== "undefined" && AW_ENABLED === true;
            if (awAktifModal && navigator.onLine && !(window.__awBlockedUntil && Date.now() < window.__awBlockedUntil)) {
                try {
                    const q = encodeURIComponent(JSON.stringify({ method: "limit", values: [1] }));
                    const r = await fetch("https://sgp.cloud.appwrite.io/v1/tablesdb/sarimbit_db/tables/" + n + "/rows?queries[]=" + q, {
                        headers: { "X-Appwrite-Project": "6b212acb000de2a6508f" }
                    });
                    if (r.status === 402) window.__awBlockedUntil = Date.now() + 1800000;
                    if (r.ok) {
                        const j = await r.json();
                        if (typeof j.total === "number") {
                            const avgRow = rowCount > 0 ? Math.max(180, Math.round(estBytes / rowCount)) : 320;
                            rowCount = j.total;
                            estBytes = Math.max(estBytes, rowCount * avgRow);
                        }
                    }
                } catch (e) {}
            }
            res.push({ table_name: n, total_bytes: estBytes, data_bytes: estBytes, index_bytes: 0, row_count: rowCount, cloud: "aw" });
        }
        return res;
    }

    async function muatRincianCloud(isManualRefresh) {
        const body = document.getElementById("cloud-ios-body");
        const btnRef = document.getElementById("btn-refresh-cloud-ios");
        if (btnRef) btnRef.querySelector("i").classList.add("fa-spin");
        if (body) {
            body.innerHTML =
                '<div class="py-12 text-center space-y-3">' +
                    '<div class="w-11 h-11 mx-auto rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-inner"><i class="fa-solid fa-circle-notch fa-spin text-lg"></i></div>' +
                    '<div class="text-xs font-extrabold text-slate-600">Menghitung memori Awan #1 & Awan #2...</div>' +
                "</div>";
        }

        let supaServer = null;
        if (typeof SUPABASE_URL !== "undefined" && navigator.onLine) {
            try {
                const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/get_db_size_breakdown", {
                    method: "POST",
                    headers: getAuthHeaders()
                });
                if (res.ok) {
                    const json = await res.json();
                    if (json && typeof json.total_bytes !== "undefined") supaServer = json;
                }
            } catch (e) {}
        }

        const supaTables = [];
        let systemBytes = 0;
        let accurateSupa = false;

        const awAktifCloud = typeof AW_ENABLED !== "undefined" && AW_ENABLED === true;
        if (supaServer && Array.isArray(supaServer.tables)) {
            accurateSupa = true;
            systemBytes = Number(supaServer.system_bytes) || 0;
            supaServer.tables.forEach(function (t) {
                const key = String(t.table_name || "").toLowerCase();
                if (!awAktifCloud || !AW_TABLES.has(key)) {
                    supaTables.push({
                        table_name: key,
                        total_bytes: Number(t.total_bytes) || 0,
                        data_bytes: Number(t.data_bytes) || 0,
                        index_bytes: Number(t.index_bytes) || 0,
                        row_count: Number(t.row_count) || 0,
                        cloud: "supa"
                    });
                }
            });
        } else if (typeof dbLokal !== "undefined" && dbLokal.orders) {
            try {
                const rows = await dbLokal.orders.toArray();
                let est = 0;
                for (let j = 0; j < rows.length; j++) est += JSON.stringify(rows[j]).length;
                supaTables.push({ table_name: "orders", total_bytes: est, data_bytes: est, index_bytes: 0, row_count: rows.length, cloud: "supa" });
            } catch (e) {}
        }

        const awTables = awAktifCloud ? await ambilStatAppwrite() : [];
        if (btnRef) btnRef.querySelector("i").classList.remove("fa-spin");

        const supaDataBytes = supaTables.reduce(function (s, t) { return s + t.total_bytes; }, 0);
        const supaTotalBytes = supaDataBytes + systemBytes;
        const awTotalBytes = awTables.reduce(function (s, t) { return s + t.total_bytes; }, 0);

        renderIsiModal({
            accurateSupa: accurateSupa,
            supaTotalBytes: supaTotalBytes,
            systemBytes: systemBytes,
            awTotalBytes: awTotalBytes,
            supaTables: supaTables,
            awTables: awTables
        });

        if (supaTotalBytes > 0) sinkronWidgetSidebar(supaTotalBytes);
        if (isManualRefresh && typeof showToast === "function") showToast("Kapasitas Dual-Cloud diperbarui");
    }

    function renderIsiModal(st) {
        const body = document.getElementById("cloud-ios-body");
        const sub = document.getElementById("cloud-ios-sub");
        if (!body) return;

        if (sub) {
            const jam = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
            sub.textContent = "Dual-Cloud Aktif · Diperbarui " + jam;
        }

        const pctSupa = Math.min(100, (st.supaTotalBytes / MAX_SUPA_BYTES) * 100);
        const sisaSupa = Math.max(0, MAX_SUPA_BYTES - st.supaTotalBytes);
        const pctAw = Math.min(100, (st.awTotalBytes / MAX_AW_BYTES) * 100);
        const sisaAw = Math.max(0, MAX_AW_BYTES - st.awTotalBytes);

        const badgeSupa = pctSupa >= 85
            ? "bg-rose-500/15 text-rose-600 border-rose-300/60"
            : (pctSupa >= 65 ? "bg-amber-500/15 text-amber-600 border-amber-300/60" : "bg-blue-500/15 text-blue-600 border-blue-300/60");

        const allItems = [];
        st.supaTables.forEach(function (t, i) {
            const m = getMeta(t.table_name, i);
            allItems.push(Object.assign({}, m, t, { key: t.table_name, isSystem: false, cloud: "supa" }));
        });
        if (st.systemBytes > 0) {
            const ms = TABLE_META.__system__;
            allItems.push({
                key: "__system__", label: ms.label, icon: ms.icon, color: ms.color, grad: ms.grad, bg: ms.bg,
                total_bytes: st.systemBytes, data_bytes: st.systemBytes, index_bytes: 0, row_count: null, isSystem: true, cloud: "supa"
            });
        }
        st.awTables.forEach(function (t, i) {
            const m = getMeta(t.table_name, i + 2);
            allItems.push(Object.assign({}, m, t, { key: t.table_name, isSystem: false, cloud: "aw" }));
        });

        allItems.sort(function (a, b) { return b.total_bytes - a.total_bytes; });
        const grandSum = allItems.reduce(function (s, x) { return s + x.total_bytes; }, 0) || 1;
        const topData = allItems.find(function (x) { return !x.isSystem; });

        let listHtml = "";
        allItems.forEach(function (it) {
            const isAw = it.cloud === "aw";
            const maxRef = isAw ? MAX_AW_BYTES : MAX_SUPA_BYTES;
            const pctQuotaItem = (it.total_bytes / maxRef) * 100;
            const pctShare = (it.total_bytes / grandSum) * 100;
            const isTop = topData && it.key === topData.key && !it.isSystem;

            const cloudPill = isAw
                ? '<span class="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 border border-emerald-300/60 text-[8px] font-black">Awan #2 · Appwrite</span>'
                : '<span class="px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-700 border border-blue-300/60 text-[8px] font-black">Awan #1 · Supabase</span>';

            const subInfo = it.isSystem
                ? "Auth, katalog Postgres & metadata internal Supabase"
                : (it.row_count.toLocaleString("id-ID") + " baris" + (!isAw && st.accurateSupa ? " · Data " + fmtSize(it.data_bytes) + " · Index " + fmtSize(it.index_bytes) : " · Tersinkron di Appwrite"));

            listHtml +=
                '<div class="ios-inner-glass rounded-2xl p-3.5 shadow-sm transition-all">' +
                    '<div class="flex items-center justify-between gap-2.5">' +
                        '<div class="flex items-center gap-2.5 min-w-0">' +
                            '<div class="w-9 h-9 rounded-xl ' + it.bg + ' flex items-center justify-center shrink-0 border border-white/80 shadow-inner">' +
                                '<i class="fa-solid ' + it.icon + ' text-xs"></i>' +
                            "</div>" +
                            '<div class="min-w-0">' +
                                '<div class="flex items-center gap-1.5 flex-wrap">' +
                                    '<span class="font-black text-xs text-slate-800 truncate">' + esc(it.label) + "</span>" +
                                    cloudPill +
                                    (isTop ? '<span class="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[8px] font-black uppercase">Terbesar</span>' : "") +
                                "</div>" +
                                '<div class="text-[10px] font-semibold text-slate-500 truncate mt-0.5">' + esc(subInfo) + "</div>" +
                            "</div>" +
                        "</div>" +
                        '<div class="text-right shrink-0">' +
                            '<div class="font-black text-xs text-slate-800 tabular-nums">' + fmtSize(it.total_bytes) + "</div>" +
                            '<div class="text-[10px] font-extrabold tabular-nums" style="color:' + it.color + '">' + pctQuotaItem.toFixed(2) + '% <span class="text-slate-400 font-bold">kuota</span></div>' +
                        "</div>" +
                    "</div>" +
                    '<div class="mt-2.5 w-full h-1.5 rounded-full bg-slate-200/75 overflow-hidden">' +
                        '<div class="h-full rounded-full bg-gradient-to-r ' + it.grad + ' transition-all duration-700" style="width:' + Math.max(2, pctShare).toFixed(1) + '%"></div>' +
                    "</div>" +
                "</div>";
        });

        body.innerHTML =
            '<div class="grid grid-cols-1 gap-3">' +
                '<div class="ios-inner-glass rounded-3xl p-4 shadow-sm space-y-2.5 border-l-4 border-l-blue-500">' +
                    '<div class="flex items-center justify-between gap-2">' +
                        '<div>' +
                            '<div class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-blue-500"></span><span class="text-[10px] font-black uppercase tracking-wider text-blue-600">Awan #1 · Supabase (Khusus Order)</span></div>' +
                            '<div class="flex items-baseline gap-1.5 mt-1">' +
                                '<span class="text-xl font-black text-slate-800 tabular-nums">' + fmtSize(st.supaTotalBytes) + "</span>" +
                                '<span class="text-xs font-bold text-slate-400">/ 500 MB</span>' +
                            "</div>" +
                        "</div>" +
                        '<span class="px-2.5 py-1 rounded-full border text-xs font-black tabular-nums ' + badgeSupa + '">' + pctSupa.toFixed(1) + "%</span>" +
                    "</div>" +
                    '<div class="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">' +
                        '<div class="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-700" style="width:' + Math.max(2, pctSupa).toFixed(1) + '%"></div>' +
                    "</div>" +
                    '<div class="flex justify-between text-[10px] font-bold text-slate-500">' +
                        '<span>Sisa Kuota: <b class="text-emerald-600">' + fmtSize(sisaSupa) + '</b></span>' +
                        '<span>Tabel: Orders & Akses</span>' +
                    "</div>" +
                "</div>" +

                '<div class="ios-inner-glass rounded-3xl p-4 shadow-sm space-y-2.5 border-l-4 border-l-emerald-500">' +
                    '<div class="flex items-center justify-between gap-2">' +
                        '<div>' +
                            '<div class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-emerald-500"></span><span class="text-[10px] font-black uppercase tracking-wider text-emerald-600">Awan #2 · Appwrite (Non-Order)</span></div>' +
                            '<div class="flex items-baseline gap-1.5 mt-1">' +
                                '<span class="text-xl font-black text-slate-800 tabular-nums">' + fmtSize(st.awTotalBytes) + "</span>" +
                                '<span class="text-xs font-bold text-slate-400">/ 2.00 GB</span>' +
                            "</div>" +
                        "</div>" +
                        '<span class="px-2.5 py-1 rounded-full border bg-emerald-500/15 text-emerald-700 border-emerald-300/60 text-xs font-black tabular-nums">' + pctAw.toFixed(2) + "%</span>" +
                    "</div>" +
                    '<div class="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">' +
                        '<div class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-700" style="width:' + Math.max(2, pctAw).toFixed(1) + '%"></div>' +
                    "</div>" +
                    '<div class="flex justify-between text-[10px] font-bold text-slate-500">' +
                        '<span>Sisa Kuota: <b class="text-emerald-600">' + fmtSize(sisaAw) + '</b></span>' +
                        '<span>Master, Pembukuan, Setoran, Logs</span>' +
                    "</div>" +
                "</div>" +
            "</div>" +
            '<div class="space-y-2">' +
                '<div class="flex items-center justify-between px-1">' +
                    '<span class="text-[10px] font-black uppercase tracking-widest text-slate-500">Rincian Terbesar → Terkecil</span>' +
                    '<span class="text-[9.5px] font-bold text-slate-400">% dari Kuota Server</span>' +
                "</div>" +
                listHtml +
            "</div>";
    }

    function pasangKlikWidgetSidebar() {
        const bar = document.getElementById("db-usage-bar");
        if (!bar) return;
        const card = bar.closest(".rounded-2xl") || bar.parentElement.parentElement;
        if (!card || card.__cloudModalBound) return;
        card.__cloudModalBound = true;
        card.classList.add("cloud-widget-clickable");
        card.title = "Klik untuk lihat rincian Dual-Cloud";
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");

        const pctEl = document.getElementById("db-usage-percent");
        if (pctEl && !document.getElementById("cloud-widget-chevron")) {
            const chev = document.createElement("i");
            chev.id = "cloud-widget-chevron";
            chev.className = "fa-solid fa-chevron-right text-[8px] text-blue-400 ml-1";
            pctEl.parentElement.appendChild(chev);
        }

        card.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
            bukaModalCloudStorage();
        });
        card.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                bukaModalCloudStorage();
            }
        });
    }

    window.bukaModalCloudStorage = bukaModalCloudStorage;
    window.tutupModalCloudStorage = tutupModalCloudStorage;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", pasangKlikWidgetSidebar);
    } else {
        pasangKlikWidgetSidebar();
    }
})();
