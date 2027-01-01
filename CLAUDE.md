# CLAUDE.md

Panduan untuk Claude. Baca berkas ini dulu, supaya tidak perlu membaca seluruh kode untuk memahami aplikasi. Penjelasan untuk manusia ada di `README.md`.

## ATURAN WAJIB: catat setiap sesi dan perubahan

1. **Awal sesi:** baca bagian "Catatan perubahan" di bawah untuk tahu kondisi terakhir.
2. **Setiap ada perubahan** (kode, struktur, aturan bisnis, keputusan, bug yang ditemukan), tambahkan satu entri di "Catatan perubahan", paling atas, dengan format:
   `- YYYY-MM-DD: apa yang berubah dan alasannya (berkas utama yang tersentuh).`
3. **Akhir sesi:** pastikan entri sesi itu sudah ada, termasuk hal yang belum selesai atau perlu dicek.
4. Bila perubahan mengubah arsitektur, model data, atau aturan bisnis, **perbarui juga bagian terkait di berkas ini dan di `README.md`** dalam commit yang sama. Dokumen yang usang lebih buruk daripada tidak ada.
5. Jangan tulis rahasia (kunci API, token) di dokumen mana pun.

## Catatan perubahan

- 2027-01-01: Menu Item: istilah Rusak menjadi Sisih/Disisih (rusak, dimakan sendiri, atau diberikan; data tetap `jenis: 'rusak'`); tombol Riwayat jadi ikon (ketuk lagi = kembali); kolom Stok setelah Produk = produksi − terjual (termasuk `rekap`) − titipan aktif − disisih, sejak awal. Stok bisa negatif bila ada penjualan yang produksinya belum dicatat; isi stok awal sebagai baris Produksi. Produk yang punya catatan produksi tidak bisa diganti nama. `js/produksi.js`, `css/style.css`, `README.md`.
- 2027-01-01: Tab Laba rugi di Jurnal: grafik garis penjualan (hijau) dan laba bersih (biru) per hari, dari tanggal 1 sampai hari ini, bisa pindah bulan; ketuk/geser untuk melihat angka. Laba bersih harian = Penjualan − HPP − semua Beban, jadi penyusutan (akhir bulan) dan koreksi tutup batch tampak sebagai lonjakan. Bulan yang sudah diringkas tidak punya rincian harian lengkap. `js/jurnal/laporan.js`, `js/jurnal/ui.js`, `index.html`, `README.md`.
- 2027-01-01: Riwayat produksi bisa diedit (ketuk baris) dan bisa mencatat barang rusak di tabel yang sama. Setelah produk dan QTY diisi, pengguna memilih Produksi atau Rusak; tidak ada lagi simpan otomatis. Field baru `jenis`; QTY harus lebih dari nol. Tidak mengubah jurnal, stok, atau versi database. Belum ada: hapus baris, dan pilihan batch (rusak dari batch lama masih tercatat di batch produk saat ini). `js/produksi.js`, `js/db.js`, `css/style.css`, `README.md`.
- 2026-12-31: Menambahkan riwayat produksi di header menu Item. Baris produksi mencatat waktu sistem, produk, lini, batch dan QTY ke `produksiLog`; lini/batch disalin dari data produk saat input. Tabel riwayat menampilkan waktu, ikon/inisial produk, QTY produksi dan jumlah terjual yang dihitung dari penjualan dengan produk, lini, batch, dan tanggal yang sama. Pencatatan tidak mengubah stok atau jurnal. Database naik ke versi 8; backup/pulihkan dan arsip tutup bulan menyertakan store baru. `js/produksi.js`, `js/db.js`, `js/state.js`, `js/backup.js`, `js/jurnal/ui.js`, `js/jurnal/tutupdb.js`, `css/style.css`, `README.md`.
- 2026-12-31: Dihentikan penambahan data `titipLog` karena pertumbuhannya tidak diinginkan. Store versi 7 dan dukungan backup dipertahankan agar perangkat yang sudah memakai DB v7 tetap kompatibel serta data lama tetap terbawa di backup; pencatatan titip, koreksi, dan retur kembali hanya memperbarui data mitra/transaksi seperti sebelumnya. `js/state.js`, `js/db.js`, `js/backup.js`, `js/titipan.js`.

## Gambaran singkat

Aplikasi pencatatan usaha **titip jual** (consignment) milik "Wirahasta Hasil Bumi", berjalan **offline di HP** dan hanya di sisi browser. Tidak ada server dan tidak ada database eksternal. **Satu aplikasi, satu berkas hasil build** (`dist/index.html`), dengan enam halaman yang dipilih lewat menu bawah:

| Menu | Halaman | Sumber | Fungsi |
|---|---|---|---|
| Titip | `halPenjualan` (+ `halRiwayat`) | `js/titipan.js`, `js/riwayat.js` | Mitra, titipan, ambil titipan, riwayat nota |
| Jual | `halJual` | `js/jual.js` | Nota penjualan langsung |
| Item | `halProduksi` | `js/produksi.js` | Produk, bahan (lini), batch, harga |
| Beli | `halPengeluaran` | `js/pengeluaran.js` | Pengeluaran A/B/C/P |
| Backup | `halBackup` | `js/backup.js` | Backup/pulihkan JSON, Tutup bulan |
| Jurnal | `halJurnal` | `js/jurnal/` | Jurnal double entry dan laporan, dihitung dari data aplikasi |

JavaScript biasa (vanilla), tanpa framework, tanpa npm. Bahasa antarmuka dan nama variabel adalah **Bahasa Indonesia**. Pertahankan.

Aplikasi diterbitkan ke **GitHub Pages**. Sebelum 2026-12-12 jurnal adalah halaman terpisah (`jurnal.html`, dibangun dari `src/`). Sekarang sudah digabung, dan `jurnal.html` tidak ada lagi.

## Perintah

```
python3 build.py              # -> dist/index.html (seluruh aplikasi, satu file)
node tests/uji_mesin.cjs      # uji mesin jurnal (Node saja, tanpa paket)
```

Deploy: `.github/workflows/build.yml` menjalankan `build.py` lalu menerbitkan `dist/` ke GitHub Pages setiap push ke `main`. `dist/` ada di `.gitignore`.

Tidak ada `package.json`. Sisa template AI Studio (Vite, React, TypeScript) sudah dihapus pada 2026-12-12. Jangan menambahkannya kembali.

## Struktur berkas

```
index.html              kerangka aplikasi utama (semua halaman ada di sini, disembunyikan/ditampilkan)
css/style.css           gaya umum
css/pengeluaran.css     gaya halaman Pengeluaran (dimuat setelah style.css, urutan penting)
js/state.js             App.config (nama DB) dan App.state (data di memori)
js/utils.js             App.utils: notifikasi, konfirmasi, format, swipe
js/kombo.js             App.utils.kombo(el): kotak ketik dengan daftar saran, pengganti <select> dan <datalist>
js/db.js                App.db: IndexedDB (buka, simpan transaksi, ambil semua)
js/titipan.js           halaman Titip: daftar mitra, titip, ambil titipan, urut seret
js/riwayat.js           riwayat nota, pelunasan utang/deposit, kirim WhatsApp
js/produksi.js          halaman Produk: produk, bahan (lini), batch, harga
js/jual.js              halaman Jual: kasir/nota penjualan langsung
js/pengeluaran.js       halaman Pengeluaran: kategori A/B/C
js/backup.js            backup/pulihkan JSON, tombol Tutup bulan
js/app.js               navigasi antar halaman dan inisialisasi
js/jurnal/util.js      format Rupiah (`R`, dengan Rp) dan angka ringkas (`N`, tanpa Rp), tanggal, normalisasi batch
js/jurnal/akun.js      daftar akun tetap
js/jurnal/mesin.js     hitung(): data -> jurnal, tanpa DOM (INTI)
js/jurnal/rekap.js     ringkasan jurnal per bulan (tampilan)
js/jurnal/laporan.js   tab laporan (objek V), dibuat sebagai kartu HTML
js/jurnal/tutup.js     tutup bulan: meringkas data lama (ringkas(), sidik(); tanpa DOM/DB)
js/jurnal/ui.js        halaman Jurnal: pasang ke Shadow DOM, bacaDB(), event; ekspor window.Jurnal.buka
js/jurnal/tutupdb.js   Tutup bulan: arsipTutup(), rencanaTutup(), tulisDB(); ekspor window.Jurnal.tutupBulan
tests/uji_mesin.cjs    uji mesin; tests/database-contoh.json = data contoh
build.py               menggabungkan index.html, css/, js/ menjadi satu file
RancanganJurnalOtomatis.md   alasan dan keputusan rancangan jurnal (baca untuk "kenapa")
```

Di `index.html`, halaman Jurnal terdiri dari `<div id="halJurnal">` (kosong, jadi tuan rumah Shadow DOM) dan `<template id="tplJurnal">` (berisi `<style>` dan markup jurnal).

Urutan muat skrip (di `index.html`): state, utils, kombo, db, titipan, riwayat, produksi, jual, pengeluaran, backup, lalu modul jurnal (util, akun, mesin, rekap, laporan, tutup, ui, tutupdb), terakhir app. Modul aplikasi menempel ke objek global `App` (`App.state`, `App.utils`, `App.db`, `App.titipan`, `App.riwayat`, `App.produksi`, `App.jual`, `App.pengeluaran`).

**Modul jurnal berbeda gaya.** Isinya deklarasi tingkat atas (bukan IIFE) dan memakai nama global pendek seperti `R`, `N`, `esc`, `fd`, `wib`, `nb`, `H`, `V`, `$`, `render`. Urutan muatnya penting (`ui.js` terakhir di antara modul jurnal), dan `tests/uji_mesin.cjs` menggabungkan berkasnya dengan cara yang sama. Karena itu jangan membungkusnya IIFE per berkas, jangan memakai nama global itu di modul aplikasi, dan jangan memformat ulang gaya padatnya tanpa diminta. Yang sengaja diekspor ke luar: `window.Jurnal.buka()` (halaman Jurnal) dan `window.Jurnal.tutupBulan` (dipakai `js/backup.js`).

### Halaman Jurnal di dalam aplikasi

- Dibuka dari tombol Jurnal di menu bawah: `js/app.js` memanggil `Jurnal.buka()`. Pertama kali, `ui.js` memasang `<template id="tplJurnal">` ke **Shadow DOM** milik `#halJurnal`. Setiap kali dibuka, data dibaca ulang (tidak ada tombol muat ulang dan tidak ada pemilih file backup).
- **Shadow DOM dipakai karena CSS aplikasi utama bersifat global** (mis. `body *:not(.nama-teks){font-size:5vw !important}`, gaya `table`, `th`, `td`, `td:first-child`), yang akan merusak tabel jurnal. Sebaliknya, CSS jurnal tidak bocor keluar. Jangan memindahkan markup jurnal ke luar shadow tanpa menangani itu.
- CSS jurnal ada di `<style>` di dalam template di `index.html`, bukan di `css/`. Berkas `css/*.css` tidak berlaku di dalam shadow. Hanya aturan cetak `.footer-nav` yang ada di `css/style.css`.
- Semua pencarian elemen jurnal lewat `$()` (membaca dari `akar`, yaitu shadow root). Jangan memakai `document.querySelector` untuk elemen jurnal.
- Data dibaca dan ditulis lewat koneksi yang sudah dibuka aplikasi (`App.state.db`), jadi jurnal tidak membuka database sendiri dan tidak lagi bergantung pada `http(s)`. Bila penyimpanan gagal dibuka (mode memori), jurnal menampilkan pesan galat.

## Istilah usaha

- **Mitra**: pihak yang dititipi barang untuk dijual. **Pelanggan**: pembeli langsung yang tersimpan di tabel yang sama (`jenis: 'pelanggan'`).
- **Titip**: barang diberikan ke mitra. Belum ada pembukuan. Penjualan baru terjadi saat **titipan diambil**: laku = titip − retur.
- **Harga titip**: harga yang dibayar mitra. **Harga jual**: harga ke konsumen akhir. **Harga kulak**: harga beli (opsional).
- **Saldo mitra**: **negatif = utang mitra (piutang usaha), positif = deposit**.
- **Lini**: kelompok produksi yang tidak saling terkait. Satu lini satu produk. Di data, lini disimpan sebagai nama **bahan** (`produk.bahan`).
- **Batch**: satu putaran produksi, berformat tanggal `dd-mm-yy`. Batch lama harus habis sebelum batch baru dibuka.
- **Nota**: satu `noTransaksi` (= `Date.now()`), bisa berisi banyak baris penjualan dan satu baris kas.

## Model data (IndexedDB `DaftarMitraDB2`, versi 8)

Semua store dibuat di `js/db.js`. Kunci `id` otomatis kecuali disebut lain.

- **`mitra`**: `NoUrut`, `NamaMitra`, `NomorWA`, `Alamat`, `StatusTitip` (bool), `Titipan` `[{nama, batch, qty, hargaTitip?}]`, `Saldo`, `defaultList` `[{nama, qty}]` (default titipan, bisa banyak produk), `defaultTitipan`+`defaultQtyTitipan` (item pertama `defaultList`, untuk data lama), `jenis` (`'pelanggan'` bila pelanggan; mitra tidak punya `jenis`).
- **`produk`** (kunci `nama`): `kode`, `nama`, `bahan` (= lini), `batch` (batch berjalan), `singkatan?` (teks ikon, opsional), `hargaKulak` (**sekarang berarti HPP estimasi per satuan jual**; di layar berlabel "HPP est."; nama field tidak diubah), `hargaTitip`, `hargaJual`, `satuan`, `daftarBatch` `[{batch, hargaKulak, hargaTitip, hargaJual, satuan}]` (riwayat batch beserta harganya).
- **`penjualan`**: satu baris per produk per nota. `noTransaksi`, `waktu` (ISO), `mitraId`, `namaMitra`, `saldoSebelum`, `saldoSesudah`, `produk`, `batch`, `laku`, `hargaTitip` (di sini artinya harga satuan yang dipakai, termasuk untuk Jual), `subtotal`, `hppSatuan?` (HPP estimasi per satuan **pada saat dijual**, disalin dari `hargaKulak` batch itu; baris lama tidak punya), `sumber` (`'jual'` bila dari halaman Jual; kosong bila dari ambil titipan).
- **`kas`**: uang masuk/keluar per nota. Field nota yang sama ditambah `jenis` (`'masuk'`/`'keluar'`) dan `jumlah`.
- **`pengeluaran`**: `tgl` (`dd-mm-yy`), `jam?` (`HH:MM` WIB, hanya pengeluaran baru sejak 2026-12-27), `kat` (`A` alat, `B` bahan, `C` biaya, `P` prive), `ket` (mis. `"B Singkong 26-11-26"`), `jumlah`, dan `f` (rincian per kategori):
  - A: `alat`, `lini`, `masa` (bulan masa pakai)
  - B: `produk` (nama lini/bahan), `batch`, `qty?`, `satuan?`
  - C: `biaya`, `qty`, `satuan`, `lini?` (`Umum` atau kosong = beban umum)
  - P: `untuk` (keperluan)
- **`order`**: pesanan di menu Jual yang belum jadi nota: `{id, waktu (ISO), namaMitra ('Umum' bila kosong), mitraId?, reseller, items:[{produk, qty}]}`. Harga tidak disimpan (dihitung ulang saat order dibuka). **Tidak dibaca mesin jurnal dan tidak memakai nomor nota.** Dihapus otomatis (satu transaksi dengan nota) saat order disimpan sebagai nota, atau lewat "Hapus order ini".
- **`titipLog`**: store sisa dari fitur pencatatan historis yang sudah dihentikan. Aplikasi tidak menambah atau memakai catatan baru; store dipertahankan supaya database v7 dan data lama tetap kompatibel. Backup tetap menyertakan store ini.
- **`produksiLog`**: catatan produksi dan barang rusak `{id, waktu, produk, lini, batch, qty, jenis?}`. `jenis` `'rusak'` = disisih (di layar "Sisih": rusak, dimakan sendiri, diberikan); `'produksi'` atau kosong (data lama) = produksi. `qty` selalu positif. Baris bisa diedit; `waktu` tidak berubah, `lini`/`batch` diperbarui hanya bila produknya diganti. `waktu` dibuat otomatis saat baris input ditambahkan; `lini` dan `batch` adalah snapshot dari produk saat dipilih. Tabel menampilkan waktu, inisial produk, QTY produksi, serta total `laku` dari riwayat `penjualan` dengan produk, lini, batch, dan tanggal lokal yang sama. Catatan ini hanya riwayat, tidak mengubah stok atau jurnal.
- **`rekap`** (kunci `id`): hasil **tutup bulan**: `{id, sampai, jurnal[], pertama[]}`. Lihat bagian tutup bulan.

Backup JSON: `{ aplikasi: 'CatatTitipan', versi: 1, data: { mitra, produk, penjualan, kas, pengeluaran, rekap, order, titipLog, produksiLog } }`. Pulihkan **mengganti seluruh data** setelah konfirmasi. `pengeluaran`, `rekap`, `order`, `titipLog`, dan `produksiLog` boleh tidak ada di backup lama; bila `order`, `titipLog`, atau `produksiLog` tidak ada di file (mis. arsip tutup bulan), data yang sedang ada **dibiarkan**.

Bila `IndexedDB` gagal dibuka, aplikasi utama jatuh ke penyimpanan memori (`useMemoryFallback`), dan data hilang saat halaman ditutup.

## Aplikasi utama: perilaku penting

- **Titip** (`titipan.js`): daftar mitra (urutan bisa diseret lewat tekan lama; `NoUrut`). Kolom kedua daftar mitra menampilkan titipan berjalan; bila tidak ada, **default produk dan jumlahnya berwarna abu-abu** (`defaultTitipan`, `defaultQtyTitipan`). Menandai titipan berisi produk, batch, qty. Menggeser baris membuka form **ambil titipan**: isi retur, tagihan terisi otomatis dan bisa diubah. Saat disimpan: `Saldo baru = Saldo + dibayar − total tagihan`, `StatusTitip=false`, `Titipan=[]`, lalu satu transaksi menulis mitra + `penjualan` (hanya baris `laku>0`) + `kas`. Bila mitra punya deposit dan hanya mengembalikan saldo, kas bertanda `keluar`.
- **Jual** (`jual.js`): nota kasir. Harga `hargaJual`, atau `hargaTitip` bila dicentang Reseller. Pembeli kosong/`Umum` harus bayar lunas. Pembeli baru otomatis menjadi `pelanggan`. Bisa membayar utang lama sekaligus, dan kelebihan bayar dapat disimpan sebagai deposit. Nomor nota tampilan: `ddmmyy-NNN`. Setelah simpan, ada tautan kirim nota ke WhatsApp (nomor `0...` diubah menjadi `62...`). Nama usaha di kepala nota dapat diketuk untuk diubah dan disimpan di `localStorage` (`App.namaUsaha`); dipakai juga pada nota riwayat dan pesan WhatsApp.
- **Order** (`jual.js`): tombol **Order** di tengah antara Batal dan Simpan. Menyimpan isi nota (pembeli, reseller, produk dan qty) ke store `order` tanpa menyentuh penjualan/kas/jurnal, lalu form dikosongkan. Di Riwayat tab Jual, order tampil paling atas dengan status **Order** (oranye); diketuk, nota baru terisi sesuai order (`App.jual.bukaOrder`, `el.muatOrder`) dan muncul tombol "Hapus order ini". Order lalu bisa diubah dan disimpan ulang (Order lagi = memperbarui order yang sama), atau disimpan sebagai nota (order hilang dalam transaksi yang sama: `simpanTransaksi(..., hapusOrderId)`). Batal tidak menghapus order. Order untuk pembeli baru tidak membuat pelanggan; itu baru terjadi saat nota disimpan.
- **Riwayat** (`riwayat.js`): daftar nota (terpisah untuk Titip dan Jual), status lunas/utang/deposit, pelunasan utang atau pengembalian deposit yang dicatat sebagai riwayat baru.
- **Produk** (`produksi.js`): tabel enam kolom: ikon produk, **Stok** (produksi − terjual − titipan aktif − disisih), **DT** (default titipan semua mitra), **TA** (titipan aktif di mitra), **ORD** (order terbuka dari menu Jual), **BT** (bulatan hijau/merah; merah = ada batch baru, diketuk untuk menutup batch lama dan memulai batch baru). Isian **Lini** (field `bahan`) di form produk tetap ada. Nama produk yang sudah dipakai transaksi tidak boleh diganti, dan produk tidak bisa dihapus. Kolom **Bahan** (di form) dipilih dari data Pengeluaran kategori B. Isian **HPP est.** (field `hargaKulak`) = perkiraan biaya per satuan jual; jika dikosongkan, penjualan produk itu belum dibebani HPP sebelum batch ditutup. Bila ada batch di Pengeluaran yang lebih baru daripada batch produk, muncul tanda `!` dan ditawarkan memulai batch baru. Harga tiap batch disimpan di `daftarBatch`.
- **Pengeluaran** (`pengeluaran.js`): kategori A/B/C/P (Prive); jenis harus dipilih dulu, Nominal terkunci sebelum itu, format tanggal dinormalkan ke `dd-mm-yy`. Daftar lini diambil dari bahan kategori B yang pernah dicatat.
- **Backup** (`backup.js`): unduh/pulihkan JSON. Setelah pulihkan, halaman dimuat ulang. Di bawahnya ada bagian **Tutup bulan** (lihat bagian Tutup bulan) dan **Kosongkan data**, yang menghapus seluruh object store beserta nama usaha tersimpan setelah konfirmasi.

## Mesin jurnal (`js/jurnal/mesin.js`, fungsi `hitung(db, dep)`)

Jurnal **tidak disimpan**. Setiap dibuka, jurnal dihitung ulang dari data transaksi. Karena itu jurnal selalu cocok dengan transaksi. Mengedit atau menghapus transaksi di aplikasi utama otomatis mengubah jurnal.

Pemetaan kejadian ke jurnal:

| Kejadian | Jurnal |
|---|---|
| Titip ke mitra | tidak ada |
| Beli bahan (pengeluaran B) | Dr Persediaan Bahan, Cr Kas |
| Tutup batch | HPP final = total biaya bahan batch. Bila penjualannya sudah dibebani HPP estimasi, yang dijurnal hanya **selisihnya** (koreksi): Dr HPP, Cr Persediaan bila kurang; sebaliknya bila lebih |
| Nota jual/ambil titipan | Dr Kas, Dr Piutang Mitra atau Cr Deposit Mitra (selisih saldo), Cr Penjualan; plus **HPP estimasi** per baris bila ada angkanya: Dr HPP, Cr Persediaan Bahan (laku x HPP estimasi per satuan) |
| Pelunasan utang | Dr Kas, Cr Piutang Mitra |
| Pengembalian deposit | Dr Deposit Mitra, Cr Kas |
| Biaya (C) | Dr Beban Lini atau Beban Umum, Cr Kas |
| Prive (P) | Dr Prive, Cr Kas (mengurangi modal, bukan beban, tidak memengaruhi laba) |
| Alat (A) | Dr Peralatan, Cr Kas; lalu penyusutan bulanan Dr Beban Penyusutan, Cr Akumulasi Penyusutan |
| Kas kurang saat uang keluar | Dr Kas, Cr Setoran Modal Pemilik (sebesar kekurangan), lalu jurnal pengeluaran |

Aturan yang gampang terlewat:

- **Akun tetap** (daftar di `akun.js`): Kas, Piutang Mitra, Persediaan Bahan, Peralatan, Akumulasi Penyusutan, Deposit Mitra, Setoran Modal Pemilik, Prive, Penjualan, HPP, Beban Lini, Beban Penyusutan, Beban Umum. **Lini dan batch adalah label** pada baris jurnal, bukan akun.
- **Piutang dan Deposit dua akun terpisah**, karena `Saldo` bisa berganti tanda. Selisih saldo dipecah sesuai tanda.
- **HPP hanya dari bahan (B)**. Gas, kemasan, dan biaya lain masuk beban.
- **HPP estimasi (sejak 2026-12-18).** Setiap baris penjualan dibebani HPP = `laku` x HPP estimasi per satuan, supaya laba batch yang masih berjalan tidak semu. Angkanya: `hppSatuan` di baris penjualan (disalin saat dijual, sehingga mengubah Harga kulak kemudian tidak menggeser penjualan yang sudah tercatat); bila baris tidak punya (data lama), dipakai `hargaKulak` batch itu di `produk.daftarBatch` (atau `produk.batch` bila batch berjalan) pada saat jurnal dihitung. Saat batch ditutup, HPP final tetap biaya bahan sebenarnya; selisih dengan estimasi dikoreksi dalam satu jurnal "Tutup batch ..., koreksi HPP estimasi" (tanpa jurnal bila selisih nol). Total estimasi per batch dijumlah dari baris HPP berlabel lini+batch di semua jurnal, termasuk yang sudah diringkas tutup bulan. Produk/batch tanpa angka estimasi berperilaku seperti dulu (HPP baru masuk saat tutup) dan memicu peringatan. Penanda batch tutup: `bt[].tutup`; estimasi tercatat: `bt[].est`. Laporan Per batch menampilkan "HPP estimasi" dan "Laba sementara" untuk batch berjalan.
- **Tanggal tutup batch = tanggal penjualan pertama batch berikutnya** pada lini yang sama. Batch yang sedang berjalan belum punya HPP, dan mesin memberi peringatan.
- **Setoran modal otomatis**: kejadian diputar berurutan menurut tanggal. Dalam satu hari kas masuk diproses lebih dulu, lalu pengeluaran. Saldo kas tidak pernah negatif. Kas awal dianggap nol.
- **Tanpa saldo awal**: usaha dimulai dengan mencatat pembelian bahan dan alat dengan nilai perkiraan. Utang atau deposit mitra lama tidak dimasukkan.
- Produk tanpa `bahan` masuk lini **"Tanpa lini"** dan memicu peringatan.
- Nama lini dibandingkan tanpa membedakan huruf besar/kecil. Format batch dinormalkan (`dd-mm-yy`, `dd-mm`, atau ISO) lewat `nb()`.
- Tanggal pengeluaran yang tidak dikenali dicatat sebagai 01-01-2000 dengan peringatan.
- **Penyusutan mulai bulan berikutnya** (tetap, `next`; pilihan di layar sudah dihapus 2026-12-27). Mesin masih menerima `same` (dipakai uji).
- Zona waktu: tanggal nota dihitung dalam WIB (UTC+7) lewat `wib()`.
- `hitung()` mengembalikan `{J, W, maxD, kas, bt, aktif, batas}`: jurnal, peringatan, tanggal terakhir, kas akhir, daftar batch, batch aktif per lini, batas tutup bulan.

Laporan (`laporan.js`, tab): Jurnal, Buku besar, Neraca saldo, Buku kas, Laba rugi (per lini), Per batch (laba per batch), Neraca. Ada ekspor CSV dan cetak. Tampilan Jurnal bisa Rekap (bulanan, `rekap.js`) atau Rinci. Di atas tab ada tiga kartu ringkasan: saldo kas, laba sejak awal, jumlah jurnal.

**Tampilan laporan dirancang untuk HP**: tiap laporan dibuat sebagai **kartu**, bukan tabel lebar (tabel lama memotong kolom Kredit dan Laba di layar 390px). Aturannya:
- Jangan kembali ke `<table>` dengan `min-width`. Semua angka harus terlihat tanpa geser ke samping di lebar 360px.
- Angka di dalam kartu memakai `N()` (tanpa "Rp"); "Rp" hanya di kartu ringkasan dan total (`R()`).
- Judul halaman **Keuangan**; di header ada tiga tombol ikon: Rekap/Rinci (menyala bila Rekap), Ekspor CSV, Cetak. Tab laporan berupa satu baris ikon (7 tombol sama lebar, menempel di atas); judul laporan muncul di bawah tab (`#jdl`). Tidak ada lagi kartu ringkasan, bar Tampilan, dan Pengaturan. Peringatan mesin (`H.W`) tampil sebagai `<details>` "Perlu dicek (n)". Ukuran huruf dasar `clamp(15px,5vw,21px)`, ukuran lain dalam `em`.
- Helper tampilan di `laporan.js`: `kartu`, `kv`, `baris`, `ringkas1`, `kosong`. Gaya (`.k`, `.kh`, `.gl`, `.kv`, `.br`, `.kpi`, `.chip`, dst.) ada di `<style>` template di `index.html`.
- `tests/uji_mesin.cjs` mencocokkan teks "Neraca seimbang" dari `V.neraca()`. Jangan ubah kata itu tanpa memperbarui uji.

## Tutup bulan (di halaman Backup)

Tujuan: mengecilkan data lama tanpa mengubah angka jurnal. **Ini bukan tutup buku akuntansi** (tidak ada jurnal penutup, Laba Ditahan, atau penguncian periode).

Tampilan ada di halaman **Backup** (`index.html` `.tutup-bulan`, logika klik di `js/backup.js`). Bukan di halaman Jurnal (permintaan pemilik). Logika database ada di `js/jurnal/tutupdb.js`, penghitungnya di `tutup.js`.

1. Pilih bulan (bawaan: bulan lalu; bulan berjalan tidak boleh), lalu tekan **Arsipkan dan ringkas** (satu tombol, `#btnTutup`; sebelumnya dua tombol terpisah).
2. Urutannya di `js/backup.js`: `arsip()` membaca data, `rencana()` memeriksa (menolak bila tidak ada yang bisa diringkas atau `sidik()` menunjukkan angka per bulan/kas berbeda; ini terjadi **sebelum** unduhan), lalu arsip `arsip-YYYY-MM.json` diunduh, lalu muncul **konfirmasi** berisi jumlah nota dan biaya. Data baru berubah bila dijawab Ya: `tulisDB()` mengganti dalam satu transaksi dan membandingkan lagi dengan data saat arsip dibuat (batal seluruhnya bila ada yang gagal atau data berubah). Jawab Batal: arsip tetap terunduh, data tidak berubah. Konfirmasi sesudah unduhan itu pengaman satu-satunya terhadap unduhan yang gagal diam-diam (aplikasi tidak bisa tahu apakah file benar-benar tersimpan). Jangan dihapus.
3. Yang diringkas: nota penjualan/pelunasan dan biaya (C) sampai akhir bulan itu, diganti satu jurnal ringkas di store `rekap`. Bahan (B), alat (A), dan nota terakhir mitra yang masih punya utang/deposit tetap rinci (supaya bisa dilunasi dari Riwayat).
4. Setelah itu `hitung()` memakai jurnal dari `rekap` apa adanya, dan setoran modal sebelum `batas` tidak dihitung ulang. Penyusutan memakai pilihan `next` saat meringkas (tidak memengaruhi isi `rekap`, karena penyusutan bukan bagian yang diringkas).
5. Rincian yang sudah diringkas **tidak bisa dilihat lagi di aplikasi**. Satu-satunya salinannya adalah arsip yang diunduh. Aplikasi tidak lagi punya cara membuka arsip (pemilih file backup di Jurnal sudah dihapus). Memulihkannya lewat "Pulihkan dari file" mengganti seluruh data.
6. Pesan galat memakai `alert()`, konfirmasi memakai `App.utils.konfirmasi`.

## Pilihan isian: `App.utils.kombo` (`js/kombo.js`)

Semua isian berisi daftar data memakai kotak ketik dengan daftar saran di bawahnya, bukan `<select>`/`<datalist>` bawaan browser. Daftar ditaruh di `<body>` (atau shadow root untuk Jurnal) dengan `position:fixed`, supaya tidak terpotong tabel/form, dan pindah ke atas isian bila ruang di bawah sempit (papan ketik HP).

- **Pada `<select>`**: kotak ketik disisipkan di depannya dan select disembunyikan, tetap jadi sumber nilai. Kode lama yang membaca/menulis `select.value`, mengganti `innerHTML` opsinya, mengubah `disabled`/class `bad`, atau mendengar `change` tetap jalan (nilai dicerminkan lewat `MutationObserver` dan properti `value` yang dibungkus). Hanya boleh memilih dari daftar: ketikan tak cocok diganti kecocokan terdekat, atau dikembalikan ke pilihan semula. Kosong sah hanya bila select punya `<option value="">` (baris produk di Jual).
- **Pada `<input list="id">`**: daftar diambil dari datalist (atribut `list` dicopot supaya popup bawaan tidak muncul), boleh ketik bebas.
- Dipasang di: produk (Jual, form Titip), pembeli (Jual), Bahan dan Batch (Item), Lini serta Biaya serta Lini-bahan (Pengeluaran), Akun (Jurnal, Buku besar). Pilihan tetap kecil (Tampilan Rekap/Rinci, Penyusutan mulai) sengaja tetap `<select>`.
- Kotak ketik dibuat dengan class `kombo-in` (class `input-mitra` ikut disalin). **Jangan menyalin class lain dari select** (kode memakai `querySelector('.produk')` dkk dan akan menemukan kotak ketik, bukan select). Gaya panah ada di akhir `css/style.css` dan di template Jurnal.
- Memasang di isian baru: `App.utils.kombo(el, {placeholder})` setelah elemen masuk DOM. Isian yang dibuat ulang (innerHTML) perlu dipasang lagi.

## Hal yang harus dijaga saat mengubah kode

- **Skema data dipakai dua halaman.** Mengubah nama field atau arti data di aplikasi utama (terutama `penjualan`, `kas`, `pengeluaran`, `produk`, `mitra`) bisa merusak mesin jurnal. Ubah keduanya bersamaan, jalankan uji, dan catat di log.
- Menaikkan `DB_VERSION` di `js/state.js` butuh `onupgradeneeded` baru di `js/db.js`, dan `js/jurnal/ui.js` memeriksa store apa saja yang harus ada.
- Jurnal memakai `App.state.db`, jadi nama database tidak ditulis di `js/jurnal/ui.js`. Tetapi daftar store yang dibaca (`mitra, produk, penjualan, kas, pengeluaran, rekap`) tertulis di `bacaDB`. Samakan bila store berubah.
- Jurnal **selalu mode terang** (keputusan pemilik): `:host{color-scheme:light}` di `<style>` template jurnal. Jangan menambah `prefers-color-scheme:dark`.
- Menu bawah kini punya enam tombol; bila menambah halaman lagi, cek lebarnya di layar sempit. Tombol dan layar dirancang untuk **HP** (sentuh, swipe, tekan lama). Cek juga tampilan sempit.
- Jangan menambah dependensi atau langkah build berat. Targetnya tetap satu berkas HTML yang jalan offline.
- Jalankan `node tests/uji_mesin.cjs` setelah menyentuh `js/jurnal/`. Data contoh menghasilkan 29 jurnal dan kas akhir 84.000. Bila angka itu memang harus berubah, perbarui ujinya dan catat alasannya.
- `RancanganJurnalOtomatis.md` adalah catatan rancangan. Bagian "Keputusan yang masih terbuka" di sana belum diputuskan: kas dan bank terpisah, fitur Cocokkan kas, pajak, cara bayar pengeluaran, Kunci periode.

## Catatan perubahan

Entri terbaru di paling atas.

- 2026-12-28: **Ikon tanda tanya (bantuan) di header menu Titip** (permintaan pemilik), di kiri ikon Riwayat. Diketuk, muncul jendela penjelasan: Titip (geser kiri), Ambil titipan (geser kanan), Data mitra, Default titip, Urutan (tekan lama), Riwayat. Teks ada di `#bantuanTitip` (`index.html`), pengikat di `js/app.js`, gaya `.bantuan-box` di `css/style.css`. Bila perilaku geser berubah, perbarui teks itu. Diuji di Chromium 390px (buka dan tutup), tanpa galat. Belum dilihat di HP.
- 2026-12-28: **Tabel menu Item: kolom Titipan aktif (TA) ditambah dan kepala kolom jadi ikon** (permintaan pemilik). Kolom sekarang: Produk (tertulis "Produk"), DT, TA (jumlah `Titipan` berjalan semua mitra per produk), ORD, BT, masing-masing berkepala ikon; ketuk ikon memunculkan keterangan lewat `showNotif`. Baris form kini `colspan=5`. `js/produksi.js`, `css/style.css`. Diuji di Chromium 390px dengan backup pemilik (TA Ubi Mentah 900gr = 8), tanpa galat. Belum dilihat di HP. Catatan: teks pada bagian "Produk (produksi.js)" di atas yang menyebut empat kolom kini ada lima.
- 2026-12-27: **Baris jurnal dan Neraca saldo dua baris** (permintaan pemilik): nama akun satu baris penuh, di bawahnya angka di grid tiga kolom (kosong, Debit, Kredit), tanpa garis di antaranya. Rincian (produk, lini, batch, qty) di tab Jurnal disembunyikan dan tampil saat baris diketuk (`.gb.ada`, tanda › ), klik didelegasikan di `#out` (`js/jurnal/ui.js`). `js/jurnal/laporan.js`, `index.html`. Diuji di Chromium 390px dengan data contoh, tanpa galat; uji mesin lulus. Neraca saldo belum dilihat langsung (memakai markup yang sama). Belum dilihat di HP.
- 2026-12-27: **Tampilan menu Jurnal dirombak** (permintaan pemilik). Judul jadi "Keuangan"; Rekap/Rinci, Ekspor CSV, Cetak jadi tombol ikon di header; Penyusutan dipatok bulan berikutnya (pengaturan dihapus); kartu Saldo kas/Laba/Jurnal dihapus; tab laporan jadi baris ikon, judul laporan muncul di bawahnya; huruf diperbesar. Mesin dan laporan tidak berubah. `index.html` (template), `js/jurnal/ui.js`. Diuji di Chromium 390px (tangkapan layar tab Buku besar), tanpa galat; uji mesin lulus. Belum dilihat di HP; tab dengan data belum dilihat bila huruf besar membuat kartu terlalu sempit.
- 2026-12-27: **Jam transaksi dipakai mesin jurnal untuk urutan dalam satu hari.** Pengeluaran baru menyimpan `jam` (`HH:MM`, WIB); baris lama tanpa `jam` tidak berubah. Kas masuk dan pengeluaran bertanda jam diurutkan menurut jam (penjualan memakai jam WIB dari `waktu`); pengeluaran tanpa jam tetap sesudah semua kas masuk (perilaku lama). Sebabnya: beli bahan lalu jual di hari yang sama dihitung jual dulu, sehingga setoran modal otomatis dan kas akhir keliru (0, seharusnya 13.000). `js/jurnal/mesin.js` (kunci `m`), `js/jurnal/util.js` (`mnt`), `js/pengeluaran.js`, 3 uji baru di `tests/uji_mesin.cjs` (lulus; data contoh tetap 29 jurnal/kas 84.000). Backup pemilik dikonversi: pengeluaran 18:00, penjualan dan kas 19:00 WIB (semula 15:30), kas jadi 13.000. Belum diuji di Chromium/HP.
- 2026-12-27: **Default titipan mitra bisa lebih dari satu produk** (permintaan pemilik). Data baru: `mitra.defaultList` = `[{nama, qty}]`. Field lama `defaultTitipan` dan `defaultQtyTitipan` tetap ada dan selalu diisi item pertama (kompatibel dengan backup lama; data lama tanpa `defaultList` dibaca sebagai satu item). Helper `App.utils.defaultItems(m)` dan `setDefaultItems(m, daftar)` (`js/utils.js`); dipakai kolom titipan menu Titip (default abu-abu menampilkan semua item), kolom DT tabel Item (menjumlah semua item), ganti nama produk (ikut memperbarui daftar), form titip (terisi semua default), dan tombol Set default (kini menyimpan seluruh isi form titip sebagai default, bukan hanya baris terakhir). Form mitra: baris Default titip berupa daftar produk dan jumlah dengan tombol hapus dan + Tambah, seperti Titipan berjalan. `js/titipan.js`, `js/produksi.js`, `js/utils.js`. Diuji di Chromium 390px: tambah default Promo ×3, tersimpan; hapus default pertama, tersisa Promo ×3 dan field lama ikut; tanpa galat. Bug yang tertangkap saat uji: pemilih baris titipan ikut mengambil baris default (sudah diperbaiki). Belum dilihat di HP.
- 2026-12-27: **Form mitra berbentuk tabel isian formulir** (sama dengan form produk) dan memuat semua data mitra yang bisa diedit: No urut, Nama, Nomor WA, Alamat, Default titip (produk) dan Jumlah default, Saldo (negatif = utang, positif = deposit), dan Titipan berjalan (daftar baris produk, batch, qty, tombol hapus, dan + Tambah). `StatusTitip` kini diturunkan dari ada tidaknya baris titipan. Dibuka dengan mengetuk nama mitra (atau baris + untuk mitra baru). Perhatian: mengubah Saldo di sini hanya mengubah data mitra; jurnal dihitung dari riwayat nota (`saldoSebelum/saldoSesudah`), jadi saldo yang diedit tangan tidak membuat jurnal baru dan bisa berbeda dari riwayat. `js/titipan.js` (`bukaFormMitra`), `css/style.css`. Diuji di Chromium 390px: ubah WA dan Saldo, tambah baris titipan (4 UM9 + 2 UM9P tampil di daftar), tambah mitra baru Budi, tanpa galat. Belum dilihat di HP.
- 2026-12-26: Label isian **Bahan** di form produk (menu Item) diganti **Lini** (permintaan pemilik; isinya memang lini = nama bahan). Hanya label; field `bahan` dan class `isi-bahan` tidak berubah. `js/produksi.js`.
- 2026-12-26: **Form produk (menu Item) berbentuk tabel isian formulir**: satu baris per isian, label tebal di kolom kiri berlatar biru muda, isian di kolom kanan, bingkai dan garis pemisah. Urutan: Produk, Satuan, Ikon, Bahan, Batch, HPP est., Harga titip, Harga jual (label Titip/Jual diperjelas menjadi Harga titip/Harga jual). Dibuat dari div (`.tabel-isi`, `.baris-isi`), bukan `<table>`, karena CSS `.tabel-produk tr > :nth-child(n)` akan mengenai tabel bersarang. Class isian tidak berubah (`isi-produk`, `isi-kulak`, dst.), jadi logika simpan sama. `js/produksi.js`, `css/style.css`. Diuji di Chromium 390px: tampilan dilihat lewat tangkapan layar, ubah Harga jual dan Simpan tersimpan (19000), tanpa galat. Belum dilihat di HP.
- 2026-12-26: **Tabel menu Item dirombak** (permintaan pemilik, sekaligus menyelesaikan kerancuan arti kolom Order). Empat kolom: ikon produk, **DT** (default titipan: jumlah `defaultQtyTitipan` semua mitra per produk), **ORD** (hanya order terbuka dari menu Jual; titipan berjalan tidak dihitung), **BT** (bulatan: hijau = belum ada batch baru, merah = ada batch baru di Pengeluaran B). Mengetuk bulatan merah menampilkan konfirmasi "Tutup batch lama dan mulai batch baru?"; Ya membuka form produk dengan batch baru terisi (harga baru diisi lalu Simpan; batch lama tertutup di jurnal otomatis saat penjualan pertama batch baru). Nama produk tidak lagi di tabel (ada di form, dan tooltip ikon); tanggal batch ada di tooltip bulatan hijau. `js/produksi.js`, `css/style.css`. Diuji di Chromium dengan data backup pemilik: DT 4 dan 1, bulatan merah muncul setelah ada pengeluaran bahan batch lebih baru, ketuk, Ya, form terisi batch baru; tanpa galat. Belum dilihat di HP. Mengganti entri 2026-12-26 tentang kolom Order sebelumnya.
- 2026-12-26: Kolom Order di Item dikoreksi (perbaikan sebelumnya keliru: titipan berjalan malah tidak terhitung, kolom jadi kosong padahal 8 titipan). Aturan sekarang sama dengan kolom titipan menu Titip, per mitra: titipan berjalan bila ada, jika tidak default titipan; ditambah order terbuka. Contoh backup pemilik: Ubi Mentah 900gr = 8, Promo = kosong. `js/produksi.js`.
- 2026-12-26: Perbaikan kolom Order di Item: default titipan mitra yang sedang punya titipan berjalan tidak lagi dihitung (barangnya sudah dititip), sama dengan aturan tampilan kolom titipan di menu Titip. Sebelumnya order bertambah padahal sudah terkirim. Order di store `order` tidak berubah (sudah hilang saat jadi nota). Asumsi: kasus yang dimaksud pemilik adalah ini; bila ada kasus lain (mis. nota Jual dibuat tanpa lewat order), perlu contoh. `js/produksi.js`.
- 2026-12-26: **Ikon produk** (permintaan pemilik). `js/utils.js`: `ikonHTML(nama)` dan `ringkasIkon([{nama,qty}])`. Singkatan otomatis = huruf pertama tiap kata ("Ubi Mentah 900gr Promo" jadi UM9P); karena "Ubi Oven Mika" jadi OVM tidak bisa diturunkan dari aturan, produk punya isian opsional **Ikon** (field baru `produk.singkatan`, di form Item). Latar ikon sama per lini (warna dari hash nama bahan), warna huruf beda per produk (hash nama), tepian membulat. Tampil di: kolom titipan menu Titip ("4 UM9", default tetap abu-abu), kolom Status Riwayat Titip dan Jual ("2 OVM, 1 UM9"; sel merah muda bila Utang; status teks tampil bila nota tanpa baris produk; order juga tampil sebagai ikon), samping nama produk di nota riwayat, form ambil titipan, dan tabel Item. Tidak mengubah jurnal. `js/utils.js`, `js/titipan.js`, `js/riwayat.js`, `js/produksi.js`, `css/style.css`. Diuji di browser: ikon terbentuk tanpa galat; belum dilihat di HP. Catatan: kolom Status tidak lagi menulis kata Lunas/Deposit (hanya warna merah untuk Utang; kata muncul sebagai tooltip).
- 2026-12-18: **HPP estimasi per penjualan, koreksi saat batch ditutup** (permintaan pemilik setelah diskusi: laba batch berjalan sebelumnya semu karena HPP baru masuk saat tutup batch). `js/jurnal/mesin.js`: tiap baris penjualan bertanda `hppSatuan` (atau Harga kulak batch itu) menambah Dr HPP, Cr Persediaan Bahan di jurnal nota yang sama; tutup batch mencatat hanya selisih ke biaya sebenarnya; peringatan untuk produk tanpa estimasi. `js/jurnal/laporan.js`: Per batch menampilkan HPP estimasi dan Laba sementara untuk batch berjalan, Laba rugi diberi catatan. `js/utils.js` (`hppSatuan`), `js/jual.js` dan `js/titipan.js` menyimpan `hppSatuan` di baris penjualan, `js/produksi.js` mengganti label Kulak menjadi HPP est. Nama field `hargaKulak` tidak diubah. Uji mesin diperluas (27 uji, termasuk koreksi 120.000, tutup bulan dengan estimasi, snapshot menang atas perubahan harga, peringatan bila kosong); data contoh tetap 29 jurnal dan kas 84.000. Diuji di Chromium: jual 5 pcs tersimpan dengan `hppSatuan` 5500, Laba rugi, Per batch, dan Neraca seimbang. Catatan: penjualan lama (tanpa `hppSatuan`) dihitung dengan Harga kulak saat ini, jadi mengubah Harga kulak menggeser estimasi penjualan lama sampai batchnya ditutup; baris baru terlindungi. Belum dicoba di HP sungguhan.
- 2026-12-18: **Fitur Order.** (1) Menu Jual: tombol Order antara Batal dan Simpan; order disimpan di store baru `order` (**DB_VERSION 6**, dibuat di `onupgradeneeded`), tidak masuk jurnal dan tidak memakai nomor nota. (2) Riwayat Jual: order tampil di atas dengan status Order; diketuk membuka Nota Penjualan terisi; bisa diperbarui, disimpan jadi nota (order hilang satu transaksi), atau dihapus. (3) Titip: kolom kedua menampilkan default produk dan jumlah (abu-abu) bila tidak ada titipan berjalan. (4) Item: kolom tabel Bahan diganti Order (order + default titipan); isian Bahan di form produk tetap. (5) Backup/Pulihkan/Kosongkan menyertakan `order`; file tanpa `order` tidak menghapus order yang ada. Asumsi saya: "kolom bahan" = kolom di tabel Item, bukan isian di form. Diuji di Chromium: upgrade v5 ke v6 dari database lama, buat/muat/ubah/simpan/hapus order, penjualan dan kas tidak berubah oleh order, kas jurnal berubah hanya setelah nota disimpan; tanpa galat; uji mesin lulus. `js/state.js`, `js/db.js` (`simpanOrder`, `hapusOrder`, `simpanTransaksi`), `js/jual.js`, `js/riwayat.js`, `js/titipan.js`, `js/produksi.js`, `js/backup.js`, `js/utils.js` (`box.setNilai`), `css/style.css`. **Juga: `sw.js` diubah dari cache-dulu menjadi jaringan-dulu (cache untuk offline).** Sebelumnya aplikasi yang dipasang ke layar utama selalu memakai salinan lama dan tidak pernah menerima pembaruan; perubahan sejak 2026-12-13 belum tentu sampai ke HP pemilik. Belum dicoba di HP sungguhan.
- 2026-12-17: **Semua isian berisi daftar diubah menjadi kotak ketik dengan daftar saran** (autocomplete di bawah isian), permintaan pemilik. Berkas baru `js/kombo.js` (`App.utils.kombo`), dimuat setelah `utils.js`. Dipasang di: produk Jual dan form Titip, Pembeli, Bahan/Batch Item, Lini/Biaya/Lini-bahan Pengeluaran, Akun Buku besar Jurnal. Select lama disembunyikan dan tetap jadi sumber nilai, jadi logika simpan tidak diubah; `js/pengeluaran.js` hanya disesuaikan pada penanganan Enter (`e.target.komboAsal`). Perilaku: select hanya boleh pilih dari daftar (ketikan tak cocok dikembalikan), isian yang dulu bebas (Pembeli, Biaya, Lini-bahan) tetap bebas. Dua pilihan tetap di Jurnal sengaja tidak diubah. Diuji di Chromium 390px: ketik, panah, Enter, ketuk, ketikan ngawur dikembalikan, simpan nota Jual (7 menjadi 8 baris), simpan pengeluaran Alat, form Titip memuat produk baru, akun Buku besar berganti; tanpa galat; uji mesin lulus. Belum dicoba di HP sungguhan (terutama posisi daftar saat papan ketik muncul). `js/kombo.js`, `js/jual.js`, `js/titipan.js`, `js/produksi.js`, `js/pengeluaran.js`, `js/jurnal/ui.js`, `css/style.css`, `index.html`.
- 2026-12-17: Pemeriksaan form Titip (lanjutan bug produk baru di Jual). Form titip yang dibiarkan terbuka lalu ditinggal ke menu Item tidak ikut produk baru (pilihan tetap 4 padahal produk 5), karena halaman Titip tidak dirender ulang saat dibuka. Perbaikan: `titipan.segarkanPilihanProduk()` mengisi ulang `select.input-produk` di form terbuka (pilihan dijaga, form tidak ditutup), dipanggil dari `bukaHalaman` di `js/app.js` setiap halaman Titip dibuka. `js/titipan.js`, `js/app.js`. Pemakaian biasa (form dibuka baru) memang sudah aman. Diuji di Chromium lewat swipe: 4 menjadi 5 opsi, tanpa galat; uji mesin lulus.
- 2026-12-17: Bug: produk baru (menu Item) tidak muncul di pilihan produk menu Jual sampai halaman di-refresh. Penyebab: nota Jual yang belum disimpan dipertahankan saat pindah halaman, jadi `<select class="produk">` dan datalist pembeli hanya dibuat sekali. Perbaikan: `renderJual` (cabang nota yang dipertahankan) kini mengisi ulang opsi semua select produk (pilihan yang sudah dipilih dijaga) dan datalist pembeli dari `App.state`. `js/jual.js`. Diuji di Chromium: produk yang disimpan lewat `App.db.simpanProduk` tampak di Jual setelah pindah halaman, tanpa galat; uji mesin lulus. Belum dicek di HP. Pola yang sama bisa ada di tempat lain yang menyimpan daftar di DOM; belum diperiksa untuk form Titip.
- 2026-12-17: (1) Tombol "+" (tambah mitra) di header Titip dihapus: `index.html`, `js/app.js`. **Perhatian:** itu satu-satunya jalan menambah mitra; `titipan.tambahMitra()` masih ada dan diekspor, tinggal dipanggil dari tempat baru bila pemilik meminta. (2) Jenis pengeluaran baru **Prive** (`kat:'P'`, field `untuk`), sebaris dengan Biaya/Bahan/Alat, warna ungu: `js/pengeluaran.js`, `css/pengeluaran.css`. Mesin jurnal: `P` menjadi Dr Prive, Cr Kas (`js/jurnal/mesin.js`); akun Prive sudah ada dan sudah dipakai Neraca. Diuji di Chromium dengan data contoh: kas 84.000 menjadi 74.000 setelah prive 10.000, Neraca seimbang, tanpa galat; uji mesin lulus. Belum dilihat di HP sungguhan. Catatan: `tutup.js` hanya meringkas nota dan biaya C, jadi prive tetap rinci.
- 2026-12-15: Nama usaha pada nota Jual dapat diketuk untuk diubah dan disimpan di perangkat; nama yang sama dipakai di nota riwayat dan WhatsApp. Menu Data mendapat opsi Kosongkan data dengan konfirmasi yang menghapus semua object store dan mengembalikan nama ke bawaan. `js/state.js`, `js/jual.js`, `js/riwayat.js`, `js/backup.js`, `index.html`, `css/style.css`.
- 2026-12-13: Latar form menu Pengeluaran diubah menjadi merah muda. Aplikasi juga dilengkapi PWA dengan manifest, ikon, dan service worker agar dapat dipasang ke layar utama serta membuka cache aplikasi secara offline. `css/pengeluaran.css`, `index.html`, `js/app.js`, `manifest.webmanifest`, `sw.js`, `icon.svg`, `build.py`.
- 2026-12-13: Baris terakhir pada menu Mitra dan Produk kini menampilkan "+". Mengetuknya membuka form dan menggulir agar form berada di bawah header; latar kedua form dibuat lebih gelap. `js/titipan.js`, `js/produksi.js`, `css/style.css`.
- 2026-12-13: Form Pengeluaran diperbagus dan diberi alur "pilih jenis dulu" (Biaya/Bahan/Alat). Isian Nominal terkunci (abu-abu, "Pilih jenis dulu") sampai jenis dipilih; setelah dipilih muncul kotak info berwarna yang menjelaskan jenisnya (Biaya = beban, Bahan = persediaan lalu HPP, Alat = peralatan yang disusutkan) dan label Nominal menyesuaikan. Ditambah judul seksi "Jenis pengeluaran" dan "Nominal". Aturan data dan jurnal tidak berubah. `js/pengeluaran.js` (INFO, setKat), `css/pengeluaran.css`. Diuji di Chromium 390px: tanpa galat, uji mesin lulus. Belum dilihat di HP sungguhan. Catatan: permintaan menyebut "form penjualan"; saya artikan form Pengeluaran karena pilihan bahan/alat ada di sana.
- 2026-12-13: Tutup bulan disatukan menjadi satu tombol "Arsipkan dan ringkas" (permintaan pemilik: sudah ada tombol Backup, dua langkah dianggap berlebihan). Urutan: periksa, unduh arsip, konfirmasi, ringkas. Dua tombol lama (Unduh arsip, Ringkas data) dan status `arsip` di `js/backup.js` dihapus; `index.html`, `js/backup.js`, `tutupdb.js` tidak berubah. Diuji di Chromium (jam Januari 2027): Batal = data tetap (7/5/11/0 baris), Ya = diringkas (3/2/7/1), bulan tanpa data = pesan tanpa unduhan; jurnal tetap kas 84.000, laba -380.250.
- 2026-12-12: **Tampilan jurnal dirombak untuk HP.** Laporan diganti dari tabel lebar (kolom Kredit/Laba terpotong di 390px) menjadi kartu (`js/jurnal/laporan.js`), ditambah helper `N()` di `js/jurnal/util.js`. Ditambah kartu ringkasan (saldo kas, laba sejak awal, jumlah jurnal), tab satu baris yang bisa digeser dan tempel di atas, toolbar satu baris (Tampilan, Ekspor CSV, Cetak), "Penyusutan mulai" dipindah ke Pengaturan, peringatan jadi `<details>`. Tab "Laba rugi per lini" dan "Laba per batch" disingkat "Laba rugi" dan "Per batch". Menggantikan CSS responsif commit 28c9887. `js/jurnal/ui.js` (render), `index.html` (template). Diuji di Chromium pada 360, 390, dan 1000 px: tanpa geser samping, tanpa galat; uji mesin lulus. Belum dilihat di HP sungguhan.
- 2026-12-12: Menu Jurnal dibuat lebih ramah ponsel: kontrol disusun satu kolom, tab laporan menjadi grid dua kolom dengan target sentuh minimum 44px, tabel tetap dapat digeser horizontal dengan font/padding yang lebih ringkas. Gaya ada di `<template id="tplJurnal">` pada `index.html`; mesin jurnal dan laporan tidak berubah. Sudah diperiksa lewat Chromium dengan viewport 390x844; belum diuji di HP sungguhan.
- 2026-12-12: **Tutup bulan dihidupkan lagi, di halaman Backup** (bukan di Jurnal). Berkas baru `js/jurnal/tutupdb.js` (arsipTutup, rencanaTutup, tulisDB, ekspor `Jurnal.tutupBulan`), bagian `.tutup-bulan` di `index.html`, gaya di `css/style.css`, pengikat klik di `js/backup.js`. Memakai konfirmasi bawaan aplikasi. Diuji di Chromium dengan jam diset ke Januari 2027: arsip terunduh, 3 nota dan 4 biaya diringkas, 1 rekap tersimpan, kas jurnal tetap 84.000, tidak ada galat. Belum diuji di HP. Perhatian: rincian yang diringkas hanya ada di arsip dan belum ada fitur melihat arsip.
- 2026-12-12: Form di menu Pengeluaran diubah dari dominan merah menjadi dominan putih; teks dan isian kini gelap di atas permukaan putih, dengan merah dipertahankan sebagai aksen tombol, fokus, dan validasi. `css/pengeluaran.css`.
- 2026-12-12: Tema warna disamakan di seluruh menu: header, navigasi bawah aktif/tidak aktif, form, tabel, dan kontrol mengikuti warna kategori masing-masing (Mitra kuning tua, Jual hijau, Produk biru, Pengeluaran merah, Data abu-abu, Jurnal coklat). Pengeluaran memakai tema merah di `css/pengeluaran.css`; warna jurnal dalam Shadow DOM disesuaikan menjadi coklat di `index.html`. `css/style.css`, `css/pengeluaran.css`, `index.html`.
- 2026-12-12: Warna header menu dibedakan sesuai kategori (Mitra kuning tua, Jual hijau, Produk biru, Pengeluaran merah, Data abu-abu, Jurnal coklat); menambahkan header Data yang sebelumnya belum ada. `index.html`, `css/style.css`.
- 2026-12-12: Dihapus dari halaman Jurnal: tombol "Pilih file backup (.json)" dan seluruh bar Tutup bulan (Unduh arsip, Ringkas data, keterangannya) beserta kode pembungkusnya di `js/jurnal/ui.js` (`tulisDB`, `siapTutup`, dsb). `tutup.js` dan dukungan `rekap` di mesin sengaja dibiarkan (masih diuji, tanpa tampilan). Jurnal kini hanya membaca data aplikasi. `index.html`, `js/jurnal/ui.js`.
- 2026-12-12: Tombol "Muat ulang" di halaman Jurnal dihapus (data sudah dibaca ulang tiap halaman dibuka); `index.html`, `js/jurnal/ui.js`. Juga memperbaiki deskripsi `js/backup.js` di struktur berkas.
- 2026-12-12: **Jurnal digabung ke aplikasi utama.** `src/` dipindah ke `js/jurnal/` (CSS dan markup masuk `<template id="tplJurnal">` di `index.html`, tampil di Shadow DOM); halaman baru `halJurnal` dengan tombol keenam di menu bawah; tombol "Buka jurnal" di halaman Backup dihapus; `ui.js` memakai `App.state.db` (tanpa buka DB sendiri); `build_jurnal.py`, `src/template.html`, `README.jurnal.md` dihapus; workflow dan `tests/uji_mesin.cjs` disesuaikan. Hasil build kini satu berkas `dist/index.html` (tanpa `jurnal.html`, jadi alamat lama `jurnal.html` akan 404). Diuji di browser (Chromium) dengan data contoh: semua tab laporan terisi, saldo kas 84.000, Tutup bulan berhasil (3 nota, 4 biaya) dan angka tetap. Belum diuji di HP sungguhan.
- 2026-12-12: Tampilan jurnal dipaksa mode terang: aturan `prefers-color-scheme:dark` dihapus dari `src/css/style.css`, ditambah `color-scheme:light` dan meta `color-scheme` di `src/template.html`. Aplikasi utama tidak disentuh (belum ada mode gelap di sana).
- 2026-12-12: Menambah `README.md` dan `CLAUDE.md` (dokumen ini) berdasarkan pembacaan kode; memperbarui status di `RancanganJurnalOtomatis.md` (jurnal sudah dibuat, bukan lagi rancangan).
- 2026-12-12: Menghapus sisa template AI Studio yang tidak dipakai: `package.json`, `vite.config.ts`, `tsconfig.json`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `.env.example`, `metadata.json`. Build dan uji tetap lulus. Digabung ke `main` (commit 559341d).
- Sebelum 2026-12-12 (dari riwayat git, tanpa rincian): aplikasi utama, jurnal otomatis, dan fitur tutup bulan (PR #2) sudah ada.
