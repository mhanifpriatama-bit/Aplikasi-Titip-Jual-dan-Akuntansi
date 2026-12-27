// laporan.js: Laporan dari hasil hitung(): kartu HTML per tab (bukan tabel lebar, supaya muat di layar ponsel). Membaca variabel global H.
const kosong=()=>'<p class="kosong">Belum ada data.</p>',
kv=(a,v,c,t)=>`<div class="kv${t?' t':''}"><span>${a}</span><span class="n ${c||''}">${v}</span></div>`,
kartu=(judul,isi,kanan)=>`<section class="k"><header class="kh"><b>${judul}</b>${kanan||''}</header>${isi}</section>`,
ringkas1=(a,v,c)=>`<div class="kpi1"><span>${a}</span><b class="${c||''}">${v}</b></div>`,
baris=(tgl,ket,kanan,sub)=>`<div class="br"><div class="isi"><span class="tg">${tgl}</span><div>${ket}</div></div><div class="rt">${kanan}<span class="sm">${sub}</span></div></div>`,
sal=a=>{let d=0,k=0;H.J.forEach(j=>j.L.forEach(x=>{if(x.a===a){d+=x.d;k+=x.k}}));return{d,k,s:ND.has(a)?d-k:k-d}},
laba=()=>sal('Penjualan').s-sal('HPP').s-sal('Beban Lini').s-sal('Beban Umum').s-sal('Beban Penyusutan').s;
// Jurnal yang ditampilkan: ringkas per bulan, atau rinci per transaksi.
const JT=()=>mode==='rinci'?H.J:rekap(H.J,H.maxD);
const V={
 jurnal:()=>JT().map(j=>`<section class="k"><header class="kh"><b>${esc(j.ket)}</b><span class="tg">${fd(j.d)} · #${j.no}</span></header>`+
  `<div class="gl h"><span></span><span class="n">Debit</span><span class="n">Kredit</span></div>`+
  j.L.map(x=>`<div class="gb${label(x)?' ada':''}"><div class="gn${x.k&&!x.d?' kr':''}">${x.a}</div><div class="gl s"><span></span><span class="n">${x.d?N(x.d):''}</span><span class="n">${x.k?N(x.k):''}</span></div>${label(x)?`<div class="sm det">${esc(label(x))}</div>`:''}</div>`).join('')+
  '</section>').join('')||kosong(),
 besar:()=>{let s=0;const nd=ND.has(akun),rows=[];
  JT().forEach(j=>j.L.filter(x=>x.a===akun).forEach(x=>{s+=nd?x.d-x.k:x.k-x.d;
   rows.push(baris(fd(j.d),esc(j.ket),`<b>${N(x.d||x.k)} <i class="chip">${x.d?'D':'K'}</i></b>`,'Saldo '+N(s)))}));
  return`<select id="sa" aria-label="Akun">${AK.map(a=>`<option ${a===akun?'selected':''}>${a}</option>`).join('')}</select>`+
   ringkas1('Saldo akhir',R(s))+(rows.length?`<section class="k">${rows.join('')}</section>`:kosong())},
 saldo:()=>{let a=0,b=0;const ok=()=>Math.abs(a-b)<1,
  rows=AK.map(n=>{const v=sal(n);a+=v.d;b+=v.k;return`<div class="gb"><div class="gn">${n}</div><div class="gl s"><span></span><span class="n">${v.d?N(v.d):''}</span><span class="n">${v.k?N(v.k):''}</span></div></div>`}).join('');
  return`<section class="k"><div class="gl h"><span></span><span class="n">Debit</span><span class="n">Kredit</span></div>${rows}`+
   `<div class="gl tt"><b>Total</b><b class="n">${N(a)}</b><b class="n">${N(b)}</b></div></section>`+
   `<p class="${ok()?'ok':'bad'}">${ok()?'Seimbang':'Tidak seimbang: '+R(a-b)}</p>`},
 kas:()=>{let s=0;const rows=[];
  JT().forEach(j=>j.L.filter(x=>x.a==='Kas').forEach(x=>{s+=x.d-x.k;
   rows.push(baris(fd(j.d),esc(j.ket),`<b class="${x.d?'ok':'bad'}">${x.d?'+':'−'}${N(x.d||x.k)}</b>`,'Saldo '+N(s)))}));
  return ringkas1('Saldo kas menurut buku',R(s))+(rows.length?`<section class="k">${rows.join('')}</section>`:kosong())},
 lr:()=>{const m={},g=l=>m[l]=m[l]||{p:0,h:0,b:0,s:0};
  H.J.forEach(j=>j.L.forEach(x=>{const v=x.d-x.k;
   if(x.a==='Penjualan')g(x.l||'Tanpa lini').p-=v;else if(x.a==='HPP')g(x.l).h+=v;
   else if(x.a==='Beban Lini')g(x.l).b+=v;else if(x.a==='Beban Umum')g('Umum').b+=v;
   else if(x.a==='Beban Penyusutan')g(x.l||'Umum').s+=v}));
  const lb=laba();
  return Object.entries(m).map(([l,v])=>{const z=v.p-v.h-v.b-v.s;
   return kartu(esc(l),kv('Penjualan',N(v.p))+kv('HPP',N(v.h))+(v.b?kv('Beban',N(v.b)):'')+(v.s?kv('Penyusutan',N(v.s)):'')+kv('Laba',N(z),z<0?'bad':'ok',1))}).join('')+
   ringkas1('Laba bersih',R(lb),lb<0?'bad':'ok')+'<p class="s">Per lini. Baris "Umum" berisi beban umum dan penyusutan alat umum.</p>'+
   (H.bt.some(x=>!x.tutup&&x.est>0)?'<p class="s">HPP batch yang masih berjalan adalah estimasi; dikoreksi saat batch ditutup.</p>':'')},
 batch:()=>{const m={};H.J.forEach(j=>j.L.forEach(x=>{if(!x.b)return;const k=x.l+'|'+x.b;m[k]=m[k]||{l:x.l,b:x.b,p:0,h:0};
   if(x.a==='Penjualan')m[k].p+=x.k-x.d;if(x.a==='HPP')m[k].h+=x.d-x.k}));
  return Object.values(m).map(v=>{const t=!!(H.bt.find(y=>y.l===v.l&&y.b===v.b)||{}).tutup,z=v.p-v.h;
   return kartu(esc(v.l)+' · '+esc(v.b),kv('Penjualan',N(v.p))+(v.h>0?kv(t?'HPP':'HPP estimasi',N(v.h))+kv(t?'Laba':'Laba sementara',N(z),z<0?'bad':'ok',1):kv('HPP','belum ada')),
    `<span class="chip">${t?'Tutup':'Berjalan'}</span>`)}).join('')||kosong()},
 neraca:()=>{const s=n=>sal(n).s,la=laba(),
  as=s('Kas')+s('Piutang Mitra')+s('Persediaan Bahan')+s('Peralatan')-s('Akumulasi Penyusutan'),
  mo=s('Setoran Modal Pemilik')-s('Prive'),pas=s('Deposit Mitra')+mo+la;
  return kartu('Aset',kv('Kas',N(s('Kas')))+kv('Piutang Mitra',N(s('Piutang Mitra')))+kv('Persediaan Bahan',N(s('Persediaan Bahan')))+
    kv('Peralatan',N(s('Peralatan')))+kv('Akumulasi Penyusutan',N(-s('Akumulasi Penyusutan')))+kv('Total aset',N(as),'',1))+
   kartu('Kewajiban dan modal',kv('Deposit Mitra',N(s('Deposit Mitra')))+kv('Setoran Modal Pemilik',N(s('Setoran Modal Pemilik')))+
    kv('Prive',N(-s('Prive')))+kv('Laba periode berjalan',N(la),la<0?'bad':'')+kv('Total',N(pas),'',1))+
   `<p class="${Math.abs(as-pas)<1?'ok':'bad'}">${Math.abs(as-pas)<1?'Neraca seimbang':'Neraca tidak seimbang: '+R(as-pas)}</p>`}},
TB=[['jurnal','Jurnal'],['besar','Buku besar'],['saldo','Neraca saldo'],['kas','Buku kas'],['lr','Laba rugi'],['batch','Per batch'],['neraca','Neraca']];
