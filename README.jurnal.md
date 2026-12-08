# Jurnal otomatis (modular)

Sumber ada di `src/`, hasil build satu file di `dist/jurnal.html`.

    python3 build_jurnal.py        # -> dist/jurnal.html
    node tests/uji_mesin.cjs       # uji mesin dengan data contoh

| Berkas | Isi |
|---|---|
| `src/js/util.js` | format Rupiah/tanggal, normalisasi batch |
| `src/js/akun.js` | daftar akun tetap |
| `src/js/mesin.js` | `hitung()`: backup JSON -> jurnal (tanpa DOM) |
| `src/js/rekap.js` | ringkasan jurnal per bulan (tampilan saja) |
| `src/js/laporan.js` | tab laporan (`V.*`), membaca `H` |
| `src/js/tutup.js` | tutup bulan: menyusun data ringkas |
| `src/js/ui.js` | status, `render()`, event |
| `src/css/style.css` | gaya |
| `src/template.html` | kerangka halaman, ada `{{CSS}}` dan `{{JS}}` |

Modul digabung berurutan (`JS_ORDER` di `build_jurnal.py`) ke satu `<script>`. Modul baru: buat berkasnya, tambahkan ke `JS_ORDER`.
