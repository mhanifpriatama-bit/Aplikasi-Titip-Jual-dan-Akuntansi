# Rancangan Jurnal Otomatis

Tujuan: aplikasi mampu menjadi pencatatan akuntansi. Jurnal berprinsip **double entry**, terisi **otomatis** dari transaksi yang sudah ada, dan juga bisa diisi **manual**.

Status: hasil diskusi, belum diimplementasikan.

## 1. Kondisi usaha yang menjadi dasar rancangan

- Ada beberapa **lini produksi** yang tidak saling terkait. Satu lini menghasilkan satu produk (boleh punya varian).
- Yang tercatat hanya **pembelian bahan**, dan bahan itu khusus untuk satu lini. Pencatatannya sudah ada di menu Pengeluaran kategori B (isian "Lini" dan "Batch").
- HPP **tidak bisa diperkirakan di muka**. HPP baru diketahui saat batch selesai.
- Penutupan batch terjadi di menu **Produksi**, yaitu saat produk mulai memakai bahan baru (ganti batch).
- Stok produk batch lama **selalu dihabiskan** sebelum batch baru dibuka.
- Tidak ada bahan sisa. Gas, kemasan, dan biaya lain **masuk beban**, bukan HPP.
- Laporan laba cukup **per lini**. Tidak perlu pembeda varian.

## 2. Aturan HPP

Karena stok batch lama pasti habis sebelum batch baru dibuka, tidak diperlukan persediaan barang jadi maupun HPP per unit.

- Biaya batch = total Pengeluaran B dengan lini dan batch yang sama.
- Saat batch ditutup, seluruh biaya itu menjadi HPP lini.

Konsekuensi: HPP muncul sekaligus saat batch ditutup, sedangkan penjualannya tercatat sepanjang batch berjalan. Laporan bulanan satu lini bisa naik turun. Laba **per batch** dan laba **tahunan** tetap tepat. Karena itu perlu laporan "laba per batch".

## 3. Pemetaan kejadian ke jurnal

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
| Saldo awal, modal, prive, koreksi | Jurnal manual |

Catatan:

- Penjualan dipetakan ke lini lewat `produk.bahan`.
- `Saldo` mitra: negatif berarti piutang, positif berarti deposit. Saldo bisa berganti tanda, jadi Piutang dan Deposit adalah **dua akun terpisah** dan jurnal memecah selisihnya sesuai tanda.
- Pengeluaran dianggap dibayar tunai (belum ada isian cara bayar).

## 4. Daftar akun bawaan (bisa diedit)

| Kelompok | Akun |
|---|---|
| Aset | Kas, Piutang Mitra, Persediaan Bahan, Peralatan, Akumulasi Penyusutan |
| Kewajiban | Deposit Mitra |
| Modal | Modal, Prive |
| Pendapatan | Penjualan |
| Beban | HPP, Beban Lini, Beban Penyusutan, Beban Umum |

**Lini dan batch adalah label (dimensi) pada baris jurnal**, bukan akun terpisah. Dengan begitu akun tetap sedikit dan laporan per lini tetap bisa dibuat.

## 5. Struktur data baru

Store IndexedDB baru, dan keduanya ikut Backup/Pulihkan:

- `akun`: `{ kode, nama, jenis }`
- `jurnal`:
  ```
  {
    id, tgl, ket,
    sumber: 'otomatis' | 'manual',
    ref: { jenis, id },          // transaksi asal, untuk jurnal otomatis
    baris: [ { akun, debit, kredit, lini, batch } ]
  }
  ```

Aturan:

- Jumlah debit harus sama dengan jumlah kredit sebelum disimpan.
- Jurnal otomatis dibuat ulang bila transaksi asalnya diedit atau dihapus (Pengeluaran bisa diedit dan dihapus).
- Jurnal manual tidak disentuh otomatis.
- Koreksi jurnal otomatis lewat jurnal pembalik agar jejaknya terjaga.

## 6. Layar dan laporan

- **Entry Jurnal** (halaman `halJurnal` yang sekarang masih kosong): input manual dengan pemeriksaan seimbang, ditambah daftar jurnal.
- Laporan: buku besar, neraca saldo, **laba rugi per lini**, laba per batch, dan neraca.
- Laba lini = penjualan lini − HPP lini − beban lini − penyusutan lini. Laba bersih usaha = jumlah laba lini − beban umum.

## 7. Urutan pengerjaan

1. Akun dan jurnal manual (fondasi), termasuk saldo awal sebagai jurnal manual pertama.
2. Jurnal otomatis dari penjualan, kas, dan pengeluaran.
3. Jurnal tutup batch di Produksi, dan penyusutan.
4. Laporan.

## 8. Keputusan yang masih terbuka

- **Data lama.** Usulan: jurnal otomatis hanya untuk transaksi baru (mulai tanggal tertentu), dengan saldo awal diisi manual. Alternatifnya menjurnalkan ulang seluruh transaksi lama.
- **Kas dan bank.** Satu akun kas, atau dipisah dengan bank dan e-wallet?
- **Pajak.** Apakah perlu PPN atau PPh final?
- **Cara bayar pengeluaran.** Apakah perlu pilihan tunai, bank, atau utang?
- **Penyusutan.** Mulai dihitung dari tanggal pembelian atau bulan berikutnya?
