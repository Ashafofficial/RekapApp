/* HMR Quick Search Anti-Overlap Fix v1 */
(function () {
  if (window.__hmrQuickSearchFixLoaded) return;
  window.__hmrQuickSearchFixLoaded = true;

  var style = document.createElement("style");
  style.id = "hmr-qs-overlap-fix-css";
  style.textContent =
    "body.hmr-qs-active #hmr-notif-center," +
    "body.hmr-qs-active #fab-menu-android," +
    "body.hmr-qs-active #hmr-mobile-bottom-bar," +
    "body.hmr-qs-active [data-hmr-qs-hide='1']{" +
      "opacity:0!important;visibility:hidden!important;pointer-events:none!important;" +
    "}" +
    "body.hmr-qs-active [data-hmr-qs-root='1']{" +
      "z-index:2147483000!important;" +
    "}" +
    "body.hmr-qs-active [data-hmr-qs-solid='1']{" +
      "background-color:#ffffff!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;" +
    "}" +
    "html.dark body.hmr-qs-active [data-hmr-qs-solid='1']," +
    "body.dark.hmr-qs-active [data-hmr-qs-solid='1']{" +
      "background-color:#1e293b!important;" +
    "}";
  (document.head || document.documentElement).appendChild(style);

  var qsRoot = null;
  var qsObserved = false;
  var qsIsModal = false;
  var blurTimer = null;

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    var cs = window.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function cariElemenQs() {
    var inp = document.getElementById("input-quick-search-global");
    if (!inp) return null;
    if (!qsRoot || !qsRoot.isConnected || !qsRoot.contains(inp)) {
      var cur = inp.parentElement;
      var best = null;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        var pos = window.getComputedStyle(cur).position;
        if (pos === "fixed" || pos === "absolute" || /quick-search|qs-|modal/i.test(cur.id || "")) {
          best = cur;
        }
        cur = cur.parentElement;
      }
      qsRoot = best || inp.parentElement;
      if (qsRoot) {
        qsRoot.setAttribute("data-hmr-qs-root", "1");
        if (!isVisible(qsRoot)) qsIsModal = true;
      }
    }
    return { inp: inp, root: qsRoot };
  }

  function tandaiPermukaanSolid(inp, root) {
    if (!inp || !root) return;
    var p = inp.parentElement;
    for (var i = 0; i < 3 && p && p !== root && p !== document.body; i++) {
      var r = p.getBoundingClientRect();
      if (r.height > 0 && r.height < 130 && r.width > 180) {
        p.setAttribute("data-hmr-qs-solid", "1");
      }
      p = p.parentElement;
    }
    var boxes = root.querySelectorAll("[id*='hasil'],[id*='result'],[id*='list'],[id*='dropdown'],[id*='panel'],[class*='bg-white/']");
    for (var j = 0; j < boxes.length; j++) {
      var b = boxes[j];
      if (b === root) continue;
      var br = b.getBoundingClientRect();
      if (br.height > 0 && br.height < window.innerHeight * 0.88) {
        b.setAttribute("data-hmr-qs-solid", "1");
      }
    }
  }

  function tandaiTombolMengambang(inp, root) {
    var kandidat = [];
    var kids = document.body ? document.body.children : [];
    for (var i = 0; i < kids.length; i++) kandidat.push(kids[i]);
    var ekstra = document.querySelectorAll("#hmr-notif-center,[id*='sinyal'],[id*='online'],[id*='koneksi'],[id*='status'],[id*='hmr-']");
    for (var j = 0; j < ekstra.length; j++) kandidat.push(ekstra[j]);

    for (var k = 0; k < kandidat.length; k++) {
      var el = kandidat[k];
      if (!el || el === root || el.contains(inp) || (root && root.contains(el))) continue;
      if (el.tagName === "SCRIPT" || el.tagName === "STYLE" || el.tagName === "LINK") continue;
      var cs = window.getComputedStyle(el);
      var rect = el.getBoundingClientRect();
      var mengambangAtas = (cs.position === "fixed" || cs.position === "sticky") && rect.top < 150 && rect.height > 0 && rect.height < 140;
      var cocokId = /notif|sinyal|online|koneksi/i.test((el.id || "") + " " + (typeof el.className === "string" ? el.className : ""));
      if (mengambangAtas || (cocokId && rect.top < 150 && rect.height > 0 && rect.height < 140)) {
        el.setAttribute("data-hmr-qs-hide", "1");
      }
    }
  }

  function sinkronStatusQs() {
    var qs = cariElemenQs();
    if (!qs) {
      document.body.classList.remove("hmr-qs-active");
      return;
    }
    var tampil = isVisible(qs.root);
    if (!tampil) qsIsModal = true;

    var sedangFokus = document.activeElement === qs.inp;
    var aktif = qsIsModal ? tampil : (sedangFokus || (tampil && String(qs.inp.value || "").trim().length > 0));

    if (aktif) {
      tandaiPermukaanSolid(qs.inp, qs.root);
      tandaiTombolMengambang(qs.inp, qs.root);
      document.body.classList.add("hmr-qs-active");
    } else {
      document.body.classList.remove("hmr-qs-active");
    }

    if (!qsObserved && qs.root) {
      qsObserved = true;
      try {
        new MutationObserver(sinkronStatusQs).observe(qs.root, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
      } catch (e) {}
    }
  }

  document.addEventListener("focusin", function (ev) {
    if (ev.target && ev.target.id === "input-quick-search-global") {
      clearTimeout(blurTimer);
      sinkronStatusQs();
    }
  }, true);

  document.addEventListener("focusout", function (ev) {
    if (ev.target && ev.target.id === "input-quick-search-global") {
      clearTimeout(blurTimer);
      blurTimer = setTimeout(sinkronStatusQs, 180);
    }
  }, true);

  document.addEventListener("input", function (ev) {
    if (ev.target && ev.target.id === "input-quick-search-global") sinkronStatusQs();
  }, true);

  document.addEventListener("click", function () {
    setTimeout(sinkronStatusQs, 80);
  }, true);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(sinkronStatusQs, 300); });
  } else {
    setTimeout(sinkronStatusQs, 300);
  }
})();
