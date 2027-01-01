(function () {
    const ua = navigator.userAgent || "";
    const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
    const lowCpu = typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4;
    const lowRam = typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4;
    const pref = localStorage.getItem("sarimbit_perf_lite");
    const isLite = pref === "1" ? true : (pref === "0" ? false : (isMobile || lowCpu || lowRam || window.innerWidth < 1024));

    const css = [
        "body { background-attachment: scroll !important; animation-duration: 0.12s !important; }",
        "body.fade-keluar { animation: none !important; opacity: 1; }",
        ".page.active { animation-duration: 0.10s !important; }",
        "body > div.backdrop-blur-3xl { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; background-color: rgba(255,255,255,0.45) !important; }",
        "aside#main-sidebar, main .backdrop-blur-xl, main .backdrop-blur-2xl, main .backdrop-blur-3xl { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }",
        "#tbody-slip > tr, #tbody-master > tr, #tbody-rekap > tr { content-visibility: auto; contain-intrinsic-size: 96px; }",
        "body.perf-lite .glass, body.perf-lite .ios-glass, body.perf-lite .glass-header, body.perf-lite th, body.perf-lite aside#main-sidebar, body.perf-lite .backdrop-blur-md, body.perf-lite .backdrop-blur-xl, body.perf-lite .backdrop-blur-2xl { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }",
        "body.perf-lite .glass, body.perf-lite .ios-glass { background: rgba(255,255,255,0.92) !important; }",
        "body.perf-lite.theme-dark .glass, body.perf-lite.theme-dark .ios-glass { background: rgba(30,41,59,0.95) !important; }",
        "body.perf-lite [id^='modal'] .ios-glass, body.perf-lite #modalKonfirmasiCeklisContent { backdrop-filter: blur(8px) !important; -webkit-backdrop-filter: blur(8px) !important; background: rgba(255,255,255,0.88) !important; }",
        "body.perf-lite .animate-pulse { animation: none !important; }",
        "body.perf-lite .nav-btn { transition: background-color 0.15s ease, color 0.15s ease !important; }"
    ].join("\n");

    const st = document.createElement("style");
    st.id = "hmr-perf-css";
    st.textContent = css;
    document.head.appendChild(st);

    function applyBodyClass() {
        if (document.body) document.body.classList.toggle("perf-lite", isLite);
    }
    if (document.body) applyBodyClass();
    else document.addEventListener("DOMContentLoaded", applyBodyClass);

    function pasangDebounce(idEl, fnName, ms) {
        const el = document.getElementById(idEl);
        if (!el || el.dataset.debounced || el.dataset.debouncedV3 || el.__hmrDebounced) return;
        el.dataset.debounced = "1";
        el.dataset.debouncedV3 = "1";
        el.__hmrDebounced = true;
        // Lepas kedua atribut inline (oninput & onkeyup) agar #search-customer tidak memicu render ganda
        if (el.hasAttribute("oninput")) el.removeAttribute("oninput");
        if (el.hasAttribute("onkeyup")) el.removeAttribute("onkeyup");
        el.oninput = null;
        el.onkeyup = null;
        let t = null;
        el.addEventListener("input", function () {
            clearTimeout(t);
            t = setTimeout(function () {
                if (typeof window[fnName] === "function") window[fnName]();
            }, ms);
        });
    }

    function cekDanPulihkanTabKosong() {
        document.body && document.body.classList.remove("fade-keluar");
        const page = document.querySelector(".page.active");
        if (!page) return;
        const tab = page.id.replace("page-", "");
        const mapTbody = { slip: "tbody-slip", rekap: "tbody-rekap", master: "tbody-master" };
        const tbId = mapTbody[tab];
        const tb = tbId ? document.getElementById(tbId) : null;
        const hasOrders = typeof orderData !== "undefined" && Array.isArray(orderData) && orderData.length > 0;
        const hasMaster = typeof masterData !== "undefined" && Array.isArray(masterData) && masterData.length > 0;

        const hasAndroidSlipCards = tab === "slip" && (document.getElementById("wadah-slip-android")?.children.length || 0) > 0;
        if (hasAndroidSlipCards) return;

        if (tb && tb.children.length === 0) {
            if ((tab === "master" && hasMaster) || ((tab === "slip" || tab === "rekap") && hasOrders)) {
                if (typeof jalankanRenderTabParsial === "function") jalankanRenderTabParsial(tab, false, false);
            } else if (typeof loadAllData === "function") {
                loadAllData(false);
            }
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        applyBodyClass();
        pasangDebounce("search-customer", "renderSlip", 180);
        pasangDebounce("search-master", "renderMaster", 180);

        // Pindah halaman instan 0ms (tanpa setTimeout / fade-keluar) & langsung pakai shell SPA jika aktif
        const origPindah = window.pindahHalaman;
        if (typeof origPindah === "function" && !origPindah.__fastWrapped) {
            const fastPindah = function (url) {
                const petaUrl = { "dashboard.html": "dashboard", "logistik.html": "logistik", "pembukuan.html": "pembukuan", "datadouble.html": "datadouble", "stok-sacha.html": "stoksacha" };
                const key = petaUrl[url];
                if (key && typeof window.cekIzinMenu === "function" && !window.cekIzinMenu(key)) {
                    if (typeof showToast === "function") showToast("Halaman ini tidak tersedia untuk ID akses Anda.");
                    return;
                }
                if (typeof simpanMemoriTampilanKeSesi === "function") simpanMemoriTampilanKeSesi();
                try {
                    if (window.self !== window.top && window.parent && typeof window.parent.bukaSubpageHmr === "function") {
                        window.parent.bukaSubpageHmr(url);
                        return;
                    }
                    if (window.self === window.top && window.__hmrSpaHost && typeof window.bukaSubpageHmr === "function") {
                        window.bukaSubpageHmr(url);
                        return;
                    }
                } catch (e) {}
                window.location.href = url;
            };
            fastPindah.__fastWrapped = true;
            window.pindahHalaman = fastPindah;
        }

        // Pengaman ekstra khusus non-owner jika tab sempat kosong setelah transisi halaman
        setTimeout(cekDanPulihkanTabKosong, 900);
        setTimeout(cekDanPulihkanTabKosong, 2200);
    });

    window.addEventListener("pageshow", function (ev) {
        if (document.body) document.body.classList.remove("fade-keluar");
        if (ev.persisted) {
            setTimeout(cekDanPulihkanTabKosong, 120);
        }
    });
})();

/* PERF_BOOST_V2_START */
(function () {
  if (window.__hmrPerfBoostV2) return;
  window.__hmrPerfBoostV2 = true;

  var css = [
    /* Gambar baris/kartu hanya saat mendekati layar agar scroll ringan di HP & Windows */
    "#tbody-slip > tr, #tbody-master > tr, #tbody-rekap > tr, #pembukuan-body > tr, #wadah-list-kelola-akses > div, #mobile-slip-list > div {",
    "  content-visibility: auto;",
    "  contain-intrinsic-size: auto 96px;",
    "}",
    /* Di mode ringan (HP / perangkat menengah), pangkas tumpukan backdrop-blur berat kecuali Pusat Notifikasi */
    "body.perf-lite [class*='backdrop-blur']:not(#hmr-notif-panel):not(#hmr-notif-center) {",
    "  backdrop-filter: none !important;",
    "  -webkit-backdrop-filter: none !important;",
    "}",
    "body.perf-lite main .bg-white\\/40, body.perf-lite main .bg-white\\/50, body.perf-lite main .bg-white\\/60, body.perf-lite main .bg-white\\/70, body.perf-lite main .bg-white\\/80 {",
    "  background-color: rgba(255, 255, 255, 0.94) !important;",
    "}",
    "body.perf-lite.theme-dark main .bg-white\\/40, body.perf-lite.theme-dark main .bg-white\\/50, body.perf-lite.theme-dark main .bg-white\\/60, body.perf-lite.theme-dark main .bg-white\\/70, body.perf-lite.theme-dark main .bg-white\\/80 {",
    "  background-color: rgba(17, 24, 39, 0.94) !important;",
    "}",
    "body.perf-lite .animate-bounce, body.perf-lite .animate-pulse { animation: none !important; }",
    /* Pastikan panel notifikasi hemat GPU tanpa blur + mask berat */
    "html body #hmr-notif-panel::before { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }"
  ].join("\n");

  var st = document.createElement("style");
  st.id = "hmr-perf-boost-v2-css";
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  // Debounce tambahan untuk kolom cari katalog & rekap agar mengetik tidak lag
  document.addEventListener("DOMContentLoaded", function () {
    [
      ["inputPencarianBesar", "cariProdukBesar", 160],
      ["search-rekap", "renderRekap", 180]
    ].forEach(function (cfg) {
      var el = document.getElementById(cfg[0]);
      if (!el || el.dataset.debounced || el.dataset.debouncedV2 || el.dataset.debouncedV3 || el.__hmrDebounced) return;
      el.dataset.debounced = "1";
      el.dataset.debouncedV2 = "1";
      el.__hmrDebounced = true;
      if (el.hasAttribute("oninput")) el.removeAttribute("oninput");
      if (el.hasAttribute("onkeyup")) el.removeAttribute("onkeyup");
      el.oninput = null;
      el.onkeyup = null;
      var tm = null;
      el.addEventListener("input", function () {
        clearTimeout(tm);
        tm = setTimeout(function () {
          if (typeof window[cfg[1]] === "function") window[cfg[1]]();
        }, cfg[2]);
      });
    });
  });
})();
/* PERF_BOOST_V2_END */

/* PERF_TYPING_DEBOUNCE_V3_START */
(function () {
  if (window.__hmrTypingDebounceV3) return;
  window.__hmrTypingDebounceV3 = true;

  function pasangDebouncePenuh(idEl, fnName, ms) {
    var el = document.getElementById(idEl);
    if (!el || el.dataset.debounced || el.dataset.debouncedV2 || el.dataset.debouncedV3 || el.__hmrDebounced) return;
    el.dataset.debounced = "1";
    el.dataset.debouncedV3 = "1";
    el.__hmrDebounced = true;
    // Lepas KEDUA atribut inline agar tidak jalan ganda di setiap huruf
    if (el.hasAttribute("oninput")) el.removeAttribute("oninput");
    if (el.hasAttribute("onkeyup")) el.removeAttribute("onkeyup");
    el.oninput = null;
    el.onkeyup = null;

    var timer = null;
    el.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (typeof window[fnName] === "function") window[fnName]();
      }, ms);
    });
  }

  function bungkusCariCepat() {
    if (typeof window.jalankanQuickSearchGlobal === "function" && !window.jalankanQuickSearchGlobal.__debouncedV3) {
      var origQs = window.jalankanQuickSearchGlobal;
      var qsTimer = null;
      var wrapped = function () {
        var args = arguments;
        var ctx = this;
        var inp = document.getElementById("input-quick-search-global");
        // Jika dikosongkan, langsung bersihkan tanpa tunggu
        if (inp && inp.value.trim().length < 2) {
          clearTimeout(qsTimer);
          return origQs.apply(ctx, args);
        }
        clearTimeout(qsTimer);
        qsTimer = setTimeout(function () {
          origQs.apply(ctx, args);
        }, 160);
      };
      wrapped.__debouncedV3 = true;
      window.jalankanQuickSearchGlobal = wrapped;
    }
  }

  function terapkanSemuaDebounce() {
    [
      ["inputPencarianBesar", "cariProdukBesar", 180],
      ["o-nama", "updateLiveStruk", 160],
      ["o-telp", "updateLiveStruk", 160],
      ["o-alamat", "updateLiveStruk", 180],
      ["o-nilai-diskon", "updateLiveStruk", 150],
      ["search-customer", "renderSlip", 200],
      ["search-master", "renderMaster", 200],
      ["search-rekap", "renderRekap", 200],
      ["cari-riwayat-sesi-akses", "renderTabelRiwayatSesiAkses", 180],
      ["cari-stat-mst-sarimbit", "renderTabelStatistikMaster", 180],
      ["cari-stat-rkp-tabel", "renderTabelStatistikRekap", 180],
      ["filter-sarimbit", "filterTable", 180]
    ].forEach(function (cfg) {
      pasangDebouncePenuh(cfg[0], cfg[1], cfg[2]);
    });
    bungkusCariCepat();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      terapkanSemuaDebounce();
      setTimeout(bungkusCariCepat, 600);
      setTimeout(bungkusCariCepat, 1800);
    });
  } else {
    terapkanSemuaDebounce();
    setTimeout(bungkusCariCepat, 600);
  }
})();
/* PERF_TYPING_DEBOUNCE_V3_END */
