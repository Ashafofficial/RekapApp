/* HMR_NOTA_PDF_SHARED_V1 - Modul Generator Nota PDF Bersama (rincian-customer.html & unduh-nota.html) */
(function () {
    if (window.__hmrNotaPdfSharedLoaded) return;
    window.__hmrNotaPdfSharedLoaded = true;

    function fmtRpFallback(n) {
        if (typeof window.formatRp === 'function') return window.formatRp(n);
        return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
    }

    function bacaSettingsAman() {
        try {
            if (typeof appSettings !== 'undefined' && appSettings && typeof appSettings === 'object') return appSettings;
        } catch (e) {}
        try {
            if (window.appSettings && typeof window.appSettings === 'object') return window.appSettings;
        } catch (e) {}
        try {
            const raw = localStorage.getItem('sarimbitSettings');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') return parsed;
            }
        } catch (e) {}
        return { nama: 'HABIBACOLLECTIONS', kontak: '08111341234', catatan: 'Terima kasih telah berbelanja.' };
    }

    function ambilSemuaOrderAman() {
        try {
            if (typeof orderData !== 'undefined' && Array.isArray(orderData) && orderData.length > 0) return orderData;
        } catch (e) {}
        try {
            if (Array.isArray(window.orderData) && window.orderData.length > 0) return window.orderData;
        } catch (e) {}
        try {
            if (window.top && window.top.__hmrSharedCache && Array.isArray(window.top.__hmrSharedCache.orders)) {
                return window.top.__hmrSharedCache.orders;
            }
        } catch (e) {}
        return [];
    }

    function ambilRiwayatBayarPdf(head) {
        if (typeof window.dapatkanRiwayatAman === 'function') return window.dapatkanRiwayatAman(head);
        if (typeof window.hmrAmbilRiwayatBayarMurni === 'function') return window.hmrAmbilRiwayatBayarMurni(head);
        let raw = head && head.riwayat_pembayaran;
        if (typeof raw === 'string' && raw.trim()) {
            try { raw = JSON.parse(raw); } catch (e) { raw = []; }
        }
        if (Array.isArray(raw)) {
            const murni = raw.filter(b => b && !b._audit && Number(b.nominal) > 0);
            if (murni.length > 0) return murni;
        }
        return [
            { nominal: Number((head && head.cicilan1) || 0) },
            { nominal: Number((head && head.cicilan2) || 0) },
            { nominal: Number((head && head.cicilan3) || 0) }
        ].filter(b => b.nominal > 0);
    }

    window.ambilNamaFileLogoToko = function ambilNamaFileLogoToko(namaToko) {
        const upper = String(namaToko || '').toUpperCase();
        if (upper.includes('MASARA')) return 'logo-masara.png';
        if (upper.includes('HABIBA')) return 'logo-habiba.png';
        return 'logo-toko.png';
    };

    window.loadLogoNotaPdfCached = function loadLogoNotaPdfCached(url, cacheObj) {
        const cache = cacheObj || (window.__hmrPdfLogoCache = window.__hmrPdfLogoCache || {});
        if (Object.prototype.hasOwnProperty.call(cache, url)) {
            return Promise.resolve(cache[url]);
        }
        const inflight = (window.__hmrPdfLogoInflight = window.__hmrPdfLogoInflight || {});
        if (inflight[url]) return inflight[url];

        inflight[url] = new Promise((resolve) => {
            let selesai = false;
            const finish = (val) => {
                if (selesai) return;
                selesai = true;
                cache[url] = val;
                delete inflight[url];
                resolve(val);
            };
            const timer = setTimeout(() => finish(null), 2500);
            try {
                const img = new Image();
                img.crossOrigin = 'Anonymous';
                img.onload = () => {
                    clearTimeout(timer);
                    try {
                        const maxDim = 240;
                        const srcW = img.naturalWidth || img.width || maxDim;
                        const srcH = img.naturalHeight || img.height || maxDim;
                        const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
                        const dstW = Math.max(1, Math.round(srcW * scale));
                        const dstH = Math.max(1, Math.round(srcH * scale));
                        const canvas = document.createElement('canvas');
                        canvas.width = dstW;
                        canvas.height = dstH;
                        const ctx = canvas.getContext('2d');
                        ctx.imageSmoothingEnabled = true;
                        ctx.imageSmoothingQuality = 'high';
                        ctx.drawImage(img, 0, 0, dstW, dstH);
                        finish(canvas.toDataURL('image/png'));
                    } catch (e) {
                        finish(null);
                    }
                };
                img.onerror = () => {
                    clearTimeout(timer);
                    finish(null);
                };
                img.src = url;
            } catch (e) {
                clearTimeout(timer);
                finish(null);
            }
        });
        return inflight[url];
    };

    window.renderNotaPdfKeDoc = async function renderNotaPdfKeDoc(doc, idCustomer, logoCache = null, preItems = null, tglCetakStr = null) {
        const idStr = String(idCustomer || '').trim();
        const sumberOrders = Array.isArray(preItems) ? preItems : ambilSemuaOrderAman();
        const items = Array.isArray(preItems)
            ? preItems.filter(o => o && o.syncstatus !== -1)
            : sumberOrders.filter(o => o && o.syncstatus !== -1 && (String(o.idcustomer || '') === idStr || String(o.idCustomer || '') === idStr));
        if (items.length === 0) return { ok: false, reason: 'Data tidak ditemukan' };

        const cfg = bacaSettingsAman();
        const head = items[0];
        const namaToko = head.toko || cfg.nama || 'HABIBACOLLECTIONS';
        let kontakToko = cfg.kontak || '08111341234';
        const namaFileLogo = window.ambilNamaFileLogoToko(namaToko);

        if (String(namaToko || '').toUpperCase().includes('MASARA')) {
            kontakToko = '082123846261';
        } else if (String(namaToko || '').toUpperCase().includes('HABIBA')) {
            kontakToko = '08111341234';
        }

        const cacheAktif = logoCache || (window.__hmrPdfLogoCache = window.__hmrPdfLogoCache || {});
        const logoDataUrl = Object.prototype.hasOwnProperty.call(cacheAktif, namaFileLogo)
            ? cacheAktif[namaFileLogo]
            : await window.loadLogoNotaPdfCached(namaFileLogo, cacheAktif);

        if (logoDataUrl) {
            doc.addImage(logoDataUrl, 'PNG', 14, 15, 22, 22, namaFileLogo, 'FAST');
        } else {
            doc.setFillColor(241, 245, 249); doc.setDrawColor(226, 232, 240);
            doc.circle(25, 26, 11, 'FD');
            doc.setFontSize(8); doc.setTextColor(150); doc.text('LOGO', 21, 27);
        }

        doc.setFontSize(22); doc.setTextColor(30, 41, 59); doc.setFont(undefined, 'bold');
        doc.text(String(namaToko || 'TOKO').toUpperCase(), 42, 22);
        doc.setFontSize(9); doc.setTextColor(100, 116, 139); doc.setFont(undefined, 'normal');
        doc.text(`WA: ${kontakToko}`, 42, 32);

        doc.setFontSize(24); doc.setTextColor(226, 232, 240); doc.setFont(undefined, 'bold');
        doc.text('INVOICE', 195, 22, { align: 'right' });
        doc.setFontSize(9); doc.setTextColor(148, 163, 184); doc.setFont(undefined, 'bold');

        doc.text('Nomor Nota:', 135, 28);
        doc.setTextColor(30, 41, 59);
        doc.text(idStr.substring(0, 20), 195, 28, { align: 'right' });

        doc.setTextColor(148, 163, 184);
        doc.text('Tanggal Cetak:', 135, 33);
        doc.setTextColor(30, 41, 59);
        const tglCetak = tglCetakStr || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        doc.text(tglCetak, 195, 33, { align: 'right' });

        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.2);
        doc.line(14, 42, 196, 42);

        doc.setFillColor(248, 250, 252);
        doc.roundedRect(14, 46, 182, 35, 3, 3, 'FD');
        doc.setFontSize(8); doc.setTextColor(148, 163, 184); doc.setFont(undefined, 'bold');
        doc.text('TAGIHAN & PENGIRIMAN KEPADA:', 18, 53);
        doc.setFontSize(12); doc.setTextColor(30, 41, 59);
        doc.text((head.customer || '-').toUpperCase(), 18, 59);
        doc.setFontSize(9); doc.setTextColor(71, 85, 105); doc.setFont(undefined, 'normal');
        doc.text(`WA: ${head.telepon || head.telp || '-'}`, 18, 65);

        const splitAlamat = doc.splitTextToSize(head.alamat || '-', 170);
        doc.text(splitAlamat, 18, 70);

        const tableBody = items.map((it, idx) => [
            idx + 1,
            `${it.sarimbit} - ${it.barang}\nVarian: ${it.varian} / Size: ${it.size}`,
            it.jumlah,
            fmtRpFallback(it.harga || 0),
            fmtRpFallback((Number(it.harga) || 0) * (Number(it.jumlah) || 0))
        ]);

        let finalY = 86;

        doc.autoTable({
            startY: 86,
            head: [['No', 'Nama Barang & Detail', 'Qty', 'Harga Satuan', 'Subtotal']],
            body: tableBody,
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
            styles: { fontSize: 9, cellPadding: 4, valign: 'middle' },
            columnStyles: {
                0: { halign: 'center', cellWidth: 10 },
                2: { halign: 'center', fontStyle: 'bold', cellWidth: 15 },
                3: { halign: 'right', cellWidth: 35 },
                4: { halign: 'right', fontStyle: 'bold', textColor: [30, 41, 59], cellWidth: 35 }
            },
            didDrawPage: function (data) { finalY = data.cursor.y; }
        });

        const totalBelanja = items.reduce((sum, it) => sum + ((Number(it.harga) || 0) * (Number(it.jumlah) || 0)), 0);
        const ongkir = items.reduce((mx, it) => Math.max(mx, Number(it && it.ongkir) || 0), 0);

        const tipeDiskon = head.diskonTipe || 'none';
        const nilaiDiskon = Number(head.diskonNilai) || 0;
        let totalDiskon = 0;
        if (tipeDiskon === 'persen') {
            totalDiskon = (totalBelanja * nilaiDiskon) / 100;
        } else if (tipeDiskon === 'angka') {
            totalDiskon = nilaiDiskon;
        }

        let grandTotal = totalBelanja - totalDiskon + ongkir;
        if (grandTotal < 0) grandTotal = 0;

        const riwayatBayar = ambilRiwayatBayarPdf(head);
        const totalMasuk = riwayatBayar.reduce((sum, b) => sum + (Number(b.nominal) || 0), 0);
        const sisaTagihan = grandTotal - totalMasuk;
        const isLunas = sisaTagihan <= 0;

        let yInfo = finalY + 10;
        const estimasiTinggi = 86 + (Math.max(1, riwayatBayar.length) * 6);
        if (yInfo + estimasiTinggi > 285) {
            doc.addPage();
            yInfo = 20;
        }

        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.2);
        doc.line(100, yInfo, 196, yInfo);

        yInfo += 6;
        doc.setFontSize(9); doc.setTextColor(100, 116, 139); doc.setFont(undefined, 'normal');
        doc.text(`Total Belanja Barang (${items.reduce((s, i) => s + (Number(i.jumlah) || 0), 0)} Pcs)`, 100, yInfo);
        doc.setTextColor(30, 41, 59); doc.setFont(undefined, 'bold');
        doc.text(fmtRpFallback(totalBelanja), 196, yInfo, { align: 'right' });

        if (totalDiskon > 0) {
            yInfo += 6;
            doc.setTextColor(244, 63, 94);
            doc.setFont(undefined, 'normal');
            const teksLabelDiskon = tipeDiskon === 'persen' ? `Diskon Order (${nilaiDiskon}%)` : 'Diskon Order (Nominal)';
            doc.text(teksLabelDiskon, 100, yInfo);
            doc.setFont(undefined, 'bold');
            doc.text(`- ${fmtRpFallback(totalDiskon)}`, 196, yInfo, { align: 'right' });
        }

        yInfo += 6;
        doc.setTextColor(100, 116, 139); doc.setFont(undefined, 'normal');
        doc.text('Biaya Ongkos Kirim', 100, yInfo);
        doc.setTextColor(30, 41, 59); doc.setFont(undefined, 'bold');
        doc.text(fmtRpFallback(ongkir), 196, yInfo, { align: 'right' });

        yInfo += 4;
        doc.setFillColor(241, 245, 249);
        doc.roundedRect(100, yInfo, 96, 10, 2, 2, 'FD');
        doc.setTextColor(30, 41, 59); doc.setFont(undefined, 'bold');
        doc.text('GRAND TOTAL', 104, yInfo + 6.5);
        doc.setTextColor(37, 99, 235); doc.setFontSize(11);
        doc.text(fmtRpFallback(grandTotal), 192, yInfo + 6.5, { align: 'right' });

        yInfo += 16;
        if (riwayatBayar.length === 0) {
            doc.setFontSize(9); doc.setTextColor(100, 116, 139); doc.setFont(undefined, 'normal');
            doc.text('Pembayaran Masuk (DP/Cicilan 1)', 104, yInfo);
            doc.setTextColor(5, 150, 105); doc.setFont(undefined, 'bold');
            doc.text(`- ${fmtRpFallback(0)}`, 192, yInfo, { align: 'right' });
            yInfo += 6;
        } else {
            riwayatBayar.forEach((byr, idx) => {
                const isTerakhir = idx === riwayatBayar.length - 1;
                let labelBayar = '';
                if (isLunas && isTerakhir) {
                    labelBayar = 'Pembayaran Masuk (Pelunasan)';
                } else if (idx === 0) {
                    labelBayar = 'Pembayaran Masuk (DP/Cicilan 1)';
                } else {
                    labelBayar = `Pembayaran Masuk (Cicilan ${idx + 1})`;
                }

                doc.setFontSize(9); doc.setTextColor(100, 116, 139); doc.setFont(undefined, 'normal');
                doc.text(labelBayar, 104, yInfo);
                doc.setTextColor(5, 150, 105); doc.setFont(undefined, 'bold');
                doc.text(`- ${fmtRpFallback(Number(byr.nominal) || 0)}`, 192, yInfo, { align: 'right' });
                yInfo += 6;
            });
        }

        if (isLunas) {
            doc.setFillColor(236, 253, 245);
            doc.setDrawColor(16, 185, 129);
            doc.setLineWidth(0.5);
            doc.roundedRect(100, yInfo, 96, 14, 2, 2, 'DF');
            doc.setTextColor(5, 150, 105);
            doc.setFontSize(10); doc.setFont(undefined, 'bold');
            doc.text('STATUS TAGIHAN', 104, yInfo + 9);
            doc.setFontSize(14);
            doc.text('LUNAS', 192, yInfo + 9.5, { align: 'right' });
        } else {
            doc.setFillColor(255, 241, 242);
            doc.setDrawColor(244, 63, 94);
            doc.setLineWidth(0.5);
            doc.roundedRect(100, yInfo, 96, 14, 2, 2, 'DF');
            doc.setTextColor(225, 29, 72);
            doc.setFontSize(10); doc.setFont(undefined, 'bold');
            doc.text('SISA TAGIHAN', 104, yInfo + 9);
            doc.setFontSize(14);
            doc.text(fmtRpFallback(sisaTagihan), 192, yInfo + 9.5, { align: 'right' });
        }
        yInfo += 30;
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.2);
        doc.line(14, yInfo, 196, yInfo);

        yInfo += 6;
        doc.setFontSize(8); doc.setTextColor(30, 41, 59); doc.setFont(undefined, 'bold');
        doc.text('CATATAN PEMBELIAN', 105, yInfo, { align: 'center' });

        yInfo += 4;
        doc.setFontSize(8); doc.setTextColor(100, 116, 139); doc.setFont(undefined, 'italic');
        const catatanSplit = doc.splitTextToSize(`"Barang PO (Pre-Order) akan dikirimkan sesuai estimasi jadwal ready. ${cfg.catatan || 'Terima kasih telah berbelanja.'}"`, 160);
        doc.text(catatanSplit, 105, yInfo, { align: 'center' });

        const srmNota = [...new Set(items.map(o => o.sarimbit).filter(Boolean))].join(', ') || '-';
        return { ok: true, nama: (head.customer || 'Tanpa Nama').toUpperCase(), srmNota };
    };

    window.printPdfNota = async function printPdfNota(idCustomer, preItemsOpt, opts) {
        const idStr = String(idCustomer || '').trim();
        const sumberOrders = Array.isArray(preItemsOpt) ? preItemsOpt : ambilSemuaOrderAman();
        const items = Array.isArray(preItemsOpt)
            ? preItemsOpt.filter(o => o && o.syncstatus !== -1)
            : sumberOrders.filter(o => o && o.syncstatus !== -1 && (String(o.idcustomer || '') === idStr || String(o.idCustomer || '') === idStr));
        if (items.length === 0) {
            if (typeof showToast === 'function') showToast('⚠️ Data tidak ditemukan!');
            return { ok: false, reason: 'Data tidak ditemukan' };
        }

        if (typeof showToast === 'function') showToast('⏳ Sedang memproses PDF Nota...');
        try {
            if ((!window.jspdf || !window.jspdf.jsPDF) && typeof window.ensureVendor === 'function') {
                await window.ensureVendor(['jspdf', 'filesaver']);
            }
            if (!window.jspdf || !window.jspdf.jsPDF) {
                throw new Error('Library jsPDF belum siap');
            }
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF('p', 'mm', 'a4');
            const hasil = await window.renderNotaPdfKeDoc(doc, idStr, window.__hmrPdfLogoCache || (window.__hmrPdfLogoCache = {}), items);
            if (!hasil || !hasil.ok) {
                if (typeof showToast === 'function') showToast('⚠️ Data tidak ditemukan!');
                return { ok: false, reason: 'Render gagal' };
            }

            const cleanName = (hasil.nama || 'Nota').replace(/[^a-zA-Z0-9]/g, '_');
            const namaFile = `NOTA_${cleanName}.pdf`;
            const pdfBlob = doc.output('blob');
            window.__hmrLastSinglePdfInfo = { nama: hasil.nama, pages: doc.internal.getNumberOfPages(), filename: namaFile, blob: pdfBlob };

            if (typeof window.simpanKeTauriData === 'function') {
                await Promise.resolve(window.simpanKeTauriData(pdfBlob, namaFile));
            } else if (typeof window.saveAs === 'function') {
                await Promise.resolve(window.saveAs(pdfBlob, namaFile));
            } else {
                const u = URL.createObjectURL(pdfBlob);
                const a = document.createElement('a');
                a.href = u;
                a.download = namaFile;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 4000);
            }

            if (typeof showToast === 'function') showToast('✅ PDF Nota Berhasil Diunduh!');
            if (!(opts && opts.skipLog) && typeof catatLog === 'function') {
                const logAction = (opts && opts.logAction) || 'DOWNLOAD';
                const logModule = (opts && opts.logModule) || 'SLIP';
                const logDetail = (opts && opts.logDetail) || `Mengunduh PDF Nota Customer: ${hasil.nama} (Sarimbit: ${hasil.srmNota}) [ID: ${idStr}]`;
                catatLog(logAction, logModule, logDetail);
            }
            return { ok: true, nama: hasil.nama, filename: namaFile, blob: pdfBlob, pages: doc.internal.getNumberOfPages() };
        } catch (errPdf) {
            console.error('[printPdfNota] Gagal unduh PDF:', errPdf);
            if (typeof showToast === 'function') showToast('❌ Gagal mengunduh PDF Nota: ' + (errPdf && errPdf.message ? errPdf.message : 'Error'));
            return { ok: false, error: errPdf };
        }
    };
})();
