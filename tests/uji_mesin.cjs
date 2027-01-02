// Jalankan: node tests/uji_mesin.cjs   (butuh Node, tanpa paket tambahan)
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const mod=['util.js','akun.js','mesin.js','rekap.js','laporan.js','tutup.js'].map(f=>fs.readFileSync(path.join(root,'js/jurnal',f),'utf8')).join('\n');
const db=JSON.parse(fs.readFileSync(path.join(__dirname,'database-contoh.json'),'utf8'));
const mod2='let mode="rekap";'+mod.replace(/\bH\b/g,'G.H');
const G={H:null};
const r=new Function('G','DB',mod2+`
 G.H=hitung(DB,'next'); return {laba:laba(),neraca:V.neraca(),ok:['jurnal','saldo','kas','lr','batch'].every(k=>V[k]().length>0),H:G.H,laporanHarian,normalisasiNomorWALaporan};`)(G,db);
let gagal=0;const cek=(n,c)=>{console.log((c?'OK   ':'GAGAL ')+n);if(!c)gagal++};
cek('tidak ada peringatan',r.H.W.length===0);
cek('29 jurnal',r.H.J.length===29);
cek('kas akhir 84.000',r.H.kas===84000);
cek('semua jurnal seimbang',r.H.J.every(j=>Math.abs(j.L.reduce((s,x)=>s+x.d-x.k,0))<1));
cek('neraca seimbang',/Neraca seimbang/.test(r.neraca));
cek('HPP batch 26-11-26 = 320.000',r.H.J.some(j=>/Tutup batch 26-11-26/.test(j.ket)&&j.L[0].d===320000));
cek('semua laporan terbentuk',r.ok);
const laporanWA=r.laporanHarian({
 mitra:[{NamaMitra:'Mitra titip',StatusTitip:true,Titipan:[{nama:'Produk P',qty:3}],Saldo:-500},
  {NamaMitra:'Mitra deposit',StatusTitip:false,Titipan:[],Saldo:700}],
 produk:[{nama:'Produk P'},{nama:'Stok nol'}],produksiLog:[{produk:'Produk P',qty:10},{produk:'Stok nol',qty:2}],
 penjualan:[{produk:'Produk P',laku:2},{produk:'Stok nol',laku:2}],
 kas:[{waktu:'2027-01-02T02:00:00.000Z',jenis:'masuk',jumlah:10000},
  {waktu:'2027-01-02T02:00:00.000Z',jenis:'keluar',jumlah:2000}],
 pengeluaran:[{tgl:'02-01-27',jumlah:5000},{tgl:'01-01-27',jumlah:1000}],
 rekap:[{jurnal:[{L:[{a:'Penjualan',p:'Produk P',q:1}]}]}],
 order:[{namaMitra:'Mitra order',items:[{produk:'Produk P',qty:2}]}]
},[{d:'2027-01-02',L:[{a:'Penjualan',d:0,k:100000},{a:'HPP',d:40000,k:0},{a:'Beban Umum',d:10000,k:0}]}],Date.UTC(2027,0,2,3,4));
cek('laporan WA memuat tanggal WIB dan waktu',laporanWA.includes('Sabtu, 2 Januari 2027')&&laporanWA.includes('Pukul : 10:04'));
cek('laporan WA memuat seluruh bagian',[
 '*LAPORAN HARIAN*','*A. KAS*','*B. Status Titipan Aktif*','*C. Status Piutang/Deposit*',
 '*D. Stok*','*E. Order Aktif*','*F. Laba Harian*'
].every(x=>laporanWA.includes(x)));
cek('laporan WA memuat kas, titipan, piutang, deposit, stok, order, dan laba',[
 'Kas masuk : Rp10.000','Kas keluar : Rp7.000','Mitra titip  Produk P  3',
 'Mitra titip  Rp500','Mitra deposit  Rp700','Produk P  4',
 'Mitra order  Produk P  2','Rp50.000','(berdasar HPP estimasi)'
].every(x=>laporanWA.includes(x)));
cek('laporan WA menyembunyikan produk dengan stok nol',!laporanWA.includes('Stok nol'));
cek('nomor WA menerima format lokal dan internasional',[
 ['081234567890','6281234567890'],['+6281234567890','6281234567890'],
 ['83869424927','6283869424927'],['00442079460000','442079460000']
].every(([input,hasil])=>r.normalisasiNomorWALaporan(input)===hasil));
cek('nomor WA kosong atau terlalu panjang ditolak',
 r.normalisasiNomorWALaporan('')===''&&r.normalisasiNomorWALaporan('1234567890123456')==='');
const hit=d=>new Function('G','DB',mod2+"G.H=hitung(DB,'next');return G.H;")({H:null},d),salin=()=>JSON.parse(JSON.stringify(db));
const a=salin();a.data.pengeluaran[1].tgl='01/12/26';const ha=hit(a);
cek('tanggal dd/mm/yy dikenali, tanpa peringatan',ha.W.length===0&&ha.J.every(j=>j.d>'2020'));
const b=salin();b.data.pengeluaran[1].tgl='xx';const hb=hit(b);
cek('tanggal tak dikenal memberi peringatan',hb.W.some(w=>/Tanggal pengeluaran tidak dikenal/.test(w)));
const c=salin();c.data.pengeluaran.forEach(e=>{if(e.kat==='B'&&e.f.produk==='Singkong')e.f.produk='singkong'});const hc=hit(c);
cek('lini beda huruf besar/kecil tetap satu lini (HPP 320.000)',hc.J.length===29&&hc.J.some(j=>/Tutup batch 26-11-26/.test(j.ket)&&j.L[0].d===320000));
const rk=new Function(mod2+'return rekap')()(r.H.J,r.H.maxD),
total=J=>{const m={};J.forEach(j=>j.L.forEach(x=>{const k=[x.a,x.l,x.b,x.p].join('|');m[k]=m[k]||[0,0,0];m[k][0]+=x.d;m[k][1]+=x.k;m[k][2]+=x.q}));return JSON.stringify(Object.entries(m).sort())};
cek('rekap: total per akun/lini/batch/produk sama dengan rinci',total(rk)===total(r.H.J));
cek('rekap: lebih ringkas dan tiap jurnal seimbang',rk.length<r.H.J.length&&rk.every(j=>Math.abs(j.L.reduce((s,x)=>s+x.d-x.k,0))<1));
let kas=0;cek('rekap: saldo kas tidak pernah negatif',rk.every(j=>{j.L.forEach(x=>{if(x.a==='Kas')kas+=x.d-x.k});return kas>-1})&&kas===r.H.kas);
const tutup=new Function(mod2+'return {ringkas,sidik,hitung}')();
for(const s of ['2026-11-30','2026-12-31']){const h=tutup.ringkas(salin(),'next',s);
 cek('tutup '+s+': angka per bulan sama ('+h.nota+' nota, '+h.biaya+' biaya diringkas)',h.sama);
 cek('tutup '+s+': neraca dan kas tetap',tutup.hitung(h.db,'next').kas===r.H.kas)}
const dua=tutup.ringkas(tutup.ringkas(salin(),'next','2026-11-30').db,'next','2026-12-31');
cek('tutup dua kali berturut tetap sama',dua.sama&&tutup.sidik(tutup.hitung(dua.db,'next'))===tutup.sidik(r.H));
// ---- HPP estimasi per penjualan, koreksi saat batch ditutup ----
const hppBatch=(H,b)=>H.J.reduce((t,j)=>t+j.L.filter(x=>x.a==='HPP'&&x.b===b).reduce((u,x)=>u+x.d-x.k,0),0);
cek('contoh: penjualan batch berjalan sudah dibebani HPP estimasi',hppBatch(r.H,'03-12-26')>0&&r.H.J.some(j=>j.t==='jual'&&j.L.some(x=>x.a==='HPP')));
const e=salin(),waktu='2026-11-28T03:00:00.000Z',nota={noTransaksi:1796000000000,waktu,mitraId:null,namaMitra:'Umum',saldoSebelum:0,saldoSesudah:0};
e.data.penjualan.push({...nota,sumber:'jual',produk:'Keripik Singkong',batch:'26-11-26',laku:40,hargaTitip:10000,subtotal:400000,hppSatuan:5000});
e.data.kas.push({...nota,sumber:'jual',jenis:'masuk',jumlah:400000});
const he=hit(e);
cek('estimasi 40x5.000 lalu koreksi: HPP final batch 26-11-26 tetap 320.000',hppBatch(he,'26-11-26')===320000);
cek('koreksi tercatat sebagai satu jurnal tutup batch (120.000)',he.J.some(j=>/Tutup batch 26-11-26.*koreksi/.test(j.ket)&&j.L[0].d===120000));
cek('estimasi tidak menyentuh kas: jurnal nota itu hanya Kas 400.000 untuk penjualan',he.J.some(j=>j.t==='jual'&&j.d==='2026-11-28'&&j.L.filter(x=>x.a==='Kas').reduce((t,x)=>t+x.d-x.k,0)===400000&&j.L.some(x=>x.a==='HPP'&&x.d===200000)));
cek('estimasi: semua jurnal seimbang, tanpa peringatan',he.J.every(j=>Math.abs(j.L.reduce((s,x)=>s+x.d-x.k,0))<1)&&he.W.length===0);
const he2=tutup.ringkas(e,'next','2026-12-31');
cek('estimasi + tutup bulan: angka per bulan sama dan HPP final tetap',he2.sama&&hppBatch(tutup.hitung(he2.db,'next'),'26-11-26')===320000);
const f=salin();f.data.penjualan.forEach(x=>{if(x.produk==='Emping Melinjo')x.hppSatuan=1});
cek('angka yang tersimpan saat dijual dipakai, bukan Harga kulak sekarang',hppBatch(hit(f),'02-12-26')===f.data.penjualan.filter(x=>x.produk==='Emping Melinjo').reduce((t,x)=>t+x.laku,0));
const g=salin();g.data.produk.forEach(x=>{if(x.nama==='Emping Melinjo'){x.hargaKulak=null;x.daftarBatch.forEach(y=>y.hargaKulak=null)}});
const hg=hit(g);
cek('Harga kulak kosong: tanpa HPP estimasi dan ada peringatan',hppBatch(hg,'02-12-26')===0&&hg.W.some(w=>/Emping Melinjo.*HPP estimasi belum diisi/.test(w)));
cek('tanpa estimasi: HPP batch tidak berubah dari perilaku lama (kas tetap)',hg.kas===r.H.kas);
// urutan dalam satu hari menurut jam
const jm=(jamBeli)=>{const q={aplikasi:'x',versi:1,data:{mitra:[],produk:[],rekap:[],order:[],
 penjualan:[{id:1,noTransaksi:1,waktu:'2026-12-26T12:00:00.000Z',mitraId:0,namaMitra:'Umum',saldoSebelum:0,saldoSesudah:0,produk:'P',batch:'26-12-26',laku:1,hargaTitip:13000,subtotal:13000,sumber:'jual'}],
 kas:[{id:1,noTransaksi:1,waktu:'2026-12-26T12:00:00.000Z',jenis:'masuk',jumlah:13000}],
 pengeluaran:[{id:5,tgl:'26-12-26',kat:'B',ket:'B Ubi Madu 26-12-26',f:{produk:'Ubi Madu',batch:'26-12-26'},jumlah:2250000}]}};
 if(jamBeli)q.data.pengeluaran[0].jam=jamBeli;return hit(q)};
cek('beli jam 18:00 lalu jual 19:00: setoran 2.250.000, kas akhir 13.000',jm('18:00').kas===13000&&jm('18:00').J.some(j=>j.t==='modal'&&j.L[0].d===2250000));
cek('pengeluaran tanpa jam: perilaku lama (kas masuk dulu, kas akhir 0)',jm('').kas===0);
cek('beli jam 20:00 setelah jual 19:00: kas akhir 0',jm('20:00').kas===0);
process.exit(gagal?1:0);
