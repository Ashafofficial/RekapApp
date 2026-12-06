(function () {
    if (window.__hmrTourLoaded) return;
    window.__hmrTourLoaded = true;

    const pName = (window.location.pathname || "").toLowerCase();
    let PAGE_KEY = "";
    if (pName.includes("logistik")) PAGE_KEY = "logistik";
    else if (pName.includes("pembukuan")) PAGE_KEY = "pembukuan";
    else if (pName.includes("dashboard")) PAGE_KEY = "dashboard";
    else if (pName.includes("datadouble")) PAGE_KEY = "datadouble";
    else if (pName.includes("stok-sacha")) PAGE_KEY = "stoksacha";
    else if (pName === "/" || pName.endsWith("/index.html") || !pName.endsWith(".html")) PAGE_KEY = "index";
    if (!PAGE_KEY) return;

    const KEY_PREFIX = "sarimbit_tour_v4_";
    const KEY_ALL_OFF = "sarimbit_tour_v4_disabled_all";

    const SIDEBAR_STEPS = [
        { selector: "#btn-header-menu", title: "Tombol Menu", desc: "Ketuk ikon ini kapan saja untuk membuka atau menutup daftar menu utama.", icon: "fa-bars", inSidebar: false },
        { selector: "#nav-order", title: "Menu Input Order", desc: "Untuk mencatat pesanan baru customer, mengatur diskon, ekspedisi, dan pratinjau struk.", icon: "fa-cart-plus", inSidebar: true },
        { selector: "#nav-master", title: "Menu Master Barang", desc: "Untuk mengelola daftar produk sarimbit, harga, varian warna, size, dan berat.", icon: "fa-box-open", inSidebar: true },
        { selector: "#nav-rekap", title: "Menu Rekap Barang", desc: "Untuk melihat total pesanan per barang, setor ke pusat, ceklis barang datang dari pusat, dan unduh rekap.", icon: "fa-list-check", inSidebar: true },
        { selector: "#nav-slip", title: "Menu Rincian Customer", desc: "Untuk cek tagihan, cicilan, ongkir, arsip sarimbit, dan unduh nota Word/PDF/Excel.", icon: "fa-users", inSidebar: true },
        { selector: "#nav-dashboard", title: "Menu Dashboard", desc: "Menampilkan grafik penjualan, omset, margin profit, dan ringkasan performa PO.", icon: "fa-chart-line", inSidebar: true },
        { selector: "#nav-logistik, button[onclick*='logistik.html']", title: "Menu Logistik", desc: "Mengelola antrean packing, berat timbangan, kirim foto bukti, serta Batch Resi ke Telegram.", icon: "fa-truck-fast", inSidebar: true },
        { selector: "#nav-pembukuan, button[onclick*='pembukuan.html']", title: "Menu Pembukuan", desc: "Mengatur jadwal open/close/ready PO, DP, pelunasan, status print, dan statistik.", icon: "fa-chart-pie", inSidebar: true },
        { selector: "#nav-datadouble", title: "Menu Audit Data Ganda", desc: "Mendeteksi dan membersihkan pesanan ganda secara otomatis.", icon: "fa-clone", inSidebar: true },
        { selector: "#nav-stoksacha, button[onclick*='stok-sacha.html']", title: "Menu Stok Sacha", desc: "Memantau sisa stok dan mencatat transaksi masuk/keluar produk Sacha.", icon: "fa-boxes-stacked", inSidebar: true },
        { selector: "#nav-dashboardsumber", title: "Menu Sumber Order", desc: "Membandingkan asal pesanan dari WhatsApp, TikTok, Instagram, dan Reseller.", icon: "fa-chart-pie", inSidebar: true },
        { selector: "#nav-notif", title: "Menu Log Aktivitas", desc: "Melihat riwayat seluruh aktivitas perubahan data dari semua admin.", icon: "fa-bell-concierge", inSidebar: true },
        { selector: "#nav-pengaturan", title: "Menu Pengaturan", desc: "Mengatur ID akses, tema tampilan, identitas toko, reset memori lokal, dan sinkronisasi paksa.", icon: "fa-gear", inSidebar: true },
        { selector: "#nav-kelolaakses", title: "Menu Kelola Akses", desc: "Khusus Owner: mengatur izin menu & tombol per karyawan dengan saklar ON/OFF.", icon: "fa-user-shield", inSidebar: true }
    ];

    const CURATED_STEPS = {
        "tab:order": [
            { selector: "#o-nama", title: "Data Penerima", desc: "Isi nama lengkap penerima, nomor WhatsApp, alamat, ekspedisi, dan asal orderan di form ini.", icon: "fa-user-pen" },
            { selector: "#page-order button[onclick*='tambah'], #page-order button[onclick*='addItem'], #page-order button[onclick*='Row'], #page-order button[onclick*='Baris'], #page-order button[onclick*='Keranjang']", title: "Tambah Baris Barang", desc: "Tambahkan baris item produk sarimbit lain ke dalam satu pesanan customer ini.", icon: "fa-plus" },
            { selector: "#page-order button[type='submit'], #page-order button[onclick*='simpanOrder'], #page-order button[onclick*='saveOrder']", title: "Simpan Pesanan", desc: "Simpan pesanan ke database lokal dan otomatis tersinkron ke server cloud.", icon: "fa-floppy-disk" }
        ],
        "tab:rekap": [
            { selector: "#btn-setor-semua", title: "Tombol Setor Semua", desc: "Catat penyetoran semua kuantitas barang yang tampil sesuai filter langsung ke pusat.", icon: "fa-check-double" },
            { selector: "#page-rekap button[onclick*='Ceklis'], #page-rekap button[onclick*='ceklis']", title: "Ceklis Barang Pusat", desc: "Buka pop-up ceklis digital untuk mencocokkan barang yang datang dari pusat.", icon: "fa-clipboard-check" },
            { selector: "#page-rekap button[onclick*='toggleDropdownUnduhRekap']", title: "Tombol Unduh Rekap", desc: "Unduh laporan rekap barang dalam format Excel atau PDF setelah memilih sarimbit.", icon: "fa-cloud-arrow-down" },
            { selector: "#filter-sarimbit-rekap", title: "Filter Sarimbit", desc: "Pilih nama sarimbit terlebih dahulu sebelum melakukan Setor, Ceklis Barang Pusat, atau Unduh.", icon: "fa-filter" },
            { selector: "#page-rekap tbody button, #page-rekap table button", title: "Setor ke Pusat", desc: "Ketuk tombol + pada baris barang ini untuk mencatat jumlah barang yang disetorkan ke pusat.", icon: "fa-plus" }
        ],
        "tab:slip": [
            { selector: "#filter-sarimbit-slip", title: "Filter Sarimbit Customer", desc: "Pilih sarimbit tertentu agar daftar customer rapi dan tombol Unduh/Arsip aktif.", icon: "fa-filter" },
            { selector: "#page-slip button[onclick*='arsipPerSarimbit']", title: "Arsipkan Sarimbit", desc: "Pindahkan koleksi sarimbit yang sudah selesai kirim ke arsip agar daftar utama tetap ringan.", icon: "fa-box-archive" },
            { selector: "#page-slip button[onclick*='modalFilterLanjutan']", title: "Filter Extra", desc: "Saring customer lebih detail berdasarkan status lunas, ekspedisi, toko, atau tanggal.", icon: "fa-sliders" },
            { selector: "#page-slip button[onclick*='bukaModalStatistik']", title: "Statistik Order", desc: "Lihat ringkasan total pcs, omset, pembayaran masuk, dan sisa tagihan dari filter aktif.", icon: "fa-chart-pie" },
            { selector: "#page-slip button[onclick*='toggleExportMenu']", title: "Unduh Nota & Laporan", desc: "Unduh Invoice Word, daftar customer PDF, atau laporan lengkap Excel.", icon: "fa-cloud-arrow-down" }
        ],
        "tab:pengaturan": [
            { selector: "#page-pengaturan button[onclick*='resetDatabaseLokal']", title: "Reset Memori Lokal", desc: "Bersihkan cache database di perangkat ini jika data perlu ditarik ulang bersih dari cloud.", icon: "fa-arrows-rotate" },
            { selector: "#page-pengaturan button[type='submit']", title: "Simpan Konfigurasi", desc: "Simpan perubahan identitas toko, catatan nota, dan sakelar preferensi aplikasi.", icon: "fa-floppy-disk" },
            { selector: "#btnForceSync", title: "Penyelamat Data Nyangkut", desc: "Dorong paksa seluruh data lokal ke Supabase bila perangkat sempat lama offline.", icon: "fa-cloud-arrow-up" }
        ],
        "page:logistik": [
            { selector: "button[onclick*='index.html']", title: "Kembali ke Menu Utama", desc: "Ketuk tombol ini atau geser dari tepi kiri/kanan layar ke tengah untuk kembali.", icon: "fa-arrow-left" },
            { selector: "div[onclick='ambilDataSupabase()']", title: "Segarkan Antrean", desc: "Tarik daftar antrean paket terbaru dari server kapan saja.", icon: "fa-rotate-right" },
            { selector: "#searchInput", title: "Cari Customer", desc: "Ketik nama customer untuk langsung menemukan paket di antara ribuan antrean.", icon: "fa-search" },
            { selector: "#filterSarimbit", title: "Filter Sarimbit", desc: "Saring paket per koleksi sarimbit agar proses packing & cek resi lebih fokus.", icon: "fa-filter" },
            { selector: "#cardsContainer button[onclick*='bukaPopupRincianOrder']", title: "Detail Rincian Orderan", desc: "Ketuk tombol ini pada kartu customer untuk membuka pop-up kaca daftar lengkap baju.", icon: "fa-eye" },
            { selector: "#btnFloatBatchCust", title: "Batch Resi (Auto-OCR)", desc: "Upload banyak foto resi sekaligus; nomor resi & nama customer dicocokkan otomatis ke Telegram.", icon: "fa-images" },
            { selector: "div[onclick='bukaPanelBatch()']", title: "Scanner Resi Marketplace", desc: "Pindai barcode resi Shopee/TikTok ke keranjang untuk kirim massal.", icon: "fa-barcode" }
        ],
        "page:pembukuan": [
            { selector: "#filter-sarimbit", title: "Cari Nama Sarimbit", desc: "Ketik nama sarimbit untuk langsung menyaring baris pembukuan.", icon: "fa-search" },
            { selector: "#filter-pusat", title: "Filter Brand / Pusat", desc: "Tampilkan pembukuan khusus untuk brand atau pusat tertentu.", icon: "fa-store" },
            { selector: "#filter-status-arsip", title: "Filter Status Arsip", desc: "Pilih untuk melihat koleksi aktif saja, arsip saja, atau keduanya.", icon: "fa-box-archive" },
            { selector: "#filter-status-print", title: "Filter Status Print", desc: "Saring sarimbit berdasarkan apakah rekapnya sudah atau belum dicetak.", icon: "fa-print" }
        ]
    };

    const SMART_DICT = [
        { re: /kembali|index\.html|arrow-left/i, title: "Tombol Kembali", desc: "Kembali ke halaman menu utama (bisa juga dengan geser dari tepi kiri/kanan layar).", icon: "fa-arrow-left" },
        { re: /tambah\s*id|buat\s*id|akses\s*baru/i, title: "Tambah ID Karyawan", desc: "Buat kode ID akses baru untuk anggota tim beserta jabatan dan hak aksesnya.", icon: "fa-user-plus" },
        { re: /simpan\s*izin/i, title: "Simpan Izin Akses", desc: "Simpan pengaturan saklar ON/OFF menu & aksi khusus untuk ID staf tersebut.", icon: "fa-floppy-disk" },
        { re: /setor/i, title: "Setor ke Pusat", desc: "Catat jumlah barang yang sudah disetorkan ke pusat.", icon: "fa-check-double" },
        { re: /ceklis/i, title: "Ceklis Barang Pusat", desc: "Buka pop-up ceklis digital untuk mencocokkan barang yang datang dari pusat.", icon: "fa-clipboard-check" },
        { re: /import|upload.*master/i, title: "Import Data Excel", desc: "Masukkan banyak data sekaligus dari file Excel tanpa mengetik satu per satu.", icon: "fa-file-import" },
        { re: /laporan\s*pdf|file-pdf|\bpdf\b/i, title: "Laporan PDF", desc: "Unduh atau cetak laporan data yang sedang tampil ke dalam format dokumen PDF.", icon: "fa-file-pdf" },
        { re: /file-excel|\bexcel\b/i, title: "Laporan Excel", desc: "Unduh laporan data yang sedang tampil ke dalam format spreadsheet Excel.", icon: "fa-file-excel" },
        { re: /export|unduh|download|word|cetak|print/i, title: "Unduh / Cetak Laporan", desc: "Ekspor atau cetak data yang sedang tampil ke format dokumen.", icon: "fa-cloud-arrow-down" },
        { re: /statistik|insight|grafik|chart/i, title: "Statistik & Ringkasan", desc: "Tampilkan ringkasan angka, persentase, dan grafik analisis data pada halaman ini.", icon: "fa-chart-pie" },
        { re: /resetDatabaseLokal|reset\s*memori/i, title: "Reset Memori Lokal", desc: "Bersihkan cache database lokal agar data ditarik ulang bersih dari server cloud.", icon: "fa-arrows-rotate" },
        { re: /\breset\b/i, title: "Reset Filter", desc: "Kembalikan seluruh pilihan filter pada halaman ini ke tampilan semula.", icon: "fa-rotate-left" },
        { re: /vvip|otorisasi/i, title: "Otorisasi Perangkat", desc: "Pengaturan sertifikat otorisasi perangkat (khusus Owner/Admin).", icon: "fa-key" },
        { re: /filter|saring|sliders|bulan|tanggal|periode|toko|brand|pusat|status|ekspedisi|varian|size|barang/i, title: "Filter Data", desc: "Saring data yang tampil agar lebih spesifik sesuai pilihan Anda.", icon: "fa-filter" },
        { re: /cari|search/i, title: "Kotak Pencarian", desc: "Ketik kata kunci (nama, barang, atau nomor) untuk menemukan data dengan cepat.", icon: "fa-search" },
        { re: /stok\s*masuk|barang\s*masuk/i, title: "Catat Stok Masuk", desc: "Tambahkan jumlah stok baru yang masuk ke gudang.", icon: "fa-arrow-down" },
        { re: /stok\s*keluar|barang\s*keluar/i, title: "Catat Stok Keluar", desc: "Kurangi stok untuk barang yang terjual atau dikeluarkan dari gudang.", icon: "fa-arrow-up" },
        { re: /tambah|baru|add|plus/i, title: "Tambah Item Baru", desc: "Tambahkan baris atau data baru pada menu ini.", icon: "fa-plus" },
        { re: /refresh|segarkan|sinkron|sync|rotate/i, title: "Segarkan Data", desc: "Tarik pembaruan data terbaru dari server cloud agar layar selalu up-to-date.", icon: "fa-rotate-right" },
        { re: /arsip|archive/i, title: "Kelola Arsip", desc: "Pindahkan atau lihat koleksi data yang sudah selesai diproses.", icon: "fa-box-archive" },
        { re: /audit|cek\s*ganda|pindai|scan/i, title: "Audit & Pengecekan", desc: "Jalankan pengecekan otomatis untuk memastikan data akurat tanpa duplikasi.", icon: "fa-clipboard-check" },
        { re: /margin|profit|keuntungan/i, title: "Pengaturan Margin Profit", desc: "Atur persentase keuntungan tiap sarimbit untuk perhitungan estimasi profit.", icon: "fa-percent" },
        { re: /hapus|delete|bersihkan|trash/i, title: "Hapus Data", desc: "Menghapus data terpilih (gunakan dengan hati-hati).", icon: "fa-trash-can" },
        { re: /simpan|save/i, title: "Simpan Perubahan", desc: "Simpan perubahan yang baru Anda buat ke database lokal dan cloud.", icon: "fa-floppy-disk" },
        { re: /detail|lihat|eye/i, title: "Lihat Detail", desc: "Buka rincian lengkap dari data terpilih dalam jendela pop-up.", icon: "fa-eye" }
    ];

    window.__hmrTourCfg = { PAGE_KEY, KEY_PREFIX, KEY_ALL_OFF, SIDEBAR_STEPS, CURATED_STEPS, SMART_DICT };
})();

(function () {
    const CFG = window.__hmrTourCfg;
    if (!CFG) return;
    const { PAGE_KEY, KEY_PREFIX, KEY_ALL_OFF, SIDEBAR_STEPS, CURATED_STEPS, SMART_DICT } = CFG;

    let activeSteps = [], stepIdx = 0, currentScope = "", tourRunning = false, openedSidebarByTour = false;
    let elBlocker = null, elSpot = null, elCapsule = null, elArrow = null, rafLockId = 0;

    function isTourDisabledAll() { return localStorage.getItem(KEY_ALL_OFF) === "1"; }
    function isScopeDone(scope) { return isTourDisabledAll() || localStorage.getItem(KEY_PREFIX + scope) === "1"; }
    function markScopeDone(scope) { try { localStorage.setItem(KEY_PREFIX + scope, "1"); } catch (e) {} }

    function isVisibleElement(el, allowOffscreenSidebar) {
        if (!el || !el.isConnected) return false;
        let cur = el;
        while (cur && cur !== document.body) {
            const st = window.getComputedStyle(cur);
            if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity || "1") === 0) return false;
            if (cur.classList && cur.classList.contains("hidden")) return false;
            cur = cur.parentElement;
        }
        if (allowOffscreenSidebar && el.closest("#main-sidebar")) return true;
        const r = el.getBoundingClientRect();
        return r.width > 12 && r.height > 12;
    }

    function findTarget(sel, allowSidebar) {
        const list = String(sel || "").split(",");
        for (let i = 0; i < list.length; i++) {
            const q = list[i].trim();
            if (!q) continue;
            try {
                const el = document.querySelector(q);
                if (el && isVisibleElement(el, allowSidebar)) return el;
            } catch (e) {}
        }
        return null;
    }

    function getActiveTabId() {
        const pages = document.querySelectorAll(".page[id^='page-']");
        for (let i = 0; i < pages.length; i++) {
            const p = pages[i];
            const st = window.getComputedStyle(p);
            if (st.display !== "none" && !p.classList.contains("hidden")) return p.id.replace(/^page-/, "");
        }
        return "";
    }

    function cleanLabel(el) {
        let t = (el.getAttribute("title") || el.getAttribute("aria-label") || el.innerText || el.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim();
        if (el.tagName === "SELECT" && el.options && el.options[0]) t = t || el.options[0].textContent.trim();
        return t.slice(0, 42);
    }

    function isPaginationOrCloseBtn(el) {
        const txt = cleanLabel(el).toUpperCase();
        const oc = String(el.getAttribute("onclick") || "");
        if (/^(PREV|NEXT|SEBELUMNYA|BERIKUTNYA|\d+)$/.test(txt)) return true;
        if (/changePage|gantiHalaman|prevPage|nextPage|hapusBaris|removeRow/i.test(oc)) return true;
        if (el.closest("[id*='pagination'], [id*='Pagination'], [class*='pagination']")) return true;
        if (!txt && el.querySelector(".fa-xmark, .fa-times")) return true;
        return false;
    }

    function describeElement(el, scope) {
        const txt = cleanLabel(el);
        const hint = [txt, el.id || "", el.getAttribute("onclick") || "", el.getAttribute("href") || "", el.getAttribute("placeholder") || "", el.innerHTML || ""].join(" ");
        if (scope === "tab:rekap" && el.closest("table, tbody") && /plus|\+|setor/i.test(hint)) {
            return { title: "Setor ke Pusat", desc: "Ketuk tombol + pada baris barang ini untuk mencatat jumlah barang yang disetorkan ke pusat.", icon: "fa-plus" };
        }
        if (scope === "tab:order" && /plus|\+/i.test(hint) && !/simpan/i.test(hint)) {
            return { title: "Tambah Baris Barang", desc: "Tambahkan baris item produk sarimbit lain ke dalam pesanan customer ini.", icon: "fa-plus" };
        }
        for (let i = 0; i < SMART_DICT.length; i++) {
            if (SMART_DICT[i].re.test(hint)) {
                const ttl = (txt && txt.length >= 3 && txt.length <= 28) ? txt : SMART_DICT[i].title;
                return { title: ttl, desc: SMART_DICT[i].desc, icon: SMART_DICT[i].icon };
            }
        }
        if (txt && txt.length >= 2) {
            return { title: txt, desc: 'Gunakan tombol "' + txt + '" untuk menjalankan fitur atau menyaring data di bagian ini.', icon: "fa-hand-pointer" };
        }
        return null;
    }

    function collectStepsForScope(scope, rootEl) {
        const steps = [];
        const pickedEls = new Set();
        const pickedTitles = new Set();

        const curated = CURATED_STEPS[scope] || [];
        for (let i = 0; i < curated.length; i++) {
            const c = curated[i];
            const el = findTarget(c.selector, false);
            if (el && !pickedEls.has(el)) {
                pickedEls.add(el);
                pickedTitles.add(c.title.toLowerCase());
                steps.push({ el: el, title: c.title, desc: c.desc, icon: c.icon || "fa-hand-pointer", inSidebar: false });
            }
        }

        const container = rootEl || document.body;
        const nodes = container.querySelectorAll("button, a[href], select, input[type='search'], input[placeholder*='Cari'], input[placeholder*='cari'], div[onclick], label");
        for (let i = 0; i < nodes.length && steps.length < 12; i++) {
            const el = nodes[i];
            if (pickedEls.has(el) || isPaginationOrCloseBtn(el)) continue;
            if (el.closest("#main-sidebar") || el.closest("#hmr-tour-capsule") || el.closest("[id*='modal']") || el.closest("[id*='Modal']") || el.closest("[id*='dropdown']")) continue;
            if (el.tagName === "LABEL" && !el.querySelector("input[type='file']")) continue;
            if (el.tagName === "DIV" && (el.offsetWidth > 220 || el.offsetHeight > 70)) continue;

            const tr = el.closest("tbody tr");
            if (tr && tr.previousElementSibling) continue;
            const cardWrap = el.closest("#wadah-list-kelola-akses > div, #cardsContainer > div");
            if (cardWrap && cardWrap.previousElementSibling) continue;

            if (!isVisibleElement(el, false)) continue;
            const info = describeElement(el, scope);
            if (!info) continue;
            const keyT = info.title.toLowerCase();
            if (pickedTitles.has(keyT)) continue;

            pickedEls.add(el);
            pickedTitles.add(keyT);
            steps.push({ el: el, title: info.title, desc: info.desc, icon: info.icon, inSidebar: false });
        }

        // Urutkan langkah secara visual dari atas ke bawah agar perpindahan mulus
        steps.sort(function (a, b) {
            const ra = a.el.getBoundingClientRect(), rb = b.el.getBoundingClientRect();
            if (Math.abs(ra.top - rb.top) > 18) return ra.top - rb.top;
            return ra.left - rb.left;
        });
        return steps;
    }

    function paksaTutupSidebarMobile() {
        const sb = document.getElementById("main-sidebar");
        if (!sb || window.innerWidth >= 768) return false;
        const isOpen = !sb.classList.contains("-translate-x-full") || sb.getBoundingClientRect().right > 20;
        if (!isOpen) return false;
        if (typeof window.toggleSidebar === "function") {
            try { window.toggleSidebar(); } catch (e) {}
        }
        if (!sb.classList.contains("-translate-x-full")) {
            sb.classList.add("-translate-x-full");
            const ov = document.getElementById("sidebar-overlay");
            if (ov) ov.classList.add("hidden");
        }
        openedSidebarByTour = false;
        return true;
    }

    function setMobileSidebar(wantOpen) {
        const sb = document.getElementById("main-sidebar");
        if (!sb || window.innerWidth >= 768) return 0;
        const isClosed = sb.classList.contains("-translate-x-full") && sb.getBoundingClientRect().right <= 20;
        if (wantOpen && isClosed) {
            openedSidebarByTour = true;
            if (typeof window.toggleSidebar === "function") window.toggleSidebar();
            else sb.classList.remove("-translate-x-full");
            return 380;
        }
        if (!wantOpen && !isClosed) {
            paksaTutupSidebarMobile();
            return 380;
        }
        return 0;
    }

    function sudahMasukID() {
        if (PAGE_KEY !== "index") return true;
        const a = window.aksesAktif;
        if (!a || !a.kode_akses || a.aktif === false) return false;
        return String(a.role || "").trim().toLowerCase() !== "readonly";
    }

    function adaModalIDTerbuka() {
        const fixedEls = document.querySelectorAll("div, section, form");
        for (let i = 0; i < fixedEls.length; i++) {
            const el = fixedEls[i];
            if (el.id === "hmr-tour-blocker" || el.id === "hmr-tour-spot" || el.id === "hmr-tour-capsule" || el.id === "page-kelolaakses" || el.id === "nav-kelolaakses") continue;
            const st = window.getComputedStyle(el);
            if (st.position !== "fixed" || st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity || "1") <= 0.05) continue;
            if (el.offsetWidth < 160 || el.offsetHeight < 120) continue;
            if (/ID\s*Akses\s*Perangkat|VERIFIKASI\s*&\s*MASUK|KETIK\s*ID\s*AKSES/i.test(String(el.innerText || ""))) return true;
        }
        return false;
    }

    function adaPenghalangAwal() {
        if (window.__hmrInitialDownloadActive) return true;
        const popSync = document.getElementById("modal-unduh-awal-data");
        if (popSync && !popSync.classList.contains("hidden")) return true;
        if (PAGE_KEY === "index" && (!sudahMasukID() || adaModalIDTerbuka())) return true;
        return false;
    }

    function injectCSS() {
        if (document.getElementById("hmr-tour-css")) return;
        const st = document.createElement("style");
        st.id = "hmr-tour-css";
        st.textContent = [
            "@keyframes hmrTourGlow{0%,100%{box-shadow:0 0 0 9999px rgba(15,23,42,0.54),0 0 0 3px rgba(99,102,241,0.95),0 0 22px rgba(99,102,241,0.55)}50%{box-shadow:0 0 0 9999px rgba(15,23,42,0.54),0 0 0 6px rgba(16,185,129,0.9),0 0 28px rgba(16,185,129,0.55)}}",
            "#hmr-tour-blocker{position:fixed;inset:0;z-index:200000;background:transparent}",
            "#hmr-tour-spot{position:fixed;z-index:200001;pointer-events:none;background:transparent;border-radius:999px;transition:left 0.14s ease-out,top 0.14s ease-out,width 0.14s ease-out,height 0.14s ease-out;animation:hmrTourGlow 1.9s ease-in-out infinite}",
            "#hmr-tour-capsule{position:fixed;z-index:200002;width:min(320px,calc(100vw - 24px));background:rgba(255,255,255,0.96);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1.5px solid rgba(99,102,241,0.3);border-radius:1.75rem;padding:14px 16px;box-shadow:0 18px 45px rgba(15,23,42,0.28);transition:top 0.16s ease-out,left 0.16s ease-out,opacity 0.18s ease;font-family:'Plus Jakarta Sans',sans-serif}",
            "#hmr-tour-arrow{position:absolute;width:13px;height:13px;background:rgba(255,255,255,0.98);transform:rotate(45deg);pointer-events:none}"
        ].join("\n");
        document.head.appendChild(st);
    }

    function createNodes() {
        injectCSS();
        elBlocker = document.createElement("div"); elBlocker.id = "hmr-tour-blocker";
        elSpot = document.createElement("div"); elSpot.id = "hmr-tour-spot";
        elCapsule = document.createElement("div"); elCapsule.id = "hmr-tour-capsule"; elCapsule.style.opacity = "0";
        elArrow = document.createElement("div"); elArrow.id = "hmr-tour-arrow";
        elCapsule.appendChild(elArrow);
        document.body.appendChild(elBlocker);
        document.body.appendChild(elSpot);
        document.body.appendChild(elCapsule);
    }

    function clamp(v, mn, mx) { return Math.max(mn, Math.min(mx, v)); }

    function positionTourOn(el) {
        if (!el || !el.isConnected || !elSpot || !elCapsule) return;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;

        const pad = 5, vw = window.innerWidth, vh = window.innerHeight;
        const rad = Math.min(28, Math.max(12, Math.round(r.height / 2) + 4));

        elSpot.style.left = Math.max(2, r.left - pad) + "px";
        elSpot.style.top = Math.max(2, r.top - pad) + "px";
        elSpot.style.width = Math.min(vw - 4, r.width + pad * 2) + "px";
        elSpot.style.height = (r.height + pad * 2) + "px";
        elSpot.style.borderRadius = rad + "px";
        elSpot.style.opacity = "1";

        const cw = elCapsule.offsetWidth || 305, ch = elCapsule.offsetHeight || 165, gap = 14;
        let left = 12, top = 12, side = "bottom";
        if (vw >= 768 && r.left < 300 && (vw - r.right) >= cw + 28) {
            side = "right"; left = r.right + gap; top = clamp(r.top + r.height / 2 - ch / 2, 14, vh - ch - 14);
        } else if (vh - r.bottom >= ch + 22 || (vh - r.bottom) >= r.top) {
            side = "bottom"; left = clamp(r.left + r.width / 2 - cw / 2, 12, vw - cw - 12); top = clamp(r.bottom + gap, 12, vh - ch - 12);
        } else {
            side = "top"; left = clamp(r.left + r.width / 2 - cw / 2, 12, vw - cw - 12); top = clamp(r.top - ch - gap, 12, vh - ch - 12);
        }

        elCapsule.style.left = left + "px";
        elCapsule.style.top = top + "px";
        elCapsule.style.opacity = "1";

        elArrow.style.top = elArrow.style.bottom = elArrow.style.left = elArrow.style.right = "auto";
        elArrow.style.border = "none";
        const bCol = "1.5px solid rgba(99,102,241,0.34)";
        if (side === "right") { elArrow.style.left = "-7px"; elArrow.style.top = clamp(r.top + r.height / 2 - top - 6, 20, ch - 30) + "px"; elArrow.style.borderLeft = bCol; elArrow.style.borderBottom = bCol; }
        else if (side === "bottom") { elArrow.style.top = "-7px"; elArrow.style.left = clamp(r.left + r.width / 2 - left - 6, 24, cw - 36) + "px"; elArrow.style.borderTop = bCol; elArrow.style.borderLeft = bCol; }
        else { elArrow.style.bottom = "-7px"; elArrow.style.left = clamp(r.left + r.width / 2 - left - 6, 24, cw - 36) + "px"; elArrow.style.borderBottom = bCol; elArrow.style.borderRight = bCol; }
    }

    function lockPositionDuringSettle(el) {
        cancelAnimationFrame(rafLockId);
        let frames = 0;
        function tick() {
            if (!tourRunning || !el || !el.isConnected) return;
            positionTourOn(el);
            frames++;
            if (frames < 18) rafLockId = requestAnimationFrame(tick);
        }
        rafLockId = requestAnimationFrame(tick);
    }

    function resolveStepEl(step) {
        if (step.el && step.el.isConnected) return step.el;
        return step.selector ? findTarget(step.selector, !!step.inSidebar) : null;
    }

    function renderStep() {
        const step = activeSteps[stepIdx];
        if (!step) { finishTour(false); return; }

        if (elSpot) elSpot.style.opacity = "0";
        if (elCapsule) elCapsule.style.opacity = "0";
        const delay = setMobileSidebar(!!step.inSidebar);
        setTimeout(function () {
            const el = resolveStepEl(step);
            if (!step.inSidebar) paksaTutupSidebarMobile();
            if (!el || !isVisibleElement(el, false)) { nextStep(); return; }

            // Gulir instan ke tengah agar koordinat langsung akurat 100%
            try { el.scrollIntoView({ behavior: "auto", block: "center", inline: "center" }); } catch (e) {}

            const isFirst = stepIdx === 0, isLast = stepIdx === activeSteps.length - 1;
            elCapsule.innerHTML =
                '<div class="flex items-center justify-between gap-2 mb-2">' +
                    '<div class="flex items-center gap-2 min-w-0">' +
                        '<span class="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center text-[11px] shadow-sm shrink-0"><i class="fa-solid ' + step.icon + '"></i></span>' +
                        '<h4 class="font-black text-[13px] text-slate-800 truncate">' + step.title + "</h4>" +
                    "</div>" +
                    '<span class="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black shrink-0 tabular-nums">' + (stepIdx + 1) + "/" + activeSteps.length + "</span>" +
                "</div>" +
                '<p class="text-[11.5px] font-semibold text-slate-600 leading-relaxed mb-3">' + step.desc + "</p>" +
                '<div class="flex items-center justify-between gap-2">' +
                    '<button type="button" id="hmr-tour-skip" class="px-3 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 text-[10.5px] font-bold active:scale-95">Lewati</button>' +
                    '<div class="flex items-center gap-1.5">' +
                        (!isFirst ? '<button type="button" id="hmr-tour-prev" class="px-3 h-8 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[10.5px] font-extrabold active:scale-95">Balik</button>' : "") +
                        '<button type="button" id="hmr-tour-next" class="px-4 h-8 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-[10.5px] font-black uppercase tracking-wider shadow-md active:scale-95 flex items-center gap-1.5">' +
                            (isLast ? 'Selesai <i class="fa-solid fa-check text-[10px]"></i>' : 'Next <i class="fa-solid fa-arrow-right text-[10px]"></i>') +
                        "</button>" +
                    "</div>" +
                "</div>" +
                '<div class="mt-2.5 pt-2 border-t border-slate-100 text-center">' +
                    '<button type="button" id="hmr-tour-offall" class="text-[10px] font-bold text-slate-400 hover:text-rose-500 transition-colors">Matikan semua panduan untuk seterusnya</button>' +
                "</div>";
            elCapsule.appendChild(elArrow);

            document.getElementById("hmr-tour-skip").onclick = function () { finishTour(true); };
            const bPrev = document.getElementById("hmr-tour-prev");
            if (bPrev) bPrev.onclick = function () { if (stepIdx > 0) { stepIdx--; renderStep(); } };
            document.getElementById("hmr-tour-next").onclick = function () { if (isLast) finishTour(false); else nextStep(); };
            document.getElementById("hmr-tour-offall").onclick = function () { try { localStorage.setItem(KEY_ALL_OFF, "1"); } catch (e) {} finishTour(true); };

            lockPositionDuringSettle(el);
        }, delay + 30);
    }

    function nextStep() {
        if (stepIdx < activeSteps.length - 1) { stepIdx++; renderStep(); }
        else finishTour(false);
    }

    function finishTour(wasSkipped) {
        const finishedScope = currentScope;
        tourRunning = false;
        cancelAnimationFrame(rafLockId);
        if (finishedScope) markScopeDone(finishedScope);
        setMobileSidebar(false);
        [elBlocker, elSpot, elCapsule].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
        elBlocker = elSpot = elCapsule = elArrow = null;

        if (!wasSkipped && !isTourDisabledAll() && finishedScope === "sidebar" && PAGE_KEY === "index") {
            setTimeout(function () { jalankanTourTabAktif(false); }, 380);
        }
    }

    function runSteps(scope, steps, force) {
        if (tourRunning) return;
        if (!force && isScopeDone(scope)) return;
        if (!steps || !steps.length) { markScopeDone(scope); return; }
        currentScope = scope;
        activeSteps = steps;
        stepIdx = 0;
        tourRunning = true;
        createNodes();
        renderStep();
    }

    function jalankanTourSidebar(force) {
        const steps = SIDEBAR_STEPS.filter(function (s) { return !!findTarget(s.selector, !!s.inSidebar); });
        runSteps("sidebar", steps, force);
    }

    function jalankanTourTabAktif(force) {
        const tabId = getActiveTabId();
        if (!tabId) return;
        const scope = "tab:" + tabId;
        if (!force && isScopeDone(scope)) return;
        const root = document.getElementById("page-" + tabId);
        if (!root) return;
        runSteps(scope, collectStepsForScope(scope, root), force);
    }

    function jalankanTourHalamanStandalone(force) {
        const scope = "page:" + PAGE_KEY;
        if (!force && isScopeDone(scope)) return;
        runSteps(scope, collectStepsForScope(scope, document.body), force);
    }

    function pasangPendengarSwitchTab() {
        if (PAGE_KEY !== "index") return;
        const orig = window.switchTab;
        if (typeof orig === "function" && !orig.__wrappedTourTab) {
            const wrapped = function () {
                const res = orig.apply(this, arguments);
                if (!isTourDisabledAll() && !tourRunning && !adaPenghalangAwal()) {
                    setTimeout(function () { jalankanTourTabAktif(false); }, 450);
                }
                return res;
            };
            wrapped.__wrappedTourTab = true;
            window.switchTab = wrapped;
        }
    }

    function syncActivePos() {
        if (!tourRunning || !activeSteps[stepIdx]) return;
        const el = resolveStepEl(activeSteps[stepIdx]);
        if (el) positionTourOn(el);
    }

    window.addEventListener("resize", syncActivePos);
    document.addEventListener("scroll", syncActivePos, true);

    window.mulaiUlangPanduanTour = function () {
        try { localStorage.removeItem(KEY_ALL_OFF); } catch (e) {}
        if (PAGE_KEY === "index") {
            const t = getActiveTabId();
            if (t) localStorage.removeItem(KEY_PREFIX + "tab:" + t);
            localStorage.removeItem(KEY_PREFIX + "sidebar");
            jalankanTourSidebar(true);
        } else {
            localStorage.removeItem(KEY_PREFIX + "page:" + PAGE_KEY);
            jalankanTourHalamanStandalone(true);
        }
    };

    window.resetSemuaPanduanTour = function () {
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf("sarimbit_tour_") === 0) localStorage.removeItem(k); });
        window.mulaiUlangPanduanTour();
    };

    function mulaiSaatSiap() {
        pasangPendengarSwitchTab();
        if (isTourDisabledAll()) return;
        let scheduled = false;
        const timer = setInterval(function () {
            if (isTourDisabledAll()) { clearInterval(timer); return; }
            if (scheduled || tourRunning || adaPenghalangAwal()) return;
            scheduled = true;
            setTimeout(function () {
                if (isTourDisabledAll() || tourRunning || adaPenghalangAwal()) { scheduled = false; return; }
                clearInterval(timer);
                pasangPendengarSwitchTab();
                if (PAGE_KEY === "index") {
                    if (!isScopeDone("sidebar")) jalankanTourSidebar(false);
                    else jalankanTourTabAktif(false);
                } else {
                    jalankanTourHalamanStandalone(false);
                }
            }, 850);
        }, 500);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulaiSaatSiap);
    else mulaiSaatSiap();
})();
