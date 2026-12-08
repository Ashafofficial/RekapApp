(function () {
  const KEY_VERSI_LOKAL = 'sarimbit_ota_version';
  const KEY_TUNDA_SESI = 'sarimbit_ota_dismissed';
  let infoUpdateAktif = null;
  let sedangCek = false;

  function bolehJalanOTA() {
    if (location.protocol !== 'https:') return false;
    if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') return false;
    return true;
  }

  function buatModalOTA() {
    let modal = document.getElementById('modal-ota-update-sarimbit');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'modal-ota-update-sarimbit';
    modal.className = 'hidden fixed inset-0 z-[999999] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center px-4';
    modal.innerHTML =
      '<div style="background:rgba(255,255,255,0.92);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);" class="w-full max-w-sm rounded-[2rem] border border-white shadow-[0_25px_60px_rgba(15,23,42,0.3)] p-6 text-center">' +
        '<div class="w-14 h-14 mx-auto mb-3.5 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-xl shadow-lg shadow-blue-500/30">' +
          '<i class="fa-solid fa-cloud-arrow-down"></i>' +
        '</div>' +
        '<h3 class="text-lg font-black text-slate-800 tracking-tight">Pembaruan Tersedia</h3>' +
        '<p id="ota-versi-label" class="text-[11px] font-bold text-indigo-600 mt-1"></p>' +
        '<div id="ota-catatan-box" class="mt-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] font-semibold text-slate-600 leading-relaxed max-h-28 overflow-y-auto text-left"></div>' +
        '<p class="text-[10px] font-bold text-slate-400 mt-3">Data lokal &amp; login Anda tetap aman, tidak perlu instal ulang.</p>' +
        '<div class="mt-5 flex flex-col gap-2">' +
          '<button type="button" id="btn-ota-perbarui" class="w-full h-11 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-blue-500/30 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer">' +
            '<i class="fa-solid fa-rotate"></i> Perbarui Sekarang' +
          '</button>' +
          '<button type="button" id="btn-ota-nanti" class="w-full h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs active:scale-95 transition-all cursor-pointer">' +
            'Nanti Saja' +
          '</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);

    document.getElementById('btn-ota-nanti').addEventListener('click', function () {
      if (infoUpdateAktif && infoUpdateAktif.version) {
        sessionStorage.setItem(KEY_TUNDA_SESI, infoUpdateAktif.version);
      }
      modal.classList.add('hidden');
    });

    document.getElementById('btn-ota-perbarui').addEventListener('click', function () {
      terapkanPembaruanSekarang();
    });

    return modal;
  }

  function tampilkanPopupOTA(remoteInfo) {
    infoUpdateAktif = remoteInfo;
    const modal = buatModalOTA();
    const elVersi = document.getElementById('ota-versi-label');
    const elCatatan = document.getElementById('ota-catatan-box');
    if (elVersi) {
      elVersi.textContent = 'Versi ' + (remoteInfo.appVersion || '-') + ' (' + (remoteInfo.commit || 'baru') + ')';
    }
    if (elCatatan) {
      elCatatan.textContent = remoteInfo.notes || 'Pembaruan sistem terbaru telah siap digunakan.';
    }
    modal.classList.remove('hidden');
  }

  async function terapkanPembaruanSekarang() {
    if (!navigator.onLine) {
      if (typeof showToast === 'function') showToast('⚠️ Koneksi terputus. Coba lagi saat ada sinyal.');
      return;
    }

    const btn = document.getElementById('btn-ota-perbarui');
    const btnNanti = document.getElementById('btn-ota-nanti');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Memperbarui &amp; Menyimpan Offline...';
    }
    if (btnNanti) btnNanti.disabled = true;

    try {
      // Pastikan server benar-benar terjangkau sebelum menyentuh cache offline
      const ping = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!ping.ok) throw new Error('Server tidak merespons');

      if ('serviceWorker' in navigator) {
        const reg = (await navigator.serviceWorker.getRegistration('./')) || (await navigator.serviceWorker.register('./sw.js'));
        if (reg) {
          await reg.update();
          const targetWorker = reg.waiting || reg.installing;
          if (targetWorker) {
            await new Promise((resolve) => {
              let selesai = false;
              const done = () => { if (!selesai) { selesai = true; resolve(); } };
              setTimeout(done, 25000);
              navigator.serviceWorker.addEventListener('controllerchange', done, { once: true });

              const triggerSkip = (w) => {
                try { w.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { done(); }
              };

              if (reg.waiting) {
                triggerSkip(reg.waiting);
              } else if (reg.installing) {
                reg.installing.addEventListener('statechange', function () {
                  if (this.state === 'installed' && reg.waiting) triggerSkip(reg.waiting);
                  else if (this.state === 'activated' || this.state === 'redundant') done();
                });
              } else {
                done();
              }
            });
          } else if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
        }
      }

      if (infoUpdateAktif && infoUpdateAktif.version) {
        localStorage.setItem(KEY_VERSI_LOKAL, infoUpdateAktif.version);
      }
      sessionStorage.removeItem(KEY_TUNDA_SESI);
      try { await fetch('./index.html', { cache: 'reload' }); } catch (e) {}
      location.reload();
    } catch (err) {
      console.error('Gagal memperbarui aplikasi:', err);
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-rotate"></i> Coba Lagi';
      }
      if (btnNanti) btnNanti.disabled = false;
      if (typeof showToast === 'function') showToast('⚠️ Gagal mengunduh pembaruan. Pastikan sinyal stabil.');
    }
  }

  window.cekUpdateAplikasi = async function (paksaTampil) {
    if (!paksaTampil && !bolehJalanOTA()) return;
    if (!navigator.onLine || sedangCek) return;
    sedangCek = true;

    try {
      const res = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const remote = await res.json();
      if (!remote || !remote.version) return;

      const versiLokal = localStorage.getItem(KEY_VERSI_LOKAL);
      if (!versiLokal) {
        // Instalasi / buka perdana: catat versi aktif agar tidak langsung mengganggu
        localStorage.setItem(KEY_VERSI_LOKAL, remote.version);
        if (!paksaTampil) return;
      }

      const ditunda = sessionStorage.getItem(KEY_TUNDA_SESI);
      if (paksaTampil || (remote.version !== versiLokal && ditunda !== remote.version)) {
        // Picu SW diam-diam untuk mulai mengunduh aset baru di latar belakang
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.getRegistration('./').then((r) => { if (r) r.update().catch(() => {}); }).catch(() => {});
        }
        tampilkanPopupOTA(remote);
      }
    } catch (e) {
      // Offline / gagal jaringan: diam saja agar mode offline tetap mulus
    } finally {
      sedangCek = false;
    }
  };

  // Registrasi Service Worker di seluruh halaman HTTPS (termasuk Tauri Windows & Android)
  if ('serviceWorker' in navigator && bolehJalanOTA()) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW register:', e));
    });
  }

  window.addEventListener('load', () => {
    setTimeout(() => window.cekUpdateAplikasi(false), 2500);
  });
  window.addEventListener('online', () => {
    setTimeout(() => window.cekUpdateAplikasi(false), 1800);
  });
  setInterval(() => {
    if (!document.hidden && navigator.onLine) window.cekUpdateAplikasi(false);
  }, 5 * 60 * 1000);
})();
