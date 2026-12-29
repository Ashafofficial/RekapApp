(function () {
  var isAndroid = /android/i.test(navigator.userAgent || '');
  if (isAndroid) document.documentElement.classList.add('is-logistik-android');
  var isDesk = function () { return !isAndroid && window.innerWidth >= 1024; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };
  var origRender = window.renderCards;
  var lastDesk = isDesk();

  function warnaTeksKurir(eks) {
    if (eks === 'BELUM DIPILIH' || eks === '-') return 'text-rose-600';
    if (eks.includes('JNT') || eks.includes('J&T')) return 'text-rose-600';
    if (eks.includes('JNE')) return 'text-blue-600';
    if (eks.includes('POS')) return 'text-orange-600';
    if (eks.includes('LION')) return 'text-violet-600';
    return 'text-slate-700';
  }

  function renderDesktopTable() {
    var box = document.getElementById('cardsContainer');
    var halBox = document.getElementById('pagination-logistik');
    if (!box) return;

    var allGroups = typeof window.getLogistikGroups === 'function' ? (window.getLogistikGroups() || []) : [];
    var q = (document.getElementById('searchInput')?.value || '').trim().toLowerCase();
    var f = (document.getElementById('filterSarimbit')?.value || '').trim().toLowerCase();

    var list = allGroups.filter(function (g) {
      var okQ = !q || (g.teksPencarian || '').includes(q);
      var okF = !f || (g.items || []).some(function (i) { return String(i.sarimbit || '').trim().toLowerCase() === f; });
      return okQ && okF;
    });

    if (!list.length) {
      box.innerHTML = '<div class="ld-glass-table text-center py-16"><i class="fa-solid fa-box-open text-4xl mb-3 text-slate-300"></i><p class="text-sm font-bold text-slate-500">Pesanan tidak ditemukan.</p></div>';
      if (halBox) halBox.innerHTML = '';
      return;
    }

    if (typeof window.currentPageLogistik === 'undefined') window.currentPageLogistik = 1;
    var perPage = 30, total = list.length, pages = Math.ceil(total / perPage);
    if (window.currentPageLogistik > pages) window.currentPageLogistik = pages;
    if (window.currentPageLogistik < 1) window.currentPageLogistik = 1;
    var start = (window.currentPageLogistik - 1) * perPage;
    var slice = list.slice(start, start + perPage);

    var rowsHtml = slice.map(function (g) {
      var id = g.idCustomer;
      var nama = esc(String(g.customer || 'Tanpa Nama').toUpperCase());
      var telp = esc(g.telepon || '-'), almt = esc(g.alamat || '-');
      var eksRaw = String(g.ekspedisi || 'BELUM DIPILIH').toUpperCase();
      var escJs = function (v) { return String(v || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r|\n/g, ' '); };
      var eksSafe = escJs(eksRaw), idSafe = escJs(id);
      var toko = String(g.toko || 'HABIBACOLLECTIONS').toUpperCase();
      var telpToko = toko === 'MASARA.HIJAB' ? '082123846261' : '082320419977';

      var gram = 0, pcs = 0;
      var itemsHtml = (g.items || []).map(function (it) {
        var qty = Number(it.jumlah || it.qty || it.quantity || 1);
        var brt = Number(it.berat || it.berat_gram || 0);
        gram += brt * qty;
        pcs += qty;
        var srm = String(it.sarimbit || '-').trim();
        var brg = String(it.barang || '-').trim();
        var varn = String(it.varian || it.warna || '-').trim();
        var sz = String(it.size || it.ukuran || '-').trim();
        return '<div class="flex items-center justify-between gap-2.5 px-3 py-2 rounded-2xl bg-white/85 border border-slate-200/70 shadow-[0_1px_4px_rgba(15,23,42,0.02)]">' +
          '<div class="min-w-0 flex-1">' +
            '<div class="flex items-start gap-2">' +
              '<span class="px-1.5 py-0.5 rounded-md bg-indigo-50/90 text-indigo-600 border border-indigo-200/70 text-[10px] font-medium shrink-0 tabular-nums">' + qty + 'x</span>' +
              '<span class="text-[11.5px] font-normal text-slate-700 leading-snug tracking-[0.01em] uppercase">' + esc(srm) + ' <span class="text-slate-400">-</span> ' + esc(brg) + '</span>' +
            '</div>' +
            '<div class="flex items-center gap-1.5 flex-wrap mt-1 pl-7">' +
              '<span class="px-2 py-0.5 rounded-full bg-slate-100/80 text-slate-600 border border-slate-200/60 text-[9.5px] font-normal uppercase">' + esc(varn) + '</span>' +
              '<span class="px-2 py-0.5 rounded-full bg-blue-50/70 text-blue-600 border border-blue-200/60 text-[9.5px] font-normal uppercase">SZ: ' + esc(sz) + '</span>' +
            '</div>' +
          '</div>' +
          '<span class="px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200/70 text-[10px] font-normal text-slate-500 whitespace-nowrap shrink-0 tabular-nums">' + (brt * qty) + 'g</span>' +
        '</div>';
      }).join('');

      var kg = (gram / 1000).toFixed(2);
      var scrollCls = (g.items || []).length > 5 ? 'max-h-[275px] overflow-y-auto pr-1 ld-items-scroll' : '';

      function slot(no, judul, tag, tipe, boxCls, numCls, galCls) {
        return '<div data-ld-drop-slot="1" data-idcust="' + esc(id) + '" data-tipe="' + esc(tipe) + '" data-eks="' + esc(eksRaw) + '" title="Klik Galeri atau tarik & lepas foto ke sini" class="ld-drop-slot flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border transition-all ' + boxCls + '">' +
          '<div class="flex items-center gap-2 min-w-0 pointer-events-none">' +
            '<span class="w-5 h-5 rounded-full inline-flex items-center justify-center text-[9.5px] font-black shrink-0 ' + numCls + '">' + no + '</span>' +
            '<div class="min-w-0 leading-tight">' +
              '<div class="text-[11px] font-bold text-slate-800 truncate">' + judul + '</div>' +
              '<div class="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">' + tag + ' · Drop Foto</div>' +
            '</div>' +
          '</div>' +
          '<label class="h-7 px-3.5 rounded-full border text-[10px] font-black uppercase tracking-wider cursor-pointer active:scale-95 transition-all inline-flex items-center gap-1.5 shadow-sm shrink-0 ' + galCls + '"><i class="fa-regular fa-image text-[10px]"></i> Galeri<input type="file" accept="image/*" class="hidden" onchange="prosesKirimTelegram(this,\'' + idSafe + '\',\'' + tipe + '\',\'' + eksSafe + '\')"></label>' +
        '</div>';
      }

      return '<tr class="hover:bg-white/60 transition-colors align-top">' +
        '<td class="p-0 align-top">' +
          '<div class="relative px-5 pt-8 pb-4">' +
            '<span class="absolute top-0 left-0 px-3 py-1 rounded-br-2xl bg-indigo-50 text-indigo-700 border-r border-b border-indigo-200/70 text-[9.5px] font-black uppercase tracking-wider">' + esc(toko) + '</span>' +
            '<div class="text-[13.5px] font-black text-slate-800 tracking-tight leading-snug mb-1.5">' + nama + '</div>' +
            '<div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10.5px] font-bold mb-2.5 tabular-nums"><i class="fa-brands fa-whatsapp text-emerald-500 text-xs"></i> ' + telp + '</div>' +
            '<div class="bg-white/80 border border-slate-200/70 rounded-2xl p-2.5 text-[11px] font-medium text-slate-600 leading-relaxed shadow-[0_1px_4px_rgba(15,23,42,0.03)]"><i class="fa-solid fa-location-dot text-rose-500 mr-1.5"></i>' + almt + '</div>' +
            '<div class="mt-2.5 space-y-0.5 text-[10.5px] leading-snug">' +
              '<div class="font-medium text-slate-500">Pengirim: <span class="text-slate-700 font-bold">' + esc(toko) + '</span> · ' + telpToko + '</div>' +
              '<div class="font-medium text-slate-500">Ekspedisi : <span class="font-black uppercase ' + warnaTeksKurir(eksRaw) + '">' + esc(eksRaw) + '</span></div>' +
            '</div>' +
          '</div>' +
        '</td>' +
        '<td class="px-4 py-4 antialiased" style="font-family: \'Inter\', \'Plus Jakarta Sans\', sans-serif;">' +
          '<div class="flex items-center justify-between gap-2 mb-2 px-1">' +
            '<span class="text-[10px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"><i class="fa-solid fa-shirt text-indigo-500"></i> Item Pesanan</span>' +
            '<div class="flex items-center gap-1.5">' +
              '<span class="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[10px] font-medium tabular-nums">' + pcs + ' Pcs</span>' +
              '<span class="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70 text-[10px] font-medium tabular-nums">Est. ' + kg + ' Kg</span>' +
            '</div>' +
          '</div>' +
          '<div class="space-y-1.5 ' + scrollCls + '">' + itemsHtml + '</div>' +
        '</td>' +
        '<td class="px-5 py-4 space-y-2.5">' +
          '<div class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-orange-50/90 to-amber-50/70 border border-orange-200/80 shadow-sm">' +
            '<div class="leading-tight">' +
              '<div class="text-[10px] font-black text-orange-700 uppercase tracking-wider">Berat Timbangan</div>' +
              '<div class="text-[9px] font-semibold text-orange-500 mt-0.5">Ubah jika meleset</div>' +
            '</div>' +
            '<div class="flex items-center bg-white rounded-full border border-orange-200 focus-within:border-orange-500 px-3 h-8 w-24 shadow-inner">' +
              '<input type="number" id="berat-aktual-' + esc(id) + '" value="' + kg + '" step="0.01" class="w-full bg-transparent text-right font-black text-orange-700 text-xs outline-none border-none p-0 tabular-nums">' +
              '<span class="text-[9.5px] font-black text-orange-400 ml-1">Kg</span>' +
            '</div>' +
          '</div>' +
          '<div class="space-y-2">' +
            slot(1, 'Cek Paket', 'Internal', 'CEK_PAKET', 'bg-blue-50/55 border-blue-200/70', 'bg-blue-100 text-blue-700', 'bg-white text-blue-700 border-blue-200 hover:bg-blue-600 hover:text-white hover:border-blue-600') +
            slot(2, 'Bukti Packing', 'Kurir', 'PACKING', 'bg-orange-50/55 border-orange-200/70', 'bg-orange-100 text-orange-700', 'bg-white text-orange-700 border-orange-200 hover:bg-orange-500 hover:text-white hover:border-orange-500') +
            slot(3, 'Bukti Resi', 'Internal', 'RESI', 'bg-emerald-50/55 border-emerald-200/70', 'bg-emerald-100 text-emerald-700', 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-600 hover:text-white hover:border-emerald-600') +
          '</div>' +
        '</td>' +
      '</tr>';
    }).join('');

    box.innerHTML =
      '<div class="ld-glass-table overflow-x-auto">' +
        '<table class="w-full text-sm text-left border-collapse min-w-[960px]">' +
          '<thead><tr class="bg-white/75 backdrop-blur-md border-b-2 border-slate-200/80 text-slate-500 uppercase text-[10px] tracking-wider font-bold">' +
            '<th class="px-5 py-3.5 w-[28%]">Data Pelanggan &amp; Pengirim</th>' +
            '<th class="px-4 py-3.5 w-[44%]">Rincian Orderan</th>' +
            '<th class="px-5 py-3.5 w-[28%]">Timbangan &amp; Upload Bukti</th>' +
          '</tr></thead>' +
          '<tbody class="divide-y divide-slate-200/80">' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>';

    if (typeof window.renderPaginationLogistik === 'function') window.renderPaginationLogistik(total, pages);
  }

  window.renderCards = function () {
    if (!isDesk()) return origRender ? origRender.apply(this, arguments) : undefined;
    return renderDesktopTable();
  };

  window.addEventListener('resize', function () {
    clearTimeout(window.__ldRT);
    window.__ldRT = setTimeout(function () {
      var nowDesk = isDesk();
      if (nowDesk !== lastDesk) {
        lastDesk = nowDesk;
        if (typeof window.renderCards === 'function') window.renderCards();
      }
    }, 120);
  });

  // Drag-and-drop foto langsung ke slot Cek Paket / Packing / Resi di Desktop (>= 1024px)
  document.addEventListener('dragover', function (ev) {
    if (!isDesk()) return;
    var slotEl = ev.target && ev.target.closest ? ev.target.closest('[data-ld-drop-slot="1"]') : null;
    if (!slotEl) return;
    ev.preventDefault();
    slotEl.classList.add('ring-2', 'ring-indigo-500', 'scale-[1.01]');
  });
  document.addEventListener('dragleave', function (ev) {
    var slotEl = ev.target && ev.target.closest ? ev.target.closest('[data-ld-drop-slot="1"]') : null;
    if (!slotEl) return;
    if (ev.relatedTarget && slotEl.contains(ev.relatedTarget)) return;
    slotEl.classList.remove('ring-2', 'ring-indigo-500', 'scale-[1.01]');
  });
  document.addEventListener('drop', function (ev) {
    if (!isDesk()) return;
    var slotEl = ev.target && ev.target.closest ? ev.target.closest('[data-ld-drop-slot="1"]') : null;
    if (!slotEl) return;
    ev.preventDefault();
    slotEl.classList.remove('ring-2', 'ring-indigo-500', 'scale-[1.01]');
    var files = ev.dataTransfer && ev.dataTransfer.files ? Array.from(ev.dataTransfer.files) : [];
    var imgFile = files.find(function (f) { return f && /^image\//i.test(f.type || ''); });
    if (!imgFile) {
      if (typeof window.showToast === 'function') window.showToast('⚠️ Hanya file gambar yang bisa di-drop ke slot bukti.', 'error');
      return;
    }
    var idCust = slotEl.getAttribute('data-idcust') || '';
    var tipe = slotEl.getAttribute('data-tipe') || 'CEK_PAKET';
    var eks = slotEl.getAttribute('data-eks') || '';
    if (typeof window.prosesKirimTelegram === 'function' && idCust) {
      window.prosesKirimTelegram({ files: [imgFile], value: '' }, idCust, tipe, eks);
    }
  });

  if (isDesk() && typeof window.getLogistikGroups === 'function' && (window.getLogistikGroups() || []).length > 0) {
    window.renderCards();
  }
})();
