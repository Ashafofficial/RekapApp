/* HMR_VENDOR_LOADER_V1 - Lazy-Loading Terpusat Library Vendor Berat (Zero Boot Overhead) */
(function () {
  if (window.__hmrVendorLoaderReady) return;
  window.__hmrVendorLoaderReady = true;

  var REGISTRY = {
    filesaver: {
      js: ["vendor/cdnjs-cloudflare-com-ajax-libs-FileSaver-j-2b340f29.js"],
      ready: function () { return typeof window.saveAs === "function"; },
      rehook: true
    },
    jspdf: {
      js: [
        "vendor/cdnjs-cloudflare-com-ajax-libs-jspdf-2-5-1-56d48944.js",
        "vendor/cdnjs-cloudflare-com-ajax-libs-jspdf-autot-068054cc.js"
      ],
      ready: function () {
        return Boolean(
          window.jspdf &&
          window.jspdf.jsPDF &&
          window.jspdf.jsPDF.API &&
          typeof window.jspdf.jsPDF.API.autoTable === "function"
        );
      },
      rehook: true
    },
    xlsx: {
      js: ["vendor/cdn-jsdelivr-net-npm-xlsx-js-style-1-2-0-d-f9b40e46.js"],
      ready: function () { return Boolean(window.XLSX && window.XLSX.utils && typeof window.XLSX.writeFile === "function"); },
      rehook: true
    },
    docx: {
      js: [
        "vendor/unpkg-com-docx-7-1-0-build-index-js-2826594e.js",
        "vendor/cdnjs-cloudflare-com-ajax-libs-FileSaver-j-2b340f29.js"
      ],
      ready: function () { return Boolean(window.docx && typeof window.saveAs === "function"); },
      rehook: true
    },
    flatpickr: {
      css: ["vendor/cdn-jsdelivr-net-npm-flatpickr-dist-flatpi-01e5beab.css"],
      js: [
        "vendor/cdn-jsdelivr-net-npm-flatpickr-4fcdbf4c.js",
        "vendor/cdn-jsdelivr-net-npm-flatpickr-dist-l10n-i-2c3baf7c.js"
      ],
      ready: function () { return typeof window.flatpickr === "function"; },
      rehook: false
    },
    tesseract: {
      js: ["vendor/tesseract/tesseract.min.js"],
      ready: function () { return Boolean(window.Tesseract); },
      rehook: false
    }
  };

  var scriptPromises = {};
  var vendorPromises = {};

  function loadCssOnce(href) {
    if (document.querySelector('link[rel="stylesheet"][href="' + href + '"]')) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    (document.head || document.documentElement).appendChild(link);
  }

  function loadScriptOnce(src) {
    if (scriptPromises[src]) return scriptPromises[src];
    var existing = document.querySelector('script[src="' + src + '"]');
    if (existing && existing.dataset.hmrLoaded === "1") {
      scriptPromises[src] = Promise.resolve(true);
      return scriptPromises[src];
    }
    scriptPromises[src] = new Promise(function (resolve, reject) {
      var s = existing || document.createElement("script");
      s.async = false;
      s.src = src;
      s.addEventListener("load", function () {
        s.dataset.hmrLoaded = "1";
        resolve(true);
      }, { once: true });
      s.addEventListener("error", function () {
        delete scriptPromises[src];
        reject(new Error("Gagal memuat library: " + src));
      }, { once: true });
      if (!existing) (document.head || document.body || document.documentElement).appendChild(s);
    });
    return scriptPromises[src];
  }

  function ensureSingleVendor(name) {
    var key = String(name || "").trim().toLowerCase();
    var cfg = REGISTRY[key];
    if (!cfg) return Promise.reject(new Error("Vendor tidak dikenal: " + key));
    if (cfg.ready()) {
      if (cfg.rehook && typeof window.hmrReattachDownloadHooks === "function") {
        try { window.hmrReattachDownloadHooks(); } catch (e) {}
      }
      return Promise.resolve(true);
    }
    if (vendorPromises[key]) return vendorPromises[key];

    if (Array.isArray(cfg.css)) {
      cfg.css.forEach(loadCssOnce);
    }

    var chain = Promise.resolve();
    (cfg.js || []).forEach(function (src) {
      chain = chain.then(function () { return loadScriptOnce(src); });
    });

    vendorPromises[key] = chain.then(function () {
      if (cfg.rehook && typeof window.hmrReattachDownloadHooks === "function") {
        try { window.hmrReattachDownloadHooks(); } catch (e) {}
      }
      return true;
    }).catch(function (err) {
      delete vendorPromises[key];
      throw err;
    });

    return vendorPromises[key];
  }

  window.ensureVendor = function (nameOrList) {
    if (Array.isArray(nameOrList)) {
      return Promise.all(nameOrList.map(ensureSingleVendor)).then(function () { return true; });
    }
    return ensureSingleVendor(nameOrList);
  };
})();
