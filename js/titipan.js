(function () {
    const st = App.state;
    const u = App.utils;
    const dbApi = App.db;

    const tbody = document.getElementById('tbody');
    const btnNo = document.getElementById('btnNo');
    const btnNama = document.getElementById('btnNama');

    /* =========================================================
       RENDER TABEL
       ========================================================= */
    function ringkasanTitipan(m) {
        if (!m.Titipan || m.Titipan.length === 0) return '—';
        return m.Titipan.map(function (t) {
            return t.nama + ' ×' + t.qty;
        }).join(', ');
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
                '<td><span class="grip">' + m.NoUrut + '</span>' +
                '<span class="nama-teks">' + u.escapeHtml(m.NamaMitra) + '</span></td>' +
                '<td><div class="keterangan-teks">' + u.escapeHtml(ringkasanTitipan(m)) + '</div></td>';
            tbody.appendChild(tr);
            warnaiNama(tr, m);
            bindSwipe(tr);
            bindGrip(tr.querySelector('.grip'));
            bindStatus(tr);
        });
        tambahBarisBaru();
    }

    /* ===== Baris kosong: input mitra baru ===== */
    function tambahBarisBaru() {
        const tr = document.createElement('tr');
        tr.className = 'baris-baru';
        tr.innerHTML = '<td>&nbsp;</td><td></td>';
        tr.addEventListener('click', function () { bukaFormMitra(tr); });
        tbody.appendChild(tr);
    }

    // Dipakai untuk tambah (mitra kosong) dan ubah data mitra
    function bukaFormMitra(tr, mitra) {
        const berikut = tr.nextElementSibling;
        const sudahTerbuka = berikut && berikut.classList.contains('form-mitra');
        closeAllForms();
        if (sudahTerbuka) return;

        function isian(kelas, tipe, label, nilai) {
            return '<input type="' + tipe + '" class="input-mitra ' + kelas + '" placeholder="' + label +
                '" aria-label="' + label + '" value="' + u.escapeHtml(nilai || '') + '" autocomplete="off">';
        }
        const formRow = document.createElement('tr');
        formRow.className = 'form-row form-mitra';
        formRow.innerHTML =
            '<td colspan="2"><div class="form-wrapper"><div class="form-inner">' +
            isian('isi-nama', 'text', 'Nama mitra', mitra && mitra.NamaMitra) +
            isian('isi-wa', 'tel', 'Nomor WA', mitra && mitra.NomorWA) +
            isian('isi-alamat', 'text', 'Alamat', mitra && mitra.Alamat) +
            '<div class="form-actions">' +
            (mitra && mitra.Saldo ? '<span class="info-saldo ' + (mitra.Saldo < 0 ? 'utang' : 'deposit') + '">' +
                (mitra.Saldo < 0 ? 'Utang' : 'Deposit') + ' Rp' + Math.abs(mitra.Saldo).toLocaleString('id-ID') + '</span>' : '') +
            '<button class="btn-batal">Batal</button>' +
            '<button class="btn-simpan">Simpan</button>' +
            '</div></div></div></td>';
        tr.after(formRow);
        requestAnimationFrame(function () { formRow.classList.add('open'); });

        formRow.querySelector('.btn-batal').addEventListener('click', function () { tutupForm(tr); });

        const simpan = formRow.querySelector('.btn-simpan');
        simpan.addEventListener('click', async function () {
            const nama = formRow.querySelector('.isi-nama').value.trim();
            if (!nama) { u.showNotif('Nama mitra wajib diisi'); return; }
            const kembar = st.dataMitra.concat(st.dataPelanggan).some(function (m) {
                return m !== mitra && m.NamaMitra.toLowerCase() === nama.toLowerCase();
            });
            if (kembar) { u.showNotif('Nama sudah ada'); return; }

            const data = Object.assign({}, mitra || {
                NoUrut: st.dataMitra.reduce(function (n, m) { return Math.max(n, m.NoUrut); }, 0) + 1,
                StatusTitip: false,
                Titipan: [],
                defaultTitipan: st.DAFTAR_PRODUK[0] || '',
                defaultQtyTitipan: 1
            }, {
                NamaMitra: nama,
                NomorWA: formRow.querySelector('.isi-wa').value.trim(),
                Alamat: formRow.querySelector('.isi-alamat').value.trim()
            });
            simpan.disabled = true;
            let id;
            try {
                id = await dbApi.dbPut(Object.assign({}, data));
            } catch (err) {
                console.error(err);
                simpan.disabled = false;
                u.showNotif('Gagal menyimpan');
                return;
            }
            if (mitra) Object.assign(mitra, data);
            else st.dataMitra.push(Object.assign(data, { id: id }));
            if (btnNama.classList.contains('active')) sortByNama(); else sortByNo();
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
       SORTING
       ========================================================= */
    function sortByNo() {
        st.dataMitra.sort(function (a, b) { return a.NoUrut - b.NoUrut; });
        renderTable();
        setActiveSort(btnNo);
    }

    function sortByNama() {
        st.dataMitra.sort(function (a, b) {
            return a.NamaMitra.toLowerCase().localeCompare(b.NamaMitra.toLowerCase(), 'id');
        });
        renderTable();
        setActiveSort(btnNama);
    }

    function setActiveSort(btn) {
        [btnNo, btnNama].forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
    }

    btnNo.addEventListener('click', sortByNo);
    btnNama.addEventListener('click', sortByNama);

    /* =========================================================
       FORM EXPAND
       ========================================================= */
    function closeAllForms() {
        tbody.querySelectorAll('.form-row').forEach(function (fr) { fr.remove(); });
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
            initialTitipan = [{
                nama: mitra.defaultTitipan || st.DAFTAR_PRODUK[0] || '',
                qty: mitra.defaultQtyTitipan || 1
            }];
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
            const last = items[items.length - 1];
            const produk = last.querySelector('.input-produk').value;
            const qty = parseInt(last.querySelector('.jumlah-box').dataset.nilai, 10) || 1;

            mitra.defaultTitipan = produk;
            mitra.defaultQtyTitipan = qty;
            try {
                await dbApi.dbPut(mitra);
                u.showNotif('Default diset: ' + produk + ' ×' + qty);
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

            mitra.Titipan = hasil.data;
            mitra.StatusTitip = true;

            try {
                await dbApi.dbPut(mitra);
            } catch (err) {
                console.error(err);
                u.showNotif('Gagal menyimpan');
                return;
            }

            tr.classList.add('nitip');
            tr.children[1].innerHTML = '<div class="keterangan-teks">' + u.escapeHtml(ringkasanTitipan(mitra)) + '</div>';
            tutupForm(tr);
            u.showNotif('Titipan disimpan');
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
                '<div class="field">' + u.escapeHtml(t.nama) + ' ×' + t.qty + '</div>' +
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
                return { produk: t.nama, batch: t.batch, laku: t.qty - retur, hargaTitip: harga, subtotal: (t.qty - retur) * harga };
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
                await dbApi.simpanTransaksi(baru, penjualan, kas);
            } catch (err) {
                console.error(err);
                btnAmbil.disabled = false;
                u.showNotif('Gagal mengambil titipan');
                return;
            }
            Object.assign(mitra, baru);
            tr.classList.remove('nitip');
            warnaiNama(tr, mitra);
            tr.children[1].innerHTML = '<div class="keterangan-teks">—</div>';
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
            const mitra = u.getMitraById(Number(tr.dataset.id));
            if (mitra) bukaFormMitra(tr, mitra);
        });
    }

    function bindSwipe(row) {
        row.addEventListener('touchstart', function (e) {
            if (e.target.closest('.grip')) return;
            const t = e.touches[0];
            beginSwipe(row, t.clientX, t.clientY);
        }, { passive: true });

        row.addEventListener('touchmove', function (e) {
            if (!sActive || sRow !== row) return;
            const t = e.touches[0];
            moveSwipe(t.clientX, t.clientY, e);
        }, { passive: false });

        row.addEventListener('touchend', function (e) {
            if (!sActive || sRow !== row) return;
            const t = e.changedTouches[0];
            finishSwipe(t.clientX, t.clientY);
        });

        row.addEventListener('touchcancel', function () {
            if (sRow === row) endSwipe();
        });

        row.addEventListener('mousedown', function (e) {
            if (e.button !== 0) return;
            if (e.target.closest('.grip')) return;
            beginSwipe(row, e.clientX, e.clientY);
            e.preventDefault();
        });

        row.addEventListener('mousemove', function (e) {
            if (!sActive || sRow !== row) return;
            moveSwipe(e.clientX, e.clientY, e);
        });

        row.addEventListener('mouseup', function (e) {
            if (!sActive || sRow !== row) return;
            finishSwipe(e.clientX, e.clientY);
        });

        row.addEventListener('mouseleave', function () {
            if (sRow === row && sActive) endSwipe();
        });
    }

    /* =========================================================
       DRAG & DROP
       ========================================================= */
    let dRow = null;
    let dPointerId = null;
    let snapshotNo = null;

    function bindGrip(grip) {
        // cegah swipe aktif saat menyentuh grip
        grip.addEventListener('touchstart', function (e) {
            e.stopPropagation();
        }, { passive: true });

        grip.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            e.stopPropagation();

            if (!btnNo.classList.contains('active')) { u.showNotif('Pindah ke urutan No untuk menggeser'); return; }
            dRow = grip.closest('tr');
            if (!dRow) return;
            dPointerId = e.pointerId;
            dRow.classList.add('dragging');

            snapshotNo = st.dataMitra.map(function (m) {
                return { id: m.id, no: m.NoUrut };
            });

            try { grip.setPointerCapture(e.pointerId); } catch (err) {}
        });

        grip.addEventListener('pointermove', function (e) {
            if (!dRow || e.pointerId !== dPointerId) return;
            e.preventDefault();
            e.stopPropagation();

            const y = e.clientY;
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
                if (first) {
                    const rect = first.getBoundingClientRect();
                    if (y < rect.top) {
                        tbody.insertBefore(dRow, first);
                        reassignNumbersByOrder();
                    }
                }
                return;
            }

            const rect = target.getBoundingClientRect();
            const before = y < rect.top + rect.height / 2;
            tbody.insertBefore(dRow, before ? target : target.nextSibling);
            reassignNumbersByOrder();

            if (before) target.classList.add('drag-over-top');
            else target.classList.add('drag-over-bottom');
        });

        function endDrag(e) {
            if (!dRow) return;
            if (e.pointerId !== undefined && e.pointerId !== dPointerId) return;
            dRow.classList.remove('dragging');
            clearDropMarks();
            dRow = null;
            dPointerId = null;
            reassignNumbersByOrder();
            simpanUrutan();
        }

        grip.addEventListener('pointerup', endDrag);
        grip.addEventListener('pointercancel', endDrag);
        grip.addEventListener('lostpointercapture', endDrag);

        // fallback mouse bila pointer events tidak tersedia
        if (!window.PointerEvent) {
            grip.addEventListener('mousedown', function (e) {
                if (e.button !== 0) return;
                e.preventDefault();
                e.stopPropagation();

                if (!btnNo.classList.contains('active')) { u.showNotif('Pindah ke urutan No untuk menggeser'); return; }
                dRow = grip.closest('tr');
                if (!dRow) return;
                dRow.classList.add('dragging');
                snapshotNo = st.dataMitra.map(function (m) { return { id: m.id, no: m.NoUrut }; });

                function onMove(ev) {
                    if (!dRow) return;
                    const y = ev.clientY;
                    const rows = Array.from(tbody.querySelectorAll('tr:not(.form-row):not(.baris-baru)'));
                    let target = null;
                    for (const r of rows) {
                        if (r === dRow) continue;
                        const rect = r.getBoundingClientRect();
                        if (y >= rect.top && y <= rect.bottom) { target = r; break; }
                    }
                    clearDropMarks();
                    if (!target) return;
                    const rect = target.getBoundingClientRect();
                    const before = y < rect.top + rect.height / 2;
                    tbody.insertBefore(dRow, before ? target : target.nextSibling);
                    reassignNumbersByOrder();
                }
                function onUp() {
                    document.removeEventListener('mousemove', onMove);
                    document.removeEventListener('mouseup', onUp);
                    if (dRow) dRow.classList.remove('dragging');
                    clearDropMarks();
                    dRow = null;
                    reassignNumbersByOrder();
                    simpanUrutan();
                }
                document.addEventListener('mousemove', onMove);
                document.addEventListener('mouseup', onUp);
            }, { passive: false });
        }
    }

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
            const grip = r.querySelector('.grip');
            if (grip) grip.textContent = m.NoUrut;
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
        btnNo: btnNo,
        btnNama: btnNama,
        renderTable: renderTable,
        reload: reload,
        sortByNo: sortByNo,
        sortByNama: sortByNama,
        setActiveSort: setActiveSort,
        closeAllForms: closeAllForms
    };
})();
