// =========================================================================
// MODUL RINCIAN CUSTOMER KHUSUS APK ANDROID (v5 - DOM LANGSUNG & MONOKROM)
// =========================================================================
(function () {
    let modalRefs = null;
    window.currentAndroidSlipId = null;

    window.isApkAndroid = function () {
        const params = new URLSearchParams(window.location.search || '');
        if (params.get('mode') === 'android') return true;
        if (params.get('mode') === 'desktop') return false;

        const ua = (navigator.userAgent || '').toLowerCase();
        const plat = (navigator.platform || '').toLowerCase();

        if ((window.__TAURI__ || window.__TAURI_INTERNALS__) && (plat.includes('win') || plat.includes('mac') || ua.includes('windows') || ua.includes('macintosh'))) {
            return false;
        }

        if (ua.includes('android') || plat.includes('android')) {
            return true;
        }

        const isIOS = /iphone|ipad|ipod/.test(ua);
        const isTouchMobile = window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(hover: none)').matches;
        return !isIOS && isTouchMobile && window.innerWidth < 900;
    };

    function pastikanWadahKartu() {
        const tbody = document.getElementById('tbody-slip');
        if (!tbody) return null;
        const tableWrapper = tbody.closest('.overflow-x-auto');
        let wadah = document.getElementById('wadah-slip-android');
        if (!wadah && tableWrapper && tableWrapper.parentElement) {
            wadah = document.createElement('div');
            wadah.id = 'wadah-slip-android';
            wadah.className = 'hidden p-2.5 space-y-3 w-full max-w-full overflow-x-hidden';
            tableWrapper.parentElement.insertBefore(wadah, tableWrapper);
        }
        return { wadah, tableWrapper };
    }

    function getModalRefs() {
        if (modalRefs && document.body.contains(modalRefs.modal)) {
            return modalRefs;
        }

        document.querySelectorAll('#modalDetailAndroidSlip').forEach(el => el.remove());

        const modal = document.createElement('div');
        modal.id = 'modalDetailAndroidSlip';
        modal.className = 'hidden fixed inset-0 z-[200] bg-slate-900/50 flex items-end justify-center p-0 opacity-0 pointer-events-none transition-opacity duration-300';
        modal.addEventListener('click', function (e) {
            if (e.target === modal) window.tutupModalDetailAndroidSlip();
        });

        const content = document.createElement('div');
        content.id = 'modalDetailAndroidSlipContent';
        content.className = 'ios-glass bg-white/95 rounded-t-[2.2rem] w-full max-w-lg shadow-[0_-20px_60px_rgba(0,0,0,0.25)] border-t border-white flex flex-col max-h-[90vh] overflow-hidden transform translate-y-12 scale-[0.98] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]';

        const header = document.createElement('div');
        header.className = 'px-5 py-4 bg-transparent border-b border-slate-200/70 flex justify-between items-center gap-3 shrink-0';

        const headerLeft = document.createElement('div');
        headerLeft.className = 'min-w-0';

        const badgeRow = document.createElement('div');
        badgeRow.className = 'flex items-center gap-1.5 flex-wrap mb-1';

        const elToko = document.createElement('span');
        elToko.className = 'px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[9px] font-black uppercase tracking-wider';
        elToko.textContent = '-';

        const elSumber = document.createElement('span');
        elSumber.className = 'px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[9px] font-bold';
        elSumber.textContent = '-';

        badgeRow.appendChild(elToko);
        badgeRow.appendChild(elSumber);

        const elNama = document.createElement('h3');
        elNama.className = 'font-black text-base text-slate-800 tracking-tight leading-tight break-words';
        elNama.textContent = 'NAMA CUSTOMER';

        const elTgl = document.createElement('p');
        elTgl.className = 'text-[10px] font-semibold text-slate-500 mt-0.5 truncate';
        elTgl.textContent = '-';

        headerLeft.appendChild(badgeRow);
        headerLeft.appendChild(elNama);
        headerLeft.appendChild(elTgl);

        const btnCloseX = document.createElement('button');
        btnCloseX.type = 'button';
        btnCloseX.setAttribute('aria-label', 'Tutup');
        btnCloseX.className = 'w-11 h-11 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shadow-sm active:scale-95 transition-all shrink-0';
        btnCloseX.innerHTML = '<i class="fa-solid fa-xmark text-sm font-bold"></i>';
        btnCloseX.addEventListener('click', function () {
            window.tutupModalDetailAndroidSlip();
        });

        header.appendChild(headerLeft);
        header.appendChild(btnCloseX);

        const elBody = document.createElement('div');
        elBody.className = 'flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-transparent';

        const elAksi = document.createElement('div');
        elAksi.className = 'px-4 py-3.5 bg-white/95 backdrop-blur-xl border-t border-slate-200/70 shrink-0';

        content.appendChild(header);
        content.appendChild(elBody);
        content.appendChild(elAksi);
        modal.appendChild(content);
        document.body.appendChild(modal);

        modalRefs = { modal, content, elToko, elSumber, elNama, elTgl, elBody, elAksi };
        return modalRefs;
    }

    let _lastAndroidMode = null;
    let _pendingAndroidRenderAfterBlur = false;
    let _lastDirectGroups = null;
    const _ongkirDebounceMap = new Map();

    function sedangFokusInputAndroid() {
        try {
            const ae = document.activeElement;
            const w = document.getElementById('wadah-slip-android');
            return Boolean(ae && w && w.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT'));
        } catch (e) { return false; }
    }

    function sinkronModeAndroid(dariResize, skipRender) {
        const aktif = window.isApkAndroid();
        document.body.classList.toggle('is-android-apk', aktif);
        const el = pastikanWadahKartu();
        if (el && el.tableWrapper && el.wadah) {
            el.tableWrapper.style.display = aktif ? 'none' : '';
            el.wadah.style.display = aktif ? 'flex' : 'none';
            el.wadah.style.flexDirection = 'column';
        }
        const modeBerubah = _lastAndroidMode !== aktif;
        _lastAndroidMode = aktif;
        if (skipRender) return;
        if (aktif) {
            if (dariResize && !modeBerubah && el && el.wadah && el.wadah.children.length > 0) {
                return;
            }
            if (_lastDirectGroups !== null) {
                window.renderSlipAndroidCardsFromData(_lastDirectGroups);
            } else {
                window.renderSlipAndroidCards();
            }
        } else if (dariResize && modeBerubah && typeof window.renderSlip === 'function') {
            window.__hmrAndroidDirectRenderActive = false;
            window.renderSlip();
        }
    }

    /* HMR_ONGKIR_SAFE_V3 */
    window.ubahOngkirDariAndroid = function (idCustomer, idAman, nilaiBaru, inputEl) {
        const keyTimer = String(idCustomer || idAman || '');
        if (_ongkirDebounceMap.has(keyTimer)) {
            clearTimeout(_ongkirDebounceMap.get(keyTimer));
            _ongkirDebounceMap.delete(keyTimer);
        }
        const ongkirBersih = typeof window.hmrParseRupiahMurni === 'function'
            ? window.hmrParseRupiahMurni(nilaiBaru)
            : (parseInt(String(nilaiBaru == null ? '' : nilaiBaru).replace(/[^0-9]/g, ''), 10) || 0);
        if (inputEl && inputEl.dataset) {
            if (inputEl.dataset.lastSaved === String(ongkirBersih) || inputEl.dataset.savingVal === String(ongkirBersih)) return;
            inputEl.dataset.savingVal = String(ongkirBersih);
        }
        const dijalankan = typeof updateDataDirect === 'function' ? updateDataDirect(idCustomer, 'ongkir', ongkirBersih) : false;
        if (!dijalankan) {
            if (inputEl && inputEl.dataset) delete inputEl.dataset.savingVal;
            return;
        }
        const inpDesktop = document.getElementById('slip-ongkir-' + idAman);
        if (inpDesktop) {
            inpDesktop.value = ongkirBersih > 0 ? ongkirBersih.toLocaleString('id-ID') : '0';
        }
    };

    window.onInputOngkirAndroid = function (el, idCustomer, idAman) {
        if (window.hmrFormatRibuanInput) window.hmrFormatRibuanInput(el);
        const keyTimer = String(idCustomer || idAman || '');
        if (_ongkirDebounceMap.has(keyTimer)) clearTimeout(_ongkirDebounceMap.get(keyTimer));
        const valSnap = el ? el.value : '0';
        _ongkirDebounceMap.set(keyTimer, setTimeout(() => {
            _ongkirDebounceMap.delete(keyTimer);
            window.ubahOngkirDariAndroid(idCustomer, idAman, el ? el.value : valSnap, el);
        }, 550));
    };

    window.onBlurOngkirAndroid = function (el, idCustomer, idAman) {
        if (el && !String(el.value || '').trim()) el.value = '0';
        window.ubahOngkirDariAndroid(idCustomer, idAman, el ? el.value : '0', el);
        if (_pendingAndroidRenderAfterBlur) {
            _pendingAndroidRenderAfterBlur = false;
            setTimeout(() => {
                if (!sedangFokusInputAndroid()) window.renderSlipAndroidCards();
            }, 120);
        }
    };

    function flushSemuaInputOngkirAndroid() {
        try {
            document.querySelectorAll('#wadah-slip-android input.input-and-ongkir').forEach((inp) => {
                const idCust = inp.dataset.idCust || '';
                const idAman = inp.dataset.idAman || '';
                if (!idCust) return;
                const valNum = typeof window.hmrParseRupiahMurni === 'function'
                    ? window.hmrParseRupiahMurni(inp.value)
                    : (parseInt(String(inp.value || '').replace(/[^0-9]/g, ''), 10) || 0);
                if (inp.dataset.lastSaved !== String(valNum)) {
                    window.ubahOngkirDariAndroid(idCust, idAman, valNum, inp);
                }
            });
        } catch (e) {}
    }
    window.addEventListener('pagehide', flushSemuaInputOngkirAndroid);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushSemuaInputOngkirAndroid();
    });

    window.ubahKurirDariAndroid = function (idCustomer, idAman, kurirBaru) {
        const selDesktop = document.getElementById('slip-eks-' + idAman);
        if (selDesktop) selDesktop.value = kurirBaru;
        if (typeof updateDataDirect === 'function') updateDataDirect(idCustomer, 'ekspedisi', kurirBaru);
        setTimeout(() => {
            if (window.currentAndroidSlipId === idCustomer) {
                window.renderIsiModalDetailAndroidSlip(idCustomer);
            }
        }, 120);
    };

    function _bangunHtmlKartuAndroid(idCust, idAman, items, alertHtmlOverride) {
        const esc = typeof escapeHTML === 'function'
            ? escapeHTML
            : (s) => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
        const fmtRp = typeof formatRp === 'function'
            ? formatRp
            : (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
        const escJsAttr = (s) => String(s || '')
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\r|\n/g, ' ');

        const head = items[0];
        const namaCust = (head.customer || 'TANPA NAMA').toUpperCase();
        const namaAmanJs = escJsAttr(namaCust);
        const idCustJs = escJsAttr(idCust);
        const telpCust = head.telepon || head.telp || '-';
        const telpAmanJs = String(telpCust).replace(/['"\r\n]/g, '').trim();
        const tokoCust = (head.toko || 'TIDAK ADA TOKO').toUpperCase();
        const ongkir = items.reduce((mx, it) => Math.max(mx, Number(it.ongkir) || 0), 0);

        const mapSarimbit = new Map();
        let totalPcs = 0;
        let totalBelanja = 0;
        for (let j = 0; j < items.length; j++) {
            const it = items[j];
            const srm = String(it.sarimbit || '-').replace(/\s+/g, ' ').trim();
            const qty = Number(it.jumlah) || 0;
            const hrg = Number(it.harga) || 0;
            totalPcs += qty;
            totalBelanja += qty * hrg;
            const k = srm.toLowerCase();
            if (!mapSarimbit.has(k)) mapSarimbit.set(k, { nama: srm, qty: 0 });
            mapSarimbit.get(k).qty += qty;
        }

        const listSarimbitHTML = Array.from(mapSarimbit.values()).map(s => `
                <div class="flex items-center justify-between gap-2 text-[11px]">
                    <span class="font-bold text-slate-700 truncate">${esc(s.nama)}</span>
                    <span class="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-[10px] font-black shrink-0 tabular-nums">${s.qty} Pcs</span>
                </div>`).join('');

        const dTipe = head.diskonTipe || 'none';
        const dNilai = Number(head.diskonNilai) || 0;
        const totalDiskon = dTipe === 'persen' ? (totalBelanja * dNilai) / 100 : (dTipe === 'angka' ? dNilai : 0);
        const grandTotal = Math.max(0, totalBelanja - totalDiskon) + ongkir;
        const riwayat = typeof window.dapatkanRiwayatAman === 'function' ? window.dapatkanRiwayatAman(head) : [];
        const totalBayar = riwayat.reduce((s, b) => s + (Number(b.nominal) || 0), 0);
        const sisaTagihan = grandTotal - totalBayar;
        const isLunas = sisaTagihan <= 0 && grandTotal > 0;
        const alertHtml = alertHtmlOverride || '';

        return `
            <div data-idcustomer="${esc(String(idCust))}" class="slip-card bg-white/95 rounded-[1.5rem] border border-white/95 shadow-[0_4px_16px_rgba(15,23,42,0.05)] overflow-hidden w-full relative">
                <div class="flex items-start justify-between gap-2 pr-3.5 pb-1">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <div class="bg-indigo-50 border-b border-r border-indigo-200/80 px-3 py-1 rounded-br-2xl shadow-sm shrink-0">
                            <span class="text-[8.5px] text-indigo-700 uppercase font-black tracking-wider block leading-none">${esc(tokoCust)}</span>
                        </div>
                        ${alertHtml ? `<div class="inline-flex shrink-0 mt-1">${alertHtml}</div>` : ''}
                    </div>
                    <button type="button" onclick="bukaModalDetailAndroidSlip('${idCustJs}')" class="mt-2 px-4 h-10 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-[10px] font-black tracking-wide shadow-sm active:scale-95 transition-colors flex items-center gap-1.5 shrink-0">
                        <i class="fa-solid fa-up-right-from-square text-[10px]"></i> Lihat Orderan
                    </button>
                </div>

                <div class="px-3.5 pt-2.5 pb-2 space-y-1.5">
                    <div class="font-black text-[13.5px] text-slate-800 leading-snug break-words">${esc(namaCust)}</div>
                    <button type="button" onclick="event.stopPropagation(); hubungiWA('${telpAmanJs}', '${idCustJs}')" class="inline-flex items-center gap-1.5 h-10 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 rounded-full active:scale-95 transition-colors">
                        <i class="fa-brands fa-whatsapp text-emerald-500 text-sm"></i>
                        <span>${esc(telpCust)}</span>
                    </button>
                </div>

                <div class="mx-3.5 mb-2.5 p-2.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                    <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                        Orderan Sarimbit
                    </div>
                    ${listSarimbitHTML}
                </div>

                <div class="px-3.5 pb-3.5 grid grid-cols-2 gap-2">
                    <div class="bg-orange-50/80 border border-orange-200/70 rounded-2xl p-2.5 flex flex-col justify-between">
                        <label class="text-[8.5px] font-black text-orange-600 uppercase tracking-wider flex items-center gap-1 mb-1">
                            <i class="fa-solid fa-truck-fast text-[9px]"></i> Biaya Ongkir
                        </label>
                        <div class="flex items-center bg-white rounded-full border border-orange-200 px-2.5 h-10 shadow-inner">
                            <span class="text-[10px] font-black text-orange-400 mr-1 select-none">Rp</span>
                            <input type="text" inputmode="numeric" enterkeyhint="done" data-id-cust="${esc(String(idCust))}" data-id-aman="${idAman}" data-last-saved="${ongkir}" value="${ongkir>0?Number(ongkir).toLocaleString('id-ID'):'0'}" onfocus="if(this.value==='0')this.value='';" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}" onblur="onBlurOngkirAndroid(this, '${idCustJs}', '${idAman}')" oninput="onInputOngkirAndroid(this, '${idCustJs}', '${idAman}')" onchange="ubahOngkirDariAndroid('${idCustJs}', '${idAman}', this.value, this)" class="input-and-ongkir w-full bg-transparent text-xs font-black text-orange-700 outline-none border-none p-0 tabular-nums" placeholder="0">
                        </div>
                    </div>

                    <div class="bg-blue-50/80 border border-blue-200/70 rounded-2xl p-2.5 flex flex-col justify-between gap-1.5">
                        <div class="flex items-center justify-between gap-1">
                            <span class="text-[8.5px] font-black text-blue-700 uppercase tracking-wider truncate">Pembayaran</span>
                            <span class="text-[8px] font-black px-1.5 py-0.5 rounded-full ${isLunas ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'} shrink-0">${isLunas ? 'Lunas' : 'Sisa'}</span>
                        </div>
                        <div class="text-[10px] font-black ${isLunas ? 'text-emerald-700' : 'text-slate-700'} tabular-nums truncate leading-none">
                            ${totalBayar > 0 ? fmtRp(totalBayar) : 'Rp 0'}
                        </div>
                        <button type="button" onclick="bukaModalRiwayatSlip('${idAman}', '${idCustJs}', '${namaAmanJs}')" class="btn-and-bayar w-full h-10 rounded-full bg-white hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 text-[10px] font-black uppercase tracking-wider shadow-sm active:scale-95 transition-colors flex items-center justify-center gap-1">
                            <i class="fa-solid fa-wallet text-[10px]"></i> Pembayaran
                        </button>
                    </div>
                </div>
            </div>`;
    }

    // RENDER LANGSUNG DARI DATA PAGINASI renderSlip() — TANPA BANGUN TABEL DESKTOP GANDA
    window.renderSlipAndroidCardsFromData = function (paginatedGroups) {
        _lastDirectGroups = Array.isArray(paginatedGroups) ? paginatedGroups : [];
        window.__hmrAndroidDirectRenderActive = true;
        sinkronModeAndroid(false, true);
        if (sedangFokusInputAndroid()) {
            _pendingAndroidRenderAfterBlur = true;
            return;
        }
        const el = pastikanWadahKartu();
        if (!el || !el.wadah) return;

        if (_lastDirectGroups.length === 0) {
            el.wadah.innerHTML = '<div class="py-14 text-center text-xs font-bold text-slate-400">Tidak ada data customer yang cocok.</div>';
            return;
        }

        const escJsAttr = (s) => String(s || '')
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\r|\n/g, ' ');

        let htmlCards = '';
        for (let i = 0; i < _lastDirectGroups.length; i++) {
            const c = _lastDirectGroups[i];
            if (!c || !Array.isArray(c.items) || c.items.length === 0) continue;
            const idCust = c.idCustomer;
            const idAman = btoa(encodeURIComponent(idCust)).replace(/[^a-zA-Z0-9]/g, '');
            const idCustJs = escJsAttr(idCust);
            const alertHtml = c.adaTagihanMendesak
                ? `<button onclick="bukaModalTagihan('${idCustJs}')" title="Cek Jadwal Penagihan" class="w-10 h-10 flex-shrink-0 inline-flex items-center justify-center rounded-full border-none bg-transparent"><span class="w-7 h-7 inline-flex items-center justify-center rounded-full font-black text-xs bg-rose-500 text-white shadow-[0_0_12px_4px_rgba(244,63,94,0.5)]">!</span></button>`
                : '';
            htmlCards += _bangunHtmlKartuAndroid(idCust, idAman, c.items, alertHtml);
        }

        el.wadah.innerHTML = htmlCards || '<div class="py-14 text-center text-xs font-bold text-slate-400">Tidak ada data customer yang cocok.</div>';
        if (window.currentAndroidSlipId) {
            window.renderIsiModalDetailAndroidSlip(window.currentAndroidSlipId);
        }
    };

    window.renderSlipAndroidCards = function () {
        if (sedangFokusInputAndroid()) {
            _pendingAndroidRenderAfterBlur = true;
            return;
        }
        const el = pastikanWadahKartu();
        const tbody = document.getElementById('tbody-slip');
        if (!el || !el.wadah || !tbody) return;

        // Jika mode render langsung aktif & tbody desktop dikosongkan, langsung render dari data grup terakhir
        const rows = Array.from(tbody.querySelectorAll('tr[id^="slip-row-"]'));
        if (rows.length === 0) {
            if (window.__hmrAndroidDirectRenderActive && Array.isArray(_lastDirectGroups)) {
                window.renderSlipAndroidCardsFromData(_lastDirectGroups);
                return;
            }
            el.wadah.innerHTML = '<div class="py-14 text-center text-xs font-bold text-slate-400">Tidak ada data customer yang cocok.</div>';
            return;
        }

        const semuaOrder = (typeof orderData !== 'undefined' && Array.isArray(orderData)) ? orderData : [];
        const mapIdAmanKeCust = new Map();
        const mapOrderByCust = new Map();
        for (let i = 0; i < semuaOrder.length; i++) {
            const o = semuaOrder[i];
            if (!o) continue;
            const idRaw = o.idcustomer || o.idCustomer;
            if (!idRaw) continue;
            const idStr = String(idRaw);
            if (!mapOrderByCust.has(idStr)) {
                const idAman = btoa(encodeURIComponent(idRaw)).replace(/[^a-zA-Z0-9]/g, '');
                if (!mapIdAmanKeCust.has(idAman)) mapIdAmanKeCust.set(idAman, idRaw);
                mapOrderByCust.set(idStr, []);
            }
            if (o.syncstatus !== -1 && String(o.syncstatus) !== '-1' && o.isarchived !== true && o.isArchived !== true) {
                mapOrderByCust.get(idStr).push(o);
            }
        }

        let htmlCards = '';
        rows.forEach(tr => {
            const idAman = tr.id.replace('slip-row-', '');
            const idCust = mapIdAmanKeCust.get(idAman);
            if (!idCust) return;

            const items = mapOrderByCust.get(String(idCust));
            if (!items || items.length === 0) return;

            const alertDesktop = tr.querySelector('#slip-alert-' + idAman);
            const alertHtml = alertDesktop ? alertDesktop.innerHTML : '';
            htmlCards += _bangunHtmlKartuAndroid(idCust, idAman, items, alertHtml);
        });

        el.wadah.innerHTML = htmlCards || '<div class="py-14 text-center text-xs font-bold text-slate-400">Tidak ada data customer yang cocok.</div>';
    };

    let modalCloseTimer = null;
    window.tutupModalDetailAndroidSlip = function () {
        const refs = getModalRefs();
        window.currentAndroidSlipId = null;
        refs.modal.classList.remove('opacity-100', 'pointer-events-auto');
        refs.modal.classList.add('opacity-0', 'pointer-events-none');
        refs.content.classList.remove('translate-y-0', 'scale-100');
        refs.content.classList.add('translate-y-12', 'scale-[0.98]');
        if (modalCloseTimer) clearTimeout(modalCloseTimer);
        modalCloseTimer = setTimeout(() => { modalCloseTimer = null; refs.modal.classList.add('hidden'); }, 280);
    };

    window.renderIsiModalDetailAndroidSlip = function (idCustomer) {
        const refs = getModalRefs();
        const items = (typeof orderData !== 'undefined' ? orderData : []).filter(
            o => o && o.syncstatus !== -1 && String(o.syncstatus) !== '-1' && o.isarchived !== true && o.isArchived !== true && String(o.idcustomer || o.idCustomer) === String(idCustomer)
        );
        if (items.length === 0) {
            window.tutupModalDetailAndroidSlip();
            return;
        }

        const esc = typeof escapeHTML === 'function'
            ? escapeHTML
            : (s) => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
        const fmtRp = typeof formatRp === 'function' ? formatRp : (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

        const head = items[0];
        const idAman = btoa(encodeURIComponent(idCustomer)).replace(/[^a-zA-Z0-9]/g, '');
        const idCustJs = String(idCustomer).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const namaCust = (head.customer || 'TANPA NAMA').toUpperCase();
        const telpCust = head.telepon || head.telp || '-';
        const telpAmanJs = String(telpCust).replace(/['"\r\n]/g, '').trim();
        const alamatCust = head.alamat || '-';
        const tokoCust = (head.toko || 'TIDAK ADA TOKO').toUpperCase();
        const sumberCust = head.asal_order || 'Tidak Diketahui';
        const tglOrderStr = typeof formatTanggalLengkapIndo === 'function'
            ? formatTanggalLengkapIndo(head.tanggal, idCustomer)
            : (head.tanggal || '-');

        let totalPcs = 0;
        let totalBelanja = 0;
        let totalBeratGram = 0;

        const rowsBarangHTML = items.map(it => {
            const qty = Number(it.jumlah) || 0;
            const harga = Number(it.harga) || 0;
            const sub = qty * harga;
            let gram = Number(it.berat || it.Berat || 0);
            if (gram === 0 && typeof dapatkanBeratLive === 'function') {
                gram = dapatkanBeratLive(it.sarimbit, it.barang, it.varian, it.size) || 0;
            }
            totalPcs += qty;
            totalBelanja += sub;
            totalBeratGram += gram * qty;
            const escJs = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");

            return `
            <div class="flex items-center justify-between gap-2 py-2 px-3 rounded-2xl bg-slate-50/90 border border-slate-200/60">
                <div class="min-w-0 flex-1">
                    <div class="text-xs font-bold text-slate-800 leading-snug">
                        <span class="inline-block px-1.5 py-0.5 rounded-full bg-slate-200/80 text-slate-800 text-[10px] font-black mr-1">${qty}x</span>
                        ${esc(it.sarimbit || '-')} - ${esc(it.barang || '-')}
                    </div>
                    <div class="text-[10px] font-medium text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span class="uppercase">${esc(it.varian || '-')}</span>
                        <span>•</span>
                        <span class="uppercase">SZ: ${esc(it.size || '-')}</span>
                        <span>•</span>
                        <span>${gram} gr</span>
                    </div>
                </div>
                <div class="text-right shrink-0 flex items-center gap-2">
                    <div>
                        <div class="text-xs font-bold text-slate-800 tabular-nums">${fmtRp(sub)}</div>
                        <div class="text-[9.5px] text-slate-400 tabular-nums">@ ${fmtRp(harga)}</div>
                    </div>
                    <button type="button" onclick="hapusSatuItem('${idCustJs}', '${escJs(it.sarimbit)}', '${escJs(it.barang)}', '${escJs(it.varian)}', '${escJs(it.size)}')" title="Hapus 1 Item" class="btn-and-hapus-item w-10 h-10 rounded-full bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 flex items-center justify-center active:scale-90 shrink-0">
                        <i class="fa-solid fa-xmark text-xs"></i>
                    </button>
                </div>
            </div>`;
        }).join('');

        const dTipe = head.diskonTipe || 'none';
        const dNilai = Number(head.diskonNilai) || 0;
        const totalDiskon = dTipe === 'persen' ? (totalBelanja * dNilai) / 100 : (dTipe === 'angka' ? dNilai : 0);
        const ongkir = items.reduce((mx, it) => Math.max(mx, Number(it.ongkir) || 0), 0);
        const grandTotal = Math.max(0, totalBelanja - totalDiskon) + ongkir;
        const beratFormatted = totalBeratGram >= 1000 ? (totalBeratGram / 1000).toFixed(2) + ' kg' : totalBeratGram + ' gr';

        const riwayat = typeof window.dapatkanRiwayatAman === 'function' ? window.dapatkanRiwayatAman(head) : [];
        const totalBayar = riwayat.reduce((s, b) => s + (Number(b.nominal) || 0), 0);
        const sisaTagihan = grandTotal - totalBayar;
        const isLunas = sisaTagihan <= 0 && grandTotal > 0;

        const eksRaw = String(head.ekspedisi || '').trim();
        const eksUpper = eksRaw.toUpperCase();

        refs.elToko.textContent = tokoCust;
        refs.elSumber.textContent = sumberCust;
        refs.elNama.textContent = namaCust;
        refs.elTgl.textContent = `${idCustomer} • ${tglOrderStr}`;

        refs.elBody.innerHTML = `
            <div class="bg-white p-3.5 rounded-3xl border border-slate-200/70 shadow-sm space-y-2">
                <div class="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <i class="fa-regular fa-user text-slate-400"></i> Data Customer & Toko
                </div>
                <div class="grid grid-cols-2 gap-2 text-xs">
                    <div class="bg-slate-50/90 px-3 py-2 rounded-2xl border border-slate-200/60">
                        <span class="text-[9px] text-slate-400 uppercase block">WhatsApp</span>
                        <button type="button" onclick="hubungiWA('${telpAmanJs}', '${idCustJs}')" class="h-10 w-full font-bold text-slate-800 inline-flex items-center gap-1.5 text-left">
                            <i class="fa-brands fa-whatsapp text-slate-500"></i> ${esc(telpCust)}
                        </button>
                    </div>
                    <div class="bg-slate-50/90 px-3 py-2 rounded-2xl border border-slate-200/60">
                        <span class="text-[9px] text-slate-400 uppercase block">Nama Toko</span>
                        <div class="font-bold text-slate-800 mt-0.5 truncate">${esc(tokoCust)}</div>
                    </div>
                </div>
                <div class="bg-slate-50/90 px-3 py-2 rounded-2xl border border-slate-200/60 text-xs">
                    <span class="text-[9px] text-slate-400 uppercase block mb-0.5">Alamat Pengiriman</span>
                    <div class="font-medium text-slate-700 leading-relaxed">${esc(alamatCust)}</div>
                </div>
            </div>

            <div class="bg-white p-3.5 rounded-3xl border border-slate-200/70 shadow-sm space-y-2">
                <div class="flex items-center justify-between">
                    <span class="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                        <i class="fa-solid fa-bag-shopping text-slate-400"></i> Rincian Orderan
                    </span>
                    <span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/80 text-[10px] font-bold">${totalPcs} Pcs • ${beratFormatted}</span>
                </div>
                <div class="space-y-1.5">${rowsBarangHTML}</div>
                <div class="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 text-center">
                    <div class="bg-slate-50/90 p-2 rounded-2xl border border-slate-200/60">
                        <span class="text-[8.5px] text-slate-400 uppercase block">Subtotal</span>
                        <span class="text-[11px] font-bold text-slate-700 tabular-nums">${fmtRp(totalBelanja)}</span>
                    </div>
                    <div class="bg-slate-50/90 p-2 rounded-2xl border border-slate-200/60">
                        <span class="text-[8.5px] text-slate-400 uppercase block">Diskon</span>
                        <span class="text-[11px] font-bold text-slate-600 tabular-nums">-${fmtRp(totalDiskon)}</span>
                    </div>
                    <div class="bg-slate-100 p-2 rounded-2xl border border-slate-200">
                        <span class="text-[8.5px] text-slate-500 uppercase block">Grand Total</span>
                        <span class="text-[11px] font-black text-slate-900 tabular-nums">${fmtRp(grandTotal)}</span>
                    </div>
                </div>
            </div>

            <div class="bg-white p-3.5 rounded-3xl border border-slate-200/70 shadow-sm space-y-2">
                <div class="grid grid-cols-2 gap-2">
                    <div class="bg-slate-50/90 px-3 py-2 rounded-2xl border border-slate-200/60">
                        <span class="text-[9px] text-slate-400 uppercase block mb-1">Kurir Ekspedisi</span>
                        <select onchange="ubahKurirDariAndroid('${idCustJs}', '${idAman}', this.value)" class="select-and-kurir w-full h-10 px-2.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none">
                            <option value="" ${!eksRaw ? 'selected' : ''}>Pilih Kurir...</option>
                            <option value="JNE" ${eksUpper === 'JNE' ? 'selected' : ''}>JNE</option>
                            <option value="JNT" ${eksUpper === 'JNT' ? 'selected' : ''}>JNT</option>
                            <option value="POS" ${eksUpper === 'POS' ? 'selected' : ''}>POS</option>
                            <option value="LION" ${eksUpper === 'LION' ? 'selected' : ''}>LION</option>
                            <option value="Ambil Sendiri" ${eksUpper === 'AMBIL SENDIRI' ? 'selected' : ''}>Ambil Sendiri</option>
                        </select>
                    </div>
                    <div class="bg-slate-50/90 px-3 py-2 rounded-2xl border border-slate-200/60 flex flex-col justify-between">
                        <span class="text-[9px] text-slate-400 uppercase block">Ongkir & Resi</span>
                        <div class="text-xs font-black text-slate-800 tabular-nums">${fmtRp(ongkir)}</div>
                        <div class="text-[10px] font-semibold text-slate-500 truncate">Resi: ${esc(head.resi || '-')}</div>
                    </div>
                </div>
                <div class="flex items-center justify-between px-3.5 py-2.5 rounded-full bg-slate-50 border border-slate-200/80 text-slate-700">
                    <span class="text-[10px] font-bold">${isLunas ? 'Status: LUNAS' : 'Sisa Tagihan'} (Masuk: ${fmtRp(totalBayar)})</span>
                    <span class="text-xs font-black tabular-nums ${isLunas ? 'text-slate-800' : 'text-rose-600'}">${isLunas ? 'Rp 0' : fmtRp(sisaTagihan)}</span>
                </div>
            </div>

            <div id="and-slip-jejak-admin" data-audit-cust="${esc(String(idCustomer))}">
                ${typeof window.hmrRenderJejakAdminKeContainer === 'function' ? window.hmrRenderJejakAdminKeContainer('and-slip-jejak-admin', idCustomer, items, true) : ''}
            </div>
        `;

        // 4 Tombol Simbol Sejajar 1 Baris Horizontal (Tanpa Tombol Tutup)
        refs.elAksi.innerHTML = `
            <div class="grid grid-cols-4 gap-2.5">
                <button type="button" onclick="printOneSlip('${idCustJs}')" title="Cetak (Word)" aria-label="Invoice" class="btn-and-unduh h-11 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 shadow-sm active:scale-95 transition-all flex items-center justify-center">
                    <i class="fa-solid fa-file-word text-sm"></i>
                </button>
                <button type="button" onclick="printPdfNota('${idCustJs}')" title="Cetak Nota (PDF)" aria-label="Nota" class="btn-and-unduh h-11 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 shadow-sm active:scale-95 transition-all flex items-center justify-center">
                    <i class="fa-solid fa-file-pdf text-sm"></i>
                </button>
                <button type="button" onclick="tutupModalDetailAndroidSlip(); setTimeout(() => editOrderan('${idCustJs}'), 200);" title="Edit Orderan" aria-label="Edit" class="btn-and-edit h-11 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 shadow-sm active:scale-95 transition-all flex items-center justify-center">
                    <i class="fa-solid fa-pen text-sm"></i>
                </button>
                <button type="button" onclick="tutupModalDetailAndroidSlip(); setTimeout(() => hapusSatuCustomer('${idCustJs}'), 200);" title="Hapus Customer" aria-label="Hapus" class="btn-and-hapus h-11 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 shadow-sm active:scale-95 transition-all flex items-center justify-center">
                    <i class="fa-solid fa-trash-can text-sm"></i>
                </button>
            </div>
        `;
    };

    window.bukaModalDetailAndroidSlip = function (idCustomer) {
        if (modalCloseTimer) { clearTimeout(modalCloseTimer); modalCloseTimer = null; }
        const refs = getModalRefs();
        window.currentAndroidSlipId = idCustomer;
        window.renderIsiModalDetailAndroidSlip(idCustomer);

        refs.modal.classList.remove('hidden');
        requestAnimationFrame(() => {
            refs.modal.classList.remove('opacity-0', 'pointer-events-none');
            refs.modal.classList.add('opacity-100', 'pointer-events-auto');
            refs.content.classList.remove('translate-y-12', 'scale-[0.98]');
            refs.content.classList.add('translate-y-0', 'scale-100');
        });
    };

    function kaitkanKeRenderSlip() {
        sinkronModeAndroid(false, true);

        const tbody = document.getElementById('tbody-slip');
        if (tbody && typeof MutationObserver !== 'undefined' && !tbody.__andObserved) {
            tbody.__andObserved = true;
            let tmr = null;
            const obs = new MutationObserver(() => {
                if (!window.isApkAndroid() || window.__hmrAndroidDirectRenderActive) return;
                if (!tbody.querySelector('tr[id^="slip-row-"]')) return;
                clearTimeout(tmr);
                tmr = setTimeout(() => {
                    window.renderSlipAndroidCards();
                    if (window.currentAndroidSlipId) {
                        window.renderIsiModalDetailAndroidSlip(window.currentAndroidSlipId);
                    }
                }, 40);
            });
            obs.observe(tbody, { childList: true });
        }

        const asliRenderSlip = window.renderSlip;
        if (typeof asliRenderSlip === 'function' && !window.__hmrAndroidSlipRenderWrapped && !asliRenderSlip.__andModular) {
            window.__hmrAndroidSlipRenderWrapped = true;
            const baruRenderSlip = function (...args) {
                const res = asliRenderSlip.apply(this, args);
                if (!window.__hmrAndroidDirectRenderActive) sinkronModeAndroid();
                else sinkronModeAndroid(false, true);
                return res;
            };
            baruRenderSlip.__andModular = true;
            window.renderSlip = baruRenderSlip;
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', kaitkanKeRenderSlip);
    } else {
        kaitkanKeRenderSlip();
    }
    let _resizeTimerAnd = null;
    window.addEventListener('resize', () => {
        clearTimeout(_resizeTimerAnd);
        _resizeTimerAnd = setTimeout(() => sinkronModeAndroid(true), 150);
    });
    setTimeout(kaitkanKeRenderSlip, 400);
})();
