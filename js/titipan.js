(function () {
    const st = App.state;
    const u = App.utils;
    const dbApi = App.db;

    const tbody = document.getElementById('tbody');

    /* =========================================================
       RENDER TABEL
       ========================================================= */
    function ringkasanTitipan(m) {
        if (!m.Titipan || m.Titipan.length === 0) return '—';
        return m.Titipan.map(function (t) {
            return t.nama + ' ×' + t.qty;
        }).join(', ');
    }

    // Kolom kedua: titipan berjalan; bila tidak ada, default produk dan jumlahnya (abu-abu)
    function keteranganHTML(m) {
        if (m.Titipan && m.Titipan.length) return u.ringkasIkon(m.Titipan.map(function (t) { return { nama: t.nama, qty: t.qty }; }));
        if (u.defaultItems(m).length) return '<span class="default-titip">' + u.ringkasIkon(u.defaultItems(m)) + '</span>';
        return '—';
    }

    // Saldo negatif = utang, positif = deposit
    function warnaiNama(tr, m) {
        const el = tr.querySelector('.nama-teks');
        el.classList.toggle('utang', m.Saldo < 0);
        el.classList.toggle('deposit', m.Saldo > 0);
    }

    function renderTable() {
        tbody.innerHTML = '';
        st.dataMitra.forEach(function (m) {
            const tr = document.createElement('tr');
            tr.dataset.id = m.id;
            tr.dataset.no = m.NoUrut;
            if (m.StatusTitip) tr.classList.add('nitip');
            tr.innerHTML =
                '<td><span class="nama-teks">' + u.escapeHtml(m.NamaMitra) + '</span></td>' +
                '<td><div class="keterangan-teks">' + keteranganHTML(m) + '</div></td>';
            tbody.appendChild(tr);
            warnaiNama(tr, m);
            bindSwipe(tr);
            bindStatus(tr);
        });
        tambahBarisBaru();
    }

    // Dipakai tombol + di header
    function tambahMitra() {
        closeAllForms();
        const tr = tbody.querySelector('.baris-baru');
        if (!tr) return;
        bukaFormMitra(tr, null, true);
    }

    /* ===== Baris kosong: input mitra baru ===== */
    function tambahBarisBaru() {
        const tr = document.createElement('tr');
        tr.className = 'baris-baru';
        tr.innerHTML = '<td>+</td><td></td>';
        tr.addEventListener('click', function () { bukaFormMitra(tr, null, true); });
        tbody.appendChild(tr);
    }

    // Dipakai untuk tambah (mitra kosong) dan ubah data mitra
    function bukaFormMitra(tr, mitra, gulirKeForm) {
        const berikut = tr.nextElementSibling;
        const sudahTerbuka = berikut && berikut.classList.contains('form-mitra');
        closeAllForms();
        if (sudahTerbuka) return;

        // satu baris formulir: label di kiri, isian di kanan
        function baris(label, isi) {
            return '<div class="baris-isi"><div class="sel-label">' + label + '</div><div class="sel-isi">' + isi + '</div></div>';
        }
        function isian(kelas, tipe, label, nilai, atribut) {
            return baris(label, '<input type="' + tipe + '" class="input-mitra ' + kelas + '" aria-label="' + label +
                '" value="' + u.escapeHtml(nilai == null ? '' : nilai) + '" autocomplete="off" ' + (atribut || '') + '>');
        }
        function opsiProduk(terpilih) {
            return '<option value="">—</option>' + st.DAFTAR_PRODUK.map(function (n) {
                return '<option value="' + u.escapeHtml(n) + '"' + (n === terpilih ? ' selected' : '') + '>' + u.escapeHtml(n) + '</option>';
            }).join('');
        }
        function barisDefault(t) {
            return '<div class="titip-baris">' +
                '<select class="input-mitra tb-produk" aria-label="Produk default">' + opsiProduk(t.nama) + '</select>' +
                '<input type="number" min="1" inputmode="numeric" class="input-mitra tb-qty" placeholder="qty" aria-label="Jumlah default" value="' + (t.qty || '') + '">' +
                '<button type="button" class="tb-hapus" aria-label="Hapus baris">×</button></div>';
        }
        function barisTitipan(t) {
            t = t || {};
            return '<div class="titip-baris" data-harga="' + (t.hargaTitip == null ? '' : t.hargaTitip) + '">' +
                '<select class="input-mitra tb-produk" aria-label="Produk">' + opsiProduk(t.nama) + '</select>' +
                '<input type="text" class="input-mitra tb-batch" placeholder="batch" aria-label="Batch" value="' + u.escapeHtml(t.batch || '') + '">' +
                '<input type="number" min="1" inputmode="numeric" class="input-mitra tb-qty" placeholder="qty" aria-label="Jumlah" value="' + (t.qty || '') + '">' +
                '<button type="button" class="tb-hapus" aria-label="Hapus baris">×</button></div>';
        }
        const formRow = document.createElement('tr');
        formRow.className = 'form-row form-mitra';
        const noUrut0 = mitra ? mitra.NoUrut : st.dataMitra.reduce(function (n, m) { return Math.max(n, m.NoUrut); }, 0) + 1;
        formRow.innerHTML =
            '<td colspan="2"><div class="form-wrapper"><div class="form-inner">' +
            '<div class="tabel-isi">' +
            isian('isi-no', 'number', 'No urut', noUrut0, 'min="1" inputmode="numeric"') +
            isian('isi-nama', 'text', 'Nama mitra', mitra && mitra.NamaMitra) +
            isian('isi-wa', 'tel', 'Nomor WA', mitra && mitra.NomorWA) +
            isian('isi-alamat', 'text', 'Alamat', mitra && mitra.Alamat) +
            baris('Default titip', '<div class="titip-daftar def-daftar">' +
                (mitra ? u.defaultItems(mitra) : (st.DAFTAR_PRODUK[0] ? [{ nama: st.DAFTAR_PRODUK[0], qty: 1 }] : [])).map(barisDefault).join('') +
                '</div><button type="button" class="tb-tambah def-tambah">+ Tambah</button>') +
            isian('isi-saldo', 'number', 'Saldo (− utang)', mitra ? (mitra.Saldo || 0) : 0, 'inputmode="numeric" title="Negatif = utang mitra, positif = deposit"') +
            baris('Titipan berjalan', '<div class="titip-daftar">' +
                ((mitra && mitra.Titipan) || []).map(barisTitipan).join('') +
                '</div><button type="button" class="tb-tambah">+ Tambah</button>') +
            '</div>' +
            '<div class="form-actions">' +
            '<button class="btn-batal">Batal</button>' +
            '<button class="btn-simpan">Simpan</button>' +
            '</div></div></div></td>';
        const daftarTitip = formRow.querySelector('.titip-daftar:not(.def-daftar)');
        const daftarDef = formRow.querySelector('.def-daftar');
        function pasangKombo() { formRow.querySelectorAll('select.tb-produk').forEach(function (sel) { if (!sel.komboAda) { sel.komboAda = true; u.kombo(sel, { placeholder: 'Produk' }); } }); }
        tr.after(formRow);
        pasangKombo();
        formRow.querySelector('.def-tambah').addEventListener('click', function () {
            daftarDef.insertAdjacentHTML('beforeend', barisDefault({}));
            pasangKombo();
        });
        daftarDef.addEventListener('click', function (e) {
            if (e.target.classList.contains('tb-hapus')) e.target.closest('.titip-baris').remove();
        });
        formRow.querySelector('.tb-tambah').addEventListener('click', function () {
            daftarTitip.insertAdjacentHTML('beforeend', barisTitipan());
            pasangKombo();
        });
        daftarTitip.addEventListener('click', function (e) {
            if (e.target.classList.contains('tb-hapus')) e.target.closest('.titip-baris').remove();
        });
        daftarTitip.addEventListener('change', function (e) {
            if (!e.target.classList.contains('tb-produk')) return;
            const b = e.target.closest('.titip-baris'), pr = u.cariProduk(e.target.value);
            if (pr) { b.querySelector('.tb-batch').value = pr.batch || ''; b.dataset.harga = pr.hargaTitip; }
        });
        requestAnimationFrame(function () {
            formRow.classList.add('open');
            if (gulirKeForm) {
                const wrapper = formRow.querySelector('.form-wrapper');
                wrapper.addEventListener('transitionend', function aturGulir(e) {
                    if (e.propertyName !== 'max-height') return;
                    wrapper.removeEventListener('transitionend', aturGulir);
                    const header = document.querySelector('#halPenjualan .kepala-halaman');
                    const top = window.scrollY + formRow.getBoundingClientRect().top - header.offsetHeight - 8;
                    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
                });
                const isi = formRow.querySelector('.isi-nama');
                if (isi) isi.focus({ preventScroll: true });
            }
        });

        formRow.querySelector('.btn-batal').addEventListener('click', function () { tutupForm(tr); });

        const simpan = formRow.querySelector('.btn-simpan');
        simpan.addEventListener('click', async function () {
            const nama = formRow.querySelector('.isi-nama').value.trim();
            if (!nama) { u.showNotif('Nama mitra wajib diisi'); return; }
            const kembar = st.dataMitra.concat(st.dataPelanggan).some(function (m) {
                return m !== mitra && m.NamaMitra.toLowerCase() === nama.toLowerCase();
            });
            if (kembar) { u.showNotif('Nama sudah ada'); return; }

            const titipan = [];
            const barisT = formRow.querySelectorAll('.titip-daftar:not(.def-daftar) .titip-baris');
            for (const b of barisT) {
                const nama = b.querySelector('.tb-produk').value;
                const qty = parseInt(b.querySelector('.tb-qty').value, 10);
                if (!nama && !b.querySelector('.tb-qty').value) continue;
                if (!nama) { u.showNotif('Titipan: produk wajib dipilih'); return; }
                if (!qty || qty < 1) { u.showNotif('Titipan: jumlah minimal 1'); return; }
                const pr = u.cariProduk(nama);
                const hg = b.dataset.harga;
                titipan.push({
                    nama: nama, qty: qty,
                    batch: b.querySelector('.tb-batch').value.trim() || (pr ? pr.batch : ''),
                    hargaTitip: hg !== '' && hg != null ? Number(hg) : (pr ? pr.hargaTitip : 0)
                });
            }
            const noUrut = parseInt(formRow.querySelector('.isi-no').value, 10);
            if (!noUrut || noUrut < 1) { u.showNotif('No urut minimal 1'); return; }
            const defaultBaru = [];
            for (const b of formRow.querySelectorAll('.def-daftar .titip-baris')) {
                const nama = b.querySelector('.tb-produk').value;
                const qtyTeks = b.querySelector('.tb-qty').value;
                if (!nama && !qtyTeks) continue;
                const qty = parseInt(qtyTeks, 10);
                if (!nama) { u.showNotif('Default: produk wajib dipilih'); return; }
                if (!qty || qty < 1) { u.showNotif('Default: jumlah minimal 1'); return; }
                const ada = defaultBaru.find(function (d) { return d.nama === nama; });
                if (ada) ada.qty += qty; else defaultBaru.push({ nama: nama, qty: qty });
            }
            const data = Object.assign({}, mitra || {}, {
                NoUrut: noUrut,
                NamaMitra: nama,
                NomorWA: formRow.querySelector('.isi-wa').value.trim(),
                Alamat: formRow.querySelector('.isi-alamat').value.trim(),
                Saldo: Number(formRow.querySelector('.isi-saldo').value) || 0,
                Titipan: titipan,
                StatusTitip: titipan.length > 0
            });
            u.setDefaultItems(data, defaultBaru);
            simpan.disabled = true;
            let id;
            try {
                id = await dbApi.simpanMitraLog(Object.assign({}, data), function (mid) {
                    return barisLogTitip(mid, data.NamaMitra, mitra ? mitra.Titipan : [], titipan);
                });
            } catch (err) {
                console.error(err);
                simpan.disabled = false;
                u.showNotif('Gagal menyimpan');
                return;
            }
            if (mitra) Object.assign(mitra, data);
            else st.dataMitra.push(Object.assign(data, { id: id }));
            sortByNo();
            u.showNotif(mitra ? 'Data mitra disimpan' : 'Mitra ditambahkan');
        });
    }

    async function reload() {
        const semua = await dbApi.dbGetAll();
        st.dataMitra = semua.filter(function (m) { return m.jenis !== 'pelanggan'; });
        st.dataPelanggan = semua.filter(function (m) { return m.jenis === 'pelanggan'; });
        st.dataMitra.sort(function (a, b) { return a.NoUrut - b.NoUrut; });
        renderTable();
    }

    /* =========================================================
       URUTAN (mengikuti NoUrut)
       ========================================================= */
    function sortByNo() {
        st.dataMitra.sort(function (a, b) { return a.NoUrut - b.NoUrut; });
        renderTable();
    }

    /* =========================================================
       FORM EXPAND
       ========================================================= */
    function closeAllForms() {
        tbody.querySelectorAll('.form-row').forEach(function (fr) { fr.remove(); });
    }

    // form titip yang dibiarkan terbuka: pilihan produk ikut produk yang baru dibuat
    function segarkanPilihanProduk() {
        tbody.querySelectorAll('.form-nitip select.input-produk').forEach(function (sel) {
            const dipilih = sel.value;
            sel.innerHTML = st.DAFTAR_PRODUK.map(function (p) {
                return '<option value="' + u.escapeHtml(p) + '">' + u.escapeHtml(p) + '</option>';
            }).join('');
            sel.value = dipilih;
        });
    }

    function bukaForm(tr) {
        closeAllForms();
        const id = Number(tr.dataset.id);
        const mitra = u.getMitraById(id);
        if (!mitra) return;

        const formRow = document.createElement('tr');
        formRow.className = 'form-row form-nitip';
        formRow.dataset.for = id;
        formRow.innerHTML =
            '<td colspan="2">' +
            '<div class="form-wrapper">' +
            '<div class="form-inner">' +
            '<div class="daftar-titipan"></div>' +
            '<div class="form-actions">' +
            '<button class="btn-tambah" title="Tambah titipan" aria-label="Tambah titipan">+</button>' +
            '<button class="btn-setdefault" title="Set default" aria-label="Set default"></button>' +
            '<button class="btn-batal">Batal</button>' +
            '<button class="btn-simpan">Simpan</button>' +
            '</div></div></div></td>';

        tr.after(formRow);
        requestAnimationFrame(function () { formRow.classList.add('open'); });

        const daftarEl = formRow.querySelector('.daftar-titipan');

        let initialTitipan;
        if (mitra.StatusTitip && mitra.Titipan && mitra.Titipan.length > 0) {
            initialTitipan = JSON.parse(JSON.stringify(mitra.Titipan));
        } else {
            initialTitipan = u.defaultItems(mitra).map(function (x) { return { nama: x.nama, qty: x.qty }; });
            if (!initialTitipan.length) initialTitipan = [{ nama: st.DAFTAR_PRODUK[0] || '', qty: 1 }];
        }

        initialTitipan.forEach(function (t) { tambahBarisTitipan(daftarEl, t); });

        formRow.querySelector('.btn-tambah').addEventListener('click', function () {
            tambahBarisTitipan(daftarEl, {
                nama: st.DAFTAR_PRODUK[0] || '',
                qty: 1
            });
        });

        formRow.querySelector('.btn-setdefault').addEventListener('click', async function () {
            const items = daftarEl.querySelectorAll('.titipan-item');
            if (items.length === 0) { u.showNotif('Belum ada titipan'); return; }
            const daftar = [];
            items.forEach(function (it) {
                const nama = it.querySelector('.input-produk').value;
                const qty = parseInt(it.querySelector('.jumlah-box').dataset.nilai, 10) || 1;
                if (!nama) return;
                const ada = daftar.find(function (d) { return d.nama === nama; });
                if (ada) ada.qty += qty; else daftar.push({ nama: nama, qty: qty });
            });
            if (!daftar.length) { u.showNotif('Pilih produk dulu'); return; }
            u.setDefaultItems(mitra, daftar);
            try {
                await dbApi.dbPut(mitra);
                u.showNotif('Default diset: ' + daftar.map(function (d) { return d.nama + ' ×' + d.qty; }).join(', '));
            } catch (err) {
                console.error(err);
                u.showNotif('Gagal set default');
            }
        });

        formRow.querySelector('.btn-batal').addEventListener('click', function () {
            tutupForm(tr);
        });

        formRow.querySelector('.btn-simpan').addEventListener('click', async function () {
            const hasil = kumpulkanTitipan(daftarEl, mitra.Titipan);
            if (!hasil.ok) { u.showNotif(hasil.msg); return; }

            const titipanLama = mitra.Titipan;
            mitra.Titipan = hasil.data;
            mitra.StatusTitip = true;

            try {
                await dbApi.simpanMitraLog(mitra, function (id) { return barisLogTitip(id, mitra.NamaMitra, titipanLama, hasil.data); });
            } catch (err) {
                console.error(err);
                u.showNotif('Gagal menyimpan');
                return;
            }

            tr.classList.add('nitip');
            tr.children[1].innerHTML = '<div class="keterangan-teks">' + keteranganHTML(mitra) + '</div>';
            tutupForm(tr);
            u.showNotif('Titipan disimpan');
        });
    }

    // Selisih titipan lama dan baru menjadi baris titipLog: tambah = 'titip', kurang = 'koreksi'
    function barisLogTitip(mitraId, namaMitra, lama, baru) {
        const peta = {};
        function ambil(t, tanda) {
            (t || []).forEach(function (x) {
                const k = x.nama + '\u0001' + (x.batch || '');
                if (!peta[k]) peta[k] = { produk: x.nama, batch: x.batch || '', d: 0 };
                peta[k].d += tanda * (Number(x.qty) || 0);
            });
        }
        ambil(lama, -1); ambil(baru, 1);
        const waktu = new Date().toISOString();
        return Object.keys(peta).filter(function (k) { return peta[k].d !== 0; }).map(function (k) {
            const r = peta[k];
            return { waktu: waktu, mitraId: mitraId, namaMitra: namaMitra, jenis: r.d > 0 ? 'titip' : 'koreksi', produk: r.produk, batch: r.batch, qty: r.d };
        });
    }

    function kumpulkanTitipan(daftarEl, lama) {
        const items = daftarEl.querySelectorAll('.titipan-item');
        if (items.length === 0) return { ok: false, msg: 'Minimal 1 titipan' };

        const data = [];
        for (const it of items) {
            const nama = it.querySelector('.input-produk').value;
            const qty = parseInt(it.querySelector('.jumlah-box').dataset.nilai, 10);

            if (!nama) return { ok: false, msg: 'Produk wajib dipilih' };
            if (!qty || qty < 1) return { ok: false, msg: 'Qty minimal 1' };

            const p = u.cariProduk(nama);
            const asal = it.dataset.produk === nama && it.dataset.batch;
            const batch = asal || (p ? p.batch : '');
            const sama = data.find(function (d) { return d.nama === nama && d.batch === batch; });
            if (sama) { sama.qty += qty; continue; }
            const dulu = (lama || []).find(function (t) { return t.nama === nama && t.batch === batch; });
            data.push({
                nama: nama,
                qty: qty,
                batch: batch,
                hargaTitip: dulu ? dulu.hargaTitip : (p ? p.hargaTitip : 0)
            });
        }
        return { ok: true, data: data };
    }

    function tutupForm(tr) {
        const formRow = tr.nextElementSibling;
        if (formRow && formRow.classList.contains('form-row')) {
            formRow.classList.remove('open');
            formRow.addEventListener('transitionend', function handler() {
                formRow.removeEventListener('transitionend', handler);
                if (formRow.parentNode) formRow.remove();
            });
        }
    }

    /* =========================================================
       BARIS TITIPAN DI FORM
       ========================================================= */
    function tambahBarisTitipan(daftarEl, init) {
        const item = document.createElement('div');
        item.className = 'titipan-item';
        item.dataset.batch = init.batch || '';
        item.dataset.produk = init.nama || '';

        const opsi = st.DAFTAR_PRODUK.map(function (p) {
            return '<option value="' + u.escapeHtml(p) + '"' + (p === init.nama ? ' selected' : '') + '>' + u.escapeHtml(p) + '</option>';
        }).join('');

        item.innerHTML =
            '<button class="btn-hapus-titipan" title="Hapus titipan">×</button>' +
            '<div class="row-line">' +
            '<div class="field"><select class="input-produk">' + opsi + '</select></div>' +
            '<div class="field field-qty">' +
            '<div class="jumlah-box" data-nilai="' + init.qty + '">' +
            '<span class="hint kiri">−</span>' +
            '<span class="nilai">' + init.qty + '</span>' +
            '<span class="hint kanan">+</span>' +
            '</div></div></div>';

        daftarEl.appendChild(item);
        u.kombo(item.querySelector('.input-produk'), { placeholder: 'Pilih produk' });

        item.querySelector('.btn-hapus-titipan').addEventListener('click', function () {
            item.remove();
        });

        u.setupSwipeQty(item.querySelector('.jumlah-box'));
    }

    /* =========================================================
       SWIPE BARIS
       ========================================================= */
    const SWIPE_THRESHOLD = 60;
    const MAX_OFFSET = 120;

    let sRow = null;
    let sStartX = 0, sStartY = 0;
    let sActive = false;
    let sHorizontal = null;

    function beginSwipe(row, x, y) {
        sRow = row;
        sStartX = x;
        sStartY = y;
        sActive = true;
        sHorizontal = null;
        sRow.style.transition = 'none';
    }

    function moveSwipe(x, y, e) {
        if (!sActive || !sRow) return;
        const dx = x - sStartX;
        const dy = y - sStartY;

        if (sHorizontal === null) {
            if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                sHorizontal = true;
                sRow.classList.add('swiping');
            } else if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) * 1.5) {
                sHorizontal = false;
                endSwipe();
                return;
            } else {
                return;
            }
        }
        if (!sHorizontal) return;
        if (e && e.cancelable) e.preventDefault();

        const offset = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, dx));
        sRow.style.transform = 'translateX(' + offset + 'px)';
    }

    function endSwipe() {
        if (!sActive || !sRow) return;
        sRow.style.transition = 'transform 0.2s ease, background-color 0.25s ease';
        sRow.style.transform = '';
        sRow.classList.remove('swiping');
        sActive = false;
        sHorizontal = null;
        sRow = null;
    }

    async function finishSwipe(x, y) {
        if (!sActive || !sRow) return;
        const dx = x - sStartX;
        const horizontal = sHorizontal === true;
        const row = sRow;

        row.style.transition = 'transform 0.2s ease, background-color 0.25s ease';
        row.style.transform = '';
        row.classList.remove('swiping');

        sActive = false;
        sHorizontal = null;
        sRow = null;

        if (horizontal && Math.abs(dx) >= SWIPE_THRESHOLD) {
            if (dx < 0) {
                bukaForm(row);
            } else {
                bukaFormAmbil(row);
            }
        }
    }

    /* =========================================================
       FORM AMBIL TITIPAN (RETUR)
       ========================================================= */
    function bukaFormAmbil(tr) {
        const mitra = u.getMitraById(Number(tr.dataset.id));
        if (!mitra || (!mitra.StatusTitip && !mitra.Saldo)) return;
        const hanyaSaldo = !mitra.StatusTitip;
        closeAllForms();

        const baris = mitra.Titipan.map(function (t) {
            return '<div class="titipan-item"><div class="row-line ambil-line">' +
                '<div class="field">' + u.ikonHTML(t.nama) + ' ' + u.escapeHtml(t.nama) + ' ×' + t.qty + '</div>' +
                '<div class="field field-qty"><label>Retur</label>' +
                '<div class="jumlah-box" data-nilai="0" data-min="0" data-max="' + t.qty + '">' +
                '<span class="hint kiri">−</span><span class="nilai">0</span><span class="hint kanan">+</span>' +
                '</div></div></div></div>';
        }).join('');

        const formRow = document.createElement('tr');
        formRow.className = 'form-row form-ambil';
        formRow.innerHTML =
            '<td colspan="2"><div class="form-wrapper"><div class="form-inner">' + baris +
            (hanyaSaldo ? '<div class="baris-utang' + (mitra.Saldo > 0 ? ' baris-deposit' : '') + '">' +
                (mitra.Saldo > 0 ? 'Deposit' : 'Utang') + ' Rp' + Math.abs(mitra.Saldo).toLocaleString('id-ID') + '</div>' : '') +
            (!hanyaSaldo && mitra.Saldo < 0 ? '<label class="baris-utang"><input type="checkbox" class="cek-utang"> Utang Rp' +
                (-mitra.Saldo).toLocaleString('id-ID') + '</label>' : '') +
            '<div class="titipan-item"><div class="field"><label>Total Tagihan (Rp)</label>' +
            '<input type="text" inputmode="numeric" class="input-tagihan"></div></div>' +
            '<div class="form-actions">' +
            '<button class="btn-batal">Batal</button>' +
            '<button class="btn-simpan">' + (hanyaSaldo ? 'Simpan' : 'Ambil') + '</button>' +
            '</div></div></div></td>';
        tr.after(formRow);
        requestAnimationFrame(function () { formRow.classList.add('open'); });

        const boxes = formRow.querySelectorAll('.jumlah-box');
        boxes.forEach(u.setupSwipeQty);

        const inputTagihan = formRow.querySelector('.input-tagihan');
        let totalTagihan = 0;
        const cekUtang = formRow.querySelector('.cek-utang');
        if (cekUtang) cekUtang.addEventListener('change', hitungTagihan);
        inputTagihan.addEventListener('focus', function () {
            setTimeout(function () { inputTagihan.select(); }, 0);
        });
        inputTagihan.addEventListener('click', function () { inputTagihan.select(); });
        function hitungTagihan() {
            const total = mitra.Titipan.reduce(function (jml, t, i) {
                const p = u.cariProduk(t.nama);
                const harga = t.hargaTitip != null ? t.hargaTitip : (p ? p.hargaTitip : 0);
                return jml + (t.qty - Number(boxes[i].dataset.nilai)) * harga;
            }, 0);
            totalTagihan = total;
            const saldo = mitra.Saldo || 0;
            let harusBayar = total;
            if (hanyaSaldo) harusBayar = Math.abs(saldo);
            else if (saldo > 0) harusBayar = Math.max(0, total - saldo);
            else if (cekUtang && cekUtang.checked) harusBayar = total - saldo;
            inputTagihan.value = harusBayar.toLocaleString('id-ID');
        }
        boxes.forEach(function (b) { b.addEventListener('ubah', hitungTagihan); });
        inputTagihan.addEventListener('input', function () {
            const angka = inputTagihan.value.replace(/\D/g, '');
            inputTagihan.value = angka ? Number(angka).toLocaleString('id-ID') : '';
        });
        hitungTagihan();

        formRow.querySelector('.btn-batal').addEventListener('click', function () { tutupForm(tr); });

        const btnAmbil = formRow.querySelector('.btn-simpan');
        btnAmbil.addEventListener('click', async function () {
            const tagihan = inputTagihan.value.replace(/\D/g, '');
            if (tagihan === '') { u.showNotif('Total tagihan wajib diisi'); return; }
            const depositKembali = hanyaSaldo && mitra.Saldo > 0;
            if (depositKembali && Number(tagihan) > mitra.Saldo) { u.showNotif('Melebihi deposit'); return; }
            btnAmbil.disabled = true;
            const items = mitra.Titipan.map(function (t, i) {
                const retur = Number(boxes[i].dataset.nilai);
                const p = u.cariProduk(t.nama);
                const harga = t.hargaTitip != null ? t.hargaTitip : (p ? p.hargaTitip : 0);
                return { produk: t.nama, batch: t.batch, laku: t.qty - retur, hargaTitip: harga, subtotal: (t.qty - retur) * harga, hppSatuan: u.hppSatuan(t.nama, t.batch) };
            });
            const baru = Object.assign({}, mitra, {
                StatusTitip: false,
                Titipan: [],
                Saldo: depositKembali ? mitra.Saldo - Number(tagihan)
                    : (mitra.Saldo || 0) + Number(tagihan) - totalTagihan
            });
            try {
                const info = {
                    noTransaksi: Date.now(), waktu: new Date().toISOString(), mitraId: mitra.id, namaMitra: mitra.NamaMitra,
                    saldoSebelum: mitra.Saldo || 0, saldoSesudah: baru.Saldo
                };
                const penjualan = items.filter(function (r) { return r.laku > 0; })
                    .map(function (r) { return Object.assign({}, info, r); });
                const kas = Number(tagihan) > 0 ? [Object.assign({}, info, {
                    jenis: depositKembali ? 'keluar' : 'masuk',
                    jumlah: Number(tagihan),
                    saldoSebelum: mitra.Saldo || 0,
                    saldoSesudah: baru.Saldo
                })] : [];
                const waktuLog = info.waktu;
                const logRetur = mitra.Titipan.map(function (t, i) {
                    return { waktu: waktuLog, mitraId: mitra.id, namaMitra: mitra.NamaMitra, jenis: 'retur', produk: t.nama, batch: t.batch || '', qty: Number(boxes[i].dataset.nilai) };
                }).filter(function (r) { return r.qty > 0; });
                await dbApi.simpanTransaksi(baru, penjualan, kas, undefined, logRetur);
            } catch (err) {
                console.error(err);
                btnAmbil.disabled = false;
                u.showNotif('Gagal mengambil titipan');
                return;
            }
            Object.assign(mitra, baru);
            tr.classList.remove('nitip');
            warnaiNama(tr, mitra);
            tr.children[1].innerHTML = '<div class="keterangan-teks">' + keteranganHTML(mitra) + '</div>';
            tutupForm(tr);
            u.showNotif(hanyaSaldo ? 'Saldo diperbarui' : 'Titipan diambil');
        });
    }

    /* ===== Data mitra (ketuk nama) ===== */
    function bindStatus(tr) {
        const nama = tr.querySelector('.nama-teks');
        let x = 0, y = 0;
        nama.addEventListener('pointerdown', function (e) { x = e.clientX; y = e.clientY; });
        nama.addEventListener('click', function (e) {
            if (Math.abs(e.clientX - x) > 10 || Math.abs(e.clientY - y) > 10) return; // itu swipe
            if (Date.now() - lastDragAt < 400) return; // lepas dari pindah baris
            const mitra = u.getMitraById(Number(tr.dataset.id));
            if (mitra) bukaFormMitra(tr, mitra);
        });
    }

    function bindSwipe(row) {
        row.addEventListener('touchstart', function (e) {
            const t = e.touches[0];
            beginSwipe(row, t.clientX, t.clientY);
            lpBegin(row, t.clientX, t.clientY, false);
        }, { passive: true });

        row.addEventListener('touchmove', function (e) {
            const t = e.touches[0];
            if (dRow) { e.preventDefault(); dragMove(t.clientY); return; }
            lpMoved(t.clientX, t.clientY);
            if (!sActive || sRow !== row) return;
            moveSwipe(t.clientX, t.clientY, e);
        }, { passive: false });

        row.addEventListener('touchend', function (e) {
            if (dRow) { e.preventDefault(); dragEnd(); return; }
            lpCancel();
            if (!sActive || sRow !== row) return;
            const t = e.changedTouches[0];
            finishSwipe(t.clientX, t.clientY);
        });

        row.addEventListener('touchcancel', function () {
            if (dRow) dragEnd();
            lpCancel();
            if (sRow === row) endSwipe();
        });

        row.addEventListener('mousedown', function (e) {
            if (e.button !== 0) return;
            beginSwipe(row, e.clientX, e.clientY);
            lpBegin(row, e.clientX, e.clientY, true);
            e.preventDefault();
        });

        row.addEventListener('mousemove', function (e) {
            lpMoved(e.clientX, e.clientY);
            if (!sActive || sRow !== row) return;
            moveSwipe(e.clientX, e.clientY, e);
        });

        row.addEventListener('mouseup', function (e) {
            lpCancel();
            if (!sActive || sRow !== row) return;
            finishSwipe(e.clientX, e.clientY);
        });

        row.addEventListener('mouseleave', function () {
            if (sRow === row && sActive) endSwipe();
        });
    }

    /* =========================================================
       PINDAH BARIS: tekan lama, geser atas/bawah, lepas
       ========================================================= */
    const LONG_PRESS_MS = 450;
    let dRow = null;
    let snapshotNo = null;
    let lpTimer = null;
    let lpStartX = 0, lpStartY = 0;
    let lastDragAt = 0;

    function lpCancel() {
        clearTimeout(lpTimer);
        lpTimer = null;
    }

    function lpBegin(row, x, y, mouse) {
        lpCancel();
        lpStartX = x;
        lpStartY = y;
        lpTimer = setTimeout(function () { dragStart(row, mouse); }, LONG_PRESS_MS);
    }

    function lpMoved(x, y) {
        if (lpTimer && (Math.abs(x - lpStartX) > 10 || Math.abs(y - lpStartY) > 10)) lpCancel();
    }

    function onDocMouseMove(e) { dragMove(e.clientY); }
    function onDocMouseUp() {
        document.removeEventListener('mousemove', onDocMouseMove);
        document.removeEventListener('mouseup', onDocMouseUp);
        dragEnd();
    }

    function dragStart(row, mouse) {
        lpCancel();
        endSwipe();
        dRow = row;
        row.classList.add('dragging');
        snapshotNo = st.dataMitra.map(function (m) { return { id: m.id, no: m.NoUrut }; });
        if (navigator.vibrate) navigator.vibrate(30);
        if (mouse) {
            document.addEventListener('mousemove', onDocMouseMove);
            document.addEventListener('mouseup', onDocMouseUp);
        }
    }

    function dragMove(y) {
        if (!dRow) return;
        const rows = Array.from(tbody.querySelectorAll('tr:not(.form-row):not(.baris-baru)'));
        let target = null;
        for (const r of rows) {
            if (r === dRow) continue;
            const rect = r.getBoundingClientRect();
            if (y >= rect.top && y <= rect.bottom) { target = r; break; }
        }
        clearDropMarks();
        if (!target) {
            const first = rows.find(function (r) { return r !== dRow; });
            if (first && y < first.getBoundingClientRect().top) {
                tbody.insertBefore(dRow, first);
                reassignNumbersByOrder();
            }
            return;
        }
        const rect = target.getBoundingClientRect();
        const before = y < rect.top + rect.height / 2;
        tbody.insertBefore(dRow, before ? target : target.nextSibling);
        reassignNumbersByOrder();
        target.classList.add(before ? 'drag-over-top' : 'drag-over-bottom');
    }

    function dragEnd() {
        if (!dRow) return;
        dRow.classList.remove('dragging');
        clearDropMarks();
        dRow = null;
        lastDragAt = Date.now();
        reassignNumbersByOrder();
        st.dataMitra.sort(function (a, b) { return a.NoUrut - b.NoUrut; });
        simpanUrutan();
    }

    tbody.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    function reassignNumbersByOrder() {
        if (!snapshotNo) return;
        const rows = Array.from(tbody.querySelectorAll('tr:not(.form-row):not(.baris-baru)'));
        const movedRow = dRow;
        const movedId = movedRow ? Number(movedRow.dataset.id) : null;

        let movedNo = null;
        snapshotNo.forEach(function (s) {
            if (s.id === movedId) movedNo = s.no;
        });

        const otherNos = snapshotNo
            .filter(function (s) { return s.id !== movedId; })
            .map(function (s) { return s.no; })
            .sort(function (a, b) { return a - b; });

        let idx = 0;
        rows.forEach(function (r) {
            const id = Number(r.dataset.id);
            const m = u.getMitraById(id);
            if (!m) return;
            if (r === movedRow && movedNo !== null) {
                m.NoUrut = movedNo;
            } else {
                m.NoUrut = otherNos[idx++];
            }
            r.dataset.no = m.NoUrut;
        });
    }

    async function simpanUrutan() {
        const valid = st.dataMitra.filter(function (m) { return typeof m.id === 'number'; });
        if (valid.length === 0) return;
        try {
            await dbApi.dbPutMany(valid);
        } catch (err) {
            console.error('Gagal simpan urutan:', err);
        }
    }

    function clearDropMarks() {
        tbody.querySelectorAll('tr').forEach(function (r) {
            r.classList.remove('drag-over-top', 'drag-over-bottom');
        });
    }

    App.titipan = {
        tbody: tbody,
        renderTable: renderTable,
        reload: reload,
        tambahMitra: tambahMitra,
        sortByNo: sortByNo,
        closeAllForms: closeAllForms,
        segarkanPilihanProduk: segarkanPilihanProduk
    };
})();
