(function () {
    const st = App.state;
    const u = App.utils;
    const dbApi = App.db;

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
        const peta = await ambilBahan();
        // Order: jumlah semua order yang belum jadi nota + default titipan para mitra, per produk
        const order = {}, titip = {};
        (await dbApi.ambilSemua('order')).forEach(function (o) {
            o.items.forEach(function (x) { order[x.produk] = (order[x.produk] || 0) + x.qty; });
        });
        // DT: jumlah default titipan semua mitra, per produk
        st.dataMitra.forEach(function (m) {
            u.defaultItems(m).forEach(function (x) { titip[x.nama] = (titip[x.nama] || 0) + x.qty; });
        });
        function angkaAtauStrip(n) { return n ? String(n) : '—'; }
        el.innerHTML = '<div class="kepala-halaman"><span>Catatan Produk</span></div><table class="tabel-produk"><thead><tr><th title="Ikon produk"></th><th title="Default titipan">DT</th><th title="Order">ORD</th><th title="Batch">BT</th></tr></thead><tbody></tbody></table>';
        const badan = el.querySelector('tbody');
        st.dataProduk.concat(null).forEach(function (p) {
            const tr = document.createElement('tr');
            const baru = p && batchBaru(p, peta);
            if (!p) tr.className = 'baris-baru';
            tr.innerHTML = p
                ? '<td>' + u.ikonHTML(p.nama) + '</td><td title="Default titipan">' + angkaAtauStrip(titip[p.nama]) +
                    '</td><td title="Order">' + angkaAtauStrip(order[p.nama]) + '</td><td>' +
                    (baru ? '<span class="dot-batch merah tanda-baru" role="button" title="Batch baru ' + u.escapeHtml(baru) + ', ketuk untuk memulai" aria-label="Ada batch baru"></span>'
                          : '<span class="dot-batch hijau" title="Batch ' + u.escapeHtml(formatBatch(p.batch)) + '"></span>') + '</td>'
                : '<td>+</td><td></td><td></td><td></td>';
            tr.addEventListener('click', function () { bukaFormProduk(tr, p); });
            if (baru) tr.querySelector('.tanda-baru').addEventListener('click', function (e) {
                e.stopPropagation();
                const sudah = tr.nextElementSibling && tr.nextElementSibling.classList.contains('form-row');
                badan.querySelectorAll('.form-row').forEach(function (f) { f.remove(); });
                if (sudah) return;
                const d = document.createElement('tr');
                d.className = 'form-row';
                d.innerHTML = '<td colspan="4"><div class="form-wrapper"><div class="form-inner">' +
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

    // Produk sudah terpakai bila ada di titipan berjalan atau riwayat penjualan
    async function produkTerpakai(nama) {
        if (st.dataMitra.concat(st.dataPelanggan).some(function (m) {
            return (m.Titipan || []).some(function (t) { return t.nama === nama; });
        })) return true;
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
        f.innerHTML = '<td colspan="4"><div class="form-wrapper"><div class="form-inner">' +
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
