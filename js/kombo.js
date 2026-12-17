/* Kotak ketik dengan daftar saran di bawahnya (autocomplete), menggantikan <select> dan <datalist>.
   App.utils.kombo(el, opsi)
   - el = <select>: kotak ketik disisipkan di depannya, <select> disembunyikan dan tetap menjadi sumber nilai
     (kode lama yang membaca/menulis select.value, mengganti opsinya, atau mendengar 'change' tetap jalan).
     Hanya boleh memilih dari daftar: ketikan yang tidak cocok dikembalikan ke pilihan semula.
   - el = <input list="..."> (datalist): daftar diambil dari datalist, boleh ketik bebas.
   Daftar saran ditaruh di <body> (atau shadow root) dengan posisi tetap, supaya tidak terpotong tabel/form. */
(function () {
    var aktif = null;

    function kombo(el, o) {
        if (!el || el._kombo) return;
        el._kombo = true;
        o = o || {};
        var strict = el.tagName === 'SELECT';
        var inp, dlId = null, list = null, items = [], hi = -1, tunda = null;

        if (strict) {
            inp = document.createElement('input');
            inp.type = 'text';
            if (/(^|\s)input-mitra(\s|$)/.test(el.className)) inp.className = 'input-mitra';
            el.parentNode.insertBefore(inp, el);
            el.style.display = 'none';
            el.tabIndex = -1;
            inp.placeholder = o.placeholder || 'Ketik atau pilih';
            var aria = el.getAttribute('aria-label'); if (aria) inp.setAttribute('aria-label', aria);
            if (el.title) inp.title = el.title;
        } else {
            inp = el;
            dlId = el.getAttribute('list');
            el.removeAttribute('list');
            if (!el.placeholder && o.placeholder) el.placeholder = o.placeholder;
        }
        inp.classList.add('kombo-in');
        inp.autocomplete = 'off';
        inp.setAttribute('autocapitalize', 'off');
        inp.setAttribute('role', 'combobox');
        inp.setAttribute('aria-autocomplete', 'list');
        inp.komboAsal = el;

        /* ---------- sumber daftar ---------- */
        function daftar() {
            var r = [];
            if (strict) {
                Array.prototype.forEach.call(el.options, function (op) {
                    if (op.value !== '') r.push({ v: op.value, t: op.textContent });
                });
            } else if (dlId) {
                var dl = inp.getRootNode().getElementById ? inp.getRootNode().getElementById(dlId) : null;
                if (dl) Array.prototype.forEach.call(dl.options, function (op) { r.push({ v: op.value, t: op.value }); });
            }
            return r;
        }
        function labelTerpilih() {
            if (!strict || el.selectedIndex < 0) return '';
            var op = el.options[el.selectedIndex];
            return op && op.value !== '' ? op.textContent : '';
        }
        function sinkron() {
            if (!strict) return;
            inp.disabled = el.disabled;
            inp.classList.toggle('bad', el.classList.contains('bad'));
            if (inp.getRootNode().activeElement !== inp) inp.value = labelTerpilih();
        }

        /* ---------- daftar saran ---------- */
        function buatList() {
            list = document.createElement('div');
            list.setAttribute('role', 'listbox');
            list.style.cssText = 'position:fixed;z-index:100000;background:#fff;color:#222;border:1px solid #bbb;' +
                'border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.22);overflow-y:auto;overscroll-behavior:contain;' +
                'font-family:inherit;font-size:15px;line-height:1.25;display:none';
            list.addEventListener('mousedown', function (e) { e.preventDefault(); });
            list.addEventListener('click', function (e) {
                var d = e.target.closest ? e.target.closest('[data-i]') : null;
                if (d) pilih(items[Number(d.getAttribute('data-i'))]);
            });
            var root = inp.getRootNode();
            (root === document ? document.body : root).appendChild(list);
        }
        function posisi() {
            if (!list || list.style.display === 'none') return;
            if (!inp.isConnected) { tutup(); return; }
            var r = inp.getBoundingClientRect(), vv = window.visualViewport;
            var atas = vv ? vv.offsetTop : 0, bawah = vv ? vv.offsetTop + vv.height : window.innerHeight;
            var di = bawah - r.bottom - 8, dt = r.top - atas - 8;
            var w = Math.max(r.width, Math.min(240, window.innerWidth - 8));
            list.style.left = Math.min(Math.max(4, r.left), Math.max(4, window.innerWidth - w - 4)) + 'px';
            list.style.width = w + 'px';
            var perlu = Math.min(list.scrollHeight, 260);
            if (di >= Math.min(perlu, 140) || di >= dt) {
                list.style.top = (r.bottom + 2) + 'px'; list.style.bottom = 'auto';
                list.style.maxHeight = Math.max(60, Math.min(260, di)) + 'px';
            } else {
                list.style.top = 'auto'; list.style.bottom = (window.innerHeight - r.top + 2) + 'px';
                list.style.maxHeight = Math.max(60, Math.min(260, dt)) + 'px';
            }
        }
        function gambar(semua) {
            var q = semua ? '' : inp.value.trim().toLowerCase();
            var all = daftar();
            items = q ? all.filter(function (x) { return x.t.toLowerCase().indexOf(q) >= 0; }) : all;
            if (q) items.sort(function (a, b) {
                return (b.t.toLowerCase().indexOf(q) === 0) - (a.t.toLowerCase().indexOf(q) === 0);
            });
            if (!list) buatList();
            list.textContent = '';
            if (!items.length) {
                if (!strict) { tutup(); return; }
                var kosong = document.createElement('div');
                kosong.textContent = 'Tidak ada yang cocok';
                kosong.style.cssText = 'padding:10px 12px;color:#888';
                list.appendChild(kosong);
            }
            var cur = labelTerpilih();
            items.forEach(function (x, i) {
                var d = document.createElement('div');
                d.setAttribute('data-i', i); d.setAttribute('role', 'option'); d.textContent = x.t;
                d.style.cssText = 'padding:10px 12px;border-bottom:1px solid #eee;cursor:pointer;word-break:break-word';
                list.appendChild(d);
            });
            hi = q ? (items.length ? 0 : -1) : (strict ? items.findIndex(function (x) { return x.t === cur; }) : -1);
            tandai(true);
            list.style.display = 'block';
            if (aktif && aktif.tutup !== tutup) aktif.tutup();
            aktif = { tutup: tutup, posisi: posisi };
            posisi();
        }
        function tandai(gulir) {
            if (!list) return;
            Array.prototype.forEach.call(list.querySelectorAll('[data-i]'), function (d, i) {
                var on = i === hi;
                d.style.background = on ? '#ffebee' : '#fff';
                d.style.fontWeight = on ? '700' : '400';
                if (on && gulir && d.scrollIntoView) d.scrollIntoView({ block: 'nearest' });
            });
        }
        function tutup() {
            if (list) list.style.display = 'none';
            if (aktif && aktif.tutup === tutup) aktif = null;
        }

        /* ---------- memilih ---------- */
        function pilih(x) {
            if (!x) return;
            if (strict) {
                if (el.value !== x.v) {
                    el.value = x.v;
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                }
                inp.value = labelTerpilih();
            } else {
                inp.value = x.v;
                inp.dispatchEvent(new Event('input', { bubbles: true }));
                inp.dispatchEvent(new Event('change', { bubbles: true }));
            }
            tutup();
        }
        function selesai() {
            tutup();
            if (!strict) return;
            var t = inp.value.trim();
            if (t === '') {
                // kosong hanya sah bila select punya pilihan kosong (mis. baris produk di Jual)
                var kosong = Array.prototype.some.call(el.options, function (op) { return op.value === ''; });
                if (kosong && el.value !== '') {
                    el.value = '';
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                }
                sinkron(); return;
            }
            var all = daftar(), low = t.toLowerCase();
            var cocok = all.filter(function (x) { return x.t.toLowerCase() === low; })[0] ||
                all.filter(function (x) { return x.t.toLowerCase().indexOf(low) === 0; })[0] ||
                all.filter(function (x) { return x.t.toLowerCase().indexOf(low) >= 0; })[0];
            if (cocok && el.value !== cocok.v) {
                el.value = cocok.v;
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
            sinkron();
        }

        /* ---------- peristiwa ---------- */
        inp.addEventListener('focus', function () {
            clearTimeout(tunda);
            try { inp.select(); } catch (e) {}
            gambar(true);
        });
        inp.addEventListener('click', function () {
            if (!list || list.style.display === 'none') gambar(true);
        });
        inp.addEventListener('input', function () { gambar(false); });
        inp.addEventListener('blur', function () { tunda = setTimeout(selesai, 150); });
        inp.addEventListener('keydown', function (e) {
            var buka = list && list.style.display !== 'none';
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (!buka) { gambar(true); return; }
                if (!items.length) return;
                hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
                tandai(true);
            } else if (e.key === 'Enter') {
                if (buka && hi >= 0 && items[hi]) { e.preventDefault(); e.stopPropagation(); pilih(items[hi]); }
            } else if (e.key === 'Escape') {
                if (buka) { e.preventDefault(); e.stopPropagation(); tutup(); if (strict) sinkron(); }
            }
        });

        if (strict) {
            // kode lama yang menulis select.value atau mengganti opsi/atribut tetap tercermin di kotak ketik
            var d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
            Object.defineProperty(el, 'value', {
                configurable: true,
                get: function () { return d.get.call(el); },
                set: function (v) { d.set.call(el, v); sinkron(); }
            });
            el.focus = function (opt) { inp.focus(opt); };
            new MutationObserver(sinkron).observe(el, {
                childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'class']
            });
            sinkron();
        }
    }

    /* gulir atau ubah ukuran (mis. papan ketik muncul): daftar yang terbuka hanya dipindahkan posisinya */
    function geser(e) {
        if (!aktif) return;
        var t = e && e.target;
        if (t && t.getAttribute && t.getAttribute('role') === 'listbox') return;   // gulir di dalam daftar sendiri
        aktif.posisi();
    }
    window.addEventListener('scroll', geser, true);
    window.addEventListener('resize', geser);
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', geser);
        window.visualViewport.addEventListener('scroll', geser);
    }

    App.utils.kombo = kombo;
})();
