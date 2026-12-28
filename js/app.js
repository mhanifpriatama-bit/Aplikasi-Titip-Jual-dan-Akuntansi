(function () {
    const st = App.state;
    const u = App.utils;
    const dbApi = App.db;
    const titipan = App.titipan;

    // Riwayat termasuk bagian Penjualan, jadi ikon Penjualan tetap aktif
    async function bukaHalaman(hal) {
        // Riwayat tampil di dalam halaman Titip: header tetap, daftar mitra diganti riwayat
        const menu = hal === 'halRiwayat' ? 'halPenjualan' : hal;
        ['halPenjualan', 'halJual', 'halProduksi', 'halPengeluaran', 'halBackup', 'halJurnal'].forEach(function (id) {
            document.getElementById(id).hidden = id !== menu;
        });
        document.getElementById('halRiwayat').hidden = hal !== 'halRiwayat';
        document.getElementById('daftarMitra').hidden = hal === 'halRiwayat';
        if (hal === 'halJual') await App.jual.renderJual();
        document.querySelectorAll('.footer-nav button').forEach(function (b) {
            b.classList.toggle('aktif', b.dataset.hal === menu);
        });
        if (menu === 'halPenjualan') titipan.segarkanPilihanProduk();
        if (hal === 'halProduksi') App.produksi.renderProduksi();
        if (hal === 'halPengeluaran') App.pengeluaran.muat();
        if (hal === 'halJurnal') Jurnal.buka();
        if (hal === 'halRiwayat') {
            try { await App.riwayat.tampilRiwayat(); }
            catch (err) { console.error(err); u.showNotif('Gagal memuat riwayat'); }
        }
    }

    document.querySelectorAll('.footer-nav button').forEach(function (btn) {
        btn.addEventListener('click', function () { bukaHalaman(btn.dataset.hal); });
    });
    const halRiwayat = document.getElementById('halRiwayat');
    // Ketuk riwayat: tampil riwayat. Ketuk lagi: kembali ke daftar mitra
    (function () {
        const ov = document.getElementById('bantuanTitip');
        document.getElementById('btnBantuan').addEventListener('click', function () { ov.hidden = false; });
        document.getElementById('bantuanTutup').addEventListener('click', function () { ov.hidden = true; });
        ov.addEventListener('click', function (e) { if (e.target === ov) ov.hidden = true; });
    })();
    document.getElementById('btnRiwayat').addEventListener('click', function () {
        bukaHalaman(halRiwayat.hidden ? 'halRiwayat' : 'halPenjualan');
    });

    // Di layar riwayat, swipe kembali ke Daftar Mitra
    u.swipeHorizontal(halRiwayat, function () { return !halRiwayat.hidden; }, function () { bukaHalaman('halPenjualan'); });

    /* =========================================================
       INIT
       ========================================================= */
    (async function init() {
        if ('serviceWorker' in navigator) {
            try {
                await navigator.serviceWorker.register('./sw.js');
            } catch (err) {
                console.warn('Pendaftaran service worker gagal:', err);
            }
        }

        try {
            await dbApi.bukaDB();
        } catch (err) {
            console.warn('IndexedDB gagal, pakai fallback in-memory:', err);
            st.useMemoryFallback = true;
        }

        try {
            await dbApi.muatProduk();
        } catch (err) {
            console.error('Muat produk gagal:', err);
        }

        try {
            await titipan.reload();
        } catch (err) {
            console.error('Reload gagal:', err);
            st.dataMitra = [];
            titipan.renderTable();
        }

        App.produksi.cekBatchBaru();
    })();
})();
