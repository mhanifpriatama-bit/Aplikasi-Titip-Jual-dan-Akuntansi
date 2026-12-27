(function () {
    const notifEl = document.getElementById('notif');
    const konfirmOverlay = document.getElementById('konfirmOverlay');
    const konfirmPesan = document.getElementById('konfirmPesan');
    const konfirmYa = document.getElementById('konfirmYa');
    const konfirmBatal = document.getElementById('konfirmBatal');

    function showNotif(msg) {
        notifEl.textContent = msg;
        notifEl.classList.add('show');
        clearTimeout(notifEl._t);
        notifEl._t = setTimeout(function () { notifEl.classList.remove('show'); }, 2000);
    }

    function konfirmasi(pesan) {
        return new Promise(function (resolve) {
            if (!konfirmOverlay) { resolve(false); return; }
            konfirmPesan.textContent = pesan;
            konfirmOverlay.hidden = false;
            function tutup(hasil) {
                konfirmOverlay.hidden = true;
                konfirmYa.removeEventListener('click', onYa);
                konfirmBatal.removeEventListener('click', onBatal);
                konfirmOverlay.removeEventListener('click', onLuar);
                resolve(hasil);
            }
            function onYa() { tutup(true); }
            function onBatal() { tutup(false); }
            function onLuar(e) { if (e.target === konfirmOverlay) tutup(false); }
            konfirmYa.addEventListener('click', onYa);
            konfirmBatal.addEventListener('click', onBatal);
            konfirmOverlay.addEventListener('click', onLuar);
        });
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function tanggalDMY(waktu) {
        const d = new Date(waktu);
        return [d.getDate(), d.getMonth() + 1, d.getFullYear() % 100]
            .map(function (n) { return String(n).padStart(2, '0'); }).join('-');
    }

    function hariIni() {
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function format(n) { return n.toLocaleString('id-ID'); }
    function angkaDari(el) { return Number(el.value.replace(/\D/g, '')); }

    // HPP estimasi per satuan untuk produk pada batch tertentu (disimpan di baris penjualan saat dijual).
    // Di data produk namanya hargaKulak; null bila belum diisi.
    function hppSatuan(nama, batch) {
        const p = cariProduk(nama);
        if (!p) return null;
        const x = (p.daftarBatch || []).find(function (y) { return y.batch === batch; });
        const v = x && x.hargaKulak != null ? x.hargaKulak : (p.batch === batch ? p.hargaKulak : null);
        return v == null || v === '' ? null : Number(v);
    }

    // Ikon produk: singkatan dari huruf pertama tiap kata (angka diambil digit pertamanya),
    // atau isian Singkatan di form produk bila ada. Latar sama per lini, warna huruf beda per produk.
    function singkatan(nama) {
        const p = cariProduk(nama);
        if (p && p.singkatan) return String(p.singkatan).toUpperCase();
        const s = String(nama || '').split(/\s+/).filter(Boolean).map(function (k) { return k.charAt(0).toUpperCase(); }).join('');
        return s || '?';
    }
    function hash(s) {
        let h = 0;
        for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
        return h;
    }
    const WARNA_HURUF = ['#ffffff', '#ffe082', '#a5f3fc', '#fbcfe8', '#bbf7d0', '#fed7aa', '#ddd6fe', '#fef08a'];
    function ikonHTML(nama) {
        const p = cariProduk(nama);
        const lini = String(p && p.bahan || 'Tanpa lini').toLowerCase();
        const latar = 'hsl(' + (hash(lini) % 360) + ',55%,30%)';
        const huruf = WARNA_HURUF[hash(String(nama)) % WARNA_HURUF.length];
        return '<span class="ikon-produk" title="' + escapeHtml(nama) + '" style="background:' + latar + ';color:' + huruf + '">' +
            escapeHtml(singkatan(nama)) + '</span>';
    }
    // [{nama, qty}] -> "2 OVM, 1 UM9" dalam bentuk ikon
    function ringkasIkon(items) {
        const jml = {};
        items.forEach(function (x) { if (x.qty > 0) jml[x.nama] = (jml[x.nama] || 0) + x.qty; });
        const k = Object.keys(jml);
        return k.length ? k.map(function (n) { return '<span class="ikon-item">' + jml[n] + ' ' + ikonHTML(n) + '</span>'; }).join(' ') : '';
    }

    // Default titipan mitra: daftar [{nama, qty}]. Sumber utama `defaultList`;
    // data lama hanya punya defaultTitipan + defaultQtyTitipan (satu produk).
    function defaultItems(m) {
        if (m && Array.isArray(m.defaultList)) return m.defaultList.filter(function (x) { return x && x.nama; });
        return m && m.defaultTitipan ? [{ nama: m.defaultTitipan, qty: Number(m.defaultQtyTitipan) || 1 }] : [];
    }
    // Tulis daftar default, dan jaga dua field lama tetap berisi item pertama (kompatibel dengan backup lama)
    function setDefaultItems(m, daftar) {
        m.defaultList = daftar;
        m.defaultTitipan = daftar.length ? daftar[0].nama : '';
        m.defaultQtyTitipan = daftar.length ? daftar[0].qty : 1;
    }

    function cariProduk(nama) {
        return App.state.dataProduk.find(function (p) { return p.nama === nama; });
    }

    function getMitraById(id) {
        return App.state.dataMitra.concat(App.state.dataPelanggan).find(function (m) { return m.id === id; });
    }

    function setupSwipeQty(box) {
        const nilaiEl = box.querySelector('.nilai');
        let startX = 0;
        let active = false;
        const min = Number(box.dataset.min || 1);
        const max = Number(box.dataset.max || Infinity);
        let nilai = parseInt(box.dataset.nilai, 10) || min;

        function setNilai(v) {
            nilai = Math.min(max, Math.max(min, v));
            box.dataset.nilai = nilai;
            nilaiEl.textContent = nilai;
            box.dispatchEvent(new Event('ubah'));
        }

        box.setNilai = setNilai;   // dipakai untuk mengisi jumlah lewat kode (mis. memuat order)

        function mulai(x) {
            startX = x;
            active = true;
            box.classList.remove('swipe-naik', 'swipe-turun', 'show-kiri', 'show-kanan');
        }

        function gerak(x, e) {
            if (!active) return;
            const dx = x - startX;
            if (e && e.cancelable) e.preventDefault();
            if (dx > 15) {
                box.classList.add('swipe-naik', 'show-kanan');
                box.classList.remove('swipe-turun', 'show-kiri');
            } else if (dx < -15) {
                box.classList.add('swipe-turun', 'show-kiri');
                box.classList.remove('swipe-naik', 'show-kanan');
            } else {
                box.classList.remove('swipe-naik', 'swipe-turun', 'show-kiri', 'show-kanan');
            }
        }

        function selesai(x) {
            if (!active) return;
            const dx = x - startX;
            const STEP = 40;
            const delta = Math.round(dx / STEP);
            if (delta !== 0) setNilai(nilai + delta);
            active = false;
            box.classList.remove('swipe-naik', 'swipe-turun', 'show-kiri', 'show-kanan');
        }

        box.addEventListener('touchstart', function (e) { mulai(e.touches[0].clientX); }, { passive: true });
        box.addEventListener('touchmove', function (e) { gerak(e.touches[0].clientX, e); }, { passive: false });
        box.addEventListener('touchend', function (e) { selesai(e.changedTouches[0].clientX); });
        box.addEventListener('touchcancel', function () { active = false; box.classList.remove('swipe-naik', 'swipe-turun', 'show-kiri', 'show-kanan'); });

        box.addEventListener('mousedown', function (e) { if (e.button !== 0) return; mulai(e.clientX); e.preventDefault(); });
        box.addEventListener('mousemove', function (e) { gerak(e.clientX, e); });
        box.addEventListener('mouseup', function (e) { selesai(e.clientX); });
        box.addEventListener('mouseleave', function () { if (active) { active = false; box.classList.remove('swipe-naik', 'swipe-turun', 'show-kiri', 'show-kanan'); } });
    }

    // Swipe horizontal (kiri atau kanan) pada elemen; hanya bila aktif() benar
    function swipeHorizontal(el, aktif, aksi) {
        let x0 = 0, y0 = 0, jalan = false;
        el.addEventListener('touchstart', function (e) {
            if (!aktif()) return;
            x0 = e.touches[0].clientX;
            y0 = e.touches[0].clientY;
            jalan = true;
        }, { passive: true });
        el.addEventListener('touchend', function (e) {
            if (!jalan) return;
            jalan = false;
            const dx = e.changedTouches[0].clientX - x0;
            const dy = e.changedTouches[0].clientY - y0;
            if (Math.abs(dx) >= 80 && Math.abs(dx) > Math.abs(dy) * 1.5) aksi();
        });
        el.addEventListener('touchcancel', function () { jalan = false; });
    }

    App.utils = {
        showNotif: showNotif,
        konfirmasi: konfirmasi,
        escapeHtml: escapeHtml,
        tanggalDMY: tanggalDMY,
        hariIni: hariIni,
        format: format,
        angkaDari: angkaDari,
        cariProduk: cariProduk,
        defaultItems: defaultItems,
        setDefaultItems: setDefaultItems,
        ikonHTML: ikonHTML,
        ringkasIkon: ringkasIkon,
        hppSatuan: hppSatuan,
        getMitraById: getMitraById,
        setupSwipeQty: setupSwipeQty,
        swipeHorizontal: swipeHorizontal
    };
})();
