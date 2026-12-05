(function () {
    const ua = navigator.userAgent || "";
    const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
    const lowCpu = typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4;
    const lowRam = typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4;
    const pref = localStorage.getItem("sarimbit_perf_lite");
    const isLite = pref === "1" ? true : (pref === "0" ? false : (isMobile || lowCpu || lowRam || window.innerWidth < 1024));

    const css = [
        "body { background-attachment: scroll !important; animation-duration: 0.16s !important; }",
        "body.fade-keluar { animation: none !important; opacity: 0.65; transition: opacity 0.08s ease; }",
        ".page.active { animation-duration: 0.14s !important; }",
        "body > div.backdrop-blur-3xl { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; background-color: rgba(255,255,255,0.45) !important; }",
        "#tbody-slip > tr, #tbody-master > tr, #tbody-rekap > tr { content-visibility: auto; contain-intrinsic-size: 96px; }",
        "body.perf-lite .glass, body.perf-lite .ios-glass, body.perf-lite .glass-header, body.perf-lite th, body.perf-lite aside#main-sidebar, body.perf-lite .backdrop-blur-md, body.perf-lite .backdrop-blur-xl, body.perf-lite .backdrop-blur-2xl { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }",
        "body.perf-lite .glass, body.perf-lite .ios-glass { background: rgba(255,255,255,0.92) !important; }",
        "body.perf-lite.theme-dark .glass, body.perf-lite.theme-dark .ios-glass { background: rgba(30,41,59,0.95) !important; }",
        "body.perf-lite [id^='modal'] .ios-glass, body.perf-lite #modalKonfirmasiCeklisContent { backdrop-filter: blur(8px) !important; -webkit-backdrop-filter: blur(8px) !important; background: rgba(255,255,255,0.88) !important; }",
        "body.perf-lite .animate-pulse { animation: none !important; }",
        "body.perf-lite .nav-btn { transition: background-color 0.15s ease, color 0.15s ease !important; }"
    ].join("\n");

    const st = document.createElement("style");
    st.id = "hmr-perf-css";
    st.textContent = css;
    document.head.appendChild(st);

    function applyBodyClass() {
        if (document.body) document.body.classList.toggle("perf-lite", isLite);
    }
    if (document.body) applyBodyClass();
    else document.addEventListener("DOMContentLoaded", applyBodyClass);

    function pasangDebounce(idEl, fnName, ms) {
        const el = document.getElementById(idEl);
        if (!el || el.dataset.debounced) return;
        el.dataset.debounced = "1";
        el.removeAttribute("onkeyup");
        let t = null;
        el.addEventListener("input", function () {
            clearTimeout(t);
            t = setTimeout(function () {
                if (typeof window[fnName] === "function") window[fnName]();
            }, ms);
        });
    }

    function cekDanPulihkanTabKosong() {
        document.body && document.body.classList.remove("fade-keluar");
        const page = document.querySelector(".page.active");
        if (!page) return;
        const tab = page.id.replace("page-", "");
        const mapTbody = { slip: "tbody-slip", rekap: "tbody-rekap", master: "tbody-master" };
        const tbId = mapTbody[tab];
        const tb = tbId ? document.getElementById(tbId) : null;
        const hasOrders = typeof orderData !== "undefined" && Array.isArray(orderData) && orderData.length > 0;
        const hasMaster = typeof masterData !== "undefined" && Array.isArray(masterData) && masterData.length > 0;

        if (tb && tb.children.length === 0) {
            if ((tab === "master" && hasMaster) || ((tab === "slip" || tab === "rekap") && hasOrders)) {
                if (typeof jalankanRenderTabParsial === "function") jalankanRenderTabParsial(tab, false, false);
            } else if (typeof loadAllData === "function") {
                loadAllData(false);
            }
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        applyBodyClass();
        pasangDebounce("search-customer", "renderSlip", 180);
        pasangDebounce("search-master", "renderMaster", 180);

        // Percepat pindah halaman (70ms) & tutup koneksi IndexedDB dengan rapi sebelum keluar
        const origPindah = window.pindahHalaman;
        if (typeof origPindah === "function" && !origPindah.__fastWrapped) {
            const fastPindah = function (url) {
                const petaUrl = { "dashboard.html": "dashboard", "logistik.html": "logistik", "pembukuan.html": "pembukuan", "datadouble.html": "datadouble", "stok-sacha.html": "stoksacha" };
                const key = petaUrl[url];
                if (key && typeof window.cekIzinMenu === "function" && !window.cekIzinMenu(key)) {
                    if (typeof showToast === "function") showToast("Halaman ini tidak tersedia untuk ID akses Anda.");
                    return;
                }
                if (typeof simpanMemoriTampilanKeSesi === "function") simpanMemoriTampilanKeSesi();
                try { if (typeof dbLokal !== "undefined" && dbLokal.isOpen()) dbLokal.close(); } catch (e) {}
                if (document.body) document.body.classList.add("fade-keluar");
                setTimeout(function () { window.location.href = url; }, 70);
            };
            fastPindah.__fastWrapped = true;
            window.pindahHalaman = fastPindah;
        }

        // Pengaman ekstra khusus non-owner jika tab sempat kosong setelah transisi halaman
        setTimeout(cekDanPulihkanTabKosong, 900);
        setTimeout(cekDanPulihkanTabKosong, 2200);
    });

    window.addEventListener("pageshow", function (ev) {
        if (document.body) document.body.classList.remove("fade-keluar");
        if (ev.persisted) {
            setTimeout(cekDanPulihkanTabKosong, 120);
        }
    });
})();
