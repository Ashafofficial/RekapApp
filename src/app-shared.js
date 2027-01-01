/* HMR_APP_SHARED_V1 - Mesin Inti Bersama Halaman Terpisah */
window.appSettings = (function () {
  try {
    return JSON.parse(localStorage.getItem('sarimbitSettings')) || { nama: 'Habibacollections', kontak: '08111341234', catatan: 'Mohon videokan unboxing paket.', allowArchive: false };
  } catch (e) {
    return { nama: 'Habibacollections', kontak: '08111341234', catatan: 'Mohon videokan unboxing paket.', allowArchive: false };
  }
})();
var appSettings = window.appSettings;

if (typeof window.normFilterTeks !== 'function') {
  window.normFilterTeks = function (v) {
    return String(v ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  };
}
if (typeof window.cocokFilterTeks !== 'function') {
  window.cocokFilterTeks = function (a, b) {
    if (!b) return true;
    return window.normFilterTeks(a) === window.normFilterTeks(b);
  };
}
if (typeof window.escapeHTML !== 'function') {
  window.escapeHTML = function (str) {
    return String(str ?? '').replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
    });
  };
}
if (typeof window.getTanggalLokalISO !== 'function') {
  window.getTanggalLokalISO = function (dateInput) {
    const d = dateInput instanceof Date ? dateInput : (dateInput ? new Date(dateInput) : new Date());
    if (isNaN(d.getTime())) {
      const now = new Date();
      return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    }
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
}
if (typeof window.hmrBolehAutoReload !== 'function') {
  window.hmrBolehAutoReload = function (alasan, windowMs) {
    try {
      if (window.self !== window.top) return false;
      const now = Date.now();
      const batas = Number(windowMs) > 0 ? Number(windowMs) : 15000;
      const lastTs = Number(sessionStorage.getItem('hmr_auto_reload_guard_v1') || '0');
      if (lastTs > 0 && (now - lastTs) < batas) {
        console.warn('[AntiReloadLoop] Reload ditahan (' + String(alasan || 'auto') + ', <' + Math.round(batas / 1000) + ' dtk).');
        return false;
      }
      sessionStorage.setItem('hmr_auto_reload_guard_v1', String(now));
      return true;
    } catch (e) {
      return false;
    }
  };
}
if (typeof window.hmrSafeAutoReload !== 'function') {
  window.hmrSafeAutoReload = function (alasan, targetUrl) {
    if (!window.hmrBolehAutoReload(alasan, 15000)) return false;
    if (targetUrl) window.location.replace(targetUrl);
    else window.location.reload();
    return true;
  };
}
if (typeof window.formatRp !== 'function') {
  window.formatRp = function (n) {
    return 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');
  };
}
if (typeof window.showToast !== 'function') {
  window.showToast = function (msg) {
    const t = document.getElementById('toast');
    const txt = document.getElementById('toast-msg');
    const ico = document.getElementById('toast-icon');
    if (!t || !txt) return;
    const s = String(msg || '');
    txt.innerText = s;
    if (ico) ico.innerText = s.includes('❌') || s.includes('⛔') ? '⚠️' : (s.includes('⏳') ? '⏳' : '✨');
    t.classList.remove('-translate-y-32', 'opacity-0', 'scale-90');
    clearTimeout(window.__hmrToastTimer);
    window.__hmrToastTimer = setTimeout(function () {
      t.classList.add('-translate-y-32', 'opacity-0', 'scale-90');
    }, 3200);
  };
}
if (typeof window.toggleSidebar !== 'function') {
  window.toggleSidebar = function () {
    const sb = document.getElementById('main-sidebar');
    const ov = document.getElementById('sidebar-overlay');
    if (!sb) return;
    const closed = sb.classList.contains('-translate-x-full');
    if (closed) {
      sb.classList.remove('-translate-x-full');
      if (ov) ov.classList.remove('hidden');
    } else {
      sb.classList.add('-translate-x-full');
      if (ov) ov.classList.add('hidden');
    }
  };
}
if (typeof window.pindahHalaman !== 'function') {
  window.pindahHalaman = function (url) {
    if (!url) return;
    try {
      if (window.self !== window.top && window.parent && typeof window.parent.bukaSubpageHmr === 'function') {
        window.parent.bukaSubpageHmr(url);
        return;
      }
      if (window.self === window.top && window.__hmrSpaHost && typeof window.bukaSubpageHmr === 'function') {
        window.bukaSubpageHmr(url);
        return;
      }
    } catch (e) {}
    window.location.href = url;
  };
}
if (typeof window.periksaSinyal !== 'function') {
  let __hmrCekSinyalBusy = false;
  let __hmrPendingPaksa = false;
  let __hmrLastSinyalAt = 0;

  function __hmrTerapkanVisualSinyal(isOnline) {
    const prev = window.__hmrRealOnline;
    window.__hmrRealOnline = isOnline;
    try { if (window.top && window.top !== window) window.top.__hmrRealOnline = isOnline; } catch (e) {}

    const banner = document.getElementById('connection-banner');
    const dot = document.getElementById('connection-dot');
    const txt = document.getElementById('connection-text');
    if (banner && dot && txt) {
      if (isOnline) {
        banner.style.setProperty('background-color', 'rgba(239, 246, 255, 0.92)', 'important');
        banner.style.setProperty('border-color', '#bfdbfe', 'important');
        banner.style.setProperty('color', '#1d4ed8', 'important');
        dot.style.setProperty('background-color', '#3b82f6', 'important');
        dot.style.setProperty('box-shadow', '0 0 6px rgba(59,130,246,0.8)', 'important');
        txt.innerText = 'ONLINE';
      } else {
        banner.style.setProperty('background-color', 'rgba(255, 241, 242, 0.95)', 'important');
        banner.style.setProperty('border-color', '#fecdd3', 'important');
        banner.style.setProperty('color', '#be123c', 'important');
        dot.style.setProperty('background-color', '#e11d48', 'important');
        dot.style.setProperty('box-shadow', '0 0 6px rgba(225,29,72,0.8)', 'important');
        txt.innerText = 'OFFLINE';
      }
    }

    if (prev !== isOnline) {
      try { window.dispatchEvent(new CustomEvent('hmr-connection-changed', { detail: { online: isOnline } })); } catch (e) {}
      try {
        if (window.self === window.top) {
          document.querySelectorAll('iframe.hmr-shell-iframe').forEach(function (fr) {
            try {
              if (fr && fr.contentWindow) {
                fr.contentWindow.__hmrRealOnline = isOnline;
                fr.contentWindow.dispatchEvent(new CustomEvent('hmr-connection-changed', { detail: { online: isOnline } }));
              }
            } catch (eFr) {}
          });
        }
      } catch (eAll) {}
      if (prev === false && isOnline === true && typeof window.syncAntreanOfflineUniversal === 'function') {
        setTimeout(function () { window.syncAntreanOfflineUniversal(false); }, 600);
      }
    }
  }

  window.periksaSinyal = async function (paksa) {
    if (!navigator.onLine) {
      __hmrTerapkanVisualSinyal(false);
      return false;
    }
    try {
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (conn && conn.type === 'none') {
        __hmrTerapkanVisualSinyal(false);
        return false;
      }
    } catch (e) {}
    const now = Date.now();
    if (__hmrCekSinyalBusy) {
      if (paksa) __hmrPendingPaksa = true;
      return window.__hmrRealOnline !== false;
    }
    if (!paksa && (now - __hmrLastSinyalAt) < 1200) {
      return window.__hmrRealOnline !== false;
    }
    __hmrCekSinyalBusy = true;
    __hmrLastSinyalAt = now;
    try {
      let isOnline = !!navigator.onLine;
      if (isOnline && typeof cekInternetAktif === 'function') {
        isOnline = await cekInternetAktif();
      }
      __hmrTerapkanVisualSinyal(isOnline);
      return isOnline;
    } catch (e) {
      __hmrTerapkanVisualSinyal(false);
      return false;
    } finally {
      __hmrCekSinyalBusy = false;
      if (__hmrPendingPaksa) {
        __hmrPendingPaksa = false;
        setTimeout(function () { if (typeof window.periksaSinyal === 'function') window.periksaSinyal(true); }, 150);
      }
    }
  };
}

document.addEventListener('DOMContentLoaded', function () {
  try {
    const st = JSON.parse(localStorage.getItem('sarimbitSettings') || '{}');
    if (st && st.darkMode) document.body.classList.add('theme-dark');
    const titleEl = document.getElementById('app-title-side');
    if (titleEl && st && st.nama) titleEl.innerText = st.nama;
  } catch (e) {}
  if (typeof window.periksaSinyal === 'function') window.periksaSinyal(true);
});
window.addEventListener('online', function () { if (typeof window.periksaSinyal === 'function') window.periksaSinyal(true); });
window.addEventListener('offline', function () { if (typeof window.periksaSinyal === 'function') window.periksaSinyal(true); });
if (window.self === window.top && !window.__hmrSignalHeartbeatInstalled) {
  window.__hmrSignalHeartbeatInstalled = true;
  try {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && typeof conn.addEventListener === 'function') {
      conn.addEventListener('change', function () {
        if (typeof window.periksaSinyal === 'function') window.periksaSinyal(true);
      });
    }
  } catch (e) {}
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && typeof window.periksaSinyal === 'function') window.periksaSinyal(true);
  });
  window.addEventListener('focus', function () {
    if (typeof window.periksaSinyal === 'function') window.periksaSinyal(true);
  });
  setInterval(function () {
    if (document.hidden) return;
    try {
      if (window.self !== window.top && window.frameElement && (window.frameElement.style.display === 'none' || window.frameElement.style.visibility === 'hidden')) return;
    } catch (e) {}
    if (typeof window.periksaSinyal === 'function') window.periksaSinyal(false);
  }, 30000);
}

// === DOWNLOAD UNIVERSAL (TAURI & ANDROID) ===

    // 1. FUNGSI KHUSUS UNTUK MEMBUKA FILE DI LAPTOP (WINDOWS/MAC) VIA TAURI
    window.bukaFileDiLaptop = async function(pathFisik) {
        if (window.__TAURI__ && pathFisik) {
            try {
                const tauriCore = window.__TAURI__.core;
                if (window.__TAURI__.opener && typeof window.__TAURI__.opener.openPath === 'function') {
                    await window.__TAURI__.opener.openPath(pathFisik);
                } else {
                    await tauriCore.invoke('plugin:opener|open_path', { path: pathFisik });
                }
            } catch (e) {
                try {
                    await window.__TAURI__.core.invoke('plugin:opener|open_url', { url: pathFisik });
                } catch (e2) {
                    console.log("Gagal buka otomatis:", e, e2);
                }
            }
        }
    };

    // 2. FUNGSI NOTIFIKASI CUSTOM (KHUSUS UNTUK LAPTOP/TAURI)
    window.tampilkanNotifLaptop = function(judul, pesan, pathFisik) {
        if (!("Notification" in window) || !window.__TAURI__) return;

        if (Notification.permission === "granted") {
            const notif = new Notification(judul, { body: pesan, icon: 'logo-toko.png' });
            
            // REAKSI SAAT NOTIFIKASI DI LAPTOP DIKLIK -> BUKA FILE!
            notif.onclick = function() {
                window.focus(); 
                this.close();
                window.bukaFileDiLaptop(pathFisik); 
            };
            setTimeout(() => notif.close(), 8000);
            
        } else if (Notification.permission !== "denied") {
            Notification.requestPermission();
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        // Minta izin notifikasi di awal khusus untuk pengguna Laptop
        if ("Notification" in window && window.__TAURI__ && Notification.permission === "default") {
            Notification.requestPermission();
        }

        // FUNGSI INTI MENYIMPAN KE HARDISK MAC/WINDOWS VIA TAURI
        window.simpanKeTauriData = async function(blob, filename) {
            if (!window.__TAURI__ || !window.__TAURI__.core) return false;
            
            try {
                const tauriCore = window.__TAURI__.core;
                const uint8Array = (blob instanceof Uint8Array)
                    ? blob
                    : (blob instanceof ArrayBuffer)
                        ? new Uint8Array(blob)
                        : new Uint8Array(await blob.arrayBuffer());
                
                const extMatch = filename.match(/\.([^.]+)$/);
                const ext = extMatch ? extMatch[1].toLowerCase() : '';
                
                const dialogOptions = { defaultPath: filename };
                if (ext) dialogOptions.filters = [{ name: ext.toUpperCase(), extensions: [ext] }];

                // Memunculkan kotak Save As bawaan sistem Windows
                const savePath = await tauriCore.invoke('plugin:dialog|save', { 
                    options: dialogOptions 
                });

                if (savePath) {
                    try {
                        const fs = window.__TAURI__.fs || window.__TAURI__.plugin_fs;
                        if (fs && typeof fs.writeFile === 'function') {
                            await fs.writeFile(savePath, uint8Array);
                        } else {
                            await tauriCore.invoke('plugin:fs|write_file', uint8Array, {
                                headers: { path: encodeURIComponent(savePath), options: JSON.stringify({}) }
                            });
                        }
                    } catch(err) {
                        await tauriCore.invoke('plugin:fs|write_file', { path: savePath, contents: Array.from(uint8Array) });
                    }
                    
                    if (typeof showToast === 'function') showToast("✅ File " + ext.toUpperCase() + " berhasil disimpan!");
                    
                    // PANGGIL NOTIFIKASI LAPTOP YANG BISA DIKLIK BUKA FILE
                    window.tampilkanNotifLaptop(
                        "Unduhan Selesai", 
                        `File ${filename} telah disimpan. Klik notif ini untuk membuka file.`,
                        savePath
                    );
                    
                    return true;
                }
            } catch (e) {
                alert("❌ Gagal menyimpan file.");
            }
            return false;
        };

        // PEMBAJAK 1: FileSaver.js (Word Document)
        if (window.saveAs) {
            const originalSaveAs = window.saveAs;
            window.saveAs = async function(blob, filename) {
                if (window.__TAURI__) {
                    try {
                        const sukses = await window.simpanKeTauriData(blob, filename);
                        if (sukses) return;
                    } catch(e) {}
                }
                
                // DI HP ANDROID: Kita serahkan 100% ke Download Manager Asli Bawaan Android!
                // Supaya notifikasi sistem muncul dengan tombol [BUKA FILE] yang bekerja secara Offline!
                originalSaveAs(blob, filename);
                if(typeof showToast === 'function') showToast("⏳ Mengunduh... Cek notifikasi bawaan HP Anda untuk membuka file.");
            };
        }
        
        // PEMBAJAK 2: jsPDF (Semua PDF)
        if (window.jspdf && window.jspdf.jsPDF) {
            const originalPdfSave = window.jspdf.jsPDF.prototype.save;
            window.jspdf.jsPDF.prototype.save = async function(filename) { 
                const blob = this.output('blob'); 
                
                if (window.__TAURI__) {
                    window.simpanKeTauriData(blob, filename);
                    return this;
                }
                
                // DI HP ANDROID: Diserahkan ke sistem Download Manager HP agar Offline
                const result = originalPdfSave.call(this, filename);
                if(typeof showToast === 'function') showToast("⏳ Memproses PDF... Cek notifikasi bawaan HP Anda untuk membuka file.");
                return result;
            };
        }
        
        // PEMBAJAK 3: SheetJS / XLSX (Semua Excel)
        if (window.XLSX) {
            const originalXlsxWrite = window.XLSX.writeFile;
            window.XLSX.writeFile = async function(wb, filename) { 
                const arrayBuffer = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
                const blob = new Blob([arrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                
                if (window.__TAURI__) {
                    window.simpanKeTauriData(blob, filename);
                    return;
                }
                
                // DI HP ANDROID: Diserahkan ke sistem Download Manager HP agar Offline
                originalXlsxWrite(wb, filename);
                if(typeof showToast === 'function') showToast("⏳ Menyiapkan Excel... Cek notifikasi bawaan HP Anda untuk membuka file.");
            };
        }
    });


// === HELPER TANGGAL & STYLING EXCEL ===
function keKunciTanggalLokal(tglRaw, idCust = "") {
      if (tglRaw) {
          const s = String(tglRaw).trim();
          if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
          const d = new Date(s);
          if (!isNaN(d.getTime())) {
              return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          }
      }
      if (idCust) {
          const matchTs = String(idCust).match(/\d{13}/);
          if (matchTs) {
              const d = new Date(parseInt(matchTs[0], 10));
              if (!isNaN(d.getTime())) {
                  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
              }
          }
      }
      return null;
  }

  
function bikinStylingExcel(ws) {
      for (let i in ws) {
          if (i[0] === '!') continue;
          ws[i].s = { alignment: { horizontal: "center", vertical: "center", wrapText: true }, font: { name: "Arial", sz: 10 } };
          if (i.replace(/[A-Z]/g, '') === "1") {
              ws[i].s.font.bold = true;
              ws[i].s.fill = { fgColor: { rgb: "E2E8F0" } };
          }
      }
  }

 

// === CUSTOM DROPDOWN GLASSMORPHISM ===

    // =========================================================================
    // MESIN UNIVERSAL CUSTOM DROPDOWN (SEMUA MENU + INPUT ORDER) - HIJAU TUA
    // =========================================================================
    const SEMUA_TIPE_FILTER_CUSTOM = [
        'toko', 'sarimbit', 'tagihan',
        'berat-master', 'sarimbit-master',
        'setor-rekap', 'sarimbit-rekap', 'varian-rekap', 'barang-rekap', 'size-rekap',
        'order-ekspedisi', 'order-sumber', 'order-toko', 'order-diskon',
        'modal-sarimbit', 'modal-barang', 'modal-warna',
        'stat-chart-sarimbit', 'stat-chart-sumber'
    ];

    window.tutupSemuaDropdownFilterSlip = function(kecualiTipe = null) {
        if (kecualiTipe !== 'order-tanggal' && typeof window.tutupDropdownTanggalOrder === 'function') {
            window.tutupDropdownTanggalOrder();
        }
        SEMUA_TIPE_FILTER_CUSTOM.forEach(t => {
            const wadah = document.getElementById(`wadah-custom-${t}-slip`) || document.getElementById(`wadah-custom-${t}`);
            if (t === kecualiTipe) {
                if (wadah) wadah.style.zIndex = "9999";
                return;
            }
            if (wadah) wadah.style.zIndex = "";
            const drop = document.getElementById(`drop-${t}-slip`);
            const chev = document.getElementById(`chevron-${t}-slip`) || document.getElementById(`chevron-${t}`);
            if (drop && !drop.classList.contains('hidden')) {
                drop.classList.add('opacity-0', 'scale-95');
                if (chev) chev.style.transform = 'rotate(0deg)';
                setTimeout(() => drop.classList.add('hidden'), 180);
            }
        });
    };

    window.toggleCustomFilterSlip = function(tipe) {
        window.tutupSemuaDropdownFilterSlip(tipe);
        window.sinkronisasiUIFilterSlip();

        const drop = document.getElementById(`drop-${tipe}-slip`);
        const chev = document.getElementById(`chevron-${tipe}-slip`) || document.getElementById(`chevron-${tipe}`);
        if (!drop) return;

        if (drop.classList.contains('hidden')) {
            drop.classList.remove('hidden');
            if (chev) chev.style.transform = 'rotate(180deg)';
            setTimeout(() => drop.classList.remove('opacity-0', 'scale-95'), 10);
        } else {
            window.tutupSemuaDropdownFilterSlip();
        }
    };

    window.pilihCustomFilterSlip = function(tipe, nilai) {
        let nilaiAsli = nilai;
        try {
            nilaiAsli = decodeURIComponent(nilai);
        } catch (e) {}

        const petaIdSelect = {
            'toko': 'filter-toko-slip',
            'sarimbit': 'filter-sarimbit-slip',
            'tagihan': 'filter-tagihan-slip',
            'berat-master': 'filter-berat-master',
            'sarimbit-master': 'filter-sarimbit-master',
            'setor-rekap': 'export-rekap-filter',
            'sarimbit-rekap': 'filter-sarimbit-rekap',
            'varian-rekap': 'filter-varian-rekap',
            'barang-rekap': 'filter-barang-rekap',
            'size-rekap': 'filter-size-rekap',
            'order-ekspedisi': 'o-ekspedisi',
            'order-sumber': 'o-sumber',
            'order-toko': 'o-toko',
            'order-diskon': 'o-tipe-diskon',
            'modal-sarimbit': 'filterSarimbitModal',
            'modal-barang': 'filterBarangModal',
            'modal-warna': 'filterWarnaModal',
            'stat-chart-sarimbit': 'filter-sarimbit-stat-chart',
            'stat-chart-sumber': 'filter-sumber-stat-chart'
        };

        const selectAsli = document.getElementById(petaIdSelect[tipe]);
        if (selectAsli) {
            const opsiCocok = Array.from(selectAsli.options).find(opt => opt.value === nilaiAsli)
                || Array.from(selectAsli.options).find(opt => normFilterTeks(opt.value) === normFilterTeks(nilaiAsli));
            selectAsli.value = opsiCocok ? opsiCocok.value : nilaiAsli;
        }
        if (tipe === 'modal-sarimbit' && !nilaiAsli) {
            const elBrg = document.getElementById('filterBarangModal');
            const elWrn = document.getElementById('filterWarnaModal');
            if (elBrg) elBrg.value = '';
            if (elWrn) elWrn.value = '';
            try { localStorage.removeItem('sarimbit_memori_filter_katalog'); } catch (e) {}
        } else if (tipe === 'modal-warna' && !nilaiAsli) {
            try {
                const srmNow = document.getElementById('filterSarimbitModal')?.value || '';
                localStorage.setItem('sarimbit_memori_filter_katalog', JSON.stringify({ sarimbit: srmNow, warna: '' }));
            } catch (e) {}
        }
        window.tutupSemuaDropdownFilterSlip();
        if (tipe === 'berat-master' || tipe === 'sarimbit-master') {
            if (typeof window.renderMaster === 'function') window.renderMaster();
        } else if (tipe === 'sarimbit-rekap' || tipe === 'varian-rekap' || tipe === 'barang-rekap') {
            if (typeof window.updateRekapOptions === 'function') window.updateRekapOptions();
            if (typeof window.renderRekap === 'function') window.renderRekap();
        } else if (tipe === 'setor-rekap' || tipe === 'size-rekap') {
            if (typeof window.renderRekap === 'function') window.renderRekap();
        } else if (tipe.startsWith('order-')) {
            if (typeof window.updateLiveStruk === 'function') window.updateLiveStruk();
        } else if (tipe.startsWith('modal-')) {
            if (typeof window.cariProdukBesar === 'function') window.cariProdukBesar();
        } else if (tipe === 'stat-chart-sarimbit') {
            if (typeof renderGrafikTrenStatistik === 'function') renderGrafikTrenStatistik();
        } else if (tipe === 'stat-chart-sumber') {
            if (typeof renderGrafikTrenSumber === 'function') renderGrafikTrenSumber();
        } else {
            if (typeof window.renderSlip === 'function') window.renderSlip();
        }
        window.sinkronisasiUIFilterSlip();
    };

    window.sinkronisasiUIFilterSlip = function() {
        const warnaMati = ['ios-glass', 'text-slate-800', 'text-slate-700'];
        const warnaHidupHijauTua = ['bg-gradient-to-r', 'from-emerald-700', 'to-emerald-900', 'text-white', 'border-transparent', 'shadow-[0_4px_12px_rgba(4,120,87,0.3)]'];
        const warnaHidupMerah = ['bg-gradient-to-r', 'from-rose-500', 'to-red-500', 'text-white', 'border-transparent', 'shadow-[0_4px_12px_rgba(244,63,94,0.3)]', 'animate-pulse'];

        const aturWarnaTombol = (btnEl, chevEl, aktif, modeWarna = 'hijau') => {
            if (!btnEl) return;
            const kelasHidup = modeWarna === 'merah' ? warnaHidupMerah : warnaHidupHijauTua;
            if (aktif) {
                btnEl.classList.remove(...warnaMati);
                btnEl.classList.add(...kelasHidup);
                if (chevEl) {
                    chevEl.classList.remove('text-slate-600', 'text-slate-500');
                    chevEl.classList.add('text-white/90');
                }
            } else {
                btnEl.classList.remove(...warnaHidupHijauTua, ...warnaHidupMerah);
                btnEl.classList.add('ios-glass', 'text-slate-800');
                if (chevEl) {
                    chevEl.classList.remove('text-white/90');
                    chevEl.classList.add('text-slate-600');
                }
            }
        };

        const bangunOpsiDariSelect = (tipe, idSelect, idList, idLabel, idBtn, idChev, teksDefault, ikonDefault, ikonItem, modeWarna = 'hijau') => {
            const sel = document.getElementById(idSelect);
            const list = document.getElementById(idList);
            const lbl = document.getElementById(idLabel);
            const btn = document.getElementById(idBtn);
            const chev = document.getElementById(idChev);
            if (!sel || !list) return;

            const valAktifKunci = normFilterTeks(sel.value);
            
            // Penyaring Anti-Duplikat sambil tetap menjaga nilai asli dari <option>
            const nilaiTerpakai = new Set();
            const opsiUnik = [];
            let optSig = valAktifKunci + '|' + modeWarna + '|' + opsiUnik.length;
            const sigParts = [valAktifKunci, modeWarna];
            Array.from(sel.options).forEach((opt, idx) => {
                const rawVal = String(opt.value || '');
                const kunciUnik = normFilterTeks(rawVal);
                if (idx > 0 && kunciUnik === '') return;
                if (nilaiTerpakai.has(kunciUnik)) return;
                nilaiTerpakai.add(kunciUnik);
                const teksBersih = String(opt.text || '').replace(/^--\s*|\s*--$/g, '').replace(/\s+/g, ' ').trim();
                opsiUnik.push({ rawValue: rawVal, trimKey: kunciUnik, text: teksBersih });
                sigParts.push(kunciUnik + ':' + teksBersih);
            });
            optSig = sigParts.join('\x1f');

            if (list.dataset.hmrOptSig !== optSig || list.childElementCount === 0) {
                list.dataset.hmrOptSig = optSig;
                list.innerHTML = opsiUnik.map(opt => {
                    const kunci = opt.trimKey;
                    const isDef = (kunci === '' || kunci === 'semua' || kunci === 'none');
                    const teks = isDef ? teksDefault : opt.text;
                    const aktif = kunci === valAktifKunci;
                    const encodedNilai = encodeURIComponent(opt.rawValue).replace(/'/g, "%27");
                    const ikon = isDef ? ikonDefault : ikonItem;
                    
                    const warnaBarisAktif = (modeWarna === 'merah' && kunci === 'aktif')
                        ? 'bg-gradient-to-r from-rose-500 to-red-500 text-white shadow-md shadow-rose-500/25'
                        : 'bg-gradient-to-r from-emerald-700 to-emerald-900 text-white shadow-md shadow-emerald-900/25';

                    return `
                    <button type="button" onclick="pilihCustomFilterSlip('${tipe}', '${encodedNilai}')" class="flex items-center justify-between w-full text-left px-3 py-2.5 rounded-2xl transition-colors text-[11px] font-black group ${aktif ? warnaBarisAktif : 'hover:bg-white/90 text-slate-700 hover:text-emerald-800'}">
                        <span class="flex items-center gap-2.5 truncate"><i class="fa-solid ${ikon} text-[10px] ${aktif ? 'text-white' : 'text-emerald-700'}"></i> <span class="truncate">${escapeHTML(teks)}</span></span>
                        ${aktif ? '<i class="fa-solid fa-check text-[10px] shrink-0 ml-1"></i>' : ''}
                    </button>`;
                }).join('');
            }

            const opsiTerpilih = opsiUnik.find(o => o.trimKey === valAktifKunci);
            const isDefault = (valAktifKunci === '' || valAktifKunci === 'semua' || valAktifKunci === 'none');
            const labelBaru = isDefault ? teksDefault.replace(/^Semua\s+/i, '') : (opsiTerpilih ? opsiTerpilih.text : String(sel.value || '').trim());
            if (lbl && lbl.innerText !== labelBaru) lbl.innerText = labelBaru;
            aturWarnaTombol(btn, chev, !isDefault, modeWarna);

            const FILTER_BISA_HAPUS = new Set([
                'toko', 'sarimbit', 'tagihan',
                'berat-master', 'sarimbit-master',
                'setor-rekap', 'sarimbit-rekap', 'varian-rekap', 'barang-rekap', 'size-rekap',
                'modal-sarimbit', 'modal-barang', 'modal-warna',
                'stat-chart-sarimbit', 'stat-chart-sumber'
            ]);
            if (btn && FILTER_BISA_HAPUS.has(tipe)) {
                let clearBtn = btn.querySelector('[data-clear-filter="1"]');
                if (!isDefault) {
                    if (!clearBtn) {
                        clearBtn = document.createElement('span');
                        clearBtn.setAttribute('data-clear-filter', '1');
                        clearBtn.setAttribute('role', 'button');
                        clearBtn.setAttribute('title', 'Hapus filter');
                        clearBtn.className = 'absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white/25 hover:bg-white/45 active:scale-90 text-white flex items-center justify-center text-[10px] z-20 cursor-pointer';
                        clearBtn.innerHTML = '<i class="fa-solid fa-xmark pointer-events-none"></i>';
                        clearBtn.addEventListener('click', function(ev) {
                            ev.preventDefault();
                            ev.stopPropagation();
                            window.pilihCustomFilterSlip(tipe, '');
                        });
                        btn.appendChild(clearBtn);
                    }
                    if (chev) chev.style.display = 'none';
                } else {
                    if (clearBtn) clearBtn.remove();
                    if (chev) chev.style.display = '';
                }
            }
        };

        // --- A. MENU RINCIAN CUSTOMER (SLIP) ---
        bangunOpsiDariSelect('toko', 'filter-toko-slip', 'list-custom-toko', 'label-toko-slip', 'btn-custom-toko-slip', 'chevron-toko-slip', 'Semua Toko', 'fa-store', 'fa-bag-shopping', 'hijau');
        bangunOpsiDariSelect('sarimbit', 'filter-sarimbit-slip', 'list-custom-sarimbit', 'label-sarimbit-slip', 'btn-custom-sarimbit-slip', 'chevron-sarimbit-slip', 'Semua Sarimbit', 'fa-layer-group', 'fa-shirt', 'hijau');
        bangunOpsiDariSelect('tagihan', 'filter-tagihan-slip', 'list-custom-tagihan', 'label-tagihan-slip', 'btn-custom-tagihan-slip', 'chevron-tagihan-slip', 'Semua Jadwal', 'fa-calendar-check', 'fa-bell', 'merah');

        // --- B. MENU MASTER BARANG ---
        bangunOpsiDariSelect('berat-master', 'filter-berat-master', 'list-custom-berat-master', 'label-berat-master', 'btn-custom-berat-master', 'chevron-berat-master', 'Semua Gram', 'fa-weight-hanging', 'fa-scale-balanced', 'hijau');
        bangunOpsiDariSelect('sarimbit-master', 'filter-sarimbit-master', 'list-custom-sarimbit-master', 'label-sarimbit-master', 'btn-custom-sarimbit-master', 'chevron-sarimbit-master', 'Semua Sarimbit', 'fa-layer-group', 'fa-shirt', 'hijau');

        // --- C. MENU REKAP BARANG ---
        bangunOpsiDariSelect('setor-rekap', 'export-rekap-filter', 'list-custom-setor-rekap', 'label-setor-rekap', 'btn-custom-setor-rekap', 'chevron-setor-rekap', 'Semua Setoran', 'fa-server', 'fa-check-double', 'hijau');
        bangunOpsiDariSelect('sarimbit-rekap', 'filter-sarimbit-rekap', 'list-custom-sarimbit-rekap', 'label-sarimbit-rekap', 'btn-custom-sarimbit-rekap', 'chevron-sarimbit-rekap', 'Semua Sarimbit', 'fa-layer-group', 'fa-shirt', 'hijau');
        bangunOpsiDariSelect('varian-rekap', 'filter-varian-rekap', 'list-custom-varian-rekap', 'label-varian-rekap', 'btn-custom-varian-rekap', 'chevron-varian-rekap', 'Semua Varian', 'fa-palette', 'fa-droplet', 'hijau');
        bangunOpsiDariSelect('barang-rekap', 'filter-barang-rekap', 'list-custom-barang-rekap', 'label-barang-rekap', 'btn-custom-barang-rekap', 'chevron-barang-rekap', 'Semua Barang', 'fa-boxes-stacked', 'fa-tag', 'hijau');
        bangunOpsiDariSelect('size-rekap', 'filter-size-rekap', 'list-custom-size-rekap', 'label-size-rekap', 'btn-custom-size-rekap', 'chevron-size-rekap', 'Semua Size', 'fa-ruler-combined', 'fa-maximize', 'hijau');

        // --- D. MENU INPUT ORDER (FORMULIR PESANAN) ---
        bangunOpsiDariSelect('order-ekspedisi', 'o-ekspedisi', 'list-custom-order-ekspedisi', 'label-order-ekspedisi', 'btn-custom-order-ekspedisi', 'chevron-order-ekspedisi', 'Ekspedisi', 'fa-truck-fast', 'fa-box', 'hijau');
        bangunOpsiDariSelect('order-sumber', 'o-sumber', 'list-custom-order-sumber', 'label-order-sumber', 'btn-custom-order-sumber', 'chevron-order-sumber', 'Sumber', 'fa-bullhorn', 'fa-hashtag', 'hijau');
        bangunOpsiDariSelect('order-toko', 'o-toko', 'list-custom-order-toko', 'label-order-toko', 'btn-custom-order-toko', 'chevron-order-toko', 'Toko', 'fa-store', 'fa-bag-shopping', 'hijau');
        bangunOpsiDariSelect('order-diskon', 'o-tipe-diskon', 'list-custom-order-diskon', 'label-order-diskon', 'btn-custom-order-diskon', 'chevron-order-diskon', 'Tanpa Diskon', 'fa-tag', 'fa-percent', 'hijau');
        // --- E. POP-UP KATALOG PENCARIAN PRODUK (INPUT ORDER) ---
        bangunOpsiDariSelect('modal-sarimbit', 'filterSarimbitModal', 'list-custom-modal-sarimbit', 'label-modal-sarimbit', 'btn-custom-modal-sarimbit', 'chevron-modal-sarimbit', 'Semua Sarimbit', 'fa-layer-group', 'fa-shirt', 'hijau');
        bangunOpsiDariSelect('modal-barang', 'filterBarangModal', 'list-custom-modal-barang', 'label-modal-barang', 'btn-custom-modal-barang', 'chevron-modal-barang', 'Semua Barang', 'fa-boxes-stacked', 'fa-tag', 'hijau');
        bangunOpsiDariSelect('modal-warna', 'filterWarnaModal', 'list-custom-modal-warna', 'label-modal-warna', 'btn-custom-modal-warna', 'chevron-modal-warna', 'Semua Warna', 'fa-palette', 'fa-droplet', 'hijau');
        // --- F. FILTER DIAGRAM STATISTIK (RINCIAN CUSTOMER & SUMBER) ---
        bangunOpsiDariSelect('stat-chart-sarimbit', 'filter-sarimbit-stat-chart', 'list-custom-stat-chart-sarimbit', 'label-stat-chart-sarimbit', 'btn-custom-stat-chart-sarimbit', 'chevron-stat-chart-sarimbit', 'Semua Sarimbit', 'fa-layer-group', 'fa-shirt', 'hijau');
        bangunOpsiDariSelect('stat-chart-sumber', 'filter-sumber-stat-chart', 'list-custom-stat-chart-sumber', 'label-stat-chart-sumber', 'btn-custom-stat-chart-sumber', 'chevron-stat-chart-sumber', 'Semua Sumber', 'fa-bullhorn', 'fa-hashtag', 'hijau');
    };

    document.addEventListener('DOMContentLoaded', function() {
        // Bebaskan overflow-hidden pada kartu formulir order agar pop-up dropdown tidak terpotong
        const kartuOrder = document.getElementById('o-ekspedisi')?.closest('.overflow-hidden');
        if (kartuOrder) kartuOrder.classList.replace('overflow-hidden', 'overflow-visible');

        // Validasi cerdas untuk Sumber & Toko sebelum Simpan Pesanan
        const formOrder = document.getElementById('form-order');
        if (formOrder) {
            formOrder.addEventListener('submit', function(e) {
                const sedangEdit = Boolean(String(formOrder.dataset.editMode || '').trim());
                const valSumber = document.getElementById('o-sumber')?.value;
                const valToko = document.getElementById('o-toko')?.value;
                if (!sedangEdit && !valSumber) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    if (typeof showToast === 'function') showToast("⚠️ Pilih Asal Orderan (Sumber) terlebih dahulu!");
                    window.toggleCustomFilterSlip('order-sumber');
                    return false;
                }
                if (!sedangEdit && !valToko) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    if (typeof showToast === 'function') showToast("⚠️ Pilih Toko terlebih dahulu!");
                    window.toggleCustomFilterSlip('order-toko');
                    return false;
                }
            }, true);
        }

        // Kaitkan otomatis ke seluruh fungsi utama aplikasi
        ['renderSlip', 'renderMaster', 'renderRekap', 'updateRekapOptions', 'updateGlobalFilters', 'updateLiveStruk', 'cariProdukBesar', 'bukaModalPencarian', 'editOrderan'].forEach(namaFungsi => {
            const fnAsli = window[namaFungsi];
            if (typeof fnAsli === 'function') {
                window[namaFungsi] = function(...args) {
                    const hasil = fnAsli.apply(this, args);
                    window.sinkronisasiUIFilterSlip();
                    return hasil;
                };
            }
        });

        setTimeout(window.sinkronisasiUIFilterSlip, 300);
    });

   // Tutup pop-up otomatis saat mengklik area di luar tombol filter
   document.addEventListener('click', function(e) {
        const wadahTanggal = document.getElementById('wadah-custom-order-tanggal');
        if (wadahTanggal && wadahTanggal.contains(e.target)) return;

        const klikDiDalamFilter = SEMUA_TIPE_FILTER_CUSTOM.some(t => {
            const wadah = document.getElementById(`wadah-custom-${t}-slip`) || document.getElementById(`wadah-custom-${t}`);
            return wadah && wadah.contains(e.target);
        });
        if (!klikDiDalamFilter) {
            window.tutupSemuaDropdownFilterSlip();
        }
    });


// === SISTEM ID AKSES & IZIN MENU ===

// =========================================================================
// MESIN KONTROL AKSES PERANGKAT (1 ID = 1 PERANGKAT + KELOLA AKSES OWNER)
// =========================================================================
(function() {
    const DAFTAR_MENU_AKSES = [
        { key: 'order', label: 'Input Order', navId: 'nav-order' },
        { key: 'master', label: 'Master Barang', navId: 'nav-master' },
        { key: 'rekap', label: 'Rekap Barang', navId: 'nav-rekap' },
        { key: 'slip', label: 'Rincian Customer', navId: 'nav-slip' },
        { key: 'unduhnota', label: 'Unduh Nota', navId: 'nav-unduhnota' },
        { key: 'dashboard', label: 'Dashboard', navId: 'nav-dashboard' },
        { key: 'logistik', label: 'Logistik', navId: 'nav-logistik' },
            { key: 'resimarketplace', label: 'Resi Marketplace', navId: 'nav-resi-marketplace' },
        { key: 'pembukuan', label: 'Pembukuan', navId: 'nav-pembukuan' },
        { key: 'datadouble', label: 'Audit Data Ganda', navId: 'nav-datadouble' }, { key: 'stoksacha', label: 'Stok Sacha', navId: 'nav-stoksacha' },
        { key: 'dashboardsumber', label: 'Sumber', navId: 'nav-dashboardsumber' },
        { key: 'notif', label: 'Log Aktivitas', navId: 'nav-notif' },
        { key: 'pengaturan', label: 'Pengaturan', navId: 'nav-pengaturan' }
    ];

    const DAFTAR_AKSI_AKSES = [
        { key: 'simpan_order', label: 'Input / Simpan Order', cls: 'aks-no-simpan-order' },
        { key: 'edit_order', label: 'Edit Order', cls: 'aks-no-edit-order' },
        { key: 'hapus_data', label: 'Hapus Data', cls: 'aks-no-hapus-data' },
        { key: 'kelola_keuangan', label: 'Ongkir, Kurir & Bayar', cls: 'aks-no-kelola-keuangan' },
        { key: 'kelola_master', label: 'Kelola Master', cls: 'aks-no-kelola-master' },
        { key: 'setor_rekap', label: 'Setor Barang', cls: 'aks-no-setor-rekap' }, { key: 'ceklis_pabrik', label: 'Ceklis Pabrik', cls: 'aks-no-ceklis-pabrik' },
        { key: 'unduh', label: 'Unduh & Cetak', cls: 'aks-no-unduh' },
        { key: 'arsip', label: 'Arsip Sarimbit', cls: 'aks-no-arsip' }
    ];

    const PROFIL_BACA_SAJA = {
        kode_akses: '',
        nama: 'TAMU (BACA SAJA)',
        jabatan: 'Mode Baca Saja',
        role: 'readonly',
        aktif: false,
        izin_menu: { order: false, master: false, rekap: false, slip: false, unduhnota: true, dashboard: false, logistik: false, resimarketplace: false, pembukuan: false, datadouble: false, stoksacha: false, dashboardsumber: false, notif: false, pengaturan: true },
        izin_aksi: { simpan_order: false, edit_order: false, hapus_data: false, kelola_keuangan: false, kelola_master: false, setor_rekap: false, ceklis_pabrik: false, unduh: false, arsip: false }
    };

    const PRESET_TAMBAH = {
        baca: {
            izin_menu: { order: false, master: true, rekap: true, slip: true, unduhnota: false, dashboard: false, logistik: false, pembukuan: false, datadouble: false, stoksacha: false, dashboardsumber: true, notif: false, pengaturan: true },
            izin_aksi: { simpan_order: false, edit_order: false, hapus_data: false, kelola_keuangan: false, kelola_master: false, setor_rekap: false, ceklis_pabrik: false, unduh: false, arsip: false }
        },
        warehouse: {
            izin_menu: { order: false, master: true, rekap: true, slip: true, unduhnota: false, dashboard: false, logistik: true, pembukuan: true, datadouble: true, stoksacha: true, dashboardsumber: true, notif: true, pengaturan: true },
            izin_aksi: { simpan_order: false, edit_order: false, hapus_data: false, kelola_keuangan: true, kelola_master: true, setor_rekap: true, ceklis_pabrik: true, unduh: true, arsip: false }
        },
        sales: {
            izin_menu: { order: true, master: true, rekap: true, slip: true, unduhnota: false, dashboard: false, logistik: false, pembukuan: true, datadouble: true, stoksacha: true, dashboardsumber: true, notif: true, pengaturan: true },
            izin_aksi: { simpan_order: true, edit_order: true, hapus_data: false, kelola_keuangan: true, kelola_master: false, setor_rekap: false, ceklis_pabrik: false, unduh: true, arsip: false }
        },
        penuh: {
            izin_menu: { order: true, master: true, rekap: true, slip: true, unduhnota: false, dashboard: false, logistik: true, pembukuan: true, datadouble: true, stoksacha: true, dashboardsumber: true, notif: true, pengaturan: true },
            izin_aksi: { simpan_order: true, edit_order: true, hapus_data: true, kelola_keuangan: true, kelola_master: true, setor_rekap: true, ceklis_pabrik: true, unduh: true, arsip: true }
        }
    };

    function deteksiInfoPerangkatAkses() {
        const ua = (navigator.userAgent || '').toLowerCase();
        if (ua.includes('android')) return 'Android';
        if (/iphone|ipad|ipod/.test(ua)) return 'iOS';
        if (ua.includes('windows')) return 'Windows';
        if (ua.includes('mac os') || ua.includes('macintosh')) return 'MacBook';
        return 'Perangkat Web';
    }

    function formatWaktuAksesIndo(isoStr) {
        if (!isoStr) return '';
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return '';
        const hari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][d.getDay()];
        const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()];
        const jam = String(d.getHours()).padStart(2, '0');
        const mnt = String(d.getMinutes()).padStart(2, '0');
        return hari + ', ' + d.getDate() + ' ' + bln + ' ' + d.getFullYear() + ' • ' + jam + ':' + mnt;
    }
    function dapatkanMachineUID() {
        let uid = localStorage.getItem('sarimbit_machine_uid');
        if (!uid) {
            uid = 'DEV-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substring(2, 8).toUpperCase();
            localStorage.setItem('sarimbit_machine_uid', uid);
        }
        return uid;
    }

    function headerAksesSupabase(extra = {}) {
        return {
            "apikey": SUPABASE_KEY,
            "Authorization": `Bearer ${SUPABASE_KEY}`,
            "Content-Type": "application/json",
            ...extra
        };
    }

    function isSesiBacaSajaTamu(profil) {
        const a = profil || window.aksesAktif || PROFIL_BACA_SAJA;
        if (!a || typeof a !== 'object') return true;
        const role = String(a.role || '').trim().toLowerCase();
        const kode = String(a.kode_akses || '').trim();
        return (!kode || a.aktif !== true || role === 'readonly');
    }
    window.isSesiBacaSajaTamu = isSesiBacaSajaTamu;

    const _cacheAksesAwal = (function () {
        try { return JSON.parse(localStorage.getItem('sarimbit_akses_cache') || 'null'); } catch (e) { return null; }
    })();
    window.aksesAktif = (_cacheAksesAwal && !isSesiBacaSajaTamu(_cacheAksesAwal))
        ? _cacheAksesAwal
        : Object.assign({}, PROFIL_BACA_SAJA);

    window.cekIzinMenu = function(menuKey) {
        if (menuKey === 'pengaturan') return true;
        const a = window.aksesAktif || PROFIL_BACA_SAJA;
        if (isSesiBacaSajaTamu(a)) {
            return menuKey === 'unduhnota';
        }
        const isOwn = String(a.role || '').trim().toLowerCase() === 'owner' && a.aktif === true && Boolean(a.kode_akses);
        if (menuKey === 'kelolaakses') return isOwn;
        if (isOwn) return true;
        const im = a.izin_menu || {};
        if (menuKey === 'resi-marketplace' || menuKey === 'resimarketplace') {
            return Boolean(im.resimarketplace || im['resi-marketplace']);
        }
        return Boolean(im[menuKey]);
    };

    window.cekIzinAksi = function(aksiKey) {
        const a = window.aksesAktif || PROFIL_BACA_SAJA;
        const isOwn = String(a.role || '').trim().toLowerCase() === 'owner' && a.aktif === true && Boolean(a.kode_akses);
        if (isOwn) return true;
        const ak = a.izin_aksi || {}; if (aksiKey === 'ceklis_pabrik' && typeof ak.ceklis_pabrik === 'undefined') return Boolean(ak.setor_rekap); return Boolean(ak[aksiKey]);
    };

    /* GUARD_SETOR_DAN_WA_V2 */
    window.isModeBacaSaja = function() {
        const a = window.aksesAktif || PROFIL_BACA_SAJA;
        const isOwn = String(a.role || '').trim().toLowerCase() === 'owner' && a.aktif === true && Boolean(a.kode_akses);
        if (isOwn) return false;
        if (!a.kode_akses || a.aktif !== true || a.role === 'readonly') return true;
        const aksi = a.izin_aksi || {};
        return !Object.values(aksi).some(v => v === true);
    };

    // Kunci paksa input "SUDAH DISETOR" di laci Rekap (mouse & keyboard) jika izin setor_rekap OFF
    ['focusin', 'keydown', 'beforeinput', 'change'].forEach(ev => {
        document.addEventListener(ev, (e) => {
            if (e.target && e.target.closest && e.target.closest('#tbody-rekap') && e.target.tagName === 'INPUT') {
                if (!window.cekIzinAksi('setor_rekap')) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    e.target.blur();
                }
            }
        }, true);
    });

    // Kunci paksa klik Nomor WA di Rincian Customer saat Mode Baca Saja
    document.addEventListener('click', (e) => {
        const elWa = e.target && e.target.closest ? e.target.closest('[onclick*="hubungiWA"]') : null;
        if (elWa && window.isModeBacaSaja()) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (typeof showToast === 'function') showToast('⛔ Klik WhatsApp tidak tersedia pada Mode Baca Saja.');
        }
    }, true);

    window.terapkanHakAksesKeUI = function() {
        const a = window.aksesAktif || PROFIL_BACA_SAJA;
        const isOwner = String(a.role || '').trim().toLowerCase() === 'owner' && a.aktif === true && Boolean(a.kode_akses);
        const isMobileHpAkses = (function () {
            try {
                if (window.innerWidth < 768) return true;
                if (typeof window.__hmrIsMobileHp === 'function' && window.__hmrIsMobileHp()) return true;
                return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
            } catch (e) { return window.innerWidth < 768; }
        })();
        const isTamuBaca = isSesiBacaSajaTamu(a);
        const bolehUnduhNotaPlatform = isTamuBaca || isMobileHpAkses;
        document.body.classList.toggle('aks-is-owner', isOwner);
        document.body.classList.toggle('aks-mode-baca-tamu', isTamuBaca);
        document.body.classList.toggle('aks-hide-dashboard', !window.cekIzinMenu('dashboard'));
        document.body.classList.toggle('aks-hide-order', !window.cekIzinMenu('order'));
           document.body.classList.toggle('aks-hide-logistik', !window.cekIzinMenu('logistik'));
        document.body.classList.toggle('aks-hide-resimarketplace', !window.cekIzinMenu('resimarketplace'));
        document.body.classList.toggle('aks-hide-unduhnota', !(bolehUnduhNotaPlatform && window.cekIzinMenu('unduhnota')));

        // 1. Tampilkan / sembunyikan menu sidebar (Mode Baca Saja: hanya Unduh Nota + Pengaturan di Android maupun Windows)
        DAFTAR_MENU_AKSES.forEach(m => {
            const btn = document.getElementById(m.navId);
            if (!btn) return;
            const boleh = m.key === 'pengaturan'
                ? true
                : (m.key === 'unduhnota' ? (bolehUnduhNotaPlatform && window.cekIzinMenu('unduhnota')) : window.cekIzinMenu(m.key));
            btn.classList.toggle('hidden', !boleh);
            if (m.key === 'unduhnota') btn.classList.toggle('md:hidden', !boleh);
            btn.style.setProperty('display', boleh ? 'flex' : 'none', 'important');
        });

        const navPengaturan = document.getElementById('nav-pengaturan');
        if (navPengaturan) {
            navPengaturan.classList.remove('hidden');
            navPengaturan.style.setProperty('display', 'flex', 'important');
        }

        const navKelola = document.getElementById('nav-kelolaakses');
        if (navKelola) {
            navKelola.classList.toggle('hidden', !isOwner);
            navKelola.style.setProperty('display', isOwner ? 'flex' : 'none', 'important');
        }

        const navOta = document.getElementById('nav-cek-update-ota');
        if (navOta) {
            navOta.classList.toggle('hidden', isTamuBaca);
            navOta.style.setProperty('display', isTamuBaca ? 'none' : 'flex', 'important');
        }

        const pageKelola = document.getElementById('page-kelolaakses');
        if (pageKelola && !isOwner) {
            pageKelola.classList.remove('active');
            pageKelola.style.setProperty('display', 'none', 'important');
        } else if (pageKelola && isOwner) {
            pageKelola.style.removeProperty('display');
        }

        // 2. Pasang kelas CSS pembatas tombol & input
        DAFTAR_AKSI_AKSES.forEach(ak => {
            const boleh = window.cekIzinAksi(ak.key);
            document.body.classList.toggle(ak.cls, !boleh);
        });
        document.body.classList.toggle('aks-mode-baca', window.isModeBacaSaja());
        [].forEach(() => {
        });

        // 3. Perbarui kartu info ID di menu Pengaturan
        const elNama = document.getElementById('pengaturan-nama-akses');
        const elBadge = document.getElementById('pengaturan-badge-status');
        const elDetail = document.getElementById('pengaturan-detail-akses');
        const elIkon = document.getElementById('ikon-box-akses-pengaturan');

        if (elNama) elNama.innerText = a.kode_akses ? `${a.nama} (${a.kode_akses})` : 'MODE BACA SAJA';
        if (elDetail) elDetail.innerText = a.kode_akses
            ? `${a.jabatan || 'Karyawan'} • ID Perangkat: ${dapatkanMachineUID().slice(-6)}`
            : 'ID belum diverifikasi atau tidak cocok — hanya tampilan baca saja';
        if (elBadge) {
            if (isOwner) {
                elBadge.innerText = 'OWNER';
                elBadge.className = 'px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-700 border border-indigo-200';
                if (elIkon) elIkon.className = 'w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 border border-indigo-200 flex items-center justify-center text-lg shrink-0 shadow-inner';
            } else if (a.kode_akses && a.aktif) {
                elBadge.innerText = 'AKTIF';
                elBadge.className = 'px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200';
                if (elIkon) elIkon.className = 'w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center text-lg shrink-0 shadow-inner';
            } else {
                elBadge.innerText = 'BACA SAJA';
                elBadge.className = 'px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-100 text-rose-600 border border-rose-200';
                if (elIkon) elIkon.className = 'w-12 h-12 rounded-full bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center text-lg shrink-0 shadow-inner';
            }
        }

        // 4. Jika halaman yang sedang dibuka tidak diizinkan, pindahkan otomatis ke tab pertama yang diizinkan
        const _dalamIframeAkses = (function () { try { return window.self !== window.top; } catch (e) { return false; } })();
        const shellKeyAktif = String(window.__hmrShellActiveKey || '').trim();
        const pageAktif = document.querySelector('.page.active');
        if (!_dalamIframeAkses && !window.__hmrBootPreloadPending) {
            const tabAktifRaw = shellKeyAktif || (pageAktif && pageAktif.id ? pageAktif.id.replace('page-', '') : '');
            const tabAktif = tabAktifRaw === 'resi-marketplace' ? 'resimarketplace' : tabAktifRaw;
            const sedangEditOrder = Boolean(document.getElementById('form-order')?.dataset?.editMode && String(document.getElementById('form-order').dataset.editMode).trim());
            if (isTamuBaca) {
                if (tabAktif !== 'unduhnota' && tabAktif !== 'pengaturan') {
                    if (typeof window.bukaSubpageHmr === 'function') window.bukaSubpageHmr('unduhnota');
                    else if (typeof window.switchTab === 'function') window.switchTab('unduhnota');
                    else if (!/unduh-nota\.html$/i.test(location.pathname || '')) location.replace('index.html#unduhnota');
                }
            } else if (tabAktif && !(tabAktif === 'order' && sedangEditOrder) && !window.cekIzinMenu(tabAktif)) {
                const prioritas = isMobileHpAkses
                    ? ['slip', 'unduhnota', 'rekap', 'master', 'stoksacha', 'logistik', 'pembukuan', 'dashboardsumber', 'pengaturan']
                    : ['slip', 'rekap', 'master', 'stoksacha', 'logistik', 'pembukuan', 'dashboardsumber', 'pengaturan'];
                const tujuan = prioritas.find(t => window.cekIzinMenu(t)) || 'pengaturan';
                if (typeof window.switchTab === 'function') window.switchTab(tujuan);
            }
        }
    };

    function simpanSesiAkses(profil) {
        window.aksesAktif = profil;
        localStorage.setItem('sarimbit_akses_cache', JSON.stringify(profil));
        localStorage.setItem('sarimbit_akses_kode', profil.kode_akses || '');
        localStorage.setItem('sarimbit_device_id', (profil.nama || 'TAMU (BACA SAJA)').toUpperCase());
        window.terapkanHakAksesKeUI();
    }

    function tampilkanPesanModalAkses(teks) {
        const box = document.getElementById('pesan-error-akses');
        if (!box) return;
        if (!teks) { box.classList.add('hidden'); box.innerText = ''; }
        else { box.classList.remove('hidden'); box.innerText = teks; }
    }

    window.bukaModalGantiIDAkses = function() {
        const modal = document.getElementById('modalNamaPerangkat');
        const input = document.getElementById('inputNamaPerangkat');
        const btnTutup = document.getElementById('btn-tutup-modal-akses');
        tampilkanPesanModalAkses('');
        if (input) input.value = '';
        if (btnTutup) btnTutup.classList.remove('hidden');
        if (modal) modal.classList.remove('hidden');
        setTimeout(() => input?.focus(), 100);
    };

    window.tutupModalVerifikasiAkses = function() {
        document.getElementById('modalNamaPerangkat')?.classList.add('hidden');
    };

    window.masukModeBacaSajaManual = function() {
        simpanSesiAkses(Object.assign({}, PROFIL_BACA_SAJA));
        window.tutupModalVerifikasiAkses();
        try {
            if (window.self !== window.top && window.parent && typeof window.parent.bukaSubpageHmr === 'function') {
                window.parent.bukaSubpageHmr('unduhnota');
            } else if (typeof window.bukaSubpageHmr === 'function') {
                window.bukaSubpageHmr('unduhnota');
            } else if (!/unduh-nota\.html$/i.test(location.pathname || '')) {
                location.replace('index.html#unduhnota');
            }
        } catch (e) {}
        if (typeof showToast === 'function') showToast('👁️ Mode Baca Saja aktif — hanya Unduh Nota & Pengaturan yang tersedia.');
    };

    window.verifikasiIDAkses = async function(kodeInput, isManualLogin = false) {
        const kode = String(kodeInput || '').trim().toUpperCase();
        if (!kode) {
            simpanSesiAkses(PROFIL_BACA_SAJA);
            return { ok: false, pesan: 'Harap ketik ID akses Anda terlebih dahulu.' };
        }

        if (!navigator.onLine || typeof SUPABASE_URL === 'undefined') {
            const cache = JSON.parse(localStorage.getItem('sarimbit_akses_cache') || 'null');
            if (cache && cache.kode_akses === kode) {
                simpanSesiAkses(cache);
                return { ok: true, offline: true };
            }
            return { ok: false, pesan: 'Butuh koneksi internet untuk memverifikasi ID baru pertama kali.' };
        }

        try {
            const res = await (window.fetchDenganTimeout || fetch)(`${SUPABASE_URL}/rest/v1/akses_perangkat?kode_akses=eq.${encodeURIComponent(kode)}&select=*`, {
                headers: headerAksesSupabase()
            });
            if (!res.ok) return { ok: false, pesan: 'Tabel akses_perangkat belum siap di Supabase.' };
            const rows = await res.json();

            if (!Array.isArray(rows) || rows.length === 0) {
                simpanSesiAkses(PROFIL_BACA_SAJA);
                return { ok: false, pesan: `ID "${kode}" tidak terdaftar. Aplikasi masuk ke Mode Baca Saja.` };
            }

            const row = rows[0];
            if (row.aktif === false) {
                simpanSesiAkses(PROFIL_BACA_SAJA);
                return { ok: false, pesan: `ID "${kode}" sedang dinonaktifkan oleh Owner. Masuk ke Mode Baca Saja.` };
            }

            const uidLokal = dapatkanMachineUID();
            const isOwner = row.role === 'owner';

            // Kunci 1 ID = 1 Perangkat (khusus non-owner)
            if (!isOwner) {
                if (row.device_uid && row.device_uid !== uidLokal) {
                    simpanSesiAkses(PROFIL_BACA_SAJA);
                    return { ok: false, pesan: `ID "${kode}" sedang aktif di perangkat lain. Hubungi Owner untuk melepas perangkat lama.` };
                }
                if (!row.device_uid && !isManualLogin) {
                    // Perangkat lama yang sudah dilepas oleh Owner -> otomatis turun ke Mode Baca Saja
                    simpanSesiAkses(PROFIL_BACA_SAJA);
                    return { ok: false, pesan: `Ikatan perangkat untuk "${row.nama}" telah dilepas oleh Owner.` };
                }
                if (!row.device_uid && isManualLogin) {
                    // Ikat perangkat baru ini ke ID tersebut di Supabase
                    const bindRes = await (window.fetchDenganTimeout || fetch)(`${SUPABASE_URL}/rest/v1/akses_perangkat?kode_akses=eq.${encodeURIComponent(kode)}&device_uid=is.null`, {
                        method: 'PATCH',
                        headers: headerAksesSupabase({ 'Prefer': 'return=representation' }),
                        body: JSON.stringify({ device_uid: uidLokal, device_info: deteksiInfoPerangkatAkses(), first_login_at: row.first_login_at || new Date().toISOString(), last_seen: new Date().toISOString(), updated_at: new Date().toISOString() })
                    });
                    const bound = bindRes.ok ? await bindRes.json() : [];
                    if (!bound || bound.length === 0) {
                        simpanSesiAkses(PROFIL_BACA_SAJA);
                        return { ok: false, pesan: `ID "${kode}" baru saja dipakai perangkat lain.` };
                    }
                    row.device_uid = uidLokal;
                }
            }

            // Catat waktu terakhir aktif secara senyap
            (window.fetchDenganTimeout || fetch)(`${SUPABASE_URL}/rest/v1/akses_perangkat?kode_akses=eq.${encodeURIComponent(kode)}`, {
                method: 'PATCH',
                headers: headerAksesSupabase(),
                body: JSON.stringify(!row.first_login_at ? { first_login_at: new Date().toISOString(), device_info: row.device_info || deteksiInfoPerangkatAkses(), last_seen: new Date().toISOString() } : { last_seen: new Date().toISOString(), ...(row.device_info ? {} : { device_info: deteksiInfoPerangkatAkses() }) })
            }).catch(() => {});

            const profilFinal = {
                kode_akses: row.kode_akses,
                nama: row.nama || row.kode_akses,
                jabatan: row.jabatan || '',
                role: row.role || 'staff',
                aktif: row.aktif !== false,
                izin_menu: row.izin_menu || PROFIL_BACA_SAJA.izin_menu,
                izin_aksi: row.izin_aksi || PROFIL_BACA_SAJA.izin_aksi
            };
            simpanSesiAkses(profilFinal);
            return { ok: true, profil: profilFinal };
        } catch (err) {
            return { ok: false, pesan: 'Gagal terhubung ke server verifikasi.' };
        }
    };

    // OVERRIDE fungsi lama simpanNamaPerangkat() agar langsung pakai sistem ID Akses
    window.simpanNamaPerangkat = async function() {
        const inputEl = document.getElementById('inputNamaPerangkat');
        const btn = document.getElementById('btn-submit-id-akses');
        if (!inputEl) return;

        const val = inputEl.value.trim().toUpperCase();
        if (!val) {
            tampilkanPesanModalAkses('Silakan ketik ID akses Anda terlebih dahulu.');
            return;
        }

        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memeriksa...'; }
        tampilkanPesanModalAkses('');

        const hasil = await window.verifikasiIDAkses(val, true);

        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-check"></i> Verifikasi & Masuk'; }

        if (hasil.ok) {
            window.tutupModalVerifikasiAkses();
            if (typeof showToast === 'function') showToast(`✅ Selamat datang, ${hasil.profil ? hasil.profil.nama : val}!`);
        } else {
            tampilkanPesanModalAkses(hasil.pesan);
            if (typeof showToast === 'function') showToast('⚠️ ' + hasil.pesan);
        }
    };

    // =========================================================================
    // MENU KELOLA AKSES TIM (KHUSUS OWNER)
    // =========================================================================
    window.bukaModalTambahAkses = function() {
        if (!window.cekIzinMenu('kelolaakses')) return;
        const elKode = document.getElementById('tmb-kode-akses');
        const elNama = document.getElementById('tmb-nama-akses');
        const elJab = document.getElementById('tmb-jabatan-akses');
        const elPreset = document.getElementById('tmb-preset-akses');
        const elModal = document.getElementById('modalTambahAkses');
        if (elKode) elKode.value = '';
        if (elNama) elNama.value = '';
        if (elJab) elJab.value = '';
        if (elPreset) elPreset.value = 'baca';
        if (elModal) elModal.classList.remove('hidden');
        setTimeout(() => document.getElementById('tmb-kode-akses')?.focus(), 80);
    };

    window.tutupModalTambahAkses = function() {
        document.getElementById('modalTambahAkses')?.classList.add('hidden');
    };

    window.simpanTambahIDAkses = async function(e) {
        e.preventDefault();
        if (!window.cekIzinMenu('kelolaakses')) return;

        const kode = (document.getElementById('tmb-kode-akses')?.value || '').trim().toUpperCase().replace(/\s+/g, '');
        const nama = (document.getElementById('tmb-nama-akses')?.value || '').trim();
        const jabatan = (document.getElementById('tmb-jabatan-akses')?.value || '').trim() || 'Staff';
        const presetKey = document.getElementById('tmb-preset-akses')?.value || 'baca';
        const preset = PRESET_TAMBAH[presetKey] || PRESET_TAMBAH.baca;

        if (!kode || !nama) return showToast('⚠️ ID Akses dan Nama wajib diisi!');
        if (!navigator.onLine) return showToast('⚠️ Harus online untuk menambah ID baru.');

        const btn = document.getElementById('btn-simpan-tmb-akses');
        if (btn) { btn.disabled = true; btn.innerText = 'Menyimpan...'; }

        try {
            const payload = {
                kode_akses: kode,
                nama: nama,
                jabatan: jabatan,
                role: 'staff',
                aktif: true,
                device_uid: null,
                izin_menu: preset.izin_menu,
                izin_aksi: preset.izin_aksi,
                updated_at: new Date().toISOString()
            };
            const res = await (window.fetchDenganTimeout || fetch)(`${SUPABASE_URL}/rest/v1/akses_perangkat`, {
                method: 'POST',
                headers: headerAksesSupabase(),
                body: JSON.stringify([payload])
            });
            if (!res.ok) {
                const errTxt = await res.text();
                if (errTxt.includes('duplicate') || res.status === 409) {
                    showToast(`⚠️ ID "${kode}" sudah ada! Gunakan ID lain.`);
                } else {
                    showToast('❌ Gagal menambah ID baru.');
                }
            } else {
                showToast(`✅ ID "${kode}" (${nama}) berhasil ditambahkan!`);
                window.tutupModalTambahAkses();
                window.renderKelolaAkses(true);
            }
        } catch (err) {
            showToast('❌ Gagal terhubung ke Supabase.');
        } finally {
            if (btn) { btn.disabled = false; btn.innerText = 'Simpan ID Baru'; }
        }
    };

    window.renderKelolaAkses = async function(tampilNotif = false) {
        if (!window.cekIzinMenu('kelolaakses')) return;
        const wadah = document.getElementById('wadah-list-kelola-akses');
        if (!wadah) return;

        if (!navigator.onLine) {
            wadah.innerHTML = `<div class="py-12 text-center text-rose-500 font-bold text-xs">Anda sedang offline. Sambungkan internet untuk mengelola akses tim.</div>`;
            return;
        }

        wadah.innerHTML = `<div class="py-16 text-center text-slate-400 font-bold animate-pulse"><i class="fa-solid fa-circle-notch fa-spin text-3xl mb-3 block text-indigo-500"></i>Memuat data akses dari Supabase...</div>`;

        try {
            const res = await (window.fetchDenganTimeout || fetch)(`${SUPABASE_URL}/rest/v1/akses_perangkat?select=*&order=role.asc,nama.asc`, {
                headers: headerAksesSupabase()
            });
            if (!res.ok) throw new Error('Gagal ambil data');
            const list = await res.json();

            // Urutkan Owner di paling atas, sisanya abjad nama
            list.sort((a, b) => {
                if (a.role === 'owner' && b.role !== 'owner') return -1;
                if (b.role === 'owner' && a.role !== 'owner') return 1;
                return String(a.nama || '').localeCompare(String(b.nama || ''));
            });

            const elStatTotal = document.getElementById('stat-aks-total');
            const elStatTerikat = document.getElementById('stat-aks-terikat');
            const elStatAktif = document.getElementById('stat-aks-aktif');
            if (elStatTotal) elStatTotal.innerText = list.length;
            if (elStatTerikat) elStatTerikat.innerText = list.filter(x => !!x.device_uid).length;
            if (elStatAktif) elStatAktif.innerText = list.filter(x => x.aktif !== false).length;
            const tbodyMasuk = document.getElementById('tbody-pertama-masuk-akses');
            const badgeMasuk = document.getElementById('badge-sudah-masuk-akses');
            const jumlahSudahMasuk = list.filter(x => !!(x.first_login_at || x.last_seen)).length;
            if (badgeMasuk) badgeMasuk.innerText = jumlahSudahMasuk + ' / ' + list.length + ' Masuk';
            if (tbodyMasuk) {
                const urutMasuk = [...list].sort((a, b) => {
                    const ta = (a.first_login_at || a.last_seen) ? new Date(a.first_login_at || a.last_seen).getTime() : 0;
                    const tb = (b.first_login_at || b.last_seen) ? new Date(b.first_login_at || b.last_seen).getTime() : 0;
                    if (ta && !tb) return -1;
                    if (!ta && tb) return 1;
                    if (ta !== tb) return tb - ta;
                    return String(a.nama || '').localeCompare(String(b.nama || ''));
                });
                tbodyMasuk.innerHTML = urutMasuk.map((u, idx) => {
                    const waktuPertama = formatWaktuAksesIndo(u.first_login_at || u.last_seen);
                    const infoDev = u.device_info
                        ? (u.device_info + (u.device_uid ? ' • ' + String(u.device_uid).slice(-5) : ''))
                        : (u.device_uid ? ('Terikat (' + String(u.device_uid).slice(-5) + ')') : (u.role === 'owner' && waktuPertama ? 'Multi Perangkat' : '-'));
                    const badgeWaktu = waktuPertama
                        ? '<span class="text-[10.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-full tabular-nums">' + waktuPertama + '</span>'
                        : '<span class="text-[10px] font-semibold text-slate-400">Belum masuk</span>';
                    return '<tr class="hover:bg-slate-50/80 transition-colors">'
                        + '<td class="px-3 py-2 text-center text-slate-400 font-medium tabular-nums">' + (idx + 1) + '</td>'
                        + '<td class="px-3 py-2 font-bold text-slate-800 whitespace-nowrap">' + escapeHTML(u.nama || '-') + '</td>'
                        + '<td class="px-3 py-2 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-black tracking-wider">' + escapeHTML(u.kode_akses || '-') + '</span></td>'
                        + '<td class="px-3 py-2 text-[10.5px] font-semibold text-slate-600 whitespace-nowrap">' + escapeHTML(infoDev) + '</td>'
                        + '<td class="px-3 py-2 text-right whitespace-nowrap">' + badgeWaktu + '</td>'
                        + '</tr>';
                }).join('');
            }

            if (list.length === 0) {
                wadah.innerHTML = `<div class="py-12 text-center text-slate-400 font-bold text-sm">Belum ada ID karyawan. Klik "+ Tambah ID & Nama".</div>`;
                return;
            }

            wadah.innerHTML = list.map(u => {
                const isOwn = u.role === 'owner';
                const idSafe = String(u.kode_akses).replace(/[^a-zA-Z0-9_-]/g, '');
                const kodeEnc = encodeURIComponent(u.kode_akses).replace(/'/g, '%27');
                const menuObj = u.izin_menu || {};
                const aksiObj = u.izin_aksi || {};
                const statusPerangkat = u.device_uid
                    ? `<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200"><i class="fa-solid fa-mobile-screen-button mr-1"></i>Terikat (${String(u.device_uid).slice(-5)})</span>`
                    : `<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-100 text-slate-500 border border-slate-200">Belum Dipakai</span>`;

                const menuChips = DAFTAR_MENU_AKSES.map(m => {
                    const checked = (isOwn || menuObj[m.key] === true || m.key === 'pengaturan') ? 'checked' : '';
                    const dis = (isOwn || m.key === 'pengaturan') ? 'disabled' : '';
                    return `
                    <label class="${dis ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}">
                        <input type="checkbox" data-menu="${m.key}" ${checked} ${dis} class="peer sr-only">
                        <div class="h-8 px-2.5 rounded-full border border-slate-200 bg-white text-slate-500 text-[10.5px] font-bold flex items-center justify-center text-center transition-all peer-checked:bg-gradient-to-r peer-checked:from-indigo-600 peer-checked:to-blue-500 peer-checked:text-white peer-checked:border-transparent peer-checked:shadow-sm select-none">
                            ${m.label}
                        </div>
                    </label>`;
                }).join('');

                const aksiChips = DAFTAR_AKSI_AKSES.map(ak => {
                    const checked = (isOwn || aksiObj[ak.key] === true) ? 'checked' : '';
                    const dis = isOwn ? 'disabled' : '';
                    return `
                    <label class="${dis ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}">
                        <input type="checkbox" data-aksi="${ak.key}" ${checked} ${dis} class="peer sr-only">
                        <div class="h-8 px-2.5 rounded-full border border-slate-200 bg-white text-slate-500 text-[10.5px] font-bold flex items-center justify-center text-center transition-all peer-checked:bg-gradient-to-r peer-checked:from-emerald-600 peer-checked:to-teal-500 peer-checked:text-white peer-checked:border-transparent peer-checked:shadow-sm select-none">
                            ${ak.label}
                        </div>
                    </label>`;
                }).join('');

                return `
                <div id="card-akses-${idSafe}" class="bg-white/85 backdrop-blur-md p-4 md:p-5 rounded-[1.8rem] border border-white shadow-[0_6px_24px_rgba(0,0,0,0.04)] space-y-4">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                        <div class="flex items-start gap-3 min-w-0">
                            <div class="w-10 h-10 rounded-full ${isOwn ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'} flex items-center justify-center font-black text-sm shrink-0">
                                ${(u.nama || '?').charAt(0).toUpperCase()}
                            </div>
                            <div class="min-w-0">
                                <div class="flex items-center gap-2 flex-wrap">
                                    <span class="font-black text-sm md:text-base text-slate-800">${escapeHTML(u.nama)}</span>
                                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 tracking-wider">${escapeHTML(u.kode_akses)}</span>
                                    ${isOwn ? '<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-800 uppercase">Owner</span>' : ''}
                                </div>
                                <div class="flex items-center gap-2 flex-wrap mt-1">
                                    <span class="text-[11px] font-semibold text-slate-500">${escapeHTML(u.jabatan || '-')}</span>
                                    <span class="text-slate-300">•</span>
                                    ${statusPerangkat}
                                </div>
                            </div>
                        </div>

                        <div class="flex items-center gap-2 flex-wrap">
                            ${(!isOwn && u.device_uid) ? `
                                <button type="button" data-kode="${escapeHTML(kodeEnc)}" data-nama="${escapeHTML(u.nama || '')}" onclick="lepasPerangkatAkses(this.dataset.kode, this.dataset.nama)" class="h-8 px-3 rounded-full bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white border border-amber-200 hover:border-transparent text-[10px] font-black transition-all active:scale-95 flex items-center gap-1">
                                    <i class="fa-solid fa-link-slash"></i> Lepas Perangkat
                                </button>` : ''}
                            ${!isOwn ? `
                                <label class="inline-flex items-center gap-1.5 cursor-pointer bg-slate-50 px-3 h-8 rounded-full border border-slate-200">
                                    <input type="checkbox" data-aktif="1" ${u.aktif !== false ? 'checked' : ''} class="accent-emerald-600 w-3.5 h-3.5 cursor-pointer">
                                    <span class="text-[10px] font-black text-slate-600 uppercase">Aktif</span>
                                </label>
                                <button type="button" data-kode="${escapeHTML(kodeEnc)}" data-nama="${escapeHTML(u.nama || '')}" onclick="hapusIDAkses(this.dataset.kode, this.dataset.nama)" title="Hapus ID" class="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-200 hover:border-transparent flex items-center justify-center text-xs transition-all active:scale-95">
                                    <i class="fa-solid fa-trash-can"></i>
                                </button>` : ''}
                        </div>
                    </div>

                    ${!isOwn ? `
                    <div class="space-y-3">
                        <div>
                            <div class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Izin Menu yang Bisa Diakses</div>
                            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">${menuChips}</div>
                        </div>
                        <div>
                            <div class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Izin Tombol & Aksi</div>
                            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">${aksiChips}</div>
                        </div>
                        <div class="flex justify-end pt-1">
                            <button type="button" onclick="simpanIzinKaryawan('${kodeEnc}', '${idSafe}')" class="px-5 h-9 rounded-full bg-slate-800 hover:bg-indigo-600 text-white font-black text-[10.5px] uppercase tracking-wider shadow-sm active:scale-95 transition-all flex items-center gap-1.5">
                                <i class="fa-solid fa-floppy-disk"></i> Simpan Izin
                            </button>
                        </div>
                    </div>` : `<div class="text-[11px] font-semibold text-indigo-600 bg-indigo-50/70 px-4 py-2.5 rounded-2xl border border-indigo-100"><i class="fa-solid fa-crown mr-1.5"></i> Akun Owner memiliki akses penuh ke seluruh menu (termasuk Dashboard Windows & Android) serta Kelola Akses Tim.</div>`}
                </div>`;
            }).join('');

            if (tampilNotif && typeof showToast === 'function') showToast('🔄 Daftar akses tersinkronisasi.');
        } catch (err) {
            wadah.innerHTML = `<div class="py-12 text-center text-rose-500 font-bold text-xs">Gagal memuat tabel akses_perangkat. Pastikan perintah SQL Supabase sudah dijalankan.</div>`;
        }
    };

    window.simpanIzinKaryawan = async function(kodeEnc, idSafe) {
        if (!window.cekIzinMenu('kelolaakses')) return;
        const kode = decodeURIComponent(kodeEnc);
        const card = document.getElementById(`card-akses-${idSafe}`);
        if (!card) return;

        const izin_menu = {};
        card.querySelectorAll('input[data-menu]').forEach(cb => { izin_menu[cb.dataset.menu] = cb.checked; });
        izin_menu.pengaturan = true;

        const izin_aksi = {};
        card.querySelectorAll('input[data-aksi]').forEach(cb => { izin_aksi[cb.dataset.aksi] = cb.checked; });

        const cbAktif = card.querySelector('input[data-aktif]');
        const aktif = cbAktif ? cbAktif.checked : true;

        try {
            const res = await (window.fetchDenganTimeout || fetch)(`${SUPABASE_URL}/rest/v1/akses_perangkat?kode_akses=eq.${encodeURIComponent(kode)}`, {
                method: 'PATCH',
                headers: headerAksesSupabase(),
                body: JSON.stringify({ izin_menu, izin_aksi, aktif, updated_at: new Date().toISOString() })
            });
            if (!res.ok) throw new Error();
            if (typeof showToast === 'function') showToast(`✅ Izin untuk ${kode} berhasil disimpan!`);
            window.renderKelolaAkses(false);
        } catch (e) {
            if (typeof showToast === 'function') showToast('❌ Gagal menyimpan izin.');
        }
    };

    window.lepasPerangkatAkses = async function(kodeEnc, nama) {
        if (!window.cekIzinMenu('kelolaakses')) return;
        const kode = decodeURIComponent(kodeEnc);
        if (!confirm(`Lepas ikatan perangkat untuk ${nama} (${kode})?\nPerangkat lama akan otomatis masuk Mode Baca Saja, dan ID ini bisa dipakai di perangkat baru.`)) return;

        try {
            const res = await (window.fetchDenganTimeout || fetch)(`${SUPABASE_URL}/rest/v1/akses_perangkat?kode_akses=eq.${encodeURIComponent(kode)}`, {
                method: 'PATCH',
                headers: headerAksesSupabase(),
                body: JSON.stringify({ device_uid: null, device_info: null, first_login_at: null, updated_at: new Date().toISOString() })
            });
            if (!res.ok) throw new Error();
            if (typeof showToast === 'function') showToast(`🔓 Perangkat untuk ${nama} berhasil dilepas!`);
            window.renderKelolaAkses(false);
        } catch (e) {
            if (typeof showToast === 'function') showToast('❌ Gagal melepas perangkat.');
        }
    };

    window.hapusIDAkses = async function(kodeEnc, nama) {
        if (!window.cekIzinMenu('kelolaakses')) return;
        const kode = decodeURIComponent(kodeEnc);
        if (!confirm(`Hapus permanen ID "${kode}" (${nama})?`)) return;

        try {
            const res = await (window.fetchDenganTimeout || fetch)(`${SUPABASE_URL}/rest/v1/akses_perangkat?kode_akses=eq.${encodeURIComponent(kode)}`, {
                method: 'DELETE',
                headers: headerAksesSupabase()
            });
            if (!res.ok) throw new Error();
            if (typeof showToast === 'function') showToast(`🗑️ ID ${kode} berhasil dihapus.`);
            window.renderKelolaAkses(false);
        } catch (e) {
            if (typeof showToast === 'function') showToast('❌ Gagal menghapus ID.');
        }
    };

    // =========================================================================
    // PENJAGAAN FUNGSI (SWITCH TAB, NAVIGASI HALAMAN, & AKSI)
    // =========================================================================
    function pasangPenjagaFungsi() {
        const bungkusAksi = (namaFn, izinKey, pesanTolak) => {
            const asli = window[namaFn];
            if (typeof asli !== 'function' || asli.__guardAkses) return;
            const baru = function(...args) {
                if (!window.cekIzinAksi(izinKey)) {
                    if (typeof showToast === 'function') showToast(pesanTolak);
                    return;
                }
                return asli.apply(this, args);
            };
            baru.__guardAkses = true;
            window[namaFn] = baru;
        };

        const asliSubmitOrder = window.handleOrderSubmit;
        if (typeof asliSubmitOrder === 'function' && !asliSubmitOrder.__guardAkses) {
            const baruSubmitOrder = function(...args) {
                const formOrder = document.getElementById('form-order');
                const sedangEdit = Boolean(formOrder && String(formOrder.dataset.editMode || '').trim());
                const bolehSimpan = sedangEdit
                    ? (window.cekIzinAksi('edit_order') || window.cekIzinAksi('simpan_order'))
                    : window.cekIzinAksi('simpan_order');
                if (!bolehSimpan) {
                    if (typeof showToast === 'function') showToast(sedangEdit ? '⛔ ID Anda tidak memiliki izin mengedit pesanan.' : '⛔ ID Anda tidak memiliki izin input/simpan pesanan.');
                    return;
                }
                return asliSubmitOrder.apply(this, args);
            };
            baruSubmitOrder.__guardAkses = true;
            window.handleOrderSubmit = baruSubmitOrder;
        }
        bungkusAksi('editOrderan', 'edit_order', '⛔ ID Anda tidak memiliki izin mengedit pesanan.');
        bungkusAksi('hapusSatuCustomer', 'hapus_data', '⛔ ID Anda tidak memiliki izin menghapus data.');
        bungkusAksi('hapusSatuItem', 'hapus_data', '⛔ ID Anda tidak memiliki izin menghapus item.');
        bungkusAksi('hapusSarimbitTerpilih', 'hapus_data', '⛔ ID Anda tidak memiliki izin menghapus koleksi.');
        bungkusAksi('updateDataDirect', 'kelola_keuangan', '⛔ ID Anda tidak memiliki izin mengubah ongkir/kurir.');
        bungkusAksi('simpanPembayaranSlip', 'kelola_keuangan', '⛔ ID Anda tidak memiliki izin mengubah pembayaran.');
        bungkusAksi('handleMasterSubmit', 'kelola_master', '⛔ ID Anda tidak memiliki izin mengubah Master Barang.');
        bungkusAksi('importMasterExcel', 'kelola_master', '⛔ ID Anda tidak memiliki izin impor Master Barang.');
        bungkusAksi('setorSemuaFilter', 'setor_rekap', '⛔ ID Anda tidak memiliki izin setor barang.');
        bungkusAksi('bukaModalCeklis', 'ceklis_pabrik', '⛔ ID Anda tidak memiliki izin ceklis pabrik.');
        const asliHubungiWA = window.hubungiWA;
        if (typeof asliHubungiWA === 'function' && !asliHubungiWA.__guardAkses) {
            const baruWA = function(...args) {
                if (window.isModeBacaSaja()) {
                    if (typeof showToast === 'function') showToast('⛔ Klik WhatsApp tidak tersedia pada Mode Baca Saja.');
                    return;
                }
                return asliHubungiWA.apply(this, args);
            };
            baruWA.__guardAkses = true;
            window.hubungiWA = baruWA;
        }
        bungkusAksi('simpanSetoranLokal', 'setor_rekap', '⛔ ID Anda tidak memiliki izin mengubah setoran.');
        bungkusAksi('arsipPerSarimbit', 'arsip', '⛔ ID Anda tidak memiliki izin mengarsipkan data.');

        const asliSwitch = window.switchTab;
        if (typeof asliSwitch === 'function' && !asliSwitch.__guardAkses) {
            const baruSwitch = function(t, opsi) {
                const sedangEditOrder = t === 'order' && Boolean(document.getElementById('form-order')?.dataset?.editMode && String(document.getElementById('form-order').dataset.editMode).trim()) && window.cekIzinAksi('edit_order');
                if (!sedangEditOrder && !window.cekIzinMenu(t)) {
                    if (typeof showToast === 'function') showToast('⛔ Menu ini tidak tersedia untuk ID akses Anda.');
                    return;
                }
                const hasil = asliSwitch.call(this, t, opsi);
                if (t === 'kelolaakses') setTimeout(() => window.renderKelolaAkses(false), 80);
                return hasil;
            };
            baruSwitch.__guardAkses = true;
            window.switchTab = baruSwitch;
        }

        const asliPindah = window.pindahHalaman;
        if (typeof asliPindah === 'function' && !asliPindah.__guardAkses) {
            const petaUrl = { 'index.html': 'order', 'master-barang.html': 'master', 'rekap-barang.html': 'rekap', 'rincian-customer.html': 'slip', 'unduh-nota.html': 'unduhnota', 'sumber.html': 'dashboardsumber', 'log-aktivitas.html': 'notif', 'pengaturan.html': 'pengaturan', 'kelola-akses.html': 'kelolaakses', 'dashboard.html': 'dashboard', 'logistik.html': 'logistik', 'resi-marketplace.html': 'resimarketplace', 'pembukuan.html': 'pembukuan', 'datadouble.html': 'datadouble', 'stok-sacha.html': 'stoksacha' };
            const baruPindah = function(url) {
                const key = petaUrl[url];
                if (key && !window.cekIzinMenu(key)) {
                    if (typeof showToast === 'function') showToast('⛔ Halaman ini tidak tersedia untuk ID akses Anda.');
                    return;
                }
                return asliPindah.call(this, url);
            };
            baruPindah.__guardAkses = true;
            window.pindahHalaman = baruPindah;
        }
    }

    document.addEventListener('DOMContentLoaded', async () => {
        /* GUARD_MAIN_KELOLA_AKSES */
        const _m = document.querySelector("main"), _p = document.getElementById("page-kelolaakses");
        if (_m && _p && _p.parentElement !== _m) _m.appendChild(_p);
        pasangPenjagaFungsi();
        window.terapkanHakAksesKeUI();

        const kodeTersimpan = localStorage.getItem('sarimbit_akses_kode');
        const _dalamIframeBoot = (function () { try { return window.self !== window.top; } catch (e) { return false; } })();
        if (!kodeTersimpan) {
            // Baru pertama kali buka dengan sistem ID Akses -> tahan kotak ketik manual sampai preload 5 menu selesai
            simpanSesiAkses(PROFIL_BACA_SAJA);
            if (!_dalamIframeBoot) {
                const btnTutup = document.getElementById('btn-tutup-modal-akses');
                if (btnTutup) btnTutup.classList.add('hidden');
                const tampilkanModalLoginAwal = () => {
                    if (localStorage.getItem('sarimbit_akses_kode')) return;
                    if (typeof window.terapkanHakAksesKeUI === 'function') window.terapkanHakAksesKeUI();
                    document.getElementById('modalNamaPerangkat')?.classList.remove('hidden');
                    setTimeout(() => document.getElementById('inputNamaPerangkat')?.focus(), 80);
                };
                if (window.__hmrBootPreloadPending) {
                    window.addEventListener('hmr-boot-preload-done', () => setTimeout(tampilkanModalLoginAwal, 120), { once: true });
                } else {
                    setTimeout(tampilkanModalLoginAwal, 400);
                }
            }
        } else if (!_dalamIframeBoot) {
            // Verifikasi diam-diam ke Supabase hanya dari top window (hindari request berulang di setiap iframe / LRU=1)
            const res = await window.verifikasiIDAkses(kodeTersimpan, false);
            if (!res.ok && !res.offline && typeof showToast === 'function') {
                showToast('⚠️ ' + res.pesan);
            }
        }
    });

    // Verifikasi ulang otomatis saat internet baru menyala kembali (hanya top window)
    window.addEventListener('online', () => {
        try { if (window.self !== window.top) return; } catch (e) { return; }
        const kode = localStorage.getItem('sarimbit_akses_kode');
        if (kode) window.verifikasiIDAkses(kode, false);
    });

    // Listener global saat Service Worker baru aktif: bersihkan sisa cache lama & beri notifikasi singkat
    // Pengaman: JANGAN pernah memicu location.reload() dari controllerchange/HMR_SW_UPDATED (terutama di iframe & localhost)
    if ('serviceWorker' in navigator && !window.__hmrSwMsgListenerBound) {
        window.__hmrSwMsgListenerBound = true;
        const _isLocalSw = /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname || '');
        const _dalamIframeSw = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
        if (!_dalamIframeSw && _isLocalSw) {
            navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister().catch(() => {}))).catch(() => {});
        }
        navigator.serviceWorker.addEventListener('message', (ev) => {
            try {
                if (_dalamIframeSw) return;
                const data = ev && ev.data;
                if (!data || data.type !== 'HMR_SW_UPDATED') return;
                const activeCache = String(data.cacheName || '').trim();
                if (activeCache && typeof caches !== 'undefined' && typeof caches.keys === 'function') {
                    caches.keys().then((ks) => Promise.all(ks.map((k) => (k !== activeCache ? caches.delete(k).catch(() => {}) : null)))).catch(() => {});
                }
                if (!_isLocalSw && window.__hmrLastSwToast !== activeCache) {
                    window.__hmrLastSwToast = activeCache;
                    if (typeof showToast === 'function') showToast('✨ Versi terbaru aktif — cache lama dibersihkan.');
                }
            } catch (eSwMsg) {}
        });
    }
})();

