/* MONITOR LALU LINTAS DUAL-CLOUD (SUPABASE AWAN #1 & APPWRITE AWAN #2) */
(function () {
  if (window.__hmrSupaMonitorLoaded) return;
  window.__hmrSupaMonitorLoaded = true;

  var STORAGE_KEY = "hmr_dual_traffic_v2";
  var BATAS_SUPA_BYTES = 5 * 1024 * 1024 * 1024;   // 5 GB Supabase Free
  var BATAS_AW_BYTES = 10 * 1024 * 1024 * 1024;    // 10 GB Appwrite Free
  var AW_TABLES = { pembukuan: 1, setoran_pusat: 1, logs: 1, master: 1 };
  var riwayatLive = [];
  var saveTimer = null;

  function tglHariIni() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function blnIni() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }

  function muatStat() {
    var def = {
      hari: { tgl: tglHariIni(), down: 0, up: 0, req: 0, awDown: 0, awUp: 0, awReq: 0 },
      bulan: { bln: blnIni(), down: 0, up: 0, req: 0, awDown: 0, awUp: 0, awReq: 0 }
    };
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!raw) return def;
      if (raw.hari && raw.hari.tgl === def.hari.tgl) def.hari = Object.assign(def.hari, raw.hari);
      if (raw.bulan && raw.bulan.bln === def.bulan.bln) def.bulan = Object.assign(def.bulan, raw.bulan);
    } catch (e) {}
    return def;
  }

  var stat = muatStat();

  function simpanStatTunda() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stat)); } catch (e) {}
    }, 800);
  }

  function formatBytes(b) {
    b = Number(b) || 0;
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    if (b < 1024 * 1024 * 1024) return (b / (1024 * 1024)).toFixed(2) + " MB";
    return (b / (1024 * 1024 * 1024)).toFixed(3) + " GB";
  }

  function ekstrakTabel(urlStr) {
    var m = String(urlStr || "").match(/\/rest\/v1\/([a-zA-Z0-9_]+)/);
    if (m && m[1]) return m[1];
    var ma = String(urlStr || "").match(/\/tables\/([a-zA-Z0-9_]+)\/rows/);
    if (ma && ma[1]) return ma[1];
    if (String(urlStr).indexOf("/rpc/") !== -1) return "rpc";
    return "supabase";
  }

  function catatLaluLintas(arah, tabel, bytes, ok, cloudSource) {
    var awAktifCatat = typeof AW_ENABLED !== "undefined" && AW_ENABLED === true;
    var isAw = cloudSource ? (cloudSource === "aw") : (awAktifCatat && Boolean(AW_TABLES[tabel]));
    var hari = tglHariIni();
    var bln = blnIni();
    if (stat.hari.tgl !== hari) stat.hari = { tgl: hari, down: 0, up: 0, req: 0, awDown: 0, awUp: 0, awReq: 0 };
    if (stat.bulan.bln !== bln) stat.bulan = { bln: bln, down: 0, up: 0, req: 0, awDown: 0, awUp: 0, awReq: 0 };

    if (isAw) {
      stat.hari.awReq += 1;
      stat.bulan.awReq += 1;
      if (arah === "KIRIM") { stat.hari.awUp += bytes; stat.bulan.awUp += bytes; }
      else { stat.hari.awDown += bytes; stat.bulan.awDown += bytes; }
    } else {
      stat.hari.req += 1;
      stat.bulan.req += 1;
      if (arah === "KIRIM") { stat.hari.up += bytes; stat.bulan.up += bytes; }
      else { stat.hari.down += bytes; stat.bulan.down += bytes; }
    }

    var now = new Date();
    var jam = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0") + ":" + String(now.getSeconds()).padStart(2, "0");
    riwayatLive.unshift({ jam: jam, arah: arah, tabel: tabel, bytes: bytes, ok: ok, isAw: isAw });
    if (riwayatLive.length > 7) riwayatLive.length = 7;

    simpanStatTunda();
    perbaruiKartuMonitor();
  }

  window.__catatTrafikAppwrite = function (arah, tabel, bytes, ok) {
    catatLaluLintas(arah, tabel, bytes, ok, "aw");
  };

  var origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function (input, init) {
      var urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      var isSupa = urlStr.indexOf("supabase.co") !== -1;
      var isAwDirect = urlStr.indexOf("appwrite.io/v1/tablesdb/") !== -1;
      if (!isSupa && !isAwDirect) return origFetch.apply(this, arguments);

      var method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
      var tabel = ekstrakTabel(urlStr);
      var isAwTable = isAwDirect || Boolean(AW_TABLES[tabel]);
      var upBytes = 0;
      try {
        if (init && init.body) {
          if (typeof init.body === "string") upBytes = init.body.length;
          else if (init.body.size) upBytes = init.body.size;
          else if (init.body.byteLength) upBytes = init.body.byteLength;
        }
      } catch (e) {}

      var isWrite = method === "POST" || method === "PATCH" || method === "PUT" || method === "DELETE";
      window.__hmrGetCache = window.__hmrGetCache || {};

      if (isWrite) {
        Object.keys(window.__hmrGetCache).forEach(function (ck) {
          if (ck.indexOf("/" + tabel) !== -1) delete window.__hmrGetCache[ck];
        });
      }

      var ttlMs = tabel === "akses_perangkat" ? 15000 : (tabel === "logs" ? 15000 : 0);
      if (!isWrite && method === "GET" && ttlMs > 0) {
        var cached = window.__hmrGetCache[urlStr];
        if (cached && (Date.now() - cached.ts) < ttlMs) {
          var cachedHdrs = { "Content-Type": "application/json" };
          if (cached.contentRange) cachedHdrs["content-range"] = cached.contentRange;
          return Promise.resolve(new Response(cached.body, {
            status: cached.status,
            headers: cachedHdrs
          }));
        }
      }

      return origFetch.apply(this, arguments).then(function (res) {
        var awAktif = typeof AW_ENABLED !== "undefined" && AW_ENABLED === true;
        var skipStat = isSupa && isAwTable && awAktif;
        var cloudTag = isAwDirect ? "aw" : "supa";
        var inSubIframe = (function () { try { return window.self !== window.top && Boolean(window.top && window.top.__hmrSupaMonitorActive); } catch (e) { return false; } })();

        if (!isWrite && method === "GET" && ttlMs > 0 && res.ok) {
          try {
            var cr = res.headers ? res.headers.get("content-range") : null;
            var clHit = res.headers ? Number(res.headers.get("content-length") || 0) : 0;
            res.clone().text().then(function (txt) {
              window.__hmrGetCache[urlStr] = { ts: Date.now(), status: res.status, body: txt, contentRange: cr };
              if (!skipStat) catatLaluLintas("TARIK", tabel, clHit > 0 ? clHit : (txt ? txt.length : 0), res.ok, cloudTag);
            }).catch(function () {});
          } catch (e) {}
          return res;
        }

        if (skipStat) return res;

        if (isWrite && upBytes > 0) {
          catatLaluLintas("KIRIM", tabel, upBytes, res.ok, cloudTag);
        } else if (!isWrite && method !== "HEAD") {
          var cl = res.headers ? Number(res.headers.get("content-length") || 0) : 0;
          if (cl > 0) {
            catatLaluLintas("TARIK", tabel, cl, res.ok, cloudTag);
          } else if (!inSubIframe) {
            // Hanya baca 1x di top window agar tidak mengkloning body respons berulang di dalam iframe
            try {
              res.clone().text().then(function (txt) {
                catatLaluLintas("TARIK", tabel, txt ? txt.length : 0, res.ok, cloudTag);
              }).catch(function () {});
            } catch (e) {}
          }
        }
        return res;
      });
    };
  }

  function perbaruiKartuMonitor() {
    var elDownHari = document.getElementById("hmr-mon-down-hari");
    var elUpHari = document.getElementById("hmr-mon-up-hari");
    var elDownBln = document.getElementById("hmr-mon-down-bln");
    var elPctBln = document.getElementById("hmr-mon-pct-bln");
    var elBarBln = document.getElementById("hmr-mon-bar-bln");
    var elReqHari = document.getElementById("hmr-mon-req-hari");
    var elAwInfo = document.getElementById("hmr-mon-aw-info");
    var elList = document.getElementById("hmr-mon-riwayat");

    var pct = Math.min(100, (stat.bulan.down / BATAS_SUPA_BYTES) * 100);
    if (elDownHari) elDownHari.textContent = formatBytes(stat.hari.down);
    if (elUpHari) elUpHari.textContent = formatBytes(stat.hari.up);
    if (elDownBln) elDownBln.textContent = formatBytes(stat.bulan.down) + " / 5 GB";
    if (elPctBln) elPctBln.textContent = pct.toFixed(2) + "%";
    if (elBarBln) elBarBln.style.width = Math.max(1, pct).toFixed(1) + "%";
    if (elReqHari) elReqHari.textContent = stat.hari.req + " aktivitas Supabase hari ini";
    if (elAwInfo) {
      elAwInfo.textContent = "Tarik " + formatBytes(stat.hari.awDown) + " · Kirim " + formatBytes(stat.hari.awUp) + " (" + stat.hari.awReq + " req · Kuota 10 GB)";
    }

    if (elList) {
      if (riwayatLive.length === 0) {
        elList.innerHTML = '<div class="text-[11px] text-slate-400 italic py-1">Belum ada aktivitas tarik/kirim di sesi ini.</div>';
      } else {
        elList.innerHTML = riwayatLive.map(function (r) {
          var badge = r.arah === "KIRIM"
            ? '<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[10px]">↑ KIRIM</span>'
            : '<span class="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-bold text-[10px]">↓ TARIK</span>';
          var srv = r.isAw
            ? '<span class="px-1.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[8.5px] font-black">Appwrite #2</span>'
            : '<span class="px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[8.5px] font-black">Supabase</span>';
          var st = r.ok ? "" : ' <span class="text-rose-500 font-bold">✕</span>';
          return '<div class="flex items-center justify-between text-[11px] py-1.5 border-b border-slate-100 last:border-0 gap-1">' +
            '<div class="flex items-center gap-1.5 min-w-0">' + badge + '<span class="font-semibold text-slate-700 truncate">' + r.tabel + '</span>' + srv + st + '</div>' +
            '<div class="text-slate-500 font-mono text-[10px] shrink-0">' + formatBytes(r.bytes) + ' · ' + r.jam + '</div>' +
          '</div>';
        }).join("");
      }
    }
  }

  function buatElemenKartu() {
    var div = document.createElement("div");
    div.id = "hmr-monitor-egress-card";
    div.className = "rounded-3xl bg-white/85 border border-slate-200/80 shadow-sm p-4 my-3 text-slate-800 space-y-3";
    div.innerHTML =
      '<div class="flex items-center justify-between">' +
        '<div class="flex items-center gap-2">' +
          '<span class="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>' +
          '<span class="text-[11px] font-black uppercase tracking-wider text-slate-600">LALU LINTAS SUPABASE (AWAN #1)</span>' +
        '</div>' +
        '<span id="hmr-mon-pct-bln" class="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-black">0.00%</span>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2.5">' +
        '<div class="rounded-2xl bg-blue-50/70 border border-blue-100 p-3">' +
          '<div class="text-[10px] font-bold uppercase text-blue-500">Ditarik Hari Ini</div>' +
          '<div id="hmr-mon-down-hari" class="text-base font-black text-blue-700 mt-0.5">0 B</div>' +
        '</div>' +
        '<div class="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-3">' +
          '<div class="text-[10px] font-bold uppercase text-emerald-600">Dikirim Hari Ini</div>' +
          '<div id="hmr-mon-up-hari" class="text-base font-black text-emerald-700 mt-0.5">0 B</div>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div class="flex justify-between text-[11px] font-bold text-slate-500 mb-1">' +
          '<span>Kuota Tarik Bulan Ini (Khusus Orders)</span>' +
          '<span id="hmr-mon-down-bln" class="text-slate-700">0 B / 5 GB</span>' +
        '</div>' +
        '<div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">' +
          '<div id="hmr-mon-bar-bln" class="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full" style="width:1%"></div>' +
        '</div>' +
        '<div id="hmr-mon-req-hari" class="text-[10.5px] text-slate-400 mt-1">0 aktivitas Supabase hari ini</div>' +
      '</div>' +
      '<div class="rounded-2xl bg-emerald-50/60 border border-emerald-200/70 px-3 py-2 flex items-center justify-between gap-2">' +
        '<div class="text-[10px] font-black uppercase text-emerald-700 shrink-0"><i class="fa-solid fa-server mr-1"></i>Awan #2 (Appwrite)</div>' +
        '<div id="hmr-mon-aw-info" class="text-[10px] font-bold text-emerald-800 text-right truncate">Tarik 0 B · Kirim 0 B</div>' +
      '</div>' +
      '<div class="pt-2 border-t border-slate-100">' +
        '<div class="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Aktivitas Terbaru (Live)</div>' +
        '<div id="hmr-mon-riwayat"></div>' +
      '</div>';
    return div;
  }

  var observer = null;
  function cobaSuntikKartuStatistik() {
    if (document.getElementById("hmr-monitor-egress-card")) {
      perbaruiKartuMonitor();
      if (observer) { try { observer.disconnect(); } catch (e) {} }
      return;
    }
    var semua = document.querySelectorAll("div, span, h3, h4, p");
    for (var i = 0; i < semua.length; i++) {
      var el = semua[i];
      if (el.children.length === 0 && /RINCIAN TERBESAR/i.test(el.textContent || "")) {
        var parentRow = el.parentElement;
        if (parentRow && parentRow.parentElement) {
          parentRow.parentElement.insertBefore(buatElemenKartu(), parentRow);
          perbaruiKartuMonitor();
          if (observer) { try { observer.disconnect(); } catch (e) {} }
          return;
        }
      }
    }
  }

  var obsTimer = null;
  observer = new MutationObserver(function (muts) {
    if (document.hidden || document.getElementById("hmr-monitor-egress-card")) {
      if (document.getElementById("hmr-monitor-egress-card")) { try { observer.disconnect(); } catch (e) {} }
      return;
    }
    var relevan = false;
    for (var i = 0; i < muts.length; i++) {
      var t = muts[i].target;
      if (t && t.closest && t.closest("tbody, table, #wadah-slip-android, #hasilPencarianBesar")) continue;
      relevan = true;
      break;
    }
    if (!relevan) return;
    clearTimeout(obsTimer);
    obsTimer = setTimeout(cobaSuntikKartuStatistik, 300);
  });

  window.__hmrSupaMonitorActive = true;
  document.addEventListener("DOMContentLoaded", function () {
    // Pasang observer penyuntik kartu monitor HANYA di halaman yang memiliki area pengaturan/penyimpanan (bukan semua iframe)
    var pathMon = (location.pathname || "").toLowerCase();
    var bolehObsMon = Boolean(
      document.getElementById("page-pengaturan") ||
      /\/pengaturan(?:\.html)?$/i.test(pathMon)
    );
    if (!bolehObsMon) return;
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(cobaSuntikKartuStatistik, 600);
  });

  window.bukaModalPilihTarikSupabase = function () {
    var lama = document.getElementById("hmr-modal-pilih-tarik");
    if (lama) lama.remove();

    var wrap = document.createElement("div");
    wrap.id = "hmr-modal-pilih-tarik";
    wrap.className = "fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 p-4";
    wrap.innerHTML =
      '<div class="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-200">' +
        '<div class="flex items-center justify-between mb-2">' +
          '<h3 class="text-base font-black text-slate-800">Pilih Rentang Tarik Data</h3>' +
          '<button type="button" id="hmr-tutup-tarik" class="w-8 h-8 rounded-full bg-slate-100 text-slate-500 font-bold">✕</button>' +
        '</div>' +
        '<p class="text-xs text-slate-500 mb-4">Pilih rentang waktu agar kuota Egress Supabase (5 GB/bulan) tetap hemat.</p>' +
        '<div class="space-y-2">' +
          '<button type="button" data-hari="1" class="hmr-opsi-tarik w-full py-3 px-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left flex items-center justify-between">' +
            '<div><div class="text-xs font-black text-emerald-800">1 Hari Terakhir</div><div class="text-[10.5px] text-emerald-600">Paling hemat kuota & tercepat</div></div>' +
            '<span class="text-emerald-700 font-black text-xs">24 Jam →</span>' +
          '</button>' +
          '<button type="button" data-hari="2" class="hmr-opsi-tarik w-full py-3 px-4 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-left flex items-center justify-between">' +
            '<div><div class="text-xs font-black text-blue-800">2 Hari Terakhir</div><div class="text-[10.5px] text-blue-600">Cocok jika kemarin sempat terlewat</div></div>' +
            '<span class="text-blue-700 font-black text-xs">48 Jam →</span>' +
          '</button>' +
          '<button type="button" data-hari="7" class="hmr-opsi-tarik w-full py-3 px-4 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-left flex items-center justify-between">' +
            '<div><div class="text-xs font-black text-indigo-800">1 Minggu Terakhir</div><div class="text-[10.5px] text-indigo-600">Sinkronkan perubahan 7 hari terakhir</div></div>' +
            '<span class="text-indigo-700 font-black text-xs">7 Hari →</span>' +
          '</button>' +
          '<button type="button" data-hari="0" class="hmr-opsi-tarik w-full py-3 px-4 rounded-2xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-left flex items-center justify-between">' +
            '<div><div class="text-xs font-black text-orange-800">Semua Data (Penuh)</div><div class="text-[10.5px] text-orange-600">Khusus perangkat baru / darurat (boros kuota)</div></div>' +
            '<span class="text-orange-700 font-black text-xs">Penuh →</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrap);

    wrap.addEventListener("click", function (e) {
      if (e.target === wrap || e.target.id === "hmr-tutup-tarik") {
        wrap.remove();
        return;
      }
      var btn = e.target.closest(".hmr-opsi-tarik");
      if (!btn) return;
      var hari = Number(btn.getAttribute("data-hari"));
      wrap.remove();

      if (typeof window.jalankanTarikDataBerprogres === "function") {
        window.jalankanTarikDataBerprogres({ mode: hari === 0 ? "full" : "range", hari: hari, sumber: "pengaturan" });
      } else if (hari === 0) {
        if (typeof showToast === "function") showToast("🔄 Menarik ulang SEMUA data dari Supabase...", "info");
        if (typeof window.tarikPenuhDariSupabase === "function") window.tarikPenuhDariSupabase();
      } else {
        if (typeof showToast === "function") showToast("🔄 Menarik data " + hari + " hari terakhir dari Supabase...", "info");
        if (typeof window.tarikDataRentangSupabase === "function") window.tarikDataRentangSupabase(hari);
      }
    });
  };
})();
