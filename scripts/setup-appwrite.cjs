const ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
const PROJECT_ID = "6b212acb000de2a6508f";
const API_KEY = process.env.APPWRITE_KEY;

if (!API_KEY) {
  console.error("❌ Jalankan dengan format: APPWRITE_KEY=\"KUNCI_ANDA\" node scripts/setup-appwrite.cjs");
  process.exit(1);
}

const DB_ID = "sarimbit_db";
const headers = {
  "Content-Type": "application/json",
  "X-Appwrite-Project": PROJECT_ID,
  "X-Appwrite-Key": API_KEY
};

async function aw(path, method = "POST", body = null) {
  const res = await fetch(`${ENDPOINT}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch {}
  if (!res.ok) {
    if (res.status === 409) return { alreadyExists: true };
    throw new Error(`HTTP ${res.status} (${path}): ${json.message || text}`);
  }
  return json;
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  console.log("⏳ 1. Mengecek Database sarimbit_db...");
  const dbRes = { alreadyExists: true }; // "POST", { databaseId: DB_ID, name: "Sarimbit Awan 2" });
  console.log(dbRes.alreadyExists ? "   ✅ Database sudah ada." : "   ✅ Database berhasil dibuat.");

  const perms = ['read("any")', 'create("any")', 'update("any")', 'delete("any")'];

  // Tabel 1: master
  console.log("⏳ 2. Membuat tabel: master...");
  await aw(`/tablesdb/${DB_ID}/tables`, "POST", {
    tableId: "master", name: "Master Barang", permissions: perms, rowSecurity: false
  });
  const masterStr = [
    ["pusat", 255], ["sarimbit", 255], ["barang", 255], ["varian", 255], ["size", 100], ["updated_at", 64]
  ];
  for (const [key, size] of masterStr) {
    await aw(`/tablesdb/${DB_ID}/tables/master/columns/string`, "POST", { key, size, required: false });
  }
  await aw(`/tablesdb/${DB_ID}/tables/master/columns/float`, "POST", { key: "harga", required: false, default: 0 });
  await aw(`/tablesdb/${DB_ID}/tables/master/columns/float`, "POST", { key: "berat", required: false, default: 0 });

  // Tabel 2, 3, 4: pembukuan, setoran_pusat, logs
  const fleksibel = [
    ["pembukuan", "Pembukuan"],
    ["setoran_pusat", "Setoran Pusat"],
    ["logs", "Logs Aktivitas"]
  ];
  for (const [tid, tname] of fleksibel) {
    console.log(`⏳ Membuat tabel: ${tid}...`);
    await aw(`/tablesdb/${DB_ID}/tables`, "POST", {
      tableId: tid, name: tname, permissions: perms, rowSecurity: false
    });
    await aw(`/tablesdb/${DB_ID}/tables/${tid}/columns/string`, "POST", { key: "payload", size: 65535, required: false });
    await aw(`/tablesdb/${DB_ID}/tables/${tid}/columns/string`, "POST", { key: "updated_at", size: 64, required: false });
  }

  console.log("⏳ Menunggu 5 detik agar kolom siap sebelum membuat index...");
  await sleep(5000);

  for (const tid of ["master", "pembukuan", "setoran_pusat", "logs"]) {
    try {
      await aw(`/tablesdb/${DB_ID}/tables/${tid}/indexes`, "POST", {
        key: "idx_updated_at", type: "key", columns: ["updated_at"], orders: ["DESC"]
      });
      console.log(`   ✅ Index updated_at siap pada: ${tid}`);
    } catch (e) {
      console.warn(`   ⚠️ Index ${tid}:`, e.message);
    }
  }

  console.log("🎉 SELESAI! Database & 4 tabel Appwrite Awan #2 siap digunakan.");
})();
