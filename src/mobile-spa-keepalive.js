/* HMR_MOBILE_SPA_KEEPALIVE v7 - App Shell Instan (Smart LRU Cache + Native Input Order) */
(function () {
  if (window.__HMR_MOBILE_SPA_V7__) return;
  window.__HMR_MOBILE_SPA_V7__ = true;

  const DEFAULT_MAP = {
    order: "index.html",
    master: "master-barang.html",
    rekap: "rekap-barang.html",
    slip: "rincian-customer.html",
    unduhnota: "unduh-nota.html",
    dashboardsumber: "sumber.html",
    notif: "log-aktivitas.html",
    pengaturan: "pengaturan.html",
    kelolaakses: "kelola-akses.html",
    dashboard: "dashboard.html",
    logistik: "logistik.html",
    "resi-marketplace": "resi-marketplace.html",
    pembukuan: "pembukuan.html",
    datadouble: "datadouble.html",
    stoksacha: "stok-sacha.html"
  };

  const frameCache = new Map(); // key -> { iframe, url, lastUsed }
  let activeFrameKey = null;

  const PRIORITY_PRELOAD_KEYS = ["master", "rekap", "slip", "pembukuan"];
  const PRIORITY_KEEP_SET = new Set(PRIORITY_PRELOAD_KEYS);
  const _preloadReadyHooks = new Map();
  function isMobileDeviceNow() {
    try {
      if (window.innerWidth < 768) return true;
      if (typeof window.__hmrIsMobileHp === "function" && window.__hmrIsMobileHp()) return true;
      return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
    } catch (e) {
      return window.innerWidth < 768;
    }
  }
  function maxCachedFrames() { return isMobileDeviceNow() ? 1 : 4; }
  const MENU_LABELS = { order:"Input Order", master:"Master Barang", rekap:"Rekap Barang", slip:"Rincian Customer", unduhnota:"Unduh Nota", dashboardsumber:"Sumber Order", notif:"Log Aktivitas", pengaturan:"Pengaturan", kelolaakses:"Kelola Akses", dashboard:"Dashboard", logistik:"Logistik", "resi-marketplace":"Resi Marketplace", pembukuan:"Pembukuan", datadouble:"Audit Data Ganda", stoksacha:"Stok Sacha" };
  let _ldrT = null, _ldrP = 0, _ldrKey = "", _ldrStartAt = 0, _ldrDataHooked = false, _ldrFallbackT = null, _ldrMaxT = null;
  function _getLdr() {
    let el = document.getElementById("hmr-shell-progress-overlay");
    if (!el) {
      el = document.createElement("div");
      el.id = "hmr-shell-progress-overlay";
      el.style.cssText = "position:fixed;inset:0;z-index:90;display:none;align-items:center;justify-content:center;background:rgba(248,250,252,0.82);backdrop-filter:blur(6px);pointer-events:none;";
      el.innerHTML = '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:1.5rem;padding:18px 22px;width:min(330px,88vw);box-shadow:0 18px 40px rgba(15,23,42,0.12);font-family:sans-serif;"><div style="display:flex;justify-content:space-between;margin-bottom:8px;"><span id="hmr-sl-t" style="font-size:12px;font-weight:800;color:#1e293b;">Memuat...</span><span id="hmr-sl-p" style="font-size:13px;font-weight:900;color:#2563eb;font-variant-numeric:tabular-nums;">0%</span></div><div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;"><div id="hmr-sl-b" style="height:100%;width:0%;background:linear-gradient(90deg,#2563eb,#38bdf8);transition:width 180ms ease;"></div></div><div id="hmr-sl-s" style="margin-top:7px;font-size:10px;font-weight:700;color:#64748b;">Menyiapkan tampilan...</div></div>';
      document.body.appendChild(el);
    }
    return el;
  }
  let _ldrHideT = null;
  function _clearLdrTimers() {
    if (_ldrT) { clearInterval(_ldrT); _ldrT = null; }
    if (_ldrFallbackT) { clearTimeout(_ldrFallbackT); _ldrFallbackT = null; }
    if (_ldrMaxT) { clearTimeout(_ldrMaxT); _ldrMaxT = null; }
    if (_ldrHideT) { clearTimeout(_ldrHideT); _ldrHideT = null; }
  }
  function _setLdrUI(pct, subText) {
    const pNum = Math.max(_ldrP, Math.min(100, Math.round(Number(pct) || 0)));
    _ldrP = pNum;
    const pEl = document.getElementById("hmr-sl-p");
    const bEl = document.getElementById("hmr-sl-b");
    const sEl = document.getElementById("hmr-sl-s");
    if (pEl) pEl.textContent = pNum + "%";
    if (bEl) bEl.style.width = pNum + "%";
    if (subText && sEl) {
      const dtk = Math.max(0, Math.floor((Date.now() - _ldrStartAt) / 1000));
      sEl.textContent = dtk > 1 && pNum < 100 ? (subText + " (" + dtk + " dtk)") : subText;
    }
  }
  function startShellLoader(key) {
    const el = _getLdr();
    _clearLdrTimers();
    _ldrKey = key;
    _ldrP = 15;
    _ldrStartAt = Date.now();
    _ldrDataHooked = false;
    const tEl = document.getElementById("hmr-sl-t");
    if (tEl) tEl.textContent = "Memuat " + (MENU_LABELS[key] || "Halaman") + "...";
    _setLdrUI(15, "Memuat tampilan menu...");
    el.style.display = "flex";
    _ldrT = setInterval(() => {
      const batas = _ldrDataHooked ? 95 : 42;
      if (_ldrP < batas) {
        const step = _ldrP < 40 ? 6 : (_ldrP < 75 ? 4 : 1);
        _setLdrUI(Math.min(batas, _ldrP + step), _ldrDataHooked ? "Mengambil data dari database/server..." : "Memuat tampilan menu...");
      } else if (_ldrDataHooked) {
        _setLdrUI(_ldrP, "Mengambil data dari database/server...");
      }
    }, 350);
    _ldrMaxT = setTimeout(() => finishShellLoader(key), 12000);
  }
  function onShellIframeHtmlLoaded(key) {
    if (_ldrKey !== key) return;
    _setLdrUI(Math.max(_ldrP, 45), "Tampilan siap, memuat data...");
    // Jika menu ringan tidak memanggil DatabaseAPI.getAllData dalam 1,8 dtk, langsung selesaikan
    _ldrFallbackT = setTimeout(() => {
      if (_ldrKey === key && !_ldrDataHooked) finishShellLoader(key);
    }, 1800);
  }
  function finishShellLoader(key) {
    if (key && _ldrKey && key !== _ldrKey) return;
    _clearLdrTimers();
    _ldrKey = "";
    const el = document.getElementById("hmr-shell-progress-overlay");
    if (!el) return;
    _setLdrUI(100, "Data siap ditampilkan");
    _ldrHideT = setTimeout(() => { _ldrHideT = null; el.style.display = "none"; }, 220);
  }
  window.__hmrShellDataProgress = function (key, pct, subText) {
    if (key && Number(pct) >= 100 && _preloadReadyHooks.has(key)) {
      const cb = _preloadReadyHooks.get(key);
      _preloadReadyHooks.delete(key);
      try { cb(); } catch (e) {}
    }
    if (key && _ldrKey && key !== _ldrKey) return;
    _ldrDataHooked = true;
    if (_ldrFallbackT) { clearTimeout(_ldrFallbackT); _ldrFallbackT = null; }
    if (Number(pct) >= 100) {
      finishShellLoader(key);
    } else {
      _setLdrUI(pct, subText || "Memuat data...");
    }
  };

  function getPageMap() {
    return Object.assign({}, DEFAULT_MAP, window.HMR_PAGE_MAP || {});
  }

  function basename(url) {
    try {
      return String(url || "").split("?")[0].split("#")[0].split("/").pop() || "index.html";
    } catch (e) {
      return "index.html";
    }
  }

  function urlToKey(url) {
    const base = basename(url);
    const map = getPageMap();
    for (const [k, v] of Object.entries(map)) {
      if (basename(v) === base) return k;
    }
    return "";
  }

  function isInIframe() {
    try { return window.self !== window.top; } catch (e) { return true; }
  }

  function isModeBacaTamuShell() {
    try {
      if (typeof window.isSesiBacaSajaTamu === "function") return window.isSesiBacaSajaTamu();
      const kode = String(localStorage.getItem("sarimbit_akses_kode") || "").trim();
      if (!kode) return true;
      const a = window.aksesAktif || JSON.parse(localStorage.getItem("sarimbit_akses_cache") || "null");
      if (!a || typeof a !== "object") return true;
      const role = String(a.role || "").trim().toLowerCase();
      return (!String(a.kode_akses || "").trim() || a.aktif !== true || role === "readonly");
    } catch (e) { return true; }
  }

  // Proteksi akses langsung halaman operasional saat Mode Baca Saja (hanya izinkan index.html, unduh-nota.html, pengaturan.html)
  (function () {
    if (!isModeBacaTamuShell()) return;
    const baseNow = basename(location.pathname).toLowerCase();
    if (baseNow === "" || baseNow === "index.html" || baseNow === "unduh-nota.html" || baseNow === "pengaturan.html") return;
    try {
      if (isInIframe() && window.parent && typeof window.parent.bukaSubpageHmr === "function") {
        window.parent.bukaSubpageHmr("unduhnota");
        return;
      }
      location.replace(isInIframe() ? "unduh-nota.html?shell=1" : "index.html#unduhnota");
    } catch (eRedirTamu) {}
  })();

  function findContentHost() {
    return document.getElementById("hmr-shell-frame-host") || document.querySelector("main");
  }

  function syncThemeToFrame(iframe) {
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.documentElement) return;
      const isDark = document.documentElement.classList.contains("theme-dark") || document.documentElement.classList.contains("dark") || (document.body && document.body.classList.contains("theme-dark"));
      doc.documentElement.classList.toggle("theme-dark", isDark);
      doc.documentElement.classList.toggle("dark", isDark);
      if (doc.body) doc.body.classList.toggle("theme-dark", isDark);
    } catch (e) {}
  }

  function ensureHostFrameCss() {
    if (document.getElementById("hmr-host-frame-css")) return;
    const st = document.createElement("style");
    st.id = "hmr-host-frame-css";
    st.textContent = [
      "main.hmr-hosting-iframe { padding: 0 !important; overflow: hidden !important; zoom: 1 !important; }",
      "@media (max-width: 767px) {",
      "  html, body { height: 100dvh !important; max-height: 100dvh !important; }",
      "  #sidebar-overlay { z-index: 155 !important; }",
      "  #main-sidebar { z-index: 160 !important; height: 100dvh !important; max-height: 100dvh !important; }",
      "  #main-sidebar nav { padding-bottom: 120px !important; -webkit-overflow-scrolling: touch; }",
      "  main.hmr-hosting-iframe { height: calc(100dvh - 64px) !important; min-height: 0 !important; }",
      "}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }
  function setNativeContentVisible(host, visible) {
    if (!host) return;
    ensureHostFrameCss();
    if (visible) {
      host.classList.remove("hmr-hosting-iframe");
      if (host.dataset && Object.prototype.hasOwnProperty.call(host.dataset, "hmrPrevZoom")) {
        const prevZ = host.dataset.hmrPrevZoom || "";
        if (prevZ && prevZ !== "1" && host.style.zoom !== prevZ) host.style.zoom = prevZ;
        delete host.dataset.hmrPrevZoom;
      }
    } else {
      const curZ = host.style.zoom || "";
      if (curZ && curZ !== "1") {
        if (!host.dataset || !Object.prototype.hasOwnProperty.call(host.dataset, "hmrPrevZoom")) {
          host.dataset.hmrPrevZoom = curZ;
        }
        host.style.zoom = "";
      }
      host.classList.add("hmr-hosting-iframe");
    }
    const pageOrderEl = document.getElementById("page-order");
    if (pageOrderEl) {
      if (visible) pageOrderEl.classList.add("active");
      else pageOrderEl.classList.remove("active");
    }
    Array.from(host.children).forEach((el) => {
      if (el.classList && el.classList.contains("hmr-shell-iframe")) return;
      if (visible) {
        if (el.dataset && Object.prototype.hasOwnProperty.call(el.dataset, "hmrPrevDisplay")) {
          el.style.display = el.dataset.hmrPrevDisplay;
          delete el.dataset.hmrPrevDisplay;
        }
      } else {
        if (!el.dataset || !Object.prototype.hasOwnProperty.call(el.dataset, "hmrPrevDisplay")) {
          el.dataset.hmrPrevDisplay = el.style.display || "";
        }
        el.style.display = "none";
      }
    });
  }

  function pruneOldFrames(keepKey, maxAllowed) {
    const limit = (typeof maxAllowed === "number" && maxAllowed >= 0) ? maxAllowed : maxCachedFrames();
    if (frameCache.size <= limit) return;
    const entries = Array.from(frameCache.entries())
      .filter(([k]) => k !== keepKey)
      .sort((a, b) => {
        const pa = PRIORITY_KEEP_SET.has(a[0]) ? 1 : 0;
        const pb = PRIORITY_KEEP_SET.has(b[0]) ? 1 : 0;
        if (pa !== pb) return pa - pb;
        return a[1].lastUsed - b[1].lastUsed;
      });
    while (frameCache.size > limit && entries.length > 0) {
      const [oldKey, rec] = entries.shift();
      try { rec.iframe.src = "about:blank"; } catch (e) {}
      try { rec.iframe.remove(); } catch (e) {}
      frameCache.delete(oldKey);
    }
  }

  function closeMobileSidebarIfOpen() {
    const aside = document.getElementById("main-sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    if (aside && !aside.classList.contains("-translate-x-full")) {
      aside.classList.add("-translate-x-full");
      if (overlay) overlay.classList.add("hidden");
    }
  }

  function markActiveNav(key) {
    const kAktif = String(key || "order").trim();
    window.__hmrShellActiveKey = kAktif;
    document.querySelectorAll(".nav-btn, [id^=\"nav-\"]").forEach((el) => {
      el.classList.remove("active-link");
    });
    const targetNav = document.getElementById("nav-" + kAktif) || (kAktif === "resi-marketplace" ? document.getElementById("nav-resimarketplace") : null);
    if (targetNav) {
      targetNav.classList.add("active-link");
      requestAnimationFrame(() => {
        try { targetNav.scrollIntoView({ block: "nearest", behavior: "auto" }); } catch (e) {}
      });
    }
    const bar = document.getElementById("hmr-mobile-bottom-bar");
    if (bar) {
      const items = Array.from(bar.querySelectorAll(".hmr-bb-item"));
      const ada = items.some((b) => b.dataset.bbTab === kAktif);
      items.forEach((b) => {
        const bt = b.dataset.bbTab;
        b.classList.toggle("active", ada ? (bt === kAktif) : (bt === "more"));
      });
    }
  }
  window.__hmrMarkActiveNav = markActiveNav;

  let __navSwitching = false;
  let __navSwitchSafetyTimer = null;

  function pulihkanBottomBarHp(docRef) {
    try {
      if (!docRef) return;
      if (docRef.documentElement) docRef.documentElement.classList.remove("hmr-mobile-overlay-open");
      if (docRef.body) docRef.body.classList.remove("hmr-qs-active");
      const bb = docRef.getElementById("hmr-mobile-bottom-bar");
      if (bb) {
        bb.removeAttribute("data-hmr-qs-suppressed");
        bb.removeAttribute("data-hmr-hidden-by-modal");
        bb.removeAttribute("data-hmr-prev-display");
        if (bb.style.display === "none") bb.style.removeProperty("display");
        if (bb.style.opacity === "0") bb.style.removeProperty("opacity");
        if (bb.style.visibility === "hidden") bb.style.removeProperty("visibility");
        if (bb.style.pointerEvents === "none") bb.style.removeProperty("pointer-events");
      }
      docRef.querySelectorAll("[data-hmr-qs-suppressed='1']").forEach((el) => {
        el.removeAttribute("data-hmr-qs-suppressed");
      });
    } catch (e) {}
  }

  function bersihkanPengunciLayarNavigasi() {
    try {
      if (document.body) {
        document.body.classList.remove("fade-keluar", "hmr-qs-active");
        if (document.body.style.pointerEvents === "none") document.body.style.pointerEvents = "";
      }
      if (document.documentElement) {
        document.documentElement.classList.remove("hmr-mobile-overlay-open");
        if (document.documentElement.style.pointerEvents === "none") document.documentElement.style.pointerEvents = "";
      }
      pulihkanBottomBarHp(document);
      try {
        if (window.top && window.top !== window && window.top.document) {
          pulihkanBottomBarHp(window.top.document);
        }
      } catch (eTop) {}
      const host = findContentHost();
      if (host && host.style.pointerEvents === "none") host.style.pointerEvents = "";

      const ovSb = document.getElementById("sidebar-overlay");
      if (ovSb) ovSb.classList.add("hidden");

      const sheetMore = document.getElementById("hmr-subpage-more-sheet");
      if (sheetMore) sheetMore.classList.remove("open");

      const bootOv = document.getElementById("hmr-boot-preload-overlay");
      if (bootOv) { bootOv.style.display = "none"; bootOv.style.pointerEvents = "none"; }

      const qsModal = document.getElementById("modal-quick-search-global");
      if (qsModal && !qsModal.classList.contains("hidden")) {
        if (typeof window.tutupQuickSearch === "function") window.tutupQuickSearch();
        qsModal.classList.remove("hmr-qs-open", "hmr-qs-hover-mode");
        qsModal.classList.add("hidden");
      }

      const initPop = document.getElementById("modal-unduh-awal-data");
      if (initPop && initPop.classList.contains("opacity-0") && !initPop.classList.contains("hidden")) {
        initPop.classList.add("hidden", "pointer-events-none");
        initPop.classList.remove("flex", "pointer-events-auto");
      }
    } catch (e) {}
  }
  window.hmrPulihkanLayarKlik = bersihkanPengunciLayarNavigasi;

  function showNativeOrder(queryStr) {
    bersihkanPengunciLayarNavigasi();
    const host = findContentHost();
    frameCache.forEach((rec) => {
      rec.iframe.style.display = "none";
      rec.iframe.style.pointerEvents = "none";
    });
    activeFrameKey = null;
    setNativeContentVisible(host, true);
    closeMobileSidebarIfOpen();
    markActiveNav("order");
    try {
      sessionStorage.setItem("hmr_shell_active_key", "order");
      sessionStorage.setItem("hmr_shell_active_url", "index.html");
      if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    } catch (e) {}
    if (window.__hmrNativeOrderDirty) {
      window.__hmrNativeOrderDirty = false;
      if (typeof window.loadAllData === "function") {
        setTimeout(() => { try { window.loadAllData(); } catch (e) {} }, 40);
      }
    }
    if (queryStr) {
      try {
        const sp = new URLSearchParams(queryStr.startsWith("?") ? queryStr : "?" + queryStr);
        const editId = sp.get("edit");
        if (editId && typeof window.editOrderan === "function") {
          setTimeout(() => window.editOrderan(editId), 60);
        }
      } catch (e) {}
    }
  }

  function bolehAutoNavigasi(kunciGuard, windowMs) {
    try {
      const now = Date.now();
      const batas = Number(windowMs) > 0 ? Number(windowMs) : 15000;
      const lastKey = Number(sessionStorage.getItem(kunciGuard) || "0");
      const lastGlobal = Number(sessionStorage.getItem("hmr_auto_reload_guard_v1") || "0");
      if ((lastKey > 0 && (now - lastKey) < batas) || (lastGlobal > 0 && (now - lastGlobal) < batas)) {
        return false;
      }
      sessionStorage.setItem(kunciGuard, String(now));
      sessionStorage.setItem("hmr_auto_reload_guard_v1", String(now));
      return true;
    } catch (e) {
      return false;
    }
  }

  function showCachedOrCreateFrame(key, fullUrl) {
    bersihkanPengunciLayarNavigasi();
    const host = findContentHost();
    if (!host) {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
          showCachedOrCreateFrame(key, fullUrl);
        }, { once: true });
        return;
      }
      if (bolehAutoNavigasi("hmr_shell_nohost_nav_ts", 15000)) {
        window.location.href = fullUrl;
      }
      return;
    }
    setNativeContentVisible(host, false);
    frameCache.forEach((rec, k) => {
      const aktif = (k === key);
      rec.iframe.style.display = aktif ? "block" : "none";
      rec.iframe.style.pointerEvents = aktif ? "auto" : "none";
    });

    let rec = frameCache.get(key);
    if (rec && rec.url === fullUrl) {
      rec.lastUsed = Date.now();
      // Pastikan frame langsung tampil 0ms — hindari reset cssText penuh bila sudah normal
      if (rec.iframe.dataset.hmrPreload === "1" || rec.iframe.style.position === "fixed") {
        rec.iframe.style.cssText = "width:100%;height:100%;min-height:100%;border:0;display:block;background:transparent;";
        delete rec.iframe.dataset.hmrPreload;
      } else if (rec.iframe.style.display !== "block") {
        rec.iframe.style.display = "block";
      }
      activeFrameKey = key;
      if (rec.loaded === false) {
        startShellLoader(key);
      } else {
        finishShellLoader();
      }

      // Tunda seluruh sinkronisasi tema, hak akses, dan refresh data SETELAH frame tampil agar klik menu 0ms instan!
      const frameRef = rec;
      const keyRef = key;
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (activeFrameKey !== keyRef) return;
          try {
            const isDarkNow = document.documentElement.classList.contains("theme-dark") || document.documentElement.classList.contains("dark") || (document.body && document.body.classList.contains("theme-dark"));
            if (frameRef.lastThemeDark !== isDarkNow) {
              frameRef.lastThemeDark = isDarkNow;
              syncThemeToFrame(frameRef.iframe);
            }
          } catch (eTh) {}

          try {
            const cwA = frameRef.iframe.contentWindow;
            if (cwA) {
              cwA.__hmrFrameActivated = true;
              if (typeof cwA.__hmrSinkronOverlayHp === "function") {
                try { cwA.__hmrSinkronOverlayHp(); } catch (eOv) {}
              }
              const aksesSig = window.aksesAktif ? (String(window.aksesAktif.kode || "") + "|" + String(window.aksesAktif.role || "")) : "";
              if (window.aksesAktif && frameRef.lastAksesSig !== aksesSig) {
                frameRef.lastAksesSig = aksesSig;
                cwA.aksesAktif = window.aksesAktif;
                if (typeof cwA.terapkanHakAksesKeUI === "function") cwA.terapkanHakAksesKeUI();
              }
            }
          } catch (eAk) {}

          if (frameRef.loaded !== false) {
            try {
              const scTop = window.__hmrSharedCache || {};
              const cw = frameRef.iframe.contentWindow;
              const cd = frameRef.iframe.contentDocument;
              const topOrdersTs = Number((scTop && (scTop.ordersTs || (scTop.ts && scTop.ts.orders))) || 0);
              const frameOrdersTs = Number(frameRef.iframe.dataset.hmrRenderedOrdersTs || 0);
              const isDirtyNow = frameRef.iframe.dataset.hmrDirty === "1";
              const ordersLebihBaru = topOrdersTs > 0 && topOrdersTs > frameOrdersTs;
              if (cw && cd && (keyRef === "slip" || keyRef === "unduhnota" || keyRef === "rekap" || keyRef === "master" || keyRef === "pembukuan")) {
                const indukAdaOrder = Array.isArray(scTop.orders) && scTop.orders.length > 0;
                const orderIframeKosong = (keyRef === "slip" || keyRef === "unduhnota" || keyRef === "rekap") && (!Array.isArray(cw.orderData) || cw.orderData.length === 0);
                // Cek O(1) lewat tbody tanpa membaca cd.body.innerText yang memicu layout thrashing!
                const tbId = keyRef === "slip" ? "tbody-slip" : (keyRef === "rekap" ? "tbody-rekap" : "");
                const tbEl = tbId ? cd.getElementById(tbId) : null;
                const domKosong = Boolean(tbEl && tbEl.children.length === 0 && (!cd.getElementById("wadah-slip-android") || cd.getElementById("wadah-slip-android").children.length === 0));
                if (isDirtyNow || ordersLebihBaru || (indukAdaOrder && (orderIframeKosong || domKosong))) {
                  if (keyRef === "pembukuan" && typeof cw.muatDataPembukuan === "function") {
                    cw.muatDataPembukuan();
                    frameRef.iframe.dataset.hmrRenderedOrdersTs = String(topOrdersTs || Date.now());
                    delete frameRef.iframe.dataset.hmrDirty;
                  } else if (indukAdaOrder && typeof cw.segarkanTampilanSemuaHalaman === "function") {
                    cw.segarkanTampilanSemuaHalaman({
                      master: Array.isArray(scTop.master) ? scTop.master : [],
                      orders: scTop.orders,
                      pembukuan: Array.isArray(scTop.pembukuan) ? scTop.pembukuan : []
                    });
                    frameRef.iframe.dataset.hmrRenderedOrdersTs = String(topOrdersTs || Date.now());
                    delete frameRef.iframe.dataset.hmrDirty;
                  } else {
                    frameRef.iframe.dataset.hmrDirty = "1";
                  }
                  try { cw.postMessage({ type: "HMR_SILENT_SYNC_WAKE", instant: true, ts: Date.now() }, "*"); } catch (eW) {}
                }
              }
            } catch (eGuard) {}
          }

          if (frameRef.iframe.dataset.hmrDirty === "1") {
            delete frameRef.iframe.dataset.hmrDirty;
            const listeningKeys = { slip: 1, unduhnota: 1, rekap: 1, master: 1, pembukuan: 1, sumber: 1, dashboardsumber: 1, notif: 1 };
            try {
              if (listeningKeys[keyRef] && frameRef.iframe.contentWindow) {
                frameRef.iframe.contentWindow.dispatchEvent(new CustomEvent("hmr-local-data-changed", { detail: { tabel: "all", instant: true, ts: Date.now() } }));
              } else if (frameRef.iframe.contentWindow) {
                const nowR = Date.now();
                const lastR = Number(frameRef.lastDirtyReloadTs || 0);
                if (nowR - lastR >= 15000) {
                  frameRef.lastDirtyReloadTs = nowR;
                  frameRef.iframe.contentWindow.location.reload();
                }
              }
            } catch (e) {}
          }

          try {
            if (typeof window.__hmrPicuDeltaRinganHp === "function") {
              window.__hmrPicuDeltaRinganHp("tab-" + keyRef);
            }
          } catch (eHp) {}
        }, 0);
      });
      return;
    }

    if (rec) {
      try { rec.iframe.src = "about:blank"; } catch (e) {}
      try { rec.iframe.remove(); } catch (e) {}
      frameCache.delete(key);
    }

    const iframe = document.createElement("iframe");
    iframe.className = "hmr-shell-iframe";
    iframe.dataset.hmrKey = key;
    iframe.setAttribute("frameborder", "0");
    iframe.setAttribute("allow", "camera; microphone; autoplay");
    iframe.style.cssText = "width:100%;height:100%;min-height:100%;border:0;display:block;background:transparent;";
    startShellLoader(key);
    const sep = fullUrl.indexOf("?") !== -1 ? "&" : "?";
    iframe.src = fullUrl + sep + "shell=1";
    const recBaru = { iframe: iframe, url: fullUrl, lastUsed: Date.now(), loaded: false };
    iframe.addEventListener("load", function () {
      recBaru.loaded = true;
      try { if (iframe.contentWindow && activeFrameKey === key) iframe.contentWindow.__hmrFrameActivated = true; } catch (eAct) {}
      syncThemeToFrame(iframe);
      if (activeFrameKey === key) onShellIframeHtmlLoaded(key);
    });

    // Bersihkan frame lama SEBELUM appendChild agar puncak RAM Android tetap minimal
    pruneOldFrames(key, Math.max(0, maxCachedFrames() - 1));
    host.appendChild(iframe);
    frameCache.set(key, recBaru);
    activeFrameKey = key;
  }

  function navigateShell(key, queryStr) {
    if (key === "resimarketplace") key = "resi-marketplace";
    const tamuBaca = isModeBacaTamuShell();
    if (key === "unduhnota" && !isMobileDeviceNow() && !tamuBaca) {
      if (typeof window.showToast === "function") window.showToast("📱 Menu Unduh Nota khusus untuk HP Android.");
      return;
    }
    if (tamuBaca && key !== "unduhnota" && key !== "pengaturan") {
      if (typeof window.showToast === "function") window.showToast("⛔ Mode Baca Saja hanya dapat mengakses Unduh Nota & Pengaturan.");
      if (!isInIframe() && document.getElementById("page-order") && activeFrameKey !== "unduhnota" && activeFrameKey !== "pengaturan") {
        navigateShell("unduhnota");
      }
      return;
    }
    const map = getPageMap();
    const target = map[key] || (basename(key).endsWith(".html") ? key : "");
    if (!target) return;
    /* HMR_SHELL_ACL_GUARD */
    if (key !== "pengaturan" && typeof window.cekIzinMenu === "function") {
      const izinKey = key === "resi-marketplace" ? "resimarketplace" : key;
      const bolehSilviKa = izinKey === "kelolaakses" && typeof window.adalahAdminSilvi === "function" && window.adalahAdminSilvi();
      const bolehEditOrder = key === "order" && /(?:^|\?|&)edit=/.test(String(queryStr || "")) && typeof window.cekIzinAksi === "function" && window.cekIzinAksi("edit_order") === true;
      if (!bolehSilviKa && !bolehEditOrder && !window.cekIzinMenu(izinKey)) {
        if (typeof window.showToast === "function") window.showToast("⛔ Menu ini tidak tersedia untuk ID akses Anda.");
        return;
      }
    }

    if (isInIframe()) {
      try {
        if (window.parent && typeof window.parent.bukaSubpageHmr === "function") {
          window.parent.bukaSubpageHmr(key, queryStr);
          return;
        }
      } catch (e) {}
    }

    if (__navSwitchSafetyTimer) { clearTimeout(__navSwitchSafetyTimer); __navSwitchSafetyTimer = null; }
    __navSwitching = true;
    __navSwitchSafetyTimer = setTimeout(() => {
      __navSwitching = false;
      __navSwitchSafetyTimer = null;
      bersihkanPengunciLayarNavigasi();
    }, 2500);

    try {
      bersihkanPengunciLayarNavigasi();

      // Jika target adalah Input Order dan shell ini sudah memuat #page-order -> tampilkan instan 0 ms!
      if (key === "order" && document.getElementById("page-order")) {
        showNativeOrder(queryStr);
        return;
      }

      const qs = queryStr ? (queryStr.startsWith("?") ? queryStr : "?" + queryStr) : "";
      const fullUrl = target + qs;

      closeMobileSidebarIfOpen();
      markActiveNav(key);
      showCachedOrCreateFrame(key, fullUrl);

      try {
        sessionStorage.setItem("hmr_shell_active_key", key);
        sessionStorage.setItem("hmr_shell_active_url", fullUrl);
        if (!isInIframe() && document.getElementById("page-order")) {
          const targetHash = "#" + encodeURIComponent(key);
          if (location.hash !== targetHash) {
            history.replaceState(null, "", location.pathname + location.search + targetHash);
          }
        }
      } catch (e) {}
    } catch (errNav) {
      console.error("Gagal pindah menu shell:", errNav);
      bersihkanPengunciLayarNavigasi();
    } finally {
      __navSwitching = false;
      if (__navSwitchSafetyTimer) { clearTimeout(__navSwitchSafetyTimer); __navSwitchSafetyTimer = null; }
    }
  }

  window.addEventListener("pageshow", bersihkanPengunciLayarNavigasi);
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") bersihkanPengunciLayarNavigasi();
  });

  function normalizeShellKey(k) {
    const raw = String(k || "").trim();
    if (raw === "resimarketplace" || raw === "resimarketplace.html") return "resi-marketplace";
    return raw;
  }

  window.bukaSubpageHmr = function (keyOrUrl, queryStr) {
    const norm = normalizeShellKey(keyOrUrl);
    const key = getPageMap()[norm] ? norm : urlToKey(norm);
    if (key) navigateShell(key, queryStr);
    else if (keyOrUrl) showCachedOrCreateFrame(basename(keyOrUrl), keyOrUrl);
  };

  window.tutupSubpageHmr = function () {
    if (document.getElementById("page-order")) {
      showNativeOrder("");
    }
  };

  if (isInIframe()) {
    const injectIframeCleanCss = () => {
      if (document.getElementById("hmr-iframe-clean-css")) return;
      const st = document.createElement("style");
      st.id = "hmr-iframe-clean-css";
      st.textContent = [
        "#main-sidebar, #sidebar-overlay, header.md\\:hidden, #fab-menu-android, #hmr-mobile-bottom-bar, #modalNamaPerangkat,",
        "#hmr-win-dock, #hmr-quick-search-btn, #modal-quick-search-global,",
        "#hmr-notif-center, #hmr-notif-trigger, #hmr-notif-panel, #wadah-notif-produksi,",
        "#connection-banner, #status-koneksi, #badge-online, #online-status, [id*='sinyal'], [id*='online-badge'] {",
        "  display: none !important; visibility: hidden !important; pointer-events: none !important;",
        "}",
        "html, body { --hmr-dock-h: 0px !important; zoom: 1 !important; width: 100% !important; min-height: 100% !important; margin: 0 !important; box-sizing: border-box !important; }",
        "html:not(.theme-dark):not(.dark), html:not(.theme-dark):not(.dark) body:not(.theme-dark), html:not(.theme-dark):not(.dark):not(.is-logistik-android) body:not(.theme-dark) { background: transparent !important; background-color: transparent !important; background-image: none !important; }",
        "html:not(.theme-dark):not(.dark) body:not(.theme-dark) > div.flex.flex-1 { background: transparent !important; background-color: transparent !important; background-image: none !important; }",
        "body:not(:has(main)) { padding: 58px 18px 28px 18px !important; max-width: 100% !important; }",
        "main { width: 100% !important; max-width: 100% !important; margin-left: 0 !important; padding: 60px 20px 28px 20px !important; zoom: 1 !important; box-sizing: border-box !important; }",
        "#page-rekap, #page-slip, #page-master, #page-dashboardsumber, #page-kelolaakses, #page-notif,",
        "main > .max-w-7xl, main > .max-w-6xl, main > .max-w-5xl, body > .max-w-7xl, body > main.max-w-7xl, body > div > .max-w-7xl {",
        "  max-width: 100% !important; width: 100% !important;",
        "}",
        "button.btn-unduh-putih-fix, button.from-slate-800, button.bg-slate-800, button.bg-slate-900 { color: #ffffff !important; }",
        "button.btn-unduh-putih-fix i, button.from-slate-800 i, button.bg-slate-800 i, button.bg-slate-900 i { color: #e2e8f0 !important; }",
        "button[onclick*=\"pindahHalaman('index.html')\"], button[onclick*='pindahHalaman(\"index.html\")'], a[href=\"index.html\"].fixed {",
        "  display: none !important;",
        "}",
        "@media (max-width: 767px) {",
        "  html, body { height: 100% !important; min-height: 100% !important; overflow-x: hidden !important; -webkit-overflow-scrolling: touch; }",
        "  main { padding: 12px 10px calc(120px + env(safe-area-inset-bottom, 0px)) 10px !important; -webkit-overflow-scrolling: touch; }",
        "  body:not(:has(main)) { padding: 12px 10px calc(120px + env(safe-area-inset-bottom, 0px)) 10px !important; }",
        "  #hmr-owner-ka-desktop-tabs { display: flex !important; flex-wrap: nowrap !important; gap: 6px !important; width: 100% !important; margin: 4px 0 12px 0 !important; padding: 4px !important; }",
        "  #hmr-owner-ka-desktop-tabs .hmr-ka-dtab-btn { flex: 1 1 0% !important; justify-content: center !important; padding: 8px 6px !important; font-size: 11px !important; white-space: nowrap !important; }",
        "  #modal-detail-buku-mobile, #modalDetailAndroidSlip { padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px)) !important; }",
        "}"
      ].join("\n");
      (document.head || document.documentElement).appendChild(st);
    };
    injectIframeCleanCss();
    document.addEventListener("DOMContentLoaded", injectIframeCleanCss);
    const laporKeInduk = (pct, teks) => {
      try {
        const myKey = urlToKey(location.pathname);
        if (window.parent && typeof window.parent.__hmrShellDataProgress === "function") {
          window.parent.__hmrShellDataProgress(myKey, pct, teks);
        }
      } catch (e) {}
    };
    const pasangHookDataProgress = () => {
      if (!window.DatabaseAPI || typeof window.DatabaseAPI.getAllData !== "function" || window.DatabaseAPI.getAllData.__hmrProgWrapped) return;
      const origGet = window.DatabaseAPI.getAllData;
      const wrappedGet = function (onSuccess, onFailure) {
        laporKeInduk(60, "Membaca data lokal...");
        let sudahSelesai = false;
        const tandaiSiap = () => {
          if (sudahSelesai) return;
          sudahSelesai = true;
          requestAnimationFrame(() => setTimeout(() => laporKeInduk(100, "Data siap ditampilkan"), 80));
        };
        const wrappedOk = function (res) {
          try { if (typeof onSuccess === "function") onSuccess.apply(this, arguments); } finally {
            const adaIsi = res && (
              (Array.isArray(res.orders) && res.orders.length > 0) ||
              (Array.isArray(res.master) && res.master.length > 0) ||
              (Array.isArray(res.pembukuan) && res.pembukuan.length > 0)
            );
            if (adaIsi) tandaiSiap();
            else laporKeInduk(78, "Menarik data dari server...");
          }
        };
        const wrappedFail = function () {
          try { if (typeof onFailure === "function") onFailure.apply(this, arguments); } finally { tandaiSiap(); }
        };
        const ret = origGet.call(this, wrappedOk, wrappedFail);
        if (ret && typeof ret.finally === "function") {
          ret.finally(() => tandaiSiap());
        }
        return ret;
      };
      wrappedGet.__hmrProgWrapped = true;
      window.DatabaseAPI.getAllData = wrappedGet;
    };
    pasangHookDataProgress();
    document.addEventListener("DOMContentLoaded", pasangHookDataProgress);
    let _cekApiT = setInterval(() => {
      if (window.DatabaseAPI && window.DatabaseAPI.getAllData) {
        pasangHookDataProgress();
        clearInterval(_cekApiT);
      }
    }, 50);
    setTimeout(() => clearInterval(_cekApiT), 4000);
    const bridgeIframeNav = () => {
      if (typeof window.hmrNavigasiMenu === "function" && !window.hmrNavigasiMenu.__hmrIframeBridge) {
        const origNav = window.hmrNavigasiMenu;
        const bridged = function (menuKey, queryStr) {
          let k = String(menuKey || "").trim();
          if (k === "resimarketplace") k = "resi-marketplace";
          try {
            if (k && getPageMap()[k] && window.parent && typeof window.parent.bukaSubpageHmr === "function") {
              window.parent.bukaSubpageHmr(k, queryStr);
              return;
            }
          } catch (e) {}
          return origNav.apply(this, arguments);
        };
        bridged.__hmrIframeBridge = true;
        window.hmrNavigasiMenu = bridged;
      }
    };
    bridgeIframeNav();
    document.addEventListener("DOMContentLoaded", bridgeIframeNav);
    window.addEventListener("load", bridgeIframeNav);

    // Forward Ctrl+K / Cmd+K (khusus Desktop non-touch) dari semua 18 halaman iframe ke Cari Cepat shell induk
    document.addEventListener("keydown", function (ev) {
      if (isMobileDeviceNow()) return;
      const isFinePointer = !window.matchMedia || window.matchMedia("(hover: hover)").matches;
      if (!isFinePointer) return;
      if ((ev.metaKey || ev.ctrlKey) && String(ev.key || "").toLowerCase() === "k") {
        ev.preventDefault();
        ev.stopPropagation();
        try {
          if (window.top && typeof window.top.bukaQuickSearch === "function") {
            window.top.bukaQuickSearch(false);
            return;
          }
        } catch (e) {}
        try {
          if (window.top && typeof window.top.postMessage === "function") {
            window.top.postMessage({ type: "HMR_OPEN_QUICK_SEARCH" }, "*");
          }
        } catch (e) {}
      } else if (ev.key === "Escape") {
        try {
          if (window.top && typeof window.top.tutupQuickSearch === "function") {
            const topModal = window.top.document && window.top.document.getElementById("modal-quick-search-global");
            if (topModal && !topModal.classList.contains("hidden")) {
              window.top.tutupQuickSearch();
            }
          }
        } catch (e) {}
      }
    }, true);
  } else {
    // Shell induk menerima sinyal postMessage aman dari iframe untuk membuka Cari Cepat
    window.addEventListener("message", function (ev) {
      try {
        if (!ev || !ev.data || ev.data.type !== "HMR_OPEN_QUICK_SEARCH") return;
        const okOrigin = !ev.origin || ev.origin === window.location.origin || ev.origin === "null";
        if (!okOrigin) return;
        if (typeof window.bukaQuickSearch === "function") {
          window.bukaQuickSearch(false);
        }
      } catch (e) {}
    });
  }

  const rxTab = new RegExp("switchTab\\s*\\(\\s*['\"]" + "([^'\"]+)" + "['\"]");
  const rxPage = new RegExp("pindahHalaman\\s*\\(\\s*['\"]" + "([^'\"]+)" + "['\"]");

  document.addEventListener("click", function (ev) {
    if (isInIframe()) return;
    const btn = ev.target && ev.target.closest ? ev.target.closest("#main-sidebar button[onclick], #main-sidebar a[href]") : null;
    if (!btn) return;

    if (btn.tagName === "A") {
      const href = btn.getAttribute("href") || "";
      if (!href || href.startsWith("#") || /^https?:/i.test(href)) return;
      const key = urlToKey(href);
      if (key) {
        ev.preventDefault();
        navigateShell(key);
      }
      return;
    }

    const oc = btn.getAttribute("onclick") || "";
    const mTab = oc.match(rxTab);
    const mPage = oc.match(rxPage);
    const rawKey = mTab ? mTab[1] : (mPage ? urlToKey(mPage[1]) : "");
    const key = normalizeShellKey(rawKey);
    if (key && getPageMap()[key]) {
      ev.preventDefault();
      ev.stopPropagation();
      navigateShell(key);
    }
  }, true);

  if (!isInIframe()) {
    const _curTopKey = normalizeShellKey(urlToKey(location.pathname));
    if (_curTopKey && _curTopKey !== "order") {
      try {
        if (bolehAutoNavigasi("hmr_shell_entry_redirect_ts", 15000)) {
          location.replace("index.html" + (location.search || "") + "#" + encodeURIComponent(_curTopKey));
          return;
        }
      } catch (e) {}
    }
    const isIndexShell = () => _curTopKey === "order" || !!document.getElementById("page-order");
    window.__hmrSpaHost = true;
    if (_curTopKey === "order") {
      window.__hmrBootPreloadPending = true;
    }
    function bolehPreloadMenu(key, praLogin) {
      if (praLogin) return true;
      const tamuBaca = isModeBacaTamuShell();
      if (tamuBaca) return key === "unduhnota" || key === "pengaturan";
      if (key === "unduhnota" && !isMobileDeviceNow()) return false;
      if (typeof window.cekIzinMenu === "function") {
        const izinKey = key === "resi-marketplace" ? "resimarketplace" : key;
        const bolehSilviKa = izinKey === "kelolaakses" && typeof window.adalahAdminSilvi === "function" && window.adalahAdminSilvi();
        if (!bolehSilviKa && !window.cekIzinMenu(izinKey)) return false;
      }
      return true;
    }
    function selesaikanGerbangBootPreload() {
      if (window.__hmrBootPreloadDoneEmitted) return;
      window.__hmrBootPreloadDoneEmitted = true;
      window.__hmrBootPreloadPending = false;
      const el = document.getElementById("hmr-boot-preload-overlay");
      if (el) el.style.display = "none";
      try { window.dispatchEvent(new Event("hmr-boot-preload-done")); } catch (e) {}
      if (typeof window.terapkanHakAksesKeUI === "function") {
        setTimeout(() => { try { window.terapkanHakAksesKeUI(); } catch (e) {} }, 60);
      }
    }
    function buatOverlayBootPreload() {
      let el = document.getElementById("hmr-boot-preload-overlay");
      if (!el) {
        el = document.createElement("div");
        el.id = "hmr-boot-preload-overlay";
        el.style.cssText = "position:fixed;inset:0;z-index:100050;display:none;align-items:center;justify-content:center;background:rgba(248,250,252,0.95);backdrop-filter:blur(8px);padding:16px;";
        el.innerHTML =
          '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:1.75rem;padding:22px 24px;width:min(360px,90vw);box-shadow:0 22px 48px rgba(15,23,42,0.16);font-family:sans-serif;text-align:left;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">' +
              '<span style="font-size:13px;font-weight:900;color:#0f172a;">Menyiapkan 5 Menu Utama</span>' +
              '<span id="hmr-bp-pct" style="font-size:14px;font-weight:900;color:#2563eb;font-variant-numeric:tabular-nums;">10%</span>' +
            '</div>' +
            '<div style="height:9px;background:#e2e8f0;border-radius:999px;overflow:hidden;">' +
              '<div id="hmr-bp-bar" style="height:100%;width:10%;background:linear-gradient(90deg,#2563eb,#38bdf8);transition:width 220ms ease;"></div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;">' +
              '<span id="hmr-bp-sub" style="font-size:10.5px;font-weight:700;color:#64748b;">Menyiapkan data aplikasi...</span>' +
              '<button type="button" id="hmr-bp-skip" style="font-size:10px;font-weight:800;color:#475569;background:#f1f5f9;border:0;border-radius:999px;padding:4px 10px;cursor:pointer;">Lewati</button>' +
            '</div>' +
          '</div>';
        document.body.appendChild(el);
        const btnSkip = document.getElementById("hmr-bp-skip");
        if (btnSkip) btnSkip.onclick = () => selesaikanGerbangBootPreload();
      }
      return el;
    }
    function setBootPreloadUI(pct, sub) {
      const pEl = document.getElementById("hmr-bp-pct");
      const bEl = document.getElementById("hmr-bp-bar");
      const sEl = document.getElementById("hmr-bp-sub");
      const p = Math.max(0, Math.min(100, Math.round(pct)));
      if (pEl) pEl.textContent = p + "%";
      if (bEl) bEl.style.width = p + "%";
      if (sEl && sub) sEl.textContent = sub;
    }
    function sinkronAksesDanDataKeSemuaFrame() {
      const scTop = window.__hmrSharedCache || {};
      const hasOrders = Array.isArray(scTop.orders) && scTop.orders.length > 0;
      const hasMaster = Array.isArray(scTop.master) && scTop.master.length > 0;
      const hasBuku = Array.isArray(scTop.pembukuan) && scTop.pembukuan.length > 0;
      frameCache.forEach((rec, key) => {
        try {
          const cw = rec && rec.iframe && rec.iframe.contentWindow;
          if (!cw) return;
          if (window.aksesAktif) {
            cw.aksesAktif = window.aksesAktif;
            if (typeof cw.terapkanHakAksesKeUI === "function") cw.terapkanHakAksesKeUI();
          }
          const butuhOrderKosong = (key === "slip" || key === "rekap" || key === "unduhnota") && hasOrders && (!Array.isArray(cw.orderData) || cw.orderData.length === 0);
          const butuhMasterKosong = (key === "master") && hasMaster && (!Array.isArray(cw.masterData) || cw.masterData.length === 0);
          if ((butuhOrderKosong || butuhMasterKosong) && typeof cw.segarkanTampilanSemuaHalaman === "function") {
            cw.segarkanTampilanSemuaHalaman({
              master: hasMaster ? scTop.master : [],
              orders: hasOrders ? scTop.orders : [],
              pembukuan: hasBuku ? scTop.pembukuan : []
            });
          } else {
            cw.dispatchEvent(new CustomEvent("hmr-local-data-changed", { detail: { tabel: "all", source: "boot-preload" } }));
          }
        } catch (e) {}
      });
    }
    function preloadSatuFrameSiap(key, praLogin) {
      return new Promise((resolve) => {
        if (frameCache.has(key) || !bolehPreloadMenu(key, praLogin)) { resolve(); return; }
        const host = findContentHost();
        const target = getPageMap()[key];
        if (!host || !target) { resolve(); return; }

        const iframe = document.createElement("iframe");
        iframe.className = "hmr-shell-iframe";
        iframe.dataset.hmrKey = key;
        iframe.dataset.hmrPreload = "1";
        iframe.setAttribute("frameborder", "0");
        iframe.style.cssText = "position:fixed;left:-200vw;top:0;width:100vw;height:100vh;border:0;visibility:hidden;pointer-events:none;background:transparent;";

        const rec = { iframe: iframe, url: target, lastUsed: Date.now(), loaded: false };
        let selesai = false;
        let tAfterLoad = null;
        const akhiri = () => {
          if (selesai) return;
          selesai = true;
          clearTimeout(tMax);
          if (tAfterLoad) clearTimeout(tAfterLoad);
          _preloadReadyHooks.delete(key);
          if (activeFrameKey !== key) {
            iframe.style.cssText = "width:100%;height:100%;min-height:100%;border:0;display:none;background:transparent;";
          } else {
            iframe.style.cssText = "width:100%;height:100%;min-height:100%;border:0;display:block;background:transparent;";
          }
          resolve();
        };
        const tMax = setTimeout(akhiri, 5500);
        _preloadReadyHooks.set(key, () => setTimeout(akhiri, 120));

        iframe.addEventListener("load", function () {
          rec.loaded = true;
          syncThemeToFrame(iframe);
          if (activeFrameKey === key) onShellIframeHtmlLoaded(key);
          tAfterLoad = setTimeout(akhiri, key === "pembukuan" ? 1100 : 2200);
        });
        iframe.addEventListener("error", akhiri);

        const sep = target.indexOf("?") !== -1 ? "&" : "?";
        iframe.src = target + sep + "shell=1&preload=1";
        host.appendChild(iframe);
        frameCache.set(key, rec);
      });
    }
    function mulaiBootPreload5Menu() {
      if (window.__hmrPriorityPreloadStarted || !isIndexShell()) {
        if (!isIndexShell()) selesaikanGerbangBootPreload();
        return;
      }
      window.__hmrPriorityPreloadStarted = true;

      // Selesaikan gerbang boot segera (tanpa overlay pemblokir layar di HP maupun Desktop)
      selesaikanGerbangBootPreload();

      // Di HP/Android: on-demand penuh (hemat RAM WebView)
      if (isMobileDeviceNow()) return;

      // Di Laptop Windows / Desktop: preload ringan 2 menu terpopuler ("slip", "rekap") satu per satu saat IDLE
      // setelah halaman utama selesai dimuat agar perpindahan pertama terasa instan tanpa memblokir boot!
      const jadwalkanIdle = (fn, delayMs) => {
        setTimeout(() => {
          if (typeof window.requestIdleCallback === "function") {
            window.requestIdleCallback(() => fn(), { timeout: 2500 });
          } else {
            fn();
          }
        }, delayMs);
      };

      jadwalkanIdle(async () => {
        try {
          if (document.hidden) return;
          const mInit = document.getElementById("modal-unduh-awal-data");
          if (mInit && !mInit.classList.contains("hidden")) return;
          const praLogin = !String(localStorage.getItem("sarimbit_akses_kode") || "").trim();
          if (praLogin) return; // Tunggu sampai user login ID akses agar tidak preload sebelum izin jelas

          const DESKTOP_IDLE_KEYS = ["slip", "rekap"];
          for (const k of DESKTOP_IDLE_KEYS) {
            if (document.hidden) break;
            if (frameCache.has(k) || !bolehPreloadMenu(k, false)) continue;
            await preloadSatuFrameSiap(k, false);
            await new Promise(r => setTimeout(r, 450));
          }
        } catch (e) {}
      }, 1500);
    }

    // Hook pasca-login & pasca-logout ID: sinkronkan hak akses ke semua iframe & buang menu yang tidak diizinkan ID
    let __hmrLastLoginKode = String(localStorage.getItem("sarimbit_akses_kode") || "").trim().toUpperCase();
    function pasangHookPascaLoginAkses() {
      if (typeof window.terapkanHakAksesKeUI !== "function" || window.terapkanHakAksesKeUI.__hmrSpaAksesHooked) return;
      const origTerapkan = window.terapkanHakAksesKeUI;
      const wrappedTerapkan = function () {
        const res = origTerapkan.apply(this, arguments);
        try {
          const kodeNow = String(localStorage.getItem("sarimbit_akses_kode") || "").trim().toUpperCase();
          Array.from(frameCache.entries()).forEach(([k, rec]) => {
            if (k !== "pengaturan" && !bolehPreloadMenu(k, false)) {
              try { rec.iframe.src = "about:blank"; } catch (e) {}
              try { rec.iframe.remove(); } catch (e) {}
              frameCache.delete(k);
              if (activeFrameKey === k) {
                activeFrameKey = "";
              }
            }
          });
          sinkronAksesDanDataKeSemuaFrame();
          if (kodeNow !== __hmrLastLoginKode) {
            const prevKode = __hmrLastLoginKode;
            __hmrLastLoginKode = kodeNow;
            if (kodeNow) {
              if (isIndexShell()) {
                const butuhPindahUtama = !prevKode || !activeFrameKey || (activeFrameKey === "unduhnota" && !isMobileDeviceNow()) || !bolehPreloadMenu(activeFrameKey, false);
                if (butuhPindahUtama) {
                  const cand = ["order", "slip", "rekap", "master", "unduhnota", "dashboard", "logistik", "pembukuan", "stoksacha", "dashboardsumber", "pengaturan"];
                  const tujuan = cand.find(k => (k !== "unduhnota" || isMobileDeviceNow()) && (typeof window.cekIzinMenu !== "function" || window.cekIzinMenu(k))) || "pengaturan";
                  setTimeout(() => { try { navigateShell(tujuan); } catch (eNav) {} }, 40);
                }
              }
              (async () => {
                if (window.DatabaseAPI && typeof window.DatabaseAPI.panaskanCacheLokal === "function") {
                  await window.DatabaseAPI.panaskanCacheLokal();
                }
                setTimeout(sinkronAksesDanDataKeSemuaFrame, 150);
                setTimeout(sinkronAksesDanDataKeSemuaFrame, 900);
                if (!isMobileDeviceNow()) {
                  for (const k of ["slip", "rekap"]) {
                    if (!frameCache.has(k) && bolehPreloadMenu(k, false)) {
                      await preloadSatuFrameSiap(k, false);
                    }
                  }
                }
              })();
            } else {
              if (isIndexShell() && activeFrameKey !== "unduhnota") {
                setTimeout(() => { try { if (isModeBacaTamuShell()) navigateShell("unduhnota"); } catch (eNav) {} }, 30);
              }
              setTimeout(sinkronAksesDanDataKeSemuaFrame, 120);
            }
          }
        } catch (e) {}
        return res;
      };
      wrappedTerapkan.__hmrSpaAksesHooked = true;
      window.terapkanHakAksesKeUI = wrappedTerapkan;
    }

    pasangHookPascaLoginAkses();
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        pasangHookPascaLoginAkses();
        mulaiBootPreload5Menu();
      });
    } else {
      mulaiBootPreload5Menu();
    }
    window.addEventListener("load", function () {
      pasangHookPascaLoginAkses();
      mulaiBootPreload5Menu();
    });
    ensureHostFrameCss();
    document.addEventListener("DOMContentLoaded", ensureHostFrameCss);
    const pulihkanHalamanShellSetelahRefresh = () => {
      if (!document.getElementById("page-order")) return;
      try {
        const hashKey = normalizeShellKey(decodeURIComponent((location.hash || "").replace(/^#/, "").trim()));
        if (isModeBacaTamuShell()) {
          navigateShell(hashKey === "pengaturan" ? "pengaturan" : "unduhnota");
          return;
        }
        const sp = new URLSearchParams(location.search);
        if (sp.get("edit") || sp.get("tab")) return;
        const savedKey = normalizeShellKey((sessionStorage.getItem("hmr_shell_active_key") || "").trim());
        const keyPulih = (hashKey && getPageMap()[hashKey]) ? hashKey : ((savedKey && getPageMap()[savedKey]) ? savedKey : "");
        if (keyPulih && keyPulih !== "order") {
          navigateShell(keyPulih);
        } else {
          markActiveNav("order");
        }
      } catch (e) {}
    };

    const bungkusNavigasiShell = () => {
      if (!isIndexShell()) return;
      if (typeof window.hmrNavigasiMenu === "function" && !window.hmrNavigasiMenu.__hmrShellWrapped) {
        const origNav = window.hmrNavigasiMenu;
        const wrappedNav = function (menuKey, queryStr) {
          const k = normalizeShellKey(menuKey);
          if (k && getPageMap()[k]) {
            const izinKey = k === "resi-marketplace" ? "resimarketplace" : k;
            const bolehSilviKa = izinKey === "kelolaakses" && typeof window.adalahAdminSilvi === "function" && window.adalahAdminSilvi();
            const bolehEditOrder = k === "order" && /(?:^|\?|&)edit=/.test(String(queryStr || "")) && typeof window.cekIzinAksi === "function" && window.cekIzinAksi("edit_order") === true;
            if (k !== "pengaturan" && typeof window.cekIzinMenu === "function" && !bolehSilviKa && !bolehEditOrder && !window.cekIzinMenu(izinKey)) {
              if (typeof window.showToast === "function") window.showToast("⛔ Menu ini tidak tersedia untuk ID akses Anda.");
              return;
            }
            navigateShell(k, queryStr);
            return;
          }
          return origNav.apply(this, arguments);
        };
        wrappedNav.__hmrShellWrapped = true;
        window.hmrNavigasiMenu = wrappedNav;
      }
    };

    window.addEventListener("hashchange", function () {
      if (!document.getElementById("page-order")) return;
      let hk = "";
      try { hk = normalizeShellKey(decodeURIComponent((location.hash || "").replace(/^#/, "").trim())); } catch (e) { hk = ""; }
      if (isModeBacaTamuShell()) {
        if (hk === "pengaturan") {
          if (window.__hmrShellActiveKey !== "pengaturan") navigateShell("pengaturan");
        } else {
          if (hk && hk !== "unduhnota" && typeof window.showToast === "function") {
            window.showToast("⛔ Mode Baca Saja hanya dapat mengakses Unduh Nota & Pengaturan.");
          }
          if (window.__hmrShellActiveKey !== "unduhnota" || location.hash !== "#unduhnota") {
            navigateShell("unduhnota");
          }
        }
        return;
      }
      if (hk && getPageMap()[hk] && hk !== window.__hmrShellActiveKey) navigateShell(hk);
      else if (!hk && window.__hmrShellActiveKey && window.__hmrShellActiveKey !== "order") showNativeOrder("");
    });

    bungkusNavigasiShell();
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        bungkusNavigasiShell();
        pulihkanHalamanShellSetelahRefresh();
      });
    } else {
      bungkusNavigasiShell();
      pulihkanHalamanShellSetelahRefresh();
    }
    window.addEventListener("load", bungkusNavigasiShell);
  }

  try {
    new MutationObserver(function () {
      frameCache.forEach((rec) => syncThemeToFrame(rec.iframe));
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  } catch (e) {}
})();
