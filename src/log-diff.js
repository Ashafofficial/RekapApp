(function () {
    var AR = "\u2794";
    function norm(s) {
        return String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
    }
    function fmtClean(item) {
        return String(item || "").trim().replace(/\s*\((\d+x)\)\s*$/i, " - $1");
    }
    function parseItems(txt) {
        var s = String(txt || "").trim();
        if (s.charAt(0) === "[" && s.charAt(s.length - 1) === "]") s = s.slice(1, -1).trim();
        if (!s || s === "-" || /^dihapus$/i.test(s)) return [];
        if (/\(\d+x\)/i.test(s)) {
            return s.replace(/(\(\d+x\))\s*,\s*/gi, "$1||SEP||").split("||SEP||").map(function (x) { return x.trim(); }).filter(Boolean);
        }
        return s.split(/\s*,\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
    }
    window.ringkasLogDiff = function (detailStr) {
        var raw = String(detailStr || "");
        if (raw.indexOf(AR) === -1 && raw.indexOf("->") === -1) return raw;
        var re = new RegExp("(Detail Barang:\\s*)(\\[[^\\]]*\\]|(?:(?!\\||->|" + AR + ").)+?)\\s*(?:" + AR + "|->)\\s*(\\[[^\\]]*\\]|[^|]+?)(?=\\s*(?:\\||\\[ID:|\\[KEY:|$))", "gi");
        var out = raw.replace(re, function (_, prefix, lamaRaw, baruRaw) {
            var lL = parseItems(lamaRaw), lB = parseItems(baruRaw);
            var sisaB = lB.slice(), bedaL = [];
            for (var i = 0; i < lL.length; i++) {
                var k = norm(lL[i]), idx = -1;
                for (var j = 0; j < sisaB.length; j++) {
                    if (norm(sisaB[j]) === k) { idx = j; break; }
                }
                if (idx !== -1) sisaB.splice(idx, 1);
                else bedaL.push(lL[i]);
            }
            if (!bedaL.length && !sisaB.length) return "";
            return prefix + (bedaL.length ? bedaL.map(fmtClean).join(", ") : "-") + " " + AR + " " + (sisaB.length ? sisaB.map(fmtClean).join(", ") : "Dihapus");
        });
        return out.replace(/:\s*\|\s*/g, ": ").replace(/\|\s*\|/g, "|").replace(/\|\s*(?=\[ID:|\[KEY:|$)/g, " ").trim();
    };
    function wrapCatat() {
        if (typeof window.catatLog === "function" && !window.catatLog.__diffWrapped) {
            var orig = window.catatLog;
            window.catatLog = function (act, mod, det) {
                var d = (String(act || "").toUpperCase() === "UPDATE" && typeof det === "string") ? window.ringkasLogDiff(det) : det;
                return orig.call(this, act, mod, d);
            };
            window.catatLog.__diffWrapped = true;
        }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wrapCatat);
    else wrapCatat();
})();
