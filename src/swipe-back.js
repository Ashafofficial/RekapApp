(function () {
    if (window.__hmrSwipeBackLoaded) return;
    window.__hmrSwipeBackLoaded = true;

    const path = (window.location.pathname || "").toLowerCase();
    if (path === "/" || path.endsWith("/index.html") || path.endsWith("/kunci-rahasia.html")) return;

    const EDGE_ZONE = 36;
    const THRESHOLD = 78;
    const MAX_PULL = 115;

    let tracking = false;
    let lockedAxis = "";
    let side = "";
    let startX = 0;
    let startY = 0;
    let lastDx = 0;
    let ready = false;
    let vibrated = false;
    let pill = null;
    let arrowSvg = null;

    function ensureIndicator() {
        if (pill) return;
        pill = document.createElement("div");
        pill.id = "hmr-swipe-back-pill";
        pill.setAttribute(
            "style",
            "position:fixed;top:50%;z-index:99990;width:44px;height:44px;border-radius:999px;" +
            "display:flex;align-items:center;justify-content:center;pointer-events:none;" +
            "background:rgba(15,23,42,0.72);color:#fff;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);" +
            "border:1.5px solid rgba(255,255,255,0.55);box-shadow:0 8px 24px rgba(15,23,42,0.28);" +
            "opacity:0;transform:translate3d(-60px,-50%,0) scale(0.8);transition:background-color 0.15s ease,opacity 0.15s ease;"
        );
        pill.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
        arrowSvg = pill.firstChild;
        document.body.appendChild(pill);
    }

    function resetPill() {
        if (!pill) return;
        pill.style.transition = "transform 0.2s ease, opacity 0.2s ease, background-color 0.15s ease";
        pill.style.opacity = "0";
        pill.style.transform = side === "right"
            ? "translate3d(60px,-50%,0) scale(0.75)"
            : "translate3d(-60px,-50%,0) scale(0.75)";
    }

    function bisaScrollHorizontal(target, dirSide) {
        let el = target;
        while (el && el !== document.body && el !== document.documentElement) {
            if (el.scrollWidth > el.clientWidth + 4) {
                const st = window.getComputedStyle(el);
                if (st.overflowX === "auto" || st.overflowX === "scroll") {
                    if (dirSide === "left" && el.scrollLeft > 4) return true;
                    if (dirSide === "right" && el.scrollLeft + el.clientWidth < el.scrollWidth - 4) return true;
                }
            }
            el = el.parentElement;
        }
        return false;
    }

    function tutupPopupJikaAda() {
        const daftar = [
            { id: "lightboxBatchResi", fn: function (el) { el.classList.add("hidden"); el.classList.remove("flex"); } },
            { id: "modalTipFotoResi", fn: function () { if (typeof window.tutupTipFotoResi === "function") window.tutupTipFotoResi(); } },
            { id: "modalKonfirmasiResiBatch", fn: function () { if (typeof window.tutupModalKonfirmasiResi === "function") window.tutupModalKonfirmasiResi(); } },
            { id: "modalPopupRincianOrder", fn: function () { if (typeof window.tutupPopupRincianOrder === "function") window.tutupPopupRincianOrder(); } },
            { id: "modalBatchCust", fn: function () { if (typeof window.tutupModalBatchResiCust === "function") window.tutupModalBatchResiCust(); } },
            { id: "modalBatch", fn: function () { if (typeof window.tutupPanelBatch === "function") window.tutupPanelBatch(); } },
            { id: "modal-detail-buku-mobile", fn: function () { if (typeof window.tutupModalDetailMobile === "function") window.tutupModalDetailMobile(); } }
        ];
        for (let i = 0; i < daftar.length; i++) {
            const el = document.getElementById(daftar[i].id);
            if (el && !el.classList.contains("hidden") && window.getComputedStyle(el).display !== "none") {
                daftar[i].fn(el);
                return true;
            }
        }
        return false;
    }

    function kembaliKeIndex() {
        if (tutupPopupJikaAda()) return;
        try {
            if (window.self !== window.top && window.parent && typeof window.parent.tutupSubpageHmr === "function") {
                window.parent.tutupSubpageHmr();
                return;
            }
        } catch (e) {}
        try { if (typeof dbLokal !== "undefined" && dbLokal.isOpen()) dbLokal.close(); } catch (e) {}
        if (document.body) {
            document.body.style.transition = "opacity 0.12s ease";
            document.body.style.opacity = "0.6";
        }
        setTimeout(function () {
            window.location.href = "index.html";
        }, 70);
    }

    document.addEventListener("touchstart", function (e) {
        if (!e.touches || e.touches.length !== 1) { tracking = false; return; }
        const t = e.touches[0];
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") { tracking = false; return; }

        const vw = window.innerWidth || document.documentElement.clientWidth;
        if (t.clientX <= EDGE_ZONE) side = "left";
        else if (t.clientX >= vw - EDGE_ZONE) side = "right";
        else { tracking = false; return; }

        if (bisaScrollHorizontal(e.target, side)) { tracking = false; return; }

        tracking = true;
        lockedAxis = "";
        startX = t.clientX;
        startY = t.clientY;
        lastDx = 0;
        ready = false;
        vibrated = false;

        ensureIndicator();
        const clampedY = Math.max(84, Math.min((window.innerHeight || 600) - 84, startY));
        pill.style.top = clampedY + "px";
        pill.style.left = side === "left" ? "10px" : "auto";
        pill.style.right = side === "right" ? "10px" : "auto";
        if (arrowSvg) arrowSvg.style.transform = side === "right" ? "rotate(180deg)" : "rotate(0deg)";
    }, { passive: true });

    document.addEventListener("touchmove", function (e) {
        if (!tracking || !e.touches || e.touches.length !== 1) return;
        const t = e.touches[0];
        const dx = t.clientX - startX;
        const dy = t.clientY - startY;

        if (!lockedAxis) {
            if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
            if (Math.abs(dy) > Math.abs(dx) * 0.9) {
                tracking = false;
                resetPill();
                return;
            }
            const arahBenar = (side === "left" && dx > 0) || (side === "right" && dx < 0);
            if (!arahBenar) {
                tracking = false;
                resetPill();
                return;
            }
            lockedAxis = "x";
        }

        const pull = side === "left" ? Math.max(0, Math.min(MAX_PULL, dx)) : Math.max(0, Math.min(MAX_PULL, -dx));
        lastDx = pull;
        ready = pull >= THRESHOLD;

        const prog = Math.min(1, pull / THRESHOLD);
        const shift = Math.round(prog * 18);
        pill.style.transition = "background-color 0.15s ease";
        pill.style.opacity = String(Math.min(1, 0.25 + prog * 0.75));
        pill.style.backgroundColor = ready ? "rgba(79,70,229,0.95)" : "rgba(15,23,42,0.72)";
        pill.style.transform = side === "left"
            ? "translate3d(" + (-28 + shift * 2) + "px,-50%,0) scale(" + (0.8 + prog * 0.25) + ")"
            : "translate3d(" + (28 - shift * 2) + "px,-50%,0) scale(" + (0.8 + prog * 0.25) + ")";

        if (ready && !vibrated) {
            vibrated = true;
            if (navigator.vibrate) try { navigator.vibrate(14); } catch (err) {}
        }
    }, { passive: true });

    function selesaiSentuh() {
        if (!tracking) return;
        const jalankan = lockedAxis === "x" && ready && lastDx >= THRESHOLD;
        tracking = false;
        lockedAxis = "";
        resetPill();
        if (jalankan) kembaliKeIndex();
    }

    document.addEventListener("touchend", selesaiSentuh, { passive: true });
    document.addEventListener("touchcancel", function () { tracking = false; lockedAxis = ""; resetPill(); }, { passive: true });
})();
