// laporan.js: Laporan dari hasil hitung(): tabel HTML per tab. Membaca variabel global H.
const T=(h,rows)=>`<div class="w"><table><tr>${h.map(x=>`<th class="${/^(Debit|Kredit|Saldo|Masuk|Keluar|Penjualan|HPP|Beban|Penyusutan|Laba|Jumlah)$/.test(x)?'n':''}">${x}</th>`).join('')}</tr>${
 rows.map(r=>`<tr>${r.map(c=>`<td class="${typeof c==='number'?'n':''}">${typeof c==='number'?R(c):c}</td>`).join('')}</tr>`).join('')}</table></div>`,
sal=a=>{let d=0,k=0;H.J.forEach(j=>j.L.forEach(x=>{if(x.a===a){d+=x.d;k+=x.k}}));return{d,k,s:ND.has(a)?d-k:k-d}},
laba=()=>sal('Penjualan').s-sal('HPP').s-sal('Beban Lini').s-sal('Beban Umum').s-sal('Beban Penyusutan').s;
// Jurnal yang ditampilkan: ringkas per bulan, atau rinci per transaksi.
const JT=()=>mode==='rinci'?H.J:rekap(H.J,H.maxD);
const V={
 jurnal:()=>T(['Tgl','No','Keterangan / akun','Debit','Kredit','Label'],JT().flatMap(j=>[[fd(j.d),''+j.no,'<b>'+esc(j.ket)+'</b>','','',''],
  ...j.L.map(x=>['','',(x.k?'&emsp;&emsp;':'&emsp;')+x.a,x.d||'',x.k||'',esc(label(x))])])),
 besar:()=>{let s=0;const nd=ND.has(akun),rows=[];
  JT().forEach(j=>j.L.filter(x=>x.a===akun).forEach(x=>{s+=nd?x.d-x.k:x.k-x.d;rows.push([fd(j.d),esc(j.ket),x.d||'',x.k||'',s])}));
  return`<select id="sa" aria-label="Akun">${AK.map(a=>`<option ${a===akun?'selected':''}>${a}</option>`).join('')}</select>`+T(['Tgl','Keterangan','Debit','Kredit','Saldo'],rows)},
 saldo:()=>{let a=0,b=0;const rows=AK.map(n=>{const v=sal(n);a+=v.d;b+=v.k;return[n,v.d,v.k]});
  rows.push(['<b>Total</b>',a,b]);return T(['Akun','Debit','Kredit'],rows)+`<p class="${Math.abs(a-b)<1?'ok':'bad'}">${Math.abs(a-b)<1?'Seimbang':'Tidak seimbang: '+R(a-b)}</p>`},
 kas:()=>{let s=0;const rows=[];JT().forEach(j=>j.L.filter(x=>x.a==='Kas').forEach(x=>{s+=x.d-x.k;rows.push([fd(j.d),esc(j.ket),x.d||'',x.k||'',s])}));
  return`<p>Saldo kas menurut buku: <b>${R(s)}</b></p>`+T(['Tgl','Keterangan','Masuk','Keluar','Saldo'],rows)},
 lr:()=>{const m={},g=l=>m[l]=m[l]||{p:0,h:0,b:0,s:0};
  H.J.forEach(j=>j.L.forEach(x=>{const v=x.d-x.k;
   if(x.a==='Penjualan')g(x.l||'Tanpa lini').p-=v;else if(x.a==='HPP')g(x.l).h+=v;
   else if(x.a==='Beban Lini')g(x.l).b+=v;else if(x.a==='Beban Umum')g('Umum').b+=v;
   else if(x.a==='Beban Penyusutan')g(x.l||'Umum').s+=v}));
  const rows=Object.entries(m).map(([l,v])=>[esc(l),v.p,v.h,v.b,v.s,v.p-v.h-v.b-v.s]);
  rows.push(['<b>Laba bersih</b>','','','','',laba()]);
  return T(['Lini','Penjualan','HPP','Beban','Penyusutan','Laba'],rows)+'<p>Baris "Umum" berisi beban umum dan penyusutan alat umum.</p>'},
 batch:()=>{const m={};H.J.forEach(j=>j.L.forEach(x=>{if(!x.b)return;const k=x.l+'|'+x.b;m[k]=m[k]||{l:x.l,b:x.b,p:0,h:0};
   if(x.a==='Penjualan')m[k].p+=x.k-x.d;if(x.a==='HPP')m[k].h+=x.d-x.k}));
  return T(['Lini','Batch','Status','Penjualan','HPP','Laba'],Object.values(m).map(v=>
   [esc(v.l),esc(v.b),v.h>0?'Tutup':'Berjalan (HPP belum ada)',v.p,v.h,v.h>0?v.p-v.h:'–']))},
 neraca:()=>{const s=n=>sal(n).s,la=laba(),
  as=s('Kas')+s('Piutang Mitra')+s('Persediaan Bahan')+s('Peralatan')-s('Akumulasi Penyusutan'),
  mo=s('Setoran Modal Pemilik')-s('Prive'),pas=s('Deposit Mitra')+mo+la;
  return T(['Akun','Jumlah'],[['<b>Aset</b>',''],['Kas',s('Kas')],['Piutang Mitra',s('Piutang Mitra')],['Persediaan Bahan',s('Persediaan Bahan')],
   ['Peralatan',s('Peralatan')],['Akumulasi Penyusutan',-s('Akumulasi Penyusutan')],['<b>Total aset</b>',as],
   ['<b>Kewajiban dan modal</b>',''],['Deposit Mitra',s('Deposit Mitra')],['Setoran Modal Pemilik',s('Setoran Modal Pemilik')],
   ['Prive',-s('Prive')],['Laba periode berjalan',la],['<b>Total</b>',pas]])+
   `<p class="${Math.abs(as-pas)<1?'ok':'bad'}">${Math.abs(as-pas)<1?'Neraca seimbang':'Neraca tidak seimbang: '+R(as-pas)}</p>`}},
TB=[['jurnal','Jurnal'],['besar','Buku besar'],['saldo','Neraca saldo'],['kas','Buku kas'],['lr','Laba rugi per lini'],['batch','Laba per batch'],['neraca','Neraca']];
