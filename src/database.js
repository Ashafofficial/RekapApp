/* HMR_MOBILE_SYNC_MODE_V1 */
window.__hmrIsMobileHp = window.__hmrIsMobileHp || function () {
  try {
    const ua = navigator.userAgent || "";
    if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
    if (/Windows|Macintosh|Linux/i.test(ua)) return false;
    return window.innerWidth < 768;
  } catch (e) {
    return false;
  }
};

/* HMR_RUPIAH_GLOBAL_V1 */
if (typeof window.hmrParseRupiahMurni !== "function") {
  window.hmrParseRupiahMurni = function (val) {
    if (typeof val === "number") return (isFinite(val) && val > 0) ? Math.round(val) : 0;
    const digits = String(val == null ? "" : val).replace(/[^0-9]/g, "");
    if (!digits) return 0;
    const num = parseInt(digits, 10);
    return (isFinite(num) && num > 0) ? num : 0;
  };
}
if (typeof window.hmrFormatRibuanInput !== "function") {
  window.hmrFormatRibuanInput = function (el) {
    if (!el) return 0;
    const raw = String(el.value || "");
    const caret = (typeof el.selectionStart === "number") ? el.selectionStart : raw.length;
    const digitsBefore = raw.slice(0, caret).replace(/[^0-9]/g, "").length;
    const clean = raw.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "");
    const num = clean ? parseInt(clean, 10) : 0;
    const formatted = clean ? num.toLocaleString("id-ID") : "";
    el.value = formatted;
    try {
      if (typeof el.setSelectionRange === "function") {
        let pos = 0, seen = 0;
        while (pos < formatted.length && seen < digitsBefore) {
          if (/[0-9]/.test(formatted[pos])) seen++;
          pos++;
        }
        el.setSelectionRange(pos, pos);
      }
    } catch (e) {}
    return num;
  };
}

try { localStorage.setItem("sacha_vip_token", "SACHA-VVIP-AUTH-999"); } catch (e) {}
// ========================================================
// DATABASE ENGINE: NUMERIC ID SYNC & OFFLINE FIRST (TAURI + SUPABASE)
// ========================================================

const SUPABASE_URL = "https://dhrnbqitaxykmufucucv.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRocm5icWl0YXh5a211ZnVjdWN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxMDI0NzcsImV4cCI6MjA5MzY3ODQ3N30.d88hqsXgANLqvtgr3boAEEYTr5u-Pl0jYb452NCWr5U";

function getTokenUtama() { return localStorage.getItem('sarimbit_vip_token') || 'TIDAK-ADA-SERTIFIKAT'; }
const tokenPerangkat = getTokenUtama();

const dbLokal = new Dexie("SarimbitPro_DB");
dbLokal.version(127).stores({
    orders: '++id, idcustomer, customer, sarimbit, syncstatus, isArchived, updated_at',
    master: '++id, pusat, sarimbit, barang, updated_at',
    pembukuan: '++id, sarimbit, isArchived, isPrinted, isInformed, updated_at',
    metadata: 'key',
    logs: '++id, action, module, detail, device, time, syncstatus',
    setoran_pusat: 'id, disetor, syncstatus, updated_at'
});

dbLokal.on("versionchange", function () { try { dbLokal.close(); } catch (e) {} });

dbLokal.open().catch("UpgradeError", function (e) {
    console.warn("⚠️ Bentrok struktur Dexie v127 terdeteksi (data offline dipertahankan, tidak dihapus otomatis):", e && e.message ? e.message : e);
    window.__hmrDexieUpgradeWarn = true;
    try { dbLokal.close(); } catch (errClose) {}
    try {
        if (typeof window.showToast === "function") {
            window.showToast("⚠️ Database lokal butuh muat ulang halaman. Data offline tetap aman.");
        }
    } catch (errToast) {}
}).catch(e => console.error("Gagal membuka database:", e.message));

/* HMR_SYNC_OPTIMIZED_V52 */
const HMR_PENDING_MASTER_KEY = "hmr_pending_master_ids_v1";
function _hmrBacaPendingMasterIds() {
    try {
        const arr = JSON.parse(localStorage.getItem(HMR_PENDING_MASTER_KEY) || "[]");
        return Array.isArray(arr) ? arr.filter(x => x !== undefined && x !== null && x !== "") : [];
    } catch (e) { return []; }
}
function _hmrSimpanPendingMasterIds(arr) {
    try {
        const unik = Array.from(new Set((arr || []).map(x => String(x)).filter(Boolean)));
        if (unik.length === 0) localStorage.removeItem(HMR_PENDING_MASTER_KEY);
        else localStorage.setItem(HMR_PENDING_MASTER_KEY, JSON.stringify(unik));
    } catch (e) {}
}
function _hmrTandaiPendingMaster(ids, isPending) {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const set = new Set(_hmrBacaPendingMasterIds().map(String));
    let berubah = false;
    for (const id of ids) {
        if (id === undefined || id === null || id === "") continue;
        const k = String(id);
        if (isPending) {
            if (!set.has(k)) { set.add(k); berubah = true; }
        } else {
            if (set.delete(k)) berubah = true;
        }
    }
    if (berubah) _hmrSimpanPendingMasterIds(Array.from(set));
}
function _hmrKunciLookupBatch(rows) {
    const keys = new Set();
    for (const r of (rows || [])) {
        if (!r || r.id === undefined || r.id === null) continue;
        keys.add(r.id);
        const str = String(r.id);
        keys.add(str);
        const num = Number(r.id);
        if (str.trim() !== "" && Number.isFinite(num)) keys.add(num);
    }
    return Array.from(keys);
}
async function _hmrBacaMapByIds(table, rows) {
    const map = new Map();
    const keys = _hmrKunciLookupBatch(rows);
    if (keys.length === 0) return map;
    const found = typeof table.bulkGet === "function"
        ? await table.bulkGet(keys)
        : await table.where("id").anyOf(keys).toArray();
    (found || []).forEach(r => { if (r && r.id !== undefined && r.id !== null) map.set(String(r.id), r); });
    return map;
}
function _hmrSetSyncStage(stage) {
    try {
        window.__hmrSyncStage = stage;
        if (window.top && window.top !== window) window.top.__hmrSyncStage = stage;
    } catch (e) {}
}
const _hmrIsChildIframe = (function () {
    try { return window.self !== window.top; } catch (e) { return true; }
})();
function _hmrGetTopProxy() {
    try {
        if (_hmrIsChildIframe && window.top && window.top !== window && window.top.DatabaseAPI) {
            return window.top;
        }
    } catch (e) {}
    return null;
}
function _hmrIframeTersembunyi() {
    try {
        if (window.self === window.top) return false;
        const fe = window.frameElement;
        if (fe) {
            if (fe.style && (fe.style.display === 'none' || fe.style.visibility === 'hidden')) return true;
            const r = fe.getBoundingClientRect();
            if (r.width < 20 || r.height < 20) return true;
        }
    } catch (e) {}
    return false;
}
if (dbLokal && dbLokal.master && !dbLokal.master.__hmrPendingHooked) {
    dbLokal.master.__hmrPendingHooked = true;
    const _origMAdd = dbLokal.master.add.bind(dbLokal.master);
    const _origMUpd = dbLokal.master.update.bind(dbLokal.master);
    const _origMBulk = dbLokal.master.bulkPut.bind(dbLokal.master);
    dbLokal.master.add = async function (obj) {
        const key = await _origMAdd.apply(this, arguments);
        if (obj && obj.syncstatus === 0) _hmrTandaiPendingMaster([key !== undefined ? key : obj.id], true);
        return key;
    };
    dbLokal.master.update = async function (key, changes) {
        const res = await _origMUpd.apply(this, arguments);
        if (changes && changes.syncstatus === 0) _hmrTandaiPendingMaster([key], true);
        else if (changes && changes.syncstatus === 1) _hmrTandaiPendingMaster([key], false);
        return res;
    };
    dbLokal.master.bulkPut = async function (items) {
        if (Array.isArray(items) && items.length > 0 && items.length <= 2000) {
            const toAdd = [], toDel = [];
            for (const it of items) {
                if (!it || it.id === undefined || it.id === null) continue;
                if (it.syncstatus === 0) toAdd.push(it.id);
                else if (it.syncstatus === 1) toDel.push(it.id);
            }
            if (toAdd.length) _hmrTandaiPendingMaster(toAdd, true);
            if (toDel.length) _hmrTandaiPendingMaster(toDel, false);
        }
        return _origMBulk.apply(this, arguments);
    };
}

let __hmrLastNumericId = 0;
function generateNumericID() {
    const cand = Date.now() + Math.floor(Math.random() * 1000);
    __hmrLastNumericId = cand > __hmrLastNumericId ? cand : (__hmrLastNumericId + 1);
    return __hmrLastNumericId;
}

// Sensor Pintar Pengecek Internet Nyata (dengan apikey agar 200 OK tanpa log 401 + deduplikasi lintas-iframe)
async function cekInternetAktif(paksaBaru) {
    const topWin = (function () { try { return window.top || window; } catch (e) { return window; } })();
    if (!navigator.onLine) {
        try { topWin.__hmrRealOnline = false; } catch (e) {}
        return false;
    }
    try {
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (conn && conn.type === 'none') {
            try { topWin.__hmrRealOnline = false; } catch (e) {}
            return false;
        }
    } catch (e) {}

    if (!topWin.__hmrNetCheckState) {
        topWin.__hmrNetCheckState = { inflight: null, lastOk: true, lastAt: 0 };
    }
    const st = topWin.__hmrNetCheckState;
    const now = Date.now();
    // Deduplikasi: bila sudah ada request health-check berjalan, pakai promise yang sama
    if (st.inflight) return st.inflight;
    // Cache singkat 10 detik lintas-iframe agar pindah menu tidak menembak health-check berulang
    if (!paksaBaru && st.lastAt > 0 && (now - st.lastAt) < 10000) {
        return st.lastOk;
    }

    const fetchNyata = (typeof window !== 'undefined' && typeof window.__hmrRawFetch === 'function')
        ? window.__hmrRawFetch
        : fetch.bind(window);
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const pingUrl = `${SUPABASE_URL}/auth/v1/health?_t=${now}`;
    let timerId = null;
    const timeoutPr = new Promise((resolve) => {
        timerId = setTimeout(() => {
            try { if (ctrl) ctrl.abort(); } catch (e) {}
            resolve(null);
        }, 3000);
    });

    st.inflight = (async () => {
        try {
            const res = await Promise.race([
                fetchNyata(pingUrl, {
                    method: 'GET',
                    mode: 'cors',
                    cache: 'no-store',
                    credentials: 'omit',
                    headers: { 'apikey': SUPABASE_KEY },
                    signal: ctrl ? ctrl.signal : undefined
                }).catch(() => null),
                timeoutPr
            ]);
            if (timerId) clearTimeout(timerId);
            const dariCacheOffline = Boolean(res && res.headers && res.headers.get('X-Offline-Cache') === '1');
            const ok = Boolean(res && (res.ok || res.type === 'opaque') && !dariCacheOffline);
            st.lastOk = ok;
            st.lastAt = Date.now();
            try { topWin.__hmrRealOnline = ok; } catch (e) {}
            return ok;
        } catch (e) {
            if (timerId) clearTimeout(timerId);
            st.lastOk = false;
            st.lastAt = Date.now();
            try { topWin.__hmrRealOnline = false; } catch (e2) {}
            return false;
        } finally {
            st.inflight = null;
        }
    })();

    return st.inflight;
}



// === APPWRITE_AWAN2_ROUTER (pembukuan, setoran_pusat, logs, master) ===
const AW_ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
const AW_PROJECT = "6b212acb000de2a6508f";
const AW_DB = "sarimbit_db";
const AW_ENABLED = false; // Dimatikan sementara: kuota Database reads Appwrite sedang 402
const AW_TABLES = new Set(["pembukuan", "setoran_pusat", "logs", "master"]);

function awMd5(str) {
  function cmn(q,a,b,x,s,t){a=(a+q+x+t)|0;return(((a<<s)|(a>>>(32-s)))+b)|0;}
  function ff(a,b,c,d,x,s,t){return cmn((b&c)|((~b)&d),a,b,x,s,t);}
  function gg(a,b,c,d,x,s,t){return cmn((b&d)|(c&(~d)),a,b,x,s,t);}
  function hh(a,b,c,d,x,s,t){return cmn(b^c^d,a,b,x,s,t);}
  function ii(a,b,c,d,x,s,t){return cmn(c^(b|(~d)),a,b,x,s,t);}
  const utf8 = unescape(encodeURIComponent(str));
  const n = utf8.length, words = [];
  for (let i = 0; i < n; i++) words[i >> 2] |= utf8.charCodeAt(i) << ((i % 4) * 8);
  words[n >> 2] |= 0x80 << ((n % 4) * 8);
  words[(((n + 8) >> 6) << 4) + 14] = n * 8;
  let a=1732584193,b=-271733879,c=-1732584194,d=271733878;
  for (let i = 0; i < words.length; i += 16) {
    const oa=a,ob=b,oc=c,od=d, x=j=>words[i+j]|0;
    a=ff(a,b,c,d,x(0),7,-680876936);d=ff(d,a,b,c,x(1),12,-389564586);c=ff(c,d,a,b,x(2),17,606105819);b=ff(b,c,d,a,x(3),22,-1044525330);
    a=ff(a,b,c,d,x(4),7,-176418897);d=ff(d,a,b,c,x(5),12,1200080426);c=ff(c,d,a,b,x(6),17,-1473231341);b=ff(b,c,d,a,x(7),22,-45705983);
    a=ff(a,b,c,d,x(8),7,1770035416);d=ff(d,a,b,c,x(9),12,-1958414417);c=ff(c,d,a,b,x(10),17,-42063);b=ff(b,c,d,a,x(11),22,-1990404162);
    a=ff(a,b,c,d,x(12),7,1804603682);d=ff(d,a,b,c,x(13),12,-40341101);c=ff(c,d,a,b,x(14),17,-1502002290);b=ff(b,c,d,a,x(15),22,1236535329);
    a=gg(a,b,c,d,x(1),5,-165796510);d=gg(d,a,b,c,x(6),9,-1069501632);c=gg(c,d,a,b,x(11),14,643717713);b=gg(b,c,d,a,x(0),20,-373897302);
    a=gg(a,b,c,d,x(5),5,-701558691);d=gg(d,a,b,c,x(10),9,38016083);c=gg(c,d,a,b,x(15),14,-660478335);b=gg(b,c,d,a,x(4),20,-405537848);
    a=gg(a,b,c,d,x(9),5,568446438);d=gg(d,a,b,c,x(14),9,-1019803690);c=gg(c,d,a,b,x(3),14,-187363961);b=gg(b,c,d,a,x(8),20,1163531501);
    a=gg(a,b,c,d,x(13),5,-1444681467);d=gg(d,a,b,c,x(2),9,-51403784);c=gg(c,d,a,b,x(7),14,1735328473);b=gg(b,c,d,a,x(12),20,-1926607734);
    a=hh(a,b,c,d,x(5),4,-378558);d=hh(d,a,b,c,x(8),11,-2022574463);c=hh(c,d,a,b,x(11),16,1839030562);b=hh(b,c,d,a,x(14),23,-35309556);
    a=hh(a,b,c,d,x(1),4,-1530992060);d=hh(d,a,b,c,x(4),11,1272893353);c=hh(c,d,a,b,x(7),16,-155497632);b=hh(b,c,d,a,x(10),23,-1094730640);
    a=hh(a,b,c,d,x(13),4,681279174);d=hh(d,a,b,c,x(0),11,-358537222);c=hh(c,d,a,b,x(3),16,-722521979);b=hh(b,c,d,a,x(6),23,76029189);
    a=hh(a,b,c,d,x(9),4,-640364487);d=hh(d,a,b,c,x(12),11,-421815835);c=hh(c,d,a,b,x(15),16,530742520);b=hh(b,c,d,a,x(2),23,-995338651);
    a=ii(a,b,c,d,x(0),6,-198630844);d=ii(d,a,b,c,x(7),10,1126891415);c=ii(c,d,a,b,x(14),15,-1416354905);b=ii(b,c,d,a,x(5),21,-57434055);
    a=ii(a,b,c,d,x(12),6,1700485571);d=ii(d,a,b,c,x(3),10,-1894986606);c=ii(c,d,a,b,x(10),15,-1051523);b=ii(b,c,d,a,x(1),21,-2054922799);
    a=ii(a,b,c,d,x(8),6,1873313359);d=ii(d,a,b,c,x(15),10,-30611744);c=ii(c,d,a,b,x(6),15,-1560198380);b=ii(b,c,d,a,x(13),21,1309151649);
    a=ii(a,b,c,d,x(4),6,-145523070);d=ii(d,a,b,c,x(11),10,-1120210379);c=ii(c,d,a,b,x(2),15,718787259);b=ii(b,c,d,a,x(9),21,-343485551);
    a=(a+oa)|0;b=(b+ob)|0;c=(c+oc)|0;d=(d+od)|0;
  }
  return [a,b,c,d].map(v => {
    let s = "";
    for (let j = 0; j < 4; j++) s += ((v >> (j * 8)) & 255).toString(16).padStart(2, "0");
    return s;
  }).join("");
}

function awMakeRowId(rawId) {
  const raw = String(rawId ?? Date.now());
  const clean = raw.replace(/[^a-zA-Z0-9._-]/g, "_");
  if (clean.length > 36 || /^[^a-zA-Z0-9]/.test(clean)) return "h" + awMd5(raw);
  return clean;
}

function awCastRow(obj) {
  if (!obj || typeof obj !== "object") return obj;
  const kolomAngka = ['syncstatus','diskonNilai','jumlah','harga','total','berat','cicilan1','cicilan2','cicilan3','ongkir','dp','bayar','omset','disetor'];
  const out = { ...obj };
  if (out.id !== undefined && out.id !== null && out.id !== "") {
    const n = Number(out.id);
    if (!isNaN(n)) out.id = n;
  }
  for (const k of kolomAngka) {
    if (out[k] !== undefined && out[k] !== null && out[k] !== "") out[k] = Number(out[k]);
  }
  return out;
}

function awBuildData(table, item) {
  const updated_at = String(item.updated_at || item.created_at || item.tanggal || new Date().toISOString()).slice(0, 64);
  if (table === "master") {
    return {
      pusat: String(item.pusat || "").slice(0, 255),
      sarimbit: String(item.sarimbit || "").slice(0, 255),
      barang: String(item.barang || "").slice(0, 255),
      varian: String(item.varian || "").slice(0, 255),
      size: String(item.size || "").slice(0, 100),
      harga: Number(item.harga) || 0,
      berat: Number(item.berat) || 0,
      updated_at
    };
  }
  return { payload: JSON.stringify(item).slice(0, 65535), updated_at };
}

function awParseRow(table, row) {
  if (table === "master") {
    return awCastRow({
      id: row.$id,
      pusat: row.pusat || "",
      sarimbit: row.sarimbit || "",
      barang: row.barang || "",
      varian: row.varian || "",
      size: row.size || "",
      harga: Number(row.harga) || 0,
      berat: Number(row.berat) || 0,
      updated_at: row.updated_at || row.$updatedAt
    });
  }
  try { return awCastRow(JSON.parse(row.payload || "{}")); } catch { return null; }
}

function isAwCircuitOpen() {
  try {
    if (window.__awBlockedUntil && Date.now() < window.__awBlockedUntil) return true;
    const st = Number(sessionStorage.getItem("hmr_aw_blocked_until") || 0);
    if (st && Date.now() < st) { window.__awBlockedUntil = st; return true; }
  } catch (e) {}
  return false;
}
function tripAwCircuit(ms = 1800000) {
  const until = Date.now() + ms;
  window.__awBlockedUntil = until;
  try { sessionStorage.setItem("hmr_aw_blocked_until", String(until)); } catch (e) {}
}

async function appwriteRouteFetch(endpoint, options = {}) {
  try {
    if (!AW_ENABLED || !navigator.onLine || isAwCircuitOpen()) return null;
    const m = endpoint.match(/^\/rest\/v1\/([a-zA-Z0-9_]+)(\?(.*))?$/);
    if (!m || !AW_TABLES.has(m[1])) return null;
    const table = m[1];
    const qs = new URLSearchParams(m[3] || "");
    const method = (options.method || "GET").toUpperCase();
    const base = `${AW_ENDPOINT}/tablesdb/${AW_DB}/tables/${table}/rows`;
    const hdr = { "Content-Type": "application/json", "X-Appwrite-Project": AW_PROJECT };
    const timeoutMs = options.timeoutMs || 25000;

    if (method === "GET") {
      const limitTotal = Math.min(Number(qs.get("limit")) || 1000, 5000);
      let offset = Number(qs.get("offset")) || 0;
      const gtRaw = qs.get("updated_at");
      const gtVal = gtRaw && gtRaw.startsWith("gt.") ? gtRaw.slice(3) : null;
      const out = [];
      const PAGE = 100;

      while (out.length < limitTotal) {
        const take = Math.min(PAGE, limitTotal - out.length);
        const queries = [
          JSON.stringify({ method: "orderDesc", attribute: "updated_at" }),
          JSON.stringify({ method: "limit", values: [take] }),
          JSON.stringify({ method: "offset", values: [offset] })
        ];
        if (gtVal) queries.push(JSON.stringify({ method: "greaterThan", attribute: "updated_at", values: [gtVal] }));
        const url = base + "?" + queries.map(q => "queries[]=" + encodeURIComponent(q)).join("&");
        const res = await fetchDenganTimeout(url, { method: "GET", headers: hdr }, timeoutMs);
        if (!res || !res.ok) {
          if (res && res.status === 402) tripAwCircuit();
          return null;
        }
        const json = await res.json();
        const rows = json.rows || json.documents || [];
        for (const r of rows) {
          const parsed = awParseRow(table, r);
          if (parsed) out.push(parsed);
        }
        offset += rows.length;
        if (rows.length < take) break;
      }
      return out;
    }

    if (method === "POST") {
      const rawBody = typeof options.body === "string" ? JSON.parse(options.body) : options.body;
      const items = Array.isArray(rawBody) ? rawBody : [rawBody];
      const saved = [];
      for (const item of items) {
        if (!item) continue;
        const rowId = awMakeRowId(item.id || Date.now());
        const data = awBuildData(table, item);
        let res = await fetchDenganTimeout(base, {
          method: "POST", headers: hdr, body: JSON.stringify({ rowId, data })
        }, timeoutMs);
        if (res.status === 409) {
          res = await fetchDenganTimeout(`${base}/${encodeURIComponent(rowId)}`, {
            method: "PATCH", headers: hdr, body: JSON.stringify({ data })
          }, timeoutMs);
        }
        if (res && res.ok) saved.push(awCastRow(item));
        else if (res && res.status === 402) { tripAwCircuit(); return null; }
      }
      if (items.filter(Boolean).length > 0 && saved.length === 0) return null;
      return saved;
    }

    if (method === "PATCH") {
      const idParam = qs.get("id");
      if (!idParam || !idParam.startsWith("eq.")) return null;
      const rowId = awMakeRowId(idParam.slice(3));
      const patchObj = typeof options.body === "string" ? JSON.parse(options.body) : options.body;
      let merged = patchObj;
      if (table !== "master") {
        const curRes = await fetchDenganTimeout(`${base}/${encodeURIComponent(rowId)}`, { method: "GET", headers: hdr }, timeoutMs);
        if (curRes.ok) {
          const curJson = await curRes.json();
          const prev = awParseRow(table, curJson) || {};
          merged = { ...prev, ...patchObj };
        }
      }
      const data = awBuildData(table, merged);
      const res = await fetchDenganTimeout(`${base}/${encodeURIComponent(rowId)}`, {
        method: "PATCH", headers: hdr, body: JSON.stringify({ data })
      }, timeoutMs);
      if (!res || !res.ok) {
        if (res && res.status === 402) tripAwCircuit();
        return null;
      }
      return [awCastRow(merged)];
    }

    if (method === "DELETE") {
      const idParam = qs.get("id");
      if (idParam && idParam.startsWith("eq.")) {
        const rowId = awMakeRowId(idParam.slice(3));
        const res = await fetchDenganTimeout(`${base}/${encodeURIComponent(rowId)}`, { method: "DELETE", headers: hdr }, timeoutMs);
        return res.ok ? [] : null;
      }
      const sarParam = qs.get("sarimbit");
      if (table === "master" && sarParam && sarParam.startsWith("eq.")) {
        const val = sarParam.slice(3);
        const q = JSON.stringify({ method: "equal", attribute: "sarimbit", values: [val] });
        const listRes = await fetchDenganTimeout(`${base}?queries[]=${encodeURIComponent(q)}&queries[]=${encodeURIComponent(JSON.stringify({ method: "limit", values: [100] }))}`, { method: "GET", headers: hdr }, timeoutMs);
        if (listRes.ok) {
          const listJson = await listRes.json();
          for (const r of (listJson.rows || listJson.documents || [])) {
            await fetchDenganTimeout(`${base}/${encodeURIComponent(r.$id)}`, { method: "DELETE", headers: hdr }, timeoutMs);
          }
        }
        return [];
      }
      return [];
    }
    return null;
  } catch (e) {
    console.warn("[Appwrite Awan #2]", e);
    return null;
  }
}

window.appwriteRouteFetch = appwriteRouteFetch;
if (typeof window !== "undefined" && typeof window.fetch === "function" && !window.__awGlobalFetchHooked) {
  window.__awGlobalFetchHooked = true;
  const _nativeFetchAw = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    try {
      const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      if (urlStr && urlStr.indexOf("supabase.co/rest/v1/") !== -1) {
        const m = urlStr.match(/\/rest\/v1\/(pembukuan|setoran_pusat|logs|master)(\?|$)/);
        if (m) {
          const ep = urlStr.slice(urlStr.indexOf("/rest/v1/"));
          const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
          const isWrite = method === "POST" || method === "PATCH" || method === "PUT" || method === "DELETE";
          const awData = await appwriteRouteFetch(ep, init || {});
          if (awData !== null) {
            const bodyStr = JSON.stringify(awData);
            if (typeof window.__catatTrafikAppwrite === "function") {
              const upLen = (init && init.body && typeof init.body === "string") ? init.body.length : 0;
              window.__catatTrafikAppwrite(isWrite ? "KIRIM" : "TARIK", m[1], isWrite ? upLen : bodyStr.length, true);
            }
            if (isWrite) {
              _nativeFetchAw(input, init).catch(() => {});
            }
            return new Response(bodyStr, {
              status: 200,
              headers: { "Content-Type": "application/json" }
            });
          }
          // Fallback otomatis ke Supabase jika Appwrite limit kuota / gangguan
        }
      }
    } catch (errHook) {}
    return _nativeFetchAw(input, init);
  };
}
// === END APPWRITE_AWAN2_ROUTER ===

async function fetchDenganTimeout(url, options = {}, timeoutMs = 15000) {
    if (typeof url === 'string' && /\/rest\/v1\/(pembukuan|setoran_pusat|logs)(\?|$)/.test(url)) {
        const ep = url.slice(url.indexOf('/rest/v1/'));
        const awRes = await appwriteRouteFetch(ep, options);
        if (awRes !== null) {
            const bodyStr = JSON.stringify(awRes);
            return { ok: true, status: 200, text: async () => bodyStr, json: async () => awRes };
        }
    }
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs || 15000) : null;
    try {
        return await fetch(url, ctrl ? Object.assign({}, options, { signal: ctrl.signal }) : options);
    } finally {
        if (timer) clearTimeout(timer);
    }
}
window.fetchDenganTimeout = fetchDenganTimeout;

function _hmrDorongKeIframeAktif(tabel, sc) {
    try {
        const topWin = window.top || window;
        if (!topWin || !topWin.document) return;
        const ordersArr = (sc && Array.isArray(sc.orders)) ? sc.orders : [];
        const masterArr = (sc && Array.isArray(sc.master)) ? sc.master : [];
        const bukuArr = (sc && Array.isArray(sc.pembukuan)) ? sc.pembukuan : [];
        const ordersTs = Number((sc && (sc.ordersTs || (sc.ts && sc.ts.orders))) || Date.now());
        topWin.document.querySelectorAll('iframe.hmr-shell-iframe').forEach(f => {
            try {
                const cw = f.contentWindow;
                if (!cw || cw === window) return;
                const key = String(f.dataset.hmrKey || '');
                const tampil = f.style.display !== 'none' && f.style.visibility !== 'hidden';
                if (tampil) {
                    if ((tabel === 'orders' || tabel === 'all') && (key === 'slip' || key === 'unduhnota' || key === 'rekap' || key === 'master' || key === 'dashboardsumber')) {
                        if (typeof cw.segarkanTampilanSemuaHalaman === 'function' && ordersArr.length > 0) {
                            cw.segarkanTampilanSemuaHalaman({ master: masterArr, orders: ordersArr, pembukuan: bukuArr });
                            f.dataset.hmrRenderedOrdersTs = String(ordersTs);
                            delete f.dataset.hmrDirty;
                            return;
                        }
                    }
                    if (key === 'pembukuan' && typeof cw.muatDataPembukuan === 'function') {
                        cw.muatDataPembukuan();
                        f.dataset.hmrRenderedOrdersTs = String(ordersTs);
                        delete f.dataset.hmrDirty;
                        return;
                    }
                    cw.dispatchEvent(new CustomEvent('hmr-local-data-changed', { detail: { tabel: tabel || 'all', ts: ordersTs } }));
                } else {
                    f.dataset.hmrDirty = '1';
                }
            } catch (e) {}
        });
    } catch (e) {}
}

function _hmrPerbaruiSharedCacheOrders(newRows, removedIds, replaceCustomerId) {
    try {
        const topWin = window.top || window;
        if (!topWin.__hmrSharedCache) topWin.__hmrSharedCache = { master: null, orders: null, pembukuan: null, ts: {}, ordersTs: 0 };
        const sc = topWin.__hmrSharedCache;
        const sr = topWin.__hmrSharedReads;
        if (sr) delete sr.orders;

        const baseArr = Array.isArray(sc.orders)
            ? sc.orders.slice()
            : (Array.isArray(topWin.orderData) ? topWin.orderData.slice() : (Array.isArray(window.orderData) ? window.orderData.slice() : []));

        const rmSet = new Set(Array.isArray(removedIds) ? removedIds.map(x => String(x)) : []);
        const newList = Array.isArray(newRows) ? newRows.filter(Boolean) : [];
        const newIdSet = new Set(newList.map(x => String(x.id)));
        const custTrim = replaceCustomerId ? String(replaceCustomerId).trim() : '';

        const filtered = baseArr.filter(o => {
            if (!o) return false;
            const sid = String(o.id);
            if (rmSet.has(sid) || newIdSet.has(sid)) return false;
            if (custTrim && String(o.idcustomer || o.idCustomer || '').trim() === custTrim) return false;
            return !isOrderDihapusMemori(o);
        });

        const normalizedNew = newList
            .filter(o => !isOrderDihapusMemori(o))
            .map(o => Object.assign({}, o, {
                isarchived: false,
                isArchived: false,
                _wkt: (Number.isFinite(o._wkt) && o._wkt > 0) ? o._wkt : (o.tanggal ? (Date.parse(o.tanggal) || Date.now()) : Date.now())
            }));

        let merged = normalizedNew.concat(filtered);
        if (typeof terapkanAntreanFieldPatchKeArray === 'function') {
            merged = terapkanAntreanFieldPatchKeArray(merged);
        }
        merged.sort((a, b) => {
            const wa = Number.isFinite(a._wkt) ? a._wkt : (a.tanggal ? (Date.parse(a.tanggal) || 0) : 0);
            const wb = Number.isFinite(b._wkt) ? b._wkt : (b.tanggal ? (Date.parse(b.tanggal) || 0) : 0);
            return wb === wa ? (Number(b.id) || 0) - (Number(a.id) || 0) : wb - wa;
        });

        const nowTs = Date.now();
        sc.orders = merged;
        if (!sc.ts) sc.ts = {};
        sc.ts.orders = nowTs;
        sc.ordersTs = nowTs;

        if (Array.isArray(topWin.orderData)) {
            topWin.orderData = merged.slice();
        }
        if (topWin !== window && topWin.__hmrShellActiveKey === 'order') {
            try { topWin.dispatchEvent(new CustomEvent('hmr-local-data-changed', { detail: { tabel: 'orders', ts: nowTs } })); } catch (e) {}
        } else if (topWin !== window) {
            topWin.__hmrNativeOrderDirty = true;
        }
        _hmrDorongKeIframeAktif('orders', sc);
        return merged;
    } catch (e) {
        return null;
    }
}
window._hmrPerbaruiSharedCacheOrders = _hmrPerbaruiSharedCacheOrders;

function _hmrInvalidateCacheDanSegarkan(tabel) {
    try {
        const topWin = window.top || window;
        const senderWin = window;
        const sc = topWin.__hmrSharedCache;
        const sr = topWin.__hmrSharedReads;
        if (sc) {
            if (!tabel || tabel === 'all') { sc.master = null; sc.orders = null; sc.pembukuan = null; sc.ordersTs = Date.now(); }
            else if (sc[tabel] !== undefined) { sc[tabel] = null; if (tabel === 'orders') sc.ordersTs = Date.now(); }
        }
        if (!tabel || tabel === 'all' || tabel === 'master') {
            window.__hmrMasterDataVersion = (window.__hmrMasterDataVersion || 0) + 1;
            window.cacheBeratMaster = null;
            try {
                topWin.__hmrMasterDataVersion = (topWin.__hmrMasterDataVersion || 0) + 1;
                topWin.__hmrBeratMapCache = null;
            } catch (e) {}
        }
        if (sr) {
            if (!tabel || tabel === 'all') { delete sr.master; delete sr.orders; delete sr.pembukuan; }
            else { delete sr[tabel]; }
        }
        const kirimEvent = (w) => {
            try { if (w && typeof w.dispatchEvent === 'function') w.dispatchEvent(new CustomEvent('hmr-local-data-changed', { detail: { tabel: tabel || 'all', ts: Date.now() } })); } catch (e) {}
        };
        if (topWin !== senderWin) {
            const aktifKey = topWin.__hmrShellActiveKey || 'order';
            if (aktifKey === 'order') kirimEvent(topWin);
            else topWin.__hmrNativeOrderDirty = true;
        }
        if (topWin.document) {
            topWin.document.querySelectorAll('iframe.hmr-shell-iframe').forEach(f => {
                try {
                    const cw = f.contentWindow;
                    if (!cw || cw === senderWin) return;
                    if (f.style.display !== 'none') kirimEvent(cw);
                    else f.dataset.hmrDirty = '1';
                } catch (e) {}
            });
        }
    } catch (e) {}
}
window._hmrInvalidateCacheDanSegarkan = _hmrInvalidateCacheDanSegarkan;


async function supabaseFetch(endpoint, options = {}) {
    if (!endpoint || typeof endpoint !== 'string') return null;
    try {
        if (/^\/rest\/v1\/(pembukuan|setoran_pusat|logs|master)(\?|$)/.test(endpoint)) {
            const awRes = await appwriteRouteFetch(endpoint, options);
            if (awRes !== null) {
                const mtd = String(options.method || 'GET').toUpperCase();
                if (mtd !== 'GET' && navigator.onLine) {
                    fetchDenganTimeout(`${SUPABASE_URL}${endpoint}`, {
                        ...options,
                        headers: {
                            "apikey": SUPABASE_KEY,
                            "Authorization": `Bearer ${SUPABASE_KEY}`,
                            ...(options.body ? { "Content-Type": "application/json" } : {}),
                            ...options.headers
                        }
                    }, 15000).catch(() => {});
                }
                return awRes;
            }
        }
        if (!navigator.onLine) return null;
        const baseHeaders = {
            "apikey": SUPABASE_KEY,
            "Authorization": `Bearer ${SUPABASE_KEY}`
        };
        if (options.body) baseHeaders["Content-Type"] = "application/json";
        const res = await fetchDenganTimeout(`${SUPABASE_URL}${endpoint}`, {
            ...options,
            headers: {
                ...baseHeaders,
                ...options.headers
            }
        }, options.timeoutMs || 25000);
        if (!res.ok) return null;
        const textData = await res.text();
        if (!textData) return [];

        return JSON.parse(textData, (key, value) => {
            const kolomAngka = ['syncstatus', 'diskonNilai', 'jumlah', 'harga', 'total', 'berat', 'cicilan1', 'cicilan2', 'cicilan3', 'ongkir', 'dp', 'bayar', 'omset', 'disetor'];
            if (key === 'id' && value !== null && value !== "") {
                const nilaiAngka = Number(value);
                if (!isNaN(nilaiAngka)) return nilaiAngka;
                return value;
            }
            if (kolomAngka.includes(key) && value !== null && value !== "") return Number(value);
            return value;
        });
    } catch (e) { return null; }
}


async function supabaseFetchRetry(endpoint, options = {}, maxRetry = 2) {
    for (let coba = 0; coba <= maxRetry; coba++) {
        const res = await supabaseFetch(endpoint, Object.assign({ timeoutMs: 25000 }, options));
        if (res !== null) return res;
        if (coba < maxRetry) await new Promise(r => setTimeout(r, 700 * (coba + 1)));
    }
    return null;
}

async function bacaDbLokalAman(fnBaca) {
    for (let i = 0; i < 6; i++) {
        try {
            if (!dbLokal.isOpen()) await dbLokal.open();
            return await fnBaca();
        } catch (e) {
            if (i === 5) throw e;
            const errName = String((e && e.name) || "");
            if (/DatabaseClosed|InvalidState|VersionError|UnknownError/i.test(errName)) {
                try { if (dbLokal.isOpen()) dbLokal.close(); } catch (e2) {}
            }
            await new Promise(r => setTimeout(r, 180 + i * 120));
        }
    }
}

/* HMR_PAYMENT_MERGE_HELPER_V1 */
/* HMR_AUDIT_ADMIN_V1 */
function hmrGetNamaAdminAktif() {
    try {
        if (window.aksesAktif && typeof window.aksesAktif === "object" && window.aksesAktif.role !== "readonly") {
            const n = String(window.aksesAktif.nama || window.aksesAktif.kode_akses || "").trim();
            if (n && !/tamu\s*\(baca\s*saja\)/i.test(n)) return n.toUpperCase();
        }
    } catch (e) {}
    try {
        const c = JSON.parse(localStorage.getItem("sarimbit_akses_cache") || "null");
        if (c && typeof c === "object" && c.role !== "readonly") {
            const n = String(c.nama || c.kode_akses || "").trim();
            if (n && !/tamu\s*\(baca\s*saja\)/i.test(n)) return n.toUpperCase();
        }
    } catch (e) {}
    try {
        const dev = String(localStorage.getItem("sarimbit_device_id") || "").trim();
        if (dev && !/tamu\s*\(baca\s*saja\)/i.test(dev)) return dev.toUpperCase();
    } catch (e) {}
    try {
        if (typeof initDeviceId === "function") return String(initDeviceId() || "ADMIN").trim().toUpperCase();
    } catch (e) {}
    return "ADMIN";
}
window.hmrGetNamaAdminAktif = hmrGetNamaAdminAktif;

function hmrParseRawRiwayat(raw) {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string" && raw.trim()) {
        try {
            const p = JSON.parse(raw);
            if (Array.isArray(p)) return p;
        } catch (e) {}
    }
    return [];
}
window.hmrParseRawRiwayat = hmrParseRawRiwayat;

function hmrIsAuditMeta(obj) {
    return Boolean(obj && typeof obj === "object" && Number(obj._audit) === 1);
}
window.hmrIsAuditMeta = hmrIsAuditMeta;

function hmrSanitasiAuditObj(rawAudit) {
    if (!rawAudit || typeof rawAudit !== "object") return null;
    const out = { _audit: 1 };
    let adaIsi = false;
    if (rawAudit.in && typeof rawAudit.in === "object" && (rawAudit.in.by || rawAudit.in.at)) {
        out.in = {
            by: String(rawAudit.in.by || "").trim().slice(0, 60),
            at: String(rawAudit.in.at || "").trim().slice(0, 40)
        };
        adaIsi = true;
    }
    if (rawAudit.ong && typeof rawAudit.ong === "object") {
        const histRaw = Array.isArray(rawAudit.ong.hist) ? rawAudit.ong.hist : [];
        const histClean = histRaw
            .filter(h => h && typeof h === "object")
            .map(h => ({
                from: Math.max(0, Math.round(Number(h.from) || 0)),
                to: Math.max(0, Math.round(Number(h.to) || 0)),
                by: String(h.by || "").trim().slice(0, 60),
                at: String(h.at || "").trim().slice(0, 40)
            }))
            .slice(-10);
        const byO = String(rawAudit.ong.by || (histClean.length ? histClean[histClean.length - 1].by : "") || "").trim().slice(0, 60);
        const atO = String(rawAudit.ong.at || (histClean.length ? histClean[histClean.length - 1].at : "") || "").trim().slice(0, 40);
        if (byO || atO || histClean.length > 0) {
            out.ong = { by: byO, at: atO, hist: histClean };
            adaIsi = true;
        }
    }
    if (Array.isArray(rawAudit.ed) && rawAudit.ed.length > 0) {
        const edClean = rawAudit.ed
            .filter(e => e && typeof e === "object" && (e.by || e.msg || e.at))
            .map(e => ({
                by: String(e.by || "").trim().slice(0, 60),
                at: String(e.at || "").trim().slice(0, 40),
                msg: String(e.msg || "").trim().slice(0, 220)
            }))
            .slice(-10);
        if (edClean.length > 0) {
            out.ed = edClean;
            adaIsi = true;
        }
    }
    return adaIsi ? out : null;
}
window.hmrSanitasiAuditObj = hmrSanitasiAuditObj;

function hmrMergeAuditObj(a, b) {
    const ca = hmrSanitasiAuditObj(a);
    const cb = hmrSanitasiAuditObj(b);
    if (!ca && !cb) return null;
    if (!ca) return cb;
    if (!cb) return ca;
    const out = { _audit: 1 };

    // in: pertahankan input pertama (terawal)
    if (ca.in && cb.in) {
        const ta = Date.parse(ca.in.at || "") || Number.MAX_SAFE_INTEGER;
        const tb = Date.parse(cb.in.at || "") || Number.MAX_SAFE_INTEGER;
        out.in = tb < ta ? cb.in : ca.in;
    } else if (ca.in || cb.in) {
        out.in = ca.in || cb.in;
    }

    // ong: gabungkan hist secara unik, urutkan berdasarkan waktu, ambil 10 terakhir
    if (ca.ong || cb.ong) {
        const mapH = new Map();
        const pushH = (h) => {
            if (!h) return;
            const key = `${h.at}|${h.from}|${h.to}|${h.by}`;
            if (!mapH.has(key)) mapH.set(key, h);
        };
        if (ca.ong && Array.isArray(ca.ong.hist)) ca.ong.hist.forEach(pushH);
        if (cb.ong && Array.isArray(cb.ong.hist)) cb.ong.hist.forEach(pushH);
        const histMerged = Array.from(mapH.values())
            .sort((x, y) => (Date.parse(x.at || "") || 0) - (Date.parse(y.at || "") || 0))
            .slice(-10);
        const ta = ca.ong ? (Date.parse(ca.ong.at || "") || 0) : 0;
        const tb = cb.ong ? (Date.parse(cb.ong.at || "") || 0) : 0;
        const latestOng = tb >= ta ? (cb.ong || ca.ong) : (ca.ong || cb.ong);
        const lastHist = histMerged.length ? histMerged[histMerged.length - 1] : null;
        out.ong = {
            by: (lastHist && lastHist.by) || (latestOng && latestOng.by) || "",
            at: (lastHist && lastHist.at) || (latestOng && latestOng.at) || "",
            hist: histMerged
        };
    }

    // ed: gabungkan riwayat edit secara unik, urutkan berdasarkan waktu, ambil 10 terakhir
    const mapE = new Map();
    const pushE = (e) => {
        if (!e) return;
        const key = `${e.at}|${e.by}|${e.msg}`;
        if (!mapE.has(key)) mapE.set(key, e);
    };
    if (Array.isArray(ca.ed)) ca.ed.forEach(pushE);
    if (Array.isArray(cb.ed)) cb.ed.forEach(pushE);
    const edMerged = Array.from(mapE.values())
        .sort((x, y) => (Date.parse(x.at || "") || 0) - (Date.parse(y.at || "") || 0))
        .slice(-10);
    if (edMerged.length > 0) out.ed = edMerged;

    return hmrSanitasiAuditObj(out);
}
window.hmrMergeAuditObj = hmrMergeAuditObj;

function hmrAmbilRiwayatBayarMurni(orderHead) {
    if (!orderHead) return [];
    const rawArr = hmrParseRawRiwayat(orderHead.riwayat_pembayaran);
    const tglDef = String(orderHead.tanggal || new Date().toISOString()).split("T")[0];
    let valid = rawArr
        .filter(b => b && typeof b === "object" && !hmrIsAuditMeta(b) && Number(b.nominal) > 0)
        .map(b => {
            const item = {
                nominal: Math.round(Number(b.nominal)),
                tgl: String(b.tgl || b.tanggal || "").trim() || tglDef
            };
            if (b.by) item.by = String(b.by).trim().slice(0, 60);
            if (b.at) item.at = String(b.at).trim().slice(0, 40);
            return item;
        });
    const c1 = Math.round(Number(orderHead.cicilan1) || 0);
    const c2 = Math.round(Number(orderHead.cicilan2) || 0);
    const c3 = Math.round(Number(orderHead.cicilan3) || 0);
    if (valid.length === 0) {
        if (c1 > 0) valid.push({ nominal: c1, tgl: tglDef });
        if (c2 > 0) valid.push({ nominal: c2, tgl: tglDef });
        if (c3 > 0) valid.push({ nominal: c3, tgl: tglDef });
    } else {
        if (valid.length === 1 && c2 > 0) valid.push({ nominal: c2, tgl: tglDef });
        if (valid.length === 2 && c3 > 0) valid.push({ nominal: c3, tgl: tglDef });
    }
    return valid;
}
window.hmrAmbilRiwayatBayarMurni = hmrAmbilRiwayatBayarMurni;

function ekstrakAuditOrder(itemsOrRow) {
    const rows = Array.isArray(itemsOrRow) ? itemsOrRow.filter(Boolean) : (itemsOrRow ? [itemsOrRow] : []);
    let auditMerged = null;
    let bestPayments = [];
    let bestPayScore = -1;
    rows.forEach(r => {
        const rawArr = hmrParseRawRiwayat(r.riwayat_pembayaran);
        rawArr.forEach(entry => {
            if (hmrIsAuditMeta(entry)) {
                auditMerged = hmrMergeAuditObj(auditMerged, entry);
            }
        });
        const pay = hmrAmbilRiwayatBayarMurni(r);
        const byCount = pay.filter(p => p.by || p.at).length;
        const score = pay.length * 100 + byCount * 10;
        if (score > bestPayScore) {
            bestPayScore = score;
            bestPayments = pay;
        }
    });
    return {
        rawAudit: auditMerged,
        input: (auditMerged && auditMerged.in) ? auditMerged.in : null,
        ongkir: (auditMerged && auditMerged.ong) ? auditMerged.ong : null,
        edits: (auditMerged && Array.isArray(auditMerged.ed)) ? auditMerged.ed : [],
        payments: bestPayments
    };
}
window.ekstrakAuditOrder = ekstrakAuditOrder;

function hmrGabungMetaBayar(bayarLama, bayarBaru, adminNama, waktuIso) {
    const lamaArr = Array.isArray(bayarLama) ? bayarLama.filter(b => b && !hmrIsAuditMeta(b) && Number(b.nominal) > 0) : [];
    const baruArr = Array.isArray(bayarBaru) ? bayarBaru.filter(b => b && !hmrIsAuditMeta(b) && Number(b.nominal) > 0) : [];
    const adm = String(adminNama || hmrGetNamaAdminAktif()).trim().slice(0, 60);
    const nowIso = waktuIso || new Date().toISOString();
    const usedLama = new Set();

    return baruArr.map((b, idx) => {
        const nom = Math.round(Number(b.nominal) || 0);
        const tgl = String(b.tgl || b.tanggal || "").trim();
        let cocok = null;
        if (lamaArr[idx] && !usedLama.has(idx) && Math.round(Number(lamaArr[idx].nominal) || 0) === nom && String(lamaArr[idx].tgl || "").trim() === tgl) {
            cocok = lamaArr[idx];
            usedLama.add(idx);
        } else {
            for (let j = 0; j < lamaArr.length; j++) {
                if (usedLama.has(j)) continue;
                if (Math.round(Number(lamaArr[j].nominal) || 0) === nom && String(lamaArr[j].tgl || "").trim() === tgl) {
                    cocok = lamaArr[j];
                    usedLama.add(j);
                    break;
                }
            }
        }
        const out = { nominal: nom, tgl: tgl };
        if (cocok && (cocok.by || cocok.at)) {
            if (cocok.by) out.by = String(cocok.by).trim().slice(0, 60);
            if (cocok.at) out.at = String(cocok.at).trim().slice(0, 40);
        } else if (b.by || b.at) {
            if (b.by) out.by = String(b.by).trim().slice(0, 60);
            if (b.at) out.at = String(b.at).trim().slice(0, 40);
        } else if (!cocok) {
            out.by = adm;
            out.at = nowIso;
        }
        return out;
    });
}
window.hmrGabungMetaBayar = hmrGabungMetaBayar;

function hmrBangunRiwayatDenganAudit(paymentsArr, auditObj, legacyOrderHead) {
    let basePayments = [];
    if (Array.isArray(paymentsArr)) {
        basePayments = paymentsArr
            .filter(b => b && typeof b === "object" && !hmrIsAuditMeta(b) && Number(b.nominal) > 0)
            .map(b => {
                const item = {
                    nominal: Math.round(Number(b.nominal) || 0),
                    tgl: String(b.tgl || b.tanggal || "").trim()
                };
                if (b.by) item.by = String(b.by).trim().slice(0, 60);
                if (b.at) item.at = String(b.at).trim().slice(0, 40);
                return item;
            });
    } else if (legacyOrderHead) {
        // Pengaman Wajib Order Legacy: selalu migrasi cicilan1/2/3 via dapatkanRiwayatAman / hmrAmbilRiwayatBayarMurni
        basePayments = (typeof window.dapatkanRiwayatAman === "function")
            ? window.dapatkanRiwayatAman(legacyOrderHead)
            : hmrAmbilRiwayatBayarMurni(legacyOrderHead);
    }
    const cleanAudit = hmrSanitasiAuditObj(auditObj);
    if (cleanAudit) {
        return basePayments.concat([cleanAudit]);
    }
    return basePayments;
}
window.hmrBangunRiwayatDenganAudit = hmrBangunRiwayatDenganAudit;

function hmrSusunAuditOngkirKeRiwayat(rowsOrHead, ongkirLama, ongkirBaru, adminNama, waktuIso) {
    const rows = Array.isArray(rowsOrHead) ? rowsOrHead.filter(Boolean) : (rowsOrHead ? [rowsOrHead] : []);
    const head = rows[0] || null;
    if (!head) return null;
    const oldVal = Math.max(0, Math.round(Number(ongkirLama) || 0));
    const newVal = Math.max(0, Math.round(Number(ongkirBaru) || 0));
    if (oldVal === newVal) return null;

    // Pengaman Order Legacy: selalu ambil riwayat pembayaran nyata (termasuk migrasi cicilan1/2/3)
    const payList = (typeof window.pilihRiwayatTerlengkap === "function" && rows.length > 0)
        ? window.pilihRiwayatTerlengkap(rows)
        : hmrAmbilRiwayatBayarMurni(head);
    const ex = ekstrakAuditOrder(rows);
    const curAudit = ex.rawAudit ? JSON.parse(JSON.stringify(ex.rawAudit)) : { _audit: 1 };
    const adm = String(adminNama || hmrGetNamaAdminAktif()).trim().slice(0, 60);
    const nowIso = waktuIso || new Date().toISOString();

    if (!curAudit.ong || typeof curAudit.ong !== "object") {
        curAudit.ong = { by: adm, at: nowIso, hist: [] };
    }
    if (!Array.isArray(curAudit.ong.hist)) curAudit.ong.hist = [];
    curAudit.ong.by = adm;
    curAudit.ong.at = nowIso;
    curAudit.ong.hist.push({ from: oldVal, to: newVal, by: adm, at: nowIso });
    if (curAudit.ong.hist.length > 10) curAudit.ong.hist = curAudit.ong.hist.slice(-10);

    return hmrBangunRiwayatDenganAudit(payList, curAudit, head);
}
window.hmrSusunAuditOngkirKeRiwayat = hmrSusunAuditOngkirKeRiwayat;

function hmrHitungPanjangBayar(raw) {
    return hmrParseRawRiwayat(raw).filter(b => b && !hmrIsAuditMeta(b) && Number(b.nominal) > 0).length;
}
function hmrSkorAudit(raw) {
    const arr = hmrParseRawRiwayat(raw);
    let score = 0;
    arr.forEach(b => {
        if (!b || typeof b !== "object") return;
        if (hmrIsAuditMeta(b)) {
            if (b.in && b.in.by) score += 2;
            if (b.ong && Array.isArray(b.ong.hist)) score += b.ong.hist.length * 2;
            else if (b.ong && b.ong.by) score += 1;
            if (Array.isArray(b.ed)) score += b.ed.length * 2;
        } else if (Number(b.nominal) > 0 && (b.by || b.at)) {
            score += 1;
        }
    });
    return score;
}
function hmrGabungRiwayatSync(cloudRow, localRow) {
    if (!cloudRow) return localRow ? localRow.riwayat_pembayaran : [];
    if (!localRow) return cloudRow.riwayat_pembayaran;
    const rawC = hmrParseRawRiwayat(cloudRow.riwayat_pembayaran);
    const rawL = hmrParseRawRiwayat(localRow.riwayat_pembayaran);
    const audC = rawC.find(hmrIsAuditMeta) || null;
    const audL = rawL.find(hmrIsAuditMeta) || null;
    const mergedAud = hmrMergeAuditObj(audL, audC);
    const payC = rawC.filter(b => b && !hmrIsAuditMeta(b) && Number(b.nominal) > 0);
    const payL = rawL.filter(b => b && !hmrIsAuditMeta(b) && Number(b.nominal) > 0);
    // Pertahankan by/at dari lokal bila cloud punya nominal/tgl sama tapi tanpa by/at
    const payFinal = payC.map((p, idx) => {
        if (p.by || p.at) return p;
        const m = (payL[idx] && Math.round(Number(payL[idx].nominal)) === Math.round(Number(p.nominal)) && String(payL[idx].tgl || "") === String(p.tgl || ""))
            ? payL[idx]
            : payL.find(x => Math.round(Number(x.nominal)) === Math.round(Number(p.nominal)) && String(x.tgl || "") === String(p.tgl || "") && (x.by || x.at));
        return m ? Object.assign({}, p, m.by ? { by: m.by } : {}, m.at ? { at: m.at } : {}) : p;
    });
    if (!mergedAud) return payFinal;
    // Pastikan migrasi legacy bila payFinal kosong tapi cicilan > 0
    if (payFinal.length === 0) {
        return hmrBangunRiwayatDenganAudit(null, mergedAud, cloudRow);
    }
    return payFinal.concat([mergedAud]);
}

function hmrFormatWaktuAuditSingkat(isoStr) {
    if (!isoStr) return "-";
    try {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return String(isoStr).slice(0, 16);
        const bln = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][d.getMonth()];
        const hh = String(d.getHours()).padStart(2, "0");
        const mm = String(d.getMinutes()).padStart(2, "0");
        return `${d.getDate()} ${bln} ${d.getFullYear()}, ${hh}:${mm}`;
    } catch (e) {
        return String(isoStr || "-");
    }
}
window.hmrFormatWaktuAuditSingkat = hmrFormatWaktuAuditSingkat;

async function hmrBacaFallbackLogAuditLokal(idCustomer, namaCust) {
    const out = { input: null, ongkirHist: [], edits: [], payLogs: [] };
    try {
        if (typeof dbLokal === "undefined" || !dbLokal.logs) return out;
        const idStr = String(idCustomer || "").trim();
        const namaUp = String(namaCust || "").trim().toUpperCase();
        if (!idStr && !namaUp) return out;
        const allLogs = await bacaDbLokalAman(() => dbLokal.logs.orderBy("time").reverse().limit(600).toArray()).catch(() => []);
        if (!Array.isArray(allLogs) || allLogs.length === 0) return out;
        const matched = allLogs.filter(lg => {
            if (!lg || !lg.detail) return false;
            const det = String(lg.detail);
            if (idStr && (det.indexOf("[ID: " + idStr + "]") !== -1 || det.indexOf("[ID:" + idStr + "]") !== -1 || det.indexOf(idStr) !== -1)) {
                return true;
            }
            if (namaUp && namaUp.length >= 4 && det.toUpperCase().indexOf(namaUp) !== -1 && (lg.module === "ORDER" || lg.module === "SLIP")) {
                return true;
            }
            return false;
        }).reverse();

        matched.forEach(lg => {
            const act = String(lg.action || "").toUpperCase();
            const det = String(lg.detail || "");
            const dev = String(lg.device || "ADMIN").trim().toUpperCase();
            const tm = String(lg.time || "");
            if (act === "CREATE" && !out.input) {
                out.input = { by: dev, at: tm, fromLocalLog: true };
            } else if (/Biaya Ongkir/i.test(det)) {
                const m = det.match(/Biaya Ongkir\s*\(Rp\s*([0-9.,]+)\s*(?:➔|->)\s*Rp\s*([0-9.,]+)\)/i);
                const fromV = m ? (parseInt(m[1].replace(/[^\d]/g, ""), 10) || 0) : 0;
                const toV = m ? (parseInt(m[2].replace(/[^\d]/g, ""), 10) || 0) : 0;
                out.ongkirHist.push({ from: fromV, to: toV, by: dev, at: tm, fromLocalLog: true });
            } else if (/Revisi Pesanan/i.test(det)) {
                const ringkas = det.replace(/^\[LOKAL[^\]]*\]\s*/i, "").replace(/^Revisi Pesanan[^:]*:\s*/i, "").replace(/\s*\[ID:[^\]]+\]\s*$/i, "").trim();
                out.edits.push({ by: dev, at: tm, msg: ringkas || "Revisi pesanan", fromLocalLog: true });
            } else if (/Uang Masuk|Pembayaran|Pelunasan/i.test(det)) {
                out.payLogs.push({ by: dev, at: tm, detail: det.replace(/\s*\[ID:[^\]]+\]\s*$/i, "").trim() });
            }
        });
    } catch (e) {}
    return out;
}
window.hmrBacaFallbackLogAuditLokal = hmrBacaFallbackLogAuditLokal;

function hmrBangunHtmlKartuJejakAdmin(auditData, fallbackLogs, isAndroidVariant) {
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[m]));
    const fmtRp = (n) => "Rp " + Math.round(Number(n) || 0).toLocaleString("id-ID");
    const fmtT = hmrFormatWaktuAuditSingkat;

    const inp = (auditData && auditData.input) || (fallbackLogs && fallbackLogs.input) || null;
    const ongHist = (auditData && auditData.ongkir && Array.isArray(auditData.ongkir.hist) && auditData.ongkir.hist.length > 0)
        ? auditData.ongkir.hist
        : ((fallbackLogs && Array.isArray(fallbackLogs.ongkirHist)) ? fallbackLogs.ongkirHist : []);
    const ongHead = (auditData && auditData.ongkir) || (ongHist.length ? ongHist[ongHist.length - 1] : null);
    const edits = (auditData && Array.isArray(auditData.edits) && auditData.edits.length > 0)
        ? auditData.edits
        : ((fallbackLogs && Array.isArray(fallbackLogs.edits)) ? fallbackLogs.edits : []);
    const pays = (auditData && Array.isArray(auditData.payments)) ? auditData.payments : [];
    const payLogs = (fallbackLogs && Array.isArray(fallbackLogs.payLogs)) ? fallbackLogs.payLogs : [];

    // 1. Diinput oleh
    const htmlInput = inp && inp.by
        ? `<div class="hmr-audit-row"><span class="hmr-audit-pill hmr-audit-pill-blue">${esc(inp.by)}</span><span class="hmr-audit-time">${esc(fmtT(inp.at))}${inp.fromLocalLog ? ' (log lokal)' : ''}</span></div>`
        : `<div class="hmr-audit-empty">Belum tercatat (order lama)</div>`;

    // 2. Ongkir & Riwayat Ubah
    let htmlOngkir = `<div class="hmr-audit-empty">Belum ada input / perubahan ongkir</div>`;
    if (ongHist.length > 0) {
        htmlOngkir = ongHist.slice().reverse().map((h, idx) => {
            const labelAksi = (h.from === 0 && idx === ongHist.length - 1)
                ? `Input Ongkir: <b>${fmtRp(h.to)}</b>`
                : `Ubah: ${fmtRp(h.from)} &rarr; <b>${fmtRp(h.to)}</b>`;
            return `<div class="hmr-audit-item">
                <div class="hmr-audit-item-top"><span class="hmr-audit-pill hmr-audit-pill-amber">${esc(h.by || 'ADMIN')}</span><span class="hmr-audit-time">${esc(fmtT(h.at))}</span></div>
                <div class="hmr-audit-desc">${labelAksi}</div>
            </div>`;
        }).join("");
    } else if (ongHead && ongHead.by) {
        htmlOngkir = `<div class="hmr-audit-row"><span class="hmr-audit-pill hmr-audit-pill-amber">${esc(ongHead.by)}</span><span class="hmr-audit-time">${esc(fmtT(ongHead.at))}</span></div>`;
    }

    // 3. Edit Order / Data Customer
    let htmlEdits = `<div class="hmr-audit-empty">Belum pernah diedit</div>`;
    if (edits.length > 0) {
        htmlEdits = edits.slice().reverse().map(ed => `
            <div class="hmr-audit-item">
                <div class="hmr-audit-item-top"><span class="hmr-audit-pill hmr-audit-pill-violet">${esc(ed.by || 'ADMIN')}</span><span class="hmr-audit-time">${esc(fmtT(ed.at))}</span></div>
                <div class="hmr-audit-desc">${esc(ed.msg || 'Perubahan data order/customer')}</div>
            </div>`).join("");
    }

    // 4. Pembayaran (DP & Cicilan)
    let htmlBayar = `<div class="hmr-audit-empty">Belum ada pembayaran masuk</div>`;
    if (pays.length > 0) {
        htmlBayar = pays.map((p, idx) => {
            const lbl = idx === 0 ? "DP / Bayar 1" : `Cicilan ${idx + 1}`;
            let adminBy = p.by || "";
            let adminAt = p.at || "";
            if (!adminBy && payLogs[idx]) {
                adminBy = payLogs[idx].by || "";
                adminAt = payLogs[idx].at || "";
            }
            const badgeAdm = adminBy
                ? `<span class="hmr-audit-pill hmr-audit-pill-emerald">${esc(adminBy)}</span>`
                : `<span class="hmr-audit-pill hmr-audit-pill-muted">Belum tercatat</span>`;
            const wktTxt = adminAt ? fmtT(adminAt) : (p.tgl || "-");
            return `<div class="hmr-audit-item">
                <div class="hmr-audit-item-top">
                    <span class="hmr-audit-pay-lbl">${esc(lbl)} • <b>${fmtRp(p.nominal)}</b></span>
                    ${badgeAdm}
                </div>
                <div class="hmr-audit-time">Tgl Bayar: ${esc(p.tgl || '-')} • Dicatat: ${esc(wktTxt)}</div>
            </div>`;
        }).join("");
    }

    const wrapCls = isAndroidVariant ? "hmr-audit-card hmr-audit-card-android" : "hmr-audit-card";
    return `
        <div class="${wrapCls}">
            <div class="hmr-audit-head">
                <span class="hmr-audit-head-title"><i class="fa-solid fa-user-clock"></i> Jejak &amp; Riwayat Admin</span>
                <span class="hmr-audit-head-sub">Lintas Perangkat</span>
            </div>
            <div class="hmr-audit-grid">
                <div class="hmr-audit-sec">
                    <div class="hmr-audit-sec-lbl">1. Diinput Oleh</div>
                    ${htmlInput}
                </div>
                <div class="hmr-audit-sec">
                    <div class="hmr-audit-sec-lbl">2. Ongkir &amp; Riwayat Ubah</div>
                    <div class="hmr-audit-list">${htmlOngkir}</div>
                </div>
                <div class="hmr-audit-sec">
                    <div class="hmr-audit-sec-lbl">3. Edit Order / Data Customer</div>
                    <div class="hmr-audit-list">${htmlEdits}</div>
                </div>
                <div class="hmr-audit-sec">
                    <div class="hmr-audit-sec-lbl">4. Pembayaran (DP &amp; Cicilan)</div>
                    <div class="hmr-audit-list">${htmlBayar}</div>
                </div>
            </div>
        </div>`;
}

function pastikanCssJejakAdmin() {
    if (typeof document === "undefined" || document.getElementById("hmr-audit-admin-css")) return;
    const st = document.createElement("style");
    st.id = "hmr-audit-admin-css";
    st.textContent = [
        ".hmr-audit-card { background: rgba(255,255,255,0.82); border: 1px solid rgba(226,232,240,0.9); border-radius: 22px; padding: 14px; box-shadow: 0 4px 14px rgba(15,23,42,0.04); }",
        ".hmr-audit-card-android { background: #ffffff; border-radius: 24px; padding: 14px; }",
        ".hmr-audit-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 9px; margin-bottom: 10px; border-bottom: 1px solid rgba(226,232,240,0.75); }",
        ".hmr-audit-head-title { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; display: inline-flex; align-items: center; gap: 6px; }",
        ".hmr-audit-head-sub { font-size: 9.5px; font-weight: 700; color: #2563eb; background: #eff6ff; border: 1px solid #dbeafe; border-radius: 9999px; padding: 2px 9px; }",
        ".hmr-audit-grid { display: grid; grid-template-columns: 1fr; gap: 9px; }",
        "@media (min-width: 640px) { .hmr-audit-card:not(.hmr-audit-card-android) .hmr-audit-grid { grid-template-columns: 1fr 1fr; } }",
        ".hmr-audit-sec { background: #f8fafc; border: 1px solid rgba(226,232,240,0.85); border-radius: 16px; padding: 10px 11px; display: flex; flex-direction: column; gap: 6px; }",
        ".hmr-audit-sec-lbl { font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; }",
        ".hmr-audit-list { display: flex; flex-direction: column; gap: 6px; max-height: 150px; overflow-y: auto; }",
        ".hmr-audit-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }",
        ".hmr-audit-item { background: #ffffff; border: 1px solid rgba(226,232,240,0.85); border-radius: 12px; padding: 7px 9px; display: flex; flex-direction: column; gap: 3px; }",
        ".hmr-audit-item-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }",
        ".hmr-audit-pill { display: inline-flex; align-items: center; border-radius: 9999px; padding: 2px 8px; font-size: 9.5px; font-weight: 800; letter-spacing: 0.02em; }",
        ".hmr-audit-pill-blue { background: #dbeafe; color: #1d4ed8; }",
        ".hmr-audit-pill-amber { background: #fef3c7; color: #b45309; }",
        ".hmr-audit-pill-violet { background: #ede9fe; color: #6d28d9; }",
        ".hmr-audit-pill-emerald { background: #d1fae5; color: #047857; }",
        ".hmr-audit-pill-muted { background: #e2e8f0; color: #64748b; }",
        ".hmr-audit-time { font-size: 9.5px; font-weight: 600; color: #64748b; font-variant-numeric: tabular-nums; }",
        ".hmr-audit-desc { font-size: 11px; font-weight: 600; color: #334155; line-height: 1.4; word-break: break-word; }",
        ".hmr-audit-pay-lbl { font-size: 11px; font-weight: 700; color: #1e293b; font-variant-numeric: tabular-nums; }",
        ".hmr-audit-empty { font-size: 10.5px; font-weight: 600; color: #94a3b8; font-style: italic; }",
        "html.theme-dark .hmr-audit-card, body.theme-dark .hmr-audit-card { background: #18181b !important; border-color: rgba(255,255,255,0.12) !important; }",
        "html.theme-dark .hmr-audit-head, body.theme-dark .hmr-audit-head { border-bottom-color: rgba(255,255,255,0.1) !important; }",
        "html.theme-dark .hmr-audit-head-title, body.theme-dark .hmr-audit-head-title { color: #cbd5e1 !important; }",
        "html.theme-dark .hmr-audit-head-sub, body.theme-dark .hmr-audit-head-sub { background: rgba(59,130,246,0.18) !important; border-color: rgba(96,165,250,0.35) !important; color: #93c5fd !important; }",
        "html.theme-dark .hmr-audit-sec, body.theme-dark .hmr-audit-sec { background: #111216 !important; border-color: rgba(255,255,255,0.09) !important; }",
        "html.theme-dark .hmr-audit-sec-lbl, body.theme-dark .hmr-audit-sec-lbl { color: #94a3b8 !important; }",
        "html.theme-dark .hmr-audit-item, body.theme-dark .hmr-audit-item { background: #1f2026 !important; border-color: rgba(255,255,255,0.09) !important; }",
        "html.theme-dark .hmr-audit-desc, html.theme-dark .hmr-audit-pay-lbl, body.theme-dark .hmr-audit-desc, body.theme-dark .hmr-audit-pay-lbl { color: #f1f5f9 !important; }",
        "html.theme-dark .hmr-audit-time, body.theme-dark .hmr-audit-time { color: #94a3b8 !important; }",
        "html.theme-dark .hmr-audit-pill-blue { background: rgba(37,99,235,0.28) !important; color: #93c5fd !important; }",
        "html.theme-dark .hmr-audit-pill-amber { background: rgba(217,119,6,0.28) !important; color: #fcd34d !important; }",
        "html.theme-dark .hmr-audit-pill-violet { background: rgba(124,58,237,0.28) !important; color: #c4b5fd !important; }",
        "html.theme-dark .hmr-audit-pill-emerald { background: rgba(5,150,105,0.28) !important; color: #6ee7b7 !important; }",
        "html.theme-dark .hmr-audit-pill-muted { background: rgba(148,163,184,0.2) !important; color: #cbd5e1 !important; }"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
}

window.hmrRenderJejakAdminKeContainer = function (containerId, idCustomer, items, isAndroidVariant) {
    pastikanCssJejakAdmin();
    const auditData = ekstrakAuditOrder(items);
    const initialHtml = hmrBangunHtmlKartuJejakAdmin(auditData, null, Boolean(isAndroidVariant));
    const head = Array.isArray(items) && items[0] ? items[0] : null;
    const namaCust = head ? (head.customer || "") : "";

    const perluFallback = !auditData.input ||
        !(auditData.ongkir && Array.isArray(auditData.ongkir.hist) && auditData.ongkir.hist.length > 0) ||
        auditData.edits.length === 0 ||
        auditData.payments.some(p => !p.by);

    if (perluFallback && containerId) {
        setTimeout(async () => {
            try {
                const el = document.getElementById(containerId);
                if (!el || el.dataset.auditCust !== String(idCustomer)) return;
                const fb = await hmrBacaFallbackLogAuditLokal(idCustomer, namaCust);
                const adaFb = Boolean(fb.input || fb.ongkirHist.length || fb.edits.length || fb.payLogs.length);
                if (!adaFb) return;
                const elNow = document.getElementById(containerId);
                if (!elNow || elNow.dataset.auditCust !== String(idCustomer)) return;
                elNow.innerHTML = hmrBangunHtmlKartuJejakAdmin(auditData, fb, Boolean(isAndroidVariant));
            } catch (e) {}
        }, 30);
    }
    return initialHtml;
};

function hmrNormRiwayatSig(o) {
    if (!o) return "0|0|0|[]";
    const arr = hmrParseRawRiwayat(o.riwayat_pembayaran);
    const clean = arr.filter(b => b && !hmrIsAuditMeta(b) && Number(b.nominal) > 0).map(b => Math.round(Number(b.nominal)) + "@" + String(b.tgl || "").trim());
    return [Number(o.cicilan1) || 0, Number(o.cicilan2) || 0, Number(o.cicilan3) || 0, clean.join(",")].join("|");
}
function hmrAdaBedaPembayaranOrder(cloudRow, localRow) {
    if (!cloudRow || !localRow) return true;
    return hmrNormRiwayatSig(cloudRow) !== hmrNormRiwayatSig(localRow);
}
async function hmrBersihkanDuplikatIdOrder(rows) {
    if (!Array.isArray(rows) || rows.length === 0 || typeof dbLokal === "undefined" || !dbLokal.orders) return;
    const strKeysToDel = [];
    rows.forEach(r => {
        if (r && r.id !== undefined && r.id !== null) {
            const n = Number(r.id);
            if (Number.isFinite(n) && n > 0) {
                r.id = n;
                strKeysToDel.push(String(n));
            }
        }
    });
    if (strKeysToDel.length > 0) {
        try { await dbLokal.orders.where("id").anyOf(strKeysToDel).delete(); } catch (e) {}
    }
}

window.samakanKunciBatch = function(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return [];
    const semuaKunci = new Set();
    arr.forEach(item => Object.keys(item).forEach(k => semuaKunci.add(k)));
    const daftarKunci = Array.from(semuaKunci);
    return arr.map(item => {
        const obj = {};
        daftarKunci.forEach(k => { obj[k] = item[k] === undefined ? null : item[k]; });
        return obj;
    });
};


/* HMR_FIELD_PATCH_QUEUE_V2 */
const HMR_FIELD_PATCH_KEY = "hmr_pending_field_patches_v1";
const HMR_SYNC_CONFLICT_KEY = "hmr_sync_conflicts_v1";
function _hmrFmtInPostgrest(arr) {
  return arr.map(function (id) {
    const str = String(id);
    if (/^\d+$/.test(str)) return str;
    return encodeURIComponent("\"" + str.replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\"");
  }).join(",");
}
function _hmrIdKeysFlex(idVal) {
  const out = [idVal];
  const str = String(idVal);
  if (!out.includes(str)) out.push(str);
  const num = Number(idVal);
  if (Number.isFinite(num) && str.trim() !== "" && !out.includes(num)) out.push(num);
  return out;
}
async function _hmrDeleteOrderFlex(idVal) {
  const keys = _hmrIdKeysFlex(idVal);
  await dbLokal.orders.where("id").anyOf(keys).delete().catch(function () {});
}
async function _hmrReplaceOrderFlex(winRow, expectedOrigUpd) {
  const keys = _hmrIdKeysFlex(winRow.id);
  const existing = await dbLokal.orders.where("id").anyOf(keys).toArray().catch(function () { return []; });
  if (expectedOrigUpd !== undefined && expectedOrigUpd !== null && expectedOrigUpd !== "") {
    const mismatch = existing.some(function (r) { return r && r.updated_at && String(r.updated_at) !== String(expectedOrigUpd); });
    if (mismatch) return false;
  }
  const num = Number(winRow.id);
  const cleanId = (Number.isFinite(num) && String(winRow.id).trim() !== "" && num > 0) ? num : winRow.id;
  const dupKeys = existing.filter(function (r) { return r && r.id !== cleanId; }).map(function (r) { return r.id; });
  if (dupKeys.length > 0) await dbLokal.orders.where("id").anyOf(dupKeys).delete().catch(function () {});
  const nextStatus = Number(winRow.syncstatus) === -1 ? -1 : 1;
  await dbLokal.orders.put(Object.assign({}, winRow, { id: cleanId, syncstatus: nextStatus }));
  return true;
}
function _hmrNilaiSama(a, b) {
  if (a === b) return true;
  const emptyA = (a === null || a === undefined || a === "");
  const emptyB = (b === null || b === undefined || b === "");
  if (emptyA && emptyB) return true;
  if (typeof a === "number" || typeof b === "number") {
    const na = Number(a), nb = Number(b);
    if (Number.isFinite(na) && Number.isFinite(nb) && na === nb) return true;
  }
  try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
}
function catatKonflikSync(info) {
  try {
    const arr = JSON.parse(localStorage.getItem(HMR_SYNC_CONFLICT_KEY) || "[]");
    const list = Array.isArray(arr) ? arr : [];
    list.push(Object.assign({ loggedAt: new Date().toISOString() }, info));
    localStorage.setItem(HMR_SYNC_CONFLICT_KEY, JSON.stringify(list.slice(-100)));
  } catch (e) {}
  try { console.warn("[HMR Konflik Sync]", info); } catch (e) {}
}
window.hmrGetSyncConflicts = function () {
  try {
    const arr = JSON.parse(localStorage.getItem(HMR_SYNC_CONFLICT_KEY) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
};
window.hmrClearSyncConflicts = function () {
  try { localStorage.removeItem(HMR_SYNC_CONFLICT_KEY); } catch (e) {}
};
function bacaAntreanFieldPatch() {
  try { return JSON.parse(localStorage.getItem(HMR_FIELD_PATCH_KEY) || "{}") || {}; } catch (e) { return {}; }
}
function simpanAntreanFieldPatch(idCust, field, nilai, waktuIso, rowIds) {
  try {
    const idStr = String(idCust || "").trim();
    if (!idStr || !field) return;
    const map = bacaAntreanFieldPatch();
    if (!map[idStr]) map[idStr] = { updated_at: waktuIso, fields: {}, fieldTimes: {}, rowIds: [] };
    if (!map[idStr].fields) map[idStr].fields = {};
    if (!map[idStr].fieldTimes) map[idStr].fieldTimes = {};
    map[idStr].fields[field] = nilai;
    map[idStr].fieldTimes[field] = waktuIso;
    map[idStr].updated_at = waktuIso;
    if (Array.isArray(rowIds) && rowIds.length > 0) {
      const merged = new Set((map[idStr].rowIds || []).map(String));
      rowIds.forEach(r => { if (r !== undefined && r !== null && r !== "") merged.add(String(r)); });
      map[idStr].rowIds = Array.from(merged);
    }
    localStorage.setItem(HMR_FIELD_PATCH_KEY, JSON.stringify(map));
  } catch (e) {}
}
function terapkanAntreanFieldPatchKeArray(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return rows;
  try {
    const map = bacaAntreanFieldPatch();
    const keys = Object.keys(map);
    if (keys.length === 0) return rows;
    rows.forEach(o => {
      if (!o) return;
      const cid = String(o.idcustomer || o.idCustomer || "").trim();
      let entry = cid ? map[cid] : null;
      if (!entry && o.id !== undefined && o.id !== null) {
        const oid = String(o.id);
        for (let i = 0; i < keys.length; i++) {
          const e = map[keys[i]];
          if (e && Array.isArray(e.rowIds) && e.rowIds.includes(oid)) { entry = e; break; }
        }
      }
      if (entry && entry.fields) {
        Object.assign(o, entry.fields);
        if (entry.updated_at && (!o.updated_at || Date.parse(entry.updated_at) > Date.parse(o.updated_at))) {
          o.updated_at = entry.updated_at;
        }
      }
    });
  } catch (e) {}
  return rows;
}
function hapusAntreanFieldPatch(idCust, fieldOpsional, expectedTimeIso) {
  try {
    const idStr = String(idCust || "").trim();
    const map = bacaAntreanFieldPatch();
    if (!map[idStr]) return;
    const expMs = expectedTimeIso ? new Date(expectedTimeIso).getTime() : 0;
    if (fieldOpsional && map[idStr].fields) {
      const curT = (map[idStr].fieldTimes && map[idStr].fieldTimes[fieldOpsional]) || "";
      const curMs = curT ? new Date(curT).getTime() : 0;
      if (expMs > 0 && curMs > expMs) return;
      delete map[idStr].fields[fieldOpsional];
      if (map[idStr].fieldTimes) delete map[idStr].fieldTimes[fieldOpsional];
      if (Object.keys(map[idStr].fields).length === 0) delete map[idStr];
    } else {
      const curAllMs = map[idStr].updated_at ? new Date(map[idStr].updated_at).getTime() : 0;
      if (expMs > 0 && curAllMs > expMs) return;
      delete map[idStr];
    }
    localStorage.setItem(HMR_FIELD_PATCH_KEY, JSON.stringify(map));
  } catch (e) {}
}
async function kirimAntreanFieldPatch() {
  const map = bacaAntreanFieldPatch();
  const ids = Object.keys(map);
  if (ids.length === 0) return;
  let adaYangTerkirim = false;
  const hdrAuth = { "apikey": SUPABASE_KEY, "Authorization": "Bearer " + SUPABASE_KEY };
  const hdrPatch = Object.assign({ "Content-Type": "application/json", "Prefer": "return=representation" }, hdrAuth);
  for (const idStr of ids) {
    const entry = map[idStr];
    if (!entry || !entry.fields || Object.keys(entry.fields).length === 0) {
      hapusAntreanFieldPatch(idStr, null, entry && entry.updated_at);
      continue;
    }
    const fieldKeys = Object.keys(entry.fields).filter(function (k) { return /^[a-zA-Z0-9_]+$/.test(k); });
    if (fieldKeys.length === 0) continue;
    const fieldsSnap = Object.assign({}, entry.fields);
    const timesSnap = Object.assign({}, entry.fieldTimes || {});
    const fallbackTime = entry.updated_at || "";
    try {
      const selCols = ["id", "updated_at", "syncstatus"].concat(fieldKeys).join(",");
      const chkUrl = SUPABASE_URL + "/rest/v1/orders?select=" + selCols + "&idcustomer=eq." + encodeURIComponent(idStr) + "&or=(syncstatus.is.null,syncstatus.neq.-1)&order=updated_at.desc&limit=200";
      const chkRes = await fetchDenganTimeout(chkUrl, { headers: hdrAuth }, 8000);
      if (!chkRes) continue;
      if (chkRes.status === 401 || chkRes.status === 403 || chkRes.status === 429) break;
      if (!chkRes.ok) continue;
      let srvRows = await chkRes.json().catch(function () { return null; });
      if ((!Array.isArray(srvRows) || srvRows.length === 0) && Array.isArray(entry.rowIds) && entry.rowIds.length > 0) {
        const numChkIds = entry.rowIds.map(x => Number(x)).filter(n => Number.isFinite(n) && n > 0);
        if (numChkIds.length > 0) {
          const chkById = await fetchDenganTimeout(SUPABASE_URL + "/rest/v1/orders?select=" + selCols + "&id=in.(" + numChkIds.join(",") + ")&or=(syncstatus.is.null,syncstatus.neq.-1)", { headers: hdrAuth }, 8000);
          if (chkById && chkById.ok) srvRows = await chkById.json().catch(function () { return null; });
        }
      }
      if (!Array.isArray(srvRows) || srvRows.length === 0) continue;
      let maxSrvRaw = "", maxSrvMs = 0;
      srvRows.forEach(function (sr) {
        const rt = sr.updated_at || "";
        const ms = rt ? (new Date(rt).getTime() || 0) : 0;
        if (ms >= maxSrvMs) { maxSrvMs = ms; maxSrvRaw = rt; }
      });
      const validFields = [];
      const winFieldPatch = {};
      let maxValidMs = 0;
      for (const fk of fieldKeys) {
        const fTime = timesSnap[fk] || fallbackTime;
        const fMs = fTime ? (new Date(fTime).getTime() || 0) : 0;
        const semuaSama = srvRows.every(function (sr) { return _hmrNilaiSama(sr[fk], fieldsSnap[fk]); });
        if (semuaSama) {
          hapusAntreanFieldPatch(idStr, fk, fTime);
          continue;
        }
        if (maxSrvMs > fMs && (fMs > 0 || maxSrvMs > 0)) {
          catatKonflikSync({
            jenis: "field_patch", idcustomer: idStr, field: fk,
            localValue: fieldsSnap[fk], serverValue: srvRows[0][fk],
            localUpdatedAt: fTime, serverUpdatedAt: maxSrvRaw
          });
          winFieldPatch[fk] = srvRows[0][fk];
          hapusAntreanFieldPatch(idStr, fk, fTime);
        } else {
          validFields.push(fk);
          if (fMs > maxValidMs) maxValidMs = fMs;
        }
      }
      if (Object.keys(winFieldPatch).length > 0) {
        winFieldPatch.updated_at = maxSrvRaw;
        winFieldPatch.syncstatus = 1;
        const cocokC = function (o) { return o && String(o.idcustomer || o.idCustomer || "").trim() === idStr; };
        if (typeof orderData !== "undefined" && Array.isArray(orderData)) {
          orderData.forEach(function (o) { if (cocokC(o) && Number(o.syncstatus) !== -1) Object.assign(o, winFieldPatch); });
        }
        if (typeof dbLokal !== "undefined" && dbLokal.orders) {
          await dbLokal.orders.where("idcustomer").equals(idStr).modify(function (o) {
            const lm = o.updated_at ? (new Date(o.updated_at).getTime() || 0) : 0;
            if (Number(o.syncstatus) !== -1 && lm <= maxSrvMs) Object.assign(o, winFieldPatch);
          }).catch(function () {});
        }
      }
      if (validFields.length === 0) continue;
      const sendIso = new Date(Math.max(Date.now(), maxSrvMs + 1, maxValidMs)).toISOString();
      const body = { updated_at: sendIso };
      for (const fk of validFields) body[fk] = fieldsSnap[fk];
      const cond = maxSrvRaw ? ("&updated_at=lte." + encodeURIComponent(maxSrvRaw)) : "";
      const patchUrl = SUPABASE_URL + "/rest/v1/orders?idcustomer=eq." + encodeURIComponent(idStr) + "&or=(syncstatus.is.null,syncstatus.neq.-1)" + cond;
      let updatedRows = [];
      const res = await fetchDenganTimeout(patchUrl, {
        method: "PATCH",
        headers: hdrPatch,
        body: JSON.stringify(body)
      }, 8000);
      if (!res) continue;
      if (res.status === 401 || res.status === 403 || res.status === 429) break;
      if (res.ok) {
        updatedRows = await res.json().catch(function () { return []; });
      }
      // Jangan kirim fallback unconditional PATCH ?id=in.(...) jika CAS (updated_at=lte) mengembalikan 0 baris:
      // 0 baris berarti admin lain baru mengubah baris ini di cloud -> biarkan pull sync berikutnya menarik & mengevaluasi ulang.
      if (Array.isArray(updatedRows) && updatedRows.length > 0) {
        adaYangTerkirim = true;
        for (const fk of validFields) {
          hapusAntreanFieldPatch(idStr, fk, timesSnap[fk] || fallbackTime);
        }
        try {
          if (typeof dbLokal !== "undefined" && dbLokal.orders) {
            const normRows = updatedRows.map(r => Object.assign({}, r, { id: Number(r.id) || r.id, syncstatus: 1 }));
            await dbLokal.orders.bulkPut(normRows);
          }
        } catch (eDb) {}
      }
    } catch (e) {}
  }
  if (adaYangTerkirim) _hmrInvalidateCacheDanSegarkan('orders');
}

const HMR_ORDER_VAULT_KEY = "hmr_pending_orders_vault_v1";

function bacaVaultOrderPending() {
    try {
        const raw = localStorage.getItem(HMR_ORDER_VAULT_KEY);
        const obj = raw ? JSON.parse(raw) : {};
        return (obj && typeof obj === "object" && !Array.isArray(obj)) ? obj : {};
    } catch (e) { return {}; }
}

function simpanVaultOrderPending(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return;
    try {
        const vault = bacaVaultOrderPending();
        rows.forEach(r => {
            if (r && r.id !== undefined && r.id !== null) {
                vault[String(r.id)] = Object.assign({}, r, { syncstatus: 0 });
            }
        });
        localStorage.setItem(HMR_ORDER_VAULT_KEY, JSON.stringify(vault));
    } catch (e) {}
}

function hapusVaultOrderPending(ids) {
    if (!Array.isArray(ids) || ids.length === 0) return;
    try {
        const vault = bacaVaultOrderPending();
        let berubah = false;
        ids.forEach(id => {
            const k = String(id);
            if (Object.prototype.hasOwnProperty.call(vault, k)) {
                delete vault[k];
                berubah = true;
            }
        });
        if (berubah) localStorage.setItem(HMR_ORDER_VAULT_KEY, JSON.stringify(vault));
    } catch (e) {}
}

window.__simpanVaultOrderPending = simpanVaultOrderPending;
window.__hapusVaultOrderPending = hapusVaultOrderPending;

async function pulihkanVaultOrderKeLokal() {
    const vault = bacaVaultOrderPending();
    const keys = Object.keys(vault);
    if (keys.length === 0) return;
    const toRestore = [];
    const toClean = [];
    const mapLokal = new Map();
    if (typeof dbLokal !== "undefined" && dbLokal.orders) {
        try {
            if (!dbLokal.isOpen()) await dbLokal.open();
            const numKeys = keys.map(k => Number(k)).filter(n => Number.isFinite(n));
            const existing = await dbLokal.orders.where("id").anyOf([...keys, ...numKeys]).toArray();
            existing.forEach(r => mapLokal.set(String(r.id), r));
        } catch (e) {}
    }
    keys.forEach(k => {
        const item = vault[k];
        if (!item || isOrderDihapusMemori(item)) {
            toClean.push(k);
            return;
        }
        const lok = mapLokal.get(k);
        if (lok) {
            if (lok.syncstatus === -1 || String(lok.syncstatus) === "-1") {
                toClean.push(k);
                return;
            }
            const tVault = Date.parse(item.updated_at || "") || 0;
            const tLok = Date.parse(lok.updated_at || "") || 0;
            if (lok.syncstatus === 1 && tLok >= tVault) {
                toClean.push(k);
                return;
            }
            if ((lok.syncstatus === 0 || String(lok.syncstatus) === "0") && tLok >= tVault) {
                return;
            }
        }
        toRestore.push(Object.assign({}, item, { syncstatus: 0 }));
    });
    if (toClean.length > 0) hapusVaultOrderPending(toClean);
    if (toRestore.length > 0 && typeof dbLokal !== "undefined" && dbLokal.orders) {
        try {
            if (!dbLokal.isOpen()) await dbLokal.open();
            await dbLokal.orders.bulkPut(toRestore);
        } catch (e) {}
    }
}

function perbaruiVaultOrderPembayaran(idCustomer, patchObj, hapusJikaAda) {
    const idStr = String(idCustomer || "").trim();
    if (!idStr) return;
    try {
        const vault = bacaVaultOrderPending();
        let berubah = false;
        Object.keys(vault).forEach(k => {
            const it = vault[k];
            if (it && String(it.idcustomer || it.idCustomer || "").trim() === idStr) {
                if (hapusJikaAda) delete vault[k];
                else vault[k] = Object.assign({}, it, patchObj);
                berubah = true;
            }
        });
        if (berubah) localStorage.setItem(HMR_ORDER_VAULT_KEY, JSON.stringify(vault));
    } catch (e) {}
}
window.__perbaruiVaultOrderPembayaran = perbaruiVaultOrderPembayaran;

function isOrderDihapusMemori(o) {
    if (!o) return true;
    if (o.syncstatus === -1 || o.isarchived === true || o.isArchived === true) return true;
    if (window.__hmrDeletedOrderIds && window.__hmrDeletedOrderIds.has(String(o.id))) return true;
    const cid = String(o.idcustomer || o.idCustomer || "").trim();
    if (cid && window.__hmrDeletedCustomerIds && window.__hmrDeletedCustomerIds.has(cid)) return true;
    return false;
}

window.DatabaseAPI = {
    getAllData: async function(onSuccess, onFailure) {
        // 1. RENDER LOKAL TERLEBIH DAHULU (BENTENG OFFLINE)
        let __localReadFailed = false;
        let __localDataKosong = false;
        try {
            const __pt = (typeof window !== 'undefined' && window.__hmrPageTables) ? window.__hmrPageTables : null;
            const _getShared = () => {
                try {
                    const topWin = window.top || window;
                    if (!topWin.__hmrSharedCache) topWin.__hmrSharedCache = { master: null, orders: null, pembukuan: null, ts: {} };
                    return topWin.__hmrSharedCache;
                } catch (e) { return null; }
            };
            const _sc = _getShared();
            const __skipLocalReadNow = Boolean(window.__hmrSkipLocalRenderInGetAllData);
            const __punyaDataSudahAda = Boolean(
                (_sc && ((Array.isArray(_sc.orders) && _sc.orders.length > 0) || (Array.isArray(_sc.master) && _sc.master.length > 0)))
                || (typeof orderData !== 'undefined' && Array.isArray(orderData) && orderData.length > 0)
                || (typeof masterData !== 'undefined' && Array.isArray(masterData) && masterData.length > 0)
                || (function () { try { return Number(localStorage.getItem('hmr_last_cloud_sync_ts') || 0) > 0; } catch (e) { return false; } })()
            );
            if (!(__skipLocalReadNow && __punyaDataSudahAda)) {
            const _isFresh = (k) => {
                const ttl = k === 'master' ? 3600000 : 300000;
                return _sc && Array.isArray(_sc[k]) && _sc[k].length > 0 && (Date.now() - ((_sc.ts && _sc.ts[k]) || 0) < ttl);
            };
            const _bacaLokalCepat = (fn, ms) => Promise.race([
                bacaDbLokalAman(fn).catch(() => null),
                new Promise(r => setTimeout(() => r(null), ms))
            ]);
            const _bacaBersama = (k, fn, ms) => {
                if (_isFresh(k)) return Promise.resolve(_sc[k]);
                try {
                    const topWin = window.top || window;
                    if (!topWin.__hmrSharedReads) topWin.__hmrSharedReads = {};
                    if (topWin.__hmrSharedReads[k]) return topWin.__hmrSharedReads[k];
                    const pr = _bacaLokalCepat(fn, ms).finally(() => {
                        try { if (topWin.__hmrSharedReads && topWin.__hmrSharedReads[k] === pr) delete topWin.__hmrSharedReads[k]; } catch (e) {}
                    });
                    topWin.__hmrSharedReads[k] = pr;
                    return pr;
                } catch (e) {
                    return _bacaLokalCepat(fn, ms);
                }
            };
            const [mRes, oRes, pRes] = await Promise.all([
                (!__pt || __pt.master !== false) ? _bacaBersama('master', () => dbLokal.master.toArray(), 12000) : Promise.resolve([]),
                (!__pt || __pt.orders !== false) ? _bacaBersama('orders', () => dbLokal.orders.toArray(), 12000) : Promise.resolve([]),
                (!__pt || __pt.pembukuan !== false) ? _bacaBersama('pembukuan', () => dbLokal.pembukuan.toArray(), 12000) : Promise.resolve([])
            ]);
            if (mRes === null || oRes === null || pRes === null) __localReadFailed = true;
            let localMasterRaw = Array.isArray(mRes) ? mRes : [];
            let localOrdersRaw = Array.isArray(oRes) ? oRes : [];
            let localPembukuanRaw = Array.isArray(pRes) ? pRes : [];
            if (_sc) {
                const nowTs = Date.now();
                if (localMasterRaw.length > 0) { _sc.master = localMasterRaw; _sc.ts.master = nowTs; }
                if (localOrdersRaw.length > 0) { _sc.orders = localOrdersRaw; _sc.ts.orders = nowTs; }
                if (localPembukuanRaw.length > 0) { _sc.pembukuan = localPembukuanRaw; _sc.ts.pembukuan = nowTs; }
            }

            let localMaster = localMasterRaw;
            let localOrders = terapkanAntreanFieldPatchKeArray(localOrdersRaw.filter(o => !isOrderDihapusMemori(o)));
            let localPembukuan = localPembukuanRaw;

            const butuhOrders = !__pt || __pt.orders !== false;
            const butuhMaster = !__pt || __pt.master !== false;
            const butuhBuku = !__pt || __pt.pembukuan !== false;
            __localDataKosong = (butuhOrders && localOrders.length === 0)
                || (butuhMaster && localMaster.length === 0)
                || (butuhBuku && localPembukuan.length === 0);

            localOrders.forEach(o => { o._wkt = o.tanggal ? new Date(o.tanggal).getTime() : 0; });
            localOrders.sort((a, b) => ((Number.isFinite(b._wkt) ? b._wkt : 0) === (Number.isFinite(a._wkt) ? a._wkt : 0) ? (Number(b.id) || 0) - (Number(a.id) || 0) : (Number.isFinite(b._wkt) ? b._wkt : 0) - (Number.isFinite(a._wkt) ? a._wkt : 0)));

            if (onSuccess && !(__localReadFailed && __localDataKosong && navigator.onLine)) {
                onSuccess({ master: localMaster, orders: localOrders, pembukuan: localPembukuan });
            }
            }
        } catch (e) {
            __localReadFailed = true;
            console.error("Gagal membaca database lokal:", e);
        }

        // 2. SINKRONISASI CLOUD 1 PINTU (TERPUSAT DI SHELL INDUK + ANTI-TUMPUK IFRAME PRELOAD)
        const __syncTopWin = (function () { try { return window.top || window; } catch (e) { return window; } })();
        const __isInsideShellFrame = (function () { try { return window.self !== window.top; } catch (e) { return false; } })();
        const __isPreloadFrame = __isInsideShellFrame && !window.__hmrFrameActivated && (typeof location !== 'undefined') && String(location.search || '').indexOf('preload=1') !== -1;
        const __isManualForceSync = Boolean(window.__hmrForceCloudSyncNow);
        window.__hmrForceCloudSyncNow = false;

        if (__isPreloadFrame && !__isManualForceSync && !__localReadFailed && !__localDataKosong) {
            return;
        }
        if (__syncTopWin.__hmrCloudSyncPromise && (Date.now() - (__syncTopWin.__hmrCloudSyncStartedAt || 0) < 60000)) {
            if (__isManualForceSync) {
                _hmrSetSyncStage("tunggu-sync-sebelumnya");
                await Promise.race([
                    __syncTopWin.__hmrCloudSyncPromise.catch(() => {}),
                    new Promise(r => setTimeout(r, 3000))
                ]);
            } else {
            await Promise.race([
                __syncTopWin.__hmrCloudSyncPromise.catch(() => {}),
                new Promise(r => setTimeout(r, 8000))
            ]);
            if ((__localReadFailed || __localDataKosong) && onSuccess) {
                try {
                    const __ptAfter = (typeof window !== 'undefined' && window.__hmrPageTables) ? window.__hmrPageTables : null;
                    if (!__syncTopWin.__hmrSharedCache) __syncTopWin.__hmrSharedCache = { master: null, orders: null, pembukuan: null, ts: {} };
                    const scNow = __syncTopWin.__hmrSharedCache;
                    let mNow = Array.isArray(scNow.master) && scNow.master.length > 0 ? scNow.master : [];
                    let oNow = Array.isArray(scNow.orders) && scNow.orders.length > 0 ? scNow.orders : [];
                    let pNow = Array.isArray(scNow.pembukuan) && scNow.pembukuan.length > 0 ? scNow.pembukuan : [];
                    if (oNow.length === 0 && (!__ptAfter || __ptAfter.orders !== false)) {
                        oNow = await bacaDbLokalAman(() => dbLokal.orders.toArray()).catch(() => []);
                        if (oNow.length > 0) { scNow.orders = oNow; if (!scNow.ts) scNow.ts = {}; scNow.ts.orders = Date.now(); }
                    }
                    if (mNow.length === 0 && (!__ptAfter || __ptAfter.master !== false)) {
                        mNow = await bacaDbLokalAman(() => dbLokal.master.toArray()).catch(() => []);
                        if (mNow.length > 0) { scNow.master = mNow; if (!scNow.ts) scNow.ts = {}; scNow.ts.master = Date.now(); }
                    }
                    if (pNow.length === 0 && (!__ptAfter || __ptAfter.pembukuan !== false)) {
                        pNow = await bacaDbLokalAman(() => dbLokal.pembukuan.toArray()).catch(() => []);
                        if (pNow.length > 0) { scNow.pembukuan = pNow; if (!scNow.ts) scNow.ts = {}; scNow.ts.pembukuan = Date.now(); }
                    }
                    if (oNow.length > 0 || mNow.length > 0 || pNow.length > 0) {
                        onSuccess({
                            master: mNow,
                            orders: terapkanAntreanFieldPatchKeArray(oNow.filter(o => !isOrderDihapusMemori(o))),
                            pembukuan: pNow
                        });
                    }
                } catch (e) {}
            }
            return;
            }
        }
        try {
            const lastGlobalSync = Number(localStorage.getItem('hmr_last_cloud_sync_ts') || 0);
            if (__isInsideShellFrame && !__localReadFailed && !__localDataKosong && !__isManualForceSync && lastGlobalSync > 0 && (Date.now() - lastGlobalSync) < 45000) {
                if (navigator.onLine && typeof this.syncOfflineData === 'function') {
                    this.syncOfflineData().catch(() => {});
                }
                return;
            }
        } catch (e) {}
        const __myCloudToken = {};
        let __myCloudFinished = false;
        __syncTopWin.__hmrCloudSyncToken = __myCloudToken;
        __syncTopWin.__hmrCloudSyncStartedAt = Date.now();
        const __myCloudPromise = (async () => {
        try {
            if (!navigator.onLine) return;
            _hmrSetSyncStage("cek-internet");
            const isOnline = await cekInternetAktif();
            if (!isOnline) {
                if (__localReadFailed && __localDataKosong && onSuccess) {
                    onSuccess({ master: [], orders: [], pembukuan: [] });
                }
                return;
            }

            await Promise.race([
                pulihkanVaultOrderKeLokal().catch(() => {}),
                new Promise(r => setTimeout(r, 2000))
            ]);
            if (window.__hmrSkipPushInGetAllDataUntil && Date.now() < window.__hmrSkipPushInGetAllDataUntil) {
                window.__hmrSkipPushInGetAllDataUntil = 0;
            } else {
                await this.syncOfflineData();
            }

            let __masterBerubahDiSyncIni = false;
            const segarkanLayarDariLokal = async (panggilGlobal = false) => {
                const __ptL = (typeof window !== 'undefined' && window.__hmrPageTables) ? window.__hmrPageTables : null;
                let fMaster = [];
                if (!__ptL || __ptL.master !== false) {
                    const __scM = (function () { try { return (window.top || window).__hmrSharedCache; } catch (e) { return null; } })();
                    const __cachedMaster = (__scM && Array.isArray(__scM.master) && __scM.master.length > 0) ? __scM.master : null;
                    fMaster = (!__masterBerubahDiSyncIni && __cachedMaster) ? __cachedMaster : await dbLokal.master.toArray();
                }
                let fOrders = (!__ptL || __ptL.orders !== false) ? terapkanAntreanFieldPatchKeArray((await dbLokal.orders.toArray()).filter(o => !isOrderDihapusMemori(o))) : [];
                if (window.__hmrRecentOrdersMap && window.__hmrRecentOrdersMap.size > 0) {
                    const sudahAdaIds = new Set(fOrders.map(o => String(o.id)));
                    const batasUmur = Date.now() - 600000;
                    for (const [k, rec] of window.__hmrRecentOrdersMap.entries()) {
                        if (!rec || (rec._savedAt && rec._savedAt < batasUmur)) {
                            window.__hmrRecentOrdersMap.delete(k);
                            continue;
                        }
                        if (!sudahAdaIds.has(String(rec.id)) && !isOrderDihapusMemori(rec)) {
                            fOrders.unshift(rec);
                            sudahAdaIds.add(String(rec.id));
                        }
                    }
                }
                let fPembukuan = (!__ptL || __ptL.pembukuan !== false) ? await dbLokal.pembukuan.toArray() : [];
                fOrders.forEach(o => { o._wkt = o.tanggal ? new Date(o.tanggal).getTime() : 0; });
                fOrders.sort((a, b) => ((Number.isFinite(b._wkt) ? b._wkt : 0) === (Number.isFinite(a._wkt) ? a._wkt : 0) ? (Number(b.id) || 0) - (Number(a.id) || 0) : (Number.isFinite(b._wkt) ? b._wkt : 0) - (Number.isFinite(a._wkt) ? a._wkt : 0)));
                const paket = { master: fMaster, orders: fOrders, pembukuan: fPembukuan };
                try {
                    const topUp = window.top || window;
                    if (!topUp.__hmrSharedCache) topUp.__hmrSharedCache = { master: null, orders: null, pembukuan: null, ts: {} };
                    const scUp = topUp.__hmrSharedCache;
                    const nowUp = Date.now();
                    if ((!__ptL || __ptL.master !== false) && fMaster.length > 0) { scUp.master = fMaster; scUp.ts.master = nowUp; }
                    if ((!__ptL || __ptL.orders !== false) && fOrders.length > 0) { scUp.orders = fOrders; scUp.ts.orders = nowUp; }
                    if ((!__ptL || __ptL.pembukuan !== false) && fPembukuan.length > 0) { scUp.pembukuan = fPembukuan; scUp.ts.pembukuan = nowUp; }
                } catch (e) {}
                if (onSuccess) onSuccess(paket);
                if (panggilGlobal && typeof window.segarkanTampilanSemuaHalaman === 'function') {
                    window.segarkanTampilanSemuaHalaman(paket);
                }
                if (panggilGlobal && !__isInsideShellFrame && fOrders.length > 0) {
                    try {
                        document.querySelectorAll('iframe.hmr-shell-iframe').forEach(fr => {
                            try {
                                const cw = fr && fr.contentWindow;
                                const kFr = fr.dataset ? fr.dataset.hmrKey : '';
                                if (!cw || (kFr !== 'slip' && kFr !== 'rekap')) return;
                                if ((!Array.isArray(cw.orderData) || cw.orderData.length === 0) && typeof cw.segarkanTampilanSemuaHalaman === 'function') {
                                    cw.segarkanTampilanSemuaHalaman(paket);
                                }
                            } catch (eFrPush) {}
                        });
                    } catch (eAllPush) {}
                }
            };

            // === MIGRASI OTOMATIS 1x: TARIK & COCOKKAN SEMUA DATA LAMA TANPA INPUT BARU ===
            const _hmrCountCepat = (tbl, fallbackVal) => Promise.race([
                tbl.count().catch(() => fallbackVal),
                new Promise(r => setTimeout(() => r(fallbackVal), 2000))
            ]);
            const _hmrMetaGetCepat = (key) => Promise.race([
                dbLokal.metadata.get(key).catch(() => null),
                new Promise(r => setTimeout(() => r(null), 2000))
            ]);
            const __punyaRiwayatSync = (function () { try { return Number(localStorage.getItem('hmr_last_cloud_sync_ts') || 0) > 0; } catch (e) { return false; } })();
            const __maxLookbackHari = Number(window.__hmrForceDeltaMaxDays) || 0;
            const __isFastDeltaModal = __maxLookbackHari > 0;
            const __customOverlapMs = Number(window.__hmrAutoPollOverlapMs) || 0;
            const __topWinOv = (function () { try { return window.top || window; } catch (e) { return window; } })();
            const __rtAktifOv = Boolean(__topWinOv && __topWinOv.__hmrRealtimeConnected);
            const __reconnectOvMs = (__topWinOv && __topWinOv.__hmrReconnectOverlapUntil && Date.now() < __topWinOv.__hmrReconnectOverlapUntil)
                ? (Number(__topWinOv.__hmrReconnectOverlapMs) || 0)
                : 0;
            // Hemat egress: overlap rutin 3 menit saat Realtime aktif, 5 menit saat fallback, atau jendela besar khusus pasca-offline lama
            const __defaultOverlapMs = __reconnectOvMs > 0 ? __reconnectOvMs : (__rtAktifOv ? 180000 : 300000);
            const __overlapDeltaMs = __isFastDeltaModal ? 900000 : (__customOverlapMs > 0 ? __customOverlapMs : __defaultOverlapMs);
            const __fetchCloudOpts = __isFastDeltaModal ? { timeoutMs: 9000 } : { timeoutMs: 25000 };
            const __fetchCloudRetry = __isFastDeltaModal ? 1 : 2;
            const __batasMinMs = __maxLookbackHari > 0 ? (Date.now() - __maxLookbackHari * 86400000) : 0;
            const __localOrderCnt = __maxLookbackHari > 0 ? await _hmrCountCepat(dbLokal.orders, __punyaRiwayatSync ? 1 : 0) : 0;
            const __skipFullReconcile = __maxLookbackHari > 0 && __localOrderCnt > 0;
            const flagReconcileLama = (await _hmrMetaGetCepat("full_reconcile_20261216_v1"))?.value;
            const butuhReconcilePenuh = !flagReconcileLama && !__skipFullReconcile && __maxLookbackHari === 0;
            _hmrSetSyncStage("tarik-orders");
            if (butuhReconcilePenuh) {
                await dbLokal.metadata.bulkPut([
                    { key: "last_sync_order", value: "" },
                    { key: "last_sync_pembukuan", value: "1970-01-01T00:00:00Z" },
                    { key: "last_sync_setoran", value: "" },
                    { key: "last_sync_master", value: "1970-01-01T00:00:00Z" }
                ]);
            }

            window.__hmrLastCommittedSyncDelta = { orders: 0, master: 0, pembukuan: 0, ts: Date.now() };
            let cloudOrders = [];
            let orderGagalBatch = false;
            let cloudPembukuan = [];
            let cloudSetoranAll = [];
            let setoranGagal = false;
            let cloudMaster = [];
            let masterDariGithub = false;

            const jalankanTarikOrders = async () => {
                // --- A. PRIORITAS #1: SINKRONISASI ORDER (TERBARU DULUAN / DESC!) ---
                const lastSyncOrderRaw = (await _hmrMetaGetCepat("last_sync_order"))?.value || "";
                const lastSyncMs = lastSyncOrderRaw ? new Date(lastSyncOrderRaw).getTime() : 0;
                const __useCapOrder = __maxLookbackHari > 0 && __localOrderCnt > 0;
                const isFullSyncOrder = !__useCapOrder && (!lastSyncOrderRaw || !Number.isFinite(lastSyncMs) || lastSyncMs <= 86400000);
                const __rawOrderMs = (Number.isFinite(lastSyncMs) && lastSyncMs > 86400000) ? (lastSyncMs - __overlapDeltaMs) : __batasMinMs;
                const batasOrderIso = isFullSyncOrder
                    ? ""
                    : new Date(__useCapOrder ? Math.max(__rawOrderMs, __batasMinMs) : __rawOrderMs).toISOString();

                const BATCH_SIZE = 500;
                let offsetOrder = 0;
                let keepFetchingOrder = true;
                let maxOrderMs = lastSyncMs || 0;

                while (keepFetchingOrder) {
                    const filterQuery = isFullSyncOrder
                        ? "syncstatus=neq.-1&isarchived=eq.false"
                        : `updated_at=gte.${encodeURIComponent(batasOrderIso)}`;
                    const ep = `/rest/v1/orders?select=*&${filterQuery}&order=updated_at.desc,id.asc&limit=${BATCH_SIZE}&offset=${offsetOrder}`;
                    const batch = await supabaseFetchRetry(ep, __fetchCloudOpts, __fetchCloudRetry);

                    if (batch === null) {
                        orderGagalBatch = true;
                        keepFetchingOrder = false;
                        break;
                    }
                    if (batch.length === 0) {
                        keepFetchingOrder = false;
                        break;
                    }

                    cloudOrders = cloudOrders.concat(batch);

                    // Simpan batch ini langsung ke lokal agar orderan hari ini (batch pertama) LANGSUNG MUNCUL!
                    const mapOrderLokal = await _hmrBacaMapByIds(dbLokal.orders, batch);
                    const dataAktif = batch.filter(o => o.syncstatus !== -1);
                    const dataDihapusPusat = batch.filter(o => o.syncstatus === -1);

                    if (dataAktif.length > 0) {
                        const toPutOrders = dataAktif.filter(co => {
                            const lo = mapOrderLokal.get(String(co.id));
                            if (!lo) return true;
                            if (lo.syncstatus === -1 || String(lo.syncstatus) === "-1") return false;
                            const tCloud = Date.parse(co.updated_at || "") || 0;
                            const tLokal = Date.parse(lo.updated_at || "") || 0;
                            const bedaBayar = hmrAdaBedaPembayaranOrder(co, lo);
                            if (lo.syncstatus === 0 || String(lo.syncstatus) === "0") {
                                // Jangan pernah timpa perubahan lokal yang belum tersinkron ke awan
                                return false;
                            }
                            if (tCloud > tLokal) return true;
                            if (tCloud === tLokal && (bedaBayar || hmrSkorAudit(co.riwayat_pembayaran) > hmrSkorAudit(lo.riwayat_pembayaran))) {
                                const lenC = hmrHitungPanjangBayar(co.riwayat_pembayaran);
                                const lenL = hmrHitungPanjangBayar(lo.riwayat_pembayaran);
                                return lenC > lenL || (lenC === lenL && hmrSkorAudit(co.riwayat_pembayaran) > hmrSkorAudit(lo.riwayat_pembayaran));
                            }
                            return false;
                        });
                        if (toPutOrders.length > 0) {
                            const normalizedPut = toPutOrders.map(o => {
                                const lo = mapOrderLokal.get(String(o.id));
                                const mergedRwy = lo ? hmrGabungRiwayatSync(o, lo) : o.riwayat_pembayaran;
                                return { ...o, riwayat_pembayaran: mergedRwy, syncstatus: 1 };
                            });
                            await hmrBersihkanDuplikatIdOrder(normalizedPut);
                            await dbLokal.orders.bulkPut(normalizedPut);
                            if (window.__hmrLastCommittedSyncDelta) window.__hmrLastCommittedSyncDelta.orders += normalizedPut.length;
                            // Batch > 0 tidak memicu full-table re-render berulang; render final dijalankan sekali di akhir sync
                        }
                    }
                    if (dataDihapusPusat.length > 0) {
                        const idsToDel = [];
                        dataDihapusPusat.forEach(o => {
                            if (o && o.id !== undefined && o.id !== null) {
                                idsToDel.push(o.id, String(o.id));
                                const n = Number(o.id);
                                if (Number.isFinite(n)) idsToDel.push(n);
                            }
                        });
                        if (idsToDel.length > 0) {
                            await dbLokal.orders.where('id').anyOf(idsToDel).delete();
                            hapusVaultOrderPending(dataDihapusPusat.map(o => o.id));
                        }
                    }

                    batch.forEach(p => {
                        const t = new Date(p.updated_at || 0).getTime();
                        if (Number.isFinite(t) && t > maxOrderMs) maxOrderMs = t;
                    });

                    // Segarkan layar SEGERA setelah batch pertama HANYA jika ada perubahan data (non-paralel)
                    if (!__isFastDeltaModal && offsetOrder === 0 && (dataAktif.length > 0 || dataDihapusPusat.length > 0)) {
                        await segarkanLayarDariLokal(true);
                    }

                    if (batch.length < BATCH_SIZE) {
                        keepFetchingOrder = false;
                    } else {
                        offsetOrder += BATCH_SIZE;
                    }
                }

                // Jika tarik penuh selesai 100% tanpa gagal, bersihkan order lokal lama yang sudah diarsip/dihapus di server
                if (isFullSyncOrder && !orderGagalBatch && cloudOrders.length > 0) {
                    const setIdAktifCloud = new Set(cloudOrders.map(o => String(o.id)));
                    const semuaLokal = await dbLokal.orders.toArray();
                    const batasAmanMs = Date.now() - 600000;
                    const idUsang = semuaLokal
                        .filter(lo => {
                            if (lo.syncstatus !== 1 || setIdAktifCloud.has(String(lo.id))) return false;
                            if (window.__hmrRecentOrdersMap && window.__hmrRecentOrdersMap.has(String(lo.id))) return false;
                            const tUpd = new Date(lo.updated_at || lo.tanggal || 0).getTime();
                            if (Number.isFinite(tUpd) && tUpd > batasAmanMs) return false;
                            return true;
                        })
                        .map(lo => lo.id);
                    if (idUsang.length > 0) {
                        await dbLokal.orders.where('id').anyOf(idUsang).delete();
                    }
                } else if (!orderGagalBatch && !__useCapOrder && (!window.__lastOrderIdReconcile || Date.now() - window.__lastOrderIdReconcile > 120000)) {
                    _hmrSetSyncStage("reconcile-id-orders");
                    try {
                        const activeCloudIds = new Set();
                        let offId = 0;
                        let okIdFetch = true;
                        while (true) {
                            const batchIds = await supabaseFetchRetry(`/rest/v1/orders?select=id&syncstatus=neq.-1&isarchived=eq.false&order=id.asc&limit=1000&offset=${offId}`, {}, 1);
                            if (!Array.isArray(batchIds)) { okIdFetch = false; break; }
                            batchIds.forEach(r => { if (r && r.id !== undefined && r.id !== null) activeCloudIds.add(String(r.id)); });
                            if (batchIds.length < 1000) break;
                            offId += 1000;
                        }
                        if (okIdFetch && activeCloudIds.size > 0) {
                            window.__lastOrderIdReconcile = Date.now();
                            const semuaLokalInc = await dbLokal.orders.toArray();
                            const batasAmanInc = Date.now() - 600000;
                            const idUsangInc = semuaLokalInc
                                .filter(lo => {
                                    if (lo.syncstatus !== 1 || activeCloudIds.has(String(lo.id))) return false;
                                    if (window.__hmrRecentOrdersMap && window.__hmrRecentOrdersMap.has(String(lo.id))) return false;
                                    const tUpd = new Date(lo.updated_at || lo.tanggal || 0).getTime();
                                    if (Number.isFinite(tUpd) && tUpd > batasAmanInc) return false;
                                    return true;
                                })
                                .map(lo => lo.id);
                            if (idUsangInc.length > 0) {
                                await dbLokal.orders.where('id').anyOf(idUsangInc).delete();
                                await segarkanLayarDariLokal(true);
                            }
                        }
                    } catch (eRecId) {}
                }

                if (!orderGagalBatch && maxOrderMs > 0) {
                    await dbLokal.metadata.put({ key: "last_sync_order", value: new Date(maxOrderMs).toISOString() });
                } else if (orderGagalBatch && typeof showToast === 'function') {
                    showToast("⚠️ Sebagian data order gagal ditarik karena koneksi lambat. Coba tarik ulang saat sinyal stabil.");
                }
            };

            const jalankanTarikPembukuan = async () => {
                // --- B. SINKRONISASI PEMBUKUAN ---
                if (!__isFastDeltaModal) _hmrSetSyncStage("tarik-pembukuan");
                const lastSyncPembukuan = (await _hmrMetaGetCepat("last_sync_pembukuan"))?.value || "1970-01-01T00:00:00Z";
                const lastSyncBukuMs = new Date(lastSyncPembukuan).getTime();
                const __localBukuCnt = __maxLookbackHari > 0 ? await _hmrCountCepat(dbLokal.pembukuan, __punyaRiwayatSync ? 1 : 0) : 0;
                const __useCapBuku = __maxLookbackHari > 0 && __localBukuCnt > 0;
                const __rawBukuMs = (Number.isFinite(lastSyncBukuMs) && lastSyncBukuMs > 86400000) ? (lastSyncBukuMs - __overlapDeltaMs) : 0;
                const batasPembukuanIso = __rawBukuMs > 0
                    ? new Date(__useCapBuku ? Math.max(__rawBukuMs, __batasMinMs) : __rawBukuMs).toISOString()
                    : (__useCapBuku ? new Date(__batasMinMs).toISOString() : lastSyncPembukuan);
                /* HMR_PEMBUKUAN_PAGE_V1 */
                const BUKU_BATCH = 500;
                let offsetBuku = 0;
                let bukuGagalBatch = false;
                while (true) {
                    const epBuku = "/rest/v1/pembukuan?select=*&updated_at=gt." + encodeURIComponent(batasPembukuanIso) + "&order=updated_at.asc,id.asc&limit=" + BUKU_BATCH + "&offset=" + offsetBuku;
                    const batchBuku = await supabaseFetchRetry(epBuku, __fetchCloudOpts, __fetchCloudRetry);
                    if (batchBuku === null) { bukuGagalBatch = true; break; }
                    if (!Array.isArray(batchBuku) || batchBuku.length === 0) break;
                    cloudPembukuan = cloudPembukuan.concat(batchBuku);
                    if (batchBuku.length < BUKU_BATCH) break;
                    offsetBuku += BUKU_BATCH;
                    if (offsetBuku >= 50000) { bukuGagalBatch = true; break; }
                }
                if (cloudPembukuan.length > 0) {
                    const mapBuku = new Map();
                    (await dbLokal.pembukuan.toArray()).forEach(l => mapBuku.set(String(l.id), l));
                    const toPutBuku = cloudPembukuan.filter(cb => {
                        const lb = mapBuku.get(String(cb.id));
                        if (!lb) return true;
                        if (lb.syncstatus === 0) return false;
                        return new Date(cb.updated_at || 0).getTime() > new Date(lb.updated_at || 0).getTime();
                    });
                    if (toPutBuku.length > 0) {
                        await dbLokal.pembukuan.bulkPut(toPutBuku);
                        if (window.__hmrLastCommittedSyncDelta) window.__hmrLastCommittedSyncDelta.pembukuan += toPutBuku.length;
                    }
                    if (!bukuGagalBatch) {
                        const maxPMs = cloudPembukuan.reduce((mx, p) => Math.max(mx, new Date(p.updated_at || 0).getTime() || 0), 0);
                        if (maxPMs > 0) await dbLokal.metadata.put({ key: "last_sync_pembukuan", value: new Date(maxPMs).toISOString() });
                    }
                }
            };

            const jalankanTarikSetoran = async () => {
                // --- C. SINKRONISASI SETORAN PUSAT (Pagination 1000/batch + Incremental + Anti-Timpa Lokal Pending) ---
                if (!__isFastDeltaModal) _hmrSetSyncStage("tarik-setoran");
                const lastSyncSetoranRaw = (await _hmrMetaGetCepat("last_sync_setoran"))?.value || "";
                const lastSyncSetMs = lastSyncSetoranRaw ? new Date(lastSyncSetoranRaw).getTime() : 0;
                const localSetoranCount = await _hmrCountCepat(dbLokal.setoran_pusat, __punyaRiwayatSync ? 1 : 0);
                const __useCapSet = __maxLookbackHari > 0 && localSetoranCount > 0;
                const isFullSetoran = !__useCapSet && (!lastSyncSetoranRaw || !Number.isFinite(lastSyncSetMs) || lastSyncSetMs <= 86400000 || localSetoranCount === 0);
                const __rawSetMs = (Number.isFinite(lastSyncSetMs) && lastSyncSetMs > 86400000) ? (lastSyncSetMs - __overlapDeltaMs) : __batasMinMs;
                const batasSetoranIso = isFullSetoran ? "" : new Date(__useCapSet ? Math.max(__rawSetMs, __batasMinMs) : __rawSetMs).toISOString();

                const SETORAN_BATCH = 1000;
                let offsetSetoran = 0;
                let keepFetchSetoran = true;
                let maxSetoranMs = lastSyncSetMs || 0;

                while (keepFetchSetoran) {
                    const filterSet = isFullSetoran ? "" : `&updated_at=gte.${encodeURIComponent(batasSetoranIso)}`;
                    const epSet = `/rest/v1/setoran_pusat?select=*${filterSet}&order=updated_at.desc,id.asc&limit=${SETORAN_BATCH}&offset=${offsetSetoran}`;
                    const batchSet = await supabaseFetchRetry(epSet, __fetchCloudOpts, __fetchCloudRetry);
                    if (batchSet === null) { setoranGagal = true; keepFetchSetoran = false; break; }
                    if (batchSet.length === 0) { keepFetchSetoran = false; break; }
                    cloudSetoranAll = cloudSetoranAll.concat(batchSet);
                    batchSet.forEach(s => {
                        const t = new Date(s.updated_at || 0).getTime();
                        if (Number.isFinite(t) && t > maxSetoranMs) maxSetoranMs = t;
                    });
                    if (batchSet.length < SETORAN_BATCH) keepFetchSetoran = false;
                    else offsetSetoran += SETORAN_BATCH;
                }

                if (cloudSetoranAll.length > 0) {
                    const mapSetLokal = await _hmrBacaMapByIds(dbLokal.setoran_pusat, cloudSetoranAll);
                    const toPutSetoran = [];
                    cloudSetoranAll.forEach(cs => {
                        const ls = mapSetLokal.get(String(cs.id));
                        if (!ls) {
                            toPutSetoran.push(Object.assign({}, cs, { syncstatus: 1 }));
                            return;
                        }
                        // Jangan pernah menimpa setoran lokal yang masih menunggu terkirim (syncstatus === 0)
                        if (ls.syncstatus === 0) return;
                        const tCloud = new Date(cs.updated_at || 0).getTime() || 0;
                        const tLokal = new Date(ls.updated_at || 0).getTime() || 0;
                        if (tCloud >= tLokal) {
                            toPutSetoran.push(Object.assign({}, cs, { syncstatus: 1 }));
                        }
                    });
                    if (toPutSetoran.length > 0) {
                        await dbLokal.setoran_pusat.bulkPut(toPutSetoran);
                    }
                    if (!setoranGagal && maxSetoranMs > 0) {
                        await dbLokal.metadata.put({ key: "last_sync_setoran", value: new Date(maxSetoranMs).toISOString() });
                    }
                }

                // Bangun ulang cache DataSetoranPusat hanya jika ada setoran berubah atau cache belum ada
                let __punyaCacheSetoran = false;
                try { __punyaCacheSetoran = Boolean(localStorage.getItem('DataSetoranPusat')); } catch (e) {}
                const semuaSetoranLokal = (cloudSetoranAll.length > 0 || !__punyaCacheSetoran)
                    ? await dbLokal.setoran_pusat.toArray()
                    : [];
                if (semuaSetoranLokal.length > 0) {
                    let memoriSetoran = {};
                    try { memoriSetoran = JSON.parse(localStorage.getItem('DataSetoranPusat')) || {}; } catch (e) { memoriSetoran = {}; }
                    semuaSetoranLokal.forEach(s => {
                        if (s && s.id) memoriSetoran[s.id] = Number(s.disetor) || 0;
                    });
                    try {
                        localStorage.setItem('DataSetoranPusat', JSON.stringify(memoriSetoran));
                        window.__hmrCacheSetoran = null;
                    } catch (e) {}
                }
            };

            const jalankanTarikMaster = async () => {
                // --- D. SINKRONISASI MASTER BARANG (Awan #2 GitHub Pages untuk Tarik Penuh + Incremental Supabase) ---
                if (!__isFastDeltaModal) _hmrSetSyncStage("tarik-master");
                let lastSyncMaster = (await _hmrMetaGetCepat("last_sync_master"))?.value || "1970-01-01T00:00:00Z";
                const localMasterCount = await _hmrCountCepat(dbLokal.master, __punyaRiwayatSync ? 1000 : 0);
                const __useCapMaster = __maxLookbackHari > 0 && localMasterCount > 0;
                const butuhTarikPenuhMaster = !__useCapMaster && (lastSyncMaster === "1970-01-01T00:00:00Z" || localMasterCount < 1000);

                if (butuhTarikPenuhMaster) {
                    try {
                        const resGh = await fetchDenganTimeout("./master-katalog.json?v=" + Math.floor(Date.now() / 3600000), { cache: "no-cache" }, 20000);
                        if (resGh && resGh.ok) {
                            const pak = await resGh.json();
                            if (pak && pak.d && Array.isArray(pak.r) && pak.r.length > 0) {
                                const { p, s, b, v, z } = pak.d;
                                const snapUpd = pak.updated_at || new Date().toISOString();
                                const pendingMasterIds = new Set(_hmrBacaPendingMasterIds().map(String));
                                const CHUNK = 5000;
                                for (let i = 0; i < pak.r.length; i += CHUNK) {
                                    const slice = pak.r.slice(i, i + CHUNK)
                                        .filter(row => !pendingMasterIds.has(String(row[0])))
                                        .map(row => ({
                                            id: row[0],
                                            pusat: p[row[1]] || "",
                                            sarimbit: s[row[2]] || "",
                                            barang: b[row[3]] || "",
                                            varian: v[row[4]] || "",
                                            size: z[row[5]] || "",
                                            harga: row[6] || 0,
                                            berat: row[7] || 0,
                                            updated_at: snapUpd
                                        }));
                                    if (slice.length > 0) await dbLokal.master.bulkPut(slice);
                                }
                                lastSyncMaster = snapUpd;
                                await dbLokal.metadata.put({ key: "last_sync_master", value: snapUpd });
                                masterDariGithub = true;
                                __masterBerubahDiSyncIni = true;
                                console.log("✅ Katalog Master (" + pak.r.length + " baris) berhasil dimuat dari Awan #2 (GitHub Pages) - 0 MB Egress Supabase.");
                            }
                        }
                    } catch (errGh) {
                        console.warn("⚠️ Awan #2 (GitHub Pages) gagal diakses, otomatis beralih ke Supabase:", errGh);
                    }
                }

                let offsetMaster = 0; let keepFetchingMaster = true; let masterGagal = false;
                const lastSyncMasterMs = new Date(lastSyncMaster).getTime();
                const __rawMasterMs = (Number.isFinite(lastSyncMasterMs) && lastSyncMasterMs > 86400000) ? (lastSyncMasterMs - __overlapDeltaMs) : 0;
                const batasMasterIso = __rawMasterMs > 0
                    ? new Date(__useCapMaster ? Math.max(__rawMasterMs, __batasMinMs) : __rawMasterMs).toISOString()
                    : (__useCapMaster ? new Date(__batasMinMs).toISOString() : lastSyncMaster);
                while (keepFetchingMaster) {
                    const batchMaster = await supabaseFetchRetry(`/rest/v1/master?select=*&updated_at=gt.${encodeURIComponent(batasMasterIso)}&order=updated_at.desc,id.asc&limit=500&offset=${offsetMaster}`, __fetchCloudOpts, __fetchCloudRetry);
                    if (batchMaster === null) { masterGagal = true; keepFetchingMaster = false; break; }
                    if (batchMaster.length > 0) {
                        cloudMaster = cloudMaster.concat(batchMaster);
                        if (batchMaster.length < 500) keepFetchingMaster = false;
                        else offsetMaster += 500;
                    } else keepFetchingMaster = false;
                }
                if (cloudMaster.length > 0) {
                    const mapMaster = await _hmrBacaMapByIds(dbLokal.master, cloudMaster);
                    const toPutMaster = cloudMaster.filter(cm => {
                        const lm = mapMaster.get(String(cm.id));
                        if (!lm) return true;
                        if (lm.syncstatus === 0) return false;
                        return new Date(cm.updated_at || 0).getTime() > new Date(lm.updated_at || 0).getTime();
                    });
                    if (toPutMaster.length > 0) {
                        await dbLokal.master.bulkPut(toPutMaster);
                        __masterBerubahDiSyncIni = true;
                        if (window.__hmrLastCommittedSyncDelta) window.__hmrLastCommittedSyncDelta.master += toPutMaster.length;
                    }
                    if (!masterGagal) {
                        const maxMMs = cloudMaster.reduce((mx, p) => Math.max(mx, new Date(p.updated_at || 0).getTime() || 0), 0);
                        if (maxMMs > 0) await dbLokal.metadata.put({ key: "last_sync_master", value: new Date(maxMMs).toISOString() });
                    }
                }
            };

            if (__isFastDeltaModal) {
                _hmrSetSyncStage("tarik-delta-paralel");
                await Promise.all([
                    jalankanTarikOrders(),
                    jalankanTarikPembukuan(),
                    jalankanTarikSetoran(),
                    jalankanTarikMaster()
                ]);
            } else {
                await jalankanTarikOrders();
                await jalankanTarikPembukuan();
                await jalankanTarikSetoran();
                await jalankanTarikMaster();
            }

            // === DORONG DATA LAMA LOKAL (PEMBUKUAN & SETORAN) YANG BELUM ADA DI AWAN ===
            if (butuhReconcilePenuh) {
                try {
                    let bukuRecOk = false;
                    if (Array.isArray(cloudPembukuan)) {
                        const setCloudBukuIds = new Set(cloudPembukuan.map(x => String(x.id)));
                        const lokalBukuSemua = await dbLokal.pembukuan.toArray();
                        const bukuBelumDiAwan = lokalBukuSemua.filter(lb => lb && lb.id && !setCloudBukuIds.has(String(lb.id)));
                        bukuRecOk = true;
                        if (bukuBelumDiAwan.length > 0 && typeof window.bersihkanPembukuanUntukSupabase === 'function') {
                            const payloadBuku = bukuBelumDiAwan.map(b => window.bersihkanPembukuanUntukSupabase(b)).filter(Boolean);
                            if (payloadBuku.length > 0) {
                                const resB = await supabaseFetch('/rest/v1/pembukuan?on_conflict=id', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates' },
                                    body: JSON.stringify(payloadBuku)
                                });
                                if (resB === null) bukuRecOk = false;
                            }
                        }
                    }

                    let setoranRecOk = false;
                    if (!setoranGagal && Array.isArray(cloudSetoranAll)) {
                        const setCloudSetoranIds = new Set(cloudSetoranAll.map(x => String(x.id)));
                        const lokalSetoranSemua = await dbLokal.setoran_pusat.toArray();
                        const setoranBelumDiAwan = lokalSetoranSemua.filter(ls => ls && ls.id && !setCloudSetoranIds.has(String(ls.id)));
                        setoranRecOk = true;
                        if (setoranBelumDiAwan.length > 0 && typeof window.bersihkanSetoranUntukSupabase === 'function') {
                            const payloadSetoran = setoranBelumDiAwan.map(s => window.bersihkanSetoranUntukSupabase(s)).filter(Boolean);
                            if (payloadSetoran.length > 0) {
                                const resS = await supabaseFetch('/rest/v1/setoran_pusat?on_conflict=id', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates' },
                                    body: JSON.stringify(payloadSetoran)
                                });
                                if (resS === null) setoranRecOk = false;
                            }
                        }
                    }

                    if (!orderGagalBatch && bukuRecOk && setoranRecOk) {
                        if (!__skipFullReconcile) await dbLokal.metadata.put({ key: "full_reconcile_20261216_v1", value: new Date().toISOString() });
                        console.log("✅ Sinkronisasi penuh seluruh data lama selesai!");
                    }
                } catch (errRec) {
                    console.warn("⚠️ Reconcile data lama tertunda, akan diulang otomatis:", errRec);
                }
            }

            try { localStorage.setItem('hmr_last_cloud_sync_ts', String(Date.now())); } catch (e) {}
            // 3. RENDER ULANG FINAL SETELAH SEMUA TABEL SELESAI + KABARI IFRAME PRIORITAS
            _hmrSetSyncStage("segarkan-layar");
            const adaDataBaruCloud = cloudOrders.length > 0 || cloudSetoranAll.length > 0 || (Array.isArray(cloudPembukuan) && cloudPembukuan.length > 0) || cloudMaster.length > 0 || masterDariGithub;
            await segarkanLayarDariLokal(adaDataBaruCloud);
            _hmrSetSyncStage("selesai");
            if (adaDataBaruCloud && !__isInsideShellFrame) {
                try {
                    document.querySelectorAll('iframe.hmr-shell-iframe').forEach(fr => {
                        try {
                            if (fr && fr.contentWindow) {
                                fr.contentWindow.dispatchEvent(new CustomEvent('hmr-local-data-changed', { detail: { tabel: 'all', source: 'cloud-sync' } }));
                            }
                        } catch (eFr) {}
                    });
                } catch (eAllFr) {}
            } else if (__isInsideShellFrame && __isManualForceSync) {
                try {
                    const scTop = __syncTopWin.__hmrSharedCache;
                    const srTop = __syncTopWin.__hmrSharedReads;
                    if (scTop) {
                        scTop.master = null;
                        scTop.orders = null;
                        scTop.pembukuan = null;
                        scTop.ordersTs = Date.now();
                    }
                    if (srTop) {
                        delete srTop.master;
                        delete srTop.orders;
                        delete srTop.pembukuan;
                    }
                    if (__syncTopWin && __syncTopWin !== window) {
                        if (__syncTopWin.__hmrShellActiveKey && __syncTopWin.__hmrShellActiveKey !== 'order') {
                            __syncTopWin.__hmrNativeOrderDirty = true;
                        }
                        try {
                            __syncTopWin.dispatchEvent(new CustomEvent('hmr-local-data-changed', { detail: { tabel: 'all', source: 'manual-cloud-sync' } }));
                        } catch (eTopEv) {}
                    }
                    if (__syncTopWin && __syncTopWin.document) {
                        __syncTopWin.document.querySelectorAll('iframe.hmr-shell-iframe').forEach(fr => {
                            try {
                                const cw = fr && fr.contentWindow;
                                if (!cw || cw === window) return;
                                if (fr.style.display === 'none') fr.dataset.hmrDirty = '1';
                                cw.dispatchEvent(new CustomEvent('hmr-local-data-changed', { detail: { tabel: 'all', source: 'manual-cloud-sync' } }));
                            } catch (eFrMan) {}
                        });
                    }
                } catch (eManSync) {}
            }
        } catch (e) {
            console.error("Sinkronisasi gagal, menggunakan data lokal:", e);
            if (typeof showToast === 'function') showToast("⚠️ Kendala sinkronisasi: " + (e.message || "coba lagi"));
        } finally {
            __myCloudFinished = true;
            if (__syncTopWin.__hmrCloudSyncToken === __myCloudToken) {
                __syncTopWin.__hmrCloudSyncPromise = null;
                __syncTopWin.__hmrCloudSyncToken = null;
            }
        }
        })();
        if (!__myCloudFinished) __syncTopWin.__hmrCloudSyncPromise = __myCloudPromise;
        return await __myCloudPromise;
    },
    saveOrders: async function(items, onSuccess, onFailure) {
        const now = new Date().toISOString();
        const baseId = Date.now(); 
        const dataWithId = items.map((it, idx) => ({
            ...it, id: it.id || (baseId + idx), updated_at: now, syncstatus: 0,
            harga: Number(it.harga) || 0, jumlah: Number(it.jumlah) || 0, total: Number(it.total) || 0,
            berat: Number(it.berat) || 0, cicilan1: Number(it.cicilan1) || 0, cicilan2: Number(it.cicilan2) || 0,
            cicilan3: Number(it.cicilan3) || 0, ongkir: Number(it.ongkir) || 0, diskonNilai: Number(it.diskonNilai) || 0,
            riwayat_pembayaran: it.riwayat_pembayaran || []
        }));

        const simpanLokalAman = () => Promise.race([
            bacaDbLokalAman(() => dbLokal.orders.bulkPut(dataWithId)).catch(errLok => {
                console.warn("[saveOrders] Simpan dbLokal tertunda:", errLok);
            }),
            new Promise(r => setTimeout(r, 2500))
        ]);
        const janjiLokal = simpanLokalAman();

        /* HMR_INSTANT_LOCAL_INVALIDATE */ _hmrInvalidateCacheDanSegarkan('orders');
        let suksesCloud = false;
        if (navigator.onLine) {
            try {
                const payloadCloud = window.samakanKunciBatch(dataWithId.map(item => window.bersihkanOrderUntukSupabase(item)));
                const res = await fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/orders?on_conflict=id`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates" },
                    body: JSON.stringify(payloadCloud)
                }, 10000);
                if (res && res.ok) {
                    suksesCloud = true;
                    const idsToUpdate = dataWithId.map(d => d.id);
                    await janjiLokal;
                    await Promise.race([
                        bacaDbLokalAman(() => dbLokal.orders.where('id').anyOf(idsToUpdate).modify({ syncstatus: 1 })).catch(() => {}),
                        new Promise(r => setTimeout(r, 2000))
                    ]);
                    try { localStorage.removeItem('hmr_last_cloud_sync_ts'); } catch (e) {}
                }
            } catch (errUpload) {
                // Timeout / sinyal tersendat: data aman di dbLokal & vault, akan otomatis terkirim di latar
            }
        }
        await janjiLokal;
        _hmrInvalidateCacheDanSegarkan('orders');
        if (typeof window.hmrSiarkanSyncLokal === 'function') {
            window.hmrSiarkanSyncLokal('orders', 'save');
        }
        if (onSuccess) onSuccess(suksesCloud ? "Data Berhasil Disimpan!" : "Tersimpan di perangkat (sinkron otomatis di latar).");
        return { ok: suksesCloud };
    },

    syncOfflineData: async function() {
        if (!(await cekInternetAktif())) return;
        try {
            const inFlight = window.__hmrInFlightOrderIds || new Set();
        const pending = await dbLokal.orders.filter(o => o.syncstatus === 0 && !inFlight.has(String(o.id))).toArray();
            const deleted = await dbLokal.orders.filter(o => o.syncstatus === -1).toArray();
            if (pending.length > 0) {
                const waktuKirimSekarang = new Date().toISOString();
                const payloadCloud = window.samakanKunciBatch(pending.map(o => window.bersihkanOrderUntukSupabase({ ...o, updated_at: waktuKirimSekarang })));
                for (let i = 0; i < payloadCloud.length; i += 100) {
                    const chunk = payloadCloud.slice(i, i + 100);
                    const res = await fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/orders?on_conflict=id`, { 
                        method: "POST", headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates"}, body: JSON.stringify(chunk) 
                    });
                    if (res.ok) await dbLokal.orders.where('id').anyOf(chunk.map(d => d.id)).modify({ syncstatus: 1, updated_at: waktuKirimSekarang });
                    else if (res.status === 401 || res.status === 403) break;
                }
            }
            if (deleted.length > 0) {
                for (let d of deleted) {
                    const res = await fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/orders?id=eq.${d.id}`, { 
                        method: "PATCH", headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json"}, body: JSON.stringify({ syncstatus: -1, updated_at: new Date().toISOString() })
                    });
                    if (res.ok) await dbLokal.orders.where("id").equals(d.id).delete();
                }
            }
        } catch (e) { console.error("Gagal Auto-Sync:", e); }
    },

    simpanMasterBaru: async function(payload, isEditMode, onSuccess, onFailure) {
        const now = new Date().toISOString();
        try {
            if (isEditMode) {
                const dataLama = await dbLokal.master.filter(m => m.pusat === isEditMode.pusat && m.sarimbit === isEditMode.sarimbit && m.barang === isEditMode.barang && m.varian === isEditMode.varian && m.size === isEditMode.size).first();
                if (dataLama) {
                    /* HMR_MASTER_OFFLINE_SAFE */ await dbLokal.master.update(dataLama.id, { ...payload, updated_at: now, syncstatus: 0 });
                    if (await cekInternetAktif()) {
                        const resM = await supabaseFetch(`/rest/v1/master?id=eq.${dataLama.id}`, { method: 'PATCH', headers: { "Prefer": "return=representation" }, body: JSON.stringify({ ...payload, updated_at: now }) });
                        /* HMR_MASTER_RES_OK */ if (Array.isArray(resM) ? resM.length > 0 : Boolean(resM && resM.id)) await dbLokal.master.update(dataLama.id, { syncstatus: 1 }); else if (typeof showToast === 'function') showToast('⚠️ Perubahan master tersimpan lokal, akan terkirim otomatis saat sinyal stabil.');
                    }
                }
            } else {
                const newData = { id: generateNumericID(), ...payload, updated_at: now, syncstatus: 0 };
                await dbLokal.master.add(newData);
                if (await cekInternetAktif()) {
                    const cloudNewMaster = { ...newData };
                    delete cloudNewMaster.syncstatus;
                    const resM = await supabaseFetch(`/rest/v1/master`, { method: 'POST', headers: { "Prefer": "return=representation" }, body: JSON.stringify(cloudNewMaster) });
                    /* HMR_MASTER_RES_OK */ if (Array.isArray(resM) ? resM.length > 0 : Boolean(resM && resM.id)) await dbLokal.master.update(newData.id, { syncstatus: 1 }); else if (typeof showToast === 'function') showToast('⚠️ Master baru tersimpan lokal, akan terkirim otomatis saat sinyal stabil.');
                }
            }
                        _hmrInvalidateCacheDanSegarkan('master');
if (onSuccess) onSuccess();
        } catch (e) { if (onFailure) onFailure(e); }
    },

    importMasterMassal: async function(dataArray, onSuccess, onFailure) {
        // REVISI: Mengunci fitur Import agar wajib online
        if (!navigator.onLine) {
            if (typeof showToast === 'function') showToast("⛔ IMPORT DITOLAK: Fitur ini wajib menggunakan koneksi internet!");
            return;
        }
        try {
            if (!(await cekInternetAktif())) {
                throw new Error("Koneksi internet ke server tidak terdeteksi. Import dibatalkan.");
            }
            await dbLokal.master.bulkPut(dataArray);
            for (let i = 0; i < dataArray.length; i += 500) {
                const chunkClean = dataArray.slice(i, i + 500).map(item => {
                    const c = Object.assign({}, item);
                    delete c.syncstatus;
                    return c;
                });
                const resImp = await supabaseFetch('/rest/v1/master?on_conflict=id', { method: "POST", headers: { "Prefer": "return=representation,resolution=merge-duplicates" }, body: JSON.stringify(chunkClean) });
                if (resImp === null) throw new Error("Gagal mengunggah sebagian batch master ke server.");
            }
            _hmrInvalidateCacheDanSegarkan('master');
            if (onSuccess) onSuccess();
        } catch (e) { if (onFailure) onFailure(e); }
    },

    hapusSarimbitMaster: async function(namaSarimbit, onSuccess, onFailure) {
        // REVISI: Mengunci fitur Hapus agar wajib online mencegah data zombie
        if (!navigator.onLine) {
            if (typeof showToast === 'function') showToast("⛔ HAPUS DITOLAK: Harus online agar data tidak menjadi Data Zombie di server!");
            return;
        }
        try {
            const resDelM = await supabaseFetch(`/rest/v1/master?sarimbit=eq.${encodeURIComponent(namaSarimbit)}`, { method: "DELETE", headers: { "Prefer": "return=representation" } });
            if (resDelM === null) throw new Error("Server menolak penghapusan master.");
            await dbLokal.master.where('sarimbit').equals(namaSarimbit).delete();
                        _hmrInvalidateCacheDanSegarkan('master');
if (onSuccess) onSuccess(`Koleksi ${namaSarimbit} berhasil dihapus permanen!`);
        } catch(e) { if(onFailure) onFailure(e); }
    },

    /* HMR_ONGKIR_SAFE_V2 */
    updateFieldKeSheet: async function(idCustomer, field, nilaiBersih, onSuccess, onFailure, opts) {
        let savedLocal = false;
        try {
            const idStr = String(idCustomer || '').trim();
            if (!idStr) throw new Error('ID customer kosong.');
            const isUang = ['ongkir', 'cicilan1', 'cicilan2', 'cicilan3'].includes(field);
            let nilaiKirim = nilaiBersih;
            if (isUang) {
                if (typeof window.hmrParseRupiahMurni === 'function') {
                    nilaiKirim = window.hmrParseRupiahMurni(nilaiBersih);
                } else if (typeof nilaiBersih === 'number') {
                    nilaiKirim = isFinite(nilaiBersih) && nilaiBersih > 0 ? Math.round(nilaiBersih) : 0;
                } else {
                    const digits = String(nilaiBersih == null ? '' : nilaiBersih).replace(/[^0-9]/g, '');
                    nilaiKirim = digits ? parseInt(digits, 10) : 0;
                }
            }
            const cocokCust = (o) => o && (
                String(o.idcustomer || o.idCustomer || '').trim() === idStr ||
                ('NOID-' + String(o.id || '')) === idStr
            );

            let prevLocalUpdatedAtMs = 0;
            const _catatPrevUpdMs = (o) => {
                if (!o || !o.updated_at) return;
                const ms = Date.parse(o.updated_at);
                if (Number.isFinite(ms) && ms > prevLocalUpdatedAtMs) prevLocalUpdatedAtMs = ms;
            };
            let prevRowsFound = [];
            if (typeof orderData !== 'undefined' && Array.isArray(orderData)) {
                orderData.forEach(o => { if (cocokCust(o)) { _catatPrevUpdMs(o); prevRowsFound.push(o); } });
            }
            if (window.__hmrRecentOrdersMap) {
                for (const v of window.__hmrRecentOrdersMap.values()) {
                    if (v && cocokCust(v)) { _catatPrevUpdMs(v); prevRowsFound.push(v); }
                }
            }
            if (typeof dbLokal !== 'undefined' && dbLokal.orders) {
                try {
                    const prevRows = await Promise.race([
                        (typeof bacaDbLokalAman === 'function'
                            ? bacaDbLokalAman(() => dbLokal.orders.where('idcustomer').equals(idStr).toArray())
                            : dbLokal.orders.where('idcustomer').equals(idStr).toArray()
                        ).catch(() => []),
                        new Promise(r => setTimeout(() => r([]), 500))
                    ]);
                    if (Array.isArray(prevRows)) {
                        prevRows.forEach(r => { _catatPrevUpdMs(r); prevRowsFound.push(r); });
                    }
                } catch (ePrevUpd) {}
            }
            const now = new Date(Math.max(Date.now(), prevLocalUpdatedAtMs + 1)).toISOString();

            // Pisahkan edit ongkir dari penimpaan riwayat_pembayaran:
            // Jangan kirim riwayat_pembayaran lokal lama saat edit ongkir agar tidak menghapus cicilan baru dari admin lain.
            const extraFields = (opts && opts.extraFields && typeof opts.extraFields === 'object') ? Object.assign({}, opts.extraFields) : {};
            const patchFieldsAll = Object.assign({ [field]: nilaiKirim }, extraFields);

            /* HMR_FIELD_PATCH_SAFE */
            const targetRowIdSet = new Set();
            if (typeof orderData !== 'undefined' && Array.isArray(orderData)) {
                orderData.forEach(o => {
                    if (cocokCust(o)) {
                        Object.assign(o, patchFieldsAll, { updated_at: now, syncstatus: 0 });
                        if (o.id !== undefined && o.id !== null) targetRowIdSet.add(o.id);
                    }
                });
            }
            if (window.__hmrRecentOrdersMap) {
                for (const [k, v] of window.__hmrRecentOrdersMap.entries()) {
                    if (v && cocokCust(v)) {
                        window.__hmrRecentOrdersMap.set(k, Object.assign({}, v, patchFieldsAll, { updated_at: now, syncstatus: 0 }));
                        if (v.id !== undefined && v.id !== null) targetRowIdSet.add(v.id);
                    }
                }
            }
            const targetRowIds = Array.from(targetRowIdSet);
            const _modCustLokal = async (modFn) => {
                let countMod = 0;
                const idxMap = dbLokal && dbLokal.orders && dbLokal.orders.schema && dbLokal.orders.schema.idxByName;
                if (idxMap && idxMap.idcustomer) {
                    const keysCust = [idStr];
                    const numC = Number(idStr);
                    if (Number.isFinite(numC)) keysCust.push(numC);
                    countMod = await dbLokal.orders.where('idcustomer').anyOf(keysCust).modify(modFn);
                }
                if (countMod === 0 && targetRowIds.length > 0) {
                    const idKeys = [];
                    targetRowIds.forEach(rid => {
                        idKeys.push(rid, String(rid));
                        const n = Number(rid);
                        if (Number.isFinite(n)) idKeys.push(n);
                    });
                    countMod = await dbLokal.orders.where('id').anyOf(idKeys).modify(modFn);
                }
                if (countMod === 0) {
                    countMod = await dbLokal.orders.filter(cocokCust).modify(modFn);
                }
                return countMod;
            };
            const _modLokalAman = (fn) => Promise.race([
                (typeof bacaDbLokalAman === 'function' ? bacaDbLokalAman(fn) : fn()).catch(() => 0),
                new Promise(r => setTimeout(() => r(0), 2500))
            ]);
            Object.keys(patchFieldsAll).forEach(fk => {
                simpanAntreanFieldPatch(idStr, fk, patchFieldsAll[fk], now, targetRowIds);
            });
            perbaruiVaultOrderPembayaran(idStr, Object.assign({}, patchFieldsAll, { updated_at: now }), false);
            const _rawModAwal = (typeof bacaDbLokalAman === 'function' ? bacaDbLokalAman(() => _modCustLokal(o => {
                Object.assign(o, patchFieldsAll);
                o.updated_at = now;
                o.syncstatus = 0;
            })) : _modCustLokal(o => {
                Object.assign(o, patchFieldsAll);
                o.updated_at = now;
                o.syncstatus = 0;
            })).catch(() => 0);
            await Promise.race([_rawModAwal, new Promise(r => setTimeout(() => r(0), 2500))]);
            savedLocal = true;

            let synced = false;
            let failErr = null;
            if (navigator.onLine) {
                const body = Object.assign({ updated_at: now }, patchFieldsAll);
                const hdrPatch = {
                    'apikey': SUPABASE_KEY,
                    'Authorization': 'Bearer ' + SUPABASE_KEY,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                };
                const url = SUPABASE_URL + '/rest/v1/orders?idcustomer=eq.' + encodeURIComponent(idStr) + '&or=(syncstatus.is.null,syncstatus.neq.-1)';
                const res = await fetchDenganTimeout(url, {
                    method: 'PATCH',
                    keepalive: true,
                    headers: hdrPatch,
                    body: JSON.stringify(body)
                });
                let updatedRows = [];
                if (res && res.ok) {
                    updatedRows = await res.json().catch(() => []);
                }
                if ((!Array.isArray(updatedRows) || updatedRows.length === 0) && targetRowIds.length > 0) {
                    const numIds = targetRowIds.map(x => Number(x)).filter(n => Number.isFinite(n) && n > 0);
                    if (numIds.length > 0) {
                        const resById = await fetchDenganTimeout(SUPABASE_URL + '/rest/v1/orders?id=in.(' + numIds.join(',') + ')&or=(syncstatus.is.null,syncstatus.neq.-1)', {
                            method: 'PATCH',
                            keepalive: true,
                            headers: hdrPatch,
                            body: JSON.stringify(body)
                        });
                        if (resById && resById.ok) {
                            updatedRows = await resById.json().catch(() => []);
                        }
                    }
                }
                if (Array.isArray(updatedRows) && updatedRows.length > 0) {
                    Object.keys(patchFieldsAll).forEach(fk => {
                        hapusAntreanFieldPatch(idStr, fk, now);
                    });
                    await Promise.race([_rawModAwal, new Promise(r => setTimeout(r, 3000))]);
                    await _modLokalAman(() => _modCustLokal(o => {
                        if (!o.updated_at || o.updated_at === now) o.syncstatus = 1;
                    }));
                    if (typeof orderData !== 'undefined' && Array.isArray(orderData)) {
                        orderData.forEach(o => { if (cocokCust(o) && (!o.updated_at || o.updated_at === now)) o.syncstatus = 1; });
                    }
                    synced = true;
                } else if (res && res.ok) {
                    if (typeof this.syncOfflineData === 'function') {
                        try { await this.syncOfflineData(); } catch (eSync) {}
                    }
                    failErr = Object.assign(
                        new Error('Baris customer belum terkonfirmasi di Supabase — tersimpan lokal & antre sinkron.'),
                        { localSaved: true, pendingCloud: true }
                    );
                } else {
                    const kodeHttp = res ? res.status : 'ERR';
                    failErr = Object.assign(
                        new Error('Gagal kirim ke Supabase (HTTP ' + kodeHttp + ') — tersimpan lokal & antre sinkron.'),
                        { localSaved: true, status: kodeHttp }
                    );
                }
            } else {
                failErr = Object.assign(
                    new Error('Offline — tersimpan di lokal & masuk antrean sinkron.'),
                    { offline: true, localSaved: true }
                );
            }

            _hmrInvalidateCacheDanSegarkan('orders');
            if (typeof window.hmrSiarkanSyncLokal === 'function') {
                window.hmrSiarkanSyncLokal('orders', 'patch');
            }
            if (synced) {
                if (onSuccess) onSuccess();
                else if (typeof showToast === 'function') showToast('✅ Perubahan berhasil terkirim ke Supabase!');
            } else {
                if (onFailure) onFailure(failErr);
                else if (typeof showToast === 'function') showToast('⚠️ ' + failErr.message);
            }
        } catch(e) {
            const errMsg = (e && e.message) ? e.message : 'Gagal mengirim perubahan ke Supabase.';
            const errObj = Object.assign(e instanceof Error ? e : new Error(errMsg), { localSaved: savedLocal });
            if (onFailure) onFailure(errObj);
            else if (typeof showToast === 'function') showToast((savedLocal ? '⚠️ ' : '❌ ') + errMsg);
        }
    },

        hapusSatuBaris: async function(idBaris, onSuccess) {
        const now = new Date().toISOString();
        const idStr = String(idBaris);
        if (!window.__hmrDeletedOrderIds) window.__hmrDeletedOrderIds = new Set();
        window.__hmrDeletedOrderIds.add(idStr);
        try { if (window.top && window.top !== window) { if (!window.top.__hmrDeletedOrderIds) window.top.__hmrDeletedOrderIds = new Set(); window.top.__hmrDeletedOrderIds.add(idStr); } } catch (e) {}
        if (window.__hmrRecentOrdersMap) window.__hmrRecentOrdersMap.delete(idStr);
        hapusVaultOrderPending([idBaris, idStr]);

        if (typeof orderData !== "undefined" && Array.isArray(orderData)) {
            orderData = orderData.filter(o => String(o.id) !== idStr);
        }

        const keyCandidates = [idBaris, idStr];
        const numId = Number(idBaris);
        if (!isNaN(numId)) keyCandidates.push(numId);

        try {
            await Promise.race([
                (typeof bacaDbLokalAman === 'function'
                    ? bacaDbLokalAman(() => dbLokal.orders.where("id").anyOf(keyCandidates).modify({ syncstatus: -1, updated_at: now }))
                    : dbLokal.orders.where("id").anyOf(keyCandidates).modify({ syncstatus: -1, updated_at: now })
                ).catch(() => {}),
                new Promise(r => setTimeout(r, 2500))
            ]);
            _hmrInvalidateCacheDanSegarkan('orders');
        } catch (e) { console.warn("Tandai hapus lokal tertunda:", e); }

        let janjiPatchBaris = null;
        if (navigator.onLine) {
            janjiPatchBaris = fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/orders?id=eq.${encodeURIComponent(idStr)}`, {
                method: "PATCH",
                keepalive: true,
                headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
                body: JSON.stringify({ syncstatus: -1, updated_at: now })
            }, 10000).then(async (res) => {
                if (res && res.ok) {
                    await dbLokal.orders.where("id").anyOf(keyCandidates).delete().catch(() => {});
                }
            }).catch((e) => { console.warn("Sinkron hapus baris di latar:", e); });
        }

        if (onSuccess) onSuccess();
        if (janjiPatchBaris) {
            await Promise.race([janjiPatchBaris, new Promise(r => setTimeout(r, 2000))]);
        }
    },

    hapusDataCustomer: async function(idCustomer, onSuccess) {
        const now = new Date().toISOString();
        const idClean = String(idCustomer || "").trim();
        if (!window.__hmrDeletedOrderIds) window.__hmrDeletedOrderIds = new Set();
        if (!window.__hmrDeletedCustomerIds) window.__hmrDeletedCustomerIds = new Set();
        window.__hmrDeletedCustomerIds.add(idClean);
        try { if (window.top && window.top !== window) { if (!window.top.__hmrDeletedCustomerIds) window.top.__hmrDeletedCustomerIds = new Set(); window.top.__hmrDeletedCustomerIds.add(idClean); } } catch (e) {}
        hapusAntreanFieldPatch(idClean);
        const cocokCust = (o) => String(o.idcustomer || o.idCustomer || "").trim() === idClean;

        let targetRowIds = [];
        if (typeof orderData !== "undefined" && Array.isArray(orderData)) {
            orderData.filter(cocokCust).forEach(r => {
                if (r.id !== undefined && r.id !== null) targetRowIds.push(r.id);
            });
            orderData = orderData.filter(o => !cocokCust(o));
        }

        targetRowIds.forEach(rid => {
            const sRid = String(rid);
            window.__hmrDeletedOrderIds.add(sRid);
            if (window.__hmrRecentOrdersMap) window.__hmrRecentOrdersMap.delete(sRid);
        });
        if (targetRowIds.length > 0) hapusVaultOrderPending(targetRowIds);
        if (window.__hmrRecentOrdersMap) {
            for (const [k, v] of window.__hmrRecentOrdersMap.entries()) {
                if (v && cocokCust(v)) {
                    window.__hmrDeletedOrderIds.add(String(k));
                    window.__hmrRecentOrdersMap.delete(k);
                }
            }
        }
        // Bersihkan juga seluruh entri vault milik customer ini
        try {
            const vaultAll = bacaVaultOrderPending();
            const vaultIdsCust = Object.keys(vaultAll).filter(vk => vaultAll[vk] && cocokCust(vaultAll[vk]));
            if (vaultIdsCust.length > 0) hapusVaultOrderPending(vaultIdsCust);
        } catch (e) {}

        // Tunggu penulisan Dexie syncstatus=-1 selesai (timeout aman) sebelum lanjut onSuccess
        try {
            const tandaiLokalHapus = async () => {
                const lokalRows = await dbLokal.orders.where("idcustomer").equals(idClean).toArray().catch(() => []);
                lokalRows.forEach(r => {
                    if (r && r.id !== undefined && r.id !== null && !targetRowIds.some(x => String(x) === String(r.id))) {
                        targetRowIds.push(r.id);
                        window.__hmrDeletedOrderIds.add(String(r.id));
                    }
                });
                if (targetRowIds.length > 0) hapusVaultOrderPending(targetRowIds);

                if (targetRowIds.length > 0) {
                    const allKeys = [];
                    targetRowIds.forEach(rid => {
                        allKeys.push(rid, String(rid));
                        const n = Number(rid);
                        if (!isNaN(n)) allKeys.push(n);
                    });
                    await dbLokal.orders.where("id").anyOf(allKeys).modify({ syncstatus: -1, updated_at: now });
                } else {
                    await dbLokal.orders.where("idcustomer").equals(idClean).modify({ syncstatus: -1, updated_at: now });
                }
            };
            await Promise.race([
                (typeof bacaDbLokalAman === 'function' ? bacaDbLokalAman(tandaiLokalHapus) : tandaiLokalHapus()).catch(() => {}),
                new Promise(r => setTimeout(r, 2500))
            ]);
            _hmrInvalidateCacheDanSegarkan('orders');
        } catch (eLokH) { console.warn("Tandai hapus customer lokal tertunda:", eLokH); }

        let janjiPatchCust = null;
        if (navigator.onLine) {
            const hdrPatch = { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" };
            const bodyPatch = JSON.stringify({ syncstatus: -1, updated_at: now });
            const tasks = [
                fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/orders?idcustomer=eq.${encodeURIComponent(idClean)}`, {
                    method: "PATCH", keepalive: true, headers: hdrPatch, body: bodyPatch
                }, 10000).catch(() => null)
            ];
            if (targetRowIds.length > 0) {
                tasks.push(
                    fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/orders?id=in.(${targetRowIds.map(encodeURIComponent).join(",")})`, {
                        method: "PATCH", keepalive: true, headers: hdrPatch, body: bodyPatch
                    }, 10000).catch(() => null)
                );
            }
            janjiPatchCust = Promise.all(tasks).then(async (results) => {
                if (results.length > 0 && results.every(r => r && r.ok)) {
                    await dbLokal.orders.where("idcustomer").equals(idClean).delete().catch(() => {});
                    if (targetRowIds.length > 0) {
                        const delKeys = [];
                        targetRowIds.forEach(rid => { delKeys.push(rid, String(rid)); const n = Number(rid); if (!isNaN(n)) delKeys.push(n); });
                        await dbLokal.orders.where("id").anyOf(delKeys).delete().catch(() => {});
                    }
                }
            }).catch((e) => { console.warn("Sinkron hapus customer di latar:", e); });
        }

        if (onSuccess) onSuccess("Pesanan berhasil dihapus!");
        if (janjiPatchCust) {
            await Promise.race([janjiPatchCust, new Promise(r => setTimeout(r, 2000))]);
        }
    },

    simpanSetoranPusat: async function(id_koleksi, jumlah_disetor) {
        const now = new Date().toISOString();
        const payload = { id: id_koleksi, disetor: jumlah_disetor, updated_at: now };
        
        try {
            await dbLokal.setoran_pusat.put({ ...payload, syncstatus: 0 });
            _hmrInvalidateCacheDanSegarkan('all');

            if (await cekInternetAktif()) {
                const res = await fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/setoran_pusat?on_conflict=id`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates"},
                    body: JSON.stringify([payload])
                });
                if (res.ok) {
                    await dbLokal.setoran_pusat.update(id_koleksi, { syncstatus: 1 });
                } else if (typeof showToast === 'function') {
                    showToast('❌ Gagal kirim setoran ke awan (HTTP ' + res.status + ').');
                }
            }
        } catch (e) { console.error("Gagal simpan setoran:", e); }
    },

    prosesArsipSarimbit: async function(archivePayload, fSarimbit, onSuccess, onFailure) {
        try {
            const existing = await dbLokal.pembukuan.where('sarimbit').equals(fSarimbit).first();
            const headersJSON = { "Content-Type": "application/json", "Prefer": "return=representation" };
            const isOnline = await cekInternetAktif();

            if (isOnline) {
                if (existing) await supabaseFetch(`/rest/v1/pembukuan?id=eq.${existing.id}`, { method: 'PATCH', headers: headersJSON, body: JSON.stringify(archivePayload) });
                else { archivePayload.id = Date.now(); await supabaseFetch('/rest/v1/pembukuan', { method: 'POST', headers: headersJSON, body: JSON.stringify([archivePayload]) }); }
            } else { if (!existing) archivePayload.id = Date.now(); }

            if (existing) await dbLokal.pembukuan.update(existing.id, archivePayload);
            else await dbLokal.pembukuan.add(archivePayload);

            const tNow = new Date().toISOString();
            let arsipOrdOk = false;
            if (isOnline) {
                const resArsOrd = await supabaseFetch(`/rest/v1/orders?sarimbit=eq.${encodeURIComponent(fSarimbit)}`, { method: 'PATCH', headers: headersJSON, body: JSON.stringify({ isarchived: true, updated_at: tNow }) });
                arsipOrdOk = resArsOrd !== null;
                if (!arsipOrdOk && typeof showToast === 'function') showToast('⚠️ Arsip order di server tertunda, akan disinkronkan ulang.');
            }
            await dbLokal.orders.where('sarimbit').equals(fSarimbit).modify({ isarchived: true, syncstatus: (isOnline && arsipOrdOk) ? 1 : 0, updated_at: tNow });

            if (isOnline) {
                const resDelM = await supabaseFetch(`/rest/v1/master?sarimbit=eq.${encodeURIComponent(fSarimbit)}`, { method: 'DELETE' });
                if (resDelM !== null) await dbLokal.master.where('sarimbit').equals(fSarimbit).delete();
            }

                        _hmrInvalidateCacheDanSegarkan('all');
if (onSuccess) onSuccess();
        } catch (e) { if (onFailure) onFailure(e); }
    }
};

function initDeviceId() {
    let deviceId = localStorage.getItem('sarimbit_device_id');
    if (!deviceId) {
        deviceId = `PC-${Date.now()}`;
        localStorage.setItem('sarimbit_device_id', deviceId);
    }
    return deviceId;
}

async function bersihkanLogLama() {
    try {
        const batasLogStr = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
        const batasSampahStr = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        await dbLokal.logs.where('time').below(batasLogStr).delete();
        await dbLokal.orders.filter(o => (o.isarchived === true || o.isArchived === true) && o.updated_at < batasSampahStr).delete();
    } catch (e) {}
}

window.catatLog = async function(action, module, detail) {
    try {
        // 1. Data untuk memori lokal browser (tandai syncstatus: 0 saat offline agar otomatis disinkronkan saat online)
        const isOnlineNow = navigator.onLine;
        const logDataLokal = { 
            id: generateNumericID(), 
            action: action, 
            module: module, 
            detail: detail, 
            device: initDeviceId(), 
            time: new Date().toISOString(), 
            syncstatus: isOnlineNow ? 1 : 0 
        };
        
        await dbLokal.logs.add(logDataLokal);
        
        // 2. Data khusus untuk dikirim ke Supabase (Mengikuti typo 'synstatus')
        if (isOnlineNow) {
            const logDataSupabase = {
                id: logDataLokal.id,
                action: logDataLokal.action,
                module: logDataLokal.module,
                detail: logDataLokal.detail,
                device: logDataLokal.device,
                time: logDataLokal.time,
                synstatus: 1 // Disengaja tanpa huruf 'c' menyesuaikan tabel Supabase
            };

            fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/logs`, {
                method: "POST",
                headers: {
                    "apikey": SUPABASE_KEY,
                    "Authorization": `Bearer ${SUPABASE_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify([logDataSupabase])
            }).then(res => {
                if (!res || !res.ok) dbLokal.logs.update(logDataLokal.id, { syncstatus: 0 }).catch(() => {});
            }).catch(() => {
                dbLokal.logs.update(logDataLokal.id, { syncstatus: 0 }).catch(() => {});
                console.warn("Kirim log ke server tertunda.");
            });
        }
    } catch (e) {}
};

// FUNGSI CEK KAPASITAS SERVER SUPABASE (FREE TIER 500MB)
async function cekKapasitasSupabase() {
    if (!document.getElementById('db-usage-bar') && !document.getElementById('db-usage-text')) return;
    if (!(await cekInternetAktif())) {
        const txt = document.getElementById('db-usage-text');
        if (txt) txt.innerText = "Offline";
        return;
    }
    
    try {
        const res = await fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/rpc/get_db_size`, {
            method: "POST",
            headers: {
                "apikey": SUPABASE_KEY,
                "Authorization": `Bearer ${SUPABASE_KEY}`,
                "Content-Type": "application/json"
            }
        });
        
        if (res.ok) {
            const sizeBytes = await res.json();
            const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(2);
            const maxMB = 500; // Limit Free Tier Supabase
            let percentage = (sizeMB / maxMB) * 100;
            if (percentage > 100) percentage = 100;
            
            const bar = document.getElementById('db-usage-bar');
            const text = document.getElementById('db-usage-text');
            const pctText = document.getElementById('db-usage-percent');
            
            if (bar && text && pctText) {
                bar.style.width = `${percentage}%`;
                pctText.innerText = `${percentage.toFixed(1)}%`;
                text.innerText = `${sizeMB} MB Terpakai`;
                
                // Ubah warna menjadi merah jika kapasitas sudah di atas 85%
                if (percentage > 85) {
                    bar.className = "bg-gradient-to-r from-orange-400 to-rose-500 h-2.5 rounded-full transition-all duration-1000";
                    pctText.classList.replace('text-blue-600', 'text-rose-600');
                }
            }
        }
    } catch (error) {
        console.error("Gagal cek kapasitas:", error);
    }
}

function jalankanPenyegaranLayarWindowsGlobal() {
    if (typeof DatabaseAPI === 'undefined') return;
    return DatabaseAPI.getAllData((res) => {
        const mainElement = document.querySelector('main');
        const posisiScrollAsli = mainElement ? mainElement.scrollTop : 0;

        if (typeof masterData !== 'undefined') {
            masterData = res.master || [];
            window.cacheBeratMaster = null;
        }
        if (typeof orderData !== 'undefined') orderData = res.orders || [];
        if (typeof pembukuanData !== 'undefined') pembukuanData = res.pembukuan || [];

        if (typeof updateGlobalFilters === 'function') updateGlobalFilters();

        if (document.getElementById('page-slip')?.classList.contains('active') && typeof renderSlip === 'function') renderSlip();
        if (document.getElementById('page-rekap')?.classList.contains('active') && typeof renderRekap === 'function') renderRekap();
        if (document.getElementById('page-master')?.classList.contains('active') && typeof renderMaster === 'function') renderMaster();
        if (typeof muatDataPembukuan === 'function' && !window.__hmrBukuMuatSedangJalan) muatDataPembukuan();

        if (typeof cekNotifikasiProduksi === 'function') {
            try { cekNotifikasiProduksi(); } catch (e) {}
        } else if (typeof renderNotifikasiProduksi === 'function') {
            try { renderNotifikasiProduksi(); } catch (e) {}
        }

        if (mainElement) {
            setTimeout(() => { mainElement.scrollTop = posisiScrollAsli; }, 20);
        }
    });
}
window.jalankanPenyegaranLayarWindows = jalankanPenyegaranLayarWindowsGlobal;

let __hmrRtGen = 0;
function _hmrJadwalkanReconnectRealtime() {
    clearTimeout(window.__hmrRtReconnectTimer);
    const delayMs = Math.min(10000, Math.max(5000, Number(window.__hmrRtRetryDelayMs) || 5000));
    window.__hmrRtRetryDelayMs = Math.min(10000, delayMs + 2500);
    window.__hmrRtReconnectTimer = setTimeout(() => {
        if (navigator.onLine && !document.hidden && !_hmrIframeTersembunyi()) {
            inisialisasiSupabaseRealtime();
        }
    }, delayMs);
}
async function inisialisasiSupabaseRealtime() {
    const __dalamShellIframe = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
    if (__dalamShellIframe) return;
    if (_hmrIframeTersembunyi()) return;
    if (window.__hmrRealtimeConnecting && (Date.now() - (window.__hmrRealtimeConnectingAt || 0) < 15000)) return;
    const myRtGen = ++__hmrRtGen;
    window.__hmrRealtimeConnecting = true;
    window.__hmrRealtimeConnectingAt = Date.now();
    if (window.__hmrRealtimeChannel) {
        const oldCh = window.__hmrRealtimeChannel;
        window.__hmrRealtimeChannel = null;
        try { window.__hmrRealtimeClient && window.__hmrRealtimeClient.removeChannel(oldCh); } catch (e) {}
    }
    if (!(await cekInternetAktif())) {
        if (myRtGen === __hmrRtGen) {
            window.__hmrRealtimeConnecting = false;
            window.__hmrRealtimeConnected = false;
            if (navigator.onLine && !document.hidden) _hmrJadwalkanReconnectRealtime();
        }
        console.warn("⚠️ Offline: Supabase Realtime ditunda.");
        return;
    }
    if (myRtGen !== __hmrRtGen) return;
    try {
        if (typeof supabase === 'undefined') {
            window.__hmrRealtimeConnecting = false;
            console.error("❌ Library Supabase JS belum siap!");
            return;
        }
        const supabaseClient = window.__hmrRealtimeClient || supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        window.__hmrRealtimeClient = supabaseClient;

        let debounceTimer = null;
        let debounceSetoranTimer = null;
        let debounceLogTimer = null;

        function segarkanUILokalRealtime() {
            try {
                const mainElement = document.querySelector('main');
                const posisiScrollAsli = mainElement ? mainElement.scrollTop : 0;
                if (typeof updateGlobalFilters === 'function') updateGlobalFilters();
                if (document.getElementById('page-slip')?.classList.contains('active') && typeof renderSlip === 'function') renderSlip();
                if (document.getElementById('page-rekap')?.classList.contains('active') && typeof renderRekap === 'function') renderRekap();
                if (document.getElementById('page-master')?.classList.contains('active') && typeof renderMaster === 'function') renderMaster();
                if (typeof muatDataPembukuan === 'function' && !window.__hmrBukuMuatSedangJalan) muatDataPembukuan(true);
                if (typeof cekNotifikasiProduksi === 'function') {
                    try { cekNotifikasiProduksi(); } catch (e) {}
                } else if (typeof renderNotifikasiProduksi === 'function') {
                    try { renderNotifikasiProduksi(); } catch (e) {}
                }
                if (mainElement) {
                    setTimeout(() => { mainElement.scrollTop = posisiScrollAsli; }, 20);
                }
                if (window.self === window.top) {
                    document.querySelectorAll('iframe.hmr-shell-iframe').forEach(fr => {
                        try {
                            if (fr && fr.contentWindow) {
                                fr.contentWindow.dispatchEvent(new CustomEvent('hmr-local-data-changed', { detail: { tabel: 'realtime', source: 'realtime-local' } }));
                            }
                        } catch (eFr) {}
                    });
                }
            } catch (eUi) {}
        }

        function handleSmartRefresh() {
            const elemenAktif = document.activeElement;
            const adminSedangNgetik = elemenAktif && ['INPUT', 'TEXTAREA', 'SELECT'].includes(elemenAktif.tagName);
            const formOrder = document.querySelector('form');
            const adminSedangEdit = formOrder && formOrder.dataset.editMode;

            if (adminSedangNgetik || adminSedangEdit) {
                window.pendingSyncFromAndroid = true;
                if (!window._listenerSelesaiNgetik) {
                    const handlerFocusOut = () => {
                        setTimeout(() => {
                            const masihNgetik = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
                            if (!masihNgetik && window.pendingSyncFromAndroid) {
                                window.pendingSyncFromAndroid = false;
                                document.removeEventListener('focusout', handlerFocusOut);
                                window._listenerSelesaiNgetik = null;
                                clearTimeout(debounceTimer);
                                debounceTimer = setTimeout(() => { segarkanUILokalRealtime(); }, 300);
                            }
                        }, 500);
                    };
                    window._listenerSelesaiNgetik = handlerFocusOut;
                    document.addEventListener('focusout', handlerFocusOut);
                }
            } else {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => { segarkanUILokalRealtime(); }, 300);
            }
        }

        const channel = supabaseClient
        .channel('public-db-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, async (payload) => {
            try {
                if (payload && payload.eventType === 'DELETE' && payload.old && payload.old.id !== undefined) {
                    const delId = payload.old.id;
                    if (typeof dbLokal !== 'undefined' && dbLokal.orders) {
                        await dbLokal.orders.delete(delId).catch(() => {});
                    }
                    if (typeof orderData !== 'undefined' && Array.isArray(orderData)) {
                        orderData = orderData.filter(o => String(o.id) !== String(delId));
                    }
                    _hmrPerbaruiSharedCacheOrders([], [delId], null);
                    if (typeof window.hmrSiarkanSyncLokal === 'function') window.hmrSiarkanSyncLokal('orders', 'realtime-delete');
                    if (window.tabStateMemori && window.tabStateMemori.perluUpdate) {
                        window.tabStateMemori.perluUpdate.slip = true;
                        window.tabStateMemori.perluUpdate.rekap = true;
                    }
                    if (document.getElementById('page-slip')?.classList.contains('active') && typeof renderSlip === 'function') renderSlip();
                } else if (payload && payload.new && payload.new.id !== undefined) {
                    const rec = payload.new;
                    const numId = Number(rec.id);
                    const cleanRec = Object.assign({}, rec, {
                        id: (!isNaN(numId) && numId > 0) ? numId : rec.id,
                        syncstatus: rec.syncstatus === -1 ? -1 : 1,
                        _wkt: (() => { const t = rec.tanggal ? new Date(rec.tanggal).getTime() : 0; return (Number.isFinite(t) && t > 0) ? t : Date.now(); })()
                    });
                    if (isOrderDihapusMemori(cleanRec)) {
                        if (typeof dbLokal !== 'undefined' && dbLokal.orders) {
                            await dbLokal.orders.delete(cleanRec.id).catch(() => {});
                        }
                        if (typeof orderData !== 'undefined' && Array.isArray(orderData)) {
                            orderData = orderData.filter(o => String(o.id) !== String(cleanRec.id));
                        }
                        _hmrPerbaruiSharedCacheOrders([], [cleanRec.id], null);
                        if (typeof window.hmrSiarkanSyncLokal === 'function') window.hmrSiarkanSyncLokal('orders', 'realtime-delete');
                    } else {
                        let adaPendingLokal = false;
                        let lokalLebihBaru = false;
                        if (typeof dbLokal !== 'undefined' && dbLokal.orders) {
                            const lokalNow = await dbLokal.orders.get(cleanRec.id).catch(() => null);
                            if (lokalNow && (lokalNow.syncstatus === 0 || lokalNow.syncstatus === -1)) {
                                adaPendingLokal = true;
                            } else if (lokalNow && (Date.parse(cleanRec.updated_at || '') || 0) < (Date.parse(lokalNow.updated_at || '') || 0)) {
                                lokalLebihBaru = true;
                            } else {
                                await dbLokal.orders.put(cleanRec).catch(() => {});
                                _hmrPerbaruiSharedCacheOrders([cleanRec], null, null);
                                if (typeof window.hmrSiarkanSyncLokal === 'function') window.hmrSiarkanSyncLokal('orders', 'realtime-upsert');
                            }
                        }
                        if (!adaPendingLokal && !lokalLebihBaru && typeof orderData !== 'undefined' && Array.isArray(orderData)) {
                            const idxO = orderData.findIndex(o => String(o.id) === String(cleanRec.id));
                            if (idxO !== -1) orderData[idxO] = Object.assign({}, orderData[idxO], cleanRec);
                            else orderData.unshift(cleanRec);
                            orderData.sort((a, b) => ((Number.isFinite(b._wkt) ? b._wkt : 0) === (Number.isFinite(a._wkt) ? a._wkt : 0) ? (Number(b.id) || 0) - (Number(a.id) || 0) : (Number.isFinite(b._wkt) ? b._wkt : 0) - (Number.isFinite(a._wkt) ? a._wkt : 0)));
                        }
                    }
                    if (window.tabStateMemori && window.tabStateMemori.perluUpdate) {
                        window.tabStateMemori.perluUpdate.slip = true;
                        window.tabStateMemori.perluUpdate.rekap = true;
                        window.tabStateMemori.perluUpdate.dashboardsumber = true;
                    }
                    if (typeof updateGlobalFilters === 'function') updateGlobalFilters();
                    if (document.getElementById('page-slip')?.classList.contains('active') && typeof renderSlip === 'function') renderSlip();
                }
            } catch (e) {}
            handleSmartRefresh();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pembukuan' }, async (payload) => {
            try {
                const topWin = (function () { try { return window.top || window; } catch (e) { return window; } })();
                if (!topWin.__hmrSharedCache) topWin.__hmrSharedCache = { master: null, orders: null, pembukuan: null, ts: {}, ordersTs: 0 };
                const sc = topWin.__hmrSharedCache;
                if (payload && payload.eventType === 'DELETE' && payload.old && payload.old.id !== undefined) {
                    const delBId = payload.old.id;
                    if (typeof dbLokal !== 'undefined' && dbLokal.pembukuan) {
                        await dbLokal.pembukuan.where('id').anyOf(_hmrIdKeysFlex(delBId)).delete().catch(() => {});
                    }
                    if (Array.isArray(sc.pembukuan)) {
                        sc.pembukuan = sc.pembukuan.filter(p => String(p.id) !== String(delBId));
                        if (!sc.ts) sc.ts = {};
                        sc.ts.pembukuan = Date.now();
                    }
                    if (typeof pembukuanData !== 'undefined' && Array.isArray(pembukuanData)) {
                        pembukuanData = pembukuanData.filter(p => String(p.id) !== String(delBId));
                    }
                    _hmrDorongKeIframeAktif('pembukuan', sc);
                    if (typeof window.hmrSiarkanSyncLokal === 'function') window.hmrSiarkanSyncLokal('pembukuan', 'realtime-delete');
                } else if (payload && payload.new && payload.new.id !== undefined) {
                    const rec = payload.new;
                    const numId = Number(rec.id);
                    const cleanRec = Object.assign({}, rec, {
                        id: (!isNaN(numId) && numId > 0) ? numId : rec.id,
                        syncstatus: 1
                    });
                    let skipBukuPut = false;
                    if (typeof dbLokal !== 'undefined' && dbLokal.pembukuan) {
                        const lokB = await dbLokal.pembukuan.get(cleanRec.id).catch(() => null);
                        if (lokB && (lokB.syncstatus === 0 || String(lokB.syncstatus) === '0')) {
                            skipBukuPut = true;
                        } else if (lokB && (Date.parse(cleanRec.updated_at || '') || 0) < (Date.parse(lokB.updated_at || '') || 0)) {
                            skipBukuPut = true;
                        } else {
                            await dbLokal.pembukuan.put(cleanRec).catch(() => {});
                        }
                    }
                    if (!skipBukuPut) {
                        if (Array.isArray(sc.pembukuan)) {
                            const idxSc = sc.pembukuan.findIndex(p => String(p.id) === String(cleanRec.id));
                            if (idxSc !== -1) sc.pembukuan[idxSc] = Object.assign({}, sc.pembukuan[idxSc], cleanRec);
                            else sc.pembukuan.unshift(cleanRec);
                        } else {
                            sc.pembukuan = [cleanRec];
                        }
                        if (!sc.ts) sc.ts = {};
                        sc.ts.pembukuan = Date.now();
                        if (typeof pembukuanData !== 'undefined' && Array.isArray(pembukuanData)) {
                            const idxB = pembukuanData.findIndex(p => String(p.id) === String(cleanRec.id));
                            if (idxB !== -1) pembukuanData[idxB] = Object.assign({}, pembukuanData[idxB], cleanRec);
                            else pembukuanData.unshift(cleanRec);
                        }
                        _hmrDorongKeIframeAktif('pembukuan', sc);
                        if (typeof window.hmrSiarkanSyncLokal === 'function') window.hmrSiarkanSyncLokal('pembukuan', 'realtime-upsert');
                    }
                }
            } catch (e) {}
            handleSmartRefresh();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'master' }, async (payload) => {
            try {
                if (payload && payload.eventType === 'DELETE' && payload.old && payload.old.id !== undefined) {
                    const delMId = payload.old.id;
                    const numDelM = Number(delMId);
                    if (typeof dbLokal !== 'undefined' && dbLokal.master) {
                        const keysDel = [delMId, String(delMId)];
                        if (Number.isFinite(numDelM)) keysDel.push(numDelM);
                        await dbLokal.master.where('id').anyOf(keysDel).delete().catch(() => {});
                    }
                    if (typeof masterData !== 'undefined' && Array.isArray(masterData)) {
                        masterData = masterData.filter(m => String(m.id) !== String(delMId));
                        window.cacheBeratMaster = null;
                        window.__hmrMasterDataVersion = (window.__hmrMasterDataVersion || 0) + 1;
                        try {
                            const tw = window.top || window;
                            if (tw.__hmrSharedCache) {
                                tw.__hmrSharedCache.master = masterData;
                                if (!tw.__hmrSharedCache.ts) tw.__hmrSharedCache.ts = {};
                                tw.__hmrSharedCache.ts.master = Date.now();
                            }
                            tw.__hmrMasterDataVersion = (tw.__hmrMasterDataVersion || 0) + 1;
                            tw.__hmrBeratMapCache = null;
                        } catch (e) {}
                        if (typeof updateGlobalFilters === 'function') updateGlobalFilters();
                        if (document.getElementById('page-master')?.classList.contains('active') && typeof renderMaster === 'function') renderMaster();
                    }
                    _hmrInvalidateCacheDanSegarkan('master');
                    handleSmartRefresh();
                    return;
                }
                const rec = payload && payload.new;
                if (rec && rec.id !== undefined && rec.id !== null) {
                    const numId = Number(rec.id);
                    const cleanRec = Object.assign({}, rec, {
                        id: (!isNaN(numId) && numId > 0) ? numId : rec.id,
                        harga: Number(rec.harga) || 0,
                        berat: Number(rec.berat) || 0
                    });
                    let skipMasterPut = false;
                    if (typeof dbLokal !== 'undefined' && dbLokal.master) {
                        const lokM = await dbLokal.master.get(cleanRec.id).catch(() => null);
                        if (lokM && lokM.syncstatus === 0) skipMasterPut = true;
                        else if (lokM && (Date.parse(cleanRec.updated_at || '') || 0) < (Date.parse(lokM.updated_at || '') || 0)) skipMasterPut = true;
                        else await dbLokal.master.put(cleanRec).catch(() => {});
                    }
                    if (!skipMasterPut && typeof masterData !== 'undefined' && Array.isArray(masterData)) {
                        const idxM = masterData.findIndex(m => String(m.id) === String(cleanRec.id));
                        if (idxM !== -1) masterData[idxM] = Object.assign({}, masterData[idxM], cleanRec);
                        else masterData.unshift(cleanRec);
                        window.cacheBeratMaster = null;
                        window.__hmrMasterDataVersion = (window.__hmrMasterDataVersion || 0) + 1;
                        try {
                            const tw = window.top || window;
                            if (tw.__hmrSharedCache) {
                                if (Array.isArray(tw.__hmrSharedCache.master) && tw.__hmrSharedCache.master !== masterData) {
                                    const idxSc = tw.__hmrSharedCache.master.findIndex(m => String(m.id) === String(cleanRec.id));
                                    if (idxSc !== -1) tw.__hmrSharedCache.master[idxSc] = Object.assign({}, tw.__hmrSharedCache.master[idxSc], cleanRec);
                                    else tw.__hmrSharedCache.master.unshift(cleanRec);
                                } else {
                                    tw.__hmrSharedCache.master = masterData;
                                }
                                if (!tw.__hmrSharedCache.ts) tw.__hmrSharedCache.ts = {};
                                tw.__hmrSharedCache.ts.master = Date.now();
                            }
                            tw.__hmrMasterDataVersion = (tw.__hmrMasterDataVersion || 0) + 1;
                            tw.__hmrBeratMapCache = null;
                        } catch (e) {}
                        if (typeof updateGlobalFilters === 'function') updateGlobalFilters();
                        if (document.getElementById('page-master')?.classList.contains('active') && typeof renderMaster === 'function') renderMaster();
                    } else if (!skipMasterPut) {
                        try {
                            const tw = window.top || window;
                            if (tw.__hmrSharedCache && Array.isArray(tw.__hmrSharedCache.master)) {
                                const idxSc = tw.__hmrSharedCache.master.findIndex(m => String(m.id) === String(cleanRec.id));
                                if (idxSc !== -1) tw.__hmrSharedCache.master[idxSc] = Object.assign({}, tw.__hmrSharedCache.master[idxSc], cleanRec);
                                else tw.__hmrSharedCache.master.unshift(cleanRec);
                                if (!tw.__hmrSharedCache.ts) tw.__hmrSharedCache.ts = {};
                                tw.__hmrSharedCache.ts.master = Date.now();
                            }
                            window.__hmrMasterDataVersion = (window.__hmrMasterDataVersion || 0) + 1;
                            tw.__hmrMasterDataVersion = (tw.__hmrMasterDataVersion || 0) + 1;
                            tw.__hmrBeratMapCache = null;
                        } catch (e) {}
                    }
                    if (payload.eventType === 'INSERT') {
                        window.dispatchEvent(new CustomEvent('hmr-master-baru', { detail: cleanRec }));
                    } else if (payload.eventType === 'UPDATE') {
                        window.dispatchEvent(new CustomEvent('hmr-master-ubah', { detail: { baru: cleanRec, lama: payload.old || null } }));
                    }
                }
            } catch (e) {}
            handleSmartRefresh();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'setoran_pusat' }, async (payload) => {
            try {
                const rec = payload && payload.new;
                if (!rec || !rec.id) return;
                const lokal = await dbLokal.setoran_pusat.get(rec.id).catch(() => null);
                if (lokal && lokal.syncstatus === 0) return;
                const tCloud = new Date(rec.updated_at || 0).getTime() || 0;
                const tLokal = lokal ? (new Date(lokal.updated_at || 0).getTime() || 0) : 0;
                if (lokal && tCloud < tLokal) return;

                await dbLokal.setoran_pusat.put(Object.assign({}, rec, { disetor: Number(rec.disetor) || 0, syncstatus: 1 }));
                let mem = {};
                try { mem = JSON.parse(localStorage.getItem('DataSetoranPusat')) || {}; } catch (e) { mem = {}; }
                mem[rec.id] = Number(rec.disetor) || 0;
                localStorage.setItem('DataSetoranPusat', JSON.stringify(mem));
                window.__hmrCacheSetoran = null;

                // Debounce 500ms: jika "Setor Semua" kirim 100 event, renderRekap cukup jalan 1x
                if (document.getElementById('page-rekap')?.classList.contains('active') && typeof renderRekap === 'function') {
                    clearTimeout(debounceSetoranTimer);
                    debounceSetoranTimer = setTimeout(() => { renderRekap(); }, 500);
                }
            } catch (e) {}
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'logs' }, async (payload) => {
            try {
                const rec = payload && payload.new;
                if (rec && rec.id) {
                    await dbLokal.logs.put(Object.assign({}, rec, { syncstatus: 1 })).catch(() => {});
                    try { window.dispatchEvent(new CustomEvent('hmr-log-baru', { detail: rec })); } catch (e) {}
                }
                if (document.getElementById('page-notif')?.classList.contains('active') && typeof renderLogAktivitas === 'function') {
                    clearTimeout(debounceLogTimer);
                    debounceLogTimer = setTimeout(() => { renderLogAktivitas(true, false); }, 1000);
                }
            } catch (e) {}
        })
        window.__hmrRealtimeChannel = channel;
        channel.subscribe((status, err) => {
            if (myRtGen !== __hmrRtGen) return;
            if (status === 'SUBSCRIBED') {
                const perluCatchup = Boolean(window.__hmrWasRtDisconnected);
                window.__hmrWasRtDisconnected = false;
                window.__hmrRealtimeConnecting = false;
                window.__hmrRealtimeConnected = true;
                window.__hmrRtRetryDelayMs = 5000;
                clearTimeout(window.__hmrRtReconnectTimer);
                console.log("✅ KONEKSI REALTIME AKTIF (orders, pembukuan, master, setoran_pusat, logs)!");
                if (perluCatchup && typeof window.__hmrTarikDeltaOrdersCepat === 'function') {
                    setTimeout(() => { try { window.__hmrTarikDeltaOrdersCepat(); } catch (eCu) {} }, 600);
                }
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                window.__hmrWasRtDisconnected = true;
                window.__hmrRealtimeConnecting = false;
                window.__hmrRealtimeConnected = false;
                console.warn("⚠️ Koneksi Realtime terputus (" + status + "), menyambung ulang...", err || "");
                if (navigator.onLine && !document.hidden) _hmrJadwalkanReconnectRealtime();
            }
        });
    } catch (e) {
        window.__hmrRealtimeConnecting = false;
        window.__hmrRealtimeConnected = false;
        if (navigator.onLine && !document.hidden) _hmrJadwalkanReconnectRealtime();
        console.error("Gagal menginisialisasi Realtime:", e);
    }
}
window.inisialisasiSupabaseRealtime = inisialisasiSupabaseRealtime;

document.addEventListener('DOMContentLoaded', () => {
    initDeviceId();
    // Di dalam iframe SPA: delegasikan pembersihan log, Realtime & cek kapasitas ke top shell saja
    if (_hmrIsChildIframe) return;
    bersihkanLogLama();
    inisialisasiSupabaseRealtime();
    cekKapasitasSupabase();
});

// ==========================================
// PENDENGAR JARINGAN OTOMATIS (AUTO-RECOVERY)
// ==========================================
window.addEventListener('online', async () => {
    console.log("🌐 Koneksi Internet Terhubung Kembali! Menyinkronkan data...");
    try {
        const topWinNet = (function () { try { return window.top || window; } catch (e) { return window; } })();
        const offSince = Number((topWinNet && topWinNet.__hmrOfflineSinceMs) || 0);
        if (offSince > 0) {
            const durasiOff = Date.now() - offSince;
            topWinNet.__hmrOfflineSinceMs = 0;
            if (durasiOff >= 300000) {
                topWinNet.__hmrReconnectOverlapMs = Math.min(86400000, durasiOff + 300000);
                topWinNet.__hmrReconnectOverlapUntil = Date.now() + 60000;
            }
        }
    } catch (eNet) {}
    if (window.self !== window.top) return;

    // Aktifkan ulang koneksi Realtime jika sebelumnya terputus
    inisialisasiSupabaseRealtime();
    
    // Paksa update data ke server lalu refresh layar Windows/Tabel
    if (typeof jalankanPenyegaranLayarWindows === 'function') {
        // Beri jeda 1 detik agar koneksi benar-benar stabil sebelum narik data
        setTimeout(() => {
            jalankanPenyegaranLayarWindows();
        }, 1000);
    }
});

window.addEventListener('offline', () => {
    console.log("🚫 Koneksi Internet Terputus! Beralih ke Mode Lokal.");
    try {
        const topWinNet = (function () { try { return window.top || window; } catch (e) { return window; } })();
        if (topWinNet && !topWinNet.__hmrOfflineSinceMs) topWinNet.__hmrOfflineSinceMs = Date.now();
    } catch (eNet) {}
    // Supabase Realtime otomatis mati sendiri saat offline, tidak perlu dimatikan manual
});

// === INTEGRASI OTOMATIS STOK SACHA START ===
const SACHA_SUPABASE_URL = "https://kpbjsuacolcdeuzhcniz.supabase.co";
const SACHA_SUPABASE_KEY = "sb_publishable_-G4-j4rDl_d236doPt8bKw_DX0EUXL8";
const SACHA_CACHE_KEY = "sacha_master_barang_cache";

window.__sachaMasterList = [];
try {
    const _topSacha = _hmrGetTopProxy();
    if (_topSacha && Array.isArray(_topSacha.__sachaMasterList)) {
        window.__sachaMasterList = _topSacha.__sachaMasterList;
    } else {
        window.__sachaMasterList = JSON.parse(localStorage.getItem(SACHA_CACHE_KEY) || "[]");
    }
} catch (e) { window.__sachaMasterList = []; }

window.__hmrSachaMergeStats = window.__hmrSachaMergeStats || { runs: 0, memoHits: 0 };

function normSachaTeks(v) {
    return String(v || "").replace(/\s+/g, " ").trim().toLowerCase();
}

function getHeadersSacha() {
    return {
        "apikey": SACHA_SUPABASE_KEY,
        "Authorization": "Bearer " + SACHA_SUPABASE_KEY,
        "Content-Type": "application/json"
    };
}

window.gabungkanStokSachaKeMaster = function(listMasterAsli) {
    const sumber = Array.isArray(listMasterAsli)
        ? listMasterAsli
        : (typeof masterData !== "undefined" && Array.isArray(masterData) ? masterData : []);

    const tw = (function () { try { return window.top || window; } catch (e) { return window; } })();
    const listSacha = (tw && Array.isArray(tw.__sachaMasterList) && tw.__sachaMasterList.length >= (Array.isArray(window.__sachaMasterList) ? window.__sachaMasterList.length : 0))
        ? tw.__sachaMasterList
        : (Array.isArray(window.__sachaMasterList) ? window.__sachaMasterList : []);

    // Memoize berdasarkan referensi/versi master + versi Sacha agar tidak mengkloning 152K array & 456K regex berulang
    const masterVerNow = Number((tw && tw.__hmrMasterDataVersion) || window.__hmrMasterDataVersion || 0);
    const sachaVerNow = Number((tw && tw.__hmrSachaDataVersion) || window.__hmrSachaDataVersion || 0);
    const sachaSigNow = listSacha.length + "|" + sachaVerNow;
    const memoStore = tw || window;
    const memo = memoStore.__hmrSachaMergeMemo;
    if (
        memo &&
        memo.sachaSig === sachaSigNow &&
        memo.masterVer === masterVerNow &&
        Array.isArray(memo.result) &&
        (sumber === memo.result || (sumber === memo.srcRef && sumber.length === memo.srcLen))
    ) {
        window.__hmrSachaMergeStats.memoHits++;
        if (tw && tw.__hmrSachaMergeStats && tw !== window) tw.__hmrSachaMergeStats.memoHits++;
        return memo.result;
    }

    window.__hmrSachaMergeStats.runs++;
    if (tw && tw.__hmrSachaMergeStats && tw !== window) tw.__hmrSachaMergeStats.runs++;

    const masterPoBersih = sumber.filter(m => !m._isSachaOnly);

    const mapByKode = new Map();
    const mapByNama = new Map();
    listSacha.forEach(s => {
        if (s.kode) mapByKode.set(normSachaTeks(s.kode), s);
        if (s.nama) mapByNama.set(normSachaTeks(s.nama), s);
    });

    const kodeTertaut = new Set();
    masterPoBersih.forEach(m => {
        const kVarian = normSachaTeks(m.varian);
        const kGabung = normSachaTeks(`${m.sarimbit || ""} ${m.barang || ""} ${m.varian || ""} ${m.size || ""}`);
        const kBarang = normSachaTeks(m.barang);
        const cocok = mapByKode.get(kVarian) || mapByNama.get(kGabung) || mapByNama.get(kBarang);
        if (cocok) {
            m._sachaKode = cocok.kode;
            m._sachaStok = Number(cocok.stok) || 0;
            kodeTertaut.add(normSachaTeks(cocok.kode));
        }
    });

    const tambahanSacha = [];
    listSacha.forEach(s => {
        if (kodeTertaut.has(normSachaTeks(s.kode))) return;
        tambahanSacha.push({
            id: "sacha-" + s.kode,
            pusat: s.kategori || "STOK SACHA",
            sarimbit: "STOK SACHA",
            barang: s.nama,
            varian: s.kode,
            size: "READY",
            harga: 0,
            berat: 0,
            stok: Number(s.stok) || 0,
            _isSachaOnly: true,
            _sachaKode: s.kode,
            _sachaNama: s.nama,
            _sachaStok: Number(s.stok) || 0
        });
    });

    const hasilGabungan = masterPoBersih.concat(tambahanSacha);
    if (!Array.isArray(listMasterAsli) && typeof masterData !== "undefined" && Array.isArray(masterData)) {
        masterData.length = 0;
        for (let i = 0; i < hasilGabungan.length; i++) {
            masterData.push(hasilGabungan[i]);
        }
        window.__hmrMasterDataVersion = (window.__hmrMasterDataVersion || 0) + 1;
        window.cacheBeratMaster = null;
        try {
            if (tw.__hmrSharedCache) {
                tw.__hmrSharedCache.master = masterData;
                if (!tw.__hmrSharedCache.ts) tw.__hmrSharedCache.ts = {};
                tw.__hmrSharedCache.ts.master = Date.now();
            }
            tw.__hmrMasterDataVersion = (tw.__hmrMasterDataVersion || 0) + 1;
            tw.__hmrBeratMapCache = null;
        } catch (e) {}
    }
    const finalMasterVer = Number((tw && tw.__hmrMasterDataVersion) || window.__hmrMasterDataVersion || 0);
    memoStore.__hmrSachaMergeMemo = {
        srcRef: sumber,
        srcLen: sumber.length,
        masterVer: finalMasterVer,
        sachaSig: sachaSigNow,
        result: (!Array.isArray(listMasterAsli) && typeof masterData !== "undefined" && Array.isArray(masterData)) ? masterData : hasilGabungan
    };
    return memoStore.__hmrSachaMergeMemo.result;
};

window.muatMasterStokSachaOtomatis = async function(paksaCloud = true) {
    let adaPerubahanSacha = false;
    if (navigator.onLine && paksaCloud) {
        try {
            const res = await fetchDenganTimeout(`${SACHA_SUPABASE_URL}/rest/v1/master_barang?select=kode,nama,kategori,stok&order=kode.asc&limit=5000`, {
                headers: getHeadersSacha()
            });
            if (res.ok) {
                const rows = await res.json();
                if (Array.isArray(rows)) {
                    const daftarBaru = rows.map(r => ({
                        kode: String(r.kode || "").trim(),
                        nama: String(r.nama || "").trim(),
                        kategori: String(r.kategori || "").trim(),
                        stok: Number(r.stok) || 0
                    }));
                    const jsonBaru = JSON.stringify(daftarBaru);
                    const jsonLama = localStorage.getItem(SACHA_CACHE_KEY) || "";
                    if (jsonBaru !== jsonLama || !Array.isArray(window.__sachaMasterList) || window.__sachaMasterList.length === 0) {
                        window.__sachaMasterList = daftarBaru;
                        window.__hmrSachaDataVersion = (window.__hmrSachaDataVersion || 0) + 1;
                        try {
                            if (window.top && window.top !== window) {
                                window.top.__sachaMasterList = daftarBaru;
                                window.top.__hmrSachaDataVersion = (window.top.__hmrSachaDataVersion || 0) + 1;
                            }
                        } catch (eTwS) {}
                        localStorage.setItem(SACHA_CACHE_KEY, jsonBaru);
                        adaPerubahanSacha = true;
                    }
                }
            }
        } catch (e) {}
    }
    if (adaPerubahanSacha || !paksaCloud || !window.__hmrSachaMergedOnce) {
        window.__hmrSachaMergedOnce = true;
        window.gabungkanStokSachaKeMaster();
    }
    return window.__sachaMasterList;
};

function cariItemSachaUntukOrder(it) {
    const listSacha = Array.isArray(window.__sachaMasterList) ? window.__sachaMasterList : [];
    if (!it || listSacha.length === 0) return null;
    if (it._sachaKode) {
        return listSacha.find(s => normSachaTeks(s.kode) === normSachaTeks(it._sachaKode)) || null;
    }
    const kVarian = normSachaTeks(it.varian);
    const kBarang = normSachaTeks(it.barang);
    const kGabung = normSachaTeks(`${it.sarimbit || ""} ${it.barang || ""} ${it.varian || ""} ${it.size || ""}`);

    return listSacha.find(s => normSachaTeks(s.kode) === kVarian)
        || listSacha.find(s => normSachaTeks(s.nama) === kBarang)
        || listSacha.find(s => normSachaTeks(s.nama) === kGabung)
        || null;
}

const HMR_SACHA_STOK_QUEUE_KEY = "hmr_sacha_stok_queue_v1";
function bacaAntreanStokSacha() {
    try {
        const arr = JSON.parse(localStorage.getItem(HMR_SACHA_STOK_QUEUE_KEY) || "[]");
        return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
}
function simpanAntreanStokSacha(arr) {
    try {
        if (!Array.isArray(arr) || arr.length === 0) localStorage.removeItem(HMR_SACHA_STOK_QUEUE_KEY);
        else localStorage.setItem(HMR_SACHA_STOK_QUEUE_KEY, JSON.stringify(arr.slice(-300)));
    } catch (e) {}
}
function tambahAntreanStokSacha(entri) {
    const q = bacaAntreanStokSacha();
    q.push(Object.assign({ ts: Date.now() }, entri));
    simpanAntreanStokSacha(q);
}
window.flushAntreanStokSachaOffline = async function() {
    if (!navigator.onLine) return 0;
    const q = bacaAntreanStokSacha();
    if (!q.length) return 0;
    const sisa = [];
    let terkirim = 0;
    for (let i = 0; i < q.length; i++) {
        const it = q[i];
        if (!it || !it.kode || !it.deltaQty) continue;
        try {
            const getRes = await fetchDenganTimeout(`${SACHA_SUPABASE_URL}/rest/v1/master_barang?kode=eq.${encodeURIComponent(it.kode)}&select=kode,stok`, {
                headers: getHeadersSacha()
            }, 8000);
            if (!getRes || !getRes.ok) { sisa.push(it); continue; }
            const rows = await getRes.json().catch(() => []);
            const cloudStok = (Array.isArray(rows) && rows[0]) ? (Number(rows[0].stok) || 0) : 0;
            const stokBaru = Math.max(0, cloudStok - Number(it.deltaQty));
            const patchRes = await fetchDenganTimeout(`${SACHA_SUPABASE_URL}/rest/v1/master_barang?kode=eq.${encodeURIComponent(it.kode)}`, {
                method: "PATCH",
                headers: getHeadersSacha(),
                body: JSON.stringify({ stok: stokBaru })
            }, 8000);
            if (!patchRes || !patchRes.ok) { sisa.push(it); continue; }
            await fetchDenganTimeout(`${SACHA_SUPABASE_URL}/rest/v1/transaksi`, {
                method: "POST",
                headers: getHeadersSacha(),
                body: JSON.stringify([{
                    waktu: it.waktu || new Date().toLocaleDateString("en-CA"),
                    kode: it.kode,
                    nama: (it.nama || it.kode) + (it.labelKet || " (Order PO Offline)"),
                    jumlah: Math.abs(Number(it.deltaQty)),
                    jenis: Number(it.deltaQty) > 0 ? "barangKeluar" : "barangMasuk"
                }])
            }, 8000).catch(() => {});
            terkirim++;
        } catch (e) {
            sisa.push(it);
        }
    }
    simpanAntreanStokSacha(sisa);
    return terkirim;
};

async function prosesPotongStokKeduanya(daftarMutasi, keterangan = "") {
    // daftarMutasi: Array<{ item, deltaQty }> (deltaQty > 0 = potong stok, deltaQty < 0 = kembalikan stok)
    if (!Array.isArray(daftarMutasi) || daftarMutasi.length === 0) return;
    const todayYmd = new Date().toLocaleDateString("en-CA");

    for (const mut of daftarMutasi) {
        const { item, deltaQty } = mut;
        if (!item || !deltaQty) continue;

        // 1. Potong / Sesuaikan stok di memori Master PO jika item memiliki stok
        if (typeof masterData !== "undefined" && Array.isArray(masterData)) {
            masterData.forEach(m => {
                if (!m._isSachaOnly && typeof m.stok === "number" &&
                    normSachaTeks(m.sarimbit) === normSachaTeks(item.sarimbit) &&
                    normSachaTeks(m.barang) === normSachaTeks(item.barang) &&
                    normSachaTeks(m.varian) === normSachaTeks(item.varian) &&
                    normSachaTeks(m.size) === normSachaTeks(item.size)) {
                    m.stok = Math.max(0, m.stok - deltaQty);
                }
            });
        }

        // 2. Potong / Sesuaikan stok di Supabase Stok Sacha (master_barang + transaksi), antrekan jika offline/gagal
        const sachaItem = cariItemSachaUntukOrder(item);
        if (sachaItem) {
            const stokBaru = Math.max(0, (Number(sachaItem.stok) || 0) - deltaQty);
            sachaItem.stok = stokBaru;
            window.__hmrSachaDataVersion = (window.__hmrSachaDataVersion || 0) + 1;
            try { localStorage.setItem(SACHA_CACHE_KEY, JSON.stringify(window.__sachaMasterList)); } catch (eLs) {}
            const labelKet = keterangan ? ` (PO: ${keterangan})` : " (Order PO)";

            if (navigator.onLine) {
                try {
                    const pRes = await fetchDenganTimeout(`${SACHA_SUPABASE_URL}/rest/v1/master_barang?kode=eq.${encodeURIComponent(sachaItem.kode)}`, {
                        method: "PATCH",
                        headers: getHeadersSacha(),
                        body: JSON.stringify({ stok: stokBaru })
                    });
                    if (!pRes || !pRes.ok) throw new Error("HTTP " + (pRes ? pRes.status : "err"));

                    const jenisLog = deltaQty > 0 ? "barangKeluar" : "barangMasuk";
                    await fetchDenganTimeout(`${SACHA_SUPABASE_URL}/rest/v1/transaksi`, {
                        method: "POST",
                        headers: getHeadersSacha(),
                        body: JSON.stringify([{
                            waktu: todayYmd,
                            kode: sachaItem.kode,
                            nama: sachaItem.nama + labelKet,
                            jumlah: Math.abs(deltaQty),
                            jenis: jenisLog
                        }])
                    });
                } catch (e) {
                    tambahAntreanStokSacha({ kode: sachaItem.kode, nama: sachaItem.nama, deltaQty: deltaQty, waktu: todayYmd, labelKet: labelKet });
                }
            } else {
                tambahAntreanStokSacha({ kode: sachaItem.kode, nama: sachaItem.nama, deltaQty: deltaQty, waktu: todayYmd, labelKet: labelKet });
            }
        }
    }
    window.gabungkanStokSachaKeMaster();
}

// Kaitkan ke DatabaseAPI (getAllData, saveOrders, hapusSatuBaris, hapusDataCustomer)
if (window.DatabaseAPI && !window.DatabaseAPI.__sachaIntegrated) {
    window.DatabaseAPI.__sachaIntegrated = true;

    const _origGetAllData = window.DatabaseAPI.getAllData;
    window.DatabaseAPI.getAllData = async function(onSuccess, onFailure) {
        const wrappedSuccess = function(res) {
            if (res && Array.isArray(res.master)) {
                res.master = window.gabungkanStokSachaKeMaster(res.master);
            }
            if (typeof onSuccess === "function") onSuccess(res);
        };
        const out = await _origGetAllData.call(this, wrappedSuccess, onFailure);
        const nowSacha = Date.now();
        const butuhSegarSacha = !window.__hmrLastSachaAutoLoadAt || (nowSacha - window.__hmrLastSachaAutoLoadAt) > 600000;
        if (!window.__hmrSkipSachaAutoLoad && butuhSegarSacha) {
            window.__hmrLastSachaAutoLoadAt = nowSacha;
            Promise.resolve()
                .then(() => window.muatMasterStokSachaOtomatis(true))
                .then(() => {
                    if (typeof masterData !== "undefined" && Array.isArray(masterData)) {
                        if (typeof updateGlobalFilters === "function") updateGlobalFilters();
                    }
                })
                .catch(() => {});
        }
        return out;
    };

    // Wrapper _origSaveOrders digabungkan langsung ke saveOrders V32 agar tidak potong stok 2x

    const _origHapusBaris = window.DatabaseAPI.hapusSatuBaris;
    window.DatabaseAPI.hapusSatuBaris = async function(idBaris, onSuccess) {
        let itemHapus = null;
        if (typeof dbLokal !== "undefined" && dbLokal.orders) {
            try {
                itemHapus = await dbLokal.orders.get(idBaris);
                if (!itemHapus && Number.isFinite(Number(idBaris))) itemHapus = await dbLokal.orders.get(Number(idBaris));
                if (!itemHapus) itemHapus = await dbLokal.orders.get(String(idBaris));
            } catch (e) {}
        }
        const res = await _origHapusBaris.call(this, idBaris, onSuccess);
        if (itemHapus && (Number(itemHapus.jumlah) || 0) > 0) {
            prosesPotongStokKeduanya([{ item: itemHapus, deltaQty: -(Number(itemHapus.jumlah) || 0) }], "Batal " + (itemHapus.customer || "")).catch(() => {});
        }
        return res;
    };

    const _origHapusCustomer = window.DatabaseAPI.hapusDataCustomer;
    window.DatabaseAPI.hapusDataCustomer = async function(idCustomer, onSuccess) {
        let itemsHapus = [];
        if (typeof orderData !== "undefined" && Array.isArray(orderData)) {
            itemsHapus = orderData.filter(o => String(o.idcustomer || o.idCustomer || "").trim() === String(idCustomer || "").trim() && o.syncstatus !== -1);
        }
        const res = await _origHapusCustomer.call(this, idCustomer, onSuccess);
        if (itemsHapus.length > 0) {
            const mutasi = itemsHapus.map(it => ({ item: it, deltaQty: -(Number(it.jumlah) || 0) }));
            prosesPotongStokKeduanya(mutasi, "Hapus " + (itemsHapus[0].customer || "")).catch(() => {});
        }
        return res;
    };
}

// Tampilkan lencana sisa Stok Sacha di modal pencarian produk Input Order
function tempelBadgeStokSachaDiKatalog() {
    const wadah = document.getElementById("hasilPencarianBesar");
    const listSacha = Array.isArray(window.__sachaMasterList) ? window.__sachaMasterList : [];
    if (!wadah || listSacha.length === 0) return;

    const mapKode = new Map();
    const mapNama = new Map();
    listSacha.forEach(s => {
        if (s.kode) mapKode.set(normSachaTeks(s.kode), s);
        if (s.nama) mapNama.set(normSachaTeks(s.nama), s);
    });

    Array.from(wadah.children).forEach(card => {
        if (card.querySelector(".badge-stok-sacha-live")) return;
        const teks = normSachaTeks(card.innerText || "");
        let cocok = null;
        for (const [k, obj] of mapKode.entries()) {
            if (k && teks.includes(k)) { cocok = obj; break; }
        }
        if (!cocok) {
            for (const [n, obj] of mapNama.entries()) {
                if (n && teks.includes(n)) { cocok = obj; break; }
            }
        }
        if (!cocok) return;

        const sisa = Number(cocok.stok) || 0;
        const badge = document.createElement("div");
        badge.className = "badge-stok-sacha-live mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px]";
        badge.innerHTML = `
            <span class="font-bold text-slate-400">SKU: ${cocok.kode}</span>
            <span class="px-2 py-0.5 rounded-full font-black ${sisa > 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-600 border border-rose-200'}">
                Stok Sacha: ${sisa} Pcs
            </span>`;
        card.appendChild(badge);
    });
}

document.addEventListener("DOMContentLoaded", () => {
    if (window.__hmrSkipSachaAutoLoad || _hmrIsChildIframe) return;
    window.muatMasterStokSachaOtomatis(true);
    const wadahKatalog = document.getElementById("hasilPencarianBesar");
    if (wadahKatalog && typeof MutationObserver !== "undefined") {
        new MutationObserver(() => tempelBadgeStokSachaDiKatalog()).observe(wadahKatalog, { childList: true });
    }
});
// === INTEGRASI OTOMATIS STOK SACHA END ===

// AUTO-MUAT MASTER STOK SACHA TANPA INPUT VVIP MANUAL (hanya di top shell)
if (typeof window !== "undefined" && !window.__autoLoadSachaDone && !_hmrIsChildIframe) {
    window.__autoLoadSachaDone = true;
    setTimeout(function () {
        if (window.__hmrSkipSachaAutoLoad) return;
        if (typeof window.muatMasterStokSachaOtomatis === "function") {
            window.muatMasterStokSachaOtomatis(false).catch(function () {});
        }
    }, 900);
}

// Auto-kirim ulang data lokal yang tertahan (syncstatus === 0) setiap 25 detik — HANYA di top shell (0 timer duplikat di iframe)
if (!_hmrIsChildIframe) {
    window.__autoRetryPendingSync = setInterval(async () => {
        try {
            if (_hmrIframeTersembunyi()) return;
            if (window.__hmrIsMobileHp && window.__hmrIsMobileHp()) return;
            if (document.hidden || !navigator.onLine || typeof window.DatabaseAPI === 'undefined') return;
            if (typeof window.DatabaseAPI.syncOfflineData === 'function') {
                await window.DatabaseAPI.syncOfflineData();
            }
        } catch (e) {}
    }, 25000);
}

// === PATCH_SYNC_ANTI_GAGAL_V32_START ===
(function() {
  // Daftar kolom resmi 100% sesuai information_schema.columns Supabase
  const KOLOM_RESMI = {
    orders: new Set([
      'id', 'idcustomer', 'customer', 'telepon', 'alamat',
      'pusat', 'sarimbit', 'barang', 'varian', 'size',
      'harga', 'jumlah', 'total', 'berat',
      'cicilan1', 'cicilan2', 'cicilan3', 'ongkir',
      'ekspedisi', 'resi', 'tanggal', 'toko',
      'updated_at', 'syncstatus', 'diskonTipe', 'diskonNilai',
      'isarchived', 'asal_order', 'riwayat_pembayaran'
    ]),
    master: new Set([
      'id', 'pusat', 'sarimbit', 'barang', 'varian', 'size',
      'harga', 'berat', 'updated_at'
    ]),
    pembukuan: new Set([
      'id', 'sarimbit', 'brand', 'total', 'close', 'ready',
      'c1', 'c2', 'bayar', 'dp', 'Lunas',
      'statusKirim', 'statusAlamat', 'isarchived',
      'updated_at', 'isPrinted', 'isInformed', 'omset'
    ]),
    setoran_pusat: new Set([
      'id', 'disetor', 'updated_at'
    ])
  };

  window.__supabaseTableCols = KOLOM_RESMI;

  async function fetchDenganTimeout(url, options, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs || 20000);
    try {
      return await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
    } finally {
      clearTimeout(timer);
    }
  }

  function angkaAman(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  function angkaBulatAman(v) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n) : 0;
  }

  function filterKolomSah(obj, namaTabel) {
    const validCols = KOLOM_RESMI[namaTabel];
    if (!validCols) return obj;
    const out = {};
    Object.keys(obj).forEach(k => {
      if (validCols.has(k) && obj[k] !== undefined) out[k] = obj[k];
    });
    return out;
  }

  function ekstrakKolomTidakValid(errText) {
    if (!errText) return null;
    const m1 = errText.match(/Could not find the '([^']+)' column/i);
    if (m1 && m1[1]) return m1[1];
    const m2 = errText.match(/column "([^"]+)" of relation/i);
    if (m2 && m2[1]) return m2[1];
    return null;
  }

  window.muatSkemaTabelSupabase = async function(namaTabel) {
    return KOLOM_RESMI[namaTabel] || new Set();
  };

  window.bersihkanOrderUntukSupabase = function(o) {
    const numId = Number(o.id);
    const cleanId = (Number.isFinite(numId) && numId > 0) ? Math.floor(numId) : generateNumericID();
    const tglValid = (o.tanggal && !isNaN(new Date(o.tanggal).getTime()))
      ? new Date(o.tanggal).toISOString()
      : new Date().toISOString();
    const updValid = (o.updated_at && !isNaN(new Date(o.updated_at).getTime()))
      ? new Date(o.updated_at).toISOString()
      : new Date().toISOString();

    let rawRwy = o.riwayat_pembayaran;
    if (typeof rawRwy === 'string' && rawRwy.trim()) {
      try { const p = JSON.parse(rawRwy); rawRwy = Array.isArray(p) ? p : []; } catch (e) { rawRwy = []; }
    }
    let riwayatBersih = [];
    let auditBersih = null;
    if (Array.isArray(rawRwy)) {
      rawRwy.forEach(b => {
        if (!b || typeof b !== 'object') return;
        if (hmrIsAuditMeta(b)) {
          auditBersih = hmrMergeAuditObj(auditBersih, b);
          return;
        }
        const nom = angkaAman(b.nominal);
        if (nom <= 0) return;
        const itemB = { nominal: nom, tgl: String(b.tgl || b.tanggal || '') };
        if (b.by) itemB.by = String(b.by).trim().slice(0, 60);
        if (b.at) itemB.at = String(b.at).trim().slice(0, 40);
        riwayatBersih.push(itemB);
      });
    }
    if (auditBersih) {
      if (riwayatBersih.length === 0) {
        const legacyPay = hmrAmbilRiwayatBayarMurni(o);
        if (legacyPay.length > 0) riwayatBersih = legacyPay;
      }
      riwayatBersih.push(auditBersih);
    }

    const base = {
      id: cleanId,
      idcustomer: String(o.idcustomer || o.idCustomer || ('CUST-RECOVERY-' + cleanId)).trim(),
      customer: String(o.customer || '').trim(),
      telepon: String(o.telepon || o.telp || '').trim(),
      alamat: String(o.alamat || '').trim(),
      pusat: String(o.pusat || '').trim(),
      sarimbit: String(o.sarimbit || '').trim(),
      barang: String(o.barang || '').trim(),
      varian: String(o.varian || '').trim(),
      size: String(o.size || '').trim(),
      harga: angkaAman(o.harga),
      jumlah: angkaAman(o.jumlah),
      total: angkaAman(o.total),
      berat: angkaAman(o.berat),
      cicilan1: angkaAman(o.cicilan1),
      cicilan2: angkaAman(o.cicilan2),
      cicilan3: angkaAman(o.cicilan3),
      ongkir: angkaAman(o.ongkir),
      ekspedisi: String(o.ekspedisi || '').trim(),
      resi: String(o.resi || '-').trim() || '-',
      tanggal: tglValid,
      toko: String(o.toko || '').trim(),
      updated_at: updValid,
      syncstatus: o.syncstatus === -1 ? -1 : 1,
      diskonTipe: String(o.diskonTipe || 'none'),
      diskonNilai: angkaAman(o.diskonNilai),
      isarchived: Boolean(o.isarchived === true || o.isArchived === true),
      asal_order: String(o.asal_order || '').trim(),
      riwayat_pembayaran: riwayatBersih
    };
    return filterKolomSah(base, 'orders');
  };

  window.bersihkanMasterUntukSupabase = function(m, waktuSekarang) {
    const numId = Number(m.id);
    if (!Number.isFinite(numId) || numId <= 0) return null;
    const base = {
      id: Math.floor(numId),
      pusat: String(m.pusat || '').trim(),
      sarimbit: String(m.sarimbit || '').trim(),
      barang: String(m.barang || '').trim(),
      varian: String(m.varian || '').trim(),
      size: String(m.size || '').trim(),
      harga: angkaAman(m.harga),
      berat: angkaAman(m.berat),
      updated_at: waktuSekarang || m.updated_at || new Date().toISOString()
    };
    return filterKolomSah(base, 'master');
  };

  window.bersihkanPembukuanUntukSupabase = function(p, waktuSekarang) {
    const numId = Number(p.id);
    if (!Number.isFinite(numId) || numId <= 0) return null;
    const srm = String(p.sarimbit || '').trim();
    if (!srm) return null;
    const base = {
      id: Math.floor(numId),
      sarimbit: srm,
      brand: String(p.brand || p.pusat || '').trim(),
      total: angkaAman(p.total),
      close: String(p.close || ''),
      ready: String(p.ready || ''),
      c1: String(p.c1 || ''),
      c2: String(p.c2 || ''),
      bayar: angkaAman(p.bayar),
      dp: angkaAman(p.dp),
      Lunas: String(p.Lunas || p.lunas || ''),
      statusKirim: String(p.statusKirim || p.statuskirim || ''),
      statusAlamat: String(p.statusAlamat || p.statusalamat || ''),
      isarchived: Boolean(p.isarchived === true || p.isArchived === true),
      updated_at: waktuSekarang || p.updated_at || new Date().toISOString(),
      isPrinted: Boolean(p.isPrinted === true || p.isprinted === true),
      isInformed: Boolean(p.isInformed === true || p.isinformed === true),
      omset: angkaAman(p.omset)
    };
    return filterKolomSah(base, 'pembukuan');
  };

  window.bersihkanSetoranUntukSupabase = function(s, waktuSekarang) {
    if (!s || !s.id) return null;
    const base = {
      id: String(s.id),
      disetor: angkaBulatAman(s.disetor),
      updated_at: waktuSekarang || s.updated_at || new Date().toISOString()
    };
    return filterKolomSah(base, 'setoran_pusat');
  };

  window.kirimBatchTabelAman = async function(namaTabel, cleanedRows, origKeys) {
    const headers = {
      apikey: SUPABASE_KEY,
      Authorization: 'Bearer ' + SUPABASE_KEY,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates'
    };

    const mapUnik = new Map();
    cleanedRows.forEach((row, idx) => {
      if (!row || row.id === undefined || row.id === null) return;
      const k = String(row.id);
      const origKey = Array.isArray(origKeys) ? origKeys[idx] : row.id;
      if (!mapUnik.has(k)) {
        mapUnik.set(k, { payload: row, origKeys: [origKey] });
      } else {
        mapUnik.get(k).origKeys.push(origKey);
      }
    });

    const entries = Array.from(mapUnik.values());
    if (entries.length === 0) {
      return { ok: true, suksesIds: [], suksesOrigKeys: [], gagalList: [], lastError: '' };
    }

    let payload = window.samakanKunciBatch(entries.map(e => e.payload));

    for (let attempt = 0; attempt < 6; attempt++) {
      let res;
      try {
        res = await fetchDenganTimeout(SUPABASE_URL + '/rest/v1/' + namaTabel + '?on_conflict=id', {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(payload)
        }, 25000);
      } catch (errNet) {
        const msg = errNet.name === 'AbortError' ? 'Timeout koneksi (>25 detik)' : (errNet.message || 'Jaringan terputus');
        return { ok: false, suksesIds: [], suksesOrigKeys: [], gagalList: entries.map(e => ({ id: e.payload.id, error: msg })), lastError: msg };
      }

      if (res.ok) {
        const allOrig = [];
        entries.forEach(e => e.origKeys.forEach(ok => allOrig.push(ok)));
        return { ok: true, suksesIds: payload.map(p => p.id), suksesOrigKeys: allOrig, gagalList: [], lastError: '' };
      }

      const errText = await res.text().catch(() => '');
      const badCol = ekstrakKolomTidakValid(errText);
      if (badCol) {
        if (KOLOM_RESMI[namaTabel]) KOLOM_RESMI[namaTabel].delete(badCol);
        payload = payload.map(item => {
          const copy = Object.assign({}, item);
          delete copy[badCol];
          return copy;
        });
        continue;
      }

      if (res.status === 401 || res.status === 403) {
        const authErr = 'HTTP ' + res.status + ' (Akses RLS ditolak): ' + errText.slice(0, 140);
        return { ok: false, suksesIds: [], suksesOrigKeys: [], gagalList: entries.map(e => ({ id: e.payload.id, error: authErr })), lastError: authErr };
      }

      if (payload.length > 1) {
        const suksesIds = [];
        const suksesOrigKeys = [];
        const gagalList = [];
        let lastError = 'HTTP ' + res.status + ': ' + errText.slice(0, 150);

        for (let idx = 0; idx < payload.length; idx++) {
          let itemSatu = Object.assign({}, payload[idx]);
          try {
            const rSingle = await fetchDenganTimeout(SUPABASE_URL + '/rest/v1/' + namaTabel + '?on_conflict=id', {
              method: 'POST',
              headers: headers,
              body: JSON.stringify([itemSatu])
            }, 15000);
            if (rSingle.ok) {
              suksesIds.push(itemSatu.id);
              entries[idx].origKeys.forEach(ok => suksesOrigKeys.push(ok));
            } else {
              const eSingle = await rSingle.text().catch(() => '');
              lastError = 'ID ' + itemSatu.id + ' HTTP ' + rSingle.status + ': ' + eSingle.slice(0, 140);
              gagalList.push({ id: itemSatu.id, error: lastError });
            }
          } catch (errNetSatu) {
            lastError = 'ID ' + itemSatu.id + ': ' + (errNetSatu.message || 'Jaringan terputus');
            gagalList.push({ id: itemSatu.id, error: lastError });
          }
        }
        return { ok: gagalList.length === 0, suksesIds: suksesIds, suksesOrigKeys: suksesOrigKeys, gagalList: gagalList, lastError: lastError };
      }

      const singleErr = 'ID ' + (payload[0] && payload[0].id) + ' HTTP ' + res.status + ': ' + errText.slice(0, 150);
      return { ok: false, suksesIds: [], suksesOrigKeys: [], gagalList: [{ id: payload[0] && payload[0].id, error: singleErr }], lastError: singleErr };
    }

    return { ok: false, suksesIds: [], suksesOrigKeys: [], gagalList: [], lastError: 'Gagal sinkronisasi setelah percobaan ulang.' };
  };

  window.kirimBatchOrdersAman = async function(rawRows) {
    const origKeys = rawRows.map(r => r.id);
    const cleaned = rawRows.map(r => window.bersihkanOrderUntukSupabase(r));
    return await window.kirimBatchTabelAman('orders', cleaned, origKeys);
  };

  window.segarkanTampilanSemuaHalaman = function(res) {
    if (!res) return;
    const mainElement = document.querySelector('main');
    const posisiScrollAsli = mainElement ? mainElement.scrollTop : 0;
    if (typeof masterData !== 'undefined') {
      masterData = res.master || [];
      window.cacheBeratMaster = null;
    }
    if (typeof orderData !== 'undefined') orderData = res.orders || [];
    if (typeof pembukuanData !== 'undefined') pembukuanData = res.pembukuan || [];
    if (window.tabStateMemori && window.tabStateMemori.perluUpdate) {
      window.tabStateMemori.perluUpdate.slip = true;
      window.tabStateMemori.perluUpdate.rekap = true;
      window.tabStateMemori.perluUpdate.master = true;
      window.tabStateMemori.perluUpdate.dashboardsumber = true;
    }
    if (typeof updateGlobalFilters === 'function') updateGlobalFilters();
    if (document.getElementById('page-slip')?.classList.contains('active') && typeof renderSlip === 'function') renderSlip();
    if (document.getElementById('page-rekap')?.classList.contains('active') && typeof renderRekap === 'function') renderRekap();
    if (document.getElementById('page-master')?.classList.contains('active') && typeof renderMaster === 'function') renderMaster();
    if (typeof muatDataPembukuan === 'function' && !window.__hmrBukuMuatSedangJalan) muatDataPembukuan();
    if (mainElement) {
      setTimeout(() => { mainElement.scrollTop = posisiScrollAsli; }, 20);
    }
  };

  async function tandaiOrdersLokalTerkirim(origKeys, waktuUpdate, expectedUpdatedAt) {
    if (!Array.isArray(origKeys) || origKeys.length === 0) return;
    const keysAmanHapus = [];
    for (const k of origKeys) {
      try {
        let keyValid = k;
        let lo = await dbLokal.orders.get(k).catch(() => null);
        if (!lo) {
          const numK = Number(k);
          if (Number.isFinite(numK)) {
            lo = await dbLokal.orders.get(numK).catch(() => null);
            if (lo) keyValid = numK;
          }
        }
        if (!lo) {
          const strK = String(k);
          lo = await dbLokal.orders.get(strK).catch(() => null);
          if (lo) keyValid = strK;
        }
        if (lo && (lo.syncstatus === -1 || String(lo.syncstatus) === '-1')) {
          keysAmanHapus.push(k);
          continue;
        }
        if (lo && expectedUpdatedAt) {
          const exp = expectedUpdatedAt instanceof Map ? expectedUpdatedAt.get(String(k)) : expectedUpdatedAt;
          if (exp !== undefined && exp !== null && exp !== '' && lo.updated_at && String(lo.updated_at) !== String(exp)) {
            continue;
          }
        }
        const updateObj = waktuUpdate ? { syncstatus: 1, updated_at: waktuUpdate } : { syncstatus: 1 };
        if (lo) await dbLokal.orders.update(keyValid, updateObj);
        keysAmanHapus.push(k);
      } catch (e) {}
    }
    if (keysAmanHapus.length > 0) hapusVaultOrderPending(keysAmanHapus);
  }

  /* HMR_DEL_QUEUE_CAS_V1 */
  async function kirimAntreanHapusOrders(deletedRows) {
    let sukses = 0, gagal = 0, lastError = "";
    const hdrAuth = { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY };
    for (const d of deletedRows) {
      try {
        const idEnc = encodeURIComponent(String(d.id));
        const chk = await fetchDenganTimeout(SUPABASE_URL + "/rest/v1/orders?select=id,updated_at,syncstatus&id=eq." + idEnc, { headers: hdrAuth }, 10000);
        if (!chk) { gagal++; lastError = "Hapus ID " + d.id + ": offline"; continue; }
        if (chk.status === 401 || chk.status === 403 || chk.status === 429) { lastError = "HTTP " + chk.status; gagal++; break; }
        if (!chk.ok) { lastError = "Cek hapus ID " + d.id + " HTTP " + chk.status; gagal++; continue; }
        const dRows = await chk.json().catch(function () { return null; });
        if (!Array.isArray(dRows)) { gagal++; continue; }
        if (dRows.length === 0) {
          await _hmrDeleteOrderFlex(d.id);
          sukses++; continue;
        }
        const srvRaw = dRows[0].updated_at || "";
        const srvMs = srvRaw ? (new Date(srvRaw).getTime() || 0) : 0;
        const locMs = d.updated_at ? (new Date(d.updated_at).getTime() || 0) : 0;
        if (Number(dRows[0].syncstatus) !== -1 && srvMs > locMs && (locMs > 0 || srvMs > 0)) {
          catatKonflikSync({ jenis: "order_delete", id: d.id, localUpdatedAt: d.updated_at || "", serverUpdatedAt: srvRaw });
          const restRes = await fetchDenganTimeout(SUPABASE_URL + "/rest/v1/orders?select=*&id=eq." + idEnc, { headers: hdrAuth }, 10000);
          if (restRes && restRes.ok) {
            const restArr = await restRes.json().catch(function () { return []; });
            if (Array.isArray(restArr) && restArr[0]) {
              await _hmrReplaceOrderFlex(restArr[0]);
              if (window.__hmrDeletedOrderIds) window.__hmrDeletedOrderIds.delete(String(d.id));
            }
          }
          continue;
        }
        const cond = srvRaw ? ("&updated_at=lte." + encodeURIComponent(srvRaw)) : "";
        const res = await fetchDenganTimeout(SUPABASE_URL + "/rest/v1/orders?id=eq." + idEnc + cond, {
          method: "PATCH",
          headers: Object.assign({ "Content-Type": "application/json", "Prefer": "return=representation" }, hdrAuth),
          body: JSON.stringify({ syncstatus: -1, updated_at: new Date(Math.max(Date.now(), srvMs + 1)).toISOString() })
        }, 15000);
        if (!res) { gagal++; continue; }
        if (res.status === 401 || res.status === 403 || res.status === 429) { lastError = "HTTP " + res.status; gagal++; break; }
        if (res.ok) {
          const done = await res.json().catch(function () { return []; });
          if (Array.isArray(done) && done.length > 0) {
            await _hmrDeleteOrderFlex(d.id);
            hapusVaultOrderPending([d.id, String(d.id)]);
            sukses++;
          } else {
            gagal++; lastError = "Hapus ID " + d.id + ": konflik/0 baris";
          }
        } else {
          const txt = await res.text().catch(function () { return ""; });
          lastError = "Hapus ID " + d.id + " HTTP " + res.status + ": " + txt.slice(0, 120);
          gagal++;
        }
      } catch (e) {
        lastError = "Hapus ID " + d.id + ": " + (e.message || "Gagal koneksi");
        gagal++;
      }
    }
    return { sukses, gagal, lastError };
  }

  function getDeviceNumericSalt3() {
    try {
      const seed = String(localStorage.getItem('sarimbit_machine_uid') || localStorage.getItem('sarimbit_device_id') || (typeof initDeviceId === 'function' ? initDeviceId() : 'DEV'));
      let h = 2166136261;
      for (let i = 0; i < seed.length; i++) {
        h ^= seed.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return 100 + (Math.abs(h) % 900); // 100..999 (3 digit unik per perangkat)
    } catch (e) {
      return 100 + Math.floor(Math.random() * 900);
    }
  }
  window.hmrGenerateOrderNumericId = function (idx, baseMsOpt) {
    const salt3 = getDeviceNumericSalt3();
    const baseMs = Number.isFinite(Number(baseMsOpt)) && Number(baseMsOpt) > 0 ? Math.floor(Number(baseMsOpt)) : Date.now();
    // (baseMs + idx) * 1000 + salt3 -> ~1.8e15 (jauh di bawah MAX_SAFE_INTEGER 9.007e15 & aman di bigint PostgreSQL)
    return ((baseMs + (Number(idx) || 0)) * 1000) + salt3;
  };

  if (window.DatabaseAPI) {
    window.DatabaseAPI.saveOrders = async function(items, onSuccess, onFailure) {
      const now = new Date().toISOString();
      const itemLen = Array.isArray(items) ? items.length : 0;
      const baseMs = Math.max(Date.now(), (window.__hmrLastOrderBaseMs || 0) + 1);
      window.__hmrLastOrderBaseMs = baseMs + Math.max(1, itemLen);
      const mutasi = [];
      const dataWithId = [];
      const skipPotongStok = Boolean(items && items.__skipPotongStok);
      const removedIdsOpt = Array.isArray(items && items.__removedOldIds) ? items.__removedOldIds : null;
      const replaceCustOpt = (items && items.__replaceCustomerId) ? items.__replaceCustomerId : null;

      for (let idx = 0; idx < itemLen; idx++) {
        const it = items[idx];
        const qtyBaru = angkaAman(it.jumlah);
        if (!skipPotongStok) {
          let qtyLama = 0;
          if (it.id && typeof dbLokal !== 'undefined' && dbLokal.orders) {
            try {
              let lama = await dbLokal.orders.get(it.id);
              if (!lama && Number.isFinite(Number(it.id))) lama = await dbLokal.orders.get(Number(it.id));
              if (!lama) lama = await dbLokal.orders.get(String(it.id));
              if (lama && lama.syncstatus !== -1) qtyLama = angkaAman(lama.jumlah);
            } catch (e) {}
          }
          const delta = qtyBaru - qtyLama;
          if (delta !== 0) mutasi.push({ item: it, deltaQty: delta });
        }

        const numId = Number(it.id);
        dataWithId.push(Object.assign({}, it, {
          id: (Number.isFinite(numId) && numId > 0) ? Math.floor(numId) : window.hmrGenerateOrderNumericId(idx, baseMs),
          updated_at: now,
          syncstatus: 0,
          harga: angkaAman(it.harga),
          jumlah: qtyBaru,
          total: angkaAman(it.total),
          berat: angkaAman(it.berat),
          cicilan1: angkaAman(it.cicilan1),
          cicilan2: angkaAman(it.cicilan2),
          cicilan3: angkaAman(it.cicilan3),
          ongkir: angkaAman(it.ongkir),
          diskonNilai: angkaAman(it.diskonNilai),
          riwayat_pembayaran: (() => {
            let rw = it.riwayat_pembayaran;
            if (typeof rw === 'string' && rw.trim()) { try { rw = JSON.parse(rw); } catch (e) { rw = []; } }
            return Array.isArray(rw) ? rw : [];
          })()
        }));
      }

      const namaCust = (items && items[0] && items[0].customer) ? items[0].customer : '';
      if (!window.__hmrInFlightOrderIds) window.__hmrInFlightOrderIds = new Set();
      dataWithId.forEach(d => window.__hmrInFlightOrderIds.add(String(d.id)));
      const lepasInFlight = () => {
        if (window.__hmrInFlightOrderIds) {
          dataWithId.forEach(d => window.__hmrInFlightOrderIds.delete(String(d.id)));
        }
      };

      try {
        simpanVaultOrderPending(dataWithId);
        let sudahTerkirimAwan = false;
        const simpanLokalCepat = async () => {
          if (!dbLokal.isOpen()) await dbLokal.open();
          const rowsUntukLokal = sudahTerkirimAwan
            ? dataWithId.map(r => Object.assign({}, r, { syncstatus: 1 }))
            : dataWithId;
          await dbLokal.orders.bulkPut(rowsUntukLokal);
        };
        // LOCAL-FIRST INSTAN: tunggu HANYA penulisan Dexie lokal (timeout pengaman singkat ~2 detik)
        const statusLokal = await Promise.race([
          simpanLokalCepat().then(() => 'ok').catch(() => 'err'),
          new Promise((resolve) => setTimeout(() => resolve('timeout'), 2000))
        ]);
        if (statusLokal === 'timeout') {
          setTimeout(() => {
            simpanLokalCepat().then(() => {
              _hmrPerbaruiSharedCacheOrders(dataWithId, removedIdsOpt, replaceCustOpt);
              if (typeof window.hmrSiarkanSyncLokal === 'function') window.hmrSiarkanSyncLokal('orders', 'save');
            }).catch(() => {});
          }, 800);
        } else {
          // Perbarui RAM global & dorong langsung ke iframe aktif SETELAH bulkPut selesai
          _hmrPerbaruiSharedCacheOrders(dataWithId, removedIdsOpt, replaceCustOpt);
          if (typeof window.hmrSiarkanSyncLokal === 'function') {
            window.hmrSiarkanSyncLokal('orders', 'save');
          }
        }
        if (mutasi.length > 0 && typeof prosesPotongStokKeduanya === 'function') {
          prosesPotongStokKeduanya(mutasi, namaCust).catch(() => {});
        }

        if (!navigator.onLine) {
          lepasInFlight();
          if (onSuccess) onSuccess('✅ Tersimpan lokal (offline, akan disinkronkan otomatis).');
          else if (onFailure) onFailure('Perangkat sedang offline');
          return { ok: true, localSaved: true, offline: true, pendingCloud: true };
        }

        // Kirim ke Supabase di latar belakang TANPA memblokir UI/navigasi
        const janjiKirim = window.kirimBatchOrdersAman(dataWithId)
          .then(async (hasilKirim) => {
            if (hasilKirim && Array.isArray(hasilKirim.suksesOrigKeys) && hasilKirim.suksesOrigKeys.length > 0) {
              sudahTerkirimAwan = true;
              await tandaiOrdersLokalTerkirim(hasilKirim.suksesOrigKeys, null, now);
              if (typeof kirimAntreanFieldPatch === 'function') {
                await kirimAntreanFieldPatch().catch(() => {});
              }
            }
            if (hasilKirim && !hasilKirim.ok) {
              console.warn('Gagal kirim order ke awan:', hasilKirim.lastError);
              setTimeout(() => {
                if (window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === 'function') {
                  window.DatabaseAPI.syncOfflineData();
                }
              }, 3000);
              if (typeof showToast === 'function') {
                showToast('⚠️ Gagal kirim ke server: ' + (hasilKirim.lastError || 'cek koneksi') + ' (tersimpan lokal, akan dicoba ulang)');
              }
            }
            return hasilKirim;
          })
          .catch((err) => {
            const msgErr = (err && err.message) || 'koneksi terputus';
            console.warn('Error kirim order ke awan:', msgErr);
            setTimeout(() => {
              if (window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === 'function') {
                window.DatabaseAPI.syncOfflineData();
              }
            }, 3000);
            if (typeof showToast === 'function') {
              showToast('⚠️ Gagal kirim ke server: ' + msgErr + ' (tersimpan lokal)');
            }
            return { ok: false, lastError: msgErr };
          })
          .finally(lepasInFlight);

        if (onSuccess) onSuccess('✅ Tersimpan lokal, menyinkronkan ke server...');
        return { ok: true, localSaved: true, pendingCloud: true, cloudPromise: janjiKirim };
      } catch (e) {
        lepasInFlight();
        const errMsg = (e && e.message) || 'gagal tulis database lokal';
        if (typeof showToast === 'function') showToast('❌ Gagal menyimpan pesanan: ' + errMsg);
        if (onFailure) onFailure(errMsg);
        return { ok: false, lastError: errMsg };
      }
    };

    window.DatabaseAPI.syncOfflineData = async function() {
      if (!navigator.onLine) return;
      const __syncOffTop = (function () { try { return window.top || window; } catch (e) { return window; } })();
      if (__syncOffTop.__hmrSyncOfflinePromise && (Date.now() - (__syncOffTop.__hmrSyncOfflineStartedAt || 0) < 25000)) {
        return await __syncOffTop.__hmrSyncOfflinePromise;
      }
      const diag = window.__hmrSyncDiag || (window.__hmrSyncDiag = {
        lastPushAt: null, lastPushCount: 0, lastPushError: '',
        lastRescueAt: null, lastRescueCount: 0, lastRescueError: '',
        lastPullAt: null, lastPullChanged: 0, lastPullError: ''
      });
      const __mySyncOffToken = {};
      let __mySyncOffFinished = false;
      __syncOffTop.__hmrSyncOfflineToken = __mySyncOffToken;
      __syncOffTop.__hmrSyncOfflineStartedAt = Date.now();
      window.__hmrSyncOfflineToken = __mySyncOffToken;
      window.__hmrSyncOfflineStartedAt = __syncOffTop.__hmrSyncOfflineStartedAt;
      const __mySyncOffPromise = (async () => {
        try {
          if (typeof pulihkanVaultOrderKeLokal === 'function') {
            await pulihkanVaultOrderKeLokal();
          }
          const isPendingVal = (v) => {
            if (v === 0 || v === '0' || v === undefined || v === null || v === '') return true;
            const n = Number(v);
            return Number.isNaN(n);
          };
          const isDeletedRow = (o) => {
            if (!o) return true;
            if (o.syncstatus === -1 || String(o.syncstatus) === '-1') return true;
            if (window.__hmrDeletedOrderIds && window.__hmrDeletedOrderIds.has(String(o.id))) return true;
            const cid = String(o.idcustomer || o.idCustomer || '').trim();
            if (cid && window.__hmrDeletedCustomerIds && window.__hmrDeletedCustomerIds.has(cid)) return true;
            return false;
          };

          // Bebaskan ID inFlight yang menggantung > 20 detik
          const inFlight = window.__hmrInFlightOrderIds;
          const inFlightSeen = window.__hmrInFlightSeenAt || (window.__hmrInFlightSeenAt = new Map());
          const nowMs = Date.now();
          if (inFlight && typeof inFlight.forEach === 'function') {
            inFlight.forEach(fid => {
              const fk = String(fid);
              if (!inFlightSeen.has(fk)) inFlightSeen.set(fk, nowMs);
            });
            for (const k of Array.from(inFlightSeen.keys())) {
              if (!inFlight.has(k)) inFlightSeen.delete(k);
            }
          }
          const sedangInFlightAktif = (idStr) => {
            if (!inFlight || !inFlight.has(idStr)) return false;
            const seen = inFlightSeen.get(idStr) || nowMs;
            if (nowMs - seen > 20000) {
              try { inFlight.delete(idStr); } catch (e) {}
              inFlightSeen.delete(idStr);
              return false;
            }
            return true;
          };

          const allLocal = await dbLokal.orders.where('syncstatus').anyOf([0, '0', -1, '-1']).toArray();
          const mapPending = new Map();
          const deleted = [];
          allLocal.forEach(o => {
            if (!o || o.id === undefined || o.id === null) return;
            const idStr = String(o.id);
            if (o.syncstatus === -1 || String(o.syncstatus) === '-1') {
              deleted.push(o);
              return;
            }
            if (isPendingVal(o.syncstatus) && !isDeletedRow(o) && !sedangInFlightAktif(idStr)) {
              mapPending.set(idStr, o);
            }
          });

          // Gabungkan isi brankas vault langsung (berjaga jika Dexie sempat gagal tulis)
          if (typeof bacaVaultOrderPending === 'function') {
            const vault = bacaVaultOrderPending();
            Object.keys(vault).forEach(vk => {
              const vo = vault[vk];
              if (!vo || vo.id === undefined || vo.id === null) return;
              const idStr = String(vo.id);
              if (!mapPending.has(idStr) && !isDeletedRow(vo) && !sedangInFlightAktif(idStr)) {
                mapPending.set(idStr, vo);
              }
            });
          }

          /* HMR_SYNC_ACTIVE_CAS_V2 */
          const pending = Array.from(mapPending.values());
          diag.lastPushAt = new Date().toISOString();
          if (pending.length > 0) {
            const hdrAuth = { "apikey": SUPABASE_KEY, "Authorization": "Bearer " + SUPABASE_KEY };
            const verifiedSet = window.__hmrVerifiedCloudOrderIds || (window.__hmrVerifiedCloudOrderIds = new Set());
            const origUpdMap = new Map();
            pending.forEach(function (pr) { if (pr && pr.id !== undefined) origUpdMap.set(String(pr.id), pr.updated_at || ""); });
            const sortedPending = pending.sort(function (a, b) { return (Number(b.id) || 0) - (Number(a.id) || 0); });
            let totalSukses = 0, lastErr = "", authStop = false;
            for (let i = 0; i < sortedPending.length && !authStop; i += 40) {
              const chunkOrig = sortedPending.slice(i, i + 40);
              const idsIn = _hmrFmtInPostgrest(chunkOrig.map(function (o) { return o.id; }));
              const chkRes = await fetchDenganTimeout(SUPABASE_URL + "/rest/v1/orders?select=id,updated_at,syncstatus&id=in.(" + idsIn + ")", { headers: hdrAuth }, 12000);
              if (!chkRes) { lastErr = "Offline saat cek konflik"; break; }
              if (chkRes.status === 401 || chkRes.status === 403 || chkRes.status === 429) { lastErr = "HTTP " + chkRes.status; authStop = true; break; }
              if (!chkRes.ok) { lastErr = "Cek konflik HTTP " + chkRes.status; continue; }
              const srvList = await chkRes.json().catch(function () { return null; });
              if (!Array.isArray(srvList)) { lastErr = "Respon cek konflik bukan array"; continue; }
              const srvMap = new Map();
              srvList.forEach(function (r) {
                const rt = r.updated_at || "";
                srvMap.set(String(r.id), { raw: rt, ms: rt ? (new Date(rt).getTime() || 0) : 0, syncstatus: Number(r.syncstatus) });
              });
              const baruRows = [], updateRows = [], staleRows = [];
              for (const o of chunkOrig) {
                const srv = srvMap.get(String(o.id));
                const locMs = o.updated_at ? (new Date(o.updated_at).getTime() || 0) : 0;
                if (!srv) baruRows.push(o);
                else if (srv.ms > locMs && (locMs > 0 || srv.ms > 0)) staleRows.push({ orig: o, srv: srv });
                else if (locMs === 0 && srv.ms > 0) staleRows.push({ orig: o, srv: srv });
                else updateRows.push({ orig: o, srv: srv });
              }
              if (staleRows.length > 0) {
                staleRows.forEach(function (x) {
                  catatKonflikSync({
                    jenis: x.srv.syncstatus === -1 ? "order_vs_deleted" : "order_update",
                    id: x.orig.id, idcustomer: x.orig.idcustomer || x.orig.idCustomer || "",
                    localUpdatedAt: x.orig.updated_at || "", serverUpdatedAt: x.srv.raw
                  });
                });
                const staleIn = _hmrFmtInPostgrest(staleRows.map(function (x) { return x.orig.id; }));
                const winRes = await fetchDenganTimeout(SUPABASE_URL + "/rest/v1/orders?select=*&id=in.(" + staleIn + ")", { headers: hdrAuth }, 12000);
                if (winRes && winRes.ok) {
                  const winners = await winRes.json().catch(function () { return []; });
                  for (const w of (Array.isArray(winners) ? winners : [])) {
                    const expUpd = origUpdMap.get(String(w.id));
                    if (Number(w.syncstatus) === -1) {
                      await _hmrDeleteOrderFlex(w.id);
                      if (typeof hapusVaultOrderPending === "function") hapusVaultOrderPending([w.id]);
                    } else {
                      const okRep = await _hmrReplaceOrderFlex(w, expUpd);
                      if (okRep && typeof hapusVaultOrderPending === "function") hapusVaultOrderPending([w.id]);
                    }
                  }
                }
              }
              if (baruRows.length > 0 && !authStop) {
                const waktuKirimBaru = new Date().toISOString();
                const antreanBaru = baruRows.map(function (o) {
                  const lm = o.updated_at ? (new Date(o.updated_at).getTime() || 0) : 0;
                  const ts = new Date(Math.max(new Date(waktuKirimBaru).getTime(), lm)).toISOString();
                  return Object.assign({}, o, { updated_at: ts, syncstatus: 1 });
                });
                const hasilBaru = await window.kirimBatchOrdersAman(antreanBaru);
                if (hasilBaru && Array.isArray(hasilBaru.suksesOrigKeys) && hasilBaru.suksesOrigKeys.length > 0) {
                  await tandaiOrdersLokalTerkirim(hasilBaru.suksesOrigKeys, waktuKirimBaru, origUpdMap);
                  hasilBaru.suksesOrigKeys.forEach(function (k) { verifiedSet.add(String(k)); });
                  totalSukses += hasilBaru.suksesOrigKeys.length;
                }
                if (hasilBaru && !hasilBaru.ok && hasilBaru.lastError) lastErr = hasilBaru.lastError;
              }
              for (let w = 0; w < updateRows.length && !authStop; w += 5) {
                const wave = updateRows.slice(w, w + 5);
                await Promise.all(wave.map(async function (pair) {
                  if (authStop) return;
                  const o = pair.orig, srv = pair.srv;
                  try {
                    const lm = o.updated_at ? (new Date(o.updated_at).getTime() || 0) : 0;
                    const kirimTs = new Date(Math.max(Date.now(), (srv.ms || 0) + 1, lm)).toISOString();
                    const bodyObj = window.bersihkanOrderUntukSupabase(Object.assign({}, o, { updated_at: kirimTs }));
                    delete bodyObj.id;
                    const cond = srv.raw ? ("&updated_at=lte." + encodeURIComponent(srv.raw)) : "";
                    const resP = await fetchDenganTimeout(SUPABASE_URL + "/rest/v1/orders?id=eq." + encodeURIComponent(String(o.id)) + cond, {
                      method: "PATCH",
                      headers: Object.assign({ "Content-Type": "application/json", "Prefer": "return=representation" }, hdrAuth),
                      body: JSON.stringify(bodyObj)
                    }, 12000);
                    if (!resP) { lastErr = "Timeout PATCH ID " + o.id; return; }
                    if (resP.status === 401 || resP.status === 403 || resP.status === 429) { lastErr = "HTTP " + resP.status; authStop = true; return; }
                    if (resP.ok) {
                      const updRows = await resP.json().catch(function () { return []; });
                      if (Array.isArray(updRows) && updRows.length > 0) {
                        await tandaiOrdersLokalTerkirim([o.id], kirimTs, origUpdMap);
                        verifiedSet.add(String(o.id));
                        totalSukses++;
                      }
                    } else {
                      lastErr = "PATCH ID " + o.id + " HTTP " + resP.status;
                    }
                  } catch (eP) {
                    lastErr = "PATCH ID " + o.id + ": " + (eP.message || "err");
                  }
                }));
              }
            }
            diag.lastPushCount = totalSukses;
            diag.lastPushError = lastErr;
            if (lastErr) console.warn("⚠️ Auto-push orders sebagian gagal:", lastErr);
            else if (totalSukses > 0) console.log("✅ Auto-push orders berhasil:", totalSukses, "baris");
          } else {
            diag.lastPushError = "";
          }

          if (deleted.length > 0) {
            await kirimAntreanHapusOrders(deleted);
          }

          /* HMR_SYNC_MASTER_AND_PATCH */
          // Kirim antrean PATCH per-kolom (ongkir/cicilan/resi) agar tidak menimpa kolom admin lain
          await kirimAntreanFieldPatch();

          // Kirim antrean Master Barang lokal yang tertunda saat offline (tanpa scan 155rb baris!)
          const __pmIds = _hmrBacaPendingMasterIds();
          let pendingMaster = [];
          if (__pmIds.length > 0) {
            const __pmKeys = [];
            __pmIds.forEach(k => {
              __pmKeys.push(k);
              const n = Number(k);
              if (Number.isFinite(n)) __pmKeys.push(n);
            });
            const __pmRows = typeof dbLokal.master.bulkGet === 'function'
              ? await dbLokal.master.bulkGet(__pmKeys)
              : await dbLokal.master.where('id').anyOf(__pmKeys).toArray();
            const __seenPm = new Set();
            const __stillPending = new Set();
            (__pmRows || []).forEach(m => {
              if (!m || m.id === undefined || m.id === null) return;
              const ks = String(m.id);
              if (__seenPm.has(ks)) return;
              __seenPm.add(ks);
              if (m.syncstatus === 0) {
                pendingMaster.push(m);
                __stillPending.add(ks);
              }
            });
            const __stalePm = __pmIds.filter(k => !__stillPending.has(String(k)));
            if (__stalePm.length > 0) _hmrTandaiPendingMaster(__stalePm, false);
          }
          if (pendingMaster.length > 0) {
            const waktuM = new Date().toISOString();
            for (let i = 0; i < pendingMaster.length; i += 100) {
              const chunkM = pendingMaster.slice(i, i + 100);
              const payloadM = chunkM.map(m => {
                if (typeof window.bersihkanMasterUntukSupabase === 'function') {
                  return window.bersihkanMasterUntukSupabase(m, waktuM);
                }
                const c = Object.assign({}, m, { updated_at: waktuM });
                delete c.syncstatus;
                Object.keys(c).forEach(k => { if (k.startsWith('_')) delete c[k]; });
                delete c.stok;
                return c;
              }).filter(Boolean);
              try {
                const resM = await fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/master?on_conflict=id`, {
                  method: "POST",
                  headers: {
                    "apikey": SUPABASE_KEY,
                    "Authorization": `Bearer ${SUPABASE_KEY}`,
                    "Content-Type": "application/json",
                    "Prefer": "resolution=merge-duplicates,return=representation"
                  },
                  body: JSON.stringify(payloadM)
                });
                if (resM && resM.ok) {
                  try {
                    await dbLokal.master.bulkPut(chunkM.map(m => Object.assign({}, m, { syncstatus: 1, updated_at: waktuM })));
                  } catch (e) {
                    for (const m of chunkM) {
                      try { await dbLokal.master.update(m.id, { syncstatus: 1, updated_at: waktuM }); } catch (e2) {}
                    }
                  }
                } else if (resM && (resM.status === 401 || resM.status === 403)) {
                  break;
                }
              } catch (e) {}
            }
          }

          // Kirim antrean setoran_pusat lokal via indeks syncstatus (tanpa scan penuh)
          const pendingSetoran = await dbLokal.setoran_pusat.where('syncstatus').anyOf([0, '0']).toArray();
          if (pendingSetoran.length > 0) {
            const waktuSet = new Date().toISOString();
            const cleanedSet = [];
            const keysSet = [];
            pendingSetoran.forEach(s => {
              const c = window.bersihkanSetoranUntukSupabase(s, waktuSet);
              if (c) { cleanedSet.push(c); keysSet.push(s.id); }
            });
            for (let i = 0; i < cleanedSet.length; i += 100) {
              const chunkSet = cleanedSet.slice(i, i + 100);
              const keysChunk = keysSet.slice(i, i + 100);
              const resSet = await window.kirimBatchTabelAman('setoran_pusat', chunkSet, keysChunk);
              if (resSet && Array.isArray(resSet.suksesOrigKeys) && resSet.suksesOrigKeys.length > 0) {
                const mapPendingSet = new Map();
                pendingSetoran.forEach(ps => { if (ps && ps.id !== undefined) mapPendingSet.set(String(ps.id), ps); });
                const rowsOkSet = [];
                resSet.suksesOrigKeys.forEach(k => {
                  const asal = mapPendingSet.get(String(k));
                  if (asal) rowsOkSet.push(Object.assign({}, asal, { syncstatus: 1, updated_at: waktuSet }));
                });
                if (rowsOkSet.length > 0) {
                  try {
                    await dbLokal.setoran_pusat.bulkPut(rowsOkSet);
                  } catch (e) {
                    for (const k of resSet.suksesOrigKeys) {
                      try { await dbLokal.setoran_pusat.update(k, { syncstatus: 1, updated_at: waktuSet }); } catch (e2) {}
                    }
                  }
                }
              }
            }
          }

          // Kirim antrean pembukuan lokal yang pending (syncstatus === 0)
          try {
            const pendingBuku = await dbLokal.pembukuan.filter(b => b && (b.syncstatus === 0 || b.syncstatus === '0')).toArray();
            if (pendingBuku.length > 0) {
              const waktuBk = new Date().toISOString();
              const cleanedBk = [];
              const keysBk = [];
              pendingBuku.forEach(b => {
                const c = typeof window.bersihkanPembukuanUntukSupabase === 'function'
                  ? window.bersihkanPembukuanUntukSupabase(b, waktuBk)
                  : {
                      id: Number(b.id) || b.id,
                      sarimbit: b.sarimbit || '',
                      brand: b.brand || '',
                      total: Number(b.total) || 0,
                      close: b.close || '',
                      ready: b.ready || '',
                      c1: b.c1 || '',
                      c2: b.c2 || '',
                      bayar: Number(b.bayar) || 0,
                      dp: Number(b.dp) || 0,
                      Lunas: b.Lunas || b.lunas || '',
                      statusKirim: b.statusKirim || '',
                      statusAlamat: b.statusAlamat || '',
                      isarchived: Boolean(b.isarchived || b.isArchived),
                      updated_at: b.updated_at || waktuBk,
                      isPrinted: Boolean(b.isPrinted),
                      isInformed: Boolean(b.isInformed),
                      omset: Number(b.omset) || 0
                    };
                if (c) { cleanedBk.push(c); keysBk.push(b.id); }
              });
              for (let i = 0; i < cleanedBk.length; i += 80) {
                const resBk = await window.kirimBatchTabelAman('pembukuan', cleanedBk.slice(i, i + 80), keysBk.slice(i, i + 80));
                if (resBk && Array.isArray(resBk.suksesOrigKeys) && resBk.suksesOrigKeys.length > 0) {
                  for (const k of resBk.suksesOrigKeys) {
                    try { await dbLokal.pembukuan.update(k, { syncstatus: 1, updated_at: waktuBk }); } catch (eBk) {}
                  }
                }
              }
            }
          } catch (eBukuSync) {}

          // Kirim antrean logs lokal yang pending (syncstatus === 0)
          try {
            const pendingLogs = await dbLokal.logs.where('syncstatus').anyOf([0, '0']).toArray();
            if (pendingLogs.length > 0) {
              for (let i = 0; i < pendingLogs.length; i += 50) {
                const chunkLog = pendingLogs.slice(i, i + 50);
                const payloadLog = chunkLog.map(l => ({
                  id: l.id,
                  action: l.action,
                  module: l.module,
                  detail: l.detail,
                  device: l.device,
                  time: l.time,
                  synstatus: 1
                }));
                const resLog = await fetchDenganTimeout(`${SUPABASE_URL}/rest/v1/logs?on_conflict=id`, {
                  method: 'POST',
                  headers: {
                    'apikey': SUPABASE_KEY,
                    'Authorization': `Bearer ${SUPABASE_KEY}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=ignore-duplicates'
                  },
                  body: JSON.stringify(payloadLog)
                }, 10000);
                if (resLog && resLog.ok) {
                  await dbLokal.logs.bulkPut(chunkLog.map(l => Object.assign({}, l, { syncstatus: 1 }))).catch(() => {});
                }
              }
            }
          } catch (eLogSync) {}

          // Kirim antrean potongan Stok Sacha yang tertahan saat offline
          if (typeof window.flushAntreanStokSachaOffline === 'function') {
            await window.flushAntreanStokSachaOffline().catch(() => {});
          }
        } catch (e) {
          diag.lastPushError = (e && e.message) ? e.message : String(e);
          console.warn('⚠️ syncOfflineData error:', diag.lastPushError);
        } finally {
          __mySyncOffFinished = true;
          if (__syncOffTop.__hmrSyncOfflineToken === __mySyncOffToken) {
            __syncOffTop.__hmrSyncOfflinePromise = null;
            __syncOffTop.__hmrSyncOfflineToken = null;
          }
          if (window.__hmrSyncOfflineToken === __mySyncOffToken) {
            window.__hmrSyncOfflinePromise = null;
            window.__hmrSyncOfflineToken = null;
          }
        }
      })();
      if (!__mySyncOffFinished) {
        __syncOffTop.__hmrSyncOfflinePromise = __mySyncOffPromise;
        window.__hmrSyncOfflinePromise = __mySyncOffPromise;
      }
      return await __mySyncOffPromise;
    };

  // === AUTO-PUSH, AUTO-RESCUE 7 HARI & TARIK DELTA ORDER CEPAT (v0.1.57) ===
  (function() {
    if (window.__hmrFastSyncEngineReady) return;
    window.__hmrFastSyncEngineReady = true;

    const diag = window.__hmrSyncDiag || (window.__hmrSyncDiag = {
      lastPushAt: null, lastPushCount: 0, lastPushError: '',
      lastRescueAt: null, lastRescueCount: 0, lastRescueError: '',
      lastPullAt: null, lastPullChanged: 0, lastPullError: ''
    });
    const verifiedSet = window.__hmrVerifiedCloudOrderIds || (window.__hmrVerifiedCloudOrderIds = new Set());
    const authHeaders = () => ({
      apikey: SUPABASE_KEY,
      Authorization: 'Bearer ' + SUPABASE_KEY,
      'Content-Type': 'application/json'
    });
    const isPendingVal = (v) => {
      if (v === 0 || v === '0' || v === undefined || v === null || v === '') return true;
      return Number.isNaN(Number(v));
    };
    const isDihapusMemori = (o) => {
      if (!o) return true;
      if (o.syncstatus === -1 || String(o.syncstatus) === '-1') return true;
      if (typeof isOrderDihapusMemori === 'function' && isOrderDihapusMemori(o)) return true;
      return false;
    };
    const urutkanOrderData = () => {
      if (typeof orderData === 'undefined' || !Array.isArray(orderData)) return;
      orderData.sort((a, b) => {
        const wa = Number(a._wkt) || (a.tanggal ? (Date.parse(a.tanggal) || 0) : 0);
        const wb = Number(b._wkt) || (b.tanggal ? (Date.parse(b.tanggal) || 0) : 0);
        if (wb !== wa) return wb - wa;
        return (Number(b.id) || 0) - (Number(a.id) || 0);
      });
    };
    const segarkanSlipAman = () => {
      if (window.tabStateMemori && window.tabStateMemori.perluUpdate) {
        window.tabStateMemori.perluUpdate.slip = true;
        window.tabStateMemori.perluUpdate.rekap = true;
        window.tabStateMemori.perluUpdate.dashboardsumber = true;
      }
      const ae = document.activeElement;
      if (ae && ae.tagName === 'SELECT') return;
      const formOrder = document.querySelector('form#form-order');
      if (formOrder && formOrder.dataset && formOrder.dataset.editMode) return;
      const mainEl = document.querySelector('main');
      const scrollTop = mainEl ? mainEl.scrollTop : 0;
      if (typeof updateGlobalFilters === 'function') {
        try { updateGlobalFilters(); } catch (e) {}
      }
      if (document.getElementById('page-slip')?.classList.contains('active') && typeof renderSlip === 'function') {
        try { renderSlip(); } catch (e) {}
      }
      if (document.getElementById('page-rekap')?.classList.contains('active') && typeof renderRekap === 'function') {
        try { renderRekap(); } catch (e) {}
      }
      if (document.getElementById('page-dashboardsumber')?.classList.contains('active') && typeof renderDashboardSumber === 'function') {
        try { renderDashboardSumber(false); } catch (e) {}
      }
      if (typeof muatDataPembukuan === 'function' && !window.__hmrBukuMuatSedangJalan) {
        try { muatDataPembukuan(); } catch (e) {}
      }
      if (typeof window.hmrSegarkanDashboardSenyap === 'function') {
        try { window.hmrSegarkanDashboardSenyap(); } catch (e) {}
      }
      if (mainEl) {
        requestAnimationFrame(() => { mainEl.scrollTop = scrollTop; });
      }
    };

    async function ambilDanTerapkanByIds(ids) {
      if (!Array.isArray(ids) || ids.length === 0) return 0;
      let changed = 0;
      for (let i = 0; i < ids.length; i += 50) {
        const chunk = ids.slice(i, i + 50);
        const url = SUPABASE_URL + '/rest/v1/orders?select=*&id=in.(' + chunk.join(',') + ')';
        const res = await fetchDenganTimeout(url, { method: 'GET', cache: 'no-store', headers: authHeaders() }, 12000);
        if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 'ERR') + ' saat ambil detail order');
        const rows = await res.json();
        if (!Array.isArray(rows) || rows.length === 0) continue;
        const toPut = [];
        const keysDupHapus = [];
        for (const co of rows) {
          if (!co || co.id === undefined || co.id === null) continue;
          const numId = Number(co.id);
          const cleanId = (Number.isFinite(numId) && numId > 0) ? numId : co.id;
          const strId = String(cleanId);
          verifiedSet.add(strId);
          const loNum = (Number.isFinite(numId) && numId > 0) ? await dbLokal.orders.get(numId).catch(() => null) : null;
          const loStr = await dbLokal.orders.get(strId).catch(() => null);
          const lo = loNum || loStr;
          if (co.syncstatus === -1 || co.isarchived === true) {
            if (!lo || !isPendingVal(lo.syncstatus) || (Date.parse(co.updated_at || '') || 0) > (Date.parse(lo.updated_at || '') || 0)) {
              try { if (Number.isFinite(numId) && numId > 0) await dbLokal.orders.delete(numId); } catch (e) {}
              try { await dbLokal.orders.delete(strId); } catch (e) {}
              if (typeof orderData !== 'undefined' && Array.isArray(orderData)) {
                orderData = orderData.filter(x => String(x.id) !== strId);
              }
              if (typeof _hmrPerbaruiSharedCacheOrders === 'function') {
                _hmrPerbaruiSharedCacheOrders([], [strId], null);
              }
              changed++;
            }
            continue;
          }
          if (lo && isPendingVal(lo.syncstatus)) continue;
          const tCloud = Date.parse(co.updated_at || '') || 0;
          const tLokal = lo ? (Date.parse(lo.updated_at || '') || 0) : 0;
          const lenCloudRwy = hmrHitungPanjangBayar(co.riwayat_pembayaran);
          const lenLokRwy = lo ? hmrHitungPanjangBayar(lo.riwayat_pembayaran) : 0;
          const skorAudCloud = hmrSkorAudit(co.riwayat_pembayaran);
          const skorAudLok = lo ? hmrSkorAudit(lo.riwayat_pembayaran) : 0;
          if (!lo || tCloud > tLokal || (tCloud === tLokal && ((hmrAdaBedaPembayaranOrder(co, lo) && lenCloudRwy > lenLokRwy) || skorAudCloud > skorAudLok))) {
            if (loStr && !loNum && typeof loStr.id === 'string' && typeof cleanId === 'number') {
              keysDupHapus.push(loStr.id);
            }
            const cleanRec = Object.assign({}, co, {
              id: cleanId,
              riwayat_pembayaran: lo ? hmrGabungRiwayatSync(co, lo) : co.riwayat_pembayaran,
              syncstatus: 1,
              _wkt: co.tanggal ? (Date.parse(co.tanggal) || Date.now()) : Date.now()
            });
            toPut.push(cleanRec);
            if (typeof orderData !== 'undefined' && Array.isArray(orderData)) {
              const idx = orderData.findIndex(x => String(x.id) === strId);
              if (idx !== -1) orderData[idx] = Object.assign({}, orderData[idx], cleanRec);
              else orderData.unshift(cleanRec);
            }
            changed++;
          }
        }
        if (keysDupHapus.length > 0) {
          try { await dbLokal.orders.bulkDelete(keysDupHapus); } catch (e) {}
        }
        if (toPut.length > 0) {
          await dbLokal.orders.bulkPut(toPut);
          if (typeof _hmrPerbaruiSharedCacheOrders === 'function') {
            _hmrPerbaruiSharedCacheOrders(toPut, null, null);
          }
        }
      }
      if (changed > 0) {
        urutkanOrderData();
        segarkanSlipAman();
        if (typeof window.hmrSiarkanSyncLokal === 'function') {
          window.hmrSiarkanSyncLokal('orders', 'delta');
        }
      }
      return changed;
    }

    async function tarikDeltaOrdersCepat() {
      if (document.hidden || !navigator.onLine || window.__sedangSimpanOrder || window.__hmrFastPullBusy) return;
      window.__hmrFastPullBusy = true;
      try {
        const nowMs = Date.now();
        let cursorMs = Number(window.__hmrFastOrderCursor) || 0;
        let isFirstTick = false;
        if (!Number.isFinite(cursorMs) || cursorMs <= 86400000 || cursorMs > nowMs + 60000) {
          cursorMs = nowMs - 6 * 3600000;
          isFirstTick = true;
        }
        const sinceIso = new Date(isFirstTick ? cursorMs : Math.max(86400000, cursorMs - 120000)).toISOString();
        const url = SUPABASE_URL + '/rest/v1/orders?select=id,updated_at,syncstatus,isarchived&updated_at=gte.' + encodeURIComponent(sinceIso) + '&order=updated_at.desc&limit=200';
        const res = await fetchDenganTimeout(url, { method: 'GET', cache: 'no-store', headers: authHeaders() }, 10000);
        if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 'ERR'));
        const rows = await res.json();
        diag.lastPullAt = new Date().toISOString();
        if (!Array.isArray(rows)) { diag.lastPullError = ''; return; }

        let maxCloudMs = cursorMs;
        const idsToFetch = [];
        const idsToDelete = [];
        let mapOrdersLokal = null;
        if (rows.length > 20) {
          try {
            mapOrdersLokal = await _hmrBacaMapByIds(dbLokal.orders, rows);
          } catch (e) {}
        }
        for (const sr of rows) {
          if (!sr || sr.id === undefined || sr.id === null) continue;
          const tCloud = Date.parse(sr.updated_at || '') || 0;
          if (tCloud > maxCloudMs && tCloud <= nowMs + 60000) maxCloudMs = tCloud;
          const numId = Number(sr.id);
          const strId = String(sr.id);
          verifiedSet.add(strId);
          const lo = mapOrdersLokal
            ? (mapOrdersLokal.get(strId) || null)
            : ((Number.isFinite(numId) && numId > 0 ? await dbLokal.orders.get(numId).catch(() => null) : null)
              || await dbLokal.orders.get(strId).catch(() => null));
          if (sr.syncstatus === -1 || sr.isarchived === true) {
            if (lo && (!isPendingVal(lo.syncstatus) || tCloud > (Date.parse(lo.updated_at || '') || 0))) {
              idsToDelete.push({ numId, strId });
            }
          } else {
            if (lo && (lo.syncstatus === -1 || String(lo.syncstatus) === '-1')) continue;
            if (!lo) {
              idsToFetch.push(sr.id);
            } else if (!isPendingVal(lo.syncstatus) && tCloud > (Date.parse(lo.updated_at || '') || 0)) {
              idsToFetch.push(sr.id);
            }
          }
        }

        let totalChanged = 0;
        if (idsToDelete.length > 0) {
          const delStrIds = [];
          for (const d of idsToDelete) {
            try { if (Number.isFinite(d.numId) && d.numId > 0) await dbLokal.orders.delete(d.numId); } catch (e) {}
            try { await dbLokal.orders.delete(d.strId); } catch (e) {}
            if (typeof orderData !== 'undefined' && Array.isArray(orderData)) {
              orderData = orderData.filter(x => String(x.id) !== d.strId);
            }
            delStrIds.push(d.strId);
            totalChanged++;
          }
          if (typeof _hmrPerbaruiSharedCacheOrders === 'function') {
            _hmrPerbaruiSharedCacheOrders([], delStrIds, null);
          }
          segarkanSlipAman();
          if (typeof window.hmrSiarkanSyncLokal === 'function') {
            window.hmrSiarkanSyncLokal('orders', 'delta-delete');
          }
        }
        if (idsToFetch.length > 0) {
          totalChanged += await ambilDanTerapkanByIds(idsToFetch);
        }
        // Jangan lompati kursor jika hasil mencapai batas 200 baris (burst besar)
        if (rows.length < 200) {
          window.__hmrFastOrderCursor = Math.min(nowMs, maxCloudMs);
        }
        diag.lastPullChanged = totalChanged;
        diag.lastPullError = '';
        if (totalChanged > 0) {
          console.log('⚡ Delta pull orders otomatis:', totalChanged, 'perubahan');
        }
      } catch (e) {
        diag.lastPullError = (e && e.message) ? e.message : String(e);
      } finally {
        window.__hmrFastPullBusy = false;
      }
    }

    async function rescueOrderLokalBelumDiAwan() {
      if (document.hidden || !navigator.onLine || window.__sedangSimpanOrder || window.__hmrRescueBusy) return;
      if (typeof window.kirimBatchOrdersAman !== 'function') return;
      window.__hmrRescueBusy = true;
      try {
        const batas7HariMs = Date.now() - 7 * 86400000;
        const batas7HariIso = new Date(batas7HariMs).toISOString();
        let allLocal = [];
        try {
          allLocal = await dbLokal.orders.where('updated_at').aboveOrEqual(batas7HariIso).toArray();
        } catch (eIdx) {
          allLocal = await dbLokal.orders.reverse().limit(300).toArray();
        }
        const kandidat = [];
        for (const lo of allLocal) {
          if (!lo || lo.id === undefined || lo.id === null) continue;
          const numId = Number(lo.id);
          if (!Number.isFinite(numId) || numId <= 0) continue;
          const strId = String(lo.id);
          if (verifiedSet.has(strId)) continue;
          if (isPendingVal(lo.syncstatus)) continue; // sudah diurus syncOfflineData
          if (lo.isarchived === true || lo.isArchived === true) continue;
          if (isDihapusMemori(lo)) continue;
          const tMs = Math.max(Date.parse(lo.updated_at || '') || 0, Date.parse(lo.tanggal || '') || 0);
          if (tMs > 0 && tMs >= batas7HariMs) {
            kandidat.push(lo);
          }
        }
        if (kandidat.length === 0) return;
        kandidat.sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
        const toCheck = kandidat.slice(0, 240);
        const toRescue = [];
        const toPullNewer = [];

        for (let i = 0; i < toCheck.length; i += 80) {
          const chunk = toCheck.slice(i, i + 80);
          const idList = chunk.map(x => Math.floor(Number(x.id))).join(',');
          const url = SUPABASE_URL + '/rest/v1/orders?select=id,syncstatus,isarchived,updated_at&id=in.(' + idList + ')';
          const res = await fetchDenganTimeout(url, { method: 'GET', cache: 'no-store', headers: authHeaders() }, 12000);
          if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 'ERR') + ' saat cek rescue');
          const cloudRows = await res.json();
          if (!Array.isArray(cloudRows)) throw new Error('Respons rescue tidak valid');
          const mapCloud = new Map();
          cloudRows.forEach(cr => { if (cr && cr.id !== undefined) mapCloud.set(String(cr.id), cr); });

          for (const lo of chunk) {
            const strId = String(lo.id);
            const cr = mapCloud.get(strId);
            if (cr) {
              verifiedSet.add(strId);
              if (cr.syncstatus === -1 || cr.isarchived === true) {
                try { await dbLokal.orders.delete(Number(lo.id)); } catch (e) {}
                try { await dbLokal.orders.delete(strId); } catch (e) {}
                if (typeof orderData !== 'undefined' && Array.isArray(orderData)) {
                  orderData = orderData.filter(x => String(x.id) !== strId);
                }
                if (typeof _hmrPerbaruiSharedCacheOrders === 'function') {
                  _hmrPerbaruiSharedCacheOrders([], [strId], null);
                }
                segarkanSlipAman();
              } else if ((Date.parse(cr.updated_at || '') || 0) > (Date.parse(lo.updated_at || '') || 0)) {
                toPullNewer.push(cr.id);
              }
            } else if (!isDihapusMemori(lo)) {
              toRescue.push(lo);
            }
          }
        }

        if (toPullNewer.length > 0) {
          await ambilDanTerapkanByIds(toPullNewer);
        }
        diag.lastRescueAt = new Date().toISOString();
        if (toRescue.length > 0) {
          const waktuNow = new Date().toISOString();
          const rescueUpdMap = new Map();
          toRescue.forEach(o => { if (o && o.id !== undefined) rescueUpdMap.set(String(o.id), o.updated_at || ''); });
          let pushed = 0;
          let errMsg = '';
          for (let i = 0; i < toRescue.length; i += 40) {
            const batch = toRescue.slice(i, i + 40).map(o => Object.assign({}, o, { updated_at: waktuNow, syncstatus: 1 }));
            const hasil = await window.kirimBatchOrdersAman(batch);
            if (hasil && Array.isArray(hasil.suksesOrigKeys) && hasil.suksesOrigKeys.length > 0) {
              await tandaiOrdersLokalTerkirim(hasil.suksesOrigKeys, waktuNow, rescueUpdMap);
              hasil.suksesOrigKeys.forEach(k => verifiedSet.add(String(k)));
              pushed += hasil.suksesOrigKeys.length;
            }
            if (hasil && !hasil.ok && hasil.lastError) errMsg = hasil.lastError;
          }
          diag.lastRescueCount = (diag.lastRescueCount || 0) + pushed;
          diag.lastRescueError = errMsg;
          if (pushed > 0) console.log('🛟 Auto-rescue mendorong otomatis:', pushed, 'order lokal yang belum ada di Supabase');
        } else {
          diag.lastRescueError = '';
        }
      } catch (e) {
        diag.lastRescueError = (e && e.message) ? e.message : String(e);
      } finally {
        window.__hmrRescueBusy = false;
      }
    }

    function kirimPendingKeepalive() {
      try {
        if (!navigator.onLine) return;
        // 1. Kirim antrean PATCH field dengan guard anti-soft-delete & CAS updated_at (tanpa fallback unconditional PATCH)
        if (typeof bacaAntreanFieldPatch === 'function') {
          const patchMap = bacaAntreanFieldPatch();
          Object.keys(patchMap).slice(0, 8).forEach(idStr => {
            const entry = patchMap[idStr];
            if (!entry || !entry.fields || Object.keys(entry.fields).length === 0) return;
            const entryTs = entry.updated_at || new Date().toISOString();
            const bodyObj = Object.assign({ updated_at: entryTs }, entry.fields);
            const bodyPatchStr = JSON.stringify(bodyObj);
            if (bodyPatchStr.length > 20000) return;
            const casCond = entry.updated_at ? ('&updated_at=lte.' + encodeURIComponent(entry.updated_at)) : '';
            fetch(SUPABASE_URL + '/rest/v1/orders?idcustomer=eq.' + encodeURIComponent(idStr) + '&or=(syncstatus.is.null,syncstatus.neq.-1)' + casCond, {
              method: 'PATCH',
              keepalive: true,
              headers: authHeaders(),
              body: bodyPatchStr
            }).catch(() => {});
          });
        }
        if (typeof bacaVaultOrderPending !== 'function') return;
        const vault = bacaVaultOrderPending();
        const inFlight = window.__hmrInFlightOrderIds;
        const vals = Object.values(vault).filter(v => v && !isDihapusMemori(v) && !(inFlight && inFlight.has(String(v.id)))).slice(0, 10);
        if (vals.length === 0) return;
        const cleaned = vals.map(o => {
          const tsOrig = o.updated_at || new Date().toISOString();
          const c = typeof window.bersihkanOrderUntukSupabase === 'function'
            ? window.bersihkanOrderUntukSupabase(Object.assign({}, o, { updated_at: tsOrig, syncstatus: 1 }))
            : Object.assign({}, o, { updated_at: tsOrig, syncstatus: 1 });
          c.syncstatus = 1;
          return c;
        });
        const bodyStr = JSON.stringify(typeof window.samakanKunciBatch === 'function' ? window.samakanKunciBatch(cleaned) : cleaned);
        if (bodyStr.length > 55000) return;
        // Gunakan ignore-duplicates pada keepalive agar order baru tetap terselamatkan tanpa membangkitkan order soft-delete atau menimpa edit cloud
        fetch(SUPABASE_URL + '/rest/v1/orders?on_conflict=id', {
          method: 'POST',
          keepalive: true,
          headers: Object.assign({}, authHeaders(), { Prefer: 'resolution=ignore-duplicates' }),
          body: bodyStr
        }).catch(() => {});
      } catch (e) {}
    }

    window.__hmrTarikDeltaOrdersCepat = tarikDeltaOrdersCepat;
    window.__hmrRescueOrderLokal = rescueOrderLokalBelumDiAwan;

    const jalankanPutaranCepat = () => {
      if (document.hidden || !navigator.onLine || window.__sedangSimpanOrder) return;
      const topWinRt = (function () { try { return window.top || window; } catch (e) { return window; } })();
      if (window.self === window.top && !window.__hmrRealtimeConnected && !window.__hmrRealtimeConnecting && typeof inisialisasiSupabaseRealtime === 'function') {
        inisialisasiSupabaseRealtime();
      } else if (topWinRt && topWinRt !== window && !topWinRt.__hmrRealtimeConnected && !topWinRt.__hmrRealtimeConnecting && typeof topWinRt.inisialisasiSupabaseRealtime === 'function') {
        try { topWinRt.inisialisasiSupabaseRealtime(); } catch (eRtTop) {}
      }
      if (window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === 'function') {
        window.DatabaseAPI.syncOfflineData().catch(() => {});
      }
      tarikDeltaOrdersCepat();
    };

    // Start cepat & loop delta/rescue HANYA di top shell (iframe mendelegasikan ke window.top agar 0 timer duplikat)
    window.__hmrJalankanPutaranCepat = jalankanPutaranCepat;
    window.__hmrTarikDeltaManual = tarikDeltaOrdersCepat;
    if (!_hmrIsChildIframe) {
      setTimeout(() => { if (!_hmrIframeTersembunyi()) jalankanPutaranCepat(); }, 1800);
      if (!(window.__hmrIsMobileHp && window.__hmrIsMobileHp())) {
        setTimeout(() => { if (!_hmrIframeTersembunyi()) rescueOrderLokalBelumDiAwan(); }, 3500);
      }

      // Loop delta adaptif: saat Realtime aktif hanya reconciliation ringan tiap 5 menit; saat Realtime putus delta ketat <=120s tiap 15s/20s
      let __hmrLastDesktopDeltaAt = 0;
      let __hmrLastHpDeltaAt = 0;
      let __hmrLastRescueAt = 0;
      window.__hmrFastDeltaLoop = setInterval(() => {
        if (document.hidden || _hmrIframeTersembunyi()) return;
        const nowLoop = Date.now();
        const isHp = Boolean(window.__hmrIsMobileHp && window.__hmrIsMobileHp());
        const topWinLoop = (function () { try { return window.top || window; } catch (e) { return window; } })();
        const rtAktif = Boolean(topWinLoop && topWinLoop.__hmrRealtimeConnected);
        if (isHp) {
          const jedaHpMs = rtAktif ? 300000 : 20000;
          if ((nowLoop - __hmrLastHpDeltaAt) < jedaHpMs) return;
          __hmrLastHpDeltaAt = nowLoop;
        } else {
          const jedaDesktopMs = rtAktif ? 300000 : 15000;
          if ((nowLoop - __hmrLastDesktopDeltaAt) < jedaDesktopMs) return;
          __hmrLastDesktopDeltaAt = nowLoop;
        }
        jalankanPutaranCepat();
      }, 5000);
      window.__hmrRescueLoop = setInterval(() => {
        if (document.hidden || _hmrIframeTersembunyi()) return;
        const isHp = Boolean(window.__hmrIsMobileHp && window.__hmrIsMobileHp());
        const jedaRescueMs = isHp ? 180000 : 120000;
        if ((Date.now() - __hmrLastRescueAt) < jedaRescueMs) return;
        __hmrLastRescueAt = Date.now();
        rescueOrderLokalBelumDiAwan();
      }, 60000);
    }

    window.addEventListener('online', () => {
      setTimeout(jalankanPutaranCepat, 700);
      setTimeout(rescueOrderLokalBelumDiAwan, 2500);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        kirimPendingKeepalive();
      } else if (document.visibilityState === 'visible') {
        {
          setTimeout(jalankanPutaranCepat, 600);
          setTimeout(rescueOrderLokalBelumDiAwan, 2200);
        }
      }
    });
    window.addEventListener('pagehide', kirimPendingKeepalive);
  })();
  }

  let sedangProsesDorong = false;

  function buatModalPilihanDorong() {
    let modal = document.getElementById('modalPilihanDorongSupabase');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'modalPilihanDorongSupabase';
    modal.className = 'hidden fixed inset-0 z-[150] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center px-4';
    modal.onclick = function(e) {
      if (e.target === modal && !sedangProsesDorong) modal.classList.add('hidden');
    };
    modal.innerHTML = `
      <div class="ios-glass bg-white/95 rounded-[2rem] w-full max-w-lg shadow-[0_25px_60px_rgba(0,0,0,0.25)] border border-white/80 overflow-hidden flex flex-col animate-fade-in-up">
        <div class="px-6 py-4 border-b border-slate-200/70 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-red-500 text-white flex items-center justify-center shadow-md"><i class="fa-solid fa-cloud-arrow-up"></i></div>
            <div><h3 class="font-black text-base text-slate-800 leading-tight">Dorong Data ke Supabase</h3><p class="text-[10.5px] font-bold text-slate-500 mt-0.5">Pilih menu yang ingin dikirim agar lebih cepat &amp; ringan</p></div>
          </div>
          <button type="button" id="btnCloseModalDorong" onclick="if(!window.__sedangDorongSupabase) document.getElementById('modalPilihanDorongSupabase').classList.add('hidden')" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-all"><i class="fa-solid fa-xmark text-xs font-bold"></i></button>
        </div>
        <div class="p-5 space-y-2.5 max-h-[65vh] overflow-y-auto custom-scrollbar">
          <button type="button" onclick="jalankanDorongPilihan('orders_pending')" class="btn-opsi-dorong w-full p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 border border-emerald-200/80 flex items-center justify-between text-left transition-all active:scale-[0.99] shadow-sm">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i class="fa-solid fa-bolt"></i></div>
              <div class="min-w-0"><div class="text-xs font-black text-emerald-900">Hanya Data Pending / Baru (Tercepat)</div><div class="text-[10px] font-semibold text-emerald-700 truncate">Mengirim orderan baru/editan yang tertahan saja</div></div>
            </div>
            <span id="badge-dorong-pending" class="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-black shrink-0 tabular-nums">0</span>
          </button>
          <button type="button" onclick="jalankanDorongPilihan('orders_7hari')" class="btn-opsi-dorong w-full p-3.5 rounded-2xl bg-white hover:bg-blue-50/70 border border-slate-200/80 flex items-center justify-between text-left transition-all active:scale-[0.99] shadow-sm">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0"><i class="fa-solid fa-users"></i></div>
              <div class="min-w-0"><div class="text-xs font-black text-slate-800">Rincian Customer (7 Hari Terakhir)</div><div class="text-[10px] font-semibold text-slate-500 truncate">Dorong ulang seluruh orderan minggu ini</div></div>
            </div>
            <span id="badge-dorong-orders7" class="px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black shrink-0 tabular-nums">0</span>
          </button>
          <button type="button" onclick="jalankanDorongPilihan('orders_all')" class="btn-opsi-dorong w-full p-3.5 rounded-2xl bg-white hover:bg-rose-50/60 border border-slate-200/80 flex items-center justify-between text-left transition-all active:scale-[0.99] shadow-sm">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0"><i class="fa-solid fa-database"></i></div>
              <div class="min-w-0"><div class="text-xs font-black text-slate-800">Rincian Customer (Semua Data)</div><div class="text-[10px] font-semibold text-slate-500 truncate">Urutan terbaru dikirim lebih dulu</div></div>
            </div>
            <span id="badge-dorong-ordersall" class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-black shrink-0 tabular-nums">0</span>
          </button>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <button type="button" onclick="jalankanDorongPilihan('master')" class="btn-opsi-dorong p-3 rounded-2xl bg-white hover:bg-indigo-50/70 border border-slate-200/80 flex flex-col items-start justify-between text-left transition-all active:scale-[0.98] shadow-sm">
              <div class="flex items-center justify-between w-full mb-1.5"><span class="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs"><i class="fa-solid fa-box-open"></i></span><span id="badge-dorong-master" class="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[9.5px] font-black tabular-nums">0</span></div>
              <div class="text-[11px] font-black text-slate-800">Master Barang</div>
            </button>
            <button type="button" onclick="jalankanDorongPilihan('setoran')" class="btn-opsi-dorong p-3 rounded-2xl bg-white hover:bg-emerald-50/70 border border-slate-200/80 flex flex-col items-start justify-between text-left transition-all active:scale-[0.98] shadow-sm">
              <div class="flex items-center justify-between w-full mb-1.5"><span class="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs"><i class="fa-solid fa-list-check"></i></span><span id="badge-dorong-setoran" class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[9.5px] font-black tabular-nums">0</span></div>
              <div class="text-[11px] font-black text-slate-800">Rekap Setoran</div>
            </button>
            <button type="button" onclick="jalankanDorongPilihan('pembukuan')" class="btn-opsi-dorong p-3 rounded-2xl bg-white hover:bg-orange-50/70 border border-slate-200/80 flex flex-col items-start justify-between text-left transition-all active:scale-[0.98] shadow-sm">
              <div class="flex items-center justify-between w-full mb-1.5"><span class="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center text-xs"><i class="fa-solid fa-chart-pie"></i></span><span id="badge-dorong-pembukuan" class="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 text-[9.5px] font-black tabular-nums">0</span></div>
              <div class="text-[11px] font-black text-slate-800">Pembukuan</div>
            </button>
          </div>
          <button type="button" onclick="jalankanDorongPilihan('semua')" class="btn-opsi-dorong w-full py-3 px-4 rounded-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-black text-xs uppercase tracking-wider shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 mt-1"><i class="fa-solid fa-layer-group"></i> Dorong Semua Menu Sekaligus</button>
          <div id="panel-progres-dorong" class="hidden mt-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <div class="flex justify-between items-center text-[11px] font-black text-slate-700"><span id="label-status-dorong">Menyiapkan data...</span><span id="persen-status-dorong" class="text-orange-600 tabular-nums">0%</span></div>
            <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden"><div id="bar-status-dorong" class="h-full bg-gradient-to-r from-orange-500 to-emerald-500 rounded-full transition-all duration-300" style="width: 0%"></div></div>
            <div id="detail-hasil-dorong" class="text-[10.5px] font-bold text-slate-500 leading-relaxed break-words"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  async function segarkanAngkaModalDorong() {
    try {
      const batas7Hari = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const allOrders = await dbLokal.orders.toArray();
      const aktifOrders = allOrders.filter(o => o.syncstatus !== -1);
      const pendingCount = allOrders.filter(o => o.syncstatus === 0 || o.syncstatus === -1).length;
      const recentCount = aktifOrders.filter(o => (o.updated_at || o.tanggal || '') >= batas7Hari).length;
      const masterCount = await dbLokal.master.count();
      const setoranCount = await dbLokal.setoran_pusat.count();
      const bukuCount = await dbLokal.pembukuan.count();
      const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = Number(val).toLocaleString('id-ID'); };
      setTxt('badge-dorong-pending', pendingCount);
      setTxt('badge-dorong-orders7', recentCount);
      setTxt('badge-dorong-ordersall', aktifOrders.length);
      setTxt('badge-dorong-master', masterCount);
      setTxt('badge-dorong-setoran', setoranCount);
      setTxt('badge-dorong-pembukuan', bukuCount);
    } catch (e) {}
  }

  window.jalankanDorongPilihan = async function(mode) {
    if (sedangProsesDorong) return;
    if (!navigator.onLine) {
      if (typeof showToast === 'function') showToast('⚠️ Perangkat sedang offline!');
      return;
    }
    sedangProsesDorong = true;
    window.__sedangDorongSupabase = true;
    document.querySelectorAll('.btn-opsi-dorong').forEach(b => { b.disabled = true; b.classList.add('opacity-60', 'cursor-not-allowed'); });

    const panel = document.getElementById('panel-progres-dorong');
    const lbl = document.getElementById('label-status-dorong');
    const pct = document.getElementById('persen-status-dorong');
    const bar = document.getElementById('bar-status-dorong');
    const det = document.getElementById('detail-hasil-dorong');
    if (panel) panel.classList.remove('hidden');
    if (det) det.innerText = '';

    const updateProgres = (teks, persen) => {
      if (lbl) lbl.innerText = teks;
      if (pct) pct.innerText = Math.round(persen) + '%';
      if (bar) bar.style.width = Math.min(100, Math.max(0, persen)) + '%';
    };

    let totalSukses = 0;
    let totalGagal = 0;
    let errorTerakhir = '';
    const waktuSekarang = new Date().toISOString();

    const dorongOrders = async (filterMode) => {
      const semuaRows = await dbLokal.orders.toArray();
      const rowsHapus = semuaRows.filter(o => o.syncstatus === -1);
      let rowsAktif = semuaRows.filter(o => o.syncstatus !== -1);
      const batas7Hari = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      if (filterMode === 'pending') {
        rowsAktif = rowsAktif.filter(o => o.syncstatus === 0);
      } else if (filterMode === '7hari') {
        rowsAktif = rowsAktif.filter(o => o.syncstatus === 0 || (o.updated_at || o.tanggal || '') >= batas7Hari);
      }

      rowsAktif.sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));

      for (let i = 0; i < rowsAktif.length; i += 40) {
        const sliceOrig = rowsAktif.slice(i, i + 40);
        const expMap = new Map();
        sliceOrig.forEach(o => { if (o && o.id !== undefined) expMap.set(String(o.id), o.updated_at || ''); });
        const chunk = sliceOrig.map(o => Object.assign({}, o, { updated_at: waktuSekarang }));
        const persen = 10 + ((i / Math.max(1, rowsAktif.length)) * 80);
        updateProgres('Mengirim Orders (' + Math.min(i + 40, rowsAktif.length) + '/' + rowsAktif.length + ')...', persen);
        const hasil = await window.kirimBatchOrdersAman(chunk);
        totalSukses += hasil.suksesIds.length;
        totalGagal += hasil.gagalList.length;
        if (hasil.lastError) errorTerakhir = hasil.lastError;
        if (hasil.suksesOrigKeys.length > 0) {
          await tandaiOrdersLokalTerkirim(hasil.suksesOrigKeys, waktuSekarang, expMap);
        }
      }

      if (rowsHapus.length > 0) {
        updateProgres('Menyinkronkan ' + rowsHapus.length + ' data terhapus...', 94);
        const resHapus = await kirimAntreanHapusOrders(rowsHapus);
        totalSukses += resHapus.sukses;
        totalGagal += resHapus.gagal;
        if (resHapus.lastError) errorTerakhir = resHapus.lastError;
      }
    };

    const dorongMaster = async () => {
      const raw = await dbLokal.master.toArray();
      const filtered = raw.filter(m => !m._isSachaOnly && !String(m.id || '').startsWith('sacha-'));
      const origKeys = [];
      const cleaned = [];
      filtered.forEach(m => {
        const c = window.bersihkanMasterUntukSupabase(m, waktuSekarang);
        if (c) { cleaned.push(c); origKeys.push(m.id); }
      });
      for (let i = 0; i < cleaned.length; i += 100) {
        const chunk = cleaned.slice(i, i + 100);
        const keysChunk = origKeys.slice(i, i + 100);
        updateProgres('Mengirim Master (' + Math.min(i + 100, cleaned.length) + '/' + cleaned.length + ')...', 20 + ((i / Math.max(1, cleaned.length)) * 70));
        const hasil = await window.kirimBatchTabelAman('master', chunk, keysChunk);
        totalSukses += hasil.suksesIds.length;
        totalGagal += hasil.gagalList.length;
        if (hasil.lastError) errorTerakhir = hasil.lastError;
        for (const k of hasil.suksesOrigKeys) {
          try { await dbLokal.master.update(k, { syncstatus: 1, updated_at: waktuSekarang }); } catch (e) {}
        }
      }
    };

    const dorongSetoran = async () => {
      updateProgres('Mengirim Rekap Setoran Pusat...', 50);
      const raw = await dbLokal.setoran_pusat.toArray();
      const origKeys = [];
      const cleaned = [];
      raw.forEach(s => {
        const c = window.bersihkanSetoranUntukSupabase(s, waktuSekarang);
        if (c) { cleaned.push(c); origKeys.push(s.id); }
      });
      for (let i = 0; i < cleaned.length; i += 100) {
        const chunk = cleaned.slice(i, i + 100);
        const keysChunk = origKeys.slice(i, i + 100);
        const hasil = await window.kirimBatchTabelAman('setoran_pusat', chunk, keysChunk);
        totalSukses += hasil.suksesIds.length;
        totalGagal += hasil.gagalList.length;
        if (hasil.lastError) errorTerakhir = hasil.lastError;
        for (const k of hasil.suksesOrigKeys) {
          try { await dbLokal.setoran_pusat.update(k, { syncstatus: 1, updated_at: waktuSekarang }); } catch (e) {}
        }
      }
    };

    const dorongPembukuan = async () => {
      updateProgres('Mengirim Pembukuan...', 70);
      const raw = await dbLokal.pembukuan.toArray();
      const origKeys = [];
      const cleaned = [];
      raw.forEach(p => {
        const c = window.bersihkanPembukuanUntukSupabase(p, waktuSekarang);
        if (c) { cleaned.push(c); origKeys.push(p.id); }
      });
      for (let i = 0; i < cleaned.length; i += 50) {
        const chunk = cleaned.slice(i, i + 50);
        const keysChunk = origKeys.slice(i, i + 50);
        const hasil = await window.kirimBatchTabelAman('pembukuan', chunk, keysChunk);
        totalSukses += hasil.suksesIds.length;
        totalGagal += hasil.gagalList.length;
        if (hasil.lastError) errorTerakhir = hasil.lastError;
        for (const k of hasil.suksesOrigKeys) {
          try { await dbLokal.pembukuan.update(k, { syncstatus: 1, updated_at: waktuSekarang }); } catch (e) {}
        }
      }
    };

    try {
      if (mode === 'orders_pending') await dorongOrders('pending');
      else if (mode === 'orders_7hari') await dorongOrders('7hari');
      else if (mode === 'orders_all') await dorongOrders('all');
      else if (mode === 'master') await dorongMaster();
      else if (mode === 'setoran') await dorongSetoran();
      else if (mode === 'pembukuan') await dorongPembukuan();
      else if (mode === 'semua') {
        await dorongOrders('all');
        await dorongMaster();
        await dorongSetoran();
        await dorongPembukuan();
      }
      updateProgres('Selesai!', 100);
      await segarkanAngkaModalDorong();
      if (totalGagal === 0) {
        if (det) det.innerHTML = '<span class="text-emerald-600">✅ Sukses mengirim <b>' + totalSukses.toLocaleString('id-ID') + '</b> baris data ke Supabase.</span>';
        if (typeof showToast === 'function') showToast('✅ Berhasil mengirim ' + totalSukses + ' data ke Supabase!');
      } else {
        if (det) det.innerHTML = '<span class="text-amber-700">⚠️ Terkirim: <b>' + totalSukses + '</b>, Gagal: <b>' + totalGagal + '</b>.<br>Penyebab: ' + errorTerakhir + '</span>';
        if (typeof showToast === 'function') showToast('⚠️ Terkirim: ' + totalSukses + ', Gagal: ' + totalGagal);
      }
    } catch (err) {
      updateProgres('Terjadi Kesalahan', 100);
      const errMsg = (err && err.message) ? err.message : String(err || 'Error tidak diketahui');
      if (det) det.innerHTML = '<span class="text-rose-600">❌ ' + errMsg + '</span>';
      if (typeof showToast === 'function') showToast('⚠️ Gagal: ' + errMsg);
    } finally {
      sedangProsesDorong = false;
      window.__sedangDorongSupabase = false;
      document.querySelectorAll('.btn-opsi-dorong').forEach(b => { b.disabled = false; b.classList.remove('opacity-60', 'cursor-not-allowed'); });
    }
  };

  window.bukaModalDorongSupabase = async function() {
    buatModalPilihanDorong();
    await segarkanAngkaModalDorong();
    const modalDorong = document.getElementById('modalPilihanDorongSupabase');
    if (modalDorong) modalDorong.classList.remove('hidden');
  };

  const pasangFungsiSinkronPenuh = () => {
    window.eksekusiDorongDataPaksa = window.bukaModalDorongSupabase;
    window.tarikPenuhDariSupabase = async function() {
      try {
        if (!navigator.onLine) {
          if (typeof showToast === 'function') showToast('❌ Gagal mengunduh data: perangkat sedang offline!');
          return;
        }
        await dbLokal.metadata.bulkDelete(['last_sync_order', 'last_sync_master', 'last_sync_pembukuan', 'last_sync_setoran']);
        if (typeof window.__resetCekBootPopupSync === 'function') window.__resetCekBootPopupSync();
        window.__hmrForceCloudSyncNow = true;
        if (window.DatabaseAPI && typeof window.DatabaseAPI.getAllData === 'function') {
          await window.DatabaseAPI.getAllData(window.segarkanTampilanSemuaHalaman);
        }
      } catch (err) {
        if (typeof showToast === 'function') showToast('❌ Gagal mengunduh data: ' + (err && err.message ? err.message : err));
      }
    };

    window.tarikDataRentangSupabase = async function(hari) {
      try {
        if (!navigator.onLine) {
          if (typeof showToast === 'function') showToast('❌ Gagal mengunduh data: perangkat sedang offline!');
          return;
        }
        const nHari = Math.max(1, Number(hari) || 1);
        const nowMs = Date.now();
        // orders & setoran_pusat sudah punya overlap mundur 24 jam di getAllData, jadi dikurangi (nHari - 1)
        const isoOverlap = new Date(nowMs - (nHari - 1) * 86400000).toISOString();
        const isoExact = new Date(nowMs - nHari * 86400000).toISOString();

        await dbLokal.metadata.bulkPut([
          { key: 'last_sync_order', value: isoOverlap },
          { key: 'last_sync_setoran', value: isoOverlap },
          { key: 'last_sync_pembukuan', value: isoExact },
          { key: 'last_sync_master', value: isoExact }
        ]);

        window.__hmrForceCloudSyncNow = true;
        if (window.DatabaseAPI && typeof window.DatabaseAPI.getAllData === 'function') {
          await window.DatabaseAPI.getAllData(window.segarkanTampilanSemuaHalaman);
        }
        if (typeof showToast === 'function') showToast('✅ Selesai menarik data ' + nHari + ' hari terakhir!');
      } catch (err) {
        if (typeof showToast === 'function') showToast('❌ Gagal mengunduh data: ' + (err && err.message ? err.message : err));
      }
    };
  };

  pasangFungsiSinkronPenuh();
})();
// === PATCH_SYNC_ANTI_GAGAL_V32_END ===



// === REALTIME DUAL-CLOUD SYNC & WATCHDOG (HANYA DI TOP SHELL — 0 TIMER DUPLIKAT DI IFRAME) ===
window.__hmrDualCloudSyncBusy = false;
if (!_hmrIsChildIframe) {
window.__hmrRealtimeDualCloudSync = setInterval(async () => {
  try {
    if (_hmrIframeTersembunyi()) return;
    if (window.__hmrIsMobileHp && window.__hmrIsMobileHp()) return;
    if (document.hidden || !navigator.onLine || window.__sedangSimpanOrder) return;
    if (typeof window.DatabaseAPI !== 'undefined' && typeof window.DatabaseAPI.syncOfflineData === 'function') {
      await window.DatabaseAPI.syncOfflineData();
    }
    const topWinSync = (function () { try { return window.top || window; } catch (e) { return window; } })();
    const rtAktifSync = Boolean(topWinSync && topWinSync.__hmrRealtimeConnected);
    if (rtAktifSync) return;
    const aktifEl = document.activeElement;
    if (aktifEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(aktifEl.tagName)) return;
    if (typeof window.muatDataPembukuan === 'function') {
      await window.muatDataPembukuan(true);
    }
  } catch (e) {}
}, 30000);

window.__hmrDualCloudAutoSyncLoop = setInterval(async () => {
  try {
    if (_hmrIframeTersembunyi()) return;
    if (window.__hmrIsMobileHp && window.__hmrIsMobileHp()) return;
    if (document.hidden || !navigator.onLine || window.__hmrDualCloudSyncBusy || window.__sedangSimpanOrder) return;
    const __topWinDc = (function () { try { return window.top || window; } catch (e) { return window; } })();
    const __rtAktifDc = Boolean(__topWinDc && __topWinDc.__hmrRealtimeConnected);
    if (!__rtAktifDc && !(__topWinDc && __topWinDc.__hmrRealtimeConnecting)) {
      if (window.self === window.top && typeof inisialisasiSupabaseRealtime === 'function') {
        inisialisasiSupabaseRealtime();
      } else if (__topWinDc && typeof __topWinDc.inisialisasiSupabaseRealtime === 'function') {
        try { __topWinDc.inisialisasiSupabaseRealtime(); } catch (eRtDc) {}
      }
    }
    // Saat Realtime aktif: hanya reconciliation ringan tiap 10 menit; saat putus: delta ketat <= 120 detik tiap 30 detik
    const jedaPollMs = __rtAktifDc ? 600000 : 30000;
    if (window.__hmrLastFallbackPollAt && (Date.now() - window.__hmrLastFallbackPollAt) < jedaPollMs) return;
    const ae = document.activeElement;
    if (ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName)) return;
    const formOrder = document.querySelector('form#form-order');
    if (formOrder && formOrder.dataset && formOrder.dataset.editMode) return;

    window.__hmrLastFallbackPollAt = Date.now();
    window.__hmrDualCloudSyncBusy = true;
    const prevOverlapMs = window.__hmrAutoPollOverlapMs;
    window.__hmrAutoPollOverlapMs = 120000;
    try {
      let tugas = null;
      if (typeof window.jalankanPenyegaranLayarWindows === 'function') {
        tugas = Promise.resolve(window.jalankanPenyegaranLayarWindows());
      } else if (window.DatabaseAPI && typeof window.DatabaseAPI.getAllData === 'function') {
        tugas = Promise.resolve(window.DatabaseAPI.getAllData((res) => {
          if (typeof window.segarkanTampilanSemuaHalaman === 'function') {
            window.segarkanTampilanSemuaHalaman(res);
          }
        }));
      }
      if (tugas) {
        await Promise.race([tugas, new Promise(r => setTimeout(r, 20000))]);
      }
    } finally {
      window.__hmrAutoPollOverlapMs = prevOverlapMs;
      setTimeout(() => { window.__hmrDualCloudSyncBusy = false; }, 800);
    }
  } catch (e) {
    window.__hmrDualCloudSyncBusy = false;
  }
}, 10000);
}

// Delegasikan syncOfflineData & panaskanCacheLokal dari iframe ke window.top.DatabaseAPI (proxy data tunggal)
(function () {
  const topProxy = _hmrGetTopProxy();
  if (!topProxy || !window.DatabaseAPI || window.DatabaseAPI.__hmrTopDelegated) return;
  window.DatabaseAPI.__hmrTopDelegated = true;
  if (typeof topProxy.DatabaseAPI.syncOfflineData === 'function') {
    window.DatabaseAPI.syncOfflineData = function () {
      return topProxy.DatabaseAPI.syncOfflineData.apply(topProxy.DatabaseAPI, arguments);
    };
  }
  if (typeof topProxy.DatabaseAPI.panaskanCacheLokal === 'function') {
    window.DatabaseAPI.panaskanCacheLokal = function () {
      return topProxy.DatabaseAPI.panaskanCacheLokal.apply(topProxy.DatabaseAPI, arguments);
    };
  }
})();

if (!window.__hmrDesktopFocusSyncWired) {
  window.__hmrDesktopFocusSyncWired = true;
  // Sinkron delta ringan untuk HP Android & perangkat non-owner (throttle 9 detik agar hemat baterai/kuota)
  window.__hmrPicuDeltaRinganHp = function (alasan) {
    try {
      if (document.hidden || !navigator.onLine || window.__sedangSimpanOrder) return;
      const nowMs = Date.now();
      const topWin = (function () { try { return window.top || window; } catch (e) { return window; } })();
      if (topWin.__hmrLastHpDeltaTriggerAt && (nowMs - topWin.__hmrLastHpDeltaTriggerAt) < 9000) return;
      topWin.__hmrLastHpDeltaTriggerAt = nowMs;
      if (!topWin.__hmrRealtimeConnected && !topWin.__hmrRealtimeConnecting) {
        if (window.self === window.top && typeof inisialisasiSupabaseRealtime === 'function') {
          inisialisasiSupabaseRealtime();
        } else if (topWin && typeof topWin.inisialisasiSupabaseRealtime === 'function') {
          try { topWin.inisialisasiSupabaseRealtime(); } catch (eRtHp) {}
        }
      }
      if (typeof window.__hmrTarikDeltaOrdersCepat === 'function') {
        window.__hmrTarikDeltaOrdersCepat();
      } else if (topWin && typeof topWin.__hmrTarikDeltaOrdersCepat === 'function') {
        topWin.__hmrTarikDeltaOrdersCepat();
      }
      if (window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === 'function') {
        window.DatabaseAPI.syncOfflineData().catch(() => {});
      }
    } catch (e) {}
  };
  const picuSegarLaptop = function (dariOnline) {
    try {
      if (window.self !== window.top) return;
      if (document.hidden || !navigator.onLine || window.__sedangSimpanOrder) return;
      if (window.__hmrIsMobileHp && window.__hmrIsMobileHp()) {
        window.__hmrPicuDeltaRinganHp(dariOnline ? 'online' : 'focus');
        return;
      }
      const nowMs = Date.now();
      const topWinLap = (function () { try { return window.top || window; } catch (e) { return window; } })();
      const throttleMs = dariOnline ? 5000 : 60000;
      if (topWinLap.__hmrLastFocusPullAt && (nowMs - topWinLap.__hmrLastFocusPullAt) < throttleMs) return;
      if (window.__hmrDualCloudSyncBusy) return;
      topWinLap.__hmrLastFocusPullAt = nowMs;

      const rtAktifLap = Boolean(topWinLap && topWinLap.__hmrRealtimeConnected);
      if (!rtAktifLap && !(topWinLap && topWinLap.__hmrRealtimeConnecting)) {
        if (typeof inisialisasiSupabaseRealtime === 'function') {
          inisialisasiSupabaseRealtime();
        }
      }
      const ae = document.activeElement;
      if (ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName)) return;

      // Saat Realtime sehat & hanya pindah fokus/Alt-Tab: cukup cek delta ringan (tanpa getAllData penuh 4 tabel)
      if (!dariOnline && rtAktifLap) {
        if (typeof window.__hmrTarikDeltaOrdersCepat === 'function') {
          window.__hmrTarikDeltaOrdersCepat();
        }
        if (window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === 'function') {
          window.DatabaseAPI.syncOfflineData().catch(() => {});
        }
        return;
      }

      // Hanya tarik penyegaran layar jika baru online atau Realtime sedang putus (dengan overlap ketat)
      if (typeof window.jalankanPenyegaranLayarWindows === 'function') {
        const prevOv = window.__hmrAutoPollOverlapMs;
        if (!prevOv) window.__hmrAutoPollOverlapMs = 300000;
        Promise.resolve(window.jalankanPenyegaranLayarWindows()).finally(() => {
          window.__hmrAutoPollOverlapMs = prevOv;
        });
      }
    } catch (e) {}
  };
  document.addEventListener("visibilitychange", function () { if (!document.hidden) picuSegarLaptop(false); });
  window.addEventListener("focus", function () { picuSegarLaptop(false); });
  window.addEventListener("online", function () {
    if (window.__hmrIsMobileHp && window.__hmrIsMobileHp()) {
      setTimeout(() => window.__hmrPicuDeltaRinganHp('online'), 600);
    } else {
      picuSegarLaptop(true);
    }
  });
}

window.paksaSinkronSemuaDataLama = async function() {
  await dbLokal.metadata.delete("full_reconcile_20261216_v1");
  window.__hmrForceCloudSyncNow = true;
  if (typeof window.jalankanPenyegaranLayarWindows === 'function') {
    window.jalankanPenyegaranLayarWindows();
  } else if (window.DatabaseAPI && typeof window.DatabaseAPI.getAllData === 'function') {
    await window.DatabaseAPI.getAllData((res) => {
      if (typeof window.segarkanTampilanSemuaHalaman === 'function') window.segarkanTampilanSemuaHalaman(res);
    });
  }
};

/* Auto-dorong data pending lokal saat sinyal kembali & saat aplikasi dibuka kembali online (HP & Laptop) */
if (!window.__hmrMobileOnlinePushWired) {
  window.__hmrMobileOnlinePushWired = true;
  let __hmrLastAutoFlushAt = 0;
  const jalankanFlushAntreanAman = function (paksa) {
    try {
      if (!navigator.onLine || window.__sedangSimpanOrder) return;
      const now = Date.now();
      if (!paksa && (now - __hmrLastAutoFlushAt) < 25000) return;
      __hmrLastAutoFlushAt = now;
      if (window.DatabaseAPI && typeof window.DatabaseAPI.syncOfflineData === "function") {
        window.DatabaseAPI.syncOfflineData().catch(function () {});
      }
    } catch (e) {}
  };
  window.addEventListener("online", function () {
    setTimeout(function () { jalankanFlushAntreanAman(true); }, 1500);
    setTimeout(function () { jalankanFlushAntreanAman(true); }, 15000);
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) setTimeout(function () { jalankanFlushAntreanAman(false); }, 1500);
  });
  if (document.readyState === "complete") {
    setTimeout(function () { jalankanFlushAntreanAman(true); }, 3000);
  } else {
    window.addEventListener("load", function () {
      setTimeout(function () { jalankanFlushAntreanAman(true); }, 3000);
    });
  }
}


window.DatabaseAPI && (window.DatabaseAPI.bacaLokalSelektif = async function(opsi) {
  const cfg = opsi || {};
  const out = { master: [], orders: [], pembukuan: [], logs: [] };
  const topWin = (function () { try { return window.top || window; } catch (e) { return window; } })();
  const sc = topWin && topWin.__hmrSharedCache ? topWin.__hmrSharedCache : null;
  const isFresh = (k, ttl) => sc && Array.isArray(sc[k]) && sc[k].length > 0 && (Date.now() - ((sc.ts && sc.ts[k]) || 0) < ttl);
  if (cfg.master) {
    out.master = isFresh('master', 3600000) ? sc.master : await bacaDbLokalAman(() => dbLokal.master.toArray());
    if (sc && Array.isArray(out.master) && out.master.length > 0 && sc.master !== out.master) {
      sc.master = out.master; if (!sc.ts) sc.ts = {}; sc.ts.master = Date.now();
    }
  }
  if (cfg.orders) {
    const raw = isFresh('orders', 300000) ? sc.orders : await bacaDbLokalAman(() => dbLokal.orders.toArray());
    out.orders = raw.filter(o => !isOrderDihapusMemori(o));
  }
  if (cfg.pembukuan) {
    out.pembukuan = isFresh('pembukuan', 300000) ? sc.pembukuan : await bacaDbLokalAman(() => dbLokal.pembukuan.toArray());
  }
  if (cfg.logs) out.logs = await bacaDbLokalAman(() => dbLokal.logs.toArray());
  return out;
});

/* Pemanasan 1 pintu cache lokal di shell induk sebelum preload iframe prioritas */
window.DatabaseAPI && (window.DatabaseAPI.panaskanCacheLokal = async function () {
  const topWin = (function () { try { return window.top || window; } catch (e) { return window; } })();
  if (!topWin.__hmrSharedCache) topWin.__hmrSharedCache = { master: null, orders: null, pembukuan: null, ts: {} };
  if (!topWin.__hmrSharedReads) topWin.__hmrSharedReads = {};
  const sc = topWin.__hmrSharedCache;
  const fresh = (k) => {
    const ttl = k === 'master' ? 3600000 : 300000;
    return Array.isArray(sc[k]) && sc[k].length > 0 && (Date.now() - ((sc.ts && sc.ts[k]) || 0) < ttl);
  };
  const bacaBersamaPanas = (k, fn) => {
    if (fresh(k)) return Promise.resolve(sc[k]);
    if (topWin.__hmrSharedReads[k]) return topWin.__hmrSharedReads[k];
    const pr = Promise.race([
      bacaDbLokalAman(fn).catch(() => null),
      new Promise(r => setTimeout(() => r(null), 12000))
    ]).finally(() => {
      try { if (topWin.__hmrSharedReads && topWin.__hmrSharedReads[k] === pr) delete topWin.__hmrSharedReads[k]; } catch (e) {}
    });
    topWin.__hmrSharedReads[k] = pr;
    return pr;
  };
  const [m, o, p] = await Promise.all([
    bacaBersamaPanas('master', () => dbLokal.master.toArray()),
    bacaBersamaPanas('orders', () => dbLokal.orders.toArray()),
    bacaBersamaPanas('pembukuan', () => dbLokal.pembukuan.toArray())
  ]);
  const nowTs = Date.now();
  if (Array.isArray(m) && m.length > 0) { sc.master = m; sc.ts.master = nowTs; }
  if (Array.isArray(o) && o.length > 0) { sc.orders = o; sc.ts.orders = nowTs; }
  if (Array.isArray(p) && p.length > 0) { sc.pembukuan = p; sc.ts.pembukuan = nowTs; }
  return {
    master: Array.isArray(sc.master) ? sc.master.length : 0,
    orders: Array.isArray(sc.orders) ? sc.orders.length : 0,
    pembukuan: Array.isArray(sc.pembukuan) ? sc.pembukuan.length : 0
  };
});
