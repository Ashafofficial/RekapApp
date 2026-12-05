(function () {
    const MENU_ROWS = [
        { key: "order", label: "Input Order", icon: "fa-cart-plus", actions: [{ key: "simpan_order", label: "Input / Simpan Order" }] },
        { key: "master", label: "Master Barang", icon: "fa-box-open", actions: [{ key: "kelola_master", label: "Tambah / Edit / Import Master" }] },
        { key: "rekap", label: "Rekap Barang", icon: "fa-list-check", actions: [{ key: "setor_rekap", label: "Setor Barang" }, { key: "ceklis_pabrik", label: "Ceklis Pabrik" }] },
        { key: "slip", label: "Rincian Customer", icon: "fa-users", actions: [{ key: "edit_order", label: "Edit Order" }, { key: "kelola_keuangan", label: "Ongkir, Kurir & Bayar" }, { key: "arsip", label: "Arsip Sarimbit" }] },
        { key: "dashboard", label: "Dashboard", icon: "fa-chart-line", actions: [] },
        { key: "logistik", label: "Logistik", icon: "fa-truck-fast", actions: [] },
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
        izin_menu: { order: false, master: true, rekap: true, slip: true, dashboard: false, logistik: false, pembukuan: false, datadouble: false, stoksacha: false, dashboardsumber: true, notif: false, pengaturan: true },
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
            "Content-Type": "application/json",
            "x-sacha-token": typeof tokenPerangkat !== "undefined" ? tokenPerangkat : ""
        }, extra || {});
    }

    function simpanSesi(profil) {
        window.aksesAktif = profil;
        localStorage.setItem("sarimbit_akses_cache", JSON.stringify(profil));
        localStorage.setItem("sarimbit_akses_kode", profil.kode_akses || "");
        localStorage.setItem("sarimbit_device_id", (profil.nama || "TAMU (BACA SAJA)").toUpperCase());
        if (typeof window.terapkanHakAksesKeUI === "function") window.terapkanHakAksesKeUI();
    }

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
        if (!tr) return;
        const box = tr.querySelector("[data-rincian-box]");
        if (box) box.classList.toggle("opacity-45", !cb.checked);
        if (!cb.checked) {
            tr.querySelectorAll("input[data-aksi]").forEach(function (sub) {
                if (sub.checked) { sub.checked = false; syncLabelSaklar(sub, "emerald"); }
            });
        }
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
    };

    window.verifikasiIDAkses = async function (kodeInput, isManualLogin) {
        const kode = String(kodeInput || "").trim().toUpperCase();
        if (!kode) { simpanSesi(BACA_SAJA); return { ok: false, pesan: "Harap ketik ID akses Anda terlebih dahulu." }; }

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

            if (!isOwner) {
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
                } else if (cur && cur.uid === uid) {
                    cur.last_seen = now;
                    if (!cur.first_login_at) cur.first_login_at = row.first_login_at || now;
                    const ser = serSlots(slots);
                    fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode), {
                        method: "PATCH",
                        headers: hdr(),
                        body: JSON.stringify({ device_uid: ser.device_uid, device_info: ser.device_info, first_login_at: row.first_login_at || now, last_seen: now })
                    }).catch(function () {});
                }
            } else {
                fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?kode_akses=eq." + encodeURIComponent(kode), {
                    method: "PATCH",
                    headers: hdr(),
                    body: JSON.stringify(!row.first_login_at ? { first_login_at: now, device_info: row.device_info || getDevInfo(), last_seen: now } : { last_seen: now })
                }).catch(function () {});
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

    window.renderKelolaAkses = async function (tampilNotif) {
        if (!window.cekIzinMenu("kelolaakses")) return;
        const wadah = document.getElementById("wadah-list-kelola-akses");
        if (!wadah) return;
        if (!navigator.onLine) { wadah.innerHTML = '<div class="py-12 text-center text-rose-500 font-bold text-xs">Anda sedang offline. Sambungkan internet untuk mengelola akses tim.</div>'; return; }

        wadah.innerHTML = '<div class="py-16 text-center text-slate-400 font-bold animate-pulse"><i class="fa-solid fa-circle-notch fa-spin text-3xl mb-3 block text-indigo-500"></i>Memuat data akses dari Supabase...</div>';

        try {
            const res = await fetch(SUPABASE_URL + "/rest/v1/akses_perangkat?select=*&order=role.asc,nama.asc", { headers: hdr() });
            if (!res.ok) throw new Error("Gagal");
            const list = await res.json();
            list.sort(function (a, b) {
                if (a.role === "owner" && b.role !== "owner") return -1;
                if (b.role === "owner" && a.role !== "owner") return 1;
                return String(a.nama || "").localeCompare(String(b.nama || ""));
            });

            let slotTerikat = 0;
            list.forEach(function (x) { if (x.role !== "owner") { const s = parseSlots(x); if (s.win) slotTerikat++; if (s.and) slotTerikat++; } });
            document.getElementById("stat-aks-total").innerText = list.length;
            document.getElementById("stat-aks-terikat").innerText = slotTerikat;
            document.getElementById("stat-aks-aktif").innerText = list.filter(function (x) { return x.aktif !== false; }).length;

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
                const isOwn = u.role === "owner";
                const idSafe = String(u.kode_akses).replace(/[^a-zA-Z0-9_-]/g, "");
                const kodeEnc = encodeURIComponent(u.kode_akses).replace(/'/g, "%27");
                const namaJs = escapeHTML(u.nama || "").replace(/'/g, "\\'");
                const mObj = u.izin_menu || {};
                const aObj = u.izin_aksi || {};
                const s = parseSlots(u);

                const bWin = s.win
                    ? '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-black bg-sky-50 text-sky-700 border border-sky-200"><i class="fa-brands fa-windows mr-1"></i>Windows (' + String(s.win.uid).slice(-5) + ")</span>"
                    : '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-100 text-slate-400 border border-slate-200"><i class="fa-brands fa-windows mr-1"></i>Windows: Kosong</span>';
                const bAnd = s.and
                    ? '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200"><i class="fa-brands fa-android mr-1"></i>Android (' + String(s.and.uid).slice(-5) + ")</span>"
                    : '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-100 text-slate-400 border border-slate-200"><i class="fa-brands fa-android mr-1"></i>Android: Kosong</span>';
                const stDev = isOwn ? '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">Multi Perangkat</span>' : (bWin + " " + bAnd);

                const btnLepasWin = (!isOwn && s.win) ? '<button type="button" onclick="lepasPerangkatAkses(\'' + kodeEnc + '\', \'' + namaJs + '\', \'win\')" class="h-8 px-3 rounded-full bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 text-[10px] font-black transition-all flex items-center gap-1"><i class="fa-solid fa-link-slash"></i> Lepas Windows</button>' : "";
                const btnLepasAnd = (!isOwn && s.and) ? '<button type="button" onclick="lepasPerangkatAkses(\'' + kodeEnc + '\', \'' + namaJs + '\', \'and\')" class="h-8 px-3 rounded-full bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white border border-amber-200 text-[10px] font-black transition-all flex items-center gap-1"><i class="fa-solid fa-link-slash"></i> Lepas Android</button>' : "";
                const swAktif = !isOwn ? '<div class="inline-flex items-center gap-2 bg-slate-50 px-3 h-8 rounded-full border border-slate-200"><span class="text-[9.5px] font-black text-slate-500 uppercase">Status</span>' + buatSaklarHTML('data-aktif="1" onchange="if(this.closest(\'label\')){var sp=this.closest(\'label\').querySelector(\'[data-sw-lbl]\');if(sp){sp.textContent=this.checked?\'ON\':\'OFF\';sp.className=\'text-[9.5px] font-black uppercase w-6 text-left \'+(this.checked?\'text-emerald-600\':\'text-slate-400\');}}"', u.aktif !== false, false, "emerald") + '</div><button type="button" onclick="hapusIDAkses(\'' + kodeEnc + '\', \'' + namaJs + '\')" title="Hapus ID" class="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-200 flex items-center justify-center text-xs"><i class="fa-solid fa-trash-can"></i></button>' : "";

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

                    return '<tr class="hover:bg-slate-50/70 transition-colors">' +
                        '<td class="px-3.5 py-2.5 align-top whitespace-nowrap"><div class="flex items-center gap-2"><span class="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] shrink-0"><i class="fa-solid ' + m.icon + '"></i></span><span class="font-bold text-slate-800 text-xs">' + m.label + "</span></div></td>" +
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
                    ? '<div class="space-y-3">' +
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
                        '<div class="flex justify-end pt-1"><button type="button" onclick="simpanIzinKaryawan(\'' + kodeEnc + '\', \'' + idSafe + '\')" class="px-5 h-9 rounded-full bg-slate-800 hover:bg-indigo-600 text-white font-black text-[10.5px] uppercase tracking-wider shadow-sm active:scale-95 transition-all flex items-center gap-1.5"><i class="fa-solid fa-floppy-disk"></i> Simpan Izin</button></div>' +
                    "</div>"
                    : '<div class="text-[11px] font-semibold text-indigo-600 bg-indigo-50/70 px-4 py-2.5 rounded-2xl border border-indigo-100"><i class="fa-solid fa-crown mr-1.5"></i> Akun Owner memiliki akses penuh ke seluruh menu serta Kelola Akses Tim.</div>';

                return '<div id="card-akses-' + idSafe + '" class="bg-white/85 backdrop-blur-md p-4 md:p-5 rounded-[1.8rem] border border-white shadow-[0_6px_24px_rgba(0,0,0,0.04)] space-y-4"><div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3.5"><div class="flex items-start gap-3 min-w-0"><div class="w-10 h-10 rounded-full ' + (isOwn ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600") + ' flex items-center justify-center font-black text-sm shrink-0">' + escapeHTML((u.nama || "?").charAt(0).toUpperCase()) + '</div><div class="min-w-0"><div class="flex items-center gap-2 flex-wrap"><span class="font-black text-sm md:text-base text-slate-800">' + escapeHTML(u.nama) + '</span><span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 tracking-wider">' + escapeHTML(u.kode_akses) + "</span>" + (isOwn ? '<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-800 uppercase">Owner</span>' : "") + '</div><div class="flex items-center gap-1.5 flex-wrap mt-1.5"><span class="text-[11px] font-semibold text-slate-500 mr-1">' + escapeHTML(u.jabatan || "-") + "</span>" + stDev + '</div></div></div><div class="flex items-center gap-1.5 flex-wrap">' + btnLepasWin + btnLepasAnd + swAktif + "</div></div>" + bodyCard + "</div>";
            }).join("");

            if (tampilNotif && typeof showToast === "function") showToast("Daftar akses tersinkronisasi.");
        } catch (err) {
            wadah.innerHTML = '<div class="py-12 text-center text-rose-500 font-bold text-xs">Gagal memuat tabel akses_perangkat.</div>';
        }
    };

    window.lepasPerangkatAkses = async function (kodeEnc, nama, targetSlot) {
        if (!window.cekIzinMenu("kelolaakses")) return;
        const kode = decodeURIComponent(kodeEnc);
        const slot = targetSlot || "all";
        const lbl = slot === "win" ? "Windows" : (slot === "and" ? "Android" : "semua perangkat");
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
            const __m = document.querySelector("main"), __sc = __m ? __m.scrollTop : 0; await window.renderKelolaAkses(false); if (__m) requestAnimationFrame(function () { __m.scrollTop = __sc; });
        } catch (e) {
            if (typeof showToast === "function") showToast("Gagal melepas perangkat.");
        }
    };

    window.simpanIzinKaryawan = async function (kodeEnc, idSafe) {
        if (!window.cekIzinMenu("kelolaakses")) return;
        const kode = decodeURIComponent(kodeEnc);
        const card = document.getElementById("card-akses-" + idSafe);
        if (!card) return;

        const izin_menu = {};
        card.querySelectorAll("input[data-menu]").forEach(function (cb) { izin_menu[cb.dataset.menu] = cb.checked; });
        izin_menu.pengaturan = true;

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
})();
