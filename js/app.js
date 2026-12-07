(function () {
    const st = App.state;
    const u = App.utils;
    const dbApi = App.db;
    const titipan = App.titipan;

    // Riwayat termasuk bagian Penjualan, jadi ikon Penjualan tetap aktif
    async function bukaHalaman(hal) {
        ['halPenjualan', 'halRiwayat', 'halJual', 'halProduksi', 'halPengeluaran', 'halBackup'].forEach(function (id) {
            document.getElementById(id).hidden = id !== hal;
        });
        const menu = hal === 'halRiwayat' ? 'halPenjualan' : hal;
        if (hal === 'halJual') await App.jual.renderJual();
        document.querySelectorAll('.footer-nav button').forEach(function (b) {
            b.classList.toggle('aktif', b.dataset.hal === menu);
        });
        if (hal === 'halProduksi') App.produksi.renderProduksi();
        if (hal === 'halPengeluaran') App.pengeluaran.muat();
        if (hal === 'halRiwayat') {
            try { await App.riwayat.tampilRiwayat(); }
            catch (err) { console.error(err); u.showNotif('Gagal memuat riwayat'); }
        }
    }

    document.querySelectorAll('.footer-nav button').forEach(function (btn) {
        btn.addEventListener('click', function () { bukaHalaman(btn.dataset.hal); });
    });
    document.getElementById('btnRiwayat').addEventListener('click', function () { bukaHalaman('halRiwayat'); });
    document.getElementById('btnTambahMitra').addEventListener('click', function () { titipan.tambahMitra(); });

    // Di layar riwayat, swipe kembali ke Daftar Mitra
    const halRiwayat = document.getElementById('halRiwayat');
    u.swipeHorizontal(halRiwayat, function () { return !halRiwayat.hidden; }, function () { bukaHalaman('halPenjualan'); });

    /* =========================================================
       INIT
       ========================================================= */
    (async function init() {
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
