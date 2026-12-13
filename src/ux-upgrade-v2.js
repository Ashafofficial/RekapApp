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

    const dalamIframeSpa = (function () {
      try { return window.self !== window.top && Boolean(window.parent && window.parent.__hmrSpaHost); } catch (e) { return false; }
    })();

    if (item.type === 'page') {
      if (deteksiMenuAktifSekarang() === key) return;
      if (dalamIframeSpa && typeof window.parent.bukaSubpageHmr === 'function') {
        window.parent.bukaSubpageHmr(key);
        return;
      }
      window.location.href = item.target;
      return;
    }

    // Tipe 'tab' (milik index.html)
    if (!isIndexPage) {
      if (dalamIframeSpa) {
        try {
          if (typeof window.parent.tutupSubpageHmr === 'function') window.parent.tutupSubpageHmr();
          if (typeof window.parent.switchTab === 'function') window.parent.switchTab(item.target);
        } catch (e) {}
        return;
      }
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


  /* SUMBER_BRAND_LOGO_START */
  (function () {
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
    function jadwalkan() {
      if (rafId) return;
      rafId = requestAnimationFrame(function () {
        rafId = null;
        rapikanDaftarSumber();
      });
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", jadwalkan);
    } else {
      jadwalkan();
    }
    if (document.body) {
      try {
        new MutationObserver(jadwalkan).observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
    }
    document.addEventListener("click", jadwalkan, true);
  })();
  /* SUMBER_BRAND_LOGO_END */


  /* UNIVERSAL_CONTRAST_GUARD_START */
  (function () {
    const EXCLUDE_SEL = '#hmr-mobile-bottom-bar, #hmr-quick-search-btn, #hmr-mobile-stat-btn, #modal-quick-search-global, .hmr-sumber-logo, #wadah-notif-produksi';
    const ACCENT_BG_RX = /\b(bg-slate-[789]00|bg-gray-[789]00|bg-zinc-[789]00|bg-black|bg-blue-[56789]00|bg-indigo-[56789]00|bg-violet-[56789]00|bg-purple-[56789]00|bg-emerald-[56789]00|bg-green-[56789]00|bg-teal-[56789]00|bg-red-[56789]00|bg-rose-[56789]00|bg-amber-[56789]00|bg-orange-[56789]00|bg-cyan-[56789]00|bg-sky-[56789]00)\b/;

    let rafContrast = null;

    function parseRgba(str) {
      if (!str || str === "transparent" || str === "none") return null;
      const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,\/]\s*([\d.]+%?))?\s*\)/i);
      if (!m) return null;
      let a = 1;
      if (m[4] !== undefined) {
        a = m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      }
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: isNaN(a) ? 1 : a };
    }

    function luminance(c) {
      const ch = [c.r, c.g, c.b].map(function (v) {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }

    function contrastRatio(c1, c2) {
      const l1 = luminance(c1);
      const l2 = luminance(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    function getEffectiveBg(el, isDark) {
      const layers = [];
      let cur = el;
      let depth = 0;
      while (cur && cur.nodeType === 1 && depth < 12) {
        const bg = parseRgba(getComputedStyle(cur).backgroundColor);
        if (bg && bg.a > 0.02) {
          layers.push(bg);
          if (bg.a >= 0.95) break;
        }
        cur = cur.parentElement;
        depth++;
      }
      let res = isDark ? { r: 15, g: 23, b: 42, a: 1 } : { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) {
        const fg = layers[i];
        const a = Math.max(0, Math.min(1, fg.a));
        res = {
          r: Math.round(fg.r * a + res.r * (1 - a)),
          g: Math.round(fg.g * a + res.g * (1 - a)),
          b: Math.round(fg.b * a + res.b * (1 - a)),
          a: 1
        };
      }
      return res;
    }

    function setAttrIfDiff(el, k, v) {
      if (!el) return;
      if (v === null) {
        if (el.hasAttribute(k)) el.removeAttribute(k);
      } else if (el.getAttribute(k) !== v) {
        el.setAttribute(k, v);
      }
    }

    function isTombolAksiTegas(el) {
      const cls = String(el.className || "");
      const id = String(el.id || "").toLowerCase();
      const txt = String(el.textContent || "").trim().toLowerCase();
      if (ACCENT_BG_RX.test(cls)) return true;
      if (/(unduh|export|download|simpan|hapus|delete)/.test(id)) return true;
      if (/^(unduh|simpan|hapus|tutup|batal)$/.test(txt)) return true;
      return false;
    }

    function isInputDalamKapsul(el) {
      const cls = String(el.className || "");
      if (/\b(bg-transparent|border-0|border-none)\b/.test(cls)) return true;

      let cur = el.parentElement;
      for (let lvl = 0; lvl < 3 && cur && cur.nodeType === 1; lvl++) {
        if (/^(BODY|MAIN|FORM|SECTION|ARTICLE|TABLE|TBODY|TR|TD)$/.test(cur.tagName)) break;
        const rW = cur.getBoundingClientRect();
        if (rW.height > 0 && rW.height <= 96) {
          const csW = getComputedStyle(cur);
          const bw = parseFloat(csW.borderTopWidth) || parseFloat(csW.borderBottomWidth) || 0;
          const brW = parseFloat(csW.borderTopLeftRadius) || 0;
          const bgW = parseRgba(csW.backgroundColor);
          const wadahBerbingkai = (bw > 0 && brW >= 8) || (bgW && bgW.a > 0.05 && brW >= 12);
          const bukanKapsul = !!cur.querySelector("label, h1, h2, h3, h4, textarea, table");

          if (wadahBerbingkai && !bukanKapsul) {
            return true;
          }
        }
        cur = cur.parentElement;
      }
      return false;
    }

    function tandaiInnerInputs() {
      document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="file"])').forEach(function (inp) {
        if (inp.closest(EXCLUDE_SEL)) return;
        if (inp.offsetWidth === 0 && inp.offsetHeight === 0) return;
        if (isInputDalamKapsul(inp)) {
          setAttrIfDiff(inp, "data-hmr-inner-input", "1");
          setAttrIfDiff(inp, "data-hmr-cfix", null);
          inp.style.setProperty("background", "transparent", "important");
          inp.style.setProperty("background-color", "transparent", "important");
          inp.style.setProperty("border", "0px solid transparent", "important");
          inp.style.setProperty("outline", "none", "important");
          inp.style.setProperty("box-shadow", "none", "important");
        }
      });
    }

    function tandaiFilterDanDropdown() {
      document.querySelectorAll('[id^="chevron-"], .fa-chevron-down, .fa-chevron-up').forEach(function (chev) {
        if (chev.closest(EXCLUDE_SEL)) return;
        const insideBtn = chev.closest("button");
        if (insideBtn) {
          if (!isTombolAksiTegas(insideBtn)) {
            setAttrIfDiff(insideBtn, "data-hmr-filter-ctrl", "1");
            setAttrIfDiff(chev, "data-hmr-filter-chev", "1");
          }
          return;
        }
        const wrap = chev.parentElement;
        if (!wrap) return;
        const ctrl = wrap.querySelector("button, select, input");
        if (ctrl && !ctrl.closest(EXCLUDE_SEL) && !isTombolAksiTegas(ctrl)) {
          if (ctrl.tagName === "INPUT" && ctrl.getAttribute("data-hmr-inner-input") === "1") return;
          setAttrIfDiff(ctrl, "data-hmr-filter-ctrl", "1");
          setAttrIfDiff(chev, "data-hmr-filter-chev", "1");
        }
      });

      document.querySelectorAll('[id*="dropdown"], [id*="Dropdown"], [id*="opsi-"], [id*="list-filter"], [role="listbox"], [role="menu"]').forEach(function (panel) {
        if (panel.closest(EXCLUDE_SEL)) return;
        if (panel.tagName === "BUTTON" || panel.tagName === "I" || panel.tagName === "INPUT") return;
        const cs = getComputedStyle(panel);
        if (cs.position !== "absolute" && cs.position !== "fixed" && panel.getAttribute("role") !== "listbox") return;
        setAttrIfDiff(panel, "data-hmr-dropdown-panel", "1");
        panel.querySelectorAll('button, li, a, div[onclick], [role="option"]').forEach(function (opt) {
          if (opt.closest(EXCLUDE_SEL)) return;
          if (!isTombolAksiTegas(opt)) {
            setAttrIfDiff(opt, "data-hmr-dropdown-opt", "1");
          }
        });
      });
    }

    function periksaKontrasOtomatis() {
      rafContrast = null;
      if (!document.body) return;

      const isDark = document.documentElement.classList.contains("theme-dark");
      tandaiInnerInputs();
      tandaiFilterDanDropdown();

      const targetSel = [
        "button",
        "select",
        "input",
        "textarea",
        '[role="button"]',
        '[role="option"]',
        '[id*="modal"] span',
        '[id*="modal"] label',
        '[id*="Modal"] span',
        '[id*="Modal"] label'
      ].join(",");

      const els = document.querySelectorAll(targetSel);
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        if (el.closest(EXCLUDE_SEL)) continue;
        if (el.offsetWidth === 0 && el.offsetHeight === 0) continue;
        if (el.getAttribute("data-hmr-inner-input") === "1") continue;

        const txt = (el.tagName === "INPUT" || el.tagName === "TEXTAREA")
          ? (el.value || el.placeholder || "x")
          : String(el.textContent || "").trim();
        if (!txt) continue;

        const cs = getComputedStyle(el);
        const fg = parseRgba(cs.color);
        if (!fg || fg.a < 0.2) continue;

        const bg = getEffectiveBg(el, isDark);
        const ratio = contrastRatio(fg, bg);
        if (ratio >= 3.4) continue;

        const lumBg = luminance(bg);
        const lumFg = luminance(fg);
        const parentBtn = el.closest('button, [role="button"], select');

        if (isDark) {
          if (lumBg > 0.45 && lumFg > 0.45) {
            if (parentBtn && !isTombolAksiTegas(parentBtn)) {
              setAttrIfDiff(parentBtn, "data-hmr-cfix", "dark-ctrl");
            } else if (el.matches("button, select, input, textarea")) {
              setAttrIfDiff(el, "data-hmr-cfix", "dark-ctrl");
            } else {
              setAttrIfDiff(el, "data-hmr-cfix", "light-text-only");
            }
          } else if (lumBg <= 0.45 && lumFg < 0.35) {
            setAttrIfDiff(el, "data-hmr-cfix", "dark-text-only");
          }
        } else {
          if (lumBg > 0.45 && lumFg > 0.45) {
            if (parentBtn && !isTombolAksiTegas(parentBtn)) {
              setAttrIfDiff(parentBtn, "data-hmr-cfix", "light-ctrl");
            } else {
              setAttrIfDiff(el, "data-hmr-cfix", "light-text-only");
            }
          } else if (lumBg <= 0.25 && lumFg <= 0.25) {
            setAttrIfDiff(el, "data-hmr-cfix", "light-on-dark");
          }
        }
      }
    }

    function jadwalkanCekKontras(resetLama) {
      if (resetLama) {
        document.querySelectorAll("[data-hmr-cfix]").forEach(function (el) {
          el.removeAttribute("data-hmr-cfix");
        });
      }
      if (rafContrast) return;
      rafContrast = requestAnimationFrame(periksaKontrasOtomatis);
    }

    function mulai() {
      jadwalkanCekKontras(false);
      if (document.body) {
        try {
          new MutationObserver(function (muts) {
            for (let i = 0; i < muts.length; i++) {
              const m = muts[i];
              if (m.type === "attributes" && m.attributeName && m.attributeName.indexOf("data-hmr-") === 0) continue;
              jadwalkanCekKontras(false);
              return;
            }
          }).observe(document.body, { childList: true, subtree: true });
        } catch (e) {}
      }
      try {
        new MutationObserver(function () {
          jadwalkanCekKontras(true);
        }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      } catch (e) {}
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mulai);
    } else {
      mulai();
    }
    window.addEventListener("load", function () {
      jadwalkanCekKontras(false);
      setTimeout(function () { jadwalkanCekKontras(false); }, 500);
    });
    document.addEventListener("click", function () {
      jadwalkanCekKontras(false);
      setTimeout(function () { jadwalkanCekKontras(false); }, 100);
    }, true);
    document.addEventListener("focusin", function () {
      jadwalkanCekKontras(false);
    }, true);
  })();
  /* UNIVERSAL_CONTRAST_GUARD_END */


  /* MOBILE_DATE_RESET_START */
  (function () {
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

    function jadwalkanSinkronDateReset() {
      if (rafDate) return;
      rafDate = requestAnimationFrame(sinkronTombolResetTanggal);
    }

    function mulai() {
      jadwalkanSinkronDateReset();
      if (document.body) {
        try {
          new MutationObserver(function (muts) {
            for (let i = 0; i < muts.length; i++) {
              const t = muts[i].target;
              if (t && t.nodeType === 1 && (t.classList.contains("hmr-date-reset-btn") || t.classList.contains("hmr-fp-reset-footer"))) continue;
              if (muts[i].type === "attributes" && muts[i].attributeName === "data-hmr-date-padded") continue;
              jadwalkanSinkronDateReset();
              return;
            }
          }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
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
    document.addEventListener("change", jadwalkanSinkronDateReset, true);
    document.addEventListener("input", jadwalkanSinkronDateReset, true);
    document.addEventListener("click", function () {
      jadwalkanSinkronDateReset();
      setTimeout(jadwalkanSinkronDateReset, 120);
    }, true);
  })();
  /* MOBILE_DATE_RESET_END */



  /* NOTIF_JADWAL_SMART_START */
  (function () {
    var DATE_RX = /(?:senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu)\s*,|\b\d{1,2}\s+(?:jan|feb|mar|apr|mei|jun|jul|agu|ags|sep|okt|nov|des)[a-z]*\s+20\d{2}\b/i;
    var STATUS_RX = /^(?:ready\b.*|hari\s+ini|h\s*[-+]\s*\d+\b.*|besok|lusa|produksi\b.*|tagihan\b.*|cicilan\b.*|pelunasan\b.*)$/i;

    function normTeks(s) {
      return String(s || "")
        .replace(/\.{2,}$/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase();
    }

    function cariSelectSarimbit() {
      var sels = document.querySelectorAll("select");
      for (var i = 0; i < sels.length; i++) {
        var sel = sels[i];
        var idName = (sel.id || "") + " " + (sel.name || "");
        var firstOpt = sel.options && sel.options[0] ? String(sel.options[0].textContent || "") : "";
        if (/sarimbit|koleksi/i.test(idName) || /sarimbit/i.test(firstOpt)) {
          return sel;
        }
      }
      return null;
    }

    function cariOpsiSarimbitCocok(namaRaw) {
      var sel = cariSelectSarimbit();
      if (!sel || !sel.options) return null;
      var target = normTeks(namaRaw);
      if (!target) return null;

      var opsi = Array.from(sel.options).filter(function (o) {
        var val = String(o.value || "").trim();
        var txt = normTeks(o.textContent || "");
        return val !== "" && txt !== "" && !/^(semua|pilih|sarimbit)$/i.test(txt);
      });

      var exact = opsi.find(function (o) {
        return normTeks(o.textContent) === target || normTeks(o.value) === target;
      });
      if (exact) return { sel: sel, opt: exact };

      var pref = opsi.find(function (o) {
        var ot = normTeks(o.textContent);
        return ot.indexOf(target) === 0 || target.indexOf(ot) === 0;
      });
      if (pref) return { sel: sel, opt: pref };

      var inc = opsi.find(function (o) {
        var ot = normTeks(o.textContent);
        return ot.indexOf(target) !== -1 || target.indexOf(ot) !== -1;
      });
      return inc ? { sel: sel, opt: inc } : null;
    }

    function cariInputPencarianHalaman() {
      var inputs = document.querySelectorAll("input[type='text'], input[type='search'], input:not([type])");
      for (var i = 0; i < inputs.length; i++) {
        var inp = inputs[i];
        if (inp.closest("#modal-quick-search-global, [id*='modal'], [id*='Modal']")) continue;
        var ph = String(inp.getAttribute("placeholder") || "");
        if (/sarimbit|cari/i.test(ph) && inp.offsetParent !== null) return inp;
      }
      return null;
    }

    function jalankanFilterSarimbit(namaSarimbit) {
      var targetNama = String(namaSarimbit || "").replace(/\.{2,}$/g, "").trim();
      if (!targetNama) return;

      // Jika sedang berada di tab/subpage lain pada index.html, kembali ke Rincian Customer dulu
      var subHost = document.getElementById("hmr-subpage-host");
      var subAktif = subHost && getComputedStyle(subHost).display !== "none";
      var selAwal = cariSelectSarimbit();
      var perluPindahTab = subAktif || (selAwal && selAwal.offsetParent === null);

      if (perluPindahTab) {
        var navBtn = Array.from(document.querySelectorAll("#hmr-mobile-bottom-bar button, #hmr-mobile-bottom-bar a, #main-sidebar button, #main-sidebar a"))
          .find(function (b) { return /customer/i.test(b.textContent || ""); });
        if (navBtn) {
          try { navBtn.click(); } catch (e) {}
        }
      }

      setTimeout(function () {
        var cocok = cariOpsiSarimbitCocok(targetNama);
        var labelTampil = targetNama;

        if (cocok) {
          var inpCari = cariInputPencarianHalaman();
          if (inpCari && inpCari.value) {
            inpCari.value = "";
            inpCari.dispatchEvent(new Event("input", { bubbles: true }));
          }
          cocok.sel.value = cocok.opt.value;
          cocok.sel.dispatchEvent(new Event("change", { bubbles: true }));
          cocok.sel.dispatchEvent(new Event("input", { bubbles: true }));
          labelTampil = String(cocok.opt.textContent || cocok.opt.value).trim();
        } else {
          var inp = cariInputPencarianHalaman();
          if (inp) {
            inp.value = targetNama;
            inp.dispatchEvent(new Event("input", { bubbles: true }));
            inp.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }

        try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) {}
        if (typeof window.showToast === "function") {
          window.showToast("🔍 Menampilkan orderan: " + labelTampil, "success");
        }
      }, perluPindahTab ? 180 : 10);
    }

    function apakahTombolTutup(targetEl, cardEl) {
      var cur = targetEl;
      while (cur && cur !== cardEl) {
        var txt = String(cur.textContent || "").trim();
        var oc = String(cur.getAttribute && cur.getAttribute("onclick") || "");
        if (
          cur.tagName === "BUTTON" ||
          /^[×x✕✖]$/i.test(txt) ||
          /tutup|close|hapus|dismiss|remove|hide/i.test(oc) ||
          (cur.classList && (cur.classList.contains("fa-xmark") || cur.classList.contains("fa-times")))
        ) {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    }

    function rapikanKartuNotif(card) {
      if (!card || card.nodeType !== 1) return;
      var teksKartu = String(card.textContent || "");
      if (!/(?:ready\s+hari\s+ini|ready\s+h\s*-\s*\d+|hari\s+ini)/i.test(teksKartu)) return;

      var isHariIni = /\bhari\s+ini\b/i.test(teksKartu);
      var leaves = [];
      card.querySelectorAll("div, span, p, strong, b, small").forEach(function (el) {
        if (el.children.length === 0) leaves.push(el);
      });

      var nameEl = null;
      leaves.forEach(function (el) {
        if (apakahTombolTutup(el, card)) return;
        var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
        if (!txt) return;

        if (DATE_RX.test(txt)) {
          if (isHariIni) {
            el.style.setProperty("display", "none", "important");
          } else {
            el.style.removeProperty("display");
          }
          return;
        }

        if (!nameEl && !STATUS_RX.test(txt) && /[a-z]/i.test(txt) && txt.length >= 2 && !/^\+\d+/.test(txt)) {
          nameEl = el;
        }
      });

      if (!nameEl) return;

      // Hapus kelas pemotong teks agar nama koleksi tampil utuh
      nameEl.classList.remove("truncate", "whitespace-nowrap", "text-ellipsis", "overflow-hidden");
      nameEl.classList.add("hmr-notif-nama-penuh");
      if (nameEl.parentElement && nameEl.parentElement !== card) {
        nameEl.parentElement.classList.remove("truncate", "whitespace-nowrap", "overflow-hidden");
        nameEl.parentElement.classList.add("hmr-notif-wrap-penuh");
      }

      var rawName = nameEl.getAttribute("data-hmr-raw-nama") || String(nameEl.textContent || "").replace(/\s+/g, " ").trim();
      nameEl.setAttribute("data-hmr-raw-nama", rawName);

      // Jika teks aslinya terpotong "..." dari JS, pulihkan nama utuh dari daftar opsi Sarimbit
      var namaUtuh = rawName;
      var cocok = cariOpsiSarimbitCocok(rawName);
      if (cocok) {
        var optTeks = String(cocok.opt.textContent || "").trim();
        if (optTeks && (rawName.indexOf("..") !== -1 || optTeks.length > rawName.length)) {
          namaUtuh = optTeks;
          if (nameEl.textContent.trim() !== namaUtuh) {
            nameEl.textContent = namaUtuh;
          }
        }
      }

      card.classList.add("hmr-notif-clickable");
      card.setAttribute("data-hmr-notif-sarimbit", namaUtuh);
      card.setAttribute("title", "Klik untuk filter: " + namaUtuh);

      if (card.getAttribute("data-hmr-notif-bound") !== "1") {
        card.setAttribute("data-hmr-notif-bound", "1");
        card.addEventListener("click", function (ev) {
          if (apakahTombolTutup(ev.target, card)) return;
          var target = card.getAttribute("data-hmr-notif-sarimbit") || "";
          if (!target) return;
          ev.preventDefault();
          ev.stopPropagation();
          jalankanFilterSarimbit(target);
        });
      }
    }

    function pindaiNotifJadwal() {
      var wadah = document.getElementById("wadah-notif-produksi");
      if (wadah) {
        var anak = Array.from(wadah.children);
        if (anak.length === 1 && anak[0].children.length > 1) {
          anak = Array.from(anak[0].children);
        }
        anak.forEach(rapikanKartuNotif);
        return;
      }

      // Fallback jika container notif punya ID berbeda
      document.querySelectorAll("div.fixed, [id*='notif']").forEach(function (box) {
        if (box.id === "toastContainer" || box.closest("header, main, nav")) return;
        if (!/(?:ready\s+hari\s+ini|ready\s+h\s*-\s*\d+)/i.test(box.textContent || "")) return;
        Array.from(box.children).forEach(rapikanKartuNotif);
      });
    }

    function mulaiPantauNotifJadwal() {
      pindaiNotifJadwal();
      if (document.body) {
        try {
          new MutationObserver(pindaiNotifJadwal).observe(document.body, {
            childList: true,
            subtree: true
          });
        } catch (e) {}
      }
      setTimeout(pindaiNotifJadwal, 500);
      setTimeout(pindaiNotifJadwal, 1500);
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mulaiPantauNotifJadwal);
    } else {
      mulaiPantauNotifJadwal();
    }
  })();
  /* NOTIF_JADWAL_SMART_END */



  /* SMOOTH_BOTTOM_BAR_SLIDER_START */
  (function () {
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
      if (!pakaiAnimasi) slider.classList.add("hmr-slider-no-anim");
      else slider.classList.remove("hmr-slider-no-anim");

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
      bar.classList.add("hmr-has-slider");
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
        new MutationObserver(function () {
          jadwalkanSinkron(true);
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
    var DETECTED_APK_MODAL_IDS = ["modalInfoTagihan","modal-ota-update-sarimbit"];
    var modeTabOwnerKa = "atur-id";
    var sedangSinkronKa = false;
    var abaikanMutasiSampai = 0;
    var timerObsKa = null;
    var timerPollingApk = [];
    var apkSudahDipicu = false;
    var dockedApk = null; // { el, parent, nextSibling, origStyle }

    function isOwnerAktif() {
      if (document.body && document.body.classList.contains("aks-is-owner")) return true;
      try {
        var raw = localStorage.getItem("sarimbit_akses_cache");
        var a = raw ? JSON.parse(raw) : null;
        return Boolean(a && String(a.role || "").trim().toLowerCase() === "owner" && a.aktif === true && a.kode_akses);
      } catch (e) {
        return false;
      }
    }

    function getBarButtons(bar) {
      if (!bar) return [];
      return Array.from(bar.children).filter(function (c) {
        return c && c.id !== "hmr-mobile-bar-slider";
      });
    }

    function cariJudulKelolaAkses() {
      var list = document.querySelectorAll("h1, h2, h3");
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        var t = String(el.textContent || "").replace(/\s+/g, " ").trim();
        if (/^kelola\s+akses\s+tim$/i.test(t) && el.offsetParent !== null && el.getBoundingClientRect().height > 0) {
          return el;
        }
      }
      return null;
    }

    function cariPageRootDariJudul(elJudul) {
      if (!elJudul) return null;
      var cur = elJudul.parentElement;
      var best = cur;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (cur.tagName === "MAIN") break;
        var txt = String(cur.textContent || "");
        if (/sistem\s*&\s*pengaturan|cari\s+nama,\s*wa,\s*atau\s*sarimbit/i.test(txt)) break;
        best = cur;
        if (
          (/data\s+pertama\s+kali\s+masuk|riwayat\s+masuk\s*(&|dan)?\s*keluar/i.test(txt)) &&
          (/akses\s+menu|rincian\s+izin\s+akses|total\s+id/i.test(txt))
        ) {
          if (cur.parentElement && (cur.parentElement === document.body || cur.parentElement.tagName === "MAIN")) {
            return cur;
          }
        }
        cur = cur.parentElement;
      }
      return best;
    }

    function getAncestors(el, stopAt) {
      var arr = [];
      var cur = el;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        arr.push(cur);
        if (cur === stopAt) break;
        cur = cur.parentElement;
      }
      return arr;
    }

    function findLCA(elA, elB, stopAt) {
      if (!elA || !elB) return null;
      var ancA = getAncestors(elA, stopAt);
      var ancB = getAncestors(elB, stopAt);
      for (var i = 0; i < ancA.length; i++) {
        if (ancB.indexOf(ancA[i]) !== -1) return ancA[i];
      }
      return null;
    }

    function cariElemenTeks(root, regex, semua) {
      if (!root) return semua ? [] : null;
      var hasil = [];
      var nodes = root.querySelectorAll("h1, h2, h3, h4, th, div, span, p, strong");
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (el.closest("#owner-ka-inline-update-host")) continue;
        if (el.children.length > 2) continue;
        var t = String(el.textContent || "").replace(/\s+/g, " ").trim();
        if (regex.test(t)) {
          if (!semua) return el;
          hasil.push(el);
        }
      }
      return semua ? hasil : null;
    }

    function cariTombolKelolaPembaruan(pageRoot) {
      if (!pageRoot) return null;
      var btns = pageRoot.querySelectorAll("button, a");
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        if (b.closest("#owner-ka-inline-update-host")) continue;
        var t = String(b.textContent || "").replace(/\s+/g, " ").trim();
        if (/kelola\s+pembaruan|update\s+apk|cek\s+apk/i.test(t)) {
          return b;
        }
      }
      return null;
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

    function pastikanHostUpdateInline(sectionsRoot, headerChild) {
      var host = document.getElementById("owner-ka-inline-update-host");
      if (!host) {
        host = document.createElement("div");
        host.id = "owner-ka-inline-update-host";
      }
      if (sectionsRoot && host.parentElement !== sectionsRoot) {
        if (headerChild && headerChild.parentElement === sectionsRoot && headerChild.nextSibling) {
          sectionsRoot.insertBefore(host, headerChild.nextSibling);
        } else {
          sectionsRoot.appendChild(host);
        }
      }
      return host;
    }

    function bersihkanPollingApk() {
      for (var i = 0; i < timerPollingApk.length; i++) {
        clearTimeout(timerPollingApk[i]);
      }
      timerPollingApk = [];
    }

    function apakahModalUpdateApk(el, pageRoot) {
      if (!el || el.nodeType !== 1) return false;
      var tag = String(el.tagName || "").toUpperCase();
      if (
        tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "SPAN" ||
        tag === "I" || tag === "LABEL" || tag === "SCRIPT" || tag === "STYLE" ||
        tag === "NAV" || tag === "HEADER" || tag === "ASIDE" || tag === "MAIN" ||
        tag === "BODY" || tag === "HTML"
      ) {
        return false;
      }
      if (
        el.id === "hmr-subpage-host" ||
        el.id === "hmr-mobile-bottom-bar" ||
        el.id === "toastContainer" ||
        el.id === "sidebar-overlay" ||
        el.id === "main-sidebar" ||
        el.id === "modal-quick-search-global" ||
        el.id === "owner-ka-inline-update-host" ||
        el === pageRoot
      ) {
        return false;
      }
      if (pageRoot && el.contains(pageRoot)) return false;
      if (DETECTED_APK_MODAL_IDS.indexOf(el.id) !== -1) return true;

      var idCls = (el.id || "") + " " + (typeof el.className === "string" ? el.className : "");
      var isOverlay = el.classList.contains("fixed") || /\bmodal\b|dialog|overlay/i.test(idCls) || getComputedStyle(el).position === "fixed";
      if (!isOverlay) return false;
      if (!el.querySelector("h1, h2, h3, h4, input, textarea, select, button")) return false;

      if (/(?:modal|dialog|panel|popup|overlay).*(?:pembaruan|update|ota|apk)|(?:pembaruan|update|ota|apk).*(?:modal|dialog|panel|popup|overlay)/i.test(idCls)) {
        return true;
      }

      var txt = String(el.textContent || "");
      return /kelola\s+pembaruan|pembaruan\s+aplikasi|versi\s+apk|rilis\s+pembaruan|jalur\s+uji\s+coba|cek\s+update\s+sekarang|link\s+apk|catatan\s+rilis/i.test(txt);
    }

    function cariModalUpdateApk(pageRoot) {
      if (dockedApk && dockedApk.el && document.contains(dockedApk.el)) return dockedApk.el;

      for (var d = 0; d < DETECTED_APK_MODAL_IDS.length; d++) {
        var byId = document.getElementById(DETECTED_APK_MODAL_IDS[d]);
        if (byId && apakahModalUpdateApk(byId, pageRoot)) return byId;
      }

      var kandidat = document.querySelectorAll("div.fixed, section.fixed, [role='dialog'], [id*='modal'], [id*='Modal'], [id*='pembaruan'], [id*='Pembaruan'], [id*='ota'], [id*='OTA'], [id*='apk'], [id*='APK']");
      for (var i = 0; i < kandidat.length; i++) {
        if (apakahModalUpdateApk(kandidat[i], pageRoot)) return kandidat[i];
      }
      return null;
    }

    function sembunyikanTombolTutupDalamDock(modalEl) {
      if (!modalEl) return;
      modalEl.querySelectorAll("button").forEach(function (btn) {
        if (btn.classList.contains("hmr-inline-hide-close")) return;
        var txt = String(btn.textContent || "").replace(/\s+/g, " ").trim();
        var oc = String(btn.getAttribute("onclick") || "");
        var hasCloseIcon = Boolean(btn.querySelector(".fa-xmark, .fa-times"));
        if (
          /^(?:tutup|close|batal|×|x|✕)$/i.test(txt) ||
          (hasCloseIcon && txt === "") ||
          (/tutup|close/i.test(oc) && !/simpan|rilis|cek|update|kirim|terbit/i.test(txt))
        ) {
          btn.classList.add("hmr-inline-hide-close");
        }
      });
    }

    function dockModalKeInline(modalEl, host) {
      if (!modalEl || !host) return false;
      // Idempotent: jangan ubah ulang DOM/style jika sudah terpasang rapi
      if (
        modalEl.getAttribute("data-hmr-docked") === "1" &&
        modalEl.parentElement === host &&
        modalEl.classList.contains("hmr-inline-apk-docked") &&
        !modalEl.classList.contains("hidden") &&
        !modalEl.classList.contains("hmr-ka-tab-hidden")
      ) {
        return true;
      }

      abaikanMutasiSampai = Date.now() + 300;
      if (!dockedApk || dockedApk.el !== modalEl) {
        dockedApk = {
          el: modalEl,
          parent: modalEl.parentElement,
          nextSibling: modalEl.nextSibling,
          origStyle: modalEl.getAttribute("style") || ""
        };
      }
      if (modalEl.parentElement !== host) {
        host.appendChild(modalEl);
      }
      modalEl.setAttribute("data-hmr-docked", "1");
      modalEl.classList.remove("hidden", "hmr-ka-tab-hidden");
      modalEl.classList.add("hmr-inline-apk-docked");
      modalEl.style.setProperty("position", "static", "important");
      modalEl.style.setProperty("inset", "auto", "important");
      modalEl.style.setProperty("display", "block", "important");
      modalEl.style.setProperty("width", "100%", "important");
      modalEl.style.setProperty("height", "auto", "important");
      modalEl.style.setProperty("min-height", "0", "important");
      modalEl.style.setProperty("max-height", "none", "important");
      modalEl.style.setProperty("padding", "0", "important");
      modalEl.style.setProperty("margin", "0", "important");
      modalEl.style.setProperty("background", "transparent", "important");
      modalEl.style.setProperty("background-color", "transparent", "important");
      modalEl.style.setProperty("backdrop-filter", "none", "important");
      modalEl.style.setProperty("-webkit-backdrop-filter", "none", "important");
      modalEl.style.setProperty("z-index", "1", "important");
      modalEl.style.setProperty("opacity", "1", "important");
      modalEl.style.setProperty("visibility", "visible", "important");
      modalEl.style.setProperty("pointer-events", "auto", "important");
      sembunyikanTombolTutupDalamDock(modalEl);
      return true;
    }

    function pulihkanModalDocked() {
      bersihkanPollingApk();
      if (!dockedApk || !dockedApk.el) return;
      var el = dockedApk.el;
      el.removeAttribute("data-hmr-docked");
      el.classList.remove("hmr-inline-apk-docked");
      el.querySelectorAll(".hmr-inline-hide-close").forEach(function (b) {
        b.classList.remove("hmr-inline-hide-close");
      });
      if (dockedApk.origStyle) el.setAttribute("style", dockedApk.origStyle);
      else el.removeAttribute("style");
      el.classList.add("hidden");
      try {
        if (dockedApk.parent && document.contains(dockedApk.parent)) {
          if (dockedApk.nextSibling && dockedApk.nextSibling.parentElement === dockedApk.parent) {
            dockedApk.parent.insertBefore(el, dockedApk.nextSibling);
          } else {
            dockedApk.parent.appendChild(el);
          }
        }
      } catch (e) {}
      dockedApk = null;
      apkSudahDipicu = false;
    }

    function tangkapDanDockOverlayBaru(sebelumVis, pageRoot, host) {
      if (modeTabOwnerKa !== "update-apk") return false;
      var m = cariModalUpdateApk(pageRoot);
      if (!m) {
        var baruVis = Array.from(document.querySelectorAll("div.fixed, section.fixed, [role='dialog'], [id*='modal'], [id*='Modal']")).find(function (el) {
          if (sebelumVis && sebelumVis.has(el)) return false;
          var tag = String(el.tagName || "").toUpperCase();
          if (tag === "BUTTON" || tag === "A" || tag === "NAV" || tag === "HEADER" || tag === "ASIDE") return false;
          if (
            el.id === "hmr-subpage-host" ||
            el.id === "sidebar-overlay" ||
            el.id === "main-sidebar" ||
            el.id === "modal-quick-search-global" ||
            el.id === "hmr-mobile-bottom-bar" ||
            el.id === "toastContainer" ||
            el.id === "owner-ka-inline-update-host" ||
            el === pageRoot ||
            (pageRoot && el.contains(pageRoot))
          ) {
            return false;
          }
          var cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden" || el.classList.contains("hidden")) return false;
          return Boolean(el.querySelector("h1, h2, h3, h4, input, textarea, select, button"));
        });
        if (baruVis) m = baruVis;
      }
      if (m) {
        dockModalKeInline(m, host);
        aktifkanScrollBebas(pageRoot);
        bersihkanPollingApk();
        return true;
      }
      return false;
    }

    function tampilkanPanelUpdateApkInline(pageRoot, sectionsRoot, headerChild) {
      var host = pastikanHostUpdateInline(sectionsRoot, headerChild);
      host.classList.remove("hmr-ka-tab-hidden");

      // Jika sudah pernah di-dock dan masih ada di DOM, langsung tampilkan
      if (dockedApk && dockedApk.el && document.contains(dockedApk.el)) {
        dockModalKeInline(dockedApk.el, host);
        return;
      }

      if (!apkSudahDipicu) {
        apkSudahDipicu = true;
        var btnApk = cariTombolKelolaPembaruan(pageRoot);
        if (btnApk) {
          var sebelumVis = new Set(
            Array.from(document.querySelectorAll("div.fixed, section.fixed, [role='dialog'], [id*='modal'], [id*='Modal']")).filter(function (el) {
              var cs = getComputedStyle(el);
              return cs.display !== "none" && cs.visibility !== "hidden" && !el.classList.contains("hidden");
            })
          );

          try { btnApk.click(); } catch (e) {}

          // Tangkap segera di tick yang sama (sebelum browser render frame) tanpa MutationObserver
          if (!tangkapDanDockOverlayBaru(sebelumVis, pageRoot, host)) {
            bersihkanPollingApk();
            [30, 120, 300, 650, 1100].forEach(function (delay) {
              var tid = setTimeout(function () {
                if (modeTabOwnerKa !== "update-apk") return;
                tangkapDanDockOverlayBaru(sebelumVis, pageRoot, host);
              }, delay);
              timerPollingApk.push(tid);
            });
          }
          return;
        }
      }

      var modalAda = cariModalUpdateApk(pageRoot);
      if (modalAda) {
        dockModalKeInline(modalAda, host);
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

    function rapikanTombolHeader(headerEl, tabName) {
      if (!headerEl) return;
      headerEl.querySelectorAll("button, a").forEach(function (btn) {
        if (btn.closest("#owner-ka-inline-update-host")) return;
        var t = String(btn.textContent || "").replace(/\s+/g, " ").trim();
        if (/kelola\s+pembaruan|update\s+apk|cek\s+apk/i.test(t)) {
          setBtnForceHide(btn, true);
        } else if (/tambah\s+id/i.test(t)) {
          setBtnForceHide(btn, tabName !== "atur-id");
        } else if (/^sinkron$/i.test(t)) {
          setBtnForceHide(btn, tabName === "update-apk");
        }
      });
    }

    function klasifikasiDanTampilkan(container, refs, tabName, kedalaman) {
      if (!container || kedalaman > 5) return;
      var anak = Array.from(container.children);
      anak.forEach(function (ch) {
        if (!ch || ch.id === "owner-ka-inline-update-host") return;
        if (ch.tagName === "SCRIPT" || ch.tagName === "STYLE" || ch.tagName === "LINK") return;

        var hasJudul = Boolean(refs.elJudul && ch.contains(refs.elJudul));
        var hasStats = Boolean(refs.elStats && ch.contains(refs.elStats));
        var hasRiwayat = Boolean(
          (refs.elPertama && ch.contains(refs.elPertama)) ||
          (refs.elRiwayat && ch.contains(refs.elRiwayat))
        );
        var hasAturId = refs.elAturIdList.some(function (a) { return ch.contains(a); });

        var jumlahJenis = (hasJudul ? 1 : 0) + (hasStats ? 1 : 0) + (hasRiwayat ? 1 : 0) + (hasAturId ? 1 : 0);
        if (jumlahJenis > 1) {
          setVis(ch, true);
          klasifikasiDanTampilkan(ch, refs, tabName, kedalaman + 1);
          return;
        }

        if (hasJudul) {
          setVis(ch, true);
          rapikanTombolHeader(ch, tabName);
          return;
        }
        if (hasStats) {
          setVis(ch, tabName === "atur-id");
          return;
        }
        if (hasRiwayat) {
          setVis(ch, tabName === "riwayat");
          return;
        }
        if (hasAturId) {
          setVis(ch, tabName === "atur-id");
          return;
        }

        var txt = String(ch.textContent || "");
        if (/data\s+pertama\s+kali\s+masuk|riwayat\s+masuk\s*(&|dan)?\s*keluar/i.test(txt)) {
          setVis(ch, tabName === "riwayat");
        } else {
          setVis(ch, tabName === "atur-id");
        }
      });
    }

    function sinkronStatusAktifBar(tabName) {
      var bar = document.getElementById("hmr-mobile-bottom-bar");
      if (!bar) return;
      getBarButtons(bar).forEach(function (btn) {
        if (btn.getAttribute("data-owner-ka-btn") === "1") {
          var aktif = btn.getAttribute("data-owner-ka-tab") === tabName;
          btn.classList.toggle("active", aktif);
          btn.classList.toggle("is-active", aktif);
        } else {
          btn.classList.remove("active", "is-active");
        }
      });
    }

    function terapkanTabKelolaAkses(tabName, perluScrollAtas) {
      modeTabOwnerKa = tabName;
      var elJudul = cariJudulKelolaAkses();
      if (!elJudul) return;
      var pageRoot = cariPageRootDariJudul(elJudul);
      if (!pageRoot) return;

      sedangSinkronKa = true;
      abaikanMutasiSampai = Date.now() + 250;
      try {
        aktifkanScrollBebas(pageRoot);

        var elPertama = cariElemenTeks(pageRoot, /^data\s+pertama\s+kali\s+masuk$/i, false);
        var elRiwayat = cariElemenTeks(pageRoot, /^riwayat\s+masuk\s*(&|dan)?\s*keluar/i, false);
        var elStats = cariElemenTeks(pageRoot, /^total\s+id$/i, false);
        var elAturIdList = cariElemenTeks(pageRoot, /^(?:rincian\s+izin\s+akses|akses\s+menu)$/i, true);

        var elRiwayatUtama = elRiwayat || elPertama;
        var elAturUtama = elAturIdList[0] || null;
        var sectionsRoot =
          findLCA(elRiwayatUtama, elAturUtama, pageRoot) ||
          findLCA(elJudul, elRiwayatUtama, pageRoot) ||
          findLCA(elJudul, elAturUtama, pageRoot) ||
          pageRoot;

        var refs = {
          elJudul: elJudul,
          elStats: elStats,
          elPertama: elPertama,
          elRiwayat: elRiwayat,
          elAturIdList: elAturIdList
        };

        rapikanTombolHeader(pageRoot, tabName);
        klasifikasiDanTampilkan(sectionsRoot, refs, tabName, 0);

        var headerChild = Array.from(sectionsRoot.children).find(function (c) {
          return c.contains(elJudul);
        }) || null;

        if (tabName === "update-apk") {
          tampilkanPanelUpdateApkInline(pageRoot, sectionsRoot, headerChild);
        } else {
          bersihkanPollingApk();
          var host = document.getElementById("owner-ka-inline-update-host");
          if (host) host.classList.add("hmr-ka-tab-hidden");
        }

        sinkronStatusAktifBar(tabName);

        if (perluScrollAtas) {
          var sc = pageRoot.closest("main") || window;
          try {
            if (sc === window) window.scrollTo({ top: 0, behavior: "smooth" });
            else sc.scrollTo({ top: 0, behavior: "smooth" });
          } catch (e) {}
        }
      } finally {
        abaikanMutasiSampai = Date.now() + 250;
        sedangSinkronKa = false;
      }
    }

    function pulihkanSaatKeluarKelolaAkses() {
      sedangSinkronKa = true;
      abaikanMutasiSampai = Date.now() + 250;
      try {
        pulihkanModalDocked();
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
        abaikanMutasiSampai = Date.now() + 250;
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
      var bar = document.getElementById("hmr-mobile-bottom-bar");
      if (!bar) return;

      var elJudul = isOwnerAktif() ? cariJudulKelolaAkses() : null;
      var sedangModeKa = bar.getAttribute("data-owner-ka-mode") === "1";

      if (elJudul) {
        if (!sedangModeKa) {
          sedangSinkronKa = true;
          abaikanMutasiSampai = Date.now() + 250;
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
            abaikanMutasiSampai = Date.now() + 250;
            sedangSinkronKa = false;
          }
          terapkanTabKelolaAkses(modeTabOwnerKa, false);
        } else if (modeTabOwnerKa !== "update-apk") {
          terapkanTabKelolaAkses(modeTabOwnerKa, false);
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

    function mulaiPantauBarOwner() {
      sinkronBarKelolaAksesOwner();
      if (document.body) {
        try {
          new MutationObserver(jadwalkanSinkronKa).observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class"]
          });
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

})();
