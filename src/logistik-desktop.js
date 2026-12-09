(function () {
  var isAndroid = /android/i.test(navigator.userAgent || '');
  var lastDesktop = null;
  var sedangProses = false;

  function isDesktopMode() {
    return !isAndroid && window.innerWidth >= 1024;
  }

  function tandaiStrukturHalaman() {
    var container = document.getElementById('cardsContainer');
    var search = document.getElementById('searchInput');
    if (container) {
      var p = container.parentElement;
      while (p && p !== document.body) {
        if (/\bmax-w-/.test(p.className || '')) p.classList.add('ld-wide-wrap');
        p = p.parentElement;
      }
      var hdr = document.getElementById('ld-table-header');
      if (!hdr) {
        hdr = document.createElement('div');
        hdr.id = 'ld-table-header';
        hdr.innerHTML =
          '<div>Pelanggan &amp; Alamat</div>' +
          '<div>Pengirim &amp; Rincian Order</div>' +
          '<div>Timbangan</div>' +
          '<div>Bukti Kirim (Cek • Packing • Resi)</div>';
        container.parentElement.insertBefore(hdr, container);
      }
    }
    if (search) {
      var header = search.closest('header') || search.closest('.sticky') || search.parentElement.parentElement.parentElement;
      if (header) {
        var inner = header.firstElementChild || header;
        if (inner && inner.children && inner.children.length >= 2) {
          inner.classList.add('ld-header-inner');
          inner.children[0].classList.add('ld-header-title-row');
          inner.children[1].classList.add('ld-header-filter-row');
          if (!inner.querySelector('.ld-desktop-badge')) {
            var b = document.createElement('span');
            b.className = 'ld-desktop-badge';
            b.innerHTML = '<i class="fa-solid fa-desktop"></i> Tabel Windows';
            inner.children[0].appendChild(b);
          }
        }
      }
    }
  }

  function naikKeBlok(el, card, batasFn) {
    var cur = el;
    while (cur && cur.parentElement && cur.parentElement !== card) {
      if (batasFn(cur.parentElement)) break;
      cur = cur.parentElement;
    }
    return cur;
  }

  function ubahKartuJadiBaris(card) {
    if (!card || card.dataset.ldReady === '1') return;
    var beratInp = card.querySelector('input[id^="berat-aktual-"]');
    var fileInps = Array.from(card.querySelectorAll('input[type="file"]'));
    if (!beratInp && fileInps.length === 0) return;

    card.dataset.ldReady = '1';
    card.classList.add('ld-row');

    var detailBtn = card.querySelector('button[onclick*="bukaPopupRincianOrder"]');

    // 1. Ambil blok Berat Timbangan
    var beratBlok = beratInp ? naikKeBlok(beratInp, card, function (p) {
      return p.querySelectorAll('input[type="file"]').length > 0 || (detailBtn && p.contains(detailBtn));
    }) : null;

    // 2. Ambil 3 blok Bukti Kirim (Cek Paket, Packing, Resi)
    var buktiBloks = [];
    fileInps.forEach(function (fi) {
      var blk = naikKeBlok(fi, card, function (p) {
        return p.querySelectorAll('input[type="file"]').length > 2 || (beratInp && p.contains(beratInp)) || (detailBtn && p.contains(detailBtn));
      });
      if (blk && buktiBloks.indexOf(blk) === -1) buktiBloks.push(blk);
    });

    // 3. Ambil blok Pengirim & Rincian Orderan
    var orderBloks = [];
    var pengirimNode = Array.from(card.querySelectorAll('div, span')).find(function (el) {
      return el.children.length === 0 && /^pengirim$/i.test((el.textContent || '').trim());
    });
    if (pengirimNode) {
      var pBlk = naikKeBlok(pengirimNode, card, function (p) {
        return p.querySelectorAll('input[type="file"]').length > 0 || (beratInp && p.contains(beratInp)) || (detailBtn && p.contains(detailBtn)) || /fa-location|fa-map-marker|fa-whatsapp/.test(p.innerHTML);
      });
      if (pBlk) orderBloks.push(pBlk);
    }
    if (detailBtn) {
      var dBlk = naikKeBlok(detailBtn, card, function (p) {
        return p.querySelectorAll('input[type="file"]').length > 0 || (beratInp && p.contains(beratInp)) || (pengirimNode && p.contains(pengirimNode)) || /fa-location|fa-map-marker|fa-whatsapp/.test(p.innerHTML);
      });
      if (dBlk && orderBloks.indexOf(dBlk) === -1) orderBloks.push(dBlk);
    }

    // Cek apakah badge ekspedisi pakai posisi absolute di pojok kanan kartu
    var badgeKurir = Array.from(card.querySelectorAll('span, div')).find(function (el) {
      var cls = el.className || '';
      var txt = (el.textContent || '').trim();
      return typeof cls === 'string' && /\babsolute\b/.test(cls) && txt.length > 0 && txt.length <= 16 && !el.querySelector('input, button');
    });

    // Buat 4 kolom sel tabel
    var c1 = document.createElement('div'); c1.className = 'ld-cell ld-col-cust';
    var c2 = document.createElement('div'); c2.className = 'ld-cell ld-col-order';
    var c3 = document.createElement('div'); c3.className = 'ld-cell ld-col-berat';
    var c4 = document.createElement('div'); c4.className = 'ld-cell ld-col-bukti';

    if (badgeKurir) {
      badgeKurir.classList.add('ld-kurir-inline');
      c1.appendChild(badgeKurir);
    }
    orderBloks.forEach(function (b) { c2.appendChild(b); });
    if (beratBlok) c3.appendChild(beratBlok);
    buktiBloks.forEach(function (b) {
      b.classList.add('ld-bukti-item');
      b.querySelectorAll('label').forEach(function (lb) {
        var t = (lb.textContent || '').trim().toLowerCase();
        if (t.indexOf('kamera') !== -1) lb.classList.add('ld-btn-kamera');
        else if (t.indexOf('galeri') !== -1) lb.classList.add('ld-btn-galeri');
      });
      c4.appendChild(b);
    });

    // Pindahkan sisa elemen pelanggan (nama, WA, alamat) ke Kolom 1, buang pembungkus kosong
    Array.from(card.childNodes).forEach(function (node) {
      if (node.nodeType === 1) {
        if ((node.textContent || '').trim() === '' && !node.querySelector('input, button, img, i, svg')) {
          node.remove();
        } else {
          c1.appendChild(node);
        }
      } else if (node.nodeType === 3 && node.textContent.trim()) {
        c1.appendChild(node);
      }
    });

    card.appendChild(c1);
    card.appendChild(c2);
    card.appendChild(c3);
    card.appendChild(c4);
  }

  function terapkanSemuaKartu() {
    if (!isDesktopMode() || sedangProses) return;
    var container = document.getElementById('cardsContainer');
    if (!container) return;
    sedangProses = true;
    try {
      tandaiStrukturHalaman();
      Array.from(container.children).forEach(ubahKartuJadiBaris);
    } finally {
      sedangProses = false;
    }
  }

  function sinkronModeLayar() {
    var desk = isDesktopMode();
    document.documentElement.classList.toggle('is-logistik-desktop', desk);
    tandaiStrukturHalaman();
    if (lastDesktop !== null && lastDesktop !== desk && typeof window.renderCards === 'function') {
      lastDesktop = desk;
      window.renderCards();
      if (desk) setTimeout(terapkanSemuaKartu, 30);
      return;
    }
    lastDesktop = desk;
    ifsk) terapkanSemuaKartu();
  }

  function mulaiObserver() {
    sinkronModeLayar();
    var container = document.getElementById('cardsContainer');
    if (container && !container.dataset.ldObserved) {
      container.dataset.ldObserved = '1';
      new MutationObserver(function () {
        if (isDesktopMode() && !sedangProses) setTimeout(terapkanSemuaKartu, 15);
      }).observe(container, { childList: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulaiObserver);
  else mulaiObserver();
  window.addEventListener('load', mulaiObserver);
  window.addEventListener('resize', function () {
    clearTimeout(window.__ldResizeT);
    window.__ldResizeT = setTimeout(sinkronModeLayar, 120);
  });
})();
