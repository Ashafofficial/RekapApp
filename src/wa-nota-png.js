(function () {
  if (window.__hmrWaNotaPngLoaded) return;
  window.__hmrWaNotaPngLoaded = true;

  const REKENING_KEY = 'sarimbit_rekening_toko_v1';
  let stateAktif = {
    noWa: '',
    noTampil: '',
    kandidatInvoices: [],
    invoiceIdx: 0,
    modePesan: 'auto',
    pngBlob: null,
    pngUrl: '',
    namaFilePng: 'Nota_Pesanan.png'
  };

  function rp(n) {
    return 'Rp ' + (Math.round(Number(n) || 0)).toLocaleString('id-ID');
  }

  function normTelp(raw) {
    let no = String(raw || '').replace(/[^0-9]/g, '');
    if (!no) return '';
    if (no.startsWith('0')) no = '62' + no.substring(1);
    else if (no.startsWith('8')) no = '62' + no;
    return no;
  }

  function tampilTelp(no62) {
    if (!no62) return '-';
    return no62.startsWith('62') ? ('0' + no62.substring(2)) : no62;
  }

  function getTokoKey(tokoNama) {
    const s = String(tokoNama || '').toLowerCase();
    if (s.includes('masara')) return 'masara';
    return 'habiba';
  }

  function getTokoLabel(tokoNama) {
    const k = getTokoKey(tokoNama);
    if (k === 'masara') return 'MASARA.HIJAB';
    if (String(tokoNama || '').trim()) return String(tokoNama).trim().toUpperCase();
    return 'HABIBACOLLECTIONS';
  }

  function muatRekening() {
    const def = {
      habiba: { bank: '', norek: '', atasNama: '' },
      masara: { bank: '', norek: '', atasNama: '' }
    };
    try {
      const saved = JSON.parse(localStorage.getItem(REKENING_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        return {
          habiba: Object.assign({}, def.habiba, saved.habiba || {}),
          masara: Object.assign({}, def.masara, saved.masara || {})
        };
      }
    } catch (e) {}
    return def;
  }

  function simpanRekeningStore(obj) {
    try { localStorage.setItem(REKENING_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function formatTeksRekening(tokoNama) {
    const rek = muatRekening()[getTokoKey(tokoNama)];
    if (!rek || !rek.norek) return '';
    const baris1 = (rek.bank ? (rek.bank + ' - ') : '') + rek.norek;
    const baris2 = rek.atasNama ? ('a.n. ' + rek.atasNama) : '';
    return baris2 ? (baris1 + ' (' + baris2 + ')') : baris1;
  }

  function hitungRingkasanInvoice(items) {
    const head = items[0] || {};
    let bruto = 0;
    let totalPcs = 0;
    const sarimbitSet = new Set();

    const rincian = items.map(it => {
      const qty = Number(it.jumlah) || 0;
      const harga = Number(it.harga) || 0;
      const sub = qty * harga;
      bruto += sub;
      totalPcs += qty;
      if (it.sarimbit) sarimbitSet.add(String(it.sarimbit).trim());
      return {
        sarimbit: String(it.sarimbit || '').trim(),
        barang: String(it.barang || '-').trim(),
        varian: String(it.varian || '').trim(),
        size: String(it.size || '').trim(),
        qty,
        harga,
        subtotal: sub
      };
    });

    const dTipe = String(head.diskonTipe || 'none').toLowerCase();
    const dNilai = Number(head.diskonNilai) || 0;
    let diskon = 0;
    if (dTipe === 'persen') diskon = Math.round((bruto * dNilai) / 100);
    else if (dTipe === 'angka' || dTipe === 'rp') diskon = dNilai;

    const nettoBarang = Math.max(0, bruto - diskon);
    const ongkir = Number(head.ongkir) || 0;
    const totalTagihan = nettoBarang + ongkir;

    let riwayat = [];
    if (Array.isArray(head.riwayat_pembayaran) && head.riwayat_pembayaran.length > 0) {
      riwayat = head.riwayat_pembayaran
        .filter(r => r && (Number(r.nominal) || 0) > 0)
        .map((r, idx) => ({
          label: idx === 0 ? 'DP / Bayar 1' : ('Cicilan ' + (idx + 1)),
          nominal: Number(r.nominal) || 0,
          tgl: String(r.tgl || '')
        }));
    } else {
      const c1 = Number(head.cicilan1) || Number(head.dp) || 0;
      const c2 = Number(head.cicilan2) || 0;
      const c3 = Number(head.cicilan3) || Number(head.bayar) || 0;
      if (c1 > 0) riwayat.push({ label: 'DP / Cicilan 1', nominal: c1, tgl: '' });
      if (c2 > 0) riwayat.push({ label: 'Cicilan 2', nominal: c2, tgl: '' });
      if (c3 > 0) riwayat.push({ label: 'Pelunasan / C3', nominal: c3, tgl: '' });
    }

    const totalMasuk = riwayat.reduce((s, r) => s + r.nominal, 0);
    const sisaTagihan = Math.max(0, totalTagihan - totalMasuk);

    const daftarSarimbit = Array.from(sarimbitSet);
    let isReady = false;
    if (typeof pembukuanData !== 'undefined' && Array.isArray(pembukuanData)) {
      const hariIni = new Date().toISOString().slice(0, 10);
      isReady = daftarSarimbit.some(srm => {
        const b = pembukuanData.find(x => String(x.sarimbit || '').trim().toLowerCase() === srm.toLowerCase());
        if (!b || !b.ready) return false;
        const tglReady = String(b.ready).slice(0, 10);
        return /^\d{4}-\d{2}-\d{2}$/.test(tglReady) && tglReady <= hariIni;
      });
    }

    let statusLabel = 'BELUM LUNAS';
    let statusWarna = '#d97706';
    let statusBg = '#fef3c7';
    if (sisaTagihan === 0 && totalTagihan > 0) {
      statusLabel = ongkir === 0 ? 'LUNAS BARANG (BELUM ONGKIR)' : 'LUNAS';
      statusWarna = ongkir === 0 ? '#2563eb' : '#059669';
      statusBg = ongkir === 0 ? '#dbeafe' : '#d1fae5';
    } else if (totalMasuk === 0) {
      statusLabel = 'BELUM BAYAR / TEMPO';
      statusWarna = '#e11d48';
      statusBg = '#ffe4e6';
    } else if (isReady) {
      statusLabel = 'READY - MENUNGGU PELUNASAN';
      statusWarna = '#7c3aed';
      statusBg = '#ede9fe';
    }

    let tanggalStr = '-';
    try {
      const dt = new Date(head.tanggal || head.created_at || Date.now());
      if (!isNaN(dt.getTime())) {
        tanggalStr = dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
      }
    } catch (e) {}

    return {
      idcustomer: String(head.idcustomer || head.idCustomer || head.id || ''),
      nama: String(head.customer || 'Pelanggan').trim(),
      telp: String(head.telepon || head.telp || '').trim(),
      alamat: String(head.alamat || '-').trim(),
      toko: getTokoLabel(head.toko),
      tokoKey: getTokoKey(head.toko),
      ekspedisi: String(head.ekspedisi || '').trim(),
      resi: String(head.resi || '').trim(),
      tanggalStr,
      daftarSarimbit,
      rincian,
      totalPcs,
      bruto,
      diskon,
      nettoBarang,
      ongkir,
      totalTagihan,
      riwayat,
      totalMasuk,
      sisaTagihan,
      isReady,
      statusLabel,
      statusWarna,
      statusBg
    };
  }

  function cariInvoicesUntukNomor(no62, idCustHint, namaHint) {
    const semua = (typeof orderData !== 'undefined' && Array.isArray(orderData)) ? orderData : [];
    const grup = new Map();

    semua.forEach(o => {
      if (!o || o.syncstatus === -1) return;
      const oNo = normTelp(o.telepon || o.telp);
      const idc = String(o.idcustomer || o.idCustomer || o.id || '').trim();
      const cocokId = idCustHint && idc === idCustHint;
      const cocokNo = no62 && oNo && oNo === no62;
      if (!cocokId && !cocokNo) return;

      const key = idc || (String(o.customer || '') + '|' + oNo);
      if (!grup.has(key)) grup.set(key, []);
      grup.get(key).push(o);
    });

    const hasil = Array.from(grup.values()).map(items => hitungRingkasanInvoice(items));
    hasil.sort((a, b) => {
      if (idCustHint && a.idcustomer === idCustHint) return -1;
      if (idCustHint && b.idcustomer === idCustHint) return 1;
      if (namaHint) {
        const na = a.nama.toLowerCase() === namaHint.toLowerCase() ? 1 : 0;
        const nb = b.nama.toLowerCase() === namaHint.toLowerCase() ? 1 : 0;
        if (na !== nb) return nb - na;
      }
      return b.sisaTagihan - a.sisaTagihan;
    });
    return hasil;
  }

  function tentukanModeOtomatis(inv) {
    if (!inv) return 'nota';
    if (inv.totalMasuk === 0 && inv.sisaTagihan > 0) return 'dp';
    if (inv.isReady && inv.sisaTagihan > 0) return 'ready';
    if (inv.sisaTagihan === 0 && inv.ongkir === 0) return 'ongkir';
    if (inv.sisaTagihan > 0) return 'lunas';
    return 'nota';
  }

  function bangunPesanWA(inv, mode) {
    if (!inv) {
      return "Assalamu'alaikum Kak,\n\nMohon izin menghubungi terkait pesanan di toko kami.\nTerima kasih banyak Kak 🙏\nWassalamu'alaikum warahmatullahi wabarakatuh.";
    }

    const modeEfektif = mode === 'auto' ? tentukanModeOtomatis(inv) : mode;
    const srmLabel = inv.daftarSarimbit.length ? inv.daftarSarimbit.join(', ') : 'Sarimbit PO';
    const rekText = formatTeksRekening(inv.toko);

    let pembuka = '';
    if (modeEfektif === 'dp') {
      pembuka = `Berikut kami kirimkan nota & pengingat pembayaran DP untuk pesanan *${srmLabel}* Kakak di *${inv.toko}* ya Kak:`;
    } else if (modeEfektif === 'lunas') {
      pembuka = `Berikut kami kirimkan rincian nota & pengingat pelunasan untuk pesanan *${srmLabel}* Kakak di *${inv.toko}*:`;
    } else if (modeEfektif === 'ongkir') {
      pembuka = `Alhamdulillah pembayaran barang pesanan *${srmLabel}* di *${inv.toko}* sudah masuk. Mohon konfirmasi alamat & biaya ongkirnya ya Kak:`;
    } else if (modeEfektif === 'ready') {
      pembuka = `Alhamdulillah kabar baik Kak! Pesanan *${srmLabel}* di *${inv.toko}* sudah *READY* dan siap diproses pengiriman. Berikut rincian notanya:`;
    } else {
      pembuka = `Berikut kami kirimkan rincian nota pesanan *${srmLabel}* Kakak di *${inv.toko}*:`;
    }

    const maxBaris = 12;
    const barisItem = inv.rincian.slice(0, maxBaris).map((it, i) => {
      const detail = [it.barang, it.varian, it.size ? ('Sz ' + it.size) : ''].filter(Boolean).join(' • ');
      return `${i + 1}. ${detail} (${it.qty} pcs) = ${rp(it.subtotal)}`;
    });
    if (inv.rincian.length > maxBaris) {
      barisItem.push(`...dan ${inv.rincian.length - maxBaris} item lainnya (lengkap di gambar nota).`);
    }

    const ringkas = [];
    ringkas.push(`• Total Barang (${inv.totalPcs} Pcs): ${rp(inv.bruto)}`);
    if (inv.diskon > 0) ringkas.push(`• Diskon: -${rp(inv.diskon)}`);
    if (inv.ongkir > 0) {
      ringkas.push(`• Ongkir${inv.ekspedisi ? ' (' + inv.ekspedisi + ')' : ''}: ${rp(inv.ongkir)}`);
    } else {
      ringkas.push(`• Ongkir: Belum termasuk`);
    }
    ringkas.push(`• *Total Tagihan: ${rp(inv.totalTagihan)}*`);
    if (inv.totalMasuk > 0) {
      ringkas.push(`• Sudah Masuk (DP/Cicilan): ${rp(inv.totalMasuk)}`);
    }
    if (inv.sisaTagihan > 0) {
      ringkas.push(`• *Sisa Tagihan: ${rp(inv.sisaTagihan)}*`);
    } else {
      ringkas.push(`• Status: *LUNAS* ✅`);
    }

    const blokRekening = (inv.sisaTagihan > 0 || modeEfektif === 'dp' || modeEfektif === 'lunas' || modeEfektif === 'ongkir')
      ? (rekText
          ? `\n\n*Transfer Pembayaran (${inv.toko}):*\n🏦 ${rekText}\nMohon kirim bukti transfernya setelah melakukan pembayaran ya Kak 🙏`
          : `\n\nMohon konfirmasi & kirim bukti transfer setelah melakukan pembayaran ya Kak 🙏`)
      : `\n\nTerima kasih atas kepercayaan Kakak berbelanja di *${inv.toko}* 🙏`;

    return [
      `Assalamu'alaikum Kak *${inv.nama}*,`,
      '',
      pembuka,
      '',
      '*Rincian Pesanan:*',
      barisItem.join('\n'),
      '',
      '*Ringkasan Pembayaran:*',
      ringkas.join('\n') + blokRekening,
      '',
      "Wassalamu'alaikum warahmatullahi wabarakatuh."
    ].join('\n');
  }

  function wrapTeksCanvas(ctx, teks, maxW) {
    const words = String(teks || '').split(/\s+/);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? (cur + ' ' + words[i]) : words[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines.length ? lines : ['-'];
  }

  function gambarKotakBulat(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function muatGambarAman(src) {
    return new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function buatNotaPNG(inv) {
    const W = 760;
    const PAD = 38;
    const INNER = W - PAD * 2;
    const SCALE = 2;

    const tmpCanvas = document.createElement('canvas');
    const tmpCtx = tmpCanvas.getContext('2d');
    tmpCtx.font = '600 18px "Plus Jakarta Sans", -apple-system, sans-serif';
    const alamatLines = wrapTeksCanvas(tmpCtx, inv.alamat || '-', INNER - 36);

    tmpCtx.font = '700 18px "Plus Jakarta Sans", -apple-system, sans-serif';
    const itemLayouts = inv.rincian.map(it => {
      const judul = [it.sarimbit, it.barang].filter(Boolean).join(' - ');
      const sub = [it.varian, it.size ? ('Size ' + it.size) : ''].filter(Boolean).join(' • ');
      const judulLines = wrapTeksCanvas(tmpCtx, judul, INNER - 250);
      const hRow = Math.max(46, judulLines.length * 22 + (sub ? 22 : 10) + 14);
      return { it, judulLines, sub, hRow };
    });

    const rekText = formatTeksRekening(inv.toko);
    const catatanKaki = (typeof appSettings !== 'undefined' && appSettings && appSettings.catatan)
      ? String(appSettings.catatan).trim()
      : 'Mohon videokan unboxing paket saat barang diterima.';

    const totalItemsH = itemLayouts.reduce((s, x) => s + x.hRow, 0);
    const headerH = 148;
    const infoBoxH = 112 + alamatLines.length * 22;
    const tableHeadH = 44;
    const summaryRows = 4 + (inv.diskon > 0 ? 1 : 0) + (inv.riwayat.length > 0 ? inv.riwayat.length : 0);
    const summaryH = 42 + summaryRows * 30 + 64;
    const rekBoxH = rekText ? 92 : 0;
    const footerH = 74;

    const H = PAD + headerH + 18 + infoBoxH + 22 + tableHeadH + totalItemsH + 20 + summaryH + (rekBoxH ? (18 + rekBoxH) : 0) + 18 + footerH + PAD;

    const canvas = document.createElement('canvas');
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    const ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);

    // Latar putih bersih
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    let y = PAD;

    // Header gradasi elegan sesuai toko
    const isMasara = inv.tokoKey === 'masara';
    const grad = ctx.createLinearGradient(PAD, y, PAD + INNER, y + headerH);
    if (isMasara) {
      grad.addColorStop(0, '#4f46e5');
      grad.addColorStop(1, '#7c3aed');
    } else {
      grad.addColorStop(0, '#047857');
      grad.addColorStop(1, '#0f766e');
    }
    gambarKotakBulat(ctx, PAD, y, INNER, headerH, 24);
    ctx.fillStyle = grad;
    ctx.fill();

    // Logo opsional di kiri atas header
    const logoImg = await muatGambarAman('logo-toko.png');
    let textStartX = PAD + 26;
    if (logoImg) {
      ctx.save();
      gambarKotakBulat(ctx, PAD + 22, y + 26, 74, 74, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.clip();
      ctx.drawImage(logoImg, PAD + 26, y + 30, 66, 66);
      ctx.restore();
      textStartX = PAD + 112;
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 28px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(inv.toko, textStartX, y + 58);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 15px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('NOTA PESANAN PRE-ORDER • ' + inv.tanggalStr, textStartX, y + 84);

    // Status pill di pojok kanan bawah header
    ctx.font = '800 13px "Plus Jakarta Sans", -apple-system, sans-serif';
    const stW = ctx.measureText(inv.statusLabel).width + 28;
    gambarKotakBulat(ctx, textStartX, y + 98, stW, 28, 14);
    ctx.fillStyle = inv.statusBg;
    ctx.fill();
    ctx.fillStyle = inv.statusWarna;
    ctx.fillText(inv.statusLabel, textStartX + 14, y + 117);

    y += headerH + 18;

    // Kotak Info Penerima
    gambarKotakBulat(ctx, PAD, y, INNER, infoBoxH, 18);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '800 12px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('KEPADA YTH.', PAD + 20, y + 28);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(inv.nama.toUpperCase(), PAD + 20, y + 56);

    ctx.fillStyle = '#059669';
    ctx.font = '800 16px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('WA: ' + tampilTelp(normTelp(inv.telp)), PAD + 20, y + 82);

    ctx.fillStyle = '#475569';
    ctx.font = '600 15px "Plus Jakarta Sans", -apple-system, sans-serif';
    alamatLines.forEach((ln, idx) => {
      ctx.fillText(ln, PAD + 20, y + 108 + idx * 22);
    });

    y += infoBoxH + 22;

    // Header Tabel Item
    gambarKotakBulat(ctx, PAD, y, INNER, tableHeadH, 12);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('PRODUK & VARIAN', PAD + 16, y + 27);
    ctx.textAlign = 'center';
    ctx.fillText('QTY', PAD + INNER - 195, y + 27);
    ctx.textAlign = 'right';
    ctx.fillText('SUBTOTAL', PAD + INNER - 16, y + 27);
    ctx.textAlign = 'left';

    y += tableHeadH;

    // Baris Item
    itemLayouts.forEach((row, idx) => {
      if (idx % 2 === 1) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(PAD, y, INNER, row.hRow);
      }
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 16px "Plus Jakarta Sans", -apple-system, sans-serif';
      row.judulLines.forEach((ln, li) => {
        ctx.fillText(ln, PAD + 14, y + 24 + li * 21);
      });
      if (row.sub) {
        ctx.fillStyle = '#64748b';
        ctx.font = '600 13.5px "Plus Jakarta Sans", -apple-system, sans-serif';
        ctx.fillText(row.sub + ' • @' + rp(row.it.harga), PAD + 14, y + 24 + row.judulLines.length * 21);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#334155';
      ctx.font = '800 16px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText(row.it.qty + ' pcs', PAD + INNER - 195, y + 28);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 16px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText(rp(row.it.subtotal), PAD + INNER - 14, y + 28);
      ctx.textAlign = 'left';

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, y + row.hRow);
      ctx.lineTo(PAD + INNER, y + row.hRow);
      ctx.stroke();

      y += row.hRow;
    });

    y += 20;

    // Kotak Ringkasan Keuangan
    gambarKotakBulat(ctx, PAD, y, INNER, summaryH, 18);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    let sy = y + 34;
    const drawSummaryLine = (lbl, val, warnaVal, bold) => {
      ctx.font = (bold ? '800 ' : '600 ') + '16px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillStyle = bold ? '#0f172a' : '#475569';
      ctx.fillText(lbl, PAD + 20, sy);
      ctx.textAlign = 'right';
      ctx.fillStyle = warnaVal || '#0f172a';
      ctx.fillText(val, PAD + INNER - 20, sy);
      ctx.textAlign = 'left';
      sy += 30;
    };

    drawSummaryLine(`Subtotal Barang (${inv.totalPcs} Pcs)`, rp(inv.bruto), '#0f172a', false);
    if (inv.diskon > 0) drawSummaryLine('Diskon', '-' + rp(inv.diskon), '#e11d48', false);
    drawSummaryLine(
      'Ongkir' + (inv.ekspedisi ? ' (' + inv.ekspedisi + ')' : ''),
      inv.ongkir > 0 ? rp(inv.ongkir) : 'Belum ditentukan',
      inv.ongkir > 0 ? '#0f172a' : '#94a3b8',
      false
    );
    drawSummaryLine('Total Tagihan', rp(inv.totalTagihan), '#0f172a', true);

    if (inv.riwayat.length > 0) {
      inv.riwayat.forEach(r => {
        drawSummaryLine(r.label + (r.tgl ? ' (' + r.tgl + ')' : ''), '-' + rp(r.nominal), '#059669', false);
      });
    } else {
      drawSummaryLine('Dana Masuk (DP/Cicilan)', rp(0), '#64748b', false);
    }

    // Kotak Highlight Sisa Tagihan / Lunas
    sy += 6;
    gambarKotakBulat(ctx, PAD + 16, sy, INNER - 32, 48, 14);
    ctx.fillStyle = inv.sisaTagihan > 0 ? '#fff1f2' : '#ecfdf5';
    ctx.fill();
    ctx.strokeStyle = inv.sisaTagihan > 0 ? '#fecdd3' : '#a7f3d0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '900 18px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = inv.sisaTagihan > 0 ? '#be123c' : '#047857';
    ctx.fillText(inv.sisaTagihan > 0 ? 'SISA TAGIHAN' : 'STATUS PEMBAYARAN', PAD + 32, sy + 30);
    ctx.textAlign = 'right';
    ctx.fillText(inv.sisaTagihan > 0 ? rp(inv.sisaTagihan) : 'LUNAS ✓', PAD + INNER - 32, sy + 30);
    ctx.textAlign = 'left';

    y += summaryH;

    // Kotak Rekening (jika diisi)
    if (rekBoxH > 0) {
      y += 18;
      gambarKotakBulat(ctx, PAD, y, INNER, rekBoxH, 18);
      ctx.fillStyle = '#eff6ff';
      ctx.fill();
      ctx.strokeStyle = '#bfdbfe';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#1d4ed8';
      ctx.font = '800 13px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText('REKENING PEMBAYARAN RESMI ' + inv.toko, PAD + 20, y + 32);

      ctx.fillStyle = '#0f172a';
      ctx.font = '900 20px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText(rekText, PAD + 20, y + 66);
      y += rekBoxH;
    }

    // Footer Catatan
    y += 24;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = '600 14px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(catatanKaki, W / 2, y + 18);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 12px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('Terima kasih telah berbelanja di ' + inv.toko, W / 2, y + 42);
    ctx.textAlign = 'left';

    return await new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Gagal membuat gambar PNG'));
      }, 'image/png', 1.0);
    });
  }

  function buatModalWaNota() {
    let modal = document.getElementById('modal-wa-nota-png');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'modal-wa-nota-png';
    modal.className = 'hidden fixed inset-0 z-[185] bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4';
    modal.onclick = function (e) {
      if (e.target === modal) tutupModalWaNota();
    };

    modal.innerHTML = `
      <div class="bg-white rounded-t-[2rem] sm:rounded-[2rem] w-full max-w-2xl max-h-[92vh] shadow-2xl border border-white overflow-hidden flex flex-col">
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shrink-0">
              <i class="fa-brands fa-whatsapp text-xl"></i>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 id="wanota-nama" class="font-black text-sm md:text-base text-slate-800 truncate">Pelanggan</h3>
                <span id="wanota-toko-badge" class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-200">TOKO</span>
              </div>
              <p id="wanota-nomor" class="text-[11px] font-bold text-emerald-600">08xxxxxxxxxx</p>
            </div>
          </div>
          <button type="button" onclick="tutupModalWaNota()" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-xmark text-xs"></i>
          </button>
        </div>

        <div class="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
          <div id="wanota-pilih-inv-wrap" class="hidden">
            <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1 ml-1">Pilih Invoice / Sarimbit</label>
            <select id="wanota-select-inv" onchange="gantiInvoiceWaNota(this.value)" class="w-full h-10 px-4 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none"></select>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
            <!-- PRATINJAU NOTA PNG -->
            <div class="md:col-span-5 flex flex-col gap-2">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-black text-slate-500 uppercase tracking-widest"><i class="fa-regular fa-image mr-1 text-indigo-500"></i>Nota Gambar (PNG)</span>
                <div class="flex items-center gap-1.5">
                  <button type="button" onclick="salinNotaPngSaja()" class="h-7 px-2.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-black flex items-center gap-1 active:scale-95">
                    <i class="fa-regular fa-copy"></i> Salin
                  </button>
                  <button type="button" onclick="unduhNotaPngSaja()" class="h-7 px-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-black flex items-center gap-1 active:scale-95">
                    <i class="fa-solid fa-download"></i> PNG
                  </button>
                </div>
              </div>
              <div class="rounded-2xl bg-slate-100 border border-slate-200 p-2 flex items-center justify-center min-h-[210px] max-h-[300px] overflow-auto">
                <img id="wanota-preview-img" alt="Pratinjau Nota PNG" class="max-w-full h-auto rounded-xl shadow-sm hidden">
                <div id="wanota-preview-loading" class="text-[11px] font-bold text-slate-400 text-center py-8">
                  <i class="fa-solid fa-circle-notch fa-spin text-indigo-500 text-lg mb-2 block"></i>Menyiapkan Nota PNG...
                </div>
              </div>
              <p class="text-[9.5px] font-semibold text-slate-400 leading-snug">
                Saat klik WA Web / WA Asli, gambar nota otomatis <b>disalin</b>—di chat WA cukup tekan <b>Ctrl+V / Tempel</b>.
              </p>
            </div>

            <!-- PESAN WHATSAPP OTOMATIS -->
            <div class="md:col-span-7 flex flex-col gap-2.5">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="text-[10px] font-black text-slate-500 uppercase tracking-widest"><i class="fa-solid fa-comment-dots mr-1 text-emerald-500"></i>Pesan WA (Bisa Diedit)</span>
                <button type="button" onclick="togglePanelRekeningWa()" class="h-7 px-2.5 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-black flex items-center gap-1 active:scale-95">
                  <i class="fa-solid fa-building-columns"></i> Atur Rekening
                </button>
              </div>

              <!-- PANEL ATUR REKENING TOKO -->
              <div id="wanota-panel-rekening" class="hidden p-3 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
                <div class="text-[10px] font-black text-blue-800 uppercase">Rekening Resmi per Toko (Tersimpan Otomatis)</div>
                <div class="grid grid-cols-3 gap-1.5">
                  <input id="rek-habiba-bank" type="text" placeholder="Bank Habiba (BCA)" class="h-8 px-2.5 rounded-xl bg-white border border-slate-200 text-[10.5px] font-bold">
                  <input id="rek-habiba-no" type="text" placeholder="No. Rekening" class="h-8 px-2.5 rounded-xl bg-white border border-slate-200 text-[10.5px] font-bold">
                  <input id="rek-habiba-an" type="text" placeholder="Atas Nama" class="h-8 px-2.5 rounded-xl bg-white border border-slate-200 text-[10.5px] font-bold">
                </div>
                <div class="grid grid-cols-3 gap-1.5">
                  <input id="rek-masara-bank" type="text" placeholder="Bank Masara (BRI)" class="h-8 px-2.5 rounded-xl bg-white border border-slate-200 text-[10.5px] font-bold">
                  <input id="rek-masara-no" type="text" placeholder="No. Rekening" class="h-8 px-2.5 rounded-xl bg-white border border-slate-200 text-[10.5px] font-bold">
                  <input id="rek-masara-an" type="text" placeholder="Atas Nama" class="h-8 px-2.5 rounded-xl bg-white border border-slate-200 text-[10.5px] font-bold">
                </div>
                <div class="flex justify-end">
                  <button type="button" onclick="simpanRekeningDariModal()" class="h-7 px-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black active:scale-95">
                    <i class="fa-solid fa-check mr-1"></i> Simpan Rekening
                  </button>
                </div>
              </div>

              <!-- PILIHAN TEMPLATE CEPAT -->
              <div class="flex items-center gap-1.5 flex-wrap">
                <button type="button" data-tpl="auto" onclick="pilihTemplateWaNota('auto')" class="btn-tpl-wanota h-7 px-2.5 rounded-full text-[10px] font-black bg-emerald-600 text-white">Otomatis</button>
                <button type="button" data-tpl="dp" onclick="pilihTemplateWaNota('dp')" class="btn-tpl-wanota h-7 px-2.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-600">Tagih DP</button>
                <button type="button" data-tpl="lunas" onclick="pilihTemplateWaNota('lunas')" class="btn-tpl-wanota h-7 px-2.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-600">Pelunasan</button>
                <button type="button" data-tpl="ongkir" onclick="pilihTemplateWaNota('ongkir')" class="btn-tpl-wanota h-7 px-2.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-600">Info Ongkir</button>
                <button type="button" data-tpl="ready" onclick="pilihTemplateWaNota('ready')" class="btn-tpl-wanota h-7 px-2.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-600">Barang Ready</button>
              </div>

              <textarea id="wanota-pesan" rows="9" class="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11.5px] font-medium text-slate-800 leading-relaxed outline-none focus:border-emerald-500 resize-none"></textarea>
            </div>
          </div>
        </div>

        <!-- TOMBOL AKSI BUKA WA -->
        <div class="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <button type="button" onclick="kirimKeWaDenganNota('app')" class="flex-1 h-11 px-4 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer">
            <i class="fa-brands fa-whatsapp text-base"></i> Buka Aplikasi WA
          </button>
          <button type="button" onclick="kirimKeWaDenganNota('web')" class="flex-1 h-11 px-4 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer">
            <i class="fa-solid fa-globe text-xs"></i> Buka WA Web
          </button>
          <button type="button" id="btn-wanota-share" onclick="kirimKeWaDenganNota('share')" class="h-11 px-4 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-black text-xs active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer">
            <i class="fa-solid fa-share-nodes text-xs"></i> Share PNG
          </button>
          <button type="button" onclick="kirimKeWaDenganNota('copy')" class="h-11 px-3.5 rounded-full bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-black text-xs active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer" title="Salin Nomor WA">
            <i class="fa-regular fa-copy text-xs"></i>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    return modal;
  }

  function isiFormRekeningModal() {
    const r = muatRekening();
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setV('rek-habiba-bank', r.habiba.bank);
    setV('rek-habiba-no', r.habiba.norek);
    setV('rek-habiba-an', r.habiba.atasNama);
    setV('rek-masara-bank', r.masara.bank);
    setV('rek-masara-no', r.masara.norek);
    setV('rek-masara-an', r.masara.atasNama);
  }

  window.togglePanelRekeningWa = function () {
    const p = document.getElementById('wanota-panel-rekening');
    if (!p) return;
    if (p.classList.contains('hidden')) isiFormRekeningModal();
    p.classList.toggle('hidden');
  };

  window.simpanRekeningDariModal = async function () {
    const getV = id => (document.getElementById(id)?.value || '').trim();
    simpanRekeningStore({
      habiba: { bank: getV('rek-habiba-bank'), norek: getV('rek-habiba-no'), atasNama: getV('rek-habiba-an') },
      masara: { bank: getV('rek-masara-bank'), norek: getV('rek-masara-no'), atasNama: getV('rek-masara-an') }
    });
    document.getElementById('wanota-panel-rekening')?.classList.add('hidden');
    if (typeof showToast === 'function') showToast('✅ Rekening toko disimpan!');
    await renderIsiModalWaNota();
  };

  window.tutupModalWaNota = function () {
    const m = document.getElementById('modal-wa-nota-png');
    if (m) m.classList.add('hidden');
  };

  window.pilihTemplateWaNota = function (mode) {
    stateAktif.modePesan = mode;
    document.querySelectorAll('.btn-tpl-wanota').forEach(b => {
      const aktif = b.dataset.tpl === mode;
      b.className = aktif
        ? 'btn-tpl-wanota h-7 px-2.5 rounded-full text-[10px] font-black bg-emerald-600 text-white'
        : 'btn-tpl-wanota h-7 px-2.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-600';
    });
    const inv = stateAktif.kandidatInvoices[stateAktif.invoiceIdx] || null;
    const ta = document.getElementById('wanota-pesan');
    if (ta) ta.value = bangunPesanWA(inv, mode);
  };

  window.gantiInvoiceWaNota = async function (idxStr) {
    stateAktif.invoiceIdx = Number(idxStr) || 0;
    await renderIsiModalWaNota();
  };

  async function renderIsiModalWaNota() {
    const inv = stateAktif.kandidatInvoices[stateAktif.invoiceIdx] || null;
    const elNama = document.getElementById('wanota-nama');
    const elToko = document.getElementById('wanota-toko-badge');
    const elNomor = document.getElementById('wanota-nomor');
    const elImg = document.getElementById('wanota-preview-img');
    const elLoad = document.getElementById('wanota-preview-loading');

    if (elNama) elNama.textContent = inv ? inv.nama : 'Pelanggan';
    if (elToko) elToko.textContent = inv ? inv.toko : 'TOKO';
    if (elNomor) elNomor.textContent = stateAktif.noTampil;

    window.pilihTemplateWaNota(stateAktif.modePesan || 'auto');

    if (stateAktif.pngUrl) {
      try { URL.revokeObjectURL(stateAktif.pngUrl); } catch (e) {}
      stateAktif.pngUrl = '';
    }
    stateAktif.pngBlob = null;

    if (!inv) {
      if (elImg) elImg.classList.add('hidden');
      if (elLoad) {
        elLoad.classList.remove('hidden');
        elLoad.innerHTML = '<span class="text-slate-400">Data invoice tidak ditemukan untuk nomor ini.</span>';
      }
      return;
    }

    if (elImg) elImg.classList.add('hidden');
    if (elLoad) {
      elLoad.classList.remove('hidden');
      elLoad.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin text-indigo-500 text-lg mb-2 block"></i>Menyiapkan Nota PNG...';
    }

    try {
      const blob = await buatNotaPNG(inv);
      stateAktif.pngBlob = blob;
      stateAktif.pngUrl = URL.createObjectURL(blob);
      const slugNama = inv.nama.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Customer';
      stateAktif.namaFilePng = 'Nota_' + slugNama + '.png';
      if (elImg) {
        elImg.src = stateAktif.pngUrl;
        elImg.classList.remove('hidden');
      }
      if (elLoad) elLoad.classList.add('hidden');
    } catch (err) {
      if (elLoad) {
        elLoad.innerHTML = '<span class="text-rose-500">❌ Gagal membuat Nota PNG.</span>';
      }
    }
  }

  async function salinPngKeClipboard(blob) {
    if (!blob || !navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return true;
    } catch (e) {
      return false;
    }
  }

  function unduhBlobPng(blob, namaFile) {
    if (!blob) return false;
    try {
      if (typeof window.simpanKeTauriData === 'function') {
        window.simpanKeTauriData(blob, namaFile);
        return true;
      }
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = namaFile;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
      return true;
    } catch (e) {
      return false;
    }
  }

  window.salinNotaPngSaja = async function () {
    const ok = await salinPngKeClipboard(stateAktif.pngBlob);
    if (typeof showToast === 'function') {
      showToast(ok ? '✅ Nota PNG disalin! Tinggal Ctrl+V / Tempel di chat WA.' : '❌ Perangkat ini tidak mendukung salin gambar langsung. Gunakan tombol PNG / Share PNG.');
    }
  };

  window.unduhNotaPngSaja = function () {
    const ok = unduhBlobPng(stateAktif.pngBlob, stateAktif.namaFilePng);
    if (typeof showToast === 'function') {
      showToast(ok ? ('✅ Nota PNG diunduh: ' + stateAktif.namaFilePng) : '❌ Gagal mengunduh Nota PNG.');
    }
  };

  async function bukaUrlWA(url, isApp) {
    if (typeof window.bukaLinkEksternalWA === 'function') {
      return await window.bukaLinkEksternalWA(url, isApp);
    }
    if (isApp) window.location.href = url;
    else window.open(url, '_blank');
  }

  window.kirimKeWaDenganNota = async function (mode) {
    const no = stateAktif.noWa;
    if (!no) return;
    const pesan = (document.getElementById('wanota-pesan')?.value || '').trim();

    if (mode === 'copy') {
      try {
        await navigator.clipboard.writeText(stateAktif.noTampil);
        if (typeof showToast === 'function') showToast('📋 Nomor ' + stateAktif.noTampil + ' disalin!');
      } catch (e) {
        if (typeof showToast === 'function') showToast('❌ Gagal menyalin nomor.');
      }
      return;
    }

    if (mode === 'share') {
      if (!stateAktif.pngBlob) {
        if (typeof showToast === 'function') showToast('❌ Gambar Nota PNG belum siap.');
        return;
      }
      try {
        const filePng = new File([stateAktif.pngBlob], stateAktif.namaFilePng, { type: 'image/png' });
        if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [filePng] }))) {
          await navigator.share({
            files: [filePng],
            title: stateAktif.namaFilePng,
            text: pesan
          });
          if (typeof showToast === 'function') showToast('✅ Nota PNG dibagikan!');
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
      // Fallback jika Share file tidak didukung di browser desktop
      const okCopy = await salinPngKeClipboard(stateAktif.pngBlob);
      if (okCopy) {
        if (typeof showToast === 'function') showToast('📋 Share langsung hanya di HP. Nota PNG sudah disalin—klik Buka WA Web / WA Asli lalu tekan Ctrl+V.');
      } else {
        unduhBlobPng(stateAktif.pngBlob, stateAktif.namaFilePng);
        if (typeof showToast === 'function') showToast('📥 Nota PNG diunduh. Lampirkan dari folder Unduhan di WA.');
      }
      return;
    }

    // Mode 'app' (WA Asli) atau 'web' (WA Web)
    let pngDisalin = false;
    let pngDiunduh = false;
    if (stateAktif.pngBlob) {
      pngDisalin = await salinPngKeClipboard(stateAktif.pngBlob);
      if (!pngDisalin) {
        pngDiunduh = unduhBlobPng(stateAktif.pngBlob, stateAktif.namaFilePng);
      }
    }

    const qText = pesan ? ('&text=' + encodeURIComponent(pesan)) : '';
    const urlTarget = mode === 'app'
      ? ('whatsapp://send?phone=' + no + qText)
      : ('https://web.whatsapp.com/send?phone=' + no + qText);

    window.tutupModalWaNota();

    if (typeof showToast === 'function') {
      if (pngDisalin) {
        showToast('✅ Nota PNG disalin & membuka WA! Di chat WA tinggal tekan Ctrl+V / Tempel.');
      } else if (pngDiunduh) {
        showToast('📥 Nota PNG diunduh & membuka WA! Lampirkan file ' + stateAktif.namaFilePng + ' di chat.');
      } else {
        showToast('💬 Membuka WhatsApp dengan pesan otomatis...');
      }
    }

    await bukaUrlWA(urlTarget, mode === 'app');
  };

  function deteksiKonteksKlik() {
    let idCustHint = '';
    let namaHint = '';
    try {
      const ev = window.event;
      const el = ev && (ev.currentTarget || ev.target);
      if (el && typeof el.closest === 'function') {
        const card = el.closest('[data-idcustomer], tr[id^="slip-row-"], .slip-card, .customer-card');
        if (card) {
          if (card.dataset && card.dataset.idcustomer) idCustHint = card.dataset.idcustomer;
          const hNama = card.querySelector('[id^="slip-nama-"], h3, h4');
          if (hNama) namaHint = String(hNama.textContent || '').trim();
        }
      }
    } catch (e) {}
    return { idCustHint, namaHint };
  }

  function pasangHubungiWABaru() {
    if (window.hubungiWA && window.hubungiWA.__waNotaPngV1) return;

    const fnBaru = async function (noTelp, idCustOpt) {
      const no = normTelp(noTelp);
      if (no.length < 9) {
        if (typeof showToast === 'function') showToast('⚠️ Nomor WhatsApp tidak valid!');
        return;
      }

      const ctx = deteksiKonteksKlik();
      const idHint = idCustOpt || ctx.idCustHint || '';
      const kandidat = cariInvoicesUntukNomor(no, idHint, ctx.namaHint);

      stateAktif.noWa = no;
      stateAktif.noTampil = tampilTelp(no);
      stateAktif.kandidatInvoices = kandidat;
      stateAktif.invoiceIdx = 0;
      stateAktif.modePesan = 'auto';

      buatModalWaNota();

      const wrapSel = document.getElementById('wanota-pilih-inv-wrap');
      const selInv = document.getElementById('wanota-select-inv');
      if (wrapSel && selInv) {
        if (kandidat.length > 1) {
          selInv.innerHTML = kandidat.map((inv, idx) => {
            const srm = inv.daftarSarimbit.join(', ') || 'Pesanan';
            return `<option value="${idx}">${inv.nama} — ${srm} (${inv.totalPcs} pcs • Sisa ${rp(inv.sisaTagihan)})</option>`;
          }).join('');
          wrapSel.classList.remove('hidden');
        } else {
          wrapSel.classList.add('hidden');
        }
      }

      document.getElementById('modal-wa-nota-png')?.classList.remove('hidden');
      await renderIsiModalWaNota();
    };

    fnBaru.__waNotaPngV1 = true;
    window.hubungiWA = fnBaru;
  }

  pasangHubungiWABaru();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', pasangHubungiWABaru);
  }
  window.addEventListener('load', pasangHubungiWABaru);
})();
