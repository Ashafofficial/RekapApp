(function () {
    const MENU_ROWS = [
        { key: "order", label: "Input Order", icon: "fa-cart-plus", actions: [{ key: "simpan_order", label: "Input / Simpan Order" }] },
        { key: "master", label: "Master Barang", icon: "fa-box-open", actions: [{ key: "kelola_master", label: "Tambah / Edit / Import Master" }] },
        { key: "rekap", label: "Rekap Barang", icon: "fa-list-check", actions: [{ key: "setor_rekap", label: "Setor Barang" }, { key: "ceklis_pabrik", label: "Ceklis Pabrik" }] },
        { key: "slip", label: "Rincian Customer", icon: "fa-users", actions: [{ key: "edit_order", label: "Edit Order" }, { key: "kelola_keuangan", label: "Ongkir, Kurir & Bayar" }, { key: "arsip", label: "Arsip Sarimbit" }] },
        { key: "unduhnota", label: "Unduh Nota", badge: "Khusus Android", icon: "fa-file-invoice", actions: [] },
        { key: "dashboard", label: "Dashboard", icon: "fa-chart-line", actions: [] },
        { key: "logistik", label: "Logistik", icon: "fa-truck-fast", actions: [] },
      { key: 'resimarketplace', label: "Resi Marketplace", icon: "fa-barcode", actions: [] },
        { key: "pembukuan", label: "Pembukuan", icon: "fa-chart-pie", actions: [] },
        { key: "datadouble", label: "Audit Data Ganda", icon: "fa-clone", actions: [] },
        { key: "stoksacha", label: "Stok Sacha", icon: "fa-boxes-stacked", actions: [] },
        { key: "dashboardsumber", label: "Sumber", icon: "fa-chart-pie", actions: [] },
        { key: "notif", label: "Log Aktivitas", icon: "fa-bell-concierge", actions: [] },
        { key: "pengaturan", label: "Pengaturan", icon: "fa-gear", locked: true, actions: [] }
    ];

    const GLOBAL_ACTIONS = [
        { key: "unduh", label: "Unduh & Cetak (PDF / Excel / Word)" },
        { key: "hapus_data", label: "Hapus Data (Customer / Item / Koleksi)" }
    ];

    const BACA_SAJA = {
        kode_akses: "",
        nama: "TAMU (BACA SAJA)",
        jabatan: "Mode Baca Saja",
        role: "readonly",
        aktif: false,
        izin_menu: { order: false, master: false, rekap: false, slip: false, unduhnota: true, dashboard: false, logistik: false, resimarketplace: false, pembukuan: false, datadouble: false, stoksacha: false, dashboardsumber: false, notif: false, pengaturan: true },
        izin_aksi: { simpan_order: false, edit_order: false, hapus_data: false, kelola_keuangan: false, kelola_master: false, setor_rekap: false, ceklis_pabrik: false, unduh: false, arsip: false }
    };

    function getUID() {
        let uid = localStorage.getItem("sarimbit_machine_uid");
        if (!uid) {
            uid = "DEV-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).substring(2, 8).toUpperCase();
            localStorage.setItem("sarimbit_machine_uid", uid);
        }
        return uid;
    }

    function getDevInfo() {
        const ua = (navigator.userAgent || "").toLowerCase();
        if (ua.includes("android")) return "Android";
        if (/iphone|ipad|ipod/.test(ua)) return "iOS";
        if (ua.includes("windows")) return "Windows";
        if (ua.includes("mac os") || ua.includes("macintosh")) return "MacBook";
        return "Perangkat Web";
    }

    function getSlotKey() {
        const ua = (navigator.userAgent || "").toLowerCase();
        if (ua.includes("android")) return "and";
        if (ua.includes("windows")) return "win";
        if (location.hostname === "127.0.0.1" || location.hostname === "localhost") return "win";
        return "other";
    }

    /* MACBOOK_BYPASS_START */
    function isMacBookMasterBypass() {
        try {
            if (localStorage.getItem("sarimbit_macbook_bypass") === "0") return false;
            if (localStorage.getItem("sarimbit_macbook_bypass") === "1") return true;
        } catch (e) {}
        const ua = (navigator.userAgent || "").toLowerCase();
        const isMobileOrTablet = /android|iphone|ipad|ipod/.test(ua) || (typeof navigator.maxTouchPoints === "number" && navigator.maxTouchPoints > 1);
        return !isMobileOrTablet && (ua.includes("macintosh") || ua.includes("mac os"));
    }
    /* MACBOOK_BYPASS_END */

    function parseSlots(row) {
        const s = { win: null, and: null };
        if (!row || !row.device_uid) return s;
        const raw = String(row.device_uid).trim();
        if (raw.charAt(0) === "{") {
            try {
                const o = JSON.parse(raw);
                if (o && o.win && o.win.uid) s.win = o.win;
                if (o && o.and && o.and.uid) s.and = o.and;
                return s;
            } catch (e) {}
        }
        const info = String(row.device_info || "");
        const item = { uid: raw, info: info || "Perangkat", first_login_at: row.first_login_at || row.last_seen || null, last_seen: row.last_seen || null };
        if (/android/i.test(info)) s.and = item;
        else s.win = item;
        return s;
    }

    function serSlots(s) {
        const c = {};
        if (s.win && s.win.uid) c.win = s.win;
        if (s.and && s.and.uid) c.and = s.and;
        if (!c.win && !c.and) return { device_uid: null, device_info: null };
        const p = [];
        if (c.win) p.push("Windows " + String(c.win.uid).slice(-5));
        if (c.and) p.push("Android " + String(c.and.uid).slice(-5));
        return { device_uid: JSON.stringify(c), device_info: p.join(" | ") };
    }

    function fmtWaktu(iso) {
        if (!iso) return "";
        const d = new Date(iso);
        if (isNaN(d.getTime())) return "";
        const h = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"][d.getDay()];
        const b = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"][d.getMonth()];
        return h + ", " + d.getDate() + " " + b + " " + d.getFullYear() + " - " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    }

    function hdr(extra) {
        return Object.assign({
            apikey: SUPABASE_KEY,
            Authorization: "Bearer " + SUPABASE_KEY,
            "Content-Type": "application/json"
        }, extra || {});
    }

    
    /* SILVI_KELOLA_HELPER_START */
    function isAdminSilvi() {
        const elN = document.getElementById("pengaturan-nama-akses");
        const elD = document.getElementById("pengaturan-detail-akses");
        const elB = document.getElementById("pengaturan-badge-status");
        const domNama = elN ? String(elN.textContent || "").trim() : "";
        const domDet = elD ? String(elD.textContent || "").trim() : "";
        const domBadge = elB ? String(elB.textContent || "").trim() : "";

        // 1. Cek prioritas dari status aktif yang tampil di UI (kebal dari cache/cold-start)
        const domOwner = /\bowner\b/i.test(domBadge);
        if (domOwner) return false;
        const domBacaSaja = /baca\s*saja/i.test(domBadge) || (/mode\s*baca\s*saja|tamu/i.test(domNama) && !/hmrsilvi/i.test(domNama));
        if (!domBacaSaja && (/\bhmrsilvi\b/i.test(domNama + " " + domDet) || /(?:^|[^a-z])silvi(?:$|[^a-z])/i.test(domNama))) {
            return true;
        }

        // 2. Cadangan dari window.aksesAktif & localStorage
        let kode = "";
        let nama = "";
        let role = "";
        if (window.aksesAktif && typeof window.aksesAktif === "object") {
            kode = String(window.aksesAktif.kode_akses || "").trim();
            nama = String(window.aksesAktif.nama || "").trim();
            role = String(window.aksesAktif.role || "").trim().toLowerCase();
        }
        try {
            if (!kode) kode = String(localStorage.getItem("sarimbit_akses_kode") || "").trim();
            const c = JSON.parse(localStorage.getItem("sarimbit_akses_cache") || "null");
            if (c && typeof c === "object") {
                if (!kode) kode = String(c.kode_akses || "").trim();
                if (!nama) nama = String(c.nama || "").trim();
                if (!role || role === "readonly") role = String(c.role || "").trim().toLowerCase();
            }
        } catch (e) {}

        if (role === "owner") return false;
        return /^hmrsilvi$/i.test(kode) || /hmr[0-9_-]*silvi/i.test(kode) || /(?:^|[^a-z])silvi(?:$|[^a-z])/i.test(nama);
    }

    function bolehDikelolaSilvi(u) {
        if (!u) return false;
        if (String(u.role || "").trim().toLowerCase() === "owner") return false;
        const nama = String(u.nama || "").trim();
        const kode = String(u.kode_akses || "").trim();
        return /(?:^|[^a-z])(iman|zidan|silvi)(?:$|[^a-z])/i.test(nama) || /hmr[0-9_-]*(iman|zidan|silvi)/i.test(kode);
    }

    function bolehKodeDikelolaSilvi(kodeStr, namaStr) {
        const k = String(kodeStr || "").trim();
        const n = String(namaStr || "").trim();
        return /hmr[0-9_-]*(iman|zidan|silvi)/i.test(k) || /(?:^|[^a-z])(iman|zidan|silvi)(?:$|[^a-z])/i.test(n);
    }

    function sinkronNavKelolaSilvi() {
        const isSilvi = isAdminSilvi();
        const nav = document.getElementById("nav-kelolaakses");
        const panelSesi = document.getElementById("panel-riwayat-masuk-keluar-akses");
        const panelPertama = document.getElementById("panel-pertama-masuk-akses");
        const btnTambah = document.querySelector('#page-kelolaakses button[onclick*="bukaModalTambahAkses"]');
        const subDesc = document.querySelector("#page-kelolaakses p");

        if (isSilvi) {
            if (nav) {
                nav.classList.remove("hidden");
                nav.style.setProperty("display", "flex", "important");
                nav.style.setProperty("visibility", "visible", "important");
                nav.style.setProperty("opacity", "1", "important");
            }
            if (panelSesi) {
                panelSesi.classList.add("hidden");
                panelSesi.style.setProperty("display", "none", "important");
            }
            if (panelPertama) {
                panelPertama.classList.add("hidden");
                panelPertama.style.setProperty("display", "none", "important");
            }
            if (btnTambah) {
                btnTambah.classList.add("hidden");
                btnTambah.style.setProperty("display", "none", "important");
            }
            if (subDesc && !subDesc.dataset.origDesc) subDesc.dataset.origDesc = subDesc.textContent;
            if (subDesc) subDesc.textContent = "Kelola izin menu & perangkat terbatas khusus ID Iman, Zidan, dan Silvi.";
        } else {
            if (panelSesi) {
                panelSesi.classList.remove("hidden");
                panelSesi.style.removeProperty("display");
            }
            if (panelPertama) {
                panelPertama.classList.remove("hidden");
                panelPertama.style.removeProperty("display");
            }
            if (btnTambah) {
                btnTambah.classList.remove("hidden");
                btnTambah.style.removeProperty("display");
            }
            if (subDesc && subDesc.dataset.origDesc) subDesc.textContent = subDesc.dataset.origDesc;
        }
    }

    window.adalahAdminSilvi = isAdminSilvi;
    window.sinkronNavKelolaSilvi = sinkronNavKelolaSilvi;
    /* SILVI_KELOLA_HELPER_END */

    function simpanSesi(profil) {
        const isTamu = !profil || !String(profil.kode_akses || "").trim() || profil.aktif !== true || String(profil.role || "").trim().toLowerCase() === "readonly";
        const finalProfil = isTamu ? Object.assign({}, BACA_SAJA) : profil;
        window.aksesAktif = finalProfil;
        localStorage.setItem("sarimbit_akses_cache", JSON.stringify(finalProfil));
        localStorage.setItem("sarimbit_akses_kode", finalProfil.kode_akses || "");
        localStorage.setItem("sarimbit_device_id", (finalProfil.nama || "TAMU (BACA SAJA)").toUpperCase());
        if (typeof window.terapkanHakAksesKeUI === "function") window.terapkanHakAksesKeUI();
        try {
            if (window.self !== window.top && window.top && window.top !== window) {
                window.top.aksesAktif = finalProfil;
                if (typeof window.top.terapkanHakAksesKeUI === "function") window.top.terapkanHakAksesKeUI();
            }
        } catch (eSyncTop) {}
        /* SILVI_SYNC_IN_SIMPANSESI */ sinkronNavKelolaSilvi(); setTimeout(sinkronNavKelolaSilvi, 150); setTimeout(sinkronNavKelolaSilvi, 500);
    }

    function hmrHitungRingkasanIzinKartu(card) {
        if (!card || card.dataset.kaOwner === "1") return "Akses Penuh";
        const menuCbs = card.querySelectorAll("input[data-menu]");
        const aksiCbs = card.querySelectorAll("input[data-aksi]");
        let mOn = 0, aOn = 0;
        menuCbs.forEach(function (c) { if (c.checked) mOn++; });
        aksiCbs.forEach(function (c) { if (c.checked) aOn++; });
        return mOn + "/" + (menuCbs.length || MENU_ROWS.length) + " Menu • " + aOn + " Aksi";
    }

    function hmrTandaiKartuDirtyAkses(card, isDirty) {
        if (!card || card.dataset.kaOwner === "1") return;
        const dirty = Boolean(isDirty);
        card.dataset.dirty = dirty ? "1" : "0";
        const badge = card.querySelector('[data-dirty-badge="1"]');
        if (badge) badge.classList.toggle("hidden", !dirty);
        card.style.boxShadow = dirty ? "0 0 0 2px #f59e0b" : "";
        const sumEl = card.querySelector('[data-ka-summary="1"]');
        if (sumEl) sumEl.textContent = hmrHitungRingkasanIzinKartu(card);
    }
    window.hmrTandaiKartuDirtyAkses = hmrTandaiKartuDirtyAkses;

    function hmrDaftarKartuDirtyAkses() {
        const wadah = document.getElementById("wadah-list-kelola-akses");
        if (!wadah) return [];
        return Array.from(wadah.querySelectorAll('[id^="card-akses-"][data-dirty="1"]'));
    }

    function hmrCekDirtySebelumReloadAkses(aksiLabel) {
        const dirtyCards = hmrDaftarKartuDirtyAkses();
        if (!dirtyCards.length) return true;
        const daftarNama = dirtyCards.slice(0, 4).map(function (c) {
            return c.dataset.kaKode || c.id.replace("card-akses-", "");
        }).join(", ") + (dirtyCards.length > 4 ? " (+" + (dirtyCards.length - 4) + " lainnya)" : "");
        return confirm("⚠️ Ada " + dirtyCards.length + " kartu yang memiliki perubahan belum disimpan (" + daftarNama + ").\n\nJika Anda " + (aksiLabel || "memuat ulang daftar") + ", perubahan yang belum disimpan akan hilang. Lanjutkan?");
    }
    window.hmrCekDirtySebelumReloadAkses = hmrCekDirtySebelumReloadAkses;

    window.hmrToggleAccordionAkses = function (idSafe, paksaBuka) {
        const card = document.getElementById("card-akses-" + idSafe);
        if (!card) return;
        const body = card.querySelector('[data-acc-body="1"]');
        const chev = card.querySelector('[data-acc-chev="1"]');
        const btn = card.querySelector('[data-acc-btn="1"]');
        if (!body) return;
        const buka = typeof paksaBuka === "boolean" ? paksaBuka : body.classList.contains("hidden");
        body.classList.toggle("hidden", !buka);
        card.dataset.accOpen = buka ? "1" : "0";
        if (chev) chev.style.transform = buka ? "rotate(180deg)" : "rotate(0deg)";
        if (btn) btn.setAttribute("aria-expanded", buka ? "true" : "false");
    };

    window.hmrSetSemuaAccordionAkses = function (buka) {
        const wadah = document.getElementById("wadah-list-kelola-akses");
        if (!wadah) return;
        wadah.querySelectorAll('[id^="card-akses-"]').forEach(function (card) {
            if (card.dataset.silviHidden === "1" || card.classList.contains("hmr-ka-search-hidden")) return;
            const idSafe = card.id.replace("card-akses-", "");
            window.hmrToggleAccordionAkses(idSafe, Boolean(buka));
        });
    };

    function buatSaklarHTML(attrs, checked, disabled, warnaAktif) {
        const bgOn = warnaAktif === "emerald" ? "peer-checked:bg-emerald-500" : "peer-checked:bg-indigo-600";
        const clsWrap = disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer";
        return '<label class="inline-flex items-center gap-1.5 select-none ' + clsWrap + '">' +
            '<span class="relative inline-flex items-center">' +
            '<input type="checkbox" ' + attrs + (checked ? " checked" : "") + (disabled ? " disabled" : "") + ' class="sr-only peer">' +
            '<div class="w-9 h-5 bg-slate-200 rounded-full peer ' + bgOn + ' after:content-[\'\'] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-slate-300 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4 peer-checked:after:border-white shadow-inner"></div>' +
            '</span>' +
            '<span data-sw-lbl="1" class="text-[9.5px] font-black uppercase w-6 text-left ' + (checked ? (warnaAktif === "emerald" ? "text-emerald-600" : "text-indigo-600") : "text-slate-400") + '">' + (checked ? "ON" : "OFF") + '</span>' +
            '</label>';
    }

    function syncLabelSaklar(cb, warna) {
        const lbl = cb && cb.closest("label") ? cb.closest("label").querySelector('[data-sw-lbl="1"]') : null;
        if (!lbl) return;
        lbl.textContent = cb.checked ? "ON" : "OFF";
        lbl.className = "text-[9.5px] font-black uppercase w-6 text-left " + (cb.checked ? (warna === "emerald" ? "text-emerald-600" : "text-indigo-600") : "text-slate-400");
    }

    window.onToggleMenuRowAkses = function (cb) {
        syncLabelSaklar(cb, "indigo");
        const tr = cb.closest("tr");
        if (tr) {
            const box = tr.querySelector("[data-rincian-box]");
            if (box) box.classList.toggle("opacity-45", !cb.checked);
            if (!cb.checked) {
                tr.querySelectorAll("input[data-aksi]").forEach(function (sub) {
                    if (sub.checked) { sub.checked = false; syncLabelSaklar(sub, "emerald"); }
                });
            }
        }
        const card = cb.closest('[id^="card-akses-"]');
        if (card) hmrTandaiKartuDirtyAkses(card, true);
    };

    window.onToggleAksiRowAkses = function (cb) {
        syncLabelSaklar(cb, "emerald");
        if (cb.checked) {
            const tr = cb.closest("tr");
            const menuCb = tr ? tr.querySelector("input[data-menu]") : null;
            if (menuCb && !menuCb.disabled && !menuCb.checked) {
                menuCb.checked = true;
                syncLabelSaklar(menuCb, "indigo");
                const box = tr.querySelector("[data-rincian-box]");
                if (box) box.classList.remove("opacity-45");
            }
        }
        const card = cb.closest('[id^="card-akses-"]');
        if (card) hmrTandaiKartuDirtyAkses(card, true);
    };

    window.onToggleAktifCardAkses = function (cb) {
        syncLabelSaklar(cb, "emerald");
        const card = cb.closest('[id^="card-akses-"]');
        if (card) hmrTandaiKartuDirtyAkses(card, true);
    };

    const LAST_SEEN_THROTTLE_KEY = "hmr_last_seen_patch_ts_v1";
    const LAST_SEEN_THROTTLE_MS = 5 * 60 * 1000; // Minimal 5 menit antar PATCH last_seen

    function bolehPatchLastSeen(kode, paksa) {
        if (paksa) return true;
        try {
            const raw = localStorage.getItem(LAST_SEEN_THROTTLE_KEY);
            if (!raw) return true;
            const obj = JSON.parse(raw);
            if (obj && obj.kode === kode && (Date.now() - Number(obj.ts || 0)) < LAST_SEEN_THROTTLE_MS) {
                return false;
            }
        } catch (e) {}
        return true;
    }

    function catatPatchLastSeen(kode) {
        try {
            localStorage.setItem(LAST_SEEN_THROTTLE_KEY, JSON.stringify({ kode: kode, ts: Date.now() }));
        } catch (e) {}
    }

    window.verifikasiIDAkses = async function (kodeInput, isManualLogin) {
        const kode = String(kodeInput || "").trim().toUpperCase();
        if (!kode) { simpanSesi(BACA_SAJA); return { ok: false, pesan: "Harap ketik ID akses Anda terlebih dahulu." }; }

        const dalamIframeAuth = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
        if (!isManualLogin && dalamIframeAuth) {
            try {
                const topProfil = window.top && window.top.aksesAktif && window.top.aksesAktif.kode_akses === kode ? window.top.aksesAktif : null;
                const cacheProfil = topProfil || JSON.parse(localStorage.getItem("sarimbit_akses_cache") || "null");
                if (cacheProfil && cacheProfil.kode_akses === kode) {
                    simpanSesi(cacheProfil);
                    return { ok: true, profil: cacheProfil, cached: true };
                }
            } catch (e) {}
            return { ok: true, cached: true };
        }

        if (!navigator.onLine || typeof SUPABASE_URL === "undefined") {
            const cache = JSON.parse(localStorage.getItem("sarimbit_akses_cache") || "null");
            if (cache && cache.kode_akses === kode) { simpanSesi(cache); return { ok: true, offline: true }; }
            return { ok: false, pesan: "Butuh koneksi internet untuk verifikasi ID baru pertama kali." };
        }

        try {
            const res = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode) + "&select=*", { headers: hdr() });
            if (!res.ok) return { ok: false, pesan: "Tabel akses_perangkat belum siap di Supabase." };
            const rows = await res.json();
            if (!Array.isArray(rows) || !rows.length) { simpanSesi(BACA_SAJA); return { ok: false, pesan: 'ID "' + kode + '" tidak terdaftar. Masuk Mode Baca Saja.' }; }

            const row = rows[0];
            if (row.aktif === false) { simpanSesi(BACA_SAJA); return { ok: false, pesan: 'ID "' + kode + '" dinonaktifkan oleh Owner.' }; }

            const uid = getUID();
            const isOwner = String(row.role || "").trim().toLowerCase() === "owner";
            const now = new Date().toISOString();

            const isMacBypass = isMacBookMasterBypass();

            if (!isOwner && !isMacBypass) {
                const sk = getSlotKey();
                if (sk === "other") {
                    simpanSesi(BACA_SAJA);
                    return { ok: false, pesan: "ID staf hanya dapat digunakan di 1 perangkat Windows dan 1 perangkat Android." };
                }
                const lbl = sk === "and" ? "Android" : "Windows";
                const slots = parseSlots(row);
                const cur = slots[sk];

                if (cur && cur.uid !== uid) {
                    simpanSesi(BACA_SAJA);
                    return { ok: false, pesan: 'Slot ' + lbl + ' untuk ID "' + kode + '" sedang dipakai perangkat ' + lbl + ' lain. Hubungi Owner untuk melepas slot ' + lbl + "." };
                }
                if (!cur && !isManualLogin) {
                    simpanSesi(BACA_SAJA);
                    return { ok: false, pesan: "Ikatan slot " + lbl + ' untuk "' + row.nama + '" telah dilepas oleh Owner.' };
                }
                if (!cur && isManualLogin) {
                    slots[sk] = { uid: uid, info: getDevInfo(), first_login_at: now, last_seen: now };
                    const ser = serSlots(slots);
                    const cond = row.device_uid ? "&device_uid=eq." + encodeURIComponent(row.device_uid) : "&device_uid=is.null";
                    const bRes = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode) + cond, {
                        method: "PATCH",
                        headers: hdr({ Prefer: "return=representation" }),
                        body: JSON.stringify({ device_uid: ser.device_uid, device_info: ser.device_info, first_login_at: row.first_login_at || now, last_seen: now, updated_at: now })
                    });
                    const bound = bRes.ok ? await bRes.json() : [];
                    if (!bound || !bound.length) {
                        simpanSesi(BACA_SAJA);
                        return { ok: false, pesan: "Slot " + lbl + ' untuk ID "' + kode + '" baru saja dipakai perangkat lain.' };
                    }
                    catatPatchLastSeen(kode);
                } else if (cur && cur.uid === uid) {
                    if (bolehPatchLastSeen(kode, Boolean(isManualLogin) || !cur.first_login_at)) {
                        cur.last_seen = now;
                        if (!cur.first_login_at) cur.first_login_at = row.first_login_at || now;
                        const ser = serSlots(slots);
                        catatPatchLastSeen(kode);
                        fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode), {
                            method: "PATCH",
                            headers: hdr(),
                            body: JSON.stringify({ device_uid: ser.device_uid, device_info: ser.device_info, first_login_at: row.first_login_at || now, last_seen: now })
                        }).catch(function () {});
                    }
                }
            } else if (isOwner) {
                if (bolehPatchLastSeen(kode, Boolean(isManualLogin) || !row.first_login_at)) {
                    catatPatchLastSeen(kode);
                    fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode), {
                        method: "PATCH",
                        headers: hdr(),
                        body: JSON.stringify(!row.first_login_at ? { first_login_at: now, device_info: row.device_info || getDevInfo(), last_seen: now } : { last_seen: now })
                    }).catch(function () {});
                }
            }

            const profil = {
                kode_akses: row.kode_akses,
                nama: row.nama || row.kode_akses,
                jabatan: row.jabatan || "",
                role: row.role || "staff",
                aktif: row.aktif !== false,
                izin_menu: row.izin_menu || BACA_SAJA.izin_menu,
                izin_aksi: row.izin_aksi || BACA_SAJA.izin_aksi
            };
            simpanSesi(profil);
            return { ok: true, profil: profil };
        } catch (err) {
            return { ok: false, pesan: "Gagal terhubung ke server verifikasi." };
        }
    };

    window.renderKelolaAkses = async function (tampilNotif, skipDirtyCheck) {
        if (!window.cekIzinMenu("kelolaakses") && !isAdminSilvi()) return;
        const wadah = document.getElementById("wadah-list-kelola-akses");
        if (!wadah) return;
        if (!skipDirtyCheck && tampilNotif === true && !hmrCekDirtySebelumReloadAkses("menyinkronkan ulang daftar akses")) return;
        if (!navigator.onLine) { wadah.innerHTML = '<div class="py-12 text-center text-rose-500 font-bold text-xs">Anda sedang offline. Sambungkan internet untuk mengelola akses tim.</div>'; return; }

        wadah.innerHTML = '<div class="py-16 text-center text-slate-400 font-bold animate-pulse"><i class="fa-solid fa-circle-notch fa-spin text-3xl mb-3 block text-indigo-500"></i>Memuat data akses dari Supabase...</div>';

        try {
            const res = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?select=*&order=role.asc,nama.asc", { headers: hdr() });
            if (!res.ok) throw new Error("Gagal");
            let list = await res.json();
            const modeTerbatasSilvi = isAdminSilvi();
            if (modeTerbatasSilvi) list = list.filter(bolehDikelolaSilvi);
            list.sort(function (a, b) {
                if (a.role === "owner" && b.role !== "owner") return -1;
                if (b.role === "owner" && a.role !== "owner") return 1;
                return String(a.nama || "").localeCompare(String(b.nama || ""));
            });

            let slotTerikat = 0;
            list.forEach(function (x) { if (x.role !== "owner") { const s = parseSlots(x); if (s.win) slotTerikat++; if (s.and) slotTerikat++; } });
            const elTot = document.getElementById("stat-aks-total");
            const elTer = document.getElementById("stat-aks-terikat");
            const elAkt = document.getElementById("stat-aks-aktif");
            if (elTot) elTot.innerText = list.length;
            if (elTer) elTer.innerText = slotTerikat;
            if (elAkt) elAkt.innerText = list.filter(function (x) { return x.aktif !== false; }).length;

            const tbody = document.getElementById("tbody-pertama-masuk-akses");
            const badge = document.getElementById("badge-sudah-masuk-akses");
            const sdh = list.filter(function (x) { return !!(x.first_login_at || x.last_seen); }).length;
            if (badge) badge.innerText = sdh + " / " + list.length + " Masuk";
            if (tbody) {
                const urut = list.slice().sort(function (a, b) {
                    const ta = (a.first_login_at || a.last_seen) ? new Date(a.first_login_at || a.last_seen).getTime() : 0;
                    const tb = (b.first_login_at || b.last_seen) ? new Date(b.first_login_at || b.last_seen).getTime() : 0;
                    if (ta !== tb) return tb - ta;
                    return String(a.nama || "").localeCompare(String(b.nama || ""));
                });
                tbody.innerHTML = urut.map(function (u, i) {
                    const wkt = fmtWaktu(u.first_login_at || u.last_seen);
                    const s = parseSlots(u);
                    const dParts = [];
                    if (s.win) dParts.push("Win (" + String(s.win.uid).slice(-5) + ")");
                    if (s.and) dParts.push("Android (" + String(s.and.uid).slice(-5) + ")");
                    const info = dParts.length ? dParts.join(" | ") : (u.role === "owner" && wkt ? (u.device_info || "Multi Perangkat") : "-");
                    const bw = wkt ? '<span class="text-[10.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-full tabular-nums">' + wkt + "</span>" : '<span class="text-[10px] font-semibold text-slate-400">Belum masuk</span>';
                    return '<tr class="hover:bg-slate-50/80"><td class="px-3 py-2 text-center text-slate-400">' + (i + 1) + '</td><td class="px-3 py-2 font-bold text-slate-800 whitespace-nowrap">' + escapeHTML(u.nama || "-") + '</td><td class="px-3 py-2 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-black">' + escapeHTML(u.kode_akses || "-") + '</span></td><td class="px-3 py-2 text-[10.5px] font-semibold text-slate-600 whitespace-nowrap">' + escapeHTML(info) + '</td><td class="px-3 py-2 text-right whitespace-nowrap">' + bw + "</td></tr>";
                }).join("");
            }

            wadah.innerHTML = list.map(function (u) {
                const isOwn = String(u.role || "").trim().toLowerCase() === "owner";
                const idSafe = String(u.kode_akses).replace(/[^a-zA-Z0-9_-]/g, "");
                const kodeEnc = encodeURIComponent(u.kode_akses).replace(/'/g, "%27");
                const namaJs = String(u.nama || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\r|\n/g, " ");
                const mObj = u.izin_menu || {};
                const aObj = u.izin_aksi || {};
                const s = parseSlots(u);
                const isTerikat = Boolean(s.win || s.and);
                const isAktif = u.aktif !== false;
                const searchTxt = String((u.nama || "") + " " + (u.kode_akses || "") + " " + (u.jabatan || "")).toLowerCase().replace(/"/g, "&quot;");

                let jmlMenuOn = 0;
                let jmlAksiOn = 0;
                if (isOwn) {
                    jmlMenuOn = MENU_ROWS.length;
                } else {
                    MENU_ROWS.forEach(function (m) {
                        if (mObj[m.key] === true || m.locked === true) jmlMenuOn++;
                        (m.actions || []).forEach(function (ak) {
                            const v = (ak.key === "ceklis_pabrik" && typeof aObj.ceklis_pabrik === "undefined") ? (aObj.setor_rekap === true) : (aObj[ak.key] === true);
                            if (v) jmlAksiOn++;
                        });
                    });
                    GLOBAL_ACTIONS.forEach(function (ak) { if (aObj[ak.key] === true) jmlAksiOn++; });
                }
                const ringkasIzin = isOwn ? "Akses Penuh" : (jmlMenuOn + "/" + MENU_ROWS.length + " Menu • " + jmlAksiOn + " Aksi");

                const bWin = s.win
                    ? '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-black bg-sky-50 text-sky-700 border border-sky-200"><i class="fa-brands fa-windows mr-1"></i>Windows (' + String(s.win.uid).slice(-5) + ")</span>"
                    : '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-100 text-slate-400 border border-slate-200"><i class="fa-brands fa-windows mr-1"></i>Windows: Kosong</span>';
                const bAnd = s.and
                    ? '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200"><i class="fa-brands fa-android mr-1"></i>Android (' + String(s.and.uid).slice(-5) + ")</span>"
                    : '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-100 text-slate-400 border border-slate-200"><i class="fa-brands fa-android mr-1"></i>Android: Kosong</span>';
                const stDev = isOwn ? '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">Multi Perangkat</span>' : (bWin + " " + bAnd);

                const btnLepasWin = (!isOwn && s.win) ? '<button type="button" onclick="event.stopPropagation(); lepasPerangkatAkses(\'' + kodeEnc + '\', \'' + namaJs + '\', \'win\')" class="h-10 px-3 rounded-full bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 text-[10px] font-black transition-all flex items-center gap-1"><i class="fa-solid fa-link-slash"></i> Lepas Windows</button>' : "";
                const btnLepasAnd = (!isOwn && s.and) ? '<button type="button" onclick="event.stopPropagation(); lepasPerangkatAkses(\'' + kodeEnc + '\', \'' + namaJs + '\', \'and\')" class="h-10 px-3 rounded-full bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white border border-amber-200 text-[10px] font-black transition-all flex items-center gap-1"><i class="fa-solid fa-link-slash"></i> Lepas Android</button>' : "";
                const swAktif = !isOwn ? '<div onclick="event.stopPropagation()" class="inline-flex items-center gap-2 bg-slate-50 px-3 h-10 rounded-full border border-slate-200"><span class="text-[9.5px] font-black text-slate-500 uppercase">Status</span>' + buatSaklarHTML('data-aktif="1" onchange="onToggleAktifCardAkses(this)"', isAktif, false, "emerald") + '</div>' + (modeTerbatasSilvi ? "" : '<button type="button" onclick="event.stopPropagation(); hapusIDAkses(\'' + kodeEnc + '\', \'' + namaJs + '\')" title="Hapus ID" class="w-10 h-10 rounded-full bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-200 flex items-center justify-center text-xs"><i class="fa-solid fa-trash-can"></i></button>') : "";

                const namaEncEdit = encodeURIComponent(String(u.nama || "")).replace(/'/g, "%27");
                const jabEncEdit = encodeURIComponent(String(u.jabatan || "")).replace(/'/g, "%27");
                const ownFlagEdit = isOwn ? "1" : "0";
                const btnEditId = (!modeTerbatasSilvi && isOwnerAktifAkses())
                    ? '<button type="button" onclick="event.stopPropagation(); bukaModalEditIDAkses(\'' + kodeEnc + '\', \'' + namaEncEdit + '\', \'' + jabEncEdit + '\', \'' + ownFlagEdit + '\')" title="' + (isOwn ? "Edit ID, Nama, atau Jabatan Owner" : "Edit ID, Nama, atau Jabatan Karyawan") + '" class="h-10 px-3 rounded-full bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-transparent text-[10px] font-black transition-all active:scale-95 flex items-center gap-1"><i class="fa-solid fa-pen-to-square"></i> Edit ID</button>'
                    : "";
                const btnAccToggle = '<button type="button" data-acc-btn="1" aria-expanded="false" onclick="event.stopPropagation(); hmrToggleAccordionAkses(\'' + idSafe + '\')" title="Buka / Lipat Rincian Izin" class="w-10 h-10 rounded-full bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 border border-slate-200 flex items-center justify-center text-xs transition-all active:scale-95 shrink-0"><i data-acc-chev="1" class="fa-solid fa-chevron-down transition-transform duration-200"></i></button>';

                const rowsHTML = MENU_ROWS.map(function (m) {
                    const menuOn = isOwn || mObj[m.key] === true || m.locked === true;
                    const menuDis = isOwn || m.locked === true;
                    const swMenu = buatSaklarHTML('data-menu="' + m.key + '" onchange="onToggleMenuRowAkses(this)"', menuOn, menuDis, "indigo");

                    let rincianHTML = '<span class="text-[10.5px] text-slate-400 italic">Hanya akses lihat / buka menu</span>';
                    if (m.locked) {
                        rincianHTML = '<span class="text-[10.5px] text-indigo-500 font-semibold">Selalu aktif untuk ganti ID & pengaturan lokal</span>';
                    } else if (m.actions.length > 0) {
                        rincianHTML = '<div data-rincian-box="1" class="divide-y divide-slate-100 ' + (menuOn ? "" : "opacity-45") + '">' + m.actions.map(function (ak) {
                            const val = (ak.key === "ceklis_pabrik" && typeof aObj.ceklis_pabrik === "undefined") ? (aObj.setor_rekap === true) : (aObj[ak.key] === true);
                            const swAksi = buatSaklarHTML('data-aksi="' + ak.key + '" onchange="onToggleAksiRowAkses(this)"', isOwn || val, isOwn, "emerald");
                            return '<div class="flex items-center justify-between gap-3 py-1.5 first:pt-0 last:pb-0"><span class="text-[11px] font-semibold text-slate-700">' + ak.label + "</span>" + swAksi + "</div>";
                        }).join("") + "</div>";
                    }

                    const hideDashSilvi = modeTerbatasSilvi && m.key === "dashboard";
                    const badgeHtml = m.badge ? '<span class="px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[8.5px] font-black uppercase tracking-wide">' + m.badge + '</span>' : '';
                    return '<tr class="hover:bg-slate-50/70 transition-colors' + (hideDashSilvi ? ' hidden' : '') + '"' + (hideDashSilvi ? ' style="display:none !important" data-silvi-hidden-row="1"' : '') + '>' +
                        '<td class="px-3.5 py-2.5 align-top whitespace-nowrap"><div class="flex items-center gap-2"><span class="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] shrink-0"><i class="fa-solid ' + m.icon + '"></i></span><span class="font-bold text-slate-800 text-xs">' + m.label + '</span>' + badgeHtml + "</div></td>" +
                        '<td class="px-3 py-2.5 align-top text-center whitespace-nowrap border-l border-slate-100">' + swMenu + "</td>" +
                        '<td class="px-3.5 py-2.5 align-top border-l border-slate-100">' + rincianHTML + "</td>" +
                        "</tr>";
                }).join("");

                const globalRowHTML = '<tr class="bg-slate-50/60 hover:bg-slate-50 transition-colors">' +
                    '<td class="px-3.5 py-2.5 align-top whitespace-nowrap"><div class="flex items-center gap-2"><span class="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-[10px] shrink-0"><i class="fa-solid fa-sliders"></i></span><div><div class="font-bold text-slate-800 text-xs">Aksi Umum</div><div class="text-[9.5px] text-slate-400 font-semibold">Lintas semua menu</div></div></div></td>' +
                    '<td class="px-3 py-2.5 align-top text-center whitespace-nowrap border-l border-slate-100"><span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[9px] font-black uppercase">Global</span></td>' +
                    '<td class="px-3.5 py-2.5 align-top border-l border-slate-100"><div class="divide-y divide-slate-200/60">' + GLOBAL_ACTIONS.map(function (ak) {
                        const swAksi = buatSaklarHTML('data-aksi="' + ak.key + '" onchange="onToggleAksiRowAkses(this)"', isOwn || aObj[ak.key] === true, isOwn, "emerald");
                        return '<div class="flex items-center justify-between gap-3 py-1.5 first:pt-0 last:pb-0"><span class="text-[11px] font-semibold text-slate-700">' + ak.label + "</span>" + swAksi + "</div>";
                    }).join("") + "</div></td>" +
                    "</tr>";

                const bodyCard = !isOwn
                    ? '<div data-acc-body="1" class="hidden space-y-3 pt-3 border-t border-slate-100">' +
                        '<div class="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-sm">' +
                            '<div class="overflow-x-auto">' +
                                '<table class="w-full text-left border-collapse min-w-[540px]">' +
                                    '<thead><tr class="bg-slate-50 text-slate-500 text-[9.5px] font-black uppercase tracking-wider border-b border-slate-200/80">' +
                                        '<th class="px-3.5 py-2.5 w-[28%]">Menu</th>' +
                                        '<th class="px-3 py-2.5 w-[18%] text-center border-l border-slate-200/60">Akses Menu</th>' +
                                        '<th class="px-3.5 py-2.5 w-[54%] border-l border-slate-200/60">Rincian Izin Aksi (ON / OFF)</th>' +
                                    '</tr></thead>' +
                                    '<tbody class="divide-y divide-slate-100">' + rowsHTML + globalRowHTML + "</tbody>" +
                                "</table>" +
                            "</div>" +
                        "</div>" +
                        '<div class="flex justify-end pt-1"><button type="button" onclick="simpanIzinKaryawan(\'' + kodeEnc + '\', \'' + idSafe + '\')" class="px-5 h-10 rounded-full bg-slate-800 hover:bg-indigo-600 text-white font-black text-[10.5px] uppercase tracking-wider shadow-sm active:scale-95 transition-all flex items-center gap-1.5"><i class="fa-solid fa-floppy-disk"></i> Simpan Izin</button></div>' +
                    "</div>"
                    : '<div data-acc-body="1" class="hidden space-y-3 pt-3 border-t border-slate-100"><div class="text-[11px] font-semibold text-indigo-600 bg-indigo-50/70 px-4 py-2.5 rounded-2xl border border-indigo-100"><i class="fa-solid fa-crown mr-1.5"></i> Akun Owner memiliki akses penuh ke seluruh menu serta Kelola Akses Tim.</div></div>';

                const badgeDirty = !isOwn ? '<span data-dirty-badge="1" class="hidden px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-800 border border-amber-300 uppercase tracking-wide"><i class="fa-solid fa-circle-exclamation mr-1"></i>Belum Disimpan</span>' : "";
                const badgeSummary = '<span data-ka-summary="1" class="px-2.5 py-0.5 rounded-full text-[9.5px] font-black ' + (isOwn ? "bg-indigo-50 text-indigo-700 border border-indigo-200" : "bg-slate-100 text-slate-600 border border-slate-200") + '">' + ringkasIzin + "</span>";
                const badgeNonaktif = (!isOwn && !isAktif) ? '<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-rose-100 text-rose-700 border border-rose-200 uppercase">Nonaktif</span>' : "";

                return '<div id="card-akses-' + idSafe + '" data-ka-search="' + searchTxt + '" data-ka-aktif="' + (isAktif ? "1" : "0") + '" data-ka-terikat="' + (isTerikat ? "1" : "0") + '" data-ka-owner="' + (isOwn ? "1" : "0") + '" data-ka-kode="' + escapeHTML(u.kode_akses || "") + '" data-ka-role="' + escapeHTML(u.role || "staff") + '" data-dirty="0" data-acc-open="0" class="bg-white/85 backdrop-blur-md p-4 md:p-5 rounded-[1.8rem] border border-white shadow-[0_6px_24px_rgba(0,0,0,0.04)] space-y-3 transition-all">' +
                    '<div onclick="hmrToggleAccordionAkses(\'' + idSafe + '\')" class="flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer select-none">' +
                        '<div class="flex items-start gap-3 min-w-0">' +
                            '<div class="w-10 h-10 rounded-full ' + (isOwn ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600") + ' flex items-center justify-center font-black text-sm shrink-0">' + escapeHTML((u.nama || "?").charAt(0).toUpperCase()) + '</div>' +
                            '<div class="min-w-0">' +
                                '<div class="flex items-center gap-1.5 flex-wrap">' +
                                    '<span class="font-black text-sm md:text-base text-slate-800">' + escapeHTML(u.nama) + '</span>' +
                                    '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 tracking-wider">' + escapeHTML(u.kode_akses) + '</span>' +
                                    (isOwn ? '<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-800 uppercase">Owner</span>' : "") +
                                    badgeNonaktif + badgeDirty +
                                '</div>' +
                                '<div class="flex items-center gap-1.5 flex-wrap mt-1.5">' +
                                    '<span class="text-[11px] font-semibold text-slate-500 mr-0.5">' + escapeHTML(u.jabatan || "-") + '</span>' +
                                    badgeSummary + stDev +
                                '</div>' +
                            '</div>' +
                        '</div>' +
                        '<div onclick="event.stopPropagation()" class="flex items-center gap-1.5 flex-wrap">' + btnLepasWin + btnLepasAnd + btnEditId + swAktif + btnAccToggle + '</div>' +
                    '</div>' +
                    bodyCard +
                '</div>';
            }).join("");

            /* SILVI_SYNC_AFTER_RENDER */ sinkronNavKelolaSilvi();
            if (typeof window.terapkanFilterKelolaAkses === "function") {
                setTimeout(function () { try { window.terapkanFilterKelolaAkses(); } catch (eF) {} }, 20);
            }
            if (tampilNotif && typeof showToast === "function") showToast("Daftar akses tersinkronisasi.");
        } catch (err) {
            wadah.innerHTML = '<div class="py-12 text-center text-rose-500 font-bold text-xs">Gagal memuat tabel akses_perangkat.</div>';
        }
    };

    function isOwnerAktifAkses() {
        try {
            if (isAdminSilvi()) return false;
            const elB = document.getElementById("pengaturan-badge-status");
            const domBadge = elB ? String(elB.textContent || "").trim() : "";
            if (/\bowner\b/i.test(domBadge)) return true;

            let role = "";
            if (window.aksesAktif && typeof window.aksesAktif === "object") {
                role = String(window.aksesAktif.role || "").trim().toLowerCase();
            }
            const c = JSON.parse(localStorage.getItem("sarimbit_akses_cache") || "null");
            if (c && typeof c === "object" && (!role || role === "readonly")) {
                role = String(c.role || "").trim().toLowerCase();
            }
            return role === "owner";
        } catch (e) {
            return false;
        }
    }

    function ensureModalEditIDAkses() {
        if (!document.getElementById("hmr-edit-id-akses-style")) {
            const st = document.createElement("style");
            st.id = "hmr-edit-id-akses-style";
            st.textContent = [
                "#modalEditIDAkses .hmr-eid-card { background: #ffffff !important; color: #1e293b !important; border: 1px solid rgba(226,232,240,0.95) !important; }",
                "#modalEditIDAkses .hmr-eid-input { background: #f8fafc !important; color: #0f172a !important; border: 1.5px solid #e2e8f0 !important; }",
                "#modalEditIDAkses .hmr-eid-input:focus { background: #ffffff !important; border-color: #4f46e5 !important; box-shadow: 0 0 0 3px rgba(79,70,229,0.16) !important; outline: none !important; }",
                "#modalEditIDAkses #btn-simpan-edit-id-akses { background: linear-gradient(135deg, #4f46e5 0%, #2563eb 100%) !important; color: #ffffff !important; border: none !important; }",
                "#modalEditIDAkses #btn-simpan-edit-id-akses:disabled { opacity: 0.65 !important; }",
                "html.theme-dark #modalEditIDAkses .hmr-eid-card, body.theme-dark #modalEditIDAkses .hmr-eid-card { background: #1c1c21 !important; color: #f4f4f6 !important; border-color: rgba(255,255,255,0.14) !important; }",
                "html.theme-dark #modalEditIDAkses .hmr-eid-title, body.theme-dark #modalEditIDAkses .hmr-eid-title { color: #f8fafc !important; }",
                "html.theme-dark #modalEditIDAkses .hmr-eid-label, body.theme-dark #modalEditIDAkses .hmr-eid-label { color: #cbd5e1 !important; }",
                "html.theme-dark #modalEditIDAkses .hmr-eid-input, body.theme-dark #modalEditIDAkses .hmr-eid-input { background: #111827 !important; color: #f8fafc !important; border-color: #334155 !important; }",
                "html.theme-dark #modalEditIDAkses .hmr-eid-note, body.theme-dark #modalEditIDAkses .hmr-eid-note { background: rgba(245,158,11,0.14) !important; border-color: rgba(245,158,11,0.35) !important; color: #fcd34d !important; }"
            ].join("\n");
            (document.head || document.documentElement).appendChild(st);
        }

        let modal = document.getElementById("modalEditIDAkses");
        if (modal) return modal;

        modal = document.createElement("div");
        modal.id = "modalEditIDAkses";
        modal.className = "hidden fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4";
        modal.style.zIndex = "240";
        modal.innerHTML =
            '<div class="hmr-eid-card rounded-[2rem] w-full max-w-md shadow-2xl p-6">' +
                '<div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200/70">' +
                    '<h3 class="hmr-eid-title font-black text-base text-slate-800 flex items-center gap-2">' +
                        '<span class="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs"><i class="fa-solid fa-pen-to-square"></i></span>' +
                        '<span id="edit-id-akses-title">Edit ID Akses</span>' +
                    '</h3>' +
                    '<button type="button" id="btn-tutup-edit-id-x" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-all">' +
                        '<i class="fa-solid fa-xmark font-bold"></i>' +
                    '</button>' +
                '</div>' +
                '<form id="form-edit-id-akses" class="space-y-3.5">' +
                    '<input type="hidden" id="edit-kode-lama-akses">' +
                    '<input type="hidden" id="edit-nama-lama-akses">' +
                    '<input type="hidden" id="edit-jabatan-lama-akses">' +
                    '<input type="hidden" id="edit-is-owner-akses">' +
                    '<div class="text-[11px] font-bold text-slate-500">ID Lama: <span id="lbl-edit-kode-lama" class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 tracking-wider font-black"></span></div>' +
                    '<div>' +
                        '<label class="hmr-eid-label text-[10px] font-black text-slate-500 uppercase tracking-wider ml-2 mb-1 block">ID Akses Baru (Tanpa Spasi)</label>' +
                        '<input type="text" id="edit-kode-baru-akses" required autocomplete="off" placeholder="Contoh: HMRBOSS01" class="hmr-eid-input w-full h-11 px-4 rounded-full text-xs font-black tracking-wider uppercase">' +
                    '</div>' +
                    '<div>' +
                        '<label class="hmr-eid-label text-[10px] font-black text-slate-500 uppercase tracking-wider ml-2 mb-1 block">Nama (Tampil di Log Aktivitas)</label>' +
                        '<input type="text" id="edit-nama-baru-akses" required autocomplete="off" placeholder="Nama akun" class="hmr-eid-input w-full h-11 px-4 rounded-full text-xs font-bold">' +
                    '</div>' +
                    '<div>' +
                        '<label class="hmr-eid-label text-[10px] font-black text-slate-500 uppercase tracking-wider ml-2 mb-1 block">Jabatan</label>' +
                        '<input type="text" id="edit-jabatan-baru-akses" autocomplete="off" placeholder="Contoh: Owner / Staff" class="hmr-eid-input w-full h-11 px-4 rounded-full text-xs font-bold">' +
                    '</div>' +
                    '<div id="edit-id-akses-note" class="hmr-eid-note text-[10.5px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2.5 leading-relaxed"></div>' +
                    '<div id="edit-id-akses-error" class="hidden text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl px-3.5 py-2 text-center"></div>' +
                    '<div class="flex gap-2 pt-1">' +
                        '<button type="button" id="btn-batal-edit-id-akses" class="flex-1 h-11 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-black text-xs uppercase tracking-wider transition-all">Batal</button>' +
                        '<button type="submit" id="btn-simpan-edit-id-akses" class="flex-[1.6] h-11 rounded-full font-black text-xs uppercase tracking-wider shadow-md active:scale-95 transition-all">Simpan Perubahan</button>' +
                    '</div>' +
                '</form>' +
            '</div>';

        document.body.appendChild(modal);
        modal.addEventListener("click", function (ev) { if (ev.target === modal) window.tutupModalEditIDAkses(); });
        document.getElementById("btn-tutup-edit-id-x").addEventListener("click", window.tutupModalEditIDAkses);
        document.getElementById("btn-batal-edit-id-akses").addEventListener("click", window.tutupModalEditIDAkses);
        document.getElementById("form-edit-id-akses").addEventListener("submit", window.simpanEditIDAkses);
        if (!window.__hmrEditIdEscBound) {
            window.__hmrEditIdEscBound = true;
            document.addEventListener("keydown", function (ev) {
                if (ev.key === "Escape") window.tutupModalEditIDAkses();
            });
        }
        return modal;
    }

    function setErrEditIDAkses(teks) {
        const el = document.getElementById("edit-id-akses-error");
        if (!el) return;
        if (!teks) {
            el.textContent = "";
            el.classList.add("hidden");
        } else {
            el.textContent = teks;
            el.classList.remove("hidden");
        }
    }

    window.bukaModalEditIDAkses = function (kodeEnc, namaEnc, jabEnc, ownFlag) {
        if (!isOwnerAktifAkses()) {
            if (typeof showToast === "function") showToast("Khusus Owner yang dapat mengedit ID akses.");
            return;
        }
        const kodeLama = decodeURIComponent(kodeEnc || "");
        const namaLama = decodeURIComponent(namaEnc || "");
        const jabLama = decodeURIComponent(jabEnc || "");
        const isOwnRow = String(ownFlag || "") === "1";
        if (!kodeLama) return;

        const modal = ensureModalEditIDAkses();
        const hidOwn = document.getElementById("edit-is-owner-akses");
        if (hidOwn) hidOwn.value = isOwnRow ? "1" : "0";
        const titleEl = document.getElementById("edit-id-akses-title");
        if (titleEl) titleEl.textContent = isOwnRow ? "Edit ID Owner" : "Edit ID Karyawan";
        const noteEl = document.getElementById("edit-id-akses-note");
        if (noteEl) {
            noteEl.innerHTML = isOwnRow
                ? '<i class="fa-solid fa-crown mr-1"></i> Ini adalah <b>Akun Owner</b>. Sesi perangkat ini akan otomatis diperbarui ke ID baru. Perangkat Owner lain yang masih memakai ID lama perlu login ulang memakai <b>ID baru</b>.'
                : '<i class="fa-solid fa-circle-info mr-1"></i> Izin menu, izin tombol, dan slot perangkat tetap utuh. Jika ID diganti, karyawan cukup login ulang memakai <b>ID baru</b> di perangkatnya.';
        }

        document.getElementById("edit-kode-lama-akses").value = kodeLama;
        document.getElementById("edit-nama-lama-akses").value = namaLama;
        document.getElementById("edit-jabatan-lama-akses").value = jabLama;
        document.getElementById("lbl-edit-kode-lama").textContent = kodeLama;
        const inpKode = document.getElementById("edit-kode-baru-akses");
        inpKode.value = kodeLama;
        document.getElementById("edit-nama-baru-akses").value = namaLama;
        document.getElementById("edit-jabatan-baru-akses").value = jabLama;
        setErrEditIDAkses("");
        modal.classList.remove("hidden");
        setTimeout(function () { inpKode.focus(); inpKode.select(); }, 60);
    };

    window.tutupModalEditIDAkses = function () {
        const modal = document.getElementById("modalEditIDAkses");
        if (modal) modal.classList.add("hidden");
    };

    window.simpanEditIDAkses = async function (ev) {
        if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
        if (!isOwnerAktifAkses()) {
            setErrEditIDAkses("Akses ditolak: hanya Owner yang boleh mengedit ID akses.");
            return;
        }
        const kodeLama = String(document.getElementById("edit-kode-lama-akses").value || "").trim();
        const namaLama = String(document.getElementById("edit-nama-lama-akses").value || "").trim();
        const jabLama = String(document.getElementById("edit-jabatan-lama-akses").value || "").trim();
        const hidOwn = document.getElementById("edit-is-owner-akses");
        const isOwnRow = hidOwn ? hidOwn.value === "1" : false;

        const kodeBaru = String(document.getElementById("edit-kode-baru-akses").value || "").trim().toUpperCase().replace(/\s+/g, "");
        const namaBaru = String(document.getElementById("edit-nama-baru-akses").value || "").trim();
        const jabBaru = String(document.getElementById("edit-jabatan-baru-akses").value || "").trim() || (isOwnRow ? "Owner" : "Staff");

        setErrEditIDAkses("");
        if (!kodeLama) {
            setErrEditIDAkses("ID lama tidak terbaca. Tutup pop-up lalu coba lagi.");
            return;
        }
        if (!kodeBaru || !/^[A-Z0-9_-]{2,40}$/.test(kodeBaru)) {
            setErrEditIDAkses("ID baru minimal 2 karakter (huruf besar, angka, - atau _), tanpa spasi.");
            return;
        }
        if (!namaBaru) {
            setErrEditIDAkses("Nama wajib diisi.");
            return;
        }

        const gantiKode = kodeBaru !== kodeLama;
        const gantiNama = namaBaru !== namaLama;
        const gantiJab = jabBaru !== jabLama;
        if (!gantiKode && !gantiNama && !gantiJab) {
            window.tutupModalEditIDAkses();
            if (typeof showToast === "function") showToast("Tidak ada perubahan yang disimpan.");
            return;
        }
        if (!navigator.onLine || typeof SUPABASE_URL === "undefined") {
            setErrEditIDAkses("Harus online untuk mengubah ID akses.");
            return;
        }

        if (gantiKode) {
            const pesanKonf = isOwnRow
                ? 'Ganti ID OWNER "' + kodeLama + '" menjadi "' + kodeBaru + '" (' + namaBaru + ')?\n\n' +
                  '• Catat baik-baik ID baru Anda: ' + kodeBaru + '\n' +
                  '• Sesi di perangkat ini otomatis diperbarui ke ID baru.\n' +
                  '• Perangkat Owner lain yang masih memakai ID lama perlu login ulang memakai ID "' + kodeBaru + '".'
                : 'Ganti ID "' + kodeLama + '" menjadi "' + kodeBaru + '" (' + namaBaru + ')?\n\n' +
                  '• Izin menu, izin tombol, dan slot perangkat tetap utuh.\n' +
                  '• Perangkat karyawan yang masih memakai ID lama akan turun ke Mode Baca Saja saat verifikasi berikutnya sampai login ulang memakai ID "' + kodeBaru + '".';
            if (!confirm(pesanKonf)) return;
        }

        const btn = document.getElementById("btn-simpan-edit-id-akses");
        if (btn) { btn.disabled = true; btn.textContent = "Menyimpan..."; }
        try {
            if (gantiKode) {
                const cekRes = await fetch(
                    SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kodeBaru) + "&select=kode_akses,nama",
                    { headers: hdr(), cache: "no-store" }
                );
                if (cekRes.ok) {
                    const existing = await cekRes.json().catch(function () { return []; });
                    if (Array.isArray(existing) && existing.length > 0) {
                        setErrEditIDAkses('ID "' + kodeBaru + '" sudah dipakai' + (existing[0].nama ? " oleh " + existing[0].nama : "") + ". Gunakan ID lain.");
                        return;
                    }
                }
            }

            const payload = { updated_at: new Date().toISOString() };
            if (gantiKode) payload.kode_akses = kodeBaru;
            if (gantiNama) payload.nama = namaBaru;
            if (gantiJab) payload.jabatan = jabBaru;

            const patchHeaders = Object.assign({}, hdr(), { Prefer: "return=representation" });
            const res = await fetch(
                SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kodeLama),
                {
                    method: "PATCH",
                    headers: patchHeaders,
                    cache: "no-store",
                    body: JSON.stringify(payload)
                }
            );
            if (!res.ok) {
                const errTxt = await res.text().catch(function () { return ""; });
                if (res.status === 409 || /duplicate|23505/i.test(errTxt)) {
                    setErrEditIDAkses('ID "' + kodeBaru + '" sudah ada di database. Gunakan ID lain.');
                } else if (/23503|foreign key/i.test(errTxt)) {
                    setErrEditIDAkses("Database menolak ganti ID karena masih terikat relasi (FK): " + errTxt.slice(0, 140));
                } else {
                    setErrEditIDAkses("Gagal menyimpan (" + res.status + "): " + (errTxt.slice(0, 140) || "cek izin tabel Supabase."));
                }
                return;
            }

            const updatedRows = await res.json().catch(function () { return []; });
            if (!Array.isArray(updatedRows) || updatedRows.length === 0) {
                setErrEditIDAkses("Perubahan tidak tersimpan: baris tidak ditemukan atau ditolak kebijakan RLS Supabase.");
                return;
            }

            // Perbarui sesi aktif lokal bila ID yang diubah sedang dipakai di perangkat ini (penting agar Owner tidak ter-logout!)
            try {
                const curKode = String(
                    (window.aksesAktif && window.aksesAktif.kode_akses) ||
                    localStorage.getItem("sarimbit_akses_kode") ||
                    ""
                ).trim().toUpperCase();
                if (curKode && curKode === kodeLama.toUpperCase()) {
                    const rowBaru = updatedRows[0] || {};
                    const profilBaru = Object.assign({}, (window.aksesAktif || {}), {
                        kode_akses: rowBaru.kode_akses || kodeBaru,
                        nama: rowBaru.nama || namaBaru,
                        jabatan: rowBaru.jabatan || jabBaru,
                        role: rowBaru.role || (isOwnRow ? "owner" : "staff"),
                        aktif: rowBaru.aktif !== false
                    });
                    if (typeof simpanSesi === "function") {
                        simpanSesi(profilBaru);
                    } else {
                        window.aksesAktif = profilBaru;
                        localStorage.setItem("sarimbit_akses_cache", JSON.stringify(profilBaru));
                        localStorage.setItem("sarimbit_akses_kode", profilBaru.kode_akses);
                    }
                    try {
                        if (typeof window.terapkanHakAksesKeUI === "function") window.terapkanHakAksesKeUI();
                    } catch (eUi) {}
                    try {
                        if (window.parent && window.parent !== window) {
                            window.parent.aksesAktif = profilBaru;
                            if (typeof window.parent.terapkanHakAksesKeUI === "function") window.parent.terapkanHakAksesKeUI();
                        }
                    } catch (ePar) {}
                }
            } catch (eSes) {}

            try {
                if (typeof window.catatLog === "function") {
                    const labelRole = isOwnRow ? "Owner" : "Karyawan";
                    const ringkas = gantiKode
                        ? ("Ganti ID " + labelRole + ": " + kodeLama + " -> " + kodeBaru + " (" + namaBaru + ")")
                        : ("Edit data ID " + labelRole + " " + kodeLama + ": " + namaBaru + " / " + jabBaru);
                    window.catatLog("UPDATE", "AKSES", ringkas);
                }
            } catch (eLog) {}

            window.tutupModalEditIDAkses();
            if (typeof showToast === "function") {
                showToast(gantiKode ? ('ID "' + kodeLama + '" berhasil diganti ke "' + kodeBaru + '"!') : ('Data "' + kodeBaru + '" berhasil diperbarui!'));
            }
            const __m = document.querySelector("main"), __sc = __m ? __m.scrollTop : 0;
            await window.renderKelolaAkses(false);
            if (__m) requestAnimationFrame(function () { __m.scrollTop = __sc; });
        } catch (err) {
            setErrEditIDAkses("Gagal terhubung ke Supabase: " + (err && err.message ? err.message : "cek koneksi."));
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = "Simpan Perubahan"; }
        }
    };

    window.lepasPerangkatAkses = async function (kodeEnc, nama, targetSlot) {
        if (!window.cekIzinMenu("kelolaakses") && !isAdminSilvi()) return;
        const kode = decodeURIComponent(kodeEnc);
        /* SILVI_GUARD_LEPAS */ if (isAdminSilvi() && !bolehKodeDikelolaSilvi(kode, nama)) { if (typeof showToast === "function") showToast("⚠️ Akses Anda terbatas hanya untuk ID Iman, Zidan, dan Silvi."); return; }
        const slot = targetSlot || "all";
        const lbl = slot === "win" ? "Windows" : (slot === "and" ? "Android" : "semua perangkat");
        if (!hmrCekDirtySebelumReloadAkses("melepas slot " + lbl + " dan memuat ulang daftar")) return;
        if (!confirm("Lepas ikatan slot " + lbl + " untuk " + nama + " (" + kode + ")?")) return;

        try {
            const gRes = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode) + "&select=*", { headers: hdr() });
            const rows = gRes.ok ? await gRes.json() : [];
            const s = parseSlots(rows[0] || {});
            if (slot === "win") s.win = null;
            else if (slot === "and") s.and = null;
            else { s.win = null; s.and = null; }
            const ser = serSlots(s);
            const payload = { device_uid: ser.device_uid, device_info: ser.device_info, updated_at: new Date().toISOString() };
            if (!ser.device_uid) payload.first_login_at = null;
            const res = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode), {
                method: "PATCH",
                headers: hdr(),
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error();
            if (typeof showToast === "function") showToast("Slot " + lbl + " untuk " + nama + " berhasil dilepas!");
            const __m = document.querySelector("main"), __sc = __m ? __m.scrollTop : 0; await window.renderKelolaAkses(false, true); if (__m) requestAnimationFrame(function () { __m.scrollTop = __sc; });
        } catch (e) {
            if (typeof showToast === "function") showToast("Gagal melepas perangkat.");
        }
    };

    window.simpanIzinKaryawan = async function (kodeEnc, idSafe) {
        if (!window.cekIzinMenu("kelolaakses") && !isAdminSilvi()) return;
        const kode = decodeURIComponent(kodeEnc);
        const card = document.getElementById("card-akses-" + idSafe);
        const namaKartu = card ? String((card.querySelector("h4, .font-black") && card.querySelector("h4, .font-black").textContent) || "") : "";
        /* SILVI_GUARD_SIMPAN */ if (isAdminSilvi() && !bolehKodeDikelolaSilvi(kode, namaKartu)) { if (typeof showToast === "function") showToast("⚠️ Akses Anda terbatas hanya untuk ID Iman, Zidan, dan Silvi."); return; }
        if (!card) return;

        const izin_menu = {};
        card.querySelectorAll("input[data-menu]").forEach(function (cb) { izin_menu[cb.dataset.menu] = cb.checked; });
        izin_menu.pengaturan = true;
        if (typeof window.__ambilCustomBottomBarCard === "function") { const __bb = window.__ambilCustomBottomBarCard(card); if (__bb && __bb.length) izin_menu._bottom_bar = __bb; }

        const izin_aksi = {};
        card.querySelectorAll("input[data-aksi]").forEach(function (cb) { izin_aksi[cb.dataset.aksi] = cb.checked; });

        const cbAktif = card.querySelector("input[data-aktif]");
        const aktif = cbAktif ? cbAktif.checked : true;

        const btn = card.querySelector('button[onclick*="simpanIzinKaryawan"]');
        const origHtml = btn ? btn.innerHTML : "";
        const origCls = btn ? btn.className : "";
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan...';
        }

        try {
            const res = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode), {
                method: "PATCH",
                headers: hdr({ Prefer: "return=representation" }),
                body: JSON.stringify({ izin_menu: izin_menu, izin_aksi: izin_aksi, aktif: aktif, updated_at: new Date().toISOString() })
            });
            if (!res.ok) throw new Error("Gagal simpan");
            const savedRows = await res.json().catch(function () { return []; });
            const saved = Array.isArray(savedRows) && savedRows[0] ? savedRows[0] : null;

            if (saved) {
                const mSrv = saved.izin_menu || {};
                const aSrv = saved.izin_aksi || {};
                card.querySelectorAll("input[data-menu]").forEach(function (cb) {
                    if (!cb.disabled) {
                        cb.checked = mSrv[cb.dataset.menu] === true;
                        syncLabelSaklar(cb, "indigo");
                        const tr = cb.closest("tr");
                        const box = tr ? tr.querySelector("[data-rincian-box]") : null;
                        if (box) box.classList.toggle("opacity-45", !cb.checked);
                    }
                });
                card.querySelectorAll("input[data-aksi]").forEach(function (cb) {
                    if (!cb.disabled) {
                        cb.checked = aSrv[cb.dataset.aksi] === true;
                        syncLabelSaklar(cb, "emerald");
                    }
                });
                if (cbAktif) {
                    cbAktif.checked = saved.aktif !== false;
                    syncLabelSaklar(cbAktif, "emerald");
                }
            }
            card.dataset.kaAktif = aktif ? "1" : "0";
            hmrTandaiKartuDirtyAkses(card, false);
            if (typeof window.terapkanFilterKelolaAkses === "function") {
                try { window.terapkanFilterKelolaAkses(); } catch (eF) {}
            }

            const elAktif = document.getElementById("stat-aks-aktif");
            if (elAktif) {
                let jmlAktif = 0;
                document.querySelectorAll('#wadah-list-kelola-akses [id^="card-akses-"]').forEach(function (c) {
                    const cb = c.querySelector("input[data-aktif]");
                    if (!cb || cb.checked) jmlAktif++;
                });
                elAktif.innerText = String(jmlAktif);
            }

            card.classList.add("ring-2", "ring-emerald-400", "transition-all");
            setTimeout(function () { card.classList.remove("ring-2", "ring-emerald-400"); }, 1600);

            if (btn) {
                btn.disabled = false;
                btn.className = origCls.replace("bg-slate-800", "bg-emerald-600").replace("hover:bg-indigo-600", "hover:bg-emerald-700");
                btn.innerHTML = '<i class="fa-solid fa-check"></i> Tersimpan';
                setTimeout(function () {
                    btn.className = origCls;
                    btn.innerHTML = origHtml;
                }, 1800);
            }
            if (window.aksesAktif && String(window.aksesAktif.kode_akses || "").toUpperCase() === kode.toUpperCase()) { window.aksesAktif.izin_menu = izin_menu; try { localStorage.setItem("sarimbit_akses_cache", JSON.stringify(window.aksesAktif)); } catch (e) {} if (typeof window.renderBottomBarHmr === "function") window.renderBottomBarHmr(); }
            if (typeof showToast === "function") showToast("Izin untuk " + kode + " berhasil disimpan!");
        } catch (e) {
            if (btn) {
                btn.disabled = false;
                btn.className = origCls;
                btn.innerHTML = origHtml;
            }
            if (typeof showToast === "function") showToast("Gagal menyimpan izin.");
        }
    };

    /* NOTIF_ID_ABSEN_START */
    (function () {
        const KNOWN_ID_INPUTS = ["tmb-kode-akses","tmb-jabatan-akses"];
        const PESAN_ABSEN = "Masukkan ID yang sama ketika absen";
        let topBannerTimer = null;

        function ensureStyleNotifAbsen() {
            if (document.getElementById("css-notif-id-absen")) return;
            const st = document.createElement("style");
            st.id = "css-notif-id-absen";
            st.textContent =
                "@keyframes hmrPulseAbsen { 0% { transform: scale(0.97); opacity: 0.4; } 60% { transform: scale(1.01); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }" +
                ".hmr-notif-absen-pop { animation: hmrPulseAbsen 0.28s ease-out; }";
            document.head.appendChild(st);
        }

        function tampilkanBannerAtasAbsen() {
            let banner = document.getElementById("hmr-top-notif-id-absen");
            if (!banner) {
                banner = document.createElement("div");
                banner.id = "hmr-top-notif-id-absen";
                banner.className = "fixed top-16 left-1/2 -translate-x-1/2 z-[99999] w-[92%] max-w-sm px-4 py-3 rounded-2xl bg-amber-500 text-white shadow-[0_12px_30px_rgba(245,158,11,0.45)] border-2 border-white/80 flex items-center gap-2.5 text-xs font-extrabold tracking-wide transition-all duration-300 opacity-0 -translate-y-4 pointer-events-none";
                banner.innerHTML = '<div class="w-7 h-7 rounded-full bg-white/25 flex items-center justify-center shrink-0"><i class="fa-solid fa-fingerprint text-sm"></i></div><span class="leading-snug">Perhatian: ' + PESAN_ABSEN + "</span>";
                document.body.appendChild(banner);
            }
            banner.classList.remove("opacity-0", "-translate-y-4");
            banner.classList.add("opacity-100", "translate-y-0");
            clearTimeout(topBannerTimer);
            topBannerTimer = setTimeout(function () {
                banner.classList.remove("opacity-100", "translate-y-0");
                banner.classList.add("opacity-0", "-translate-y-4");
            }, 4200);
        }

        function adalahKolomIDAkses(el) {
            if (!el || el.tagName !== "INPUT") return false;
            if (el.type && ["text", "password", "search"].indexOf(el.type.toLowerCase()) === -1) return false;
            if (el.closest("#page-kelolaakses")) return false;
            if (el.id && (KNOWN_ID_INPUTS.indexOf(el.id) !== -1 || el.id === "inputNamaPerangkat")) return true;
            if (el.hasAttribute && el.hasAttribute("data-akses-input")) return true;

            const idStr = String(el.id || "").toLowerCase();
            if (/(search|cari|customer|master|sarimbit|barang|harga|berat|ongkir|diskon|telp|alamat|catatan|nama|jumlah|resi|ekspedisi|nominal|cicilan)/i.test(idStr)) return false;

            const phStr = String(el.placeholder || "").toLowerCase();
            const nmStr = String(el.name || "").toLowerCase();
            const all = idStr + " " + phStr + " " + nmStr;
            if (/(akses|login.*id|id.*login|kode.*akses|id[-_ ]?perangkat|masukkan\s*id|ketik\s*id|contoh.*hmr)/i.test(all)) return true;

            // Pengecekan DOM O(1) tanpa serialisasi innerHTML pada setiap ketikan huruf
            if (el.closest("#modalNamaPerangkat, #modalAksesID, #modal-akses-id, [data-akses-modal]")) return true;
            return false;
        }

        function buatAtauAmbilKotakInline(el) {
            ensureStyleNotifAbsen();
            const key = el.id || el.dataset.hmrAbsenKey || ("inp-" + Math.random().toString(36).slice(2, 8));
            el.dataset.hmrAbsenKey = key;
            const boxId = "notif-absen-" + key.replace(/[^a-zA-Z0-9_-]/g, "");
            let box = document.getElementById(boxId);
            if (box) return box;

            box = document.createElement("div");
            box.id = boxId;
            box.className = "mt-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-300/90 text-amber-800 text-[11px] font-bold flex items-center gap-2 shadow-sm text-left";
            box.innerHTML = '<i class="fa-solid fa-fingerprint text-amber-500 text-xs shrink-0"></i><span><b>Perhatian:</b> ' + PESAN_ABSEN + "</span>";

            const parent = el.parentElement;
            const cs = parent ? window.getComputedStyle(parent) : null;
            const isFlexRow = cs && cs.display.indexOf("flex") !== -1 && cs.flexDirection.indexOf("row") !== -1;
            const isTightRelative = parent && parent.classList.contains("relative") && parent.children.length <= 3;

            if (parent && (isFlexRow || isTightRelative)) {
                parent.insertAdjacentElement("afterend", box);
            } else {
                el.insertAdjacentElement("afterend", box);
            }
            return box;
        }

        function sorotNotifAbsen(el, dariKetikan) {
            const box = buatAtauAmbilKotakInline(el);
            box.classList.remove("hidden", "hmr-notif-absen-pop");
            void box.offsetWidth;
            box.classList.add("hmr-notif-absen-pop");

            if (dariKetikan) {
                const now = Date.now();
                const last = Number(el.dataset.lastBannerAbsen || 0);
                if (now - last > 8000) {
                    el.dataset.lastBannerAbsen = String(now);
                    tampilkanBannerAtasAbsen();
                }
            }
        }

        document.addEventListener("focusin", function (e) {
            if (adalahKolomIDAkses(e.target)) sorotNotifAbsen(e.target, false);
        });

        document.addEventListener("input", function (e) {
            if (adalahKolomIDAkses(e.target)) sorotNotifAbsen(e.target, true);
        });

        document.addEventListener("DOMContentLoaded", function () {
            document.querySelectorAll("input").forEach(function (inp) {
                if (adalahKolomIDAkses(inp)) buatAtauAmbilKotakInline(inp);
            });
        });
    })();
    /* NOTIF_ID_ABSEN_END */

    /* SESI_NONPERMANEN_START */
    (function () {
        const SESSION_ACTIVE_KEY = "sarimbit_app_session_alive";
        const SESSION_CODE_KEY = "sarimbit_session_kode";
        const SESSION_MASUK_LOGGED_KEY = "sarimbit_masuk_logged_kode_v1";
        const LAST_EXIT_KEY = "sarimbit_last_exit_at";
        const _inIframeSesi = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
        let exitLogged = false;

        function isColdStart() {
            return sessionStorage.getItem(SESSION_ACTIVE_KEY) !== "1";
        }

        function markSessionAlive(kode) {
            sessionStorage.setItem(SESSION_ACTIVE_KEY, "1");
            if (kode) sessionStorage.setItem(SESSION_CODE_KEY, String(kode).trim().toUpperCase());
            exitLogged = false;
        }

        // Saat aplikasi baru dibuka dari kondisi tertutup total (hanya di top window, bukan iframe):
        // Jika OFFLINE dan ada cache sesi staf valid, pertahankan agar staf tidak terkunci ke BACA_SAJA;
        // verifikasi ulang ke Supabase otomatis berjalan saat sinyal kembali online.
        if (!_inIframeSesi && isColdStart()) {
            const kodeCacheOff = String(localStorage.getItem("sarimbit_akses_kode") || "").trim().toUpperCase();
            let profCacheOff = null;
            try { profCacheOff = JSON.parse(localStorage.getItem("sarimbit_akses_cache") || "null"); } catch (e) {}
            if (!navigator.onLine && kodeCacheOff && profCacheOff && profCacheOff.aktif !== false && String(profCacheOff.kode_akses || "").trim().toUpperCase() === kodeCacheOff) {
                window.aksesAktif = profCacheOff;
                markSessionAlive(kodeCacheOff);
            } else {
                try {
                    localStorage.removeItem("sarimbit_akses_cache");
                    localStorage.removeItem("sarimbit_akses_kode");
                } catch (e) {}
                window.aksesAktif = Object.assign({}, BACA_SAJA);
            }
        }

        // Bungkus simpanSesi agar setiap masuk otomatis menandai sesi aktif & mengirim jam masuk ke Supabase (hanya top window + throttle last_seen)
        const origSimpanSesi = typeof simpanSesi === "function" ? simpanSesi : null;
        if (origSimpanSesi && !origSimpanSesi.__wrappedColdSession) {
            const wrappedSimpanSesi = function (profil) {
                const kode = profil && profil.kode_akses ? String(profil.kode_akses).trim().toUpperCase() : "";
                if (kode && profil && profil.aktif !== false && profil.role !== "readonly") {
                    markSessionAlive(kode);
                }
                origSimpanSesi(profil);

                if (!_inIframeSesi && kode && profil && profil.aktif !== false && profil.role !== "readonly" && !(isMacBookMasterBypass() && String(profil.role || "").trim().toLowerCase() !== "owner") && navigator.onLine && typeof SUPABASE_URL !== "undefined") {
                    const nowIso = new Date().toISOString();
                    if (bolehPatchLastSeen(kode, false)) {
                        catatPatchLastSeen(kode);
                        fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode), {
                            method: "PATCH",
                            headers: hdr(),
                            body: JSON.stringify({ last_seen: nowIso, updated_at: nowIso })
                        }).catch(function () {});
                    }

                    const sudahLogMasuk = sessionStorage.getItem(SESSION_MASUK_LOGGED_KEY) === kode;
                    if (!sudahLogMasuk && typeof window.catatLog === "function") {
                        sessionStorage.setItem(SESSION_MASUK_LOGGED_KEY, kode);
                        window.catatLog("MASUK", "AKSES", "Masuk aplikasi (" + (profil.nama || kode) + " [" + kode + "]) jam " + fmtWaktu(nowIso));
                    }
                }
            };
            wrappedSimpanSesi.__wrappedColdSession = true;
            try { simpanSesi = wrappedSimpanSesi; } catch (e) {}
        }

        // Catat waktu saat aplikasi ditutup (hanya di top window agar eviction iframe LRU=1 tidak menembak Supabase)
        function catatKeluarAplikasi(alasan) {
            if (_inIframeSesi) return;
            if (exitLogged) return;
            const kode = (window.aksesAktif && window.aksesAktif.kode_akses) || sessionStorage.getItem(SESSION_CODE_KEY) || "";
            if (!kode) return;
            /* MACBOOK_SKIP_EXIT */ if (isMacBookMasterBypass() && (!window.aksesAktif || String(window.aksesAktif.role || "").trim().toLowerCase() !== "owner")) return;

            const isMinimizeOnly = alasan === "hidden";
            if (isMinimizeOnly && !bolehPatchLastSeen(kode, false)) {
                return;
            }

            exitLogged = true;
            const nowIso = new Date().toISOString();
            try {
                localStorage.setItem(LAST_EXIT_KEY, JSON.stringify({ kode: kode, waktu: nowIso, alasan: alasan || "close" }));
            } catch (e) {}

            if (typeof SUPABASE_URL !== "undefined" && typeof SUPABASE_KEY !== "undefined") {
                catatPatchLastSeen(kode);
                try {
                    fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode), {
                        method: "PATCH",
                        keepalive: true,
                        headers: {
                            apikey: SUPABASE_KEY,
                            Authorization: "Bearer " + SUPABASE_KEY,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ last_seen: nowIso, updated_at: nowIso })
                    }).catch(function () {});
                } catch (e) {}

                try {
                    const logPayload = [{
                        id: Date.now() + Math.floor(Math.random() * 1000),
                        action: "KELUAR",
                        module: "AKSES",
                        detail: "Keluar / tutup aplikasi (" + kode + ") jam " + fmtWaktu(nowIso),
                        device: localStorage.getItem("sarimbit_device_id") || getDevInfo(),
                        time: nowIso,
                        synstatus: 1
                    }];
                    fetch(SUPABASE_URL + "/rest/v1/logs", {
                        method: "POST",
                        keepalive: true,
                        headers: {
                            apikey: SUPABASE_KEY,
                            Authorization: "Bearer " + SUPABASE_KEY,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(logPayload)
                    }).catch(function () {});
                } catch (e) {}
            }
        }

        // Tampilkan info jam masuk & jam keluar terakhir pada tabel log masuk di Kelola Akses
        const origRenderKelola = window.renderKelolaAkses;
        if (typeof origRenderKelola === "function" && !origRenderKelola.__wrappedExitTime) {
            const wrappedRender = async function () {
                await origRenderKelola.apply(this, arguments);
                try {
                    const rawExit = localStorage.getItem(LAST_EXIT_KEY);
                    const exitInfo = rawExit ? JSON.parse(rawExit) : null;
                    const tbody = document.getElementById("tbody-pertama-masuk-akses");
                    if (tbody && exitInfo && exitInfo.kode && exitInfo.waktu) {
                        const rows = Array.from(tbody.querySelectorAll("tr"));
                        rows.forEach(function (tr) {
                            if (tr.textContent && tr.textContent.toUpperCase().indexOf(String(exitInfo.kode).toUpperCase()) !== -1) {
                                const lastTd = tr.lastElementChild;
                                if (lastTd && !lastTd.dataset.exitAppended) {
                                    lastTd.dataset.exitAppended = "1";
                                    lastTd.innerHTML += '<div class="text-[9.5px] font-bold text-rose-600 mt-0.5 tabular-nums">Keluar: ' + fmtWaktu(exitInfo.waktu) + "</div>";
                                }
                            }
                        });
                    }
                } catch (e) {}
            };
            wrappedRender.__wrappedExitTime = true;
            window.renderKelolaAkses = wrappedRender;
        }

        if (!_inIframeSesi) {
            window.addEventListener("pagehide", function (ev) {
                if (!ev.persisted) catatKeluarAplikasi("pagehide");
            });
            window.addEventListener("beforeunload", function () {
                catatKeluarAplikasi("beforeunload");
            });
            document.addEventListener("visibilitychange", function () {
                if (document.visibilityState === "hidden") {
                    catatKeluarAplikasi("hidden");
                } else if (document.visibilityState === "visible") {
                    exitLogged = false;
                }
            });
        }
    })();
    /* SESI_NONPERMANEN_END */

    /* SILVI_KELOLA_HOOK_START */
    (function () {
        let navObserver = null;

        function bukaTabKelolaAksesUntukSilvi() {
            const pageEl = document.getElementById("page-kelolaakses");
            const navBtn = document.getElementById("nav-kelolaakses");
            if (!pageEl) return;

            document.querySelectorAll(".page").forEach(function (p) { p.classList.remove("active"); });
            document.querySelectorAll(".nav-btn").forEach(function (b) { b.classList.remove("active-link"); });

            pageEl.classList.remove("hidden");
            pageEl.style.display = "";
            pageEl.classList.add("active");
            if (navBtn) {
                navBtn.classList.remove("hidden");
                navBtn.style.display = "flex";
                navBtn.classList.add("active-link");
            }

            // Tutup sidebar mobile jika sedang terbuka
            const aside = document.getElementById("main-sidebar");
            const overlay = document.getElementById("sidebar-overlay");
            if (aside && window.innerWidth < 768 && !aside.classList.contains("-translate-x-full")) {
                aside.classList.add("-translate-x-full");
                if (overlay) overlay.classList.add("hidden");
            }

            const mainEl = document.querySelector("main");
            if (mainEl) mainEl.scrollTop = 0;

            sinkronNavKelolaSilvi();
            if (typeof window.renderKelolaAkses === "function") {
                window.renderKelolaAkses(false);
            }
        }

        function pasangSemuaHookSilvi() {
            // A. MutationObserver pada #nav-kelolaakses: kebal dari script mana pun yang menyembunyikannya lagi
            const nav = document.getElementById("nav-kelolaakses");
            if (nav && !navObserver) {
                navObserver = new MutationObserver(function () {
                    if (isAdminSilvi() && (nav.classList.contains("hidden") || nav.style.display === "none")) {
                        sinkronNavKelolaSilvi();
                    }
                });
                navObserver.observe(nav, { attributes: true, attributeFilter: ["class", "style"] });
            }

            // B. Izinkan cekIzinMenu('kelolaakses') untuk Silvi
            if (typeof window.cekIzinMenu === "function" && !window.cekIzinMenu.__silviAllowV3) {
                const origCek = window.cekIzinMenu;
                window.cekIzinMenu = function (menuKey) {
                    if (String(menuKey || "").toLowerCase() === "kelolaakses" && isAdminSilvi()) return true;
                    return origCek.apply(this, arguments);
                };
                window.cekIzinMenu.__silviAllowV3 = true;
            }

            // C. Paksa sinkron setiap terapkanHakAksesKeUI dipanggil
            if (typeof window.terapkanHakAksesKeUI === "function" && !window.terapkanHakAksesKeUI.__silviAllowV3) {
                const origTerapkan = window.terapkanHakAksesKeUI;
                window.terapkanHakAksesKeUI = function () {
                    const res = origTerapkan.apply(this, arguments);
                    sinkronNavKelolaSilvi();
                    return res;
                };
                window.terapkanHakAksesKeUI.__silviAllowV3 = true;
            }

            // D. Pastikan klik tombol Kelola Akses langsung membuka halaman tanpa ditolak
            if (typeof window.switchTab === "function" && !window.switchTab.__silviAllowV3) {
                const origSwitch = window.switchTab;
                window.switchTab = function (t) {
                    if (String(t || "").toLowerCase() === "kelolaakses" && isAdminSilvi()) {
                        bukaTabKelolaAksesUntukSilvi();
                        return;
                    }
                    const res = origSwitch.apply(this, arguments);
                    sinkronNavKelolaSilvi();
                    return res;
                };
                window.switchTab.__silviAllowV3 = true;
            }

            // E. Cegah pemuatan tabel riwayat masuk/keluar saat Silvi aktif
            if (typeof window.muatRiwayatMasukKeluarAkses === "function" && !window.muatRiwayatMasukKeluarAkses.__silviAllowV3) {
                const origMuat = window.muatRiwayatMasukKeluarAkses;
                window.muatRiwayatMasukKeluarAkses = function () {
                    sinkronNavKelolaSilvi();
                    if (isAdminSilvi()) return Promise.resolve();
                    return origMuat.apply(this, arguments);
                };
                window.muatRiwayatMasukKeluarAkses.__silviAllowV3 = true;
            }

            // F. Blokir modal Tambah ID baru untuk Silvi
            if (typeof window.bukaModalTambahAkses === "function" && !window.bukaModalTambahAkses.__silviAllowV3) {
                const origTambah = window.bukaModalTambahAkses;
                window.bukaModalTambahAkses = function () {
                    if (isAdminSilvi()) {
                        if (typeof showToast === "function") showToast("⚠️ Akses Anda terbatas hanya untuk ID Iman, Zidan, dan Silvi.");
                        return;
                    }
                    return origTambah.apply(this, arguments);
                };
                window.bukaModalTambahAkses.__silviAllowV3 = true;
            }

            sinkronNavKelolaSilvi();
        }

        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", pasangSemuaHookSilvi);
        } else {
            pasangSemuaHookSilvi();
        }
        window.addEventListener("load", pasangSemuaHookSilvi);
        setTimeout(pasangSemuaHookSilvi, 400);
        setTimeout(pasangSemuaHookSilvi, 1200);
    })();
    /* SILVI_KELOLA_HOOK_END */


    /* GANTI_ID_PUTUS_OTOMATIS_START */
    (function () {
        let sedangPutusID = false;

        function bukaModalInputIDAksesBersih() {
            try {
                if (window.self !== window.top && window.top && window.top !== window) {
                    if (typeof window.top.__hmrBukaModalInputIDAksesBersih === "function") {
                        window.top.__hmrBukaModalInputIDAksesBersih();
                        return;
                    }
                    const topModal = window.top.document && window.top.document.getElementById("modalNamaPerangkat");
                    if (topModal) {
                        const topInp = window.top.document.getElementById("inputNamaPerangkat");
                        const topTutup = window.top.document.getElementById("btn-tutup-modal-akses");
                        const topErr = window.top.document.getElementById("pesan-error-akses");
                        if (topErr) { topErr.textContent = ""; topErr.classList.add("hidden"); }
                        if (topInp) topInp.value = "";
                        if (topTutup) topTutup.classList.remove("hidden");
                        topModal.classList.remove("hidden");
                        setTimeout(function () { if (topInp) topInp.focus(); }, 100);
                        return;
                    }
                }
            } catch (eTopM) {}

            const modal = document.getElementById("modalNamaPerangkat");
            if (!modal) {
                try {
                    if (window.self === window.top) location.replace("index.html#pengaturan");
                } catch (eRedir) {}
                return;
            }
            const input = document.getElementById("inputNamaPerangkat");
            const btnTutup = document.getElementById("btn-tutup-modal-akses");
            const errBox = document.getElementById("pesan-error-akses");
            if (errBox) {
                errBox.textContent = "";
                errBox.classList.add("hidden");
            }
            if (input) input.value = "";
            if (btnTutup) btnTutup.classList.remove("hidden");
            modal.classList.remove("hidden");
            setTimeout(function () { if (input) input.focus(); }, 100);
        }
        window.__hmrBukaModalInputIDAksesBersih = bukaModalInputIDAksesBersih;

        function tampilkanKonfirmasiKeluarAkses(judul, pesan, teksOk) {
            return new Promise(function (resolve) {
                if (!document.body) {
                    resolve(typeof confirm === "function" ? confirm(pesan) : true);
                    return;
                }
                const lama = document.getElementById("hmr-confirm-logout-overlay");
                if (lama) lama.remove();
                const isDark = document.body.classList.contains("theme-dark") || document.documentElement.classList.contains("theme-dark");
                const ov = document.createElement("div");
                ov.id = "hmr-confirm-logout-overlay";
                ov.setAttribute("role", "dialog");
                ov.setAttribute("aria-modal", "true");
                ov.style.cssText = "position:fixed;inset:0;z-index:265;background:rgba(15,23,42,0.58);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;";
                const cardBg = isDark ? "#1e293b" : "#ffffff";
                const cardBorder = isDark ? "#334155" : "#e2e8f0";
                const titleColor = isDark ? "#f8fafc" : "#0f172a";
                const textColor = isDark ? "#cbd5e1" : "#475569";
                const cancelBg = isDark ? "#334155" : "#f1f5f9";
                const cancelColor = isDark ? "#e2e8f0" : "#475569";
                ov.innerHTML =
                    '<div style="width:100%;max-width:380px;background:' + cardBg + ';border:1px solid ' + cardBorder + ';border-radius:28px;padding:22px 20px;box-shadow:0 24px 60px rgba(15,23,42,0.35);text-align:center;font-family:\'Plus Jakarta Sans\',sans-serif;">' +
                        '<div style="width:52px;height:52px;border-radius:999px;margin:0 auto 12px auto;background:linear-gradient(135deg,#4f46e5,#2563eb);color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 10px 24px rgba(79,70,229,0.3);"><i class="fa-solid fa-right-from-bracket"></i></div>' +
                        '<h3 style="margin:0 0 8px 0;font-size:16px;font-weight:900;color:' + titleColor + ';">' + escapeHTML(judul) + '</h3>' +
                        '<p style="margin:0 0 18px 0;font-size:12px;font-weight:600;line-height:1.55;color:' + textColor + ';white-space:pre-line;">' + escapeHTML(pesan) + '</p>' +
                        '<div style="display:flex;gap:10px;">' +
                            '<button type="button" id="hmr-btn-logout-batal" style="flex:1;height:44px;border-radius:999px;border:1px solid ' + cardBorder + ';background:' + cancelBg + ';color:' + cancelColor + ';font-size:12px;font-weight:800;cursor:pointer;">Batal</button>' +
                            '<button type="button" id="hmr-btn-logout-ok" style="flex:1.3;height:44px;border-radius:999px;border:none;background:linear-gradient(135deg,#4f46e5,#2563eb);color:#ffffff;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 8px 20px rgba(79,70,229,0.3);">' + escapeHTML(teksOk || "Ya, Keluar") + '</button>' +
                        '</div>' +
                    '</div>';
                const selesai = function (hasil) {
                    try { ov.remove(); } catch (e) {}
                    document.removeEventListener("keydown", onEsc);
                    resolve(hasil);
                };
                const onEsc = function (ev) { if (ev.key === "Escape") selesai(false); };
                ov.addEventListener("click", function (ev) { if (ev.target === ov) selesai(false); });
                document.addEventListener("keydown", onEsc);
                document.body.appendChild(ov);
                const btnB = document.getElementById("hmr-btn-logout-batal");
                const btnO = document.getElementById("hmr-btn-logout-ok");
                if (btnB) btnB.onclick = function () { selesai(false); };
                if (btnO) btnO.onclick = function () { selesai(true); };
            });
        }

        async function putuskanDanGantiIDAkses() {
            try {
                if (window.self !== window.top && window.top && window.top !== window && typeof window.top.bukaModalGantiIDAkses === "function") {
                    return await window.top.bukaModalGantiIDAkses();
                }
            } catch (eDeleg) {}

            if (sedangPutusID) return;

            let kodeAktif = "";
            let namaAktif = "";
            let roleAktif = "readonly";

            if (window.aksesAktif && typeof window.aksesAktif === "object") {
                kodeAktif = String(window.aksesAktif.kode_akses || "").trim().toUpperCase();
                namaAktif = String(window.aksesAktif.nama || "").trim();
                roleAktif = String(window.aksesAktif.role || "readonly").trim().toLowerCase();
            }
            try {
                if (!kodeAktif) kodeAktif = String(localStorage.getItem("sarimbit_akses_kode") || "").trim().toUpperCase();
                const cache = JSON.parse(localStorage.getItem("sarimbit_akses_cache") || "null");
                if (cache && typeof cache === "object") {
                    if (!kodeAktif) kodeAktif = String(cache.kode_akses || "").trim().toUpperCase();
                    if (!namaAktif) namaAktif = String(cache.nama || "").trim();
                    if (roleAktif === "readonly") roleAktif = String(cache.role || "readonly").trim().toLowerCase();
                }
            } catch (e) {}

            // Jika sedang di Mode Baca Saja (belum ada ID aktif), langsung buka pop-up input ID
            if (!kodeAktif || roleAktif === "readonly") {
                bukaModalInputIDAksesBersih();
                return;
            }

            const isOwner = roleAktif === "owner";
            const labelNama = namaAktif ? (namaAktif + " (" + kodeAktif + ")") : kodeAktif;
            const judulKonfirmasi = isOwner ? "Keluar & Ganti ID Akses?" : "Putuskan ID dari Perangkat?";
            const pesanKonfirmasi = isOwner
                ? "Keluar dari sesi " + labelNama + " pada perangkat ini untuk mengganti ID akses?"
                : "Putuskan ID " + labelNama + " dari perangkat ini?\n\nSetelah terputus, ID ini bisa langsung dipakai masuk di perangkat lain.";

            const lanjut = await tampilkanKonfirmasiKeluarAkses(
                judulKonfirmasi,
                pesanKonfirmasi,
                isOwner ? "Ya, Keluar" : "Putuskan & Keluar"
            );
            if (!lanjut) return;

            // Untuk akun staf/admin (terikat slot perangkat), wajib online agar slot benar-benar terlepas di Supabase
            if (!isOwner && (!navigator.onLine || typeof SUPABASE_URL === "undefined")) {
                if (typeof showToast === "function") {
                    showToast("❌ Gagal memutuskan ID: perangkat sedang offline. Sambungkan internet dulu agar ID bisa dipakai di perangkat lain.");
                }
                return;
            }

            const btnGanti = document.querySelector('#page-pengaturan button[onclick*="bukaModalGantiIDAkses"]');
            const origBtnHtml = btnGanti ? btnGanti.innerHTML : "";
            sedangPutusID = true;
            if (btnGanti) {
                btnGanti.disabled = true;
                btnGanti.classList.add("opacity-60", "cursor-not-allowed");
                btnGanti.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Memutuskan...';
            }

            try {
                const nowIso = new Date().toISOString();
                const uid = getUID();
                const sk = getSlotKey();
                const labelSlot = sk === "and" ? "Android" : (sk === "win" ? "Windows" : "Perangkat");

                if (!isOwner && typeof SUPABASE_URL !== "undefined") {
                    const gRes = await fetch(
                        SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kodeAktif) + "&select=*",
                        { headers: hdr() }
                    );
                    if (!gRes.ok) throw new Error("Server menolak pengecekan ID (HTTP " + gRes.status + ")");
                    const rows = await gRes.json();
                    const row = Array.isArray(rows) && rows[0] ? rows[0] : null;

                    if (row) {
                        const slots = parseSlots(row);
                        let adaDiLepas = false;
                        if (slots.win && slots.win.uid === uid) { slots.win = null; adaDiLepas = true; }
                        if (slots.and && slots.and.uid === uid) { slots.and = null; adaDiLepas = true; }
                        if (!adaDiLepas && !isMacBookMasterBypass() && (sk === "win" || sk === "and") && slots[sk]) {
                            slots[sk] = null;
                            adaDiLepas = true;
                        }

                        if (adaDiLepas) {
                            const ser = serSlots(slots);
                            const pRes = await fetch(
                                SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kodeAktif),
                                {
                                    method: "PATCH",
                                    headers: hdr({ Prefer: "return=representation" }),
                                    body: JSON.stringify({
                                        device_uid: ser.device_uid,
                                        device_info: ser.device_info,
                                        last_seen: nowIso,
                                        updated_at: nowIso
                                    })
                                }
                            );
                            if (!pRes.ok) throw new Error("Gagal melepas ikatan perangkat di Supabase (HTTP " + pRes.status + ")");
                        }
                    }
                } else if (isOwner && navigator.onLine && typeof SUPABASE_URL !== "undefined") {
                    await fetch(
                        SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kodeAktif),
                        {
                            method: "PATCH",
                            headers: hdr(),
                            body: JSON.stringify({ last_seen: nowIso, updated_at: nowIso })
                        }
                    ).catch(function () {});
                }

                // Catat aktivitas keluar / putus perangkat ke tabel logs
                if (navigator.onLine && typeof SUPABASE_URL !== "undefined" && typeof SUPABASE_KEY !== "undefined") {
                    fetch(SUPABASE_URL + "/rest/v1/logs", {
                        method: "POST",
                        headers: {
                            apikey: SUPABASE_KEY,
                            Authorization: "Bearer " + SUPABASE_KEY,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify([{
                            id: Date.now() + Math.floor(Math.random() * 1000),
                            action: "KELUAR",
                            module: "AKSES",
                            detail: "Putus & Ganti ID (" + labelNama + ") dari slot " + labelSlot + " jam " + fmtWaktu(nowIso),
                            device: localStorage.getItem("sarimbit_device_id") || getDevInfo(),
                            time: nowIso,
                            synstatus: 1
                        }])
                    }).catch(function () {});
                }

                // Bersihkan seluruh sesi login lokal di perangkat ini
                try {
                    localStorage.removeItem("sarimbit_akses_cache");
                    localStorage.removeItem("sarimbit_akses_kode");
                    sessionStorage.removeItem("sarimbit_app_session_alive");
                    sessionStorage.removeItem("sarimbit_session_kode");
                } catch (e) {}

                simpanSesi(Object.assign({}, BACA_SAJA));

                if (typeof showToast === "function") {
                    showToast(
                        isOwner
                            ? "✅ Sesi " + kodeAktif + " telah keluar dari perangkat ini."
                            : "✅ ID " + kodeAktif + " terputus dari perangkat ini dan siap dipakai di perangkat lain!"
                    );
                }

                bukaModalInputIDAksesBersih();
            } catch (err) {
                if (typeof showToast === "function") {
                    showToast("❌ Gagal memutuskan ID: " + ((err && err.message) ? err.message : "cek koneksi internet"));
                }
            } finally {
                sedangPutusID = false;
                if (btnGanti) {
                    btnGanti.disabled = false;
                    btnGanti.classList.remove("opacity-60", "cursor-not-allowed");
                    btnGanti.innerHTML = origBtnHtml;
                }
            }
        }

        function pasangHookGantiIDPutus() {
            window.bukaModalGantiIDAkses = putuskanDanGantiIDAkses;
        }

        pasangHookGantiIDPutus();
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", pasangHookGantiIDPutus);
        }
        window.addEventListener("load", pasangHookGantiIDPutus);
    })();
    /* GANTI_ID_PUTUS_OTOMATIS_END */


    /* CUSTOM_BOTTOM_BAR_AKSES_START */
    (function () {
      const BB_DEF = ["order", "slip", "rekap"];
      const BB_OPSI = [
        { key: "order", label: "Order", icon: "fa-cart-plus" },
        { key: "slip", label: "Customer", icon: "fa-users" },
        { key: "unduhnota", label: "Nota", icon: "fa-file-invoice", type: "page", target: "unduh-nota.html" },
        { key: "rekap", label: "Rekap", icon: "fa-layer-group" },
        { key: "master", label: "Master", icon: "fa-boxes-stacked" },
        { key: "dashboard", label: "Dashboard", icon: "fa-chart-line" },
        { key: "logistik", label: "Logistik", icon: "fa-truck-fast" },
    { key: 'resimarketplace', label: 'Resi MP', icon: 'fa-receipt', type: 'page', target: 'resi-marketplace.html' },
        { key: "pembukuan", label: "Buku", icon: "fa-book" },
        { key: "stoksacha", label: "Stok", icon: "fa-cubes" },
        { key: "datadouble", label: "Audit", icon: "fa-clone" },
        { key: "pengaturan", label: "Atur", icon: "fa-gear" }
      ];
      function normBB(arr) {
        if (!Array.isArray(arr) || !arr.length) return BB_DEF.slice();
        const valid = BB_OPSI.map(function (x) { return x.key; }), out = [];
        arr.forEach(function (k) {
          const s = String(k || "").trim().toLowerCase();
          if (valid.indexOf(s) !== -1 && out.indexOf(s) === -1 && out.length < 4) out.push(s);
        });
        return out.length ? out : BB_DEF.slice();
      }
      window.__ambilCustomBottomBarCard = function (card) {
        if (!card || !card.dataset || !card.dataset.bottomBar) return null;
        try { return normBB(JSON.parse(card.dataset.bottomBar)); } catch (e) { return null; }
      };
      function renderBoxBB(card, kode, idSafe, isOwn, modeSilvi) {
        const box = card.querySelector('[data-bb-editor="1"]');
        if (!box) return;
        const sel = normBB(window.__ambilCustomBottomBarCard(card));
        card.dataset.bottomBar = JSON.stringify(sel);
        const kodeEnc = encodeURIComponent(kode).replace(/'/g, "%27");
        const chips = BB_OPSI.filter(function (o) { return !(modeSilvi && o.key === "dashboard"); }).map(function (o) {
          const pos = sel.indexOf(o.key), on = pos !== -1;
          return '<button type="button" onclick="toggleChipBottomBarAkses(\'' + idSafe + '\',\'' + o.key + '\')" class="h-7 px-2.5 rounded-full text-[10px] font-black inline-flex items-center gap-1.5 border transition-all active:scale-95 cursor-pointer ' +
            (on ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-600') + '">' +
            (on ? '<span class="w-4 h-4 rounded-full bg-white/25 text-[9px] flex items-center justify-center">' + (pos + 1) + '</span>' : '<i class="fa-solid ' + o.icon + ' text-[9px] opacity-75"></i>') +
            '<span>' + o.label + '</span></button>';
        }).join("");
        const prev = sel.map(function (k, i) {
          const o = BB_OPSI.find(function (x) { return x.key === k; }) || { label: k, icon: "fa-circle" };
          return '<div class="flex-1 min-w-0 py-1 px-1 rounded-full flex flex-col items-center gap-0.5 ' + (i === 0 ? 'bg-blue-600 text-white' : 'text-slate-500') + '"><i class="fa-solid ' + o.icon + ' text-[10px]"></i><span class="text-[8px] font-black truncate max-w-full">' + o.label + '</span></div>';
        }).join("") + '<div class="flex-1 min-w-0 py-1 px-1 rounded-full flex flex-col items-center gap-0.5 text-slate-500"><i class="fa-solid fa-bars text-[10px]"></i><span class="text-[8px] font-black">Lainnya</span></div>';
        box.innerHTML =
          '<div class="flex items-center justify-between gap-2 flex-wrap">' +
            '<div class="flex items-center gap-2"><span class="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-[10px] shrink-0"><i class="fa-solid fa-mobile-screen-button"></i></span>' +
            '<div><div class="text-[11px] font-black text-slate-800">Menu Bar Bawah HP (Custom)</div><div class="text-[9.5px] font-semibold text-slate-400">Pilih 1–4 pintasan sesuai urutan + Lainnya di kanan</div></div></div>' +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" onclick="resetBottomBarAkses(\'' + idSafe + '\')" class="h-7 px-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-[9.5px] font-black cursor-pointer">Reset</button>' +
              '<button type="button" data-btn-simpan-bb="1" onclick="simpanBottomBarIDAkses(\'' + kodeEnc + '\',\'' + idSafe + '\')" class="h-7 px-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[9.5px] font-black shadow-sm active:scale-95 cursor-pointer inline-flex items-center gap-1"><i class="fa-solid fa-check"></i> Simpan Bar</button>' +
            '</div>' +
          '</div>' +
          '<div class="flex flex-wrap gap-1.5 pt-2">' + chips + '</div>' +
          '<div class="pt-2 flex items-center gap-2"><span class="text-[9px] font-black text-slate-400 uppercase shrink-0">Pratinjau:</span><div class="flex-1 max-w-[290px] bg-white border border-slate-200 rounded-full p-1 flex items-center gap-1 shadow-sm">' + prev + '</div></div>';
      }
      window.toggleChipBottomBarAkses = function (idSafe, key) {
        const card = document.getElementById("card-akses-" + idSafe);
        if (!card) return;
        const arr = normBB(window.__ambilCustomBottomBarCard(card)), idx = arr.indexOf(key);
        if (idx !== -1) {
          if (arr.length <= 1) { if (typeof showToast === "function") showToast("⚠️ Minimal 1 menu pintasan."); return; }
          arr.splice(idx, 1);
        } else {
          if (arr.length >= 4) { if (typeof showToast === "function") showToast("⚠️ Maksimal 4 pintasan (+ Lainnya)."); return; }
          arr.push(key);
          // Auto-sinkron: saat chip pintasan (mis. Nota / unduhnota) dipilih, otomatis nyalakan saklar izin menunya
          const cbMenu = card.querySelector('input[data-menu="' + key + '"]');
          if (cbMenu && !cbMenu.disabled && !cbMenu.checked) {
            cbMenu.checked = true;
            if (typeof window.onToggleMenuRowAkses === "function") window.onToggleMenuRowAkses(cbMenu);
          }
        }
        card.dataset.bottomBar = JSON.stringify(arr);
        renderBoxBB(card, card.dataset.bbKode || "", idSafe, card.dataset.bbOwn === "1", isAdminSilvi());
        hmrTandaiKartuDirtyAkses(card, true);
      };
      window.resetBottomBarAkses = function (idSafe) {
        const card = document.getElementById("card-akses-" + idSafe);
        if (!card) return;
        card.dataset.bottomBar = JSON.stringify(BB_DEF.slice());
        renderBoxBB(card, card.dataset.bbKode || "", idSafe, card.dataset.bbOwn === "1", isAdminSilvi());
        hmrTandaiKartuDirtyAkses(card, true);
      };
      window.simpanBottomBarIDAkses = async function (kodeEnc, idSafe) {
        if (!window.cekIzinMenu("kelolaakses") && !isAdminSilvi()) return;
        const kode = decodeURIComponent(kodeEnc);
        const card = document.getElementById("card-akses-" + idSafe);
        const namaKartuBb = card ? String((card.querySelector("h4, .font-black") && card.querySelector("h4, .font-black").textContent) || "") : "";
        if (isAdminSilvi() && !bolehKodeDikelolaSilvi(kode, namaKartuBb)) { if (typeof showToast === "function") showToast("⚠️ Akses terbatas."); return; }
        if (!card) return;
        const arrBaru = normBB(window.__ambilCustomBottomBarCard(card));
        const btn = card.querySelector('[data-btn-simpan-bb="1"]'), orig = btn ? btn.innerHTML : "";
        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>'; }
        try {
          const g = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode) + "&select=izin_menu", { headers: hdr() });
          if (!g.ok) throw new Error();
          const rows = await g.json();
          const izin = (Array.isArray(rows) && rows[0] && rows[0].izin_menu) ? Object.assign({}, rows[0].izin_menu) : { pengaturan: true };
          izin._bottom_bar = arrBaru;
          if (arrBaru.indexOf("unduhnota") !== -1) izin.unduhnota = true;
          const p = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode), {
            method: "PATCH", headers: hdr({ Prefer: "return=representation" }),
            body: JSON.stringify({ izin_menu: izin, updated_at: new Date().toISOString() })
          });
          if (!p.ok) throw new Error();
          if (window.aksesAktif && String(window.aksesAktif.kode_akses || "").toUpperCase() === kode.toUpperCase()) {
            window.aksesAktif.izin_menu = izin;
            try { localStorage.setItem("sarimbit_akses_cache", JSON.stringify(window.aksesAktif)); } catch (e) {}
            if (typeof window.renderBottomBarHmr === "function") window.renderBottomBarHmr();
          }
          if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-check"></i> Tersimpan'; setTimeout(function () { btn.innerHTML = orig; }, 1500); }
          hmrTandaiKartuDirtyAkses(card, false);
          if (typeof showToast === "function") showToast("✅ Menu Bar HP untuk " + kode + " tersimpan!");
        } catch (e) {
          if (btn) { btn.disabled = false; btn.innerHTML = orig; }
          if (typeof showToast === "function") showToast("❌ Gagal menyimpan Menu Bar HP.");
        }
      };
      const origRender = window.renderKelolaAkses;
      if (typeof origRender === "function" && !origRender.__wrappedCustomBB) {
        const wrapped = async function () {
          await origRender.apply(this, arguments);
          try {
            if (!window.cekIzinMenu("kelolaakses") && !isAdminSilvi()) return;
            if (!navigator.onLine || typeof SUPABASE_URL === "undefined") return;
            const res = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?select=kode_akses,role,izin_menu", { headers: hdr() });
            if (!res.ok) return;
            const list = await res.json();
            if (!Array.isArray(list)) return;
            const silvi = isAdminSilvi();
            list.forEach(function (u) {
              const idSafe = String(u.kode_akses || "").replace(/[^a-zA-Z0-9_-]/g, "");
              const card = document.getElementById("card-akses-" + idSafe);
              if (!card) return;
              card.dataset.bottomBar = JSON.stringify(normBB(u.izin_menu && u.izin_menu._bottom_bar));
              card.dataset.bbKode = u.kode_akses;
              card.dataset.bbOwn = u.role === "owner" ? "1" : "0";
              let box = card.querySelector('[data-bb-editor="1"]');
              if (!box) {
                box = document.createElement("div");
                box.dataset.bbEditor = "1";
                box.className = "rounded-2xl border border-blue-200/70 bg-blue-50/40 p-3 space-y-1";
                const sb = card.querySelector('button[onclick*="simpanIzinKaryawan"]');
                const sw = sb ? sb.parentElement : null;
                if (sw && sw.parentElement) sw.parentElement.insertBefore(box, sw);
                else card.appendChild(box);
              }
              renderBoxBB(card, u.kode_akses, idSafe, u.role === "owner", silvi);
            });
          } catch (e) {}
        };
        wrapped.__wrappedCustomBB = true;
        window.renderKelolaAkses = wrapped;
      }
    })();
    /* CUSTOM_BOTTOM_BAR_AKSES_END */


    /* SILVI_HIDE_KELOLA_PEMBARUAN_START */
    (function () {
      function sembunyikanKelolaPembaruanSilvi() {
        const isSilvi = typeof adalahAdminSilvi === "function" && adalahAdminSilvi();
        const pageKelola = document.getElementById("page-kelolaakses");
        if (!pageKelola) return;

        const targetEls = [];
        pageKelola.querySelectorAll("*").forEach(function (el) {
          if (el.id === "wadah-list-kelola-akses" || el.id === "panel-riwayat-masuk-keluar-akses" || el.id === "panel-pertama-masuk-akses") return;
          if (el.closest("#wadah-list-kelola-akses, #panel-riwayat-masuk-keluar-akses, #panel-pertama-masuk-akses")) return;

          const idOrCls = ((el.id || "") + " " + (typeof el.className === "string" ? el.className : "")).toLowerCase();
          const teksLangsung = Array.from(el.childNodes || [])
            .filter(function (n) { return n.nodeType === 3; })
            .map(function (n) { return n.textContent || ""; })
            .join(" ")
            .trim()
            .toLowerCase();

          const cocokIdentitas = /(kelola[-_ ]?pembaruan|kelola[-_ ]?update|ota[-_ ]?update|pembaruan[-_ ]?aplikasi|versi[-_ ]?aplikasi)/.test(idOrCls);
          const cocokTeks = /^(kelola pembaruan|kelola update|pembaruan aplikasi|update aplikasi)$/.test(teksLangsung);

          if (cocokIdentitas || cocokTeks) {
            const box = el.closest("[data-kelola-pembaruan], [id*='pembaruan'], [id*='update'], .glass, .glass-panel, .rounded-2xl, .rounded-3xl") || el;
            if (box && box !== pageKelola && !box.contains(document.getElementById("wadah-list-kelola-akses"))) {
              targetEls.push(box);
            }
          }
        });

        targetEls.forEach(function (box) {
          if (isSilvi) {
            box.classList.add("hidden");
            box.dataset.silviHiddenUpdate = "1";
            box.style.setProperty("display", "none", "important");
          } else if (box.dataset.silviHiddenUpdate === "1") {
            box.classList.remove("hidden");
            delete box.dataset.silviHiddenUpdate;
            box.style.removeProperty("display");
          }
        });
      }

      if (typeof window.sinkronNavKelolaSilvi === "function" && !window.sinkronNavKelolaSilvi.__hideUpdateHooked) {
        const origSinkron = window.sinkronNavKelolaSilvi;
        window.sinkronNavKelolaSilvi = function () {
          const r = origSinkron.apply(this, arguments);
          sembunyikanKelolaPembaruanSilvi();
          return r;
        };
        window.sinkronNavKelolaSilvi.__hideUpdateHooked = true;
      }

      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
          sembunyikanKelolaPembaruanSilvi();
          setTimeout(sembunyikanKelolaPembaruanSilvi, 400);
        });
      } else {
        sembunyikanKelolaPembaruanSilvi();
        setTimeout(sembunyikanKelolaPembaruanSilvi, 400);
      }
      window.addEventListener("load", function () {
        sembunyikanKelolaPembaruanSilvi();
        setTimeout(sembunyikanKelolaPembaruanSilvi, 900);
      });
    })();
    /* SILVI_HIDE_KELOLA_PEMBARUAN_END */

    /* HAPUS_ID_KETIK_ULANG_OWNER_GUARD_START */
    (function () {
      function tampilkanModalKonfirmasiHapusID(kode, nama) {
        return new Promise(function (resolve) {
          if (!document.body) {
            resolve(false);
            return;
          }
          const lama = document.getElementById("hmr-modal-hapus-id-akses");
          if (lama) lama.remove();
          const isDark = document.body.classList.contains("theme-dark") || document.documentElement.classList.contains("theme-dark");
          const cardBg = isDark ? "#1e293b" : "#ffffff";
          const cardBorder = isDark ? "#334155" : "#e2e8f0";
          const titleColor = isDark ? "#f8fafc" : "#0f172a";
          const textColor = isDark ? "#cbd5e1" : "#475569";
          const inpBg = isDark ? "#0f172a" : "#f8fafc";
          const cancelBg = isDark ? "#334155" : "#f1f5f9";
          const cancelColor = isDark ? "#e2e8f0" : "#475569";
          const kodeUpper = String(kode || "").trim().toUpperCase();

          const ov = document.createElement("div");
          ov.id = "hmr-modal-hapus-id-akses";
          ov.setAttribute("role", "dialog");
          ov.setAttribute("aria-modal", "true");
          ov.style.cssText = "position:fixed;inset:0;z-index:265;background:rgba(15,23,42,0.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;";
          ov.innerHTML =
            '<div style="width:100%;max-width:400px;background:' + cardBg + ';border:1px solid ' + cardBorder + ';border-radius:28px;padding:22px 20px;box-shadow:0 24px 60px rgba(15,23,42,0.38);text-align:center;font-family:\'Plus Jakarta Sans\',sans-serif;">' +
              '<div style="width:52px;height:52px;border-radius:999px;margin:0 auto 12px auto;background:#ffe4e6;color:#e11d48;display:flex;align-items:center;justify-content:center;font-size:20px;"><i class="fa-solid fa-triangle-exclamation"></i></div>' +
              '<h3 style="margin:0 0 6px 0;font-size:16px;font-weight:900;color:' + titleColor + ';">Hapus Permanen ID Staf?</h3>' +
              '<p style="margin:0 0 12px 0;font-size:12px;font-weight:600;line-height:1.5;color:' + textColor + ';">Anda akan menghapus akun <b>' + escapeHTML(nama || kodeUpper) + '</b> (<code style="font-weight:900;color:#e11d48;">' + escapeHTML(kodeUpper) + '</code>). Tindakan ini tidak dapat dibatalkan.</p>' +
              '<p style="margin:0 0 8px 0;font-size:11px;font-weight:700;color:' + textColor + ';">Ketik ulang ID <b style="color:#e11d48;">' + escapeHTML(kodeUpper) + '</b> untuk mengaktifkan tombol hapus:</p>' +
              '<input type="text" id="hmr-inp-konf-hapus-id" autocomplete="off" placeholder="Ketik ' + escapeHTML(kodeUpper) + '" style="width:100%;height:44px;border-radius:999px;border:1.5px solid ' + cardBorder + ';background:' + inpBg + ';color:' + titleColor + ';text-align:center;font-size:13px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;outline:none;margin-bottom:14px;padding:0 16px;box-sizing:border-box;">' +
              '<div style="display:flex;gap:10px;">' +
                '<button type="button" id="hmr-btn-hapus-id-batal" style="flex:1;height:44px;border-radius:999px;border:1px solid ' + cardBorder + ';background:' + cancelBg + ';color:' + cancelColor + ';font-size:12px;font-weight:800;cursor:pointer;">Batal</button>' +
                '<button type="button" id="hmr-btn-hapus-id-ok" disabled style="flex:1.3;height:44px;border-radius:999px;border:none;background:#e11d48;color:#ffffff;font-size:12px;font-weight:900;cursor:not-allowed;opacity:0.45;transition:opacity 0.15s ease;">Hapus Permanen</button>' +
              '</div>' +
            '</div>';

          const selesai = function (hasil) {
            try { ov.remove(); } catch (e) {}
            document.removeEventListener("keydown", onEsc);
            resolve(hasil);
          };
          const onEsc = function (ev) { if (ev.key === "Escape") selesai(false); };
          ov.addEventListener("click", function (ev) { if (ev.target === ov) selesai(false); });
          document.addEventListener("keydown", onEsc);
          document.body.appendChild(ov);

          const inp = document.getElementById("hmr-inp-konf-hapus-id");
          const btnB = document.getElementById("hmr-btn-hapus-id-batal");
          const btnO = document.getElementById("hmr-btn-hapus-id-ok");
          const syncBtn = function () {
            const cocok = inp && String(inp.value || "").trim().toUpperCase() === kodeUpper;
            if (btnO) {
              btnO.disabled = !cocok;
              btnO.style.opacity = cocok ? "1" : "0.45";
              btnO.style.cursor = cocok ? "pointer" : "not-allowed";
            }
          };
          if (inp) {
            inp.addEventListener("input", syncBtn);
            inp.addEventListener("keydown", function (ev) {
              if (ev.key === "Enter" && btnO && !btnO.disabled) { ev.preventDefault(); selesai(true); }
            });
            setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
          }
          if (btnB) btnB.onclick = function () { selesai(false); };
          if (btnO) btnO.onclick = function () { if (!btnO.disabled) selesai(true); };
        });
      }

      window.hapusIDAkses = async function (kodeEnc, nama) {
        if (!window.cekIzinMenu("kelolaakses") || isAdminSilvi()) {
          if (typeof showToast === "function") showToast("⛔ Hanya Owner yang dapat menghapus ID akses.");
          return false;
        }
        const kode = decodeURIComponent(String(kodeEnc || "")).trim();
        if (!kode) return false;
        const idSafe = kode.replace(/[^a-zA-Z0-9_-]/g, "");
        const card = document.getElementById("card-akses-" + idSafe);
        if (card && (card.dataset.kaOwner === "1" || String(card.dataset.kaRole || "").toLowerCase() === "owner")) {
          if (typeof showToast === "function") showToast("⛔ Akun Owner dilindungi dan tidak dapat dihapus!");
          return false;
        }
        const activeOwnKode = (window.aksesAktif && String(window.aksesAktif.role || "").toLowerCase() === "owner")
          ? String(window.aksesAktif.kode_akses || "").trim().toUpperCase()
          : "";
        if (activeOwnKode && kode.toUpperCase() === activeOwnKode) {
          if (typeof showToast === "function") showToast("⛔ Akun Owner aktif tidak dapat dihapus!");
          return false;
        }

        // Cek server lebih dulu sebelum membuka modal agar role Owner di DB 100% kebal hapus
        try {
          if (navigator.onLine && typeof SUPABASE_URL !== "undefined") {
            const chkRes = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode) + "&select=kode_akses,role,nama", { headers: hdr() });
            if (chkRes.ok) {
              const rows = await chkRes.json().catch(function () { return []; });
              if (Array.isArray(rows) && rows[0] && String(rows[0].role || "").trim().toLowerCase() === "owner") {
                if (typeof showToast === "function") showToast("⛔ Akun Owner dilindungi dan tidak dapat dihapus!");
                return false;
              }
            }
          }
        } catch (eChk) {}

        const okHapus = await tampilkanModalKonfirmasiHapusID(kode, nama || kode);
        if (!okHapus) return false;

        try {
          const res = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode) + "&role=neq.owner", {
            method: "DELETE",
            headers: hdr({ Prefer: "return=representation" })
          });
          if (!res.ok) throw new Error("HTTP " + res.status);
          const deleted = await res.json().catch(function () { return []; });
          if (!Array.isArray(deleted) || deleted.length === 0) {
            if (typeof showToast === "function") showToast("⛔ Penghapusan ditolak (akun Owner atau ID tidak ditemukan).");
            return false;
          }
          if (typeof showToast === "function") showToast("🗑️ ID " + kode + " berhasil dihapus.");
          const __m = document.querySelector("main"), __sc = __m ? __m.scrollTop : 0;
          await window.renderKelolaAkses(false, true);
          if (__m) requestAnimationFrame(function () { __m.scrollTop = __sc; });
          return true;
        } catch (e) {
          if (typeof showToast === "function") showToast("❌ Gagal menghapus ID.");
          return false;
        }
      };
    })();
    /* HAPUS_ID_KETIK_ULANG_OWNER_GUARD_END */

})();
