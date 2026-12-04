(function () {
    const MENU_LIST = [
        { key: "order", label: "Input Order" },
        { key: "master", label: "Master Barang" },
        { key: "rekap", label: "Rekap Barang" },
        { key: "slip", label: "Rincian Customer" },
        { key: "dashboard", label: "Dashboard" },
        { key: "logistik", label: "Logistik" },
        { key: "pembukuan", label: "Pembukuan" },
        { key: "datadouble", label: "Audit Data Ganda" },
        { key: "stoksacha", label: "Stok Sacha" },
        { key: "dashboardsumber", label: "Sumber" },
        { key: "notif", label: "Log Aktivitas" },
        { key: "pengaturan", label: "Pengaturan" }
    ];

    const AKSI_LIST = [
        { key: "simpan_order", label: "Input / Simpan Order" },
        { key: "edit_order", label: "Edit Order" },
        { key: "hapus_data", label: "Hapus Data" },
        { key: "kelola_keuangan", label: "Ongkir, Kurir & Bayar" },
        { key: "kelola_master", label: "Kelola Master" },
        { key: "setor_rekap", label: "Setor Barang" },
        { key: "ceklis_pabrik", label: "Ceklis Pabrik" },
        { key: "unduh", label: "Unduh & Cetak" },
        { key: "arsip", label: "Arsip Sarimbit" }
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

                const mChips = MENU_LIST.map(function (m) {
                    const chk = (isOwn || mObj[m.key] === true || m.key === "pengaturan") ? "checked" : "";
                    const dis = (isOwn || m.key === "pengaturan") ? "disabled" : "";
                    return '<label class="' + (dis ? "opacity-65 cursor-not-allowed" : "cursor-pointer") + '"><input type="checkbox" data-menu="' + m.key + '" ' + chk + " " + dis + ' class="peer sr-only"><div class="h-8 px-2.5 rounded-full border border-slate-200 bg-white text-slate-500 text-[10.5px] font-bold flex items-center justify-center text-center transition-all peer-checked:bg-gradient-to-r peer-checked:from-indigo-600 peer-checked:to-blue-500 peer-checked:text-white peer-checked:border-transparent peer-checked:shadow-sm select-none">' + m.label + "</div></label>";
                }).join("");

                const aChips = AKSI_LIST.map(function (ak) {
                    const val = (ak.key === "ceklis_pabrik" && typeof aObj.ceklis_pabrik === "undefined") ? (aObj.setor_rekap === true) : (aObj[ak.key] === true);
                    const chk = (isOwn || val) ? "checked" : "";
                    const dis = isOwn ? "disabled" : "";
                    return '<label class="' + (dis ? "opacity-65 cursor-not-allowed" : "cursor-pointer") + '"><input type="checkbox" data-aksi="' + ak.key + '" ' + chk + " " + dis + ' class="peer sr-only"><div class="h-8 px-2.5 rounded-full border border-slate-200 bg-white text-slate-500 text-[10.5px] font-bold flex items-center justify-center text-center transition-all peer-checked:bg-gradient-to-r peer-checked:from-emerald-600 peer-checked:to-teal-500 peer-checked:text-white peer-checked:border-transparent peer-checked:shadow-sm select-none">' + ak.label + "</div></label>";
                }).join("");

                const btnLepasWin = (!isOwn && s.win) ? '<button type="button" onclick="lepasPerangkatAkses(\'' + kodeEnc + '\', \'' + namaJs + '\', \'win\')" class="h-8 px-3 rounded-full bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 text-[10px] font-black transition-all flex items-center gap-1"><i class="fa-solid fa-link-slash"></i> Lepas Windows</button>' : "";
                const btnLepasAnd = (!isOwn && s.and) ? '<button type="button" onclick="lepasPerangkatAkses(\'' + kodeEnc + '\', \'' + namaJs + '\', \'and\')" class="h-8 px-3 rounded-full bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white border border-amber-200 text-[10px] font-black transition-all flex items-center gap-1"><i class="fa-solid fa-link-slash"></i> Lepas Android</button>' : "";
                const btnStaf = !isOwn ? '<label class="inline-flex items-center gap-1.5 cursor-pointer bg-slate-50 px-3 h-8 rounded-full border border-slate-200"><input type="checkbox" data-aktif="1" ' + (u.aktif !== false ? "checked" : "") + ' class="accent-emerald-600 w-3.5 h-3.5"><span class="text-[10px] font-black text-slate-600 uppercase">Aktif</span></label><button type="button" onclick="hapusIDAkses(\'' + kodeEnc + '\', \'' + namaJs + '\')" title="Hapus ID" class="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-200 flex items-center justify-center text-xs"><i class="fa-solid fa-trash-can"></i></button>' : "";

                const bodyCard = !isOwn
                    ? '<div class="space-y-3"><div><div class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Izin Menu yang Bisa Diakses</div><div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">' + mChips + '</div></div><div><div class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Izin Tombol & Aksi</div><div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">' + aChips + '</div></div><div class="flex justify-end pt-1"><button type="button" onclick="simpanIzinKaryawan(\'' + kodeEnc + '\', \'' + idSafe + '\')" class="px-5 h-9 rounded-full bg-slate-800 hover:bg-indigo-600 text-white font-black text-[10.5px] uppercase tracking-wider shadow-sm active:scale-95 transition-all flex items-center gap-1.5"><i class="fa-solid fa-floppy-disk"></i> Simpan Izin</button></div></div>'
                    : '<div class="text-[11px] font-semibold text-indigo-600 bg-indigo-50/70 px-4 py-2.5 rounded-2xl border border-indigo-100"><i class="fa-solid fa-crown mr-1.5"></i> Akun Owner memiliki akses penuh ke seluruh menu serta Kelola Akses Tim.</div>';

                return '<div id="card-akses-' + idSafe + '" class="bg-white/85 backdrop-blur-md p-4 md:p-5 rounded-[1.8rem] border border-white shadow-[0_6px_24px_rgba(0,0,0,0.04)] space-y-4"><div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3.5"><div class="flex items-start gap-3 min-w-0"><div class="w-10 h-10 rounded-full ' + (isOwn ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600") + ' flex items-center justify-center font-black text-sm shrink-0">' + escapeHTML((u.nama || "?").charAt(0).toUpperCase()) + '</div><div class="min-w-0"><div class="flex items-center gap-2 flex-wrap"><span class="font-black text-sm md:text-base text-slate-800">' + escapeHTML(u.nama) + '</span><span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 tracking-wider">' + escapeHTML(u.kode_akses) + "</span>" + (isOwn ? '<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-800 uppercase">Owner</span>' : "") + '</div><div class="flex items-center gap-1.5 flex-wrap mt-1.5"><span class="text-[11px] font-semibold text-slate-500 mr-1">' + escapeHTML(u.jabatan || "-") + "</span>" + stDev + '</div></div></div><div class="flex items-center gap-1.5 flex-wrap">' + btnLepasWin + btnLepasAnd + btnStaf + "</div></div>" + bodyCard + "</div>";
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
            window.renderKelolaAkses(false);
        } catch (e) {
            if (typeof showToast === "function") showToast("Gagal melepas perangkat.");
        }
    };
})();
