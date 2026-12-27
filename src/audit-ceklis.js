(function () {
    const KEY_BOOL = "DataCeklisPabrik";
    const KEY_QTY = "DataCeklisPabrikQty";
    const SIZE_ORDER = ["xxs", "xs", "s", "m", "l", "xl", "xxl", "2xl", "3xl", "4xl", "5xl", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "14"];

    let auditItemsAll = [];
    let auditFilterStatus = "semua";
    let auditSearchText = "";
    let auditDirtyRekap = false;

    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
        });
    }

    function readJson(k) {
        try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) { return {}; }
    }

    function getQtyTersimpan(key, target, mapQty, mapBool) {
        if (mapQty && Object.prototype.hasOwnProperty.call(mapQty, key)) {
            const n = Number(mapQty[key]);
            if (!isNaN(n)) return Math.max(0, Math.min(target, n));
        }
        if (mapBool && mapBool[key] === true) return target;
        return 0;
    }

    function simpanQtyItem(key, qtyBaru, target) {
        const cleanQty = Math.max(0, Math.min(target, Math.floor(Number(qtyBaru) || 0)));
        const mapQty = readJson(KEY_QTY);
        const mapBool = readJson(KEY_BOOL);

        if (cleanQty > 0) mapQty[key] = cleanQty;
        else delete mapQty[key];

        if (cleanQty >= target && target > 0) mapBool[key] = true;
        else delete mapBool[key];

        localStorage.setItem(KEY_QTY, JSON.stringify(mapQty));
        localStorage.setItem(KEY_BOOL, JSON.stringify(mapBool));
        window.__hmrCacheCeklis = null;
        auditDirtyRekap = true;
        return cleanQty;
    }

    function kumpulkanItemAudit() {
        const fTglMulai = document.getElementById("filter-tgl-mulai-rekap")?.value || "";
        const fTglAkhir = document.getElementById("filter-tgl-akhir-rekap")?.value || "";
        const fSarimbit = document.getElementById("filter-sarimbit-rekap")?.value || "";
        const fVarian = document.getElementById("filter-varian-rekap")?.value || "";
        const fBarang = document.getElementById("filter-barang-rekap")?.value || "";
        const fSize = document.getElementById("filter-size-rekap")?.value || "";

        const cocok = function (a, b) {
            if (typeof window.cocokFilterTeks === "function") return window.cocokFilterTeks(a, b);
            return !b || String(a || "").replace(/\s+/g, " ").trim().toLowerCase() === String(b || "").replace(/\s+/g, " ").trim().toLowerCase();
        };

        const sumber = (typeof orderData !== "undefined" && Array.isArray(orderData)) ? orderData : [];
        const map = {};

        for (let i = 0; i < sumber.length; i++) {
            const o = sumber[i];
            if (!o) continue;
            if (o.syncstatus === -1 || String(o.syncstatus) === "-1") continue;
            if (o.isArchived === true || o.isarchived === true) continue;
            if (fTglMulai || fTglAkhir) {
                const tglOrder = new Date(o.tanggal);
                if (isNaN(tglOrder.getTime())) continue;
                if (fTglMulai && tglOrder < new Date(fTglMulai).setHours(0, 0, 0, 0)) continue;
                if (fTglAkhir && tglOrder > new Date(fTglAkhir).setHours(23, 59, 59, 999)) continue;
            }
            if (fSarimbit && !cocok(o.sarimbit, fSarimbit)) continue;
            if (fVarian && !cocok(o.varian, fVarian)) continue;
            if (fBarang && !cocok(o.barang, fBarang)) continue;
            if (fSize && !cocok(o.size, fSize)) continue;

            const key = (o.sarimbit || "") + " - " + (o.barang || "") + "||" + (o.varian || "") + "||" + (o.size || "");
            if (!map[key]) {
                map[key] = {
                    key: key,
                    sarimbit: String(o.sarimbit || "-").replace(/\s+/g, " ").trim(),
                    barang: String(o.barang || "-").replace(/\s+/g, " ").trim(),
                    varian: String(o.varian || "-").replace(/\s+/g, " ").trim(),
                    size: String(o.size || "-").replace(/\s+/g, " ").trim(),
                    target: 0
                };
            }
            map[key].target += Number(o.jumlah) || 0;
        }

        const mapQty = readJson(KEY_QTY);
        const mapBool = readJson(KEY_BOOL);
        const list = Object.values(map).filter(function (x) { return x.target > 0; }).map(function (it) {
            const ada = getQtyTersimpan(it.key, it.target, mapQty, mapBool);
            const kurang = Math.max(0, it.target - ada);
            const status = ada >= it.target ? "lengkap" : (ada > 0 ? "sebagian" : "belum");
            return Object.assign(it, { ada: ada, kurang: kurang, status: status });
        });

        list.sort(function (a, b) {
            const pA = a.sarimbit + " - " + a.barang;
            const pB = b.sarimbit + " - " + b.barang;
            if (pA !== pB) return pA.localeCompare(pB);
            if (a.varian !== b.varian) return a.varian.localeCompare(b.varian);
            const iA = SIZE_ORDER.indexOf(a.size.toLowerCase());
            const iB = SIZE_ORDER.indexOf(b.size.toLowerCase());
            return (iA === -1 ? 99 : iA) - (iB === -1 ? 99 : iB);
        });

        return list;
    }

    function siapkanToolbarDanFooter() {
        const modal = document.getElementById("modalKonfirmasiCeklis");
        if (!modal) return;

        // Tampilkan teks PDF juga di HP pada tombol unduh header
        const btnPdfHead = modal.querySelector('button[onclick*="exportCeklisPDF"]');
        if (btnPdfHead) {
            btnPdfHead.innerHTML = '<i class="fa-solid fa-file-pdf text-rose-500"></i> <span>PDF</span>';
        }

        // Pasang toolbar filter & pencarian tepat di bawah Progress Bar
        const wadah = document.getElementById("wadah-list-ceklis-modal");
        if (wadah && !document.getElementById("audit-ceklis-toolbar")) {
            const bar = document.createElement("div");
            bar.id = "audit-ceklis-toolbar";
            bar.className = "px-4 md:px-6 py-2.5 bg-white/35 border-b border-white/50 flex flex-col gap-2 shrink-0";
            bar.innerHTML =
                '<div class="flex items-center gap-1.5 flex-wrap">' +
                    '<button type="button" data-af="semua" onclick="setFilterAuditCeklis(\'semua\')" class="h-7 px-3 rounded-full text-[10px] font-black transition-all bg-slate-800 text-white shadow-sm">Semua (<span id="af-cnt-semua">0</span>)</button>' +
                    '<button type="button" data-af="kurang" onclick="setFilterAuditCeklis(\'kurang\')" class="h-7 px-3 rounded-full text-[10px] font-black transition-all bg-white/80 text-rose-600 border border-rose-200">Kurang (<span id="af-cnt-kurang">0</span>)</button>' +
                    '<button type="button" data-af="sebagian" onclick="setFilterAuditCeklis(\'sebagian\')" class="h-7 px-3 rounded-full text-[10px] font-black transition-all bg-white/80 text-amber-700 border border-amber-200">Sebagian (<span id="af-cnt-sebagian">0</span>)</button>' +
                    '<button type="button" data-af="lengkap" onclick="setFilterAuditCeklis(\'lengkap\')" class="h-7 px-3 rounded-full text-[10px] font-black transition-all bg-white/80 text-emerald-700 border border-emerald-200">Lengkap (<span id="af-cnt-lengkap">0</span>)</button>' +
                "</div>" +
                '<div class="relative">' +
                    '<i class="fa-solid fa-search text-slate-400 text-[10px] absolute left-3.5 top-1/2 -translate-y-1/2"></i>' +
                    '<input type="text" id="input-cari-audit-ceklis" oninput="cariAuditCeklis(this.value)" placeholder="Cari barang, warna, atau size..." class="w-full h-8 pl-8 pr-3 rounded-full bg-white/80 border border-white/80 text-[11px] font-bold text-slate-700 outline-none focus:bg-white focus:border-indigo-400 shadow-sm">' +
                "</div>";
            wadah.parentNode.insertBefore(bar, wadah);
        }

        // Pasang tombol Unduh Laporan PDF berdampingan dengan Tutup di footer
        const btnTutupFoot = modal.querySelector('div.border-t button[onclick*="tutupModalCeklis"]');
        if (btnTutupFoot && !document.getElementById("btn-footer-pdf-ceklis")) {
            const foot = btnTutupFoot.parentNode;
            foot.className = "p-4 md:p-5 bg-transparent border-t border-white/50 flex items-center gap-2.5 shrink-0";
            foot.innerHTML =
                '<button type="button" id="btn-footer-pdf-ceklis" onclick="exportCeklisPDF()" class="flex-1 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-full font-black text-xs md:text-sm transition-all active:scale-95 shadow-md flex items-center justify-center gap-2">' +
                    '<i class="fa-solid fa-file-pdf"></i> <span>Laporan PDF</span>' +
                "</button>" +
                '<button type="button" onclick="tutupModalCeklis()" class="flex-1 py-3.5 bg-gradient-to-r from-slate-700/95 to-slate-800/95 text-white rounded-full font-black text-xs md:text-sm hover:from-slate-800 hover:to-slate-900 transition-all active:scale-95 shadow-md border border-slate-500/50 flex items-center justify-center gap-2">' +
                    '<i class="fa-solid fa-check"></i> <span>Tutup</span>' +
                "</button>";
        }
    }

    function updateProgressDanFilterUI() {
        let totalPcs = 0, adaPcs = 0;
        let cntLengkap = 0, cntSebagian = 0, cntBelum = 0;

        for (let i = 0; i < auditItemsAll.length; i++) {
            const it = auditItemsAll[i];
            totalPcs += it.target;
            adaPcs += it.ada;
            if (it.status === "lengkap") cntLengkap++;
            else if (it.status === "sebagian") cntSebagian++;
            else cntBelum++;
        }

        const pct = totalPcs > 0 ? Math.round((adaPcs / totalPcs) * 100) : 0;
        const teksProg = document.getElementById("teks-progres-modal");
        const barProg = document.getElementById("bar-progres-modal");
        if (teksProg) teksProg.innerText = adaPcs + " / " + totalPcs + " Pcs (" + pct + "%) - " + cntLengkap + "/" + auditItemsAll.length + " Item";
        if (barProg) barProg.style.width = pct + "%";

        const setTxt = function (id, val) { const el = document.getElementById(id); if (el) el.innerText = String(val); };
        setTxt("af-cnt-semua", auditItemsAll.length);
        setTxt("af-cnt-kurang", cntBelum + cntSebagian);
        setTxt("af-cnt-sebagian", cntSebagian);
        setTxt("af-cnt-lengkap", cntLengkap);

        const styles = {
            semua: { on: "h-7 px-3 rounded-full text-[10px] font-black transition-all bg-slate-800 text-white shadow-sm", off: "h-7 px-3 rounded-full text-[10px] font-black transition-all bg-white/80 text-slate-600 border border-slate-200" },
            kurang: { on: "h-7 px-3 rounded-full text-[10px] font-black transition-all bg-rose-600 text-white shadow-sm", off: "h-7 px-3 rounded-full text-[10px] font-black transition-all bg-white/80 text-rose-600 border border-rose-200" },
            sebagian: { on: "h-7 px-3 rounded-full text-[10px] font-black transition-all bg-amber-500 text-white shadow-sm", off: "h-7 px-3 rounded-full text-[10px] font-black transition-all bg-white/80 text-amber-700 border border-amber-200" },
            lengkap: { on: "h-7 px-3 rounded-full text-[10px] font-black transition-all bg-emerald-600 text-white shadow-sm", off: "h-7 px-3 rounded-full text-[10px] font-black transition-all bg-white/80 text-emerald-700 border border-emerald-200" }
        };
        document.querySelectorAll("#audit-ceklis-toolbar button[data-af]").forEach(function (b) {
            const k = b.getAttribute("data-af");
            if (styles[k]) b.className = (k === auditFilterStatus) ? styles[k].on : styles[k].off;
        });
    }

    function getFilteredListWithIdx() {
        const q = auditSearchText.trim().toLowerCase();
        const out = [];
        for (let i = 0; i < auditItemsAll.length; i++) {
            const it = auditItemsAll[i];
            if (auditFilterStatus === "kurang" && it.status === "lengkap") continue;
            if (auditFilterStatus === "sebagian" && it.status !== "sebagian") continue;
            if (auditFilterStatus === "lengkap" && it.status !== "lengkap") continue;
            if (q && (it.sarimbit + " " + it.barang + " " + it.varian + " " + it.size).toLowerCase().indexOf(q) === -1) continue;
            out.push({ it: it, idx: i });
        }
        return out;
    }

    function renderListCards(jagaScroll) {
        const wadah = document.getElementById("wadah-list-ceklis-modal");
        if (!wadah) return;
        const scrollPrev = jagaScroll ? wadah.scrollTop : 0;

        updateProgressDanFilterUI();
        const rows = getFilteredListWithIdx();

        if (!rows.length) {
            wadah.innerHTML = '<div class="py-12 text-center text-xs font-bold text-slate-500">Tidak ada barang pada kategori ini.</div>';
            return;
        }

        wadah.innerHTML = '<div class="space-y-2.5">' + rows.map(function (r) {
            const it = r.it;
            const idx = r.idx;
            const isFull = it.status === "lengkap";
            const isPart = it.status === "sebagian";

            const cardCls = isFull
                ? "bg-emerald-50/90 border-emerald-300 shadow-sm"
                : (isPart ? "bg-amber-50/95 border-amber-300 shadow-sm" : "bg-white/90 border-white/90 shadow-sm");

            const titleCls = isFull ? "text-emerald-800 line-through decoration-emerald-400" : "text-slate-800";

            const statusBadge = isFull
                ? '<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200 uppercase">Lengkap</span>'
                : (isPart
                    ? '<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-800 border border-amber-300 uppercase">Sebagian - Kurang ' + it.kurang + "</span>"
                    : "");

            const circleBtn = isFull
                ? '<button type="button" onclick="togglePenuhCeklisAudit(' + idx + ')" title="Klik untuk batalkan ceklis" class="w-10 h-10 rounded-full bg-emerald-500 text-white border-2 border-emerald-400 flex items-center justify-center shadow-sm active:scale-90 transition-all shrink-0"><i class="fa-solid fa-check text-sm"></i></button>'
                : '<button type="button" onclick="togglePenuhCeklisAudit(' + idx + ')" title="Klik untuk tandai lengkap semua" class="w-10 h-10 rounded-full ' + (isPart ? "bg-amber-100 text-amber-700 border-2 border-amber-400" : "bg-slate-50 text-slate-400 border-2 border-slate-200 hover:border-indigo-400 hover:text-indigo-600") + ' flex items-center justify-center active:scale-90 transition-all shrink-0"><i class="fa-regular fa-circle text-sm"></i></button>';

            let kontrolKanan = "";
            if (it.target > 1) {
                kontrolKanan =
                    '<div class="flex items-center gap-2 shrink-0">' +
                        '<div class="flex flex-col items-end">' +
                            '<div class="flex items-center bg-white rounded-full border ' + (isPart ? "border-amber-300" : (isFull ? "border-emerald-300" : "border-slate-200")) + ' p-0.5 shadow-inner">' +
                                '<button type="button" onclick="ubahCeklisAudit(' + idx + ', -1)" class="w-7 h-7 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-600 font-black text-xs flex items-center justify-center active:scale-90">-</button>' +
                                '<input type="number" min="0" max="' + it.target + '" value="' + it.ada + '" onchange="setCeklisAuditManual(' + idx + ', this.value)" onclick="this.select()" class="w-9 text-center text-xs font-black ' + (isFull ? "text-emerald-700" : (isPart ? "text-amber-700" : "text-slate-700")) + ' bg-transparent border-none outline-none p-0 tabular-nums">' +
                                '<button type="button" onclick="ubahCeklisAudit(' + idx + ', 1)" class="w-7 h-7 rounded-full bg-slate-100 hover:bg-emerald-100 text-slate-600 hover:text-emerald-700 font-black text-xs flex items-center justify-center active:scale-90">+</button>' +
                            "</div>" +
                            '<span class="text-[9px] font-black text-slate-400 uppercase tracking-wider mt-0.5 pr-1">Target: ' + it.target + " Pcs</span>" +
                        "</div>" +
                        circleBtn +
                    "</div>";
            } else {
                kontrolKanan =
                    '<div class="flex items-center gap-2.5 shrink-0">' +
                        '<div class="text-right">' +
                            '<div class="text-[8.5px] font-black text-slate-400 uppercase tracking-wider">Target</div>' +
                            '<div class="text-base font-black ' + (isFull ? "text-emerald-600" : "text-indigo-700") + ' leading-none tabular-nums">1</div>' +
                        "</div>" +
                        circleBtn +
                    "</div>";
            }

            return '<div class="rounded-[1.4rem] border p-3.5 transition-all flex items-center justify-between gap-2.5 ' + cardCls + '">' +
                '<div class="min-w-0 flex-1">' +
                    '<div class="font-black text-[12px] md:text-[13px] uppercase leading-snug break-words ' + titleCls + '">' + esc(it.sarimbit + " - " + it.barang) + "</div>" +
                    '<div class="flex items-center gap-1.5 flex-wrap mt-1.5">' +
                        '<span class="px-2 py-0.5 rounded-md bg-slate-100/90 text-slate-600 text-[9.5px] font-bold uppercase">' + esc(it.varian) + "</span>" +
                        '<span class="px-2 py-0.5 rounded-md bg-slate-100/90 text-slate-600 text-[9.5px] font-bold uppercase">SZ: ' + esc(it.size) + "</span>" +
                        statusBadge +
                    "</div>" +
                "</div>" +
                kontrolKanan +
            "</div>";
        }).join("") + "</div>";

        if (jagaScroll) wadah.scrollTop = scrollPrev;
    }

    function mutasiItem(idx, qtyBaru) {
        const it = auditItemsAll[idx];
        if (!it) return;
        const clean = simpanQtyItem(it.key, qtyBaru, it.target);
        it.ada = clean;
        it.kurang = Math.max(0, it.target - clean);
        it.status = clean >= it.target ? "lengkap" : (clean > 0 ? "sebagian" : "belum");
        renderListCards(true);
    }

    window.ubahCeklisAudit = function (idx, delta) {
        const it = auditItemsAll[idx];
        if (!it) return;
        mutasiItem(idx, it.ada + delta);
    };

    window.setCeklisAuditManual = function (idx, val) {
        mutasiItem(idx, parseInt(val, 10) || 0);
    };

    window.togglePenuhCeklisAudit = function (idx) {
        const it = auditItemsAll[idx];
        if (!it) return;
        mutasiItem(idx, it.ada >= it.target ? 0 : it.target);
    };

    window.setFilterAuditCeklis = function (mode) {
        auditFilterStatus = mode || "semua";
        renderListCards(false);
    };

    window.cariAuditCeklis = function (txt) {
        auditSearchText = String(txt || "");
        renderListCards(false);
    };

    window.renderDataAuditKeModal = function () {
        siapkanToolbarDanFooter();
        auditItemsAll = kumpulkanItemAudit();
        renderListCards(false);
    };

    window.bukaModalCeklis = function () {
        if (typeof window.cekIzinAksi === "function" && !window.cekIzinAksi("ceklis_pabrik")) {
            if (typeof showToast === "function") showToast("ID Anda tidak memiliki izin ceklis pabrik.");
            return;
        }
        const fSarimbit = document.getElementById("filter-sarimbit-rekap");
        if (!fSarimbit || !fSarimbit.value) {
            if (typeof showToast === "function") showToast("Pilih Sarimbit terlebih dahulu!");
            return;
        }
        const nilaiSarimbit = fSarimbit.value;
        const fBarang = document.getElementById("filter-barang-rekap")?.value || "";
        const teksJudul = document.getElementById("teks-sarimbit-ceklis");
        if (teksJudul) teksJudul.innerText = nilaiSarimbit + (fBarang ? " - " + fBarang : "");

        auditFilterStatus = "semua";
        auditSearchText = "";
        auditDirtyRekap = false;
        const inpCari = document.getElementById("input-cari-audit-ceklis");
        if (inpCari) inpCari.value = "";

        window.renderDataAuditKeModal();

        const modal = document.getElementById("modalKonfirmasiCeklis");
        const content = document.getElementById("modalKonfirmasiCeklisContent");
        if (modal) {
            modal.classList.remove("hidden");
            setTimeout(function () {
                modal.classList.remove("opacity-0", "pointer-events-none");
                modal.classList.add("opacity-100", "pointer-events-auto");
                if (content) {
                    content.classList.remove("translate-y-full", "md:translate-y-10");
                }
            }, 10);
        }
    };

    const origTutup = window.tutupModalCeklis;
    window.tutupModalCeklis = function () {
        if (typeof origTutup === "function") {
            origTutup();
        } else {
            const modal = document.getElementById("modalKonfirmasiCeklis");
            const content = document.getElementById("modalKonfirmasiCeklisContent");
            if (modal) {
                modal.classList.add("opacity-0", "pointer-events-none");
                modal.classList.remove("opacity-100", "pointer-events-auto");
                if (content) content.classList.add("translate-y-full", "md:translate-y-10");
                setTimeout(function () { modal.classList.add("hidden"); }, 260);
            }
        }
        if (auditDirtyRekap && typeof renderRekap === "function") {
            auditDirtyRekap = false;
            renderRekap();
        }
    };

    window.exportCeklisPDF = function () {
        if (typeof window.cekIzinAksi === "function" && !window.cekIzinAksi("unduh")) {
            if (typeof showToast === "function") showToast("ID Anda tidak memiliki izin mengunduh laporan.");
            return;
        }
        if (!window.jspdf || !window.jspdf.jsPDF) {
            if (typeof showToast === "function") showToast("Library PDF belum siap.");
            return;
        }

        auditItemsAll = kumpulkanItemAudit();
        const rowsObj = getFilteredListWithIdx().map(function (r) { return r.it; });
        if (!rowsObj.length) {
            if (typeof showToast === "function") showToast("Tidak ada data ceklis untuk diunduh.");
            return;
        }

        const fSarimbit = document.getElementById("filter-sarimbit-rekap")?.value || "SEMUA";
        const fBarang = document.getElementById("filter-barang-rekap")?.value || "";
        const labelFilter = {
            semua: "SEMUA ITEM",
            kurang: "BARANG KURANG / BELUM LENGKAP",
            sebagian: "BARANG SEBAGIAN",
            lengkap: "BARANG SUDAH LENGKAP"
        }[auditFilterStatus] || "SEMUA ITEM";

        let totTarget = 0, totAda = 0, totKurang = 0;
        let cLengkap = 0, cSebagian = 0, cBelum = 0;
        auditItemsAll.forEach(function (it) {
            totTarget += it.target;
            totAda += it.ada;
            totKurang += it.kurang;
            if (it.status === "lengkap") cLengkap++;
            else if (it.status === "sebagian") cSebagian++;
            else cBelum++;
        });
        const pct = totTarget > 0 ? Math.round((totAda / totTarget) * 100) : 0;

        let subTarget = 0, subAda = 0, subKurang = 0;
        const bodyRows = rowsObj.map(function (it, i) {
            subTarget += it.target;
            subAda += it.ada;
            subKurang += it.kurang;
            const stTxt = it.status === "lengkap" ? "LENGKAP" : (it.status === "sebagian" ? "SEBAGIAN" : "BELUM");
            return [i + 1, it.barang, it.varian, it.size, it.target, it.ada, it.kurang, stTxt];
        });

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF("p", "mm", "a4");
        const adminName = localStorage.getItem("sarimbit_device_id") || "Admin";
        const tglCetak = new Date().toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

        // Header Banner
        doc.setFillColor(30, 41, 59);
        doc.rect(0, 0, 210, 28, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.text("LAPORAN AUDIT CEKLIS BARANG PABRIK", 14, 12);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text("Koleksi: " + fSarimbit + (fBarang ? " - " + fBarang : "") + "  |  Filter: " + labelFilter, 14, 18.5);
        doc.setFontSize(8);
        doc.text("Dicetak: " + tglCetak + "  |  Admin: " + adminName, 14, 24);

        // Ringkasan 4 Kotak
        const boxes = [
            { t: "TOTAL TARGET", v: totTarget + " Pcs (" + auditItemsAll.length + " SKU)", c: [51, 65, 85] },
            { t: "SUDAH ADA / CEKLIS", v: totAda + " Pcs (" + pct + "%)", c: [5, 150, 105] },
            { t: "KURANG / SELISIH", v: totKurang + " Pcs", c: [225, 29, 72] },
            { t: "STATUS ITEM", v: "L:" + cLengkap + "  S:" + cSebagian + "  B:" + cBelum, c: [79, 70, 229] }
        ];
        boxes.forEach(function (b, idx) {
            const x = 14 + idx * 46;
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.roundedRect(x, 33, 44, 15, 2.5, 2.5, "FD");
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.5);
            doc.setTextColor(100, 116, 139);
            doc.text(b.t, x + 3, 38.5);
            doc.setFontSize(9);
            doc.setTextColor(b.c[0], b.c[1], b.c[2]);
            doc.text(b.v, x + 3, 44.5);
        });

        doc.autoTable({
            startY: 53,
            head: [["No", "Nama Barang", "Warna / Varian", "Size", "Target", "Ada", "Kurang", "Status"]],
            body: bodyRows,
            foot: [["", "TOTAL (" + rowsObj.length + " ITEM)", "", "", subTarget, subAda, subKurang, (subTarget > 0 ? Math.round((subAda / subTarget) * 100) : 0) + "%"]],
            theme: "grid",
            styles: { fontSize: 8, cellPadding: 2.5, valign: "middle", textColor: [30, 41, 59] },
            headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: "bold", halign: "center", fontSize: 8 },
            footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold", halign: "center", fontSize: 8 },
            columnStyles: {
                0: { halign: "center", cellWidth: 10 },
                3: { halign: "center", cellWidth: 16 },
                4: { halign: "center", cellWidth: 15 },
                5: { halign: "center", cellWidth: 15 },
                6: { halign: "center", cellWidth: 16 },
                7: { halign: "center", cellWidth: 22, fontStyle: "bold" }
            },
            didParseCell: function (data) {
                if (data.section !== "body") return;
                const st = data.row.raw[7];
                if (st === "SEBAGIAN") {
                    data.cell.styles.fillColor = [254, 243, 199];
                    if (data.column.index === 6 || data.column.index === 7) data.cell.styles.textColor = [180, 83, 9];
                } else if (st === "BELUM") {
                    data.cell.styles.fillColor = [255, 241, 242];
                    if (data.column.index === 6 || data.column.index === 7) data.cell.styles.textColor = [190, 18, 60];
                } else if (st === "LENGKAP") {
                    if (data.column.index === 5 || data.column.index === 7) data.cell.styles.textColor = [5, 150, 105];
                }
            }
        });

        const tglFile = typeof window.getTanggalLokalISO === "function"
            ? window.getTanggalLokalISO()
            : (function () { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
        const slugSrm = String(fSarimbit).replace(/[^a-zA-Z0-9]+/g, "_");
        const suffix = auditFilterStatus === "semua" ? "" : "_" + auditFilterStatus.toUpperCase();
        const fileName = "LAPORAN_CEKLIS_" + slugSrm + suffix + "_" + tglFile + ".pdf";

        if (typeof window.simpanKeTauriData === "function") {
            window.simpanKeTauriData(doc.output("blob"), fileName);
        } else {
            doc.save(fileName);
        }

        if (typeof window.catatLog === "function") {
            window.catatLog("DOWNLOAD", "REKAP", "Mengunduh Laporan PDF Ceklis Pabrik (" + fSarimbit + " - " + labelFilter + ": Ada " + totAda + "/" + totTarget + " Pcs, Kurang " + totKurang + " Pcs) [KEY: " + fSarimbit + "]");
        }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", siapkanToolbarDanFooter);
    } else {
        siapkanToolbarDanFooter();
    }
})();
