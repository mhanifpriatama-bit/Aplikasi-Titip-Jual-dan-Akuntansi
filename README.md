# Aplikasi Titip Jual dan Akuntansi

Aplikasi pencatatan usaha **titip jual** (consignment) yang berjalan **offline di HP**, tanpa server. Data disimpan di browser (IndexedDB) dan dicadangkan lewat file JSON.

Ada dua halaman web yang saling terhubung:

1. **Aplikasi utama (CatatTitipan / DaftarMitra)**: mencatat titipan ke mitra, penjualan, produksi per batch, dan pengeluaran.
2. **Jurnal otomatis**: membaca data aplikasi utama, lalu menyusun jurnal akuntansi double entry dan laporan keuangan. Tidak ada input jurnal manual.

## Fitur

**Aplikasi utama**
- **Titip**: daftar mitra, catat barang yang dititip, lalu ambil titipan (hitung retur, tagihan, utang, dan deposit).
- **Jual**: nota kasir untuk pelanggan atau umum, harga reseller, bayar utang lama, simpan kelebihan sebagai deposit, kirim nota lewat WhatsApp.
- **Produk**: produk, bahan (lini produksi), batch, dan harga per batch.
- **Pengeluaran**: biaya (C), bahan (B), dan alat (A).
- **Riwayat**: daftar nota, pelunasan utang, pengembalian deposit.
- **Backup**: unduh dan pulihkan data dalam format JSON.

**Jurnal otomatis**
- Jurnal, buku besar, neraca saldo, buku kas, laba rugi per lini, laba per batch, dan neraca.
- Ekspor CSV dan cetak.
- HPP per batch, penyusutan alat, dan setoran modal pemilik dihitung otomatis.
- Tutup bulan: meringkas data lama tanpa mengubah angka laporan.

## Cara memakai

Aplikasi ini diterbitkan ke GitHub Pages. Buka alamat Pages repo ini di HP, lalu pakai seperti aplikasi biasa (bisa ditambahkan ke layar utama).

- Jurnal hanya bisa membaca data aplikasi bila dibuka dari alamat web yang sama (tidak lewat `file://`). Dari halaman Backup di aplikasi utama, tekan **Buka jurnal**.
- Jurnal juga bisa membaca **file backup** (.json) lewat tombol "Pilih file backup".
- Backup rutin dan simpan di luar HP, misalnya Google Drive. Data hanya ada di browser perangkat itu.

## Pengembangan

Tidak perlu npm. Cukup Python 3 dan Node.

```
python3 build.py              # dist/index.html  (aplikasi utama)
python3 build_jurnal.py       # dist/jurnal.html (jurnal)
node tests/uji_mesin.cjs      # uji mesin jurnal
```

Setiap push ke `main` membangun dan menerbitkan `dist/` ke GitHub Pages lewat `.github/workflows/build.yml`.

## Struktur

```
index.html, js/, css/   aplikasi utama (JavaScript biasa, objek global App)
src/                    jurnal otomatis (template.html, js/, css/)
build.py                menggabungkan aplikasi utama menjadi satu file
build_jurnal.py         menggabungkan jurnal menjadi satu file
tests/                  uji mesin jurnal dan data contoh
```

## Dokumentasi

- [`CLAUDE.md`](CLAUDE.md): panduan teknis lengkap (struktur, model data, aturan akuntansi, hal yang harus dijaga) dan **catatan perubahan**. Ditulis supaya Claude, atau pengembang baru, paham aplikasi tanpa membaca seluruh kode.
- [`RancanganJurnalOtomatis.md`](RancanganJurnalOtomatis.md): alasan di balik rancangan jurnal dan keputusan yang masih terbuka.
- [`README.jurnal.md`](README.jurnal.md): ringkasan modul jurnal.

## Catatan perubahan

Riwayat perubahan dicatat di bagian "Catatan perubahan" pada [`CLAUDE.md`](CLAUDE.md). Setiap sesi kerja dan setiap perubahan harus dicatat di sana, dan dokumen ini diperbarui bila fitur atau cara pakai berubah.
