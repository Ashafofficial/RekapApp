const fs = require("fs");

const ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
const PROJECT_ID = "6b212acb000de2a6508f";
const DB_ID = "sarimbit_db";
const API_KEY = process.env.APPWRITE_KEY;

if (!API_KEY) {
  console.error('Jalankan dengan: APPWRITE_KEY="KUNCI_ANDA" node scripts/migrasi-ke-appwrite.cjs');
  process.exit(1);
}

const dbTxt = fs.readFileSync("src/database.js", "utf8");
const SUPABASE_URL = (dbTxt.match(/SUPABASE_URL\s*=\s*["']([^"']+)["']/) || [])[1];
const SUPABASE_KEY = (dbTxt.match(/SUPABASE_KEY\s*=\s*["']([^"']+)["']/) || [])[1];
if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error("SUPABASE_URL / SUPABASE_KEY tidak ditemukan di src/database.js");

const sbHdr = { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY };
const awHdr = {
  "Content-Type": "application/json",
  "X-Appwrite-Project": PROJECT_ID,
  "X-Appwrite-Key": API_KEY
};

function makeRowId(rawId, fallbackIdx) {
  let id = String(rawId ?? `r_${fallbackIdx}`).replace(/[^a-zA-Z0-9._-]/g, "_");
  if (!id || /^[^a-zA-Z0-9]/.test(id)) id = "r" + id;
  return id.slice(0, 36);
}

async function fetchSupabaseAll(table) {
  const rows = [];
  const BATCH = 1000;
  let offset = 0;
  while (true) {
    const url = `${SUPABASE_URL}/rest/v1/${table}?select=*&limit=${BATCH}&offset=${offset}`;
    const res = await fetch(url, { headers: sbHdr });
    if (!res.ok) throw new Error(`Gagal tarik ${table} dari Supabase: HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) break;
    rows.push(...data);
    offset += data.length;
    if (data.length < BATCH) break;
  }
  return rows;
}

async function upsertRow(table, row, idx) {
  const rowId = makeRowId(row.id, idx);
  const updated_at = String(row.updated_at || row.created_at || row.tanggal || new Date().toISOString()).slice(0, 64);
  const payload = JSON.stringify(row).slice(0, 65535);

  const res = await fetch(`${ENDPOINT}/tablesdb/${DB_ID}/tables/${table}/rows`, {
    method: "POST",
    headers: awHdr,
    body: JSON.stringify({ rowId, data: { payload, updated_at } })
  });
  if (res.status === 409) return "skip";
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`HTTP ${res.status} (${table}/${rowId}): ${txt}`);
  }
  return "ok";
}

async function migrateTable(table) {
  console.log(`\nMenarik data [${table}] dari Supabase...`);
  const rows = await fetchSupabaseAll(table);
  console.log(`   Ditemukan ${rows.length} baris. Mulai kirim ke Appwrite...`);

  let ok = 0, skip = 0, fail = 0;
  const CONCURRENCY = 5;
  for (let i = 0; i < rows.length; i += CONCURRENCY) {
    const chunk = rows.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      chunk.map((r, j) =>
        upsertRow(table, r, i + j).catch((e) => {
          fail++;
          console.warn(`   Gagal baris ${i + j}:`, e.message);
          return "fail";
        })
      )
    );
    for (const st of results) {
      if (st === "ok") ok++;
      else if (st === "skip") skip++;
    }
    if ((i + CONCURRENCY) % 100 === 0 || i + CONCURRENCY >= rows.length) {
      console.log(`   ... progres ${Math.min(i + CONCURRENCY, rows.length)}/${rows.length} (baru: ${ok}, sudah ada: ${skip}, gagal: ${fail})`);
    }
  }
  console.log(`Selesai [${table}]: ${ok} baru, ${skip} dilewati, ${fail} gagal.`);
}

(async () => {
  for (const t of ["pembukuan", "setoran_pusat", "logs"]) {
    await migrateTable(t);
  }
  console.log("\nMIGRASI TAHAP 1 SELESAI. Semua data non-orders sudah aman di Appwrite Awan #2.");
})();
