(function () {
  var KEY_V = 'sarimbit_ota_version';
  var KEY_T = 'sarimbit_ota_dismissed';
  var infoAktif = null;
  var sedangCek = false;

  function bolehOTA() {
    return location.protocol === 'https:' && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost';
  }

  function urlVersi() {
    return new URL('./version.json?t=' + Date.now(), location.href).href;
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
      if (infoAktif && infoAktif.version) sessionStorage.setItem(KEY_T, infoAktif.version);
      m.classList.add('hidden');
    };
    document.getElementById('btn-ota-perbarui').onclick = terapkanUpdate;
    return m;
  }

  async function terapkanUpdate() {
    if (!navigator.onLine) {
      if (typeof showToast === 'function') showToast('⚠️ Koneksi terputus. Coba lagi saat ada sinyal.');
      return;
    }
    var btn = document.getElementById('btn-ota-perbarui');
    var btnN = document.getElementById('btn-ota-nanti');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Memperbarui...'; }
    if (btnN) btnN.disabled = true;

    try {
      var res = await fetch(urlVersi(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var remote = await res.json();

      // 1. Coba perbarui Service Worker tanpa membatalkan proses jika SW gagal/timeout
      if ('serviceWorker' in navigator) {
        try {
          var reg = (await navigator.serviceWorker.getRegistration('./')) || (await navigator.serviceWorker.register('./sw.js'));
          if (reg) {
            await reg.update().catch(function () {});
            if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        } catch (e) {}
      }

      // 2. Bersihkan cache HTML/JS lama agar reload pasti menarik versi terbaru (server sudah pasti aktif)
      if ('caches' in window) {
        try {
          var keys = await caches.keys();
          await Promise.all(keys.map(function (k) { return caches.delete(k); }));
        } catch (e) {}
      }

      var verBaru = (remote && remote.version) || (infoAktif && infoAktif.version);
      if (verBaru) localStorage.setItem(KEY_V, verBaru);
      sessionStorage.removeItem(KEY_T);
      location.reload();
    } catch (err) {
      console.error('OTA update error:', err);
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-rotate"></i> Coba Lagi'; }
      if (btnN) btnN.disabled = false;
      if (typeof showToast === 'function') showToast('⚠️ Gagal memuat pembaruan (' + (err.message || 'jaringan') + ').');
    }
  }

  window.cekUpdateAplikasi = async function (paksa) {
    if (!paksa && !bolehOTA()) return;
    if (!navigator.onLine || sedangCek) return;
    sedangCek = true;
    try {
      var res = await fetch(urlVersi(), { cache: 'no-store' });
      if (!res.ok) return;
      var remote = await res.json();
      if (!remote || !remote.version) return;
      var lokal = localStorage.getItem(KEY_V);
      if (!lokal) {
        localStorage.setItem(KEY_V, remote.version);
        if (!paksa) return;
      }
      if (paksa || (remote.version !== lokal && sessionStorage.getItem(KEY_T) !== remote.version)) {
        infoAktif = remote;
        var m = buatModal();
        var elV = document.getElementById('ota-versi-label');
        var elC = document.getElementById('ota-catatan-box');
        if (elV) elV.textContent = 'Versi ' + (remote.appVersion || '-') + ' (' + (remote.commit || 'baru') + ')';
        if (elC) elC.textContent = remote.notes || 'Pembaruan sistem terbaru telah siap.';
        m.classList.remove('hidden');
      }
    } catch (e) {} finally { sedangCek = false; }
  };

  if ('serviceWorker' in navigator && bolehOTA()) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
  }
  window.addEventListener('load', function () { setTimeout(function () { window.cekUpdateAplikasi(false); }, 2500); });
  window.addEventListener('online', function () { setTimeout(function () { window.cekUpdateAplikasi(false); }, 1800); });
  setInterval(function () { if (!document.hidden && navigator.onLine) window.cekUpdateAplikasi(false); }, 300000);
})();
