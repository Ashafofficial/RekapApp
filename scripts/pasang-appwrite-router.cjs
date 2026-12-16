const fs = require("fs");

const FILE = "src/database.js";
const BACKUP = "src/database.js.pre-appwrite.bak";
let src = fs.readFileSync(FILE, "utf8");

if (src.includes("APPWRITE_AWAN2_ROUTER")) {
  console.log("Router Appwrite Awan #2 sudah terpasang di src/database.js.");
  process.exit(0);
}

fs.writeFileSync(BACKUP, src, "utf8");
console.log("Backup dibuat:", BACKUP);

const ROUTER_CODE = `
// === APPWRITE_AWAN2_ROUTER (pembukuan, setoran_pusat, logs, master) ===
const AW_ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
const AW_PROJECT = "6b212acb000de2a6508f";
const AW_DB = "sarimbit_db";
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

async function appwriteRouteFetch(endpoint, options = {}) {
  try {
    if (!navigator.onLine) return null;
    const m = endpoint.match(/^\/rest\/v1\/([a-zA-Z0-9_]+)(\?(.*))?$/);
    if (!m || !AW_TABLES.has(m[1])) return null;
    const table = m[1];
    const qs = new URLSearchParams(m[3] || "");
    const method = (options.method || "GET").toUpperCase();
    const base = \`\${AW_ENDPOINT}/tablesdb/\${AW_DB}/tables/\${table}/rows\`;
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
        if (!res.ok) return null;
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
          res = await fetchDenganTimeout(\`\${base}/\${encodeURIComponent(rowId)}\`, {
            method: "PATCH", headers: hdr, body: JSON.stringify({ data })
          }, timeoutMs);
        }
        if (res.ok) saved.push(awCastRow(item));
      }
      return saved;
    }

    if (method === "PATCH") {
      const idParam = qs.get("id");
      if (!idParam || !idParam.startsWith("eq.")) return null;
      const rowId = awMakeRowId(idParam.slice(3));
      const patchObj = typeof options.body === "string" ? JSON.parse(options.body) : options.body;
      let merged = patchObj;
      if (table !== "master") {
        const curRes = await fetchDenganTimeout(\`\${base}/\${encodeURIComponent(rowId)}\`, { method: "GET", headers: hdr }, timeoutMs);
        if (curRes.ok) {
          const curJson = await curRes.json();
          const prev = awParseRow(table, curJson) || {};
          merged = { ...prev, ...patchObj };
        }
      }
      const data = awBuildData(table, merged);
      const res = await fetchDenganTimeout(\`\${base}/\${encodeURIComponent(rowId)}\`, {
        method: "PATCH", headers: hdr, body: JSON.stringify({ data })
      }, timeoutMs);
      if (!res.ok) return null;
      return [awCastRow(merged)];
    }

    if (method === "DELETE") {
      const idParam = qs.get("id");
      if (idParam && idParam.startsWith("eq.")) {
        const rowId = awMakeRowId(idParam.slice(3));
        const res = await fetchDenganTimeout(\`\${base}/\${encodeURIComponent(rowId)}\`, { method: "DELETE", headers: hdr }, timeoutMs);
        return res.ok ? [] : null;
      }
      const sarParam = qs.get("sarimbit");
      if (table === "master" && sarParam && sarParam.startsWith("eq.")) {
        const val = sarParam.slice(3);
        const q = JSON.stringify({ method: "equal", attribute: "sarimbit", values: [val] });
        const listRes = await fetchDenganTimeout(\`\${base}?queries[]=\${encodeURIComponent(q)}&queries[]=\${encodeURIComponent(JSON.stringify({ method: "limit", values: [100] }))}\`, { method: "GET", headers: hdr }, timeoutMs);
        if (listRes.ok) {
          const listJson = await listRes.json();
          for (const r of (listJson.rows || listJson.documents || [])) {
            await fetchDenganTimeout(\`\${base}/\${encodeURIComponent(r.$id)}\`, { method: "DELETE", headers: hdr }, timeoutMs);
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
// === END APPWRITE_AWAN2_ROUTER ===
`;

// 1. Sisipkan Router tepat sebelum fetchDenganTimeout
const targetFetch = "async function fetchDenganTimeout(url, options = {}, timeoutMs = 15000) {";
if (!src.includes(targetFetch)) throw new Error("fetchDenganTimeout tidak ditemukan!");
src = src.replace(targetFetch, ROUTER_CODE + "\n" + targetFetch + `
    if (typeof url === 'string' && /\\/rest\\/v1\\/(pembukuan|setoran_pusat|logs)(\\?|$)/.test(url)) {
        const ep = url.slice(url.indexOf('/rest/v1/'));
        const awRes = await appwriteRouteFetch(ep, options);
        const ok = awRes !== null;
        const bodyStr = ok ? JSON.stringify(awRes) : '';
        return { ok, status: ok ? 200 : 500, text: async () => bodyStr, json: async () => awRes };
    }`);

// 2. Sisipkan intercept di awal supabaseFetch
const targetSb = "async function supabaseFetch(endpoint, options = {}) {\n    try {";
if (!src.includes(targetSb)) throw new Error("supabaseFetch tidak ditemukan!");
src = src.replace(targetSb, targetSb + `
        if (/^\\/rest\\/v1\\/(pembukuan|setoran_pusat|logs|master)(\\?|$)/.test(endpoint)) {
            return await appwriteRouteFetch(endpoint, options);
        }`);

fs.writeFileSync(FILE, src, "utf8");
console.log("SUKSES: Router Appwrite Awan #2 berhasil dipasang di src/database.js");
