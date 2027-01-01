/* HMR Quick Search Anti-Overlap Fix v3 (Z-Index 280 < Toast 99999) */
(function () {
  if (window.__hmrQuickSearchFixLoaded) return;
  window.__hmrQuickSearchFixLoaded = true;
  try { if (window.self !== window.top) return; } catch (e) { return; }

  var style = document.createElement("style");
  style.id = "hmr-qs-overlap-fix-css";
  style.textContent =
    "body.hmr-qs-active #modal-quick-search-global{" +
      "z-index:280!important;" +
    "}" +
    "body.hmr-qs-active #modal-quick-search-global > div{" +
      "background:transparent!important;background-color:transparent!important;" +
    "}" +
    "body.hmr-qs-active #modal-quick-search-global .hmr-qs-bar," +
    "body.hmr-qs-active #modal-quick-search-global .hmr-qs-chips-wrap," +
    "body.hmr-qs-active #modal-quick-search-global #hasil-quick-search-global{" +
      "background-color:#ffffff!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;" +
    "}" +
    "body.hmr-qs-active #modal-quick-search-global #hasil-quick-search-global{" +
      "overflow-y:auto!important;overflow-x:hidden!important;-webkit-overflow-scrolling:touch!important;overscroll-behavior:contain!important;touch-action:pan-y!important;" +
    "}" +
    "html.theme-dark body.hmr-qs-active #modal-quick-search-global .hmr-qs-bar," +
    "body.theme-dark.hmr-qs-active #modal-quick-search-global .hmr-qs-bar," +
    "html.theme-dark body.hmr-qs-active #modal-quick-search-global .hmr-qs-chips-wrap," +
    "body.theme-dark.hmr-qs-active #modal-quick-search-global .hmr-qs-chips-wrap," +
    "html.theme-dark body.hmr-qs-active #modal-quick-search-global #hasil-quick-search-global," +
    "body.theme-dark.hmr-qs-active #modal-quick-search-global #hasil-quick-search-global," +
    "html.dark body.hmr-qs-active #modal-quick-search-global .hmr-qs-bar," +
    "body.dark.hmr-qs-active #modal-quick-search-global .hmr-qs-bar," +
    "html.dark body.hmr-qs-active #modal-quick-search-global .hmr-qs-chips-wrap," +
    "body.dark.hmr-qs-active #modal-quick-search-global .hmr-qs-chips-wrap," +
    "html.dark body.hmr-qs-active #modal-quick-search-global #hasil-quick-search-global," +
    "body.dark.hmr-qs-active #modal-quick-search-global #hasil-quick-search-global{" +
      "background-color:#0f172a!important;" +
    "}" +
    "body.hmr-qs-active [data-hmr-qs-suppressed='1']{" +
      "display:none!important;" +
    "}";
  (document.head || document.documentElement).appendChild(style);

  var blurTimer = null;
  var modalObs = null;

  function isModalQsTerbuka() {
    var m = document.getElementById("modal-quick-search-global");
    if (!m || !m.isConnected) return false;
    if (m.classList.contains("hidden")) return false;
    var cs = window.getComputedStyle(m);
    return cs.display !== "none" && cs.visibility !== "hidden";
  }

  function sembunyikanPengganggu(modal) {
    var targets = document.querySelectorAll(
      "#hmr-notif-center, #fab-menu-android, #hmr-mobile-bottom-bar, #connection-banner, #wadah-notif-produksi, [id*='sinyal'], [id*='online'], [id*='koneksi']"
    );
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      if (!el || el === modal || modal.contains(el)) continue;
      if (el.getAttribute("data-hmr-qs-suppressed") !== "1") {
        el.setAttribute("data-hmr-qs-suppressed", "1");
      }
    }
  }

  function pulihkanPengganggu() {
    var sup = document.querySelectorAll("[data-hmr-qs-suppressed='1']");
    for (var i = 0; i < sup.length; i++) {
      sup[i].removeAttribute("data-hmr-qs-suppressed");
    }
  }

  function pasangObserverModal(modal) {
    if (!modal || modalObs) return;
    try {
      modalObs = new MutationObserver(function () {
        sinkronQs();
      });
      modalObs.observe(modal, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
    } catch (e) {}
  }

  function sinkronQs() {
    var modal = document.getElementById("modal-quick-search-global");
    var inp = document.getElementById("input-quick-search-global");
    if (modal && !modalObs) pasangObserverModal(modal);

    var aktif = isModalQsTerbuka() || (inp && document.activeElement === inp);
    if (aktif) {
      if (modal) sembunyikanPengganggu(modal);
      document.body.classList.add("hmr-qs-active");
    } else {
      document.body.classList.remove("hmr-qs-active");
      pulihkanPengganggu();
    }
  }

  document.addEventListener("focusin", function (ev) {
    if (ev.target && ev.target.id === "input-quick-search-global") {
      clearTimeout(blurTimer);
      sinkronQs();
    }
  }, true);

  document.addEventListener("focusout", function (ev) {
    if (ev.target && ev.target.id === "input-quick-search-global") {
      clearTimeout(blurTimer);
      blurTimer = setTimeout(sinkronQs, 180);
    }
  }, true);

  document.addEventListener("input", function (ev) {
    if (ev.target && ev.target.id === "input-quick-search-global") {
      sinkronQs();
    }
  }, true);

  // Hook buka/tutup Quick Search agar sinkronQs hanya berjalan saat modal dibuka/ditutup (bukan pada setiap klik global)
  function pasangHookBukaTutupQs() {
    var modal = document.getElementById("modal-quick-search-global");
    if (modal && !modalObs) pasangObserverModal(modal);
    if (typeof window.bukaQuickSearch === "function" && !window.bukaQuickSearch.__qsFixHooked) {
      var origBuka = window.bukaQuickSearch;
      var wrappedBuka = function () {
        var r = origBuka.apply(this, arguments);
        setTimeout(sinkronQs, 20);
        return r;
      };
      wrappedBuka.__qsFixHooked = true;
      window.bukaQuickSearch = wrappedBuka;
    }
    if (typeof window.tutupQuickSearch === "function" && !window.tutupQuickSearch.__qsFixHooked) {
      var origTutup = window.tutupQuickSearch;
      var wrappedTutup = function () {
        var r = origTutup.apply(this, arguments);
        setTimeout(sinkronQs, 20);
        return r;
      };
      wrappedTutup.__qsFixHooked = true;
      window.tutupQuickSearch = wrappedTutup;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(function () { pasangHookBukaTutupQs(); sinkronQs(); }, 250);
    });
  } else {
    setTimeout(function () { pasangHookBukaTutupQs(); sinkronQs(); }, 250);
  }
  window.addEventListener("load", function () {
    pasangHookBukaTutupQs();
  });
})();
