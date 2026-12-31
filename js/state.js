window.App = window.App || {};

const NAMA_USAHA_DEFAULT = 'Wirahasta Hasil Bumi';
const NAMA_USAHA_KEY = 'catatTitipan.namaUsaha';

App.config = {
    DB_NAME: 'DaftarMitraDB2', // mulai data baru
    // v8 menambahkan riwayat produksi; store titipLog lama tetap dipertahankan.
    DB_VERSION: 8,
    STORE_PRODUK: 'produk',
    STORE: 'mitra'
};

App.namaUsaha = {
    bawaan: NAMA_USAHA_DEFAULT,
    ambil: function () {
        try { return localStorage.getItem(NAMA_USAHA_KEY) || NAMA_USAHA_DEFAULT; }
        catch (err) { console.error('Nama usaha gagal dibaca:', err); return NAMA_USAHA_DEFAULT; }
    },
    simpan: function (nama) {
        const bersih = String(nama).trim();
        if (!bersih) return false;
        localStorage.setItem(NAMA_USAHA_KEY, bersih);
        return true;
    },
    reset: function () { localStorage.removeItem(NAMA_USAHA_KEY); }
};

App.state = {
    dataProduk: [],
    DAFTAR_PRODUK: [],
    db: null,
    useMemoryFallback: false,
    memoryStore: [],
    memoryIdCounter: 1,
    memoriRiwayat: { penjualan: [], kas: [], rekap: [], order: [], titipLog: [], produksiLog: [] },
    dataMitra: [],
    dataPelanggan: [] // tabel sama dengan mitra, jenis: 'pelanggan'
};
