(function () {
  var KEY_STORE = 'sarimbit_gemini_api_key';
  var MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
  var activeModel = MODELS[0];

  window.getGeminiApiKey = function () { return String(localStorage.getItem(KEY_STORE) || '').trim(); };
  window.isGeminiVisionAktif = function () { return navigator.onLine && window.getGeminiApiKey().length > 15; };

  function kompresKeBase64(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height, max = 1024;
        if (w > h && w > max) { h = Math.round(h * max / w); w = max; }
        else if (h >= w && h > max) { w = Math.round(w * max / h); h = max; }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve((c.toDataURL('image/jpeg', 0.78).split(',')[1]) || '');
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(''); };
      img.src = url;
    });
  }

  function xhrPost(url, payload) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('POST', url, true);
      x.timeout = 22000;
      x.setRequestHeader('Content-Type', 'application/json');
      x.onload = function () {
        var json = null;
        try { json = JSON.parse(x.responseText); } catch (e) {}
        resolve({ status: x.status, json: json });
      };
      x.onerror = function () { reject(new Error('Jaringan terputus')); };
      x.ontimeout = function () { reject(new Error('Timeout AI')); };
      x.send(JSON.stringify(payload));
    });
  }

  function susunDaftarCustomer(srmAktif) {
    var all = typeof window.getLogistikGroups === 'function' ? (window.getLogistikGroups() || []) : [];
    var f = String(srmAktif || '').trim().toLowerCase();
    var list = f ? all.filter(function (g) {
      return (g.items || []).some(function (i) { return String(i.sarimbit || '').trim().toLowerCase() === f; });
    }) : all;
    if (!list.length) list = all;
    return list.slice(0, 400).map(function (g) {
      var tel = String(g.telepon || '').replace(/\D/g, '').slice(-8);
      var alm = String(g.alamat || '').replace(/\s+/g, ' ').trim().slice(0, 42);
      return String(g.idCustomer) + '|' + String(g.customer || '').trim() + '|' + tel + '|' + alm;
    }).join('\n');
  }

  window.bacaResiDenganGeminiAI = async function (file, srmAktif, noResiBarcode) {
    var key = window.getGeminiApiKey();
    if (!key || !navigator.onLine) return null;
    var b64 = await kompresKeBase64(file);
    if (!b64) return null;

    var daftar = susunDaftarCustomer(srmAktif);
    var prompt =
      'Baca foto resi/label paket Indonesia ini. Fokus HANYA pada PENERIMA (Tujuan/Kepada/Receiver). ' +
      'ABAIKAN pengirim (HABIBACOLLECTIONS, MASARA.HIJAB, 082123846261, 082320419977).\n' +
      (noResiBarcode ? ('Barcode terbaca: ' + noResiBarcode + '\n') : '') +
      'Cocokkan penerima dengan DAFTAR CUSTOMER (format ID|NAMA|8DIGIT_HP|ALAMAT):\n' + daftar + '\n\n' +
      'Balas HANYA JSON murni:\n' +
      '{"penerima":"","telepon":"","alamat":"","noResi":"","matchedId":"","confidence":"high|medium|low","catatan":""}\n' +
      'Aturan: matchedId wajib ID persis dari daftar jika yakin cocok (nama/HP/alamat), kosongkan jika tidak ada yang cocok.';

    var payload = {
      contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
    };

    var urutan = [activeModel].concat(MODELS.filter(function (m) { return m !== activeModel; }));
    for (var i = 0; i < urutan.length; i++) {
      var mdl = urutan[i];
      try {
        var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + mdl + ':generateContent?key=' + encodeURIComponent(key);
        var res = await xhrPost(url, payload);
        if (res.status === 404) continue;
        if (res.status === 400 || res.status === 401 || res.status === 403) {
          if (typeof showToast === 'function') showToast('⚠️ Kunci API Gemini tidak valid. Cek tombol Kunci AI.', 'error');
          return null;
        }
        if (res.status === 429) {
          if (typeof showToast === 'function') showToast('⚠️ Batas sementara AI tercapai, memakai OCR lokal.', 'error');
          return null;
        }
        if (res.status >= 200 && res.status < 300 && res.json) {
          activeModel = mdl;
          var txt = res.json.candidates && res.json.candidates[0] && res.json.candidates[0].content && res.json.candidates[0].content.parts && res.json.candidates[0].content.parts[0] && res.json.candidates[0].content.parts[0].text;
          if (!txt) return null;
          var obj = JSON.parse(String(txt).replace(/```json|```/gi, '').trim());
          return {
            ok: true,
            penerima: String(obj.penerima || '').trim(),
            telepon: String(obj.telepon || '').trim(),
            alamat: String(obj.alamat || '').trim(),
            noResi: String(obj.noResi || '').trim().toUpperCase(),
            matchedId: String(obj.matchedId || '').trim(),
            confidence: String(obj.confidence || 'medium').toLowerCase(),
            catatan: String(obj.catatan || '').trim()
          };
        }
      } catch (e) { return null; }
    }
    return null;
  };

  window.jalankanAIVisionItem = async function (item, getGroups, hitungBeratKg, cariKecocokanCustomer) {
    var srmAktif = document.getElementById('batch-resi-filter-srm')?.value || '';
    var aiRes = await window.bacaResiDenganGeminiAI(item.file, srmAktif, item.noResi);
    if (!aiRes || !aiRes.ok) return false;
    if (!item.noResi && aiRes.noResi) { item.noResi = aiRes.noResi; item.resiSource = 'ai'; }
    var teksAI = [aiRes.penerima, aiRes.telepon, aiRes.alamat, aiRes.noResi].filter(Boolean).join('\n');
    item.ocrText = teksAI;
    var hasilAI = cariKecocokanCustomer(teksAI, srmAktif, item.noResi);
    item.saran = hasilAI.saran;
    item.ocrSnippet = aiRes.penerima ? ('AI: ' + aiRes.penerima + (aiRes.telepon ? ' • ' + aiRes.telepon : '')) : (hasilAI.cuplikan || '');
    var aiGrp = aiRes.matchedId ? getGroups().find(function (g) { return String(g.idCustomer) === String(aiRes.matchedId); }) : null;
    if (!item.selectedId && aiGrp && aiRes.confidence !== 'low') {
      item.selectedId = String(aiGrp.idCustomer);
      item.selectedGroup = aiGrp;
      item.berat = hitungBeratKg(aiGrp);
      item.matchReason = '✨ AI Vision' + (aiRes.catatan ? ' (' + aiRes.catatan + ')' : '');
    } else if (!item.selectedId && hasilAI.auto) {
      item.selectedId = String(hasilAI.auto.idCustomer);
      item.selectedGroup = hasilAI.auto;
      item.berat = hitungBeratKg(hasilAI.auto);
      item.matchReason = '✨ AI • ' + (hasilAI.alasan || 'Cocok');
    } else if (!item.selectedId) {
      item.matchReason = hasilAI.saran.length ? 'AI: Perlu konfirmasi (pilih saran)' : ('AI: ' + (aiRes.penerima || 'Pilih customer manual'));
    }
    return true;
  };

  function buatModalKunci() {
    var m = document.getElementById('modalKunciAIVision');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'modalKunciAIVision';
    m.className = 'fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-sm hidden items-center justify-center px-4';
    m.onclick = function (e) { if (e.target === m) { m.classList.add('hidden'); m.classList.remove('flex'); } };
    m.innerHTML =
      '<div class="bg-white/95 backdrop-blur-2xl w-full max-w-sm rounded-[2rem] p-5 shadow-2xl border border-white space-y-4">' +
        '<div class="flex items-center justify-between border-b border-slate-100 pb-3">' +
          '<div class="flex items-center gap-2.5">' +
            '<span class="w-9 h-9 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm"><i class="fa-solid fa-wand-magic-sparkles"></i></span>' +
            '<div><h4 class="font-black text-sm text-slate-800">AI Vision (Gemini Flash)</h4><p class="text-[10px] font-bold text-slate-500">Deteksi penerima otomatis saat kirim banyak foto</p></div>' +
          '</div>' +
          '<button type="button" id="btn-tutup-ai-key" class="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xs cursor-pointer"><i class="fa-solid fa-xmark font-bold"></i></button>' +
        '</div>' +
        '<div class="space-y-2">' +
          '<label class="text-[10px] font-black text-slate-500 uppercase tracking-wider ml-2 block">Gemini API Key (Google AI Studio)</label>' +
          '<input type="password" id="input-gemini-api-key" autocomplete="off" placeholder="Tempel AIza... di sini" class="w-full h-11 px-4 rounded-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 text-xs font-bold text-slate-800 outline-none">' +
          '<p class="text-[10px] text-slate-400 font-medium px-2 leading-relaxed">Disimpan aman hanya di perangkat ini (tidak masuk GitHub). Kosongkan jika ingin kembali ke OCR lokal offline.</p>' +
        '</div>' +
        '<div class="flex gap-2">' +
          '<button type="button" id="btn-hapus-ai-key" class="h-10 px-4 rounded-full bg-rose-50 text-rose-600 font-bold text-xs cursor-pointer">Hapus</button>' +
          '<button type="button" id="btn-simpan-ai-key" class="flex-1 h-10 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-black text-xs uppercase tracking-wider shadow-md cursor-pointer">Simpan &amp; Aktifkan</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    document.getElementById('btn-tutup-ai-key').onclick = function () { m.classList.add('hidden'); m.classList.remove('flex'); };
    document.getElementById('btn-hapus-ai-key').onclick = function () {
      localStorage.removeItem(KEY_STORE);
      perbaruiSemuaTombolAI();
      m.classList.add('hidden'); m.classList.remove('flex');
      if (typeof showToast === 'function') showToast('ℹ️ Kunci AI dihapus. Kembali ke OCR lokal.', 'success');
    };
    document.getElementById('btn-simpan-ai-key').onclick = function () {
      var v = (document.getElementById('input-gemini-api-key').value || '').trim();
      if (v && v.length < 15) {
        if (typeof showToast === 'function') showToast('⚠️ Format API Key terlalu pendek.', 'error');
        return;
      }
      if (v) localStorage.setItem(KEY_STORE, v); else localStorage.removeItem(KEY_STORE);
      perbaruiSemuaTombolAI();
      m.classList.add('hidden'); m.classList.remove('flex');
      if (typeof showToast === 'function') showToast(v ? '✅ AI Vision (Gemini Flash) aktif!' : 'ℹ️ Mode OCR lokal aktif.', 'success');
    };
    return m;
  }

  window.bukaModalKunciAIVision = function () {
    var m = buatModalKunci();
    var inp = document.getElementById('input-gemini-api-key');
    if (inp) inp.value = window.getGeminiApiKey();
    m.classList.remove('hidden'); m.classList.add('flex');
  };

  function perbaruiSemuaTombolAI() {
    var aktif = window.getGeminiApiKey().length > 15;
    ['btn-header-ai-vision', 'btn-atur-ai-vision'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (!btn) return;
      btn.className = aktif
        ? 'h-10 px-3.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-all shadow-sm'
        : 'h-10 px-3.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-all shadow-sm';
      btn.innerHTML = aktif ? '<i class="fa-solid fa-wand-magic-sparkles"></i> AI Aktif' : '<i class="fa-solid fa-key"></i> Kunci AI';
    });
  }

  function pasangTombolAI() {
    var refBtn = document.querySelector('header [onclick*="ambilDataSupabase"]');
    if (refBtn && refBtn.parentElement && !document.getElementById('btn-header-ai-vision')) {
      var hb = document.createElement('button');
      hb.type = 'button';
      hb.id = 'btn-header-ai-vision';
      hb.onclick = window.bukaModalKunciAIVision;
      refBtn.parentElement.insertBefore(hb, refBtn);
    }
    var box = document.getElementById('modalBatchCustContent');
    if (box && !document.getElementById('btn-atur-ai-vision')) {
      var closeBtn = box.querySelector('button[onclick*="tutupModalBatchResiCust"]') || box.querySelector('button');
      if (closeBtn && closeBtn.parentElement) {
        var mb = document.createElement('button');
        mb.type = 'button';
        mb.id = 'btn-atur-ai-vision';
        mb.onclick = window.bukaModalKunciAIVision;
        closeBtn.parentElement.insertBefore(mb, closeBtn);
      }
    }
    perbaruiSemuaTombolAI();
  }

  function init() {
    pasangTombolAI();
    new MutationObserver(pasangTombolAI).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
