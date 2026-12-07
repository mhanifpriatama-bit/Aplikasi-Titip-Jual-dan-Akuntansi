# Rancangan Jurnal Otomatis

Tujuan: mampu menghasilkan pencatatan akuntansi **double entry** dari data aplikasi titip jual.

Status: hasil diskusi, belum diimplementasikan.

## 1. Bentuk

**Aplikasi jurnal dibuat terpisah** dari aplikasi utama. Aplikasi jurnal hanya **membaca file backup JSON** dari aplikasi utama, lalu **menghitung jurnal dan laporan saat dibuka** (tidak disimpan).

- Aplikasi utama tidak diubah. Edit dan hapus di aplikasi utama tetap boleh.
- Jurnal sepenuhnya otomatis. Tidak ada entry jurnal manual.
- Jurnal tidak disimpan: setiap kali backup baru dimuat, jurnal dihitung ulang dari awal. Jadi tidak mungkin tidak cocok dengan transaksi, dan transaksi lama otomatis ikut terjurnal.
- Berjalan offline di HP. Data tidak keluar dari perangkat.

## 2. Kondisi usaha yang menjadi dasar rancangan

- Penjualan lewat **mitra** dengan sistem titip jual, ditambah penjualan langsung (menu Jual) ke pelanggan atau umum.
- **Harga titip** = yang dibayar mitra. **Harga jual** = ke konsumen akhir.
- Titipan tidak menyentuh pembukuan. Penjualan baru terjadi saat **titipan diambil** (laku = titip − retur).
- `Saldo` mitra: negatif berarti piutang, positif berarti deposit.
- Ada beberapa **lini produksi** yang tidak saling terkait. Satu lini satu produk (varian tidak dibedakan). Laporan laba cukup **per lini**.
- Yang tercatat hanya **pembelian bahan**, dan bahan itu khusus untuk satu lini (Pengeluaran B, isian Lini dan Batch).
- **HPP baru diketahui saat batch selesai.** Batch ditutup di menu Produksi saat produk mulai memakai bahan baru. Stok batch lama selalu dihabiskan sebelum batch baru dibuka.
- Tidak ada bahan sisa. Gas, kemasan, dan biaya lain masuk **beban**, bukan HPP.
- Usaha perorangan: kalau kas kurang untuk membayar pengeluaran, pemilik menalangi dan itu dicatat sebagai **tambahan modal**.

## 3. Data sumber dari backup

File backup berformat `{ aplikasi: 'CatatTitipan', versi: 1, data: { ... } }`:

| Store | Dipakai untuk |
|---|---|
| `penjualan` | Baris penjualan per nota: `noTransaksi`, `waktu`, `produk`, `batch`, `laku`, `hargaTitip`, `subtotal`, `mitraId`, `saldoSebelum`, `saldoSesudah`, `sumber` |
| `kas` | Uang masuk atau keluar per nota: `jenis`, `jumlah`, `noTransaksi`, saldo |
| `pengeluaran` | `tgl`, `kat` (A, B, C), `f` (lini, batch, masa, ...), `jumlah` |
| `produk` | `bahan` (lini produk), `batch`, `daftarBatch` (riwayat batch) |
| `mitra` | Mitra dan pelanggan, `Saldo` terakhir |

Pemetaan penting:

- **Penjualan ke lini** lewat `produk.bahan`. Nama produk yang sudah terpakai transaksi tidak bisa diganti dan produk tidak bisa dihapus, jadi pemetaan ini aman.
- **Nota** = satu `noTransaksi`: total = jumlah `subtotal`, bayar = `kas.jumlah`, dan selisih saldo = `saldoSesudah − saldoSebelum`.
- Urutan dalam satu hari memakai `waktu` (penjualan, kas) dan `id` (pengeluaran).

## 4. Pengaturan jurnal (tidak ada di backup)

Aplikasi jurnal punya penyimpanan sendiri (IndexedDB), dengan tombol **ekspor dan impor pengaturan** supaya tidak hilang:

- **Tanggal mulai pembukuan.** Transaksi sebelum tanggal ini diabaikan.
- Saldo awal yang tidak bisa dihitung otomatis (bagian 6).
- Koreksi tanggal tutup batch (bagian 5).

## 5. Aturan HPP

Karena stok batch lama pasti habis sebelum batch baru dibuka, tidak diperlukan persediaan barang jadi maupun HPP per unit.

- Biaya batch = total Pengeluaran B dengan lini dan batch yang sama (ditambah bahan awal bila batch itu sudah berjalan saat tanggal mulai).
- Saat batch ditutup, seluruh biaya itu menjadi HPP lini.
- **Batch yang sudah ditutup** = semua batch di `daftarBatch` produk selain batch yang sedang dipakai.
- **Tanggal tutup batch** (usulan): tanggal **penjualan terakhir** batch itu, karena stok lama dihabiskan sebelum batch baru dibuka. Bisa dikoreksi manual. Batch tanpa penjualan sama sekali harus diisi manual.
- Batch yang sedang berjalan belum punya HPP.
- Batch dari penjualan dan dari Pengeluaran B dinormalkan ke satu format (`dd-mm-yy`) seperti `formatBatch` di aplikasi utama, karena batch bisa tersimpan sebagai `dd-mm-yy`, `dd-mm`, atau tanggal ISO.

Konsekuensi: HPP muncul sekaligus saat batch ditutup, sedangkan penjualannya tercatat sepanjang batch berjalan. Laporan bulanan satu lini bisa naik turun. Laba **per batch** dan laba **tahunan** tetap tepat, jadi tersedia laporan laba per batch.

## 6. Saldo awal

Pada tanggal mulai pembukuan, setiap saldo awal dijurnal dengan lawan **Modal Awal**.

| Item saldo awal | Jurnal |
|---|---|
| Kas | Dr Kas, Cr Modal Awal |
| Piutang mitra | Dr Piutang Mitra, Cr Modal Awal |
| Persediaan bahan | Dr Persediaan Bahan, Cr Modal Awal |
| Peralatan (nilai buku) | Dr Peralatan, Cr Modal Awal |
| Deposit mitra | Dr Modal Awal, Cr Deposit Mitra |

Modal Awal = aset − kewajiban awal, terbentuk sendiri, dan boleh negatif.

Sumber angkanya:

- **Piutang dan deposit mitra: otomatis.** Saldo awal tiap mitra = `saldoSebelum` pada nota pertama setelah tanggal mulai. Bila belum ada nota, dipakai `Saldo` saat ini.
- **Kas awal: diisi manual**, boleh kosong (kekurangan kas ditalangi otomatis, bagian 7).
- **Bahan dan alat awal: diisi manual**, dengan lini dan batch untuk bahan, serta nilai buku dan sisa masa pakai untuk alat. Bisa juga diusulkan otomatis dari Pengeluaran B dan A sebelum tanggal mulai, lalu dikoreksi.

Saran waktu mulai: **awal batch baru** di tiap lini dan awal bulan. Kalau mulai di tengah batch, penjualan sebelum tanggal mulai tidak tercatat, sehingga laba batch itu terlihat lebih kecil.

## 7. Tambahan modal otomatis

Semua kejadian diputar ulang **berurutan menurut tanggal**. Setiap **uang keluar** (Pengeluaran A, B, C, dan pengembalian deposit mitra) diperiksa terhadap saldo kas saat itu. Bila kas tidak cukup, dibuat dua jurnal:

1. Dr Kas, Cr **Tambahan Modal**, sebesar **kekurangannya saja**.
2. Jurnal pengeluarannya sendiri (Cr Kas).

Akibatnya saldo kas tidak pernah negatif.

- **Urutan dalam satu hari**: kas masuk diproses lebih dulu, lalu pengeluaran, supaya tambahan modal tidak muncul padahal uang penjualan hari itu sudah ada.
- Karena dihitung ulang setiap kali, mengedit atau menghapus transaksi di aplikasi utama otomatis menggeser tambahan modal dengan benar.
- Di laporan, tambahan modal tampil sebagai baris tersendiri dan bisa ditelusuri ke pengeluaran pemicunya.
- **Prive** (pengambilan pribadi) belum dibahas dan tidak dibuat otomatis.

## 8. Pemetaan kejadian ke jurnal

| Kejadian di backup | Jurnal |
|---|---|
| Titip ke mitra | Tidak ada jurnal |
| Beli bahan (Pengeluaran B) | Dr Persediaan Bahan, Cr Kas |
| Tutup batch | Dr HPP lini, Cr Persediaan Bahan (total biaya batch) |
| Ambil titipan atau Jual | Dr Kas (jumlah dibayar), Dr Piutang Mitra atau Cr Deposit Mitra (selisih), Cr Penjualan lini |
| Pelunasan utang mitra | Dr Kas, Cr Piutang Mitra |
| Pengembalian deposit | Dr Deposit Mitra, Cr Kas |
| Biaya (Pengeluaran C) | Dr Beban lini atau Beban umum, Cr Kas |
| Alat (Pengeluaran A) | Dr Peralatan, Cr Kas |
| Penyusutan alat (bulanan, dari masa pakai) | Dr Beban Penyusutan lini atau umum, Cr Akumulasi Penyusutan |
| Uang keluar saat kas kurang | Dr Kas, Cr Tambahan Modal (lalu jurnal pengeluaran) |
| Saldo awal | Lihat bagian 6 |

Catatan:

- `Saldo` bisa berganti tanda, jadi Piutang dan Deposit adalah **dua akun terpisah** dan jurnal memecah selisihnya sesuai tanda.
- Pengeluaran dianggap dibayar tunai (belum ada isian cara bayar).
- Biaya berlabel lini masuk beban lini, berlabel Umum masuk beban umum. Berlaku juga untuk penyusutan alat.

## 9. Daftar akun (tetap)

| Kelompok | Akun |
|---|---|
| Aset | Kas, Piutang Mitra, Persediaan Bahan, Peralatan, Akumulasi Penyusutan |
| Kewajiban | Deposit Mitra |
| Modal | Modal Awal, Tambahan Modal, Prive (disiapkan, belum dipakai) |
| Pendapatan | Penjualan |
| Beban | HPP, Beban Lini, Beban Penyusutan, Beban Umum |

**Lini dan batch adalah label (dimensi)** pada baris jurnal, bukan akun terpisah.

## 10. Laporan

- Jurnal (tampilan baca), buku besar, neraca saldo.
- **Laba rugi per lini**: penjualan lini − HPP lini − beban lini − penyusutan lini. Laba bersih usaha = jumlah laba lini − beban umum.
- **Laba per batch**.
- Neraca.
- Ekspor CSV dan cetak.

## 11. Hal yang perlu diperhatikan

- Hasilnya hanya sebaik **backup terakhir**. Aplikasi jurnal tidak melihat data yang belum di-backup.
- Laporan periode lama **bisa berubah** bila transaksi lama diedit di aplikasi utama. Bila nanti butuh angka yang tidak boleh berubah, tambahkan **Kunci periode**: menyimpan hasil jurnal dan memberi peringatan bila backup baru berbeda.
- Produk yang kolom **Bahan**-nya kosong tidak punya lini, dan penjualannya masuk "Tanpa lini". Pastikan semua produk punya bahan.

## 12. Perubahan aplikasi utama

Tidak ada yang wajib. Dua perubahan kecil bersifat opsional:

- Mencatat **tanggal ganti batch** di `daftarBatch`, sehingga tanggal tutup batch tidak perlu disimpulkan.
- Menjadikan **Bahan wajib diisi** di form produk.

Halaman Jurnal yang kosong di aplikasi utama bisa dihapus.

## 13. Urutan pengerjaan

1. Kerangka aplikasi jurnal: baca file backup, normalisasi data, pengaturan (tanggal mulai, saldo awal).
2. Mesin jurnal: penjualan, kas, pengeluaran, dan tambahan modal.
3. Tutup batch dan penyusutan.
4. Laporan dan ekspor.

## 14. Keputusan yang sudah diambil

- Aplikasi jurnal **terpisah**, memakai backup database, dihitung **saat dibuka**.
- Jurnal sepenuhnya otomatis, tanpa entry manual, dengan daftar akun tetap.
- HPP per batch hanya dari bahan. Gas, kemasan, dan biaya lain menjadi beban.
- Saldo awal dengan Modal Awal sebagai penyeimbang otomatis.
- Tambahan modal otomatis saat kas kurang, dengan kas masuk diproses lebih dulu dalam satu hari.
- Prive dilewati dulu.

## 15. Keputusan yang masih terbuka

- **Lokasi aplikasi jurnal**: repo yang sama (misalnya `jurnal.html`, dibangun oleh `build.py`) atau repo baru.
- **Tanggal tutup batch**: disimpulkan dari penjualan terakhir (usulan), atau mencatat tanggal ganti batch di aplikasi utama.
- **Bahan dan alat awal**: diisi manual, atau diusulkan otomatis dari data lama.
- **Kas dan bank**: satu akun kas, atau dipisah dengan bank dan e-wallet.
- **Pajak**: apakah perlu PPN atau PPh final.
- **Cara bayar pengeluaran**: apakah perlu pilihan tunai, bank, atau utang.
- **Penyusutan**: mulai dihitung dari tanggal pembelian atau bulan berikutnya.
- **Tanggal mulai pembukuan**: ditentukan saat akan dipakai.
