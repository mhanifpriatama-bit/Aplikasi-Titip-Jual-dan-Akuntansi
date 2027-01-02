// drive.js: backup harian (paling banyak sekali sehari, bila ada perubahan) ke Google Drive lewat Google Apps Script (gas/Code.gs), hanya unggah.
// Yang disimpan di HP: alamat web app dan token unggah. Password tidak disimpan.
(function () {
    const u = App.utils;
    const KUNCI = 'driveBackup';
    const JEDA = 20000;          // tunggu perubahan beruntun selesai
    const ULANG = 5 * 60000;     // coba lagi setelah gagal
    let timer = null, sibuk = false, urutan = 0;

    function baca() {
        try { return JSON.parse(localStorage.getItem(KUNCI)) || null; } catch (e) { return null; }
    }
    function ubah(isi) {
        const c = baca();
        if (!c) return;
        localStorage.setItem(KUNCI, JSON.stringify(Object.assign(c, isi)));
        tampil();
    }

    function hariIni(waktu) { return !!waktu && new Date(waktu).toDateString() === new Date().toDateString(); }

    const el = function (id) { return document.getElementById(id); };
    function tampil() {
        const c = baca();
        el('driveForm').hidden = true;
        el('btnHubungkan').hidden = !!c && !c.salah;
        el('btnHubungkan').textContent = c && c.salah ? 'Hubungkan ulang' : 'Hubungkan Drive';
        el('driveAktif').hidden = !c;
        el('btnKirimDrive').hidden = !!c && !!c.salah;
        if (!c) { el('driveStatus').textContent = 'Belum terhubung.'; return; }
        const kapan = c.waktu ? new Date(c.waktu) : null;
        el('driveStatus').textContent = (kapan
            ? 'Terakhir tersimpan ' + u.tanggalDMY(kapan) + ' ' + String(kapan.getHours()).padStart(2, '0') + ':' + String(kapan.getMinutes()).padStart(2, '0') + '.'
            : 'Belum ada backup terkirim.') +
            (c.pesan ? ' ' + c.pesan : c.kotor ? (hariIni(c.waktu) ? ' Perubahan sesudahnya dikirim besok.' : ' Ada perubahan yang menunggu dikirim.') : kapan ? ' Data sudah aman di Drive.' : '');
    }

    async function kirimKeGas(url, isi) {
        // text/plain: permintaan sederhana, Apps Script tidak melayani preflight CORS
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(isi) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
    }

    // sidik isi (FNV-1a) supaya data yang sama tidak dikirim dua kali
    function sidikTeks(s) {
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
        return s.length + ':' + (h >>> 0);
    }

    function jadwalkan(ms) {
        clearTimeout(timer);
        timer = setTimeout(function () { kirim(false); }, ms);
    }

    async function kirim(manual) {
        const c = baca();
        if (!c || c.salah || sibuk || App.state.useMemoryFallback || !App.state.db) return;
        // otomatis: hanya bila ada perubahan dan hari ini belum mengirim
        if (!manual && (!c.kotor || hariIni(c.waktu))) return;
        if (!navigator.onLine) { ubah({ pesan: '' }); if (manual) u.showNotif('Sedang offline, dikirim saat online'); return; }
        sibuk = true;
        const awal = urutan;
        try {
            const data = await App.backup.kumpulkan();
            // database kosong tidak dikirim, supaya tidak menggeser backup yang berisi
            if (!['mitra', 'produk', 'penjualan', 'kas', 'pengeluaran', 'rekap', 'produksiLog'].some(function (n) { return (data[n] || []).length; })) {
                ubah({ kotor: false, pesan: '' });
                if (manual) u.showNotif('Data masih kosong, tidak dikirim');
                return;
            }
            const teks = JSON.stringify({ aplikasi: 'CatatTitipan', versi: 1, data: data });
            const sidik = sidikTeks(teks);
            if (!manual && sidik === c.sidik) { ubah({ kotor: false, pesan: '' }); return; }
            const hasil = await kirimKeGas(c.url, { aksi: 'simpan', token: c.token, isi: teks });
            if (!hasil.ok) {
                if (hasil.kode === 'token') { ubah({ salah: true, pesan: hasil.error + '.' }); return; }
                throw new Error(hasil.error);
            }
            const lagi = urutan !== awal; // ada perubahan baru selama mengirim
            ubah({ sidik: sidik, waktu: Date.now(), kotor: lagi, pesan: '' });
            if (lagi) jadwalkan(JEDA);
            if (manual) u.showNotif('Backup tersimpan di Drive');
        } catch (err) {
            console.warn('Backup Drive gagal:', err);
            ubah({ pesan: 'Gagal mengirim (' + err.message + '), akan dicoba lagi.' });
            jadwalkan(ULANG);
            if (manual) u.showNotif('Gagal mengirim ke Drive');
        } finally { sibuk = false; }
    }

    // Semua penulisan data lewat IDBDatabase.transaction('readwrite'), dari modul mana pun.
    const asli = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function () {
        const tx = asli.apply(this, arguments);
        if (arguments[1] === 'readwrite') tx.addEventListener('complete', function () {
            urutan++;
            if (!baca()) return;
            ubah({ kotor: true });
            jadwalkan(JEDA);
        });
        return tx;
    };

    function putuskan() {
        clearTimeout(timer);
        localStorage.removeItem(KUNCI);
        tampil();
    }

    el('btnHubungkan').addEventListener('click', function () {
        const c = baca();
        el('driveForm').hidden = false;
        el('btnHubungkan').hidden = true;
        el('driveUrl').value = c ? c.url : '';
        el('driveSandi').value = '';
        el('driveUrl').focus();
    });
    el('btnDriveBatal').addEventListener('click', tampil);
    el('driveForm').addEventListener('submit', async function (e) {
        e.preventDefault();
        const url = el('driveUrl').value.trim(), sandi = el('driveSandi').value;
        if (!/^https:\/\/script\.google\.com\/(a\/[^\/]+\/)?macros\/s\/[\w-]+\/exec$/.test(url)) { u.showNotif('Alamat harus URL web app yang berakhiran /exec'); return; }
        if (!sandi) { u.showNotif('Password wajib diisi'); return; }
        if (!navigator.onLine) { u.showNotif('Menghubungkan perlu internet'); return; }
        const tombol = el('btnDriveSambung');
        tombol.disabled = true;
        try {
            const hasil = await kirimKeGas(url, { aksi: 'hubungkan', password: sandi });
            if (!hasil.ok || !hasil.token) { u.showNotif(hasil.error || 'Gagal menghubungkan'); return; }
            localStorage.setItem(KUNCI, JSON.stringify({ url: url, token: hasil.token, kotor: true }));
            el('driveSandi').value = '';
            tampil();
            u.showNotif('Drive terhubung');
            kirim(true);
        } catch (err) {
            console.warn(err);
            u.showNotif('Tidak bisa menghubungi GAS. Periksa URL dan akses "Anyone"');
        } finally { tombol.disabled = false; }
    });
    el('btnKirimDrive').addEventListener('click', function () { kirim(true); });
    el('btnPutuskan').addEventListener('click', async function () {
        if (await u.konfirmasi('Putuskan Drive? Backup otomatis berhenti. File di Drive tetap ada.')) putuskan();
    });

    window.addEventListener('online', function () { jadwalkan(2000); });
    document.addEventListener('visibilitychange', function () { jadwalkan(2000); });
    window.addEventListener('load', function () { tampil(); jadwalkan(5000); });

    App.drive = { putuskan: putuskan };
})();
