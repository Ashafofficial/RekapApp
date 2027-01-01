(function () {
  if (window.__hmrUxUpgradeV2Loaded) return;
  window.__hmrUxUpgradeV2Loaded = true;

  const __hmrInIframe = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  const __hmrIsMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  const __hmrIsDesktopWide = function () { return window.innerWidth >= 768 && !__hmrIsMobileUa; };

  const isIndexPage = /\/$|index\.html$/i.test(location.pathname) || !!document.getElementById('page-order');
  const expandedSlipRows = new Set();
  let slipObserver = null;
  let slipRebuildTimer = null;

  const BB_DEFAULT = ['order', 'slip', 'rekap'];
  const BB_CATALOG = {
    order:      { label: 'Order',     icon: 'fa-cart-plus',    type: 'tab',  target: 'order' },
    slip:       { label: 'Customer',  icon: 'fa-users',        type: 'tab',  target: 'slip' },
    unduhnota:  { label: 'Nota',      icon: 'fa-file-invoice', type: 'page', target: 'unduh-nota.html' },
    rekap:      { label: 'Rekap',     icon: 'fa-layer-group',  type: 'tab',  target: 'rekap' },
    master:     { label: 'Master',    icon: 'fa-boxes-stacked',type: 'tab',  target: 'master' },
    dashboard:  { label: 'Dashboard', icon: 'fa-chart-line',   type: 'page', target: 'dashboard.html' },
    logistik:   { label: 'Logistik',  icon: 'fa-truck-fast',   type: 'page', target: 'logistik.html' },
    resimarketplace: { label: 'Resi MP', icon: 'fa-receipt', type: 'page', target: 'resi-marketplace.html' },
    pembukuan:  { label: 'Buku',      icon: 'fa-book',         type: 'page', target: 'pembukuan.html' },
    stoksacha:  { label: 'Stok',      icon: 'fa-cubes',        type: 'page', target: 'stok-sacha.html' },
    datadouble: { label: 'Audit',     icon: 'fa-clone',        type: 'page', target: 'datadouble.html' },
    dashboardsumber: { label: 'Sumber', icon: 'fa-chart-pie',  type: 'tab',  target: 'dashboardsumber' },
    notif:      { label: 'Aktivitas', icon: 'fa-bell',         type: 'tab',  target: 'notif' },
    pengaturan: { label: 'Atur',      icon: 'fa-gear',         type: 'tab',  target: 'pengaturan' },
    kelolaakses:{ label: 'Akses',     icon: 'fa-user-shield',  type: 'tab',  target: 'kelolaakses' }
  };
  window.HMR_BOTTOM_BAR_CATALOG = BB_CATALOG;
  window.HMR_BOTTOM_BAR_DEFAULT = BB_DEFAULT;

  function rp(n) {
    return 'Rp ' + (Math.round(Number(n) || 0)).toLocaleString('id-ID');
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }
  function escJsAttr(s) {
    return String(s || '')
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\r/g, '\\r')
      .replace(/\n/g, '\\n');
  }

  function ambilProfilAksesSekarang() {
    if (window.aksesAktif && typeof window.aksesAktif === 'object') return window.aksesAktif;
    try {
      const c = JSON.parse(localStorage.getItem('sarimbit_akses_cache') || 'null');
      if (c && typeof c === 'object') return c;
    } catch (e) {}
    return null;
  }

  function isMobileUntukBottomBar() {
    try {
      if (window.innerWidth < 768) return true;
      if (typeof window.__hmrIsMobileHp === 'function' && window.__hmrIsMobileHp()) return true;
      return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    } catch (e) {
      return window.innerWidth < 768;
    }
  }

  function isModeBacaTamuUx(profil) {
    try {
      if (typeof window.isSesiBacaSajaTamu === 'function') return window.isSesiBacaSajaTamu(profil);
    } catch (e) {}
    const a = profil || ambilProfilAksesSekarang();
    if (!a || typeof a !== 'object') return true;
    const role = String(a.role || '').trim().toLowerCase();
    const kode = String(a.kode_akses || '').trim();
    return (!kode || a.aktif !== true || role === 'readonly');
  }

  function bolehTampilDiBar(k, profil) {
    if (!BB_CATALOG[k]) return false;
    if (isModeBacaTamuUx(profil)) {
      return k === 'unduhnota' || k === 'pengaturan';
    }
    if (k === 'unduhnota' && !isMobileUntukBottomBar()) return false;
    if (k === 'pengaturan') return true;
    const isOwner = Boolean(profil && String(profil.role || '').toLowerCase() === 'owner' && profil.aktif !== false);
    if (isOwner) return true;
    if (typeof window.cekIzinMenu === 'function') {
      const checkKey = k === 'resimarketplace' ? 'resi-marketplace' : k;
      return Boolean(window.cekIzinMenu(checkKey) || window.cekIzinMenu(k));
    }
    const izin = (profil && profil.izin_menu) || {};
    return izin[k] === true;
  }

  function ambilDaftarMenuBarAktif() {
    const profil = ambilProfilAksesSekarang();
    if (isModeBacaTamuUx(profil)) {
      return ['unduhnota', 'pengaturan'];
    }
    const raw = profil && profil.izin_menu && Array.isArray(profil.izin_menu._bottom_bar)
      ? profil.izin_menu._bottom_bar
      : null;

    if (raw && raw.length > 0) {
      const valid = [];
      raw.forEach(k => {
        const key = String(k || '').trim().toLowerCase();
        if (bolehTampilDiBar(key, profil) && !valid.includes(key) && valid.length < 4) valid.push(key);
      });
      if (valid.length > 0) return valid;
    }
    const defValid = BB_DEFAULT.filter(k => bolehTampilDiBar(k, profil));
    if (defValid.length > 0) return defValid;
    const fallbackKeys = ['unduhnota', 'slip', 'rekap', 'master', 'pengaturan'].filter(k => bolehTampilDiBar(k, profil));
    return fallbackKeys.length > 0 ? fallbackKeys.slice(0, 4) : ['pengaturan'];
  }

  function deteksiMenuAktifSekarang() {
    if (window.__hmrShellActiveKey) return window.__hmrShellActiveKey === 'resi-marketplace' ? 'resimarketplace' : window.__hmrShellActiveKey;
    const path = location.pathname.toLowerCase();
    if (!isIndexPage) {
      if (path.includes('rincian-customer')) return 'slip';
      if (path.includes('unduh-nota')) return 'unduhnota';
      if (path.includes('rekap-barang')) return 'rekap';
      if (path.includes('master-barang')) return 'master';
      if (path.includes('sumber')) return 'dashboardsumber';
      if (path.includes('log-aktivitas')) return 'notif';
      if (path.includes('pengaturan')) return 'pengaturan';
      if (path.includes('kelola-akses')) return 'kelolaakses';
      if (path.includes('resi-marketplace')) return 'resimarketplace';
      if (path.includes('dashboard')) return 'dashboard';
      if (path.includes('pembukuan')) return 'pembukuan';
      if (path.includes('logistik')) return 'logistik';
      if (path.includes('stok-sacha')) return 'stoksacha';
      if (path.includes('datadouble')) return 'datadouble';
      return 'more';
    }
    const activePage = document.querySelector('.page.active');
    if (!activePage || !activePage.id) return 'order';
    return activePage.id.replace(/^page-/, '');
  }

  // =========================================================================
  // 1. BILAH NAVIGASI BAWAH RAMPING & CUSTOM PER ID
  // =========================================================================
  function sinkronBottomBarAktif() {
    const bar = document.getElementById('hmr-mobile-bottom-bar');
    if (!bar) return;
    const aktif = deteksiMenuAktifSekarang();
    const tombolList = Array.from(bar.querySelectorAll('.hmr-bb-item'));
    const adaDiBar = tombolList.some(b => b.dataset.bbTab === aktif);
    tombolList.forEach(btn => {
      const k = btn.dataset.bbTab;
      btn.classList.toggle('active', adaDiBar ? (k === aktif) : (k === 'more'));
    });
  }

  function bukaLaciMenuSubpage() {
    let sheet = document.getElementById('hmr-subpage-more-sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.id = 'hmr-subpage-more-sheet';
      sheet.className = 'fixed inset-0 z-[180] bg-slate-900/55 backdrop-blur-sm items-end justify-center p-3';
      sheet.onclick = function (e) { if (e.target === sheet) sheet.classList.remove('open'); };
      sheet.innerHTML = `
        <div class="bg-white rounded-[1.8rem] w-full max-w-md p-4 shadow-2xl border border-white space-y-3 mb-14">
          <div class="flex items-center justify-between">
            <span class="text-xs font-black text-slate-800 uppercase tracking-wider">Semua Menu Aplikasi</span>
            <button type="button" onclick="document.getElementById('hmr-subpage-more-sheet').classList.remove('open')" class="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xs"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div id="hmr-subpage-more-grid" class="grid grid-cols-3 gap-2"></div>
        </div>
      `;
      document.body.appendChild(sheet);
    }

    const grid = document.getElementById('hmr-subpage-more-grid');
    if (grid) {
      const profil = ambilProfilAksesSekarang();
      const isTamu = isModeBacaTamuUx(profil);
      const isOwner = Boolean(profil && String(profil.role || '').toLowerCase() === 'owner');
      const isReadonly = !profil || String(profil.role || '').toLowerCase() === 'readonly';
      const izin = (profil && profil.izin_menu) || {};
      const keys = isTamu ? ['unduhnota', 'pengaturan'] : Object.keys(BB_CATALOG).filter(k => {
        if (k === 'unduhnota' && !isMobileUntukBottomBar()) return false;
        if (k === 'kelolaakses') return isOwner || (!isReadonly && izin.kelolaakses === true);
        if (isOwner || k === 'pengaturan') return true;
        if (isReadonly) return k === 'pengaturan' || izin[k] === true;
        if (typeof window.cekIzinMenu === 'function') {
          const checkKey = k === 'resimarketplace' ? 'resi-marketplace' : k;
          return window.cekIzinMenu(checkKey) || window.cekIzinMenu(k);
        }
        return izin[k] === true;
      });
      grid.innerHTML = keys.map(k => {
        const it = BB_CATALOG[k];
        return `
          <button type="button" onclick="document.getElementById('hmr-subpage-more-sheet').classList.remove('open'); klikBottomBarHmr('${k}')" class="p-2.5 rounded-2xl bg-slate-50 hover:bg-blue-50 border border-slate-200/70 flex flex-col items-center gap-1.5 text-slate-700 active:scale-95 transition-all">
            <i class="fa-solid ${it.icon} text-blue-600 text-sm"></i>
            <span class="text-[10px] font-extrabold">${it.label}</span>
          </button>
        `;
      }).join('');
    }
    sheet.classList.add('open');
  }

  window.renderBottomBarHmr = function () {
    if (__hmrInIframe) return;
    if (!document.body) return;
    let nav = document.getElementById('hmr-mobile-bottom-bar');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'hmr-mobile-bottom-bar';
      nav.setAttribute('aria-label', 'Navigasi Cepat');
      document.body.appendChild(nav);
    }

    const shortcuts = ambilDaftarMenuBarAktif();
    const tamuMode = isModeBacaTamuUx();
    const tombolHTML = shortcuts.map(k => {
      const it = BB_CATALOG[k];
      return `
        <button type="button" class="hmr-bb-item" data-bb-tab="${k}" onclick="klikBottomBarHmr('${k}')">
          <i class="fa-solid ${it.icon}"></i>
          <span>${it.label}</span>
        </button>
      `;
    }).join('') + (tamuMode ? '' : `
      <button type="button" class="hmr-bb-item" data-bb-tab="more" onclick="klikBottomBarHmr('more')">
        <i class="fa-solid fa-bars"></i>
        <span>Lainnya</span>
      </button>
    `);

    nav.innerHTML = tombolHTML;
    sinkronBottomBarAktif();
  };

  window.klikBottomBarHmr = function (key) {
    if (key === 'more') {
      const nowMore = Date.now();
      if (nowMore - (window.__hmrLastMoreClickTs || 0) < 220) return;
      window.__hmrLastMoreClickTs = nowMore;
      if (!isIndexPage) {
        bukaLaciMenuSubpage();
        return;
      }
      if (typeof window.__hmrMarkActiveNav === 'function') {
        window.__hmrMarkActiveNav(deteksiMenuAktifSekarang());
      }
      const aside = document.getElementById('main-sidebar');
      const overlay = document.getElementById('sidebar-overlay');
      if (aside) {
        const sedangTertutup = aside.classList.contains('-translate-x-full') || getComputedStyle(aside).display === 'none';
        aside.classList.remove('hidden');
        aside.style.zIndex = '160';
        if (overlay) overlay.style.zIndex = '155';
        if (sedangTertutup) {
          aside.classList.remove('-translate-x-full');
          if (overlay) overlay.classList.remove('hidden');
        } else {
          aside.classList.add('-translate-x-full');
          if (overlay) overlay.classList.add('hidden');
        }
      } else {
        bukaLaciMenuSubpage();
      }
      return;
    }

    const item = BB_CATALOG[key];
    if (!item) return;

    const dalamIframeSpa = (function () {
      try { return window.self !== window.top && Boolean(window.parent && window.parent.__hmrSpaHost); } catch (e) { return false; }
    })();

    if (window.__hmrSpaHost && typeof window.bukaSubpageHmr === 'function') {
      const targetKey = (item.type === 'tab' && item.target) ? item.target : key;
      if (deteksiMenuAktifSekarang() === targetKey) return;
      window.bukaSubpageHmr(targetKey);
      return;
    }

    // Jika berada di dalam iframe SPA (termasuk subpage tanpa app-routes.js),
    // arahkan SEMUA menu (baik type 'tab' seperti master/rekap/slip maupun 'page') langsung ke bukaSubpageHmr induk
    if (dalamIframeSpa && typeof window.parent.bukaSubpageHmr === 'function') {
      const targetKey = (item.type === 'tab' && item.target) ? item.target : key;
      if (deteksiMenuAktifSekarang() === key || deteksiMenuAktifSekarang() === targetKey) return;
      window.parent.bukaSubpageHmr(targetKey);
      return;
    }

    const __splitTarget = (window.HMR_SPLIT_ACTIVE && (window.HMR_SPLIT_ACTIVE[key] || window.HMR_SPLIT_ACTIVE[item.target])) || '';
    if (__splitTarget) {
      if (deteksiMenuAktifSekarang() === key) return;
      if (typeof window.hmrNavigasiMenu === 'function') window.hmrNavigasiMenu(item.target || key);
      else window.location.href = __splitTarget;
      return;
    }

    if (item.type === 'page') {
      if (deteksiMenuAktifSekarang() === key) return;
      window.location.href = item.target;
      return;
    }

    // Tipe 'tab' (milik index.html)
    if (!isIndexPage) {
      try {
        sessionStorage.setItem('hmr_bb_jump_tab', item.target);
        // Perbarui memori tampilan agar tidak membajak tab tujuan setelah kembali ke index.html
        const rawMem = sessionStorage.getItem('sarimbit_memori_tampilan');
        if (rawMem) {
          const mem = JSON.parse(rawMem);
          if (mem && typeof mem === 'object') {
            mem.activeTab = item.target;
            sessionStorage.setItem('sarimbit_memori_tampilan', JSON.stringify(mem));
          }
        }
      } catch (e) {}
      window.location.href = 'index.html';
      return;
    }

    const aside = document.getElementById('main-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (aside && !aside.classList.contains('-translate-x-full')) {
      aside.classList.add('-translate-x-full');
      if (overlay) overlay.classList.add('hidden');
    }

    if (typeof window.switchTab === 'function') {
      window.switchTab(item.target);
    }
    setTimeout(sinkronBottomBarAktif, 50);
  };

  function pasangBottomBarMobile() {
    window.renderBottomBarHmr();

    if (isIndexPage && typeof window.switchTab === 'function' && !window.switchTab.__bbHooked) {
      const origSwitch = window.switchTab;
      window.switchTab = function (t, opsi) {
        if (opsi && opsi.dariSesi && window.__hmrPendingJumpTab && Date.now() < (window.__hmrPendingJumpUntil || 0) && t !== window.__hmrPendingJumpTab) {
          return origSwitch.call(this, window.__hmrPendingJumpTab, opsi);
        }
        if (!(opsi && opsi.dariSesi) && window.__hmrPendingJumpTab && t !== window.__hmrPendingJumpTab) {
          window.__hmrPendingJumpTab = null;
        }
        const res = origSwitch.apply(this, arguments);
        setTimeout(sinkronBottomBarAktif, 30);
        return res;
      };
      window.switchTab.__bbHooked = true;
    }

    if (typeof window.terapkanHakAksesKeUI === 'function' && !window.terapkanHakAksesKeUI.__bbHooked) {
      const origAkses = window.terapkanHakAksesKeUI;
      window.terapkanHakAksesKeUI = function () {
        const res = origAkses.apply(this, arguments);
        setTimeout(() => {
          window.renderBottomBarHmr();
          if (isModeBacaTamuUx() && typeof window.tutupQuickSearch === 'function') window.tutupQuickSearch();
        }, 30);
        return res;
      };
      window.terapkanHakAksesKeUI.__bbHooked = true;
    }

    // Cek lompatan tab dari subpage
    if (isIndexPage) {
      try {
        const tabJump = sessionStorage.getItem('hmr_bb_jump_tab');
        if (tabJump) {
          sessionStorage.removeItem('hmr_bb_jump_tab');
          window.__hmrPendingJumpTab = tabJump;
          window.__hmrPendingJumpUntil = Date.now() + 3500;
          try {
            const rawMem = sessionStorage.getItem('sarimbit_memori_tampilan');
            if (rawMem) {
              const mem = JSON.parse(rawMem);
              if (mem && typeof mem === 'object') {
                mem.activeTab = tabJump;
                sessionStorage.setItem('sarimbit_memori_tampilan', JSON.stringify(mem));
              }
            }
          } catch (e) {}
          const jalankanLompatan = () => {
            if (window.__hmrPendingJumpTab !== tabJump) return;
            if (typeof window.switchTab === 'function') window.switchTab(tabJump);
            sinkronBottomBarAktif();
          };
          jalankanLompatan();
          setTimeout(jalankanLompatan, 250);
          setTimeout(jalankanLompatan, 800);
        }
      } catch (e) {}
    }
  }

  // =========================================================================
  // 2. KARTU CUSTOMER RINGKAS BUKA-TUTUP (KHUSUS HP DI RINCIAN CUSTOMER)
  // =========================================================================
  function bangunPetaRingkasanCustomer() {
    const mapByKey = new Map();
    const orders = (typeof orderData !== 'undefined' && Array.isArray(orderData)) ? orderData : [];
    const grup = new Map();

    orders.forEach(o => {
      if (!o || o.syncstatus === -1) return;
      const idc = String(o.idcustomer || o.idCustomer || o.id || '').trim();
      if (!idc) return;
      if (!grup.has(idc)) grup.set(idc, []);
      grup.get(idc).push(o);
    });

    grup.forEach((items, idc) => {
      const head = items[0] || {};
      let bruto = 0, pcs = 0;
      const srmSet = new Set();
      items.forEach(it => {
        const q = Number(it.jumlah) || 0;
        const h = Number(it.harga) || 0;
        bruto += q * h;
        pcs += q;
        if (it.sarimbit) srmSet.add(String(it.sarimbit).trim());
      });

      const dTipe = String(head.diskonTipe || 'none').toLowerCase();
      const dNilai = Number(head.diskonNilai) || 0;
      let diskon = 0;
      if (dTipe === 'persen') diskon = Math.round((bruto * dNilai) / 100);
      else if (dTipe === 'angka' || dTipe === 'rp') diskon = dNilai;

      const ongkir = Number(head.ongkir) || 0;
      const total = Math.max(0, bruto - diskon) + ongkir;

      let masuk = 0;
      if (Array.isArray(head.riwayat_pembayaran) && head.riwayat_pembayaran.length > 0) {
        masuk = head.riwayat_pembayaran.reduce((s, r) => s + (Number(r && r.nominal) || 0), 0);
      } else {
        masuk = (Number(head.cicilan1) || Number(head.dp) || 0) + (Number(head.cicilan2) || 0) + (Number(head.cicilan3) || Number(head.bayar) || 0);
      }
      const sisa = Math.max(0, total - masuk);

      const info = {
        idcustomer: idc,
        nama: String(head.customer || 'Pelanggan').trim(),
        telp: String(head.telepon || head.telp || '').trim(),
        toko: String(head.toko || '').trim(),
        sarimbit: Array.from(srmSet).join(', ') || '-',
        pcs,
        total,
        masuk,
        sisa
      };

      const idAman = btoa(unescape(encodeURIComponent(idc))).replace(/[^a-zA-Z0-9]/g, '');
      mapByKey.set(idc, info);
      mapByKey.set(idAman, info);
      mapByKey.set(idc.replace(/[^a-zA-Z0-9]/g, ''), info);
      const telpClean = info.telp.replace(/[^0-9]/g, '');
      if (telpClean) mapByKey.set('T:' + telpClean + '|' + info.nama.toLowerCase(), info);
    });

    return mapByKey;
  }

  function cariInfoBarisSlip(tr, peta) {
    const rowId = String(tr.id || '').replace(/^slip-row-/, '');
    if (peta.has(rowId)) return peta.get(rowId);

    const namaEl = tr.querySelector('[id^="slip-nama-"], h3, h4');
    const nama = namaEl ? String(namaEl.textContent || '').trim() : '';
    const waBtn = tr.querySelector('button[onclick*="hubungiWA"]');
    const telp = waBtn ? String(waBtn.textContent || '').replace(/[^0-9]/g, '') : '';
    if (telp && nama && peta.has('T:' + telp + '|' + nama.toLowerCase())) {
      return peta.get('T:' + telp + '|' + nama.toLowerCase());
    }

    const tokoEl = tr.querySelector('[id^="slip-toko-"]');
    const teks = String(tr.textContent || '');
    const mPcs = teks.match(/(\d+)\s*Pcs/i);
    return {
      idcustomer: rowId,
      nama: nama || 'Customer',
      telp: waBtn ? String(waBtn.textContent || '').trim() : '',
      toko: tokoEl ? String(tokoEl.textContent || '').trim() : '',
      sarimbit: '-',
      pcs: mPcs ? Number(mPcs[1]) : 0,
      total: 0,
      masuk: 0,
      sisa: -1
    };
  }

  /* DISABLED_SLIP_LACI: blok pasangObserverSlip/terapkanKartuRingkasSlip dihapus agar tidak memicu MutationObserver kosong */

  // =========================================================================
  // 3. PENCARIAN CEPAT LINTAS MENU (QUICK SEARCH GLOBAL — UPGRADE BATCH 1)
  // =========================================================================
  let qsCacheOrders = [];
  let qsCacheOrdersArchived = [];
  let qsCacheMaster = [];
  let qsCacheStokSacha = null;
  let qsLoadedOrdersFromDb = false;
  let qsLoadedArchivedFromDb = false;
  let qsLoadedMasterFromDb = false;
  let qsActiveTab = 'semua'; // semua | customer | sarimbit | master | stok | menu
  let qsIncludeArsip = false;
  const QS_TABS_ORDER = ['semua', 'customer', 'sarimbit', 'master', 'stok', 'menu'];
  const QS_HISTORY_KEY = 'hmr_qs_history_v1';

  const QS_MENU_ITEMS = [
    { key: 'order', label: 'Input Order', kw: 'input order tambah pesanan baru', icon: 'fa-cart-plus' },
    { key: 'slip', label: 'Rincian Customer', kw: 'rincian customer slip invoice tagihan nota wa pdf', icon: 'fa-users' },
    { key: 'rekap', label: 'Rekap Barang', kw: 'rekap barang sarimbit produksi', icon: 'fa-layer-group' },
    { key: 'master', label: 'Master Barang', kw: 'master barang harga katalog pusat', icon: 'fa-boxes-stacked' },
    { key: 'dashboard', label: 'Dashboard', kw: 'dashboard omset grafik statistik', icon: 'fa-chart-line' },
    { key: 'pembukuan', label: 'Pembukuan', kw: 'pembukuan kas keuangan masuk keluar dp lunas', icon: 'fa-book' },
    { key: 'logistik', label: 'Logistik', kw: 'logistik pengiriman resi paket ekspedisi ocr', icon: 'fa-truck-fast' },
    { key: 'resimarketplace', label: 'Resi Marketplace', kw: 'resi marketplace shopee tiktok lazada telegram', icon: 'fa-receipt' },
    { key: 'stoksacha', label: 'Stok Sacha', kw: 'stok sacha gudang sisa stok', icon: 'fa-cubes' },
    { key: 'datadouble', label: 'Audit Data Ganda', kw: 'audit data ganda double duplikat cek', icon: 'fa-clone' },
    { key: 'dashboardsumber', label: 'Sumber Order', kw: 'sumber order kanal wa tiktok ig reseller', icon: 'fa-chart-pie' },
    { key: 'notif', label: 'Log Aktivitas', kw: 'log aktivitas riwayat hapus edit', icon: 'fa-bell' },
    { key: 'pengaturan', label: 'Pengaturan', kw: 'pengaturan toko tema backup', icon: 'fa-gear' },
    { key: 'kelolaakses', label: 'Kelola Akses', kw: 'kelola akses pin admin kasir izin', icon: 'fa-user-shield' }
  ];

  function normPhone08(str) {
    let d = String(str || '').replace(/\D+/g, '');
    if (!d) return '';
    if (d.startsWith('62')) d = '0' + d.slice(2);
    else if (d.startsWith('8')) d = '0' + d;
    return d;
  }

  function isOrderArsipQs(o) {
    if (!o) return false;
    return o.isarchived === true || o.isArchived === true || o.isarchived === 1 || o.isArchived === 1;
  }

  function bacaRiwayatQs() {
    try {
      const arr = JSON.parse(localStorage.getItem(QS_HISTORY_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter(x => typeof x === 'string' && x.trim().length >= 2).slice(0, 5) : [];
    } catch (e) {
      return [];
    }
  }

  function simpanRiwayatQs(queryStr) {
    const clean = String(queryStr || '').trim().slice(0, 60);
    if (clean.length < 2) return;
    try {
      const prev = bacaRiwayatQs().filter(x => x.toLowerCase() !== clean.toLowerCase());
      prev.unshift(clean);
      localStorage.setItem(QS_HISTORY_KEY, JSON.stringify(prev.slice(0, 5)));
    } catch (e) {}
  }

  window.hapusRiwayatQuickSearch = function () {
    try { localStorage.removeItem(QS_HISTORY_KEY); } catch (e) {}
    window.jalankanQuickSearchGlobal();
  };

  window.pakaiRiwayatQuickSearch = function (qStr) {
    const inp = document.getElementById('input-quick-search-global');
    if (!inp) return;
    inp.value = String(qStr || '');
    inp.focus({ preventScroll: true });
    window.jalankanQuickSearchGlobal();
  };

  function muatStokSachaLokal() {
    if (Array.isArray(qsCacheStokSacha) && qsCacheStokSacha.length) return qsCacheStokSacha;
    try {
      if (window.top && Array.isArray(window.top.__sachaMasterList) && window.top.__sachaMasterList.length) {
        qsCacheStokSacha = window.top.__sachaMasterList;
        return qsCacheStokSacha;
      }
      if (Array.isArray(window.__sachaMasterList) && window.__sachaMasterList.length) {
        qsCacheStokSacha = window.__sachaMasterList;
        return qsCacheStokSacha;
      }
      const raw = localStorage.getItem('sacha_master_barang_cache');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          qsCacheStokSacha = parsed;
          return qsCacheStokSacha;
        }
        if (parsed && Array.isArray(parsed.data)) {
          qsCacheStokSacha = parsed.data;
          return qsCacheStokSacha;
        }
      }
    } catch (e) {}
    return [];
  }

  function segarkanPointerRamQs() {
    try {
      const topSc = (window.top && window.top.__hmrSharedCache) ? window.top.__hmrSharedCache : null;
      if (topSc && Array.isArray(topSc.orders) && topSc.orders.length) qsCacheOrders = topSc.orders;
      if (topSc && Array.isArray(topSc.master) && topSc.master.length) qsCacheMaster = topSc.master;
    } catch (e) {}
    if (typeof orderData !== 'undefined' && Array.isArray(orderData) && orderData.length) qsCacheOrders = orderData;
    if (typeof masterData !== 'undefined' && Array.isArray(masterData) && masterData.length) qsCacheMaster = masterData;
  }

  window.addEventListener('hmr-local-data-changed', function () {
    qsLoadedArchivedFromDb = false;
    qsCacheOrdersArchived = [];
    qsCacheStokSacha = null;
    segarkanPointerRamQs();
  });

  async function siapkanDataQuickSearch(perluMasterDb, perluArsipDb) {
    segarkanPointerRamQs();
    if (typeof dbLokal === 'undefined') return;
    try {
      if (!qsCacheOrders.length && !qsLoadedOrdersFromDb && dbLokal.orders) {
        qsLoadedOrdersFromDb = true;
        if (!dbLokal.isOpen()) await dbLokal.open();
        const allOrd = await dbLokal.orders.toArray();
        qsCacheOrders = allOrd.filter(o => o && o.syncstatus !== -1 && !isOrderArsipQs(o));
        qsCacheOrdersArchived = allOrd.filter(o => o && o.syncstatus !== -1 && isOrderArsipQs(o));
        qsLoadedArchivedFromDb = true;
      }
      if (perluArsipDb && !qsLoadedArchivedFromDb && dbLokal.orders) {
        qsLoadedArchivedFromDb = true;
        if (!dbLokal.isOpen()) await dbLokal.open();
        const allOrd = await dbLokal.orders.toArray();
        qsCacheOrdersArchived = allOrd.filter(o => o && o.syncstatus !== -1 && isOrderArsipQs(o));
      }
      // Jangan baca 155rb baris master kecuali query >= 3 huruf atau tab Master aktif
      if (perluMasterDb && !qsCacheMaster.length && !qsLoadedMasterFromDb && dbLokal.master) {
        qsLoadedMasterFromDb = true;
        if (!dbLokal.isOpen()) await dbLokal.open();
        qsCacheMaster = await dbLokal.master.toArray();
      }
    } catch (e) {}
  }

  function tutupDropdownAktifSebelumQs() {
    try {
      if (typeof window.tutupSemuaDropdownFilterSlip === 'function') window.tutupSemuaDropdownFilterSlip();
      const iframes = document.querySelectorAll('iframe.hmr-shell-iframe');
      iframes.forEach(fr => {
        try {
          if (fr.contentWindow && typeof fr.contentWindow.tutupSemuaDropdownFilterSlip === 'function') {
            fr.contentWindow.tutupSemuaDropdownFilterSlip();
          }
        } catch (e) {}
      });
    } catch (e) {}
  }

  function perbaruiUiChipQs() {
    const modal = document.getElementById('modal-quick-search-global');
    if (!modal) return;
    modal.querySelectorAll('.hmr-qs-chip[data-qs-tab]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.qsTab === qsActiveTab);
    });
    const btnArsip = document.getElementById('hmr-qs-toggle-arsip');
    if (btnArsip) {
      btnArsip.classList.toggle('is-on', qsIncludeArsip);
      btnArsip.setAttribute('aria-pressed', qsIncludeArsip ? 'true' : 'false');
    }
  }

  window.setTabQuickSearch = function (tab) {
    if (!QS_TABS_ORDER.includes(tab)) return;
    qsActiveTab = tab;
    perbaruiUiChipQs();
    const inp = document.getElementById('input-quick-search-global');
    if (inp) inp.focus({ preventScroll: true });
    if (tab === 'master' && !qsCacheMaster.length && !qsLoadedMasterFromDb) {
      siapkanDataQuickSearch(true, qsIncludeArsip).then(() => window.jalankanQuickSearchGlobal());
    }
    window.jalankanQuickSearchGlobal();
  };

  window.toggleArsipQuickSearch = function () {
    qsIncludeArsip = !qsIncludeArsip;
    perbaruiUiChipQs();
    const inp = document.getElementById('input-quick-search-global');
    if (inp) inp.focus({ preventScroll: true });
    if (qsIncludeArsip && !qsLoadedArchivedFromDb) {
      siapkanDataQuickSearch(false, true).then(() => window.jalankanQuickSearchGlobal());
    } else {
      window.jalankanQuickSearchGlobal();
    }
  };

  function buatModalQuickSearch() {
    let modal = document.getElementById('modal-quick-search-global');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'modal-quick-search-global';
    modal.className = 'hidden fixed inset-0 z-[280] bg-slate-900/55 backdrop-blur-sm flex items-start justify-center pt-10 sm:pt-16 px-3 sm:px-4';
    modal.onclick = function (e) { if (e.target === modal) tutupQuickSearch(); };

    modal.innerHTML = `
      <div class="hmr-qs-shell bg-white rounded-[1.8rem] w-full max-w-xl max-h-[82vh] shadow-2xl border border-white overflow-hidden flex flex-col">
        <div class="hmr-qs-bar p-3.5 border-b border-slate-100 flex items-center gap-2.5 shrink-0">
          <div class="w-9 h-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-magnifying-glass text-sm"></i>
          </div>
          <input type="text" id="input-quick-search-global" oninput="jalankanQuickSearchGlobal()" placeholder="Cari customer, WA (08/628), resi, sarimbit, barang, menu..." autocomplete="off" class="flex-1 h-10 bg-transparent text-xs sm:text-sm font-bold text-slate-800 outline-none border-none">
          <button type="button" id="hmr-qs-clear-input" onclick="(function(){var i=document.getElementById('input-quick-search-global');if(i){i.value='';i.focus();jalankanQuickSearchGlobal();}})()" class="hidden w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center shrink-0" title="Bersihkan">
            <i class="fa-solid fa-delete-left text-[11px]"></i>
          </button>
          <button type="button" onclick="tutupQuickSearch()" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0" title="Tutup (Esc)">
            <i class="fa-solid fa-xmark text-xs"></i>
          </button>
        </div>

        <div class="hmr-qs-chips-wrap shrink-0">
          <div class="hmr-qs-chips-scroll" role="tablist" aria-label="Kategori Pencarian Cepat">
            <button type="button" class="hmr-qs-chip is-active" data-qs-tab="semua" onclick="setTabQuickSearch('semua')">Semua</button>
            <button type="button" class="hmr-qs-chip" data-qs-tab="customer" onclick="setTabQuickSearch('customer')">Customer</button>
            <button type="button" class="hmr-qs-chip" data-qs-tab="sarimbit" onclick="setTabQuickSearch('sarimbit')">Sarimbit</button>
            <button type="button" class="hmr-qs-chip" data-qs-tab="master" onclick="setTabQuickSearch('master')">Master</button>
            <button type="button" class="hmr-qs-chip" data-qs-tab="stok" onclick="setTabQuickSearch('stok')">Stok</button>
            <button type="button" class="hmr-qs-chip" data-qs-tab="menu" onclick="setTabQuickSearch('menu')">Menu</button>
          </div>
          <button type="button" id="hmr-qs-toggle-arsip" class="hmr-qs-arsip-toggle" aria-pressed="false" onclick="toggleArsipQuickSearch()" title="Sertakan data arsip dalam pencarian">
            <i class="fa-solid fa-box-archive text-[10px]"></i><span>Arsip</span>
          </button>
        </div>

        <div id="hasil-quick-search-global" class="hidden p-3 overflow-y-auto space-y-3 max-h-[62vh] custom-scrollbar"></div>
      </div>
    `;
    document.body.appendChild(modal);
    // Pastikan scroll sentuh vertikal di HP Android mulus & turunkan keyboard saat mulai menggeser daftar hasil
    const hasilEl = modal.querySelector('#hasil-quick-search-global');
    if (hasilEl && !hasilEl.__hmrTouchScrollBound) {
      hasilEl.__hmrTouchScrollBound = true;
      let startY = 0;
      hasilEl.addEventListener('touchstart', function (ev) {
        if (ev.touches && ev.touches.length === 1) startY = ev.touches[0].clientY;
      }, { passive: true });
      hasilEl.addEventListener('touchmove', function (ev) {
        if (!ev.touches || ev.touches.length !== 1) return;
        const dy = Math.abs(ev.touches[0].clientY - startY);
        if (dy > 10) {
          const inp = document.getElementById('input-quick-search-global');
          if (inp && document.activeElement === inp && window.innerWidth < 768) {
            inp.blur();
          }
        }
      }, { passive: true });
    }
    perbaruiUiChipQs();
    return modal;
  }

  let qsVvBound = false;
  function sinkronTinggiScrollQsHp() {
    const m = document.getElementById('modal-quick-search-global');
    if (!m || m.classList.contains('hidden')) return;
    if (window.innerWidth >= 768) {
      m.style.removeProperty('--hmr-qs-list-max-h');
      m.style.removeProperty('--hmr-qs-shell-max-h');
      return;
    }
    const vv = window.visualViewport;
    const vvH = (vv && Number(vv.height) > 120) ? Number(vv.height) : (window.innerHeight || 640);
    const barEl = m.querySelector('.hmr-qs-bar');
    const chipsEl = m.querySelector('.hmr-qs-chips-wrap');
    const barH = barEl ? (barEl.getBoundingClientRect().height || 50) : 50;
    const chipsH = chipsEl ? (chipsEl.getBoundingClientRect().height || 46) : 46;
    const shellMaxH = Math.max(220, Math.floor(vvH - 16));
    const listMaxH = Math.max(120, Math.floor(vvH - barH - chipsH - 36));
    m.style.setProperty('--hmr-qs-shell-max-h', shellMaxH + 'px');
    m.style.setProperty('--hmr-qs-list-max-h', listMaxH + 'px');
  }
  function pasangListenerViewportQs(aktif) {
    if (aktif && !qsVvBound) {
      qsVvBound = true;
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', sinkronTinggiScrollQsHp, { passive: true });
        window.visualViewport.addEventListener('scroll', sinkronTinggiScrollQsHp, { passive: true });
      }
      window.addEventListener('resize', sinkronTinggiScrollQsHp, { passive: true });
    } else if (!aktif && qsVvBound) {
      qsVvBound = false;
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', sinkronTinggiScrollQsHp);
        window.visualViewport.removeEventListener('scroll', sinkronTinggiScrollQsHp);
      }
      window.removeEventListener('resize', sinkronTinggiScrollQsHp);
    }
  }

  let qsCloseTimer = null;
  let qsBtnShowTimer = null;
  let qsOpenRaf1 = 0;
  let qsOpenRaf2 = 0;
  let qsOpenSeq = 0;

  function _batalOpenRafQs() {
    if (qsOpenRaf1) { cancelAnimationFrame(qsOpenRaf1); qsOpenRaf1 = 0; }
    if (qsOpenRaf2) { cancelAnimationFrame(qsOpenRaf2); qsOpenRaf2 = 0; }
  }

  function pasangTombolQuickSearch() {
    // Jangan pernah buat tombol/modal Cari Cepat tersembunyi di dalam iframe (shell induk yang menangani + mobile-spa-keepalive forward Ctrl+K)
    try { if (window.self !== window.top) return; } catch (e) { return; }
    if (document.getElementById("hmr-quick-search-btn") || !document.body) return;
    buatModalQuickSearch();

    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
    const kbdLabel = isMac ? "⌘K" : "Ctrl K";

    const btn = document.createElement("button");
    btn.id = "hmr-quick-search-btn";
    btn.type = "button";
    btn.title = "Pencarian Cepat (Klik atau " + kbdLabel + ")";
    // Trigger Desktop & Mobile = KLIK (tidak lagi hover instan 25ms agar tidak terbuka tak sengaja)
    btn.onclick = () => window.bukaQuickSearch(false);
    btn.innerHTML = '<i class="fa-solid fa-magnifying-glass text-blue-600 text-xs"></i><span class="hidden sm:inline">Cari Cepat</span><kbd class="hmr-qs-btn-kbd">' + kbdLabel + '</kbd>';
    document.body.appendChild(btn);

    document.addEventListener("keydown", function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && String(ev.key || "").toLowerCase() === "k") {
        ev.preventDefault();
        window.bukaQuickSearch(false);
      } else if (ev.key === "Escape") {
        const m = document.getElementById("modal-quick-search-global");
        if (m && !m.classList.contains("hidden")) {
          window.tutupQuickSearch();
        }
      }
    });
  }

  window.bukaQuickSearch = function () {
    if (isModeBacaTamuUx()) {
      if (typeof window.tutupQuickSearch === 'function') window.tutupQuickSearch();
      return;
    }
    // Jika dipanggil dari dalam iframe, teruskan ke induk
    try {
      if (window.self !== window.top && window.top && typeof window.top.bukaQuickSearch === 'function') {
        window.top.bukaQuickSearch(false);
        return;
      }
    } catch (e) {}

    tutupDropdownAktifSebelumQs();
    buatModalQuickSearch();
    const m = document.getElementById("modal-quick-search-global");
    const inp = document.getElementById("input-quick-search-global");
    const btn = document.getElementById("hmr-quick-search-btn");

    qsOpenSeq++;
    const seqIni = qsOpenSeq;
    _batalOpenRafQs();
    if (qsCloseTimer) { clearTimeout(qsCloseTimer); qsCloseTimer = null; }
    if (qsBtnShowTimer) { clearTimeout(qsBtnShowTimer); qsBtnShowTimer = null; }

    if (btn) btn.classList.add("hmr-qs-btn-hidden");
    if (m) {
      m.classList.remove("hmr-qs-hover-mode");
      m.classList.remove("hidden");
      pasangListenerViewportQs(true);
      sinkronTinggiScrollQsHp();
      qsOpenRaf1 = requestAnimationFrame(() => {
        qsOpenRaf1 = 0;
        if (seqIni !== qsOpenSeq) return;
        qsOpenRaf2 = requestAnimationFrame(() => {
          qsOpenRaf2 = 0;
          if (seqIni !== qsOpenSeq) return;
          m.classList.add("hmr-qs-open");
          sinkronTinggiScrollQsHp();
        });
      });
    }

    // Lazy-load order dari RAM (dan arsip hanya jika toggle ON); jangan load 155rb Master saat baru dibuka
    siapkanDataQuickSearch(qsActiveTab === 'master', qsIncludeArsip);
    perbaruiUiChipQs();
    if (inp) {
      inp.focus({ preventScroll: true });
      inp.select();
    }
    if (typeof window.jalankanQuickSearchGlobal === 'function') {
      window.jalankanQuickSearchGlobal();
    }
  };

  window.tutupQuickSearch = function () {
    const m = document.getElementById("modal-quick-search-global");
    const btn = document.getElementById("hmr-quick-search-btn");
    const inp = document.getElementById("input-quick-search-global");

    qsOpenSeq++;
    _batalOpenRafQs();
    pasangListenerViewportQs(false);

    if (inp && document.activeElement === inp) inp.blur();
    if (!m || m.classList.contains("hidden")) {
      if (m) m.classList.remove("hmr-qs-open", "hmr-qs-hover-mode");
      if (btn) btn.classList.remove("hmr-qs-btn-hidden");
      return;
    }

    m.classList.remove("hmr-qs-open", "hmr-qs-hover-mode");
    if (qsBtnShowTimer) clearTimeout(qsBtnShowTimer);
    qsBtnShowTimer = setTimeout(() => {
      if (btn) btn.classList.remove("hmr-qs-btn-hidden");
      qsBtnShowTimer = null;
    }, 65);

    if (qsCloseTimer) clearTimeout(qsCloseTimer);
    qsCloseTimer = setTimeout(() => {
      if (!m.classList.contains("hmr-qs-open")) m.classList.add("hidden");
      qsCloseTimer = null;
    }, 185);
  };

  function jalankanAksiPadaIframeSlip(fnAction) {
    if (window.__hmrSpaHost && typeof window.bukaSubpageHmr === 'function') {
      window.bukaSubpageHmr('slip');
    } else if (typeof window.switchTab === 'function') {
      window.switchTab('slip');
    } else if (!isIndexPage) {
      // Sudah di rincian-customer.html standalone
      fnAction(window, document);
      return;
    }

    const token = Date.now() + Math.random();
    window.__hmrQsJumpToken = token;

    const coba = (percobaan) => {
      if (window.__hmrQsJumpToken !== token) return;
      const iframe = document.querySelector('iframe.hmr-shell-iframe[data-hmr-key="slip"]');
      let targetWin = window;
      let targetDoc = document;
      if (iframe) {
        try {
          if (!iframe.contentDocument || !iframe.contentWindow || iframe.contentDocument.readyState === 'loading') {
            if (percobaan < 45) setTimeout(() => coba(percobaan + 1), 150);
            return;
          }
          targetWin = iframe.contentWindow;
          targetDoc = iframe.contentDocument;
        } catch (e) {
          return;
        }
      }
      const selesai = fnAction(targetWin, targetDoc, percobaan);
      if (selesai === false && percobaan < 45) {
        setTimeout(() => coba(percobaan + 1), 150);
      }
    };
    setTimeout(() => coba(0), 60);
  }

  window.aksiQuickSearchCustomer = function (aksi, idCust, nama, telp) {
    const qCur = (document.getElementById('input-quick-search-global')?.value || '').trim();
    if (qCur.length >= 2) simpanRiwayatQs(qCur);
    window.tutupQuickSearch();

    try {
      if (window.self !== window.top && window.top && typeof window.top.aksiQuickSearchCustomer === 'function') {
        window.top.aksiQuickSearchCustomer(aksi, idCust, nama, telp);
        return;
      }
    } catch (e) {}

    if (aksi === 'wa') {
      if (typeof window.isModeBacaSaja === 'function' && window.isModeBacaSaja()) {
        if (typeof window.showToast === 'function') window.showToast('Mode Baca Saja: aksi kirim WA dinonaktifkan.', 'warning');
        return;
      }
      jalankanAksiPadaIframeSlip(function (targetWin) {
        if (typeof targetWin.hubungiWA !== 'function') return false;
        targetWin.hubungiWA(String(telp || ''), String(idCust || ''));
        return true;
      });
      return;
    }

    if (aksi === 'pdf') {
      jalankanAksiPadaIframeSlip(function (targetWin) {
        if (typeof targetWin.printPdfNota !== 'function') return false;
        targetWin.printPdfNota(String(idCust || ''));
        return true;
      });
      return;
    }

    if (aksi === 'edit') {
      if (typeof window.isModeBacaSaja === 'function' && window.isModeBacaSaja()) {
        if (typeof window.showToast === 'function') window.showToast('Mode Baca Saja: tidak bisa edit order.', 'warning');
        return;
      }
      if (typeof window.cekIzinAksi === 'function' && !window.cekIzinAksi('edit_order')) {
        if (typeof window.showToast === 'function') window.showToast('Anda tidak memiliki izin edit order.', 'warning');
        return;
      }
      if (window.__hmrSpaHost && typeof window.bukaSubpageHmr === 'function') {
        window.bukaSubpageHmr('order');
      } else if (typeof window.switchTab === 'function') {
        window.switchTab('order');
      }
      setTimeout(() => {
        if (typeof window.editOrderan === 'function') {
          window.editOrderan(String(idCust || ''));
        }
      }, 120);
      return;
    }

    // Default: Lihat / sorot akurat di Rincian Customer
    window.lompatDariQuickSearch('customer', nama || idCust, idCust);
  };

  window.lompatDariQuickSearch = function (tipe, nilai, extraId, opts) {
    const qCur = (document.getElementById('input-quick-search-global')?.value || '').trim();
    if (qCur.length >= 2) simpanRiwayatQs(qCur);
    window.tutupQuickSearch();
    try {
      if (window.self !== window.top && window.parent && typeof window.parent.lompatDariQuickSearch === 'function') {
        window.parent.lompatDariQuickSearch(tipe, nilai, extraId, opts);
        return;
      }
    } catch (e) {}

    if (tipe === 'menu') {
      const mKey = String(nilai || '').trim();
      if (!mKey) return;
      if (typeof window.hmrNavigasiMenu === 'function') {
        window.hmrNavigasiMenu(mKey);
      } else if (typeof window.bukaSubpageHmr === 'function') {
        window.bukaSubpageHmr(mKey === 'resimarketplace' ? 'resi-marketplace' : mKey);
      }
      return;
    }

    if (tipe === 'stok') {
      const targetKey = 'stoksacha';
      if (window.__hmrSpaHost && typeof window.bukaSubpageHmr === 'function') {
        window.bukaSubpageHmr(targetKey);
      } else {
        window.location.href = 'stok-sacha.html';
        return;
      }
      const token = Date.now() + Math.random();
      window.__hmrQsJumpToken = token;
      const terapkanStok = (percobaan) => {
        if (window.__hmrQsJumpToken !== token) return;
        const iframe = document.querySelector('iframe.hmr-shell-iframe[data-hmr-key="stoksacha"]');
        if (!iframe) {
          if (percobaan < 40) setTimeout(() => terapkanStok(percobaan + 1), 150);
          return;
        }
        try {
          const doc = iframe.contentDocument;
          if (!doc || doc.readyState === 'loading') {
            if (percobaan < 40) setTimeout(() => terapkanStok(percobaan + 1), 150);
            return;
          }
          const inp = doc.querySelector('#search-stok, #searchInput, input[type="search"], input[placeholder*="Cari"]');
          if (!inp) {
            if (percobaan < 40) setTimeout(() => terapkanStok(percobaan + 1), 150);
            return;
          }
          inp.value = String(nilai || '');
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        } catch (e) {}
      };
      setTimeout(() => terapkanStok(0), 100);
      return;
    }

    if (!isIndexPage) {
      try { sessionStorage.setItem('hmr_qs_jump', JSON.stringify({ tipe, nilai, extraId: extraId || '', opts: opts || null, ts: Date.now() })); } catch (e) {}
      window.location.href = 'index.html';
      return;
    }

    const targetKey = tipe === 'customer' ? 'slip' : (tipe === 'master' ? 'master' : (tipe === 'rekap' ? 'rekap' : ''));
    if (!targetKey) return;

    if (window.__hmrSpaHost && typeof window.bukaSubpageHmr === 'function') {
      window.bukaSubpageHmr(targetKey);
    } else if (typeof window.switchTab === 'function') {
      window.switchTab(targetKey);
    }

    const token = Date.now() + Math.random();
    window.__hmrQsJumpToken = token;

    const terapkan = (percobaan) => {
      if (window.__hmrQsJumpToken !== token) return;
      const iframe = document.querySelector('iframe.hmr-shell-iframe[data-hmr-key="' + targetKey + '"]');
      let targetWin = window;
      let targetDoc = document;
      if (iframe) {
        try {
          if (!iframe.contentDocument || !iframe.contentWindow || iframe.contentDocument.readyState === 'loading') {
            if (percobaan < 40) setTimeout(() => terapkan(percobaan + 1), 150);
            return;
          }
          targetWin = iframe.contentWindow;
          targetDoc = iframe.contentDocument;
        } catch (e) {
          return;
        }
      }

      if (tipe === 'customer') {
        const adaGroupIds = Boolean(opts && Array.isArray(opts.groupIds) && opts.groupIds.length > 0);
        if ((extraId || (opts && opts.filterByName) || adaGroupIds) && typeof targetWin.sorotCustomerById === 'function') {
          const ok = targetWin.sorotCustomerById(String(extraId || ''), String(nilai || ''), opts || null);
          if (ok !== false) return;
          if (percobaan < 40) { setTimeout(() => terapkan(percobaan + 1), 150); return; }
        }
        const inp = targetDoc.getElementById('search-customer');
        if (!inp) {
          if (percobaan < 40) setTimeout(() => terapkan(percobaan + 1), 150);
          return;
        }
        if (!adaGroupIds) {
          inp.value = String(nilai || '');
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.dispatchEvent(new Event('keyup', { bubbles: true }));
        }
        if (typeof targetWin.renderSlip === 'function') targetWin.renderSlip();
        const mainEl = targetDoc.querySelector('main');
        if (mainEl) mainEl.scrollTop = 0;
        setTimeout(() => {
          if ((extraId || (opts && opts.filterByName) || adaGroupIds) && typeof targetWin.sorotCustomerById === 'function') {
            targetWin.sorotCustomerById(String(extraId || ''), String(nilai || ''), opts || null);
            return;
          }
          const firstRow = targetDoc.querySelector('#slip-table-body tr[id^="slip-row-"], #tbody-slip tr[id^="slip-row-"]');
          if (firstRow) {
            expandedSlipRows.add(firstRow.id);
            firstRow.classList.add('hmr-slip-expanded', 'hmr-slip-highlight');
            firstRow.classList.remove('hmr-slip-collapsed');
            setTimeout(() => firstRow.classList.remove('hmr-slip-highlight'), 2000);
            return;
          }
          const wadahMob = targetDoc.getElementById('wadah-slip-android');
          if (!wadahMob) return;
          const cards = Array.from(wadahMob.children || []).filter(el => el && el.nodeType === 1);
          if (!cards.length) return;
          const qNorm = String(nilai || '').trim().toLowerCase();
          const targetCard = (qNorm && cards.find(c => (c.textContent || '').toLowerCase().includes(qNorm))) || cards[0];
          if (targetCard) {
            try { targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
            targetCard.classList.add('hmr-slip-highlight');
            setTimeout(() => targetCard.classList.remove('hmr-slip-highlight'), 2000);
          }
        }, 140);
      } else if (tipe === 'master') {
        const inp = targetDoc.getElementById('search-master');
        if (!inp) {
          if (percobaan < 40) setTimeout(() => terapkan(percobaan + 1), 150);
          return;
        }
        inp.value = String(nilai || '');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('keyup', { bubbles: true }));
        if (typeof targetWin.renderMaster === 'function') targetWin.renderMaster();
        const mainEl = targetDoc.querySelector('main');
        if (mainEl) mainEl.scrollTop = 0;
      } else if (tipe === 'rekap') {
        const sel = targetDoc.getElementById('filter-sarimbit-rekap');
        if (!sel) {
          if (percobaan < 40) setTimeout(() => terapkan(percobaan + 1), 150);
          return;
        }
        const targetVal = String(nilai || '').trim();
        const opt = Array.from(sel.options || []).find(o => o.value === targetVal || o.value.toLowerCase() === targetVal.toLowerCase());
        if (!opt && percobaan < 35) {
          setTimeout(() => terapkan(percobaan + 1), 150);
          return;
        }
        sel.value = opt ? opt.value : targetVal;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        if (typeof targetWin.renderRekap === 'function') targetWin.renderRekap();
        const mainEl = targetDoc.querySelector('main');
        if (mainEl) mainEl.scrollTop = 0;
      }
    };

    setTimeout(() => terapkan(0), 60);
  };

  function bolehMenuQs(key) {
    try {
      if (typeof window.cekIzinMenu === 'function') {
        return window.cekIzinMenu(key) !== false;
      }
    } catch (e) {}
    return true;
  }

  function renderFooterHintQs(totalCount, durMs) {
    const durLabel = typeof durMs === 'number' ? (durMs < 1 ? '<1 ms' : durMs.toFixed(1) + ' ms') : '';
    return `
      <div class="hmr-qs-footer hmr-qs-kbd-hints">
        <span><kbd>↑↓</kbd> Pilih &middot; <kbd>Enter</kbd> Buka &middot; <kbd>Tab</kbd> Kategori &middot; <kbd>Esc</kbd> Tutup</span>
        <span>${totalCount} hasil${durLabel ? ' &middot; ' + esc(durLabel) : ''}</span>
      </div>
    `;
  }

  window.jalankanQuickSearchGlobal = function () {
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const wadah = document.getElementById('hasil-quick-search-global');
    const inpEl = document.getElementById('input-quick-search-global');
    const clearBtn = document.getElementById('hmr-qs-clear-input');
    const qRaw = (inpEl?.value || '').trim();
    const q = qRaw.toLowerCase();
    if (clearBtn) clearBtn.classList.toggle('hidden', qRaw.length === 0);
    if (!wadah) return;

    segarkanPointerRamQs();

    // Tampilkan riwayat pencarian saat input kosong / < 2 huruf
    if (q.length < 2) {
      const riwayat = bacaRiwayatQs();
      if (qsActiveTab === 'menu') {
        const menus = QS_MENU_ITEMS.filter(m => bolehMenuQs(m.key)).slice(0, 15);
        wadah.innerHTML = `
          <div>
            <div class="hmr-qs-section-title"><span>Pintasan Menu (${menus.length})</span></div>
            <div class="space-y-1.5">
              ${menus.map(m => `
                <div class="hmr-qs-row">
                  <button type="button" data-qs-primary="1" onclick="lompatDariQuickSearch('menu', '${escJsAttr(m.key)}')" class="hmr-qs-main-btn flex items-center gap-2.5">
                    <span class="w-7 h-7 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><i class="fa-solid ${esc(m.icon)} text-xs"></i></span>
                    <span class="hmr-qs-title">${esc(m.label)}</span>
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
          ${renderFooterHintQs(menus.length, null)}
        `;
        wadah.classList.remove("hidden");
        return;
      }
      if (riwayat.length) {
        wadah.innerHTML = `
          <div>
            <div class="hmr-qs-section-title">
              <span>Riwayat Pencarian</span>
              <button type="button" onclick="hapusRiwayatQuickSearch()" class="text-[10px] font-bold text-rose-500 hover:underline normal-case tracking-normal">Hapus</button>
            </div>
            <div class="hmr-qs-history-wrap">
              ${riwayat.map(h => `
                <button type="button" class="hmr-qs-history-chip" onclick="pakaiRiwayatQuickSearch('${escJsAttr(h)}')">
                  <i class="fa-solid fa-clock-rotate-left text-[10px] opacity-60"></i><span>${esc(h)}</span>
                </button>
              `).join('')}
            </div>
          </div>
          ${renderFooterHintQs(0, null)}
        `;
        wadah.classList.remove("hidden");
      } else {
        wadah.innerHTML = "";
        wadah.classList.add("hidden");
      }
      return;
    }

    const butuhMaster = (qsActiveTab === 'master' || (qsActiveTab === 'semua' && q.length >= 3));
    if (butuhMaster && !qsCacheMaster.length && !qsLoadedMasterFromDb) {
      siapkanDataQuickSearch(true, qsIncludeArsip).then(() => {
        const curQ = (document.getElementById('input-quick-search-global')?.value || '').trim();
        if (curQ.length >= 2 && typeof window.jalankanQuickSearchGlobal === 'function') {
          window.jalankanQuickSearchGlobal();
        }
      });
    }

    const qDigits = qRaw.replace(/\D+/g, '');
    const qPhoneNorm = qDigits.length >= 4 ? normPhone08(qDigits) : '';

    // Batas hasil maksimal 15 total (early-break untuk performa APK)
    const limCust = qsActiveTab === 'customer' ? 15 : (qsActiveTab === 'semua' ? 5 : 0);
    const limSrm  = qsActiveTab === 'sarimbit' ? 15 : (qsActiveTab === 'semua' ? 3 : 0);
    const limMast = qsActiveTab === 'master'   ? 15 : (qsActiveTab === 'semua' && q.length >= 3 ? 3 : 0);
    const limStok = qsActiveTab === 'stok'     ? 15 : (qsActiveTab === 'semua' ? 2 : 0);
    const limMenu = qsActiveTab === 'menu'     ? 15 : (qsActiveTab === 'semua' ? 2 : 0);

    const sumberOrders = qsIncludeArsip && qsCacheOrdersArchived.length
      ? qsCacheOrders.concat(qsCacheOrdersArchived)
      : qsCacheOrders;

    // 1. CUSTOMER & INVOICE
    const grupCust = new Map();
    if (limCust > 0) {
      for (let i = 0; i < sumberOrders.length; i++) {
        const o = sumberOrders[i];
        if (!o || o.syncstatus === -1) continue;
        const isArsip = isOrderArsipQs(o);
        if (!qsIncludeArsip && isArsip) continue;

        const nama = String(o.customer || '');
        const telp = String(o.telepon || o.telp || '');
        const srm = String(o.sarimbit || '');
        const resi = String(o.resi || o.no_resi || o.noResi || '');
        const idc = String(o.idcustomer || o.idCustomer || o.id || nama);

        let cocok =
          nama.toLowerCase().indexOf(q) !== -1 ||
          telp.toLowerCase().indexOf(q) !== -1 ||
          srm.toLowerCase().indexOf(q) !== -1 ||
          (resi && resi.toLowerCase().indexOf(q) !== -1) ||
          idc.toLowerCase().indexOf(q) !== -1;

        if (!cocok && qPhoneNorm) {
          const tNorm = normPhone08(telp);
          if (tNorm && (tNorm.indexOf(qPhoneNorm) !== -1 || tNorm.indexOf(qDigits) !== -1)) {
            cocok = true;
          }
        }

        if (!cocok && !grupCust.has(idc)) continue;
        if (!grupCust.has(idc)) {
          if (grupCust.size >= limCust) continue;
          grupCust.set(idc, {
            idc,
            nama,
            telp,
            toko: String(o.toko || ''),
            srmSet: new Set(),
            resiSet: new Set(),
            pcs: 0,
            totalTagihan: 0,
            totalBayar: 0,
            isArsip
          });
        }
        const g = grupCust.get(idc);
        const qty = Number(o.jumlah) || 0;
        const hrg = Number(o.harga) || 0;
        const dsc = Number(o.diskon) || 0;
        g.pcs += qty;
        g.totalTagihan += Math.max(0, (qty * hrg) - dsc);
        const bayarBaris = Number(o.dp || o.bayar || o.total_bayar || 0);
        if (bayarBaris > g.totalBayar) g.totalBayar = bayarBaris;
        if (srm) g.srmSet.add(srm);
        if (resi && resi !== '-') g.resiSet.add(resi);
        if (isArsip) g.isArsip = true;
      }
    }
    const listCust = Array.from(grupCust.values()).slice(0, limCust);

    // 2. SARIMBIT / REKAP
    const srmSetAll = new Set();
    if (limSrm > 0) {
      for (let i = 0; i < sumberOrders.length; i++) {
        const o = sumberOrders[i];
        if (!o || o.syncstatus === -1) continue;
        if (!qsIncludeArsip && isOrderArsipQs(o)) continue;
        if (o.sarimbit && String(o.sarimbit).toLowerCase().indexOf(q) !== -1) {
          srmSetAll.add(String(o.sarimbit).trim());
          if (srmSetAll.size >= limSrm) break;
        }
      }
    }

    // 3. STOK SACHA (0 egress — hanya cache lokal / RAM; dipindai sebelum Master agar bisa cegah duplikasi tampilan)
    const listStok = [];
    if (limStok > 0) {
      const stokArr = muatStokSachaLokal();
      for (let i = 0; i < stokArr.length; i++) {
        const st = stokArr[i];
        if (!st) continue;
        const namaB = String(st.nama_barang || st.barang || st.nama || '');
        const kodeB = String(st.kode || st.sku || st.sarimbit || '');
        const warnaB = String(st.warna || st.varian || '');
        const sizeB = String(st.size || st.ukuran || '');
        const hay = (namaB + ' ' + kodeB + ' ' + warnaB + ' ' + sizeB).toLowerCase();
        if (hay.indexOf(q) !== -1) {
          listStok.push({
            nama: namaB || kodeB || '-',
            sub: [kodeB, warnaB, sizeB ? ('Size ' + sizeB) : ''].filter(Boolean).join(' • '),
            stok: Number(st.stok ?? st.qty ?? st.jumlah ?? 0)
          });
          if (listStok.length >= limStok) break;
        }
      }
    }

    // 4. MASTER BARANG (hanya dipindai jika query >= 3 huruf atau tab Master aktif; lewati STOK SACHA jika sudah tampil di grup Stok)
    const listMaster = [];
    const cegahDupSacha = qsActiveTab === 'semua' && listStok.length > 0;
    if (limMast > 0 && (q.length >= 3 || qsActiveTab === 'master')) {
      for (let i = 0; i < qsCacheMaster.length; i++) {
        const m = qsCacheMaster[i];
        if (!m) continue;
        if (limSrm > 0 && srmSetAll.size < limSrm && m.sarimbit && String(m.sarimbit).toLowerCase().indexOf(q) !== -1) {
          srmSetAll.add(String(m.sarimbit).trim());
        }
        if (listMaster.length < limMast) {
          if (cegahDupSacha && String(m.sarimbit || '').trim().toUpperCase() === 'STOK SACHA') continue;
          if (m._lcQs === undefined) {
            m._lcQs = ((m.sarimbit || '') + ' ' + (m.barang || '') + ' ' + (m.warna || m.varian || '') + ' ' + (m.size || '') + ' ' + (m.pusat || '')).toLowerCase();
          }
          if (m._lcQs.indexOf(q) !== -1) {
            listMaster.push(m);
          }
        }
        if (listMaster.length >= limMast && (limSrm === 0 || srmSetAll.size >= limSrm)) break;
      }
    }
    const listSrm = Array.from(srmSetAll).sort().slice(0, limSrm);

    // 5. PINTASAN MENU (cek izin menu)
    const listMenu = [];
    if (limMenu > 0) {
      for (let i = 0; i < QS_MENU_ITEMS.length; i++) {
        const m = QS_MENU_ITEMS[i];
        if (!bolehMenuQs(m.key)) continue;
        if (m.label.toLowerCase().indexOf(q) !== -1 || m.kw.indexOf(q) !== -1) {
          listMenu.push(m);
          if (listMenu.length >= limMenu) break;
        }
      }
    }

    const bacaSaja = (typeof window.isModeBacaSaja === 'function' && window.isModeBacaSaja() === true);
    const bolehEdit = !bacaSaja && (typeof window.cekIzinAksi !== 'function' || window.cekIzinAksi('edit_order') !== false);
    const totalCount = listCust.length + listSrm.length + listMaster.length + listStok.length + listMenu.length;

    let html = '';
    if (listCust.length) {
      html += `
        <div>
          <div class="hmr-qs-section-title"><span>Customer &amp; Invoice (${listCust.length})</span></div>
          <div class="space-y-1.5">
            ${listCust.map(c => {
              const namaJs = escJsAttr(c.nama);
              const telpJs = escJsAttr(c.telp);
              const idJs = escJsAttr(c.idc);
              const resiArr = Array.from(c.resiSet);
              const srmText = Array.from(c.srmSet).slice(0, 3).join(', ');
              let stBadge = '';
              if (c.totalTagihan > 0 && c.totalBayar >= c.totalTagihan) stBadge = '<span class="hmr-qs-badge hmr-qs-badge-lunas">Lunas</span>';
              else if (c.totalBayar > 0) stBadge = '<span class="hmr-qs-badge hmr-qs-badge-dp">DP</span>';
              const arsipBadge = c.isArsip ? '<span class="hmr-qs-badge hmr-qs-badge-arsip">Arsip</span>' : '';
              const resiBadge = resiArr.length ? `<span class="hmr-qs-badge hmr-qs-badge-resi">Resi ${esc(resiArr[0].slice(0, 14))}</span>` : '';
              return `
                <div class="hmr-qs-row">
                  <button type="button" data-qs-primary="1" onclick="aksiQuickSearchCustomer('lihat', '${idJs}', '${namaJs}', '${telpJs}')" class="hmr-qs-main-btn">
                    <div class="hmr-qs-title">
                      <span class="truncate">${esc(c.nama)}</span>
                      <span class="text-blue-600 font-bold text-[11px]">(${c.pcs} Pcs)</span>
                      ${stBadge}${arsipBadge}${resiBadge}
                    </div>
                    <div class="hmr-qs-sub">${esc(srmText || '-')}${c.telp ? (' • ' + esc(c.telp)) : ''}${c.toko ? (' • ' + esc(c.toko)) : ''}</div>
                  </button>
                  <div class="hmr-qs-actions">
                    <button type="button" onclick="aksiQuickSearchCustomer('lihat', '${idJs}', '${namaJs}', '${telpJs}')" class="hmr-qs-act-btn hmr-qs-desktop-only" title="Lihat di Rincian Customer"><i class="fa-solid fa-eye text-[11px]"></i><span class="hmr-qs-act-lbl">Lihat</span></button>
                    ${bolehEdit ? `<button type="button" onclick="aksiQuickSearchCustomer('edit', '${idJs}', '${namaJs}', '${telpJs}')" class="hmr-qs-act-btn" title="Edit Order"><i class="fa-solid fa-pen text-[11px]"></i><span class="hmr-qs-act-lbl">Edit</span></button>` : ''}
                    <button type="button" onclick="aksiQuickSearchCustomer('pdf', '${idJs}', '${namaJs}', '${telpJs}')" class="hmr-qs-act-btn is-pdf hmr-qs-desktop-only" title="Cetak PDF Nota"><i class="fa-solid fa-file-pdf text-[11px]"></i><span class="hmr-qs-act-lbl">PDF</span></button>
                    ${c.telp && !bacaSaja ? `<button type="button" onclick="aksiQuickSearchCustomer('wa', '${idJs}', '${namaJs}', '${telpJs}')" class="hmr-qs-act-btn is-wa" title="Chat WA &amp; Nota PNG"><i class="fa-brands fa-whatsapp text-sm"></i><span class="hmr-qs-act-lbl">WA</span></button>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (listSrm.length) {
      html += `
        <div>
          <div class="hmr-qs-section-title"><span>Koleksi Sarimbit / Rekap (${listSrm.length})</span></div>
          <div class="flex flex-wrap gap-1.5">
            ${listSrm.map(s => {
              const sJs = escJsAttr(s);
              return `<button type="button" data-qs-primary="1" onclick="lompatDariQuickSearch('rekap', '${sJs}')" class="px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-[11px] font-black transition-all">${esc(s)}</button>`;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (listMaster.length) {
      html += `
        <div>
          <div class="hmr-qs-section-title"><span>Master Barang (${listMaster.length})</span></div>
          <div class="space-y-1.5">
            ${listMaster.map(m => {
              const qJs = escJsAttr(m.barang || m.sarimbit || '');
              return `
                <div class="hmr-qs-row">
                  <button type="button" data-qs-primary="1" onclick="lompatDariQuickSearch('master', '${qJs}')" class="hmr-qs-main-btn">
                    <div class="hmr-qs-title truncate">${esc(m.sarimbit || '-')} — ${esc(m.barang || '-')}</div>
                    <div class="hmr-qs-sub">${esc(m.warna || m.varian || '-')} • Size ${esc(m.size || '-')} • ${esc(m.pusat || '-')}</div>
                  </button>
                  <span class="text-[11px] font-black text-blue-600 shrink-0 tabular-nums">${rp(m.harga)}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (listStok.length) {
      html += `
        <div>
          <div class="hmr-qs-section-title"><span>Stok Sacha (${listStok.length})</span></div>
          <div class="space-y-1.5">
            ${listStok.map(st => {
              const qJs = escJsAttr(st.nama);
              return `
                <div class="hmr-qs-row">
                  <button type="button" data-qs-primary="1" onclick="lompatDariQuickSearch('stok', '${qJs}')" class="hmr-qs-main-btn">
                    <div class="hmr-qs-title truncate">${esc(st.nama)}</div>
                    <div class="hmr-qs-sub">${esc(st.sub || 'Stok Sacha')}</div>
                  </button>
                  <span class="hmr-qs-badge hmr-qs-badge-dp">Stok ${st.stok}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (listMenu.length) {
      html += `
        <div>
          <div class="hmr-qs-section-title"><span>Pintasan Menu (${listMenu.length})</span></div>
          <div class="space-y-1.5">
            ${listMenu.map(m => `
              <div class="hmr-qs-row">
                <button type="button" data-qs-primary="1" onclick="lompatDariQuickSearch('menu', '${escJsAttr(m.key)}')" class="hmr-qs-main-btn flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><i class="fa-solid ${esc(m.icon)} text-xs"></i></span>
                  <span class="hmr-qs-title">${esc(m.label)}</span>
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    const durMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;
    window.__hmrLastQsDurationMs = Number(durMs.toFixed(2));

    if (!html) {
      const hintMaster = (qsActiveTab === 'semua' && q.length === 2)
        ? '<div class="text-[10px] text-slate-400 mt-1">Ketik minimal 3 huruf untuk ikut memindai Master Barang.</div>'
        : '';
      wadah.innerHTML = '<div class="py-3 text-center text-[11px] font-bold text-slate-500">Tidak ada hasil untuk "' + esc(qRaw) + '"' + hintMaster + '</div>' + renderFooterHintQs(0, durMs);
    } else {
      wadah.innerHTML = html + renderFooterHintQs(totalCount, durMs);
    }
    wadah.classList.remove("hidden");
    sinkronTinggiScrollQsHp();
  };

  function cekLompatanDariHalamanLain() {
    if (!isIndexPage) return;
    try {
      const raw = sessionStorage.getItem('hmr_qs_jump');
      if (!raw) return;
      sessionStorage.removeItem('hmr_qs_jump');
      const j = JSON.parse(raw);
      if (j && j.tipe && j.nilai) setTimeout(() => window.lompatDariQuickSearch(j.tipe, j.nilai, j.extraId || '', j.opts || null), 700);
    } catch (e) {}
  }

  function initAll() {
    pasangBottomBarMobile();
    pasangTombolQuickSearch();
    cekLompatanDariHalamanLain();
    if (typeof window.__hmrInitWhatsNewOtomatis === 'function') window.__hmrInitWhatsNewOtomatis();
  }

  // =========================================================================
  // 3B. POPUP OTOMATIS "APA YANG BARU?" (WHAT'S NEW — 0 EGRESS, 1x PER VERSI)
  // =========================================================================
  (function () {
    const WN_SEEN_KEY = 'hmr_whats_new_seen_version';
    let wnAutoStarted = false;

    function isPerangkatHpWn() {
      try {
        if (window.innerWidth < 768) return true;
        const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        return Boolean(coarse && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''));
      } catch (e) {
        return window.innerWidth < 768;
      }
    }

    function ambilDataWhatsNew() {
      try {
        if (window.HMR_WHATS_NEW && typeof window.HMR_WHATS_NEW === 'object') return window.HMR_WHATS_NEW;
        if (window.top && window.top.HMR_WHATS_NEW && typeof window.top.HMR_WHATS_NEW === 'object') return window.top.HMR_WHATS_NEW;
      } catch (e) {}
      return null;
    }

    function sedangMenungguLoginAtauBoot() {
      try {
        const ids = ['modalNamaPerangkat', 'modal-unduh-awal-data'];
        for (let i = 0; i < ids.length; i++) {
          const el = document.getElementById(ids[i]);
          if (el && !el.classList.contains('hidden')) {
            const cs = getComputedStyle(el);
            if (cs.display !== 'none' && cs.visibility !== 'hidden') return true;
          }
        }
        const bootOv = document.getElementById('hmr-boot-preload-overlay');
        if (bootOv && getComputedStyle(bootOv).display !== 'none') return true;
      } catch (e) {}
      return false;
    }

    function renderDaftarPoinWn(list) {
      return (Array.isArray(list) ? list : []).map(it => {
        const icoRaw = String((it && it.ikon) || 'fa-sparkles').trim();
        const icoCls = /^(fa-brands|fa-regular|fa-solid)\s/.test(icoRaw) ? icoRaw : ('fa-solid ' + icoRaw);
        return `
          <div class="hmr-wn-item">
            <div class="hmr-wn-item-ico"><i class="${esc(icoCls)}"></i></div>
            <div class="min-w-0 flex-1">
              <div class="hmr-wn-item-t">${esc((it && it.judul) || '')}</div>
              <div class="hmr-wn-item-d">${esc((it && it.teks) || '')}</div>
            </div>
          </div>
        `;
      }).join('');
    }

    window.tutupWhatsNew = function (tandaiSudahBaca) {
      const m = document.getElementById('modal-hmr-whats-new');
      if (m) m.classList.add('hidden');
      try { document.documentElement.classList.remove('hmr-mobile-overlay-open'); } catch (e) {}
      if (tandaiSudahBaca !== false) {
        const data = ambilDataWhatsNew();
        if (data && data.version) {
          try { localStorage.setItem(WN_SEEN_KEY, String(data.version)); } catch (e) {}
        }
      }
    };

    window.bukaWhatsNew = function (paksa) {
      try {
        if (window.self !== window.top && window.top && typeof window.top.bukaWhatsNew === 'function') {
          window.top.bukaWhatsNew(paksa);
          return true;
        }
      } catch (e) {}

      const data = ambilDataWhatsNew();
      if (!data || !data.version) return false;
      if (!paksa) {
        try {
          if (localStorage.getItem(WN_SEEN_KEY) === String(data.version)) return false;
        } catch (e) {}
      }

      let modal = document.getElementById('modal-hmr-whats-new');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-hmr-whats-new';
        modal.className = 'hidden hmr-wn-overlay';
        modal.onclick = function (ev) { if (ev.target === modal) window.tutupWhatsNew(true); };
        document.body.appendChild(modal);
      }

      const isHp = isPerangkatHpWn();
      const poinSemua = Array.isArray(data.semua) ? data.semua : [];
      const poinKhusus = isHp ? (Array.isArray(data.hp) ? data.hp : []) : (Array.isArray(data.desktop) ? data.desktop : []);
      const labelKhusus = isHp ? 'Khusus HP Android' : 'Khusus Laptop / Desktop';
      const ikonKhusus = isHp ? 'fa-mobile-screen' : 'fa-desktop';

      modal.innerHTML = `
        <div class="hmr-wn-card" role="dialog" aria-modal="true" aria-labelledby="hmr-wn-title">
          <div class="hmr-wn-head">
            <div class="min-w-0">
              <div class="hmr-wn-ver-pill">
                <i class="fa-solid fa-sparkles"></i>
                <span>Versi ${esc(data.version)}${data.tanggal ? (' &middot; ' + esc(data.tanggal)) : ''}</span>
              </div>
              <h3 id="hmr-wn-title" class="hmr-wn-title">${esc(data.judul || 'Apa yang Baru?')}</h3>
              ${data.subjudul ? `<p class="hmr-wn-sub">${esc(data.subjudul)}</p>` : ''}
            </div>
            <button type="button" class="hmr-wn-close" onclick="tutupWhatsNew(true)" aria-label="Tutup">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div class="hmr-wn-body" data-wn-platform="${isHp ? 'hp' : 'desktop'}">
            ${poinSemua.length ? `
              <div data-wn-section="semua">
                <div class="hmr-wn-group-lbl"><i class="fa-solid fa-star"></i> Pembaruan Utama</div>
                <div class="hmr-wn-list">${renderDaftarPoinWn(poinSemua)}</div>
              </div>
            ` : ''}
            ${poinKhusus.length ? `
              <div data-wn-section="${isHp ? 'hp' : 'desktop'}">
                <div class="hmr-wn-group-lbl"><i class="fa-solid ${ikonKhusus}"></i> ${esc(labelKhusus)}</div>
                <div class="hmr-wn-list">${renderDaftarPoinWn(poinKhusus)}</div>
              </div>
            ` : ''}
          </div>

          <div class="hmr-wn-foot">
            <button type="button" id="btn-hmr-wn-ok" class="hmr-wn-btn-ok" onclick="tutupWhatsNew(true)">
              <i class="fa-solid fa-check-double"></i> <span>Siap, Mengerti</span>
            </button>
          </div>
        </div>
      `;

      modal.classList.remove('hidden');
      try { document.documentElement.classList.add('hmr-mobile-overlay-open'); } catch (e) {}
      return true;
    };

    window.__hmrInitWhatsNewOtomatis = function () {
      if (wnAutoStarted) return;
      try { if (window.self !== window.top) return; } catch (e) { return; }
      const data = ambilDataWhatsNew();
      if (!data || !data.version) return;
      try {
        if (localStorage.getItem(WN_SEEN_KEY) === String(data.version)) return;
      } catch (e) {}

      wnAutoStarted = true;
      let percobaan = 0;
      const cobaTampil = () => {
        try {
          if (localStorage.getItem(WN_SEEN_KEY) === String(data.version)) return;
        } catch (e) {}
        if (sedangMenungguLoginAtauBoot()) {
          percobaan++;
          if (percobaan < 60) setTimeout(cobaTampil, 500);
          return;
        }
        window.bukaWhatsNew(false);
      };
      setTimeout(cobaTampil, 650);
    };
  })();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  window.addEventListener('load', () => {
    initAll();
  });

  /* QS_KEYBOARD_NAV_START */
  (function () {
    if (__hmrInIframe) return;
    let qsActiveIdx = -1;

    function ambilDaftarTombolQs() {
      const wadah = document.getElementById("hasil-quick-search-global");
      if (!wadah || wadah.classList.contains("hidden")) return [];
      return Array.from(wadah.querySelectorAll('button[data-qs-primary="1"], button.hmr-qs-history-chip'));
    }

    function ambilTargetVisualQs(btn) {
      if (!btn) return null;
      return (btn.parentElement && btn.parentElement.classList.contains("hmr-qs-row"))
        ? btn.parentElement
        : btn;
    }

    function sorotItemQs(idx, autoScroll) {
      const wadah = document.getElementById("hasil-quick-search-global");
      if (wadah) {
        wadah.querySelectorAll(".hmr-qs-kbd-active").forEach(el => el.classList.remove("hmr-qs-kbd-active"));
      }
      const items = ambilDaftarTombolQs();
      if (!items.length) {
        qsActiveIdx = -1;
        return;
      }
      qsActiveIdx = ((idx % items.length) + items.length) % items.length;
      const target = ambilTargetVisualQs(items[qsActiveIdx]);
      if (target) {
        target.classList.add("hmr-qs-kbd-active");
        if (autoScroll) target.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }

    if (typeof window.jalankanQuickSearchGlobal === "function" && !window.jalankanQuickSearchGlobal.__kbdWrapped) {
      const origQs = window.jalankanQuickSearchGlobal;
      let qsDebounceTimer = null;
      const runQsAndHighlight = function (ctx, args) {
        const res = origQs.apply(ctx, args);
        const items = ambilDaftarTombolQs();
        items.forEach((btn, i) => {
          const target = ambilTargetVisualQs(btn);
          if (target && !target.__qsHoverIdxBound) {
            target.__qsHoverIdxBound = true;
            target.addEventListener("mouseenter", () => sorotItemQs(i, false));
          }
        });
        sorotItemQs(items.length ? 0 : -1, false);
        return res;
      };
      const wrappedQs = function () {
        const ctx = this;
        const args = arguments;
        const inp = document.getElementById("input-quick-search-global");
        if (inp && inp.value.trim().length < 2) {
          if (qsDebounceTimer) { clearTimeout(qsDebounceTimer); qsDebounceTimer = null; }
          return runQsAndHighlight(ctx, args);
        }
        if (qsDebounceTimer) clearTimeout(qsDebounceTimer);
        qsDebounceTimer = setTimeout(function () {
          qsDebounceTimer = null;
          runQsAndHighlight(ctx, args);
        }, 180);
      };
      wrappedQs.__kbdWrapped = true;
      wrappedQs.__debouncedV3 = true;
      window.jalankanQuickSearchGlobal = wrappedQs;
    }

    document.addEventListener("keydown", function (ev) {
      const m = document.getElementById("modal-quick-search-global");
      if (!m || m.classList.contains("hidden")) return;

      // Tab / Shift+Tab mengganti chip kategori Cari Cepat (khusus Desktop)
      if (ev.key === "Tab") {
        ev.preventDefault();
        const curIdx = QS_TABS_ORDER.indexOf(qsActiveTab);
        const step = ev.shiftKey ? -1 : 1;
        const nextTab = QS_TABS_ORDER[(curIdx + step + QS_TABS_ORDER.length) % QS_TABS_ORDER.length];
        window.setTabQuickSearch(nextTab);
        return;
      }

      if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp" && ev.key !== "Enter") return;

      const items = ambilDaftarTombolQs();
      if (!items.length) return;

      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        sorotItemQs(qsActiveIdx < 0 ? 0 : qsActiveIdx + 1, true);
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        sorotItemQs(qsActiveIdx < 0 ? items.length - 1 : qsActiveIdx - 1, true);
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        const pilih = items[qsActiveIdx >= 0 && qsActiveIdx < items.length ? qsActiveIdx : 0];
        if (pilih) pilih.click();
      }
    });
  })();
  /* QS_KEYBOARD_NAV_END */


  /* HIDE_MOBILE_BACK_BTN_START */
  (function () {
    const path = (location.pathname || "").toLowerCase();
    if (!/(dashboard|stok-sacha|logistik)(\.html)?\/?$/i.test(path)) return;
    document.documentElement.classList.add("hmr-page-hide-mobile-back");

    function tandaiTombolKembaliHp() {
      document.querySelectorAll("a, button").forEach(function (el) {
        if (el.closest('#hmr-mobile-bottom-bar, #modal-quick-search-global, [id*="modal"], [id*="Modal"], .modal')) return;
        const href = String(el.getAttribute("href") || "").trim().toLowerCase();
        const onclick = String(el.getAttribute("onclick") || "").trim().toLowerCase();
        const title = (String(el.getAttribute("title") || "") + " " + String(el.getAttribute("aria-label") || "")).toLowerCase();
        const teks = String(el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();

        const keIndex = /(^|\/)index\.html([?#]|$)/.test(href)
          || onclick.indexOf("index.html") !== -1
          || onclick.indexOf("history.back") !== -1
          || onclick.indexOf("tutupsubpagehmr") !== -1;
        const labelKembali = /^(←\s*)?(kembali|back|kembali ke menu|kembali ke beranda|menu utama)$/.test(teks);
        const ikonKembaliHeader = !!(
          el.closest("nav, header")
          && el.querySelector(".fa-arrow-left, .fa-chevron-left")
          && (!teks || teks.indexOf("kembali") !== -1 || teks.indexOf("back") !== -1 || title.indexOf("kembali") !== -1 || title.indexOf("back") !== -1)
        );

        if (keIndex || labelKembali || ikonKembaliHeader) {
          el.setAttribute("data-hmr-mobile-back", "1");
        }
      });
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", tandaiTombolKembaliHp);
    } else {
      tandaiTombolKembaliHp();
    }
    window.addEventListener("load", function () {
      tandaiTombolKembaliHp();
      setTimeout(tandaiTombolKembaliHp, 600);
    });
  })();
  /* HIDE_MOBILE_BACK_BTN_END */


  /* HIDE_MOBILE_MENU_TITLES_START */
  (function () {
    if (/android/i.test(navigator.userAgent || "")) {
      document.documentElement.classList.add("hmr-android-device");
    }
    if (__hmrIsDesktopWide()) return;

    const rxJudul = /^(database\s+c[ou]st[ou]mer|formulir\s+pesanan|database\s+master\s+barang|rekapitulasi\s+order|dashboard\s+pembukuan|dashboard\s+sumber\s+orderan)(\b|$)/i;

    function tandaiJudulMenuHp() {
      document.querySelectorAll('h1, h2, h3, [class*="text-xl"], [class*="text-2xl"], [class*="text-3xl"]').forEach(function (el) {
        if (el.closest('#hmr-mobile-bottom-bar, #main-sidebar, #modal-quick-search-global, [id*="modal"], [id*="Modal"], .modal, table, button, a')) return;
        if (el.querySelector("button, a, input, select, textarea, table, form, canvas, ul, ol")) return;

        const teks = String(el.textContent || "").replace(/\s+/g, " ").trim();
        if (!teks || teks.length > 65 || !rxJudul.test(teks)) return;

        el.setAttribute("data-hmr-mobile-title", "1");

        const p = el.parentElement;
        const pAman = p
          && p.tagName === "DIV"
          && (!p.id || (!p.id.startsWith("page-") && p.id !== "dashboard-content"))
          && p.children.length <= 3
          && !p.querySelector("button, a, input, select, textarea, table, form, canvas, nav")
          && String(p.textContent || "").replace(/\s+/g, " ").trim().length <= 180;

        if (pAman) {
          p.setAttribute("data-hmr-mobile-title", "1");
        } else {
          const next = el.nextElementSibling;
          if (next && next.tagName === "P" && !next.querySelector("button, a, input, select") && String(next.textContent || "").trim().length <= 140) {
            next.setAttribute("data-hmr-mobile-title", "1");
          }
        }
      });
    }

    if (typeof window.switchTab === "function" && !window.switchTab.__hideTitleHooked) {
      const origSwitch = window.switchTab;
      window.switchTab = function () {
        const res = origSwitch.apply(this, arguments);
        setTimeout(tandaiJudulMenuHp, 30);
        return res;
      };
      window.switchTab.__hideTitleHooked = true;
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", tandaiJudulMenuHp);
    } else {
      tandaiJudulMenuHp();
    }
    window.addEventListener("load", function () {
      tandaiJudulMenuHp();
      setTimeout(tandaiJudulMenuHp, 500);
      setTimeout(tandaiJudulMenuHp, 1500);
    });
  })();
  /* HIDE_MOBILE_MENU_TITLES_END */


  /* FIX_SLIP_MOBILE_SIDEBAR_START */
  (function () {
    if (window.innerWidth > 900 && !__hmrIsMobileUa) return;
    const EXCLUDE_SEL = '#hmr-mobile-bottom-bar, #hmr-quick-search-btn, #hmr-subpage-host, #main-sidebar, #sidebar-overlay, #modal-quick-search-global, #btn-scroll-top, #wadah-notif-produksi, #hmr-subpage-more-sheet, #hmr-shell-progress-overlay, #hmr-boot-preload-overlay, #modal-unduh-awal-data, #loadingOverlay, #loader, #toast, #toastContainer, #toast-container, #hmr-notif-center, #hmr-notif-panel, #connection-banner, #hmr-mobile-stat-btn, #hmr-ota-visible-banner, #hmr-top-notif-id-absen, #hmr-win-dock, #wadah-simpan-pesanan, header, nav';
    const RX_AKSI = /\b(unduh|download|edit|ubah|hapus|delete|nota|invoice|simpan)\b/i;
    const RX_MODAL_IDENT = /(modal|dialog|sheet|popup|swal2)/i;
    let rafId = null;
    let settleTimer = null;
    let lastAdaOverlay = false;

    function adalahIframeAktif() {
      try {
        if (window.self === window.top) return true;
        const fe = window.frameElement;
        if (!fe || !fe.isConnected) return false;
        const fcs = window.parent && window.parent.getComputedStyle ? window.parent.getComputedStyle(fe) : null;
        if (fcs && (fcs.display === "none" || fcs.visibility === "hidden" || parseFloat(fcs.opacity || "1") < 0.1)) return false;
        const fr = fe.getBoundingClientRect();
        return fr.width > 120 && fr.height > 120;
      } catch (e) {
        return false;
      }
    }

    function ancestorTersembunyi(el) {
      let cur = el ? el.parentElement : null;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (cur.hidden || cur.classList.contains("hidden")) return true;
        const pcs = getComputedStyle(cur);
        if (pcs.display === "none" || pcs.visibility === "hidden" || parseFloat(pcs.opacity || "1") <= 0.05) return true;
        cur = cur.parentElement;
      }
      return false;
    }

    function sinkronPosisiAksiHp() {
      rafId = null;
      const inIframe = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
      if (inIframe && !adalahIframeAktif()) return;

      const vh = window.innerHeight || 0;
      const vw = window.innerWidth || 0;
      if (vw < 150 || vh < 200) return;

      if (vw >= 768) {
        document.documentElement.classList.remove("hmr-mobile-overlay-open");
        document.querySelectorAll("[data-hmr-above-bar]").forEach(function (el) {
          el.removeAttribute("data-hmr-above-bar");
        });
        lastAdaOverlay = false;
        return;
      }

      let adaOverlay = false;

      document.querySelectorAll("[data-hmr-above-bar]").forEach(function (el) {
        const hasInteractiveChild = Boolean(el && el.querySelector && el.querySelector(".pointer-events-auto"));
        const isPeNone = el.classList.contains("pointer-events-none") && !hasInteractiveChild;
        if (!el.isConnected || el.hidden || el.classList.contains("hidden") || el.classList.contains("opacity-0") || isPeNone) {
          el.removeAttribute("data-hmr-above-bar");
          return;
        }
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (cs.display === "none" || cs.visibility === "hidden" || (cs.pointerEvents === "none" && !hasInteractiveChild) || parseFloat(cs.opacity || "1") <= 0.05 || r.width <= 120 || r.height <= 120) {
          el.removeAttribute("data-hmr-above-bar");
        }
      });

      const kandidat = document.querySelectorAll(
        '.fixed, [role="dialog"], [aria-modal="true"], [id*="modal"], [id*="Modal"], [id*="sheet"], [id*="Sheet"], [data-hmr-above-bar]'
      );

      kandidat.forEach(function (el) {
        if (!el || !el.isConnected || el.matches(EXCLUDE_SEL) || el.closest(EXCLUDE_SEL)) return;
        const hasInteractiveChild = Boolean(el.querySelector && el.querySelector(".pointer-events-auto"));
        if (el.hidden || el.getAttribute("aria-hidden") === "true" || el.classList.contains("hidden") || el.classList.contains("opacity-0")) return;
        if (el.classList.contains("pointer-events-none") && !hasInteractiveChild) return;
        const cs = getComputedStyle(el);
        if (cs.position !== "fixed") return;
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity || "1") <= 0.05) return;
        if (cs.pointerEvents === "none" && !hasInteractiveChild) return;
        if (ancestorTersembunyi(el)) return;
        const r = el.getBoundingClientRect();
        if (r.width <= 120 || r.height <= 120) return;
        if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) return;

        const ident = (el.id || "") + " " + (typeof el.className === "string" ? el.className : "");
        const isDialogRole = el.getAttribute("role") === "dialog" || el.getAttribute("aria-modal") === "true" || RX_MODAL_IDENT.test(ident);
        const isInsetBackdrop = el.classList.contains("inset-0") && r.width >= vw * 0.85 && r.height >= vh * 0.5 && Boolean(el.firstElementChild);

        const isFullModal = (isDialogRole || isInsetBackdrop) && r.height >= vh * 0.45 && r.width >= vw * 0.80;
        const isBottomSheet = isDialogRole
          && r.bottom >= vh - 24
          && r.height >= 150
          && r.width >= vw * 0.75
          && RX_AKSI.test(el.textContent || "");

        if (isFullModal || isBottomSheet) {
          el.setAttribute("data-hmr-above-bar", "modal");
          adaOverlay = true;
          return;
        }

        if (el.closest('[data-hmr-above-bar="modal"]')) return;
        const dekatBawah = r.bottom >= vh - 96 && r.top >= vh * 0.45 && r.height < 150;
        const punyaTombolAksi = el.querySelector("button, a") && RX_AKSI.test(el.textContent || "");
        if (dekatBawah && punyaTombolAksi) {
          el.setAttribute("data-hmr-above-bar", "bar");
        }
      });

      if (!inIframe && !adaOverlay) {
        try {
          const iframes = document.querySelectorAll("iframe.hmr-shell-iframe, #hmr-subpage-host iframe");
          for (let i = 0; i < iframes.length; i++) {
            const fr = iframes[i];
            if (!fr || !fr.isConnected) continue;
            const fcs = getComputedStyle(fr);
            if (fcs.display === "none" || fcs.visibility === "hidden" || parseFloat(fcs.opacity || "1") < 0.1) continue;
            const frRect = fr.getBoundingClientRect();
            if (frRect.width <= 120 || frRect.height <= 120) continue;
            if (fr.contentDocument && fr.contentDocument.documentElement && fr.contentDocument.documentElement.classList.contains("hmr-mobile-overlay-open")) {
              adaOverlay = true;
              break;
            }
          }
        } catch (e) {}
      }

      document.documentElement.classList.toggle("hmr-mobile-overlay-open", adaOverlay);
      try {
        if (inIframe && adalahIframeAktif() && window.parent && window.parent.document && window.parent.document.documentElement) {
          window.parent.document.documentElement.classList.toggle("hmr-mobile-overlay-open", adaOverlay);
        }
      } catch (e) {}

      // Jika overlay baru saja dibuka atau sedang transisi tutup, cek ulang setelah 360ms agar tidak pernah nyangkut
      if (adaOverlay || lastAdaOverlay) {
        if (settleTimer) clearTimeout(settleTimer);
        settleTimer = setTimeout(function () {
          settleTimer = null;
          if (!inIframe || adalahIframeAktif()) sinkronPosisiAksiHp();
        }, 360);
      }
      lastAdaOverlay = adaOverlay;
    }

    window.__hmrSinkronOverlayHp = sinkronPosisiAksiHp;

    let debTimer = null;
    function jadwalkanSinkron() {
      if (document.hidden || window.innerWidth > 900 || window.innerWidth < 150) return;
      if (!adalahIframeAktif()) return;
      // Gunakan coalescing throttle (bukan debounce reset terus-menerus) agar tidak pernah starve saat DOM aktif
      if (debTimer) return;
      debTimer = setTimeout(function () {
        debTimer = null;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        rafId = requestAnimationFrame(sinkronPosisiAksiHp);
      }, 65);
    }

    function _abaikanMutasiTabel(muts) {
      if (!muts || !muts.length) return false;
      for (let i = 0; i < muts.length; i++) {
        const m = muts[i];
        const t = m.target;
        if (!t || !t.closest) return false;
        if (t.closest("tbody, table, #wadah-slip-android, #hasilPencarianBesar, #hmr-mobile-bottom-bar, #hmr-mobile-stat-btn, #hmr-notif-panel")) continue;
        if (m.type === "attributes" && m.attributeName === "style") {
          const ident = (t.id || "") + " " + (typeof t.className === "string" ? t.className : "");
          if (!RX_MODAL_IDENT.test(ident) && !t.classList.contains("fixed") && !t.hasAttribute("data-hmr-above-bar")) continue;
        }
        return false;
      }
      return true;
    }

    function mulaiPantau() {
      jadwalkanSinkron();
      if (document.body) {
        try {
          new MutationObserver(function (muts) {
            if (document.hidden || window.innerWidth > 900 || !adalahIframeAktif()) return;
            if (_abaikanMutasiTabel(muts)) return;
            jadwalkanSinkron();
          }).observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "hidden", "style", "aria-hidden"]
          });
        } catch (e) {}
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mulaiPantau);
    } else {
      mulaiPantau();
    }
    window.addEventListener("load", jadwalkanSinkron);
    window.addEventListener("resize", jadwalkanSinkron, { passive: true });
    document.addEventListener("click", function () {
      if (window.innerWidth > 900 || !adalahIframeAktif()) return;
      jadwalkanSinkron();
    }, true);
  })();
  /* FIX_SLIP_MOBILE_SIDEBAR_END */


  /* MOBILE_STAT_TOP_LEFT_START */
  (function () {
    const path = (location.pathname || "").toLowerCase();
    const isInFrame = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
    if (isInFrame) return;
    const isSumber = /dashboard(\.html)?\/?$/i.test(path);
    const isPembukuan = /pembukuan(\.html)?\/?$/i.test(path);
    const isIndex = /\/$|index\.html$/i.test(path) || !!document.getElementById("page-order");
    if (!isIndex && !isSumber && !isPembukuan) return;

    const ALLOWED_INDEX_TABS = {
      "page-master": true,
      "page-rekap": true,
      "page-slip": true
    };
    const EXCLUDE_SEL = '#hmr-mobile-bottom-bar, #hmr-mobile-stat-btn, #hmr-quick-search-btn, #main-sidebar, #modal-quick-search-global, [id*="modal"], [id*="Modal"], .modal, table, tbody';

    let activeOrigBtn = null;
    let rafStat = null;

    function isAndroidAtauHp() {
      return window.innerWidth < 768 || document.documentElement.classList.contains("hmr-android-device");
    }

    function pastikanTombolStatMelayang() {
      let btn = document.getElementById("hmr-mobile-stat-btn");
      if (btn || !document.body) return btn;
      btn = document.createElement("button");
      btn.id = "hmr-mobile-stat-btn";
      btn.type = "button";
      btn.title = "Statistik";
      btn.innerHTML = '<i class="fa-solid fa-chart-bar"></i><span>Statistik</span>';
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (activeOrigBtn && document.contains(activeOrigBtn)) {
          activeOrigBtn.click();
        } else {
          sinkronTombolStatistikHp();
          if (activeOrigBtn && document.contains(activeOrigBtn)) activeOrigBtn.click();
        }
      });
      document.body.appendChild(btn);
      return btn;
    }

    function cariTombolStatistikDi(root) {
      if (!root) return null;
      const els = Array.from(root.querySelectorAll("button, a"));
      const kandidat = [];
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        if (el.matches(EXCLUDE_SEL) || el.closest(EXCLUDE_SEL)) continue;
        if (el.classList.contains("hidden")) continue;

        const teks = String(el.textContent || "").replace(/\s+/g, " ").trim();
        const teksLow = teks.toLowerCase();
        const meta = (
          String(el.id || "") + " " +
          String(el.getAttribute("onclick") || "") + " " +
          String(el.getAttribute("title") || "") + " " +
          String(el.getAttribute("aria-label") || "")
        ).toLowerCase();

        const cocokTeks = /\bstatistik\b/.test(teksLow) && teksLow.length <= 32;
        const cocokMeta = /(statistik|bukastat|togglestat|modalstat|openstat)/.test(meta) && !/status/.test(meta);
        if (!cocokTeks && !cocokMeta) continue;

        const skor = teksLow === "statistik" ? 3 : (cocokTeks ? 2 : 1);
        kandidat.push({ el: el, skor: skor });
      }
      if (!kandidat.length) return null;
      kandidat.sort(function (a, b) { return b.skor - a.skor; });
      return kandidat[0].el;
    }

    function sejajarkanDenganQuickSearch(btn) {
      if (!btn) return;
      let qs = document.getElementById("hmr-quick-search-btn");
      if (!qs) {
        try {
          if (window.parent && window.parent !== window) {
            qs = window.parent.document.getElementById("hmr-quick-search-btn");
          }
        } catch (e) {}
      }
      if (!qs || qs.classList.contains("hmr-qs-btn-hidden")) return;
      const r = qs.getBoundingClientRect();
      if (r.height > 0 && r.top >= 0 && r.top < 120) {
        const h = Math.max(30, Math.min(38, Math.round(r.height)));
        const topPx = Math.round(r.top + (r.height - h) / 2) + "px";
        const hPx = h + "px";
        if (btn.style.top !== topPx) btn.style.top = topPx;
        if (btn.style.height !== hPx) btn.style.height = hPx;
      }
    }

    function sinkronTombolStatistikHp() {
      rafStat = null;
      const btn = pastikanTombolStatMelayang();
      if (!btn) return;

      if (!isAndroidAtauHp()) {
        activeOrigBtn = null;
        if (btn.classList.contains("hmr-stat-visible")) btn.classList.remove("hmr-stat-visible");
        return;
      }

      let target = null;
      if (isIndex) {
        const subHost = document.getElementById("hmr-subpage-host");
        const subTerbuka = !!(subHost && subHost.style.display === "block");
        if (!subTerbuka) {
          const aktifPage = document.querySelector(".page.active");
          if (aktifPage && ALLOWED_INDEX_TABS[aktifPage.id]) {
            target = cariTombolStatistikDi(aktifPage);
          }
        }
      } else {
        target = cariTombolStatistikDi(document.body);
      }

      document.querySelectorAll('[data-hmr-stat-orig="1"]').forEach(function (el) {
        if (el !== target) el.removeAttribute("data-hmr-stat-orig");
      });

      if (target) {
        if (target.getAttribute("data-hmr-stat-orig") !== "1") {
          target.setAttribute("data-hmr-stat-orig", "1");
        }
        activeOrigBtn = target;
        sejajarkanDenganQuickSearch(btn);
        if (!btn.classList.contains("hmr-stat-visible")) btn.classList.add("hmr-stat-visible");
      } else {
        activeOrigBtn = null;
        if (btn.classList.contains("hmr-stat-visible")) btn.classList.remove("hmr-stat-visible");
      }
    }

    function jadwalkanSinkronStat() {
      if (rafStat) return;
      rafStat = requestAnimationFrame(sinkronTombolStatistikHp);
    }

    function pasangHookStat() {
      if (typeof window.switchTab === "function" && !window.switchTab.__statTopHooked) {
        const origSwitch = window.switchTab;
        window.switchTab = function () {
          const res = origSwitch.apply(this, arguments);
          jadwalkanSinkronStat();
          setTimeout(jadwalkanSinkronStat, 60);
          return res;
        };
        window.switchTab.__statTopHooked = true;
      }
      if (typeof window.bukaSubpageHmr === "function" && !window.bukaSubpageHmr.__statTopHooked) {
        const origBuka = window.bukaSubpageHmr;
        window.bukaSubpageHmr = function () {
          const res = origBuka.apply(this, arguments);
          jadwalkanSinkronStat();
          return res;
        };
        window.bukaSubpageHmr.__statTopHooked = true;
      }
      if (typeof window.tutupSubpageHmr === "function" && !window.tutupSubpageHmr.__statTopHooked) {
        const origTutup = window.tutupSubpageHmr;
        window.tutupSubpageHmr = function () {
          const res = origTutup.apply(this, arguments);
          jadwalkanSinkronStat();
          setTimeout(jadwalkanSinkronStat, 60);
          return res;
        };
        window.tutupSubpageHmr.__statTopHooked = true;
      }
    }

    function mulai() {
      pasangHookStat();
      jadwalkanSinkronStat();
      if (document.body) {
        try {
          let statObsTimer = null;
          new MutationObserver(function (muts) {
            if (document.hidden || window.innerWidth > 900) return;
            let relevan = false;
            for (let i = 0; i < muts.length; i++) {
              const t = muts[i].target;
              if (!t || t.id === "hmr-mobile-stat-btn") continue;
              if (t.closest && t.closest("tbody, table, #wadah-slip-android, #hasilPencarianBesar, #hmr-mobile-bottom-bar")) continue;
              relevan = true;
              break;
            }
            if (!relevan) return;
            clearTimeout(statObsTimer);
            statObsTimer = setTimeout(jadwalkanSinkronStat, 160);
          }).observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class"]
          });
        } catch (e) {}
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mulai);
    } else {
      mulai();
    }
    window.addEventListener("load", function () {
      pasangHookStat();
      jadwalkanSinkronStat();
      setTimeout(jadwalkanSinkronStat, 450);
      setTimeout(jadwalkanSinkronStat, 1200);
    });
    window.addEventListener("resize", jadwalkanSinkronStat, { passive: true });
  })();
  /* MOBILE_STAT_TOP_LEFT_END */


  /* SUMBER_BRAND_LOGO_START */
  (function () {
    const _pathSmb = (location.pathname || "").toLowerCase();
    const _hasSumberUi = Boolean(
      document.getElementById("page-order") ||
      document.getElementById("page-dashboardsumber") ||
      /\/(?:$|index|sumber|unduh-nota)(?:\.html)?$/i.test(_pathSmb)
    );
    if (!_hasSumberUi) return;
    const RX_SUMBER = /^(whatsapp|tiktok|instagram|reseller|facebook|shopee|tokopedia)$/i;

    function bersihkanNama(teks) {
      return String(teks || "")
        .replace(/[#\uFE0F\u200D]/g, "")
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
        .replace(/\s+/g, " ")
        .trim();
    }

    function ambilLogo(nama) {
      const n = String(nama || "").toLowerCase();
      if (n.indexOf("whatsapp") !== -1) return { cls: "hmr-logo-wa", icon: "fa-brands fa-whatsapp" };
      if (n.indexOf("tiktok") !== -1) return { cls: "hmr-logo-tt", icon: "fa-brands fa-tiktok" };
      if (n.indexOf("instagram") !== -1) return { cls: "hmr-logo-ig", icon: "fa-brands fa-instagram" };
      if (n.indexOf("reseller") !== -1) return { cls: "hmr-logo-rs", icon: "fa-solid fa-bag-shopping" };
      if (n.indexOf("facebook") !== -1) return { cls: "hmr-logo-fb", icon: "fa-brands fa-facebook-f" };
      if (n.indexOf("shopee") !== -1) return { cls: "hmr-logo-sp", icon: "fa-solid fa-cart-shopping" };
      if (n.indexOf("tokopedia") !== -1) return { cls: "hmr-logo-tp", icon: "fa-solid fa-store" };
      return { cls: "hmr-logo-def", icon: "fa-solid fa-tag" };
    }

    function bersihkanTeksNode(el) {
      Array.from(el.childNodes || []).forEach(function (n) {
        if (n.nodeType === 3) {
          const baru = n.textContent
            .replace(/[#\uFE0F\u200D]/g, "")
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "");
          if (baru !== n.textContent) n.textContent = baru;
        } else if (n.nodeType === 1 && !n.classList.contains("hmr-sumber-logo")) {
          if (n.matches(".fa-hashtag, i[class*='hashtag'], .hmr-sumber-sym, .hmr-sumber-badge")) {
            n.style.display = "none";
          } else if (String(n.textContent || "").trim() === "#") {
            n.style.display = "none";
          } else {
            bersihkanTeksNode(n);
          }
        }
      });
    }

    function rapikanDaftarSumber() {
      document.querySelectorAll("button, li, a, div[onclick], div[role='option']").forEach(function (el) {
        if (el.closest("#hmr-mobile-bottom-bar, #main-sidebar, #modal-quick-search-global, table")) return;
        if (el.children.length > 5) return;

        const bersih = bersihkanNama(el.textContent);
        if (!RX_SUMBER.test(bersih)) return;

        el.setAttribute("data-hmr-sumber-opt", "1");
        bersihkanTeksNode(el);

        const info = ambilLogo(bersih);
        let badge = el.querySelector(":scope > .hmr-sumber-logo");
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "hmr-sumber-logo " + info.cls;
          badge.innerHTML = '<i class="' + info.icon + '"></i>';
          el.insertBefore(badge, el.firstChild);
        }
      });
    }

    let rafId = null;
    let debSumberId = null;
    function jadwalkan() {
      if (document.hidden) return;
      if (debSumberId) clearTimeout(debSumberId);
      debSumberId = setTimeout(function () {
        debSumberId = null;
        if (rafId) return;
        rafId = requestAnimationFrame(function () {
          rafId = null;
          rapikanDaftarSumber();
        });
      }, 180);
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", jadwalkan);
    } else {
      jadwalkan();
    }
    if (document.body) {
      try {
        new MutationObserver(function (muts) {
          if (document.hidden) return;
          for (let i = 0; i < muts.length; i++) {
            const t = muts[i].target;
            if (t && t.closest && t.closest("tbody, table, #wadah-slip-android, #hasilPencarianBesar")) continue;
            jadwalkan();
            return;
          }
        }).observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
    }
    document.addEventListener("click", function (ev) {
      const t = ev && ev.target;
      if (t && t.closest && t.closest("tbody, table, #wadah-slip-android")) return;
      jadwalkan();
    }, true);
  })();
  /* SUMBER_BRAND_LOGO_END */


  /* UNIVERSAL_CONTRAST_GUARD_START */
  /* Dinonaktifkan pada Optimasi Tahap 1: pemindaian getComputedStyle() 12-level ancestor per klik/mutasi
     digantikan oleh aturan CSS statis di samsung-dark.css & ux-upgrade-v2.css agar klik/modal bebas lag. */
  /* UNIVERSAL_CONTRAST_GUARD_END */


  /* MOBILE_DATE_RESET_START */
  (function () {
    if (__hmrIsDesktopWide()) return;
    const _pathDt = (location.pathname || "").toLowerCase();
    if (/\/(?:kelola-akses|pengaturan|master-barang|unduh-nota)(?:\.html)?$/i.test(_pathDt)) return;
    if (document.getElementById("page-order") && !document.querySelector('input[type="date"], .flatpickr-input, [id*="tgl-mulai"], [id*="tgl-akhir"], [id*="filter-tgl"]')) return;
    const EXCLUDE_DATE_SEL = '#page-order, #hmr-mobile-bottom-bar, #main-sidebar, #modal-quick-search-global, #wadah-notif-produksi, table, tbody, [id*="bayar"], [id*="Bayar"], [id*="edit-order"], [id*="EditOrder"], [id*="dp-"], [id*="DP"]';
    const NON_FILTER_ID_RX = /(dp|bayar|tempo|lahir|order-tgl|tgl-order|input-tgl|edit-tgl|tanggal-order|tanggal-dp|tgl-bayar)/i;
    const DATE_VAL_RX = /(\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\b\d{1,2}\s+(jan|feb|mar|apr|mei|may|jun|jul|agu|ags|aug|sep|okt|oct|nov|des|dec)\b)/i;
    const FILTER_HINT_RX = /(tgl|tanggal|date|rentang|periode|kalender|jadwal)/i;
    const RESET_BTN_RX = /(reset|clear|hapus).*(tgl|tanggal|date|rentang)|(tgl|tanggal|date|rentang).*(reset|clear|hapus)/i;

    let rafDate = null;

    function isNonFilterDate(el) {
      if (!el) return true;
      if (el.closest(EXCLUDE_DATE_SEL)) return true;
      const meta = (String(el.id || "") + " " + String(el.name || "")).toLowerCase();
      if (NON_FILTER_ID_RX.test(meta)) return true;
      return false;
    }

    function hasDateValue(val) {
      const s = String(val || "").trim();
      if (!s || s.length > 60) return false;
      if (/^(pilih|semua|tanggal|rentang|filter)/i.test(s)) return false;
      return DATE_VAL_RX.test(s);
    }

    function cariTombolResetAsli(targetEl) {
      const scopes = [];
      if (targetEl && targetEl.parentElement) scopes.push(targetEl.parentElement);
      if (targetEl && targetEl.parentElement && targetEl.parentElement.parentElement) {
        scopes.push(targetEl.parentElement.parentElement);
      }
      for (let s = 0; s < scopes.length; s++) {
        const btns = scopes[s].querySelectorAll("button, a");
        for (let i = 0; i < btns.length; i++) {
          const b = btns[i];
          if (b === targetEl || b.classList.contains("hmr-date-reset-btn") || b.classList.contains("hmr-fp-reset-btn")) continue;
          const meta = (
            String(b.id || "") + " " +
            String(b.getAttribute("onclick") || "") + " " +
            String(b.getAttribute("title") || "") + " " +
            String(b.getAttribute("aria-label") || "")
          ).toLowerCase();
          const hasResetIcon = !!b.querySelector(".fa-rotate-left, .fa-undo, .fa-xmark, .fa-times, .fa-trash");
          const isSmallReset = hasResetIcon && String(b.textContent || "").trim().length <= 14 && (meta.indexOf("reset") !== -1 || meta.indexOf("clear") !== -1 || meta.indexOf("tgl") !== -1 || meta.indexOf("tanggal") !== -1 || meta.indexOf("date") !== -1 || s === 0);
          if (RESET_BTN_RX.test(meta) || isSmallReset) {
            return b;
          }
        }
      }
      return null;
    }

    function jalankanResetTanggal(targetEl, fpInst) {
      const nativeBtn = cariTombolResetAsli(targetEl);
      if (nativeBtn) {
        try { nativeBtn.click(); } catch (e) {}
      }

      const fps = [];
      if (fpInst) fps.push(fpInst);
      if (targetEl && targetEl._flatpickr && fps.indexOf(targetEl._flatpickr) === -1) fps.push(targetEl._flatpickr);

      const container = (targetEl && targetEl.parentElement) ? targetEl.parentElement : null;
      if (container) {
        container.querySelectorAll("input").forEach(function (inp) {
          if (inp._flatpickr && fps.indexOf(inp._flatpickr) === -1) fps.push(inp._flatpickr);
        });
      }

      fps.forEach(function (fp) {
        try {
          fp.clear(true);
          if (fp.config && Array.isArray(fp.config.onClose)) {
            fp.config.onClose.forEach(function (fn) {
              try { fn([], "", fp); } catch (e) {}
            });
          }
          if (typeof fp.close === "function") fp.close();
        } catch (e) {}
      });

      const inputsToClear = [];
      if (targetEl && targetEl.tagName === "INPUT") inputsToClear.push(targetEl);
      if (container) {
        container.querySelectorAll("input").forEach(function (inp) {
          if (inputsToClear.indexOf(inp) !== -1) return;
          if (inp.type === "hidden" || inp.type === "date" || inp._flatpickr || hasDateValue(inp.value) || FILTER_HINT_RX.test(String(inp.id || "") + " " + String(inp.name || ""))) {
            inputsToClear.push(inp);
          }
        });
      }

      inputsToClear.forEach(function (inp) {
        if (inp.value !== "") {
          inp.value = "";
          try { inp.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
          try { inp.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
        }
      });

      jadwalkanSinkronDateReset();
      setTimeout(jadwalkanSinkronDateReset, 80);
    }

    function buatTombolReset(mode, targetEl, fpInst) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hmr-date-reset-btn " + (mode === "abs" ? "hmr-date-reset-abs" : "hmr-date-reset-sib");
      btn.title = "Reset Tanggal";
      btn.setAttribute("aria-label", "Reset Tanggal");
      btn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
      btn.addEventListener("mousedown", function (ev) { ev.stopPropagation(); ev.preventDefault(); });
      btn.addEventListener("touchstart", function (ev) { ev.stopPropagation(); }, { passive: true });
      btn.addEventListener("pointerdown", function (ev) { ev.stopPropagation(); });
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        jalankanResetTanggal(targetEl, fpInst);
      });
      return btn;
    }

    function sinkronFlatpickrFooter() {
      document.querySelectorAll(".flatpickr-calendar.open").forEach(function (cal) {
        let owner = null;
        const allInputs = document.querySelectorAll("input");
        for (let i = 0; i < allInputs.length; i++) {
          if (allInputs[i]._flatpickr && allInputs[i]._flatpickr.calendarContainer === cal) {
            owner = allInputs[i];
            break;
          }
        }
        if (!owner || isNonFilterDate(owner)) return;

        let footer = cal.querySelector(".hmr-fp-reset-footer");
        if (!footer) {
          footer = document.createElement("div");
          footer.className = "hmr-fp-reset-footer";
          const b = document.createElement("button");
          b.type = "button";
          b.className = "hmr-fp-reset-btn";
          b.innerHTML = '<i class="fa-solid fa-rotate-left"></i><span>Reset Tanggal</span>';
          b.addEventListener("mousedown", function (ev) { ev.stopPropagation(); ev.preventDefault(); });
          b.addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            jalankanResetTanggal(owner, owner._flatpickr);
          });
          footer.appendChild(b);
          cal.appendChild(footer);
        }
      });
    }

    function sinkronTombolResetTanggal() {
      rafDate = null;
      if (!document.body) return;

      sinkronFlatpickrFooter();

      const handledWrappers = new Set();

      // 1. Cek semua <input> filter tanggal (termasuk Flatpickr & altInput)
      document.querySelectorAll("input").forEach(function (inp) {
        if (isNonFilterDate(inp)) return;
        const fp = inp._flatpickr || null;
        const isDateInput = !!fp
          || inp.type === "date"
          || FILTER_HINT_RX.test(String(inp.id || "") + " " + String(inp.placeholder || "") + " " + String(inp.name || ""))
          || hasDateValue(inp.value);
        if (!isDateInput) return;

        const visEl = (fp && fp.altInput) ? fp.altInput : inp;
        if (!visEl || (visEl.offsetWidth === 0 && visEl.offsetHeight === 0)) return;

        const wrap = visEl.parentElement;
        if (!wrap) return;
        handledWrappers.add(wrap);

        const aktif = !!(
          (fp && fp.selectedDates && fp.selectedDates.length > 0)
          || hasDateValue(visEl.value)
          || hasDateValue(inp.value)
        );

        const nativeBtn = cariTombolResetAsli(visEl);
        const nativeVisible = !!(nativeBtn && nativeBtn.offsetWidth > 0 && nativeBtn.offsetHeight > 0);
        let btn = wrap.querySelector(":scope > .hmr-date-reset-btn");

        if (aktif && !nativeVisible) {
          if (getComputedStyle(wrap).position === "static") {
            wrap.style.position = "relative";
          }
          if (visEl.getAttribute("data-hmr-date-padded") !== "1") {
            visEl.setAttribute("data-hmr-date-padded", "1");
          }
          if (!btn) {
            btn = buatTombolReset("abs", inp, fp);
            wrap.appendChild(btn);
          }
        } else {
          if (btn) btn.remove();
          if (visEl.hasAttribute("data-hmr-date-padded")) {
            visEl.removeAttribute("data-hmr-date-padded");
          }
        }
      });

      // 2. Cek kapsul filter tanggal kustom (<button> atau <div> berikon kalender)
      document.querySelectorAll("button, div[onclick], label").forEach(function (el) {
        if (isNonFilterDate(el)) return;
        if (el.classList.contains("hmr-date-reset-btn") || el.classList.contains("hmr-fp-reset-btn")) return;
        if (el.offsetWidth === 0 && el.offsetHeight === 0) return;
        if (handledWrappers.has(el) || (el.parentElement && handledWrappers.has(el.parentElement))) return;
        if (el.querySelector("input")) return;

        const hasCal = !!el.querySelector(".fa-calendar, .fa-calendar-days, .fa-calendar-alt, .fa-calendar-week");
        if (!hasCal) return;

        const aktif = hasDateValue(el.textContent);
        const nativeBtn = cariTombolResetAsli(el);
        const nativeVisible = !!(nativeBtn && nativeBtn.offsetWidth > 0 && nativeBtn.offsetHeight > 0);
        const nextBtn = (el.nextElementSibling && el.nextElementSibling.classList.contains("hmr-date-reset-btn"))
          ? el.nextElementSibling
          : null;

        if (aktif && !nativeVisible) {
          if (!nextBtn && el.parentElement) {
            const btn = buatTombolReset("sib", el, null);
            el.insertAdjacentElement("afterend", btn);
          }
        } else if (nextBtn) {
          nextBtn.remove();
        }
      });
    }

    let dateDebounceTimer = null;
    function isTargetTerkaitTanggal(el) {
      if (!el || el.nodeType !== 1) return false;
      if (el.closest && el.closest(".flatpickr-calendar")) return true;
      if (el.tagName === "INPUT") {
        if (isNonFilterDate(el)) return false;
        if (el._flatpickr || el.type === "date") return true;
        const meta = String(el.id || "") + " " + String(el.name || "") + " " + String(el.placeholder || "");
        return FILTER_HINT_RX.test(meta) || hasDateValue(el.value);
      }
      if (el.closest) {
        const calWrap = el.closest("button, div[onclick], label");
        if (calWrap && !isNonFilterDate(calWrap) && calWrap.querySelector(".fa-calendar, .fa-calendar-days, .fa-calendar-alt, .fa-calendar-week")) {
          return true;
        }
      }
      return false;
    }

    function jadwalkanSinkronDateReset() {
      if (dateDebounceTimer) clearTimeout(dateDebounceTimer);
      dateDebounceTimer = setTimeout(function () {
        dateDebounceTimer = null;
        if (rafDate) return;
        rafDate = requestAnimationFrame(sinkronTombolResetTanggal);
      }, 160);
    }

    function mulai() {
      jadwalkanSinkronDateReset();
      if (document.body) {
        try {
          new MutationObserver(function (muts) {
            for (let i = 0; i < muts.length; i++) {
              const t = muts[i].target;
              if (!t || t.nodeType !== 1) continue;
              if (t.classList.contains("hmr-date-reset-btn") || t.classList.contains("hmr-fp-reset-footer")) continue;
              if (muts[i].type === "attributes" && muts[i].attributeName === "data-hmr-date-padded") continue;
              if (t.closest && t.closest("table, tbody, #page-order")) continue;
              if (t.classList.contains("flatpickr-calendar") || isTargetTerkaitTanggal(t)) {
                jadwalkanSinkronDateReset();
                return;
              }
            }
          }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
        } catch (e) {}
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mulai);
    } else {
      mulai();
    }
    window.addEventListener("load", function () {
      jadwalkanSinkronDateReset();
      setTimeout(jadwalkanSinkronDateReset, 500);
    });
    document.addEventListener("change", function (ev) {
      if (isTargetTerkaitTanggal(ev && ev.target)) jadwalkanSinkronDateReset();
    }, true);
    document.addEventListener("input", function (ev) {
      if (isTargetTerkaitTanggal(ev && ev.target)) jadwalkanSinkronDateReset();
    }, true);
    document.addEventListener("click", function (ev) {
      if (isTargetTerkaitTanggal(ev && ev.target)) {
        jadwalkanSinkronDateReset();
      }
    }, true);
  })();
  /* MOBILE_DATE_RESET_END */



  /* SMOOTH_BOTTOM_BAR_SLIDER_START */
  (function () {
    if (__hmrInIframe || __hmrIsDesktopWide()) return;
    var PREV_KEY = "hmr_bottom_bar_slider_prev_v1";
    var inited = false;
    var rafId = null;
    var lastRect = null;

    function daftarTombolBar(bar) {
      return Array.from(bar.children).filter(function (el) {
        if (!el || el.id === "hmr-mobile-bar-slider") return false;
        var cs = getComputedStyle(el);
        return cs.display !== "none" && cs.visibility !== "hidden" && el.offsetWidth > 0 && el.offsetHeight > 0;
      });
    }

    function cariTombolAktif(bar) {
      var btns = daftarTombolBar(bar);
      return btns.find(function (el) {
        return el.classList.contains("active") || el.classList.contains("is-active") || el.getAttribute("aria-current") === "page";
      }) || null;
    }

    function ukurTombol(bar, btn) {
      if (!bar || !btn) return null;
      if (btn.offsetParent === bar && btn.offsetWidth > 0 && btn.offsetHeight > 0) {
        return { x: btn.offsetLeft, y: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight };
      }
      var br = bar.getBoundingClientRect();
      var r = btn.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      return {
        x: r.left - br.left - (bar.clientLeft || 0),
        y: r.top - br.top - (bar.clientTop || 0),
        w: r.width,
        h: r.height
      };
    }

    function terapkanPosisi(slider, rect, pakaiAnimasi) {
      if (!slider || !rect) return;
      if (
        lastRect &&
        slider.style.opacity === "1" &&
        Math.abs(lastRect.x - rect.x) < 0.5 &&
        Math.abs(lastRect.y - rect.y) < 0.5 &&
        Math.abs(lastRect.w - rect.w) < 0.5 &&
        Math.abs(lastRect.h - rect.h) < 0.5
      ) {
        return;
      }
      if (!pakaiAnimasi) {
        if (!slider.classList.contains("hmr-slider-no-anim")) slider.classList.add("hmr-slider-no-anim");
      } else if (slider.classList.contains("hmr-slider-no-anim")) {
        slider.classList.remove("hmr-slider-no-anim");
      }

      slider.style.width = rect.w + "px";
      slider.style.height = rect.h + "px";
      slider.style.transform = "translate3d(" + rect.x + "px, " + rect.y + "px, 0)";
      slider.style.opacity = "1";
      lastRect = rect;

      if (!pakaiAnimasi) {
        void slider.offsetWidth;
        requestAnimationFrame(function () {
          slider.classList.remove("hmr-slider-no-anim");
        });
      }
    }

    function pastikanSlider(bar) {
      var slider = document.getElementById("hmr-mobile-bar-slider");
      if (!slider) {
        slider = document.createElement("div");
        slider.id = "hmr-mobile-bar-slider";
        slider.setAttribute("aria-hidden", "true");
      }
      if (slider.parentElement !== bar) {
        bar.insertBefore(slider, bar.firstChild);
      }
      if (!bar.classList.contains("hmr-has-slider")) {
        bar.classList.add("hmr-has-slider");
      }
      return slider;
    }

    function simpanPosisiTerakhir(rect) {
      if (!rect) return;
      try {
        sessionStorage.setItem(PREV_KEY, JSON.stringify({
          x: rect.x,
          y: rect.y,
          w: rect.w,
          h: rect.h,
          ts: Date.now()
        }));
      } catch (e) {}
    }

    function sinkronSlider(pakaiAnimasi, targetOverride) {
      var bar = document.getElementById("hmr-mobile-bottom-bar");
      if (!bar) return;

      var slider = pastikanSlider(bar);
      var btn = targetOverride || cariTombolAktif(bar);
      if (!btn) {
        slider.style.opacity = "0";
        return;
      }

      var rect = ukurTombol(bar, btn);
      if (!rect) return;

      if (!inited) {
        inited = true;
        var prev = null;
        try {
          var raw = sessionStorage.getItem(PREV_KEY);
          if (raw) {
            var parsed = JSON.parse(raw);
            if (parsed && (Date.now() - Number(parsed.ts || 0) < 3500)) prev = parsed;
          }
          sessionStorage.removeItem(PREV_KEY);
        } catch (e) {}

        if (prev && (Math.abs(prev.x - rect.x) > 2 || Math.abs(prev.w - rect.w) > 2)) {
          terapkanPosisi(slider, prev, false);
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              terapkanPosisi(slider, rect, true);
            });
          });
          return;
        }
        terapkanPosisi(slider, rect, false);
        return;
      }

      terapkanPosisi(slider, rect, pakaiAnimasi !== false);
    }

    function jadwalkanSinkron(pakaiAnimasi) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(function () {
        rafId = null;
        sinkronSlider(pakaiAnimasi);
      });
    }

    function pasangListenerBar(bar) {
      if (!bar || bar.getAttribute("data-hmr-slider-bound") === "1") return;
      bar.setAttribute("data-hmr-slider-bound", "1");

      bar.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest("#hmr-mobile-bottom-bar > *:not(#hmr-mobile-bar-slider)");
        if (!btn) return;
        var rect = ukurTombol(bar, btn);
        if (rect) {
          simpanPosisiTerakhir(lastRect || rect);
          sinkronSlider(true, btn);
        }
        setTimeout(function () { jadwalkanSinkron(true); }, 110);
        setTimeout(function () { jadwalkanSinkron(true); }, 320);
      }, true);

      try {
        new MutationObserver(function (muts) {
          var relevan = muts.some(function (m) {
            if (!m.target || m.target.id === "hmr-mobile-bar-slider") return false;
            if (m.target === bar && m.type === "attributes" && m.attributeName === "class") return false;
            return true;
          });
          if (relevan) jadwalkanSinkron(true);
        }).observe(bar, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["class", "style", "data-owner-ka-mode"]
        });
      } catch (e) {}

      if ("ResizeObserver" in window) {
        try {
          new ResizeObserver(function () {
            jadwalkanSinkron(false);
          }).observe(bar);
        } catch (e) {}
      }

      jadwalkanSinkron(false);
    }

    function mulai() {
      var bar = document.getElementById("hmr-mobile-bottom-bar");
      if (bar) {
        pasangListenerBar(bar);
      } else if (document.body) {
        try {
          var bodyObs = new MutationObserver(function () {
            var b = document.getElementById("hmr-mobile-bottom-bar");
            if (b) {
              bodyObs.disconnect();
              pasangListenerBar(b);
            }
          });
          bodyObs.observe(document.body, { childList: true, subtree: true });
        } catch (e) {}
      }

      window.addEventListener("resize", function () { jadwalkanSinkron(false); });
      window.addEventListener("load", function () { setTimeout(function () { jadwalkanSinkron(false); }, 150); });
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mulai);
    } else {
      mulai();
    }
  })();
  /* SMOOTH_BOTTOM_BAR_SLIDER_END */


  /* OWNER_KELOLA_AKSES_BOTTOM_BAR_START */
  (function () {
    var _pathKa = (location.pathname || "").toLowerCase();
    if (!document.getElementById("page-kelolaakses") && !/kelola-akses(?:\.html)?$/i.test(_pathKa)) return;
    var modeTabOwnerKa = "atur-id";
    var sedangSinkronKa = false;
    var abaikanMutasiSampai = 0;
    var timerObsKa = null;
    var dockedOta = null; // { el, parent, nextSibling, origStyle, origClass, origOnclick }

    function isOwnerAktif() {
      try {
        if (typeof window.adalahAdminSilvi === "function" && window.adalahAdminSilvi()) return false;
      } catch (e) {}
      if (document.body && document.body.classList.contains("aks-is-owner")) return true;
      try {
        if (window.aksesAktif && String(window.aksesAktif.role || "").trim().toLowerCase() === "owner") return true;
      } catch (e) {}
      try {
        var raw = localStorage.getItem("sarimbit_akses_cache");
        var a = raw ? JSON.parse(raw) : null;
        if (a && String(a.role || "").trim().toLowerCase() === "owner") return true;
      } catch (e) {}
      // Izinkan pratinjau localhost (127.0.0.1) meski localStorage baru dibersihkan
      if ((location.hostname === "127.0.0.1" || location.hostname === "localhost") && document.getElementById("btn-kelola-pembaruan-ota")) {
        return true;
      }
      return false;
    }

    function getBarButtons(bar) {
      if (!bar) return [];
      return Array.from(bar.children).filter(function (c) {
        return c && c.id !== "hmr-mobile-bar-slider";
      });
    }

    function ambilHalamanKelolaAkses() {
      var page = document.getElementById("page-kelolaakses");
      if (!page || !page.classList.contains("active")) return null;
      var cs = getComputedStyle(page);
      if (cs.display === "none" || cs.visibility === "hidden") return null;
      return page;
    }

    function aktifkanScrollBebas(root) {
      var cur = root;
      var langkah = 0;
      while (cur && cur !== document.documentElement && langkah < 8) {
        var cs = getComputedStyle(cur);
        if (cs.overflowY === "hidden" || cs.overflowY === "clip") {
          cur.style.setProperty("overflow-y", "auto", "important");
        }
        cur = cur.parentElement;
        langkah++;
      }
      if (document.body) {
        document.body.style.setProperty("overflow-y", "auto", "important");
        if (window.innerWidth < 768) {
          document.body.style.setProperty("padding-bottom", "130px", "important");
        }
      }
    }

    function setVis(el, tampil) {
      if (!el) return;
      if (tampil) {
        if (el.classList.contains("hmr-ka-tab-hidden")) el.classList.remove("hmr-ka-tab-hidden");
      } else {
        if (!el.classList.contains("hmr-ka-tab-hidden")) el.classList.add("hmr-ka-tab-hidden");
      }
    }

    function setBtnForceHide(btn, sembunyi) {
      if (!btn) return;
      if (sembunyi) {
        if (btn.getAttribute("data-owner-ka-btn-hidden") !== "1") {
          btn.setAttribute("data-owner-ka-btn-hidden", "1");
          btn.style.setProperty("display", "none", "important");
        }
      } else if (btn.getAttribute("data-owner-ka-btn-hidden") === "1") {
        btn.removeAttribute("data-owner-ka-btn-hidden");
        btn.style.removeProperty("display");
      }
    }

    function pastikanHostUpdateInline(page) {
      var host = document.getElementById("owner-ka-inline-update-host");
      if (!host) {
        host = document.createElement("div");
        host.id = "owner-ka-inline-update-host";
      }
      if (page && host.parentElement !== page) {
        var ringkasan = document.getElementById("ringkasan-kelola-akses");
        if (ringkasan && ringkasan.parentElement === page) {
          page.insertBefore(host, ringkasan);
        } else {
          page.appendChild(host);
        }
      }
      return host;
    }

    function rapikanTombolDalamPanelOta(modalEl) {
      if (!modalEl) return;
      modalEl.querySelectorAll("button").forEach(function (btn) {
        if (
          btn.id === "btn-ota-cek-owner" ||
          btn.id === "btn-ota-simpan-rollout" ||
          btn.id === "btn-ota-pilih-owner" ||
          btn.id === "btn-ota-pilih-semua"
        ) {
          btn.classList.remove("hmr-inline-hide-close");
          return;
        }
        var txt = String(btn.textContent || "").replace(/\s+/g, " ").trim();
        var oc = String(btn.getAttribute("onclick") || "");
        var hasCloseIcon = Boolean(btn.querySelector(".fa-xmark, .fa-times"));
        if (
          /^(?:tutup|close|batal|×|x|✕)$/i.test(txt) ||
          (hasCloseIcon && txt === "") ||
          /classList\.add\(['"]hidden['"]\)/.test(oc)
        ) {
          btn.classList.add("hmr-inline-hide-close");
        }
      });

      var btnCek = document.getElementById("btn-ota-cek-owner");
      if (btnCek && btnCek.getAttribute("data-hmr-inline-keep") !== "1") {
        btnCek.setAttribute("data-hmr-inline-keep", "1");
        btnCek.addEventListener("click", function () {
          setTimeout(function () {
            if (modeTabOwnerKa === "update-apk") {
              var m = document.getElementById("modalKelolaPembaruanOTA");
              if (m) m.classList.remove("hidden");
            }
          }, 0);
        });
      }
    }

    function dockPanelOtaInline(modalEl, host) {
      if (!modalEl || !host) return false;
      if (
        modalEl.getAttribute("data-hmr-docked") === "1" &&
        modalEl.parentElement === host &&
        modalEl.classList.contains("hmr-inline-apk-docked") &&
        !modalEl.classList.contains("hidden") &&
        !modalEl.classList.contains("hmr-ka-tab-hidden")
      ) {
        return true;
      }

      abaikanMutasiSampai = Date.now() + 350;
      if (!dockedOta || dockedOta.el !== modalEl) {
        dockedOta = {
          el: modalEl,
          parent: modalEl.parentElement,
          nextSibling: modalEl.nextSibling,
          origStyle: modalEl.getAttribute("style") || "",
          origClass: modalEl.className || "",
          origOnclick: modalEl.onclick
        };
      }
      if (modalEl.parentElement !== host) {
        host.appendChild(modalEl);
      }
      modalEl.onclick = null;
      // Lepas semua kelas overlay modal agar benar-benar menyatu di halaman tanpa memblokir klik
      modalEl.className = "hmr-inline-apk-docked";
      modalEl.setAttribute("data-hmr-docked", "1");
      modalEl.style.cssText = "position:static !important;display:block !important;width:100% !important;height:auto !important;max-height:none !important;padding:0 !important;margin:0 !important;background:transparent !important;z-index:1 !important;pointer-events:auto !important;";
      rapikanTombolDalamPanelOta(modalEl);
      return true;
    }

    function pulihkanModalOta() {
      if (!dockedOta || !dockedOta.el) return;
      var el = dockedOta.el;
      el.removeAttribute("data-hmr-docked");
      el.querySelectorAll(".hmr-inline-hide-close").forEach(function (b) {
        b.classList.remove("hmr-inline-hide-close");
      });
      el.className = dockedOta.origClass || "hidden fixed inset-0 z-[150] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center px-4";
      el.classList.add("hidden");
      if (dockedOta.origStyle) el.setAttribute("style", dockedOta.origStyle);
      else el.removeAttribute("style");
      if (typeof dockedOta.origOnclick === "function") el.onclick = dockedOta.origOnclick;
      try {
        if (dockedOta.parent && document.contains(dockedOta.parent)) {
          if (dockedOta.nextSibling && dockedOta.nextSibling.parentElement === dockedOta.parent) {
            dockedOta.parent.insertBefore(el, dockedOta.nextSibling);
          } else {
            dockedOta.parent.appendChild(el);
          }
        }
      } catch (e) {}
      dockedOta = null;
    }

    function tampilkanPanelUpdateApkInline(page, paksaMuatData) {
      var host = pastikanHostUpdateInline(page);
      host.classList.remove("hmr-ka-tab-hidden");

      var modalOta = document.getElementById("modalKelolaPembaruanOTA");
      if (!modalOta || paksaMuatData) {
        if (typeof window.bukaModalKelolaPembaruanOTA === "function") {
          try {
            var p = window.bukaModalKelolaPembaruanOTA();
            if (p && typeof p.catch === "function") p.catch(function () {});
          } catch (e) {}
        }
        modalOta = document.getElementById("modalKelolaPembaruanOTA");
      }

      if (modalOta) {
        dockPanelOtaInline(modalOta, host);
      } else {
        setTimeout(function () {
          if (modeTabOwnerKa !== "update-apk") return;
          var m = document.getElementById("modalKelolaPembaruanOTA");
          if (m) dockPanelOtaInline(m, host);
        }, 120);
      }
    }

    function rapikanTombolHeader(page, tabName) {
      var btnOta = document.getElementById("btn-kelola-pembaruan-ota");
      if (btnOta) setBtnForceHide(btnOta, true);

      var headerBox = page.firstElementChild;
      if (!headerBox) return;
      headerBox.querySelectorAll("button, a").forEach(function (btn) {
        if (btn.closest("#owner-ka-inline-update-host")) return;
        var t = String(btn.textContent || "").replace(/\s+/g, " ").trim();
        if (btn.id === "btn-kelola-pembaruan-ota" || /kelola\s+pembaruan|update\s+apk|cek\s+apk/i.test(t)) {
          setBtnForceHide(btn, true);
        } else if (/tambah\s+id/i.test(t)) {
          setBtnForceHide(btn, tabName !== "atur-id");
        } else if (/^sinkron$/i.test(t)) {
          setBtnForceHide(btn, tabName === "update-apk");
        }
      });
    }

    function sinkronStatusAktifBar(tabName) {
      var bar = document.getElementById("hmr-mobile-bottom-bar");
      if (!bar) return;
      getBarButtons(bar).forEach(function (btn) {
        if (btn.getAttribute("data-owner-ka-btn") === "1") {
          var aktif = btn.getAttribute("data-owner-ka-tab") === tabName;
          if (btn.classList.contains("active") !== aktif) btn.classList.toggle("active", aktif);
          if (btn.classList.contains("is-active") !== aktif) btn.classList.toggle("is-active", aktif);
        } else {
          if (btn.classList.contains("active")) btn.classList.remove("active");
          if (btn.classList.contains("is-active")) btn.classList.remove("is-active");
        }
      });
    }

    /* OWNER_KA_DESKTOP_TABS_FN_START */
    function sinkronTabBarDesktopOwner(page) {
      if (!page) return;
      var bar = document.getElementById("hmr-owner-ka-desktop-tabs");
      if (typeof window.adalahAdminSilvi === "function" && window.adalahAdminSilvi()) {
        if (bar) bar.remove();
        return;
      }
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "hmr-owner-ka-desktop-tabs";
        bar.setAttribute("role", "tablist");
        bar.setAttribute("aria-label", "Menu Kelola Akses Owner");
        var daftar = [
          { key: "atur-id", label: "Kelola ID", icon: "fa-users-gear" },
          { key: "update-apk", label: "Update APK", icon: "fa-cloud-arrow-up" },
          { key: "riwayat", label: "Riwayat", icon: "fa-clock-rotate-left" }
        ];
        bar.innerHTML = daftar.map(function (t) {
          return '<button type="button" class="hmr-ka-dtab-btn" role="tab" data-ka-dtab="' + t.key + '">' +
            '<i class="fa-solid ' + t.icon + '"></i><span>' + t.label + '</span></button>';
        }).join("");
        bar.addEventListener("click", function (ev) {
          var btn = ev.target && ev.target.closest("button[data-ka-dtab]");
          if (!btn) return;
          var k = btn.getAttribute("data-ka-dtab");
          if (!k) return;
          modeTabOwnerKa = k; terapkanTabKelolaAkses(k, true);
        });
        if (page.children && page.children.length > 0) page.children[0].insertAdjacentElement("afterend", bar);
        else page.prepend(bar);
      }
      var aktif = modeTabOwnerKa || "atur-id";
      bar.querySelectorAll("button[data-ka-dtab]").forEach(function (b) {
        var on = b.getAttribute("data-ka-dtab") === aktif;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    /* OWNER_KA_DESKTOP_TABS_FN_END */

    function terapkanTabKelolaAkses(tabName, klikPengguna) {
      modeTabOwnerKa = tabName;
      var page = ambilHalamanKelolaAkses();
      if (!page) return;

      sedangSinkronKa = true;
      abaikanMutasiSampai = Date.now() + 300;
      try {
        aktifkanScrollBebas(page);
        rapikanTombolHeader(page, tabName);

        var elRingkasan = document.getElementById("ringkasan-kelola-akses");
        var elListId = document.getElementById("wadah-list-kelola-akses");
        var elPertama = document.getElementById("panel-pertama-masuk-akses");
        var elRiwayat = document.getElementById("panel-riwayat-masuk-keluar-akses");

        sinkronTabBarDesktopOwner(page);
        Array.from(page.children).forEach(function (ch, idx) {
          if (ch.id === "hmr-owner-ka-desktop-tabs") return;
          if (!ch || ch.id === "owner-ka-inline-update-host") return;
          if (ch.tagName === "SCRIPT" || ch.tagName === "STYLE" || ch.tagName === "LINK") return;

          if (idx === 0 || ch.querySelector("#btn-kembali-kelola-akses")) {
            setVis(ch, true);
            return;
          }

          var isRiwayat =
            ch.id === "panel-pertama-masuk-akses" ||
            ch.id === "panel-riwayat-masuk-keluar-akses" ||
            (elPertama && ch.contains(elPertama)) ||
            (elRiwayat && ch.contains(elRiwayat));

          if (isRiwayat) {
            setVis(ch, tabName === "riwayat");
            return;
          }

          setVis(ch, tabName === "atur-id");
        });

        setVis(elRingkasan, tabName === "atur-id");
        setVis(elListId, tabName === "atur-id");
        setVis(elPertama, tabName === "riwayat");
        setVis(elRiwayat, tabName === "riwayat");

        if (tabName === "update-apk") {
          tampilkanPanelUpdateApkInline(page, Boolean(klikPengguna));
        } else {
          var host = document.getElementById("owner-ka-inline-update-host");
          if (host) host.classList.add("hmr-ka-tab-hidden");
        }

        sinkronStatusAktifBar(tabName);

        if (klikPengguna) {
          var sc = page.closest("main") || window;
          try {
            if (sc === window) window.scrollTo({ top: 0, behavior: "smooth" });
            else sc.scrollTo({ top: 0, behavior: "smooth" });
          } catch (e) {}
        }
      } finally {
        abaikanMutasiSampai = Date.now() + 300;
        sedangSinkronKa = false;
      }
    }

    function pulihkanSaatKeluarKelolaAkses() {
      sedangSinkronKa = true;
      abaikanMutasiSampai = Date.now() + 300;
      try {
        pulihkanModalOta();
        var host = document.getElementById("owner-ka-inline-update-host");
        if (host) host.remove();
        document.querySelectorAll(".hmr-ka-tab-hidden").forEach(function (el) {
          el.classList.remove("hmr-ka-tab-hidden");
        });
        document.querySelectorAll("[data-owner-ka-btn-hidden='1']").forEach(function (btn) {
          btn.removeAttribute("data-owner-ka-btn-hidden");
          btn.style.removeProperty("display");
        });
        if (document.body) {
          document.body.style.removeProperty("overflow-y");
          document.body.style.removeProperty("padding-bottom");
        }
      } finally {
        abaikanMutasiSampai = Date.now() + 300;
        sedangSinkronKa = false;
      }
    }

    function buatTombolBar(contohBtn, idBtn, tabKey, ikonClass, labelTeks, aksi) {
      var b = contohBtn.cloneNode(true);
      b.id = idBtn;
      b.classList.remove("active", "is-active", "hidden", "hmr-ka-tab-hidden");
      b.removeAttribute("onclick");
      b.removeAttribute("data-nav");
      b.removeAttribute("data-owner-ka-hidden");
      b.style.removeProperty("display");
      b.style.setProperty("display", "flex", "important");
      b.setAttribute("data-owner-ka-btn", "1");
      b.setAttribute("data-owner-ka-tab", tabKey);

      var ic = b.querySelector("i");
      if (ic) ic.className = ikonClass;

      var sp = b.querySelector("span");
      if (sp) sp.textContent = labelTeks;
      else b.innerHTML = '<i class="' + ikonClass + '"></i><span>' + labelTeks + '</span>';

      b.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        aksi();
      });
      return b;
    }

    function sinkronBarKelolaAksesOwner() {
      if (sedangSinkronKa) return;
      var page = isOwnerAktif() ? ambilHalamanKelolaAkses() : null;
      var inIframeKa = false;
      try { inIframeKa = window.self !== window.top; } catch (e) { inIframeKa = true; }
      if (inIframeKa && page) {
        if (!document.getElementById("hmr-owner-ka-desktop-tabs")) {
          terapkanTabKelolaAkses(modeTabOwnerKa || "atur-id", false);
        }
        return;
      }
      var bar = document.getElementById("hmr-mobile-bottom-bar");
      if (!bar) return;
      var sedangModeKa = bar.getAttribute("data-owner-ka-mode") === "1";

      if (page) {
        if (!sedangModeKa) {
          sedangSinkronKa = true;
          abaikanMutasiSampai = Date.now() + 300;
          try {
            var anak = getBarButtons(bar);
            var tombolLainnya = anak.find(function (el) {
              return /lainnya/i.test(el.textContent || "");
            }) || anak[anak.length - 1];
            if (!tombolLainnya) return;

            var contohBtn = anak.find(function (el) { return el !== tombolLainnya; }) || tombolLainnya;
            var btnRiwayat = buatTombolBar(contohBtn, "owner-ka-btn-riwayat", "riwayat", "fa-solid fa-clock-rotate-left", "Riwayat", function () {
              terapkanTabKelolaAkses("riwayat", true);
            });
            var btnAturId = buatTombolBar(contohBtn, "owner-ka-btn-atur-id", "atur-id", "fa-solid fa-sliders", "Atur ID", function () {
              terapkanTabKelolaAkses("atur-id", true);
            });
            var btnUpdateApk = buatTombolBar(contohBtn, "owner-ka-btn-update-apk", "update-apk", "fa-solid fa-cloud-arrow-up", "Update APK", function () {
              terapkanTabKelolaAkses("update-apk", true);
            });

            anak.forEach(function (el) {
              if (el !== tombolLainnya && el.getAttribute("data-owner-ka-btn") !== "1") {
                el.setAttribute("data-owner-ka-hidden", "1");
                el.style.setProperty("display", "none", "important");
              }
            });

            bar.insertBefore(btnRiwayat, tombolLainnya);
            bar.insertBefore(btnAturId, tombolLainnya);
            bar.insertBefore(btnUpdateApk, tombolLainnya);
            bar.setAttribute("data-owner-ka-mode", "1");
          } finally {
            abaikanMutasiSampai = Date.now() + 300;
            sedangSinkronKa = false;
          }
          terapkanTabKelolaAkses(modeTabOwnerKa, false);
        } else if (modeTabOwnerKa !== "update-apk") {
          sinkronStatusAktifBar(modeTabOwnerKa);
        }
      } else if (sedangModeKa) {
        bar.querySelectorAll("[data-owner-ka-btn='1']").forEach(function (el) { el.remove(); });
        bar.querySelectorAll("[data-owner-ka-hidden='1']").forEach(function (el) {
          el.removeAttribute("data-owner-ka-hidden");
          el.style.removeProperty("display");
        });
        bar.removeAttribute("data-owner-ka-mode");
        pulihkanSaatKeluarKelolaAkses();
      }
    }

    function jadwalkanSinkronKa() {
      if (sedangSinkronKa || Date.now() < abaikanMutasiSampai) return;
      if (timerObsKa) clearTimeout(timerObsKa);
      timerObsKa = setTimeout(sinkronBarKelolaAksesOwner, 120);
    }

    function pasangHookSwitchTabKa() {
      if (typeof window.switchTab === "function" && !window.switchTab.__ownerKaHooked) {
        var origSwitch = window.switchTab;
        var wrapped = function () {
          var res = origSwitch.apply(this, arguments);
          setTimeout(sinkronBarKelolaAksesOwner, 40);
          return res;
        };
        wrapped.__ownerKaHooked = true;
        window.switchTab = wrapped;
      }
    }

    function mulaiPantauBarOwner() {
      pasangHookSwitchTabKa();
      sinkronBarKelolaAksesOwner();
      setTimeout(function () {
        pasangHookSwitchTabKa();
        sinkronBarKelolaAksesOwner();
      }, 600);
      if (document.body) {
        try {
          let kaObsTimer = null;
          const onKaMut = function () {
            if (document.hidden || sedangSinkronKa || Date.now() < abaikanMutasiSampai) return;
            clearTimeout(kaObsTimer);
            kaObsTimer = setTimeout(jadwalkanSinkronKa, 150);
          };
          new MutationObserver(function (muts) {
            if (document.hidden || sedangSinkronKa || Date.now() < abaikanMutasiSampai) return;
            var relevan = muts.some(function (m) {
              return m.target && (m.target === document.body || m.target.id === "hmr-mobile-bottom-bar" || m.target.id === "page-kelolaakses");
            });
            if (relevan) onKaMut();
          }).observe(document.body, {
            childList: true,
            subtree: false
          });
          var pgKa = document.getElementById("page-kelolaakses");
          if (pgKa) {
            new MutationObserver(onKaMut).observe(pgKa, {
              attributes: true,
              attributeFilter: ["class"]
            });
          }
        } catch (e) {}
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mulaiPantauBarOwner);
    } else {
      mulaiPantauBarOwner();
    }
  })();
  /* OWNER_KELOLA_AKSES_BOTTOM_BAR_END */


  /* PUSAT_NOTIFIKASI_SMART_START */
  (function () {
    if (__hmrInIframe) return;

    window.__HMR_NC_ACTIVE__ = true;

    var K_MASTER = "hmr_nc_master_notifs_v1";
    var K_MASTER_IDS = "hmr_nc_known_master_ids_v1";
    var K_MASTER_SIG = "hmr_nc_known_master_sig_v1";
    var K_PROD = "hmr_nc_prod_notifs_v1";
    var K_DISM_PROD = "hmr_nc_dismissed_prod_v1";
    var K_OTA = "hmr_nc_ota_notif_v1";
    var K_DISM_OTA = "hmr_nc_dismissed_ota_v1";
    var K_LOGIN_KODE = "hmr_nc_login_kode_v1";
    var K_RESET_LOGIN = "hmr_nc_reset_on_login_v1";
    var K_JUMP = "hmr_nc_jump_target_v1";
    var K_PEEK_OTA = "hmr_nc_peeked_ota_v1";
    var BC_NAME = "hmr_notif_center_bc_v1";

    var DATE_RX = /(?:senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu)\s*,|\b\d{1,2}\s+(?:jan|feb|mar|apr|mei|jun|jul|agu|ags|sep|okt|nov|des)[a-z]*\s+20\d{2}\b/i;
    var STATUS_RX = /^(?:ready\b.*|hari\s+ini|h\s*[-+]\s*\d+\b.*|besok|lusa|produksi\b.*|tagihan\b.*|cicilan\b.*|pelunasan\b.*)$/i;

    var prodItems = [];
    var masterItems = [];
    var otaItem = null;
    var dismissedProd = new Set();
    var dismissedOta = new Set();
    var K_CLICK_PROD = "hmr_nc_clicked_prod_v1", K_CLICK_OTA = "hmr_nc_clicked_ota_v1", K_CLICK_MASTER = "hmr_nc_clicked_master_v1";
    var clickedProd = new Set(), clickedOta = new Set(), clickedMaster = new Set();
    function bacaAksesObj() { try { var r = localStorage.getItem("sarimbit_akses_cache"); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
    function apakahOwnerAktif() {
      if (document.body && document.body.classList.contains("aks-is-owner")) return true;
      try { if (window.aksesAktif && String(window.aksesAktif.role || "").trim().toLowerCase() === "owner") return true; } catch (e) {}
      var o = bacaAksesObj();
      return Boolean(o && o.aktif !== false && String(o.role || "").trim().toLowerCase() === "owner");
    }
    function bolehLihatNotifBeta() {
      if (apakahOwnerAktif()) return true;
      var kode = bacaKodeAksesAktif(), st = window.__hmrBetaIzinState;
      if (st && st.allowed === true && (!st.kode || !kode || st.kode === kode)) return true;
      var o = bacaAksesObj();
      if (o && o.aktif !== false) {
        if (o.izin_beta === true || o.allow_beta === true || o.ota_beta === true || o.is_beta === true) return true;
        if (String(o.jalur_update || o.ota_channel || o.channel || "").trim().toLowerCase() === "beta") return true;
      }
      return false;
    }
    function skey(raw) { return (bacaKodeAksesAktif() || "LOCAL") + "::" + String(raw || ""); }
    function hapusPrefixUser(s, usr) {
      var p = (usr || bacaKodeAksesAktif() || "LOCAL") + "::";
      Array.from(s).forEach(function (k) { if (String(k).indexOf(p) === 0 || String(k).indexOf("::") === -1) s.delete(k); });
    }
    function loadSet(k) {
      var s = new Set();
      try {
        var d = JSON.parse(localStorage.getItem(k) || "null");
        (Array.isArray(d) ? d : (d && Array.isArray(d.keys) ? d.keys : [])).forEach(function (x) { if (x) s.add(String(x)); });
      } catch (e) {}
      return s;
    }
    function saveSet(k, s, lim) { try { localStorage.setItem(k, JSON.stringify(Array.from(s).slice(-(lim || 300)))); } catch (e) {} }
    function simpanClicked() { saveSet(K_CLICK_PROD, clickedProd, 400); saveSet(K_CLICK_OTA, clickedOta, 100); saveSet(K_CLICK_MASTER, clickedMaster, 300); }
    function getAktifOta() {
      if (!otaItem || !otaItem.otaKey) return null;
      if (otaItem.isBeta && !bolehLihatNotifBeta()) return null;
      var sk = skey(otaItem.otaKey);
      if (clickedOta.has(sk) || dismissedOta.has(sk) || otaItem.clearedBy === (bacaKodeAksesAktif() || "LOCAL")) return null;
      return otaItem;
    }
    function getAktifMaster() {
      var usr = bacaKodeAksesAktif() || "LOCAL";
      return masterItems.filter(function (x) {
        if (!x || clickedMaster.has(skey(x.clickKey || x.id))) return false;
        return !(Array.isArray(x.clearedUsers) && x.clearedUsers.indexOf(usr) !== -1);
      });
    }
    function tandaiNotifSudahDiklik(item, dariLuar) {
      if (!item) return;
      if (item.kind === "ota") {
        if (item.otaKey) clickedOta.add(skey(item.otaKey));
        otaItem = null; simpanClicked(); simpanOta();
      } else if (item.kind === "master") {
        clickedMaster.add(skey(item.clickKey || item.id));
        masterItems = masterItems.filter(function (x) { return x && x.id !== item.id; });
        simpanClicked(); simpanMaster();
      } else {
        var dk = item.dismissKey || kunciProd(item.tag, item.name, item.meta);
        clickedProd.add(skey(dk));
        prodItems = prodItems.filter(function (x) { return x && x.dismissKey !== dk && x.id !== item.id; });
        simpanClicked(); simpanProd();
      }
      if (!getAktifOta() && getAktifMaster().length === 0 && prodItems.length === 0) { isPinned = false; isHovering = false; tutupPanel(true); }
      renderDaftar(true);
      if (!dariLuar && bc) { try { bc.postMessage({ type: "HMR_NC_CLICKED", item: { id: item.id, kind: item.kind, otaKey: item.otaKey, clickKey: item.clickKey, dismissKey: item.dismissKey, tag: item.tag, name: item.name, meta: item.meta } }); } catch (e) {} }
    }
    function bersihkanSatuNotif(item) {
      if (!item) return;
      var usr = bacaKodeAksesAktif() || "LOCAL";
      if (item.kind === "master") {
        masterItems.forEach(function (x) {
          if (x && x.id === item.id) {
            if (!Array.isArray(x.clearedUsers)) x.clearedUsers = [];
            if (x.clearedUsers.indexOf(usr) === -1) x.clearedUsers.push(usr);
          }
        });
        simpanMaster();
      } else if (item.kind === "ota") {
        if (item.otaKey) dismissedOta.add(skey(item.otaKey));
        if (otaItem) otaItem.clearedBy = usr;
        simpanDismissed(); simpanOta();
      } else {
        var dk = item.dismissKey || kunciProd(item.tag, item.name, item.meta);
        dismissedProd.add(skey(dk));
        prodItems = prodItems.filter(function (x) { return x && x.dismissKey !== dk && x.id !== item.id; });
        simpanDismissed(); simpanProd();
      }
      peekIds.delete(item.id);
      if ((peekMode && peekIds.size === 0) || (!getAktifOta() && getAktifMaster().length === 0 && prodItems.length === 0)) {
        isPinned = false; isHovering = false; tutupPanel(true);
      }
      renderDaftar(true);
    }
    var knownIds = new Set();
    var knownSig = {};
    var baselineReady = false;
    var itemMap = new Map();
    var lastRenderSig = "";
    var hoverTimer = null;
    var peekTimer = null;
    var retryNavTimer = null;
    var batchAdd = [];
    var batchEdit = [];
    var batchTimer = null;
    var isHovering = false;
    var peekIds = new Set(), peekMode = false, seenProdKeys = new Set(), prodInitDone = false, cloudBusy = false;
    var SB_URL_FALLBACK = "https://dhrnbqitaxykmufucucv.supabase.co", SB_KEY_FALLBACK = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRocm5icWl0YXh5a211ZnVjdWN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxMDI0NzcsImV4cCI6MjA5MzY3ODQ3N30.d88hqsXgANLqvtgr3boAEEYTr5u-Pl0jYb452NCWr5U";
    var isPinned = false;
    var bc = null;

    try { if ("BroadcastChannel" in window) bc = new BroadcastChannel(BC_NAME); } catch (e) {}

    function esc(s) {
      return String(s || "").replace(/[&<>"']/g, function (c) {
        return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] || c;
      });
    }
    function norm(s) { return String(s || "").replace(/\.{2,}$/g, "").replace(/\s+/g, " ").trim().toUpperCase(); }
    function kunciProd(tag, name, meta) { return norm(tag) + "|" + norm(name) + "|" + norm(meta); }
    function kunciOta(d) { return (d && d.isBeta ? "beta" : "stable") + "|" + norm((d && (d.versi || d.judul)) || "update"); }
    function sigRowMaster(r) {
      function nStr(v) { return v === undefined || v === null ? "" : String(v).trim(); }
      function nNum(v) { var n = Number(v); return isNaN(n) ? nStr(v) : String(n); }
      return [nStr(r.pusat), nStr(r.sarimbit), nStr(r.barang), nStr(r.varian), nStr(r.size), nNum(r.harga), nNum(r.berat)].join("|");
    }
    function waktuSingkat(ts) {
      var d = Math.max(0, Math.floor((Date.now() - Number(ts || Date.now())) / 1000));
      if (d < 60) return "Baru saja";
      if (d < 3600) return Math.floor(d / 60) + " mnt lalu";
      if (d < 86400) return Math.floor(d / 3600) + " jam lalu";
      return new Date(ts).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
    }

    function bacaKodeAksesAktif() {
      try {
        var raw = localStorage.getItem("sarimbit_akses_cache");
        if (!raw) return "";
        var obj = JSON.parse(raw);
        if (obj && obj.aktif !== false && obj.kode_akses) return String(obj.kode_akses).trim().toUpperCase();
      } catch (e) {}
      return "";
    }

    function muatStorage() {
      dismissedProd = loadSet(K_DISM_PROD);
      dismissedOta = loadSet(K_DISM_OTA);
      clickedProd = loadSet(K_CLICK_PROD);
      clickedOta = loadSet(K_CLICK_OTA);
      clickedMaster = loadSet(K_CLICK_MASTER);
      try {
        var arrM = JSON.parse(localStorage.getItem(K_MASTER) || "[]"), batas = Date.now() - 48 * 3600 * 1000;
        masterItems = Array.isArray(arrM) ? arrM.filter(function (x) { return x && Number(x.ts || 0) > batas && !clickedMaster.has(skey(x.clickKey || x.id)); }).slice(0, 18) : [];
      } catch (e) { masterItems = []; }
      try {
        var o = JSON.parse(localStorage.getItem(K_OTA) || "null");
        otaItem = (o && o.otaKey && !clickedOta.has(skey(o.otaKey)) && (!o.isBeta || bolehLihatNotifBeta())) ? o : null;
      } catch (e) { otaItem = null; }
      try { var ids = JSON.parse(localStorage.getItem(K_MASTER_IDS) || "[]"); if (Array.isArray(ids) && ids.length) { knownIds = new Set(ids.map(String)); baselineReady = true; } } catch (e) {}
      try { var sigObj = JSON.parse(localStorage.getItem(K_MASTER_SIG) || "{}"); if (sigObj && typeof sigObj === "object") knownSig = sigObj; } catch (e) { knownSig = {}; }
      if (!document.getElementById("wadah-notif-produksi")) {
        try {
          var pc = JSON.parse(localStorage.getItem(K_PROD) || "[]");
          if (Array.isArray(pc)) prodItems = pc.filter(function (x) {
            if (!x) return false;
            x.dismissKey = x.dismissKey || kunciProd(x.tag, x.name, x.meta);
            var sk = skey(x.dismissKey);
            return !dismissedProd.has(sk) && !clickedProd.has(sk);
          });
        } catch (e) {}
      }
    }

    function simpanDismissed() { saveSet(K_DISM_PROD, dismissedProd, 300); saveSet(K_DISM_OTA, dismissedOta, 80); }
    function simpanMaster() {
      try { localStorage.setItem(K_MASTER, JSON.stringify(masterItems.slice(0, 18))); } catch (e) {}
    }
    function simpanOta() {
      try {
        if (otaItem) localStorage.setItem(K_OTA, JSON.stringify(otaItem));
        else localStorage.removeItem(K_OTA);
      } catch (e) {}
    }
    function simpanProd() {
      try {
        localStorage.setItem(K_PROD, JSON.stringify(prodItems.map(function (x) {
          return { id: x.id, dismissKey: x.dismissKey, kind: x.kind, tone: x.tone, tag: x.tag, name: x.name, meta: x.meta, query: x.query };
        })));
      } catch (e) {}
    }
    function simpanMasterBaseline() {
      try {
        var arr = Array.from(knownIds);
        if (arr.length > 4000) arr = arr.slice(arr.length - 4000);
        localStorage.setItem(K_MASTER_IDS, JSON.stringify(arr));
        var keys = Object.keys(knownSig);
        if (keys.length > 4000) {
          var trim = {};
          keys.slice(keys.length - 4000).forEach(function (k) { trim[k] = knownSig[k]; });
          knownSig = trim;
        }
        localStorage.setItem(K_MASTER_SIG, JSON.stringify(knownSig));
      } catch (e) {}
    }

    function resetNotifKarenaLoginUlang(dariLuar) {
      var usr = bacaKodeAksesAktif() || "LOCAL";
      hapusPrefixUser(dismissedProd, usr);
      hapusPrefixUser(dismissedOta, usr);
      simpanDismissed();
      masterItems.forEach(function (x) { if (x && Array.isArray(x.clearedUsers)) x.clearedUsers = x.clearedUsers.filter(function (u) { return u !== usr; }); });
      simpanMaster();
      if (otaItem) {
        if (otaItem.isBeta && !bolehLihatNotifBeta()) { otaItem = null; simpanOta(); }
        else if (otaItem.clearedBy === usr) { delete otaItem.clearedBy; simpanOta(); }
      }
      try { sessionStorage.removeItem(K_PEEK_OTA); } catch (e) {}
      bacaNotifProduksi();
      if (window.__hmrLastOtaNotif && (!window.__hmrLastOtaNotif.isBeta || bolehLihatNotifBeta())) terimaOtaUpdate(window.__hmrLastOtaNotif, true);
      if (typeof window.cekUpdateAplikasi === "function") setTimeout(function () { try { window.cekUpdateAplikasi(false); } catch (e) {} }, 450);
      renderDaftar(true);
      if (!dariLuar && bc) { try { bc.postMessage({ type: "HMR_NC_LOGIN_RESET" }); } catch (e) {} }
    }

    function cekStatusLoginUlang() {
      var kode = bacaKodeAksesAktif();
      if (!kode) {
        try { localStorage.setItem(K_RESET_LOGIN, "1"); } catch (e) {}
        return;
      }
      var lastKode = "";
      var perluReset = false;
      try {
        lastKode = localStorage.getItem(K_LOGIN_KODE) || "";
        perluReset = localStorage.getItem(K_RESET_LOGIN) === "1";
      } catch (e) {}

      if (perluReset || (lastKode && lastKode !== kode)) {
        try {
          localStorage.setItem(K_LOGIN_KODE, kode);
          localStorage.removeItem(K_RESET_LOGIN);
        } catch (e) {}
        resetNotifKarenaLoginUlang(false);
      } else if (!lastKode) {
        try { localStorage.setItem(K_LOGIN_KODE, kode); } catch (e) {}
      }
    }

    function ambilSelectSarimbit(scopeEl, preferredId) {
      if (preferredId) {
        var d = document.getElementById(preferredId);
        if (d && d.tagName === "SELECT") return d;
      }
      if (!scopeEl) return null;
      var sels = scopeEl.querySelectorAll("select");
      for (var i = 0; i < sels.length; i++) {
        var idn = (sels[i].id || "") + " " + (sels[i].name || "");
        var fo = sels[i].options && sels[i].options[0] ? String(sels[i].options[0].textContent || "") : "";
        if (/sarimbit|koleksi/i.test(idn) || /sarimbit/i.test(fo)) return sels[i];
      }
      return null;
    }

    function cariOpsiSelect(sel, namaRaw, izinkanPrefix) {
      if (!sel || !sel.options) return null;
      var target = norm(namaRaw);
      if (!target) return null;
      var opsi = Array.from(sel.options).filter(function (o) {
        var v = String(o.value || "").trim(), t = norm(o.textContent || "");
        return v !== "" && t !== "" && !/^(semua|pilih|sarimbit|--\s*sarimbit\s*--)$/i.test(t);
      });
      var ex = opsi.find(function (o) { return norm(o.textContent) === target || norm(o.value) === target; });
      if (ex) return { sel: sel, opt: ex };
      if (izinkanPrefix) {
        var pf = opsi.find(function (o) { return norm(o.textContent).indexOf(target) === 0; });
        if (pf) return { sel: sel, opt: pf };
      }
      return null;
    }

    function pulihkanNamaSarimbit(namaRaw) {
      var b = String(namaRaw || "").replace(/\s+/g, " ").trim();
      if (!b || b.indexOf("..") === -1) return b;
      var list = ["filter-sarimbit-slip", "filter-sarimbit-master", "filter-sarimbit-rekap"];
      for (var i = 0; i < list.length; i++) {
        var sel = document.getElementById(list[i]);
        if (!sel || sel.tagName !== "SELECT") continue;
        var c = cariOpsiSelect(sel, b, true);
        if (c) {
          var t = String(c.opt.textContent || "").trim();
          if (t && t.length >= norm(b).length) return t;
        }
      }
      return b.replace(/\.{2,}$/g, "").trim();
    }

    function cariInputCari(scopeEl, preferredId) {
      if (preferredId) {
        var d = document.getElementById(preferredId);
        if (d) return d;
      }
      if (!scopeEl) return null;
      var inps = scopeEl.querySelectorAll("input[type='text'], input[type='search'], input:not([type])");
      for (var i = 0; i < inps.length; i++) {
        if (inps[i].closest("#modal-quick-search-global, [id*='modal'], [id*='Modal']")) continue;
        var ph = String(inps[i].getAttribute("placeholder") || "") + " " + String(inps[i].id || "");
        if (/cari|search|sarimbit|barang/i.test(ph)) return inps[i];
      }
      return null;
    }

    function picuInput(inp, val) {
      if (!inp) return;
      inp.value = val;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new Event("change", { bubbles: true }));
      try { inp.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true, key: "Enter" })); } catch (e) { inp.dispatchEvent(new Event("keyup", { bubbles: true })); }
    }

    function scrollAtas(pageEl) {
      try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) {}
      var mainEl = (pageEl && pageEl.closest("main")) || document.querySelector("main");
      if (mainEl && typeof mainEl.scrollTo === "function") {
        try { mainEl.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { mainEl.scrollTop = 0; }
      }
    }

    function terapkanFilterSlip(query, rawTrunc) {
      var page = document.getElementById("page-slip");
      var inp = cariInputCari(page, "search-customer");
      var sel = ambilSelectSarimbit(page, "filter-sarimbit-slip");
      var btn = document.getElementById("filter-sarimbit-slip");
      var lbl = document.getElementById("label-sarimbit-slip");
      if (inp && inp.value) inp.value = "";

      var c = sel ? cariOpsiSelect(sel, query, rawTrunc) : null;
      if (!c && sel) {
        var resetAny = false;
        ["filter-toko-slip", "filter-tagihan-slip", "filter-jadwal-slip"].forEach(function (id) {
          var el = document.getElementById(id);
          if (el && el.value) { el.value = ""; el.dispatchEvent(new Event("change", { bubbles: true })); resetAny = true; }
        });
        if (resetAny) {
          try { if (typeof window.sinkronisasiUIFilterSlip === "function") window.sinkronisasiUIFilterSlip(); } catch (e) {}
          try { if (typeof window.renderSlip === "function") window.renderSlip(); } catch (e) {}
          c = cariOpsiSelect(sel, query, rawTrunc);
        }
      }

      var val = c ? c.opt.value : "";
      var txt = c ? String(c.opt.textContent || c.opt.value).trim() : "";
      if (!val && btn && btn.tagName !== "SELECT") {
        var lc = document.getElementById("list-custom-sarimbit");
        if (lc) {
          var tn = norm(query);
          var hit = Array.from(lc.children).find(function (d) { return norm(d.textContent) === tn; }) ||
            (rawTrunc ? Array.from(lc.children).find(function (d) { return norm(d.textContent).indexOf(tn) === 0; }) : null);
          if (hit) { val = String(hit.textContent || "").trim(); txt = val; }
        }
      }

      if (val) {
        if (sel) sel.value = val;
        else if (btn) btn.value = val;
        if (lbl) lbl.textContent = txt || val;
        if (typeof window.pilihCustomSarimbit === "function") { try { window.pilihCustomSarimbit(val); } catch (e) {} }
        if (sel) { sel.dispatchEvent(new Event("change", { bubbles: true })); sel.dispatchEvent(new Event("input", { bubbles: true })); }
        try { if (typeof window.sinkronisasiUIFilterSlip === "function") window.sinkronisasiUIFilterSlip(); } catch (e) {}
        try { if (typeof window.renderSlip === "function") window.renderSlip(); } catch (e) {}
        return txt || val;
      }

      if (sel && sel.value) { sel.value = ""; sel.dispatchEvent(new Event("change", { bubbles: true })); }
      else if (btn && btn.value) btn.value = "";
      if (lbl) lbl.textContent = "Sarimbit";
      if (typeof window.pilihCustomSarimbit === "function") { try { window.pilihCustomSarimbit(""); } catch (e) {} }
      if (inp && query) picuInput(inp, query);
      try { if (typeof window.sinkronisasiUIFilterSlip === "function") window.sinkronisasiUIFilterSlip(); } catch (e) {}
      try { if (typeof window.renderSlip === "function") window.renderSlip(); } catch (e) {}
      return query;
    }

    function terapkanFilterMaster(query, rawTrunc) {
      var page = document.getElementById("page-master");
      var inp = cariInputCari(page, "search-master");
      var sel = ambilSelectSarimbit(page, "filter-sarimbit-master");
      var c = sel ? cariOpsiSelect(sel, query, rawTrunc) : null;
      if (c) {
        if (inp && inp.value) inp.value = "";
        sel.value = c.opt.value;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        sel.dispatchEvent(new Event("input", { bubbles: true }));
        try { if (typeof window.renderMaster === "function") window.renderMaster(); } catch (e) {}
        return String(c.opt.textContent || c.opt.value).trim();
      }
      if (sel && sel.value) { sel.value = ""; sel.dispatchEvent(new Event("change", { bubbles: true })); }
      if (inp && query) picuInput(inp, query);
      try { if (typeof window.renderMaster === "function") window.renderMaster(); } catch (e) {}
      return query;
    }

    function terapkanFilterRetry(tab, query, rawTrunc, n) {
      if (retryNavTimer) { clearTimeout(retryNavTimer); retryNavTimer = null; }
      var page = document.getElementById("page-" + tab);
      var sel = tab === "master" ? ambilSelectSarimbit(page, "filter-sarimbit-master") : ambilSelectSarimbit(page, "filter-sarimbit-slip");
      if (sel && sel.options && sel.options.length <= 1 && n < 8) {
        if (tab === "slip" && typeof window.renderSlip === "function") { try { window.renderSlip(); } catch (e) {} }
        else if (tab === "master" && typeof window.renderMaster === "function") { try { window.renderMaster(); } catch (e) {} }
        retryNavTimer = setTimeout(function () { terapkanFilterRetry(tab, query, rawTrunc, n + 1); }, 240);
        return;
      }
      var lbl = tab === "master" ? terapkanFilterMaster(query, rawTrunc) : terapkanFilterSlip(query, rawTrunc);
      scrollAtas(page);
      if (typeof window.showToast === "function" && lbl) {
        window.showToast((tab === "master" ? "📦 Master Barang: " : "🔍 Rincian Customer: ") + lbl, "success");
      }
    }

    function navigasiDariNotif(item, lewatiTandai) {
      if (!item) return;
      isPinned = false;
      tutupPanel(true);
      if (!lewatiTandai) tandaiNotifSudahDiklik(item, false);

      if (item.kind === "ota") {
        if (typeof window.__hmrBukaPopupUpdateOta === "function" && document.getElementById("modal-ota-update-sarimbit")) {
          window.__hmrBukaPopupUpdateOta();
        } else if (typeof window.cekUpdateAplikasi === "function") {
          window.cekUpdateAplikasi(true);
        }
        return;
      }

      var tab = item.kind === "master" ? "master" : "slip";
      var rawQ = String(item.query || item.name || "").trim();
      var rawTrunc = rawQ.indexOf("..") !== -1;
      var query = rawQ.replace(/\.{2,}$/g, "").trim();

      var isIdx = Boolean(document.getElementById("page-order") || /\/$|index\.html$/i.test(location.pathname));
      if (!isIdx) {
        try {
          sessionStorage.setItem(K_JUMP, JSON.stringify({ tab: tab, query: rawQ, kind: item.kind, ts: Date.now() }));
          sessionStorage.setItem("hmr_bb_jump_tab", tab);
          var rm = sessionStorage.getItem("sarimbit_memori_tampilan");
          if (rm) {
            var mem = JSON.parse(rm);
            if (mem && typeof mem === "object") { mem.activeTab = tab; sessionStorage.setItem("sarimbit_memori_tampilan", JSON.stringify(mem)); }
          }
        } catch (e) {}
        window.location.href = "index.html";
        return;
      }

      try { if (typeof window.tutupSubpageHmr === "function") window.tutupSubpageHmr(); } catch (e) {}
      var aside = document.getElementById("main-sidebar");
      var ov = document.getElementById("sidebar-overlay");
      if (aside && window.innerWidth < 768 && !aside.classList.contains("-translate-x-full")) {
        aside.classList.add("-translate-x-full");
        if (ov) ov.classList.add("hidden");
      }
      if (typeof window.switchTab === "function") window.switchTab(tab, { paksaRender: true });
      if (retryNavTimer) { clearTimeout(retryNavTimer); retryNavTimer = null; }
      retryNavTimer = setTimeout(function () { terapkanFilterRetry(tab, query, rawTrunc, 0); }, 120);
    }

    function prosesJumpTertunda() {
      if (!document.getElementById("page-order") && !/\/$|index\.html$/i.test(location.pathname)) return;
      try {
        var raw = sessionStorage.getItem(K_JUMP);
        if (!raw) return;
        sessionStorage.removeItem(K_JUMP);
        var d = JSON.parse(raw);
        if (!d || Date.now() - Number(d.ts || 0) > 20000) return;
        window.__hmrPendingJumpTab = d.tab;
        window.__hmrPendingJumpUntil = Date.now() + 4000;
        setTimeout(function () { navigasiDariNotif({ kind: d.kind, query: d.query, name: d.query }, true); }, 320);
      } catch (e) {}
    }

    function bersihkanSemua(dariLuar) {
      var usr = bacaKodeAksesAktif() || "LOCAL";
      prodItems.forEach(function (it) { dismissedProd.add(skey(it.dismissKey || kunciProd(it.tag, it.name, it.meta))); });
      var oA = getAktifOta();
      if (oA && oA.otaKey) { dismissedOta.add(skey(oA.otaKey)); oA.clearedBy = usr; }
      masterItems.forEach(function (x) {
        if (!x) return;
        if (!Array.isArray(x.clearedUsers)) x.clearedUsers = [];
        if (x.clearedUsers.indexOf(usr) === -1) x.clearedUsers.push(usr);
      });
      prodItems = [];
      simpanDismissed(); simpanMaster(); simpanProd(); simpanOta();
      isPinned = false; isHovering = false; tutupPanel(true); renderDaftar(true);
      if (!dariLuar && bc) { try { bc.postMessage({ type: "HMR_NC_CLEARED" }); } catch (e) {} }
    }

    function pastikanUI() {
      var wrap = document.getElementById("hmr-notif-center");
      if (wrap) return wrap;
      if (!document.body) return null;

      wrap = document.createElement("div");
      wrap.id = "hmr-notif-center";
      wrap.innerHTML =
        '<button type="button" id="hmr-notif-trigger" aria-label="Pusat Notifikasi">' +
          '<i class="fa-solid fa-bell hmr-nc-bell"></i>' +
          '<span id="hmr-notif-badge">0</span>' +
          '<span class="hmr-nc-pulse" aria-hidden="true"></span>' +
        '</button>' +
        '<div id="hmr-notif-panel" role="region" aria-label="Daftar Notifikasi">' +
          '<div class="hmr-nc-head">' +
            '<div class="hmr-nc-head-title">' +
              '<i class="fa-solid fa-bell text-blue-500"></i>' +
              '<span>Pusat Notifikasi</span>' +
              '<span id="hmr-notif-head-count" class="hmr-nc-head-count">0</span>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:6px;">' +
    '<button type="button" id="hmr-nc-tarik-btn" class="hmr-nc-clear-btn" style="color:#047857;border-color:rgba(16,185,129,0.35);background:rgba(236,253,245,0.9);" title="Cek & tarik data terbaru"><i class="fa-solid fa-rotate" style="margin-right:4px;font-size:10px;"></i>Tarik</button>' +
    '<button type="button" id="hmr-nc-clear-master" class="hmr-nc-clear-btn">Bersihkan</button>' +
  '</div>' +
          '</div>' +
          '<div class="hmr-nc-peek-bar" aria-hidden="true"></div>' +
          '<div id="hmr-notif-list"></div>' +
        '</div>';
      document.body.appendChild(wrap);

      var trigger = document.getElementById("hmr-notif-trigger");
      var clearBtn = document.getElementById("hmr-nc-clear-master");
      var tarikHeadBtn = document.getElementById("hmr-nc-tarik-btn");
      if (tarikHeadBtn) {
        tarikHeadBtn.addEventListener("click", function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          if (typeof tutupPanel === "function") tutupPanel();
          if (typeof window.jalankanTarikDataBerprogres === "function") window.jalankanTarikDataBerprogres({ mode: "delta", sumber: "notif-header" });
        });
      }
      var listEl = document.getElementById("hmr-notif-list");

      listEl.addEventListener("click", function (ev) {
        var row = ev.target && ev.target.closest(".hmr-nc-item");
        if (!row) return;
        var item = itemMap.get(row.getAttribute("data-nc-id") || "");
        if (!item) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.target.closest(".hmr-nc-close")) bersihkanSatuNotif(item);
        else if ((item.kind === "sync-pending" || item.kind === "sync") && typeof window.jalankanTarikDataBerprogres === "function") {
          if (typeof tutupPanel === "function") tutupPanel();
          if (item.kind === "sync-pending") {
            masterItems = masterItems.filter(function (x) { return !(x && x.kind === "sync-pending"); });
            simpanMaster(); renderDaftar(true);
          }
          window.jalankanTarikDataBerprogres({ mode: "delta", sumber: "notif-card" });
        }
        else navigasiDariNotif(item, false);
      });

      var canHover = Boolean(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
      trigger.addEventListener("mouseenter", function () {
        if (!canHover || !wrap.classList.contains("has-alert")) return;
        isHovering = true;
        if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
        if (peekTimer) { clearTimeout(peekTimer); peekTimer = null; }
        bukaPanel(false);
      });
      wrap.addEventListener("mouseenter", function () {
        if (!canHover || !wrap.classList.contains("has-alert")) return;
        isHovering = true;
        if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
        if (peekTimer) { clearTimeout(peekTimer); peekTimer = null; }
        if (!peekMode) bukaPanel(false);
      });
      wrap.addEventListener("mouseleave", function () {
        if (!canHover) return;
        isHovering = false;
        if (isPinned) return;
        if (hoverTimer) clearTimeout(hoverTimer);
        hoverTimer = setTimeout(function () { if (!isHovering && !isPinned) tutupPanel(false); }, 240);
      });
      trigger.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (!wrap.classList.contains("has-alert")) return;
        if (wrap.classList.contains("is-open") && !peekMode && !wrap.classList.contains("is-peeking")) {
          isPinned = false; tutupPanel(true);
        } else {
          isPinned = true;
          if (peekTimer) { clearTimeout(peekTimer); peekTimer = null; }
          bukaPanel(false);
        }
      });
      clearBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        bersihkanSemua(false);
      });
      document.addEventListener("click", function (ev) {
        if (!wrap.contains(ev.target)) { isPinned = false; tutupPanel(true); }
      });

      sesuaikanPosisi();
      return wrap;
    }

    function sesuaikanPosisi() {
      var wrap = document.getElementById("hmr-notif-center");
      if (!wrap) return;
      var banner = document.getElementById("connection-banner");
      if (!wrap.classList.contains("has-alert")) {
        if (banner) banner.style.removeProperty("left");
        return;
      }

      if (window.innerWidth >= 768) {
        var pnlDesk = document.getElementById("hmr-notif-panel");
        if (pnlDesk) pnlDesk.style.removeProperty("top");
        var logo = document.getElementById("logo-utama");
        var leftT = 168, topT = 10;
        if (logo && logo.offsetParent !== null) {
          var lr = logo.getBoundingClientRect();
          if (lr.width > 20 && lr.right > 40) {
            leftT = Math.round(lr.right + 10);
            topT = Math.max(8, Math.round(lr.top + (lr.height - 34) / 2));
          }
        }
        wrap.style.left = leftT + "px";
        wrap.style.top = topT + "px";
        if (banner) banner.style.removeProperty("left");
      } else {
        var vw = window.innerWidth || 360, leftHp = 12, topHp = 8, maxR = 0, minL = vw - 80;
        var triggerEl = document.getElementById("hmr-notif-trigger") || wrap;
        var triggerRect = triggerEl.getBoundingClientRect();
        var th = (triggerRect && triggerRect.height > 18) ? triggerRect.height : 30;
        var tw = (triggerRect && triggerRect.width > 20) ? triggerRect.width : 52;
        var qsBtn = document.getElementById("hmr-quick-search-btn");
        if (qsBtn) {
          var qsCs = getComputedStyle(qsBtn);
          var qsR = qsBtn.getBoundingClientRect();
          if (qsCs.display !== "none" && qsCs.visibility !== "hidden" && qsR.height > 12 && qsR.top >= 0 && qsR.top <= 64) {
            topHp = Math.max(8, Math.round(qsR.top + (qsR.height - th) / 2));
            if (qsR.left > vw * 0.25) minL = Math.min(minL, qsR.left);
          }
        }
        if (banner) {
          banner.style.removeProperty("left");
          var bRect = banner.getBoundingClientRect();
          if (topHp === 8 && (!qsBtn || getComputedStyle(qsBtn).display === "none") && bRect.height > 8 && bRect.top >= 4 && bRect.top <= 64) {
            topHp = Math.max(8, Math.round(bRect.top + (bRect.height - th) / 2));
          }
        }
        var btns = document.querySelectorAll("button, a, [role='button'], [onclick]");
        for (var i = 0; i < btns.length; i++) {
          var bt = btns[i];
          if (bt.closest("#hmr-notif-center, #main-sidebar, #hmr-mobile-bottom-bar, #connection-banner, #wadah-notif-produksi, #hmr-quick-search-btn, #btn-header-menu, #fab-menu-android")) continue;
          var cs = getComputedStyle(bt);
          if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity || "1") < 0.1) continue;
          var r = bt.getBoundingClientRect();
          if (r.width < 22 || r.height < 20 || r.bottom <= topHp || r.top >= topHp + th + 6) continue;
          if (r.left >= 0 && r.left <= 72 && r.right <= vw * 0.42) {
            if (r.right > maxR) {
              maxR = r.right;
              topHp = Math.max(8, Math.round(r.top + (r.height - th) / 2));
            }
          } else if (r.left > vw * 0.30 && r.right < vw * 0.76) {
            if (r.left < minL) minL = r.left;
          }
        }
        if (maxR > 0) leftHp = Math.max(12, Math.round(maxR + 6));
        var lim = Math.round(minL - tw - 6);
        if (lim >= 12 && leftHp > lim) leftHp = lim;
        leftHp = Math.max(12, Math.min(leftHp, Math.max(12, vw - tw - 12)));
        wrap.style.left = leftHp + "px";
        wrap.style.top = topHp + "px";
        var pnlMob = document.getElementById("hmr-notif-panel");
        if (pnlMob) pnlMob.style.top = (topHp + Math.round(th) + 8) + "px";
      }
    }

    function bukaPanel(isPeek) {
      var wrap = pastikanUI();
      if (!wrap || !wrap.classList.contains("has-alert")) return;
      if (isPeek) {
        peekMode = true;
        wrap.classList.add("is-open", "is-peek-only");
        wrap.classList.remove("is-peeking");
        void wrap.offsetWidth;
        wrap.classList.add("is-peeking");
      } else {
        peekMode = false;
        peekIds.clear();
        wrap.classList.remove("is-peek-only", "is-peeking");
        wrap.classList.add("is-open");
      }
      renderDaftar(true);
    }

    function tutupPanel(paksa) {
      var wrap = document.getElementById("hmr-notif-center");
      if (!wrap || (!paksa && isHovering)) return;
      peekMode = false;
      peekIds.clear();
      wrap.classList.remove("is-open", "is-peeking", "is-peek-only");
      if (peekTimer) { clearTimeout(peekTimer); peekTimer = null; }
    }

    function autoPeek(idsOrMs, durasiMs) {
      var ids = Array.isArray(idsOrMs) ? idsOrMs : null;
      var ms = Array.isArray(idsOrMs) ? (durasiMs || 5500) : (idsOrMs || 5500);
      var wrap = pastikanUI();
      if (!wrap || !wrap.classList.contains("has-alert")) return;
      if (isPinned || (isHovering && !peekMode)) { renderDaftar(true); return; }
      if (!peekMode) peekIds.clear();
      if (ids && ids.length) ids.forEach(function (id) { if (id) peekIds.add(id); });
      if (peekIds.size === 0) return;
      if (peekTimer) clearTimeout(peekTimer);
      bukaPanel(true);
      peekTimer = setTimeout(function () {
        peekTimer = null;
        if (!isHovering && !isPinned) tutupPanel(true);
        else wrap.classList.remove("is-peeking");
      }, ms);
    }

    function toneStatus(lbl) {
      var u = String(lbl || "").toUpperCase();
      if (/READY\s+HARI\s+INI/.test(u)) return { tone: "ready", tag: "READY HARI INI", hariIni: true };
      if (/READY\s+H\s*[-]\s*\d+/.test(u)) return { tone: "hminus", tag: u.replace(/\s+/g, " "), hariIni: false };
      if (/BESOK/.test(u)) return { tone: "besok", tag: "BESOK", hariIni: false };
      if (/HARI\s+INI/.test(u)) return { tone: "urgent", tag: "HARI INI", hariIni: true };
      return { tone: "hminus", tag: u.slice(0, 14) || "JADWAL", hariIni: false };
    }

    function bacaNotifProduksi() {
      var wadah = document.getElementById("wadah-notif-produksi");
      if (!wadah) return;
      var cards = Array.from(wadah.children);
      if (cards.length === 1 && cards[0].children.length > 1) cards = Array.from(cards[0].children);

      var hasil = [], baruIds = [];
      cards.forEach(function (card, idx) {
        if (!card || card.nodeType !== 1 || card.classList.contains("hidden") || card.style.display === "none") return;
        var statusTxt = "", nameTxt = "", dateTxt = "";
        card.querySelectorAll("div, span, p, strong, b, small").forEach(function (el) {
          if (el.children.length > 0 || el.closest("button")) return;
          var t = String(el.textContent || "").replace(/\s+/g, " ").trim();
          if (!t || /^[×x✕✖]$/i.test(t)) return;
          if (!dateTxt && DATE_RX.test(t)) dateTxt = t;
          else if (!statusTxt && STATUS_RX.test(t)) statusTxt = t;
          else if (!nameTxt && /[a-z]/i.test(t) && t.length >= 2) nameTxt = t;
        });
        if (!nameTxt) return;
        nameTxt = pulihkanNamaSarimbit(nameTxt);
        var st = toneStatus(statusTxt || "JADWAL");
        var metaVal = st.hariIni ? "" : dateTxt;
        var dk = kunciProd(st.tag, nameTxt, metaVal);
        var skP = skey(dk);
        if (dismissedProd.has(skP) || clickedProd.has(skP)) return;
        var itemId = "prod-" + idx + "-" + norm(nameTxt);
        if (prodInitDone && !seenProdKeys.has(dk)) baruIds.push(itemId);
        seenProdKeys.add(dk);
        hasil.push({ id: itemId, dismissKey: dk, kind: "prod", tone: st.tone, tag: st.tag, name: nameTxt, meta: metaVal, query: nameTxt });
      });

      if (hasil.length > 0) prodInitDone = true;
      prodItems = hasil;
      simpanProd();
      renderDaftar(baruIds.length > 0);
      if (baruIds.length > 0) autoPeek(baruIds, 5500);
    }

    function terimaOtaUpdate(detail, dariLuar) {
      if (!detail || typeof detail !== "object") return;
      var isBeta = Boolean(detail.isBeta);
      if (isBeta && !bolehLihatNotifBeta()) {
        if (otaItem && otaItem.isBeta) { otaItem = null; simpanOta(); renderDaftar(true); }
        return;
      }
      var oKey = kunciOta(detail), sk = skey(oKey);
      if (clickedOta.has(sk) || dismissedOta.has(sk)) return;
      var sudahAktifSama = Boolean(otaItem && otaItem.otaKey === oKey && !otaItem.clearedBy);
      var judul = String(detail.versi || detail.judul || (isBeta ? "Versi Uji Coba Baru" : "Pembaruan Resmi Tersedia")).trim();
      var now = Date.now();
      otaItem = { id: "ota-" + oKey, otaKey: oKey, isBeta: isBeta, kind: "ota", tone: isBeta ? "ota-beta" : "ota-stable", tag: isBeta ? "UPDATE UJI COBA" : "UPDATE RESMI", name: judul, meta: "Klik untuk membuka pembaruan aplikasi", ts: now, freshUntil: now + 9000 };
      simpanOta();
      renderDaftar(true);
      var sudahPeek = false;
      try { sudahPeek = sessionStorage.getItem(K_PEEK_OTA) === oKey; } catch (e) {}
      if (!sudahAktifSama && !sudahPeek) {
        try { sessionStorage.setItem(K_PEEK_OTA, oKey); } catch (e) {}
        autoPeek([otaItem.id], 5500);
      }
      if (!dariLuar && bc) { try { bc.postMessage({ type: "HMR_NC_OTA", detail: detail }); } catch (e) {} }
    }

    function tambahMasterNotif(rows, tipe, dariLuar) {
      if (!Array.isArray(rows) || !rows.length) return;
      var isEdit = tipe === "edit", grup = new Map();
      rows.forEach(function (r) {
        if (!r || typeof r !== "object") return;
        var srm = String(r.sarimbit || r.pusat || r.barang || (isEdit ? "Perubahan Master" : "Master Baru")).trim();
        var brg = String(r.barang || "").trim();
        var k = norm(srm);
        if (!grup.has(k)) grup.set(k, { srm: srm, brgSet: new Set(), count: 0 });
        var g = grup.get(k);
        if (brg) g.brgSet.add(brg);
        g.count++;
      });
      var now = Date.now(), newIds = [];
      grup.forEach(function (g) {
        var bList = Array.from(g.brgSet), label = g.srm;
        if (bList.length === 1 && norm(bList[0]) !== norm(g.srm)) label = g.srm + " — " + bList[0];
        var meta = isEdit
          ? (g.count > 1 ? (g.count + " data Master Barang diubah") : "Perubahan pada data Master Barang")
          : (g.count > 1 ? ("+" + g.count + " item baru di Master Barang") : "Data baru ditambahkan ke Master Barang");
        var tagLbl = isEdit ? "MASTER DIUBAH" : "MASTER BARU";
        masterItems = masterItems.filter(function (x) {
          return !(x && x.kind === "master" && x.tag === tagLbl && norm(x.query) === norm(g.srm));
        });
        var idUnik = "master-" + (isEdit ? "e-" : "n-") + now + "-" + Math.random().toString(36).slice(2, 6);
        masterItems.unshift({ id: idUnik, clickKey: idUnik, kind: "master", tone: isEdit ? "master-edit" : "master", tag: tagLbl, name: label, meta: meta, query: g.srm, ts: now, freshUntil: now + 9000, clearedUsers: [] });
        newIds.push(idUnik);
      });
      if (!newIds.length) return;
      masterItems = masterItems.slice(0, 18);
      simpanMaster();
      renderDaftar(true);
      autoPeek(newIds, 5500);
      if (!dariLuar && bc) { try { bc.postMessage({ type: isEdit ? "HMR_NC_MASTER_EDITED" : "HMR_NC_MASTER_ADDED", rows: rows }); } catch (e) {} }
    }

    function jadwalkanFlushMaster() {
      if (batchTimer) clearTimeout(batchTimer);
      batchTimer = setTimeout(function () {
        batchTimer = null;
        var a = batchAdd.slice(), e = batchEdit.slice();
        batchAdd = []; batchEdit = [];
        if (e.length) tambahMasterNotif(e, "edit", false);
        if (a.length) tambahMasterNotif(a, "add", false);
      }, 900);
    }

    function antreMaster(row, tipe) {
      if (!row || typeof row !== "object") return;
      if (row.id !== undefined && row.id !== null) {
        var sid = String(row.id);
        var sig = sigRowMaster(row);
        if (tipe === "add") {
          if (knownIds.has(sid)) return;
          knownIds.add(sid);
          knownSig[sid] = sig;
          simpanMasterBaseline();
        } else {
          if (knownSig[sid] === sig) return;
          knownIds.add(sid);
          knownSig[sid] = sig;
          simpanMasterBaseline();
        }
      }
      if (tipe === "edit") batchEdit.push(row);
      else batchAdd.push(row);
      jadwalkanFlushMaster();
    }

    function periksaMasterLokal(list) {
      if (!Array.isArray(list) || !list.length) return;
      // Pengaman Optimasi Tahap 1: tolak full-scan array besar (>500 baris); hanya diff delta kecil (mis. cloud realtime <=30 baris)
      if (list.length > 500) return;
      if (!baselineReady) {
        list.forEach(function (r) {
          if (r && r.id !== undefined && r.id !== null) {
            var sid = String(r.id);
            knownIds.add(sid);
            knownSig[sid] = sigRowMaster(r);
          }
        });
        baselineReady = true;
        simpanMasterBaseline();
        return;
      }

      var baru = [], ubah = [];
      var hasSigBaseline = Object.keys(knownSig).length > 0;
      list.forEach(function (r) {
        if (!r || r.id === undefined || r.id === null) return;
        var sid = String(r.id);
        var sig = sigRowMaster(r);
        if (!knownIds.has(sid)) {
          knownIds.add(sid);
          knownSig[sid] = sig;
          baru.push(r);
        } else if (hasSigBaseline && knownSig[sid] && knownSig[sid] !== sig) {
          knownSig[sid] = sig;
          ubah.push(r);
        } else if (!knownSig[sid]) {
          knownSig[sid] = sig;
        }
      });

      if (baru.length || ubah.length) {
        simpanMasterBaseline();
        if (ubah.length && ubah.length <= 80) tambahMasterNotif(ubah, "edit", false);
        if (baru.length && baru.length <= 80) tambahMasterNotif(baru, "add", false);
      }
    }

    function renderDaftar(paksa) {
      var wrap = pastikanUI();
      if (!wrap) return;
      var listEl = document.getElementById("hmr-notif-list");
      var badgeEl = document.getElementById("hmr-notif-badge");
      var headEl = document.getElementById("hmr-notif-head-count");
      if (!listEl) return;

      var now = Date.now(), semua = [];
      var oAktif = getAktifOta();
      if (oAktif) semua.push(oAktif);
      var masterAktifTerverifikasi = getAktifMaster().filter(function (it) {
        if (!it || it.kind !== "master") return true;
        if (typeof masterData === "undefined" || !Array.isArray(masterData) || masterData.length === 0) return true;
        var qNorm = norm(it.query);
        if (!qNorm) return true;
        return masterData.some(function (m) {
          return m && (norm(m.sarimbit) === qNorm || norm(m.pusat) === qNorm || norm(m.barang) === qNorm);
        });
      });
      semua = semua.concat(masterAktifTerverifikasi, prodItems);
      var total = semua.length;

      var sig = (peekMode ? "P:" + Array.from(peekIds).join(",") + "|" : "F|") + semua.map(function (x) {
        return x.id + "|" + x.tag + "|" + x.name + "|" + (x.meta || "") + "|" + (x.freshUntil && now < x.freshUntil ? "1" : "0");
      }).join(";;");

      itemMap.clear();
      semua.forEach(function (it) { itemMap.set(it.id, it); });

      var prevAlert = wrap.classList.contains("has-alert");
      wrap.classList.toggle("has-alert", total > 0);
      if (badgeEl) badgeEl.textContent = total > 99 ? "99+" : String(total);
      if (headEl) headEl.textContent = String(total);

      if (total === 0) {
        peekMode = false; peekIds.clear();
        wrap.classList.remove("is-open", "is-peeking", "is-peek-only");
        listEl.innerHTML = "";
        lastRenderSig = "";
        if (prevAlert) sesuaikanPosisi();
        return;
      }
      if (!prevAlert) sesuaikanPosisi();
      if (!paksa && sig === lastRenderSig && listEl.children.length > 0) return;
      lastRenderSig = sig;

      var frag = document.createDocumentFragment();
      semua.forEach(function (it) {
        var row = document.createElement("div");
        var isPeekTarget = peekMode && peekIds.has(it.id);
        row.className = "hmr-nc-item" + (it.freshUntil && now < it.freshUntil ? " is-fresh" : "") + (isPeekTarget ? " is-peek-item" : "");
        row.setAttribute("role", "button");
        row.setAttribute("tabindex", "0");
        row.setAttribute("data-nc-id", it.id);
        var meta = it.kind === "master" ? (it.meta + " • " + waktuSingkat(it.ts)) : (it.meta || "");
        row.innerHTML =
          '<span class="hmr-nc-dot tone-' + esc(it.tone) + '"></span>' +
          '<div class="hmr-nc-body">' +
            '<div class="hmr-nc-row-top">' +
              '<span class="hmr-nc-tag tone-' + esc(it.tone) + '">' + esc(it.tag) + '</span>' +
              '<span class="hmr-nc-name">' + esc(it.name) + '</span>' +
            '</div>' +
            (meta ? '<div class="hmr-nc-meta">' + esc(meta) + '</div>' : '') +
          '</div>' +
          '<button type="button" class="hmr-nc-close" title="Tutup notifikasi" aria-label="Tutup">&times;</button>';
        frag.appendChild(row);
      });
      listEl.innerHTML = "";
      listEl.appendChild(frag);
    }

    function cariRowMasterById(idVal) {
      if (!idVal) return null;
      try {
        if (typeof masterData !== "undefined" && Array.isArray(masterData)) {
          return masterData.find(function (m) { return m && String(m.id) === String(idVal); }) || null;
        }
      } catch (e) {}
      return null;
    }

    window.hmrUjiNotifMasterBaru = function (srm, brg) { tambahMasterNotif([{ sarimbit: srm || "KOLEKSI BARU", barang: brg || "Gamis Dewasa" }], "add", true); };
    window.hmrUjiNotifMasterUbah = function (srm, brg) { tambahMasterNotif([{ sarimbit: srm || "KOLEKSI LAMA", barang: brg || "Harga Diperbarui" }], "edit", true); };
    window.hmrUjiNotifUpdateOta = function (isBeta) {
      terimaOtaUpdate({ isBeta: Boolean(isBeta), versi: isBeta ? "Beta Uji Coba Terbaru" : "Versi Resmi Terbaru", judul: "Pembaruan Tersedia" }, true);
    };

    function mulai() {
      muatStorage();
      cekStatusLoginUlang();
      pastikanUI();
      bacaNotifProduksi();
      if (window.__hmrLastOtaNotif) terimaOtaUpdate(window.__hmrLastOtaNotif, true);
      renderDaftar(true);
      prosesJumpTertunda();

      var wadah = document.getElementById("wadah-notif-produksi");
      if (wadah) {
        try { new MutationObserver(bacaNotifProduksi).observe(wadah, { childList: true, subtree: true, characterData: true }); } catch (e) {}
      }

      window.addEventListener("hmr-ota-update-tersedia", function (ev) { if (ev && ev.detail) terimaOtaUpdate(ev.detail, false); });
      window.addEventListener("hmr-ota-beta-revoked", function () { if (otaItem && otaItem.isBeta && !apakahOwnerAktif()) { otaItem = null; simpanOta(); renderDaftar(true); } });
            function terimaSyncDataBaru(detail) {
        if (!detail || typeof detail !== "object") return;
        var now = Date.now();
        var syncId = "sync-data-" + now;
        masterItems = masterItems.filter(function (x) { return !(x && String(x.id || "").indexOf("sync-data-") === 0); });
        var item = {
          id: syncId,
          clickKey: syncId,
          kind: "sync",
          tone: "ota-stable",
          tag: "DATA TERBARU",
          name: String(detail.judul || "Data Terbaru Tersinkron"),
          meta: String(detail.ringkasan || "Data aplikasi telah diperbarui di latar belakang"),
          ts: now,
          freshUntil: now + 7000,
          clearedUsers: []
        };
        masterItems.unshift(item);
        if (masterItems.length > 25) masterItems = masterItems.slice(0, 25);
        simpanMaster();
        renderDaftar(true);
        autoPeek([item.id], 4500);
      }
      if (window.__hmrLastDataSyncNotif) terimaSyncDataBaru(window.__hmrLastDataSyncNotif);
      window.addEventListener("hmr-data-sync-baru", function (ev) { if (ev && ev.detail) terimaSyncDataBaru(ev.detail); });
      /* HMR_LIGHT_CLOUD_PROBE_V1 */
      var __probeBusy = false, __lastProbeAt = 0;
      function tampilkanNotifDataBaruTersedia(bagian) {
        var now = Date.now(), ringkas = bagian.join(" & ") + " ada pembaruan di server • Ketuk untuk tarik data";
        var ada = masterItems.find(function (x) { return x && x.kind === "sync-pending"; });
        if (ada && ada.meta === ringkas && (now - (ada.ts || 0)) < 120000) return;
        masterItems = masterItems.filter(function (x) { return !(x && x.kind === "sync-pending"); });
        var item = { id: "sync-pending-cloud", clickKey: "sync-pending-cloud", kind: "sync-pending", tone: "ota-stable", tag: "DATA BARTERSEDIA", name: "Ada Pembaruan Data di Server", meta: ringkas, ts: now, freshUntil: now + 9000, clearedUsers: [] };
        masterItems.unshift(item);
        if (masterItems.length > 25) masterItems = masterItems.slice(0, 25);
        simpanMaster(); renderDaftar(true); autoPeek([item.id], 5000);
      }
      async function cekLokalSudahPunya(tbl, row) {
        try {
          if (!row || row.id == null || typeof dbLokal === "undefined" || !dbLokal || !dbLokal[tbl]) return false;
          if (!dbLokal.isOpen()) await dbLokal.open();
          var lok = await dbLokal[tbl].get(row.id) || (!isNaN(Number(row.id)) ? await dbLokal[tbl].get(Number(row.id)) : null) || await dbLokal[tbl].get(String(row.id));
          if (!lok) return false;
          return !row.updated_at || String(lok.updated_at || "") >= String(row.updated_at || "");
        } catch (e) { return false; }
      }
      async function cekAdaDataBaruRingan(init) {
        if (__probeBusy || !navigator.onLine || window.__hmrManualSyncPopupActive) return;
        if (document.visibilityState && document.visibilityState !== "visible") return;
        var now = Date.now();
        if (!init && (now - __lastProbeAt) < 25000) return;
        __lastProbeAt = now;
        var u = typeof SUPABASE_URL !== "undefined" ? SUPABASE_URL : SB_URL_FALLBACK;
        var k = typeof SUPABASE_KEY !== "undefined" ? SUPABASE_KEY : SB_KEY_FALLBACK;
        if (!u || !k) return;
        __probeBusy = true;
        try {
          var hdr = { apikey: k, Authorization: "Bearer " + k };
          try { hdr["x-sacha-token"] = localStorage.getItem("sarimbit_vip_token") || "TIDAK-ADA-SERTIFIKAT"; } catch (e) {}
          var get1 = function (t) { return fetch(u + "/rest/v1/" + t + "?select=id,updated_at&order=updated_at.desc.nullslast,id.desc&limit=1", { headers: hdr, cache: "no-store" }).then(function (r) { return r && r.ok ? r.json() : null; }).catch(function () { return null; }); };
          var res = await Promise.all([get1("orders"), get1("master")]);
          var topO = Array.isArray(res[0]) && res[0][0] ? res[0][0] : null;
          var topM = Array.isArray(res[1]) && res[1][0] ? res[1][0] : null;
          var sigO = topO ? (topO.id + "|" + (topO.updated_at || "")) : "";
          var sigM = topM ? (topM.id + "|" + (topM.updated_at || "")) : "";
          if (init) {
            if (sigO) localStorage.setItem("hmr_probe_seen_order", sigO);
            if (sigM) localStorage.setItem("hmr_probe_seen_master", sigM);
            return;
          }
          var bagian = [];
          if (topO && sigO !== (localStorage.getItem("hmr_probe_seen_order") || "")) {
            if (await cekLokalSudahPunya("orders", topO)) localStorage.setItem("hmr_probe_seen_order", sigO);
            else bagian.push("Pesanan");
          }
          if (topM && sigM !== (localStorage.getItem("hmr_probe_seen_master") || "")) {
            if (await cekLokalSudahPunya("master", topM)) localStorage.setItem("hmr_probe_seen_master", sigM);
            else bagian.push("Master Barang");
          }
          if (bagian.length) tampilkanNotifDataBaruTersedia(bagian);
        } catch (e) {} finally { __probeBusy = false; }
      }
      window.addEventListener("hmr-manual-sync-done", function () {
        masterItems = masterItems.filter(function (x) { return !(x && x.kind === "sync-pending"); });
        simpanMaster(); renderDaftar(true);
        setTimeout(function () { cekAdaDataBaruRingan(true); }, 800);
      });
      setTimeout(function () { cekAdaDataBaruRingan(true); }, 9000);
      setInterval(function () { if (!document.hidden && navigator.onLine) cekAdaDataBaruRingan(false); }, 60000);
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && navigator.onLine) setTimeout(function () { cekAdaDataBaruRingan(false); }, 1500); });

      window.addEventListener("hmr-master-baru", function (ev) { if (ev && ev.detail) antreMaster(ev.detail, "add"); });
      window.addEventListener("hmr-master-ubah", function (ev) {
        var row = ev && ev.detail ? (ev.detail.baru || ev.detail) : null;
        if (row) antreMaster(row, "edit");
      });

      // Deteksi logout / masuk ulang dengan memasukkan ID
      window.addEventListener("storage", function (ev) {
        if (ev && ev.key === "sarimbit_akses_cache") cekStatusLoginUlang();
      });
      document.addEventListener("submit", function (ev) {
        var f = ev.target;
        if (f && /kode|id|akses|login|masuk/i.test((f.id || "") + " " + (f.textContent || ""))) {
          try { localStorage.setItem(K_RESET_LOGIN, "1"); } catch (e) {}
          setTimeout(cekStatusLoginUlang, 900);
          setTimeout(cekStatusLoginUlang, 2200);
        }
      }, true);
      document.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest("button");
        if (!btn) return;
        var txt = String(btn.textContent || "").trim();
        if (/^(?:masuk|login|keluar|logout|ganti\s+id|masuk\s+sekarang|verifikasi)$/i.test(txt)) {
          try { localStorage.setItem(K_RESET_LOGIN, "1"); } catch (e) {}
          setTimeout(cekStatusLoginUlang, 900);
          setTimeout(cekStatusLoginUlang, 2200);
        }
      }, true);

      if (bc) {
        bc.onmessage = function (ev) {
          var d = ev && ev.data;
          if (!d) return;
          if (d.type === "HMR_NC_MASTER_ADDED") tambahMasterNotif(d.rows, "add", true);
          else if (d.type === "HMR_NC_MASTER_EDITED") tambahMasterNotif(d.rows, "edit", true);
          else if (d.type === "HMR_NC_OTA") terimaOtaUpdate(d.detail, true);
          else if (d.type === "HMR_NC_CLEARED") { muatStorage(); bersihkanSemua(true); }
          else if (d.type === "HMR_NC_CLICKED" && d.item) tandaiNotifSudahDiklik(d.item, true);
          else if (d.type === "HMR_NC_LOGIN_RESET") resetNotifKarenaLoginUlang(true);
        };
      }

      if (typeof window.fetch === "function" && !window.__HMR_NC_FETCH_V4__) {
        window.__HMR_NC_FETCH_V4__ = true;
        var origFetch = window.fetch.bind(window);
        window.fetch = function (input, init) {
          var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
          var method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
          var bodyStr = init && typeof init.body === "string" ? init.body : "";
          var isMasterUrl = /\/rest\/v1\/master\b/i.test(url);
          var isPost = isMasterUrl && method === "POST";
          var isPatch = isMasterUrl && (method === "PATCH" || method === "PUT");
          return origFetch(input, init).then(function (res) {
            if ((isPost || isPatch) && res && res.ok && bodyStr) {
              try {
                var parsed = JSON.parse(bodyStr);
                var arr = Array.isArray(parsed) ? parsed : [parsed];
                var mId = url.match(/[?&]id=eq\.([^&]+)/i);
                arr.forEach(function (item) {
                  var full = Object.assign({}, (mId ? cariRowMasterById(decodeURIComponent(mId[1])) : null) || {}, item || {});
                  if (mId && full.id === undefined) full.id = decodeURIComponent(mId[1]);
                  antreMaster(full, isPatch ? "edit" : "add");
                });
              } catch (e) {}
            }
            return res;
          });
        };
      }

      var lastMasterMetaSig = "";
      function cekMaster() {
        // Optimasi Tahap 1: hindari full-scan 155rb baris & dbLokal.master.toArray() periodik.
        // Cukup pantau metadata ringan (panjang + sample head/tail) dan andalkan event hmr-master-baru/ubah + cekMasterCloudRealtime (limit 30).
        try {
          if (typeof masterData !== "undefined" && Array.isArray(masterData) && masterData.length) {
            var n = masterData.length;
            var first = masterData[0];
            var last = masterData[n - 1];
            var metaSig = n + "|" + (first ? (first.id + ":" + (first.updated_at || "")) : "") + "|" + (last ? (last.id + ":" + (last.updated_at || "")) : "");
            if (metaSig === lastMasterMetaSig) return;
            lastMasterMetaSig = metaSig;
            baselineReady = true;
          }
        } catch (e) {}
      }

      setTimeout(function () { bacaNotifProduksi(); sesuaikanPosisi(); cekMaster(); cekStatusLoginUlang(); }, 900);
      setInterval(function () { if (document.hidden || (window.__hmrIsMobileHp && window.__hmrIsMobileHp())) return; bacaNotifProduksi(); }, 30000);
      setInterval(function () { if (!document.hidden) cekStatusLoginUlang(); }, 300000);
      setTimeout(function () { prodInitDone = true; }, 3500);

      function cekMasterCloudRealtime() {
        if (cloudBusy || !navigator.onLine) return;
        if (document.visibilityState && document.visibilityState !== "visible") return;
        var u = (typeof SUPABASE_URL !== "undefined" ? SUPABASE_URL : SB_URL_FALLBACK);
        var k = (typeof SUPABASE_KEY !== "undefined" ? SUPABASE_KEY : SB_KEY_FALLBACK);
        if (!u || !k) return;
        cloudBusy = true;
        var hdr = { "apikey": k, "Authorization": "Bearer " + k };
        try { hdr["x-sacha-token"] = localStorage.getItem("sarimbit_vip_token") || "TIDAK-ADA-SERTIFIKAT"; } catch (e) {}
        fetch(u + "/rest/v1/master?select=id,pusat,sarimbit,barang,varian,size,harga,berat,updated_at&order=updated_at.desc.nullslast,id.desc&limit=30", { headers: hdr, cache: "no-store" })
          .then(function (r) { return r && r.ok ? r.json() : null; })
          .then(async function (rows) {
            if (!Array.isArray(rows) || !rows.length) return;
            const cleanRows = rows.map(function (r) {
              const nid = Number(r.id);
              return Object.assign({}, r, {
                id: (!isNaN(nid) && nid > 0) ? nid : r.id,
                harga: Number(r.harga) || 0,
                berat: Number(r.berat) || 0
              });
            });
            try {
              if (typeof dbLokal !== "undefined" && dbLokal && dbLokal.master) {
                if (!dbLokal.isOpen()) await dbLokal.open();
                await dbLokal.master.bulkPut(cleanRows);
              }
            } catch (e) {}
            try {
              if (typeof masterData !== "undefined" && Array.isArray(masterData)) {
                // Update in-place tanpa membangun new Map(155rb baris) yang memblokir main-thread!
                const cleanById = new Map();
                for (let ci = 0; ci < cleanRows.length; ci++) {
                  cleanById.set(String(cleanRows[ci].id), cleanRows[ci]);
                }
                const matchedIds = new Set();
                let adaUbahMemori = false;
                for (let mi = 0; mi < masterData.length; mi++) {
                  const prev = masterData[mi];
                  if (!prev) continue;
                  const sid = String(prev.id);
                  const cr = cleanById.get(sid);
                  if (cr) {
                    matchedIds.add(sid);
                    if (String(prev.updated_at || "") !== String(cr.updated_at || "") || Number(prev.harga) !== Number(cr.harga) || Number(prev.berat) !== Number(cr.berat)) {
                      masterData[mi] = Object.assign({}, prev, cr);
                      adaUbahMemori = true;
                    }
                  }
                }
                cleanById.forEach(function (cr, sid) {
                  if (!matchedIds.has(sid)) {
                    masterData.push(cr);
                    adaUbahMemori = true;
                  }
                });
                if (adaUbahMemori) {
                  window.cacheBeratMaster = null;
                  if (typeof window.__hmrMasterDataVersion === "number") window.__hmrMasterDataVersion++;
                  if (typeof updateGlobalFilters === "function") updateGlobalFilters();
                  if (document.getElementById("page-master") && document.getElementById("page-master").classList.contains("active") && typeof renderMaster === "function") {
                    renderMaster();
                  }
                }
              }
            } catch (e) {}
            periksaMasterLokal(cleanRows);
          })
          .catch(function () {})
          .finally(function () { cloudBusy = false; });
      }
      function cekOtaLatarBelakang() {
        if (!navigator.onLine) return;
        if (document.visibilityState && document.visibilityState !== "visible") return;
        var m = document.getElementById("modal-ota-update-sarimbit");
        if (m && !m.classList.contains("hidden")) return;
        if (typeof window.cekUpdateAplikasi === "function") {
          try { window.cekUpdateAplikasi(false); } catch (e) {}
        }
      }
      window.__hmrCekMasterCloudManual = cekMasterCloudRealtime;
      setInterval(function () { if (!document.hidden && navigator.onLine && !(window.__hmrIsMobileHp && window.__hmrIsMobileHp())) cekMasterCloudRealtime(); }, 600000);
      setInterval(function () { if (!document.hidden && navigator.onLine) cekOtaLatarBelakang(); }, 180000);
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") {
          if (!(window.__hmrIsMobileHp && window.__hmrIsMobileHp())) setTimeout(cekMasterCloudRealtime, 600);
          setTimeout(cekOtaLatarBelakang, 1200);
        }
      });
      window.addEventListener("online", function () {
        if (!(window.__hmrIsMobileHp && window.__hmrIsMobileHp())) setTimeout(cekMasterCloudRealtime, 800);
        setTimeout(cekOtaLatarBelakang, 1500);
      });

      var _ncResizeTimer = null;
      window.addEventListener("resize", function () {
        if (_ncResizeTimer) clearTimeout(_ncResizeTimer);
        _ncResizeTimer = setTimeout(sesuaikanPosisi, 150);
      }, { passive: true });
      document.addEventListener("click", function (ev) {
        if (window.innerWidth >= 768) return;
        if (ev.target && ev.target.closest("#hmr-mobile-bottom-bar, #main-sidebar")) setTimeout(sesuaikanPosisi, 150);
      }, true);
      window.addEventListener("load", function () { setTimeout(function () { bacaNotifProduksi(); sesuaikanPosisi(); }, 500); });
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulai);
    else mulai();
  })();
  /* PUSAT_NOTIFIKASI_SMART_END */

})();
