# Rancangan Jurnal Otomatis

Tujuan: aplikasi mampu menjadi pencatatan akuntansi. Jurnal berprinsip **double entry** dan **sepenuhnya otomatis**: tidak ada entry jurnal manual. Yang Anda isi hanyalah transaksi (seperti sekarang) dan **saldo awal** saat memulai.

Status: hasil diskusi, belum diimplementasikan.

## 1. Kondisi usaha yang menjadi dasar rancangan

- Ada beberapa **lini produksi** yang tidak saling terkait. Satu lini menghasilkan satu produk (boleh punya varian, tetapi varian tidak dibedakan dalam pembukuan).
- Yang tercatat hanya **pembelian bahan**, dan bahan itu khusus untuk satu lini. Pencatatannya sudah ada di menu Pengeluaran kategori B (isian "Lini" dan "Batch").
- HPP **tidak bisa diperkirakan di muka**. HPP baru diketahui saat batch selesai.
- Penutupan batch terjadi di menu **Produksi**, yaitu saat produk mulai memakai bahan baru (ganti batch).
- Stok produk batch lama **selalu dihabiskan** sebelum batch baru dibuka.
- Tidak ada bahan sisa. Gas, kemasan, dan biaya lain **masuk beban**, bukan HPP.
- Laporan laba cukup **per lini**.
- Usaha perorangan: kalau kas kurang untuk membayar pengeluaran, pemilik menalangi dan itu dicatat sebagai **tambahan modal**.

## 2. Aturan HPP

Karena stok batch lama pasti habis sebelum batch baru dibuka, tidak diperlukan persediaan barang jadi maupun HPP per unit.

- Biaya batch = total Pengeluaran B dengan lini dan batch yang sama (termasuk bahan yang berasal dari saldo awal).
- Saat batch ditutup, seluruh biaya itu menjadi HPP lini.

Konsekuensi: HPP muncul sekaligus saat batch ditutup, sedangkan penjualannya tercatat sepanjang batch berjalan. Laporan bulanan satu lini bisa naik turun. Laba **per batch** dan laba **tahunan** tetap tepat. Karena itu perlu laporan "laba per batch".

## 3. Saldo awal (memulai pembukuan)

Aplikasi yang masih kosong dimulai dari layar **Mulai pembukuan**. Isinya:

- **Tanggal mulai pembukuan** (ditetapkan sekali). Semua transaksi harus bertanggal sama atau sesudahnya.
- **Kas awal** (boleh kosong, karena kekurangan kas ditalangi otomatis, lihat bagian 4).
- **Persediaan bahan awal**: isian "Dari saldo awal" pada form Pengeluaran B, dengan lini dan batch. Tidak memakai kas.
- **Peralatan awal**: isian "Dari saldo awal" pada form Pengeluaran A, berupa nilai buku dan sisa masa pakai (bulan).
- **Piutang dan deposit mitra**: isian **Saldo awal** pada form mitra.
- Tombol **Mulai dari nol** (semua kosong) dan jalan pintas **Pulihkan dari backup**.

**Penyeimbang otomatis**: setiap item saldo awal membuat jurnal dengan lawan akun **Modal Awal**.

| Item saldo awal | Jurnal |
|---|---|
| Kas | Dr Kas, Cr Modal Awal |
| Piutang mitra | Dr Piutang Mitra, Cr Modal Awal |
| Persediaan bahan | Dr Persediaan Bahan, Cr Modal Awal |
| Peralatan (nilai buku) | Dr Peralatan, Cr Modal Awal |
| Deposit mitra | Dr Modal Awal, Cr Deposit Mitra |

Modal Awal = aset − kewajiban awal, terbentuk sendiri, dan boleh negatif.

Saran waktu mulai: **awal batch baru** di tiap lini. Kalau mulai di tengah batch, bahan batch itu masuk sebagai saldo awal tetapi penjualan sebelum tanggal mulai tidak tercatat, sehingga laba batch itu terlihat lebih kecil dari yang sebenarnya.

## 4. Tambahan modal otomatis

Setiap **uang keluar** (Pengeluaran A, B, C, dan pengembalian deposit mitra) diperiksa terhadap saldo kas pada saat itu. Bila kas tidak cukup, dibuat dua jurnal:

1. Dr Kas, Cr **Tambahan Modal**, sebesar **kekurangannya saja**.
2. Jurnal pengeluarannya sendiri (Cr Kas).

Akibatnya saldo kas tidak pernah negatif, dan tidak ada input "Setor modal".

- **Urutan dalam satu hari**: kas masuk diproses lebih dulu, lalu pengeluaran. Ini karena Pengeluaran hanya punya tanggal, sedangkan penjualan punya jam. Dengan aturan ini tambahan modal tidak muncul padahal uang penjualan hari itu sudah ada.
- **Transparansi**: di laporan, tambahan modal tampil sebagai baris tersendiri dan bisa ditelusuri ke pengeluaran pemicunya.
- **Prive** (pengambilan pribadi) belum dibahas dan **tidak dibuat otomatis**. Sementara ini kas di buku bisa lebih besar dari kas sebenarnya bila Anda mengambil uang usaha.

## 5. Transaksi tidak bisa diedit atau dihapus

Agar urutan kas dan tambahan modal tidak bergeser, transaksi **yang menyentuh jurnal** menjadi **hanya tambah (append-only)**.

### Cakupan: apa yang terkunci dan apa yang bebas

| Data | Menyentuh jurnal? | Aturan |
|---|---|---|
| Titipan ke mitra (daftar titipan, status titip) | Tidak | **Bebas** ditambah, diedit, dan dihapus |
| Data mitra (nama, WA, alamat, urutan) | Tidak | Bebas diedit. Mitra yang sudah punya transaksi atau `Saldo` tidak dihapus (diarsipkan saja), karena jurnal merujuk padanya |
| Ambil titipan, Jual, pelunasan, pengembalian deposit | Ya | Append-only, hanya bisa dibatalkan |
| Pengeluaran A, B, C | Ya | Append-only, hanya bisa dibatalkan |
| Saldo awal | Ya | Dikunci setelah transaksi pertama |
| Tutup batch, penyusutan | Ya | Otomatis, tidak bisa dibatalkan |

- **Perlu mengubah aplikasi**: tombol Edit dan Hapus pada Pengeluaran dihapus. Jual dan Riwayat sudah bersifat tambah saja. Nama produk yang sudah terpakai transaksi sebaiknya dikunci.
- Jurnal otomatis dibuat **sekali** saat transaksi disimpan dan tidak pernah dibuat ulang.
- **Tanggal mundur dilarang**: tanggal transaksi tidak boleh lebih awal dari transaksi terakhir, supaya urutan kas konsisten.
- **Saldo awal dikunci** setelah transaksi pertama.

### Batalkan transaksi (cara memperbaiki kesalahan)

Kesalahan input diperbaiki dengan fitur **Batalkan**, bukan edit atau hapus.

- Transaksi asal **tetap tersimpan** dan ditandai *batal* (dengan alasan, opsional). Transaksi yang sudah batal tidak bisa dibatalkan lagi.
- Aplikasi membuat **jurnal pembalik** (debit dan kredit dibalik dari jurnal asal) bertanggal **hari pembatalan**, bukan tanggal transaksi asal. Jadi periode yang sudah lewat tidak berubah, dan koreksinya tampil di periode berjalan.
- Setelah membatalkan, input ulang yang benar sebagai transaksi baru.
- **Tambahan modal tidak ikut dibalik**: uang talangan pemilik sudah benar-benar masuk. Yang dibalik hanya pengeluarannya.
- Untuk nota penjualan atau ambil titipan, yang dipulihkan hanya **pembukuan dan `Saldo` mitra** (ke saldo sebelum nota). Karena itu nota hanya boleh dibatalkan bila **belum ada transaksi lain yang lebih baru untuk mitra yang sama**.
- Status dan daftar titipan mitra **tidak dipulihkan otomatis**. Karena titipan tidak menyentuh jurnal, Anda cukup menambahkannya kembali sendiri bila perlu.
- Tutup batch dan penyusutan dibuat otomatis oleh aplikasi dan tidak punya tombol Batalkan.

## 6. Pemetaan kejadian ke jurnal

| Kejadian di aplikasi | Jurnal |
|---|---|
| Titip ke mitra | Tidak ada jurnal (barang masih milik sendiri). |
| Beli bahan (Pengeluaran B) | Dr Persediaan Bahan, Cr Kas |
| Tutup batch (Produksi, ganti batch) | Dr HPP lini, Cr Persediaan Bahan (total biaya batch lama) |
| Ambil titipan atau Jual | Dr Kas (jumlah dibayar), Dr Piutang Mitra atau Cr Deposit Mitra (selisih), Cr Penjualan lini |
| Pelunasan utang mitra | Dr Kas, Cr Piutang Mitra |
| Pengembalian deposit | Dr Deposit Mitra, Cr Kas |
| Biaya (Pengeluaran C) | Dr Beban lini atau Beban umum, Cr Kas |
| Alat (Pengeluaran A) | Dr Peralatan, Cr Kas |
| Penyusutan alat (bulanan, dari masa pakai) | Dr Beban Penyusutan lini atau umum, Cr Akumulasi Penyusutan |
| Uang keluar saat kas kurang | Dr Kas, Cr Tambahan Modal (lalu jurnal pengeluaran) |
| Saldo awal | Lihat bagian 3 |
| Batalkan transaksi | Jurnal pembalik dari jurnal asal, bertanggal hari pembatalan (bagian 5) |

Catatan:

- Penjualan dipetakan ke lini lewat `produk.bahan`.
- `Saldo` mitra: negatif berarti piutang, positif berarti deposit. Saldo bisa berganti tanda, jadi Piutang dan Deposit adalah **dua akun terpisah** dan jurnal memecah selisihnya sesuai tanda.
- Pengeluaran dianggap dibayar tunai (belum ada isian cara bayar).

## 7. Daftar akun (tetap)

Karena tidak ada jurnal manual, daftar akun **tetap** dan tidak bisa diedit.

| Kelompok | Akun |
|---|---|
| Aset | Kas, Piutang Mitra, Persediaan Bahan, Peralatan, Akumulasi Penyusutan |
| Kewajiban | Deposit Mitra |
| Modal | Modal Awal, Tambahan Modal, Prive (disiapkan, belum dipakai) |
| Pendapatan | Penjualan |
| Beban | HPP, Beban Lini, Beban Penyusutan, Beban Umum |

**Lini dan batch adalah label (dimensi) pada baris jurnal**, bukan akun terpisah.

## 8. Struktur data baru

Store IndexedDB baru, dan semuanya ikut Backup/Pulihkan:

- `pembukuan`: `{ tanggalMulai, dimulai }` (satu baris).
- `jurnal`:
  ```
  {
    id, tgl, waktu, ket,
    ref: { jenis, id },          // transaksi asal
    pembalik: true | false,      // jurnal pembalik dari pembatalan
    membalik: id,                // id jurnal yang dibalik (bila pembalik)
    baris: [ { akun, debit, kredit, lini, batch } ]
  }
  ```

Transaksi (penjualan, kas, pengeluaran) mendapat penanda `batal` dan `alasanBatal`.

Aturan: jumlah debit harus sama dengan jumlah kredit sebelum disimpan. Daftar akun berupa konstanta di kode.

## 9. Layar dan laporan

- **Mulai pembukuan** (layar awal saat data kosong), lalu halaman `halJurnal` yang sekarang kosong menjadi **tampilan baca** daftar jurnal.
- Tombol **Batalkan** pada pengeluaran dan nota. Transaksi batal tampil dicoret dan tetap bisa dilihat.
- Laporan: buku besar, neraca saldo, **laba rugi per lini**, laba per batch, dan neraca.
- Laba lini = penjualan lini − HPP lini − beban lini − penyusutan lini. Laba bersih usaha = jumlah laba lini − beban umum.

## 10. Urutan pengerjaan

1. Mulai pembukuan dan saldo awal, serta daftar akun dan struktur jurnal.
2. Jurnal otomatis dari penjualan, kas, pengeluaran, dan tambahan modal. Hapus Edit dan Hapus di Pengeluaran, ganti dengan Batalkan. Larang tanggal mundur.
3. Jurnal tutup batch di Produksi, dan penyusutan.
4. Laporan.

## 11. Keputusan yang sudah diambil

- Koreksi lewat **Batalkan** dengan jurnal pembalik (bagian 5).
- Tanggal mundur **dilarang**.
- Saldo awal **dikunci** setelah transaksi pertama.
- Prive dilewati dulu.
- **Titipan bebas diedit, dihapus, dan ditambah** karena tidak menyentuh jurnal. Hanya data yang menyentuh jurnal yang append-only.
- **Batalkan nota** hanya memulihkan pembukuan dan `Saldo` mitra, tidak memulihkan daftar titipan.

## 12. Keputusan yang masih terbuka

- **Kas dan bank**: satu akun kas, atau dipisah dengan bank dan e-wallet.
- **Pajak**: apakah perlu PPN atau PPh final.
- **Cara bayar pengeluaran**: apakah perlu pilihan tunai, bank, atau utang.
- **Penyusutan**: mulai dihitung dari tanggal pembelian atau bulan berikutnya.
- **Tanggal mulai pembukuan**: ditentukan saat akan dipakai (saran: awal batch baru atau awal bulan).
