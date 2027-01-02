# Aplikasi Titip Jual dan Akuntansi

Aplikasi pencatatan usaha **titip jual** (consignment) yang berjalan **offline di HP**, tanpa server. Data disimpan di browser (IndexedDB) dan dicadangkan lewat file JSON.

Satu aplikasi dengan enam halaman di menu bawah: **Titip, Jual, Item, Beli, Backup, Jurnal**. Halaman Jurnal menyusun jurnal akuntansi double entry dan laporan keuangan secara otomatis dari data yang dicatat di halaman lain. Tidak ada input jurnal manual.

## Fitur

**Mencatat (Titip, Jual, Item, Beli, Backup)**
- **Titip**: daftar mitra, catat barang yang dititip, lalu ambil titipan (hitung retur, tagihan, utang, dan deposit).
- **Jual**: nota kasir untuk pelanggan atau umum, harga reseller, bayar utang lama, simpan kelebihan sebagai deposit, kirim nota lewat WhatsApp.
- **Produk**: produk, bahan (lini produksi), batch, dan harga per batch.
- **Stok**: kolom di menu Item = produksi − terjual − titipan aktif − disisih.
- **Riwayat produksi**: catat produksi lewat tombol Riwayat di halaman Item. Isi produk dan QTY, lalu pilih **Produksi** atau **Sisih** (rusak, dimakan sendiri, atau diberikan). Ketuk baris untuk mengeditnya. Tabel menampilkan waktu, inisial produk, QTY produksi, dan jumlah terjual yang dijumlahkan dari penjualan dengan produk, lini, batch, dan tanggal yang sama. Lini dan batch produk dicatat saat input; pencatatan tidak mengubah stok atau jurnal.
- **Pengeluaran**: biaya (C), bahan (B), alat (A), dan prive (P).
- **HPP estimasi**: isian "HPP est." per produk (biaya per satuan jual) membebani HPP tiap penjualan; saat batch ditutup dikoreksi ke biaya bahan sebenarnya.
- **Ikon produk**: singkatan berwarna (mis. UM9P) di Titip, Riwayat, dan Item; isian Ikon di form produk bila ingin singkatan lain.
- **Order**: tombol Order di menu Jual menyimpan pesanan tanpa membukukannya; tampil di Riwayat berstatus Order dan bisa dibuka lagi menjadi nota.
- Isian berdaftar (produk, pembeli, bahan, batch, lini, akun) berupa kotak ketik dengan saran di bawahnya.
- **Riwayat**: daftar nota, pelunasan utang, pengembalian deposit.
- **Backup Drive**: otomatis ke Google Drive lewat Apps Script milik sendiri, sekali sehari bila ada perubahan dan online; satu file per hari, 3 hari terakhir. Perubahan sesudah kiriman hari itu dikirim besok, atau lewat "Kirim sekarang". Cara pasang di bawah. Pulihkan hanya dari file.
- **Backup**: unduh dan pulihkan data dalam format JSON. Ada juga **Tutup bulan**: meringkas rincian nota dan biaya yang lama supaya data lebih kecil, tanpa mengubah angka jurnal (arsip diunduh dulu), serta opsi **Kosongkan data** untuk menghapus seluruh data aplikasi.
- Pada menu **Jual**, ketuk nama usaha di nota untuk mengubahnya; nama tersimpan di perangkat dan ikut digunakan pada nota riwayat serta pesan WhatsApp.

**Jurnal otomatis (menu Jurnal)**
- Tab Laba rugi punya grafik garis penjualan (hijau) dan laba bersih (biru) per hari, per bulan.
- Tombol **WA** mengirim laporan harian (kas termasuk pengeluaran, titipan, piutang/deposit, stok nonnol, order aktif, dan laba berdasarkan HPP estimasi). Saat pertama kali mengirim, masukkan nomor tujuan; nomor disimpan di perangkat.
- Jurnal, buku besar, neraca saldo, buku kas, laba rugi per lini, laba per batch, dan neraca.
- Ekspor CSV dan cetak.
- HPP per batch, penyusutan alat, dan setoran modal pemilik dihitung otomatis.
- Kontrol dan tab laporan dibuat mudah disentuh di layar ponsel; tabel tetap dapat digeser horizontal bila lebar.

## Cara memakai

Aplikasi ini diterbitkan ke GitHub Pages. Buka alamat Pages repo ini di HP, lalu pakai seperti aplikasi biasa (bisa ditambahkan ke layar utama).

- Menu **Jurnal** menghitung jurnal dari data di aplikasi setiap kali dibuka.
- Backup rutin dan simpan di luar HP, misalnya Google Drive. Data hanya ada di browser perangkat itu.
- Aplikasi mendukung PWA: buka dari HTTPS, lalu gunakan opsi "Tambahkan ke layar utama" atau "Instal aplikasi" pada browser.

## Memasang backup Google Drive

1. Buka https://script.google.com, buat **New project**, ganti isi `Code.gs` dengan [`gas/Code.gs`](gas/Code.gs), Simpan.
2. **Project Settings > Script Properties**: tambah `PASSWORD` (panjang, minimal 8 karakter).
3. Di editor pilih fungsi `siapkan`, **Run**, beri izin Drive. Folder "Backup Titip Jual" dibuat.
4. **Deploy > New deployment > Web app**. Execute as **Me**, Who has access **Anyone**. Salin URL berakhiran `/exec`.
5. Di aplikasi: menu Backup > **Hubungkan Drive**, isi URL dan password.

Untuk memulihkan, unduh file dari folder Drive lalu pakai **Pulihkan dari file**.

## Pengembangan

Tidak perlu npm. Cukup Python 3 dan Node.

```
python3 build.py              # dist/index.html (seluruh aplikasi, satu file)
node tests/uji_mesin.cjs      # uji mesin jurnal
```

Setiap push ke `main` membangun dan menerbitkan `dist/` ke GitHub Pages lewat `.github/workflows/build.yml`. Alamat lama `jurnal.html` sudah tidak ada; jurnal dibuka dari menu Jurnal di aplikasi.

## Struktur

```
index.html, css/, js/   aplikasi (JavaScript biasa, objek global App)
js/jurnal/              halaman Jurnal (mesin, laporan, tampilan) dan logika Tutup bulan
build.py                menggabungkan semuanya menjadi satu file
tests/                  uji mesin jurnal dan data contoh
```

## Dokumentasi

- [`CLAUDE.md`](CLAUDE.md): panduan teknis lengkap (struktur, model data, aturan akuntansi, hal yang harus dijaga) dan **catatan perubahan**. Ditulis supaya Claude, atau pengembang baru, paham aplikasi tanpa membaca seluruh kode.
- [`RancanganJurnalOtomatis.md`](RancanganJurnalOtomatis.md): alasan di balik rancangan jurnal dan keputusan yang masih terbuka.

## Catatan perubahan

Riwayat perubahan dicatat di bagian "Catatan perubahan" pada [`CLAUDE.md`](CLAUDE.md). Setiap sesi kerja dan setiap perubahan harus dicatat di sana, dan dokumen ini diperbarui bila fitur atau cara pakai berubah.
