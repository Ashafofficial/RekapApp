(function () {
  var buka = false;
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  };

  function siapkanDOM() {
    var sel = document.getElementById('filterSarimbit');
    if (!sel || document.getElementById('btn-custom-sarimbit-logistik')) return;
    var wrap = sel.parentElement;
    if (!wrap) return;

    wrap.id = 'wadah-custom-sarimbit-logistik';
    wrap.className = 'relative w-[125px] md:w-[155px] shrink-0';

    sel.classList.add('hidden');
    Array.from(wrap.children).forEach(function (ch) {
      if (ch !== sel) ch.classList.add('hidden');
    });

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-custom-sarimbit-logistik';
    btn.className = 'w-full h-11 ios-glass pl-3.5 pr-7 rounded-full text-[10.5px] md:text-[11px] font-bold text-slate-800 cursor-pointer outline-none transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 flex items-center justify-center relative z-10';
    btn.innerHTML =
      '<span id="label-sarimbit-logistik" class="truncate w-full text-center pointer-events-none">Sarimbit</span>' +
      '<i id="chevron-sarimbit-logistik" class="fa-solid fa-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[9px] text-slate-600 transition-transform duration-300 pointer-events-none"></i>';
    btn.onclick = function (e) {
      e.stopPropagation();
      toggleDrop();
    };

    var drop = document.createElement('div');
    drop.id = 'drop-sarimbit-logistik';
    drop.className = 'hidden opacity-0 scale-95 origin-top-right transition-all duration-200 absolute right-0 top-[calc(100%+10px)] w-60 bg-white/85 backdrop-blur-2xl rounded-[1.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-white/80 z-[9999] p-2 flex flex-col max-h-[45vh]';
    drop.innerHTML = '<div id="list-custom-sarimbit-logistik" class="overflow-y-auto ld-filter-scroll flex flex-col gap-1 pr-0.5"></div>';

    wrap.appendChild(btn);
    wrap.appendChild(drop);
  }

  function tutupDrop() {
    var drop = document.getElementById('drop-sarimbit-logistik');
    var chev = document.getElementById('chevron-sarimbit-logistik');
    if (!drop || !buka) return;
    buka = false;
    drop.classList.add('opacity-0', 'scale-95');
    if (chev) chev.style.transform = 'rotate(0deg)';
    setTimeout(function () { if (!buka) drop.classList.add('hidden'); }, 200);
  }

  function toggleDrop() {
    var drop = document.getElementById('drop-sarimbit-logistik');
    var chev = document.getElementById('chevron-sarimbit-logistik');
    if (!drop) return;
    if (buka) { tutupDrop(); return; }
    sinkronUI();
    buka = true;
    drop.classList.remove('hidden');
    if (chev) chev.style.transform = 'rotate(180deg)';
    setTimeout(function () { if (buka) drop.classList.remove('opacity-0', 'scale-95'); }, 10);
  }

  function pilihNilai(val) {
    var sel = document.getElementById('filterSarimbit');
    if (sel) {
      sel.value = val;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    sinkronUI();
    tutupDrop();
  }

  function sinkronUI() {
    var sel = document.getElementById('filterSarimbit');
    var list = document.getElementById('list-custom-sarimbit-logistik');
    var lbl = document.getElementById('label-sarimbit-logistik');
    var btn = document.getElementById('btn-custom-sarimbit-logistik');
    var chev = document.getElementById('chevron-sarimbit-logistik');
    if (!sel || !list) return;

    var aktifVal = sel.value || '';
    var seen = new Set();
    var opsi = [{ value: '', text: 'Semua Sarimbit' }];
    Array.from(sel.options).forEach(function (o) {
      var v = String(o.value || '').trim();
      if (!v || seen.has(v.toLowerCase())) return;
      seen.add(v.toLowerCase());
      opsi.push({ value: o.value, text: o.textContent.trim() || o.value });
    });

    list.innerHTML = opsi.map(function (o) {
      var isOn = o.value === aktifVal;
      var ikon = o.value === '' ? 'fa-layer-group' : 'fa-shirt';
      var cls = isOn
        ? 'bg-gradient-to-r from-emerald-700 to-emerald-900 text-white shadow-md shadow-emerald-900/20'
        : 'hover:bg-white/90 text-slate-700 hover:text-emerald-700';
      return '<button type="button" data-val="' + esc(o.value) + '" class="ld-opt-srm flex items-center justify-between w-full text-left px-3 py-2.5 rounded-2xl transition-all text-[11px] font-black cursor-pointer ' + cls + '">' +
        '<span class="flex items-center gap-2.5 truncate"><i class="fa-solid ' + ikon + ' text-[10px] ' + (isOn ? 'text-white' : 'text-emerald-700') + '"></i><span class="truncate">' + esc(o.text) + '</span></span>' +
        (isOn ? '<i class="fa-solid fa-check text-[10px] shrink-0 ml-1"></i>' : '') +
      '</button>';
    }).join('');

    list.querySelectorAll('.ld-opt-srm').forEach(function (el) {
      el.onclick = function (e) {
        e.stopPropagation();
        pilihNilai(el.getAttribute('data-val') || '');
      };
    });

    var isDefault = aktifVal === '';
    if (lbl) lbl.textContent = isDefault ? 'Sarimbit' : aktifVal;
    if (btn) {
      btn.className = isDefault
        ? 'w-full h-11 ios-glass pl-3.5 pr-7 rounded-full text-[10.5px] md:text-[11px] font-bold text-slate-800 cursor-pointer outline-none transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 flex items-center justify-center relative z-10'
        : 'w-full h-11 bg-gradient-to-r from-emerald-700 to-emerald-900 text-white border border-transparent shadow-[0_4px_12px_rgba(6,95,70,0.3)] pl-3.5 pr-7 rounded-full text-[10.5px] md:text-[11px] font-bold cursor-pointer outline-none transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 flex items-center justify-center relative z-10';
    }
    if (chev) {
      chev.className = 'fa-solid fa-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[9px] transition-transform duration-300 pointer-events-none ' + (isDefault ? 'text-slate-600' : 'text-white/90');
    }
  }

  function init() {
    siapkanDOM();
    sinkronUI();
    var sel = document.getElementById('filterSarimbit');
    if (sel && !sel.dataset.ldGlassReady) {
      sel.dataset.ldGlassReady = '1';
      sel.addEventListener('change', sinkronUI);
      new MutationObserver(sinkronUI).observe(sel, { childList: true });
    }
    if (typeof window.renderCards === 'function' && !window.renderCards.__ldFilterSync) {
      var orig = window.renderCards;
      window.renderCards = function () {
        var r = orig.apply(this, arguments);
        sinkronUI();
        return r;
      };
      window.renderCards.__ldFilterSync = true;
    }
    if (!window.__ldFilterClickBound) {
      window.__ldFilterClickBound = true;
      document.addEventListener('click', function (e) {
        var w = document.getElementById('wadah-custom-sarimbit-logistik');
        if (w && !w.contains(e.target)) tutupDrop();
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', init);
})();
