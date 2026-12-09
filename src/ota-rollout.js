(function () {
  var SUPA_URL = 'https://dhrnbqitaxykmufucucv.supabase.co';
  var SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRocm5icWl0YXh5a211ZnVjdWN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxMDI0NzcsImV4cCI6MjA5MzY3ODQ3N30.d88hqsXgANLqvtgr3boAEEYTr5u-Pl0jYb452NCWr5U';
  var BASE = 'https://ashafofficial.github.io/RekapApp/';
  var daftarID = [];

  function xhrReq(method, url, body, headers) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open(method, url, true);
      x.timeout = 12000;
      if (headers) Object.keys(headers).forEach(function (k) { x.setRequestHeader(k, headers[k]); });
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) {
          try { resolve(x.responseText ? JSON.parse(x.responseText) : null); } catch (e) { resolve(null); }
        } else reject(new Error('HTTP ' + x.status));
      };
      x.onerror = function () { reject(new Error('Jaringan terputus')); };
      x.ontimeout = function () { reject(new Error('Timeout')); };
      x.send(body ? JSON.stringify(body) : null);
    });
  }

  function hdrSupa(extra) {
    var h = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json', 'x-sacha-token': localStorage.getItem('sarimbit_vip_token') || 'TIDAK-ADA-SERTIFIKAT' };
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }

  function isRowOwner(r) {
    return String(r.role || '').trim().toLowerCase() === 'owner' || /^hmr01rahman$/i.test(String(r.kode_akses || '').trim());
  }

  function getRowBeta(r) {
    if (isRowOwner(r)) return true;
    var ia = r.izin_aksi;
    if (Array.isArray(ia)) return ia.indexOf('ota_beta') !== -1;
    return !!(ia && typeof ia === 'object' && ia.ota_beta === true);
  }

  function buatModalRollout() {
    var m = document.getElementById('modalKelolaPembaruanOTA');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'modalKelolaPembaruanOTA';
    m.className = 'hidden fixed inset-0 z-[150] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center px-4';
    m.onclick = function (e) { if (e.target === m) m.classList.add('hidden'); };
    m.innerHTML =
      '<div class="ios-glass bg-white/95 rounded-[2rem] w-full max-w-lg shadow-2xl border border-white flex flex-col max-h-[86vh] overflow-hidden">' +
        '<div class="px-5 py-4 border-b border-slate-200/70 flex items-center justify-between">' +
          '<div class="flex items-center gap-2.5">' +
            '<span class="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-sm shadow"><i class="fa-solid fa-cloud-arrow-up"></i></span>' +
            '<div><h3 class="font-black text-base text-slate-800 leading-tight">Kelola Pembaruan Tim</h3><p class="text-[10px] font-bold text-slate-500">Pilih ID yang boleh menerima versi pengujian terbaru</p></div>' +
          '</div>' +
          '<button type="button" onclick="document.getElementById(\'modalKelolaPembaruanOTA\').classList.add(\'hidden\')" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center text-xs"><i class="fa-solid fa-xmark font-bold"></i></button>' +
        '</div>' +
        '<div class="p-4 overflow-y-auto custom-scrollbar space-y-3.5 flex-1">' +
          '<div id="ota-info-jalur-box" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left"></div>' +
          '<div class="flex flex-wrap items-center justify-between gap-2 pt-1">' +
            '<span id="ota-count-terpilih" class="text-[10px] font-black uppercase tracking-wider text-slate-500">Memuat daftar ID...</span>' +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" id="btn-ota-pilih-owner" class="h-7 px-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-black">Owner Saja</button>' +
              '<button type="button" id="btn-ota-pilih-semua" class="h-7 px-3 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-700 text-[10px] font-black">Pilih Semua ID</button>' +
            '</div>' +
          '</div>' +
          '<div id="ota-list-id-rollout" class="space-y-2"></div>' +
        '</div>' +
        '<div class="p-4 border-t border-slate-200/70 flex flex-col sm:flex-row gap-2">' +
          '<button type="button" id="btn-ota-cek-owner" class="h-10 px-4 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-[11px] flex items-center justify-center gap-1.5"><i class="fa-solid fa-flask"></i> Cek Update Sekarang</button>' +
          '<button type="button" id="btn-ota-simpan-rollout" class="flex-1 h-10 px-5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5"><i class="fa-solid fa-check"></i> Simpan Pilihan ID</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    document.getElementById('btn-ota-pilih-semua').onclick = function () {
      m.querySelectorAll('input.chk-ota-id:not(:disabled)').forEach(function (c) { c.checked = true; });
      updateCounter();
    };
    document.getElementById('btn-ota-pilih-owner').onclick = function () {
      m.querySelectorAll('input.chk-ota-id:not(:disabled)').forEach(function (c) { c.checked = false; });
      updateCounter();
    };
    document.getElementById('btn-ota-cek-owner').onclick = function () {
      m.classList.add('hidden');
      if (typeof window.cekUpdateAplikasi === 'function') window.cekUpdateAplikasi(true);
    };
    document.getElementById('btn-ota-simpan-rollout').onclick = simpanRollout;
    return m;
  }

  function updateCounter() {
    var m = document.getElementById('modalKelolaPembaruanOTA');
    var el = document.getElementById('ota-count-terpilih');
    if (!m || !el) return;
    var tot = m.querySelectorAll('input.chk-ota-id').length;
    var chk = m.querySelectorAll('input.chk-ota-id:checked').length;
    el.textContent = chk + ' dari ' + tot + ' ID di Jalur Pembaruan';
  }

  async function simpanRollout() {
    var btn = document.getElementById('btn-ota-simpan-rollout');
    var m = document.getElementById('modalKelolaPembaruanOTA');
    if (!btn || !m) return;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Menyimpan...';
    try {
      var berubah = 0;
      for (var i = 0; i < daftarID.length; i++) {
        var r = daftarID[i];
        if (isRowOwner(r)) continue;
        var inp = m.querySelector('input.chk-ota-id[data-kode="' + r.kode_akses + '"]');
        if (!inp) continue;
        var baru = !!inp.checked;
        if (baru === getRowBeta(r)) continue;
        var iaBaru;
        if (Array.isArray(r.izin_aksi)) {
          iaBaru = r.izin_aksi.filter(function (x) { return x !== 'ota_beta'; });
          if (baru) iaBaru.push('ota_beta');
        } else {
          iaBaru = Object.assign({}, (r.izin_aksi && typeof r.izin_aksi === 'object') ? r.izin_aksi : {});
          iaBaru.ota_beta = baru;
        }
        await xhrReq('PATCH', SUPA_URL + '/rest/v1/akses_perangkat?kode_akses=eq.' + encodeURIComponent(r.kode_akses), { izin_aksi: iaBaru }, hdrSupa({ Prefer: 'return=minimal' }));
        r.izin_aksi = iaBaru;
        berubah++;
      }
      if (typeof showToast === 'function') showToast(berubah ? ('✅ Pembaruan diatur untuk ' + berubah + ' ID!') : 'ℹ️ Tidak ada perubahan pilihan ID.');
      m.classList.add('hidden');
    } catch (e) {
      if (typeof showToast === 'function') showToast('❌ Gagal menyimpan: ' + e.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Simpan Pilihan ID';
    }
  }

  window.bukaModalKelolaPembaruanOTA = async function () {
    var m = buatModalRollout();
    var boxInfo = document.getElementById('ota-info-jalur-box');
    var boxList = document.getElementById('ota-list-id-rollout');
    m.classList.remove('hidden');
    boxInfo.innerHTML = '<div class="col-span-2 py-3 text-center text-xs font-bold text-slate-400">Memeriksa versi server...</div>';
    boxList.innerHTML = '<div class="py-8 text-center text-xs font-bold text-slate-400">Memuat daftar ID dari Supabase...</div>';

    var [sInfo, bInfo, rows] = await Promise.all([
      xhrReq('GET', BASE + 'version.json?t=' + Date.now()).catch(function () { return null; }),
      xhrReq('GET', BASE + 'beta/version.json?t=' + Date.now()).catch(function () { return null; }),
      xhrReq('GET', SUPA_URL + '/rest/v1/akses_perangkat?select=kode_akses,nama,jabatan,role,aktif,izin_aksi&order=nama.asc', null, hdrSupa()).catch(function () { return null; })
    ]);

    var sama = sInfo && bInfo && sInfo.commit === bInfo.commit;
    boxInfo.innerHTML =
      '<div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">' +
        '<div class="text-[9px] font-black uppercase tracking-wider text-slate-500">Jalur Stabil (Default Tim)</div>' +
        '<div class="text-xs font-black text-slate-800 mt-0.5">' + (sInfo ? ('v' + sInfo.appVersion + ' (' + sInfo.commit + ')') : 'Belum tersedia') + '</div>' +
        '<div class="text-[10px] font-semibold text-slate-500 truncate mt-0.5">' + (sInfo ? sInfo.notes : '-') + '</div>' +
      '</div>' +
      '<div class="p-3 rounded-2xl ' + (sama ? 'bg-blue-50/70 border-blue-200/80' : 'bg-emerald-50/80 border-emerald-200/90') + ' border">' +
        '<div class="text-[9px] font-black uppercase tracking-wider ' + (sama ? 'text-blue-600' : 'text-emerald-700') + '">' + (sama ? 'Pengujian (Sama dgn Stabil)' : 'Update Baru Siap Dibagikan') + '</div>' +
        '<div class="text-xs font-black text-slate-800 mt-0.5">' + (bInfo ? ('v' + bInfo.appVersion + ' (' + bInfo.commit + ')') : 'Belum tersedia') + '</div>' +
        '<div class="text-[10px] font-semibold text-slate-600 truncate mt-0.5">' + (bInfo ? bInfo.notes : '-') + '</div>' +
      '</div>';

    if (!Array.isArray(rows)) {
      boxList.innerHTML = '<div class="py-6 text-center text-xs font-bold text-rose-500">Gagal memuat daftar ID. Pastikan sinyal aktif.</div>';
      return;
    }
    daftarID = rows;
    boxList.innerHTML = rows.map(function (r) {
      var own = isRowOwner(r), cek = getRowBeta(r);
      return '<label class="flex items-center justify-between gap-3 p-3 rounded-2xl border ' + (own ? 'bg-indigo-50/70 border-indigo-200/80' : 'bg-white border-slate-200/80 hover:border-emerald-300 cursor-pointer') + '">' +
        '<div class="min-w-0">' +
          '<div class="flex items-center gap-1.5"><span class="text-xs font-black text-slate-800 truncate">' + (r.nama || r.kode_akses) + '</span>' +
          (own ? '<span class="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[8.5px] font-black uppercase">Owner</span>' : '') +
          (r.aktif === false ? '<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 text-[8.5px] font-black uppercase">Nonaktif</span>' : '') +
          '</div>' +
          '<div class="text-[10px] font-bold text-slate-400 truncate">' + r.kode_akses + (r.jabatan ? ' • ' + r.jabatan : '') + '</div>' +
        '</div>' +
        '<div class="flex items-center gap-2 shrink-0">' +
          '<span class="text-[9.5px] font-black ' + (cek ? 'text-emerald-600' : 'text-slate-400') + '">' + (own ? 'Uji Utama' : (cek ? 'Update Baru' : 'Stabil')) + '</span>' +
          '<input type="checkbox" class="chk-ota-id w-4 h-4 accent-emerald-600 cursor-pointer" data-kode="' + r.kode_akses + '" ' + (cek ? 'checked ' : '') + (own ? 'disabled' : '') + '>' +
        '</div>' +
      '</label>';
    }).join('');
    boxList.querySelectorAll('input.chk-ota-id').forEach(function (c) { c.onchange = updateCounter; });
    updateCounter();
  };
})();
