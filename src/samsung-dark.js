(function () {
  var KEY = 'sarimbit_samsung_dark';

  function deteksiDarkModeTersimpan() {
    try {
      var direct = localStorage.getItem(KEY);
      if (direct === '1') return true;
      if (direct === '0') return false;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        var v = localStorage.getItem(k);
        if (v && v.indexOf('"darkMode"') !== -1) {
          try {
            var parsed = JSON.parse(v);
            if (parsed && typeof parsed.darkMode === 'boolean') return parsed.darkMode;
          } catch (e) {}
        }
      }
    } catch (e) {}
    return false;
  }

  function updateThemeColorMeta(isDark) {
    try {
      var meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        meta.dataset.origThemeColor = '#f8fafc';
        document.head.appendChild(meta);
      } else if (!meta.dataset.origThemeColor) {
        meta.dataset.origThemeColor = meta.getAttribute('content') || '#f8fafc';
      }
      meta.setAttribute('content', isDark ? '#000000' : meta.dataset.origThemeColor);
    } catch (e) {}
  }

  function terapkanTemaSamsung(isDark, simpan) {
    var aktif = Boolean(isDark);
    document.documentElement.classList.toggle('theme-dark', aktif);
    if (document.body) {
      document.body.classList.toggle('theme-dark', aktif);
    }
    updateThemeColorMeta(aktif);
    if (simpan) {
      try { localStorage.setItem(KEY, aktif ? '1' : '0'); } catch (e) {}
    }
    if (window.Chart && window.Chart.defaults) {
      window.Chart.defaults.color = aktif ? '#a1a1aa' : '#64748b';
    }
  }

  // Terapkan seketika di <head> agar bebas kedipan putih saat pindah halaman
  var awalDark = deteksiDarkModeTersimpan();
  terapkanTemaSamsung(awalDark, false);

  function inisialisasiSinkronisasi() {
    var darkNow = deteksiDarkModeTersimpan();
    terapkanTemaSamsung(darkNow, false);

    // Sinkronkan sakelar di Pengaturan jika ada
    var cb = document.getElementById('set-dark-mode');
    if (cb) {
      cb.checked = darkNow;
      cb.addEventListener('change', function () {
        terapkanTemaSamsung(cb.checked, true);
      });
    }

    // Bungkus toggleDarkModeSeketika jika tersedia di halaman
    if (typeof window.toggleDarkModeSeketika === 'function' && !window.toggleDarkModeSeketika.__samsungWrapped) {
      var origToggle = window.toggleDarkModeSeketika;
      var wrapped = function (checked) {
        var res = origToggle.apply(this, arguments);
        terapkanTemaSamsung(checked, true);
        return res;
      };
      wrapped.__samsungWrapped = true;
      window.toggleDarkModeSeketika = wrapped;
    }

    // Pantau perubahan kelas theme-dark pada body (misal dari restore appSettings.darkMode saat window.onload)
    if (document.body && typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function () {
        var bodyDark = document.body.classList.contains('theme-dark');
        if (document.documentElement.classList.contains('theme-dark') !== bodyDark) {
          document.documentElement.classList.toggle('theme-dark', bodyDark);
          updateThemeColorMeta(bodyDark);
          try { localStorage.setItem(KEY, bodyDark ? '1' : '0'); } catch (e) {}
        }
      });
      obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inisialisasiSinkronisasi);
  } else {
    inisialisasiSinkronisasi();
  }
  window.addEventListener('storage', function (ev) {
    if (ev.key === KEY) terapkanTemaSamsung(ev.newValue === '1', false);
  });
})();
