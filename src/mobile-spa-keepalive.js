(function () {
  if (window.__hmrMobileSpaLoaded) return;
  window.__hmrMobileSpaLoaded = true;

  const PAGE_URL = {
    dashboard: 'dashboard.html',
    logistik: 'logistik.html',
    resimarketplace: 'resi-marketplace.html',
    pembukuan: 'pembukuan.html',
    stoksacha: 'stok-sacha.html',
    datadouble: 'datadouble.html'
  };
  const URL_TO_KEY = {
    'dashboard.html': 'dashboard',
    'logistik.html': 'logistik',
    'resi-marketplace.html': 'resimarketplace',
    'pembukuan.html': 'pembukuan',
    'stok-sacha.html': 'stoksacha',
    'datadouble.html': 'datadouble'
  };

  function ambilBasename(href) {
    return String(href || '').split('#')[0].split('?')[0].split('/').pop().toLowerCase();
  }

  // 1. MODE EMBED (DI DALAM IFRAME KEEP-ALIVE)
  const inIframe = (function () {
    try {
      return window.self !== window.top && (location.search.indexOf('hmr_embed=1') !== -1 || !!window.parent.__hmrSpaHost);
    } catch (e) {
      return false;
    }
  })();

  if (inIframe) {
    document.documentElement.classList.add('hmr-in-iframe');
    try {
      const darkParent = window.parent.document.documentElement.classList.contains('theme-dark');
      document.documentElement.classList.toggle('theme-dark', darkParent);
    } catch (e) {}

    document.addEventListener('click', function (ev) {
      const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('javascript:')) return;
      const base = ambilBasename(href);
      if (base === 'index.html') {
        ev.preventDefault();
        if (window.parent && typeof window.parent.tutupSubpageHmr === 'function') {
          window.parent.tutupSubpageHmr();
        }
      } else if (URL_TO_KEY[base]) {
        ev.preventDefault();
        if (window.parent && typeof window.parent.bukaSubpageHmr === 'function') {
          window.parent.bukaSubpageHmr(URL_TO_KEY[base]);
        }
      }
    }, true);
    return;
  }

  // 2. MODE HOST PERSISTEN DI INDEX.HTML (KHUSUS HP)
  const isIndex = /\/$|index\.html$/i.test(location.pathname) || !!document.getElementById('page-order');
  if (!isIndex) return;

  window.__hmrSpaHost = true;
  const frames = {};
  let activeSubpage = null;

  function isHp() {
    return window.innerWidth < 768;
  }

  function tutupSidebarHp() {
    const aside = document.getElementById('main-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (aside && !aside.classList.contains('-translate-x-full')) {
      aside.classList.add('-translate-x-full');
      if (overlay) overlay.classList.add('hidden');
    }
  }

  function ambilTabAktifIndex() {
    const p = document.querySelector('.page.active');
    return p && p.id ? p.id.replace(/^page-/, '') : 'order';
  }

  function sinkronAktifBarSpa() {
    const bar = document.getElementById('hmr-mobile-bottom-bar');
    if (!bar) return;
    const aktif = activeSubpage || ambilTabAktifIndex();
    const btns = Array.from(bar.querySelectorAll('.hmr-bb-item'));
    const ada = btns.some(function (b) { return b.dataset.bbTab === aktif; });
    btns.forEach(function (b) {
      const k = b.dataset.bbTab;
      b.classList.toggle('active', ada ? (k === aktif) : (k === 'more'));
    });
  }

  function sinkronTemaKeFrames() {
    const isDark = document.documentElement.classList.contains('theme-dark');
    Object.keys(frames).forEach(function (k) {
      try {
        const doc = frames[k] && frames[k].contentDocument;
        if (doc && doc.documentElement) doc.documentElement.classList.toggle('theme-dark', isDark);
      } catch (e) {}
    });
  }

  function pastikanHost() {
    let host = document.getElementById('hmr-subpage-host');
    if (host) return host;
    host = document.createElement('div');
    host.id = 'hmr-subpage-host';
    host.innerHTML = '<div id="hmr-subpage-loader"><div class="hmr-skel-bar"></div><div class="hmr-skel-row"><div class="hmr-skel-card"></div><div class="hmr-skel-card"></div></div><div class="hmr-skel-card tall"></div><div class="hmr-skel-card tall"></div></div>';
    document.body.appendChild(host);
    return host;
  }

  /* HMR_MOBILE_IFRAME_CLEANUP_V1 */
  function isHpRinganSpa() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || window.innerWidth < 768;
  }
  function bersihkanIframeLain(kecualiKey) {
    Object.keys(frames).forEach(function (k) {
      if (k === kecualiKey) return;
      try {
        if (frames[k]) {
          frames[k].src = 'about:blank';
          if (frames[k].parentNode) frames[k].parentNode.removeChild(frames[k]);
        }
      } catch (e) {}
      delete frames[k];
    });
  }
  window.tutupSubpageHmr = function () {
    activeSubpage = null;
    const host = document.getElementById('hmr-subpage-host');
    if (host) host.style.display = 'none';
    if (isHpRinganSpa()) bersihkanIframeLain(null);
    sinkronAktifBarSpa();
  };

  window.bukaSubpageHmr = function (key) {
    const url = PAGE_URL[key];
    if (!url) return;
    tutupSidebarHp();

    const host = pastikanHost();
    const loader = document.getElementById('hmr-subpage-loader');

    if (activeSubpage === key && host.style.display === 'block') {
      try { frames[key] && frames[key].contentWindow && frames[key].contentWindow.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      return;
    }

    const baruBuka = !activeSubpage;
    activeSubpage = key;
    host.style.display = 'block';
    sinkronAktifBarSpa();

    if (isHpRinganSpa()) {
      bersihkanIframeLain(key);
    }
    Object.keys(frames).forEach(function (k) {
      if (frames[k]) frames[k].style.display = (k === key) ? 'block' : 'none';
    });

    if (frames[key]) {
      if (loader) loader.style.display = 'none';
      sinkronTemaKeFrames();
    } else {
      if (loader) loader.style.display = 'flex';
      const fr = document.createElement('iframe');
      fr.className = 'hmr-subpage-frame';
      fr.dataset.subpageKey = key;
      fr.src = url + (url.indexOf('?') === -1 ? '?hmr_embed=1' : '&hmr_embed=1');
      fr.onload = function () {
        if (loader && activeSubpage === key) loader.style.display = 'none';
        sinkronTemaKeFrames();
      };
      host.appendChild(fr);
      frames[key] = fr;
    }

    if (baruBuka) {
      try { history.pushState({ hmrSubpage: key }, ''); } catch (e) {}
    }
  };

  function ambilSignatureMenuBar() {
    try {
      const p = window.aksesAktif || JSON.parse(localStorage.getItem('sarimbit_akses_cache') || 'null');
      const arr = p && p.izin_menu && Array.isArray(p.izin_menu._bottom_bar) ? p.izin_menu._bottom_bar : ['order', 'slip', 'rekap'];
      return arr.join(',');
    } catch (e) {
      return 'order,slip,rekap';
    }
  }

  function pasangHookSpa() {
    // Cegah bottom bar menulis ulang innerHTML jika daftar menunya tidak berubah (anti kedip)
    if (typeof window.renderBottomBarHmr === 'function' && !window.renderBottomBarHmr.__spaNoFlicker) {
      const origRender = window.renderBottomBarHmr;
      const wrappedRender = function () {
        const bar = document.getElementById('hmr-mobile-bottom-bar');
        const sig = ambilSignatureMenuBar();
        if (bar && bar.dataset.bbSig === sig && bar.children.length > 0) {
          sinkronAktifBarSpa();
          return;
        }
        origRender.apply(this, arguments);
        const barNow = document.getElementById('hmr-mobile-bottom-bar');
        if (barNow) barNow.dataset.bbSig = sig;
        sinkronAktifBarSpa();
      };
      wrappedRender.__spaNoFlicker = true;
      window.renderBottomBarHmr = wrappedRender;
    }

    // Intercept klik menu bar bawah di HP agar pindah instan tanpa reload
    if (typeof window.klikBottomBarHmr === 'function' && !window.klikBottomBarHmr.__spaWrapped) {
      const origKlik = window.klikBottomBarHmr;
      const wrappedKlik = function (key) {
        if (!isHp()) return origKlik.apply(this, arguments);

        if (key === 'more') {
          if (typeof window.toggleSidebar === 'function') {
            window.toggleSidebar();
          } else {
            const aside = document.getElementById('main-sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            if (aside) {
              const tutup = aside.classList.contains('-translate-x-full');
              aside.classList.toggle('-translate-x-full', !tutup);
              if (overlay) overlay.classList.toggle('hidden', !tutup);
            }
          }
          return;
        }

        if (PAGE_URL[key]) {
          window.bukaSubpageHmr(key);
          return;
        }

        // Tab milik index.html
        tutupSidebarHp();
        const dariSub = !!activeSubpage;
        if (dariSub) window.tutupSubpageHmr();

        const tabAktif = ambilTabAktifIndex();
        if (tabAktif !== key) {
          if (typeof window.switchTab === 'function') window.switchTab(key);
        } else if (!dariSub) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        setTimeout(sinkronAktifBarSpa, 25);
      };
      wrappedKlik.__spaWrapped = true;
      window.klikBottomBarHmr = wrappedKlik;
    }

    // Jika pindah tab lewat sidebar "Lainnya" atau Cari Cepat, otomatis tutup subpage iframe
    if (typeof window.switchTab === 'function' && !window.switchTab.__spaWrapped) {
      const origSwitch = window.switchTab;
      const wrappedSwitch = function (tab) {
        if (activeSubpage) {
          tutupSidebarHp();
          window.tutupSubpageHmr();
        }
        const res = origSwitch.apply(this, arguments);
        setTimeout(sinkronAktifBarSpa, 25);
        return res;
      };
      wrappedSwitch.__spaWrapped = true;
      window.switchTab = wrappedSwitch;
    }

    // Intercept tombol <button onclick="pindahHalaman('...')"> di sidebar Lainnya pada HP
    if (typeof window.pindahHalaman === 'function' && !window.pindahHalaman.__spaWrapped) {
      const origPindah = window.pindahHalaman;
      const wrappedPindah = function (url) {
        if (isHp()) {
          const base = ambilBasename(url);
          const key = URL_TO_KEY[base];
          if (key) {
            // Jika ada deep-link filter (misal sorot sarimbit/cari stok), muat ulang iframe target agar filter terbaca
            const adaDeepLink = Boolean(
              sessionStorage.getItem('sorot_sarimbit_pembukuan') ||
              sessionStorage.getItem('sorot_brand_pembukuan') ||
              sessionStorage.getItem('sacha_target_cari')
            );
            if (adaDeepLink && frames[key]) {
              try { frames[key].remove(); } catch (e) {}
              delete frames[key];
            }
            window.bukaSubpageHmr(key);
            return;
          }
        }
        return origPindah.apply(this, arguments);
      };
      wrappedPindah.__spaWrapped = true;
      window.pindahHalaman = wrappedPindah;
    }
  }

  // Intercept link subpage di dalam laci menu samping ("Lainnya") pada HP
  document.addEventListener('click', function (ev) {
    if (!isHp()) return;
    const a = ev.target && ev.target.closest ? ev.target.closest('#main-sidebar a[href]') : null;
    if (!a) return;
    const base = ambilBasename(a.getAttribute('href'));
    if (URL_TO_KEY[base]) {
      ev.preventDefault();
      window.bukaSubpageHmr(URL_TO_KEY[base]);
    }
  }, true);

  // Tombol Back di HP Android menutup subpage kembali ke tab index.html
  window.addEventListener('popstate', function () {
    if (activeSubpage) window.tutupSubpageHmr();
  });

  // Sinkron otomatis jika Mode Malam / Terang berubah
  try {
    new MutationObserver(sinkronTemaKeFrames).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
  } catch (e) {}

  pasangHookSpa();
  document.addEventListener('DOMContentLoaded', pasangHookSpa);
  window.addEventListener('load', pasangHookSpa);
})();
