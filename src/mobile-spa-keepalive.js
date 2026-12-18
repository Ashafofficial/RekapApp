/* HMR_MOBILE_SPA_KEEPALIVE v6.1 - App Shell 1-Frame (Sidebar Tidak Ikut Refresh) */
(function () {
  if (window.__HMR_MOBILE_SPA_V6__) return;
  window.__HMR_MOBILE_SPA_V6__ = true;

  const DEFAULT_MAP = {
    order: "index.html",
    master: "master-barang.html",
    rekap: "rekap-barang.html",
    slip: "rincian-customer.html",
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

  function findContentHost() {
    return document.getElementById("hmr-shell-frame-host") || document.querySelector("main");
  }

  function syncThemeToFrame(iframe) {
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.documentElement) return;
      const isDark = document.documentElement.classList.contains("dark") || document.body.classList.contains("theme-dark");
      doc.documentElement.classList.toggle("dark", isDark);
      if (doc.body) doc.body.classList.toggle("theme-dark", isDark);
    } catch (e) {}
  }

  function syncFrameHeight(iframe) {
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc) return;
      const h = Math.max(
        doc.body ? doc.body.scrollHeight : 0,
        doc.documentElement ? doc.documentElement.scrollHeight : 0,
        window.innerHeight - 64
      );
      iframe.style.height = h + "px";
    } catch (e) {}
  }

  function ensureSingleFrame(srcUrl) {
    const host = findContentHost();
    if (!host) {
      window.location.href = srcUrl;
      return null;
    }

    Array.from(host.children).forEach((el) => {
      if (el.id !== "hmr-single-shell-iframe") {
        el.dataset.hmrPrevDisplay = el.style.display || "";
        el.style.display = "none";
      }
    });

    const old = document.getElementById("hmr-single-shell-iframe");
    if (old) {
      try { old.src = "about:blank"; } catch (e) {}
      try { old.remove(); } catch (e) {}
    }

    const iframe = document.createElement("iframe");
    iframe.id = "hmr-single-shell-iframe";
    iframe.setAttribute("frameborder", "0");
    iframe.style.cssText = "width:100%;min-height:calc(100vh - 64px);border:0;display:block;background:transparent;";

    const sep = srcUrl.indexOf("?") !== -1 ? "&" : "?";
    iframe.src = srcUrl + sep + "shell=1";

    iframe.addEventListener("load", function () {
      syncThemeToFrame(iframe);
      syncFrameHeight(iframe);
      setTimeout(() => syncFrameHeight(iframe), 250);
      setTimeout(() => syncFrameHeight(iframe), 900);
    });

    host.appendChild(iframe);
    return iframe;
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
    document.querySelectorAll(".nav-btn, [id^=\"nav-\"]").forEach((el) => {
      el.classList.remove("active-link");
    });
    const targetNav = document.getElementById("nav-" + key);
    if (targetNav) targetNav.classList.add("active-link");
  }

  function navigateShell(key, queryStr) {
    const map = getPageMap();
    const target = map[key] || (basename(key).endsWith(".html") ? key : "");
    if (!target) return;

    if (isInIframe()) {
      try {
        if (window.parent && typeof window.parent.bukaSubpageHmr === "function") {
          window.parent.bukaSubpageHmr(key, queryStr);
          return;
        }
      } catch (e) {}
    }

    const qs = queryStr ? (queryStr.startsWith("?") ? queryStr : "?" + queryStr) : "";
    const fullUrl = target + qs;

    closeMobileSidebarIfOpen();
    markActiveNav(key);

    const frame = ensureSingleFrame(fullUrl);
    if (!frame) return;

    try {
      sessionStorage.setItem("hmr_shell_active_key", key);
      sessionStorage.setItem("hmr_shell_active_url", fullUrl);
    } catch (e) {}
  }

  window.bukaSubpageHmr = function (keyOrUrl, queryStr) {
    const key = getPageMap()[keyOrUrl] ? keyOrUrl : urlToKey(keyOrUrl);
    if (key) navigateShell(key, queryStr);
    else if (keyOrUrl) ensureSingleFrame(keyOrUrl);
  };

  window.tutupSubpageHmr = function () {
    const iframe = document.getElementById("hmr-single-shell-iframe");
    if (iframe) {
      try { iframe.src = "about:blank"; } catch (e) {}
      try { iframe.remove(); } catch (e) {}
    }
    const host = findContentHost();
    if (host) {
      Array.from(host.children).forEach((el) => {
        if (el.dataset && Object.prototype.hasOwnProperty.call(el.dataset, "hmrPrevDisplay")) {
          el.style.display = el.dataset.hmrPrevDisplay;
          delete el.dataset.hmrPrevDisplay;
        }
      });
    }
  };

  if (isInIframe()) {
    const styleHideDup = document.createElement("style");
    styleHideDup.textContent = "#main-sidebar, #sidebar-overlay, header.md\\:hidden, #fab-menu-android { display: none !important; } main { width: 100% !important; margin-left: 0 !important; }";
    document.head && document.head.appendChild(styleHideDup);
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
    const key = mTab ? mTab[1] : (mPage ? urlToKey(mPage[1]) : "");
    if (key && getPageMap()[key]) {
      ev.preventDefault();
      ev.stopPropagation();
      navigateShell(key);
    }
  }, true);

  try {
    new MutationObserver(function () {
      syncThemeToFrame(document.getElementById("hmr-single-shell-iframe"));
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  } catch (e) {}
})();
