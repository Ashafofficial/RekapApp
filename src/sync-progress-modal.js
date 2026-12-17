/* HMR Manual Sync Progress Modal v1 */
(function () {
  if (window.__hmrSyncProgressModalLoaded) return;
  window.__hmrSyncProgressModalLoaded = true;

  var sedangBerjalan = false;
  var MODAL_ID = "hmr-manual-sync-progress-modal";
  var TABLES = ["orders", "master", "pembukuan", "setoran_pusat"];

  function fmt(n) {
    try { return Number(n || 0).toLocaleString("id-ID"); } catch (e) { return String(n || 0); }
  }

  function barisHtml(key, label, icon) {
    return '<div class="px-3.5 py-2.5 flex items-center justify-between gap-2">' +
      '<div class="flex items-center gap-2.5 min-w-0">' +
        '<i class="fa-solid ' + icon + ' text-xs w-4 text-center shrink-0"></i>' +
        '<span class="font-bold text-slate-700 truncate">' + label + '</span>' +
      '</div>' +
      '<span id="hmr-sp-row-' + key + '" class="text-[11px] font-bold text-slate-400 shrink-0">Menunggu...</span>' +
    '</div>';
  }

  function buatModal() {
    var lama = document.getElementById(MODAL_ID);
    if (lama) lama.remove();
    var w = document.createElement("div");
    w.id = MODAL_ID;
    w.className = "fixed inset-0 z-[10060] flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4";
    w.innerHTML =
      '<div class="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200/80 overflow-hidden">' +
        '<div class="px-5 pt-5 pb-3.5 border-b border-slate-100 flex items-center justify-between gap-3">' +
          '<div class="flex items-center gap-3 min-w-0">' +
            '<div id="hmr-sp-icon-box" class="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">' +
              '<i id="hmr-sp-icon" class="fa-solid fa-rotate fa-spin text-base"></i>' +
            '</div>' +
            '<div class="min-w-0">' +
              '<h3 id="hmr-sp-title" class="text-sm font-black text-slate-800 truncate">Menarik Data Terbaru...</h3>' +
              '<p id="hmr-sp-sub" class="text-[11px] font-semibold text-slate-500 truncate">Menghubungkan ke server...</p>' +
            '</div>' +
          '</div>' +
          '<span id="hmr-sp-pct" class="text-lg font-black text-blue-600 tabular-nums shrink-0">0%</span>' +
        '</div>' +
        '<div class="px-5 py-4 space-y-4">' +
          '<div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">' +
            '<div id="hmr-sp-bar" class="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-300" style="width:4%"></div>' +
          '</div>' +
          '<div class="rounded-2xl bg-slate-50/90 border border-slate-200/70 divide-y divide-slate-200/60 text-xs">' +
            barisHtml("orders", "Pesanan (Order)", "fa-cart-shopping text-blue-500") +
            barisHtml("master", "Master Barang", "fa-box-open text-indigo-500") +
            barisHtml("pembukuan", "Pembukuan & Jadwal", "fa-book text-amber-500") +
            barisHtml("setoran_pusat", "Setoran Pusat", "fa-money-bill-transfer text-emerald-500") +
          '</div>' +
          '<div id="hmr-sp-result" class="hidden rounded-2xl px-3.5 py-3 text-xs font-bold leading-relaxed"></div>' +
        '</div>' +
        '<div class="px-5 pb-5 pt-1 flex items-center justify-between gap-3">' +
          '<span id="hmr-sp-hint" class="text-[11px] font-semibold text-slate-400">Mohon jangan tutup aplikasi...</span>' +
          '<button type="button" id="hmr-sp-close-btn" disabled class="px-5 py-2.5 rounded-full bg-slate-200 text-slate-400 text-xs font-black cursor-not-allowed">Menunggu...</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(w);
    return w;
  }

  function setPersen(pct, sub) {
    var p = Math.max(0, Math.min(100, Math.round(pct)));
    var eP = document.getElementById("hmr-sp-pct");
    var eB = document.getElementById("hmr-sp-bar");
    var eS = document.getElementById("hmr-sp-sub");
    if (eP) eP.textContent = p + "%";
    if (eB) eB.style.width = p + "%";
    if (sub && eS) eS.textContent = sub;
  }

  function setBaris(tbl, html, cls) {
    var el = document.getElementById("hmr-sp-row-" + tbl);
    if (!el) return;
    el.className = "text-[11px] font-bold shrink-0 " + (cls || "text-slate-500");
    el.innerHTML = html;
  }

  function deteksiTabel(url) {
    var s = String(url || "");
    for (var i = 0; i < TABLES.length; i++) {
      if (s.indexOf("/rest/v1/" + TABLES[i]) !== -1) return TABLES[i];
    }
    return null;
  }

  function barisBerubah(lama, baru, tbl) {
    if (!lama) return true;
    if (lama.updated_at && baru.updated_at && String(lama.updated_at) !== String(baru.updated_at)) return true;
    if (tbl === "orders") {
      return Number(lama.jumlah || 0) !== Number(baru.jumlah || 0) ||
        Number(lama.total || 0) !== Number(baru.total || 0) ||
        Number(lama.cicilan1 || 0) !== Number(baru.cicilan1 || 0) ||
        Number(lama.cicilan2 || 0) !== Number(baru.cicilan2 || 0) ||
        Number(lama.cicilan3 || 0) !== Number(baru.cicilan3 || 0) ||
        Number(lama.ongkir || 0) !== Number(baru.ongkir || 0) ||
        String(lama.resi || "") !== String(baru.resi || "") ||
        String(lama.customer || "") !== String(baru.customer || "") ||
        Boolean(lama.isArchived || lama.isarchived) !== Boolean(baru.isArchived || baru.isarchived);
    }
    if (tbl === "master") {
      return Number(lama.harga || 0) !== Number(baru.harga || 0) ||
        Number(lama.berat || 0) !== Number(baru.berat || 0) ||
        String(lama.barang || "") !== String(baru.barang || "") ||
        String(lama.sarimbit || "") !== String(baru.sarimbit || "");
    }
    return JSON.stringify(lama) !== JSON.stringify(baru);
  }

  window.jalankanTarikDataBerprogres = async function (opsi) {
    if (sedangBerjalan) return;
    opsi = opsi || {};
    var mode = opsi.mode || "delta";
    var hari = Number(opsi.hari) || 0;
    var modal = buatModal();
    var closeBtn = document.getElementById("hmr-sp-close-btn");
    var titleEl = document.getElementById("hmr-sp-title");
    var iconBox = document.getElementById("hmr-sp-icon-box");
    var iconEl = document.getElementById("hmr-sp-icon");
    var resEl = document.getElementById("hmr-sp-result");
    var hintEl = document.getElementById("hmr-sp-hint");

    function aktifkanTutup() {
      if (closeBtn) {
        closeBtn.disabled = false;
        closeBtn.textContent = "Selesai";
        closeBtn.className = "px-5 py-2.5 rounded-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-black cursor-pointer active:scale-95";
        closeBtn.onclick = function () { modal.remove(); };
      }
      modal.addEventListener("click", function (ev) { if (ev.target === modal) modal.remove(); });
    }

    if (!navigator.onLine) {
      if (titleEl) titleEl.textContent = "Perangkat Sedang Offline";
      if (iconBox) iconBox.className = "w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0";
      if (iconEl) iconEl.className = "fa-solid fa-wifi text-base";
      setPersen(0, "Tidak ada koneksi internet.");
      if (resEl) {
        resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200";
        resEl.textContent = "Sambungkan internet terlebih dahulu lalu coba tarik data lagi.";
        resEl.classList.remove("hidden");
      }
      if (hintEl) hintEl.textContent = "Gagal terhubung ke server.";
      aktifkanTutup();
      return;
    }

    if (titleEl) {
      titleEl.textContent = mode === "full"
        ? "Menarik Semua Data (Penuh)"
        : (mode === "range" ? "Menarik Data (" + hari + " Hari Terakhir)" : "Menarik Data Terbaru");
    }

    sedangBerjalan = true;
    window.__hmrManualSyncPopupActive = true;
    var stats = {};
    TABLES.forEach(function (t) { stats[t] = { fetched: 0, changed: 0 }; });
    var pctNow = 6;
    var origFetch = window.fetch;
    var origBulkPuts = {};

    function naikPct(target, sub) {
      if (target > pctNow) pctNow = target;
      setPersen(pctNow, sub);
    }

    function updateBaris(tbl) {
      var st = stats[tbl];
      if (mode === "full") setBaris(tbl, '<i class="fa-solid fa-spinner fa-spin mr-1 text-blue-500"></i>' + fmt(st.fetched) + " data", "text-blue-600");
      else if (st.changed > 0) setBaris(tbl, "+" + fmt(st.changed) + " diperbarui", "text-emerald-600");
      else if (st.fetched > 0) setBaris(tbl, "Memeriksa " + fmt(st.fetched) + "...", "text-blue-600");
      else setBaris(tbl, "Memeriksa...", "text-blue-500");
    }

    try {
      var labelMap = { orders: "Pesanan", master: "Master Barang", pembukuan: "Pembukuan", setoran_pusat: "Setoran Pusat" };
      var bobotMap = { orders: 48, master: 66, pembukuan: 78, setoran_pusat: 86 };

      window.fetch = function (input) {
        var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
        var tbl = deteksiTabel(url);
        var p = origFetch.apply(this, arguments);
        if (tbl && stats[tbl]) {
          naikPct(Math.min(88, Math.max(pctNow + 4, bobotMap[tbl] - 10)), "Mengunduh " + labelMap[tbl] + "...");
          updateBaris(tbl);
          p.then(function (resp) {
            if (!resp || !resp.ok) return;
            resp.clone().json().then(function (data) {
              if (Array.isArray(data)) {
                stats[tbl].fetched += data.length;
                naikPct(Math.min(89, bobotMap[tbl]), "Memproses " + labelMap[tbl] + " (" + fmt(stats[tbl].fetched) + " baris)...");
                updateBaris(tbl);
              }
            }).catch(function () {});
          }).catch(function () {});
        }
        return p;
      };

      if (typeof dbLokal !== "undefined" && dbLokal) {
        TABLES.forEach(function (tbl) {
          if (!dbLokal[tbl] || typeof dbLokal[tbl].bulkPut !== "function") return;
          var orig = dbLokal[tbl].bulkPut.bind(dbLokal[tbl]);
          origBulkPuts[tbl] = dbLokal[tbl].bulkPut;
          dbLokal[tbl].bulkPut = async function (items) {
            if (Array.isArray(items) && items.length > 0 && stats[tbl]) {
              if (mode === "full" || items.length > 2500) {
                stats[tbl].changed += items.length;
              } else {
                try {
                  var pk = (dbLokal[tbl].schema && dbLokal[tbl].schema.primKey && dbLokal[tbl].schema.primKey.keyPath) || "id";
                  var keys = items.map(function (x) { return x && x[pk]; }).filter(function (k) { return k !== undefined && k !== null; });
                  var existing = keys.length ? await dbLokal[tbl].bulkGet(keys).catch(function () { return []; }) : [];
                  var mapLama = new Map();
                  existing.forEach(function (ex) { if (ex && ex[pk] !== undefined) mapLama.set(String(ex[pk]), ex); });
                  var beda = 0;
                  items.forEach(function (it) {
                    if (!it || it[pk] === undefined) { beda++; return; }
                    if (barisBerubah(mapLama.get(String(it[pk])), it, tbl)) beda++;
                  });
                  stats[tbl].changed += beda;
                } catch (e) {
                  stats[tbl].changed += items.length;
                }
              }
              updateBaris(tbl);
            }
            return orig.apply(this, arguments);
          };
        });
      }

      naikPct(12, "Mengirim data lokal yang tertunda...");
      if (window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === "function") {
        await window.DatabaseAPI.syncOfflineData().catch(function () {});
      }

      naikPct(20, "Menyiapkan permintaan ke server...");
      if (typeof dbLokal !== "undefined" && dbLokal && dbLokal.metadata) {
        if (!dbLokal.isOpen()) await dbLokal.open();
        if (mode === "full") {
          await dbLokal.metadata.bulkDelete(["last_sync_order", "last_sync_master", "last_sync_pembukuan", "last_sync_setoran"]);
        } else if (mode === "range") {
          var nHari = Math.max(1, hari || 1);
          var nowMs = Date.now();
          var isoOv = new Date(nowMs - (nHari - 1) * 86400000).toISOString();
          var isoEx = new Date(nowMs - nHari * 86400000).toISOString();
          await dbLokal.metadata.bulkPut([
            { key: "last_sync_order", value: isoOv },
            { key: "last_sync_setoran", value: isoOv },
            { key: "last_sync_pembukuan", value: isoEx },
            { key: "last_sync_master", value: isoEx }
          ]);
        }
      }

      naikPct(28, "Memeriksa pembaruan data di server...");
      if (window.DatabaseAPI && typeof window.DatabaseAPI.getAllData === "function") {
        await new Promise(function (resolve, reject) {
          var done = false;
          var timer = setTimeout(function () { if (!done) { done = true; resolve(); } }, mode === "full" ? 120000 : 45000);
          var cb = function (res) {
            try {
              if (typeof window.segarkanTampilanSemuaHalaman === "function") window.segarkanTampilanSemuaHalaman(res);
              else if (res) {
                if (Array.isArray(res.orders)) orderData = res.orders;
                if (Array.isArray(res.master)) masterData = res.master;
                if (Array.isArray(res.pembukuan)) pembukuanData = res.pembukuan;
              }
            } catch (e) {}
            if (!done) { clearTimeout(timer); done = true; resolve(); }
          };
          try {
            var r = window.DatabaseAPI.getAllData(cb);
            if (r && typeof r.then === "function") {
              r.then(function () { setTimeout(function () { if (!done) { clearTimeout(timer); done = true; resolve(); } }, 400); })
               .catch(function (err) { if (!done) { clearTimeout(timer); done = true; reject(err); } });
            }
          } catch (err) { clearTimeout(timer); done = true; reject(err); }
        });
      }

      if (mode === "delta" && typeof window.__hmrCekMasterCloudManual === "function") {
        naikPct(90, "Memastikan pembaruan Master Barang...");
        await Promise.resolve(window.__hmrCekMasterCloudManual()).catch(function () {});
      }

      naikPct(95, "Menyegarkan tampilan layar...");
      window.__hmrSyncVersion = (window.__hmrSyncVersion || 0) + 1;
      window.__hmrSlipDropCacheKey = "";
      window.__hmrPetaMendesakCache = null;

      if (window.tabStateMemori && window.tabStateMemori.perluUpdate) {
        ["master", "rekap", "slip", "dashboardsumber"].forEach(function (k) { window.tabStateMemori.perluUpdate[k] = true; });
      }
      var aktif = document.querySelector(".page.active");
      var tab = aktif ? aktif.id.replace("page-", "") : "";
      if (typeof jalankanRenderTabParsial === "function" && tab) jalankanRenderTabParsial(tab, false, false);
      else {
        if (tab === "slip" && typeof renderSlip === "function") renderSlip();
        if (tab === "master" && typeof renderMaster === "function") renderMaster();
        if (tab === "rekap" && typeof renderRekap === "function") renderRekap();
        if (tab === "dashboardsumber" && typeof renderDashboardSumber === "function") renderDashboardSumber();
      }

      var totalChanged = 0, totalFetched = 0;
      TABLES.forEach(function (tbl) {
        var st = stats[tbl];
        totalChanged += st.changed;
        totalFetched += st.fetched;
        if (mode === "full") {
          var jml = Math.max(st.fetched, st.changed);
          setBaris(tbl, jml > 0 ? (fmt(jml) + " data diunduh") : "0 data", jml > 0 ? "text-emerald-600" : "text-slate-400");
        } else if (st.changed > 0) {
          setBaris(tbl, '<i class="fa-solid fa-circle-check mr-1"></i>+' + fmt(st.changed) + " diperbarui", "text-emerald-600");
        } else {
          setBaris(tbl, "Sudah paling baru (0)", "text-slate-400");
        }
      });

      setPersen(100, "Sinkronisasi selesai.");
      if (iconBox) iconBox.className = "w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0";
      if (iconEl) iconEl.className = "fa-solid fa-circle-check text-lg";

      if (mode === "full") {
        if (titleEl) titleEl.textContent = "Penarikan Penuh Selesai";
        if (resEl) {
          resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200";
          resEl.textContent = "✅ Data berhasil ditarik sempurna. Total " + fmt(Math.max(totalFetched, totalChanged)) + " data diunduh.";
          resEl.classList.remove("hidden");
        }
      } else if (totalChanged > 0) {
        if (titleEl) titleEl.textContent = "Data Berhasil Diperbarui";
        if (resEl) {
          resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200";
          resEl.textContent = "✅ Penarikan selesai sempurna. Total " + fmt(totalChanged) + " data baru/perubahan masuk.";
          resEl.classList.remove("hidden");
        }
      } else {
        if (titleEl) titleEl.textContent = "Data Sudah Paling Baru";
        if (resEl) {
          resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200";
          resEl.textContent = "ℹ️ Semua data di perangkat ini sudah paling baru — tidak ada data terbaru di server.";
          resEl.classList.remove("hidden");
        }
      }
      if (hintEl) hintEl.textContent = "Selesai pada " + new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      window.dispatchEvent(new CustomEvent("hmr-manual-sync-done", { detail: {} }));
    } catch (err) {
      console.error("Penarikan data gagal:", err);
      if (titleEl) titleEl.textContent = "Penarikan Data Gagal";
      if (iconBox) iconBox.className = "w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0";
      if (iconEl) iconEl.className = "fa-solid fa-triangle-exclamation text-base";
      setPersen(pctNow, "Terjadi gangguan saat mengunduh.");
      if (resEl) {
        resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200";
        resEl.textContent = "❌ Gagal menarik data: " + (err && err.message ? err.message : "Periksa koneksi internet lalu coba lagi.");
        resEl.classList.remove("hidden");
      }
      if (hintEl) hintEl.textContent = "Silakan coba beberapa saat lagi.";
    } finally {
      window.fetch = origFetch;
      if (typeof dbLokal !== "undefined" && dbLokal) {
        Object.keys(origBulkPuts).forEach(function (tbl) { if (dbLokal[tbl]) dbLokal[tbl].bulkPut = origBulkPuts[tbl]; });
      }
      window.__hmrManualSyncPopupActive = false;
      sedangBerjalan = false;
      aktifkanTutup();
    }
  };

  function pasangPengait() {
    window.tarikPenuhDariSupabase = function () {
      return window.jalankanTarikDataBerprogres({ mode: "full", hari: 0, sumber: "pengaturan" });
    };
    window.tarikDataRentangSupabase = function (hari) {
      return window.jalankanTarikDataBerprogres({ mode: "range", hari: Number(hari) || 1, sumber: "pengaturan" });
    };
  }
  pasangPengait();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(pasangPengait, 500); });
  } else {
    setTimeout(pasangPengait, 500);
  }
})();
