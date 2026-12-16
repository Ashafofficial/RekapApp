const fs = require("fs");
const crypto = require("crypto");

const ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
const PROJECT_ID = "6b212acb000de2a6508f";
const DB_ID = "sarimbit_db";
const API_KEY = process.env.APPWRITE_KEY;

if (!API_KEY) {
  console.error('Jalankan dengan: APPWRITE_KEY="KUNCI_ANDA" node scripts/perbaiki-setoran.cjs');
  process.exit(1);
}

const dbTxt = fs.readFileSync("src/database.js", "utf8");
const SUPABASE_URL = (dbTxt.match(/SUPABASE_URL\s*=\s*["']([^"']+)["']/) || [])[1];
const SUPABASE_KEY = (dbTxt.match(/SUPABASE_KEY\s*=\s*["']([^"']+)["']/) || [])[1];

const sbHdr = { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY };
const awHdr = {
  "Content-Type": "application/json",
  "X-Appwrite-Project": PROJECT_ID,
  "X-Appwrite-Key": API_KEY
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function aw(path, method = "POST", body = null) {
  const res = await fetch(`${ENDPOINT}${path}`, {
    method,
    headers: awHdr,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch {}
  if (!res.ok) {
    if (res.status === 404 && method === "DELETE") return { ok: true };
    throw new Error(`HTTP ${res.status} (${path}): ${json.message || text}`);
  }
  return json;
}

function makeRowId(rawId, fallbackIdx) {
  const raw = String(rawId ?? "r_" + fallbackIdx);
  const clean = raw.replace(/[^a-zA-Z0-9._-]/g, "_");
  if (clean.length > 36 || /^[^a-zA-Z0-9]/.test(clean)) {
    return "h" + crypto.createHash("md5").update(raw).digest("hex");
  }
  return clean;
}

async function fetchSupabaseAll(table) {
  const rows = [];
  const BATCH = 1000;
  let offset = 0;
  while (true) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*&limit=${BATCH}&offset=${offset}`, { headers: sbHdr });
    if (!res.ok) throw new Error(`Gagal tarik Supabase: HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) break;
    rows.push(...data);
    offset += data.length;
    if (data.length < BATCH) break;
  }
  return rows;
}

(async () => {
  console.log("1. Menghapus tabel setoran_pusat lama di Appwrite...");
  await aw(`/tablesdb/${DB_ID}/tables/setoran_pusat`, "DELETE");
  await sleep(3000);

  console.log("2. Membuat ulang tabel setoran_pusat...");
  const perms = ['read("any")', 'create("any")', 'update("any")', 'delete("any")'];
  await aw(`/tablesdb/${DB_ID}/tables`, "POST", {
    tableId: "setoran_pusat", name: "Setoran Pusat", permissions: perms, rowSecurity: false
  });
  await aw(`/tablesdb/${DB_ID}/tables/setoran_pusat/columns/string`, "POST", { key: "payload", size: 65535, required: false });
  await aw(`/tablesdb/${DB_ID}/tables/setoran_pusat/columns/string`, "POST", { key: "updated_at", size: 64, required: false });

  console.log("   Menunggu 5 detik agar kolom siap...");
  await sleep(5000);
  await aw(`/tablesdb/${DB_ID}/tables/setoran_pusat/indexes`, "POST", {
    key: "idx_updated_at", type: "key", columns: ["updated_at"], orders: ["DESC"]
  });

  console.log("3. Menarik data setoran_pusat dari Supabase...");
  const rows = await fetchSupabaseAll("setoran_pusat");
  console.log(`   Ditemukan ${rows.length} baris. Mulai kirim ke Appwrite...`);

  let ok = 0, skip = 0, fail = 0;
  const CONCURRENCY = 5;
  for (let i = 0; i < rows.length; i += CONCURRENCY) {
    const chunk = rows.slice(i, i + CONCURRENCY);
    await Promise.all(
      chunk.map(async (r, j) => {
        const rowId = makeRowId(r.id, i + j);
        const updated_at = String(r.updated_at || r.created_at || r.tanggal || new Date().toISOString()).slice(0, 64);
        const payload = JSON.stringify(r).slice(0, 65535);
        try {
          const res = await fetch(`${ENDPOINT}/tablesdb/${DB_ID}/tables/setoran_pusat/rows`, {
            method: "POST",
            headers: awHdr,
            body: JSON.stringify({ rowId, data: { payload, updated_at } })
          });
          if (res.status === 409) skip++;
          else if (!res.ok) { fail++; console.warn("   Gagal:", await res.text()); }
          else ok++;
        } catch (e) {
          fail++;
          console.warn("   Error:", e.message);
        }
      })
    );
    if ((i + CONCURRENCY) % 500 === 0 || i + CONCURRENCY >= rows.length) {
      console.log(`   ... progres ${Math.min(i + CONCURRENCY, rows.length)}/${rows.length} (baru: ${ok}, sudah ada: ${skip}, gagal: ${fail})`);
    }
  }
  console.log(`SELESAI [setoran_pusat]: ${ok} baru, ${skip} dilewati, ${fail} gagal.`);
})();
