(function () {
    const cfg = App.config;
    const st = App.state;
    const u = App.utils;
    const dbApi = App.db;

    const SEMUA_STORE = [cfg.STORE, cfg.STORE_PRODUK, 'penjualan', 'kas', 'pengeluaran', 'rekap'];

    document.getElementById('btnBackup').addEventListener('click', async function () {
        if (st.useMemoryFallback) { u.showNotif('Penyimpanan tidak tersedia'); return; }
        try {
            const isi = await Promise.all(SEMUA_STORE.map(dbApi.ambilSemua));
            const data = {};
            SEMUA_STORE.forEach(function (n, i) { data[n] = isi[i]; });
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
            if (isi.aplikasi !== 'CatatTitipan' || !SEMUA_STORE.filter(function (n) { return n !== 'pengeluaran' && n !== 'rekap'; }).every(function (n) { return Array.isArray(isi.data[n]); })) {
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
    /* ---------- Tutup bulan (logika di js/jurnal/tutupdb.js) ---------- */
    const bulanTutup = document.getElementById('bulanTutup');
    const btnArsip = document.getElementById('btnArsip');
    const btnRingkas = document.getElementById('btnRingkas');
    let arsip = null;
    function siapRingkas(a) { arsip = a; btnRingkas.disabled = !a; }
    // Jurnal.* baru tersedia setelah semua skrip dimuat
    window.addEventListener('load', function () {
        const akhir = Jurnal.tutupBulan.bulanAkhir();
        bulanTutup.max = bulanTutup.value = akhir;
    });
    bulanTutup.addEventListener('change', function () { siapRingkas(null); });
    btnArsip.addEventListener('click', async function () {
        try {
            const a = await Jurnal.tutupBulan.arsip(bulanTutup.value);
            const link = document.createElement('a');
            link.href = URL.createObjectURL(new Blob([a.teks], { type: 'application/json' }));
            link.download = a.nama;
            link.click();
            setTimeout(function () { URL.revokeObjectURL(link.href); }, 10000);
            siapRingkas(a);
            u.showNotif('Arsip diunduh. Simpan, lalu tekan Ringkas data.');
        } catch (err) { siapRingkas(null); alert(err.message); }
    });
    btnRingkas.addEventListener('click', async function () {
        if (!arsip) return;
        try {
            const p = await Jurnal.tutupBulan.rencana(arsip);
            const ya = await u.konfirmasi('Pastikan ' + p.nama + ' sudah tersimpan. ' + p.nota + ' nota dan ' + p.biaya +
                ' biaya sampai ' + p.sampai + ' akan diganti rekap dan tidak bisa diedit lagi. Lanjutkan?');
            if (!ya) return;
            await p.tulis();
            siapRingkas(null);
            u.showNotif('Tutup bulan selesai.');
        } catch (err) { siapRingkas(null); alert(err.message); }
    });
})();
