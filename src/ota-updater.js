(function () {
  try {
    if (window.self !== window.top) {
      window.cekUpdateAplikasi = function (paksa) {
        try {
          if (window.top && typeof window.top.cekUpdateAplikasi === 'function') {
            return window.top.cekUpdateAplikasi(paksa);
          }
        } catch (e) {}
      };
      return;
    }
  } catch (e) { return; }
  var KV = 'sarimbit_ota_version', KC = 'sarimbit_ota_channel', KA = 'sarimbit_ota_beta_allowed', KT = 'sarimbit_ota_dismissed', KAK = 'sarimbit_ota_beta_kode', KCLEAN = 'sarimbit_last_clean_ver', KSHA = 'sarimbit_ota_checksums_v1';
  var S_RELOAD_VER = 'hmr_ota_reloaded_ver', S_RELOAD_TS = 'hmr_ota_reloaded_ts', S_RELOAD_CNT = 'hmr_ota_reload_cnt';
  function releaseKey(v, obj) {
    if (obj && obj.appVersion && obj.commit) return String(obj.appVersion) + '-' + String(obj.commit);
    return String(v || '').replace(/-\d{10,}$/, '');
  }
  var KTV = 'sarimbit_ota_target_ver';
  function deteksiPerangkatOta() {
    try {
      var ua = navigator.userAgent || '';
      var plat = navigator.platform || '';
      if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return 'hp';
      if (/Mac|Macintosh/i.test(plat + ' ' + ua)) return 'mac';
      if (/Win|Windows/i.test(plat + ' ' + ua)) return 'windows';
      if (window.innerWidth < 768) return 'hp';
      return 'windows';
    } catch (e) { return 'windows'; }
  }
  var SUPA_URL = 'https://dhrnbqitaxykmufucucv.supabase.co';
  var SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRocm5icWl0YXh5a211ZnVjdWN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxMDI0NzcsImV4cCI6MjA5MzY3ODQ3N30.d88hqsXgANLqvtgr3boAEEYTr5u-Pl0jYb452NCWr5U';
  var ROOT_PATH = '/RekapApp/', BETA_PATH = '/RekapApp/beta/';
  var targetInfo = null, targetCh = 'stable', cekJalan = false;

  var isBetaPage = function () { return location.pathname.indexOf('/beta/') !== -1; };
  var boleh = function () { return location.protocol === 'https:' && !/^(127\.0\.0\.1|localhost|\[::1\])$/i.test(location.hostname || ''); };
  var isStaticAsset = function (p) { return /(^\.?\/vendor\/|\.(png|jpe?g|webp|svg|ico|woff2?|ttf|eot)$)/i.test(p); };

  function formatUkuran(bytes) {
    var b = Number(bytes) || 0;
    if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(2) + ' MB';
    if (b >= 1024) return Math.round(b / 1024) + ' KB';
    return b + ' B';
  }

  if (location.search.indexOf('ota=') !== -1 && history.replaceState) {
    try { var cu = new URL(location.href); cu.searchParams.delete('ota'); history.replaceState(null, '', cu.pathname + cu.search + cu.hash); } catch (e) {}
  }

  var __pInit = getProfilLokal();
  var __betaCocokAkun = __pInit.isOwner || (localStorage.getItem(KA) === '1' && __pInit.kode && localStorage.getItem(KAK) === __pInit.kode);
  if (boleh() && !isBetaPage() && localStorage.getItem(KC) === 'beta' && __betaCocokAkun) {
    var fname = /\.html?$/i.test(location.pathname) ? location.pathname.split('/').pop() : '';
    location.replace(location.origin + BETA_PATH + fname + location.search + location.hash);
    return;
  }

  function xhrJson(url, headers) {
    if (typeof fetch === 'function') {
      var ac = typeof AbortController === 'function' ? new AbortController() : null;
      var tid = ac ? setTimeout(function () { try { ac.abort(); } catch (e) {} }, 12000) : null;
      return fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: headers || undefined,
        signal: ac ? ac.signal : undefined
      }).then(function (res) {
        if (tid) clearTimeout(tid);
        if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 'Error'));
        return res.json();
      }, function (err) {
        if (tid) clearTimeout(tid);
        throw err;
      });
    }
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('GET', url, true);
      x.timeout = 12000;
      if (headers) Object.keys(headers).forEach(function (k) { x.setRequestHeader(k, headers[k]); });
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) {
          try { resolve(JSON.parse(x.responseText)); } catch (e) { reject(new Error('Format data tidak valid')); }
        } else reject(new Error('HTTP ' + x.status));
      };
      x.onerror = function () { reject(new Error('Jaringan terputus')); };
      x.ontimeout = function () { reject(new Error('Koneksi timeout')); };
      x.send();
    });
  }

  // Hapus seluruh Cache Storage lama (JANGAN pernah menyentuh IndexedDB/Dexie atau localStorage sesi login)
  async function bersihkanSemuaCacheLama(keepCacheName) {
    if (typeof caches === 'undefined' || typeof caches.keys !== 'function') return;
    try {
      var ks = await caches.keys();
      await Promise.all(ks.map(function (k) {
        return (!keepCacheName || k !== keepCacheName) ? caches.delete(k).catch(function () {}) : null;
      }));
    } catch (e) {}
  }

  // Segarkan Service Worker (update & SKIP_WAITING; unregister hanya jika SW macet atau diminta bersih total)
  async function segarkanServiceWorker(paksaUnregister) {
    if (!('serviceWorker' in navigator)) return;
    try {
      var regs = typeof navigator.serviceWorker.getRegistrations === 'function'
        ? await navigator.serviceWorker.getRegistrations()
        : (typeof navigator.serviceWorker.getRegistration === 'function'
            ? [await navigator.serviceWorker.getRegistration()].filter(Boolean)
            : []);
      for (var i = 0; i < regs.length; i++) {
        var reg = regs[i];
        if (!reg) continue;
        var updateGagal = false;
        if (typeof reg.update === 'function') {
          try {
            await Promise.race([
              reg.update(),
              new Promise(function (_, rej) { setTimeout(function () { rej(new Error('sw_update_timeout')); }, 4000); })
            ]);
          } catch (eUp) { updateGagal = true; }
        }
        try {
          if (reg.waiting && typeof reg.waiting.postMessage === 'function') {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        } catch (eSkip) {}
        if ((paksaUnregister || updateGagal) && typeof reg.unregister === 'function') {
          try { await reg.unregister(); } catch (eUnreg) {}
        }
      }
    } catch (eSw) {}
  }

  // Guard anti-reload-loop: cegah refresh berulang (maks 1x per 15 detik, dan maks 2x per 5 menit)
  function bolehHardReloadSekali(verKey) {
    try {
      if (!boleh()) return false;
      var now = Date.now();
      var lastGlobal = Number(sessionStorage.getItem('hmr_auto_reload_guard_v1') || '0');
      if (lastGlobal > 0 && (now - lastGlobal) < 15000) return false;
      var lastVer = sessionStorage.getItem(S_RELOAD_VER) || '';
      var lastTs = Number(sessionStorage.getItem(S_RELOAD_TS) || '0');
      var cnt = Number(sessionStorage.getItem(S_RELOAD_CNT) || '0');
      if (now - lastTs > 300000) {
        cnt = 0;
        sessionStorage.setItem(S_RELOAD_CNT, '0');
      }
      if (cnt >= 2) return false;
      if (verKey && lastVer === verKey && (now - lastTs) < 120000) return false;
      if (lastTs > 0 && (now - lastTs) < 15000) return false;
      return true;
    } catch (e) { return false; }
  }

  function tandaiDanHardReload(targetUrl, verKey) {
    try {
      var now = Date.now();
      var lastTs = Number(sessionStorage.getItem(S_RELOAD_TS) || '0');
      var cnt = (now - lastTs > 300000) ? 0 : Number(sessionStorage.getItem(S_RELOAD_CNT) || '0');
      sessionStorage.setItem('hmr_auto_reload_guard_v1', String(now));
      sessionStorage.setItem(S_RELOAD_VER, String(verKey || ''));
      sessionStorage.setItem(S_RELOAD_TS, String(now));
      sessionStorage.setItem(S_RELOAD_CNT, String(cnt + 1));
    } catch (e) {}
    location.replace(targetUrl);
  }

  function getProfilLokal() {
    var kode = String(localStorage.getItem('sarimbit_akses_kode') || '').trim().toUpperCase();
    var prof = null;
    if (window.aksesAktif && typeof window.aksesAktif === 'object' && window.aksesAktif.kode_akses) {
      prof = window.aksesAktif;
    }
    if (!prof) {
      try { prof = JSON.parse(localStorage.getItem('sarimbit_akses_cache') || 'null'); } catch (e) {}
    }
    if (!kode && prof && prof.kode_akses) kode = String(prof.kode_akses).trim().toUpperCase();
    var isOwner = /^hmr01rahman$/i.test(kode) || (prof && prof.aktif !== false && String(prof.role || '').trim().toLowerCase() === 'owner');
    return { kode: kode, prof: prof, isOwner: !!isOwner };
  }

  async function cekIzinBeta() {
    // Baca langsung dari cache lokal (aksesAktif / sarimbit_akses_cache) — 0 query Supabase berulang tiap balik ke aplikasi
    var p = getProfilLokal();
    if (p.isOwner) {
      localStorage.setItem(KA, '1');
      localStorage.setItem(KAK, p.kode || 'OWNER');
      return { allowed: true, isOwner: true };
    }
    if (!p.kode) {
      localStorage.setItem(KA, '0');
      localStorage.removeItem(KAK);
      return { allowed: false, isOwner: false };
    }
    var r = p.prof;
    if (r && typeof r === 'object') {
      if (r.aktif === false) {
        localStorage.setItem(KA, '0');
        localStorage.removeItem(KAK);
        return { allowed: false, isOwner: false };
      }
      if (String(r.role || '').trim().toLowerCase() === 'owner') {
        localStorage.setItem(KA, '1');
        localStorage.setItem(KAK, p.kode);
        return { allowed: true, isOwner: true };
      }
      var ia = r.izin_aksi;
      var ok = Array.isArray(ia) ? ia.indexOf('ota_beta') !== -1 : !!(ia && typeof ia === 'object' && ia.ota_beta === true);
      localStorage.setItem(KA, ok ? '1' : '0');
      if (ok) localStorage.setItem(KAK, p.kode); else localStorage.removeItem(KAK);
      return { allowed: ok, isOwner: false };
    }
    return { allowed: localStorage.getItem(KA) === '1' && localStorage.getItem(KAK) === p.kode, isOwner: false };
  }

        var __hmrOtaManualPaksa = false;
  function __hmrBolehTampilNotifBeta() {
    if (document.body && document.body.classList.contains('aks-is-owner')) return true;
    try {
      var c = JSON.parse(localStorage.getItem('sarimbit_akses_cache') || 'null');
      if (c && c.aktif !== false && String(c.role || '').trim().toLowerCase() === 'owner') return true;
    } catch (e) {}
    return Boolean(window.__hmrBetaIzinState && window.__hmrBetaIzinState.allowed === true);
  }
  function tampilkanBannerOtaTerlihat(detail) {
    try {
      if (!document.body || !detail) return;
      var lama = document.getElementById('hmr-ota-visible-banner');
      if (lama) lama.remove();
      var b = document.createElement('div');
      b.id = 'hmr-ota-visible-banner';
      b.style.cssText = 'position:fixed;left:50%;bottom:calc(74px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%);z-index:99999;width:min(94vw,420px);background:#0f172a;color:#fff;border:1px solid rgba(255,255,255,0.18);border-radius:18px;padding:12px 14px;box-shadow:0 16px 38px rgba(15,23,42,0.38);display:flex;align-items:center;justify-content:space-between;gap:10px;font-family:sans-serif;';
      var infoDiv = document.createElement('div');
      infoDiv.style.cssText = 'min-width:0;flex:1;';
      infoDiv.innerHTML =
        '<div style="font-size:11px;font-weight:900;color:#38bdf8;text-transform:uppercase;letter-spacing:0.06em;">' + (detail.judul || 'Pembaruan Tersedia') + '</div>' +
        '<div style="font-size:11px;font-weight:700;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">' + (detail.versi || 'Versi baru siap diterapkan') + '</div>';
      var btnWrap = document.createElement('div');
      btnWrap.style.cssText = 'display:flex;align-items:center;gap:6px;shrink:0;';
      var btnTerapkan = document.createElement('button');
      btnTerapkan.type = 'button';
      btnTerapkan.textContent = 'Terapkan Update';
      btnTerapkan.style.cssText = 'background:linear-gradient(90deg,#2563eb,#4f46e5);color:#fff;border:0;border-radius:12px;padding:7px 11px;font-size:11px;font-weight:900;cursor:pointer;white-space:nowrap;';
      btnTerapkan.onclick = function () {
        b.remove();
        if (typeof window.__hmrBukaPopupUpdateOta === 'function') window.__hmrBukaPopupUpdateOta();
      };
      var btnTutup = document.createElement('button');
      btnTutup.type = 'button';
      btnTutup.textContent = '×';
      btnTutup.setAttribute('aria-label', 'Tutup');
      btnTutup.style.cssText = 'background:rgba(255,255,255,0.12);color:#cbd5e1;border:0;border-radius:999px;width:26px;height:26px;font-size:15px;font-weight:900;cursor:pointer;line-height:1;';
      btnTutup.onclick = function () { b.remove(); };
      btnWrap.appendChild(btnTerapkan);
      btnWrap.appendChild(btnTutup);
      b.appendChild(infoDiv);
      b.appendChild(btnWrap);
      document.body.appendChild(b);
    } catch (e) {}
  }

  function __hmrHandleOtaReveal(el) {
    if (!el || !el.classList) return;
    if (el.id === 'modal-ota-update-sarimbit' && !__hmrOtaManualPaksa && window.__HMR_NC_ACTIVE__) {
      el.classList.add('hidden');
      setTimeout(function () {
        try {
          var jalur = (document.getElementById('ota-badge-jalur')?.textContent || '').trim();
          var judul = (document.getElementById('ota-judul-modal')?.textContent || 'Pembaruan Tersedia').trim();
          var versi = (document.getElementById('ota-versi-label')?.textContent || '').trim();
          var catatan = (document.getElementById('ota-catatan-box')?.textContent || '').trim();
          var isBeta = /beta|uji\s*coba/i.test(jalur + ' ' + versi + ' ' + judul);
          if (isBeta && !__hmrBolehTampilNotifBeta()) return;
          window.__hmrBukaPopupUpdateOta = function () {
            var m = document.getElementById('modal-ota-update-sarimbit') || el;
            if (m && m.classList) m.classList.remove('hidden');
          };
          var detail = { jalur: jalur || (isBeta ? 'Uji Coba' : 'Resmi'), isBeta: isBeta, judul: judul, versi: versi, catatan: catatan, ts: Date.now() };
          window.__hmrLastOtaNotif = detail;
          window.dispatchEvent(new CustomEvent('hmr-ota-update-tersedia', { detail: detail }));
          tampilkanBannerOtaTerlihat(detail);
        } catch (e) {
          el.classList.remove('hidden');
        }
      }, 0);
      return;
    }
    el.classList.remove('hidden');
  }

  function buatModal() {
    var m = document.getElementById('modal-ota-update-sarimbit');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'modal-ota-update-sarimbit';
    m.className = 'hidden fixed inset-0 z-[250] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center px-4';
    m.innerHTML =
      '<div style="background:rgba(255,255,255,0.95);backdrop-filter:blur(24px);" class="w-full max-w-sm rounded-[2rem] border border-white shadow-2xl p-6 text-center">' +
        '<div id="ota-icon-box" class="w-14 h-14 mx-auto mb-3.5 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-xl shadow-lg"><i class="fa-solid fa-cloud-arrow-down"></i></div>' +
        '<span id="ota-badge-jalur" class="inline-block px-2.5 py-0.5 mb-2 rounded-full text-[9px] font-black uppercase tracking-widest bg-indigo-100 text-indigo-700">Pembaruan</span>' +
        '<h3 id="ota-judul-modal" class="text-lg font-black text-slate-800">Pembaruan Tersedia</h3>' +
        '<p id="ota-versi-label" class="text-[11px] font-bold text-indigo-600 mt-1"></p>' +
        '<div id="ota-catatan-box" class="mt-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] font-semibold text-slate-600 max-h-28 overflow-y-auto text-left"></div>' +
        '<div id="ota-progress-wrap" class="hidden mt-3.5 p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-left space-y-2">' +
          '<div class="flex items-center justify-between">' +
            '<span id="ota-prog-label" class="text-[10.5px] font-black text-slate-700 truncate pr-2">Menyiapkan unduhan...</span>' +
            '<span id="ota-prog-pct" class="text-sm font-black text-indigo-600 tabular-nums shrink-0">0%</span>' +
          '</div>' +
          '<div class="w-full h-2.5 rounded-full bg-slate-200/90 overflow-hidden">' +
            '<div id="ota-prog-bar" class="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-200" style="width:0%"></div>' +
          '</div>' +
          '<div id="ota-prog-detail" class="text-[10px] font-bold text-slate-500 leading-snug break-words">Menghitung ukuran file...</div>' +
        '</div>' +
        '<p id="ota-safe-note" class="text-[10px] font-bold text-slate-400 mt-3">Data lokal &amp; login Anda tetap aman.</p>' +
        '<div class="mt-4 flex flex-col gap-2">' +
          '<button type="button" id="btn-ota-perbarui" class="w-full h-11 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2 cursor-pointer"><i class="fa-solid fa-rotate"></i> Perbarui Sekarang</button>' +
          '<button type="button" id="btn-ota-nanti" class="w-full h-10 rounded-full bg-slate-100 text-slate-600 font-bold text-xs cursor-pointer">Nanti Saja</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    document.getElementById('btn-ota-nanti').onclick = function () {
      if (targetInfo && targetInfo.version) sessionStorage.setItem(KT, releaseKey(targetInfo.version, targetInfo));
      m.classList.add('hidden');
    };
    document.getElementById('btn-ota-perbarui').onclick = terapkan;
    return m;
  }
  window.__hmrTerapkanDeltaOta = terapkan;

  function setOtaProgres(pct, label, detail, isError, isDone) {
    var wrap = document.getElementById('ota-progress-wrap');
    var elPct = document.getElementById('ota-prog-pct');
    var elBar = document.getElementById('ota-prog-bar');
    var elLbl = document.getElementById('ota-prog-label');
    var elDet = document.getElementById('ota-prog-detail');
    var ic = document.getElementById('ota-icon-box');
    if (wrap) __hmrHandleOtaReveal(wrap);
    var p = Math.max(0, Math.min(100, Math.round(pct)));
    if (elPct) elPct.textContent = p + '%';
    if (elBar) {
      elBar.style.width = p + '%';
      elBar.className = isError
        ? 'h-full rounded-full bg-gradient-to-r from-rose-500 to-red-600 transition-all duration-200'
        : (isDone ? 'h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-200' : 'h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-200');
    }
    if (elLbl) elLbl.textContent = label || '';
    if (elDet) elDet.textContent = detail || '';
    if (ic) {
      if (isError) {
        ic.className = 'w-14 h-14 mx-auto mb-3.5 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center text-xl shadow-lg';
        ic.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
      } else if (isDone) {
        ic.className = 'w-14 h-14 mx-auto mb-3.5 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-xl shadow-lg';
        ic.innerHTML = '<i class="fa-solid fa-check"></i>';
      } else {
        ic.className = 'w-14 h-14 mx-auto mb-3.5 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-xl shadow-lg';
        ic.innerHTML = '<i class="fa-solid fa-cloud-arrow-down animate-bounce"></i>';
      }
    }
  }

  async function fetchFileDenganTimeout(url, timeoutMs) {
    var ac = new AbortController();
    var t = setTimeout(function () { ac.abort(); }, timeoutMs || 15000);
    try {
      return await fetch(url, { cache: 'reload', signal: ac.signal });
    } finally {
      clearTimeout(t);
    }
  }

  async function hitungSha256Hex(arrayBuffer) {
    try {
      if (!window.crypto || !window.crypto.subtle || typeof window.crypto.subtle.digest !== 'function') {
        return null;
      }
      var digest = await window.crypto.subtle.digest('SHA-256', arrayBuffer);
      var bytes = new Uint8Array(digest);
      var hex = '';
      for (var i = 0; i < bytes.length; i++) {
        hex += bytes[i].toString(16).padStart(2, '0');
      }
      return hex;
    } catch (e) {
      return null;
    }
  }

  async function terapkan() {
    if (!navigator.onLine) {
      setOtaProgres(0, 'Gagal mengunduh pembaruan', 'Perangkat sedang offline. Sambungkan internet lalu coba lagi.', true, false);
      if (typeof showToast === 'function') showToast('❌ Gagal memperbarui: perangkat sedang offline.');
      return;
    }
    var b = document.getElementById('btn-ota-perbarui'), bn = document.getElementById('btn-ota-nanti');
    if (b) { b.disabled = true; b.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Mengunduh Pembaruan...'; }
    if (bn) bn.disabled = true;

    try {
      var basePath = targetCh === 'beta' ? BETA_PATH : ROOT_PATH;
      setOtaProgres(2, 'Memeriksa daftar file pembaruan...', 'Mengambil version.json dari server...', false, false);
      var r = await xhrJson(location.origin + basePath + 'version.json?t=' + Date.now());
      if (!r || !r.version) throw new Error('Informasi versi tidak ditemukan');

      var daftarAset = Array.isArray(r.assets) && r.assets.length > 0
        ? r.assets
        : [
            { path: './index.html', size: 0 },
            { path: './database.js', size: 0 },
            { path: './pembukuan.html', size: 0 },
            { path: './ota-updater.js', size: 0 },
            { path: './initial-sync-popup.js', size: 0 }
          ];

      var totalFile = daftarAset.length;
      var totalBytes = daftarAset.reduce(function (s, a) { return s + (Number(a.size) || 0); }, 0);
      var selesaiFile = 0;
      var selesaiBytes = 0;
      var disalinCache = 0;
      var diunduhDelta = 0;
      var gagalInti = [];
      var gagalHash = [];
      var petaChecksum = (r && r.checksums && typeof r.checksums === 'object') ? r.checksums : null;
      var prevChecksums = {};
      try {
        var rawPrevSha = localStorage.getItem(KSHA);
        if (rawPrevSha) {
          var parsedPrev = JSON.parse(rawPrevSha);
          if (parsedPrev && typeof parsedPrev === 'object') prevChecksums = parsedPrev;
        }
      } catch (ePrevSha) {}
      var newChecksums = {};

      var newCacheName = (targetCh === 'beta' ? 'rekap-app-beta-' : 'rekap-app-') + r.version;
      var newCache = ('caches' in window) ? await caches.open(newCacheName) : null;
      var LAZY_SKIP_RE = /^(?:master-katalog\.json|vendor\/tesseract\/|vendor\/webfonts\/.+\.ttf$|simulasidatabse\.html$|admin\.html$|widget-kpi\.html$)/i;

      // FASE 1: Bandingkan SHA-256 & salin semua aset (inti + vendor) yang hash-nya sama dari cache lama tanpa unduh ulang
      var antreanUnduh = [];
      var updateProgUi = function (labelNow) {
        var pctNow = Math.min(96, 5 + Math.round((selesaiFile / Math.max(1, totalFile)) * 90));
        var infoUkuran = totalBytes > 0 ? (' • ' + formatUkuran(selesaiBytes) + ' / ' + formatUkuran(totalBytes)) : '';
        var infoDelta = 'File ' + Math.min(totalFile, selesaiFile + 1) + ' dari ' + totalFile + infoUkuran + (disalinCache > 0 ? (' (' + disalinCache + ' dari cache)') : '');
        setOtaProgres(pctNow, labelNow, infoDelta, false, false);
      };

      setOtaProgres(4, 'Memeriksa delta pembaruan...', 'Membandingkan checksum lokal dengan versi terbaru...', false, false);
      for (var i = 0; i < daftarAset.length; i++) {
        var item = daftarAset[i];
        var relPath = String(item.path || '').replace(/^\.\//, '');
        if (LAZY_SKIP_RE.test(relPath)) {
          selesaiFile++;
          continue;
        }
        var namaSingkat = relPath.split('/').pop() || relPath;
        var fullUrl = location.origin + basePath + relPath;
        var isStatic = isStaticAsset(item.path);
        var expectedSha = String(item.sha256 || (petaChecksum && (petaChecksum[item.path] || petaChecksum['./' + relPath] || petaChecksum[relPath])) || '').trim().toLowerCase();

        var reused = false;
        if ('caches' in window && newCache) {
          try {
            var cachedHit = (await caches.match(fullUrl)) || (await caches.match(fullUrl, { ignoreSearch: true }));
            if (cachedHit) {
              var prevSha = String(prevChecksums[relPath] || prevChecksums['./' + relPath] || '').trim().toLowerCase();
              var cocok = false;
              if (expectedSha && prevSha && prevSha === expectedSha) {
                cocok = true;
              } else if (expectedSha) {
                var bufCache = await cachedHit.clone().arrayBuffer();
                var shaCache = await hitungSha256Hex(bufCache);
                if (shaCache && shaCache === expectedSha) cocok = true;
              } else if (isStatic) {
                cocok = true;
              }
              if (cocok) {
                if (relPath === 'index.html') await newCache.put(location.origin + basePath, cachedHit.clone());
                await newCache.put(fullUrl, cachedHit.clone());
                if (expectedSha) newChecksums[relPath] = expectedSha;
                reused = true;
                disalinCache++;
                selesaiFile++;
                selesaiBytes += (Number(item.size) || 0);
              }
            }
          } catch (eCopy) {}
        }
        if (!reused) {
          antreanUnduh.push({
            relPath: relPath,
            namaSingkat: namaSingkat,
            fullUrl: fullUrl,
            isStatic: isStatic,
            expectedSha: expectedSha,
            size: Number(item.size) || 0
          });
        }
      }

      // FASE 2: Unduh HANYA file yang berubah hash-nya secara paralel (maks 4 koneksi)
      var MAX_CONC = 4;
      var cursorUnduh = 0;
      var jalankanWorkerDelta = async function () {
        while (cursorUnduh < antreanUnduh.length) {
          var idxNow = cursorUnduh++;
          var job = antreanUnduh[idxNow];
          if (!job) continue;
          updateProgUi('Mengunduh perubahan: ' + job.namaSingkat);
          try {
            var res = await fetchFileDenganTimeout(job.fullUrl, 15000);
            if (!res || !res.ok) {
              throw new Error('HTTP ' + (res ? res.status : 'Error'));
            }
            var arrBuf = await res.clone().arrayBuffer();
            if (job.expectedSha) {
              var actualSha = await hitungSha256Hex(arrBuf);
              if (actualSha && actualSha !== job.expectedSha) {
                gagalHash.push(job.namaSingkat);
                throw new Error('SHA-256 tidak cocok (file korup)');
              }
            }
            if (newCache) {
              if (job.relPath === 'index.html') await newCache.put(location.origin + basePath, res.clone());
              await newCache.put(job.fullUrl, res);
            }
            if (job.expectedSha) newChecksums[job.relPath] = job.expectedSha;
            diunduhDelta++;
            selesaiFile++;
            selesaiBytes += (job.size || arrBuf.byteLength || 0);
            updateProgUi('Mengunduh perubahan: ' + job.namaSingkat);
          } catch (errFile) {
            if (!job.isStatic || (errFile && /SHA-256/i.test(String(errFile.message || '')))) {
              gagalInti.push(job.namaSingkat + ' (' + (errFile.message || 'gagal') + ')');
            }
            selesaiFile++;
          }
        }
      };

      if (antreanUnduh.length > 0) {
        var workers = [];
        for (var w = 0; w < Math.min(MAX_CONC, antreanUnduh.length); w++) {
          workers.push(jalankanWorkerDelta());
        }
        await Promise.all(workers);
      }

      if (gagalHash.length > 0 || gagalInti.length > 0) {
        if ('caches' in window && newCacheName) {
          try { await caches.delete(newCacheName); } catch (eDelNew) {}
        }
        if (gagalHash.length > 0) {
          throw new Error('Verifikasi SHA-256 gagal (file korup): ' + gagalHash.slice(0, 3).join(', ') + '. Aktivasi dibatalkan, versi lama tetap aman.');
        }
        throw new Error('Gagal mengunduh file inti: ' + gagalInti.slice(0, 2).join(', '));
      }

      setOtaProgres(98, 'Menyelesaikan aktivasi cache versi baru...', diunduhDelta + ' file diunduh, ' + disalinCache + ' file disalin dari cache.', false, false);
      await bersihkanSemuaCacheLama(newCacheName);
      await segarkanServiceWorker(false);

      var appliedKey = releaseKey(r.version, r);
      localStorage.setItem(KC, targetCh);
      localStorage.setItem(KV, appliedKey);
      localStorage.setItem(KCLEAN, appliedKey);
      try { localStorage.setItem(KSHA, JSON.stringify(newChecksums)); } catch (eSaveSha) {}
      window.__hmrLastOtaDeltaStats = { version: r.version, downloaded: diunduhDelta, reusedFromCache: disalinCache, total: totalFile };
      try {
        var devSave = deteksiPerangkatOta();
        if (r && r.deviceTargets && typeof r.deviceTargets[devSave] === 'number') {
          localStorage.setItem(KTV, String(r.deviceTargets[devSave]));
        }
      } catch (e) {}
      sessionStorage.removeItem(KT);

      if (window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === 'function' && navigator.onLine) {
        setOtaProgres(99, 'Menyelesaikan sinkronisasi data lokal...', 'Memastikan inputan terbaru terkirim ke server...', false, false);
        await Promise.race([
          window.DatabaseAPI.syncOfflineData().catch(function () {}),
          new Promise(function (resolve) { setTimeout(resolve, 3500); })
        ]);
      }

      setOtaProgres(
        100,
        'Pembaruan selesai diunduh!',
        totalFile + ' file (' + formatUkuran(selesaiBytes || totalBytes) + ') siap diterapkan. Memuat ulang...',
        false,
        true
      );
      if (typeof showToast === 'function') showToast('✅ Pembaruan berhasil diunduh! Memuat ulang aplikasi...');

      setTimeout(function () {
        var fname = /\.html?$/i.test(location.pathname) ? location.pathname.split('/').pop() : '';
        tandaiDanHardReload(location.origin + basePath + fname + '?ota=' + Date.now(), appliedKey);
      }, 700);
    } catch (err) {
      var errMsg = (err && err.message) ? err.message : 'Koneksi terputus';
      setOtaProgres(0, 'Gagal mengunduh pembaruan', errMsg, true, false);
      if (b) { b.disabled = false; b.innerHTML = '<i class="fa-solid fa-rotate"></i> Coba Lagi'; }
      if (bn) bn.disabled = false;
      if (typeof showToast === 'function') showToast('❌ Gagal mengunduh pembaruan: ' + errMsg);
    }
  }

  window.cekUpdateAplikasi = async function (paksa) {
    if (!paksa && !boleh()) return;
    if (!navigator.onLine || cekJalan) return;
    __hmrOtaManualPaksa = Boolean(paksa);
    cekJalan = true;
    try {
      var izin = await cekIzinBeta();
      (function () {
        var kodeNow = '';
        try { var c = JSON.parse(localStorage.getItem('sarimbit_akses_cache') || 'null'); if (c && c.kode_akses) kodeNow = String(c.kode_akses).trim().toUpperCase(); } catch (e) {}
        window.__hmrBetaIzinState = { allowed: Boolean(izin && izin.allowed), kode: kodeNow, ts: Date.now() };
        if (!window.__hmrBetaIzinState.allowed) {
          try { window.dispatchEvent(new CustomEvent('hmr-ota-beta-revoked')); } catch (e) {}
        }
      })();
      if (isBetaPage() && !izin.allowed) {
        localStorage.setItem(KC, 'stable');
        var fn = /\.html?$/i.test(location.pathname) ? location.pathname.split('/').pop() : '';
        location.replace(location.origin + ROOT_PATH + fn + '?ota=' + Date.now());
        return;
      }
      var cmpSemver = function (a, b) {
        var pa = String(a || '0').replace(/^v/i, '').split('.').map(function (n) { return parseInt(n, 10) || 0; });
        var pb = String(b || '0').replace(/^v/i, '').split('.').map(function (n) { return parseInt(n, 10) || 0; });
        for (var idx = 0; idx < Math.max(pa.length, pb.length); idx++) {
          if ((pa[idx] || 0) > (pb[idx] || 0)) return 1;
          if ((pa[idx] || 0) < (pb[idx] || 0)) return -1;
        }
        return 0;
      };
      var isBetaLebihBaru = function (bInfo, sInfo) {
        if (!bInfo || !bInfo.version) return false;
        if (!sInfo || !sInfo.version) return true;
        if (bInfo.commit && sInfo.commit && bInfo.commit === sInfo.commit) return false;
        var sv = cmpSemver(bInfo.appVersion, sInfo.appVersion);
        if (sv !== 0) return sv > 0;
        var tb = Date.parse(bInfo.builtAt || '') || 0;
        var ts = Date.parse(sInfo.builtAt || '') || 0;
        if (tb > 0 && ts > 0) return tb > ts;
        return false;
      };

      var lokal = localStorage.getItem(KV) || '';
      var remote = null, ch = 'stable';
      if (izin.allowed) {
        var bInfo = await xhrJson(location.origin + BETA_PATH + 'version.json?t=' + Date.now()).catch(function () { return null; });
        var sInfo = await xhrJson(location.origin + ROOT_PATH + 'version.json?t=' + Date.now()).catch(function () { return null; });
        if (isBetaLebihBaru(bInfo, sInfo)) {
          remote = bInfo; ch = 'beta';
        } else if (sInfo && sInfo.version) {
          remote = sInfo; ch = 'stable';
        } else if (bInfo && bInfo.version) {
          remote = bInfo; ch = 'beta';
        }
      } else {
        remote = await xhrJson(location.origin + ROOT_PATH + 'version.json?t=' + Date.now());
        ch = 'stable';
      }
      if (!remote || !remote.version) return;
      var devNow = deteksiPerangkatOta();
      var devLabel = devNow === 'hp' ? 'HP' : (devNow === 'mac' ? 'MacBook' : 'Laptop Windows');
      var remoteDevVer = (remote.deviceTargets && typeof remote.deviceTargets[devNow] === 'number') ? remote.deviceTargets[devNow] : null;
      var lokalDevVer = Number(localStorage.getItem(KTV) || '0');
      var lokalKey = releaseKey(lokal);
      var remoteKey = releaseKey(remote.version, remote);
      var jalurSamaCommit = Boolean(
        izin.allowed && isBetaPage() && ch === 'stable' &&
        bInfo && sInfo && bInfo.commit && sInfo.commit && bInfo.commit === sInfo.commit
      );
      var jalurCocok = ((ch === 'beta') === isBetaPage()) || jalurSamaCommit;
      // Deteksi versi build tertanam / cache SW lama agar !lokal tidak diam-diam menimpa KEY_VER dengan versi remote
      var buildTertanam = '';
      try {
        buildTertanam = String(
          window.__HMR_BUILD_VERSION__ ||
          (document.querySelector('meta[name="hmr-build-version"]')?.getAttribute('content') || '')
        ).trim();
      } catch (eBv) {}
      var swCacheVer = '';
      try {
        if (!buildTertanam && typeof caches !== 'undefined' && typeof caches.keys === 'function') {
          var ksOta = await caches.keys();
          var hitSw = ksOta.find(function (k) { return /^(?:rekap-app(?:-beta)?-|sarimbit-(?:stable|beta|pro)-v-)/i.test(k); });
          if (hitSw) swCacheVer = hitSw.replace(/^(?:rekap-app(?:-beta)?-|sarimbit-(?:stable|beta|pro)-v-)/i, '');
        }
      } catch (eSw) {}
      var buildKey = buildTertanam ? releaseKey(buildTertanam) : '';
      // Jika HTML tertanam (__HMR_BUILD_VERSION__) lebih lama dari version.json (remoteKey):
      // JANGAN hapus seluruh Cache Storage (vendor tetap aman); biarkan jalur Delta OTA di bawah memproses update hanya file yang berubah.
      if (buildKey && buildKey !== remoteKey && jalurCocok) {
        lokalKey = buildKey;
      }
      var detectedLokalVer = buildTertanam || swCacheVer;
      var detectedLokalKey = detectedLokalVer ? releaseKey(detectedLokalVer) : '';
      if (!lokal && jalurCocok) {
        if (detectedLokalKey && detectedLokalKey !== remoteKey) {
          // Cache/HTML lokal terbukti lebih lama dari remote -> JANGAN silent overwrite, biarkan memicu update!
          lokalKey = detectedLokalKey;
        } else {
          localStorage.setItem(KV, remoteKey);
          if (remoteDevVer !== null) localStorage.setItem(KTV, String(remoteDevVer));
          if (!paksa) return;
        }
      } else if (!lokalKey && detectedLokalKey) {
        lokalKey = detectedLokalKey;
      }
      var perluUpdate = false;
      if (lokalKey && lokalKey === remoteKey && jalurCocok) {
        if (remoteDevVer !== null && lokalDevVer !== remoteDevVer) {
          localStorage.setItem(KTV, String(remoteDevVer));
        }
        perluUpdate = false;
      } else if (remoteDevVer !== null && lokalDevVer > 0) {
        perluUpdate = (remoteDevVer > lokalDevVer) || (Boolean(lokalKey) && remoteKey !== lokalKey) || !jalurCocok;
      } else {
        perluUpdate = (remoteKey !== lokalKey) || !jalurCocok;
        if (!perluUpdate && remoteDevVer !== null && lokalDevVer === 0) {
          localStorage.setItem(KTV, String(remoteDevVer));
        }
      }
      if (!perluUpdate) {
        if (paksa && typeof showToast === 'function') {
          showToast('✅ Aplikasi ' + devLabel + ' sudah versi terbaru (v' + (remote.appVersion || '-') + ').');
        }
        return;
      }
      if (paksa || (sessionStorage.getItem(KT) !== remoteKey && sessionStorage.getItem(KT) !== remote.version)) {
        targetInfo = remote; targetCh = ch;
        var m = buatModal();
        var wrapProg = document.getElementById('ota-progress-wrap');
        if (wrapProg) wrapProg.classList.add('hidden');
        document.getElementById('ota-badge-jalur').textContent = (ch === 'beta') ? (izin.isOwner ? 'Uji Coba Khusus Owner' : 'Uji Coba (Beta)') : 'Pembaruan Resmi';
        document.getElementById('ota-judul-modal').textContent = (ch === 'beta') ? 'Pembaruan Pengujian Siap' : 'Pembaruan Tersedia';
        var infoSize = remote.totalBytes ? (' • ' + formatUkuran(remote.totalBytes)) : '';
        var infoFiles = remote.totalFiles ? (' • ' + remote.totalFiles + ' file') : '';
        document.getElementById('ota-versi-label').textContent = 'Versi ' + (remote.appVersion || '-') + ' (' + (remote.commit || 'baru') + ')' + infoFiles + infoSize;
        document.getElementById('ota-catatan-box').textContent = remote.notes || 'Pembaruan sistem terbaru telah siap.';
        __hmrHandleOtaReveal(m);
      }
    } catch (e) {} finally { cekJalan = false; }
  };

  if ('serviceWorker' in navigator) {
    if (!boleh()) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.getRegistrations().then(function (regs) { regs.forEach(function (r) { r.unregister().catch(function () {}); }); }).catch(function () {});
        if (window.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k).catch(function () {}); }); }).catch(function () {});
      });
    } else {
      if (!window.__hmrSwMsgListenerBound) {
        window.__hmrSwMsgListenerBound = true;
        navigator.serviceWorker.addEventListener('message', function (ev) {
          try {
            var data = ev && ev.data;
            if (!data || data.type !== 'HMR_SW_UPDATED') return;
            var activeCache = String(data.cacheName || '').trim();
            if (activeCache) bersihkanSemuaCacheLama(activeCache);
            if (window.__hmrLastSwToast !== activeCache) {
              window.__hmrLastSwToast = activeCache;
              if (typeof showToast === 'function') showToast('✨ Versi terbaru aktif — cache lama dibersihkan.');
            }
          } catch (eMsg) {}
        });
      }
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js?v=34').catch(function () {});
      });
    }
  }
  window.addEventListener('load', function () { setTimeout(function () { window.cekUpdateAplikasi(false); }, 2500); });
  window.addEventListener('online', function () { setTimeout(function () { window.cekUpdateAplikasi(false); }, 1800); });
  setInterval(function () { if (!document.hidden && navigator.onLine) window.cekUpdateAplikasi(false); }, 300000);
  /* HMR_SIDEBAR_CEK_UPDATE_V1 */
  function pasangMenuCekUpdateSidebar() {
    try {
      if (document.getElementById('nav-cek-update-ota')) return;
      var navPeng = document.getElementById('nav-pengaturan');
      if (!navPeng || !navPeng.parentElement) return;
      var navKelola = document.getElementById('nav-kelolaakses');
      var anchorEl = (navKelola && navKelola.parentElement === navPeng.parentElement) ? navKelola : navPeng;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'nav-cek-update-ota';
      btn.className = 'nav-btn flex items-center gap-3 md:gap-4 px-4 md:px-5 py-2 md:py-2.5 text-slate-600 font-medium text-[13px] md:text-sm group cursor-pointer border-transparent';
      var isTamuOta = (typeof window.isSesiBacaSajaTamu === 'function')
        ? window.isSesiBacaSajaTamu()
        : !String(localStorage.getItem('sarimbit_akses_kode') || '').trim();
      btn.classList.toggle('hidden', isTamuOta);
      btn.style.setProperty('display', isTamuOta ? 'none' : 'flex', 'important');
      btn.innerHTML =
        '<div class="icon-box w-7 h-7 md:w-8 md:h-8 rounded-full bg-gradient-to-br from-emerald-100 to-teal-200 border-[1.5px] border-white shadow-sm flex items-center justify-center text-emerald-700 transition-all duration-300 group-hover:scale-110"><i class="fa-solid fa-cloud-arrow-down text-[10px] md:text-xs"></i></div>' +
        '<span class="tracking-wide">Cek Update</span>';
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        try {
          if (typeof window.closeSidebarMobile === 'function') window.closeSidebarMobile();
          var ov = document.getElementById('sidebar-overlay');
          var sb = document.getElementById('main-sidebar');
          if (ov && !ov.classList.contains('hidden')) ov.click();
          else if (sb && sb.classList.contains('translate-x-0') && typeof window.toggleSidebar === 'function') window.toggleSidebar();
        } catch (e) {}
        if (typeof window.cekUpdateAplikasi === 'function') window.cekUpdateAplikasi(true);
      });
      anchorEl.insertAdjacentElement('afterend', btn);
    } catch (e) {}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', pasangMenuCekUpdateSidebar);
  } else {
    pasangMenuCekUpdateSidebar();
  }
  setTimeout(pasangMenuCekUpdateSidebar, 600);

  var __lastOtaVisCek = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && navigator.onLine && (Date.now() - __lastOtaVisCek > 15000)) {
      __lastOtaVisCek = Date.now();
      setTimeout(function () { window.cekUpdateAplikasi(false); }, 1500);
    }
  });
})();
