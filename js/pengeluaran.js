(function () {
    var formHost = document.getElementById('pgForm'), tb = document.getElementById('pgTb'),
        mem = [], memId = 0, openRow = null, menuRows = [], biayaMap = {}, bahanMap = {};

    var ST = 'pengeluaran';
    function lokal() { return App.state.useMemoryFallback || !App.state.db; }
    function all(cb) {
        if (lokal()) { cb(mem.slice()); return; }
        try {
            var r = App.state.db.transaction(ST).objectStore(ST).getAll();
            r.onsuccess = function () { cb(r.result); }; r.onerror = function () { cb([]); };
        } catch (e) { cb([]); }
    }
    function add(item, cb) {
        if (lokal()) { item.id = ++memId; mem.push(item); cb(item); return; }
        try {
            var r = App.state.db.transaction(ST, 'readwrite').objectStore(ST).add(item);
            r.onsuccess = function () { item.id = r.result; cb(item); };
            r.onerror = function () { item.id = ++memId; cb(item); };
        } catch (e) { item.id = ++memId; cb(item); }
    }
    function put(item) {
        if (lokal()) { mem = mem.map(function (x) { return x.id === item.id ? item : x; }); return; }
        try { App.state.db.transaction(ST, 'readwrite').objectStore(ST).put(item); } catch (e) {}
    }
    function remove(id) {
        if (lokal()) { mem = mem.filter(function (x) { return x.id !== id; }); return; }
        try { App.state.db.transaction(ST, 'readwrite').objectStore(ST).delete(id); } catch (e) {}
    }
    function noteMeta(it) {
        if (it.kat === 'C' && it.f && it.f.biaya) biayaMap[it.f.biaya.toLowerCase()] = it.f.biaya;
        if (it.kat === 'B' && it.f && it.f.produk) bahanMap[it.f.produk.toLowerCase()] = it.f.produk;
    }
    function daftarLini(terpilih) {
        var list = Object.keys(bahanMap).map(function (k) { return bahanMap[k]; }).sort(function (a, b) {
            return a.localeCompare(b, 'id');
        });
        if (terpilih && terpilih !== 'Umum' && !list.some(function (x) { return x.toLowerCase() === terpilih.toLowerCase(); })) {
            list.push(terpilih);
        }
        return ['Umum'].concat(list);
    }

    /* ---------- baris data ---------- */
    function rupiah(n) { return Number(n).toLocaleString('id-ID'); }
    function ket(it) { return it.ket || [it.produk, it.pos].filter(Boolean).join(' '); }
    function formatTgl(v) { return normDate(String(v || '')) || v || ''; }
    function cells(tr, it) {
        tr.textContent = ''; tr._it = it;
        var k = ket(it), m = /^([CBAP]) (.*)$/.exec(k);
        [formatTgl(it.tgl), k, rupiah(it.jumlah)].forEach(function (v, i) {
            var td = document.createElement('td');
            if (i === 0) td.className = 'd'; if (i === 2) td.className = 'j';
            if (i === 1 && m) {
                var b = document.createElement('span'); b.className = 'cd c' + m[1]; b.textContent = m[1];
                td.appendChild(b); td.appendChild(document.createTextNode(m[2]));
            } else td.textContent = v;
            tr.appendChild(td);
        });
    }
    function makeRow(it) {
        var tr = document.createElement('tr'); cells(tr, it);
        tr.addEventListener('click', function () { if (!tr._edit) showMenu(tr); });
        return tr;
    }

    /* ---------- menu yang terbuka di bawah baris ---------- */
    function btn(label, fn, cls) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls;
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); }); return b;
    }
    function closeMenu() {
        menuRows.forEach(function (r) { r.remove(); }); menuRows = [];
        if (openRow) { openRow._edit = false; openRow.classList.remove('open'); openRow = null; }
    }
    function addMenuRow(tr, node) {
        var r = document.createElement('tr'); r.className = 'menu';
        var td = document.createElement('td'); td.colSpan = 3; td.appendChild(node); r.appendChild(td);
        (menuRows.length ? menuRows[menuRows.length - 1] : tr).after(r); menuRows.push(r);
    }
    function buttons(list, cls) {
        var w = document.createElement('div'); w.className = 'mb' + (cls ? ' ' + cls : '');
        list.forEach(function (b) { w.appendChild(b); }); return w;
    }
    function showMenu(tr) {
        if (openRow === tr) { closeMenu(); return; }
        closeMenu(); openRow = tr; tr.classList.add('open');
        addMenuRow(tr, buttons([
            btn('Edit', function () { form(tr, tr._it); }),
            btn('Hapus', function () { remove(tr._it.id); closeMenu(); tr.remove(); segarkanMeta(renderFormBaru); cek(); }, 'del'),
            btn('Tutup', closeMenu)
        ]));
    }
    function segarkanMeta(cb) {
        all(function (list) {
            biayaMap = {}; bahanMap = {};
            list.forEach(noteMeta);
            if (cb) cb();
        });
    }

    /* ---------- formulir ---------- */
    function pad(n) { n = Number(n); return n < 10 ? '0' + n : '' + n; }
    function yy() { return String(new Date().getFullYear()).slice(-2); }
    function todayPad() { var n = new Date(); return pad(n.getDate()) + '-' + pad(n.getMonth() + 1) + '-' + yy(); }
    function normDate(v) {
        v = v.trim().replace(/[\/.\s]+/g, '-');
        var m = /^(\d{1,2})-(\d{1,2})(?:-(\d{2}|\d{4}))?$/.exec(v);
        if (!m && /^\d{4}$/.test(v)) m = [0, v.slice(0, 2), v.slice(2), ''];
        if (!m && /^\d{6}$/.test(v)) m = [0, v.slice(0, 2), v.slice(2, 4), v.slice(4, 6)];
        if (!m) return null;
        var d = +m[1], mo = +m[2];
        if (d < 1 || d > 31 || mo < 1 || mo > 12) return null;
        return pad(d) + '-' + pad(mo) + '-' + (m[3] ? m[3].slice(-2) : yy());
    }
    function normBatch(v) { return normDate(v); }

    /* kode keterangan: C biaya, B bahan, A alat */
    var DEFS = {
        C: [[['biaya', 'Biaya', 'text', 3], ['qty', 'Qty', 'decimal', 1.2, 1], ['satuan', 'Satuan', 'text', 1.5, 1]]],
        B: [[['produk', 'Lini', 'text', 3], ['batch', 'Batch (dd-mm-yy)', 'text', 2]],
            [['qty', 'Qty (opsional)', 'decimal', 1, 1], ['satuan', 'Satuan (opsional)', 'text', 1, 1]]],
        A: [[['alat', 'Alat', 'text']], [['lini', 'Lini', 'select', 1.2, 1], ['masa', 'Masa pakai (bulan)', 'numeric', 1]]],
        P: [[['untuk', 'Keperluan', 'text']]]
    };
    var KET = {
        C: function (v) { return 'C ' + v.biaya; },
        B: function (v) { return 'B ' + v.produk + ' ' + v.batch; },
        A: function (v) { return 'A ' + v.alat; },
        P: function (v) { return 'P ' + v.untuk; }
    };
    var LABEL = [['C', 'Biaya'], ['B', 'Bahan'], ['A', 'Alat'], ['P', 'Prive']];
    var INFO = {
        C: ['Biaya', 'Gas, kemasan, upah, ongkir, dan biaya habis pakai lain. Masuk beban; pilih Lini bila khusus satu lini.', 'Nominal biaya'],
        B: ['Bahan', 'Bahan baku untuk produksi. Masuk persediaan dan menjadi HPP saat batch ditutup.', 'Nominal pembelian bahan'],
        A: ['Alat', 'Alat atau mesin yang dipakai lama. Dicatat sebagai peralatan lalu disusutkan tiap bulan.', 'Nominal harga alat'],
        P: ['Prive', 'Uang usaha yang diambil pemilik untuk keperluan pribadi. Mengurangi modal, bukan beban usaha.', 'Nominal prive']
    };

    function buatSelectLini(label, nilai, parent) {
        var w = document.createElement('div'); w.className = 'fd';
        var l = document.createElement('span'); l.className = 'lb'; l.textContent = label;
        var s = document.createElement('select'); s.setAttribute('aria-label', label);
        var val = nilai || 'Umum';
        daftarLini(val).forEach(function (nama) {
            var o = document.createElement('option'); o.value = nama; o.textContent = nama;
            if (nama.toLowerCase() === val.toLowerCase()) o.selected = true;
            s.appendChild(o);
        });
        w.appendChild(l); w.appendChild(s); parent.appendChild(w);
        App.utils.kombo(s, { placeholder: 'Pilih lini' });
        return s;
    }

    function form(tr, it) {
        var baru = !it;
        if (!baru) { closeMenu(); openRow = tr; tr._edit = true; tr.classList.add('open'); }
        else { formHost.textContent = ''; }
        var f = (it && it.f) || {}, kat = it ? (it.kat || 'C') : null;
        if (it && !it.kat) f = { biaya: ket(it) };
        var box = document.createElement('div'); box.className = 'fm';
        var ttl = document.createElement('div'); ttl.className = 'ft'; ttl.textContent = it ? 'Edit catatan' : 'Nota'; box.appendChild(ttl);
        function inp(ph, v, mode, parent, hint) {
            var w = document.createElement('div'); w.className = 'fd';
            var l = document.createElement('span'); l.className = 'lb'; l.textContent = ph;
            var i = document.createElement('input'); i.value = v || ''; i.autocomplete = 'off';
            i.setAttribute('aria-label', ph); i.inputMode = mode; i.enterKeyHint = hint || 'next';
            w.appendChild(l); w.appendChild(i); parent.appendChild(w); return i;
        }
        var a = inp('Tanggal (dd-mm-yy)', it ? formatTgl(it.tgl) : todayPad(), 'text', box);

        var catBtns = {}, cats = buttons([], 'cats');
        LABEL.forEach(function (p) {
            var b = btn(p[1], function () { setKat(p[0], true); }, 'k' + p[0]); catBtns[p[0]] = b; cats.appendChild(b);
        });
        var cl = document.createElement('div'); cl.className = 'sec'; cl.textContent = 'Jenis pengeluaran';
        box.appendChild(cl); box.appendChild(cats);
        var info = document.createElement('div'); info.className = 'info'; box.appendChild(info);

        var dl = document.createElement('datalist'); dl.id = 'dl-biaya';
        Object.keys(biayaMap).sort().forEach(function (k) { var o = document.createElement('option'); o.value = biayaMap[k]; dl.appendChild(o); });
        box.appendChild(dl);

        var dlLini = document.createElement('datalist'); dlLini.id = 'dl-lini';
        Object.keys(bahanMap).sort().forEach(function (k) { var o = document.createElement('option'); o.value = bahanMap[k]; dlLini.appendChild(o); });
        box.appendChild(dlLini);

        var groups = {}, fields = {};
        Object.keys(DEFS).forEach(function (k) {
            var g = document.createElement('div'); g.hidden = (k !== kat); fields[k] = [];
            DEFS[k].forEach(function (row) {
                var w = document.createElement('div'); w.className = 'rw';
                row.forEach(function (d) {
                    var i;
                    if (d[2] === 'select') {
                        i = buatSelectLini(d[1], f[d[0]], w);
                    } else {
                        i = inp(d[1], f[d[0]] || (d[0] === 'batch' ? todayPad() : ''), d[2], w);
                        if (d[0] === 'biaya') { i.setAttribute('list', 'dl-biaya'); App.utils.kombo(i); }
                        if (d[0] === 'produk') { i.setAttribute('list', 'dl-lini'); App.utils.kombo(i); }
                        if (d[0] === 'masa') i.addEventListener('input', function () { i.value = i.value.replace(/\D/g, ''); });
                        if (d[0] === 'qty') i.addEventListener('input', function () { i.value = i.value.replace(/[^\d.,]/g, ''); });
                    }
                    i.dataset.key = d[0]; i.parentNode.style.flex = (d[3] || 1) + ' 1 0'; if (d[4]) i.dataset.opt = '1';
                    fields[k].push(i);
                });
                g.appendChild(w);
            });
            box.appendChild(g); groups[k] = g;
        });

        var nl = document.createElement('div'); nl.className = 'sec'; nl.textContent = 'Nominal'; box.appendChild(nl);
        var nomRow = document.createElement('div'); nomRow.className = 'rw';
        var liniC = buatSelectLini('Lini', f.lini, nomRow);
        liniC.dataset.key = 'lini'; liniC.dataset.opt = '1';
        liniC.parentNode.style.flex = '1 1 0';
        liniC.parentNode.hidden = (kat !== 'C');
        fields.C.push(liniC);

        var c = inp('Nominal', it ? rupiah(it.jumlah) : '', 'numeric', nomRow, 'done');
        c.parentNode.style.flex = '1.3 1 0'; c.parentNode.querySelector('.lb').hidden = true;
        (function () {
            var w = c.parentNode, ib = document.createElement('div'), rp = document.createElement('span');
            ib.className = 'ib'; rp.className = 'rp'; rp.textContent = 'Rp'; w.className = 'fd nom';
            w.insertBefore(ib, c); ib.appendChild(rp); ib.appendChild(c);
        })();
        box.appendChild(nomRow);
        c.addEventListener('input', function () { var d = c.value.replace(/\D/g, ''); c.value = d ? rupiah(d) : ''; });

        function setKat(k, focus) {
            kat = k; cats.classList.remove('bad');
            info.className = 'info k' + k; info.textContent = INFO[k][1];
            nl.textContent = INFO[k][2]; c.disabled = false; c.placeholder = '0';
            Object.keys(catBtns).forEach(function (x) { catBtns[x].classList.toggle('on', x === k); groups[x].hidden = (x !== k); });
            liniC.parentNode.hidden = (k !== 'C');
            nomRow.className = k === 'C' ? 'rw' : '';
            if (focus) fields[k][0].focus();
        }
        nomRow.className = kat === 'C' ? 'rw' : '';
        if (kat) setKat(kat, false);
        else {
            info.className = 'info pilih'; info.textContent = 'Pilih dulu jenisnya: Biaya, Bahan, atau Alat.';
            c.disabled = true; c.placeholder = 'Pilih jenis dulu';
        }

        function simpan() {
            var t = normDate(a.value), j = parseInt(c.value.replace(/\D/g, ''), 10), ok = true, v = {};
            a.classList.toggle('bad', !t); c.classList.toggle('bad', !(j > 0)); cats.classList.toggle('bad', !kat);
            if (!t || !(j > 0) || !kat) ok = false;
            if (kat) fields[kat].forEach(function (i) {
                var val = i.value.trim();
                if (i.dataset.key === 'masa') val = String(parseInt(val, 10) || '');
                if (i.dataset.key === 'batch') val = normBatch(val) || '';
                var miss = !val && !i.dataset.opt; i.classList.toggle('bad', miss); v[i.dataset.key] = val; if (miss) ok = false;
            });
            if (!ok) return;
            var n = { tgl: t, kat: kat, ket: KET[kat](v), f: v, jumlah: j };
            if (it && it.jam) n.jam = it.jam;
            else if (!it) { var w = new Date(Date.now() + 7 * 36e5); n.jam = ('0' + w.getUTCHours()).slice(-2) + ':' + ('0' + w.getUTCMinutes()).slice(-2); }
            noteMeta(n);
            if (it) { n.id = it.id; put(n); closeMenu(); cells(tr, n); segarkanMeta(renderFormBaru); cek(); }
            else {
                add(n, function (s) {
                    tb.insertBefore(makeRow(s), tb.firstChild);
                    renderFormBaru();
                    cek();
                });
            }
        }
        box.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter' || (e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT')) return;
            e.preventDefault();
            var list = [a].concat(kat ? fields[kat] : [], [c]), i = list.indexOf(e.target.komboAsal || e.target);
            if (i >= 0 && i < list.length - 1) list[i + 1].focus(); else simpan();
        });
        if (baru) {
            formHost.appendChild(box);
            formHost.appendChild(buttons([btn('Batal', renderFormBaru), btn('Simpan', simpan, 'ok')]));
        } else {
            addMenuRow(tr, box);
            addMenuRow(tr, buttons([btn('Batal', closeMenu), btn('Simpan', simpan, 'ok')]));
        }
    }
    function renderFormBaru() { form(null, null); }

    /* ---------- tampilan: form atau riwayat (tabel) ---------- */
    function lihatRiwayat(ya) {
        var host = document.getElementById('halPengeluaran');
        host.querySelector('.lipat-pgform').classList.toggle('tutup', ya);
        host.querySelector('.lipat-pgriwayat').classList.toggle('tutup', !ya);
        host.classList.toggle('lihat-riwayat', ya);
    }
    document.getElementById('btnRiwayatPg').addEventListener('click', function () {
        lihatRiwayat(!document.getElementById('halPengeluaran').classList.contains('lihat-riwayat'));
    });

    /* ---------- muat data (dipanggil saat menu dibuka) ---------- */
    function muat() {
        lihatRiwayat(false);
        closeMenu();
        tb.textContent = '';
        all(function (list) {
            biayaMap = {}; bahanMap = {};
            list.sort(function (a, b) { return a.id - b.id; });
            list.forEach(noteMeta);
            for (var i = 0; i < list.length; i++) tb.insertBefore(makeRow(list[i]), tb.firstChild); /* terbaru paling atas */
            renderFormBaru();
        });
    }
    function cek() { if (App.produksi && App.produksi.cekBatchBaru) App.produksi.cekBatchBaru(); }

    App.pengeluaran = {
        muat: muat,
        all: all
    };
})();
