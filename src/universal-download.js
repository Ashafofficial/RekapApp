(function () {
    const rawSaveAs = typeof window.saveAs === "function" ? window.saveAs : null;
    const rawPdfSave = window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF.prototype.save : null;
    const rawXlsxWrite = window.XLSX && typeof window.XLSX.writeFile === "function" ? window.XLSX.writeFile : null;

    function getMime(nama) {
        const ext = String(nama || "").split(".").pop().toLowerCase();
        if (ext === "pdf") return "application/pdf";
        if (ext === "xlsx") return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        if (ext === "docx") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        if (ext === "csv") return "text/csv";
        return "application/octet-stream";
    }

    function toBlob(data, nama) {
        if (data instanceof Blob) return data;
        return new Blob([data], { type: getMime(nama) });
    }

    function bersihkanNama(nama, def) {
        return String(nama || def || "Dokumen_HMR.pdf").replace(/[^a-zA-Z0-9._-]+/g, "_");
    }

    function blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const res = String(reader.result || "");
                const idx = res.indexOf(",");
                resolve(idx !== -1 ? res.slice(idx + 1) : res);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    function unduhBlobBrowser(blob, nama) {
        const u = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = u;
        a.download = nama;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 4000);
    }

    function getTauriCoreAman() {
        if (window.__TAURI__ && window.__TAURI__.core) return window.__TAURI__.core;
        if (window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.invoke === "function") return window.__TAURI_INTERNALS__;
        return null;
    }

    function gabungPathFolderAman(dirPath, filename) {
        const rawDir = String(dirPath || "").trim();
        const sep = rawDir.includes("\\") ? "\\" : "/";
        const cleanDir = rawDir.replace(/[\\/]+$/, "");
        return cleanDir + sep + filename;
    }

    async function tulisFileTauriLangsung(fullPath, bytes, tauriCore) {
        const tFs = (window.__TAURI__ && (window.__TAURI__.fs || window.__TAURI__.plugin_fs)) || null;
        if (tFs && typeof tFs.writeFile === "function") {
            await tFs.writeFile(fullPath, bytes);
            return;
        }
        try {
            await tauriCore.invoke("plugin:fs|write_file", bytes, {
                headers: { path: encodeURIComponent(fullPath), options: JSON.stringify({}) }
            });
        } catch (e1) {
            await tauriCore.invoke("plugin:fs|write_file", { path: fullPath, contents: Array.from(bytes) });
        }
    }

    function unduhBlobBrowserBatchCepat(blob, nama) {
        const u = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = u;
        a.download = nama;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => {
            try { URL.revokeObjectURL(u); } catch (e) {}
        }, 1500);
    }

    window.hmrSiapkanFolderBatchTauri = async function (judulDialog) {
        const isAndroid = /Android/i.test(navigator.userAgent || "");
        const tauriCore = getTauriCoreAman();
        if (!tauriCore || isAndroid) {
            return { mode: "browser", dirPath: "" };
        }
        try {
            const opts = {
                directory: true,
                multiple: false,
                title: judulDialog || "Pilih Folder Tujuan Simpan File"
            };
            const tDialog = (window.__TAURI__ && window.__TAURI__.dialog) || null;
            const res = (tDialog && typeof tDialog.open === "function")
                ? await tDialog.open(opts)
                : await tauriCore.invoke("plugin:dialog|open", { options: opts });
            const chosen = Array.isArray(res) ? (res[0] || "") : (typeof res === "string" ? res : "");
            if (!chosen) {
                return { mode: "cancelled", dirPath: "" };
            }
            return { mode: "tauri-dir", dirPath: chosen };
        } catch (e) {
            console.warn("[universal-download] Dialog pilih folder Tauri tidak tersedia, fallback ke unduhan browser:", e);
            return { mode: "browser", dirPath: "" };
        }
    };

    window.hmrSimpanFileBatchCepat = async function (dataOrBlob, filename, batchCtx) {
        const nama = bersihkanNama(filename, "Nota_HMR.pdf");
        const blob = toBlob(dataOrBlob, nama);
        const isAndroid = /Android/i.test(navigator.userAgent || "");
        const tauriCore = getTauriCoreAman();

        if (batchCtx && batchCtx.mode === "tauri-dir" && batchCtx.dirPath && tauriCore && !isAndroid) {
            try {
                const bytes = new Uint8Array(await blob.arrayBuffer());
                const fullPath = gabungPathFolderAman(batchCtx.dirPath, nama);
                await tulisFileTauriLangsung(fullPath, bytes, tauriCore);
                return { ok: true, mode: "tauri-dir", filename: nama, path: fullPath };
            } catch (e) {
                console.error("[universal-download] Gagal tulis file batch ke folder Tauri, fallback browser:", e);
            }
        }

        unduhBlobBrowserBatchCepat(blob, nama);
        return { ok: true, mode: "browser", filename: nama, path: "" };
    };

    window.tampilkanBarUnduhUniversal = function (blob, filename, statusMode, pesanTambahan) {
        const lama = document.getElementById("bar-unduh-universal");
        if (lama) lama.remove();
        const pakaiNative = statusMode === "native";
        const isErr = statusMode === "error";
        const url = (!pakaiNative && !isErr) ? URL.createObjectURL(blob) : "";

        const bar = document.createElement("div");
        bar.id = "bar-unduh-universal";
        bar.setAttribute("style", "position:fixed;bottom:84px;left:12px;right:12px;max-width:440px;margin:0 auto;z-index:999999;background:#0f172a;color:#fff;padding:12px 14px;border-radius:18px;box-shadow:0 16px 40px rgba(15,23,42,0.45);border:1px solid #334155;display:flex;align-items:center;justify-content:space-between;gap:8px;font-family:sans-serif;");

        const info = document.createElement("div");
        info.setAttribute("style", "min-width:0;flex:1;");
        const title = document.createElement("div");
        title.setAttribute("style", "font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;");
        title.textContent = filename;
        const sub = document.createElement("div");
        sub.setAttribute("style", "font-size:10px;margin-top:2px;color:" + (isErr ? "#fda4af" : (pakaiNative ? "#86efac" : "#cbd5e1")) + ";");
        sub.textContent = pesanTambahan || (pakaiNative ? "Tersimpan di folder Download" : "Cek folder Download atau klik Buka");
        info.appendChild(title);
        info.appendChild(sub);

        const aksi = document.createElement("div");
        aksi.setAttribute("style", "display:flex;align-items:center;gap:6px;flex-shrink:0;");

        if (pakaiNative && window.AndroidNativeDownload) {
            const btnBuka = document.createElement("button");
            btnBuka.type = "button";
            btnBuka.textContent = "Buka";
            btnBuka.setAttribute("style", "height:32px;padding:0 12px;border-radius:999px;background:#6366f1;color:#fff;font-size:11px;font-weight:800;border:none;cursor:pointer;");
            btnBuka.onclick = () => window.AndroidNativeDownload.openLastFile();
            aksi.appendChild(btnBuka);

            const btnShare = document.createElement("button");
            btnShare.type = "button";
            btnShare.textContent = "Bagikan";
            btnShare.setAttribute("style", "height:32px;padding:0 10px;border-radius:999px;background:#10b981;color:#fff;font-size:11px;font-weight:800;border:none;cursor:pointer;");
            btnShare.onclick = () => window.AndroidNativeDownload.shareLastFile();
            aksi.appendChild(btnShare);
        } else if (!isErr) {
            const btnWeb = document.createElement("button");
            btnWeb.type = "button";
            btnWeb.textContent = "Buka / Bagikan";
            btnWeb.setAttribute("style", "height:32px;padding:0 12px;border-radius:999px;background:#6366f1;color:#fff;font-size:11px;font-weight:800;border:none;cursor:pointer;");
            btnWeb.onclick = async () => {
                try {
                    const file = new File([blob], filename, { type: blob.type || getMime(filename) });
                    if (navigator.canShare && navigator.canShare({ files: [file] })) {
                        await navigator.share({ files: [file], title: filename });
                        return;
                    }
                } catch (e) {}
                if (url) window.open(url, "_blank");
            };
            aksi.appendChild(btnWeb);
        }

        const btnTutup = document.createElement("button");
        btnTutup.type = "button";
        btnTutup.textContent = "x";
        btnTutup.setAttribute("style", "width:28px;height:28px;border-radius:999px;background:#334155;color:#cbd5e1;font-size:12px;font-weight:800;border:none;cursor:pointer;");
        btnTutup.onclick = () => { bar.remove(); if (url) setTimeout(() => URL.revokeObjectURL(url), 4000); };
        aksi.appendChild(btnTutup);

        bar.appendChild(info);
        bar.appendChild(aksi);
        document.body.appendChild(bar);

        setTimeout(() => {
            if (document.getElementById("bar-unduh-universal") === bar) {
                bar.remove();
                if (url) URL.revokeObjectURL(url);
            }
        }, 20000);
    };

    async function simpanAndroidNative(blob, nama) {
        const br = window.AndroidNativeDownload;
        if (!br) return "missing";
        try {
            const b64 = await blobToBase64(blob);
            const mime = blob.type || getMime(nama);
            let hasil = "";
            if (typeof br.beginFile === "function" && typeof br.appendChunk === "function" && typeof br.finishFile === "function") {
                br.beginFile(nama, mime);
                const chunkSize = 262144;
                for (let i = 0; i < b64.length; i += chunkSize) {
                    const r = String(br.appendChunk(b64.slice(i, i + chunkSize)) || "");
                    if (r.startsWith("ERR:")) return r;
                }
                hasil = String(br.finishFile() || "");
            } else if (typeof br.saveFile === "function") {
                hasil = String(br.saveFile(b64, nama, mime) || "");
            } else {
                return "missing";
            }
            if (hasil.startsWith("OK:")) {
                const namaOk = hasil.slice(3) || nama;
                window.tampilkanBarUnduhUniversal(blob, namaOk, "native", "Tersimpan di folder Download");
                return "ok";
            }
            return hasil || "ERR:Gagal menyimpan ke Android";
        } catch (e) {
            return "ERR:" + (e && e.message ? e.message : "Error native bridge");
        }
    }

    async function prosesUnduhUniversal(blob, filename, fallbackFn) {
        const nama = bersihkanNama(filename, "Dokumen_HMR.pdf");
        const isAndroid = /Android/i.test(navigator.userAgent || "");

        // 1. Jalur Native Android APK (MediaStore.Downloads + Notifikasi Sistem)
        const stNative = await simpanAndroidNative(blob, nama);
        if (stNative === "ok") return true;
        if (stNative && stNative.startsWith("ERR:")) {
            window.tampilkanBarUnduhUniversal(blob, nama, "error", stNative.slice(4));
            return false;
        }

        // 2. Jalur Laptop Windows / MacBook via Tauri Desktop (v1 & v2)
        const tauriCore = (window.__TAURI__ && window.__TAURI__.core)
            ? window.__TAURI__.core
            : (window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.invoke === "function" ? window.__TAURI_INTERNALS__ : null);
        if (tauriCore && !isAndroid) {
            try {
                const bytes = new Uint8Array(await blob.arrayBuffer());
                const ext = (nama.split(".").pop() || "").toLowerCase();
                const opts = { defaultPath: nama };
                if (ext) opts.filters = [{ name: ext.toUpperCase(), extensions: [ext] }];
                const savePath = await tauriCore.invoke("plugin:dialog|save", { options: opts });
                if (!savePath) return true;
                try {
                    const tFs = (window.__TAURI__ && (window.__TAURI__.fs || window.__TAURI__.plugin_fs)) || null;
                    if (tFs && typeof tFs.writeFile === "function") await tFs.writeFile(savePath, bytes);
                    else await tauriCore.invoke("plugin:fs|write_file", bytes, {
                        headers: { path: encodeURIComponent(savePath), options: JSON.stringify({}) }
                    });
                } catch (e1) {
                    await tauriCore.invoke("plugin:fs|write_file", { path: savePath, contents: Array.from(bytes) });
                }
                if (typeof showToast === "function") showToast("File " + ext.toUpperCase() + " tersimpan!", "success");
                if (typeof window.tampilkanNotifLaptop === "function") {
                    window.tampilkanNotifLaptop("Unduhan Selesai", "File " + nama + " tersimpan. Klik untuk membuka.", savePath);
                }
                return true;
            } catch (e) {
                console.error("[universal-download] Gagal simpan via Tauri:", e);
                if (typeof showToast === "function") showToast("⚠️ Gagal simpan via dialog sistem, mencoba unduhan browser...");
            }
        }

        // 3. Jalur Browser Web (Chrome / Safari)
        try {
            if (typeof fallbackFn === "function") fallbackFn(nama);
            else unduhBlobBrowser(blob, nama);
        } catch (e) {
            unduhBlobBrowser(blob, nama);
        }
        const infoWeb = (isAndroid && window.__TAURI__)
            ? "Update APK terbaru agar bisa simpan langsung ke Download"
            : "Cek folder Download atau klik Buka";
        window.tampilkanBarUnduhUniversal(blob, nama, "web", infoWeb);
        return true;
    }

    function pasangHookUniversal() {
        window.__hmrUniversalDlInstalled = true;

        if (!window.simpanKeTauriData || !window.simpanKeTauriData.__hmrUniversal) {
            window.simpanKeTauriData = async function (dataOrBlob, filename) {
                const nama = bersihkanNama(filename, "Dokumen_HMR.pdf");
                return await prosesUnduhUniversal(toBlob(dataOrBlob, nama), nama);
            };
            window.simpanKeTauriData.__hmrUniversal = true;
        }

        if ((rawSaveAs || typeof window.saveAs === "function") && !(window.saveAs && window.saveAs.__hmrWrapped)) {
            const fnSaveAs = (typeof window.saveAs === "function" ? window.saveAs : rawSaveAs);
            const wrappedSaveAs = async function (data, filename) {
                const nama = bersihkanNama(filename, "Dokumen_HMR.docx");
                const blob = toBlob(data, nama);
                await prosesUnduhUniversal(blob, nama, (n) => fnSaveAs(blob, n));
            };
            wrappedSaveAs.__hmrWrapped = true;
            window.saveAs = wrappedSaveAs;
        }

        if (window.jspdf && window.jspdf.jsPDF && !window.jspdf.jsPDF.__hmrWrapped) {
            const OrigJsPDF = window.jspdf.jsPDF;
            const fnProtoPdf = rawPdfSave || OrigJsPDF.prototype.save;
            const WrappedJsPDF = function (...args) {
                const doc = new OrigJsPDF(...args);
                const origInstSave = typeof doc.save === "function" ? doc.save.bind(doc) : null;
                doc.save = async function (filename) {
                    const nama = bersihkanNama(filename, "Laporan_HMR.pdf");
                    const blob = doc.output("blob");
                    await prosesUnduhUniversal(blob, nama, (n) => {
                        if (origInstSave) origInstSave(n);
                        else if (fnProtoPdf) fnProtoPdf.call(doc, n);
                    });
                    return doc;
                };
                return doc;
            };
            WrappedJsPDF.prototype = OrigJsPDF.prototype;
            Object.assign(WrappedJsPDF, OrigJsPDF);
            WrappedJsPDF.__hmrWrapped = true;
            window.jspdf.jsPDF = WrappedJsPDF;
        }

        if (window.XLSX && typeof window.XLSX.writeFile === "function" && !window.XLSX.writeFile.__hmrWrapped) {
            const fnXlsx = window.XLSX.writeFile || rawXlsxWrite;
            const wrappedXlsx = async function (wb, filename) {
                const nama = bersihkanNama(filename, "Laporan_HMR.xlsx");
                const arr = window.XLSX.write(wb, { bookType: "xlsx", type: "array" });
                const blob = new Blob([arr], { type: getMime(nama) });
                await prosesUnduhUniversal(blob, nama, (n) => fnXlsx.call(window.XLSX, wb, n));
            };
            wrappedXlsx.__hmrWrapped = true;
            window.XLSX.writeFile = wrappedXlsx;
        }
        return true;
    }

    window.hmrReattachDownloadHooks = pasangHookUniversal;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => setTimeout(pasangHookUniversal, 120));
    } else {
        setTimeout(pasangHookUniversal, 120);
    }
})();
