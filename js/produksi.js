(function () {
    const st = App.state;
    const u = App.utils;
    const dbApi = App.db;
    let tampilRiwayat = false;

    // ikon jam-riwayat, sama dengan menu Titip dan Jual; ketuk lagi = kembali ke catatan produk
    function tombolRiwayat(aktif) {
        const ket = aktif ? 'Kembali ke catatan produk' : 'Riwayat produksi';
        return '<button class="sort-btn' + (aktif ? ' active' : '') + '" id="btnRiwayatProduksi" title="' + ket + '" aria-label="' + ket + '" aria-pressed="' + aktif + '">' +
            '<svg viewBox="0 0 24 24" width="1.4em" height="1.4em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/></svg></button>';
    }

    // Stok = produksi - terjual - titipan aktif - disisih, per produk, sejak awal.
    // Terjual termasuk nota yang sudah diringkas Tutup bulan (tersimpan di store rekap).
    async function hitungStok(titipan) {
        const hasil = await Promise.all(['produksiLog', 'penjualan', 'rekap'].map(function (n) { return dbApi.ambilSemua(n); }));
        const stok = {};
        function tambah(nama, n) { stok[nama] = (stok[nama] || 0) + (Number(n) || 0); }
        hasil[0].forEach(function (r) { tambah(r.produk, r.jenis === 'rusak' ? -r.qty : r.qty); });
        hasil[1].forEach(function (r) { tambah(r.produk, -r.laku); });
        hasil[2].forEach(function (r) {
            r.jurnal.forEach(function (j) { j.L.forEach(function (x) { if (x.a === 'Penjualan' && x.p) tambah(x.p, -x.q); }); });
        });
        Object.keys(titipan).forEach(function (nama) { tambah(nama, -titipan[nama]); });
        Object.keys(stok).forEach(function (nama) { stok[nama] = Math.round(stok[nama] * 1000) / 1000; });
        return stok;
    }

    function pasangTombolRiwayat(el) {
        el.querySelector('#btnRiwayatProduksi').addEventListener('click', function () {
            tampilRiwayat = !tampilRiwayat;
            renderProduksi();
        });
    }

    // 5 huruf pertama nama + 2 digit urutan pada inisial yang sama
    function buatKode(nama) {
        const inisial = nama.replace(/[^a-z]/gi, '').slice(0, 5).toUpperCase();
        const akhir = st.dataProduk.reduce(function (n, p) {
            return p.kode.slice(0, -2) === inisial ? Math.max(n, Number(p.kode.slice(-2))) : n;
        }, 0);
        return inisial + String(akhir + 1).padStart(2, '0');
    }

    // Harga tiap batch disimpan, sehingga harga batch lama tidak hilang
    function denganRiwayatBatch(p) {
        const lain = (p.daftarBatch || []).filter(function (b) { return b.batch !== p.batch; });
        p.daftarBatch = lain.concat({
            batch: p.batch, hargaKulak: p.hargaKulak,
            hargaTitip: p.hargaTitip, hargaJual: p.hargaJual, satuan: p.satuan
        });
        return p;
    }

    /* Bahan & batch dipilih dari data Pengeluaran (kategori B), terbaru dulu */
    // batch lama (dd-mm) dianggap tahun ini; batch ISO diubah ke dd-mm-yy
    function formatBatch(b) {
        if (/^\d{2}-\d{2}-\d{2}$/.test(b)) return b;
        if (/^\d{2}-\d{2}$/.test(b)) return b + '-' + String(new Date().getFullYear()).slice(-2);
        return u.tanggalDMY(b);
    }

    function ambilBahan() {
        return new Promise(function (resolve) {
            if (!App.pengeluaran || !App.pengeluaran.all) { resolve({}); return; }
            App.pengeluaran.all(function (list) {
                const peta = {};
                list.slice().sort(function (a, b) { return b.id - a.id; }).forEach(function (it) {
                    if (it.kat !== 'B' || !it.f || !it.f.produk || !it.f.batch) return;
                    const k = it.f.produk.toLowerCase();
                    if (!peta[k]) peta[k] = { nama: it.f.produk, batch: [] };
                    const bt = formatBatch(it.f.batch);
                    if (peta[k].batch.indexOf(bt) < 0) peta[k].batch.push(bt);
                });
                resolve(peta);
            });
        });
    }

    // batch terbaru di Pengeluaran yang belum dipakai produk, atau null
    function batchBaru(p, peta) {
        const b = p.bahan && peta[p.bahan.toLowerCase()];
        return b && b.batch[0] && b.batch[0] !== formatBatch(p.batch) ? b.batch[0] : null;
    }

    async function cekBatchBaru() {
        const peta = await ambilBahan();
        const ada = st.dataProduk.some(function (p) { return batchBaru(p, peta); });
        document.querySelector('.footer-nav [data-hal="halProduksi"]').classList.toggle('ada-baru', ada);
    }

    async function renderProduksi() {
        const el = document.getElementById('halProduksi');
        if (tampilRiwayat) {
            await renderRiwayatProduksi(el);
            return;
        }
        const peta = await ambilBahan();
        // Order: jumlah semua order yang belum jadi nota + default titipan para mitra, per produk
        const order = {}, titip = {}, aktif = {};
        (await dbApi.ambilSemua('order')).forEach(function (o) {
            o.items.forEach(function (x) { order[x.produk] = (order[x.produk] || 0) + x.qty; });
        });
        // DT: jumlah default titipan semua mitra, per produk
        st.dataMitra.forEach(function (m) {
            u.defaultItems(m).forEach(function (x) { titip[x.nama] = (titip[x.nama] || 0) + x.qty; });
        });
        // TA: titipan aktif (sedang di mitra), per produk
        st.dataMitra.forEach(function (m) {
            (m.Titipan || []).forEach(function (x) { aktif[x.nama] = (aktif[x.nama] || 0) + (Number(x.qty) || 0); });
        });
        const stok = await hitungStok(aktif);
        const IK = function (d) { return '<svg viewBox="0 0 24 24" width="1.3em" height="1.3em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
        function angkaAtauStrip(n) { return n ? String(n) : '—'; }
        el.innerHTML = '<div class="kepala-halaman"><span>Catatan Produk</span><div class="aksi-kepala">' + tombolRiwayat(false) + '</div></div><table class="tabel-produk"><thead><tr><th>Produk</th><th class="kp-ket" data-ket="Stok (produksi − terjual − titipan − disisih)">' + IK('M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8') + '</th><th class="kp-ket" data-ket="Default titipan">' + IK('M3 7h18v13H3zM3 7l3-4h12l3 4M12 11v5M9.5 13.5h5') + '</th><th class="kp-ket" data-ket="Titipan aktif (di mitra)">' + IK('M1 7h13v9H1zM14 10h4l3 3v3h-7zM6 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01') + '</th><th class="kp-ket" data-ket="Order terbuka">' + IK('M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6') + '</th><th class="kp-ket" data-ket="Batch (merah = ada batch baru)">' + IK('M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5') + '</th></tr></thead><tbody></tbody></table>';
        pasangTombolRiwayat(el);
        const badan = el.querySelector('tbody');
        el.querySelectorAll('th.kp-ket').forEach(function (th) { th.addEventListener('click', function () { u.showNotif(th.dataset.ket); }); });
        st.dataProduk.concat(null).forEach(function (p) {
            const tr = document.createElement('tr');
            const baru = p && batchBaru(p, peta);
            if (!p) tr.className = 'baris-baru';
            tr.innerHTML = p
                ? '<td>' + u.ikonHTML(p.nama) + '</td><td title="Stok"' + (stok[p.nama] < 0 ? ' class="stok-minus"' : '') + '>' + (stok[p.nama] || 0) + '</td><td title="Default titipan">' + angkaAtauStrip(titip[p.nama]) +
                    '</td><td title="Titipan aktif">' + angkaAtauStrip(aktif[p.nama]) + '</td><td title="Order">' + angkaAtauStrip(order[p.nama]) + '</td><td>' +
                    (baru ? '<span class="dot-batch merah tanda-baru" role="button" title="Batch baru ' + u.escapeHtml(baru) + ', ketuk untuk memulai" aria-label="Ada batch baru"></span>'
                          : '<span class="dot-batch hijau" title="Batch ' + u.escapeHtml(formatBatch(p.batch)) + '"></span>') + '</td>'
                : '<td>+</td><td></td><td></td><td></td><td></td><td></td>';
            tr.addEventListener('click', function () { bukaFormProduk(tr, p); });
            if (baru) tr.querySelector('.tanda-baru').addEventListener('click', function (e) {
                e.stopPropagation();
                const sudah = tr.nextElementSibling && tr.nextElementSibling.classList.contains('form-row');
                badan.querySelectorAll('.form-row').forEach(function (f) { f.remove(); });
                if (sudah) return;
                const d = document.createElement('tr');
                d.className = 'form-row';
                d.innerHTML = '<td colspan="6"><div class="form-wrapper"><div class="form-inner">' +
                    '<div>Ada batch baru untuk <b>' + u.escapeHtml(p.nama) + '</b> (' + u.escapeHtml(p.bahan) + '): <b>' +
                    u.escapeHtml(baru) + '</b>. Tutup batch ' + u.escapeHtml(formatBatch(p.batch)) + ' dan mulai batch baru?</div>' +
                    '<div class="form-actions"><button class="btn-batal">Tidak</button><button class="btn-simpan">Ya</button></div>' +
                    '</div></div></td>';
                tr.after(d);
                requestAnimationFrame(function () { d.classList.add('open'); });
                d.querySelector('.btn-batal').addEventListener('click', function () { d.remove(); });
                d.querySelector('.btn-simpan').addEventListener('click', function () {
                    d.remove();
                    bukaFormProduk(tr, p, baru);
                });
            });
            badan.appendChild(tr);
        });
    }

    function tampilWaktu(waktu) {
        const d = new Date(waktu);
        return u.tanggalDMY(d) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }

    function hariLokal(waktu) {
        const d = new Date(waktu);
        return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    }

    function kunciProduksi(produk, lini, batch, waktu) {
        return [produk, lini || '', batch || '', hariLokal(waktu)].join('\u0001');
    }

    async function renderRiwayatProduksi(el) {
        const hasil = await Promise.all([
            dbApi.ambilSemua('produksiLog'),
            dbApi.ambilSemua('penjualan')
        ]);
        const terjualPerProduk = {};
        hasil[1].forEach(function (r) {
            const produk = u.cariProduk(r.produk);
            const lini = produk ? produk.bahan : '';
            const batch = r.batch ? formatBatch(r.batch) : '';
            const kunci = kunciProduksi(r.produk, lini, batch, r.waktu);
            terjualPerProduk[kunci] = (terjualPerProduk[kunci] || 0) + (Number(r.laku) || 0);
        });
        const riwayat = hasil[0].sort(function (a, b) {
            return b.waktu.localeCompare(a.waktu);
        });
        el.innerHTML = '<div class="kepala-halaman"><span>Riwayat Produksi</span><div class="aksi-kepala">' + tombolRiwayat(true) + '</div></div>' +
            '<table class="tabel-riwayat-produksi"><thead><tr><th>Waktu</th><th>Produk</th><th>QTY</th><th>Terjual</th></tr></thead><tbody></tbody></table>';
        pasangTombolRiwayat(el);
        const badan = el.querySelector('tbody');

        // Baris isian, untuk catatan baru (lama = null) atau edit. Disimpan saat jenisnya dipilih.
        function bukaIsian(lama, sebelum) {
            if (badan.querySelector('.baris-input-produksi')) {
                u.showNotif('Simpan atau batalkan isian yang terbuka dulu');
                return;
            }
            const waktu = lama ? lama.waktu : new Date().toISOString();
            const nama = st.dataProduk.map(function (p) { return p.nama; });
            if (lama && nama.indexOf(lama.produk) < 0) nama.push(lama.produk);
            const baris = document.createElement('tr');
            baris.className = 'baris-input-produksi';
            baris.innerHTML = '<td>' + u.escapeHtml(tampilWaktu(waktu)) + '</td><td><select class="pilih-produk-produksi" aria-label="Produk"><option value="">Pilih produk</option>' +
                nama.map(function (n) { return '<option value="' + u.escapeHtml(n) + '">' + u.escapeHtml(n) + '</option>'; }).join('') +
                '</select></td><td><input class="qty-produksi" aria-label="QTY" type="number" min="0" step="any" inputmode="decimal"></td><td class="terjual-produksi">0</td>';
            const aksi = document.createElement('tr');
            aksi.className = 'aksi-produksi';
            aksi.innerHTML = '<td colspan="4"><div class="pilihan-produksi">' +
                '<button type="button" data-jenis="produksi" hidden>+ Produksi</button>' +
                '<button type="button" data-jenis="rusak" hidden>&minus; Sisih</button>' +
                '<button type="button" class="btn-batal">Batal</button></div></td>';
            badan.insertBefore(baris, sebelum);
            badan.insertBefore(aksi, sebelum);
            const pilih = baris.querySelector('.pilih-produk-produksi');
            const qty = baris.querySelector('.qty-produksi');
            const tombolJenis = Array.prototype.slice.call(aksi.querySelectorAll('[data-jenis]'));
            if (lama) {
                baris.dataset.id = lama.id;
                pilih.value = lama.produk;
                qty.value = lama.qty;
                tombolJenis.forEach(function (t) {
                    t.classList.toggle('terpilih', t.dataset.jenis === (lama.jenis || 'produksi'));
                });
            }

            // lini dan batch: milik catatan lama bila produknya tetap, selain itu milik produk saat ini
            function asal() {
                if (lama && pilih.value === lama.produk) return { lini: lama.lini, batch: lama.batch };
                const p = st.dataProduk.find(function (x) { return x.nama === pilih.value; });
                return p ? { lini: p.bahan || '', batch: p.batch ? formatBatch(p.batch) : '' } : null;
            }
            function segarkan() {
                const a = asal();
                baris.querySelector('.terjual-produksi').textContent =
                    a ? String(terjualPerProduk[kunciProduksi(pilih.value, a.lini, a.batch, waktu)] || 0) : '0';
                const terisi = !!a && qty.value !== '';
                tombolJenis.forEach(function (t) { t.hidden = !terisi; });
            }
            pilih.addEventListener('change', segarkan);
            qty.addEventListener('input', segarkan);
            aksi.querySelector('.btn-batal').addEventListener('click', function () { renderRiwayatProduksi(el); });
            tombolJenis.forEach(function (tombol) {
                tombol.addEventListener('click', async function () {
                    const a = asal();
                    const jumlah = Number(qty.value);
                    if (!a) return;
                    if (!Number.isFinite(jumlah) || jumlah <= 0) {
                        u.showNotif('QTY harus lebih dari nol');
                        return;
                    }
                    const tombolSemua = aksi.querySelectorAll('button');
                    tombolSemua.forEach(function (t) { t.disabled = true; });
                    const catatan = {
                        waktu: waktu,
                        produk: pilih.value,
                        lini: a.lini,
                        batch: a.batch,
                        qty: jumlah,
                        jenis: tombol.dataset.jenis
                    };
                    if (lama) catatan.id = lama.id;
                    try {
                        await dbApi.simpanProduksiLog(catatan);
                        await renderRiwayatProduksi(el);
                        u.showNotif(catatan.jenis === 'rusak' ? 'Produk disisih dicatat' : 'Riwayat produksi disimpan');
                    } catch (err) {
                        console.error(err);
                        tombolSemua.forEach(function (t) { t.disabled = false; });
                        u.showNotif('Gagal menyimpan riwayat produksi');
                    }
                });
            });
            segarkan();
            (lama ? qty : pilih).focus();
        }

        riwayat.forEach(function (r) {
            const rusak = r.jenis === 'rusak';
            const tr = document.createElement('tr');
            tr.className = 'baris-produksi' + (rusak ? ' baris-rusak' : '');
            tr.title = 'Ketuk untuk mengedit';
            const kunci = kunciProduksi(r.produk, r.lini, r.batch, r.waktu);
            tr.innerHTML = '<td>' + u.escapeHtml(tampilWaktu(r.waktu)) + '</td><td>' + u.ikonHTML(r.produk) +
                '</td><td>' + (rusak ? '&minus;' : '') + u.escapeHtml(String(r.qty)) + '</td><td>' +
                u.escapeHtml(rusak ? 'Disisih' : String(terjualPerProduk[kunci] || 0)) + '</td>';
            tr.addEventListener('click', function () {
                bukaIsian(r, tr);
                if (badan.querySelector('.baris-input-produksi[data-id="' + r.id + '"]')) tr.hidden = true;
            });
            badan.appendChild(tr);
        });

        const tambah = document.createElement('tr');
        tambah.className = 'baris-baru baris-tambah-produksi';
        tambah.innerHTML = '<td colspan="4">+</td>';
        tambah.setAttribute('aria-label', 'Tambah riwayat produksi');
        tambah.addEventListener('click', function () { bukaIsian(null, tambah); });
        badan.appendChild(tambah);
    }

    // Produk sudah terpakai bila ada di titipan berjalan atau riwayat penjualan
    async function produkTerpakai(nama) {
        if (st.dataMitra.concat(st.dataPelanggan).some(function (m) {
            return (m.Titipan || []).some(function (t) { return t.nama === nama; });
        })) return true;
        const catatan = await dbApi.ambilSemua('produksiLog');
        if (catatan.some(function (r) { return r.produk === nama; })) return true;
        const jual = await dbApi.ambilSemua('penjualan');
        if (jual.some(function (r) { return r.produk === nama; })) return true;
        const rekap = await dbApi.ambilSemua('rekap');
        return rekap.some(function (r) { return r.jurnal.some(function (j) { return j.L.some(function (x) { return x.p === nama; }); }); });
    }

    function bukaFormProduk(tr, p, batchAwal) {
        const sudah = tr.nextElementSibling && tr.nextElementSibling.classList.contains('form-row');
        tr.parentNode.querySelectorAll('.form-row').forEach(function (f) { f.remove(); });
        if (sudah) return;
        Promise.all([ambilBahan(), p ? produkTerpakai(p.nama) : false]).then(function (hasil) {
            const peta = hasil[0], terpakai = hasil[1];
            tr.parentNode.querySelectorAll('.form-row').forEach(function (f) { f.remove(); });
            if (p && p.bahan && !peta[p.bahan.toLowerCase()]) peta[p.bahan.toLowerCase()] = { nama: p.bahan, batch: [formatBatch(p.batch)] };
            bangunFormProduk(tr, p, batchAwal, peta, terpakai);
        });
    }

    function bangunFormProduk(tr, p, batchAwal, peta, terpakai) {
        // satu baris formulir: label di kiri, isian di kanan
        function baris(label, isi) {
            return '<div class="baris-isi"><div class="sel-label">' + label + '</div><div class="sel-isi">' + isi + '</div></div>';
        }
        function isian(kelas, label, nilai, atribut) {
            return baris(label, '<input class="input-mitra ' + kelas + '" value="' +
                u.escapeHtml(nilai == null ? '' : nilai) + '" ' + (atribut || '') + '>');
        }
        const angka = 'type="number" min="0" inputmode="numeric"';
        const namaBahan = Object.keys(peta).map(function (k) { return peta[k].nama; }).sort();
        const bahan0 = p && p.bahan || '';
        const f = document.createElement('tr');
        f.className = 'form-row';
        f.innerHTML = '<td colspan="6"><div class="form-wrapper"><div class="form-inner">' +
            (p ? '<div>Kode: ' + u.escapeHtml(p.kode) + '</div>' : '') +
            '<div class="tabel-isi">' +
            isian('isi-produk', 'Produk', p && p.nama, terpakai ? 'readonly title="Sudah terpakai, tidak bisa diganti"' : 'type="text"') +
            isian('isi-satuan', 'Satuan', p && p.satuan, 'type="text"') +
            isian('isi-singkatan', 'Ikon', p && p.singkatan, 'type="text" maxlength="4" placeholder="otomatis" title="Singkatan di ikon. Kosong = otomatis dari huruf pertama tiap kata"') +
            baris('Lini', '<select class="input-mitra isi-bahan" title="Dari Pengeluaran"><option value="">—</option>' +
                namaBahan.map(function (n) { return '<option value="' + u.escapeHtml(n) + '"' + (n === bahan0 ? ' selected' : '') + '>' + u.escapeHtml(n) + '</option>'; }).join('') +
                '</select>') +
            baris('Batch', '<select class="input-mitra isi-batch"></select>') +
            isian('isi-kulak', 'HPP est.', p && p.hargaKulak, angka + ' title="HPP estimasi per satuan jual (opsional). Membebani HPP tiap penjualan sebelum batch ditutup; dikoreksi saat batch ditutup." placeholder="per satuan"') +
            isian('isi-titip', 'Harga titip', p && p.hargaTitip, angka + ' title="Harga titip/diskon/reseller"') +
            isian('isi-jual', 'Harga jual', p && p.hargaJual, angka + ' title="Harga jual"') +
            '</div>' +
            '<div class="form-actions"><button class="btn-batal">Batal</button>' +
            '<button class="btn-simpan">Simpan</button></div></div></div></td>';
        tr.after(f);
        requestAnimationFrame(function () {
            f.classList.add('open');
            if (!p) {
                const wrapper = f.querySelector('.form-wrapper');
                wrapper.addEventListener('transitionend', function aturGulir(e) {
                    if (e.propertyName !== 'max-height') return;
                    wrapper.removeEventListener('transitionend', aturGulir);
                    const header = document.querySelector('#halProduksi .kepala-halaman');
                    const top = window.scrollY + f.getBoundingClientRect().top - header.offsetHeight - 8;
                    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
                });
                const isi = f.querySelector('.isi-produk');
                if (isi) isi.focus({ preventScroll: true });
            }
        });

        const selBahan = f.querySelector('.isi-bahan');
        const selBatch = f.querySelector('.isi-batch');
        u.kombo(selBahan, { placeholder: 'Pilih bahan' });
        u.kombo(selBatch, { placeholder: 'Pilih batch' });
        function isiBatch(pilih) {
            const b = peta[selBahan.value.toLowerCase()];
            if (!b) {
                const lama = p ? p.batch : u.hariIni();
                selBatch.innerHTML = '<option value="' + u.escapeHtml(lama) + '">' + u.escapeHtml(formatBatch(lama)) + '</option>';
                selBatch.disabled = true;
                return;
            }
            selBatch.disabled = false;
            selBatch.innerHTML = b.batch.map(function (x) { return '<option value="' + u.escapeHtml(x) + '">' + u.escapeHtml(x) + '</option>'; }).join('');
            selBatch.value = b.batch.indexOf(formatBatch(pilih || '')) >= 0 ? formatBatch(pilih) : b.batch[0];
        }
        isiBatch(batchAwal || (p && p.batch));
        selBahan.addEventListener('change', function () { isiBatch(); });

        f.querySelector('.btn-batal').addEventListener('click', function () { f.remove(); });
        f.querySelector('.btn-simpan').addEventListener('click', async function () {
            const ambil = function (k) { return f.querySelector('.' + k).value.trim(); };
            const nama = ambil('isi-produk');
            const ganti = !p || nama !== p.nama;
            if (ganti && !/[a-z]/i.test(nama)) { u.showNotif('Nama produk wajib diisi'); return; }
            if (ganti && st.dataProduk.some(function (x) { return x !== p && x.nama.toLowerCase() === nama.toLowerCase(); })) {
                u.showNotif('Produk sudah ada'); return;
            }
            if (ambil('isi-titip') === '' || ambil('isi-jual') === '') { u.showNotif('Harga titip dan jual wajib diisi'); return; }
            if (!ambil('isi-satuan')) { u.showNotif('Satuan wajib diisi'); return; }
            const batch = selBatch.value;
            const baru = denganRiwayatBatch(Object.assign({}, p || { kode: buatKode(nama) }, {
                nama: nama,
                bahan: selBahan.value,
                batch: batch,
                hargaKulak: ambil('isi-kulak') === '' ? null : Number(ambil('isi-kulak')),
                hargaTitip: Number(ambil('isi-titip')),
                hargaJual: Number(ambil('isi-jual')),
                satuan: ambil('isi-satuan'),
                singkatan: ambil('isi-singkatan').toUpperCase()
            }));
            try {
                await dbApi.simpanProduk(baru, p && p.nama);
                if (p && p.nama !== nama) {
                    // default titipan mitra ikut nama baru
                    const terdampak = st.dataMitra.concat(st.dataPelanggan).filter(function (m) { return u.defaultItems(m).some(function (x) { return x.nama === p.nama; }); });
                    for (const m of terdampak) {
                        u.setDefaultItems(m, u.defaultItems(m).map(function (x) { return { nama: x.nama === p.nama ? nama : x.nama, qty: x.qty }; }));
                        await dbApi.dbPut(m);
                    }
                }
                renderProduksi();
                cekBatchBaru();
                u.showNotif('Produk disimpan');
            } catch (err) { console.error(err); u.showNotif('Gagal menyimpan'); }
        });
    }

    App.produksi = {
        renderProduksi: renderProduksi,
        cekBatchBaru: cekBatchBaru
    };
})();
