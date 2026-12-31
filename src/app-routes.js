/* HMR_APP_ROUTES_V1 - Jembatan Navigasi Multi-Halaman & Sinkronisasi Lokal */
(function () {
  if (window.__HMR_APP_ROUTES_READY__) return;
  window.__HMR_APP_ROUTES_READY__ = true;

  // Peta lengkap nama tab -> file HTML tujuan
  const PAGE_MAP = {
    order: 'index.html',
    master: 'master-barang.html',
    rekap: 'rekap-barang.html',
    slip: 'rincian-customer.html',
    unduhnota: 'unduh-nota.html',
    dashboardsumber: 'sumber.html',
    notif: 'log-aktivitas.html',
    pengaturan: 'pengaturan.html',
    kelolaakses: 'kelola-akses.html',
    dashboard: 'dashboard.html',
    logistik: 'logistik.html',
    'resi-marketplace': 'resi-marketplace.html',
    resimarketplace: 'resi-marketplace.html',
    pembukuan: 'pembukuan.html',
    datadouble: 'datadouble.html',
    stoksacha: 'stok-sacha.html'
  };

  // Daftar menu yang SUDAH resmi dipisah menjadi file HTML tersendiri (diisi bertahap per fase)
  const SPLIT_ACTIVE = {
    master: 'master-barang.html',
    rekap: 'rekap-barang.html',
    slip: 'rincian-customer.html',
    unduhnota: 'unduh-nota.html',
    dashboardsumber: 'sumber.html',
    notif: 'log-aktivitas.html',
    pengaturan: 'pengaturan.html',
    kelolaakses: 'kelola-akses.html',
    dashboard: 'dashboard.html',
    logistik: 'logistik.html',
    'resi-marketplace': 'resi-marketplace.html',
    resimarketplace: 'resi-marketplace.html',
    pembukuan: 'pembukuan.html',
    datadouble: 'datadouble.html',
    stoksacha: 'stok-sacha.html'
  };

  window.HMR_PAGE_MAP = PAGE_MAP;
  window.HMR_SPLIT_ACTIVE = SPLIT_ACTIVE;

  function getCurrentFile() {
    try {
      const p = (location.pathname || '').split('/').pop();
      return p || 'index.html';
    } catch (e) {
      return 'index.html';
    }
  }

  function isMobileFast() {
    try {
      return window.innerWidth < 768 || (window.__hmrIsMobileHp && window.__hmrIsMobileHp());
    } catch (e) {
      return false;
    }
  }

  function goUrlFast(url) {
    if (!url) return;
    try {
      if (typeof window.simpanMemoriTampilanKeSesi === 'function') window.simpanMemoriTampilanKeSesi();
    } catch (e) {}
    // Pindah instan 0ms tanpa jeda buatan fade-keluar di Desktop maupun HP
    try {
      if (window.self !== window.top && window.parent && typeof window.parent.bukaSubpageHmr === 'function') {
        window.parent.bukaSubpageHmr(url);
        return;
      }
      if (window.self === window.top && window.__hmrSpaHost && typeof window.bukaSubpageHmr === 'function') {
        window.bukaSubpageHmr(url);
        return;
      }
    } catch (e) {}
    window.location.href = url;
  }

  window.hmrNavigasiMenu = function (menuKey, queryStr) {
    const key = String(menuKey || '').trim();
    if (!key) return;
    if (key === 'unduhnota' && !isMobileFast()) {
      if (typeof window.showToast === 'function') window.showToast('📱 Menu Unduh Nota khusus untuk HP Android.');
      return;
    }
    if (typeof window.cekIzinMenu === 'function' && !window.cekIzinMenu(key)) {
      if (typeof window.showToast === 'function') window.showToast('⛔ Menu ini tidak tersedia untuk ID akses Anda.');
      return;
    }
    const curFile = getCurrentFile();
    const qs = queryStr ? (queryStr.startsWith('?') ? queryStr : '?' + queryStr) : '';

    // Jika menu ini sudah punya file HTML sendiri yang aktif
    if (SPLIT_ACTIVE[key]) {
      const targetFile = SPLIT_ACTIVE[key];
      if (curFile === targetFile && !qs) return;
      goUrlFast(targetFile + qs);
      return;
    }

    // Jika menu masih menjadi tab di dalam index.html
    const localEl = document.getElementById('page-' + key);
    if (localEl && typeof window.__hmrSwitchTabAsli === 'function') {
      window.__hmrSwitchTabAsli(key);
      return;
    }
    if (curFile !== 'index.html') {
      goUrlFast('index.html?tab=' + encodeURIComponent(key) + (qs ? '&' + qs.slice(1) : ''));
    }
  };

  // Jembatan BroadcastChannel + localStorage agar perubahan data di 1 halaman langsung diketahui halaman lain
  let bc = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') bc = new BroadcastChannel('hmr_sarimbit_sync_v1');
  } catch (e) {}

  window.hmrSiarkanSyncLokal = function (tabel, aksi) {
    const payload = { tabel: tabel || 'all', aksi: aksi || 'update', ts: Date.now(), from: getCurrentFile() };
    try { if (bc) bc.postMessage(payload); } catch (e) {}
    try { localStorage.setItem('hmr_last_local_mutation_v1', JSON.stringify(payload)); } catch (e) {}
  };

  function terimaSinyalSync(payload) {
    if (!payload || !payload.ts) return;
    try {
      window.dispatchEvent(new CustomEvent('hmr-local-data-changed', { detail: payload }));
    } catch (e) {}
  }

  if (bc) {
    bc.onmessage = function (ev) { terimaSinyalSync(ev && ev.data); };
  }
  window.addEventListener('storage', function (ev) {
    if (ev.key === 'hmr_last_local_mutation_v1' && ev.newValue) {
      try { terimaSinyalSync(JSON.parse(ev.newValue)); } catch (e) {}
    }
  });

  // Bungkus switchTab secara aman agar panggilan lama (sidebar, Cari Cepat, notif) otomatis mendukung halaman terpisah
  function pasangHookSwitchTab() {
    if (typeof window.switchTab !== 'function') {
      const fallbackSwitch = function (t) {
        const key = String(t || '').trim();
        if (!key) return;
        const localEl = document.getElementById('page-' + key);
        if (localEl && localEl.classList.contains('active')) return;
        window.hmrNavigasiMenu(key);
      };
      fallbackSwitch.__hmrRouteWrapped = true;
      window.switchTab = fallbackSwitch;
      return;
    }
    if (!window.switchTab.__hmrRouteWrapped) {
      const orig = window.switchTab;
      window.__hmrSwitchTabAsli = orig;
      const wrapped = function (t, opsi) {
        const key = String(t || '').trim();
        if (SPLIT_ACTIVE[key]) {
          window.hmrNavigasiMenu(key);
          return;
        }
        const localEl = document.getElementById('page-' + key);
        if (!localEl && PAGE_MAP[key]) {
          window.hmrNavigasiMenu(key);
          return;
        }
        return orig.apply(this, arguments);
      };
      wrapped.__hmrRouteWrapped = true;
      window.switchTab = wrapped;
    }
  }

  function tanganiQueryAwal() {
    const curFile = getCurrentFile();
    if (curFile !== 'index.html') return;
    try {
      const sp = new URLSearchParams(location.search);
      const tabReq = sp.get('tab');
      if (tabReq && document.getElementById('page-' + tabReq) && typeof window.switchTab === 'function') {
        setTimeout(function () { window.switchTab(tabReq, { paksaRender: true }); }, 120);
      }
      const editReq = sp.get('edit');
      if (editReq && !window.__hmrAutoEditTriggered) {
        window.__hmrAutoEditTriggered = editReq;
        window.__hmrPendingEditOrderId = editReq;
        let tries = 0;
        const tmr = setInterval(function () {
          tries++;
          if (typeof window.editOrderan === 'function' && typeof orderData !== 'undefined' && Array.isArray(orderData) && orderData.length > 0) {
            clearInterval(tmr);
            window.editOrderan(editReq);
            try { history.replaceState(null, '', 'index.html'); } catch (e) {}
          } else if (tries > 40) {
            clearInterval(tmr);
          }
        }, 200);
      }
    } catch (e) {}
  }

  // Init awal segera pada semua halaman (termasuk index.html) agar klik dini switchTab tidak pernah gagal
  pasangHookSwitchTab();
  document.addEventListener('DOMContentLoaded', function () {
    pasangHookSwitchTab();
    setTimeout(pasangHookSwitchTab, 500);
    tanganiQueryAwal();
  });
  window.addEventListener('load', pasangHookSwitchTab);

  if (!window.__HMR_SHELL_NAV_HOOKED__) {
    window.__HMR_SHELL_NAV_HOOKED__ = true;
    const __origNav = window.hmrNavigasiMenu;
    window.hmrNavigasiMenu = function (menuKey, queryStr) {
      try {
        if (window.self !== window.top && window.parent && typeof window.parent.bukaSubpageHmr === "function") {
          window.parent.bukaSubpageHmr(menuKey, queryStr);
          return;
        }
        if (window.self === window.top && window.__hmrSpaHost && typeof window.bukaSubpageHmr === "function") {
          window.bukaSubpageHmr(menuKey, queryStr);
          return;
        }
      } catch (e) {}
      if (typeof __origNav === "function") return __origNav.apply(this, arguments);
    };
  }
})();
