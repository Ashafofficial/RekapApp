(function () {
  function getInfo() {
    var m = window.filterStatMasterAktif || 'semua';
    if (m === 'lewat') return { lbl: 'Lewat Ready', judul: 'DAFTAR SARIMBIT SUDAH LEWAT READY', slug: 'Lewat_Ready', rgb: [225, 29, 72], cls: 'from-rose-500 to-red-600 shadow-rose-500/25' };
    if (m === 'aktif') return { lbl: 'Masih Digunakan', judul: 'DAFTAR SARIMBIT MASIH DIGUNAKAN', slug: 'Masih_Digunakan', rgb: [5, 150, 105], cls: 'from-emerald-600 to-teal-500 shadow-emerald-500/25' };
    return { lbl: 'Semua', judul: 'DAFTAR SEMUA SARIMBIT MASTER BARANG', slug: 'Semua', rgb: [30, 41, 59], cls: 'from-slate-800 to-slate-900 shadow-slate-900/25' };
  }

  function getList() {
    var m = window.filterStatMasterAktif || 'semua';
    var q = (document.getElementById('cari-stat-mst-sarimbit')?.value || '').trim().toLowerCase();
    var src = Array.isArray(window.dataStatistikMasterList) ? window.dataStatistikMasterList : [];
    return src.filter(function (x) {
      if (m === 'aktif' && x.isLewatReady) return false;
      if (m === 'lewat' && !x.isLewatReady) return false;
      if (q && String(x.sarimbit || '').toLowerCase().indexOf(q) === -1 && String(x.brandLabel || x.brand || '').toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function syncBtn() {
    var btn = document.getElementById('btn-unduh-pdf-stat-master');
    var lbl = document.getElementById('lbl-btn-pdf-stat-master');
    if (!btn) return;
    var info = getInfo();
    var n = getList().length;
    btn.className = 'w-full sm:w-auto h-9 sm:h-8 px-4 rounded-full text-[11px] sm:text-[10.5px] font-black transition-all active:scale-95 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer bg-gradient-to-r text-white shadow-md ' + info.cls;
    if (lbl) lbl.textContent = 'Unduh PDF • ' + info.lbl + ' (' + n + ')';
  }

  window.unduhPdfStatistikMaster = async function () {
    if (typeof window.cekIzinAksi === 'function' && !window.cekIzinAksi('unduh')) {
      if (typeof showToast === 'function') showToast('⚠️ Anda tidak memiliki izin Unduh & Cetak PDF.');
      return;
    }
    if ((!window.jspdf || !window.jspdf.jsPDF) && typeof window.ensureVendor === 'function') {
      try { await window.ensureVendor(['jspdf', 'filesaver']); } catch (eLoadPdf) {}
    }
    if (!window.jspdf || !window.jspdf.jsPDF) {
      if (typeof showToast === 'function') showToast('⚠️ Library PDF belum siap.');
      return;
    }
    var list = getList();
    if (!list.length) {
      if (typeof showToast === 'function') showToast('⚠️ Tidak ada daftar sarimbit pada filter ini.');
      return;
    }
    var info = getInfo();
    var q = (document.getElementById('cari-stat-mst-sarimbit')?.value || '').trim();
    var totBrg = 0, brands = new Set();
    list.forEach(function (x) {
      totBrg += Number(x.jumlahBarang) || 0;
      var b = String(x.brandLabel || x.brand || '').trim().toLowerCase();
      if (b && b !== '-') brands.add(b);
    });
    try {
      var doc = new window.jspdf.jsPDF('p', 'mm', 'a4');
      var w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight();
      var now = new Date();
      doc.setFillColor(info.rgb[0], info.rgb[1], info.rgb[2]);
      doc.rect(0, 0, w, 4, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13.5); doc.setTextColor(15, 23, 42);
      doc.text(info.judul, 14, 15);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(71, 85, 105);
      doc.text('Filter: ' + info.lbl + (q ? ' | Cari: "' + q + '"' : '') + ' | Cetak: ' + now.toLocaleString('id-ID'), 14, 21.5);
      doc.setFillColor(248, 250, 252); doc.setDrawColor(226, 232, 240);
      doc.roundedRect(14, 25, w - 28, 9.5, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(30, 41, 59);
      doc.text('Sarimbit: ' + list.length + ' Koleksi   •   Brand: ' + brands.size + ' Brand   •   Total Barang: ' + totBrg.toLocaleString('id-ID') + ' Item', 18, 31);

      doc.autoTable({
        head: [['No', 'Nama Sarimbit', 'Brand / Pusat', 'Barang', 'Tgl Ready', 'Status']],
        body: list.map(function (x, i) {
          return [String(i + 1), String(x.sarimbit || '-'), String(x.brandLabel || x.brand || '-'), (Number(x.jumlahBarang) || 0).toLocaleString('id-ID'), String(x.tglReadyTampil || '-'), x.isLewatReady ? 'Lewat Ready' : 'Masih Digunakan'];
        }),
        startY: 38, theme: 'grid', margin: { left: 14, right: 14, bottom: 16 },
        headStyles: { fillColor: info.rgb, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5, halign: 'center' },
        styles: { font: 'helvetica', fontSize: 8, cellPadding: 2.6, valign: 'middle', textColor: [30, 41, 59] },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 1: { fontStyle: 'bold' }, 2: { cellWidth: 38 }, 3: { cellWidth: 20, halign: 'center' }, 4: { cellWidth: 26, halign: 'center' }, 5: { cellWidth: 30, halign: 'center', fontStyle: 'bold' } },
        didParseCell: function (d) {
          if (d.section === 'body' && d.column.index === 5) {
            var lw = d.row.raw && d.row.raw[5] === 'Lewat Ready';
            d.cell.styles.textColor = lw ? [190, 18, 60] : [4, 120, 87];
            d.cell.styles.fillColor = lw ? [255, 241, 242] : [236, 253, 245];
          }
        }
      });

      var tp = doc.internal.getNumberOfPages();
      for (var p = 1; p <= tp; p++) {
        doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(148, 163, 184);
        doc.text('Sarimbit Pro • Statistik Master (' + info.lbl + ')', 14, h - 8);
        doc.text('Hal ' + p + '/' + tp, w - 14, h - 8, { align: 'right' });
      }
      var fn = 'Statistik_Master_' + info.slug + '_' + String(now.getDate()).padStart(2, '0') + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + now.getFullYear() + '.pdf';
      if ((window.__TAURI__ || window.__TAURI_INTERNALS__) && typeof window.simpanKeTauriData === 'function') {
        await window.simpanKeTauriData(doc.output('blob'), fn);
      } else {
        doc.save(fn);
        if (typeof showToast === 'function') showToast('✅ PDF ' + info.lbl + ' (' + list.length + ' sarimbit) diunduh.');
      }
    } catch (e) {
      if (typeof showToast === 'function') showToast('❌ Gagal membuat PDF: ' + e.message);
    }
  };

  function init() {
    ['renderTabelStatistikMaster', 'setFilterStatMaster'].forEach(function (fn) {
      if (typeof window[fn] === 'function' && !window[fn].__pdfHook) {
        var orig = window[fn];
        window[fn] = function () { var r = orig.apply(this, arguments); syncBtn(); return r; };
        window[fn].__pdfHook = true;
      }
    });
    if (typeof window.bukaModalStatistikMaster === 'function' && !window.bukaModalStatistikMaster.__pdfHook) {
      var origB = window.bukaModalStatistikMaster;
      window.bukaModalStatistikMaster = async function () { var r = await origB.apply(this, arguments); syncBtn(); return r; };
      window.bukaModalStatistikMaster.__pdfHook = true;
    }
    var inp = document.getElementById('cari-stat-mst-sarimbit');
    if (inp && !inp.dataset.pdfL) { inp.dataset.pdfL = '1'; inp.addEventListener('input', syncBtn); }
    var mod = document.getElementById('modalStatistikMaster');
    if (mod && !mod.dataset.pdfL) { mod.dataset.pdfL = '1'; mod.addEventListener('click', function () { setTimeout(syncBtn, 40); }); }
    syncBtn();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('load', init);
})();
