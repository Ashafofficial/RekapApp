(function () {
  if (window.__hmrWinDockLoaded) return;
  if (window.self !== window.top) return;

  var ua = (navigator.userAgent || '').toLowerCase();
  if (/android|iphone|ipad|ipod|mobile/.test(ua)) return;
  if (typeof window.isApkAndroid === 'function' && window.isApkAndroid()) return;
  window.__hmrWinDockLoaded = true;

  var SETTINGS_KEY = 'sarimbitSettings';
  var DARK_KEY = 'sarimbit_samsung_dark';
  var NATIVE_NOTIF_KEY = 'hmr_win_native_notif';
  var SIDEBAR_KEY = 'hmr_win_sidebar_compact';
  var ZOOM_KEY = 'hmr_win_zoom';
  var PIN_KEY = 'hmr_win_dock_pinned';
  var RECENT_COLLAPSE_KEY = 'hmr_win_recent_collapsed';

  var dockEl = null;
  var notifSlotEl = null;
  var notifEmptyEl = null;
  var ctrlZoneEl = null;
  var sidebarBtnEl = null;
  var recentEl = null;
  var notaCardEl = null;
  var activeZone = '';
  var pinnedCtrl = false;
  var emptyPinned = false;
  var openTimer = null;
  var closeTimer = null;
  var resizeTimer = null;
  var notifObs = null;
  var badgeObs = null;
  var lastBadgeCount = null;
  var toastBatchTimer = null;
  var pendingToastDelta = 0;
  var lastZoomApplied = null;
  var lastCheapSig = '';
  var lastRecentSig = '';
  var lastRecentRenderAt = 0;
  var tsCache = Object.create(null);
  var tsCacheSize = 0;

  function isDesktopNow() { return window.innerWidth >= 768; }
  function hasSidebar() { return Boolean(document.getElementById('main-sidebar')); }
  function isStokPage() { return /stok-sacha/i.test(location.pathname || '') || Boolean(document.getElementById('loader')); }

  function readBool(key, defVal) {
    try {
      var v = localStorage.getItem(key);
      if (v === '1' || v === 'true') return true;
      if (v === '0' || v === 'false') return false;
    } catch (e) {}
    return defVal;
  }

  function readZoom() {
    try {
      var n = parseInt(localStorage.getItem(ZOOM_KEY) || '100', 10);
      if (isFinite(n) && n >= 80 && n <= 120) return Math.round(n / 5) * 5;
    } catch (e) {}
    return 100;
  }

  function readSettings() {
    var base = {};
    try {
      if (typeof appSettings !== 'undefined' && appSettings && typeof appSettings === 'object') {
        base = Object.assign({}, appSettings);
      }
    } catch (e) {}
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') base = Object.assign(base, parsed);
      }
    } catch (e) {}
    return base;
  }

  function writeSetting(key, val) {
    var s = readSettings();
    s[key] = val;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (e) {}
    try {
      if (typeof appSettings !== 'undefined' && appSettings && typeof appSettings === 'object') {
        appSettings[key] = val;
      }
    } catch (e) {}
  }

  function notifyMsg(msg) {
    try { if (typeof showToast === 'function') showToast(msg); } catch (e) {}
  }

  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatRpSingkat(n) {
    return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  }

  function parseTsCached(raw) {
    if (!raw) return 0;
    var k = String(raw);
    if (k in tsCache) return tsCache[k];
    var t = Date.parse(k);
    var res = (isFinite(t) && t > 0) ? t : 0;
    if (tsCacheSize > 5000) {
      tsCache = Object.create(null);
      tsCacheSize = 0;
    }
    tsCache[k] = res;
    tsCacheSize++;
    return res;
  }

  function formatWaktuRelatif(tsMs) {
    if (!tsMs || !isFinite(tsMs)) return '-';
    var diff = Date.now() - tsMs;
    if (diff >= 0 && diff < 60000) return 'Baru saja';
    if (diff >= 0 && diff < 3600000) return Math.floor(diff / 60000) + ' mnt lalu';
    var d = new Date(tsMs);
    if (d.toDateString() === new Date().toDateString()) {
      return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
    var bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return d.getDate() + ' ' + bln[d.getMonth()];
  }

  function injectStyles() {
    if (document.getElementById('hmr-win-dock-style')) return;
    var css = [
      'html.hmr-win-dock-on { --hmr-dock-h: 44px; --hmr-dock-w: 256px; --hmr-zoom-f: 1; }',
      'html.hmr-win-dock-on.hmr-has-sidebar main { padding-top: calc(74px / var(--hmr-zoom-f, 1)) !important; }',
      'html.hmr-win-dock-on:not(.hmr-has-sidebar) header.sticky, html.hmr-win-dock-on:not(.hmr-has-sidebar) nav.sticky { padding-right: calc((var(--hmr-dock-w, 256px) + 16px) / var(--hmr-zoom-f, 1)) !important; }',
      'html.hmr-win-dock-on.hmr-page-pembukuan body { padding-top: calc(58px / var(--hmr-zoom-f, 1)) !important; }',
      'html.hmr-win-dock-on.hmr-page-stok #loader { top: calc(58px / var(--hmr-zoom-f, 1)) !important; }',
      '@keyframes hmrDockIn { from { opacity: 0; transform: translateY(-4px) scale(0.985); } to { opacity: 1; transform: translateY(0) scale(1); } }',
      '#hmr-win-dock { display: none; }',
      'html.hmr-win-dock-on #hmr-win-dock { display: flex; align-items: stretch; position: fixed; top: 0; right: 0; height: 44px; width: max-content; z-index: 98; background: transparent; border-left: 1px solid rgba(255,255,255,0.68); border-bottom: 1px solid rgba(255,255,255,0.68); border-radius: 0 0 0 22px; box-shadow: inset 0 1px 1.5px rgba(255,255,255,0.75), -5px 8px 20px rgba(15,23,42,0.14); font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Plus Jakarta Sans", system-ui, sans-serif; color: #fff; user-select: none; }',
      'html.hmr-win-dock-on #hmr-win-dock.hmr-dock-ctrl-open, html.hmr-win-dock-on #hmr-win-dock.hmr-dock-notif-open, html.hmr-win-dock-on #hmr-win-dock.hmr-dock-empty-open { z-index: 165; }',
      '#hmr-dock-notif-slot { position: relative; display: flex; align-items: center; padding: 0 7px 0 10px; border-right: 1px solid rgba(255,255,255,0.32); border-radius: 0 0 0 22px; background: linear-gradient(135deg, rgba(138,144,158,0.93) 0%, rgba(112,118,132,0.95) 100%); }',
      '#hmr-dock-notif-fallback { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 34px; border-radius: 999px; border: none; background: transparent; color: #fff; cursor: pointer; font-size: 15px; }',
      '#hmr-dock-notif-fallback:hover { background: rgba(255,255,255,0.22); }',
      '#hmr-win-dock #hmr-notif-center { position: static !important; inset: auto !important; transform: none !important; margin: 0 !important; padding: 0 !important; width: auto !important; height: 100% !important; display: flex !important; align-items: center !important; justify-content: center !important; opacity: 1 !important; visibility: visible !important; pointer-events: auto !important; z-index: auto !important; }',
      '#hmr-win-dock #hmr-notif-trigger { position: relative !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; min-width: 42px !important; height: 34px !important; padding: 0 10px !important; margin: 0 !important; border-radius: 999px !important; border: none !important; background: transparent !important; box-shadow: none !important; color: #fff !important; font-size: 15px !important; transform: none !important; opacity: 1 !important; visibility: visible !important; cursor: pointer !important; transition: background-color 0.12s ease !important; }',
      '#hmr-win-dock #hmr-notif-trigger:hover, #hmr-win-dock.hmr-dock-notif-open #hmr-notif-trigger, #hmr-win-dock.hmr-dock-empty-open #hmr-notif-trigger { background: rgba(255,255,255,0.26) !important; color: #fff !important; }',
      '#hmr-win-dock #hmr-notif-center:not(.has-alert) #hmr-notif-badge { display: none !important; }',
      '#hmr-win-dock #hmr-notif-center.has-alert #hmr-notif-badge { display: inline-flex !important; align-items: center !important; justify-content: center !important; position: absolute !important; top: 1px !important; right: 2px !important; min-width: 17px !important; height: 17px !important; padding: 0 4.5px !important; border-radius: 999px !important; background: #ef4444 !important; color: #fff !important; font-size: 9.5px !important; font-weight: 800 !important; line-height: 1 !important; border: 1.5px solid rgba(255,255,255,0.92) !important; }',
      '#hmr-win-dock .hmr-nc-pulse { display: none !important; }',
      '#hmr-win-dock #hmr-notif-panel { position: fixed !important; top: 44px !important; right: 0 !important; left: auto !important; bottom: auto !important; width: 348px !important; max-width: calc(100vw - 24px) !important; max-height: 72vh !important; margin: 0 !important; border-top: none !important; border-right: none !important; border-radius: 0 0 0 20px !important; transform-origin: top right !important; }',
      '#hmr-win-dock.hmr-dock-ctrl-open #hmr-notif-panel { display: none !important; }',
      '#hmr-dock-notif-empty { display: none; position: absolute; top: 100%; right: 0; width: 290px; padding: 10px 6px 12px 12px; }',
      '#hmr-win-dock.hmr-dock-empty-open #hmr-dock-notif-empty { display: block; }',
      '.hmr-lg-empty-card { padding: 16px 18px; border-radius: 26px; background: linear-gradient(145deg, rgba(134,140,154,0.92) 0%, rgba(102,108,122,0.94) 100%); border: 1px solid rgba(255,255,255,0.68); box-shadow: inset 0 1px 0 rgba(255,255,255,0.72), 0 10px 24px rgba(15,23,42,0.16); color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,0.16); }',
      '#hmr-dock-ctrl-zone { display: flex; align-items: center; gap: 4px; padding: 0 10px 0 7px; background: linear-gradient(135deg, rgba(122,128,142,0.94) 0%, rgba(102,108,122,0.96) 100%); }',
      '.hmr-dock-icon-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 999px; border: 1px solid transparent; background: transparent; color: #fff; font-size: 13.5px; cursor: pointer; transition: background-color 0.12s ease, border-color 0.12s ease; }',
      '.hmr-dock-icon-btn:hover, #hmr-win-dock.hmr-dock-ctrl-open #hmr-dock-gear-btn { background: rgba(255,255,255,0.24); border-color: rgba(255,255,255,0.52); color: #fff; }',
      '.hmr-dock-dot { display: none; }',
      '.hmr-dock-icon-btn.is-on { background: rgba(255,255,255,0.94); border-color: #fff; }',
      '.hmr-dock-icon-btn.is-on[data-dot="indigo"] { color: #4f46e5; }',
      '.hmr-dock-icon-btn.is-on[data-dot="blue"] { color: #2563eb; }',
      '.hmr-dock-icon-btn.is-on[data-dot="emerald"] { color: #059669; }',
      '#hmr-dock-ctrl-panel { display: none; position: absolute; top: 100%; right: 0; width: 396px; max-width: calc(100vw - 16px); padding: 12px 12px 14px; background: transparent; border: none; transform-origin: top right; }',
      '#hmr-dock-ctrl-panel * { box-sizing: border-box; }',
      '#hmr-win-dock.hmr-dock-ctrl-open #hmr-dock-ctrl-panel { display: block; }',
      '.hmr-lg-glass { background: linear-gradient(145deg, rgba(138,144,158,0.92) 0%, rgba(106,112,126,0.94) 100%); border: 1px solid rgba(255,255,255,0.68); box-shadow: inset 0 1px 0 rgba(255,255,255,0.75), 0 8px 18px rgba(15,23,42,0.14); color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,0.16); transition: transform 0.1s ease, background-color 0.12s ease, border-color 0.12s ease; }',
      '.hmr-lg-glass:hover { background: linear-gradient(145deg, rgba(148,154,168,0.95) 0%, rgba(116,122,136,0.96) 100%); }',
      '.hmr-lg-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 10px; }',
      '.hmr-lg-pill { display: flex; align-items: center; gap: 10px; width: 100%; min-width: 0; height: 58px; padding: 0 12px 0 9px; border-radius: 999px; cursor: pointer; text-align: left; }',
      '.hmr-lg-pill:active, .hmr-lg-pin:active { transform: scale(0.96); }',
      '.hmr-lg-ico { position: relative; width: 40px; height: 40px; border-radius: 999px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; font-size: 16px; background: rgba(255,255,255,0.24); border: 1px solid rgba(255,255,255,0.46); color: #fff; transition: background-color 0.12s ease, color 0.12s ease; }',
      '.hmr-lg-txt { display: flex; flex-direction: column; min-width: 0; line-height: 1.22; }',
      '.hmr-lg-title { font-size: 12.5px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.01em; }',
      '.hmr-lg-sub { font-size: 11px; font-weight: 600; color: rgba(255,255,255,0.92); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#hmr-sw-dark .hmr-lg-sub::after { content: "Mati"; } #hmr-sw-dark.is-on .hmr-lg-sub::after { content: "Nyala"; }',
      '#hmr-sw-date .hmr-lg-sub::after { content: "Sembunyi"; } #hmr-sw-date.is-on .hmr-lg-sub::after { content: "Tampil"; }',
      '#hmr-sw-free .hmr-lg-sub::after { content: "Kunci"; } #hmr-sw-free.is-on .hmr-lg-sub::after { content: "Aktif"; }',
      '#hmr-sw-native .hmr-lg-sub::after { content: "Mati"; } #hmr-sw-native.is-on .hmr-lg-sub::after { content: "Nyala"; }',
      '#hmr-sw-sidebar .hmr-lg-sub::after { content: "Lebar"; } #hmr-sw-sidebar.is-on .hmr-lg-sub::after { content: "Ciut"; }',
      '.hmr-lg-pill.is-on .hmr-lg-ico { background: #fff; border-color: #fff; text-shadow: none; }',
      '.hmr-lg-pill.is-on[data-acc="indigo"] { border-color: rgba(129,140,248,0.95); } .hmr-lg-pill.is-on[data-acc="indigo"] .hmr-lg-ico { color: #4f46e5; }',
      '.hmr-lg-pill.is-on[data-acc="blue"] { border-color: rgba(96,165,250,0.95); } .hmr-lg-pill.is-on[data-acc="blue"] .hmr-lg-ico { color: #2563eb; }',
      '.hmr-lg-pill.is-on[data-acc="emerald"] { border-color: rgba(52,211,153,0.95); } .hmr-lg-pill.is-on[data-acc="emerald"] .hmr-lg-ico { color: #059669; }',
      '.hmr-lg-pill.is-on[data-acc="violet"] { border-color: rgba(167,139,250,0.95); } .hmr-lg-pill.is-on[data-acc="violet"] .hmr-lg-ico { color: #6d28d9; }',
      '.hmr-sync-dot { position: absolute; top: 0; right: 0; width: 10px; height: 10px; border-radius: 999px; background: #34d399; border: 1.5px solid rgba(255,255,255,0.94); }',
      '.hmr-sync-dot.is-pending { background: #fbbf24; } .hmr-sync-dot.is-offline { background: #f87171; }',
      '.hmr-lg-slider-card { border-radius: 26px; padding: 11px 15px 13px; margin-bottom: 12px; display: flex; flex-direction: column; gap: 8px; }',
      '.hmr-lg-slider-head { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; font-weight: 800; color: #fff; }',
      '#hmr-zoom-val { font-size: 11.5px; font-weight: 800; color: #fff; cursor: pointer; padding: 1px 7px; border-radius: 999px; background: rgba(255,255,255,0.22); border: 1px solid rgba(255,255,255,0.34); }',
      '.hmr-lg-slider-row { display: flex; align-items: center; gap: 9px; }',
      '.hmr-zoom-btn { width: 24px; height: 24px; flex-shrink: 0; border-radius: 999px; border: none; background: transparent; color: #fff; font-size: 11.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }',
      '.hmr-zoom-btn:hover { background: rgba(255,255,255,0.22); }',
      '.hmr-lg-range { -webkit-appearance: none; appearance: none; flex: 1; height: 22px; border-radius: 999px; background: linear-gradient(to right, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.95) var(--zoom-pct, 50%), rgba(255,255,255,0.24) var(--zoom-pct, 50%), rgba(255,255,255,0.24) 100%); border: 1px solid rgba(255,255,255,0.48); outline: none; cursor: pointer; }',
      '.hmr-lg-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 20px; height: 20px; border-radius: 999px; background: #fff; box-shadow: 0 2px 5px rgba(0,0,0,0.22); cursor: grab; }',
      '.hmr-lg-range::-moz-range-thumb { width: 20px; height: 20px; border-radius: 999px; border: none; background: #fff; box-shadow: 0 2px 5px rgba(0,0,0,0.22); cursor: grab; }',
      '.hmr-lg-footer { display: flex; justify-content: center; }',
      '.hmr-lg-pin { height: 34px; padding: 0 18px; border-radius: 999px; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }',
      '.hmr-lg-pin.is-pinned { background: linear-gradient(145deg, rgba(59,130,246,0.92) 0%, rgba(37,99,235,0.95) 100%); border-color: rgba(147,197,253,0.95); color: #fff; }',
      '.hmr-lg-empty-btn { width: 100%; height: 36px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.82); background: rgba(255,255,255,0.94); color: #0f172a; font-size: 12px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; text-shadow: none; }',
      '#hmr-sidebar-collapse-btn { display: none; }',
      'html.hmr-win-dock-on #hmr-sidebar-collapse-btn { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 999px; border: 1px solid rgba(148,163,184,0.35); background: rgba(255,255,255,0.9); color: #475569; font-size: 11px; cursor: pointer; flex-shrink: 0; }',
      'html.hmr-win-dock-on.hmr-sidebar-compact #main-sidebar { width: 78px !important; min-width: 78px !important; }',
      "html.hmr-win-dock-on.hmr-sidebar-compact main { margin-left: 78px !important; width: calc(100% - 78px) !important; max-width: none !important; padding-left: 14px !important; padding-right: 16px !important; }",
      "html.hmr-win-dock-on.hmr-sidebar-compact main > .page.active > div, html.hmr-win-dock-on.hmr-sidebar-compact main > div { margin-left: 0 !important; margin-right: 0 !important; }",
      "html.hmr-win-dock-on.hmr-sidebar-compact main .p-6, html.hmr-win-dock-on.hmr-sidebar-compact main .p-8, html.hmr-win-dock-on.hmr-sidebar-compact main .md\\:p-8, html.hmr-win-dock-on.hmr-sidebar-compact main .px-6, html.hmr-win-dock-on.hmr-sidebar-compact main .px-8 { padding-left: 12px !important; padding-right: 12px !important; }",      "html.hmr-win-dock-on.hmr-sidebar-compact main > .page.active { width: 100% !important; max-width: none !important; }",
      "html.hmr-win-dock-on.hmr-sidebar-compact main .max-w-7xl, html.hmr-win-dock-on.hmr-sidebar-compact main .max-w-6xl, html.hmr-win-dock-on.hmr-sidebar-compact main .max-w-5xl, html.hmr-win-dock-on.hmr-sidebar-compact main [class*=\"max-w-\"], html.hmr-win-dock-on.hmr-sidebar-compact main .grid, html.hmr-win-dock-on.hmr-sidebar-compact main table { max-width: none !important; }",
      'html.hmr-win-dock-on.hmr-sidebar-compact main { margin-left: 78px !important; width: calc(100% - 78px) !important; max-width: none !important; }',
      'html.hmr-win-dock-on.hmr-sidebar-compact main > .page.active, html.hmr-win-dock-on.hmr-sidebar-compact main .max-w-7xl, html.hmr-win-dock-on.hmr-sidebar-compact main .max-w-6xl, html.hmr-win-dock-on.hmr-sidebar-compact main .max-w-5xl { max-width: none !important; width: 100% !important; }',
      'html.hmr-win-dock-on.hmr-sidebar-compact #main-sidebar > div:first-child { padding: 34px 8px 14px 8px !important; flex-direction: column !important; gap: 8px !important; align-items: center !important; }',
      'html.hmr-win-dock-on.hmr-sidebar-compact #logo-utama { max-width: 44px !important; margin: 0 !important; }',
      'html.hmr-win-dock-on.hmr-sidebar-compact #main-sidebar nav > div.uppercase, html.hmr-win-dock-on.hmr-sidebar-compact #main-sidebar nav .nav-btn > span, html.hmr-win-dock-on.hmr-sidebar-compact #main-sidebar #hmr-cloud-widget-wrap { display: none !important; }',
      'html.hmr-win-dock-on.hmr-sidebar-compact #main-sidebar nav { display: flex !important; flex-direction: column !important; align-items: center !important; padding-left: 0 !important; padding-right: 0 !important; gap: 4px !important; }',
      'html.hmr-win-dock-on.hmr-sidebar-compact #main-sidebar nav .nav-btn { display: inline-flex !important; width: 48px !important; min-width: 48px !important; max-width: 48px !important; height: 44px !important; margin: 0 auto !important; padding: 0 !important; justify-content: center !important; align-items: center !important; gap: 0 !important; border-radius: 14px !important; }',
      'html.hmr-win-dock-on.hmr-sidebar-compact #main-sidebar nav .nav-btn .icon-box { flex-shrink: 0 !important; margin: 0 !important; }',
      'html.hmr-win-dock-on.hmr-sidebar-compact #connection-banner { left: 10px !important; top: 5px !important; padding: 3px 7px !important; font-size: 7.5px !important; }',
      '#hmr-win-right-stack.is-stacked { position: sticky; top: calc(64px / var(--hmr-zoom-f, 1)); display: flex; flex-direction: column; gap: 12px; max-height: calc((100vh - 78px) / var(--hmr-zoom-f, 1)); overflow-y: auto; padding-bottom: 8px; scrollbar-width: thin; }',
      '#hmr-win-right-stack.is-stacked > .hmr-nota-unstick { position: static !important; top: auto !important; max-height: none !important; overflow: visible !important; }',
      '#hmr-win-recent-orders { display: none; }',
      'html.hmr-win-dock-on #hmr-win-recent-orders { display: block; background: rgba(255,255,255,0.96); border: 1px solid rgba(226,232,240,0.95); border-radius: 1.5rem; box-shadow: 0 8px 20px rgba(15,23,42,0.06); overflow: hidden; contain: layout style; }',
      '.hmr-ro-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 15px; cursor: pointer; border-bottom: 1px solid rgba(226,232,240,0.8); }',
      '#hmr-win-recent-orders.is-collapsed .hmr-ro-head { border-bottom: none; } #hmr-win-recent-orders.is-collapsed .hmr-ro-body { display: none; }',
      '.hmr-ro-title { display: inline-flex; align-items: center; gap: 7px; font-size: 10px; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; color: #475569; }',
      '.hmr-ro-right { display: inline-flex; align-items: center; gap: 6px; }',
      '.hmr-ro-all { border: none; background: #eff6ff; color: #2563eb; font-size: 9.5px; font-weight: 800; padding: 3px 8px; border-radius: 999px; cursor: pointer; }',
      '.hmr-ro-chev { color: #94a3b8; font-size: 10px; } #hmr-win-recent-orders.is-collapsed .hmr-ro-chev { transform: rotate(-90deg); }',
      '.hmr-ro-list { padding: 8px 10px 10px; display: flex; flex-direction: column; gap: 7px; }',
      '.hmr-ro-item { padding: 8px 10px; border-radius: 14px; border: 1px solid #e2e8f0; background: #f8fafc; display: flex; flex-direction: column; gap: 5px; }',
      '.hmr-ro-top, .hmr-ro-bot { display: flex; align-items: center; justify-content: space-between; gap: 6px; }',
      '.hmr-ro-name { font-size: 11px; font-weight: 800; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 170px; text-transform: uppercase; }',
      '.hmr-ro-time { font-size: 9px; font-weight: 700; color: #94a3b8; flex-shrink: 0; }',
      '.hmr-ro-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; font-size: 9.5px; font-weight: 700; color: #475569; }',
      '.hmr-ro-chip { padding: 1px 6px; border-radius: 999px; font-size: 8.5px; font-weight: 800; text-transform: uppercase; }',
      '.hmr-ro-chip.is-store { background: #e0e7ff; color: #4338ca; } .hmr-ro-chip.is-lunas { background: #d1fae5; color: #047857; } .hmr-ro-chip.is-dp { background: #fef3c7; color: #b45309; } .hmr-ro-chip.is-belum { background: #ffe4e6; color: #be123c; }',
      '.hmr-ro-total { font-size: 10.5px; font-weight: 900; color: #0f172a; font-variant-numeric: tabular-nums; }',
      '.hmr-ro-acts { display: inline-flex; gap: 4px; }',
      '.hmr-ro-act { width: 24px; height: 24px; border-radius: 8px; border: 1px solid #e2e8f0; background: #fff; color: #475569; font-size: 10px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }',
      '.hmr-ro-act[data-act="edit"]:hover { background: #ffedd5; color: #c2410c; } .hmr-ro-act[data-act="pdf"]:hover { background: #d1fae5; color: #047857; } .hmr-ro-act[data-act="detail"]:hover { background: #e0e7ff; color: #4338ca; }',
      '.hmr-ro-empty { text-align: center; padding: 14px 8px; font-size: 10.5px; font-weight: 700; color: #94a3b8; }',
      'html.theme-dark #hmr-win-dock { background: linear-gradient(135deg, rgba(44,48,58,0.72) 0%, rgba(28,31,38,0.78) 100%) !important; border-color: rgba(255,255,255,0.28) !important; }',
      'html.theme-dark .hmr-lg-glass, html.theme-dark .hmr-lg-empty-card { background: linear-gradient(145deg, rgba(58,62,74,0.68) 0%, rgba(36,40,48,0.76) 100%) !important; border-color: rgba(255,255,255,0.3) !important; }',
      'html.theme-dark #hmr-win-recent-orders { background: rgba(24,24,27,0.96) !important; border-color: rgba(63,63,70,0.85) !important; color: #e4e4e7 !important; }',
      'html.theme-dark .hmr-ro-name, html.theme-dark .hmr-ro-total { color: #f4f4f5 !important; }',
      'html.theme-dark .hmr-ro-title, html.theme-dark .hmr-ro-meta { color: #d4d4d8 !important; }',
      'html.theme-dark .hmr-ro-head { border-bottom-color: rgba(63,63,70,0.7) !important; }',
      'html.theme-dark .hmr-ro-item, html.theme-dark .hmr-ro-act { background: #27272a !important; border-color: #3f3f46 !important; color: #e4e4e7 !important; }',
      'html.theme-dark #hmr-sidebar-collapse-btn { background: rgba(39,39,42,0.92) !important; border-color: #3f3f46 !important; color: #e4e4e7 !important; }'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'hmr-win-dock-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  var _metricsRaf = 0;
  function applyMetrics() {
    if (!dockEl || !isDesktopNow()) return;
    if (_metricsRaf) return;
    _metricsRaf = requestAnimationFrame(function () {
      _metricsRaf = 0;
      if (!dockEl || !isDesktopNow()) return;
      var r = dockEl.getBoundingClientRect();
      if (r && r.width > 40) {
        document.documentElement.style.setProperty('--hmr-dock-w', Math.ceil(r.width) + 'px');
      }
    });
  }

  function getPendingCount() {
    try {
      var raw = localStorage.getItem('hmr_pending_field_patches_v1');
      if (!raw) return 0;
      var obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? Object.keys(obj).length : 0;
    } catch (e) { return 0; }
  }

  function updateZoomVisual(safe) {
    var zv = document.getElementById('hmr-zoom-val');
    if (zv) zv.textContent = safe + '%';
    var zr = document.getElementById('hmr-zoom-range');
    if (zr) {
      zr.value = String(safe);
      zr.style.setProperty('--zoom-pct', Math.max(0, Math.min(100, ((safe - 80) / 40) * 100)) + '%');
    }
  }

  function applyZoom(pct, force) {
    var safe = Math.max(80, Math.min(120, Math.round(pct / 5) * 5));
    document.documentElement.style.setProperty('--hmr-zoom-f', String(safe / 100));
    try { localStorage.setItem(ZOOM_KEY, String(safe)); } catch (e) {}
    updateZoomVisual(safe);
    if (!force && lastZoomApplied === safe) return;
    lastZoomApplied = safe;
    var inIframe = false;
    try { inIframe = window.self !== window.top; } catch (e) { inIframe = true; }
    var mainEl = hasSidebar() ? document.querySelector('main') : null;
    if (inIframe || (mainEl && mainEl.classList.contains('hmr-hosting-iframe'))) {
      if (mainEl) mainEl.style.zoom = '';
      if (document.body) document.body.style.zoom = '';
      if (dockEl) dockEl.style.zoom = '';
      return;
    }
    if (mainEl) {
      var targetZ = safe === 100 ? '' : String(safe / 100);
      if (mainEl.style.zoom !== targetZ) mainEl.style.zoom = targetZ;
      if (document.body && document.body.style.zoom) document.body.style.zoom = '';
      if (dockEl && dockEl.style.zoom) dockEl.style.zoom = '';
    } else if (document.body) {
      var bodyZ = safe === 100 ? '' : String(safe / 100);
      var dockZ = safe === 100 ? '' : String(100 / safe);
      if (document.body.style.zoom !== bodyZ) document.body.style.zoom = bodyZ;
      if (dockEl && dockEl.style.zoom !== dockZ) dockEl.style.zoom = dockZ;
    }
  }

  function applySidebarCompact(on) {
    try { localStorage.setItem(SIDEBAR_KEY, on ? '1' : '0'); } catch (e) {}
    var active = Boolean(on && isDesktopNow() && hasSidebar());
    document.documentElement.classList.toggle('hmr-sidebar-compact', active);
    if (sidebarBtnEl) {
      sidebarBtnEl.innerHTML = active
        ? '<i class="fa-solid fa-angles-right"></i>'
        : '<i class="fa-solid fa-angles-left"></i>';
      sidebarBtnEl.title = active ? 'Lebarkan Sidebar' : 'Ciutkan Sidebar';
    }
    syncDockUI();
  }

  function setDarkMode(on) {
    var aktif = Boolean(on);
    writeSetting('darkMode', aktif);
    try { localStorage.setItem(DARK_KEY, aktif ? '1' : '0'); } catch (e) {}
    document.documentElement.classList.toggle('theme-dark', aktif);
    if (document.body) document.body.classList.toggle('theme-dark', aktif);
    if (window.Chart && window.Chart.defaults) {
      window.Chart.defaults.color = aktif ? '#a1a1aa' : '#64748b';
    }
    try { var cb = document.getElementById('set-dark-mode'); if (cb) cb.checked = aktif; } catch (e) {}
    syncDockUI();
  }

  function setShowSlipDate(on) {
    var aktif = Boolean(on);
    writeSetting('showSlipDate', aktif);
    try {
      var cb = document.getElementById('set-show-slip-date');
      if (cb) cb.checked = aktif;
      var wr = document.getElementById('slip-date-filter-wrapper');
      if (wr) wr.classList.toggle('hidden', !aktif);
    } catch (e) {}
    syncDockUI();
    notifyMsg(aktif ? 'Filter tanggal rincian diaktifkan.' : 'Filter tanggal rincian disembunyikan.');
  }

  function setUnduhBebas(on) {
    var aktif = Boolean(on);
    writeSetting('unduhBebas', aktif);
    try { var cb = document.getElementById('set-unduh-bebas'); if (cb) cb.checked = aktif; } catch (e) {}
    syncDockUI();
    notifyMsg(aktif ? 'Mode Bebas Unduh diaktifkan.' : 'Mode Bebas Unduh dimatikan (wajib pilih sarimbit).');
  }

  function setNativeNotif(on) {
    try { localStorage.setItem(NATIVE_NOTIF_KEY, on ? '1' : '0'); } catch (e) {}
    syncDockUI();
    notifyMsg(on ? 'Notifikasi Windows diaktifkan.' : 'Notifikasi Windows dimatikan.');
  }

  function triggerQuickSync() {
    if (!pinnedCtrl) setActiveZone('');
    if (typeof window.jalankanTarikDataBerprogres === 'function') {
      window.jalankanTarikDataBerprogres({ mode: 'delta', sumber: 'notif-header' });
    } else if (window.DatabaseAPI && typeof window.DatabaseAPI.getAllData === 'function') {
      window.DatabaseAPI.getAllData(function (res) {
        if (typeof window.segarkanTampilanSemuaHalaman === 'function') window.segarkanTampilanSemuaHalaman(res);
      });
      notifyMsg('Menarik pembaruan data...');
    } else {
      location.reload();
    }
  }

  /* HMR_WIN_NOTIF_DIAG_V1 */
  async function kirimNotifNative(judul, isi, paksaTes) {
    window.__hmrLastNotifErr = '';
    if (!isDesktopNow()) { window.__hmrLastNotifErr = 'layar<768px'; return false; }
    if (!paksaTes && !readBool(NATIVE_NOTIF_KEY, true)) { window.__hmrLastNotifErr = 'notif-dimatikan'; return false; }
    if (!paksaTes && !document.hidden && document.hasFocus()) return false;
    var errs = [];
    var tauriObj = window.__TAURI__ || (function () { try { return window.top && window.top.__TAURI__; } catch (e) { return null; } })();
    try {
      if (tauriObj && tauriObj.notification) {
        var nApi = tauriObj.notification;
        var ok = typeof nApi.isPermissionGranted === 'function' ? await nApi.isPermissionGranted() : true;
        if (!ok && typeof nApi.requestPermission === 'function') ok = (await nApi.requestPermission()) === 'granted';
        if (ok && typeof nApi.sendNotification === 'function') {
          nApi.sendNotification({ title: String(judul), body: String(isi) });
          return true;
        }
        errs.push('tauri-notif:' + (ok ? 'no-send-fn' : 'denied'));
      }
    } catch (e) {
      errs.push('tauri-notif:' + (e && e.message ? e.message : String(e)));
    }
    try {
      if (tauriObj && tauriObj.core && typeof tauriObj.core.invoke === 'function') {
        try {
          var granted = await tauriObj.core.invoke('plugin:notification|is_permission_granted');
          if (granted === false) {
            await tauriObj.core.invoke('plugin:notification|request_permission');
          }
        } catch (ePerm) {}
        await tauriObj.core.invoke('plugin:notification|notify', {
          options: { title: String(judul), body: String(isi) }
        });
        return true;
      }
    } catch (e2) {
      errs.push('invoke:' + (e2 && e2.message ? e2.message : String(e2)));
    }
    try {
      if (typeof Notification !== 'undefined') {
        if (Notification.permission === 'granted') { new Notification(String(judul), { body: String(isi) }); return true; }
        if (Notification.permission === 'default') {
          var perm = await Notification.requestPermission();
          if (perm === 'granted') { new Notification(String(judul), { body: String(isi) }); return true; }
          errs.push('web:' + perm);
        } else {
          errs.push('web:' + Notification.permission);
        }
      } else {
        errs.push('web:unavailable');
      }
    } catch (e3) {
      errs.push('web:' + (e3 && e3.message ? e3.message : String(e3)));
    }
    window.__hmrLastNotifErr = errs.join(' | ') || (tauriObj ? 'tauri-tanpa-plugin' : 'no-tauri');
    return false;
  }

    window.kirimNotifWindowsHmr = kirimNotifNative;

  function syncDockUI() {
    if (!dockEl) return;
    var s = readSettings();
    var isDark = document.documentElement.classList.contains('theme-dark') || readBool(DARK_KEY, Boolean(s.darkMode));
    var isDate = Boolean(s.showSlipDate);
    var isFree = Boolean(s.unduhBebas);
    var isNative = readBool(NATIVE_NOTIF_KEY, true);
    var isCompact = readBool(SIDEBAR_KEY, false);
    var pending = getPendingCount();
    var tog = function (id, on) { var el = document.getElementById(id); if (el) el.classList.toggle('is-on', Boolean(on)); };
    tog('hmr-sw-dark', isDark); tog('hmr-sw-date', isDate); tog('hmr-sw-free', isFree);
    tog('hmr-sw-native', isNative); tog('hmr-sw-sidebar', isCompact);
    tog('hmr-q-dark', isDark); tog('hmr-q-date', isDate); tog('hmr-q-free', isFree);
    var pinBtn = document.getElementById('hmr-dock-pin-btn');
    if (pinBtn) {
      pinBtn.classList.toggle('is-pinned', pinnedCtrl);
      pinBtn.innerHTML = '<i class="fa-solid fa-thumbtack"></i> ' + (pinnedCtrl ? 'Disematkan' : 'Sematkan');
    }
    var dot = document.getElementById('hmr-dock-sync-dot');
    var sub = document.getElementById('hmr-sync-sub');
    if (dot) {
      dot.classList.remove('is-pending', 'is-offline');
      var __realOn = navigator.onLine && window.__hmrRealOnline !== false && (!window.top || window.top.__hmrRealOnline !== false);
      if (!__realOn) {
        dot.classList.add('is-offline'); dot.title = 'Offline';
        if (sub) sub.textContent = 'Offline';
      } else if (pending > 0) {
        dot.classList.add('is-pending'); dot.title = pending + ' perubahan menunggu';
        if (sub) sub.textContent = pending + ' Pending';
      } else {
        dot.title = 'Online & siap sinkron';
        if (sub) sub.textContent = 'Siap';
      }
    }
    updateZoomVisual(readZoom());
  }

  function setActiveZone(zone) {
    activeZone = zone || '';
    if (!dockEl) return;
    var nc = document.getElementById('hmr-notif-center');
    var hasAlert = nc && nc.classList.contains('has-alert');
    if (zone === 'ctrl') {
      emptyPinned = false;
      dockEl.classList.remove('hmr-dock-empty-open', 'hmr-dock-notif-open');
      if (nc) nc.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      dockEl.classList.add('hmr-dock-ctrl-open');
      syncDockUI();
    } else if (zone === 'notif') {
      dockEl.classList.remove('hmr-dock-ctrl-open');
      if (hasAlert && nc) {
        dockEl.classList.remove('hmr-dock-empty-open');
        var trig = document.getElementById('hmr-notif-trigger');
        if (trig) trig.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
        dockEl.classList.add('hmr-dock-notif-open');
      } else {
        dockEl.classList.add('hmr-dock-empty-open');
      }
    } else {
      dockEl.classList.remove('hmr-dock-ctrl-open', 'hmr-dock-empty-open');
      if (nc) nc.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      if (!hasAlert) dockEl.classList.remove('hmr-dock-notif-open');
    }
  }

  function buildDock() {
    if (dockEl) return;
    dockEl = document.createElement('div');
    dockEl.id = 'hmr-win-dock';
    dockEl.innerHTML =
      '<div id="hmr-dock-notif-slot">' +
        '<button type="button" id="hmr-dock-notif-fallback" aria-label="Notifikasi"><i class="fa-solid fa-bell"></i></button>' +
        '<div id="hmr-dock-notif-empty"><div class="hmr-lg-empty-card">' +
          '<div style="font-size:13px;font-weight:800;color:#fff;margin-bottom:4px;">Pusat Notifikasi</div>' +
          '<div style="font-size:11.5px;color:rgba(255,255,255,0.9);margin-bottom:12px;line-height:1.45;">Belum ada notifikasi baru saat ini.</div>' +
          '<button type="button" id="hmr-dock-empty-tarik" class="hmr-lg-empty-btn"><i class="fa-solid fa-arrows-rotate"></i> Tarik Data</button>' +
        '</div></div>' +
      '</div>' +
      '<div id="hmr-dock-ctrl-zone">' +
        '<button type="button" id="hmr-dock-gear-btn" class="hmr-dock-icon-btn" aria-label="Kontrol Windows"><i class="fa-solid fa-gear"></i></button>' +
        '<button type="button" id="hmr-q-dark" class="hmr-dock-icon-btn" data-dot="indigo" aria-label="Mode Malam"><i class="fa-solid fa-moon"></i><span class="hmr-dock-dot"></span></button>' +
        '<button type="button" id="hmr-q-date" class="hmr-dock-icon-btn" data-dot="blue" aria-label="Filter Tanggal"><i class="fa-solid fa-calendar-days"></i><span class="hmr-dock-dot"></span></button>' +
        '<button type="button" id="hmr-q-free" class="hmr-dock-icon-btn" data-dot="emerald" aria-label="Bebas Unduh"><i class="fa-solid fa-download"></i><span class="hmr-dock-dot"></span></button>' +
      '</div>' +
      '<div id="hmr-dock-ctrl-panel" role="region" aria-label="Kontrol Windows">' +
        '<div class="hmr-lg-grid">' +
          '<button type="button" id="hmr-sw-dark" class="hmr-lg-glass hmr-lg-pill" data-acc="indigo"><span class="hmr-lg-ico"><i class="fa-solid fa-moon"></i></span><span class="hmr-lg-txt"><span class="hmr-lg-title">Mode Malam</span><span class="hmr-lg-sub"></span></span></button>' +
          '<button type="button" id="hmr-sw-date" class="hmr-lg-glass hmr-lg-pill" data-acc="blue"><span class="hmr-lg-ico"><i class="fa-solid fa-calendar-days"></i></span><span class="hmr-lg-txt"><span class="hmr-lg-title">Tanggal</span><span class="hmr-lg-sub"></span></span></button>' +
          '<button type="button" id="hmr-sw-free" class="hmr-lg-glass hmr-lg-pill" data-acc="emerald"><span class="hmr-lg-ico"><i class="fa-solid fa-download"></i></span><span class="hmr-lg-txt"><span class="hmr-lg-title">Bebas Unduh</span><span class="hmr-lg-sub"></span></span></button>' +
          '<button type="button" id="hmr-sw-native" class="hmr-lg-glass hmr-lg-pill" data-acc="blue"><span class="hmr-lg-ico"><i class="fa-solid fa-bell"></i></span><span class="hmr-lg-txt"><span class="hmr-lg-title">Notif Windows</span><span class="hmr-lg-sub"></span></span></button>' +
          '<button type="button" id="hmr-sw-sidebar" class="hmr-lg-glass hmr-lg-pill" data-acc="violet"><span class="hmr-lg-ico"><i class="fa-solid fa-angles-left"></i></span><span class="hmr-lg-txt"><span class="hmr-lg-title">Ciut Sidebar</span><span class="hmr-lg-sub"></span></span></button>' +
          '<button type="button" id="hmr-btn-test-notif" class="hmr-lg-glass hmr-lg-pill"><span class="hmr-lg-ico"><i class="fa-solid fa-paper-plane"></i></span><span class="hmr-lg-txt"><span class="hmr-lg-title">Tes Notif</span><span class="hmr-lg-sub">Kirim Tes</span></span></button>' +
          '<button type="button" id="hmr-act-sync" class="hmr-lg-glass hmr-lg-pill"><span class="hmr-lg-ico"><i class="fa-solid fa-arrows-rotate"></i><span id="hmr-dock-sync-dot" class="hmr-sync-dot"></span></span><span class="hmr-lg-txt"><span class="hmr-lg-title">Tarik Data</span><span class="hmr-lg-sub" id="hmr-sync-sub">Siap</span></span></button>' +
          '<button type="button" id="hmr-act-reload" class="hmr-lg-glass hmr-lg-pill"><span class="hmr-lg-ico"><i class="fa-solid fa-rotate-right"></i></span><span class="hmr-lg-txt"><span class="hmr-lg-title">Muat Ulang</span><span class="hmr-lg-sub">Segarkan</span></span></button>' +
        '</div>' +
        '<div class="hmr-lg-glass hmr-lg-slider-card">' +
          '<div class="hmr-lg-slider-head"><span>Zoom Layar</span><span id="hmr-zoom-val" title="Klik reset 100%">100%</span></div>' +
          '<div class="hmr-lg-slider-row">' +
            '<button type="button" id="hmr-zoom-minus" class="hmr-zoom-btn" aria-label="Perkecil"><i class="fa-solid fa-minus"></i></button>' +
            '<input type="range" id="hmr-zoom-range" class="hmr-lg-range" min="80" max="120" step="5" value="100" aria-label="Zoom Layar">' +
            '<button type="button" id="hmr-zoom-plus" class="hmr-zoom-btn" aria-label="Perbesar"><i class="fa-solid fa-plus"></i></button>' +
          '</div>' +
        '</div>' +
        '<div class="hmr-lg-footer"><button type="button" id="hmr-dock-pin-btn" class="hmr-lg-glass hmr-lg-pin"><i class="fa-solid fa-thumbtack"></i> Sematkan</button></div>' +
      '</div>';

    document.body.appendChild(dockEl);
    notifSlotEl = document.getElementById('hmr-dock-notif-slot');
    notifEmptyEl = document.getElementById('hmr-dock-notif-empty');
    ctrlZoneEl = document.getElementById('hmr-dock-ctrl-zone');

    var scheduleOpen = function (zone) {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      if (pinnedCtrl && zone === 'notif') return;
      if (activeZone === zone) return;
      if (openTimer) clearTimeout(openTimer);
      openTimer = setTimeout(function () { setActiveZone(zone); }, activeZone ? 70 : 25);
    };
    notifSlotEl.addEventListener('mouseenter', function () { scheduleOpen('notif'); });
    ctrlZoneEl.addEventListener('mouseenter', function () { scheduleOpen('ctrl'); });
    document.getElementById('hmr-dock-ctrl-panel').addEventListener('mouseenter', function () {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    });
    dockEl.addEventListener('mouseleave', function () {
      if (openTimer) { clearTimeout(openTimer); openTimer = null; }
      if (pinnedCtrl || emptyPinned) return;
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function () { setActiveZone(''); }, 110);
    });

    document.getElementById('hmr-dock-notif-fallback').addEventListener('click', function (ev) {
      ev.stopPropagation(); emptyPinned = !emptyPinned; setActiveZone(emptyPinned ? 'notif' : '');
    });
    document.getElementById('hmr-dock-empty-tarik').addEventListener('click', function (ev) {
      ev.stopPropagation(); emptyPinned = false; triggerQuickSync();
    });
    var togglePin = function (ev) {
      ev.stopPropagation();
      pinnedCtrl = !pinnedCtrl;
      try { localStorage.setItem(PIN_KEY, pinnedCtrl ? '1' : '0'); } catch (e) {}
      setActiveZone(pinnedCtrl ? 'ctrl' : '');
      syncDockUI();
    };
    document.getElementById('hmr-dock-gear-btn').addEventListener('click', togglePin);
    document.getElementById('hmr-dock-pin-btn').addEventListener('click', togglePin);
    document.getElementById('hmr-q-dark').addEventListener('click', function (ev) { ev.stopPropagation(); setDarkMode(!document.documentElement.classList.contains('theme-dark')); });
    document.getElementById('hmr-q-date').addEventListener('click', function (ev) { ev.stopPropagation(); setShowSlipDate(!readSettings().showSlipDate); });
    document.getElementById('hmr-q-free').addEventListener('click', function (ev) { ev.stopPropagation(); setUnduhBebas(!readSettings().unduhBebas); });
    document.getElementById('hmr-sw-dark').addEventListener('click', function () { setDarkMode(!document.documentElement.classList.contains('theme-dark')); });
    document.getElementById('hmr-sw-date').addEventListener('click', function () { setShowSlipDate(!readSettings().showSlipDate); });
    document.getElementById('hmr-sw-free').addEventListener('click', function () { setUnduhBebas(!readSettings().unduhBebas); });
    document.getElementById('hmr-sw-native').addEventListener('click', function () { setNativeNotif(!readBool(NATIVE_NOTIF_KEY, true)); });
    document.getElementById('hmr-sw-sidebar').addEventListener('click', function () { applySidebarCompact(!readBool(SIDEBAR_KEY, false)); });
    document.getElementById('hmr-btn-test-notif').addEventListener('click', async function (ev) {
      ev.stopPropagation();
      var ok = await kirimNotifNative('HMR Group', 'Tes notifikasi desktop Windows berhasil.', true);
      notifyMsg(ok ? 'Notifikasi tes dikirim.' : ('Notif gagal: ' + (window.__hmrLastNotifErr || 'izin belum aktif / rebuild .exe')));
    });
    document.getElementById('hmr-zoom-minus').addEventListener('click', function () { applyZoom(readZoom() - 5, true); });
    document.getElementById('hmr-zoom-plus').addEventListener('click', function () { applyZoom(readZoom() + 5, true); });
    document.getElementById('hmr-zoom-val').addEventListener('click', function () { applyZoom(100, true); });
    var zRange = document.getElementById('hmr-zoom-range');
    if (zRange) {
      zRange.addEventListener('input', function () {
        var val = parseInt(zRange.value, 10);
        if (isFinite(val)) updateZoomVisual(val);
      });
      zRange.addEventListener('change', function () {
        var val = parseInt(zRange.value, 10);
        if (isFinite(val)) applyZoom(val, true);
      });
    }
    document.getElementById('hmr-act-sync').addEventListener('click', triggerQuickSync);
    document.getElementById('hmr-act-reload').addEventListener('click', function () { location.reload(); });
    document.addEventListener('click', function (ev) {
      if (!activeZone && !emptyPinned) return;
      if (!dockEl || dockEl.contains(ev.target)) return;
      emptyPinned = false;
      if (!pinnedCtrl) setActiveZone('');
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !pinnedCtrl) { emptyPinned = false; setActiveZone(''); }
    });
    ['set-dark-mode', 'set-show-slip-date', 'set-unduh-bebas'].forEach(function (id) {
      var cb = document.getElementById(id);
      if (cb) cb.addEventListener('change', function () { setTimeout(syncDockUI, 30); });
    });
    pinnedCtrl = readBool(PIN_KEY, false);
    if (pinnedCtrl) setActiveZone('ctrl');
    syncDockUI();
    applyMetrics();
  }

  function observeNotifCenter(nc) {
    if (!nc) return;
    if (!notifObs && typeof MutationObserver !== 'undefined') {
      notifObs = new MutationObserver(function () {
        if (!dockEl) return;
        var isOpen = nc.classList.contains('is-open') && !dockEl.classList.contains('hmr-dock-ctrl-open');
        dockEl.classList.toggle('hmr-dock-notif-open', isOpen);
        if (nc.classList.contains('has-alert')) dockEl.classList.remove('hmr-dock-empty-open');
        if (!isOpen && activeZone === 'notif' && !dockEl.classList.contains('hmr-dock-empty-open')) activeZone = '';
      });
      notifObs.observe(nc, { attributes: true, attributeFilter: ['class'] });
    }
    var badge = document.getElementById('hmr-notif-badge');
    if (badge && !badgeObs && typeof MutationObserver !== 'undefined') {
      var parseCount = function () {
        var n = parseInt((badge.textContent || '0').replace(/[^\d]/g, ''), 10);
        return isFinite(n) ? n : 0;
      };
      lastBadgeCount = parseCount();
      badgeObs = new MutationObserver(function () {
        var nowCnt = parseCount();
        if (lastBadgeCount !== null && nowCnt > lastBadgeCount) {
          pendingToastDelta += (nowCnt - lastBadgeCount);
          if (toastBatchTimer) clearTimeout(toastBatchTimer);
          toastBatchTimer = setTimeout(function () {
            var delta = pendingToastDelta;
            pendingToastDelta = 0;
            if (delta > 0 && isDesktopNow() && readBool(NATIVE_NOTIF_KEY, true) && (document.hidden || !document.hasFocus())) {
              var topItem = document.querySelector('#hmr-notif-list .hmr-nc-item');
              var firstTitle = topItem ? (topItem.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90) : '';
              kirimNotifNative('HMR Group', (delta === 1 && firstTitle) ? firstTitle : (delta + ' pembaruan baru masuk di HMR Group.'), false);
            }
          }, 1200);
        }
        lastBadgeCount = nowCnt;
      });
      badgeObs.observe(badge, { childList: true, characterData: true, subtree: true });
    }
  }

  function syncNotifMount(attempt) {
    var nc = document.getElementById('hmr-notif-center');
    var fb = document.getElementById('hmr-dock-notif-fallback');
    if (!nc) {
      if ((attempt || 0) < 30) setTimeout(function () { syncNotifMount((attempt || 0) + 1); }, 300);
      return;
    }
    if (isDesktopNow() && notifSlotEl) {
      if (fb) fb.style.display = 'none';
      if (nc.parentElement !== notifSlotEl) notifSlotEl.insertBefore(nc, notifEmptyEl);
      observeNotifCenter(nc);
      applyMetrics();
    } else if (!isDesktopNow()) {
      if (nc.parentElement === notifSlotEl && document.body) document.body.appendChild(nc);
      if (fb) fb.style.display = '';
    }
  }

  function setupSidebar() {
    var sb = document.getElementById('main-sidebar');
    if (!sb) return;
    var headerDiv = sb.querySelector(':scope > div:first-child');
    if (headerDiv && !document.getElementById('hmr-sidebar-collapse-btn')) {
      sidebarBtnEl = document.createElement('button');
      sidebarBtnEl.type = 'button';
      sidebarBtnEl.id = 'hmr-sidebar-collapse-btn';
      sidebarBtnEl.title = 'Ciutkan Sidebar';
      sidebarBtnEl.innerHTML = '<i class="fa-solid fa-angles-left"></i>';
      sidebarBtnEl.addEventListener('click', function () {
        applySidebarCompact(!document.documentElement.classList.contains('hmr-sidebar-compact'));
      });
      headerDiv.appendChild(sidebarBtnEl);
    }
    var cloudBar = document.getElementById('db-usage-bar');
    if (cloudBar) {
      var wWrap = cloudBar.closest('.px-5');
      if (wWrap) wWrap.id = 'hmr-cloud-widget-wrap';
    }
    sb.querySelectorAll('nav .nav-btn').forEach(function (btn) {
      if (!btn.getAttribute('title')) {
        var sp = btn.querySelector('span');
        if (sp && sp.textContent.trim()) btn.setAttribute('title', sp.textContent.trim());
      }
    });
    applySidebarCompact(readBool(SIDEBAR_KEY, false));
  }

  function getCheapOrdersSig() {
    if (typeof orderData === 'undefined' || !Array.isArray(orderData)) return '0';
    var len = orderData.length;
    if (len === 0) return '0';
    var parts = [len];
    var idxs = len <= 10 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [0, 1, 2, 3, 4, len - 5, len - 4, len - 3, len - 2, len - 1];
    for (var i = 0; i < idxs.length; i++) {
      var idx = idxs[i];
      if (idx >= len) break;
      var x = orderData[idx];
      if (x) parts.push((x.id || '') + ':' + (x.updated_at || '') + ':' + (x.jumlah || 0) + ':' + (x.cicilan3 || 0));
    }
    return parts.join('|');
  }

  function hitungTop5Orders() {
    if (typeof orderData === 'undefined' || !Array.isArray(orderData)) return [];
    var groups = {};
    for (var i = 0; i < orderData.length; i++) {
      var o = orderData[i];
      if (!o || o.syncstatus === -1 || o.isArchived === true || o.isarchived === true) continue;
      var idUnik = String(o.idcustomer || o.idCustomer || ('NOID-' + o.id)).trim();
      var tsTgl = parseTsCached(o.tanggal);
      var tsUpd = parseTsCached(o.updated_at);
      if (!groups[idUnik]) {
        var mTs = idUnik.match(/(?:^|[^\d])(1[5-9]\d{11})(?:[^\d]|$)/);
        var tsId = mTs ? parseInt(mTs[1], 10) : 0;
        var punyaTsId = isFinite(tsId) && tsId > 0;
        groups[idUnik] = {
          idCustomer: o.idcustomer || o.idCustomer || idUnik,
          nama: o.customer || 'TANPA NAMA', toko: o.toko || '-',
          waktu: punyaTsId ? tsId : tsTgl, _punyaTsId: punyaTsId,
          _maxId: Number(o.id) || 0, _payTs: tsUpd, head: o, totalPcs: 0, totalBelanja: 0
        };
      } else {
        var g = groups[idUnik];
        var oid = Number(o.id) || 0;
        if (oid > g._maxId) g._maxId = oid;
        if (!g._punyaTsId && tsTgl > g.waktu) g.waktu = tsTgl;
        if (tsUpd > g._payTs) { g._payTs = tsUpd; g.head = o; }
      }
      var qty = Number(o.jumlah) || 0;
      groups[idUnik].totalPcs += qty;
      groups[idUnik].totalBelanja += qty * (Number(o.harga) || 0);
    }
    var list = Object.keys(groups).map(function (k) { return groups[k]; });
    list.sort(function (a, b) {
      if (b.waktu !== a.waktu) return b.waktu - a.waktu;
      if (b._maxId !== a._maxId) return b._maxId - a._maxId;
      return String(a.nama).localeCompare(String(b.nama));
    });
    return list.slice(0, 5).map(function (g) {
      var h = g.head || {};
      var dTipe = h.diskonTipe || 'none';
      var dNilai = Number(h.diskonNilai) || 0;
      var diskon = dTipe === 'persen' ? (g.totalBelanja * dNilai) / 100 : (dTipe === 'angka' ? dNilai : 0);
      var grand = Math.max(0, g.totalBelanja - diskon) + (Number(h.ongkir) || 0);
      var rwy = typeof window.dapatkanRiwayatAman === 'function' ? window.dapatkanRiwayatAman(h) : (Array.isArray(h.riwayat_pembayaran) ? h.riwayat_pembayaran : []);
      var bayar = rwy.reduce(function (s, b) { return s + (Number(b && b.nominal) || 0); }, 0);
      return {
        idCustomer: String(g.idCustomer), nama: g.nama, toko: g.toko,
        pcs: g.totalPcs, grand: grand, bayar: bayar,
        status: (grand > 0 && bayar >= grand) ? 'lunas' : (bayar > 0 ? 'dp' : 'belum'),
        waktu: g.waktu
      };
    });
  }

  function renderRecentOrders(paksa) {
    if (!recentEl || !isDesktopNow()) return;
    var pageOrder = document.getElementById('page-order');
    if (!pageOrder || !pageOrder.classList.contains('active')) return;
    var listEl = document.getElementById('hmr-ro-list');
    if (!listEl) return;
    var now = Date.now();
    var cheap = getCheapOrdersSig();
    if (!paksa && cheap === lastCheapSig && listEl.children.length > 0) return;
    lastCheapSig = cheap;
    lastRecentRenderAt = now;
    var top5 = hitungTop5Orders();
    var sig = top5.map(function (x) { return x.idCustomer + ':' + x.pcs + ':' + x.grand + ':' + x.bayar; }).join(',');
    if (!paksa && sig === lastRecentSig && listEl.children.length > 0) return;
    lastRecentSig = sig;
    if (top5.length === 0) { listEl.innerHTML = '<div class="hmr-ro-empty">Belum ada orderan tersimpan.</div>'; return; }
    listEl.innerHTML = top5.map(function (it) {
      var stCls = it.status === 'lunas' ? 'is-lunas' : (it.status === 'dp' ? 'is-dp' : 'is-belum');
      var stTxt = it.status === 'lunas' ? 'Lunas' : (it.status === 'dp' ? 'DP' : 'Belum');
      var safeId = escHtml(it.idCustomer);
      return '<div class="hmr-ro-item">' +
        '<div class="hmr-ro-top"><span class="hmr-ro-name" title="' + escHtml(it.nama) + '">' + escHtml(it.nama) + '</span><span class="hmr-ro-time">' + escHtml(formatWaktuRelatif(it.waktu)) + '</span></div>' +
        '<div class="hmr-ro-meta"><span class="hmr-ro-chip is-store">' + escHtml(it.toko) + '</span><span>' + it.pcs + ' Pcs</span><span class="hmr-ro-chip ' + stCls + '">' + stTxt + '</span></div>' +
        '<div class="hmr-ro-bot"><span class="hmr-ro-total">' + escHtml(formatRpSingkat(it.grand)) + '</span><div class="hmr-ro-acts">' +
          '<button type="button" class="hmr-ro-act" data-act="edit" data-id="' + safeId + '" title="Edit Order"><i class="fa-solid fa-pen"></i></button>' +
          '<button type="button" class="hmr-ro-act" data-act="pdf" data-id="' + safeId + '" title="Unduh Nota PDF"><i class="fa-solid fa-file-pdf"></i></button>' +
          '<button type="button" class="hmr-ro-act" data-act="detail" data-id="' + safeId + '" title="Cek Detail"><i class="fa-solid fa-eye"></i></button>' +
        '</div></div></div>';
    }).join('');
  }

  function setupRecentOrdersWidget() {
    var strukList = document.getElementById('struk-list-barang');
    if (!strukList) return;
    notaCardEl = strukList.closest('.sticky');
    if (!notaCardEl || !notaCardEl.parentElement || document.getElementById('hmr-win-recent-orders')) return;
    var rightCol = notaCardEl.parentElement;
    var stack = document.createElement('div');
    stack.id = 'hmr-win-right-stack';
    stack.className = 'is-stacked';
    rightCol.insertBefore(stack, notaCardEl);
    notaCardEl.classList.add('hmr-nota-unstick');
    stack.appendChild(notaCardEl);
    recentEl = document.createElement('div');
    recentEl.id = 'hmr-win-recent-orders';
    if (readBool(RECENT_COLLAPSE_KEY, false)) recentEl.classList.add('is-collapsed');
    recentEl.innerHTML =
      '<div class="hmr-ro-head" id="hmr-ro-toggle"><span class="hmr-ro-title"><i class="fa-solid fa-clock-rotate-left" style="color:#2563eb;"></i>5 Order Terakhir</span>' +
      '<div class="hmr-ro-right"><button type="button" class="hmr-ro-all" id="hmr-ro-see-all">Lihat Semua</button><i class="fa-solid fa-chevron-down hmr-ro-chev"></i></div></div>' +
      '<div class="hmr-ro-body"><div class="hmr-ro-list" id="hmr-ro-list"><div class="hmr-ro-empty">Memuat order terbaru...</div></div></div>';
    stack.appendChild(recentEl);
    document.getElementById('hmr-ro-toggle').addEventListener('click', function (ev) {
      if (ev.target.closest('#hmr-ro-see-all')) return;
      var col = recentEl.classList.toggle('is-collapsed');
      try { localStorage.setItem(RECENT_COLLAPSE_KEY, col ? '1' : '0'); } catch (e) {}
    });
    document.getElementById('hmr-ro-see-all').addEventListener('click', function (ev) {
      ev.stopPropagation();
      var sc = document.getElementById('search-customer');
      if (sc) sc.value = '';
      if (typeof currentPageSlip !== 'undefined') currentPageSlip = 1;
      if (typeof switchTab === 'function') switchTab('slip');
      if (typeof window.renderSlip === 'function') setTimeout(window.renderSlip, 80);
    });
    recentEl.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.hmr-ro-act');
      if (!btn) return;
      var act = btn.getAttribute('data-act'), idC = btn.getAttribute('data-id');
      if (!idC) return;
      if (act === 'edit' && typeof window.editOrderan === 'function') window.editOrderan(idC);
      else if (act === 'pdf' && typeof window.printPdfNota === 'function') window.printPdfNota(idC);
      else if (act === 'detail' && typeof window.bukaModalDetailInvoice === 'function') window.bukaModalDetailInvoice(idC);
    });
    var formOrder = document.getElementById('form-order');
    if (formOrder) {
      formOrder.addEventListener('submit', function () {
        setTimeout(function () { renderRecentOrders(true); }, 400);
        setTimeout(function () { renderRecentOrders(true); }, 1400);
      });
    }
    var pageOrder = document.getElementById('page-order');
    if (pageOrder && typeof MutationObserver !== 'undefined') {
      var _roSwitchTimer = null;
      new MutationObserver(function () {
        if (!pageOrder.classList.contains('active')) return;
        if (_roSwitchTimer) clearTimeout(_roSwitchTimer);
        // Tunda render widget 5 Order Terakhir setelah frame tampil agar kembali ke Input Order 0ms instan
        requestAnimationFrame(function () {
          _roSwitchTimer = setTimeout(function () {
            _roSwitchTimer = null;
            if (pageOrder.classList.contains('active')) renderRecentOrders(false);
          }, 60);
        });
      }).observe(pageOrder, { attributes: true, attributeFilter: ['class'] });
    }
    setInterval(function () { if (!document.hidden && isDesktopNow()) renderRecentOrders(false); }, 15000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) renderRecentOrders(false); });
    renderRecentOrders(true);
  }

  function applyViewportState() {
    var desk = isDesktopNow();
    document.documentElement.classList.toggle('hmr-win-dock-on', desk);
    document.documentElement.classList.toggle('hmr-has-sidebar', hasSidebar());
    document.documentElement.classList.toggle('hmr-page-pembukuan', /pembukuan/i.test(location.pathname || ''));
    document.documentElement.classList.toggle('hmr-page-stok', isStokPage());
    if (desk) {
      applyZoom(readZoom(), false);
      applySidebarCompact(readBool(SIDEBAR_KEY, false));
      syncNotifMount(0);
      applyMetrics();
      renderRecentOrders(false);
    } else {
      document.documentElement.classList.remove('hmr-sidebar-compact');
      lastZoomApplied = null;
      var mainEl = document.querySelector('main');
      if (mainEl) mainEl.style.zoom = '';
      if (document.body) document.body.style.zoom = '';
      syncNotifMount(99);
    }
  }

  function init() {
    injectStyles();
    buildDock();
    setupSidebar();
    setupRecentOrdersWidget();
    applyViewportState();
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(applyViewportState, 120);
    });
    window.addEventListener('online', syncDockUI);
    window.addEventListener('offline', syncDockUI);
    window.addEventListener('hmr-connection-changed', syncDockUI);
    window.addEventListener('storage', function (ev) {
      if (!ev.key) return;
      if (ev.key === DARK_KEY) setDarkMode(ev.newValue === '1');
      else if (ev.key === ZOOM_KEY) applyZoom(readZoom(), true);
      else if (ev.key === SIDEBAR_KEY) applySidebarCompact(ev.newValue === '1');
      else if (ev.key === SETTINGS_KEY || ev.key === NATIVE_NOTIF_KEY || ev.key === 'hmr_pending_field_patches_v1') syncDockUI();
    });
    setTimeout(function () { syncDockUI(); applyMetrics(); renderRecentOrders(true); }, 900);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
