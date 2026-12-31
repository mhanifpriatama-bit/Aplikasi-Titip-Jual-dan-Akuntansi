(function () {
    const cfg = App.config;
    const st = App.state;

    function bukaDB() {
        return new Promise(function (resolve, reject) {
            if (!window.indexedDB) { reject(new Error('IndexedDB tidak tersedia')); return; }
            let req;
            try {
                req = indexedDB.open(cfg.DB_NAME, cfg.DB_VERSION);
            } catch (err) { reject(err); return; }

            const timeout = setTimeout(function () {
                reject(new Error('Timeout buka IndexedDB'));
            }, 3000);

            req.onupgradeneeded = function (e) {
                const database = e.target.result;
                ['penjualan', 'kas'].forEach(function (nama) {
                    if (!database.objectStoreNames.contains(nama)) {
                        database.createObjectStore(nama, { keyPath: 'id', autoIncrement: true });
                    }
                });
                // order: pesanan yang belum jadi nota; tidak masuk jurnal
                if (!database.objectStoreNames.contains('order')) {
                    database.createObjectStore('order', { keyPath: 'id', autoIncrement: true });
                }
                // titipLog: catatan barang yang dititip, dikoreksi, dan diretur; tidak masuk jurnal
                if (!database.objectStoreNames.contains('titipLog')) {
                    database.createObjectStore('titipLog', { keyPath: 'id', autoIncrement: true });
                }
                if (!database.objectStoreNames.contains('rekap')) {
                    database.createObjectStore('rekap', { keyPath: 'id' });
                }
                if (!database.objectStoreNames.contains('pengeluaran')) {
                    database.createObjectStore('pengeluaran', { keyPath: 'id', autoIncrement: true });
                }
                if (!database.objectStoreNames.contains(cfg.STORE_PRODUK)) {
                    database.createObjectStore(cfg.STORE_PRODUK, { keyPath: 'nama' });
                }
                if (!database.objectStoreNames.contains(cfg.STORE)) {
                    const store = database.createObjectStore(cfg.STORE, { keyPath: 'id', autoIncrement: true });
                    store.createIndex('NoUrut', 'NoUrut', { unique: false });
                    store.createIndex('NamaMitra', 'NamaMitra', { unique: false });
                }
            };
            req.onsuccess = function (e) {
                clearTimeout(timeout);
                st.db = e.target.result;
                resolve(st.db);
            };
            req.onerror = function (e) {
                clearTimeout(timeout);
                reject(e.target.error || new Error('Gagal buka DB'));
            };
            req.onblocked = function () {
                clearTimeout(timeout);
                reject(new Error('DB diblokir'));
            };
        });
    }

    function muatProduk() {
        if (st.useMemoryFallback) return Promise.resolve();
        return new Promise(function (resolve, reject) {
            const req = st.db.transaction(cfg.STORE_PRODUK, 'readonly').objectStore(cfg.STORE_PRODUK).getAll();
            req.onsuccess = function () {
                st.dataProduk = req.result;
                st.DAFTAR_PRODUK = st.dataProduk.map(function (p) { return p.nama; });
                resolve();
            };
            req.onerror = function () { reject(req.error); };
        });
    }

    // Saldo mitra, penjualan, dan kas disimpan dalam satu transaksi
    // hapusOrderId (opsional): order yang jadi nota ini ikut dihapus dalam transaksi yang sama
    function simpanTransaksi(mitra, penjualan, kas, hapusOrderId, log) {
        log = log || [];
        if (st.useMemoryFallback) {
            if (hapusOrderId != null) st.memoriRiwayat.order = st.memoriRiwayat.order.filter(function (o) { return o.id !== hapusOrderId; });
            st.memoriRiwayat.penjualan.push.apply(st.memoriRiwayat.penjualan, penjualan);
            st.memoriRiwayat.kas.push.apply(st.memoriRiwayat.kas, kas);
            st.memoriRiwayat.titipLog.push.apply(st.memoriRiwayat.titipLog, log);
            return mitra ? dbPut(mitra) : Promise.resolve();
        }
        return new Promise(function (resolve, reject) {
            try {
                const tx = st.db.transaction([cfg.STORE, 'penjualan', 'kas', 'order', 'titipLog'], 'readwrite');
                tx.oncomplete = function () { resolve(); };
                tx.onabort = function () { reject(tx.error || new Error('Transaksi dibatalkan')); };
                if (mitra) tx.objectStore(cfg.STORE).put(mitra);
                penjualan.forEach(function (r) { tx.objectStore('penjualan').add(r); });
                kas.forEach(function (r) { tx.objectStore('kas').add(r); });
                log.forEach(function (r) { tx.objectStore('titipLog').add(r); });
                if (hapusOrderId != null) tx.objectStore('order').delete(hapusOrderId);
            } catch (err) { reject(err); }
        });
    }

    // Simpan mitra beserta catatan titipLog dalam satu transaksi; mengembalikan id mitra.
    // log: fungsi(idMitra) -> daftar baris log, karena mitra baru belum punya id.
    async function simpanMitraLog(mitra, buatLog) {
        if (st.useMemoryFallback) {
            const id = await dbPut(mitra);
            st.memoriRiwayat.titipLog.push.apply(st.memoriRiwayat.titipLog, buatLog(id));
            return id;
        }
        return new Promise(function (resolve, reject) {
            try {
                const tx = st.db.transaction([cfg.STORE, 'titipLog'], 'readwrite');
                let id;
                tx.oncomplete = function () { resolve(id); };
                tx.onabort = function () { reject(tx.error || new Error('Transaksi dibatalkan')); };
                const req = tx.objectStore(cfg.STORE).put(mitra);
                req.onsuccess = function () {
                    id = req.result;
                    buatLog(id).forEach(function (r) { tx.objectStore('titipLog').add(r); });
                };
            } catch (err) { reject(err); }
        });
    }

    function dbGetAll() {
        if (st.useMemoryFallback) return Promise.resolve(st.memoryStore.slice());
        return new Promise(function (resolve, reject) {
            try {
                const tx = st.db.transaction(cfg.STORE, 'readonly');
                const store = tx.objectStore(cfg.STORE);
                const req = store.getAll();
                req.onsuccess = function () { resolve(req.result); };
                req.onerror = function () { reject(req.error); };
            } catch (err) { reject(err); }
        });
    }

    function dbPut(record) {
        if (st.useMemoryFallback) {
            if (record.id == null) record.id = st.memoryIdCounter++;
            const i = st.memoryStore.findIndex(function (m) { return m.id === record.id; });
            if (i >= 0) st.memoryStore[i] = record; else st.memoryStore.push(record);
            return Promise.resolve(record.id);
        }
        return new Promise(function (resolve, reject) {
            try {
                const tx = st.db.transaction(cfg.STORE, 'readwrite');
                const store = tx.objectStore(cfg.STORE);
                const req = store.put(record);
                req.onsuccess = function () { resolve(req.result); };
                req.onerror = function () { reject(req.error); };
            } catch (err) { reject(err); }
        });
    }

    function dbPutMany(records) {
        if (st.useMemoryFallback) {
            records.forEach(function (r) {
                if (r.id == null) r.id = st.memoryIdCounter++;
                const i = st.memoryStore.findIndex(function (m) { return m.id === r.id; });
                if (i >= 0) st.memoryStore[i] = r; else st.memoryStore.push(r);
            });
            return Promise.resolve();
        }
        return new Promise(function (resolve, reject) {
            try {
                const tx = st.db.transaction(cfg.STORE, 'readwrite');
                const store = tx.objectStore(cfg.STORE);
                records.forEach(function (r) { store.put(r); });
                tx.oncomplete = function () { resolve(); };
                tx.onerror = function () { reject(tx.error); };
                tx.onabort = function () { reject(tx.error || new Error('Transaksi dibatalkan')); };
            } catch (err) { reject(err); }
        });
    }

    function ambilSemua(nama) {
        if (st.useMemoryFallback) return Promise.resolve(st.memoriRiwayat[nama].slice());
        return new Promise(function (resolve, reject) {
            const req = st.db.transaction(nama, 'readonly').objectStore(nama).getAll();
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { reject(req.error); };
        });
    }

    // order baru (tanpa id) atau pembaruan order lama (dengan id); mengembalikan id
    function simpanOrder(rec) {
        if (st.useMemoryFallback) {
            const m = st.memoriRiwayat.order;
            if (rec.id == null) rec.id = Date.now();
            const i = m.findIndex(function (o) { return o.id === rec.id; });
            if (i >= 0) m[i] = rec; else m.push(rec);
            return Promise.resolve(rec.id);
        }
        return new Promise(function (resolve, reject) {
            try {
                const req = st.db.transaction('order', 'readwrite').objectStore('order').put(rec);
                req.onsuccess = function () { resolve(req.result); };
                req.onerror = function () { reject(req.error); };
            } catch (err) { reject(err); }
        });
    }

    function hapusOrder(id) {
        if (st.useMemoryFallback) {
            st.memoriRiwayat.order = st.memoriRiwayat.order.filter(function (o) { return o.id !== id; });
            return Promise.resolve();
        }
        return new Promise(function (resolve, reject) {
            try {
                const tx = st.db.transaction('order', 'readwrite');
                tx.oncomplete = function () { resolve(); };
                tx.onabort = function () { reject(tx.error || new Error('Transaksi dibatalkan')); };
                tx.objectStore('order').delete(id);
            } catch (err) { reject(err); }
        });
    }

    async function simpanProduk(produk, namaLama) {
        if (!st.useMemoryFallback) {
            await new Promise(function (resolve, reject) {
                const tx = st.db.transaction(cfg.STORE_PRODUK, 'readwrite');
                tx.oncomplete = resolve;
                tx.onabort = function () { reject(tx.error); };
                if (namaLama && namaLama !== produk.nama) tx.objectStore(cfg.STORE_PRODUK).delete(namaLama);
                tx.objectStore(cfg.STORE_PRODUK).put(produk);
            });
        }
        const i = st.dataProduk.findIndex(function (p) { return p.nama === (namaLama || produk.nama); });
        if (i >= 0) st.dataProduk[i] = produk; else st.dataProduk.push(produk);
        st.DAFTAR_PRODUK = st.dataProduk.map(function (p) { return p.nama; });
    }

    App.db = {
        bukaDB: bukaDB,
        muatProduk: muatProduk,
        simpanTransaksi: simpanTransaksi,
        dbGetAll: dbGetAll,
        dbPut: dbPut,
        dbPutMany: dbPutMany,
        ambilSemua: ambilSemua,
        simpanMitraLog: simpanMitraLog,
        simpanProduk: simpanProduk,
        simpanOrder: simpanOrder,
        hapusOrder: hapusOrder
    };
})();
