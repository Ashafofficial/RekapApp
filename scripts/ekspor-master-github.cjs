const fs = require("fs");

const dbTxt = fs.readFileSync("src/database.js", "utf8");
const SUPABASE_URL = (dbTxt.match(/SUPABASE_URL\s*=\s*["']([^"']+)["']/) || [])[1];
const SUPABASE_KEY = (dbTxt.match(/SUPABASE_KEY\s*=\s*["']([^"']+)["']/) || [])[1];
if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error("SUPABASE_URL / SUPABASE_KEY tidak ditemukan di src/database.js");

(async () => {
  console.log("⏳ Mengekspor katalog master dari Supabase ke format ringkas GitHub Pages...");
  const BATCH = 1000;
  let offset = 0;
  let maxUpdatedMs = 0;

  const dP = [], mP = new Map();
  const dS = [], mS = new Map();
  const dB = [], mB = new Map();
  const dV = [], mV = new Map();
  const dZ = [], mZ = new Map();
  const idxOf = (arr, map, val) => {
    const k = val == null ? "" : String(val);
    let i = map.get(k);
    if (i === undefined) { i = arr.length; arr.push(k); map.set(k, i); }
    return i;
  };

  const rows = [];
  while (true) {
    const url = `${SUPABASE_URL}/rest/v1/master?select=id,pusat,sarimbit,barang,varian,size,harga,berat,updated_at&order=id.asc&limit=${BATCH}&offset=${offset}`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY } });
    if (!res.ok) throw new Error("Gagal fetch master offset " + offset + ": HTTP " + res.status);
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;

    for (const r of batch) {
      const t = new Date(r.updated_at || 0).getTime();
      if (Number.isFinite(t) && t > maxUpdatedMs) maxUpdatedMs = t;
      rows.push([
        r.id,
        idxOf(dP, mP, r.pusat),
        idxOf(dS, mS, r.sarimbit),
        idxOf(dB, mB, r.barang),
        idxOf(dV, mV, r.varian),
        idxOf(dZ, mZ, r.size),
        Number(r.harga) || 0,
        Number(r.berat) || 0
      ]);
    }

    offset += batch.length;
    if (offset % 20000 === 0 || batch.length < BATCH) {
      console.log(`   ... ${offset.toLocaleString("id-ID")} baris terkumpul`);
    }
    if (batch.length < BATCH) break;
  }

  const out = {
    v: 1,
    updated_at: maxUpdatedMs > 0 ? new Date(maxUpdatedMs).toISOString() : new Date().toISOString(),
    count: rows.length,
    d: { p: dP, s: dS, b: dB, v: dV, z: dZ },
    r: rows
  };

  const jsonStr = JSON.stringify(out);
  fs.writeFileSync("src/master-katalog.json", jsonStr, "utf8");
  const mb = (Buffer.byteLength(jsonStr, "utf8") / (1024 * 1024)).toFixed(2);
  console.log(`✅ Selesai! src/master-katalog.json dibuat (${rows.length.toLocaleString("id-ID")} baris, ${mb} MB).`);
})();
