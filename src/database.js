try { localStorage.setItem("sacha_vip_token", "SACHA-VVIP-AUTH-999"); } catch (e) {}
// ========================================================
// DATABASE ENGINE: NUMERIC ID SYNC & OFFLINE FIRST (TAURI + SUPABASE)
// ========================================================

const SUPABASE_URL = "https://dhrnbqitaxykmufucucv.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRocm5icWl0YXh5a211ZnVjdWN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxMDI0NzcsImV4cCI6MjA5MzY3ODQ3N30.d88hqsXgANLqvtgr3boAEEYTr5u-Pl0jYb452NCWr5U";

function getTokenUtama() { return localStorage.getItem('sarimbit_vip_token') || 'TIDAK-ADA-SERTIFIKAT'; }
const tokenPerangkat = getTokenUtama();

const dbLokal = new Dexie("SarimbitPro_DB");
dbLokal.version(126).stores({
    orders: '++id, idcustomer, customer, sarimbit, syncstatus, isArchived, updated_at, riwayat_pembayaran',
    master: '++id, pusat, sarimbit, barang, updated_at',
    pembukuan: '++id, sarimbit, isArchived, isPrinted, isInformed, updated_at',
    metadata: 'key',
    logs: '++id, action, module, detail, device, time, syncstatus',
    setoran_pusat: 'id, disetor, syncstatus, updated_at'
});

dbLokal.open().catch("UpgradeError", function (e) {
    console.warn("Bentrok struktur data terdeteksi. Melakukan reset otomatis...");
    Dexie.delete("SarimbitPro_DB").then(() => location.reload());
}).catch(e => console.error("Gagal membuka database:", e.message));

function generateNumericID() {
    return Date.now() + Math.floor(Math.random() * 1000);
}

// Sensor Pintar Pengecek Internet Nyata
async function cekInternetAktif() {
    if (!navigator.onLine) return false;
    try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 5000);
        const res = await fetch(`${SUPABASE_URL}/rest/v1/master?select=id&limit=1`, {
            method: 'GET',
            headers: {
                "apikey": SUPABASE_KEY,
                "Authorization": `Bearer ${SUPABASE_KEY}`
            },
            cache: 'no-store',
            signal: ctrl.signal
        });
        clearTimeout(t);
        return res.ok;
    } catch (e) {
        return false;
    }
}

async function supabaseFetch(endpoint, options = {}) {
    try {
        if (!navigator.onLine) return null;
        const baseHeaders = {
            "apikey": SUPABASE_KEY,
            "Authorization": `Bearer ${SUPABASE_KEY}`
        };
        if (options.body) baseHeaders["Content-Type"] = "application/json";
        const res = await fetch(`${SUPABASE_URL}${endpoint}`, {
            ...options,
            headers: {
                ...baseHeaders,
                ...options.headers
            }
        });
        if (!res.ok) return null;
        const textData = await res.text();
        if (!textData) return null;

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

async function bacaDbLokalAman(fnBaca) {
    for (let i = 0; i < 3; i++) {
        try {
            if (!dbLokal.isOpen()) await dbLokal.open();
            return await fnBaca();
        } catch (e) {
            if (i === 2) throw e;
            await new Promise(r => setTimeout(r, 220));
        }
    }
}

window.bersihkanOrderUntukSupabase = function(o) {
    const p = {
        ...o,
        idcustomer: String(o.idcustomer || o.idCustomer || `CUST-RECOVERY-${o.id}`),
        syncstatus: o.syncstatus === -1 ? -1 : 1,
        harga: Number(o.harga) || 0,
        jumlah: Number(o.jumlah) || 0,
        total: Number(o.total) || 0,
        berat: Number(o.berat) || 0,
        cicilan1: Number(o.cicilan1) || 0,
        cicilan2: Number(o.cicilan2) || 0,
        cicilan3: Number(o.cicilan3) || 0,
        ongkir: Number(o.ongkir) || 0,
        diskonNilai: Number(o.diskonNilai) || 0,
        riwayat_pembayaran: Array.isArray(o.riwayat_pembayaran) ? o.riwayat_pembayaran : []
    };
    delete p.isArchived;
    delete p.idCustomer;
    delete p._wkt;
    return p;
};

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

window.DatabaseAPI = {
    getAllData: async function(onSuccess, onFailure) {
        // 1. RENDER LOKAL TERLEBIH DAHULU (BENTENG OFFLINE)
        try {
            let localMasterRaw = await bacaDbLokalAman(() => dbLokal.master.toArray());
            let localOrdersRaw = await bacaDbLokalAman(() => dbLokal.orders.toArray());
            let localPembukuanRaw = await bacaDbLokalAman(() => dbLokal.pembukuan.toArray());
            
            let localMaster = [...localMasterRaw];
            let localOrders = localOrdersRaw.filter(o => o.syncstatus !== -1 && o.isarchived !== true && o.isArchived !== true);
            let localPembukuan = [...localPembukuanRaw]; 
            
            // PERCEPATAN SORTING: Waktu instan
            localOrders.forEach(o => { o._wkt = o.tanggal ? new Date(o.tanggal).getTime() : 0; });
            localOrders.sort((a, b) => {
                return a._wkt === b._wkt ? a.id - b.id : b._wkt - a._wkt;
            });
            
            // TEMBAK DATA LOKAL KE LAYAR SEKARANG JUGA!
            if (onSuccess) onSuccess({ master: localMaster, orders: localOrders, pembukuan: localPembukuan });
        } catch(e) {
            console.error("Gagal membaca database lokal:", e);
        }

        // 2. SINKRONISASI CLOUD DIBELAKANG LAYAR (JIKA ONLINE NYATA)
        try {
            const isOnline = await cekInternetAktif();
            if (!isOnline) return; // Hentikan proses jika offline
            
            await this.syncOfflineData();

            // --- SINKRONISASI MASTER ---
            const lastSyncMaster = (await dbLokal.metadata.get("last_sync_master"))?.value || "1970-01-01T00:00:00Z";
            let cloudMaster = []; let offsetMaster = 0; let keepFetchingMaster = true;
            while (keepFetchingMaster) {
                const batchMaster = await supabaseFetch(`/rest/v1/master?select=*&updated_at=gt.${encodeURIComponent(lastSyncMaster)}&order=updated_at.asc&limit=1000&offset=${offsetMaster}`);
                if (batchMaster && batchMaster.length > 0) { cloudMaster = cloudMaster.concat(batchMaster); if (batchMaster.length < 1000) keepFetchingMaster = false; else offsetMaster += 1000; } else keepFetchingMaster = false;
            }
            if (cloudMaster.length > 0) {
                const mapMaster = new Map();
                (await dbLokal.master.toArray()).forEach(l => mapMaster.set(String(l.id), l));
                const toPutMaster = cloudMaster.filter(cm => {
                    const lm = mapMaster.get(String(cm.id));
                    if (!lm) return true; return new Date(cm.updated_at).getTime() > new Date(lm.updated_at).getTime();
                });
                if (toPutMaster.length > 0) await dbLokal.master.bulkPut(toPutMaster);
                const maxM = cloudMaster.reduce((max, p) => p.updated_at > max ? p.updated_at : max, lastSyncMaster); await dbLokal.metadata.put({ key: "last_sync_master", value: maxM });
            }

            // --- SINKRONISASI ORDER ---
            const lastSyncOrder = (await dbLokal.metadata.get("last_sync_order"))?.value || "1970-01-01T00:00:00Z";
            let cloudOrders = []; let offsetOrder = 0; let keepFetchingOrder = true;
            while (keepFetchingOrder) {
                const batch = await supabaseFetch(`/rest/v1/orders?select=*&updated_at=gt.${encodeURIComponent(lastSyncOrder)}&order=updated_at.asc&limit=1000&offset=${offsetOrder}`);
                if (batch && batch.length > 0) { cloudOrders = cloudOrders.concat(batch); if (batch.length < 1000) keepFetchingOrder = false; else offsetOrder += 1000; } else keepFetchingOrder = false;
            }
            if (cloudOrders.length > 0) {
                const dataAktif = cloudOrders.filter(o => o.syncstatus !== -1);
                const dataDihapusPusat = cloudOrders.filter(o => o.syncstatus === -1);
                if (dataAktif.length > 0) {
                    const mapOrder = new Map();
                    (await dbLokal.orders.toArray()).forEach(l => mapOrder.set(String(l.id), l));
                    const toPutOrders = dataAktif.filter(co => {
                        const lo = mapOrder.get(String(co.id));
                        if (!lo) return true;
                        if (lo.syncstatus === 0 || lo.syncstatus === -1) return false; 
                        return new Date(co.updated_at).getTime() > new Date(lo.updated_at).getTime();
                    });
                    if (toPutOrders.length > 0) await dbLokal.orders.bulkPut(toPutOrders.map(o => ({...o, syncstatus: 1})));
                }
                if (dataDihapusPusat.length > 0) { const idsToDel = dataDihapusPusat.map(o => o.id); await dbLokal.orders.where('id').anyOf(idsToDel).delete(); }
                const maxO = cloudOrders.reduce((max, p) => p.updated_at > max ? p.updated_at : max, lastSyncOrder); await dbLokal.metadata.put({ key: "last_sync_order", value: maxO });
            }

            // --- SINKRONISASI PEMBUKUAN ---
            const lastSyncPembukuan = (await dbLokal.metadata.get("last_sync_pembukuan"))?.value || "1970-01-01T00:00:00Z";
            const cloudPembukuan = await supabaseFetch(`/rest/v1/pembukuan?select=*&updated_at=gt.${encodeURIComponent(lastSyncPembukuan)}`);
            if (cloudPembukuan && cloudPembukuan.length > 0) {
                const mapBuku = new Map();
                (await dbLokal.pembukuan.toArray()).forEach(l => mapBuku.set(String(l.id), l));
                const toPutBuku = cloudPembukuan.filter(cb => {
                    const lb = mapBuku.get(String(cb.id));
                    if (!lb) return true;
                    return new Date(cb.updated_at).getTime() > new Date(lb.updated_at).getTime();
                });
                if (toPutBuku.length > 0) await dbLokal.pembukuan.bulkPut(toPutBuku);
                const maxP = cloudPembukuan.reduce((max, p) => p.updated_at > max ? p.updated_at : max, lastSyncPembukuan); await dbLokal.metadata.put({ key: "last_sync_pembukuan", value: maxP });
            }

            // TARIK DATA SETORAN PUSAT DARI SUPABASE
            const cloudSetoran = await supabaseFetch(`/rest/v1/setoran_pusat`);
            if (cloudSetoran && cloudSetoran.length > 0) {
                await dbLokal.setoran_pusat.bulkPut(cloudSetoran);
                let memoriSetoran = JSON.parse(localStorage.getItem('DataSetoranPusat')) || {};
                cloudSetoran.forEach(s => memoriSetoran[s.id] = s.disetor);
                localStorage.setItem('DataSetoranPusat', JSON.stringify(memoriSetoran));
            }

            // 3. RENDER ULANG JIKA ADA PERUBAHAN DARI CLOUD
            let finalMaster = await dbLokal.master.toArray();
            let finalOrders = await dbLokal.orders.filter(o => o.syncstatus !== -1 && o.isarchived !== true && o.isArchived !== true).toArray();
            let finalPembukuan = await dbLokal.pembukuan.toArray(); 
            finalOrders.sort((a, b) => {
                const dateA = a.tanggal ? new Date(a.tanggal).getTime() : 0;
                const dateB = b.tanggal ? new Date(b.tanggal).getTime() : 0;
                return dateA === dateB ? a.id - b.id : dateB - dateA;
            });
            if (onSuccess) onSuccess({ master: finalMaster, orders: finalOrders, pembukuan: finalPembukuan });
        } catch(e) { console.error("Sinkronisasi gagal, menggunakan data lokal:", e); }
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

        try {
            await dbLokal.orders.bulkPut(dataWithId); 
            if (await cekInternetAktif()) {
                const payloadCloud = window.samakanKunciBatch(dataWithId.map(item => window.bersihkanOrderUntukSupabase(item)));
                const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?on_conflict=id`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates"},
                    body: JSON.stringify(payloadCloud)
                });
                if (res.ok) {
                    const idsToUpdate = dataWithId.map(d => d.id);
                    await dbLokal.orders.where('id').anyOf(idsToUpdate).modify({ syncstatus: 1 });
                }
            }
            if(onSuccess) onSuccess("Data Berhasil Disimpan!");
        } catch(e) { if(onSuccess) onSuccess("Tersimpan secara Offline."); }
    },

    syncOfflineData: async function() {
        if (!(await cekInternetAktif())) return;
        try {
            const pending = await dbLokal.orders.filter(o => o.syncstatus === 0).toArray();
            const deleted = await dbLokal.orders.filter(o => o.syncstatus === -1).toArray();
            if (pending.length > 0) {
                const waktuKirimSekarang = new Date().toISOString();
                const payloadCloud = window.samakanKunciBatch(pending.map(o => window.bersihkanOrderUntukSupabase({ ...o, updated_at: waktuKirimSekarang })));
                for (let i = 0; i < payloadCloud.length; i += 100) {
                    const chunk = payloadCloud.slice(i, i + 100);
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?on_conflict=id`, { 
                        method: "POST", headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates"}, body: JSON.stringify(chunk) 
                    });
                    if (res.ok) await dbLokal.orders.where('id').anyOf(chunk.map(d => d.id)).modify({ syncstatus: 1, updated_at: waktuKirimSekarang });
                    else if (res.status === 401 || res.status === 403) break;
                }
            }
            if (deleted.length > 0) {
                for (let d of deleted) {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?id=eq.${d.id}`, { 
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
                    await dbLokal.master.update(dataLama.id, { ...payload, updated_at: now });
                    if (await cekInternetAktif()) await supabaseFetch(`/rest/v1/master?id=eq.${dataLama.id}`, { method: 'PATCH', body: JSON.stringify({ ...payload, updated_at: now }) });
                }
            } else {
                const newData = { id: generateNumericID(), ...payload, updated_at: now };
                await dbLokal.master.add(newData);
                if (await cekInternetAktif()) await supabaseFetch(`/rest/v1/master`, { method: 'POST', body: JSON.stringify(newData) });
            }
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
            await dbLokal.master.bulkPut(dataArray); 
            if(await cekInternetAktif()) {
                for (let i = 0; i < dataArray.length; i += 500) {
                    await supabaseFetch('/rest/v1/master?on_conflict=id', { method: "POST", headers: { "Prefer": "resolution=merge-duplicates" }, body: JSON.stringify(dataArray.slice(i, i + 500)) });
                }
            }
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
            await supabaseFetch(`/rest/v1/master?sarimbit=eq.${encodeURIComponent(namaSarimbit)}`, { method: "DELETE" });
            await dbLokal.master.where('sarimbit').equals(namaSarimbit).delete();
            if (onSuccess) onSuccess(`Koleksi ${namaSarimbit} berhasil dihapus permanen!`);
        } catch(e) { if(onFailure) onFailure(e); }
    },

    updateFieldKeSheet: async function(idCustomer, field, nilaiBersih, onSuccess, onFailure) {
        try {
            const now = new Date().toISOString();
            const idStr = String(idCustomer || '').trim();
            const cocokCust = (o) => String(o.idcustomer || o.idCustomer || '').trim() === idStr;

            await dbLokal.orders.filter(cocokCust).modify({
                [field]: nilaiBersih,
                updated_at: now,
                syncstatus: 0
            });

            if (navigator.onLine) {
                let body = { updated_at: now };
                body[field] = nilaiBersih;
                const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?idcustomer=eq.${encodeURIComponent(idStr)}`, {
                    method: "PATCH",
                    headers: {
                        "apikey": SUPABASE_KEY,
                        "Authorization": `Bearer ${SUPABASE_KEY}`,
                        "Content-Type": "application/json",
                        "Prefer": "return=representation"
                    },
                    body: JSON.stringify(body)
                });
                if (res.ok) {
                    const updatedRows = await res.json().catch(() => []);
                    if (Array.isArray(updatedRows) && updatedRows.length > 0) {
                        await dbLokal.orders.filter(cocokCust).modify({ syncstatus: 1 });
                    } else if (typeof this.syncOfflineData === 'function') {
                        await this.syncOfflineData();
                    }
                }
            }
            if (onSuccess) onSuccess();
        } catch(e) { if(onFailure) onFailure(e); }
    },

    hapusSatuBaris: async function(idBaris, onSuccess) {
        const now = new Date().toISOString();
        const isOnline = await cekInternetAktif();
        await dbLokal.orders.where("id").equals(idBaris).modify({ syncstatus: -1, updated_at: now });
        if (isOnline) {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?id=eq.${idBaris}`, { method: "PATCH", headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json"}, body: JSON.stringify({ syncstatus: -1, updated_at: now }) });
            if (res.ok) await dbLokal.orders.where("id").equals(idBaris).delete();
        }
        if (onSuccess) onSuccess();
    },

    hapusDataCustomer: async function(idCustomer, onSuccess) {
        const now = new Date().toISOString();
        const isOnline = await cekInternetAktif();
        await dbLokal.orders.where("idcustomer").equals(idCustomer).modify({ syncstatus: -1, updated_at: now });
        if (isOnline) {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?idcustomer=eq.${idCustomer}`, { method: "PATCH", headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json"}, body: JSON.stringify({ syncstatus: -1, updated_at: now }) });
            if (res.ok) await dbLokal.orders.where("idcustomer").equals(idCustomer).delete();
        }
        if (onSuccess) onSuccess("Dihapus");
    },

    simpanSetoranPusat: async function(id_koleksi, jumlah_disetor) {
        const now = new Date().toISOString();
        const payload = { id: id_koleksi, disetor: jumlah_disetor, updated_at: now };
        
        try {
            await dbLokal.setoran_pusat.put({ ...payload, syncstatus: 0 });
            if (await cekInternetAktif()) {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/setoran_pusat?on_conflict=id`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates"},
                    body: JSON.stringify([payload])
                });
                if (res.ok) await dbLokal.setoran_pusat.update(id_koleksi, { syncstatus: 1 });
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
            if (isOnline) await supabaseFetch(`/rest/v1/orders?sarimbit=eq.${encodeURIComponent(fSarimbit)}`, { method: 'PATCH', headers: headersJSON, body: JSON.stringify({ isarchived: true, updated_at: tNow }) });
            await dbLokal.orders.where('sarimbit').equals(fSarimbit).modify({ isarchived: true, syncstatus: isOnline ? 1 : 0, updated_at: tNow });

            if (isOnline) await supabaseFetch(`/rest/v1/master?sarimbit=eq.${encodeURIComponent(fSarimbit)}`, { method: 'DELETE' });
            await dbLokal.master.where('sarimbit').equals(fSarimbit).delete();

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
        // 1. Data untuk memori lokal browser (Dexie tetap pakai 'syncstatus')
        const logDataLokal = { 
            id: generateNumericID(), 
            action: action, 
            module: module, 
            detail: detail, 
            device: initDeviceId(), 
            time: new Date().toISOString(), 
            syncstatus: 1 
        };
        
        await dbLokal.logs.add(logDataLokal);
        
        // 2. Data khusus untuk dikirim ke Supabase (Mengikuti typo 'synstatus')
        if (navigator.onLine) {
            const logDataSupabase = {
                id: logDataLokal.id,
                action: logDataLokal.action,
                module: logDataLokal.module,
                detail: logDataLokal.detail,
                device: logDataLokal.device,
                time: logDataLokal.time,
                synstatus: 1 // Disengaja tanpa huruf 'c' menyesuaikan tabel Supabase
            };

            fetch(`${SUPABASE_URL}/rest/v1/logs`, {
                method: "POST",
                headers: {
                    "apikey": SUPABASE_KEY,
                    "Authorization": `Bearer ${SUPABASE_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify([logDataSupabase])
            }).catch(e => console.warn("Kirim log ke server tertunda."));
        }
    } catch (e) {}
};

// FUNGSI CEK KAPASITAS SERVER SUPABASE (FREE TIER 500MB)
async function cekKapasitasSupabase() {
    if (!(await cekInternetAktif())) {
        const txt = document.getElementById('db-usage-text');
        if (txt) txt.innerText = "Offline";
        return;
    }
    
    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_db_size`, {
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

async function inisialisasiSupabaseRealtime() {
    if (!(await cekInternetAktif())) {
        console.warn("⚠️ Offline: Supabase Realtime ditunda.");
        return;
    }

    try {
        if (typeof supabase === 'undefined') {
            console.error("❌ Library Supabase JS belum siap!");
            return;
        }

        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

        const channel = supabaseClient
        .channel('public-db-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
            let pesan = "Perubahan pada data Pesanan";
            const namaCust = payload.new?.customer || payload.old?.customer || "Customer";
            const lama = payload.old || {}; const baru = payload.new || {};
            
            if (payload.eventType === 'INSERT') {
                pesan = `Pesanan Baru: ${namaCust} telah ditambahkan`;
            } else if (payload.eventType === 'UPDATE') {
                if (baru.isarchived === true || baru.isArchived === true) pesan = `Data Diarsipkan: Pesanan ${namaCust} dipindah ke riwayat`;
                else if (baru.syncstatus === -1) pesan = `Data Dibatalkan: Pesanan ${namaCust} telah dihapus`;
                else if (lama.cicilan3 !== undefined && baru.cicilan3 !== lama.cicilan3) pesan = `Update Keuangan: ${namaCust} melakukan Pelunasan`;
                else if (lama.cicilan2 !== undefined && baru.cicilan2 !== lama.cicilan2) pesan = `Update Keuangan: ${namaCust} menambah Cicilan 2`;
                else if (lama.cicilan1 !== undefined && baru.cicilan1 !== lama.cicilan1) pesan = `Update Keuangan: DP ${namaCust} diperbarui`;
                else pesan = `Perubahan Data: Detail pesanan milik ${namaCust} diperbarui`;
            } else if (payload.eventType === 'DELETE') {
                pesan = `Data Dihapus: Pesanan ditarik dari server`;
            }
            handleSmartRefresh(payload, pesan);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pembukuan' }, (payload) => {
            let pesan = "Perubahan pada data Pembukuan";
            const namaSarimbit = payload.new?.sarimbit || payload.old?.sarimbit || "Koleksi";
            const lama = payload.old || {}; const baru = payload.new || {};
            
            if (payload.eventType === 'INSERT') {
                pesan = `Pembukuan Baru: Koleksi ${namaSarimbit} ditambahkan`;
            } else if (payload.eventType === 'UPDATE') {
                if (baru.isarchived === true && lama.isarchived !== true) pesan = `Arsip: Koleksi ${namaSarimbit} resmi dipindahkan ke riwayat`;
                else if (lama.close !== undefined && baru.close !== lama.close) pesan = `Jadwal Produksi: Tanggal Close PO ${namaSarimbit} diperbarui`;
                else if (lama.ready !== undefined && baru.ready !== lama.ready) pesan = `Jadwal Produksi: Tanggal Ready ${namaSarimbit} diperbarui`;
                else if (lama.bayar !== undefined && baru.bayar !== lama.bayar) pesan = `Keuangan Pusat: Setoran Lunas ${namaSarimbit} berubah`;
                else if (lama.dp !== undefined && baru.dp !== lama.dp) pesan = `Keuangan Pusat: Setoran DP ${namaSarimbit} berubah`;
                else if (lama.isPrinted !== undefined && baru.isPrinted !== lama.isPrinted) pesan = `Status Pembukuan: Ceklis Print ${namaSarimbit} diubah`;
                else pesan = `Update Pembukuan: Detail ${namaSarimbit} diperbarui`;
            }
            handleSmartRefresh(payload, pesan);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'master' }, (payload) => {
            let pesan = "Perubahan pada Katalog Master";
            const namaBrg = payload.new?.barang || payload.old?.barang || "Barang";
            if (payload.eventType === 'INSERT') {
            pesan = `Katalog Baru: ${payload.new?.sarimbit} ${namaBrg} ditambahkan`;
            } else if (payload.eventType === 'UPDATE') {
                pesan = `Update Katalog: Detail/Harga ${namaBrg} diperbarui`;
            } else if (payload.eventType === 'DELETE') {
                pesan = `Katalog Dihapus: Koleksi ditarik dari sistem`;
            }
            handleSmartRefresh(payload, pesan);
        })
        .subscribe((status, err) => {
            if (status === 'SUBSCRIBED') {
                console.log("✅ KONEKSI REALTIME AKTIF: Siap mendengar perubahan data spesifik!");
            } else if (status === 'CHANNEL_ERROR') {
                console.error("❌ Gagal terhubung ke Realtime channel:", err);
            }
        });

// PERBAIKAN: Sync Senyap (Tanpa Notif/Toast Sama Sekali) & Anti-Lag
let debounceTimer;
function handleSmartRefresh() {
    const elemenAktif = document.activeElement;
    const adminSedangNgetik = elemenAktif && ['INPUT', 'TEXTAREA', 'SELECT'].includes(elemenAktif.tagName);
    const formOrder = document.querySelector('form');
    const adminSedangEdit = formOrder && formOrder.dataset.editMode;

    if (adminSedangNgetik || adminSedangEdit) {
        window.pendingSyncFromAndroid = true;
        if (!window._listenerSelesaiNgetik) {
            window._listenerSelesaiNgetik = () => {
                setTimeout(() => {
                    const masihNgetik = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
                    if (!masihNgetik && window.pendingSyncFromAndroid) {
                        window.pendingSyncFromAndroid = false;
                        window._listenerSelesaiNgetik = null;
                        document.removeEventListener('focusout', window._listenerSelesaiNgetik);
                        clearTimeout(debounceTimer);
                        debounceTimer = setTimeout(() => { jalankanPenyegaranLayarWindows(); }, 800);
                    }
                }, 500);
            };
            document.addEventListener('focusout', window._listenerSelesaiNgetik);
        }
    } else {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            jalankanPenyegaranLayarWindows();
        }, 800); 
    }
}

function jalankanPenyegaranLayarWindows() {
    if (typeof DatabaseAPI !== 'undefined') {
        DatabaseAPI.getAllData((res) => {
            const mainElement = document.querySelector('main');
            const posisiScrollAsli = mainElement ? mainElement.scrollTop : 0;
            
            if (typeof masterData !== 'undefined') {
                masterData = res.master || [];
                window.cacheBeratMaster = null; // REVISI: Reset cache berat agar anti-lag
            }
            if (typeof orderData !== 'undefined') orderData = res.orders || [];
            if (typeof pembukuanData !== 'undefined') pembukuanData = res.pembukuan || []; // REVISI: Mencegah error jadwal
            
            if (typeof updateGlobalFilters === 'function') updateGlobalFilters();
            
            if (document.getElementById('page-slip')?.classList.contains('active') && typeof renderSlip === 'function') renderSlip();
            if (document.getElementById('page-rekap')?.classList.contains('active') && typeof renderRekap === 'function') renderRekap();
            if (document.getElementById('page-master')?.classList.contains('active') && typeof renderMaster === 'function') renderMaster();
            if (typeof muatDataPembukuan === 'function') muatDataPembukuan(); // Tetap aman walau ada di halaman terpisah
            
            if (mainElement) {
                setTimeout(() => { mainElement.scrollTop = posisiScrollAsli; }, 20);
            }
        });
    }
}
    } catch (e) {
        console.error("Gagal menginisialisasi Realtime:", e);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initDeviceId();      
    bersihkanLogLama();  
    inisialisasiSupabaseRealtime();
    cekKapasitasSupabase();
});

// ==========================================
// PENDENGAR JARINGAN OTOMATIS (AUTO-RECOVERY)
// ==========================================
window.addEventListener('online', async () => {
    console.log("🌐 Koneksi Internet Terhubung Kembali! Menyinkronkan data...");
    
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
    // Supabase Realtime otomatis mati sendiri saat offline, tidak perlu dimatikan manual
});

// === INTEGRASI OTOMATIS STOK SACHA START ===
const SACHA_SUPABASE_URL = "https://kpbjsuacolcdeuzhcniz.supabase.co";
const SACHA_SUPABASE_KEY = "sb_publishable_-G4-j4rDl_d236doPt8bKw_DX0EUXL8";
const SACHA_CACHE_KEY = "sacha_master_barang_cache";

window.__sachaMasterList = [];
try {
    window.__sachaMasterList = JSON.parse(localStorage.getItem(SACHA_CACHE_KEY) || "[]");
} catch (e) { window.__sachaMasterList = []; }

function normSachaTeks(v) {
    return String(v || "").replace(/\s+/g, " ").trim().toLowerCase();
}

function getHeadersSacha() {
    const tok = localStorage.getItem("sacha_vip_token") || "SACHA-VVIP-AUTH-999";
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

    const masterPoBersih = sumber.filter(m => !m._isSachaOnly);
    const listSacha = Array.isArray(window.__sachaMasterList) ? window.__sachaMasterList : [];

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
    }
    return hasilGabungan;
};

window.muatMasterStokSachaOtomatis = async function(paksaCloud = true) {
    if (navigator.onLine && paksaCloud) {
        try {
            const res = await fetch(`${SACHA_SUPABASE_URL}/rest/v1/master_barang?select=*&order=kode.asc&limit=5000`, {
                headers: getHeadersSacha()
            });
            if (res.ok) {
                const rows = await res.json();
                if (Array.isArray(rows)) {
                    window.__sachaMasterList = rows.map(r => ({
                        kode: String(r.kode || "").trim(),
                        nama: String(r.nama || "").trim(),
                        kategori: String(r.kategori || "").trim(),
                        stok: Number(r.stok) || 0
                    }));
                    localStorage.setItem(SACHA_CACHE_KEY, JSON.stringify(window.__sachaMasterList));
                }
            }
        } catch (e) {}
    }
    window.gabungkanStokSachaKeMaster();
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

        // 2. Potong / Sesuaikan stok di Supabase Stok Sacha (master_barang + transaksi)
        const sachaItem = cariItemSachaUntukOrder(item);
        if (sachaItem) {
            const stokBaru = Math.max(0, (Number(sachaItem.stok) || 0) - deltaQty);
            sachaItem.stok = stokBaru;
            localStorage.setItem(SACHA_CACHE_KEY, JSON.stringify(window.__sachaMasterList));

            if (navigator.onLine) {
                try {
                    await fetch(`${SACHA_SUPABASE_URL}/rest/v1/master_barang?kode=eq.${encodeURIComponent(sachaItem.kode)}`, {
                        method: "PATCH",
                        headers: getHeadersSacha(),
                        body: JSON.stringify({ stok: stokBaru })
                    });

                    const jenisLog = deltaQty > 0 ? "barangKeluar" : "barangMasuk";
                    const labelKet = keterangan ? ` (PO: ${keterangan})` : " (Order PO)";
                    await fetch(`${SACHA_SUPABASE_URL}/rest/v1/transaksi`, {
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
                } catch (e) {}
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
        await window.muatMasterStokSachaOtomatis(true);
        if (typeof masterData !== "undefined" && Array.isArray(masterData)) {
            if (typeof updateGlobalFilters === "function") updateGlobalFilters();
        }
        return out;
    };

    const _origSaveOrders = window.DatabaseAPI.saveOrders;
    window.DatabaseAPI.saveOrders = async function(items, onSuccess, onFailure) {
        const mutasi = [];
        for (const it of (items || [])) {
            const qtyBaru = Number(it.jumlah) || 0;
            let qtyLama = 0;
            if (it.id && typeof dbLokal !== "undefined" && dbLokal.orders) {
                try {
                    const lama = await dbLokal.orders.get(it.id);
                    if (lama && lama.syncstatus !== -1) qtyLama = Number(lama.jumlah) || 0;
                } catch (e) {}
            }
            const delta = qtyBaru - qtyLama;
            if (delta !== 0) mutasi.push({ item: it, deltaQty: delta });
        }
        const namaCust = (items && items[0] && items[0].customer) ? items[0].customer : "";
        const res = await _origSaveOrders.call(this, items, onSuccess, onFailure);
        if (mutasi.length > 0) prosesPotongStokKeduanya(mutasi, namaCust);
        return res;
    };

    const _origHapusBaris = window.DatabaseAPI.hapusSatuBaris;
    window.DatabaseAPI.hapusSatuBaris = async function(idBaris, onSuccess) {
        let itemHapus = null;
        if (typeof dbLokal !== "undefined" && dbLokal.orders) {
            try { itemHapus = await dbLokal.orders.get(idBaris); } catch (e) {}
        }
        const res = await _origHapusBaris.call(this, idBaris, onSuccess);
        if (itemHapus && (Number(itemHapus.jumlah) || 0) > 0) {
            prosesPotongStokKeduanya([{ item: itemHapus, deltaQty: -(Number(itemHapus.jumlah) || 0) }], "Batal " + (itemHapus.customer || ""));
        }
        return res;
    };

    const _origHapusCustomer = window.DatabaseAPI.hapusDataCustomer;
    window.DatabaseAPI.hapusDataCustomer = async function(idCustomer, onSuccess) {
        let itemsHapus = [];
        if (typeof dbLokal !== "undefined" && dbLokal.orders) {
            try {
                itemsHapus = await dbLokal.orders.where("idcustomer").equals(idCustomer).filter(o => o.syncstatus !== -1).toArray();
            } catch (e) {}
        }
        const res = await _origHapusCustomer.call(this, idCustomer, onSuccess);
        if (itemsHapus.length > 0) {
            const mutasi = itemsHapus.map(it => ({ item: it, deltaQty: -(Number(it.jumlah) || 0) }));
            prosesPotongStokKeduanya(mutasi, "Hapus " + (itemsHapus[0].customer || ""));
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
    window.muatMasterStokSachaOtomatis(true);
    const wadahKatalog = document.getElementById("hasilPencarianBesar");
    if (wadahKatalog && typeof MutationObserver !== "undefined") {
        new MutationObserver(() => tempelBadgeStokSachaDiKatalog()).observe(wadahKatalog, { childList: true });
    }
});
// === INTEGRASI OTOMATIS STOK SACHA END ===

// AUTO-MUAT MASTER STOK SACHA TANPA INPUT VVIP MANUAL
if (typeof window !== "undefined" && !window.__autoLoadSachaDone) {
    window.__autoLoadSachaDone = true;
    setTimeout(function () {
        if (typeof window.muatMasterStokSachaOtomatis === "function") {
            window.muatMasterStokSachaOtomatis(false).catch(function () {});
        }
    }, 900);
}

// Auto-kirim ulang data lokal yang tertahan (syncstatus === 0) setiap 25 detik
window.__autoRetryPendingSync = setInterval(async () => {
    try {
        if (!navigator.onLine || typeof window.DatabaseAPI === 'undefined') return;
        const jmlPending = await dbLokal.orders.where('syncstatus').equals(0).count();
        if (jmlPending > 0) await window.DatabaseAPI.syncOfflineData();
    } catch (e) {}
}, 25000);
