window.App = window.App || {};

App.config = {
    DB_NAME: 'DaftarMitraDB2', // mulai data baru
    DB_VERSION: 4,
    STORE_PRODUK: 'produk',
    STORE: 'mitra',
    // Contoh data produk (dipakai untuk mengisi tabel produk yang masih kosong)
    PRODUK_CONTOH: [
        { kode: 'PRODU01', nama: 'Produk A', hargaTitip: 2000, hargaJual: 2500,  satuan: 'pcs',     batch: '2026-12-06', hargaKulak: null },
        { kode: 'PRODU02', nama: 'Produk B', hargaTitip: 4000, hargaJual: 5000,  satuan: 'bungkus', batch: '2026-12-06', hargaKulak: null },
        { kode: 'PRODU03', nama: 'Produk C', hargaTitip: 8000, hargaJual: 10000, satuan: 'botol',   batch: '2026-12-06', hargaKulak: null },
        { kode: 'PRODU04', nama: 'Produk D', hargaTitip: 12000, hargaJual: 15000, satuan: 'kotak',  batch: '2026-12-06', hargaKulak: null },
        { kode: 'PRODU05', nama: 'Produk E', hargaTitip: 1000, hargaJual: 1500,  satuan: 'pcs',     batch: '2026-12-06', hargaKulak: null }
    ],
    NAMA_CONTOH: ['Andi', 'Budi', 'Citra', 'Dewi', 'Eko']
};

App.state = {
    dataProduk: App.config.PRODUK_CONTOH.slice(),
    DAFTAR_PRODUK: App.config.PRODUK_CONTOH.map(function (p) { return p.nama; }),
    db: null,
    useMemoryFallback: false,
    memoryStore: [],
    memoryIdCounter: 1,
    memoriRiwayat: { penjualan: [], kas: [] },
    dataMitra: [],
    dataPelanggan: [] // tabel sama dengan mitra, jenis: 'pelanggan'
};
