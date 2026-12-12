// Jalankan: node tests/uji_mesin.cjs   (butuh Node, tanpa paket tambahan)
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const mod=['util.js','akun.js','mesin.js','rekap.js','laporan.js','tutup.js'].map(f=>fs.readFileSync(path.join(root,'js/jurnal',f),'utf8')).join('\n');
const db=JSON.parse(fs.readFileSync(path.join(__dirname,'database-contoh.json'),'utf8'));
const mod2='let mode="rekap";'+mod.replace(/\bH\b/g,'G.H');
const G={H:null};
const r=new Function('G','DB',mod2+`
 G.H=hitung(DB,'next'); return {laba:laba(),neraca:V.neraca(),ok:['jurnal','saldo','kas','lr','batch'].every(k=>V[k]().length>0),H:G.H};`)(G,db);
let gagal=0;const cek=(n,c)=>{console.log((c?'OK   ':'GAGAL ')+n);if(!c)gagal++};
cek('tidak ada peringatan',r.H.W.length===0);
cek('29 jurnal',r.H.J.length===29);
cek('kas akhir 84.000',r.H.kas===84000);
cek('semua jurnal seimbang',r.H.J.every(j=>Math.abs(j.L.reduce((s,x)=>s+x.d-x.k,0))<1));
cek('neraca seimbang',/Neraca seimbang/.test(r.neraca));
cek('HPP batch 26-11-26 = 320.000',r.H.J.some(j=>/Tutup batch 26-11-26/.test(j.ket)&&j.L[0].d===320000));
cek('semua laporan terbentuk',r.ok);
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
process.exit(gagal?1:0);
