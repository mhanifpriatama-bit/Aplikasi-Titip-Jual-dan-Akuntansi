# CLAUDE.md

Panduan untuk Claude. Baca berkas ini dulu, supaya tidak perlu membaca seluruh kode untuk memahami aplikasi. Penjelasan untuk manusia ada di `README.md`.

## ATURAN WAJIB: catat setiap sesi dan perubahan

1. **Awal sesi:** baca bagian "Catatan perubahan" di bawah untuk tahu kondisi terakhir.
2. **Setiap ada perubahan** (kode, struktur, aturan bisnis, keputusan, bug yang ditemukan), tambahkan satu entri di "Catatan perubahan", paling atas, dengan format:
   `- YYYY-MM-DD: apa yang berubah dan alasannya (berkas utama yang tersentuh).`
3. **Akhir sesi:** pastikan entri sesi itu sudah ada, termasuk hal yang belum selesai atau perlu dicek.
4. Bila perubahan mengubah arsitektur, model data, atau aturan bisnis, **perbarui juga bagian terkait di berkas ini dan di `README.md`** dalam commit yang sama. Dokumen yang usang lebih buruk daripada tidak ada.
5. Jangan tulis rahasia (kunci API, token) di dokumen mana pun.

## Gambaran singkat

Aplikasi pencatatan usaha **titip jual** (consignment) milik "Wirahasta Hasil Bumi", berjalan **offline di HP** dan hanya di sisi browser. Tidak ada server dan tidak ada database eksternal. Ada dua halaman web terpisah:

| Halaman | Sumber | Hasil build | Fungsi |
|---|---|---|---|
| Aplikasi utama (CatatTitipan / DaftarMitra) | `index.html`, `js/`, `css/` | `dist/index.html` | Mencatat titipan mitra, penjualan, produksi (batch), pengeluaran, backup |
| Jurnal otomatis | `src/` | `dist/jurnal.html` | Membaca data aplikasi utama, lalu menghitung jurnal double entry dan laporan |

Keduanya JavaScript biasa (vanilla), tanpa framework, tanpa npm. Bahasa antarmuka dan nama variabel adalah **Bahasa Indonesia**. Pertahankan.

Aplikasi diterbitkan ke **GitHub Pages**. Alamat web yang sama dipakai kedua halaman, dan itu yang membuat jurnal bisa membaca IndexedDB milik aplikasi utama.

## Perintah

```
python3 build.py              # -> dist/index.html (aplikasi utama, satu file)
python3 build_jurnal.py       # -> dist/jurnal.html (jurnal, satu file)
node tests/uji_mesin.cjs      # uji mesin jurnal (Node saja, tanpa paket)
```

Deploy: `.github/workflows/build.yml` menjalankan kedua build lalu menerbitkan `dist/` ke GitHub Pages setiap push ke `main`. `dist/` ada di `.gitignore`.

Tidak ada `package.json`. Sisa template AI Studio (Vite, React, TypeScript) sudah dihapus pada 2026-12-12. Jangan menambahkannya kembali.

## Struktur berkas

```
index.html              kerangka aplikasi utama (semua halaman ada di sini, disembunyikan/ditampilkan)
css/style.css           gaya umum
css/pengeluaran.css     gaya halaman Pengeluaran (dimuat setelah style.css, urutan penting)
js/state.js             App.config (nama DB) dan App.state (data di memori)
js/utils.js             App.utils: notifikasi, konfirmasi, format, swipe
js/db.js                App.db: IndexedDB (buka, simpan transaksi, ambil semua)
js/titipan.js           halaman Titip: daftar mitra, titip, ambil titipan, urut seret
js/riwayat.js           riwayat nota, pelunasan utang/deposit, kirim WhatsApp
js/produksi.js          halaman Produk: produk, bahan (lini), batch, harga
js/jual.js              halaman Jual: kasir/nota penjualan langsung
js/pengeluaran.js       halaman Pengeluaran: kategori A/B/C
js/backup.js            backup/pulihkan JSON, tombol buka jurnal
js/app.js               navigasi antar halaman dan inisialisasi
src/template.html       kerangka halaman jurnal ({{CSS}} dan {{JS}})
src/js/util.js          format Rupiah/tanggal, normalisasi batch
src/js/akun.js          daftar akun tetap
src/js/mesin.js         hitung(): backup -> jurnal, tanpa DOM (INTI)
src/js/rekap.js         ringkasan jurnal per bulan (tampilan)
src/js/laporan.js       tab laporan (objek V)
src/js/tutup.js         tutup bulan: meringkas data lama
src/js/ui.js            status, render, baca IndexedDB, event
tests/uji_mesin.cjs     uji mesin; tests/database-contoh.json = data contoh
build.py / build_jurnal.py   penggabung satu file
RancanganJurnalOtomatis.md   alasan dan keputusan rancangan jurnal (baca untuk "kenapa")
README.jurnal.md        catatan singkat modul jurnal
```

Urutan muat skrip aplikasi utama (di `index.html`): state, utils, db, titipan, riwayat, produksi, jual, pengeluaran, backup, app. Semua modul menempel ke objek global `App` (`App.state`, `App.utils`, `App.db`, `App.titipan`, `App.riwayat`, `App.produksi`, `App.jual`, `App.pengeluaran`). Urutan modul jurnal ada di `JS_ORDER` di `build_jurnal.py` (`ui.js` harus terakhir). Semuanya satu `<script>` berlingkup global.

Modul jurnal ditulis **padat** (banyak singkatan satu huruf). Itu gaya sengaja di sana. Jangan memformat ulang tanpa diminta.

## Istilah usaha

- **Mitra**: pihak yang dititipi barang untuk dijual. **Pelanggan**: pembeli langsung yang tersimpan di tabel yang sama (`jenis: 'pelanggan'`).
- **Titip**: barang diberikan ke mitra. Belum ada pembukuan. Penjualan baru terjadi saat **titipan diambil**: laku = titip − retur.
- **Harga titip**: harga yang dibayar mitra. **Harga jual**: harga ke konsumen akhir. **Harga kulak**: harga beli (opsional).
- **Saldo mitra**: **negatif = utang mitra (piutang usaha), positif = deposit**.
- **Lini**: kelompok produksi yang tidak saling terkait. Satu lini satu produk. Di data, lini disimpan sebagai nama **bahan** (`produk.bahan`).
- **Batch**: satu putaran produksi, berformat tanggal `dd-mm-yy`. Batch lama harus habis sebelum batch baru dibuka.
- **Nota**: satu `noTransaksi` (= `Date.now()`), bisa berisi banyak baris penjualan dan satu baris kas.

## Model data (IndexedDB `DaftarMitraDB2`, versi 5)

Semua store dibuat di `js/db.js`. Kunci `id` otomatis kecuali disebut lain.

- **`mitra`**: `NoUrut`, `NamaMitra`, `NomorWA`, `Alamat`, `StatusTitip` (bool), `Titipan` `[{nama, batch, qty, hargaTitip?}]`, `Saldo`, `defaultTitipan`, `defaultQtyTitipan`, `jenis` (`'pelanggan'` bila pelanggan; mitra tidak punya `jenis`).
- **`produk`** (kunci `nama`): `kode`, `nama`, `bahan` (= lini), `batch` (batch berjalan), `hargaKulak`, `hargaTitip`, `hargaJual`, `satuan`, `daftarBatch` `[{batch, hargaKulak, hargaTitip, hargaJual, satuan}]` (riwayat batch beserta harganya).
- **`penjualan`**: satu baris per produk per nota. `noTransaksi`, `waktu` (ISO), `mitraId`, `namaMitra`, `saldoSebelum`, `saldoSesudah`, `produk`, `batch`, `laku`, `hargaTitip` (di sini artinya harga satuan yang dipakai, termasuk untuk Jual), `subtotal`, `sumber` (`'jual'` bila dari halaman Jual; kosong bila dari ambil titipan).
- **`kas`**: uang masuk/keluar per nota. Field nota yang sama ditambah `jenis` (`'masuk'`/`'keluar'`) dan `jumlah`.
- **`pengeluaran`**: `tgl` (`dd-mm-yy`), `kat` (`A` alat, `B` bahan, `C` biaya), `ket` (mis. `"B Singkong 26-11-26"`), `jumlah`, dan `f` (rincian per kategori):
  - A: `alat`, `lini`, `masa` (bulan masa pakai)
  - B: `produk` (nama lini/bahan), `batch`, `qty?`, `satuan?`
  - C: `biaya`, `qty`, `satuan`, `lini?` (`Umum` atau kosong = beban umum)
- **`rekap`** (kunci `id`): hasil **tutup bulan**: `{id, sampai, jurnal[], pertama[]}`. Lihat bagian tutup bulan.

Backup JSON: `{ aplikasi: 'CatatTitipan', versi: 1, data: { mitra, produk, penjualan, kas, pengeluaran, rekap } }`. Pulihkan **mengganti seluruh data** setelah konfirmasi. `pengeluaran` dan `rekap` boleh tidak ada di backup lama.

Bila `IndexedDB` gagal dibuka, aplikasi utama jatuh ke penyimpanan memori (`useMemoryFallback`), dan data hilang saat halaman ditutup.

## Aplikasi utama: perilaku penting

- **Titip** (`titipan.js`): daftar mitra (urutan bisa diseret lewat tekan lama; `NoUrut`). Menandai titipan berisi produk, batch, qty. Menggeser baris membuka form **ambil titipan**: isi retur, tagihan terisi otomatis dan bisa diubah. Saat disimpan: `Saldo baru = Saldo + dibayar − total tagihan`, `StatusTitip=false`, `Titipan=[]`, lalu satu transaksi menulis mitra + `penjualan` (hanya baris `laku>0`) + `kas`. Bila mitra punya deposit dan hanya mengembalikan saldo, kas bertanda `keluar`.
- **Jual** (`jual.js`): nota kasir. Harga `hargaJual`, atau `hargaTitip` bila dicentang Reseller. Pembeli kosong/`Umum` harus bayar lunas. Pembeli baru otomatis menjadi `pelanggan`. Bisa membayar utang lama sekaligus, dan kelebihan bayar dapat disimpan sebagai deposit. Nomor nota tampilan: `ddmmyy-NNN`. Setelah simpan, ada tautan kirim nota ke WhatsApp (nomor `0...` diubah menjadi `62...`). Judul nota "Wirahasta Hasil Bumi" tertulis langsung di kode.
- **Riwayat** (`riwayat.js`): daftar nota (terpisah untuk Titip dan Jual), status lunas/utang/deposit, pelunasan utang atau pengembalian deposit yang dicatat sebagai riwayat baru.
- **Produk** (`produksi.js`): nama produk yang sudah dipakai transaksi tidak boleh diganti, dan produk tidak bisa dihapus. Kolom **Bahan** dipilih dari data Pengeluaran kategori B. Bila ada batch di Pengeluaran yang lebih baru daripada batch produk, muncul tanda `!` dan ditawarkan memulai batch baru. Harga tiap batch disimpan di `daftarBatch`.
- **Pengeluaran** (`pengeluaran.js`): kategori A/B/C, format tanggal dinormalkan ke `dd-mm-yy`. Daftar lini diambil dari bahan kategori B yang pernah dicatat.
- **Backup** (`backup.js`): unduh/pulihkan JSON. Tombol "Buka jurnal" hanya berfungsi lewat `http(s)` (bukan `file://`).

## Mesin jurnal (`src/js/mesin.js`, fungsi `hitung(db, dep)`)

Jurnal **tidak disimpan**. Setiap dibuka, jurnal dihitung ulang dari data transaksi. Karena itu jurnal selalu cocok dengan transaksi. Mengedit atau menghapus transaksi di aplikasi utama otomatis mengubah jurnal.

Pemetaan kejadian ke jurnal:

| Kejadian | Jurnal |
|---|---|
| Titip ke mitra | tidak ada |
| Beli bahan (pengeluaran B) | Dr Persediaan Bahan, Cr Kas |
| Tutup batch | Dr HPP, Cr Persediaan Bahan (total biaya batch) |
| Nota jual/ambil titipan | Dr Kas, Dr Piutang Mitra atau Cr Deposit Mitra (selisih saldo), Cr Penjualan |
| Pelunasan utang | Dr Kas, Cr Piutang Mitra |
| Pengembalian deposit | Dr Deposit Mitra, Cr Kas |
| Biaya (C) | Dr Beban Lini atau Beban Umum, Cr Kas |
| Alat (A) | Dr Peralatan, Cr Kas; lalu penyusutan bulanan Dr Beban Penyusutan, Cr Akumulasi Penyusutan |
| Kas kurang saat uang keluar | Dr Kas, Cr Setoran Modal Pemilik (sebesar kekurangan), lalu jurnal pengeluaran |

Aturan yang gampang terlewat:

- **Akun tetap** (daftar di `akun.js`): Kas, Piutang Mitra, Persediaan Bahan, Peralatan, Akumulasi Penyusutan, Deposit Mitra, Setoran Modal Pemilik, Prive, Penjualan, HPP, Beban Lini, Beban Penyusutan, Beban Umum. **Lini dan batch adalah label** pada baris jurnal, bukan akun.
- **Piutang dan Deposit dua akun terpisah**, karena `Saldo` bisa berganti tanda. Selisih saldo dipecah sesuai tanda.
- **HPP hanya dari bahan (B)**. Gas, kemasan, dan biaya lain masuk beban.
- **Tanggal tutup batch = tanggal penjualan pertama batch berikutnya** pada lini yang sama. Batch yang sedang berjalan belum punya HPP, dan mesin memberi peringatan.
- **Setoran modal otomatis**: kejadian diputar berurutan menurut tanggal. Dalam satu hari kas masuk diproses lebih dulu, lalu pengeluaran. Saldo kas tidak pernah negatif. Kas awal dianggap nol.
- **Tanpa saldo awal**: usaha dimulai dengan mencatat pembelian bahan dan alat dengan nilai perkiraan. Utang atau deposit mitra lama tidak dimasukkan.
- Produk tanpa `bahan` masuk lini **"Tanpa lini"** dan memicu peringatan.
- Nama lini dibandingkan tanpa membedakan huruf besar/kecil. Format batch dinormalkan (`dd-mm-yy`, `dd-mm`, atau ISO) lewat `nb()`.
- Tanggal pengeluaran yang tidak dikenali dicatat sebagai 01-01-2000 dengan peringatan.
- Pilihan **Penyusutan mulai**: bulan berikutnya (`next`, bawaan) atau bulan pembelian (`same`).
- Zona waktu: tanggal nota dihitung dalam WIB (UTC+7) lewat `wib()`.
- `hitung()` mengembalikan `{J, W, maxD, kas, bt, aktif, batas}`: jurnal, peringatan, tanggal terakhir, kas akhir, daftar batch, batch aktif per lini, batas tutup bulan.

Laporan (`laporan.js`, tab): Jurnal, Buku besar, Neraca saldo, Buku kas, Laba rugi per lini, Laba per batch, Neraca. Ada ekspor CSV dan cetak. Tampilan Jurnal bisa Rekap bulanan (`rekap.js`) atau Rinci.

## Tutup bulan (`tutup.js`)

Tujuan: mengecilkan data lama tanpa mengubah angka laporan.

1. Pengguna memilih bulan yang sudah lewat, lalu **mengunduh arsip** lengkap (JSON backup).
2. **Ringkas data** menghapus rincian nota penjualan/pelunasan dan biaya (C) sampai akhir bulan itu, lalu menyimpan jurnal ringkasnya di store `rekap`. Bahan (B) dan alat (A) tetap rinci. Nota terakhir mitra yang masih punya utang/deposit tetap rinci, supaya masih bisa dilunasi.
3. Sebelum dan sesudah, `sidik()` membandingkan angka per bulan dan kas. Hanya tombol ini yang mengubah data aplikasi, dan hanya bila data tidak berubah sejak arsip diunduh.
4. Setelah ringkas, jurnal dari `rekap` dipakai apa adanya dan setoran modal sebelum `batas` tidak dihitung ulang.

Tombol tutup bulan hanya muncul bila data dibaca langsung dari aplikasi (bukan dari file backup).

## Hal yang harus dijaga saat mengubah kode

- **Skema data dipakai dua halaman.** Mengubah nama field atau arti data di aplikasi utama (terutama `penjualan`, `kas`, `pengeluaran`, `produk`, `mitra`) bisa merusak mesin jurnal. Ubah keduanya bersamaan, jalankan uji, dan catat di log.
- Menaikkan `DB_VERSION` di `js/state.js` butuh `onupgradeneeded` baru di `js/db.js`, dan `ui.js` jurnal memeriksa store apa saja yang harus ada.
- `jurnal.html` membuka database `DaftarMitraDB2` dengan nama yang tertulis langsung di `ui.js`. Samakan bila nama berubah.
- Jurnal **selalu mode terang** (keputusan pemilik). Jangan menambah `prefers-color-scheme:dark`.
- Tombol dan layar dirancang untuk **HP** (sentuh, swipe, tekan lama). Cek juga tampilan sempit.
- Jangan menambah dependensi atau langkah build berat. Targetnya tetap satu berkas HTML yang jalan offline.
- Jalankan `node tests/uji_mesin.cjs` setelah menyentuh `src/js/`. Data contoh menghasilkan 29 jurnal dan kas akhir 84.000. Bila angka itu memang harus berubah, perbarui ujinya dan catat alasannya.
- `RancanganJurnalOtomatis.md` adalah catatan rancangan. Bagian "Keputusan yang masih terbuka" di sana belum diputuskan: kas dan bank terpisah, fitur Cocokkan kas, pajak, cara bayar pengeluaran, Kunci periode.

## Catatan perubahan

Entri terbaru di paling atas.

- 2026-12-12: Tampilan jurnal dipaksa mode terang: aturan `prefers-color-scheme:dark` dihapus dari `src/css/style.css`, ditambah `color-scheme:light` dan meta `color-scheme` di `src/template.html`. Aplikasi utama tidak disentuh (belum ada mode gelap di sana).
- 2026-12-12: Menambah `README.md` dan `CLAUDE.md` (dokumen ini) berdasarkan pembacaan kode; memperbarui status di `RancanganJurnalOtomatis.md` (jurnal sudah dibuat, bukan lagi rancangan).
- 2026-12-12: Menghapus sisa template AI Studio yang tidak dipakai: `package.json`, `vite.config.ts`, `tsconfig.json`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `.env.example`, `metadata.json`. Build dan uji tetap lulus. Digabung ke `main` (commit 559341d).
- Sebelum 2026-12-12 (dari riwayat git, tanpa rincian): aplikasi utama, jurnal otomatis, dan fitur tutup bulan (PR #2) sudah ada.
