# Rancangan Jurnal Otomatis

Tujuan: mampu menghasilkan pencatatan akuntansi **double entry** dari data aplikasi titip jual.

Status: sudah diimplementasikan (`src/`, dibangun oleh `build_jurnal.py` menjadi `dist/jurnal.html`), termasuk fitur Tutup bulan yang belum ada di rancangan ini. Sejak 2026-12-12 jurnal digabung ke aplikasi utama sebagai halaman Jurnal, jadi bagian yang menyebut aplikasi jurnal "terpisah" atau `jurnal.html` sudah usang. Dokumen ini dipertahankan sebagai catatan alasan dan keputusan; gambaran terkini ada di `CLAUDE.md`.

## 1. Bentuk

**Aplikasi jurnal dibuat terpisah** dari aplikasi utama, tetapi **di repo yang sama** (misalnya `jurnal.html`, dibangun oleh `build.py` yang sama menjadi satu file). Aplikasi jurnal hanya **membaca file backup JSON** dari aplikasi utama, lalu **menghitung jurnal dan laporan saat dibuka** (tidak disimpan).

- Aplikasi utama praktis tidak diubah. Edit dan hapus di aplikasi utama tetap boleh.
- Jurnal sepenuhnya otomatis. Tidak ada entry jurnal manual.
- Jurnal tidak disimpan: setiap kali backup baru dimuat, jurnal dihitung ulang dari awal. Jadi tidak mungkin tidak cocok dengan transaksi.
- Berjalan offline di HP. Data tidak keluar dari perangkat.

## 2. Kondisi usaha yang menjadi dasar rancangan

- Usaha **sudah berjalan, tetapi aplikasi belum dipakai**. Database aplikasi mulai kosong.
- Penjualan lewat **mitra** dengan sistem titip jual, ditambah penjualan langsung (menu Jual) ke pelanggan atau umum.
- **Harga titip** = yang dibayar mitra. **Harga jual** = ke konsumen akhir.
- Titipan tidak menyentuh pembukuan. Penjualan baru terjadi saat **titipan diambil** (laku = titip − retur).
- `Saldo` mitra: negatif berarti piutang, positif berarti deposit.
- Ada beberapa **lini produksi** yang tidak saling terkait. Satu lini satu produk (varian tidak dibedakan). Laporan laba cukup **per lini**.
- Yang tercatat hanya **pembelian bahan**, dan bahan itu khusus untuk satu lini (Pengeluaran B, isian Lini dan Batch).
- **HPP baru diketahui saat batch selesai.** Batch ditutup di menu Produksi saat produk mulai memakai bahan baru. Stok batch lama selalu dihabiskan sebelum batch baru dibuka.
- Tidak ada bahan sisa antarbatch. Gas, kemasan, dan biaya lain masuk **beban**, bukan HPP.
- Usaha perorangan: kalau kas kurang untuk membayar pengeluaran, pemilik menalangi dan itu dicatat sebagai **setoran modal pemilik**.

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

Aplikasi jurnal punya penyimpanan sendiri (IndexedDB), dengan tombol **ekspor dan impor pengaturan** supaya tidak hilang. Isinya sedikit:

- **Awal periode laporan** (opsional). Laporan bisa dimulai dari tanggal tertentu, sementara jurnal tetap dihitung dari transaksi pertama.
- Koreksi tanggal tutup batch (bagian 5), hanya bila perlu.

Tidak ada input saldo awal (bagian 6).

## 5. Aturan HPP

Karena stok batch lama pasti habis sebelum batch baru dibuka, tidak diperlukan persediaan barang jadi maupun HPP per unit.

- Biaya batch = total Pengeluaran B dengan lini dan batch yang sama.
- Saat batch ditutup, seluruh biaya itu menjadi HPP lini.
- **Batch yang sudah ditutup** = semua batch di `daftarBatch` produk selain batch yang sedang dipakai.
- **Tanggal tutup batch = tanggal penjualan pertama batch berikutnya** (lini sama). Selama batch berikutnya belum terjual, HPP belum dicatat.
- Batch yang sedang berjalan belum punya HPP.
- Batch dari penjualan dan dari Pengeluaran B dinormalkan ke satu format (`dd-mm-yy`) seperti `formatBatch` di aplikasi utama, karena batch bisa tersimpan sebagai `dd-mm-yy`, `dd-mm`, atau tanggal ISO.

Konsekuensi: HPP muncul sekaligus saat batch ditutup, sedangkan penjualannya tercatat sepanjang batch berjalan. Laporan bulanan satu lini bisa naik turun. Laba **per batch** dan laba **tahunan** tetap tepat, jadi tersedia laporan laba per batch.

## 6. Memulai pembukuan (tanpa saldo awal)

Aplikasi dimulai **dengan melakukan pembelian**, bukan mengisi saldo awal. Keadaan usaha yang sudah ada dimasukkan sebagai transaksi biasa di aplikasi utama, dengan nilai perkiraan:

- **Bahan yang masih ada**: Pengeluaran B, dengan lini, batch, dan nilai perkiraan. Biayanya ikut HPP saat batch itu ditutup.
- **Alat**: Pengeluaran A, dengan nilai perkiraan dan sisa masa pakai.
- **Kas awal: nol.**
- **Utang atau deposit mitra yang lama**: tidak dimasukkan. Mitra dimulai dari saldo nol, dan utang lama ditagih di luar aplikasi.

Karena kas nol, setiap pengeluaran itu memicu **setoran modal pemilik** sebesar kekurangannya (bagian 7). Jadi modal awal terbentuk otomatis tanpa input.

Saran waktu mulai: **awal batch baru** di tiap lini dan awal bulan.

## 7. Setoran modal pemilik otomatis

Semua kejadian diputar ulang **berurutan menurut tanggal**. Setiap **uang keluar** (Pengeluaran A, B, C, dan pengembalian deposit mitra) diperiksa terhadap saldo kas saat itu. Bila kas tidak cukup, dibuat dua jurnal:

1. Dr Kas, Cr **Setoran Modal Pemilik**, sebesar **kekurangannya saja**.
2. Jurnal pengeluarannya sendiri (Cr Kas).

Akibatnya saldo kas tidak pernah negatif.

- **Urutan dalam satu hari**: kas masuk diproses lebih dulu, lalu pengeluaran, supaya setoran modal tidak muncul padahal uang penjualan hari itu sudah ada.
- Karena dihitung ulang setiap kali, mengedit atau menghapus transaksi di aplikasi utama otomatis menggeser setoran modal dengan benar.
- Di laporan, setoran modal tampil sebagai baris tersendiri dan bisa ditelusuri ke pengeluaran pemicunya.

## 8. Kas

Tidak ada fitur catatan kas baru di aplikasi utama. Kas dihitung dari data yang sudah ada:

- **Masuk**: nota ambil titipan, penjualan, dan pelunasan utang mitra (`kas` jenis masuk).
- **Keluar**: Pengeluaran A, B, C dan pengembalian deposit mitra.

Aplikasi jurnal menampilkan **saldo kas dan buku kas** (daftar uang masuk dan keluar dengan saldo berjalan) sebagai laporan.

Kas di buku bisa berbeda dari uang sebenarnya karena kas awal dianggap nol dan ada uang yang bergerak di luar aplikasi (misalnya pengambilan pribadi). Perbaikannya adalah fitur opsional **Cocokkan kas** (bagian 14).

## 9. Pemetaan kejadian ke jurnal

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
| Uang keluar saat kas kurang | Dr Kas, Cr Setoran Modal Pemilik (lalu jurnal pengeluaran) |

Catatan:

- `Saldo` bisa berganti tanda, jadi Piutang dan Deposit adalah **dua akun terpisah** dan jurnal memecah selisihnya sesuai tanda.
- Pengeluaran dianggap dibayar tunai (belum ada isian cara bayar).
- Biaya berlabel lini masuk beban lini, berlabel Umum masuk beban umum. Berlaku juga untuk penyusutan alat.

## 10. Daftar akun (tetap)

| Kelompok | Akun |
|---|---|
| Aset | Kas, Piutang Mitra, Persediaan Bahan, Peralatan, Akumulasi Penyusutan |
| Kewajiban | Deposit Mitra |
| Modal | Setoran Modal Pemilik, Prive (dipakai fitur Cocokkan kas), Laba Ditahan (hanya bila laporan dimulai belakangan) |
| Pendapatan | Penjualan |
| Beban | HPP, Beban Lini, Beban Penyusutan, Beban Umum |

**Lini dan batch adalah label (dimensi)** pada baris jurnal, bukan akun terpisah.

## 11. Laporan

- Jurnal (tampilan baca), buku besar, neraca saldo.
- **Buku kas** dan saldo kas.
- **Laba rugi per lini**: penjualan lini − HPP lini − beban lini − penyusutan lini. Laba bersih usaha = jumlah laba lini − beban umum.
- **Laba per batch**.
- Neraca.
- Ekspor CSV dan cetak.

## 12. Hal yang perlu diperhatikan

- Hasilnya hanya sebaik **backup terakhir**. Aplikasi jurnal tidak melihat data yang belum di-backup.
- Laporan periode lama **bisa berubah** bila transaksi lama diedit di aplikasi utama. Bila nanti butuh angka yang tidak boleh berubah, tambahkan **Kunci periode**: menyimpan hasil jurnal dan memberi peringatan bila backup baru berbeda.
- Produk yang kolom **Bahan**-nya kosong tidak punya lini, dan penjualannya masuk "Tanpa lini". Pastikan semua produk punya bahan.
- Bahan dan alat awal hanya **perkiraan**, jadi HPP batch pertama dan penyusutan awal mengikuti perkiraan itu.

## 13. Perubahan aplikasi utama

Tidak ada yang wajib. Dua perubahan kecil bersifat opsional:

- Mencatat **tanggal ganti batch** di `daftarBatch`, sehingga tanggal tutup batch tidak perlu disimpulkan.
- Menjadikan **Bahan wajib diisi** di form produk.

Halaman Jurnal yang kosong di aplikasi utama bisa dihapus.

## 14. Urutan pengerjaan

1. Kerangka aplikasi jurnal di repo yang sama: baca file backup, normalisasi data, perluas `build.py` agar juga membangun `jurnal.html`.
2. Mesin jurnal: penjualan, kas, pengeluaran, dan setoran modal.
3. Tutup batch dan penyusutan.
4. Laporan dan ekspor.
5. Opsional: **Cocokkan kas** (isi kas sebenarnya pada suatu tanggal. Selisih lebih kecil dicatat sebagai prive, selisih lebih besar sebagai setoran modal), dan Kunci periode.

## 15. Keputusan yang sudah diambil

- Aplikasi jurnal **terpisah**, di **repo yang sama**, memakai backup database, dihitung **saat dibuka**.
- Jurnal sepenuhnya otomatis, tanpa entry manual, dengan daftar akun tetap.
- HPP per batch hanya dari bahan. Gas, kemasan, dan biaya lain menjadi beban.
- **Tanggal tutup batch = penjualan pertama batch berikutnya.**
- **Tanpa saldo awal.** Memulai dengan pembelian: bahan dan alat yang ada dimasukkan sebagai Pengeluaran B dan A dengan nilai perkiraan, kas awal nol.
- Kekurangan kas ditutup otomatis sebagai **setoran modal pemilik**, dengan kas masuk diproses lebih dulu dalam satu hari.
- **Utang atau deposit mitra yang lama tidak dimasukkan** (mitra mulai dari nol).
- Tidak ada fitur catatan kas baru. Kas dihitung dari data yang ada.

## 16. Keputusan yang masih terbuka

- **Kas dan bank**: apakah usaha hanya tunai, atau juga memakai rekening dan e-wallet (kalau ada, kas perlu dipisah dan transaksi perlu tahu masuk ke mana).
- **Cocokkan kas**: apakah fitur opsional ini dibuat.
- **Pajak**: apakah perlu PPN atau PPh final.
- **Cara bayar pengeluaran**: apakah perlu pilihan tunai, bank, atau utang.
- **Penyusutan**: mulai dihitung dari tanggal pembelian atau bulan berikutnya.
- **Awal periode laporan**: ditentukan saat akan dipakai.


## Pembaruan 2026-12-18: HPP estimasi

HPP tidak lagi hanya muncul saat batch ditutup. Penjualan dibebani HPP estimasi (jumlah terjual x "HPP est." per satuan, field `hargaKulak`), lalu saat batch ditutup selisih ke biaya bahan sebenarnya dikoreksi. Alasan: tanpa itu, laba batch yang masih berjalan tampak terlalu besar (prinsip penandingan biaya dengan pendapatan). Rincian aturan ada di `CLAUDE.md`.
