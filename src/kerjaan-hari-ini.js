(function () {
  if (window.__hmrKerjaanHariIniLoaded) return;
  window.__hmrKerjaanHariIniLoaded = true;

  const COLLAPSE_KEY = 'sarimbit_kerjaan_collapsed_v1';
  let dataPrioritas = {
    readyBelumAlamat: [],
    siapKirim: [],
    belumOngkir: [],
    dekatClosePO: []
  };
  let kategoriModalAktif = '';
  let timerRefresh = null;

  function rp(n) {
    return 'Rp ' + (Math.round(Number(n) || 0)).toLocaleString('id-ID');
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function parseYmd(val) {
    if (!val) return '';
    const s = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    const d = new Date(s);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function hariIniYmd() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function selisihHari(ymdTarget, ymdDasar) {
    if (!ymdTarget || !ymdDasar) return null;
    const t1 = new Date(ymdTarget + 'T00:00:00').getTime();
    const t0 = new Date(ymdDasar + 'T00:00:00').getTime();
    if (isNaN(t1) || isNaN(t0)) return null;
    return Math.round((t1 - t0) / 86400000);
  }

  function formatTglIndo(ymd) {
    if (!ymd) return '-';
    const d = new Date(ymd + 'T00:00:00');
    if (isNaN(d.getTime())) return ymd;
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function apakahAlamatKosong(alamat) {
    const s = String(alamat || '').trim();
    if (s.length < 5) return true;
    return /^(-+|kosong|belum.*|menyusul|tanya.*|nanti|null|undefined|tidak ada)$/i.test(s);
  }

  function apakahBelumResi(resi) {
    const s = String(resi || '').trim();
    return !s || s === '-' || s === '0' || /^belum/i.test(s);
  }

  function hitungPrioritas() {
    const orders = (typeof orderData !== 'undefined' && Array.isArray(orderData)) ? orderData : [];
    const buku = (typeof pembukuanData !== 'undefined' && Array.isArray(pembukuanData)) ? pembukuanData : [];
    const today = hariIniYmd();

    // Peta pembukuan per sarimbit
    const mapBuku = new Map();
    const arsipSet = new Set();
    buku.forEach(b => {
      if (!b || !b.sarimbit) return;
      const key = String(b.sarimbit).trim().toLowerCase();
      const isArs = b.isarchived === true || b.isArchived === true || String(b.isarchived).toLowerCase() === 'true' || b.isarchived === 1;
      if (isArs) arsipSet.add(key);
      mapBuku.set(key, {
        sarimbit: String(b.sarimbit).trim(),
        brand: String(b.brand || b.pusat || '-').trim(),
        closeYmd: parseYmd(b.close),
        readyYmd: parseYmd(b.ready),
        totalBuku: Number(b.total) || 0,
        isArchived: isArs
      });
    });

    // Kelompokkan order aktif per invoice (idcustomer) + hitung PCS per sarimbit
    const grupInv = new Map();
    const pcsPerSarimbit = new Map();

    orders.forEach(o => {
      if (!o || o.syncstatus === -1) return;
      const srmKey = String(o.sarimbit || '').trim().toLowerCase();
      const isArs = o.isarchived === true || o.isArchived === true || String(o.isarchived).toLowerCase() === 'true' || arsipSet.has(srmKey);
      if (isArs) return;

      const qty = Number(o.jumlah) || 0;
      if (srmKey) pcsPerSarimbit.set(srmKey, (pcsPerSarimbit.get(srmKey) || 0) + qty);

      const idc = String(o.idcustomer || o.idCustomer || o.id || '').trim();
      if (!idc) return;
      if (!grupInv.has(idc)) grupInv.set(idc, []);
      grupInv.get(idc).push(o);
    });

    const readyBelumAlamat = [];
    const siapKirim = [];
    const belumOngkir = [];

    grupInv.forEach((items, idc) => {
      const head = items[0] || {};
      let bruto = 0, totalPcs = 0;
      const srmSet = new Set();
      let adaReady = false;

      items.forEach(it => {
        const q = Number(it.jumlah) || 0;
        const h = Number(it.harga) || 0;
        bruto += q * h;
        totalPcs += q;
        const srm = String(it.sarimbit || '').trim();
        if (srm) {
          srmSet.add(srm);
          const infoB = mapBuku.get(srm.toLowerCase());
          if (infoB && infoB.readyYmd && infoB.readyYmd <= today) adaReady = true;
        }
      });

      const dTipe = String(head.diskonTipe || 'none').toLowerCase();
      const dNilai = Number(head.diskonNilai) || 0;
      let diskon = 0;
      if (dTipe === 'persen') diskon = Math.round((bruto * dNilai) / 100);
      else if (dTipe === 'angka' || dTipe === 'rp') diskon = dNilai;

      const nettoBarang = Math.max(0, bruto - diskon);
      const ongkir = Number(head.ongkir) || 0;
      const totalTagihan = nettoBarang + ongkir;

      let totalMasuk = 0;
      if (Array.isArray(head.riwayat_pembayaran) && head.riwayat_pembayaran.length > 0) {
        totalMasuk = head.riwayat_pembayaran.reduce((s, r) => s + (Number(r && r.nominal) || 0), 0);
      } else {
        totalMasuk = (Number(head.cicilan1) || Number(head.dp) || 0) + (Number(head.cicilan2) || 0) + (Number(head.cicilan3) || Number(head.bayar) || 0);
      }

      const sisaTagihan = Math.max(0, totalTagihan - totalMasuk);
      const alamatKosong = apakahAlamatKosong(head.alamat);
      const belumResi = apakahBelumResi(head.resi);
      const lunasBarang = nettoBarang > 0 && totalMasuk >= nettoBarang;

      const ringkas = {
        idcustomer: idc,
        nama: String(head.customer || 'Tanpa Nama').trim(),
        telp: String(head.telepon || head.telp || '').trim(),
        alamat: String(head.alamat || '-').trim(),
        toko: String(head.toko || '-').trim(),
        sarimbit: Array.from(srmSet).join(', ') || '-',
        totalPcs,
        ongkir,
        totalTagihan,
        totalMasuk,
        sisaTagihan,
        adaReady,
        lunasBarang,
        ekspedisi: String(head.ekspedisi || '').trim()
      };

      if (adaReady && alamatKosong) {
        readyBelumAlamat.push(ringkas);
      }
      if (sisaTagihan === 0 && totalTagihan > 0 && ongkir > 0 && !alamatKosong && belumResi) {
        siapKirim.push(ringkas);
      }
      if (ongkir <= 0 && totalPcs > 0) {
        belumOngkir.push(ringkas);
      }
    });

    // Urutkan agar yang paling mendesak di atas
    readyBelumAlamat.sort((a, b) => b.totalPcs - a.totalPcs);
    siapKirim.sort((a, b) => (b.adaReady ? 1 : 0) - (a.adaReady ? 1 : 0) || b.totalPcs - a.totalPcs);
    belumOngkir.sort((a, b) => (b.adaReady ? 2 : 0) + (b.lunasBarang ? 1 : 0) - ((a.adaReady ? 2 : 0) + (a.lunasBarang ? 1 : 0)) || b.totalPcs - a.totalPcs);

    // Koleksi mendekati Close PO (Hari Ini s/d H+7)
    const dekatClosePO = [];
    mapBuku.forEach((b, key) => {
      if (b.isArchived || !b.closeYmd) return;
      const diff = selisihHari(b.closeYmd, today);
      if (diff !== null && diff >= 0 && diff <= 7) {
        dekatClosePO.push({
          sarimbit: b.sarimbit,
          brand: b.brand,
          closeYmd: b.closeYmd,
          diffHari: diff,
          pcs: pcsPerSarimbit.get(key) || b.totalBuku || 0
        });
      }
    });
    dekatClosePO.sort((a, b) => a.diffHari - b.diffHari || b.pcs - a.pcs);

    dataPrioritas = { readyBelumAlamat, siapKirim, belumOngkir, dekatClosePO };
    return dataPrioritas;
  }

  function pastikanStyle() {
    if (document.getElementById('css-kerjaan-hari-ini')) return;
    const st = document.createElement('style');
    st.id = 'css-kerjaan-hari-ini';
    st.textContent = `
      @media print { #panel-kerjaan-hari-ini, #modal-kerjaan-hari-ini { display: none !important; } }
      html.theme-dark #panel-kerjaan-hari-ini {
        background-color: #17171a !important;
        border-color: rgba(255,255,255,0.08) !important;
      }
      html.theme-dark #panel-kerjaan-hari-ini .kartu-prioritas {
        background-color: #202026 !important;
        border-color: rgba(255,255,255,0.08) !important;
      }
      html.theme-dark #panel-kerjaan-hari-ini .kartu-prioritas:hover {
        background-color: #272730 !important;
      }
    `;
    document.head.appendChild(st);
  }

  function pastikanPanelDOM() {
    pastikanStyle();
    let panel = document.getElementById('panel-kerjaan-hari-ini');
    if (panel) return panel;

    const mainEl = document.querySelector('main');
    if (!mainEl) return null;

    panel = document.createElement('section');
    panel.id = 'panel-kerjaan-hari-ini';
    panel.className = 'mb-4 rounded-[1.5rem] bg-white/85 backdrop-blur-xl border border-white shadow-[0_6px_24px_rgba(15,23,42,0.05)] overflow-hidden transition-all';
    panel.innerHTML = `
      <div class="px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer select-none" onclick="toggleLipatKerjaanHariIni()">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-7 h-7 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-[11px] shadow-sm shrink-0">
            <i class="fa-solid fa-bolt"></i>
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="text-xs sm:text-[13px] font-black text-slate-800 tracking-tight">Kerjaan Hari Ini</h2>
              <span id="badge-total-kerjaan" class="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 tabular-nums">0 Prioritas</span>
            </div>
            <p id="sub-ringkas-kerjaan" class="text-[10px] font-semibold text-slate-500 truncate">Memeriksa prioritas harian...</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="event.stopPropagation(); segarkanKerjaanHariIni(true)" title="Segarkan Prioritas" class="w-7 h-7 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-500 hover:text-blue-600 flex items-center justify-center transition-all active:scale-90">
            <i class="fa-solid fa-rotate text-[10px]"></i>
          </button>
          <button type="button" id="btn-toggle-kerjaan" title="Lipat / Buka" class="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center transition-transform">
            <i id="ikon-lipat-kerjaan" class="fa-solid fa-chevron-up text-[10px] transition-transform duration-200"></i>
          </button>
        </div>
      </div>

      <div id="isi-kerjaan-hari-ini" class="px-3.5 pb-3.5 pt-1 border-t border-slate-100">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
          <!-- 1. Ready Belum Alamat -->
          <button type="button" onclick="bukaModalKerjaan('readyBelumAlamat')" class="kartu-prioritas group text-left p-3 rounded-2xl bg-amber-50/75 hover:bg-amber-50 border border-amber-200/70 transition-all active:scale-[0.98] flex flex-col justify-between gap-1.5">
            <div class="flex items-center justify-between w-full">
              <span class="w-7 h-7 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-xs"><i class="fa-solid fa-location-dot"></i></span>
              <span id="cnt-ready-alamat" class="text-xl font-black text-amber-700 tabular-nums leading-none">0</span>
            </div>
            <div>
              <div class="text-[11px] font-black text-slate-800 leading-tight">Ready • Belum Alamat</div>
              <div id="sub-ready-alamat" class="text-[9.5px] font-semibold text-slate-500 truncate mt-0.5">Semua alamat lengkap</div>
            </div>
          </button>

          <!-- 2. Siap Kirim (Lunas + Ongkir) -->
          <button type="button" onclick="bukaModalKerjaan('siapKirim')" class="kartu-prioritas group text-left p-3 rounded-2xl bg-emerald-50/75 hover:bg-emerald-50 border border-emerald-200/70 transition-all active:scale-[0.98] flex flex-col justify-between gap-1.5">
            <div class="flex items-center justify-between w-full">
              <span class="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs"><i class="fa-solid fa-truck-fast"></i></span>
              <span id="cnt-siap-kirim" class="text-xl font-black text-emerald-700 tabular-nums leading-none">0</span>
            </div>
            <div>
              <div class="text-[11px] font-black text-slate-800 leading-tight">Siap Kirim (Lunas)</div>
              <div id="sub-siap-kirim" class="text-[9.5px] font-semibold text-slate-500 truncate mt-0.5">Lunas + ongkir, belum resi</div>
            </div>
          </button>

          <!-- 3. Belum Ada Ongkir -->
          <button type="button" onclick="bukaModalKerjaan('belumOngkir')" class="kartu-prioritas group text-left p-3 rounded-2xl bg-blue-50/75 hover:bg-blue-50 border border-blue-200/70 transition-all active:scale-[0.98] flex flex-col justify-between gap-1.5">
            <div class="flex items-center justify-between w-full">
              <span class="w-7 h-7 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center text-xs"><i class="fa-solid fa-scale-balanced"></i></span>
              <span id="cnt-belum-ongkir" class="text-xl font-black text-blue-700 tabular-nums leading-none">0</span>
            </div>
            <div>
              <div class="text-[11px] font-black text-slate-800 leading-tight">Belum Ada Ongkir</div>
              <div id="sub-belum-ongkir" class="text-[9.5px] font-semibold text-slate-500 truncate mt-0.5">Invoice ongkir masih Rp 0</div>
            </div>
          </button>

          <!-- 4. Mendekati Close PO -->
          <button type="button" onclick="bukaModalKerjaan('dekatClosePO')" class="kartu-prioritas group text-left p-3 rounded-2xl bg-rose-50/75 hover:bg-rose-50 border border-rose-200/70 transition-all active:scale-[0.98] flex flex-col justify-between gap-1.5">
            <div class="flex items-center justify-between w-full">
              <span class="w-7 h-7 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center text-xs"><i class="fa-solid fa-hourglass-half"></i></span>
              <span id="cnt-close-po" class="text-xl font-black text-rose-600 tabular-nums leading-none">0</span>
            </div>
            <div>
              <div class="text-[11px] font-black text-slate-800 leading-tight">Mendekati Close PO</div>
              <div id="sub-close-po" class="text-[9.5px] font-semibold text-slate-500 truncate mt-0.5">Tidak ada dalam 7 hari</div>
            </div>
          </button>
        </div>
      </div>
    `;

    mainEl.insertBefore(panel, mainEl.firstChild);

    // Kembalikan status lipat terakhir
    try {
      if (localStorage.getItem(COLLAPSE_KEY) === '1') {
        document.getElementById('isi-kerjaan-hari-ini')?.classList.add('hidden');
        const ik = document.getElementById('ikon-lipat-kerjaan');
        if (ik) ik.style.transform = 'rotate(180deg)';
      }
    } catch (e) {}

    return panel;
  }

  function pastikanModalDOM() {
    let modal = document.getElementById('modal-kerjaan-hari-ini');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'modal-kerjaan-hari-ini';
    modal.className = 'hidden fixed inset-0 z-[175] bg-slate-900/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4';
    modal.onclick = function (e) {
      if (e.target === modal) tutupModalKerjaan();
    };

    modal.innerHTML = `
      <div class="bg-white rounded-t-[2rem] sm:rounded-[2rem] w-full max-w-2xl max-h-[88vh] shadow-2xl border border-white overflow-hidden flex flex-col">
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div id="modal-kerjaan-ikon" class="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <i class="fa-solid fa-bolt"></i>
            </div>
            <div class="min-w-0">
              <h3 id="modal-kerjaan-judul" class="font-black text-sm sm:text-base text-slate-800 truncate">Detail Prioritas</h3>
              <p id="modal-kerjaan-sub" class="text-[11px] font-semibold text-slate-500 truncate"></p>
            </div>
          </div>
          <button type="button" onclick="tutupModalKerjaan()" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-xmark text-xs"></i>
          </button>
        </div>

        <div class="px-5 pt-3 pb-2 shrink-0">
          <div class="relative">
            <i class="fa-solid fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
            <input type="text" id="cari-kerjaan-modal" oninput="renderIsiModalKerjaan()" placeholder="Cari nama customer atau koleksi sarimbit..." class="w-full h-9 pl-9 pr-4 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-indigo-500">
          </div>
        </div>

        <div id="list-kerjaan-modal" class="px-5 pb-5 pt-1 overflow-y-auto space-y-2 flex-1 custom-scrollbar"></div>
      </div>
    `;

    document.body.appendChild(modal);
    return modal;
  }

  window.toggleLipatKerjaanHariIni = function () {
    const isi = document.getElementById('isi-kerjaan-hari-ini');
    const ik = document.getElementById('ikon-lipat-kerjaan');
    if (!isi) return;
    const jadiTutup = !isi.classList.contains('hidden');
    isi.classList.toggle('hidden', jadiTutup);
    if (ik) ik.style.transform = jadiTutup ? 'rotate(180deg)' : 'rotate(0deg)';
    try { localStorage.setItem(COLLAPSE_KEY, jadiTutup ? '1' : '0'); } catch (e) {}
  };

  window.tutupModalKerjaan = function () {
    document.getElementById('modal-kerjaan-hari-ini')?.classList.add('hidden');
  };

  window.lompatKeCustomerKerjaan = function (nama) {
    window.tutupModalKerjaan();
    if (typeof window.switchTab === 'function') window.switchTab('slip');
    setTimeout(() => {
      const inp = document.getElementById('search-customer');
      if (inp) {
        inp.value = nama || '';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        if (typeof window.renderSlip === 'function') window.renderSlip();
      }
    }, 120);
  };

  window.lompatKeRekapSarimbitKerjaan = function (sarimbit) {
    window.tutupModalKerjaan();
    if (typeof window.switchTab === 'function') window.switchTab('rekap');
    setTimeout(() => {
      const sel = document.getElementById('filter-sarimbit-rekap');
      if (sel) {
        sel.value = sarimbit || '';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        if (typeof window.renderRekap === 'function') window.renderRekap();
      }
    }, 120);
  };

  window.renderIsiModalKerjaan = function () {
    const wadah = document.getElementById('list-kerjaan-modal');
    if (!wadah) return;
    const q = (document.getElementById('cari-kerjaan-modal')?.value || '').trim().toLowerCase();

    if (kategoriModalAktif === 'dekatClosePO') {
      const list = dataPrioritas.dekatClosePO.filter(it => !q || it.sarimbit.toLowerCase().includes(q) || it.brand.toLowerCase().includes(q));
      if (!list.length) {
        wadah.innerHTML = '<div class="py-10 text-center text-xs font-bold text-slate-400">Tidak ada koleksi yang mendekati Close PO dalam 7 hari ke depan.</div>';
        return;
      }
      wadah.innerHTML = list.map(it => {
        const lblHari = it.diffHari === 0 ? 'HARI INI' : (it.diffHari === 1 ? 'BESOK' : ('H-' + it.diffHari));
        const clsHari = it.diffHari <= 1 ? 'bg-rose-100 text-rose-700 border-rose-200' : 'bg-amber-100 text-amber-700 border-amber-200';
        const srmJs = esc(it.sarimbit).replace(/'/g, "\\'");
        return `
          <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-black text-xs sm:text-[13px] text-slate-800 truncate">${esc(it.sarimbit)}</span>
                <span class="px-2 py-0.5 rounded-full text-[9px] font-black border ${clsHari}">${lblHari}</span>
              </div>
              <div class="text-[10.5px] font-semibold text-slate-500 mt-1">
                ${esc(it.brand)} • Close: <b class="text-slate-700">${formatTglIndo(it.closeYmd)}</b> • <b>${it.pcs.toLocaleString('id-ID')} Pcs</b>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" onclick="lompatKeRekapSarimbitKerjaan('${srmJs}')" class="h-8 px-3 rounded-full bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-[10px] font-black transition-all">Rekap</button>
              <a href="pembukuan.html" class="h-8 px-3 rounded-full bg-slate-800 hover:bg-slate-900 text-white text-[10px] font-black inline-flex items-center">Pembukuan</a>
            </div>
          </div>
        `;
      }).join('');
      return;
    }

    const src = dataPrioritas[kategoriModalAktif] || [];
    const list = src.filter(it => !q || it.nama.toLowerCase().includes(q) || it.sarimbit.toLowerCase().includes(q) || it.telp.includes(q));
    if (!list.length) {
      wadah.innerHTML = '<div class="py-10 text-center text-xs font-bold text-emerald-600">Alhamdulillah, tidak ada antrean mendesak pada kategori ini!</div>';
      return;
    }

    const tampil = list.slice(0, 80);
    wadah.innerHTML = tampil.map(it => {
      const namaJs = esc(it.nama).replace(/'/g, "\\'");
      const telpJs = esc(it.telp).replace(/'/g, "\\'");
      const idJs = esc(it.idcustomer).replace(/'/g, "\\'");
      const infoTambahan = kategoriModalAktif === 'siapKirim'
        ? `<span class="text-emerald-600 font-black">Lunas • Ongkir ${rp(it.ongkir)}</span>${it.ekspedisi ? ' • ' + esc(it.ekspedisi) : ''}`
        : (kategoriModalAktif === 'belumOngkir'
            ? `${it.adaReady ? '<span class="text-rose-600 font-black">READY</span> • ' : ''}${it.lunasBarang ? '<span class="text-emerald-600 font-black">Lunas Barang</span>' : ('Sisa ' + rp(it.sisaTagihan))}`
            : `<span class="text-amber-700 font-black">READY • Alamat belum diisi</span> • Sisa ${rp(it.sisaTagihan)}`);

      return `
        <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-black text-xs sm:text-[13px] text-slate-800">${esc(it.nama)}</span>
              <span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-indigo-50 text-indigo-700 border border-indigo-100">${it.totalPcs} Pcs</span>
              <span class="text-[9.5px] font-bold text-slate-400">${esc(it.toko)}</span>
            </div>
            <div class="text-[10.5px] font-bold text-slate-600 truncate mt-0.5">${esc(it.sarimbit)}</div>
            <div class="text-[10px] font-semibold text-slate-500 mt-0.5">${infoTambahan}</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${it.telp ? `<button type="button" onclick="tutupModalKerjaan(); if(typeof hubungiWA==='function') hubungiWA('${telpJs}','${idJs}')" class="h-8 px-3 rounded-full bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10px] font-black flex items-center gap-1 transition-all"><i class="fa-brands fa-whatsapp"></i> WA</button>` : ''}
            <button type="button" onclick="lompatKeCustomerKerjaan('${namaJs}')" class="h-8 px-3 rounded-full bg-slate-800 hover:bg-indigo-600 text-white text-[10px] font-black transition-all">Buka Data</button>
            ${kategoriModalAktif === 'siapKirim' ? `<a href="logistik.html" class="h-8 px-3 rounded-full bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 text-[10px] font-black inline-flex items-center transition-all">Logistik</a>` : ''}
          </div>
        </div>
      `;
    }).join('') + (list.length > 80 ? `<div class="text-center text-[10.5px] font-bold text-slate-400 pt-2">Menampilkan 80 dari ${list.length} data. Gunakan kotak pencarian di atas untuk menyaring.</div>` : '');
  };

  window.bukaModalKerjaan = function (kategori) {
    kategoriModalAktif = kategori;
    pastikanModalDOM();
    const meta = {
      readyBelumAlamat: {
        judul: 'Customer Ready • Belum Isi Alamat',
        sub: dataPrioritas.readyBelumAlamat.length + ' customer barangnya sudah Ready namun alamat masih kosong',
        ikon: 'fa-location-dot',
        cls: 'w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0'
      },
      siapKirim: {
        judul: 'Siap Kirim (Lunas + Ongkir)',
        sub: dataPrioritas.siapKirim.length + ' invoice lunas, ongkir & alamat lengkap, menunggu input resi',
        ikon: 'fa-truck-fast',
        cls: 'w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0'
      },
      belumOngkir: {
        judul: 'Invoice Belum Ada Ongkir (Rp 0)',
        sub: dataPrioritas.belumOngkir.length + ' invoice belum diisi biaya ongkos kirimnya',
        ikon: 'fa-scale-balanced',
        cls: 'w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0'
      },
      dekatClosePO: {
        judul: 'Koleksi Mendekati Close PO (0–7 Hari)',
        sub: dataPrioritas.dekatClosePO.length + ' koleksi segera tutup PO dalam 7 hari ke depan',
        ikon: 'fa-hourglass-half',
        cls: 'w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0'
      }
    }[kategori];

    const elIkon = document.getElementById('modal-kerjaan-ikon');
    const elJudul = document.getElementById('modal-kerjaan-judul');
    const elSub = document.getElementById('modal-kerjaan-sub');
    const elCari = document.getElementById('cari-kerjaan-modal');
    if (elIkon && meta) { elIkon.className = meta.cls; elIkon.innerHTML = '<i class="fa-solid ' + meta.ikon + '"></i>'; }
    if (elJudul && meta) elJudul.textContent = meta.judul;
    if (elSub && meta) elSub.textContent = meta.sub;
    if (elCari) elCari.value = '';

    window.renderIsiModalKerjaan();
    document.getElementById('modal-kerjaan-hari-ini')?.classList.remove('hidden');
  };

  window.segarkanKerjaanHariIni = function (denganToast) {
    if (!pastikanPanelDOM()) return;
    const p = hitungPrioritas();

    const n1 = p.readyBelumAlamat.length;
    const n2 = p.siapKirim.length;
    const n3 = p.belumOngkir.length;
    const n4 = p.dekatClosePO.length;
    const total = n1 + n2 + n3 + n4;

    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('cnt-ready-alamat', n1.toLocaleString('id-ID'));
    setT('cnt-siap-kirim', n2.toLocaleString('id-ID'));
    setT('cnt-belum-ongkir', n3.toLocaleString('id-ID'));
    setT('cnt-close-po', n4.toLocaleString('id-ID'));
    setT('badge-total-kerjaan', total.toLocaleString('id-ID') + ' Prioritas');

    setT('sub-ready-alamat', n1 > 0 ? (p.readyBelumAlamat[0].nama + (n1 > 1 ? (' +' + (n1 - 1) + ' lainnya') : '')) : 'Semua alamat Ready lengkap');
    setT('sub-siap-kirim', n2 > 0 ? (p.siapKirim[0].nama + (n2 > 1 ? (' +' + (n2 - 1) + ' lainnya') : '')) : 'Belum ada antrean siap kirim');
    const readyNoOngkir = p.belumOngkir.filter(x => x.adaReady).length;
    setT('sub-belum-ongkir', readyNoOngkir > 0 ? (readyNoOngkir + ' sudah Ready, butuh ongkir') : (n3 > 0 ? 'Klik untuk isi ongkir / WA' : 'Semua invoice sudah ada ongkir'));
    if (n4 > 0) {
      const top = p.dekatClosePO[0];
      const lbl = top.diffHari === 0 ? 'Hari Ini' : (top.diffHari === 1 ? 'Besok' : ('H-' + top.diffHari));
      setT('sub-close-po', top.sarimbit + ' (' + lbl + ')');
    } else {
      setT('sub-close-po', 'Tidak ada dalam 7 hari');
    }

    setT(
      'sub-ringkas-kerjaan',
      'Ready belum alamat: ' + n1 + ' • Siap kirim: ' + n2 + ' • Belum ongkir: ' + n3 + ' • Close PO: ' + n4
    );

    if (denganToast && typeof showToast === 'function') {
      showToast('✅ Ringkasan Kerjaan Hari Ini diperbarui!');
    }
  };

  function jadwalkanRefresh() {
    clearTimeout(timerRefresh);
    timerRefresh = setTimeout(() => window.segarkanKerjaanHariIni(false), 180);
  }

  function pasangHookAutoUpdate() {
    ['renderSlip', 'renderRekap', 'renderMaster', 'segarkanTampilanSemuaHalaman'].forEach(fnName => {
      if (typeof window[fnName] === 'function' && !window[fnName].__kerjaanHooked) {
        const orig = window[fnName];
        const wrapped = function () {
          const r = orig.apply(this, arguments);
          jadwalkanRefresh();
          return r;
        };
        wrapped.__kerjaanHooked = true;
        window[fnName] = wrapped;
      }
    });
    window.segarkanKerjaanHariIni(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      pasangHookAutoUpdate();
      setTimeout(pasangHookAutoUpdate, 1200);
    });
  } else {
    pasangHookAutoUpdate();
  }
  window.addEventListener('load', () => {
    pasangHookAutoUpdate();
    setTimeout(() => window.segarkanKerjaanHariIni(false), 1800);
  });
})();
