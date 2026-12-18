(function () {
    const st = App.state;
    const u = App.utils;
    const dbApi = App.db;

    const ICON_RIWAYAT = '<svg viewBox="0 0 24 24" width="1.4em" height="1.4em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/></svg>';

    async function nomorNota() {
        const hasil = await Promise.all([dbApi.ambilSemua('penjualan'), dbApi.ambilSemua('kas')]);
        const hari = u.tanggalDMY(Date.now());
        const unik = new Set(hasil[0].concat(hasil[1])
            .filter(function (x) { return u.tanggalDMY(x.waktu) === hari; })
            .map(function (x) { return x.noTransaksi; }));
        return hari.replace(/-/g, '') + '-' + String(unik.size + 1).padStart(3, '0');
    }

    // Nota collapse, riwayat expand (dan sebaliknya)
    function lihatRiwayat(ya) {
        const el = document.getElementById('halJual');
        const nota = el.querySelector('.lipat-nota');
        const riwayat = el.querySelector('.lipat-riwayat');
        if (!nota || !riwayat) return;
        nota.classList.toggle('tutup', ya);
        riwayat.classList.toggle('tutup', !ya);
        el.classList.toggle('lihat-riwayat', ya);
    }
    const halJual = document.getElementById('halJual');
    // Di riwayat, swipe kembali ke nota
    u.swipeHorizontal(halJual, function () { return halJual.classList.contains('lihat-riwayat'); }, function () { lihatRiwayat(false); });

    // Nota yang belum disimpan tetap ada saat pindah halaman
    async function renderJual(baru, teksWA, nomorWA) {
        const el = document.getElementById('halJual');
        let nomor = '';
        try { nomor = await nomorNota(); } catch (err) { console.error(err); }
        if (!baru && el.firstChild) {
            el.querySelector('.no-nota').textContent = nomor;
            // produk dan pembeli yang baru dibuat sejak nota dibuka ikut masuk pilihan
            el.querySelectorAll('select.produk').forEach(function (sel) {
                const dipilih = sel.value;
                sel.innerHTML = '<option value=""></option>' + st.DAFTAR_PRODUK.map(function (n) {
                    return '<option value="' + u.escapeHtml(n) + '">' + u.escapeHtml(n) + '</option>'; }).join('');
                sel.value = dipilih;
            });
            const dlPembeli = el.querySelector('#daftarPembeli');
            if (dlPembeli) dlPembeli.innerHTML = st.dataMitra.concat(st.dataPelanggan).map(function (m) {
                return '<option value="' + u.escapeHtml(m.NamaMitra) + '">'; }).join('');
            el.segarkan();
            await App.riwayat.tampilRiwayat(el.querySelector('.riwayat-jual'), 'jual');
            return;
        }
        const semua = st.dataMitra.concat(st.dataPelanggan);
        el.classList.remove('lihat-riwayat');
        el.innerHTML = '<div class="kepala-halaman"><span>Nota Penjualan</span>' +
            '<div class="aksi-kepala"><button class="sort-btn btn-riwayat-jual" title="Riwayat" aria-label="Riwayat">' + ICON_RIWAYAT + '</button></div></div>' +
            '<div class="lipat lipat-nota"><div><div class="nota nota-jual"><button type="button" class="kepala-nota btn-nama-usaha" title="Ketuk untuk mengubah nama usaha" aria-label="Ubah nama usaha"></button>' +
            (teksWA ? '<a class="kirim-wa" target="_blank" rel="noopener" href="https://wa.me/' + nomorWA +
                '?text=' + encodeURIComponent(teksWA) + '">Kirim WA nota tadi</a>' : '') +
            '<div class="baris-data"><span>No</span><span class="no-nota">' + nomor + '</span></div>' +
            '<div class="baris-data"><span>Tgl</span><span>' + u.tanggalDMY(Date.now()) + '</span></div>' +
            '<div class="isian"><svg viewBox="0 0 24 24" width="8vw" height="8vw" style="flex:0 0 8vw" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6"/></svg>' +
            '<input class="pembeli" list="daftarPembeli" placeholder="Umum" aria-label="Pembeli" autocomplete="off">' +
            '<label class="reseller"><input type="checkbox" class="cek-reseller"> Reseller</label></div>' +
            '<datalist id="daftarPembeli">' + semua.map(function (m) { return '<option value="' + u.escapeHtml(m.NamaMitra) + '">'; }).join('') + '</datalist>' +
            '<table class="tabel-jual"><thead><tr><th class="k-qty">Qty</th><th>Produk</th><th class="k-jumlah">Jumlah</th></tr></thead></table>' +
            '<div class="baris-data tebal"><span>TOTAL</span><span class="total"></span></div>' +
            '<div class="info-lama"></div>' +
            '<label class="baris-utang"><input type="checkbox" class="cek-utang"> <span></span></label>' +
            '<div class="isian"><span>Bayar</span><input class="bayar" inputmode="numeric"></div>' +
            '<div class="baris-data tebal"><span class="label-kembali"></span><span class="kembali"></span></div>' +
            '<label class="isian simpan-deposit"><input type="checkbox" class="cek-deposit"> Simpan sebagai deposit</label>' +
            '<button type="button" class="hapus-order" hidden>Hapus order ini</button>' +
            '<div class="tombol-nota"><button class="aksi btn-batal">Batal</button><button class="aksi btn-order">Order</button><button class="aksi btn-simpan">Simpan</button></div></div></div></div>' +
            '<div class="lipat lipat-riwayat tutup"><div><div class="riwayat-jual"></div></div></div>';
        App.riwayat.tampilRiwayat(el.querySelector('.riwayat-jual'), 'jual').catch(function (err) { console.error(err); });

        const q = function (k) { return el.querySelector(k); };
        q('.btn-riwayat-jual').addEventListener('click', function () { lihatRiwayat(!el.classList.contains('lihat-riwayat')); });
        const namaUsaha = q('.btn-nama-usaha');
        namaUsaha.textContent = App.namaUsaha.ambil();
        namaUsaha.addEventListener('click', function () {
            const nama = prompt('Nama usaha:', App.namaUsaha.ambil());
            if (nama === null) return;
            try {
                if (!App.namaUsaha.simpan(nama)) { u.showNotif('Nama usaha tidak boleh kosong'); return; }
                namaUsaha.textContent = App.namaUsaha.ambil();
                u.showNotif('Nama usaha disimpan');
            } catch (err) {
                console.error(err);
                u.showNotif('Gagal menyimpan nama usaha');
            }
        });
        const daftar = q('.tabel-jual');
        let bayarManual = false;
        let ordId = null, ordWaktu = null;   // terisi bila nota ini berasal dari sebuah order

        function pembeli() {
            const nama = q('.pembeli').value.trim();
            const data = st.dataMitra.concat(st.dataPelanggan).find(function (m) { return m.NamaMitra.toLowerCase() === nama.toLowerCase(); });
            return { nama: nama, data: data, umum: !nama || nama.toLowerCase() === 'umum' };
        }
        function hargaBawaan() {
            return q('.cek-reseller').checked ? 'hargaTitip' : 'hargaJual';
        }
        function isiHarga(item) {
            const p = u.cariProduk(item.querySelector('.produk').value);
            item.dataset.harga = p ? p[hargaBawaan()] : 0;
        }
        function hitung() {
            let total = 0;
            daftar.querySelectorAll('.item-jual').forEach(function (it) {
                const sub = Number(it.querySelector('.jumlah-box').dataset.nilai) * Number(it.dataset.harga);
                const isi = it.querySelector('.produk').value !== '';
                it.querySelector('.subtotal').textContent = isi ? u.format(sub) : '';
                if (isi) total += sub;
            });
            const b = pembeli();
            const saldo = (!b.umum && b.data && b.data.Saldo) || 0;
            const cek = q('.cek-utang');
            q('.info-lama').textContent = saldo > 0 ? 'Deposit lama: ' + u.format(saldo) : '';
            cek.parentNode.hidden = saldo >= 0;
            cek.nextElementSibling.textContent = 'Bayar utang lama ' + u.format(Math.max(0, -saldo));
            const utangLama = saldo < 0 && cek.checked ? -saldo : 0;
            const tagihan = saldo > 0 ? Math.max(0, total - saldo) : total + utangLama;
            if (!bayarManual) q('.bayar').value = u.format(tagihan);
            const selisih = u.angkaDari(q('.bayar')) - tagihan;
            q('.total').textContent = u.format(total);
            q('.label-kembali').textContent = selisih < 0 ? 'Kurang' : 'Kembali';
            q('.kembali').textContent = u.format(selisih > 0 && q('.cek-deposit').checked && !b.umum ? 0 : Math.abs(selisih));
            q('.simpan-deposit').hidden = b.umum || selisih <= 0;
            return { total: total, saldo: saldo, tagihan: tagihan, selisih: selisih, utangLama: utangLama };
        }

        function tambahItem() {
            const item = document.createElement('tbody');
            item.className = 'item-jual kosong';
            item.innerHTML = '<tr><td class="k-qty"><div class="jumlah-box" data-nilai="1"><span class="nilai">1</span></div></td>' +
                '<td><select class="produk" aria-label="Produk"><option value=""></option>' + st.DAFTAR_PRODUK.map(function (n) {
                    return '<option value="' + u.escapeHtml(n) + '">' + u.escapeHtml(n) + '</option>'; }).join('') +
                '</select></td><td class="k-jumlah subtotal"></td></tr>';
            daftar.appendChild(item);
            const produk = item.querySelector('.produk');
            u.kombo(produk, { placeholder: 'Pilih produk' });
            function gantiProduk() {
                // pilihan kosong = hapus baris (kecuali baris terakhir)
                if (!produk.value && item !== daftar.lastElementChild) { item.remove(); hitung(); return; }
                item.classList.toggle('kosong', !produk.value);
                isiHarga(item);
                if (produk.value && item === daftar.lastElementChild) tambahItem();
                hitung();
            }
            produk.addEventListener('change', gantiProduk);
            u.setupSwipeQty(item.querySelector('.jumlah-box'));
            item.querySelector('.jumlah-box').addEventListener('ubah', hitung);
            hitung();
        }

        el.segarkan = hitung;
        q('.btn-batal').addEventListener('click', function () { renderJual(true); });

        // ---- Order: pesanan yang belum jadi nota. Tidak masuk penjualan/kas, jadi tidak masuk jurnal. ----
        el.muatOrder = function (o) {
            ordId = o.id; ordWaktu = o.waktu;
            q('.pembeli').value = o.namaMitra === 'Umum' ? '' : o.namaMitra;
            q('.cek-reseller').checked = !!o.reseller;
            q('.pembeli').dispatchEvent(new Event('input'));
            const hilang = [];
            o.items.forEach(function (x) {
                const baris = daftar.lastElementChild;
                const sel = baris.querySelector('.produk');
                sel.value = x.produk;
                if (sel.value !== x.produk) { hilang.push(x.produk); return; }
                sel.dispatchEvent(new Event('change'));
                baris.querySelector('.jumlah-box').setNilai(x.qty);
            });
            q('.hapus-order').hidden = false;
            hitung();
            u.showNotif(hilang.length ? 'Produk tidak ditemukan: ' + hilang.join(', ') : 'Order dimuat. Ubah bila perlu, lalu Simpan.');
        };
        q('.btn-order').addEventListener('click', async function (e) {
            const tombol = e.target;
            const b = pembeli();
            const items = Array.from(daftar.querySelectorAll('.item-jual:not(.kosong)')).map(function (it) {
                return { produk: it.querySelector('.produk').value, qty: Number(it.querySelector('.jumlah-box').dataset.nilai) };
            });
            if (!items.length) { u.showNotif('Tambahkan produk dulu'); return; }
            const rec = {
                waktu: ordWaktu || new Date().toISOString(),
                namaMitra: b.umum ? 'Umum' : (b.data ? b.data.NamaMitra : b.nama),
                mitraId: b.data ? b.data.id : null,
                reseller: q('.cek-reseller').checked,
                items: items
            };
            if (ordId != null) rec.id = ordId;
            tombol.disabled = true;
            try { await dbApi.simpanOrder(rec); }
            catch (err) { console.error(err); tombol.disabled = false; u.showNotif('Gagal menyimpan order'); return; }
            u.showNotif('Order disimpan');
            await renderJual(true);
        });
        q('.hapus-order').addEventListener('click', async function (e) {
            if (ordId == null) return;
            if (!await u.konfirmasi('Hapus order ini?')) return;
            e.target.disabled = true;
            try { await dbApi.hapusOrder(ordId); }
            catch (err) { console.error(err); e.target.disabled = false; u.showNotif('Gagal menghapus order'); return; }
            u.showNotif('Order dihapus');
            await renderJual(true);
        });
        u.kombo(q('.pembeli'));
        q('.pembeli').addEventListener('input', function () {
            q('.cek-utang').checked = false;
            q('.cek-deposit').checked = false;
            daftar.querySelectorAll('.item-jual').forEach(function (it) {
                isiHarga(it);
            });
            hitung();
        });
        q('.bayar').addEventListener('input', function (e) {
            bayarManual = e.target.value !== '';
            if (bayarManual) e.target.value = u.format(u.angkaDari(e.target));
            hitung();
        });
        q('.bayar').addEventListener('focus', function (e) { setTimeout(function () { e.target.select(); }, 0); });
        q('.cek-reseller').addEventListener('change', function () {
            daftar.querySelectorAll('.item-jual').forEach(isiHarga);
            hitung();
        });
        q('.cek-utang').addEventListener('change', hitung);
        q('.cek-deposit').addEventListener('change', hitung);

        q('.btn-simpan').addEventListener('click', async function (e) {
            const tombol = e.target;
            const h = hitung();
            const b = pembeli();
            const items = Array.from(daftar.querySelectorAll('.item-jual:not(.kosong)')).map(function (it) {
                const p = u.cariProduk(it.querySelector('.produk').value);
                const qty = Number(it.querySelector('.jumlah-box').dataset.nilai);
                const harga = Number(it.dataset.harga);
                // hargaTitip = harga satuan, nama field yang dipakai Riwayat
                return { produk: p.nama, batch: p.batch, laku: qty, hargaTitip: harga, subtotal: qty * harga, hppSatuan: u.hppSatuan(p.nama, p.batch) };
            });
            if (!items.length && !h.utangLama) { u.showNotif('Tambahkan produk dulu'); return; }
            if (b.umum && h.selisih < 0) { u.showNotif('Umum harus bayar lunas'); return; }
            const deposit = !b.umum && h.selisih > 0 && q('.cek-deposit').checked;
            const diterima = deposit || h.selisih < 0 ? u.angkaDari(q('.bayar')) : h.tagihan;
            const sesudah = b.umum ? 0 : h.saldo + diterima - h.total;
            tombol.disabled = true;
            let mitra = null, info;
            try {
                if (!b.umum) {
                    let data = b.data;
                    if (!data) {
                        data = { jenis: 'pelanggan', NamaMitra: b.nama, NoUrut: 0, StatusTitip: false, Titipan: [], Saldo: 0 };
                        data.id = await dbApi.dbPut(data);
                        st.dataPelanggan.push(data);
                    }
                    mitra = Object.assign({}, data, { Saldo: sesudah });
                }
                info = {
                    noTransaksi: Date.now(), waktu: new Date().toISOString(), sumber: 'jual',
                    mitraId: mitra ? mitra.id : null, namaMitra: mitra ? mitra.NamaMitra : 'Umum',
                    saldoSebelum: h.saldo, saldoSesudah: sesudah
                };
                const kas = diterima > 0 ? [Object.assign({ jenis: 'masuk', jumlah: diterima }, info)] : [];
                await dbApi.simpanTransaksi(mitra, items.map(function (x) { return Object.assign({}, info, x); }), kas, ordId);
            } catch (err) {
                console.error(err);
                tombol.disabled = false;
                u.showNotif('Gagal menyimpan');
                return;
            }
            if (mitra) Object.assign(u.getMitraById(mitra.id), mitra);
            App.titipan.renderTable();
            const nomor = ((mitra && mitra.NomorWA) || '').replace(/\D/g, '').replace(/^0/, '62');
            const teks = ['*' + App.namaUsaha.ambil() + '*', 'No: ' + q('.no-nota').textContent, 'Tgl: ' + u.tanggalDMY(info.waktu),
                'Pembeli: ' + info.namaMitra, '--------------------']
                .concat(items.map(function (x) { return x.produk + '\n' + x.laku + ' × ' + u.format(x.hargaTitip) + ' = ' + u.format(x.subtotal); }),
                    ['--------------------', 'Total: ' + u.format(h.total)],
                    h.saldo ? [(h.saldo < 0 ? '*Utang lama: ' + u.format(-h.saldo) + '*' : 'Deposit lama: ' + u.format(h.saldo))] : [],
                    ['Terima: ' + u.format(diterima),
                     sesudah < 0 ? '*Sisa utang: ' + u.format(-sesudah) + '*' : sesudah > 0 ? 'Sisa deposit: ' + u.format(sesudah) : 'LUNAS'])
                .join('\n');
            u.showNotif('Nota disimpan');
            // nomor kosong: WhatsApp meminta memilih kontak
            await renderJual(true, teks, nomor);
        });
        tambahItem();
    }

    // dari Riwayat: buka nota baru berisi order itu
    async function bukaOrder(o) {
        await renderJual(true);
        document.getElementById('halJual').muatOrder(o);
    }

    App.jual = {
        renderJual: renderJual,
        bukaOrder: bukaOrder
    };
})();
