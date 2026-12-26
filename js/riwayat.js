(function () {
    const dbApi = App.db;
    const u = App.utils;

    let urutRiwayat = 'tgl';

    async function tampilRiwayat(el, sumber) {
        sumber = sumber || 'titip';
        el = el || document.getElementById('halRiwayat');
        const hasil = await Promise.all([dbApi.ambilSemua('penjualan'), dbApi.ambilSemua('kas'),
            sumber === 'jual' ? dbApi.ambilSemua('order') : Promise.resolve([])]);
        // order yang belum jadi nota: tampil di atas dengan status Order, terbaru dulu
        const orders = hasil[2].slice().sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; });
        const rp = function (n) { return 'Rp' + n.toLocaleString('id-ID'); };

        const angka = function (n) { return n.toLocaleString('id-ID'); };
        const notaMap = new Map();
        function nota(r) {
            if (!notaMap.has(r.noTransaksi)) notaMap.set(r.noTransaksi, { info: r, jual: [], kas: null });
            return notaMap.get(r.noTransaksi);
        }
        hasil[0].forEach(function (r) { nota(r).jual.push(r); });
        hasil[1].forEach(function (r) { nota(r).kas = r; });

        // Nomor nota: ddmmyy-urutan pada hari itu
        const urutan = {};
        const daftar = Array.from(notaMap.keys()).sort(function (a, b) { return a - b; }).map(function (k) {
            const n = notaMap.get(k);
            const hari = u.tanggalDMY(n.info.waktu).replace(/-/g, '');
            urutan[hari] = (urutan[hari] || 0) + 1;
            n.nomor = hari + '-' + String(urutan[hari]).padStart(3, '0');
            n.total = n.jual.reduce(function (j, r) { return j + r.subtotal; }, 0);
            return n;
        }).reverse();

        function baris(kiri, kanan, tebal) {
            return '<div class="baris-data' + (tebal ? ' tebal' : '') + '"><span>' + u.escapeHtml(kiri) +
                '</span><span>' + u.escapeHtml(kanan) + '</span></div>';
        }
        function isiNota(n) {
            const i = n.info;
            const jam = new Date(i.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
            let h = '<div class="nota"><div class="kepala-nota">' + u.escapeHtml(App.namaUsaha.ambil()) + '</div>' +
                baris('No', n.nomor) + baris('Tgl', u.tanggalDMY(i.waktu) + ' ' + jam) +
                baris(i.sumber === 'jual' ? 'Pembeli' : 'Mitra', i.namaMitra) + '<hr>';
            n.jual.forEach(function (r) {
                h += '<div>' + u.ikonHTML(r.produk) + ' ' + u.escapeHtml(r.produk) + '</div>' +
                    baris(r.laku + ' × ' + angka(r.hargaTitip), angka(r.subtotal));
            });
            if (n.jual.length) h += '<hr>' + baris('Penjualan', angka(n.total), true);
            if (i.saldoSebelum) h += baris(i.saldoSebelum < 0 ? 'Utang lama' : 'Deposit lama', angka(Math.abs(i.saldoSebelum)));
            if (n.kas) h += baris(n.kas.jenis === 'keluar' ? 'Bayar' : 'Terima', angka(n.kas.jumlah), true);
            const sisa = i.saldoSesudah;
            if (sisa != null) {
                h += '<hr>' + (sisa === 0 ? baris('Sisa', 'LUNAS', true)
                    : baris(sisa < 0 ? 'Sisa utang' : 'Sisa deposit', angka(Math.abs(sisa)), true));
            }
            return h + '</div>';
        }

        function sisaNota(n) {
            return n.info.saldoSesudah != null ? n.info.saldoSesudah : (n.kas ? n.kas.saldoSesudah : null);
        }
        // daftar urut terbaru dulu; setelah saldo nol, nota sebelumnya ikut lunas
        const sudahLunas = new Set();
        daftar.forEach(function (n) {
            const id = n.info.mitraId;
            const sisa = sisaNota(n);
            if (id != null && sisa === 0) sudahLunas.add(id);
            n.status = sisa == null ? '-' : (sisa === 0 || sudahLunas.has(id)) ? 'Lunas' : sisa < 0 ? 'Utang' : 'Deposit';
        });

        // data satu, tampilan dipisah: titip dan jual
        daftar.splice(0, daftar.length, ...daftar.filter(function (n) { return (n.info.sumber === 'jual') === (sumber === 'jual'); }));

        // Pelunasan utang / pengembalian deposit dicatat sebagai riwayat baru
        async function lunasi(mitra, tombol) {
            const saldoLama = mitra.Saldo;
            const utang = saldoLama < 0;
            const setuju = await u.konfirmasi((utang ? 'Terima pelunasan utang ' : 'Kembalikan deposit ') + rp(Math.abs(saldoLama)) +
                ' dari/ke ' + mitra.NamaMitra + '?');
            if (!setuju) return;
            tombol.disabled = true;
            const baru = Object.assign({}, mitra, { Saldo: 0 });
            const catat = {
                noTransaksi: Date.now(), waktu: new Date().toISOString(), sumber: sumber === 'jual' ? 'jual' : undefined, mitraId: mitra.id,
                namaMitra: mitra.NamaMitra, saldoSebelum: saldoLama, saldoSesudah: 0,
                jenis: utang ? 'masuk' : 'keluar', jumlah: Math.abs(saldoLama)
            };
            try { await dbApi.simpanTransaksi(baru, [], [catat]); }
            catch (err) { console.error(err); tombol.disabled = false; u.showNotif('Gagal menyimpan'); return; }
            Object.assign(mitra, baru);
            App.titipan.renderTable();
            const nota = document.querySelector('#halJual .nota-jual');
            if (nota) document.getElementById('halJual').segarkan();
            u.showNotif('Dicatat, status lunas');
            await tampilRiwayat(el, sumber);
        }

        // Tautan wa.me: awalan 0 diubah menjadi 62
        function tombolWA(n) {
            const m = u.getMitraById(n.info.mitraId);
            const nomor = ((m && m.NomorWA) || '').replace(/\D/g, '').replace(/^0/, '62');
            const temp = document.createElement('div');
            temp.innerHTML = isiNota(n);
            const teks = Array.from(temp.firstChild.children).map(function (b) {
                if (b.tagName === 'HR') return '--------------------';
                if (b.classList.contains('baris-data')) {
                    const isi = b.children[0].textContent + ': ' + b.children[1].textContent;
                    // *teks* = tebal di WhatsApp
                    return /utang/i.test(b.children[0].textContent) ? '*' + isi + '*' : isi;
                }
                if (b.classList.contains('kepala-nota')) return '*' + b.textContent + '*';
                return b.textContent;
            }).join('\n');
            return '<a class="kirim-wa" target="_blank" rel="noopener" href="https://wa.me/' + nomor +
                '?text=' + encodeURIComponent(teks) + '">Kirim WA</a>';
        }

        if (daftar.length === 0 && orders.length === 0) {
            el.innerHTML = '<div class="kartu">Belum ada riwayat</div>';
            return;
        }
        el.innerHTML = '<table class="tabel-riwayat"><thead><tr><th data-urut="tgl">Tgl</th><th data-urut="nama">Pembeli</th>' +
            '<th data-urut="status">Status</th></tr></thead><tbody></tbody></table>';
        const badan = el.querySelector('tbody');
        const peringkat = { Utang: 0, Deposit: 1, Lunas: 2, '-': 3 };
        // sort stabil: dalam kelompok yang sama tetap terbaru dulu
        if (urutRiwayat === 'nama') daftar.sort(function (a, b) { return a.info.namaMitra.localeCompare(b.info.namaMitra, 'id'); });
        if (urutRiwayat === 'status') daftar.sort(function (a, b) { return peringkat[a.status] - peringkat[b.status]; });
        el.querySelectorAll('th').forEach(function (th) {
            if (th.dataset.urut === urutRiwayat) th.textContent += ' ▾';
            th.addEventListener('click', function () { urutRiwayat = th.dataset.urut; tampilRiwayat(el, sumber); });
        });
        orders.forEach(function (o) {
            const tr = document.createElement('tr');
            tr.className = 'baris-riwayat baris-order';
            tr.innerHTML = '<td>' + u.escapeHtml(u.tanggalDMY(o.waktu)) + '</td><td>' + u.escapeHtml(o.namaMitra) + '</td><td>' +
                (u.ringkasIkon(o.items.map(function (x) { return { nama: x.produk, qty: x.qty }; })) || 'Order') + '</td>';
            tr.addEventListener('click', function () { App.jual.bukaOrder(o); });
            badan.appendChild(tr);
        });
        daftar.forEach(function (n) {
            const tr = document.createElement('tr');
            tr.className = 'baris-riwayat';
            const ik = u.ringkasIkon(n.jual.map(function (r) { return { nama: r.produk, qty: r.laku }; }));
            tr.innerHTML = '<td>' + u.escapeHtml(u.tanggalDMY(n.info.waktu)) + '</td><td>' + u.escapeHtml(n.info.namaMitra) +
                '</td><td class="sel-status status-' + n.status.toLowerCase() + '" title="' + n.status + '">' + (ik || u.escapeHtml(n.status)) + '</td>';
            tr.addEventListener('click', function () {
                const sudah = tr.nextElementSibling && tr.nextElementSibling.classList.contains('form-row');
                badan.querySelectorAll('.form-row').forEach(function (f) { f.remove(); });
                if (sudah) return;
                const mitra = u.getMitraById(n.info.mitraId);
                const bisa = (n.status === 'Utang' || n.status === 'Deposit') && mitra && mitra.Saldo;
                const f = document.createElement('tr');
                f.className = 'form-row';
                f.innerHTML = '<td colspan="3"><div class="form-wrapper"><div class="form-inner">' +
                    isiNota(n) + tombolWA(n) +
                    (bisa ? '<button class="btn-simpan btn-lunasi">' + (mitra.Saldo < 0 ? 'Lunasi utang ' : 'Kembalikan deposit ') +
                        rp(Math.abs(mitra.Saldo)) + '</button>' : '') + '</div></div></td>';
                tr.after(f);
                if (bisa) f.querySelector('.btn-lunasi').addEventListener('click', function (e) { lunasi(mitra, e.target); });
                requestAnimationFrame(function () { f.classList.add('open'); });
            });
            badan.appendChild(tr);
        });
    }

    App.riwayat = {
        tampilRiwayat: tampilRiwayat
    };
})();
