// rekap.js: Ringkas jurnal per bulan untuk tampilan. Tidak mengubah hasil hitung().
// Yang diringkas: setoran modal, penjualan/pelunasan, beli bahan, biaya. Sisanya tetap satu per satu.
const RK={modal:'setoran modal',jual:'penjualan dan pelunasan',B:'pembelian bahan',C:'biaya'},
BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function rekap(J,maxD){
 const g={},urut=Object.keys(RK),out=[];
 J.forEach((j,i)=>{const bln=j.d.slice(0,7),r=urut.indexOf(j.t);
  if(r<0){out.push({bln,r:urut.length,i,j});return}
  let x=g[bln+j.t];
  if(!x){const akhir=eom(mi(j.d));
   x=g[bln+j.t]={bln,r,i,m:{},j:{d:akhir<maxD?akhir:maxD,t:j.t,ket:'Rekap '+RK[j.t]+' '+BL[+bln.slice(5)-1]+' '+bln.slice(0,4)}};out.push(x)}
  j.L.forEach(y=>{const k=JSON.stringify([y.a,y.d>0,y.l,y.b,y.p]),z=x.m[k];
   if(z){z.d+=y.d;z.k+=y.k;z.q+=y.q}else x.m[k]={...y}})});
 out.sort((a,b)=>a.bln<b.bln?-1:a.bln>b.bln?1:a.r-b.r||a.i-b.i);
 return out.map((x,n)=>({...x.j,no:n+1,L:x.m?Object.values(x.m).sort((a,b)=>(b.d>0)-(a.d>0)||AK.indexOf(a.a)-AK.indexOf(b.a)||(a.l+a.p+a.b).localeCompare(b.l+b.p+b.b)):x.j.L}))}
const label=x=>[x.p,x.l,x.b,x.q?'qty '+x.q:''].filter(Boolean).join(' · ');
