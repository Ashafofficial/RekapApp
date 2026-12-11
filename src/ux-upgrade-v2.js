(function () {
  if (window.__hmrUxUpgradeV2Loaded) return;
  window.__hmrUxUpgradeV2Loaded = true;

  const isIndexPage = /\/$|index\.html$/i.test(location.pathname) || !!document.getElementById('page-order');
  const expandedSlipRows = new Set();
  let slipObserver = null;
  let slipRebuildTimer = null;

  function rp(n) {
    return 'Rp ' + (Math.round(Number(n) || 0)).toLocaleString('id-ID');
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  // =========================================================================
  // 1. BILAH NAVIGASI BAWAH (BOTTOM BAR) KHUSUS HP DI INDEX.HTML
  // =========================================================================
  function deteksiTabAktifIndex() {
    const activePage = document.querySelector('.page.active');
    if (!activePage || !activePage.id) return 'order';
    const id = activePage.id.replace(/^page-/, '');
    if (id === 'order' || id === 'slip' || id === 'rekap') return id;
    return 'more';
  }

  function sinkronBottomBarAktif() {
    const bar = document.getElementById('hmr-mobile-bottom-bar');
    if (!bar) return;
    const aktif = deteksiTabAktifIndex();
    bar.querySelectorAll('.hmr-bb-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.bbTab === aktif);
    });
  }

  function pasangBottomBarMobile() {
    if (!isIndexPage || document.getElementById('hmr-mobile-bottom-bar') || !document.body) return;

    const nav = document.createElement('nav');
    nav.id = 'hmr-mobile-bottom-bar';
    nav.setAttribute('aria-label', 'Navigasi Cepat');
    nav.innerHTML = `
      <button type="button" class="hmr-bb-item" data-bb-tab="order" onclick="klikBottomBarHmr('order')">
        <i class="fa-solid fa-cart-plus"></i>
        <span>Order</span>
      </button>
      <button type="button" class="hmr-bb-item" data-bb-tab="slip" onclick="klikBottomBarHmr('slip')">
        <i class="fa-solid fa-users"></i>
        <span>Customer</span>
      </button>
      <button type="button" class="hmr-bb-item" data-bb-tab="rekap" onclick="klikBottomBarHmr('rekap')">
        <i class="fa-solid fa-layer-group"></i>
        <span>Rekap</span>
      </button>
      <button type="button" class="hmr-bb-item" data-bb-tab="more" onclick="klikBottomBarHmr('more')">
        <i class="fa-solid fa-bars"></i>
        <span>Lainnya</span>
      </button>
    `;
    document.body.appendChild(nav);

    window.klikBottomBarHmr = function (tab) {
      if (tab === 'more') {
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

      // Tutup sidebar jika sedang terbuka
      const aside = document.getElementById('main-sidebar');
      const overlay = document.getElementById('sidebar-overlay');
      if (aside && !aside.classList.contains('-translate-x-full')) {
        aside.classList.add('-translate-x-full');
        if (overlay) overlay.classList.add('hidden');
      }

      if (typeof window.switchTab === 'function') {
        window.switchTab(tab);
      }
      setTimeout(sinkronBottomBarAktif, 50);
    };

    if (typeof window.switchTab === 'function' && !window.switchTab.__bbHooked) {
      const origSwitch = window.switchTab;
      window.switchTab = function () {
        const res = origSwitch.apply(this, arguments);
        setTimeout(sinkronBottomBarAktif, 30);
        return res;
      };
      window.switchTab.__bbHooked = true;
    }

    sinkronBottomBarAktif();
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

    // Fallback membaca langsung dari elemen DOM baris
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

  function terapkanKartuRingkasSlip() {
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
    if (typeof orderData !== 'undefined' && Array.isArray(orderData) && orderData.length) {
      qsCacheOrders = orderData;
    }
    if (typeof masterData !== 'undefined' && Array.isArray(masterData) && masterData.length) {
      qsCacheMaster = masterData;
    }
    if ((!qsCacheOrders.length || !qsCacheMaster.length) && !qsLoadedFromDb && typeof dbLokal !== 'undefined') {
      qsLoadedFromDb = true;
      try {
        if (!dbLokal.isOpen()) await dbLokal.open();
        if (!qsCacheOrders.length && dbLokal.orders) qsCacheOrders = await dbLokal.orders.toArray();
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
    modal.onclick = function (e) {
      if (e.target === modal) tutupQuickSearch();
    };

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

        <div id="hasil-quick-search-global" class="p-3.5 overflow-y-auto space-y-3 flex-1 custom-scrollbar">
          <div class="py-10 text-center text-xs font-semibold text-slate-400">
            Ketik minimal 2 huruf untuk mencari lintas Customer, Master Barang, dan Rekap Sarimbit.
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  function pasangTombolQuickSearch() {
    if (document.getElementById('hmr-quick-search-btn') || !document.body) return;
    const btn = document.createElement('button');
    btn.id = 'hmr-quick-search-btn';
    btn.type = 'button';
    btn.title = 'Pencarian Cepat Lintas Menu (Cmd+K / Ctrl+K)';
    btn.onclick = () => window.bukaQuickSearch();
    btn.innerHTML = '<i class="fa-solid fa-magnifying-glass text-blue-600 text-xs"></i><span class="hidden sm:inline">Cari Cepat</span>';
    document.body.appendChild(btn);

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        window.bukaQuickSearch();
      } else if (e.key === 'Escape') {
        window.tutupQuickSearch();
      }
    });
  }

  window.bukaQuickSearch = async function () {
    buatModalQuickSearch();
    const m = document.getElementById('modal-quick-search-global');
    const inp = document.getElementById('input-quick-search-global');
    if (m) m.classList.remove('hidden');
    await siapkanDataQuickSearch();
    if (inp) {
      inp.focus();
      inp.select();
    }
    window.jalankanQuickSearchGlobal();
  };

  window.tutupQuickSearch = function () {
    document.getElementById('modal-quick-search-global')?.classList.add('hidden');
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
          // Otomatis buka kartu hasil pertama di HP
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
      wadah.innerHTML = '<div class="py-10 text-center text-xs font-semibold text-slate-400">Ketik minimal 2 huruf: nama customer, nomor WA, nama sarimbit, atau produk...</div>';
      return;
    }

    // 1. Cari Customer / Invoice
    const grupCust = new Map();
    qsCacheOrders.forEach(o => {
      if (!o || o.syncstatus === -1) return;
      const nama = String(o.customer || '');
      const telp = String(o.telepon || o.telp || '');
      const srm = String(o.sarimbit || '');
      if (nama.toLowerCase().includes(q) || telp.toLowerCase().includes(q) || srm.toLowerCase().includes(q)) {
        const idc = String(o.idcustomer || o.idCustomer || o.id || nama);
        if (!grupCust.has(idc)) {
          grupCust.set(idc, { idc, nama, telp, toko: o.toko || '', srmSet: new Set(), pcs: 0 });
        }
        const g = grupCust.get(idc);
        g.pcs += Number(o.jumlah) || 0;
        if (srm) g.srmSet.add(srm);
      }
    });
    const listCust = Array.from(grupCust.values()).slice(0, 8);

    // 2. Cari Koleksi Sarimbit (Rekap)
    const srmSetAll = new Set();
    qsCacheOrders.forEach(o => { if (o && o.sarimbit && String(o.sarimbit).toLowerCase().includes(q)) srmSetAll.add(String(o.sarimbit).trim()); });
    qsCacheMaster.forEach(m => { if (m && m.sarimbit && String(m.sarimbit).toLowerCase().includes(q)) srmSetAll.add(String(m.sarimbit).trim()); });
    const listSrm = Array.from(srmSetAll).sort().slice(0, 6);

    // 3. Cari Master Barang
    const listMaster = qsCacheMaster.filter(m => {
      if (!m) return false;
      const gabungan = [m.sarimbit, m.barang, m.warna, m.size, m.pusat].join(' ').toLowerCase();
      return gabungan.includes(q);
    }).slice(0, 8);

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
              return `<button type="button" onclick="lompatDariQuickSearch('rekap', '${sJs}')" class="px-3 py-1.5 rounded-full bg-ind50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-[11px] font-black transition-all">${esc(s)}</button>`;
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
      html = '<div class="py-10 text-center text-xs font-bold text-slate-400">Tidak ditemukan data yang cocok dengan "' + esc(qRaw) + '".</div>';
    }
    wadah.innerHTML = html;
  };

  function cekLompatanDariHalamanLain() {
    if (!isIndexPage) return;
    try {
      const raw = sessionStorage.getItem('hmr_qs_jump');
      if (!raw) return;
      sessionStorage.removeItem('hmr_qs_jump');
      const j = JSON.parse(raw);
      if (j && j.tipe && j.nilai) {
        setTimeout(() => window.lompatDariQuickSearch(j.tipe, j.nilai), 700);
      }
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
})();
