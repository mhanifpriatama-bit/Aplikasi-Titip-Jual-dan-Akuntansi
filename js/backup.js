(function () {
    const cfg = App.config;
    const st = App.state;
    const u = App.utils;
    const dbApi = App.db;

    const SEMUA_STORE = [cfg.STORE, cfg.STORE_PRODUK, 'penjualan', 'kas', 'pengeluaran', 'rekap', 'order', 'titipLog', 'produksiLog'];

    // isi seluruh store, dipakai unduhan file dan backup Drive (js/drive.js)
    async function kumpulkan() {
        const isi = await Promise.all(SEMUA_STORE.map(dbApi.ambilSemua));
        const data = {};
        SEMUA_STORE.forEach(function (n, i) { data[n] = isi[i]; });
        return data;
    }
    App.backup = { kumpulkan: kumpulkan };

    document.getElementById('btnBackup').addEventListener('click', async function () {
        if (st.useMemoryFallback) { u.showNotif('Penyimpanan tidak tersedia'); return; }
        try {
            const data = await kumpulkan();
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([JSON.stringify({ aplikasi: 'CatatTitipan', versi: 1, data: data })], { type: 'application/json' }));
            const d = new Date();
            a.download = 'backup-titipan-' + u.tanggalDMY(d).replace(/-/g, '') + '-' +
                String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '.json';
            a.click();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
        } catch (err) { console.error(err); u.showNotif('Gagal backup'); }
    });

    const fileBackup = document.getElementById('fileBackup');
    document.getElementById('btnPulihkan').addEventListener('click', function () { fileBackup.click(); });
    fileBackup.addEventListener('change', async function () {
        const file = fileBackup.files[0];
        fileBackup.value = '';
        if (!file) return;
        if (st.useMemoryFallback) { u.showNotif('Penyimpanan tidak tersedia'); return; }
        try {
            const isi = JSON.parse(await file.text());
            if (isi.aplikasi !== 'CatatTitipan' || !SEMUA_STORE.filter(function (n) { return n !== 'pengeluaran' && n !== 'rekap' && n !== 'order' && n !== 'titipLog' && n !== 'produksiLog'; }).every(function (n) { return Array.isArray(isi.data[n]); })) {
                throw new Error('Format salah');
            }
            const setuju = await u.konfirmasi('Semua data sekarang akan DIGANTI dengan isi ' + file.name + '. Lanjutkan?');
            if (!setuju) return;
            await new Promise(function (resolve, reject) {
                const tx = st.db.transaction(SEMUA_STORE, 'readwrite');
                tx.oncomplete = resolve;
                tx.onabort = function () { reject(tx.error); };
                try {
                    SEMUA_STORE.forEach(function (n) {
                        // file lama/arsip tutup bulan tidak memuat order: order yang ada dibiarkan
                        if (n === 'order' && !Array.isArray(isi.data.order)) return;
                        // Backup sebelum v7 tidak memuat titipLog: data lokal yang ada dibiarkan
                        if (n === 'titipLog' && !Array.isArray(isi.data.titipLog)) return;
                        // Backup sebelum v8 tidak memuat riwayat produksi: data lokal yang ada dibiarkan
                        if (n === 'produksiLog' && !Array.isArray(isi.data.produksiLog)) return;
                        const store = tx.objectStore(n);
                        store.clear();
                        (isi.data[n] || []).forEach(function (x) { store.put(x); });
                    });
                } catch (err) { tx.abort(); reject(err); }
            });
            u.showNotif('Data berhasil dipulihkan.');
            setTimeout(function () { location.reload(); }, 900);
        } catch (err) { console.error(err); u.showNotif('Gagal memulihkan, file tidak valid'); }
    });

    document.getElementById('btnKosongkanData').addEventListener('click', async function (e) {
        const tombol = e.currentTarget;
        if (st.useMemoryFallback) { u.showNotif('Penyimpanan tidak tersedia'); return; }
        const setuju = await u.konfirmasi('Semua data aplikasi dan nama usaha akan dihapus permanen. Buat backup terlebih dahulu jika masih diperlukan. Lanjutkan?');
        if (!setuju) return;
        tombol.disabled = true;
        App.drive.putuskan(); // data baru setelah dikosongkan jangan menimpa backup lama di Drive
        const namaLama = App.namaUsaha.ambil();
        try {
            App.namaUsaha.reset();
            await new Promise(function (resolve, reject) {
                const tx = st.db.transaction(SEMUA_STORE, 'readwrite');
                tx.oncomplete = resolve;
                tx.onabort = function () { reject(tx.error || new Error('Transaksi dibatalkan')); };
                try {
                    SEMUA_STORE.forEach(function (n) { tx.objectStore(n).clear(); });
                } catch (err) { tx.abort(); reject(err); }
            });
            u.showNotif('Semua data berhasil dikosongkan.');
            setTimeout(function () { location.reload(); }, 900);
        } catch (err) {
            try { App.namaUsaha.simpan(namaLama); }
            catch (errPulih) { console.error('Nama usaha gagal dipulihkan:', errPulih); }
            console.error(err);
            u.showNotif('Gagal mengosongkan data');
        } finally { tombol.disabled = false; }
    });

    /* ---------- Tutup bulan (logika di js/jurnal/tutupdb.js) ---------- */
    // Satu tombol: periksa -> unduh arsip -> konfirmasi -> ringkas. Data baru berubah setelah jawaban Ya.
    const bulanTutup = document.getElementById('bulanTutup');
    const btnTutup = document.getElementById('btnTutup');
    // Jurnal.* baru tersedia setelah semua skrip dimuat
    window.addEventListener('load', function () {
        bulanTutup.max = bulanTutup.value = Jurnal.tutupBulan.bulanAkhir();
    });
    btnTutup.addEventListener('click', async function () {
        btnTutup.disabled = true;
        try {
            const a = await Jurnal.tutupBulan.arsip(bulanTutup.value);
            const p = await Jurnal.tutupBulan.rencana(a);   // menolak lebih dulu bila tidak ada yang bisa diringkas
            const link = document.createElement('a');
            link.href = URL.createObjectURL(new Blob([a.teks], { type: 'application/json' }));
            link.download = a.nama;
            link.click();
            setTimeout(function () { URL.revokeObjectURL(link.href); }, 10000);
            const ya = await u.konfirmasi('Arsip ' + a.nama + ' sudah diunduh. Pastikan file itu tersimpan. ' +
                'Ringkas ' + p.nota + ' nota dan ' + p.biaya + ' biaya sampai ' + p.sampai +
                '? Rinciannya tidak bisa dilihat lagi di aplikasi.');
            if (!ya) { u.showNotif('Dibatalkan. Data tidak diubah.'); return; }
            await p.tulis();
            u.showNotif('Tutup bulan selesai.');
        } catch (err) { alert(err.message); }
        finally { btnTutup.disabled = false; }
    });
})();
