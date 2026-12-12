(function () {
  if (window.__hmrUxUpgradeV2Loaded) return;
  window.__hmrUxUpgradeV2Loaded = true;

  const isIndexPage = /\/$|index\.html$/i.test(location.pathname) || !!document.getElementById('page-order');
  const expandedSlipRows = new Set();
  let slipObserver = null;
  let slipRebuildTimer = null;

  const BB_DEFAULT = ['order', 'slip', 'rekap'];
  const BB_CATALOG = {
    order:      { label: 'Order',     icon: 'fa-cart-plus',    type: 'tab',  target: 'order' },
    slip:       { label: 'Customer',  icon: 'fa-users',        type: 'tab',  target: 'slip' },
    rekap:      { label: 'Rekap',     icon: 'fa-layer-group',  type: 'tab',  target: 'rekap' },
    master:     { label: 'Master',    icon: 'fa-boxes-stacked',type: 'tab',  target: 'master' },
    dashboard:  { label: 'Dashboard', icon: 'fa-chart-line',   type: 'page', target: 'dashboard.html' },
    logistik:   { label: 'Logistik',  icon: 'fa-truck-fast',   type: 'page', target: 'logistik.html' },
    pembukuan:  { label: 'Buku',      icon: 'fa-book',         type: 'page', target: 'pembukuan.html' },
    stoksacha:  { label: 'Stok',      icon: 'fa-cubes',        type: 'page', target: 'stok-sacha.html' },
    datadouble: { label: 'Audit',     icon: 'fa-clone',        type: 'page', target: 'datadouble.html' },
    pengaturan: { label: 'Atur',      icon: 'fa-gear',         type: 'tab',  target: 'pengaturan' }
  };
  window.HMR_BOTTOM_BAR_CATALOG = BB_CATALOG;
  window.HMR_BOTTOM_BAR_DEFAULT = BB_DEFAULT;

  function rp(n) {
    return 'Rp ' + (Math.round(Number(n) || 0)).toLocaleString('id-ID');
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function ambilProfilAksesSekarang() {
    if (window.aksesAktif && typeof window.aksesAktif === 'object') return window.aksesAktif;
    try {
      const c = JSON.parse(localStorage.getItem('sarimbit_akses_cache') || 'null');
      if (c && typeof c === 'object') return c;
    } catch (e) {}
    return null;
  }

  function ambilDaftarMenuBarAktif() {
    const profil = ambilProfilAksesSekarang();
    const raw = profil && profil.izin_menu && Array.isArray(profil.izin_menu._bottom_bar)
      ? profil.izin_menu._bottom_bar
      : null;

    if (raw && raw.length > 0) {
      const valid = [];
      raw.forEach(k => {
        const key = String(k || '').trim().toLowerCase();
        if (BB_CATALOG[key] && !valid.includes(key) && valid.length < 4) valid.push(key);
      });
      if (valid.length > 0) return valid;
    }
    return BB_DEFAULT.slice();
  }

  function deteksiMenuAktifSekarang() {
    const path = location.pathname.toLowerCase();
    if (!isIndexPage) {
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
      const isOwner = !profil || String(profil.role || '').toLowerCase() === 'owner';
      const izin = (profil && profil.izin_menu) || {};
      const keys = Object.keys(BB_CATALOG).filter(k => {
        if (isOwner || k === 'pengaturan') return true;
        if (k === 'stoksacha' && typeof izin.stoksacha === 'undefined') return true;
        if (k === 'datadouble' && typeof izin.datadouble === 'undefined') return true;
        return izin[k] !== false;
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
    if (!document.body) return;
    let nav = document.getElementById('hmr-mobile-bottom-bar');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'hmr-mobile-bottom-bar';
      nav.setAttribute('aria-label', 'Navigasi Cepat');
      document.body.appendChild(nav);
    }

    const shortcuts = ambilDaftarMenuBarAktif();
    const tombolHTML = shortcuts.map(k => {
      const it = BB_CATALOG[k];
      return `
        <button type="button" class="hmr-bb-item" data-bb-tab="${k}" onclick="klikBottomBarHmr('${k}')">
          <i class="fa-solid ${it.icon}"></i>
          <span>${it.label}</span>
        </button>
      `;
    }).join('') + `
      <button type="button" class="hmr-bb-item" data-bb-tab="more" onclick="klikBottomBarHmr('more')">
        <i class="fa-solid fa-bars"></i>
        <span>Lainnya</span>
      </button>
    `;

    nav.innerHTML = tombolHTML;
    sinkronBottomBarAktif();
  };

  window.klikBottomBarHmr = function (key) {
    if (key === 'more') {
      if (!isIndexPage) {
        bukaLaciMenuSubpage();
        return;
      }
      if (typeof window.toggleSidebar === 'function') {
        window.toggleSidebar();
      } else {
        const aside = document.getElementById('main-sidebar');
        const overlay = document.getElementById('sidebar-overlay');
        if (aside) {
          const tertutup = aside.classList.contains('-translate-x-full');
          aside.classList.toggle('-translate-x-full', !tertutup);
          if (overlay) overlay.classList.toggle('hidden', !tertutup);
        }
      }
      return;
    }

    const item = BB_CATALOG[key];
    if (!item) return;

    if (item.type === 'page') {
      if (deteksiMenuAktifSekarang() === key) return;
      window.location.href = item.target;
      return;
    }

    // Tipe 'tab' (milik index.html)
    if (!isIndexPage) {
      try { sessionStorage.setItem('hmr_bb_jump_tab', item.target); } catch (e) {}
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
      window.switchTab = function () {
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
        setTimeout(() => window.renderBottomBarHmr(), 30);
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
          setTimeout(() => {
            if (typeof window.switchTab === 'function') window.switchTab(tabJump);
            sinkronBottomBarAktif();
          }, 250);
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

  function terapkanKartuRingkasSlip() { /* DISABLED_SLIP_LACI */ return;
    const tbody = document.getElementById('slip-table-body') || document.querySelector('#page-slip tbody');
    if (!tbody) return;
    const rows = tbody.querySelectorAll('tr[id^="slip-row-"]');
    if (!rows.length) return;

    const peta = bangunPetaRingkasanCustomer();

    rows.forEach(tr => {
      const td1 = tr.querySelector('td');
      if (!td1) return;

      const info = cariInfoBarisSlip(tr, peta);
      const isExpanded = expandedSlipRows.has(tr.id);
      tr.classList.toggle('hmr-slip-expanded', isExpanded);
      tr.classList.toggle('hmr-slip-collapsed', !isExpanded);

      let head = td1.querySelector(':scope > .hmr-slip-compact-head');
      if (!head) {
        head = document.createElement('div');
        head.className = 'hmr-slip-compact-head';
        head.onclick = function (ev) {
          if (ev.target && ev.target.closest('button, a, input, select')) return;
          const buka = !expandedSlipRows.has(tr.id);
          if (buka) expandedSlipRows.add(tr.id);
          else expandedSlipRows.delete(tr.id);
          tr.classList.toggle('hmr-slip-expanded', buka);
          tr.classList.toggle('hmr-slip-collapsed', !buka);
        };
        td1.insertBefore(head, td1.firstChild);
      }

      let statusHtml = '';
      if (info.sisa === 0 && info.total > 0) {
        statusHtml = '<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200">LUNAS</span>';
      } else if (info.sisa > 0) {
        const bgCls = info.masuk === 0 ? 'bg-rose-100 text-rose-700 border-rose-200' : 'bg-amber-100 text-amber-700 border-amber-200';
        statusHtml = '<span class="px-2 py-0.5 rounded-full text-[9px] font-black border ' + bgCls + '">Sisa ' + rp(info.sisa) + '</span>';
      }

      head.innerHTML = `
        <div class="min-w-0 flex-1 text-left">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="font-black text-[13px] text-slate-800 truncate max-w-[190px]">${esc(info.nama)}</span>
            ${info.pcs > 0 ? `<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-blue-50 text-blue-700 border border-blue-200 shrink-0">${info.pcs} Pcs</span>` : ''}
          </div>
          <div class="text-[10.5px] font-bold text-slate-500 truncate mt-0.5">${esc(info.sarimbit)}${info.toko ? (' • ' + esc(info.toko)) : ''}</div>
          <div class="flex items-center gap-1.5 mt-1.5 flex-wrap">${statusHtml}</div>
        </div>
        <div class="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
          <i class="fa-solid fa-chevron-down text-[11px] hmr-slip-chev transition-transform duration-200"></i>
        </div>
      `;
    });
  }

  function jadwalkanRingkasSlip() {
    clearTimeout(slipRebuildTimer);
    slipRebuildTimer = setTimeout(terapkanKartuRingkasSlip, 60);
  }

  function pasangObserverSlip() {
    if (!isIndexPage) return;
    const tbody = document.getElementById('slip-table-body') || document.querySelector('#page-slip tbody');
    if (tbody && !slipObserver) {
      slipObserver = new MutationObserver(jadwalkanRingkasSlip);
      slipObserver.observe(tbody, { childList: true });
    }
    if (typeof window.renderSlip === 'function' && !window.renderSlip.__compactHooked) {
      const orig = window.renderSlip;
      window.renderSlip = function () {
        const res = orig.apply(this, arguments);
        jadwalkanRingkasSlip();
        return res;
      };
      window.renderSlip.__compactHooked = true;
    }
    jadwalkanRingkasSlip();
  }

  // =========================================================================
  // 3. PENCARIAN CEPAT LINTAS MENU (QUICK SEARCH GLOBAL)
  // =========================================================================
  let qsCacheOrders = [];
  let qsCacheMaster = [];
  let qsLoadedFromDb = false;

  async function siapkanDataQuickSearch() {
    if (typeof orderData !== 'undefined' && Array.isArray(orderData) && orderData.length) qsCacheOrders = orderData;
    if (typeof masterData !== 'undefined' && Array.isArray(masterData) && masterData.length) qsCacheMaster = masterData;
    if ((!qsCacheOrders.length || !qsCacheMaster.length) && !qsLoadedFromDb && typeof dbLokal !== 'undefined') {
      qsLoadedFromDb = true;
      try {
        if (!dbLokal.isOpen()) await dbLokal.open();
        if (!CacheOrders.length && dbLokal.orders) qsCacheOrders = await dbLokal.orders.toArray();
        if (!qsCacheMaster.length && dbLokal.master) qsCacheMaster = await dbLokal.master.toArray();
      } catch (e) {}
    }
  }

  function buatModalQuickSearch() {
    let modal = document.getElementById('modal-quick-search-global');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'modal-quick-search-global';
    modal.className = 'hidden fixed inset-0 z-[190] bg-slate-900/55 backdrop-blur-sm flex items-start justify-center pt-10 sm:pt-16 px-3 sm:px-4';
    modal.onclick = function (e) { if (e.target === modal) tutupQuickSearch(); };

    modal.innerHTML = `
      <div class="bg-white rounded-[1.8rem] w-full max-w-xl max-h-[80vh] shadow-2xl border border-white overflow-hidden flex flex-col">
        <div class="p-3.5 border-b border-slate-100 flex items-center gap-2.5 shrink-0">
          <div class="w-9 h-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-magnifying-glass text-sm"></i>
          </div>
          <input type="text" id="input-quick-search-global" oninput="jalankanQuickSearchGlobal()" placeholder="Cari nama customer, no WA, sarimbit, atau barang..." class="flex-1 h-10 bg-transparent text-xs sm:text-sm font-bold text-slate-800 outline-none border-none">
          <button type="button" onclick="tutupQuickSearch()" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-xmark text-xs"></i>
          </button>
        </div>

        <div id="hasil-quick-search-global" class="hidden p-3 overflow-y-auto space-y-3 max-h-[62vh] custom-scrollbar"></div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  let qsCloseTimer = null;
  let qsBtnShowTimer = null;
  let qsHoverCooldownUntil = 0;
  let qsOpenedByHover = false;

  function onDocPointerMoveHoverQs(ev) {
    if (!qsOpenedByHover) return;
    if (ev.pointerType && ev.pointerType !== "mouse") return;
    const inp = document.getElementById("input-quick-search-global");
    if (inp && inp.value.trim().length > 0) return;

    const m = document.getElementById("modal-quick-search-global");
    const box = m ? m.firstElementChild : null;
    if (!box) return;

    const r = box.getBoundingClientRect();
    const cx = window.innerWidth / 2;
    const halfW = Math.max(r.width / 2, Math.min(220, window.innerWidth * 0.46)) + 16;
    const bottomY = Math.max(r.bottom, 64) + 14;

    if (ev.clientX < cx - halfW || ev.clientX > cx + halfW || ev.clientY > bottomY) {
      window.tutupQuickSearch();
    }
  }

  function pasangTombolQuickSearch() {
    if (document.getElementById("hmr-quick-search-btn") || !document.body) return;
    buatModalQuickSearch();

    const btn = document.createElement("button");
    btn.id = "hmr-quick-search-btn";
    btn.type = "button";
    btn.title = "Pencarian Cepat (Dekatkan kursor atau Cmd+K / Ctrl+K)";
    btn.onclick = () => window.bukaQuickSearch(false);
    btn.addEventListener("pointerenter", function (ev) {
      if (ev.pointerType && ev.pointerType !== "mouse") return;
      if (Date.now() < qsHoverCooldownUntil) return;
      const m = document.getElementById("modal-quick-search-global");
      if (m && m.classList.contains("hmr-qs-open")) return;
      window.bukaQuickSearch(true);
    });
    btn.innerHTML = '<i class="fa-solid fa-magnifying-glass text-blue-600 text-xs"></i><span class="hidden sm:inline">Cari Cepat</span>';
    document.body.appendChild(btn);

    document.addEventListener("keydown", function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        window.bukaQuickSearch(false);
      } else if (ev.key === "Escape") {
        window.tutupQuickSearch();
      }
    });
  }

  window.bukaQuickSearch = function (dariHover) {
    buatModalQuickSearch();
    const m = document.getElementById("modal-quick-search-global");
    const inp = document.getElementById("input-quick-search-global");
    const btn = document.getElementById("hmr-quick-search-btn");

    qsOpenedByHover = dariHover === true;
    if (qsCloseTimer) { clearTimeout(qsCloseTimer); qsCloseTimer = null; }
    if (qsBtnShowTimer) { clearTimeout(qsBtnShowTimer); qsBtnShowTimer = null; }

    if (qsOpenedByHover) {
      document.addEventListener("pointermove", onDocPointerMoveHoverQs, { passive: true });
    } else {
      document.removeEventListener("pointermove", onDocPointerMoveHoverQs);
    }

    if (btn) btn.classList.add("hmr-qs-btn-hidden");
    if (m) {
      m.classList.remove("hidden");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => m.classList.add("hmr-qs-open"));
      });
    }

    siapkanDataQuickSearch();
    if (inp) {
      inp.focus({ preventScroll: true });
      if (!qsOpenedByHover) inp.select();
    }
    if (inp && inp.value.trim().length >= 2) window.jalankanQuickSearchGlobal();
  };

  window.tutupQuickSearch = function () {
    const m = document.getElementById("modal-quick-search-global");
    const btn = document.getElementById("hmr-quick-search-btn");
    const inp = document.getElementById("input-quick-search-global");

    qsOpenedByHover = false;
    qsHoverCooldownUntil = Date.now() + 260;
    document.removeEventListener("pointermove", onDocPointerMoveHoverQs);

    if (inp && document.activeElement === inp) inp.blur();
    if (!m || m.classList.contains("hidden")) {
      if (btn) btn.classList.remove("hmr-qs-btn-hidden");
      return;
    }

    m.classList.remove("hmr-qs-open");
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

  window.lompatDariQuickSearch = function (tipe, nilai) {
    window.tutupQuickSearch();
    if (!isIndexPage) {
      try { sessionStorage.setItem('hmr_qs_jump', JSON.stringify({ tipe, nilai })); } catch (e) {}
      window.location.href = 'index.html';
      return;
    }

    if (tipe === 'customer') {
      if (typeof window.switchTab === 'function') window.switchTab('slip');
      setTimeout(() => {
        const inp = document.getElementById('search-customer');
        if (inp) {
          inp.value = nilai;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          if (typeof window.renderSlip === 'function') window.renderSlip();
          setTimeout(() => {
            const firstRow = document.querySelector('#slip-table-body tr[id^="slip-row-"]');
            if (firstRow) {
              expandedSlipRows.add(firstRow.id);
              firstRow.classList.add('hmr-slip-expanded');
              firstRow.classList.remove('hmr-slip-collapsed');
            }
          }, 120);
        }
      }, 100);
    } else if (tipe === 'master') {
      if (typeof window.switchTab === 'function') window.switchTab('master');
      setTimeout(() => {
        const inp = document.getElementById('search-master');
        if (inp) {
          inp.value = nilai;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          if (typeof window.renderMaster === 'function') window.renderMaster();
        }
      }, 100);
    } else if (tipe === 'rekap') {
      if (typeof window.switchTab === 'function') window.switchTab('rekap');
      setTimeout(() => {
        const sel = document.getElementById('filter-sarimbit-rekap');
        if (sel) {
          sel.value = nilai;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          if (typeof window.renderRekap === 'function') window.renderRekap();
        }
      }, 100);
    }
  };

  window.jalankanQuickSearchGlobal = function () {
    const wadah = document.getElementById('hasil-quick-search-global');
    const qRaw = (document.getElementById('input-quick-search-global')?.value || '').trim();
    const q = qRaw.toLowerCase();
    if (!wadah) return;

    if (q.length < 2) {
      wadah.innerHTML = "";
      wadah.classList.add("hidden");
      return;
    }

    const grupCust = new Map();
    qsCacheOrders.forEach(o => {
      if (!o || o.syncstatus === -1) return;
      const nama = String(o.customer || '');
      const telp = String(o.telepon || o.telp || '');
      const srm = String(o.sarimbit || '');
      if (nama.toLowerCase().includes(q) || telp.toLowerCase().includes(q) || srm.toLowerCase().includes(q)) {
        const idc = String(o.idcustomer || o.idCustomer || o.id || nama);
        if (!grupCust.has(idc)) grupCust.set(idc, { idc, nama, telp, toko: o.toko || '', srmSet: new Set(), pcs: 0 });
        const g = grupCust.get(idc);
        g.pcs += Number(o.jumlah) || 0;
        if (srm) g.srmSet.add(srm);
      }
    });
    const listCust = Array.from(grupCust.values()).slice(0, 8);

    const srmSetAll = new Set();
    qsCacheOrders.forEach(o => { if (o && o.sarimbit && String(o.sarimbit).toLowerCase().includes(q)) srmSetAll.add(String(o.sarimbit).trim()); });
    qsCacheMaster.forEach(m => { if (m && m.sarimbit && String(m.sarimbit).toLowerCase().includes(q)) srmSetAll.add(String(m.sarimbit).trim()); });
    const listSrm = Array.from(srmSetAll).sort().slice(0, 6);

    const listMaster = qsCacheMaster.filter(m => m && [m.sarimbit, m.barang, m.warna, m.size, m.pusat].join(' ').toLowerCase().includes(q)).slice(0, 8);

    let html = '';
    if (listCust.length) {
      html += `
        <div>
          <div class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Customer &amp; Invoice (${listCust.length})</div>
          <div class="space-y-1.5">
            ${listCust.map(c => {
              const namaJs = esc(c.nama).replace(/'/g, "\\'");
              const telpJs = esc(c.telp).replace(/'/g, "\\'");
              const idJs = esc(c.idc).replace(/'/g, "\\'");
              return `
                <div class="p-2.5 rounded-2xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200/70 flex items-center justify-between gap-2 transition-all">
                  <button type="button" onclick="lompatDariQuickSearch('customer', '${namaJs}')" class="min-w-0 flex-1 text-left">
                    <div class="font-black text-xs text-slate-800 truncate">${esc(c.nama)} <span class="text-blue-600 font-bold">(${c.pcs} Pcs)</span></div>
                    <div class="text-[10px] font-semibold text-slate-500 truncate">${esc(Array.from(c.srmSet).join(', '))}${c.telp ? (' • ' + esc(c.telp)) : ''}</div>
                  </button>
                  ${c.telp && typeof window.hubungiWA === 'function' ? `<button type="button" onclick="tutupQuickSearch(); hubungiWA('${telpJs}', '${idJs}')" class="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-600 text-emerald-600 hover:text-white border border-emerald-200 flex items-center justify-center shrink-0 transition-all" title="Chat WA &amp; Nota PNG"><i class="fa-brands fa-whatsapp text-sm"></i></button>` : ''}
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
          <div class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Koleksi Sarimbit / Rekap (${listSrm.length})</div>
          <div class="flex flex-wrap gap-1.5">
            ${listSrm.map(s => {
              const sJs = esc(s).replace(/'/g, "\\'");
              return `<button type="button" onclick="lompatDariQuickSearch('rekap', '${sJs}')" class="px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-[11px] font-black transition-all">${esc(s)}</button>`;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (listMaster.length) {
      html += `
        <div>
          <div class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Master Barang (${listMaster.length})</div>
          <div class="space-y-1.5">
            ${listMaster.map(m => {
              const qJs = esc(m.barang || m.sarimbit || '').replace(/'/g, "\\'");
              return `
                <button type="button" onclick="lompatDariQuickSearch('master', '${qJs}')" class="w-full p-2.5 rounded-2xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200/70 flex items-center justify-between gap-2 text-left transition-all">
                  <div class="min-w-0 flex-1">
                    <div class="font-bold text-xs text-slate-800 truncate">${esc(m.sarimbit || '-')} — ${esc(m.barang || '-')}</div>
                    <div class="text-[10px] font-semibold text-slate-500 truncate">${esc(m.warna || '-')} • Size ${esc(m.size || '-')} • ${esc(m.pusat || '-')}</div>
                  </div>
                  <span class="text-[11px] font-black text-blue-600 shrink-0 tabular-nums">${rp(m.harga)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (!html) {
      wadah.innerHTML = '<div class="py-3 text-center text-[11px] font-bold text-slate-500">Tidak ada hasil untuk "' + esc(qRaw) + '"</div>';
    } else {
      wadah.innerHTML = html;
    }
    wadah.classList.remove("hidden");
  };

  function cekLompatanDariHalamanLain() {
    if (!isIndexPage) return;
    try {
      const raw = sessionStorage.getItem('hmr_qs_jump');
      if (!raw) return;
      sessionStorage.removeItem('hmr_qs_jump');
      const j = JSON.parse(raw);
      if (j && j.tipe && j.nilai) setTimeout(() => window.lompatDariQuickSearch(j.tipe, j.nilai), 700);
    } catch (e) {}
  }

  function initAll() {
    pasangBottomBarMobile();
    pasangTombolQuickSearch();
    pasangObserverSlip();
    cekLompatanDariHalamanLain();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  window.addEventListener('load', () => {
    initAll();
    setTimeout(terapkanKartuRingkasSlip, 900);
  });

  /* QS_KEYBOARD_NAV_START */
  (function () {
    let qsActiveIdx = -1;

    function ambilDaftarTombolQs() {
      const wadah = document.getElementById("hasil-quick-search-global");
      if (!wadah || wadah.classList.contains("hidden")) return [];
      return Array.from(wadah.querySelectorAll('button[onclick*="lompatDariQuickSearch"]'));
    }

    function ambilTargetVisualQs(btn) {
      if (!btn) return null;
      return (btn.parentElement && btn.parentElement.classList.contains("rounded-2xl"))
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
      const wrappedQs = function () {
        const res = origQs.apply(this, arguments);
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
      wrappedQs.__kbdWrapped = true;
      window.jalankanQuickSearchGlobal = wrappedQs;
    }

    document.addEventListener("keydown", function (ev) {
      const m = document.getElementById("modal-quick-search-global");
      if (!m || m.classList.contains("hidden")) return;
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
    const EXCLUDE_SEL = '#hmr-mobile-bottom-bar, #hmr-quick-search-btn, #hmr-subpage-host, #main-sidebar, #sidebar-overlay, #modal-quick-search-global, #btn-scroll-top, #wadah-notif-produksi, #hmr-subpage-more-sheet';
    const RX_AKSI = /\b(unduh|download|edit|ubah|hapus|delete|nota|invoice|simpan)\b/i;
    let rafId = null;

    function sinkronPosisiAksiHp() {
      rafId = null;
      if (window.innerWidth >= 768) {
        document.documentElement.classList.remove("hmr-mobile-overlay-open");
        document.querySelectorAll("[data-hmr-above-bar]").forEach(function (el) {
          el.removeAttribute("data-hmr-above-bar");
        });
        return;
      }

      const vh = window.innerHeight || 0;
      const vw = window.innerWidth || 0;
      let adaOverlay = false;

      document.querySelectorAll("[data-hmr-above-bar]").forEach(function (el) {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0 || r.width === 0 || r.height === 0) {
          el.removeAttribute("data-hmr-above-bar");
        }
      });

      const kandidat = document.querySelectorAll(
        '.fixed, .sticky, [id*="modal"], [id*="Modal"], [id*="sheet"], [id*="Sheet"], [id*="bulk"], [id*="Bulk"], [id*="action"], [id*="aksi"], [class*="bottom-"], [class*="sheet"], [class*="action-bar"], [data-hmr-above-bar]'
      );

      kandidat.forEach(function (el) {
        if (!el || el.matches(EXCLUDE_SEL) || el.closest(EXCLUDE_SEL)) return;
        const cs = getComputedStyle(el);
        if (cs.position !== "fixed" && cs.position !== "sticky") return;
        if (cs.display === "none" || cs.visibility === "hidden" || cs.pointerEvents === "none" || parseFloat(cs.opacity) === 0) return;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;

        const isFullModal = cs.position === "fixed" && r.height >= vh * 0.5 && r.width >= vw * 0.85;
        const isBottomSheet = cs.position === "fixed"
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

      document.documentElement.classList.toggle("hmr-mobile-overlay-open", adaOverlay);
    }

    function jadwalkanSinkron() {
      if (rafId) return;
      rafId = requestAnimationFrame(sinkronPosisiAksiHp);
    }

    function mulaiPantau() {
      jadwalkanSinkron();
      if (document.body) {
        try {
          new MutationObserver(jadwalkanSinkron).observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "style", "hidden"]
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
      jadwalkanSinkron();
      setTimeout(jadwalkanSinkron, 120);
    }, true);
  })();
  /* FIX_SLIP_MOBILE_SIDEBAR_END */


  /* MOBILE_STAT_TOP_LEFT_START */
  (function () {
    const path = (location.pathname || "").toLowerCase();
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
          new MutationObserver(function (muts) {
            for (let i = 0; i < muts.length; i++) {
              const t = muts[i].target;
              if (t && t.id === "hmr-mobile-stat-btn") continue;
              jadwalkanSinkronStat();
              return;
            }
          }).observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "style"]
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


  /* SUMBER_FIX_HASH_AND_SYMBOL_START */
  (function () {
    const NAMA_SUMBER = /^(whatsapp|tiktok|instagram|reseller|facebook|shopee|tokopedia)$/i;

    function infoSumber(nama) {
      const n = String(nama || "").trim().toLowerCase();
      if (/wa|whatsapp/.test(n)) return { cls: "hmr-sym-wa", icon: "💬" };
      if (/tiktok|tt/.test(n)) return { cls: "hmr-sym-tt", icon: "🎵" };
      if (/ig|instagram/.test(n)) return { cls: "hmr-sym-ig", icon: "📷" };
      if (/reseller|agen|dropship/.test(n)) return { cls: "hmr-sym-rs", icon: "🛍️" };
      if (/fb|facebook/.test(n)) return { cls: "hmr-sym-fb", icon: "🌐" };
      if (/shopee/.test(n)) return { cls: "hmr-sym-sp", icon: "🛒" };
      if (/tokopedia|tokped/.test(n)) return { cls: "hmr-sym-tp", icon: "🏪" };
      return { cls: "hmr-sym-def", icon: "📌" };
    }

    function bersihkanHashDiNode(el) {
      Array.from(el.childNodes || []).forEach(function (node) {
        if (node.nodeType === 3) {
          const cleaned = node.textContent.replace(/^\s*#\s*/, "");
          if (cleaned !== node.textContent) node.textContent = cleaned;
        } else if (node.nodeType === 1 && !node.classList.contains("hmr-sumber-sym")) {
          const txt = String(node.textContent || "").trim();
          if (txt === "#") {
            node.remove();
          } else if (node.children.length === 0 && /^#\s*$/.test(txt)) {
            node.remove();
          }
        }
      });
    }

    function rapikanDaftarSumber() {
      document.querySelectorAll("div, ul, li, button, a, span").forEach(function (el) {
        if (el.closest("#hmr-mobile-bottom-bar, #main-sidebar, #modal-quick-search-global")) return;

        const teksLangsung = Array.from(el.childNodes || [])
          .filter(function (n) { return n.nodeType === 3; })
          .map(function (n) { return n.textContent; })
          .join(" ")
          .replace(/#/g, "")
          .trim();

        const teksPenuh = String(el.textContent || "").replace(/#/g, "").trim();
        const cocok = NAMA_SUMBER.test(teksLangsung) ? teksLangsung : (NAMA_SUMBER.test(teksPenuh) && el.children.length <= 2 ? teksPenuh : "");
        if (!cocok) return;

        const container = el.parentElement;
        if (!container) return;

        bersihkanHashDiNode(container);
        bersihkanHashDiNode(el);

        // Sembunyikan emoji/ikon duplikat lama di sebelah nama jika sudah ada badge simbol kita
        const info = infoSumber(cocok);
        let badge = container.querySelector(".hmr-sumber-sym");
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "hmr-sumber-sym " + info.cls;
          badge.textContent = info.icon;
          container.insertBefore(badge, container.firstChild);
        } else {
          badge.className = "hmr-sumber-sym " + info.cls;
          if (badge.textContent !== info.icon) badge.textContent = info.icon;
        }

        // Bersihkan teks node yang memuat nama sumber agar tidak membawa '#'
        Array.from(el.childNodes || []).forEach(function (node) {
          if (node.nodeType === 3 && node.textContent.indexOf("#") !== -1) {
            node.textContent = node.textContent.replace(/#/g, "").trimStart();
          }
        });
      });

      const selectEl = document.getElementById("sumber");
      if (selectEl) {
        Array.from(selectEl.options || []).forEach(function (opt) {
          const raw = String(opt.textContent || opt.value || "").trim();
          if (!raw || /^sumber$/i.test(raw)) return;
          const bersih = raw.replace(/^#+\s*/g, "").replace(/^(💬|🎵|📷|🛍️|🌐|🛒|🏪|📌)\s*/g, "").trim();
          const info = infoSumber(bersih);
          const targetLabel = info.icon + " " + bersih;
          if (bersih && opt.textContent !== targetLabel) {
            opt.textContent = targetLabel;
          }
        });
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", rapikanDaftarSumber);
    } else {
      rapikanDaftarSumber();
    }

    if (document.body) {
      try {
        new MutationObserver(function () {
          rapikanDaftarSumber();
        }).observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
    }
  })();
  /* SUMBER_FIX_HASH_AND_SYMBOL_END */

})();
