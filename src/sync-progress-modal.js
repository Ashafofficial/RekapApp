/* HMR Manual Sync Progress Modal v2 */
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
        '<div class="px-5 pb-5 pt-1 flex items-center justify-between gap-2">' +
          '<span id="hmr-sp-hint" class="text-[11px] font-semibold text-slate-400 truncate">Mohon jangan tutup aplikasi...</span>' +
          '<div class="flex items-center gap-2 shrink-0">' +
            '<button type="button" id="hmr-sp-skip-btn" class="hidden px-3.5 py-2 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-800 text-[11px] font-black cursor-pointer active:scale-95">Lewati</button>' +
            '<button type="button" id="hmr-sp-retry-btn" class="hidden px-3.5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-black cursor-pointer active:scale-95">Coba Lagi</button>' +
            '<button type="button" id="hmr-sp-close-btn" disabled class="px-5 py-2.5 rounded-full bg-slate-200 text-slate-400 text-xs font-black cursor-not-allowed">Menunggu...</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(w);
    return w;
  }

  function setBaris(tbl, html, cls) {
    var el = document.getElementById("hmr-sp-row-" + tbl);
    if (!el) return;
    el.className = "text-[11px] font-bold shrink-0 " + (cls || "text-slate-500");
    el.innerHTML = html;
  }

  function deteksiTabel(url) {
    var s = String(url || "").toLowerCase();
    for (var i = 0; i < TABLES.length; i++) {
      var t = TABLES[i];
      if (s.indexOf("/rest/v1/" + t) !== -1 || s.indexOf("/collections/" + t) !== -1 || s.indexOf("/tables/" + t + "/rows") !== -1) return t;
    }
    return null;
  }

  function isPingUrl(url) {
    var s = String(url || "");
    return /[?&]select=id(&|$)/i.test(s) && /[?&]limit=1(&|$)/i.test(s);
  }

  function getRequestMethod(input, init) {
    var m = (init && init.method) || (input && typeof input === "object" && input.method) || "GET";
    return String(m).toUpperCase();
  }

  function yieldPaint() {
    return new Promise(function (resolve) {
      if (document.hidden || typeof requestAnimationFrame !== "function") {
        setTimeout(resolve, 20);
        return;
      }
      var done = false;
      setTimeout(function () { if (!done) { done = true; resolve(); } }, 60);
      requestAnimationFrame(function () {
        setTimeout(function () { if (!done) { done = true; resolve(); } }, 16);
      });
    });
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
    var isNotifDelta = (mode === "delta" && (opsi.sumber === "notif-header" || opsi.sumber === "notif-card" || Number(opsi.maxDays) > 0));
    var batasHariNotif = isNotifDelta ? (Number(opsi.maxDays) || 7) : 0;
    var modal = buatModal();
    var closeBtn = document.getElementById("hmr-sp-close-btn");
    var skipBtn = document.getElementById("hmr-sp-skip-btn");
    var retryBtn = document.getElementById("hmr-sp-retry-btn");
    var titleEl = document.getElementById("hmr-sp-title");
    var iconBox = document.getElementById("hmr-sp-icon-box");
    var iconEl = document.getElementById("hmr-sp-icon");
    var resEl = document.getElementById("hmr-sp-result");
    var hintEl = document.getElementById("hmr-sp-hint");
    var startedAt = Date.now();
    var pctNow = 6;
    var currentSubBase = "Menghubungkan ke server...";
    var showElapsed = true;
    var activeTimerId = null;

    function renderProgress() {
      var p = Math.max(0, Math.min(100, Math.round(pctNow)));
      var eP = document.getElementById("hmr-sp-pct");
      var eB = document.getElementById("hmr-sp-bar");
      var eS = document.getElementById("hmr-sp-sub");
      if (eP) eP.textContent = p + "%";
      if (eB) eB.style.width = p + "%";
      if (eS && currentSubBase) {
        var dtk = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
        eS.textContent = (showElapsed && dtk >= 2) ? (currentSubBase + " (" + dtk + " dtk)") : currentSubBase;
      }
    }

    function setPersen(pct, sub) {
      pctNow = pct;
      if (sub) currentSubBase = sub;
      renderProgress();
    }

    function naikPct(target, sub) {
      if (target > pctNow) pctNow = target;
      if (sub) currentSubBase = sub;
      renderProgress();
    }

    function stopLiveTimer() {
      showElapsed = false;
      if (activeTimerId) {
        clearInterval(activeTimerId);
        activeTimerId = null;
      }
    }

    function aktifkanTutup(tampilkanRetry) {
      if (skipBtn) { skipBtn.classList.add("hidden"); skipBtn.onclick = null; }
      if (retryBtn) {
        if (tampilkanRetry) {
          retryBtn.classList.remove("hidden");
          retryBtn.onclick = function () {
            modal.remove();
            window.jalankanTarikDataBerprogres(opsi);
          };
        } else {
          retryBtn.classList.add("hidden");
        }
      }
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
      stopLiveTimer();
      setPersen(0, "Tidak ada koneksi internet.");
      if (resEl) {
        resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200";
        resEl.textContent = "Sambungkan internet terlebih dahulu lalu coba tarik data lagi.";
        resEl.classList.remove("hidden");
      }
      if (hintEl) hintEl.textContent = "Gagal terhubung ke server.";
      aktifkanTutup(true);
      return;
    }

    if (titleEl) {
      titleEl.textContent = mode === "full"
        ? "Menarik Semua Data (Penuh)"
        : (mode === "range"
          ? "Menarik Data (" + hari + " Hari Terakhir)"
          : (batasHariNotif > 0 ? "Menarik Pembaruan (Maks " + batasHariNotif + " Hari)" : "Menarik Data Terbaru"));
    }

    sedangBerjalan = true;
    window.__hmrManualSyncPopupActive = true;
    var globalWatchdogId = null;
    var stats = {};
    TABLES.forEach(function (t) { stats[t] = { fetched: 0, changed: 0, succeeded: 0, errors: 0 }; });
    var finishState = {
      pushTimedOut: false,
      pushSkipped: false,
      pullTimedOut: false,
      pullBackgrounded: false,
      pullFailed: false
    };
    var pendingParses = [];
    var origFetch = window.fetch;
    var wrappedFetch = null;
    var origBulkPuts = {};

    function denganTimeout(promise, ms) {
      return Promise.race([
        Promise.resolve(promise),
        new Promise(function (_, reject) {
          setTimeout(function () { reject(new Error("timeout")); }, ms);
        })
      ]);
    }

    function onVisChange() {
      if (!document.hidden && sedangBerjalan) renderProgress();
    }
    document.addEventListener("visibilitychange", onVisChange);
    activeTimerId = setInterval(renderProgress, 1000);
    globalWatchdogId = setTimeout(function () {
      if (closeBtn && closeBtn.disabled) {
        stopLiveTimer();
        if (titleEl) titleEl.textContent = "Sinkronisasi Belum Selesai";
        if (hintEl) hintEl.textContent = "Waktu tunggu habis — Anda bisa menutup atau coba lagi.";
        aktifkanTutup(true);
      }
    }, mode === "full" ? 195000 : 90000);

    function updateBaris(tbl) {
      var st = stats[tbl];
      if (mode === "full") setBaris(tbl, '<i class="fa-solid fa-spinner fa-spin mr-1 text-blue-500"></i>' + fmt(st.fetched) + " data", "text-blue-600");
      else if (st.changed > 0) setBaris(tbl, "+" + fmt(st.changed) + " diperbarui", "text-emerald-600");
      else if (st.fetched > 0) setBaris(tbl, "Memeriksa " + fmt(st.fetched) + "...", "text-blue-600");
      else if (st.errors > 0 && st.succeeded === 0) setBaris(tbl, "Mencoba ulang...", "text-amber-600");
      else setBaris(tbl, "Memeriksa...", "text-blue-500");
    }

    try {
      var labelMap = { orders: "Pesanan", master: "Master Barang", pembukuan: "Pembukuan", setoran_pusat: "Setoran Pusat" };
      var bobotMap = { orders: 48, master: 66, pembukuan: 78, setoran_pusat: 86 };

      wrappedFetch = function (input, init) {
        var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
        var method = getRequestMethod(input, init);
        var tbl = (method === "GET" && !isPingUrl(url)) ? deteksiTabel(url) : null;
        var p = origFetch.apply(this, arguments);
        if (tbl && stats[tbl]) {
          naikPct(Math.min(88, Math.max(pctNow + 4, bobotMap[tbl] - 10)), "Mengunduh " + labelMap[tbl] + "...");
          updateBaris(tbl);
          var parseP = p.then(function (resp) {
            if (!resp || !resp.ok) {
              stats[tbl].errors++;
              updateBaris(tbl);
              return;
            }
            stats[tbl].succeeded++;
            return resp.clone().json().then(function (data) {
              var arrLen = Array.isArray(data)
                ? data.length
                : (data && Array.isArray(data.rows)
                  ? data.rows.length
                  : (data && Array.isArray(data.documents) ? data.documents.length : -1));
              if (arrLen >= 0) {
                stats[tbl].fetched += arrLen;
                naikPct(Math.min(89, bobotMap[tbl]), "Memproses " + labelMap[tbl] + " (" + fmt(stats[tbl].fetched) + " baris)...");
                updateBaris(tbl);
              }
            }).catch(function () {});
          }).catch(function () {
            stats[tbl].errors++;
            updateBaris(tbl);
          });
          pendingParses.push(parseP);
        }
        return p;
      };
      window.fetch = wrappedFetch;

      if (typeof dbLokal !== "undefined" && dbLokal) {
        TABLES.forEach(function (tbl) {
          if (!dbLokal[tbl] || typeof dbLokal[tbl].bulkPut !== "function") return;
          var orig = dbLokal[tbl].bulkPut.bind(dbLokal[tbl]);
          origBulkPuts[tbl] = dbLokal[tbl].bulkPut;
          dbLokal[tbl].bulkPut = async function (items) {
            var inTx = (typeof Dexie !== "undefined" && Dexie.currentTransaction);
            if (Array.isArray(items) && items.length > 0 && stats[tbl] && !inTx) {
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

      async function adaAntreanPendingLokalCepat() {
        try {
          var vRaw = localStorage.getItem("hmr_pending_orders_vault_v1");
          if (vRaw && vRaw !== "{}") {
            var vObj = JSON.parse(vRaw);
            if (vObj && typeof vObj === "object" && Object.keys(vObj).length > 0) return true;
          }
        } catch (eV) {}
        try {
          var fpRaw = localStorage.getItem("hmr_pending_field_patches_v1");
          if (fpRaw && fpRaw !== "{}") {
            var fpObj = JSON.parse(fpRaw);
            if (fpObj && typeof fpObj === "object" && Object.keys(fpObj).length > 0) return true;
          }
        } catch (eFp) {}
        try {
          var pmRaw = localStorage.getItem("hmr_pending_master_ids_v1");
          if (pmRaw && pmRaw !== "[]") {
            var pmArr = JSON.parse(pmRaw);
            if (Array.isArray(pmArr) && pmArr.length > 0) return true;
          }
        } catch (ePm) {}
        if (typeof dbLokal !== "undefined" && dbLokal) {
          try {
            var cekDb = (async function () {
              if (!dbLokal.isOpen()) await dbLokal.open();
              var cOrd = dbLokal.orders ? await dbLokal.orders.where("syncstatus").anyOf([0, "0", -1, "-1"]).count().catch(function () { return 0; }) : 0;
              if (cOrd > 0) return true;
              var cSet = dbLokal.setoran_pusat ? await dbLokal.setoran_pusat.where("syncstatus").anyOf([0, "0"]).count().catch(function () { return 0; }) : 0;
              return cSet > 0;
            })();
            return await Promise.race([
              cekDb,
              new Promise(function (resolve) { setTimeout(function () { resolve(true); }, 1200); })
            ]);
          } catch (eDbCek) {
            return true;
          }
        }
        return false;
      }

      var adaPendingPush = (window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === "function")
        ? await adaAntreanPendingLokalCepat()
        : false;

      if (adaPendingPush && window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === "function") {
        naikPct(12, "Mengirim data lokal yang tertunda...");
        await yieldPaint();
        var pushDone = false;
        var pushResolve;
        var pushRace = new Promise(function (resolve) { pushResolve = resolve; });
        var showSkipTimer = setTimeout(function () {
          if (!pushDone && skipBtn) {
            skipBtn.textContent = "Lewati";
            skipBtn.classList.remove("hidden");
            skipBtn.onclick = function () {
              if (pushDone) return;
              pushDone = true;
              finishState.pushSkipped = true;
              pushResolve("skip");
            };
            if (hintEl) hintEl.textContent = "Dorong lokal agak lama — bisa klik Lewati.";
          }
        }, 2000);
        var pushTimeoutTimer = setTimeout(function () {
          if (!pushDone) {
            pushDone = true;
            finishState.pushTimedOut = true;
            pushResolve("timeout");
          }
        }, 4000);
        try {
          Promise.resolve(window.DatabaseAPI.syncOfflineData())
            .then(function () { if (!pushDone) { pushDone = true; pushResolve("ok"); } })
            .catch(function () { if (!pushDone) { pushDone = true; pushResolve("err"); } });
        } catch (ePush) {
          if (!pushDone) { pushDone = true; pushResolve("err"); }
        }
        await pushRace;
        clearTimeout(showSkipTimer);
        clearTimeout(pushTimeoutTimer);
        if (skipBtn) { skipBtn.classList.add("hidden"); skipBtn.onclick = null; }
        if (hintEl) hintEl.textContent = "Mohon jangan tutup aplikasi...";
      }

      naikPct(20, "Menyiapkan permintaan ke server...");
      if (typeof dbLokal !== "undefined" && dbLokal && dbLokal.metadata) {
        try {
          if (!dbLokal.isOpen()) await denganTimeout(dbLokal.open(), 5000);
          if (mode === "full") {
            await denganTimeout(dbLokal.metadata.bulkDelete(["last_sync_order", "last_sync_master", "last_sync_pembukuan", "last_sync_setoran"]), 5000);
          } else if (mode === "range") {
            var nHari = Math.max(1, hari || 1);
            var nowMs = Date.now();
            var isoEx = new Date(nowMs - nHari * 86400000).toISOString();
            await denganTimeout(dbLokal.metadata.bulkPut([
              { key: "last_sync_order", value: isoEx },
              { key: "last_sync_setoran", value: isoEx },
              { key: "last_sync_pembukuan", value: isoEx },
              { key: "last_sync_master", value: isoEx }
            ]), 5000);
          }
        } catch (eMeta) {
          console.warn("Metadata sync timeout/skip:", eMeta);
        }
      }

      naikPct(28, (finishState.pushTimedOut || finishState.pushSkipped)
        ? (batasHariNotif > 0 ? "Lanjut cek pembaruan (maks " + batasHariNotif + " hari)..." : "Lanjut memeriksa data terbaru di server...")
        : (batasHariNotif > 0 ? "Memeriksa pembaruan (maks " + batasHariNotif + " hari terakhir)..." : "Memeriksa pembaruan data di server..."));
      await yieldPaint();

      /* HMR_SYNC_MODAL_V2_FIX */
      window.__hmrForceCloudSyncNow = true;
      window.__hmrForceDeltaMaxDays = (mode === "range") ? Math.max(1, hari || 1) : batasHariNotif;
      window.__hmrSkipPushInGetAllDataUntil = Date.now() + 90000;
      window.__hmrSkipLocalRenderInGetAllData = true;
      if (window.DatabaseAPI && typeof window.DatabaseAPI.getAllData === "function") {
        await new Promise(function (resolve, reject) {
          var done = false;
          var hasPromise = false;
          var pullShowBgTimer = setTimeout(function () {
            if (!done && skipBtn) {
              skipBtn.textContent = "Lanjut di Latar";
              skipBtn.classList.remove("hidden");
              skipBtn.onclick = function () {
                if (done) return;
                done = true;
                clearTimeout(timer);
                finishState.pullBackgrounded = true;
                resolve();
              };
              if (hintEl) hintEl.textContent = "Server agak lama — bisa lanjut di latar.";
            }
          }, 20000);
          var timer = setTimeout(function () {
            if (!done) {
              done = true;
              clearTimeout(pullShowBgTimer);
              finishState.pullTimedOut = true;
              resolve();
            }
          }, mode === "full" ? 180000 : 75000);

          function selesaikan(fn) {
            if (done) return;
            done = true;
            clearTimeout(timer);
            clearTimeout(pullShowBgTimer);
            fn();
          }

          var cb = function (res) {
            try {
              if (typeof window.segarkanTampilanSemuaHalaman === "function") window.segarkanTampilanSemuaHalaman(res);
              else if (res) {
                if (Array.isArray(res.orders)) orderData = res.orders;
                if (Array.isArray(res.master)) masterData = res.master;
                if (Array.isArray(res.pembukuan)) pembukuanData = res.pembukuan;
              }
            } catch (e) {}
            setTimeout(function () {
              if (!hasPromise) selesaikan(resolve);
            }, 0);
          };

          var errCb = function (err) {
            finishState.pullFailed = true;
            selesaikan(function () { reject(err || new Error("Gagal menarik data dari server.")); });
          };

          try {
            var r = window.DatabaseAPI.getAllData(cb, errCb);
            if (r && typeof r.then === "function") {
              hasPromise = true;
              r.then(function () { selesaikan(resolve); })
               .catch(function (err) {
                 finishState.pullFailed = true;
                 selesaikan(function () { reject(err || new Error("Gagal menarik data dari server.")); });
               });
            }
          } catch (err) {
            finishState.pullFailed = true;
            selesaikan(function () { reject(err); });
          }
        });
      }
      if (skipBtn) { skipBtn.classList.add("hidden"); skipBtn.onclick = null; }

      if (pendingParses.length > 0 && !finishState.pullTimedOut && !finishState.pullBackgrounded) {
        await Promise.race([
          Promise.all(pendingParses.map(function (pp) { return pp.catch(function () {}); })),
          new Promise(function (r) { setTimeout(r, 600); })
        ]);
      }

      if (mode === "delta" && !finishState.pullTimedOut && !finishState.pullBackgrounded && typeof window.__hmrCekMasterCloudManual === "function") {
        naikPct(90, "Memastikan pembaruan Master Barang...");
        await Promise.resolve(window.__hmrCekMasterCloudManual()).catch(function () {});
      }

      var isIncomplete = finishState.pullTimedOut || finishState.pullBackgrounded;

      if (!isIncomplete) {
        naikPct(95, "Menyegarkan tampilan layar...");
      }
      window.__hmrSyncVersion = (window.__hmrSyncVersion || 0) + 1;
      window.__hmrSlipDropCacheKey = "";
      window.__hmrPetaMendesakCache = null;

      if (window.tabStateMemori && window.tabStateMemori.perluUpdate) {
        ["master", "rekap", "slip", "dashboardsumber"].forEach(function (k) { window.tabStateMemori.perluUpdate[k] = true; });
      }
      try {
        var aktif = document.querySelector(".page.active");
        var tab = aktif ? aktif.id.replace("page-", "") : "";
        if (typeof jalankanRenderTabParsial === "function" && tab) jalankanRenderTabParsial(tab, false, false);
        else {
          if (tab === "slip" && typeof renderSlip === "function") renderSlip();
          if (tab === "master" && typeof renderMaster === "function") renderMaster();
          if (tab === "rekap" && typeof renderRekap === "function") renderRekap();
          if (tab === "dashboardsumber" && typeof renderDashboardSumber === "function") renderDashboardSumber();
        }
      } catch (eRender) {
        console.warn("Render tampilan pasca-sync dilewati:", eRender);
      }

      var totalChanged = 0, totalFetched = 0, totalSucceeded = 0, failedTables = 0;
      TABLES.forEach(function (tbl) {
        var st = stats[tbl];
        totalChanged += st.changed;
        totalFetched += st.fetched;
        totalSucceeded += st.succeeded;
        if (st.errors > 0 && st.succeeded === 0) failedTables++;
      });

      var noServerResponse = (!isIncomplete && totalSucceeded === 0 && totalFetched === 0 && totalChanged === 0);
      var notePush = (finishState.pushTimedOut || finishState.pushSkipped)
        ? " (Pengiriman data lokal tetap dilanjutkan di latar.)"
        : "";

      TABLES.forEach(function (tbl) {
        var st = stats[tbl];
        if (isIncomplete) {
          if (st.changed > 0) setBaris(tbl, "+" + fmt(st.changed) + " masuk", "text-emerald-600");
          else if (st.fetched > 0) setBaris(tbl, fmt(st.fetched) + " diterima", "text-blue-600");
          else setBaris(tbl, "Belum selesai", "text-amber-600");
        } else if (st.errors > 0 && st.succeeded === 0) {
          setBaris(tbl, '<i class="fa-solid fa-circle-exclamation mr-1"></i>Gagal / timeout', "text-rose-500");
        } else if (mode === "full") {
          var jml = Math.max(st.fetched, st.changed);
          setBaris(tbl, jml > 0 ? (fmt(jml) + " data diunduh") : (noServerResponse ? "Tidak terhubung" : "0 data"), jml > 0 ? "text-emerald-600" : (noServerResponse ? "text-amber-600" : "text-slate-400"));
        } else if (st.changed > 0) {
          setBaris(tbl, '<i class="fa-solid fa-circle-check mr-1"></i>+' + fmt(st.changed) + " diperbarui", "text-emerald-600");
        } else if (noServerResponse) {
          setBaris(tbl, "Belum dicek", "text-amber-600");
        } else {
          setBaris(tbl, "Sudah paling baru (0)", "text-slate-400");
        }
      });

      stopLiveTimer();
      var butuhRetry = isIncomplete || noServerResponse || failedTables > 0;
      if (isIncomplete) {
        setPersen(Math.max(pctNow, 30), "Waktu tunggu habis — masih berjalan di latar.");
        if (iconBox) iconBox.className = "w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0";
        if (iconEl) iconEl.className = "fa-solid fa-clock text-base";
        if (titleEl) titleEl.textContent = finishState.pullBackgrounded ? "Dilanjutkan di Latar" : "Sinkronisasi Belum Selesai";
        if (resEl) {
          resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200";
          var tahapAkhir = window.__hmrSyncStage || (window.top && window.top.__hmrSyncStage) || "";
          var noteTahap = tahapAkhir ? (" [Tahap: " + tahapAkhir + "]") : "";
          resEl.textContent = "⚠️ Koneksi atau antrean lokal sedang lambat. Penarikan masih berjalan di latar — silakan tunggu sebentar atau klik Coba Lagi." + notePush + noteTahap;
          resEl.classList.remove("hidden");
        }
      } else if (failedTables > 0 || noServerResponse) {
        setPersen(100, "Pemeriksaan server belum tuntas.");
        if (iconBox) iconBox.className = "w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0";
        if (iconEl) iconEl.className = "fa-solid fa-triangle-exclamation text-base";
        if (titleEl) titleEl.textContent = noServerResponse ? "Server Belum Terjangkau" : "Sebagian Data Gagal Diperiksa";
        if (resEl) {
          resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200";
          resEl.textContent = noServerResponse
            ? "⚠️ Tidak ada respons dari server saat pemeriksaan — data lokal tetap ditampilkan. Pastikan sinyal stabil lalu klik Coba Lagi." + notePush
            : ("⚠️ " + (totalChanged > 0 ? ("+" + fmt(totalChanged) + " data masuk, namun ") : "") + failedTables + " tabel gagal diperiksa karena koneksi tersendat." + notePush);
          resEl.classList.remove("hidden");
        }
      } else if (mode === "full") {
        setPersen(100, "Sinkronisasi selesai.");
        if (iconBox) iconBox.className = "w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0";
        if (iconEl) iconEl.className = "fa-solid fa-circle-check text-lg";
        if (titleEl) titleEl.textContent = "Penarikan Penuh Selesai";
        if (resEl) {
          resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200";
          resEl.textContent = "✅ Data berhasil ditarik. Total " + fmt(Math.max(totalFetched, totalChanged)) + " data diunduh." + notePush;
          resEl.classList.remove("hidden");
        }
      } else if (totalChanged > 0) {
        setPersen(100, "Sinkronisasi selesai.");
        if (iconBox) iconBox.className = "w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0";
        if (iconEl) iconEl.className = "fa-solid fa-circle-check text-lg";
        if (titleEl) titleEl.textContent = "Data Berhasil Diperbarui";
        if (resEl) {
          resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200";
          resEl.textContent = "✅ Penarikan selesai. Total " + fmt(totalChanged) + " data baru/perubahan masuk." + notePush;
          resEl.classList.remove("hidden");
        }
      } else {
        setPersen(100, "Sinkronisasi selesai.");
        if (iconBox) iconBox.className = "w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0";
        if (iconEl) iconEl.className = "fa-solid fa-circle-check text-lg";
        if (titleEl) titleEl.textContent = "Data Sudah Paling Baru";
        if (resEl) {
          resEl.className = "rounded-2xl px-3.5 py-3 text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200";
          resEl.textContent = "ℹ️ Semua tabel berhasil diperiksa — tidak ada data terbaru di server." + notePush;
          resEl.classList.remove("hidden");
        }
      }
      if (hintEl) hintEl.textContent = "Selesai pada " + new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      window.dispatchEvent(new CustomEvent("hmr-manual-sync-done", { detail: { incomplete: isIncomplete, failedTables: failedTables, changed: totalChanged } }));
      aktifkanTutup(butuhRetry);
    } catch (err) {
      console.error("Penarikan data gagal:", err);
      stopLiveTimer();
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
      aktifkanTutup(true);
    } finally {
      if (globalWatchdogId) {
        clearTimeout(globalWatchdogId);
        globalWatchdogId = null;
      }
      stopLiveTimer();
      if (closeBtn && closeBtn.disabled) {
        aktifkanTutup(true);
      }
      window.__hmrForceCloudSyncNow = false;
      window.__hmrSkipPushInGetAllDataUntil = 0;
      window.__hmrForceDeltaMaxDays = 0;
      window.__hmrSkipLocalRenderInGetAllData = false;
      document.removeEventListener("visibilitychange", onVisChange);
      if (wrappedFetch && window.fetch === wrappedFetch) window.fetch = origFetch;
      if (typeof dbLokal !== "undefined" && dbLokal) {
        Object.keys(origBulkPuts).forEach(function (tbl) {
          if (dbLokal[tbl] && origBulkPuts[tbl]) dbLokal[tbl].bulkPut = origBulkPuts[tbl];
        });
      }
      window.__hmrManualSyncPopupActive = false;
      sedangBerjalan = false;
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
