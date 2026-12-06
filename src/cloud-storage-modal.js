(function () {
    if (window.__hmrCloudModalLoaded) return;
    window.__hmrCloudModalLoaded = true;

    const MAX_BYTES = 500 * 1024 * 1024;
    const TABLE_META = {
        orders: { label: "Data Pesanan (Orderan)", icon: "fa-cart-shopping", color: "#3b82f6", grad: "from-blue-500 to-indigo-500", bg: "bg-blue-50 text-blue-600" },
        master: { label: "Master Barang", icon: "fa-box-open", color: "#6366f1", grad: "from-indigo-500 to-violet-500", bg: "bg-indigo-50 text-indigo-600" },
        logs: { label: "Log Aktivitas Tim", icon: "fa-bell-concierge", color: "#f59e0b", grad: "from-amber-400 to-orange-500", bg: "bg-amber-50 text-amber-600" },
        pembukuan: { label: "Pembukuan PO", icon: "fa-book-open", color: "#10b981", grad: "from-emerald-400 to-teal-500", bg: "bg-emerald-50 text-emerald-600" },
        setoran_pusat: { label: "Setoran Pusat", icon: "fa-hand-holding-dollar", color: "#ec4899", grad: "from-pink-500 to-rose-500", bg: "bg-rose-50 text-rose-600" },
        akses_karyawan: { label: "Akses & Perangkat Tim", icon: "fa-user-shield", color: "#8b5cf6", grad: "from-violet-500 to-purple-500", bg: "bg-violet-50 text-violet-600" },
        akses_perangkat: { label: "Akses & Perangkat Tim", icon: "fa-user-shield", color: "#8b5cf6", grad: "from-violet-500 to-purple-500", bg: "bg-violet-50 text-violet-600" },
        __system__: { label: "Sistem & Engine Supabase", icon: "fa-microchip", color: "#94a3b8", grad: "from-slate-400 to-slate-500", bg: "bg-slate-100 text-slate-600" }
    };
    const FALLBACK_COLORS = [
        { color: "#06b6d4", grad: "from-cyan-400 to-sky-500", bg: "bg-cyan-50 text-cyan-600" },
        { color: "#f43f5e", grad: "from-rose-400 to-red-500", bg: "bg-rose-50 text-rose-600" },
        { color: "#14b8a6", grad: "from-teal-400 to-emerald-500", bg: "bg-teal-50 text-teal-600" },
        { color: "#a855f7", grad: "from-purple-400 to-fuchsia-500", bg: "bg-purple-50 text-purple-600" }
    ];

    function fmtSize(bytes) {
        const b = Math.max(0, Number(bytes) || 0);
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
        return { label: pretty || "Tabel Lainnya", icon: "fa-database", color: pal.color, grad: pal.grad, bg: pal.bg };
    }

    function getAuthHeaders() {
        const tok = typeof getTokenUtama === "function"
            ? getTokenUtama()
            : (localStorage.getItem("sarimbit_vip_token") || "TIDAK-ADA-SERTIFIKAT");
        return {
            apikey: typeof SUPABASE_KEY !== "undefined" ? SUPABASE_KEY : "",
            Authorization: "Bearer " + (typeof SUPABASE_KEY !== "undefined" ? SUPABASE_KEY : ""),
            "Content-Type": "application/json",
            "x-sacha-token": tok
        };
    }

    function injectStyles() {
        if (document.getElementById("style-cloud-storage-ios")) return;
        const st = document.createElement("style");
        st.id = "style-cloud-storage-ios";
        st.textContent = [
            "#modal-cloud-storage-ios .ios-sheet-card { background: rgba(255,255,255,0.78); backdrop-filter: blur(28px) saturate(190%); -webkit-backdrop-filter: blur(28px) saturate(190%); border: 1.5px solid rgba(255,255,255,0.92); box-shadow: 0 28px 70px -12px rgba(15,23,42,0.32), inset 0 1px 1px rgba(255,255,255,0.9); }",
            "body.theme-dark #modal-cloud-storage-ios .ios-sheet-card { background: rgba(15,23,42,0.84) !important; border-color: rgba(71,85,105,0.75) !important; }",
            "body.theme-dark #modal-cloud-storage-ios .ios-inner-glass { background: rgba(30,41,59,0.78) !important; border-color: rgba(51,65,85,0.8) !important; }",
            "#modal-cloud-storage-ios .ios-inner-glass { background: rgba(255,255,255,0.68); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1px solid rgba(255,255,255,0.88); }",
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
        m.className = "fixed inset-0 z-[260] hidden items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md transition-opacity duration-250 opacity-0";
        m.innerHTML =
            '<div class="ios-sheet-card w-full max-w-md max-h-[88vh] rounded-[2.2rem] flex flex-col overflow-hidden transform scale-95 transition-transform duration-250" id="cloud-ios-card">' +
                '<div class="px-5 pt-5 pb-3.5 flex items-center justify-between border-b border-white/60 shrink-0">' +
                    '<div class="flex items-center gap-3 min-w-0">' +
                        '<div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-[0_6px_16px_rgba(59,130,246,0.38)] shrink-0">' +
                            '<i class="fa-solid fa-cloud text-base"></i>' +
                        "</div>" +
                        '<div class="min-w-0">' +
                            '<h3 class="font-black text-[15px] text-slate-800 tracking-tight leading-tight">Penyimpanan Cloud</h3>' +
                            '<p class="text-[10.5px] font-bold text-slate-500 mt-0.5 truncate" id="cloud-ios-sub">Supabase · Kuota 500 MB</p>' +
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

    function tutupModalCloudStorage() {
        const m = document.getElementById("modal-cloud-storage-ios");
        const c = document.getElementById("cloud-ios-card");
        if (!m) return;
        m.classList.add("opacity-0");
        if (c) c.classList.add("scale-95");
        setTimeout(function () {
            m.classList.add("hidden");
            m.classList.remove("flex");
        }, 230);
    }

    function bukaModalCloudStorage() {
        // Tutup sidebar di HP agar modal tampil lega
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
        const pct = Math.min(100, (totalBytes / MAX_BYTES) * 100);
        const bar = document.getElementById("db-usage-bar");
        const txt = document.getElementById("db-usage-text");
        const pctEl = document.getElementById("db-usage-percent");
        if (bar) bar.style.width = pct.toFixed(2) + "%";
        if (pctEl) pctEl.textContent = pct.toFixed(1) + "%";
        if (txt) txt.textContent = sizeMB + " MB Terpakai";
    }

    async function ambilFallbackEstimasi() {
        let totalBytes = 0;
        if (typeof SUPABASE_URL !== "undefined" && navigator.onLine) {
            try {
                const r = await fetch(SUPABASE_URL + "/rest/v1/rpc/get_db_size", { method: "POST", headers: getAuthHeaders() });
                if (r.ok) totalBytes = Number(await r.json()) || 0;
            } catch (e) {}
        }
        const tables = [];
        if (typeof dbLokal !== "undefined") {
            const names = ["orders", "master", "pembukuan", "logs", "setoran_pusat"];
            for (let i = 0; i < names.length; i++) {
                const n = names[i];
                if (!dbLokal[n]) continue;
                try {
                    const rows = await dbLokal[n].toArray();
                    let est = 0;
                    for (let j = 0; j < rows.length; j++) est += JSON.stringify(rows[j]).length;
                    tables.push({ table_name: n, total_bytes: est, data_bytes: est, index_bytes: 0, row_count: rows.length });
                } catch (e) {}
            }
        }
        tables.sort(function (a, b) { return b.total_bytes - a.total_bytes; });
        const sumLocal = tables.reduce(function (s, t) { return s + t.total_bytes; }, 0);
        if (totalBytes <= 0) totalBytes = sumLocal;
        return {
            accurate: false,
            total_bytes: totalBytes,
            system_bytes: Math.max(0, totalBytes - sumLocal),
            max_bytes: MAX_BYTES,
            tables: tables
        };
    }

    async function muatRincianCloud(isManualRefresh) {
        const body = document.getElementById("cloud-ios-body");
        const btnRef = document.getElementById("btn-refresh-cloud-ios");
        if (btnRef) btnRef.querySelector("i").classList.add("fa-spin");
        if (body) {
            body.innerHTML =
                '<div class="py-12 text-center space-y-3">' +
                    '<div class="w-11 h-11 mx-auto rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-inner"><i class="fa-solid fa-circle-notch fa-spin text-lg"></i></div>' +
                    '<div class="text-xs font-extrabold text-slate-600">Menghitung rincian memori Supabase...</div>' +
                "</div>";
        }

        let data = null;
        if (typeof SUPABASE_URL !== "undefined" && navigator.onLine) {
            try {
                const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/get_db_size_breakdown", {
                    method: "POST",
                    headers: getAuthHeaders()
                });
                if (res.ok) {
                    const json = await res.json();
                    if (json && typeof json.total_bytes !== "undefined") {
                        data = Object.assign({ accurate: true }, json);
                    }
                }
            } catch (e) {}
        }

        if (!data) {
            data = await ambilFallbackEstimasi();
        }
        if (btnRef) btnRef.querySelector("i").classList.remove("fa-spin");
        renderIsiModal(data);
        if (data.total_bytes > 0) sinkronWidgetSidebar(data.total_bytes);
        if (isManualRefresh && typeof showToast === "function") showToast("Kapasitas cloud diperbarui");
    }

    function renderIsiModal(data) {
        const body = document.getElementById("cloud-ios-body");
        const sub = document.getElementById("cloud-ios-sub");
        if (!body) return;

        const maxB = Number(data.max_bytes) || MAX_BYTES;
        const totalB = Math.max(0, Number(data.total_bytes) || 0);
        const sisaB = Math.max(0, maxB - totalB);
        const pctQuota = Math.min(100, (totalB / maxB) * 100);

        const rawTables = Array.isArray(data.tables) ? data.tables.slice() : [];
        const items = rawTables.map(function (t, i) {
            const m = getMeta(t.table_name, i);
            return {
                key: t.table_name,
                label: m.label,
                icon: m.icon,
                color: m.color,
                grad: m.grad,
                bg: m.bg,
                total_bytes: Number(t.total_bytes) || 0,
                data_bytes: Number(t.data_bytes) || 0,
                index_bytes: Number(t.index_bytes) || 0,
                row_count: Number(t.row_count) || 0,
                isSystem: false
            };
        });

        const sysB = Number(data.system_bytes) || 0;
        if (sysB > 0) {
            const ms = TABLE_META.__system__;
            items.push({
                key: "__system__",
                label: ms.label,
                icon: ms.icon,
                color: ms.color,
                grad: ms.grad,
                bg: ms.bg,
                total_bytes: sysB,
                data_bytes: sysB,
                index_bytes: 0,
                row_count: null,
                isSystem: true
            });
        }

        items.sort(function (a, b) { return b.total_bytes - a.total_bytes; });
        const sumItems = items.reduce(function (s, x) { return s + x.total_bytes; }, 0) || totalB || 1;
        const topDataTable = items.find(function (x) { return !x.isSystem; }) || items[0];

        if (sub) {
            const jam = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
            sub.textContent = (data.accurate ? "Data Akurat Server · " : "Estimasi Lokal · ") + "Diperbarui " + jam;
        }

        const badgeCls = pctQuota >= 85
            ? "bg-rose-500/15 text-rose-600 border-rose-300/60"
            : (pctQuota >= 65 ? "bg-amber-500/15 text-amber-600 border-amber-300/60" : "bg-blue-500/15 text-blue-600 border-blue-300/60");

        // Segmented iOS Storage Bar (berdasarkan total terpakai)
        let segHtml = "";
        let legendHtml = "";
        items.forEach(function (it, idx) {
            const share = (it.total_bytes / sumItems) * 100;
            if (share < 0.8) return;
            segHtml += '<div style="width:' + share.toFixed(2) + '%;background:' + it.color + '" class="h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full" title="' + esc(it.label) + ": " + fmtSize(it.total_bytes) + '"></div>';
            if (idx < 6) {
                legendHtml += '<span class="inline-flex items-center gap-1 text-[9.5px] font-bold text-slate-600"><span class="w-2 h-2 rounded-full shrink-0" style="background:' + it.color + '"></span>' + esc(it.label.split(" (")[0]) + "</span>";
            }
        });

        let listHtml = "";
        items.forEach(function (it, idx) {
            const pctUsed = (it.total_bytes / sumItems) * 100;
            const pctMax = (it.total_bytes / maxB) * 100;
            const isTop = topDataTable && it.key === topDataTable.key && !it.isSystem;
            const subInfo = it.isSystem
                ? "Auth, katalog Postgres & metadata internal Supabase"
                : (it.row_count.toLocaleString("id-ID") + " baris" + (data.accurate ? " · Data " + fmtSize(it.data_bytes) + " · Index " + fmtSize(it.index_bytes) : ""));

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
                                    (isTop ? '<span class="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[8px] font-black uppercase tracking-wider shadow-sm">Terbesar</span>' : "") +
                                "</div>" +
                                '<div class="text-[10px] font-semibold text-slate-500 truncate mt-0.5">' + esc(subInfo) + "</div>" +
                            "</div>" +
                        "</div>" +
                        '<div class="text-right shrink-0">' +
                            '<div class="font-black text-xs text-slate-800 tabular-nums">' + fmtSize(it.total_bytes) + "</div>" +
                            '<div class="text-[10px] font-extrabold tabular-nums" style="color:' + it.color + '">' + pctUsed.toFixed(1) + '% <span class="text-slate-400 font-bold">(' + pctMax.toFixed(2) + '%)</span></div>' +
                        "</div>" +
                    "</div>" +
                    '<div class="mt-2.5 w-full h-1.5 rounded-full bg-slate-200/75 overflow-hidden">' +
                        '<div class="h-full rounded-full bg-gradient-to-r ' + it.grad + ' transition-all duration-700" style="width:' + Math.max(2, pctUsed).toFixed(1) + '%"></div>' +
                    "</div>" +
                "</div>";
        });

        const noticeFallback = !data.accurate
            ? '<div class="p-3 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-[10.5px] font-semibold text-amber-800 leading-relaxed flex items-start gap-2">' +
                  '<i class="fa-solid fa-circle-info text-amber-500 mt-0.5 shrink-0"></i>' +
                  '<span>Menampilkan estimasi data lokal. Jalankan fungsi SQL <b>get_db_size_breakdown</b> di Supabase SQL Editor agar angka MB & index 100% akurat langsung dari server.</span>' +
              "</div>"
            : "";

        body.innerHTML =
            '<div class="ios-inner-glass rounded-3xl p-4 shadow-sm space-y-3">' +
                '<div class="flex items-end justify-between gap-2">' +
                    '<div>' +
                        '<div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Terpakai</div>' +
                        '<div class="flex items-baseline gap-1.5 mt-0.5">' +
                            '<span class="text-2xl font-black text-slate-800 tabular-nums">' + fmtSize(totalB) + "</span>" +
                            '<span class="text-xs font-bold text-slate-400">/ 500 MB</span>' +
                        "</div>" +
                    "</div>" +
                    '<span class="px-3 py-1 rounded-full border text-xs font-black tabular-nums ' + badgeCls + '">' + pctQuota.toFixed(1) + "%</span>" +
                "</div>" +
                '<div class="w-full h-3.5 rounded-full bg-slate-200/80 overflow-hidden flex gap-[2px] p-[2px] shadow-inner">' +
                    (segHtml || '<div class="h-full rounded-full bg-blue-500" style="width:4%"></div>') +
                "</div>" +
                '<div class="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">' + legendHtml + "</div>" +
                '<div class="grid grid-cols-2 gap-2 pt-1">' +
                    '<div class="rounded-2xl bg-white/75 border border-white px-3 py-2">' +
                        '<div class="text-[9px] font-black uppercase tracking-wider text-slate-400">Sisa Kuota</div>' +
                        '<div class="text-xs font-black text-emerald-600 tabular-nums mt-0.5">' + fmtSize(sisaB) + "</div>" +
                    "</div>" +
                    '<div class="rounded-2xl bg-white/75 border border-white px-3 py-2 min-w-0">' +
                        '<div class="text-[9px] font-black uppercase tracking-wider text-slate-400">Data Terbesar</div>' +
                        '<div class="text-xs font-black text-indigo-600 truncate mt-0.5">' + esc(topDataTable ? topDataTable.label.split(" (")[0] : "-") + "</div>" +
                    "</div>" +
                "</div>" +
            "</div>" +
            noticeFallback +
            '<div class="space-y-2">' +
                '<div class="flex items-center justify-between px-1">' +
                    '<span class="text-[10px] font-black uppercase tracking-widest text-slate-500">Rincian Terbesar → Terkecil</span>' +
                    '<span class="text-[9.5px] font-bold text-slate-400">% Pakai (% dari 500MB)</span>' +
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
        card.title = "Klik untuk lihat rincian memori Supabase";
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
