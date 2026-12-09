(function () {
  var KV = 'sarimbit_ota_version', KC = 'sarimbit_ota_channel', KA = 'sarimbit_ota_beta_allowed', KT = 'sarimbit_ota_dismissed';
  var SUPA_URL = 'https://dhrnbqitaxykmufucucv.supabase.co';
  var SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRocm5icWl0YXh5a211ZnVjdWN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxMDI0NzcsImV4cCI6MjA5MzY3ODQ3N30.d88hqsXgANLqvtgr3boAEEYTr5u-Pl0jYb452NCWr5U';
  var ROOT_PATH = '/RekapApp/', BETA_PATH = '/RekapApp/beta/';
  var targetInfo = null, targetCh = 'stable', cekJalan = false;

  var isBetaPage = function () { return location.pathname.indexOf('/beta/') !== -1; };
  var boleh = function () { return location.protocol === 'https:' && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost'; };

  if (location.search.indexOf('ota=') !== -1 && history.replaceState) {
    try { var cu = new URL(location.href); cu.searchParams.delete('ota'); history.replaceState(null, '', cu.pathname + cu.search + cu.hash); } catch (e) {}
  }

  // Jika perangkat sudah di jalur Pengujian/Update Baru, langsung arahkan saat boot (termasuk saat OFFLINE)
  if (boleh() && !isBetaPage() && localStorage.getItem(KC) === 'beta' && localStorage.getItem(KA) === '1') {
    var fname = /\.html?$/i.test(location.pathname) ? location.pathname.split('/').pop() : '';
    location.replace(location.origin + BETA_PATH + fname + location.search + location.hash);
    return;
  }

  function xhrJson(url, headers) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('GET', url, true);
      x.timeout = 10000;
      if (headers) Object.keys(headers).forEach(function (k) { x.setRequestHeader(k, headers[k]); });
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) {
          try { resolve(JSON.parse(x.responseText)); } catch (e) { reject(new Error('JSON tidak valid')); }
        } else reject(new Error('HTTP ' + x.status));
      };
      x.onerror = function () { reject(new Error('Jaringan terputus')); };
      x.ontimeout = function () { reject(new Error('Timeout')); };
      x.send();
    });
  }

  function getProfilLokal() {
    var kode = String(localStorage.getItem('sarimbit_akses_kode') || '').trim().toUpperCase();
    var prof = null;
    try { prof = JSON.parse(localStorage.getItem('sarimbit_akses_cache') || 'null'); } catch (e) {}
    if (!kode && prof && prof.kode_akses) kode = String(prof.kode_akses).trim().toUpperCase();
    var isOwner = /^hmr01rahman$/i.test(kode) || (prof && String(prof.role || '').trim().toLowerCase() === 'owner');
    return { kode: kode, prof: prof, isOwner: !!isOwner };
  }

  async function cekIzinBeta() {
    var p = getProfilLokal();
    if (p.isOwner) { localStorage.setItem(KA, '1'); return { allowed: true, isOwner: true }; }
    if (!p.kode) { localStorage.setItem(KA, '0'); return { allowed: false, isOwner: false }; }
    try {
      var tok = localStorage.getItem('sarimbit_vip_token') || 'TIDAK-ADA-SERTIFIKAT';
      var rows = await xhrJson(SUPA_URL + '/rest/v1/akses_perangkat?kode_akses=eq.' + encodeURIComponent(p.kode) + '&select=kode_akses,role,aktif,izin_aksi', {
        apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'x-sacha-token': tok
      });
      var r = Array.isArray(rows) ? rows[0] : null;
      if (!r || r.aktif === false) { localStorage.setItem(KA, '0'); return { allowed: false, isOwner: false }; }
      if (String(r.role || '').trim().toLowerCase() === 'owner') { localStorage.setItem(KA, '1'); return { allowed: true, isOwner: true }; }
      var ia = r.izin_aksi;
      var ok = Array.isArray(ia) ? ia.indexOf('ota_beta') !== -1 : !!(ia && typeof ia === 'object' && ia.ota_beta === true);
      localStorage.setItem(KA, ok ? '1' : '0');
      return { allowed: ok, isOwner: false };
    } catch (e) {
      return { allowed: localStorage.getItem(KA) === '1', isOwner: false };
    }
  }

  function buatModal() {
    var m = document.getElementById('modal-ota-update-sarimbit');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'modal-ota-update-sarimbit';
    m.className = 'hidden fixed inset-0 z-[999999] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center px-4';
    m.innerHTML =
      '<div style="background:rgba(255,255,255,0.94);backdrop-filter:blur(24px);" class="w-full max-w-sm rounded-[2rem] border border-white shadow-2xl p-6 text-center">' +
        '<div class="w-14 h-14 mx-auto mb-3.5 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-xl shadow-lg"><i class="fa-solid fa-cloud-arrow-down"></i></div>' +
        '<span id="ota-badge-jalur" class="inline-block px-2.5 py-0.5 mb-2 rounded-full text-[9px] font-black uppercase tracking-widest bg-indigo-100 text-indigo-700">Pembaruan</span>' +
        '<h3 id="ota-judul-modal" class="text-lg font-black text-slate-800">Pembaruan Tersedia</h3>' +
        '<p id="ota-versi-label" class="text-[11px] font-bold text-indigo-600 mt-1"></p>' +
        '<div id="ota-catatan-box" class="mt-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] font-semibold text-slate-600 max-h-28 overflow-y-auto text-left"></div>' +
        '<p class="text-[10px] font-bold text-slate-400 mt-3">Data lokal &amp; login Anda tetap aman.</p>' +
        '<div class="mt-5 flex flex-col gap-2">' +
          '<button type="button" id="btn-ota-perbarui" class="w-full h-11 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2 cursor-pointer"><i class="fa-solid fa-rotate"></i> Perbarui Sekarang</button>' +
          '<button type="button" id="btn-ota-nanti" class="w-full h-10 rounded-full bg-slate-100 text-slate-600 font-bold text-xs cursor-pointer">Nanti Saja</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    document.getElementById('btn-ota-nanti').onclick = function () {
      if (targetInfo && targetInfo.version) sessionStorage.setItem(KT, targetInfo.version);
      m.classList.add('hidden');
    };
    document.getElementById('btn-ota-perbarui').onclick = terapkan;
    return m;
  }

  async function terapkan() {
    if (!navigator.onLine) { if (typeof showToast === 'function') showToast('⚠️ Koneksi terputus.'); return; }
    var b = document.getElementById('btn-ota-perbarui'), bn = document.getElementById('btn-ota-nanti');
    if (b) { b.disabled = true; b.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Memperbarui...'; }
    if (bn) bn.disabled = true;
    try {
      var basePath = targetCh === 'beta' ? BETA_PATH : ROOT_PATH;
      var r = await xhrJson(location.origin + basePath + 'version.json?t=' + Date.now());
      if ('caches' in window) {
        try {
          var pref = 'sarimbit-' + targetCh + '-v-';
          var ks = await caches.keys();
          await Promise.all(ks.map(function (k) { return (k.startsWith(pref) || k.startsWith('sarimbit-pro-v-')) ? caches.delete(k) : null; }));
        } catch (e) {}
      }
      localStorage.setItem(KC, targetCh);
      if (r && r.version) localStorage.setItem(KV, r.version);
      sessionStorage.removeItem(KT);
      var fname = /\.html?$/i.test(location.pathname) ? location.pathname.split('/').pop() : '';
      location.replace(location.origin + basePath + fname + '?ota=' + Date.now());
    } catch (err) {
      if (b) { b.disabled = false; b.innerHTML = '<i class="fa-solid fa-rotate"></i> Coba Lagi'; }
      if (bn) bn.disabled = false;
      if (typeof showToast === 'function') showToast('⚠️ Gagal memuat pembaruan (' + (err.message || 'jaringan') + ').');
    }
  }

  window.cekUpdateAplikasi = async function (paksa) {
    if (!paksa && !boleh()) return;
    if (!navigator.onLine || cekJalan) return;
    cekJalan = true;
    try {
      var izin = await cekIzinBeta();
      if (isBetaPage() && !izin.allowed) {
        localStorage.setItem(KC, 'stable');
        var fn = /\.html?$/i.test(location.pathname) ? location.pathname.split('/').pop() : '';
        location.replace(location.origin + ROOT_PATH + fn + '?ota=' + Date.now());
        return;
      }
      var lokal = localStorage.getItem(KV) || '';
      var remote = null, ch = 'stable';
      if (izin.allowed) {
        var bInfo = await xhrJson(location.origin + BETA_PATH + 'version.json?t=' + Date.now()).catch(function () { return null; });
        var sInfo = await xhrJson(location.origin + ROOT_PATH + 'version.json?t=' + Date.now()).catch(function () { return null; });
        if (bInfo && bInfo.version) {
          var bedaDariStabil = !sInfo || bInfo.commit !== sInfo.commit;
          if (isBetaPage() || bedaDariStabil || paksa) { remote = bInfo; ch = 'beta'; }
          else if (sInfo && sInfo.version) { remote = sInfo; ch = 'stable'; }
        }
      } else {
        remote = await xhrJson(location.origin + ROOT_PATH + 'version.json?t=' + Date.now());
        ch = 'stable';
      }
      if (!remote || !remote.version) return;
      if (!lokal && ((ch === 'beta') === isBetaPage())) {
        localStorage.setItem(KV, remote.version);
        if (!paksa) return;
      }
      var perluUpdate = (remote.version !== lokal) || ((ch === 'beta') !== isBetaPage());
      if (paksa || (perluUpdate && sessionStorage.getItem(KT) !== remote.version)) {
        targetInfo = remote; targetCh = ch;
        var m = buatModal();
        document.getElementById('ota-badge-jalur').textContent = (ch === 'beta' && izin.isOwner) ? 'Uji Coba Khusus Owner' : 'Pembaruan Resmi';
        document.getElementById('ota-judul-modal').textContent = (ch === 'beta' && izin.isOwner) ? 'Pembaruan Pengujian Siap' : 'Pembaruan Tersedia';
        document.getElementById('ota-versi-label').textContent = 'Versi ' + (remote.appVersion || '-') + ' (' + (remote.commit || 'baru') + ')';
        document.getElementById('ota-catatan-box').textContent = remote.notes || 'Pembaruan sistem terbaru telah siap.';
        m.classList.remove('hidden');
      }
    } catch (e) {} finally { cekJalan = false; }
  };

  if ('serviceWorker' in navigator && boleh()) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
  }
  window.addEventListener('load', function () { setTimeout(function () { window.cekUpdateAplikasi(false); }, 2500); });
  window.addEventListener('online', function () { setTimeout(function () { window.cekUpdateAplikasi(false); }, 1800); });
  setInterval(function () { if (!document.hidden && navigator.onLine) window.cekUpdateAplikasi(false); }, 300000);
})();
