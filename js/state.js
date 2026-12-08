window.App = window.App || {};

App.config = {
    DB_NAME: 'DaftarMitraDB2', // mulai data baru
    DB_VERSION: 5,
    STORE_PRODUK: 'produk',
    STORE: 'mitra'
};

App.state = {
    dataProduk: [],
    DAFTAR_PRODUK: [],
    db: null,
    useMemoryFallback: false,
    memoryStore: [],
    memoryIdCounter: 1,
    memoriRiwayat: { penjualan: [], kas: [], rekap: [] },
    dataMitra: [],
    dataPelanggan: [] // tabel sama dengan mitra, jenis: 'pelanggan'
};
