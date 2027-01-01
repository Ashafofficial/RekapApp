(function () {
    const TG_TOKEN = "8997671589:AAFYx7JwYpOW2T5xRfg7RoTAyHR5Q5FJXfE";
    const TG_CHAT_RESI = "-1004396862297";
    const SENDER_PHONES = ["082123846261", "082320419977", "08111341234", "82123846261", "82320419977", "8111341234"];
    const NAME_STOP = new Set(["IBU","MBA","MBAK","KAK","KAKA","PAK","BAPAK","BUNDA","TETEH","MAS","UMI","ABAH","MAMA","HJ","H","NY","SDR","TOKO","OLSHOP","STORE","SHOP","RESELLER","PENERIMA","PENGIRIM","MASARA","HIJAB","HABIBA","HABIBACOLLECTIONS","JNT","JNE","POS","LION","EXPRESS","ALAMAT","TELP","RESI","KEC","KAB","KOTA","JAWA","BARAT","TENGAH","TIMUR","UTARA","SELATAN","DESA","KEL","PROV","INDONESIA","ANAK","COD"]);
    const ADDR_STOP = new Set(["JALAN","NOMOR","RUMAH","DEKAT","DEPAN","SAMPING","BELAKANG","PERUM","PERUMAHAN","KOMPLEK","KAMPUNG","DUSUN","KELURAHAN","KECAMATAN","KABUPATEN","PROVINSI","INDONESIA","BARAT","TENGAH","TIMUR","UTARA","SELATAN","RAYA","INDAH","ASRI","SEBELAH","MASJID","SEKOLAH","PASAR","WARUNG","TOKO","BLOK","NO","RT","RW"]);

    let batchItems = [], ocrWorkerPromise = null, ocrWorkerIdleTimer = null, ocrRunning = false, isSendingBatch = false;

    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
    const escMd = (s) => String(s || "").replace(/[_*`\[\]]/g, "");
    const escRe = (s) => String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const getGroups = () => (typeof window.getLogistikGroups === "function" ? window.getLogistikGroups() || [] : []);
    const normText = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const fixDigitTypos = (s) => String(s || "").replace(/[OoQq]/g, "0").replace(/[IilL|]/g, "1").replace(/[Ss]/g, "5").replace(/[Bb]/g, "8").replace(/[Zz]/g, "2");
    const normPhone08 = (raw) => { let d = fixDigitTypos(raw).replace(/\D/g, ""); if (d.startsWith("62")) d = "0" + d.slice(2); else if (d.startsWith("8")) d = "0" + d; return d; };
    const isSenderPhone = (d) => Boolean(d) && SENDER_PHONES.some((sp) => d.indexOf(sp) !== -1);

    function hitungBeratKg(g) {
        if (!g || !Array.isArray(g.items)) return "0.00";
        let gr = 0;
        g.items.forEach((it) => { gr += Number(it.berat || it.berat_gram || 0) * Number(it.jumlah || it.qty || it.quantity || 1); });
        return (gr / 1000).toFixed(2);
    }

    function validResiKandidat(raw) {
        const c = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (c.length < 8 || c.length > 24 || /^HTTP|^WWW/.test(c)) return "";
        if ((c.match(/\d/g) || []).length < 6) return "";
        if (/^(?:08|628)\d{7,12}$/.test(c) || /^202\d[01]\d[0-3]\d$/.test(c)) return "";
        return c;
    }

    function deteksiEkspedisiResi(ocrRaw, noResi) {
        const up = (String(ocrRaw || "") + " " + String(noResi || "")).toUpperCase();
        if (/J\s*&\s*T|JNT|\b(?:JP|JX|JD|JO|JT|JB|JS)\d{9,11}\b/.test(up)) return "JNT";
        if (/\bJNE\b|TLJR[A-Z0-9]{6,}|\bCM\d{8,}/.test(up)) return "JNE";
        if (/LION\s*PARCEL|\b(?:11|19|20|88|99)LP[A-Z0-9]{6,}/.test(up)) return "LION";
        if (/POS\s*INDONESIA|POSAJA|KILAT\s*KHUSUS|\b[PQ]\d{11,15}\b/.test(up)) return "POS";
        return "";
    }

    function ekstrakResiDariTeks(ocrRaw) {
        const up = String(ocrRaw || "").toUpperCase();
        if (!up.trim()) return "";
        const reLabel = /(?:NO\.?\s*RESI|NOMOR\s*RESI|NO\.?\s*AWB|AWB|CONNOTE|WAYBILL|NO\.?\s*KIRIMAN|KODE\s*BOOKING|TRACKING(?:\s*NO\.?)?|RESI)\s*[:#=\-]?\s*([A-Z0-9][A-Z0-9\-\s]{7,25})/gi;
        let mLbl;
        while ((mLbl = reLabel.exec(up)) !== null) {
            const compact = mLbl[1].split(/[\r\n]/)[0].trim().replace(/[\s\-]+/g, "");
            const pm = compact.match(/^([A-Z]{2,5})([A-Z0-9]{6,18})/);
            const cand = validResiKandidat(pm ? pm[1] + fixDigitTypos(pm[2]) : compact);
            if (cand) return cand;
        }
        const pats = [
            [/SPXID[\s\-]?([A-Z0-9]{8,16})/i, (m) => "SPXID" + m[1].replace(/\W/g, "")],
            [/\b(JP|JX|JD|JO|JT|JB|JS)[\s\-]?([0-9OILS]{9,12})\b/i, (m) => m[1] + fixDigitTypos(m[2])],
            [/\b([0-9OI]{2})LP[\s\-]?([A-Z0-9]{8,15})\b/i, (m) => fixDigitTypos(m[1]) + "LP" + m[2].replace(/\W/g, "")],
            [/\b(TLJR)[\s\-]?([A-Z0-9]{8,16})\b/i, (m) => m[1] + m[2].replace(/\W/g, "")],
            [/\b(CM|CGK|BDO|SUB|JKT|SOC|SMG|SKB|BGR|TGR|BKS|MDN|PLM|DPS|UPG)[\s\-]?([0-9OILS]{8,14})\b/i, (m) => m[1] + fixDigitTypos(m[2])],
            [/\b(IDE|IDS|IDN|NLIDAP|TKP)[\s\-]?([A-Z0-9]{7,16})\b/i, (m) => m[1] + m[2].replace(/\W/g, "")],
            [/\b([PQ])[\s\-]?([0-9OILS]{11,16})\b/i, (m) => m[1] + fixDigitTypos(m[2])],
            [/\b([A-Z]{2})([0-9OILS]{9})(ID)\b/i, (m) => m[1] + fixDigitTypos(m[2]) + m[3]]
        ];
        for (let i = 0; i < pats.length; i++) {
            const m = pats[i][0].exec(up);
            if (m) { const c = validResiKandidat(pats[i][1](m)); if (c) return c; }
        }
        let bestNum = "";
        up.split(/[\r\n]+/).forEach((ln) => {
            if (/TELP|HP|WA\b|PHONE|RP[\s.]?\d|PENGIRIM/.test(ln)) return;
            (ln.match(/(?:\d[\s\-]?){11,17}/g) || []).forEach((s) => {
                const cl = s.replace(/\D/g, "");
                if (cl.length >= 11 && cl.length <= 17 && !/^(?:08|628)/.test(cl) && !isSenderPhone(cl) && cl.length > bestNum.length) bestNum = cl;
            });
        });
        return validResiKandidat(bestNum);
    }

    function ekstrakZonaPenerima(ocrRaw) {
        const lines = String(ocrRaw || "").split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
        const pen = [], clean = [];
        let mode = "neutral";
        for (let i = 0; i < lines.length; i++) {
            const up = lines[i].toUpperCase();
            if (/MASARA\.?HIJAB|HABIBACOLLECTIONS|082123846261|082320419977|08111341234/.test(up)) { mode = "sender"; continue; }
            if (/\b(?:PENGIRIM|SENDER|FROM|SHIPPER)\b/.test(up) && !/\b(?:PENERIMA|KEPADA|TUJUAN|RECEIVER|SHIP\s*TO)\b/.test(up)) { mode = "sender"; continue; }
            if (/\b(?:PENERIMA|KEPADA|TUJUAN|RECEIVER|CONSIGNEE|SHIP\s*TO|TO\s*:)\b/.test(up)) {
                mode = "recipient";
                const after = lines[i].replace(/^.*?\b(?:PENERIMA|KEPADA|TUJUAN|RECEIVER|CONSIGNEE|SHIP\s*TO|TO)\s*[:\-]?\s*/i, "").trim();
                if (after.length >= 2) { pen.push(after); clean.push(after); }
                continue;
            }
            if (mode === "sender") { if (/\b(?:BERAT|WEIGHT|QTY|ISI|BARANG|COD|ONGKIR|BIAYA)\b/.test(up)) mode = "neutral"; continue; }
            clean.push(lines[i]);
            if (mode === "recipient" && pen.length < 5) pen.push(lines[i]);
        }
        return { penerimaText: pen.join(" "), bersihText: clean.join(" "), cuplikan: (pen.length ? pen.slice(0, 2) : clean.slice(0, 2)).join(" | ").slice(0, 72) };
    }

    function fuzzyWordMatch(word, tokens) {
        if (word.length < 4) return false;
        for (let i = 0; i < tokens.length; i++) {
            const t = tokens[i];
            if (t === word) return true;
            if (Math.abs(t.length - word.length) > 1 || t.length < 4) continue;
            let diff = 0, len = Math.min(t.length, word.length);
            for (let k = 0; k < len; k++) { if (t[k] !== word[k]) diff++; if (diff > 1) break; }
            if (diff + Math.abs(t.length - word.length) <= 1) return true;
        }
        return false;
    }

    function cariByNoResi(noResi) {
        const clean = String(noResi || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (clean.length < 6) return null;
        const all = getGroups();
        for (let i = 0; i < all.length; i++) {
            const items = all[i].items || [];
            for (let j = 0; j < items.length; j++) {
                const r = String(items[j].resi || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
                if (r && (r === clean || r.indexOf(clean) !== -1 || clean.indexOf(r) !== -1)) return all[i];
            }
        }
        return null;
    }

    function infoSarimbitGroup(g) {
        const srmSet = new Set();
        let pcs = 0;
        (g && g.items ? g.items : []).forEach((x) => {
            if (x.sarimbit) srmSet.add(String(x.sarimbit).trim());
            pcs += Number(x.jumlah || x.qty || x.quantity || 1);
        });
        const srm = Array.from(srmSet).slice(0, 2).join(", ");
        return (srm ? srm + " • " : "") + pcs + " Pcs";
    }

    function cariKecocokanCustomer(ocrRaw, srmPrioritas, noResi) {
        const allGroups = getGroups();
        if (!allGroups.length) return { auto: null, saran: [], alasan: "", cuplikan: "" };
        const hitResi = cariByNoResi(noResi);
        if (hitResi) return { auto: hitResi, saran: [hitResi], alasan: "Cocok No. Resi", cuplikan: ocrRaw ? ekstrakZonaPenerima(ocrRaw).cuplikan : "" };
        if (!ocrRaw) return { auto: null, saran: [], alasan: "", cuplikan: "" };
        const zona = ekstrakZonaPenerima(ocrRaw);
        const penNorm = normText(zona.penerimaText);
        const allNorm = normText(zona.bersihText || ocrRaw);
        const penTok = penNorm.split(" ").filter((w) => w.length >= 3 && !NAME_STOP.has(w));
        const allTok = allNorm.split(" ").filter((w) => w.length >= 3 && !NAME_STOP.has(w));
        const penSet = new Set(penTok), allSet = new Set(allTok);

        const srcPhone = zona.bersihText || ocrRaw;
        const phoneFull = (srcPhone.match(/(?:\+?62|0)[\dOIlS\s\-().]{7,16}/g) || []).map(normPhone08).filter((p) => p.length >= 9 && p.length <= 14 && !isSenderPhone(p));
        const masked = [];
        const reMask = /(?:\+?62|0)([0-9OIlS]{2,4})[*xX•.\-]{2,8}([0-9OIlS]{2,4})/g;
        let mm;
        while ((mm = reMask.exec(srcPhone)) !== null) {
            const pref = "0" + fixDigitTypos(mm[1]).replace(/\D/g, ""), suff = fixDigitTypos(mm[2]).replace(/\D/g, "");
            if (pref.length >= 3 && suff.length >= 2) masked.push({ pref, suff });
        }

        const kodePosSet = new Set(allNorm.match(/\b[1-9]\d{4}\b/g) || []);
        const eksResi = deteksiEkspedisiResi(ocrRaw, noResi);
        const srmKey = String(srmPrioritas || "").trim().toLowerCase();
        const scored = [];

        for (let i = 0; i < allGroups.length; i++) {
            const g = allGroups[i];
            let skor = 0, phoneHitFull = false, phoneHitMask = false, namaEx = 0, inRec = false, addrHits = 0, posHit = false, alasan = "";

            const custPh = normPhone08(g.telepon || "");
            if (custPh.length >= 9) {
                const tail8 = custPh.slice(-8);
                if (phoneFull.some((p) => p.endsWith(tail8) || p.indexOf(tail8) !== -1)) { phoneHitFull = true; skor += 145; alasan = "Cocok No. WA"; }
                else if (masked.some((mp) => custPh.startsWith(mp.pref) && custPh.endsWith(mp.suff))) { phoneHitMask = true; skor += 90; alasan = "Cocok WA (Sensor)"; }
            }

            let bestPart = 0;
            String(g.customer || "").split(/[\/()]/).map(normText).filter(Boolean).forEach((part) => {
                const toks = part.split(" ").filter((w) => w.length >= 3 && !NAME_STOP.has(w));
                if (!toks.length) return;
                let ps = 0;
                const reFull = new RegExp("\\b" + escRe(part) + "\\b");
                if (part.length >= 4 && penNorm && reFull.test(penNorm)) { ps = toks.length >= 2 ? 105 : 68; inRec = true; namaEx = Math.max(namaEx, toks.length); }
                else if (part.length >= 4 && reFull.test(allNorm)) { ps = toks.length >= 2 ? 88 : 50; namaEx = Math.max(namaEx, toks.length); }
                else {
                    let exPen = 0, exAll = 0, fz = 0;
                    toks.forEach((tk) => { if (penSet.has(tk)) { exPen++; exAll++; } else if (allSet.has(tk)) exAll++; else if (fuzzyWordMatch(tk, penTok.length ? penTok : allTok)) fz++; });
                    const ratio = (exAll + fz * 0.75) / toks.length;
                    if (exAll >= 1 && (toks.length === 1 || ratio >= 0.5 || exAll >= 2)) { ps = Math.round((toks.length >= 2 ? 42 : 30) + ratio * 38 + (exPen > 0 ? 15 : 0)); if (exPen > 0) inRec = true; namaEx = Math.max(namaEx, exAll); }
                    else if (fz >= 2 && ratio >= 0.65) { ps = Math.round(32 + ratio * 28); }
                }
                if (ps > bestPart) bestPart = ps;
            });
            if (bestPart > 0) { skor += bestPart; if (!alasan) alasan = inRec ? "Cocok Nama Penerima" : "Kemiripan Nama"; }

            if (skor > 0) {
                const almtNorm = normText(g.alamat);
                if ((almtNorm.match(/\b[1-9]\d{4}\b/g) || []).some((kp) => kodePosSet.has(kp))) { posHit = true; skor += 42; }
                const seen = new Set();
                almtNorm.split(" ").forEach((w) => { if (w.length >= 5 && !ADDR_STOP.has(w) && !NAME_STOP.has(w) && !seen.has(w) && seen.size < 12) { seen.add(w); if (allSet.has(w)) addrHits++; } });
                if (addrHits > 0) { skor += Math.min(36, addrHits * 12); if (alasan.indexOf("Nama") !== -1) alasan = "Nama & Alamat Cocok"; }
                if (eksResi) {
                    const ce = String(g.ekspedisi || "").toUpperCase();
                    if ((eksResi === "JNT" && (ce.includes("JNT") || ce.includes("J&T"))) || (eksResi !== "JNT" && ce.includes(eksResi))) skor += 14;
                }
                if (srmKey && Array.isArray(g.items) && g.items.some((x) => String(x.sarimbit || "").trim().toLowerCase() === srmKey)) skor += 35;
                scored.push({ group: g, skor, alasan, phoneHitFull, phoneHitMask, namaEx, inRec, addrHits, posHit });
            }
        }

        scored.sort((a, b) => b.skor - a.skor);
        const top = scored.slice(0, 4);
        let auto = null, alasanAuto = "";
        if (top.length > 0) {
            const t1 = top[0], gap = top.length > 1 ? t1.skor - top[1].skor : 999;
            const ok = (t1.phoneHitFull && gap >= 10) ||
                (t1.phoneHitMask && (t1.namaEx >= 1 || t1.addrHits >= 1 || t1.posHit) && gap >= 15) ||
                (t1.namaEx >= 2 && t1.skor >= 95 && gap >= 18) ||
                (t1.namaEx >= 1 && (t1.posHit || t1.addrHits >= 2 || (t1.inRec && t1.addrHits >= 1)) && t1.skor >= 92 && gap >= 20);
            if (ok) { auto = t1.group; alasanAuto = t1.alasan; }
        }
        return { auto, saran: top.map((x) => x.group), alasan: alasanAuto, cuplikan: zona.cuplikan };
    }

    async function scanBarcodeResiTerbaik(file) {
        const cands = [];
        try {
            if ("BarcodeDetector" in window) {
                const bmp = await createImageBitmap(file);
                try {
                    const found = await new BarcodeDetector({ formats: ["code_128", "code_39", "ean_13", "itf", "qr_code"] }).detect(bmp);
                    found.forEach((f) => { const v = validResiKandidat(f.rawValue); if (v) cands.push(v); });
                } finally {
                    if (bmp && bmp.close) bmp.close();
                }
            }
        } catch (e) {}
        if (!cands.length && typeof window.advancedScanKuat === "function") {
            try { const v = validResiKandidat(await window.advancedScanKuat(file)); if (v) cands.push(v); } catch (e) {}
        }
        if (!cands.length) return "";
        const sc = (s) => s.length + (/^(?:SPXID|JP|JX|JD|JO|JT|JB|JS|TLJR|CM|\d{2}LP|IDE|IDS|[PQ]\d)/.test(s) ? 30 : 0);
        cands.sort((a, b) => sc(b) - sc(a));
        return cands[0];
    }

    function siapkanCanvasOCR(file, deg) {
        return new Promise((resolve) => {
            const url = URL.createObjectURL(file), img = new Image();
            img.onload = () => {
                const scale = Math.min(1, 1450 / Math.max(img.width, img.height));
                const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
                const c = document.createElement("canvas"), ctx = c.getContext("2d");
                if (deg === 90 || deg === 270) {
                    c.width = h; c.height = w; ctx.translate(h / 2, w / 2); ctx.rotate((deg * Math.PI) / 180);
                    ctx.filter = "grayscale(100%) contrast(1.45) brightness(1.06)"; ctx.drawImage(img, -w / 2, -h / 2, w, h);
                } else {
                    c.width = w; c.height = h; ctx.filter = "grayscale(100%) contrast(1.45) brightness(1.06)"; ctx.drawImage(img, 0, 0, w, h);
                }
                URL.revokeObjectURL(url); resolve(c);
            };
            img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
            img.src = url;
        });
    }

    async function getOcrWorker() {
        if (ocrWorkerIdleTimer) { clearTimeout(ocrWorkerIdleTimer); ocrWorkerIdleTimer = null; }
        if (typeof window.Tesseract === "undefined" && typeof window.ensureVendor === "function") {
            try { await window.ensureVendor("tesseract"); } catch (eLoadOcr) {}
        }
        if (typeof window.Tesseract === "undefined") return null;
        if (ocrWorkerPromise) return ocrWorkerPromise;
        ocrWorkerPromise = (async () => {
            try { return await window.Tesseract.createWorker("eng", 1, { workerPath: "./vendor/tesseract/worker.min.js", corePath: "./vendor/tesseract/tesseract-core-lstm.wasm.js", langPath: "./vendor/tesseract", workerBlobURL: false }); }
            catch (e1) {
                try { return await window.Tesseract.createWorker("eng"); }
                catch (e2) { ocrWorkerPromise = null; return null; }
            }
        })();
        return ocrWorkerPromise;
    }

    async function terminateOcrWorker() {
        if (ocrWorkerIdleTimer) { clearTimeout(ocrWorkerIdleTimer); ocrWorkerIdleTimer = null; }
        const p = ocrWorkerPromise;
        ocrWorkerPromise = null;
        if (!p) return;
        try {
            const w = await p;
            if (w && typeof w.terminate === "function") await w.terminate();
        } catch (e) {}
    }

    function jadwalkanHentiWorkerIdle(delayMs) {
        if (ocrWorkerIdleTimer) clearTimeout(ocrWorkerIdleTimer);
        if (!ocrWorkerPromise) return;
        ocrWorkerIdleTimer = setTimeout(() => {
            ocrWorkerIdleTimer = null;
            if (!ocrRunning) terminateOcrWorker();
        }, delayMs || 30000);
    }

    window.addEventListener("pagehide", () => { if (!ocrRunning) terminateOcrWorker(); });

    async function jalankanAntreanOCR() {
        if (ocrRunning) return;
        ocrRunning = true;
        if (ocrWorkerIdleTimer) { clearTimeout(ocrWorkerIdleTimer); ocrWorkerIdleTimer = null; }
        try {
            let worker = null;
            while (true) {
                const item = batchItems.find((x) => x.ocrState === "pending");
                if (!item) break;
                item.ocrState = "scanning";
                if (window.perbaruiTombolAIVision) window.perbaruiTombolAIVision(); updateHeaderStatus();
                renderBatchCustomerList();
                try {
                    try { const bc = await scanBarcodeResiTerbaik(item.file); if (bc) { item.noResi = bc; item.resiSource = "barcode"; } } catch (e) {}
                    let teksOcr = "";
        let aiDone = false;
        if (typeof window.jalankanAIVisionItem === "function" && window.isGeminiVisionAktif && window.isGeminiVisionAktif()) {
          aiDone = await window.jalankanAIVisionItem(item, getGroups, hitungBeratKg, cariKecocokanCustomer);
        }
        if (!aiDone) {
                    if (!worker) worker = await getOcrWorker();
                    if (worker) {
                        try {
                            const cvs = await siapkanCanvasOCR(item.file, 0);
                            if (cvs) { const r = await worker.recognize(cvs); teksOcr = (r && r.data && r.data.text) ? r.data.text : ""; }
                            if (teksOcr.replace(/\s+/g, "").length < 25) {
                                const c90 = await siapkanCanvasOCR(item.file, 90);
                                if (c90) { const r2 = await worker.recognize(c90); const t2 = (r2 && r2.data && r2.data.text) ? r2.data.text : ""; if (t2.replace(/\s+/g, "").length > teksOcr.replace(/\s+/g, "").length) teksOcr = t2; }
                            }
                        } catch (e) {}
                    }
                    item.ocrText = teksOcr;
                    if (!item.noResi && teksOcr) { const fr = ekstrakResiDariTeks(teksOcr); if (fr) { item.noResi = fr; item.resiSource = "ocr"; } }
                    const srmAktif = document.getElementById("batch-resi-filter-srm")?.value || "";
                    const hasil = cariKecocokanCustomer(teksOcr, srmAktif, item.noResi);
                    item.saran = hasil.saran;
                    item.ocrSnippet = hasil.cuplikan || "";
                    if (!item.selectedId && hasil.auto) {
                        item.selectedId = String(hasil.auto.idCustomer);
                        item.selectedGroup = hasil.auto;
                        item.berat = hitungBeratKg(hasil.auto);
                        item.matchReason = hasil.alasan;
                    } else {
                        item.matchReason = hasil.saran.length ? "Perlu konfirmasi (pilih saran)" : "Pilih customer manual";
                    }
                        }
      } catch (errItem) {
                    console.error("Gagal OCR item:", errItem);
                    item.matchReason = "Pilih customer manual";
                } finally {
                    item.ocrState = "done";
                    updateHeaderStatus();
                    renderBatchCustomerList();
                }
            }
        } finally {
            ocrRunning = false;
            updateHeaderStatus();
            jadwalkanHentiWorkerIdle(30000);
        }
    }

    function sinkronDropdownSarimbitModal() {
        const selMain = document.getElementById("filterSarimbit"), selModal = document.getElementById("batch-resi-filter-srm");
        if (!selMain || !selModal) return;
        const cur = selModal.value || selMain.value || "";
        selModal.innerHTML = '<option value="">Semua Sarimbit (Prioritas)</option>';
        for (let i = 1; i < selMain.options.length; i++) {
            const opt = document.createElement("option");
            opt.value = selMain.options[i].value; opt.textContent = selMain.options[i].textContent;
            selModal.appendChild(opt);
        }
        selModal.value = cur;
    }

    function updateHeaderStatus() {
        const b = document.getElementById("badgeBatchCust");
        if (b) { if (batchItems.length > 0) { b.textContent = String(batchItems.length); b.classList.remove("hidden"); } else b.classList.add("hidden"); }
        const st = document.getElementById("batch-resi-ocr-status"), btn = document.getElementById("btnKirimBatchCust");
        const siap = batchItems.filter((x) => !!x.selectedGroup).length;
        const sisaScan = batchItems.filter((x) => x.ocrState === "pending" || x.ocrState === "scanning").length;
        if (st) {
            if (isSendingBatch) st.textContent = "Sedang mengirim ke grup Telegram...";
            else if (sisaScan > 0) st.textContent = "Auto-OCR membaca " + (batchItems.length - sisaScan + 1) + "/" + batchItems.length + " foto...";
            else if (batchItems.length > 0) st.textContent = siap + " dari " + batchItems.length + " resi siap dikirim";
            else st.textContent = "Upload banyak foto resi sekaligus + Auto-OCR";
        }
        if (btn && !isSendingBatch) {
            btn.disabled = siap === 0;
            btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Kirim Semua (' + siap + "/" + batchItems.length + " Siap)";
        }
    }

    const BATCH_SENT_KEY = "hmr_batch_ocr_sent_v1";
    function normResiBatch(v) {
        return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    }
    function bacaSentBatchSession() {
        try {
            const raw = JSON.parse(sessionStorage.getItem(BATCH_SENT_KEY) || "null");
            if (!raw || typeof raw !== "object") return { custIds: [], resis: [] };
            return {
                custIds: Array.isArray(raw.custIds) ? raw.custIds : [],
                resis: Array.isArray(raw.resis) ? raw.resis : []
            };
        } catch (e) { return { custIds: [], resis: [] }; }
    }
    function catatSentBatchSession(idCust, noResi) {
        try {
            const cur = bacaSentBatchSession();
            const cid = String(idCust || "").trim();
            const nr = normResiBatch(noResi);
            if (cid && !cur.custIds.includes(cid)) cur.custIds.push(cid);
            if (nr.length >= 6 && !cur.resis.includes(nr)) cur.resis.push(nr);
            sessionStorage.setItem(BATCH_SENT_KEY, JSON.stringify({
                custIds: cur.custIds.slice(-200),
                resis: cur.resis.slice(-200)
            }));
        } catch (e) {}
    }
    function analisisDuplikatBatch() {
        const custCount = new Map();
        const resiCount = new Map();
        for (let i = 0; i < batchItems.length; i++) {
            const it = batchItems[i];
            if (it.selectedId) {
                const cid = String(it.selectedId).trim();
                custCount.set(cid, (custCount.get(cid) || 0) + 1);
            }
            const nr = normResiBatch(it.noResi);
            if (nr.length >= 6) {
                resiCount.set(nr, (resiCount.get(nr) || 0) + 1);
            }
        }
        const sent = bacaSentBatchSession();
        return {
            custCount,
            resiCount,
            sentCustSet: new Set(sent.custIds),
            sentResiSet: new Set(sent.resis)
        };
    }

    function renderBatchCustomerList() {
        const box = document.getElementById("listBatchResiCust");
        if (!box) return;
        updateHeaderStatus();
        if (!batchItems.length) {
            box.innerHTML = '<div class="text-center py-12 bg-white/55 rounded-3xl border border-white/80"><i class="fa-solid fa-images text-4xl text-emerald-500/40 mb-3 block"></i><p class="text-xs font-black text-slate-600">Belum ada foto resi dipilih.</p><p class="text-[10.5px] font-semibold text-slate-400 mt-1 px-4">Klik <b>Pilih Banyak</b> untuk unggah 10-30 resi sekaligus. No. Resi &amp; Customer dicocokkan otomatis.</p></div>';
            return;
        }
        const dupInfo = analisisDuplikatBatch();
        box.innerHTML = batchItems.map((it, idx) => {
            const g = it.selectedGroup;
            const cid = String(it.selectedId || "").trim();
            const nr = normResiBatch(it.noResi);
            const dupCust = cid && (dupInfo.custCount.get(cid) || 0) > 1;
            const dupResi = nr.length >= 6 && (dupInfo.resiCount.get(nr) || 0) > 1;
            const sentDup = (cid && dupInfo.sentCustSet.has(cid)) || (nr.length >= 6 && dupInfo.sentResiSet.has(nr));
            const dupWarnParts = [];
            if (dupCust) dupWarnParts.push("Customer sama terpilih dobel di antrean");
            if (dupResi) dupWarnParts.push("No. Resi " + String(it.noResi || "").trim() + " dobel di antrean");
            if (sentDup) dupWarnParts.push("Resi/Customer ini sudah pernah dikirim di sesi ini");
            const dupWarnHtml = dupWarnParts.length
                ? '<div data-batch-dup-warn="1" class="px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-[9.5px] font-black text-rose-700 flex items-center gap-1.5"><i class="fa-solid fa-triangle-exclamation text-rose-500 shrink-0"></i><span>⚠️ ' + esc(dupWarnParts.join(" • ")) + "</span></div>"
                : "";
            const badgeSt = it.ocrState === "scanning"
                ? '<span class="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200 text-[9px] font-black"><i class="fa-solid fa-spinner fa-spin mr-1"></i>Membaca OCR...</span>'
                : (it.ocrState === "pending"
                    ? '<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 text-[9px] font-black"><i class="fa-regular fa-clock mr-1"></i>Antre OCR...</span>'
                    : (g ? '<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-black"><i class="fa-solid fa-check mr-1"></i>' + esc(it.matchReason || "Siap Kirim") + "</span>"
                        : '<span class="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-black"><i class="fa-solid fa-magnifying-glass mr-1"></i>Pilih Customer</span>'));

            const resiCls = dupResi
                ? "col-span-8 h-9 px-3 rounded-xl bg-rose-50 border border-rose-400 text-[11px] font-black text-rose-800 uppercase outline-none"
                : (it.noResi
                    ? "col-span-8 h-9 px-3 rounded-xl bg-emerald-50/80 border border-emerald-300 text-[11px] font-black text-emerald-900 uppercase outline-none"
                    : "col-span-8 h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-black text-slate-700 uppercase outline-none");
            const errHtml = it.lastError ? '<div class="text-[9.5px] font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">' + esc(it.lastError) + "</div>" : "";

            let custBlock = "";
            if (g) {
                custBlock =
                    '<div class="p-2.5 rounded-xl bg-emerald-50/85 border border-emerald-200 flex items-center justify-between gap-2">' +
                        '<div class="min-w-0">' +
                            '<div class="text-[11.5px] font-black text-emerald-900 truncate">' + esc(String(g.customer || "Tanpa Nama").toUpperCase()) + "</div>" +
                            '<div class="text-[9.5px] font-bold text-emerald-700 truncate">' + esc(String(g.ekspedisi || "-").toUpperCase()) + " | " + esc(g.telepon || "-") + " | " + esc(infoSarimbitGroup(g)) + "</div>" +
                            '<div class="text-[9px] font-medium text-emerald-800/75 truncate">' + esc(String(g.alamat || "-").slice(0, 68)) + "</div>" +
                        "</div>" +
                        '<button type="button" onclick="lepasPilihanCustBatch(' + it.id + ')" class="h-7 px-2.5 rounded-full bg-white text-slate-600 border border-emerald-200 text-[9.5px] font-black shrink-0 active:scale-95">Ganti</button>' +
                    "</div>";
            } else {
                const snip = it.ocrSnippet ? '<div class="text-[9.5px] font-semibold text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200/70 truncate"><i class="fa-solid fa-eye text-slate-400 mr-1"></i>Terbaca: ' + esc(it.ocrSnippet) + "</div>" : "";
                const saranBtns = (it.saran || []).map((sg) => {
                    const tw = String(sg.telepon || "").replace(/\D/g, "").slice(-4);
                    const srmInfo = infoSarimbitGroup(sg);
                    const sgIdJs = String(sg.idCustomer || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;");
                    return '<button type="button" onclick="pilihCustBatch(' + it.id + ', \'' + sgIdJs + '\')" class="w-full text-left px-2.5 py-1.5 rounded-xl bg-indigo-50/85 hover:bg-indigo-600 text-indigo-900 hover:text-white border border-indigo-200/80 transition-all active:scale-95">' +
                        '<div class="flex items-center justify-between gap-1"><span class="text-[10.5px] font-black truncate">' + esc(String(sg.customer || "Tanpa Nama").toUpperCase()) + '</span><span class="text-[9px] font-bold opacity-80 shrink-0">' + esc(String(sg.ekspedisi || "-") + (tw ? " | *" + tw : "")) + "</span></div>" +
                        '<div class="text-[9px] font-bold text-emerald-700/90 truncate">' + esc(srmInfo) + "</div>" +
                        '<div class="text-[8.5px] font-medium opacity-75 truncate">' + esc(String(sg.alamat || "-").slice(0, 65)) + "</div>" +
                    "</button>";
                }).join("");
                custBlock = snip +
                    (saranBtns ? '<div class="space-y-1.5"><span class="text-[8.5px] font-black text-slate-400 uppercase block">Saran OCR (1-Klik):</span>' + saranBtns + "</div>" : "") +
                    '<div class="relative"><input type="text" value="' + esc(it.searchTxt || "") + '" oninput="cariCustManualBatch(' + it.id + ', this.value)" placeholder="Ketik nama / WA customer..." class="w-full h-9 px-3 rounded-full bg-white border border-slate-300 focus:border-emerald-500 text-[11px] font-bold text-slate-800 outline-none"><div id="hasil-cari-bc-' + it.id + '" class="hidden mt-1 bg-white rounded-xl border border-slate-200 shadow-lg max-h-36 overflow-y-auto divide-y divide-slate-100"></div></div>';
            }

            return '<div class="bg-white/95 rounded-2xl border ' + (g ? "border-emerald-200" : "border-slate-200") + ' p-3 shadow-sm space-y-2.5">' +
                '<div class="flex items-center justify-between gap-2">' +
                    '<div class="flex items-center gap-1.5 flex-wrap"><span class="text-[10px] font-black text-slate-500">#' + (idx + 1) + "</span>" + badgeSt + "</div>" +
                    '<button type="button" onclick="hapusItemBatchCust(' + it.id + ')" class="w-7 h-7 rounded-full bg-rose-50 text-rose-500 border border-rose-100 flex items-center justify-center text-[10px] active:scale-90 shrink-0"><i class="fa-solid fa-trash-can"></i></button>' +
                "</div>" +
                '<div class="relative w-full rounded-xl overflow-hidden bg-slate-900/5 border border-slate-200/80">' +
                    '<img src="' + it.previewUrl + '" onclick="lihatFotoPenuhBatch(\'' + it.previewUrl + '\')" class="w-full h-56 sm:h-64 object-contain cursor-pointer bg-slate-50" title="Ketuk untuk layar penuh">' +
                    '<label class="absolute bottom-1.5 left-1.5 px-2.5 py-1 rounded-full bg-amber-500/95 hover:bg-amber-600 text-white text-[8.5px] font-black cursor-pointer shadow-sm active:scale-95 flex items-center gap-1"><i class="fa-solid fa-camera-rotate"></i> Foto Ulang<input type="file" accept="image/*" capture="environment" class="hidden" onchange="gantiFotoItemBatch(' + it.id + ', this)"></label><span class="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full bg-slate-900/65 text-white text-[8.5px] font-bold pointer-events-none"><i class="fa-solid fa-magnifying-glass-plus mr-1"></i>Layar Penuh</span>' +
                "</div>" +
                '<div class="grid grid-cols-12 gap-1.5">' +
                    '<input type="text" value="' + esc(it.noResi || "") + '" onchange="ubahFieldBatchCust(' + it.id + ', \'noResi\', this.value)" placeholder="No. Resi (otomatis / manual)" class="' + resiCls + '">' +
                    '<div class="col-span-4 flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 h-9"><input type="number" step="0.01" value="' + esc(it.berat || "0.00") + '" onchange="ubahFieldBatchCust(' + it.id + ', \'berat\', this.value)" class="w-full bg-transparent text-right text-[10.5px] font-black text-orange-600 outline-none"><span class="text-[8.5px] font-bold text-slate-400 ml-0.5">Kg</span></div>' +
                "</div>" +
                (it.ocrState === "done" && !g && !it.noResi && (!it.ocrSnippet || it.ocrSnippet.length < 12) ? '<div class="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[9.5px] font-bold text-amber-800 flex items-center gap-1.5"><i class="fa-solid fa-triangle-exclamation text-amber-500 shrink-0"></i><span>Foto kurang jelas / miring. Tekan <b>Foto Ulang</b> dengan posisi tegak &amp; lebih dekat.</span></div>' : "") + dupWarnHtml + errHtml +
                custBlock +
            "</div>";
        }).join("");
    }

    let batchCloseTimer = null;
    let batchItemSeq = 0;
    window.bukaModalBatchResiCust = function () {
        if (batchCloseTimer) { clearTimeout(batchCloseTimer); batchCloseTimer = null; }
        sinkronDropdownSarimbitModal();
        const m = document.getElementById("modalBatchCust"), c = document.getElementById("modalBatchCustContent");
        if (!m) return;
        m.classList.remove("hidden");
        m.classList.add("flex");
        setTimeout(() => { m.classList.remove("opacity-0", "pointer-events-none"); if (c) c.classList.remove("translate-y-full"); }, 10);
        renderBatchCustomerList();
    };
    window.tutupModalBatchResiCust = function () {
        const m = document.getElementById("modalBatchCust"), c = document.getElementById("modalBatchCustContent");
        if (!m) return;
        m.classList.add("opacity-0", "pointer-events-none");
        if (c) c.classList.add("translate-y-full");
        if (batchCloseTimer) clearTimeout(batchCloseTimer);
        batchCloseTimer = setTimeout(() => {
            batchCloseTimer = null;
            m.classList.add("hidden");
            m.classList.remove("flex");
            if (!ocrRunning) terminateOcrWorker();
        }, 260);
    };
    window.tambahBanyakFotoResiCust = function (inputEl) {
        const files = Array.from(inputEl.files || []);
        inputEl.value = "";
        if (!files.length) return;
        const baseTs = Date.now() * 1000;
        files.forEach((f) => {
            batchItemSeq = (batchItemSeq + 1) % 1000;
            batchItems.push({ id: baseTs + batchItemSeq, file: f, previewUrl: URL.createObjectURL(f), ocrState: "pending", ocrText: "", ocrSnippet: "", noResi: "", resiSource: "", berat: "0.00", selectedId: "", selectedGroup: null, saran: [], matchReason: "", searchTxt: "", lastError: "" });
        });
        renderBatchCustomerList();
        jalankanAntreanOCR();
    };
    window.reMatchBatchResiBySarimbit = function () {
        const srm = document.getElementById("batch-resi-filter-srm")?.value || "";
        batchItems.forEach((it) => {
            if (it.ocrState === "done" && !it.selectedGroup && it.ocrText) {
                const res = cariKecocokanCustomer(it.ocrText, srm, it.noResi);
                it.saran = res.saran;
                if (res.auto) { it.selectedId = String(res.auto.idCustomer); it.selectedGroup = res.auto; it.berat = hitungBeratKg(res.auto); it.matchReason = res.alasan; }
            }
        });
        renderBatchCustomerList();
    };
    window.cariCustManualBatch = function (itemId, q) {
        const it = batchItems.find((x) => x.id === itemId);
        if (it) it.searchTxt = q;
        const drop = document.getElementById("hasil-cari-bc-" + itemId);
        if (!drop) return;
        const clean = String(q || "").trim().toLowerCase();
        if (clean.length < 2) { drop.classList.add("hidden"); drop.innerHTML = ""; return; }
        const srm = String(document.getElementById("batch-resi-filter-srm")?.value || "").trim().toLowerCase();
        const cocok = getGroups().filter((g) => (g.customer || "").toLowerCase().indexOf(clean) !== -1 || String(g.telepon || "").indexOf(clean) !== -1);
        if (srm) cocok.sort((a, b) => (b.items?.some((x) => String(x.sarimbit || "").trim().toLowerCase() === srm) ? 1 : 0) - (a.items?.some((x) => String(x.sarimbit || "").trim().toLowerCase() === srm) ? 1 : 0));
        const top = cocok.slice(0, 8);
        drop.innerHTML = !top.length ? '<div class="px-3 py-2 text-[10px] font-bold text-slate-400">Customer tidak ditemukan</div>' : top.map((g) => {
            const gIdJs = String(g.idCustomer || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;");
            return '<button type="button" onclick="pilihCustBatch(' + itemId + ', \'' + gIdJs + '\')" class="w-full text-left px-3 py-2 hover:bg-emerald-50 transition-colors"><div class="text-[11px] font-black text-slate-800 truncate">' + esc(String(g.customer || "Tanpa Nama").toUpperCase()) + '</div><div class="text-[9.5px] font-semibold text-slate-500 truncate">' + esc(g.ekspedisi || "-") + " | " + esc(g.telepon || "-") + (g.items?.[0]?.sarimbit ? " | " + esc(g.items[0].sarimbit) : "") + "</div></button>";
        }).join("");
        drop.classList.remove("hidden");
    };
    window.pilihCustBatch = function (itemId, idCust) {
        const it = batchItems.find((x) => x.id === itemId), g = getGroups().find((x) => String(x.idCustomer) === String(idCust));
        if (!it || !g) return;
        it.selectedId = String(g.idCustomer); it.selectedGroup = g; it.berat = hitungBeratKg(g); it.matchReason = "Dipilih Manual"; it.lastError = "";
        renderBatchCustomerList();
    };
    window.lepasPilihanCustBatch = function (itemId) { const it = batchItems.find((x) => x.id === itemId); if (!it) return; it.selectedId = ""; it.selectedGroup = null; it.searchTxt = ""; renderBatchCustomerList(); };
    window.ubahFieldBatchCust = function (itemId, field, val) {
        const it = batchItems.find((x) => x.id === itemId);
        if (!it) return;
        it[field] = field === "noResi" ? String(val || "").trim().toUpperCase() : String(val || "0.00");
        if (field === "noResi") {
            if (!it.selectedGroup) {
                const hit = cariByNoResi(it.noResi);
                if (hit) {
                    it.selectedId = String(hit.idCustomer);
                    it.selectedGroup = hit;
                    it.berat = hitungBeratKg(hit);
                    it.matchReason = "Cocok No. Resi";
                }
            }
            renderBatchCustomerList();
        }
    };
    window.bukaKameraBatchDenganTips = function () {
        const inp = document.getElementById("inputKameraBatchCust");
        if (!inp) return;
        if (sessionStorage.getItem("tip_foto_resi_ok") === "1") {
            if (typeof showToast === "function") showToast("Tips: Posisikan resi tegak, dekat & fokus agar terbaca otomatis.", "loading");
            inp.click();
            return;
        }
        const m = document.getElementById("modalTipFotoResi");
        if (m) { m.classList.remove("hidden"); m.classList.add("flex"); }
        else inp.click();
    };
    window.tutupTipFotoResi = function () {
        const m = document.getElementById("modalTipFotoResi");
        if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
    };
    window.konfirmasiBukaKameraBatch = function () {
        sessionStorage.setItem("tip_foto_resi_ok", "1");
        window.tutupTipFotoResi();
        const inp = document.getElementById("inputKameraBatchCust");
        if (inp) inp.click();
    };
    window.gantiFotoItemBatch = function (itemId, inputEl) {
        const f = inputEl && inputEl.files ? inputEl.files[0] : null;
        if (inputEl) inputEl.value = "";
        if (!f) return;
        const it = batchItems.find((x) => x.id === itemId);
        if (!it) return;
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
        it.file = f;
        it.previewUrl = URL.createObjectURL(f);
        it.ocrState = "pending";
        it.ocrText = "";
        it.ocrSnippet = "";
        it.noResi = "";
        it.selectedId = "";
        it.selectedGroup = null;
        it.saran = [];
        it.matchReason = "";
        it.lastError = "";
        renderBatchCustomerList();
        jalankanAntreanOCR();
    };
    window.hapusItemBatchCust = function (itemId) { const it = batchItems.find((x) => x.id === itemId); if (it && it.previewUrl) URL.revokeObjectURL(it.previewUrl); batchItems = batchItems.filter((x) => x.id !== itemId); renderBatchCustomerList(); };
    window.lihatFotoPenuhBatch = function (url) { const lb = document.getElementById("lightboxBatchResi"), im = document.getElementById("lightboxBatchResiImg"); if (lb && im) { im.src = url; lb.classList.remove("hidden"); lb.classList.add("flex"); } };

    window.kirimSemuaBatchResiCust = async function () {
        if (isSendingBatch) return;
        const siapList = batchItems.filter((x) => !!x.selectedGroup);
        if (!siapList.length) { if (typeof showToast === "function") showToast("Pilih minimal 1 customer sebelum mengirim.", "error"); return; }
        const blm = batchItems.length - siapList.length;
        if (blm > 0 && !confirm(blm + " foto belum dipilih customernya dan akan dilewati. Lanjutkan kirim " + siapList.length + " resi siap?")) return;

        // Anti-Duplikat Layer 4: cek duplikat customer, no resi, atau sudah terkirim di sesi ini
        const dupInfo = analisisDuplikatBatch();
        const dupLines = [];
        siapList.forEach((it) => {
            const cid = String(it.selectedId || "").trim();
            const nr = normResiBatch(it.noResi);
            const nama = String((it.selectedGroup && it.selectedGroup.customer) || cid || "-").toUpperCase();
            if (cid && (dupInfo.custCount.get(cid) || 0) > 1) dupLines.push(nama + " (Customer dobel)");
            else if (nr.length >= 6 && (dupInfo.resiCount.get(nr) || 0) > 1) dupLines.push(it.noResi + " (No. Resi dobel)");
            else if ((cid && dupInfo.sentCustSet.has(cid)) || (nr.length >= 6 && dupInfo.sentResiSet.has(nr))) dupLines.push((it.noResi || nama) + " (Sudah dikirim di sesi ini)");
        });
        if (dupLines.length > 0) {
            if (!confirm("PERINGATAN DUPLIKAT BATCH RESI:\nDitemukan " + dupLines.length + " item berpotensi ganda:\n- " + dupLines.slice(0, 6).join("\n- ") + "\n\nTetap kirim ke Grup Telegram?")) return;
        }
        isSendingBatch = true;
        const btn = document.getElementById("btnKirimBatchCust");
        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengirim...'; }
        updateHeaderStatus();
        let sukses = 0; const suksesIds = new Set();
        for (let i = 0; i < siapList.length; i++) {
            const it = siapList[i], g = it.selectedGroup;
            if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengirim ' + (i + 1) + "/" + siapList.length + "...";
            if (typeof showToast === "function") showToast("Mengirim resi " + (i + 1) + "/" + siapList.length + ": " + String(g.customer || "Tanpa Nama").toUpperCase(), "loading");
            try {
                const foto = typeof window.kompresFotoKilat === "function" ? await window.kompresFotoKilat(it.file) : it.file;
                const rc = String(it.noResi || "").replace(/`/g, "").trim();
                let cap = "\uD83D\uDCF8 *BUKTI RESI PENGIRIMAN*\n\n\uD83D\uDC64 *Tujuan:* " + escMd((g.customer || "Tanpa Nama").toUpperCase()) + "\n\n\uD83D\uDE9A *Ekspedisi:* " + escMd((g.ekspedisi || "-").toUpperCase()) + "\n\u2696 *Berat Timbangan:* " + escMd(it.berat || hitungBeratKg(g)) + " Kg" + (rc ? "\n\uD83C\uDFF7 *No. Resi:* `" + rc + "`" : "");
                const fd = new FormData(); fd.append("chat_id", TG_CHAT_RESI); fd.append("photo", foto, "bukti_resi.jpg"); fd.append("caption", cap); fd.append("parse_mode", "Markdown");
                let resp = await fetch("https://api.telegram.org/bot" + TG_TOKEN + "/sendPhoto", { method: "POST", body: fd });
                if (resp.status === 429) { await new Promise((r) => setTimeout(r, 2500)); resp = await fetch("https://api.telegram.org/bot" + TG_TOKEN + "/sendPhoto", { method: "POST", body: fd }); }
                const j = await resp.json().catch(() => ({}));
                if (resp.ok && j.ok) { sukses++; suksesIds.add(it.id); catatSentBatchSession(g.idCustomer, it.noResi); if (it.previewUrl) URL.revokeObjectURL(it.previewUrl); }
                else it.lastError = "Gagal kirim (" + (j.description || resp.status) + ")";
            } catch (e) { it.lastError = "Koneksi gagal saat mengirim"; }
            if (i < siapList.length - 1) await new Promise((r) => setTimeout(r, 700));
        }
        batchItems = batchItems.filter((x) => !suksesIds.has(x.id));
        isSendingBatch = false;
        renderBatchCustomerList();
        if (typeof showToast === "function") showToast(sukses === siapList.length ? "Selesai! " + sukses + " foto resi terkirim ke Grup Bukti Resi." : sukses + " terkirim, " + (siapList.length - sukses) + " gagal.", sukses === siapList.length ? "success" : "error");
        if (!batchItems.length) window.tutupModalBatchResiCust();
    };

    function pasangUI() {
        if (document.getElementById("btnFloatBatchCust")) return;
        const btnFloat = document.createElement("div");
        btnFloat.id = "btnFloatBatchCust"; btnFloat.title = "Upload Banyak Resi Customer + Auto-OCR"; btnFloat.onclick = window.bukaModalBatchResiCust;
        btnFloat.className = "fixed bottom-[86px] left-5 z-40 w-[50px] h-[50px] bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-full shadow-[0_8px_24px_rgba(16,185,129,0.45)] border-2 border-white/40 hover:border-white/70 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer flex items-center justify-center backdrop-blur-md";
        btnFloat.innerHTML = '<i class="fa-solid fa-images text-lg"></i><div id="badgeBatchCust" class="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[10px] font-black w-6 h-6 flex items-center justify-center rounded-full border-2 border-white shadow-md hidden">0</div>';
        document.body.appendChild(btnFloat);

        const modal = document.createElement("div");
        modal.id = "modalBatchCust"; modal.className = "fixed inset-0 bg-slate-900/55 z-[65] hidden flex-col justify-end transition-opacity opacity-0 pointer-events-none";
        modal.innerHTML = '<div id="modalBatchCustContent" class="bg-slate-100/95 backdrop-blur-2xl w-full max-w-md mx-auto h-[90vh] rounded-t-[2.2rem] flex flex-col shadow-2xl transform translate-y-full transition-transform duration-300 border-t border-white"><div class="p-4 border-b border-slate-200/80 flex justify-between items-center bg-white/80 rounded-t-[2.2rem] shrink-0"><div class="flex items-center gap-2.5 min-w-0"><div class="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-full flex items-center justify-center shadow-sm shrink-0"><i class="fa-solid fa-images text-sm"></i></div><div class="min-w-0"><h3 class="font-black text-slate-800 text-sm leading-tight truncate">Batch Resi Customer (Auto-OCR)</h3><p id="batch-resi-ocr-status" class="text-[10px] font-bold text-emerald-600 truncate">Upload banyak foto resi sekaligus</p></div></div><button type="button" id="btn-modal-ai-vision" onclick="window.bukaModalKunciAIVision && window.bukaModalKunciAIVision()" class="h-9 px-3 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-[10.5px] font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-all shadow-sm mr-1.5"><i class="fa-solid fa-key"></i> Kunci AI</button><button type="button" onclick="tutupModalBatchResiCust()" class="w-8 h-8 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center active:scale-95 shrink-0"><i class="fa-solid fa-xmark font-bold"></i></button></div><div class="px-4 py-2.5 bg-white/60 border-b border-slate-200/70 shrink-0"><select id="batch-resi-filter-srm" onchange="reMatchBatchResiBySarimbit()" class="w-full h-9 px-3 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700 outline-none"></select></div><div id="listBatchResiCust" class="flex-1 overflow-y-auto p-3.5 space-y-2.5"></div><div class="p-3.5 border-t border-slate-200/80 bg-white/90 space-y-2 shrink-0"><div class="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/90 text-[9.5px] font-bold text-amber-800 flex items-start gap-2 leading-snug"><i class="fa-solid fa-triangle-exclamation text-amber-500 mt-0.5 shrink-0"></i><span><b>Posisi Foto Resi:</b> Tegak lurus (tidak miring/terbalik), dekatkan hingga nama &amp; barcode penuh, cukup cahaya &amp; tidak blur.</span></div><div class="grid grid-cols-2 gap-2"><label class="h-11 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-full font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-sm"><i class="fa-solid fa-images"></i> Pilih Banyak<input type="file" accept="image/*" multiple class="hidden" onchange="tambahBanyakFotoResiCust(this)"></label><button type="button" onclick="bukaKameraBatchDenganTips()" class="h-11 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-full font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-sm"><i class="fa-solid fa-camera"></i> Kamera</button><input id="inputKameraBatchCust" type="file" accept="image/*" capture="environment" class="hidden" onchange="tambahBanyakFotoResiCust(this)"></div><button type="button" id="btnKirimBatchCust" onclick="kirimSemuaBatchResiCust()" disabled class="w-full h-12 bg-gradient-to-r from-emerald-500 to-teal-600 disabled:from-slate-300 disabled:to-slate-400 text-white font-black rounded-full text-xs uppercase tracking-widest shadow-md active:scale-95 flex items-center justify-center gap-2"><i class="fa-solid fa-paper-plane"></i> Kirim Semua (0/0 Siap)</button></div></div>';
        document.body.appendChild(modal);

        const lb = document.createElement("div");
        lb.id = "lightboxBatchResi"; lb.onclick = () => { lb.classList.add("hidden"); lb.classList.remove("flex"); };
        lb.className = "fixed inset-0 bg-slate-900/90 z-[95] hidden items-center justify-center p-4 cursor-pointer";
        lb.innerHTML = '<img id="lightboxBatchResiImg" src="" class="max-w-full max-h-[88vh] rounded-2xl shadow-2xl border-2 border-white/30 object-contain">';
        document.body.appendChild(lb);
    }

    window._testBatchOcr = { ekstrakResiDariTeks, cariKecocokanCustomer };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pasangUI);
    else pasangUI();
})();
