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

    const KEY_PREFIX = "sarimbit_tour_v5_";
    const KEY_ALL_OFF = "sarimbit_tour_v5_disabled_all";

    const SIDEBAR_STEPS = [
        { selector: "#btn-header-menu, #fab-menu-android", title: "Tombol Menu", desc: "Ketuk ikon ini kapan saja untuk membuka atau menutup daftar menu utama aplikasi.", icon: "fa-bars", inSidebar: false },
        { selector: "#nav-order", title: "Menu Input Order", desc: "Untuk mencatat pesanan baru customer, mengatur ekspedisi, diskon, dan menyimpan pesanan.", icon: "fa-cart-plus", inSidebar: true },
        { selector: "#nav-master", title: "Menu Master Barang", desc: "Untuk mengelola daftar produk sarimbit, harga satuan, warna, size, dan berat gramasi.", icon: "fa-box-open", inSidebar: true },
        { selector: "#nav-rekap", title: "Menu Rekap Barang", desc: "Untuk memantau total pesanan per barang, setor ke pusat, ceklis barang datang dari pusat, dan unduh rekap.", icon: "fa-list-check", inSidebar: true },
        { selector: "#nav-slip", title: "Menu Rincian Customer", desc: "Untuk cek tagihan, chat WA customer, catat pembayaran, arsip sarimbit, dan unduh invoice/nota.", icon: "fa-users", inSidebar: true },
        { selector: "#nav-dashboard", title: "Menu Dashboard", desc: "Menampilkan grafik penjualan, omset, margin profit, dan ringkasan performa PO.", icon: "fa-chart-line", inSidebar: true },
        { selector: "#nav-logistik", title: "Menu Logistik", desc: "Mengelola antrean packing, berat timbangan, kirim foto bukti, serta Batch Resi ke Telegram.", icon: "fa-truck-fast", inSidebar: true },
        { selector: "#nav-pembukuan", title: "Menu Pembukuan", desc: "Mengatur jadwal close/ready PO, DP, pelunasan, status print, dan statistik pembukuan.", icon: "fa-chart-pie", inSidebar: true },
        { selector: "#nav-datadouble", title: "Menu Audit Data Ganda", desc: "Mendeteksi pesanan identik atau data customer yang terduplikasi agar rekap tetap bersih.", icon: "fa-clone", inSidebar: true },
        { selector: "#nav-stoksacha", title: "Menu Stok Sacha", desc: "Memantau sisa stok, cetak label barcode, dan mencatat barang masuk/keluar/retur Sacha.", icon: "fa-boxes-stacked", inSidebar: true },
        { selector: "#nav-dashboardsumber", title: "Menu Sumber Order", desc: "Melihat perbandingan asal pesanan dari WhatsApp, TikTok, Instagram, dan Reseller.", icon: "fa-chart-pie", inSidebar: true },
        { selector: "#nav-notif", title: "Menu Log Aktivitas", desc: "Memantau riwayat seluruh perubahan data dari semua perangkat admin secara real-time.", icon: "fa-bell-concierge", inSidebar: true },
        { selector: "#nav-pengaturan", title: "Menu Pengaturan", desc: "Mengganti ID akses, mengatur identitas toko, tema, reset memori lokal, dan dorong data paksa.", icon: "fa-gear", inSidebar: true },
        { selector: "#nav-kelolaakses", title: "Menu Kelola Akses", desc: "Khusus Owner: mengatur izin menu & tombol aksi per karyawan serta memantau jam masuk.", icon: "fa-user-shield", inSidebar: true }
    ];

    const TOURS = {
        "tab:order": [
            { selector: "#o-nama", title: "Data Penerima", desc: "Isi nama lengkap penerima, nomor WhatsApp, dan alamat pengiriman pesanan di sini.", icon: "fa-user-pen" },
            { selector: "#btn-custom-order-ekspedisi", title: "Pilih Ekspedisi", desc: "Pilih kurir pengiriman pesanan (JNE, J&T, POS, Lion Parcel, atau Ambil Sendiri).", icon: "fa-truck" },
            { selector: "#btn-custom-order-sumber", title: "Sumber Order", desc: "Pilih asal pesanan customer (WhatsApp, TikTok, Instagram, atau Reseller).", icon: "fa-share-nodes" },
            { selector: "#btn-custom-order-toko", title: "Pilih Toko", desc: "Pilih nama toko pengirim yang akan dicantumkan pada invoice dan data logistik.", icon: "fa-store" },
            { selector: "#btn-custom-order-tanggal", title: "Tanggal Order", desc: "Atur tanggal pesanan menjadi Hari Ini, Kemarin, atau pilih tanggal khusus.", icon: "fa-calendar-day" },
            { selector: "#btn-custom-order-diskon", title: "Diskon Pesanan", desc: "Tambahkan potongan diskon (persen atau nominal) untuk pesanan ini jika ada.", icon: "fa-tags" },
            { selector: "#page-order div[onclick*='bukaModalPencarian']", title: "Pilih Produk", desc: "Ketuk kolom ini untuk mencari dan memilih produk Sarimbit maupun barang Stok Sacha.", icon: "fa-magnifying-glass" },
            { selector: "#page-order button[onclick*='addOrderRow']", title: "Tambah Barang Lain", desc: "Tambahkan baris baru jika customer memesan lebih dari satu model, warna, atau ukuran.", icon: "fa-plus" },
            { selector: "#btn-save-order", title: "Simpan Pesanan", desc: "Simpan pesanan ke database lokal dan otomatis sinkron ke server cloud.", icon: "fa-floppy-disk" }
        ],
        "tab:master": [
            { selector: "#page-master button[onclick*='bukaModalStatistikMaster']", title: "Statistik Master", desc: "Lihat ringkasan jumlah koleksi sarimbit, total varian barang, dan kelengkapan berat gramasi.", icon: "fa-chart-pie" },
            { selector: "#page-master button[type='submit']", title: "Simpan Barang Baru", desc: "Simpan produk sarimbit baru (harga, warna, size, dan berat) ke dalam katalog Master Barang.", icon: "fa-check" },
            { selector: "#search-master", title: "Cari Master Barang", desc: "Ketik nama sarimbit, jenis baju, atau warna untuk menemukan item di daftar master.", icon: "fa-magnifying-glass" },
            { selector: "#btn-custom-berat-master", title: "Filter Gramasi", desc: "Saring daftar barang berdasarkan berat gramasi (sudah terisi atau masih 0 gr).", icon: "fa-weight-scale" },
            { selector: "#btn-custom-sarimbit-master", title: "Filter Sarimbit", desc: "Tampilkan daftar produk khusus untuk satu koleksi sarimbit tertentu.", icon: "fa-filter" },
            { selector: "#btn-delete-sarimbit", title: "Hapus Koleksi Sarimbit", desc: "Hapus seluruh item pada koleksi sarimbit yang dipilih di filter (wajib kondisi online).", icon: "fa-trash-can" },
            { selector: "#page-master button[onclick*='downloadMasterTemplate']", title: "Unduh Template Excel", desc: "Unduh contoh file Excel agar format kolom sesuai sebelum melakukan Import massal.", icon: "fa-download" },
            { selector: "#page-master button[onclick*='import-excel']", title: "Import Master Excel", desc: "Unggah file Excel untuk memasukkan banyak item produk sekaligus ke Master Barang.", icon: "fa-file-import" },
            { selector: "#page-master button[onclick*='exportMasterFilteredExcel']", title: "Unduh Master Excel", desc: "Ekspor daftar master barang yang sedang tampil ke dalam file Excel.", icon: "fa-file-excel" },
            { selector: "#page-master button[onclick*='editMaster']", title: "Edit Barang Master", desc: "Ketuk ikon pensil pada baris barang untuk mengubah harga, berat, varian, atau ukuran.", icon: "fa-pen" }
        ],
        "tab:rekap": [
            { selector: "#btn-setor-semua", title: "Setor Semua ke Pusat", desc: "Catat penyetoran semua kuantitas barang yang tampil sesuai filter langsung ke pusat.", icon: "fa-check-double" },
            { selector: "#page-rekap button[onclick*='toggleDropdownUnduhRekap']", title: "Unduh Rekap", desc: "Unduh rekapitulasi jumlah barang ke format Excel atau PDF setelah memilih sarimbit.", icon: "fa-cloud-arrow-down" },
            { selector: "#page-rekap button[onclick*='bukaModalCeklis']", title: "Ceklis Barang Pusat", desc: "Buka pop-up ceklis digital untuk mencocokkan barang yang datang dari pusat.", icon: "fa-clipboard-check" },
            { selector: "#page-rekap button[onclick*='bukaModalStatistikRekap']", title: "Statistik Rekap", desc: "Lihat ringkasan total pcs orderan dan progres penyetoran barang ke pusat.", icon: "fa-chart-pie" },
            { selector: "#filter-date-range-rekap", title: "Filter Tanggal", desc: "Saring rekapitulasi jumlah barang berdasarkan rentang tanggal pemesanan.", icon: "fa-calendar-days" },
            { selector: "#btn-custom-setor-rekap", title: "Filter Status Setor", desc: "Saring barang berdasarkan status penyetoran ke pusat (belum setor, sudah setor, atau semua).", icon: "fa-filter" },
            { selector: "#btn-custom-sarimbit-rekap", title: "Filter Sarimbit", desc: "Pilih nama sarimbit terlebih dahulu sebelum melakukan Setor, Ceklis Barang Pusat, atau Unduh.", icon: "fa-layer-group" },
            { selector: "#btn-custom-varian-rekap", title: "Filter Varian Warna", desc: "Saring daftar rekap barang khusus untuk varian warna tertentu.", icon: "fa-palette" },
            { selector: "#btn-custom-barang-rekap", title: "Filter Nama Barang", desc: "Saring daftar rekap khusus untuk jenis baju tertentu (misal Dress Mom, Koko Dad, dll).", icon: "fa-shirt" },
            { selector: "#btn-custom-size-rekap", title: "Filter Ukuran (Size)", desc: "Saring daftar rekap khusus berdasarkan ukuran baju (S, M, L, XL, dst).", icon: "fa-ruler" },
            { selector: "#tbody-rekap button[onclick*='classList.toggle'], #page-rekap tbody button", title: "Setor ke Pusat (Per Barang)", desc: "Ketuk tombol + pada baris barang ini untuk membuka kolom input jumlah barang yang disetor ke pusat.", icon: "fa-plus" }
        ],
        "tab:slip": [
            { selector: "#page-slip button[onclick*='arsipPerSarimbit']", title: "Arsip Sarimbit", desc: "Pindahkan koleksi sarimbit yang sudah selesai dikirim ke arsip agar halaman utama tetap ringan.", icon: "fa-box-archive" },
            { selector: "#page-slip button[onclick*='modalFilterLanjutan']", title: "Filter Extra", desc: "Saring customer berdasarkan status produksi, pelunasan, ongkir, ekspedisi, wilayah, atau berat 0 gr.", icon: "fa-sliders" },
            { selector: "#page-slip button[onclick*='bukaModalStatistik()']", title: "Statistik Customer", desc: "Lihat ringkasan total customer, total pcs, omset, pembayaran masuk, dan sisa tagihan.", icon: "fa-chart-pie" },
            { selector: "#search-customer", title: "Cari Customer", desc: "Ketik nama customer, nomor WhatsApp, atau nama sarimbit untuk mencari pesanan dengan cepat.", icon: "fa-magnifying-glass" },
            { selector: "#btn-custom-toko-slip", title: "Filter Toko", desc: "Tampilkan daftar customer khusus untuk toko tertentu.", icon: "fa-store" },
            { selector: "#btn-custom-sarimbit-slip", title: "Filter Sarimbit", desc: "Pilih koleksi sarimbit agar daftar customer rapi dan tombol Unduh/Arsip aktif.", icon: "fa-layer-group" },
            { selector: "#btn-custom-tagihan-slip", title: "Filter Jadwal", desc: "Saring customer berdasarkan jadwal penagihan atau status pembayarannya.", icon: "fa-calendar-check" },
            { selector: "#filter-date-range-slip", title: "Filter Tanggal Order", desc: "Saring daftar customer berdasarkan rentang tanggal pemesanan.", icon: "fa-calendar-days" },
            { selector: "#page-slip button[onclick*='toggleExportMenu']", title: "Unduh Nota & Laporan", desc: "Unduh Invoice (Word), daftar Sarimbit (PDF/Excel), atau daftar Kontak WA (Excel).", icon: "fa-cloud-arrow-down" },
            { selector: "#page-slip button[onclick*='hubungiWA']", title: "Chat WhatsApp Customer", desc: "Klik nomor WhatsApp ini untuk langsung melanjutkan chat ke customer.", icon: "fa-brands fa-whatsapp" },
            { selector: "#page-slip button[onclick*='bukaModalRiwayatSlip']", title: "Cek Riwayat Pembayaran", desc: "Catat DP, cicilan, atau pelunasan sekaligus melihat seluruh riwayat pembayaran customer.", icon: "fa-list-check" },
            { selector: "#page-slip select[id^='slip-eks-']", title: "Ubah Ekspedisi", desc: "Ubah kurir pengiriman customer ini langsung dari kartu tanpa harus masuk ke menu Edit.", icon: "fa-truck" },
            { selector: "#page-slip button[onclick*='bukaModalTagihan']", title: "Cek Jadwal Penagihan", desc: "Ketuk ikon tanda seru (!) ini untuk mengecek jadwal jatuh tempo penagihan customer.", icon: "fa-bell" },
            { selector: "#page-slip button[onclick*='printOneSlip']", title: "Unduh Invoice (Word)", desc: "Unduh dokumen Invoice pesanan customer ini dalam format Word (.docx).", icon: "fa-file-word" },
            { selector: "#page-slip button[onclick*='printPdfNota']", title: "Unduh Nota (PDF)", desc: "Unduh Nota pesanan customer ini dalam format PDF siap kirim ke WhatsApp.", icon: "fa-file-pdf" },
            { selector: "#page-slip button[onclick*='editOrderan']", title: "Edit Pesanan", desc: "Buka pesanan customer ini kembali di Input Order untuk mengubah data atau item barang.", icon: "fa-pen" },
            { selector: "#page-slip button[onclick*='hapusSatuCustomer']", title: "Hapus Pesanan", desc: "Hapus permanen seluruh pesanan milik customer ini (gunakan dengan hati-hati).", icon: "fa-trash-can" },
            { selector: "#page-slip button[onclick*='bukaModalDetailInvoice']", title: "Detail Invoice", desc: "Lihat rincian lengkap item barang, kategori invoice, dan ringkasan pembayaran customer.", icon: "fa-eye" }
        ],
        "tab:dashboardsumber": [
            { selector: "#page-dashboardsumber button[onclick*='bukaModalStatistikSumber']", title: "Statistik Sumber", desc: "Buka pop-up grafik donat dan rincian sarimbit berdasarkan asal orderan.", icon: "fa-chart-pie" },
            { selector: "#filter-bulan-sumber", title: "Filter Bulan", desc: "Pilih bulan tertentu untuk melihat rekap perbandingan sumber orderan.", icon: "fa-calendar" },
            { selector: "#page-dashboardsumber button[onclick*='filter-bulan-sumber']", title: "Reset Filter", desc: "Kembalikan filter bulan dan rentang tanggal ke seluruh periode.", icon: "fa-rotate-left" },
            { selector: "#filter-date-range-sumber", title: "Rentang Tanggal", desc: "Pilih rentang tanggal mulai dan akhir untuk analisis sumber orderan yang lebih detail.", icon: "fa-calendar-days" },
            { selector: "#page-dashboardsumber button[onclick*='toggleModalUnduh']", title: "Laporan PDF", desc: "Unduh laporan analisis sumber orderan yang sedang tampil ke dalam file PDF.", icon: "fa-file-pdf" }
        ],
        "tab:notif": [
            { selector: "#page-notif button[onclick*='renderLogAktivitas']", title: "Sinkron Log", desc: "Tarik riwayat aktivitas terbaru dari seluruh perangkat admin di server.", icon: "fa-rotate" },
            { selector: "#btn-log-hari-ini", title: "Log Hari Ini", desc: "Tampilkan catatan aktivitas perubahan data pada hari ini saja.", icon: "fa-calendar-day" },
            { selector: "#btn-log-kemarin", title: "Log Kemarin", desc: "Tampilkan catatan aktivitas perubahan data yang terjadi kemarin.", icon: "fa-clock-rotate-left" },
            { selector: "#filter-date-range-notif", title: "Custom Tanggal Log", desc: "Pilih tanggal tertentu untuk menelusuri riwayat aktivitas admin.", icon: "fa-calendar-days" },
            { selector: "#btn-custom-admin-notif", title: "Filter Admin", desc: "Saring riwayat aktivitas berdasarkan nama admin atau perangkat tertentu.", icon: "fa-user-check" }
        ],
        "tab:pengaturan": [
            { selector: "#page-pengaturan button[onclick*='bukaModalGantiIDAkses']", title: "Keluar", desc: "Ketuk tombol ini untuk mengganti ID akses atau keluar dari sesi akun saat ini.", icon: "fa-key" },
            { selector: "#set-nama", title: "Identitas Toko Default", desc: "Atur nama toko utama yang otomatis dipakai pada nota dan pengaturan aplikasi.", icon: "fa-store" },
            { selector: "#page-pengaturan a[href*='kunci-rahasia']", title: "Otorisasi VVIP", desc: "Halaman aktivasi sertifikat keamanan perangkat utama (khusus Owner).", icon: "fa-key" },
            { selector: "#page-pengaturan button[onclick*='resetDatabaseLokal']", title: "Reset Memori Lokal", desc: "Bersihkan cache database di perangkat ini agar seluruh data ditarik ulang bersih dari cloud.", icon: "fa-arrows-rotate" },
            { selector: "#page-pengaturan button[type='submit']", title: "Simpan Konfigurasi", desc: "Simpan perubahan identitas toko, catatan nota, dan sakelar preferensi aplikasi.", icon: "fa-floppy-disk" },
            { selector: "#btnForceSync", title: "Penyelamat Data Nyangkut", desc: "Dorong paksa semua data lokal ke Supabase bila perangkat sempat lama offline.", icon: "fa-cloud-arrow-up" }
        ],
        "tab:kelolaakses": [
            { selector: "#btn-kembali-kelola-akses", title: "Kembali", desc: "Kembali dari halaman Kelola Akses ke halaman kerja utama.", icon: "fa-arrow-left" },
            { selector: "#page-kelolaakses button[onclick*='renderKelolaAkses']", title: "Sinkron Daftar Akses", desc: "Segarkan daftar ID karyawan, status perangkat aktif, dan jam masuk terbaru dari server.", icon: "fa-rotate" },
            { selector: "#page-kelolaakses button[onclick*='bukaModalTambahAkses']", title: "Tambah ID & Nama", desc: "Buat kode ID akses baru untuk anggota tim beserta jabatan dan izin menunya.", icon: "fa-user-plus" },
            { selector: "#page-kelolaakses button[onclick*=\"'win'\"]", title: "Lepas Slot Windows", desc: "Lepaskan kunci laptop/PC agar ID karyawan ini bisa dipakai login di perangkat Windows lain.", icon: "fa-link-slash" },
            { selector: "#page-kelolaakses button[onclick*=\"'and'\"]", title: "Lepas Slot Android", desc: "Lepaskan kunci HP agar ID karyawan ini bisa dipakai login di perangkat Android lain.", icon: "fa-link-slash" },
            { selector: "#page-kelolaakses button[onclick*='hapusIDAkses']", title: "Hapus ID Akses", desc: "Hapus permanen ID akses karyawan yang sudah tidak digunakan.", icon: "fa-trash-can" },
            { selector: "#page-kelolaakses button[onclick*='simpanIzinKaryawan']", title: "Simpan Izin Akses", desc: "Simpan perubahan saklar ON/OFF izin menu dan tombol aksi khusus untuk karyawan ini.", icon: "fa-floppy-disk" }
        ]
    };

    window.__hmrTourCfg = { PAGE_KEY, KEY_PREFIX, KEY_ALL_OFF, SIDEBAR_STEPS, TOURS };
})();

(function () {
    const T = window.__hmrTourCfg && window.__hmrTourCfg.TOURS;
    if (!T) return;

    Object.assign(T, {
        "page:stoksacha": [
            { selector: "button[onclick*='kembaliKeIndex']", title: "Kembali ke Menu Utama", desc: "Ketuk tombol ini atau geser dari tepi kiri/kanan layar ke tengah untuk kembali ke menu utama.", icon: "fa-arrow-left" },
            { selector: "button[onclick*='exportToPDF']", title: "Unduh PDF Stok", desc: "Unduh laporan data Stok Sacha yang sedang dibuka ke dalam format dokumen PDF.", icon: "fa-file-pdf" },
            { selector: "button[onclick*='refreshData']", title: "Sinkron Stok Sacha", desc: "Tarik pembaruan data master stok, barang masuk/keluar, dan retur terbaru dari server.", icon: "fa-rotate" },
            { selector: "#nav-dashboard", title: "Tab Dashboard Stok", desc: "Melihat ringkasan jumlah stok, grafik pergerakan barang keluar, dan analisis produk terlaris (ABC).", icon: "fa-chart-line" },
            { selector: "#nav-inventory", title: "Tab Master Stok", desc: "Mengelola daftar produk, sisa stok, cetak label barcode thermal, edit, dan tambah barang baru.", icon: "fa-boxes-stacked" },
            { selector: "#nav-barangMasuk", title: "Tab Barang Masuk", desc: "Mencatat dan melihat riwayat seluruh barang yang masuk ke gudang Stok Sacha.", icon: "fa-arrow-down" },
            { selector: "#nav-barangKeluar", title: "Tab Barang Keluar", desc: "Mencatat dan melihat riwayat seluruh barang yang keluar dari gudang Stok Sacha.", icon: "fa-arrow-up" },
            { selector: "#nav-retur", title: "Tab Retur Barang", desc: "Mencatat barang retur yang masuk kembali beserta kondisi barangnya.", icon: "fa-rotate-left" },
            { selector: "#nav-pengaturan", title: "Tab Pengaturan Sacha", desc: "Mengelola daftar kategori produk untuk pengelompokan barang di Stok Sacha.", icon: "fa-gear" },
            { selector: "button[onclick*=\"bukaTransaksi('barangKeluar')\"]", title: "Scan Cepat Barang Keluar", desc: "Tombol pintas untuk langsung memindai barcode barang keluar kapan saja.", icon: "fa-barcode" },
            { selector: "button[onclick*='exportABCToPDF']", title: "Unduh PDF Analisis ABC", desc: "Unduh laporan klasifikasi produk terlaris (kelas A, B, C) ke format PDF.", icon: "fa-file-pdf" }
        ],
        "sacha:inventory": [
            { selector: "#searchInv", title: "Cari Produk / SKU", desc: "Ketik nama produk atau kode SKU untuk mencari barang di Master Stok.", icon: "fa-magnifying-glass" },
            { selector: "button[onclick*=\"openScanner('searchInv')\"]", title: "Scan Barcode Pencarian", desc: "Pindai barcode pada label barang untuk langsung menemukan stok produk tersebut.", icon: "fa-barcode" },
            { selector: "button[onclick*=\"bukaMaster('tambah')\"]", title: "Tambah Barang Baru", desc: "Tambahkan SKU atau produk baru ke dalam Master Stok Sacha.", icon: "fa-plus" },
            { selector: "#filterModelProduk", title: "Filter Model Produk", desc: "Saring daftar stok berdasarkan nama model produk tertentu.", icon: "fa-filter" },
            { selector: "#filterKategori", title: "Filter Kategori", desc: "Saring daftar stok berdasarkan kategori (Sarimbit, Gamis, Abaya, dll).", icon: "fa-tags" },
            { selector: "#filterKelasABC", title: "Filter Kelas ABC", desc: "Saring produk berdasarkan kecepatan laku (Kelas A paling laris, B sedang, C lambat).", icon: "fa-ranking-star" },
            { selector: "#pageContent button[onclick*='siapkanPrint']", title: "Cetak Label Barcode", desc: "Buat dan unduh label barcode thermal siap cetak untuk barang ini.", icon: "fa-print" },
            { selector: "#pageContent button[onclick*=\"bukaMaster('edit'\"]", title: "Edit Data Barang", desc: "Ubah nama barang, kategori, atau sesuaikan jumlah stok barang ini.", icon: "fa-pen" },
            { selector: "#pageContent button[onclick*='hapusMaster']", title: "Hapus Barang", desc: "Hapus permanen produk ini dari daftar Master Stok Sacha.", icon: "fa-trash-can" }
        ],
        "sacha:barangMasuk": [
            { selector: "#pageContent button[onclick*='bukaTransaksi']", title: "Scan / Input Barang Masuk", desc: "Buka form input atau scan barcode beruntun untuk mencatat stok masuk ke gudang.", icon: "fa-barcode" },
            { selector: "#pageContent button[onclick*='hapusTransaksi']", title: "Batalkan Transaksi", desc: "Batalkan transaksi barang masuk ini dan sesuaikan stok kembali secara otomatis.", icon: "fa-trash-can" }
        ],
        "sacha:barangKeluar": [
            { selector: "#pageContent button[onclick*='bukaTransaksi']", title: "Scan / Input Barang Keluar", desc: "Buka form input atau scan barcode beruntun untuk mencatat stok keluar dari gudang.", icon: "fa-barcode" },
            { selector: "#pageContent button[onclick*='hapusTransaksi']", title: "Batalkan Transaksi", desc: "Batalkan transaksi barang keluar ini dan kembalikan stok secara otomatis.", icon: "fa-trash-can" }
        ],
        "sacha:retur": [
            { selector: "#searchRetur", title: "Cari Data Retur", desc: "Ketik nama produk atau kode SKU untuk mencari riwayat barang retur.", icon: "fa-magnifying-glass" },
            { selector: "button[onclick*=\"openScanner('searchRetur')\"]", title: "Scan Barcode Retur", desc: "Pindai barcode barang untuk mencari catatan returnya dengan cepat.", icon: "fa-barcode" },
            { selector: "button[onclick*='bukaModalRetur']", title: "Catat Retur Baru", desc: "Buka formulir untuk mencatat barang retur yang diterima kembali beserta kondisinya.", icon: "fa-plus" },
            { selector: "#filterKondisiRetur", title: "Filter Kondisi Retur", desc: "Saring daftar retur berdasarkan kondisi barang (layak jual, rusak, dll).", icon: "fa-filter" },
            { selector: "#filterTglAwalRetur", title: "Filter Tanggal Retur", desc: "Pilih rentang tanggal untuk menyaring riwayat retur pada periode tertentu.", icon: "fa-calendar-days" },
            { selector: "#pageContent button[onclick*='htmlHapusRetur']", title: "Hapus Data Retur", desc: "Hapus catatan retur ini dari daftar dan sesuaikan kembali stok barang.", icon: "fa-trash-can" }
        ],
        "sacha:pengaturan": [
            { selector: "#pageContent button[onclick*='tambahKategoriSistem']", title: "Tambah Kategori Produk", desc: "Tambahkan kategori baru agar pengelompokan produk di Master Stok Sacha lebih rapi.", icon: "fa-tags" }
        ],
        "page:pembukuan": [
            { selector: "button[onclick*=\"pindahHalaman('index.html')\"]", title: "Kembali ke Menu Utama", desc: "Ketuk tombol ini atau geser dari tepi kiri/kanan layar ke tengah untuk kembali ke menu utama.", icon: "fa-arrow-left" },
            { selector: "button[onclick*='bukaModalStatistikBuku']", title: "Statistik Pembukuan", desc: "Lihat ringkasan fase produksi, persentase sarimbit sudah DP/Lunas, dan Top 3 Best Seller.", icon: "fa-chart-pie" },
            { selector: "button[onclick*='toggleDropdownUnduhBuku']", title: "Unduh Pembukuan", desc: "Unduh data pembukuan yang sedang tampil ke format Excel atau PDF.", icon: "fa-cloud-arrow-down" },
            { selector: "#filter-sarimbit", title: "Cari Koleksi Sarimbit", desc: "Ketik nama koleksi sarimbit untuk langsung menyaring daftar pembukuan.", icon: "fa-magnifying-glass" },
            { selector: "#btn-custom-pusat-buku", title: "Filter Pusat / Brand", desc: "Tampilkan daftar pembukuan khusus untuk brand atau pusat tertentu.", icon: "fa-store" },
            { selector: "#btn-custom-arsip-buku", title: "Filter Status Arsip", desc: "Pilih untuk menampilkan koleksi PO aktif, arsip saja, atau semuanya.", icon: "fa-box-archive" },
            { selector: "#btn-custom-print-buku", title: "Filter Status Print", desc: "Saring sarimbit berdasarkan apakah rekapnya sudah di-print atau belum.", icon: "fa-print" },
            { selector: "button[onclick*='bukaModalDetailMobile']", title: "Detail & Edit Jadwal", desc: "Ketuk ikon mata ini untuk membuka rincian lengkap dan mengubah jadwal, DP, atau status sarimbit.", icon: "fa-eye" },
            { selector: "select[id^='kirim-']", title: "Status Pengiriman", desc: "Atur status pengiriman koleksi sarimbit ini (sudah kirim, sebagian, atau belum).", icon: "fa-truck" },
            { selector: "select[id^='alamat-']", title: "Status Alamat", desc: "Tandai kelengkapan data alamat customer untuk koleksi sarimbit ini.", icon: "fa-location-dot" }
        ],
        "page:logistik": [
            { selector: "button[onclick*='index.html']", title: "Kembali ke Menu Utama", desc: "Ketuk tombol ini atau geser dari tepi kiri/kanan layar ke tengah untuk kembali ke menu utama.", icon: "fa-arrow-left" },
            { selector: "div[onclick='ambilDataSupabase()']", title: "Segarkan Antrean", desc: "Tarik daftar antrean paket terbaru dari server kapan saja.", icon: "fa-rotate-right" },
            { selector: "#searchInput", title: "Cari Customer", desc: "Ketik nama customer untuk langsung menemukan paket di antara antrean logistik.", icon: "fa-magnifying-glass" },
            { selector: "#filterSarimbit", title: "Filter Sarimbit", desc: "Saring paket per koleksi sarimbit agar proses packing & kirim resi lebih fokus.", icon: "fa-filter" },
            { selector: "#cardsContainer button[onclick*='bukaPopupRincianOrder']", title: "Detail Rincian Orderan", desc: "Ketuk tombol Detail ini untuk membuka pop-up kaca berisi rincian lengkap baju, warna, size, dan berat.", icon: "fa-eye" },
            { selector: "#cardsContainer input[id^='berat-aktual-']", title: "Berat Timbangan", desc: "Ubah angka berat ini jika hasil timbangan aktual berbeda dari estimasi sistem.", icon: "fa-weight-scale" },
            { selector: "#cardsContainer label", title: "Kirim Bukti Foto ke Telegram", desc: "Gunakan tombol Kamera atau Galeri pada tiap tahap (Cek Paket, Packing, Resi) untuk kirim foto langsung ke grup Telegram.", icon: "fa-camera" },
            { selector: "#btnFloatBatchCust", title: "Batch Resi (Auto-OCR)", desc: "Upload banyak foto resi sekaligus; nomor resi & nama customer dicocokkan otomatis lalu dikirim ke grup Bukti Resi.", icon: "fa-images" },
            { selector: "div[onclick='bukaPanelBatch()']", title: "Scanner Resi Marketplace", desc: "Pindai barcode resi Shopee/TikTok ke keranjang untuk dikirim massal ke grup resi.", icon: "fa-barcode" }
        ],
        "page:dashboard": [
            { selector: "a[href='index.html']", title: "Kembali ke Menu Utama", desc: "Ketuk tombol ini atau geser dari tepi kiri/kanan layar ke tengah untuk kembali ke menu utama.", icon: "fa-arrow-left" },
            { selector: "button[onclick*='bukaModalMargin']", title: "Atur Margin Profit", desc: "Atur persentase margin keuntungan tiap koleksi sarimbit untuk menghitung estimasi profit.", icon: "fa-sliders" },
            { selector: "#btnDownload", title: "Unduh Laporan PDF", desc: "Unduh laporan grafik, omset, dan statistik dashboard ke dalam format PDF.", icon: "fa-file-pdf" },
            { selector: "#btnSync", title: "Segarkan Dashboard", desc: "Muat ulang seluruh data grafik, omset, dan pembukuan terbaru dari database.", icon: "fa-rotate-right" },
            { selector: "#btn-custom-bulan-dash", title: "Filter Periode", desc: "Pilih bulan tertentu atau Semua Waktu untuk melihat performa penjualan.", icon: "fa-calendar-check" },
            { selector: "#dateRangeGrafik", title: "Rentang Tanggal Grafik", desc: "Pilih rentang tanggal mulai dan akhir untuk menyaring grafik dan total omset.", icon: "fa-calendar-days" },
            { selector: "#btn-custom-jenis-dash", title: "Jenis Grafik", desc: "Ubah tampilan grafik penjualan (Harian, Bulanan, atau Perbandingan).", icon: "fa-chart-line" },
            { selector: "#btn-custom-sarimbit-dash", title: "Bandingkan Sarimbit", desc: "Pilih koleksi sarimbit tertentu atau bandingkan performa semua koleksi sekaligus.", icon: "fa-layer-group" },
            { selector: "#btn-buku-semua", title: "Filter Status Pembukuan", desc: "Gunakan tombol Semua, DP, dan Lunas untuk menyaring daftar pembayaran PO ke pusat.", icon: "fa-filter" },
            { selector: "#searchInput", title: "Cari Koleksi Aktif", desc: "Ketik nama sarimbit untuk mencari rincian omset dan total pcs pada tabel koleksi aktif.", icon: "fa-magnifying-glass" }
        ],
        "page:datadouble": [
            { selector: "a[href*='index.html']", title: "Kembali ke Menu Utama", desc: "Ketuk tombol ini atau geser dari tepi kiri/kanan layar ke tengah untuk kembali ke menu utama.", icon: "fa-arrow-left" },
            { selector: "button[onclick*='lakukanAudit']", title: "Scan Ulang Database", desc: "Pindai ulang seluruh data pesanan untuk mendeteksi kemungkinan pesanan ganda terbaru.", icon: "fa-rotate-right" },
            { selector: "#btn-tab-identik", title: "Orderan Identik 100%", desc: "Menampilkan pesanan yang sama persis akibat klik ganda agar aman untuk dibersihkan.", icon: "fa-triangle-exclamation" },
            { selector: "#btn-tab-nama", title: "Nama Customer Sama", desc: "Menampilkan pesanan yang memakai nama customer sama untuk dicek apakah duplikat atau order terpisah.", icon: "fa-user" },
            { selector: "#btn-tab-nohp", title: "Nomor HP / WA Sama", desc: "Menampilkan pesanan dengan nomor WhatsApp yang sama untuk memastikan tidak ada input ganda.", icon: "fa-phone" },
            { selector: "#btn-tab-alamat", title: "Alamat Sama", desc: "Menampilkan pesanan dengan alamat pengiriman yang sama.", icon: "fa-location-dot" }
        ]
    });
})();

(function () {
    const CFG = window.__hmrTourCfg;
    if (!CFG) return;
    const { PAGE_KEY, KEY_PREFIX, KEY_ALL_OFF, SIDEBAR_STEPS, TOURS } = CFG;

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

    // Pakai querySelectorAll agar selalu menemukan elemen yang BENAR-BENAR TAMPAK (aman HP vs Laptop)
    function findTarget(sel, allowSidebar) {
        const list = String(sel || "").split(",");
        for (let i = 0; i < list.length; i++) {
            const q = list[i].trim();
            if (!q) continue;
            try {
                const nodes = document.querySelectorAll(q);
                for (let j = 0; j < nodes.length; j++) {
                    if (isVisibleElement(nodes[j], allowSidebar)) return nodes[j];
                }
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
        elSpot = document.createElement("div"); elSpot.id = "hmr-tour-spot"; elSpot.style.opacity = "0";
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
        if (step.el && step.el.isConnected && isVisibleElement(step.el, !!step.inSidebar)) return step.el;
        return step.selector ? findTarget(step.selector, !!step.inSidebar) : null;
    }

    function iconClass(ic) {
        return /^(fa-solid|fa-regular|fa-brands)\s/.test(ic || "") ? ic : ("fa-solid " + (ic || "fa-hand-pointer"));
    }

    function renderStep() {
        const step = activeSteps[stepIdx];
        if (!step) { finishTour(false); return; }

        if (elSpot) elSpot.style.opacity = "0";
        if (elCapsule) elCapsule.style.opacity = "0";
        const delay = setMobileSidebar(!!step.inSidebar);

        setTimeout(function () {
            if (!tourRunning || !elCapsule) return;
            if (!step.inSidebar) paksaTutupSidebarMobile();
            const el = resolveStepEl(step);
            if (!el || !isVisibleElement(el, false)) { nextStep(); return; }

            try { el.scrollIntoView({ behavior: "auto", block: "center", inline: "center" }); } catch (e) {}

            const isFirst = stepIdx === 0, isLast = stepIdx === activeSteps.length - 1;
            elCapsule.innerHTML =
                '<div class="flex items-center justify-between gap-2 mb-2">' +
                    '<div class="flex items-center gap-2 min-w-0">' +
                        '<span class="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center text-[11px] shadow-sm shrink-0"><i class="' + iconClass(step.icon) + '"></i></span>' +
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
        }, delay + 35);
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

    function buildCuratedSteps(list) {
        const out = [];
        const usedEls = new Set();
        (list || []).forEach(function (item) {
            const el = findTarget(item.selector, !!item.inSidebar);
            if (el && !usedEls.has(el)) {
                usedEls.add(el);
                out.push({ selector: item.selector, el: el, title: item.title, desc: item.desc, icon: item.icon, inSidebar: !!item.inSidebar });
            }
        });
        return out;
    }

    function runSteps(scope, rawList, force) {
        if (tourRunning) return;
        if (!force && isScopeDone(scope)) return;
        const steps = buildCuratedSteps(rawList);
        if (!steps.length) { markScopeDone(scope); return; }
        currentScope = scope;
        activeSteps = steps;
        stepIdx = 0;
        tourRunning = true;
        createNodes();
        renderStep();
    }

    function jalankanTourSidebar(force) { runSteps("sidebar", SIDEBAR_STEPS, force); }
    function jalankanTourTabAktif(force) {
        const tabId = getActiveTabId();
        if (!tabId) return;
        const scope = "tab:" + tabId;
        if (!TOURS[scope]) return;
        runSteps(scope, TOURS[scope], force);
    }
    function jalankanTourHalamanStandalone(force) {
        const scope = "page:" + PAGE_KEY;
        if (!TOURS[scope]) return;
        runSteps(scope, TOURS[scope], force);
    }

    function pasangPendengarNavigasi() {
        if (PAGE_KEY === "index" && typeof window.switchTab === "function" && !window.switchTab.__wrappedTourTab) {
            const orig = window.switchTab;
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
        if (PAGE_KEY === "stoksacha" && typeof window.loadPage === "function" && !window.loadPage.__wrappedTourSacha) {
            const origLoad = window.loadPage;
            const wrappedLoad = function (pageId) {
                const res = origLoad.apply(this, arguments);
                const scope = "sacha:" + pageId;
                if (TOURS[scope] && !isTourDisabledAll() && !tourRunning && !isScopeDone(scope)) {
                    setTimeout(function () { runSteps(scope, TOURS[scope], false); }, 420);
                }
                return res;
            };
            wrappedLoad.__wrappedTourSacha = true;
            window.loadPage = wrappedLoad;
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
        pasangPendengarNavigasi();
        if (isTourDisabledAll()) return;
        let scheduled = false;
        let ticks = 0;
        const timer = setInterval(function () {
            ticks++;
            if (isTourDisabledAll() || ticks > 60) { clearInterval(timer); return; }
            if (document.hidden || scheduled || tourRunning || adaPenghalangAwal()) return;
            scheduled = true;
            setTimeout(function () {
                if (isTourDisabledAll() || tourRunning || adaPenghalangAwal()) { scheduled = false; return; }
                clearInterval(timer);
                pasangPendengarNavigasi();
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
