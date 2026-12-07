// Jalankan: node tests/uji_mesin.js   (butuh Node, tanpa paket tambahan)
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const mod=['util.js','akun.js','mesin.js','laporan.js'].map(f=>fs.readFileSync(path.join(root,'src/js',f),'utf8')).join('\n');
const db=JSON.parse(fs.readFileSync(path.join(__dirname,'database-contoh.json'),'utf8'));
const mod2=mod.replace(/\bH\b/g,'G.H');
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
process.exit(gagal?1:0);
