// mesin.js: Mesin jurnal: backup JSON -> daftar jurnal. Tidak menyentuh DOM.
function hitung(db,dep){
 const D=db.data||{},P=D.produk||[],W=[],lini={},aktif={},ev=[],bt={},As=[],CL={},
 cl=n=>{n=String(n==null?'':n).trim();if(!n)return n;const k=n.toLowerCase();return CL[k]||(CL[k]=n)},
 ln=(a,d,k,l,b,p,q)=>({a,d:d||0,k:k||0,l:l||'',b:b||'',p:p||'',q:q||0}),
 B=(l,b)=>bt[l+'|'+b]=bt[l+'|'+b]||{l,b,biaya:0,first:null};
 P.forEach(p=>{const l=p.bahan?cl(p.bahan):'Tanpa lini';lini[p.nama]=l;aktif[l]=nb(p.batch);
  if(!p.bahan)W.push('Produk "'+p.nama+'" tidak punya Bahan, penjualannya masuk "Tanpa lini".');
  (p.daftarBatch||[]).forEach(x=>B(l,nb(x.batch)))});
 // Rekap tutup bulan: jurnal tersimpan dipakai apa adanya; sampai tanggal 'batas' modal tidak dihitung ulang.
 const Rk=D.rekap||[],batas=Rk.reduce((m,r)=>r.sampai>m?r.sampai:m,'');
 const nt={},ks={};
 (D.penjualan||[]).forEach(r=>(nt[r.noTransaksi]=nt[r.noTransaksi]||[]).push(r));
 (D.kas||[]).forEach(r=>(ks[r.noTransaksi]=ks[r.noTransaksi]||[]).push(r));
 new Set([...Object.keys(nt),...Object.keys(ks)]).forEach(n=>{
  const rs=nt[n]||[],kk=ks[n]||[],ref=rs[0]||kk[0],d=wib(ref.waktu),L=[],
  k=kk.reduce((s,x)=>s+(x.jenis==='keluar'?-1:1)*num(x.jumlah),0),
  sb=num(ref.saldoSebelum),sa=num(ref.saldoSesudah),
  dp=Math.max(-sa,0)-Math.max(-sb,0),dd=Math.max(sa,0)-Math.max(sb,0);
  if(k>0)L.push(ln('Kas',k));if(k<0)L.push(ln('Kas',0,-k));
  if(dp>0)L.push(ln('Piutang Mitra',dp));if(dp<0)L.push(ln('Piutang Mitra',0,-dp));
  if(dd>0)L.push(ln('Deposit Mitra',0,dd));if(dd<0)L.push(ln('Deposit Mitra',-dd));
  rs.forEach(r=>{const l=lini[r.produk]||'Tanpa lini',b=nb(r.batch,d),x=B(l,b);
   L.push(ln('Penjualan',0,num(r.subtotal),l,b,r.produk,num(r.laku)));if(!x.first||d<x.first)x.first=d});
  ev.push({t:'jual',id:n,d,o:k<0?1:0,s:new Date(ref.waktu).getTime(),
   ket:(rs.length?'Penjualan':k>0?'Pelunasan':'Pengembalian deposit')+' – '+(ref.namaMitra||'Umum'),L})});
 (D.pengeluaran||[]).forEach(e=>{
  const d0=tg(e.tgl)||ymd(e.tgl),d=d0||'2000-01-01',f=e.f||{},j=num(e.jumlah),L=[];
  if(!d0)W.push('Tanggal pengeluaran tidak dikenal ("'+e.tgl+'"): '+(e.ket||'')+'. Dicatat sebagai 01-01-2000.');
  if(e.kat==='B'){const lp=cl(f.produk),b=nb(f.batch,d),x=B(lp,b);x.biaya+=j;
   L.push(ln('Persediaan Bahan',j,0,lp,b))}
  else if(e.kat==='C'){const l=f.lini&&f.lini.toLowerCase()!=='umum'?cl(f.lini):'';L.push(ln(l?'Beban Lini':'Beban Umum',j,0,l))}
  else if(e.kat==='A'){const l=f.lini&&f.lini.toLowerCase()!=='umum'?cl(f.lini):'';L.push(ln('Peralatan',j,0,l));
   As.push({d,j,l,ket:f.alat||e.ket,masa:num(f.masa)})}
  else if(e.kat==='P')L.push(ln('Prive',j,0));
  else W.push('Kategori pengeluaran tidak dikenal: '+e.ket);
  L.push(ln('Kas',0,j));ev.push({t:e.kat,id:e.id,d,o:1,s:e.id||0,ket:e.ket,L})});
 Rk.forEach(r=>{(r.jurnal||[]).forEach(j=>ev.push({t:j.t,tetap:true,d:j.d,o:j.t==='modal'?-1:0,s:0,ket:j.ket,L:j.L.map(x=>({...x}))}));
  (r.pertama||[]).forEach(p=>{const x=B(cl(p.l),p.b);if(!x.first||p.d<x.first)x.first=p.d})});
 const maxD=ev.reduce((m,e)=>e.d>m?e.d:m,'0000');
 As.forEach(a=>{if(a.masa<=0){W.push('Alat "'+a.ket+'" tanpa masa pakai, tidak disusutkan.');return}
  const st=mi(a.d)+(dep==='next'?1:0),per=Math.round(a.j/a.masa);
  for(let i=0;i<a.masa;i++){const m=st+i;if(m>mi(maxD))break;const v=i===a.masa-1?a.j-per*(a.masa-1):per;
   ev.push({d:eom(m),o:2,s:0,ket:'Penyusutan '+a.ket,L:[ln('Beban Penyusutan',v,0,a.l),ln('Akumulasi Penyusutan',0,v,a.l)]})}});
 const all=Object.values(bt);
 // Tanggal HPP = penjualan pertama batch berikutnya (batch bertanggal lebih baru di lini yang sama),
 // sehingga bulan yang sudah lewat tidak berubah saat batch diganti.
 all.filter(x=>x.biaya>0&&aktif[x.l]!==undefined&&x.b!==aktif[x.l]).forEach(x=>{
  const u=ymd(x.b),c=all.filter(y=>y.l===x.l&&y.first&&u&&ymd(y.b)>u).map(y=>y.first).sort()[0];
  if(!c){W.push('Batch '+x.b+' ('+x.l+'): HPP belum dicatat, menunggu penjualan batch berikutnya.');return}
  ev.push({d:c,o:2,s:1,ket:'Tutup batch '+x.b+' ('+x.l+')',
   L:[ln('HPP',x.biaya,0,x.l,x.b),ln('Persediaan Bahan',0,x.biaya,x.l,x.b)]})});
 ev.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.o-b.o||a.s-b.s);
 let kas=0,no=0;const J=[],kn=L=>L.filter(x=>x.a==='Kas').reduce((s,x)=>s+x.d-x.k,0),
 post=(d,ket,L,t,id,tetap)=>{const a=L.reduce((s,x)=>s+x.d,0),b=L.reduce((s,x)=>s+x.k,0);
  if(Math.abs(a-b)>1)W.push('Jurnal tidak seimbang: '+ket+' ('+R(a-b)+')');
  J.push({no:++no,d,ket,L,t,id,tetap});kas+=kn(L)};
 ev.forEach(e=>{const net=kn(e.L);
  if(e.d>batas&&net<0&&kas+net<-0.5){const v=-(kas+net);
   post(e.d,'Setoran modal otomatis untuk: '+e.ket,[ln('Kas',v),ln('Setoran Modal Pemilik',0,v)],'modal')}
  post(e.d,e.ket,e.L,e.t,e.id,e.tetap)});
 return{J,W,maxD,kas,bt:all,aktif,batas}}
