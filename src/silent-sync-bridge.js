/* SILENT_CROSS_MENU_SYNC_BRIDGE v1 */
(function () {
  if (window.__HMR_SILENT_SYNC_BRIDGE_READY__) return;
  window.__HMR_SILENT_SYNC_BRIDGE_READY__ = true;

  var PAGE_HOOKS = {
  "admin.html": [
    {
      "name": "muatDataAplikasi",
      "arg": "none"
    }
  ],
  "dashboard.html": [
    {
      "name": "fetchDataFromBackend",
      "arg": "none"
    },
    {
      "name": "sinkronisasiUIDash",
      "arg": "none"
    }
  ],
  "datadouble.html": [
    {
      "name": "lakukanAudit",
      "arg": "none"
    }
  ],
  "master-barang.html": [
    { "name": "loadAllData", "arg": "none" },
    { "name": "renderMaster", "arg": "none" }
  ],
  "rekap-barang.html": [
    { "name": "loadAllData", "arg": "none" },
    { "name": "renderRekap", "arg": "none" }
  ],
  "sumber.html": [
    { "name": "renderDashboardSumber", "arg": "none" }
  ],
  "rincian-customer.html": [
    { "name": "loadAllData", "arg": "none" },
    { "name": "renderSlip", "arg": "none" }
  ],
  "log-aktivitas.html": [
    { "name": "renderLogAktivitas", "arg": "none" }
  ],
  "kelola-akses.html": [
    { "name": "renderKelolaAkses", "arg": "none" }
  ],
  "index.html": [
    {
      "name": "renderLogAktivitas",
      "arg": "none"
    },
    {
      "name": "renderKelolaAkses",
      "arg": "none"
    }
  ],
  "logistik.html": [
    {
      "name": "muatDataLogistik",
      "arg": "none"
    }
  ],
  "pembukuan.html": [
    {
      "name": "muatDataPembukuan",
      "arg": "none"
    },
    {
      "name": "sinkronisasiSenyap",
      "arg": "none"
    }
  ],
  "simulasidatabse.html": [
    {
      "name": "sinkronisasiSenyap",
      "arg": "none"
    }
  ],
  "stok-sacha.html": [
    {
      "name": "refreshData",
      "arg": "none"
    },
    {
      "name": "fetchAllRowsSacha",
      "arg": "none"
    }
  ],
  "widget-kpi.html": [
    {
      "name": "fetchWidgetData",
      "arg": "none"
    }
  ]
};
  var CHANNEL_NAME = "sarimbit_silent_sync_v1";
  var STORAGE_KEY = "hmr_silent_sync_signal";
  var COOLDOWN_MS = 5000;
  var STALE_MS = 25000;

  var pageName = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  var tabInstanceId = Math.random().toString(36).slice(2) + "_" + Date.now();
  var lastSyncAt = Date.now();
  var lastRemoteChangeAt = 0;
  var sedangSinkron = false;
  var antreSinkron = false;
  var bc = null;

  try {
    if ("BroadcastChannel" in window) bc = new BroadcastChannel(CHANNEL_NAME);
  } catch (e) {}

  function siarkanPerubahan(sumber) {
    var payload = {
      type: "HMR_DATA_CHANGED",
      page: pageName,
      tabId: tabInstanceId,
      sumber: sumber || "mutasi",
      ts: Date.now()
    };
    try { if (bc) bc.postMessage(payload); } catch (e) {}
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch (e) {}
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, "*");
      }
    } catch (e) {}
  }
  window.hmrSiarkanPerubahanData = siarkanPerubahan;

  // Pantau otomatis simpan/ubah/hapus ke Supabase agar menu lain langsung diberi tahu
  if (typeof window.fetch === "function" && !window.__HMR_FETCH_SYNC_WRAPPED__) {
    window.__HMR_FETCH_SYNC_WRAPPED__ = true;
    var origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
      var method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
      var isIgnoredTable = /\/rest\/v1\/(?:logs|akses_perangkat)(?:[/?#]|$)/i.test(url);
      var isMutasiCloud = /supabase\.co/i.test(url) && !isIgnoredTable && (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE");
      return origFetch(input, init).then(function (res) {
        if (isMutasiCloud && res && res.ok) {
          setTimeout(function () { siarkanPerubahan(method); }, 250);
        }
        return res;
      });
    };
  }

  function sedangInteraksi() {
    var ae = document.activeElement;
    if (ae) {
      var tag = String(ae.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || ae.isContentEditable) return true;
    }
    var modals = document.querySelectorAll("[id*='modal'], [id*='Modal'], .fixed.inset-0");
    for (var i = 0; i < modals.length; i++) {
      var el = modals[i];
      if (!el || el.id === "hmr-subpage-host" || el.id === "hmr-mobile-bottom-bar" || el.id === "toastContainer" || el.id === "sidebar-overlay") continue;
      var cs = getComputedStyle(el);
      if (cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity || "1") > 0.05) {
        var r = el.getBoundingClientRect();
        if (r.width > 120 && r.height > 120) return true;
      }
    }
    return false;
  }

  function halamanTerlihat() {
    if (document.visibilityState === "hidden") return false;
    try {
      if (window.frameElement) {
        var r = window.frameElement.getBoundingClientRect();
        if (r.width < 20 || r.height < 20) return false;
      }
    } catch (e) {}
    return true;
  }

  async function jalankanSinkronDiamDiam(paksa) {
    var isInstant = paksa === "instant";
    if (!isInstant && !navigator.onLine) return;
    if (sedangSinkron) return;
    if (!halamanTerlihat()) return;

    var now = Date.now();
    if (!isInstant && (now - lastSyncAt < COOLDOWN_MS)) return;
    var perlu = isInstant || Boolean(paksa) || (lastRemoteChangeAt > lastSyncAt) || (now - lastSyncAt > STALE_MS);
    if (!perlu) return;

    if (sedangInteraksi()) {
      antreSinkron = true;
      return;
    }

    var daftar = PAGE_HOOKS[pageName] || [];
    if (!daftar.length) return;

    sedangSinkron = true;
    antreSinkron = false;
    window.__HMR_SILENT_SYNC__ = true;

    var origAlert = window.alert;
    var origToast = typeof window.showToast === "function" ? window.showToast : null;

    window.alert = function () {};
    if (origToast) {
      window.showToast = function (msg, type) {
        if (window.__HMR_SILENT_SYNC__) return;
        return origToast.apply(this, arguments);
      };
    }

    try {
      for (var i = 0; i < daftar.length; i++) {
        var hook = daftar[i];
        var fn = window[hook.name];
        if (typeof fn !== "function") continue;
        try {
          var res;
          if (hook.arg === "true") res = fn(true);
          else if (hook.arg === "false") res = fn(false);
          else res = fn();
          if (res && typeof res.then === "function") await res;
        } catch (err) {}
      }
      lastSyncAt = Date.now();
    } finally {
      window.__HMR_SILENT_SYNC__ = false;
      window.alert = origAlert;
      if (origToast) window.showToast = origToast;
      sedangSinkron = false;
    }
  }

  function tanganiSinyalMasuk(data) {
    if (!data || typeof data !== "object") return;
    if (data.type === "HMR_DATA_CHANGED") {
      if (data.tabId && data.tabId === tabInstanceId) return;
      if (!data.tabId && data.page === pageName) return;
      lastRemoteChangeAt = Math.max(lastRemoteChangeAt, Number(data.ts) || Date.now());
      if (halamanTerlihat()) {
        setTimeout(function () { jalankanSinkronDiamDiam(true); }, 350);
      } else {
        antreSinkron = true;
      }
    } else if (data.type === "HMR_SILENT_SYNC_WAKE") {
      if (data.instant) {
        setTimeout(function () { jalankanSinkronDiamDiam("instant"); }, 40);
      } else {
        setTimeout(function () { jalankanSinkronDiamDiam(antreSinkron || lastRemoteChangeAt > lastSyncAt); }, 250);
      }
    }
  }

  if (bc) {
    bc.onmessage = function (ev) { tanganiSinyalMasuk(ev.data); };
  }

  window.addEventListener("storage", function (ev) {
    if (ev.key !== STORAGE_KEY || !ev.newValue) return;
    try { tanganiSinyalMasuk(JSON.parse(ev.newValue)); } catch (e) {}
  });

  window.addEventListener("message", function (ev) {
    tanganiSinyalMasuk(ev.data);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      jalankanSinkronDiamDiam(antreSinkron);
    }
  });

  window.addEventListener("focus", function () {
    jalankanSinkronDiamDiam(antreSinkron);
  });

  window.addEventListener("online", function () {
    setTimeout(function () { jalankanSinkronDiamDiam(true); }, 800);
  });

  document.addEventListener("focusout", function () {
    if (antreSinkron) {
      setTimeout(function () { jalankanSinkronDiamDiam(true); }, 500);
    }
  });

  // Deteksi perpindahan menu di induk & bangunkan iframe keep-alive yang baru tampil
  document.addEventListener("click", function (ev) {
    var nav = ev.target && ev.target.closest("#hmr-mobile-bottom-bar, #main-sidebar, [data-nav], nav");
    if (!nav) return;
    setTimeout(function () {
      var host = document.getElementById("hmr-subpage-host");
      var adaIframeTampil = false;
      if (host && getComputedStyle(host).display !== "none") {
        host.querySelectorAll("iframe").forEach(function (fr) {
          var r = fr.getBoundingClientRect();
          if (r.width > 50 && r.height > 50 && fr.contentWindow) {
            adaIframeTampil = true;
            try { fr.contentWindow.postMessage({ type: "HMR_SILENT_SYNC_WAKE", ts: Date.now() }, "*"); } catch (e) {}
          }
        });
      }
      if (!adaIframeTampil) {
        jalankanSinkronDiamDiam(antreSinkron);
      }
    }, 220);
  }, true);

  // Khusus iframe keep-alive: otomatis sinkron saat tampil kembali ke layar
  if (window.parent && window.parent !== window && "IntersectionObserver" in window) {
    try {
      var pernahTampil = false;
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            if (pernahTampil) jalankanSinkronDiamDiam(antreSinkron);
            pernahTampil = true;
          }
        });
      }, { threshold: 0.1 });
      obs.observe(document.documentElement);
    } catch (e) {}
  }

  // Pemeriksaan antrean tertunda saat user baru selesai menutup modal
  setInterval(function () {
    if (window.__hmrIsMobileHp && window.__hmrIsMobileHp()) return;
    if (antreSinkron && halamanTerlihat() && !sedangInteraksi()) {
      jalankanSinkronDiamDiam(true);
    }
  }, 2500);
})();
