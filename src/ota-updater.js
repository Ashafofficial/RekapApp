(function () {
  var KV = 'sarimbit_ota_version', KT = 'sarimbit_ota_dismissed';
  var BASE = 'https://ashafofficial.github.io/RekapApp/';
  var info = null, cek = false;

  if (location.search.indexOf('ota=') !== -1 && history.replaceState) {
    try {
      var cu = new URL(location.href);
      cu.searchParams.delete('ota');
      history.replaceState(null, '', cu.pathname + cu.search + cu.hash);
    } catch (e) {}
  }

  function boleh() {
    return location.protocol === 'https:' && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost';
  }

  function ambilVersi() {
    var base = location.href.split('?')[0].split('#')[0];
    if (!base.endsWith('/') && !/\.html?$/i.test(base)) base += '/';
    var url = BASE + 'version.json?t=' + Date.now();
    try { url = new URL('version.json?t=' + Date.now(), base).href; } catch (e) {}
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('GET', url, true);
      x.timeout = 10000;
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) {
          try { resolve(JSON.parse(x.responseText)); }
          catch (e) { reject(new Error('JSON tidak valid')); }
        } else { reject(new Error('HTTP ' + x.status)); }
      };
      x.onerror = function () { reject(new Error('Jaringan terputus')); };
      x.ontimeout = function () { reject(new Error('Timeout')); };
      x.send();
    });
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
        '<h3 class="text-lg font-black text-slate-800">Pembaruan Tersedia</h3>' +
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
      if (info && info.version) sessionStorage.setItem(KT, info.version);
      m.classList.add('hidden');
    };
    document.getElementById('btn-ota-perbarui').onclick = terapkan;
    return m;
  }

  async function terapkan() {
    if (!navigator.onLine) {
      if (typeof showToast === 'function') showToast('⚠️ Koneksi terputus. Coba lagi saat ada sinyal.');
      return;
    }
    var b = document.getElementById('btn-ota-perbarui');
    var bn = document.getElementById('btn-ota-nanti');
    if (b) { b.disabled = true; b.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Memperbarui...'; }
    if (bn) bn.disabled = true;
    try {
      var r = await ambilVersi();
      if ('serviceWorker' in navigator) {
        try {
          var regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map(function (rg) { return rg.unregister(); }));
        } catch (e) {}
      }
      if ('caches' in window) {
        try {
          var ks = await caches.keys();
          await Promise.all(ks.map(function (k) { return caches.delete(k); }));
        } catch (e) {}
      }
      var v = (r && r.version) || (info && info.version);
      if (v) localStorage.setItem(KV, v);
      sessionStorage.removeItem(KT);
      var u = new URL(location.href);
      u.searchParams.set('ota', String(Date.now()));
      location.replace(u.href);
    } catch (err) {
      if (b) { b.disabled = false; b.innerHTML = '<i class="fa-solid fa-rotate"></i> Coba Lagi'; }
      if (bn) bn.disabled = false;
      if (typeof showToast === 'function') showToast('⚠️ Gagal memuat pembaruan (' + (err.message || 'jaringan') + ').');
    }
  }

  window.cekUpdateAplikasi = async function (paksa) {
    if (!paksa && !boleh()) return;
    if (!navigator.onLine || cek) return;
    cek = true;
    try {
      var r = await ambilVersi();
      if (!r || !r.version) return;
      var lokal = localStorage.getItem(KV);
      if (!lokal) {
        localStorage.setItem(KV, r.version);
        if (!paksa) return;
      }
      if (paksa || (r.version !== lokal && sessionStorage.getItem(KT) !== r.version)) {
        info = r;
        var m = buatModal();
        var elV = document.getElementById('ota-versi-label');
        var elC = document.getElementById('ota-catatan-box');
        if (elV) elV.textContent = 'Versi ' + (r.appVersion || '-') + ' (' + (r.commit || 'baru') + ')';
        if (elC) elC.textContent = r.notes || 'Pembaruan sistem terbaru telah siap.';
        m.classList.remove('hidden');
      }
    } catch (e) {} finally { cek = false; }
  };

  if ('serviceWorker' in navigator && boleh()) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
  }
  window.addEventListener('load', function () { setTimeout(function () { window.cekUpdateAplikasi(false); }, 2500); });
  window.addEventListener('online', function () { setTimeout(function () { window.cekUpdateAplikasi(false); }, 1800); });
  setInterval(function () { if (!document.hidden && navigator.onLine) window.cekUpdateAplikasi(false); }, 300000);
})();
