// tutup.js: Tutup bulan. Menyusun data ringkas dari data lengkap. Tidak menyentuh DOM atau database.
// Diringkas: nota penjualan/pelunasan dan biaya (C) sampai 'sampai'. Bahan (B) dan alat (A) tetap rinci.
// Nota terakhir mitra yang masih punya utang/deposit tetap rinci, supaya bisa dilunasi dari Riwayat.
function sidik(X){const m={};X.J.forEach(j=>j.L.forEach(x=>{const k=[j.d.slice(0,7),x.a,x.l,x.b,x.p].join('|'),v=m[k]=m[k]||[0,0,0];v[0]+=x.d;v[1]+=x.k;v[2]+=x.q}));
 return JSON.stringify([X.kas,Object.keys(m).sort().map(k=>[k,m[k].map(Math.round)])])}
function ringkas(db,dep,sampai){
 const D=db.data,X=hitung(db,dep),semua=(D.penjualan||[]).concat(D.kas||[]),akhir={},simpan=new Set();
 semua.forEach(r=>{if(r.mitraId!=null&&(!akhir[r.mitraId]||r.noTransaksi>akhir[r.mitraId]))akhir[r.mitraId]=r.noTransaksi});
 (D.mitra||[]).forEach(m=>{if(m.Saldo&&akhir[m.id]!=null)simpan.add(String(akhir[m.id]))});
 const nota=new Set(semua.filter(r=>wib(r.waktu)<=sampai&&!simpan.has(String(r.noTransaksi))).map(r=>String(r.noTransaksi))),
 biaya=new Set((D.pengeluaran||[]).filter(e=>{const d=tg(e.tgl)||ymd(e.tgl);return e.kat==='C'&&d&&d<=sampai}).map(e=>e.id)),
 pilih=X.J.filter(j=>!j.tetap&&j.d<=sampai&&(j.t==='modal'||(j.t==='jual'&&nota.has(String(j.id)))||(j.t==='C'&&biaya.has(j.id)))),
 jurnal=rekap(pilih,sampai).map(j=>({d:j.d,t:j.t,ket:j.ket,L:j.L})),
 pertama=X.bt.filter(x=>x.first&&x.first<=sampai).map(x=>({l:x.l,b:x.b,d:x.first})),
 sisa=(a,s,f)=>(a||[]).filter(x=>!s.has(f(x))),
 baru={...db,data:{...D,penjualan:sisa(D.penjualan,nota,r=>String(r.noTransaksi)),kas:sisa(D.kas,nota,r=>String(r.noTransaksi)),
  pengeluaran:sisa(D.pengeluaran,biaya,e=>e.id),rekap:(D.rekap||[]).concat({id:sampai+'#'+((D.rekap||[]).length+1),sampai,jurnal,pertama})}};
 return{db:baru,nota:nota.size,biaya:biaya.size,sama:sidik(X)===sidik(hitung(baru,dep))}}
