// Penerima backup "Titip Jual". Hanya MENYIMPAN: tidak ada fungsi membaca atau mengirim balik isi Drive.
// Pasang: Project Settings > Script Properties > PASSWORD (minimal 8 karakter), jalankan siapkan(),
// lalu Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
var MAKS_FILE = 3; // satu file per hari, jadi 3 hari terakhir
var AWALAN = 'backup-otomatis-';
var NAMA_FOLDER = 'Backup Titip Jual';

// Jalankan sekali dari editor untuk memberi izin Drive dan membuat folder.
function siapkan() {
  Logger.log('Folder backup: ' + folderBackup().getUrl());
}

function doPost(e) {
  try {
    var minta = JSON.parse(e.postData.contents);
    var sandi = PropertiesService.getScriptProperties().getProperty('PASSWORD');
    if (!sandi || sandi.length < 8) return jawab({ ok: false, error: 'PASSWORD di Script Properties belum diisi (minimal 8 karakter)' });
    // Token dihitung dari password: HP tidak menyimpan password, dan ganti password mencabut token lama.
    var token = Utilities.base64Encode(Utilities.computeHmacSha256Signature('unggah-backup', sandi, Utilities.Charset.UTF_8));

    if (minta.aksi === 'hubungkan') {
      if (minta.password !== sandi) return tolak('password', 'Password salah');
      return jawab({ ok: true, token: token });
    }
    if (minta.aksi === 'simpan') {
      if (minta.token !== token) return tolak('token', 'Sambungan tidak berlaku, hubungkan ulang');
      return jawab({ ok: true, file: simpan(minta.isi) });
    }
    return jawab({ ok: false, error: 'Aksi tidak dikenal' });
  } catch (err) {
    return jawab({ ok: false, error: String(err && err.message || err) });
  }
}

function simpan(isi) {
  if (JSON.parse(isi).aplikasi !== 'CatatTitipan') throw new Error('Bukan file backup aplikasi');
  var kunci = LockService.getScriptLock();
  kunci.waitLock(30000);
  try {
    var folder = folderBackup();
    var nama = AWALAN + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd-HHmmss-SSS') + '.json';
    folder.createFile(nama, isi, 'application/json');
    var hariIni = nama.slice(0, AWALAN.length + 8); // awalan + yyyyMMdd
    // Satu file per hari (yang terbaru), sisakan MAKS_FILE hari; yang lama masuk Sampah Drive. File lain di folder tidak disentuh.
    var daftar = [], it = folder.getFiles();
    while (it.hasNext()) {
      var f = it.next();
      if (f.getName().indexOf(AWALAN) === 0) daftar.push(f);
    }
    daftar.sort(function (a, b) { return b.getName().localeCompare(a.getName()); });
    var simpanan = 0;
    daftar.forEach(function (f) {
      var samaHariIni = f.getName() !== nama && f.getName().indexOf(hariIni) === 0;
      if (samaHariIni || ++simpanan > MAKS_FILE) f.setTrashed(true);
    });
    return nama;
  } finally {
    kunci.releaseLock();
  }
}

function folderBackup() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  var folder = DriveApp.createFolder(NAMA_FOLDER);
  p.setProperty('FOLDER_ID', folder.getId());
  return folder;
}

function tolak(kode, pesan) {
  Utilities.sleep(2000); // memperlambat tebak-tebakan password
  return jawab({ ok: false, kode: kode, error: pesan });
}

function jawab(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
