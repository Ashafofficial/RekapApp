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

    function unduhBlobLangsung(blob, nama) {
        const u = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = u;
        a.download = nama;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 4000);
    }

    window.tampilkanBarUnduhUniversal = function (blob, filename) {
        const lama = document.getElementById("bar-unduh-universal");
        if (lama) lama.remove();
        const url = URL.createObjectURL(blob);
        const bar = document.createElement("div");
        bar.id = "bar-unduh-universal";
        bar.setAttribute("style", "position:fixed;bottom:84px;left:12px;right:12px;max-width:420px;margin:0 auto;z-index:999999;background:#0f172a;color:#fff;padding:12px 14px;border-radius:18px;box-shadow:0 16px 40px rgba(15,23,42,0.45);border:1px solid #334155;display:flex;align-items:center;justify-content:space-between;gap:10px;font-family:sans-serif;");

        const info = document.createElement("div");
        info.setAttribute("style", "min-width:0;flex:1;");
        const title = document.createElement("div");
        title.setAttribute("style", "font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;");
        title.textContent = filename;
        const sub = document.createElement("div");
        sub.setAttribute("style", "font-size:10px;color:#cbd5e1;margin-top:2px;");
        sub.textContent = "Cek folder Download atau klik Buka";
        info.appendChild(title);
        info.appendChild(sub);

        const aksi = document.createElement("div");
        aksi.setAttribute("style", "display:flex;align-items:center;gap:6px;flex-shrink:0;");
        const btnBuka = document.createElement("button");
        btnBuka.type = "button";
        btnBuka.textContent = "Buka / Bagikan";
        btnBuka.setAttribute("style", "height:32px;padding:0 12px;border-radius:999px;background:#6366f1;color:#fff;font-size:11px;font-weight:800;border:none;cursor:pointer;");
        btnBuka.onclick = async () => {
            try {
                const file = new File([blob], filename, { type: blob.type || getMime(filename) });
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    await navigator.share({ files: [file], title: filename });
                    return;
                }
            } catch (e) {}
            window.open(url, "_blank");
        };

        const btnTutup = document.createElement("button");
        btnTutup.type = "button";
        btnTutup.textContent = "x";
        btnTutup.setAttribute("style", "width:28px;height:28px;border-radius:999px;background:#334155;color:#cbd5e1;font-size:12px;font-weight:800;border:none;cursor:pointer;");
        btnTutup.onclick = () => { bar.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); };

        aksi.appendChild(btnBuka);
        aksi.appendChild(btnTutup);
        bar.appendChild(info);
        bar.appendChild(aksi);
        document.body.appendChild(bar);

        setTimeout(() => {
            if (document.getElementById("bar-unduh-universal") === bar) {
                bar.remove();
                URL.revokeObjectURL(url);
            }
        }, 15000);
    };

    function pasangHookUniversal() {
        const isAndroid = /Android/i.test(navigator.userAgent || "");

        window.simpanKeTauriData = async function (dataOrBlob, filename) {
            const nama = bersihkanNama(filename, "Dokumen_HMR.pdf");
            const blob = toBlob(dataOrBlob, nama);

            if (window.__TAURI__ && window.__TAURI__.core && !isAndroid) {
                try {
                    const core = window.__TAURI__.core;
                    const bytes = new Uint8Array(await blob.arrayBuffer());
                    const ext = (nama.split(".").pop() || "").toLowerCase();
                    const opts = { defaultPath: nama };
                    if (ext) opts.filters = [{ name: ext.toUpperCase(), extensions: [ext] }];
                    const savePath = await core.invoke("plugin:dialog|save", { options: opts });
                    if (!savePath) return true;
                    try {
                        const tFs = window.__TAURI__.fs || window.__TAURI__.plugin_fs;
                        if (tFs && typeof tFs.writeFile === "function") await tFs.writeFile(savePath, bytes);
                        else await core.invoke("plugin:fs|write", { path: savePath, contents: Array.from(bytes) });
                    } catch (e1) {
                        await core.invoke("plugin:fs|write", { path: savePath, contents: Array.from(bytes) });
                    }
                    if (typeof showToast === "function") showToast("File " + ext.toUpperCase() + " berhasil disimpan!");
                    if (typeof window.tampilkanNotifLaptop === "function") {
                        window.tampilkanNotifLaptop("Unduhan Selesai", "File " + nama + " tersimpan. Klik untuk membuka.", savePath);
                    }
                    return true;
                } catch (e) {}
            }

            unduhBlobLangsung(blob, nama);
            window.tampilkanBarUnduhUniversal(blob, nama);
            return true;
        };

        if (rawSaveAs || typeof window.saveAs === "function") {
            const fnSaveAs = rawSaveAs || window.saveAs;
            window.saveAs = async function (data, filename) {
                const nama = bersihkanNama(filename, "Dokumen_HMR.docx");
                const blob = toBlob(data, nama);
                if (window.__TAURI__ && !isAndroid) {
                    const ok = await window.simpanKeTauriData(blob, nama);
                    if (ok) return;
                }
                try { fnSaveAs(blob, nama); } catch (e) { unduhBlobLangsung(blob, nama); }
                window.tampilkanBarUnduhUniversal(blob, nama);
            };
        }

        if (window.jspdf && window.jspdf.jsPDF) {
            const fnPdf = rawPdfSave || window.jspdf.jsPDF.prototype.save;
            window.jspdf.jsPDF.prototype.save = async function (filename) {
                const nama = bersihkanNama(filename, "Laporan_HMR.pdf");
                const blob = this.output("blob");
                if (window.__TAURI__ && !isAndroid) {
                    await window.simpanKeTauriData(blob, nama);
                    return this;
                }
                try { fnPdf.call(this, nama); } catch (e) { unduhBlobLangsung(blob, nama); }
                window.tampilkanBarUnduhUniversal(blob, nama);
                return this;
            };
        }

        if (window.XLSX && typeof window.XLSX.writeFile === "function") {
            const fnXlsx = rawXlsxWrite || window.XLSX.writeFile;
            window.XLSX.writeFile = async function (wb, filename) {
                const nama = bersihkanNama(filename, "Laporan_HMR.xlsx");
                const arr = window.XLSX.write(wb, { bookType: "xlsx", type: "array" });
                const blob = new Blob([arr], { type: getMime(nama) });
                if (window.__TAURI__ && !isAndroid) {
                    await window.simpanKeTauriData(blob, nama);
                    return;
                }
                try { fnXlsx.call(window.XLSX, wb, nama); } catch (e) { unduhBlobLangsung(blob, nama); }
                window.tampilkanBarUnduhUniversal(blob, nama);
            };
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => setTimeout(pasangHookUniversal, 0));
    } else {
        pasangHookUniversal();
    }
})();
