// laporan.js: Laporan dari hasil hitung(): kartu HTML per tab (bukan tabel lebar, supaya muat di layar ponsel). Membaca variabel global H.
const kosong=()=>'<p class="kosong">Belum ada data.</p>',
kv=(a,v,c,t)=>`<div class="kv${t?' t':''}"><span>${a}</span><span class="n ${c||''}">${v}</span></div>`,
kartu=(judul,isi,kanan)=>`<section class="k"><header class="kh"><b>${judul}</b>${kanan||''}</header>${isi}</section>`,
ringkas1=(a,v,c)=>`<div class="kpi1"><span>${a}</span><b class="${c||''}">${v}</b></div>`,
baris=(tgl,ket,kanan,sub)=>`<div class="br"><div class="isi"><span class="tg">${tgl}</span><div>${ket}</div></div><div class="rt">${kanan}<span class="sm">${sub}</span></div></div>`,
sal=a=>{let d=0,k=0;H.J.forEach(j=>j.L.forEach(x=>{if(x.a===a){d+=x.d;k+=x.k}}));return{d,k,s:ND.has(a)?d-k:k-d}},
laba=()=>sal('Penjualan').s-sal('HPP').s-sal('Beban Lini').s-sal('Beban Umum').s-sal('Beban Penyusutan').s;
function laporanHarian(D,J,now){
 const tanggal=wib(now),menit=mnt(now),hari=new Date(tanggal+'T12:00:00+07:00').toLocaleDateString('id-ID',
  {weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'}),
 pukul=String(Math.floor(menit/60)).padStart(2,'0')+':'+String(menit%60).padStart(2,'0'),
 teks=v=>String(v==null?'':v).replace(/[\r\n]+/g,' '),
 jumlah=v=>(Math.round((Number(v)||0)*1000)/1000).toLocaleString('id-ID',{maximumFractionDigits:3}),
 mitra=D.mitra||[],penjualan=D.penjualan||[],kas=D.kas||[],pengeluaran=D.pengeluaran||[],masuk=kas.filter(x=>x.jenis!=='keluar'&&x.waktu&&wib(x.waktu)===tanggal)
  .reduce((s,x)=>s+num(x.jumlah),0),keluar=kas.filter(x=>x.jenis==='keluar'&&x.waktu&&wib(x.waktu)===tanggal)
  .reduce((s,x)=>s+num(x.jumlah),0)+pengeluaran.filter(x=>tg(x.tgl)===tanggal)
  .reduce((s,x)=>s+num(x.jumlah),0),titip=[],piutang=[],deposit=[],stok={};
 mitra.forEach(m=>{
  if(m.StatusTitip)(m.Titipan||[]).forEach(x=>titip.push(`${teks(m.NamaMitra)}  ${teks(x.nama)}  ${jumlah(x.qty)}`));
  const saldo=num(m.Saldo);
  if(saldo<0)piutang.push(`${teks(m.NamaMitra)}  ${R(-saldo)}`);
  if(saldo>0)deposit.push(`${teks(m.NamaMitra)}  ${R(saldo)}`);
 });
 const tambah=(nama,n)=>{stok[nama]=(stok[nama]||0)+(Number(n)||0)};
 (D.produksiLog||[]).forEach(x=>tambah(x.produk,x.jenis==='rusak'?-x.qty:x.qty));
 penjualan.forEach(x=>tambah(x.produk,-x.laku));
 (D.rekap||[]).forEach(r=>(r.jurnal||[]).forEach(j=>j.L.forEach(x=>{if(x.a==='Penjualan'&&x.p)tambah(x.p,-x.q)})));
 const titipQty={};mitra.forEach(m=>{if(m.StatusTitip)(m.Titipan||[]).forEach(x=>{titipQty[x.nama]=(titipQty[x.nama]||0)+(Number(x.qty)||0)})});
 Object.keys(titipQty).forEach(n=>tambah(n,-titipQty[n]));
 const produk=(D.produk||[]).filter(x=>Number(stok[x.nama]||0)!==0)
  .map(x=>`${teks(x.nama)}  ${jumlah(stok[x.nama]||0)}`),
 order=(D.order||[]).flatMap(o=>(o.items||[]).map(x=>`${teks(o.namaMitra||'Umum')}  ${teks(x.produk)}  ${jumlah(x.qty)}`));
 let labaHari=0;
 J.forEach(j=>{if(j.d!==tanggal)return;j.L.forEach(x=>{if(x.a==='Penjualan'||x.a==='HPP'||/^Beban/.test(x.a))labaHari-=x.d-x.k})});
 const daftar=(judul,baris)=>`${judul}\n${baris.length?baris.join('\n'):'Tidak ada data'}`;
 return`*LAPORAN HARIAN*\nHari, tanggal : ${hari}\nPukul : ${pukul}\n---\n*A. KAS*\nKas masuk : ${R(masuk)}\nKas keluar : ${R(keluar)}\n\n---\n*B. Status Titipan Aktif*\nNama Mitra  Produk  Jumlah\n ${titip.length?titip.join('\n'):'Tidak ada data'}\n\n---\n*C. Status Piutang/Deposit*\n${daftar('Nama Mitra  Piutang',piutang)}\n\n${daftar('Nama Mitra  Deposit',deposit)}\n\n---\n*D. Stok*\nNama Produk  Jumlah\n${produk.length?produk.join('\n'):'Tidak ada data'}\n\n---\n*E. Order Aktif*\nNama Mitra  Produk  Jumlah\n${order.length?order.join('\n'):'Tidak ada data'}\n\n---\n*F. Laba Harian*\n${R(labaHari)}\n(berdasar HPP estimasi)`;
}
function normalisasiNomorWALaporan(input){
 let n=String(input==null?'':input).replace(/\D/g,'');
 if(n.startsWith('00'))n=n.slice(2);
 else if(n.startsWith('0'))n='62'+n.slice(1);
 else if(n.startsWith('8'))n='62'+n;
 return /^\d{8,15}$/.test(n)?n:'';
}
// Grafik harian (tab Laba rugi): penjualan dan laba bersih per tanggal dalam satu bulan, mulai tanggal 1.
let bulanGrafik=null,GR=null;
const hariIni=()=>wib(Date.now()),
dataHarian=bln=>{const n=+eom(mi(bln+'-01')).slice(8),akhir=bln===hariIni().slice(0,7)?+hariIni().slice(8):n,
  h=Array.from({length:akhir},()=>({p:0,l:0}));let ringkas=false;
 H.J.forEach(j=>{if(j.d.slice(0,7)!==bln)return;const x=h[+j.d.slice(8)-1];if(!x)return;if(j.tetap)ringkas=true;
  j.L.forEach(y=>{const v=y.d-y.k;
   if(y.a==='Penjualan'){x.p-=v;x.l-=v}else if(y.a==='HPP'||/^Beban/.test(y.a))x.l-=v})});
 return{bln,n,h,ringkas}},
ketHari=i=>{const x=i==null?GR.h.reduce((s,y)=>({p:s.p+y.p,l:s.l+y.l}),{p:0,l:0}):GR.h[i];
 return`<span class="tg">${i==null?'Total bulan':fd(GR.bln+'-'+String(i+1).padStart(2,'0'))}</span>`+
  `<span><i class="kunci jual"></i>Penjualan <b>${N(x.p)}</b></span><span><i class="kunci untung"></i>Laba bersih <b>${N(x.l)}</b></span>`};
function grafikHarian(){
 const kini=hariIni().slice(0,7),awal=H.J.reduce((m,j)=>j.d>'2000-01-31'&&j.d.slice(0,7)<m?j.d.slice(0,7):m,kini),
 geser=(b,s)=>{const m=mi(b+'-01')+s;return eom(m).slice(0,7)};
 if(!bulanGrafik||bulanGrafik>kini||bulanGrafik<awal)bulanGrafik=kini;
 GR=dataHarian(bulanGrafik);
 const{n,h}=GR,nilai=h.flatMap(x=>[x.p,x.l]),
 kasar=(Math.max(0,...nilai)-Math.min(0,...nilai))/4||1000,pk=Math.pow(10,Math.floor(Math.log10(kasar))),
 langkah=[1,2,5,10].map(k=>k*pk).find(k=>k>=kasar),
 lo=Math.floor(Math.min(0,...nilai)/langkah)*langkah,hi=Math.max(Math.ceil(Math.max(0,...nilai)/langkah)*langkah,lo+langkah),
 X=i=>46+i*(304/(n-1)),Y=v=>10+(hi-v)*(150/(hi-lo)),
 singkat=v=>Math.abs(v)>=1e6?(v/1e6).toLocaleString('id-ID')+' jt':Math.abs(v)>=1e3?(v/1e3).toLocaleString('id-ID')+' rb':String(v);
 let s='';
 for(let v=lo;v<=hi+langkah/2;v+=langkah)s+=`<line class="${v===0?'nol':'gr'}" x1="46" x2="350" y1="${Y(v)}" y2="${Y(v)}"/><text x="41" y="${Y(v)+3.5}" text-anchor="end">${singkat(v)}</text>`;
 [1,8,15,22,n].forEach(t=>s+=`<text x="${X(t-1)}" y="176" text-anchor="middle">${t}</text>`);
 s+='<line id="gsor" class="sor hide" y1="10" y2="160"/>';
 [['p','jual'],['l','untung']].forEach(([k,c])=>{
  s+=`<polyline class="grs ${c}" points="${h.map((x,i)=>X(i)+','+Y(x[k])).join(' ')}"/>`+
   h.map((x,i)=>h.length===1||i===h.length-1?`<circle class="ttk ${c}" cx="${X(i)}" cy="${Y(x[k])}" r="4"/>`:'').join('')});
 const tombol=(id,teks,label,mati)=>`<button id="${id}" aria-label="${label}"${mati?' disabled':''}>${teks}</button>`;
 return`<section class="k"><header class="kh nav">${tombol('gmundur','‹','Bulan sebelumnya',bulanGrafik<=awal)}<b>${BL[+bulanGrafik.slice(5)-1]} ${bulanGrafik.slice(0,4)}</b>${tombol('gmaju','›','Bulan berikutnya',bulanGrafik>=kini)}</header>`+
  `<div class="baca" id="gbaca" aria-live="polite">${ketHari(null)}</div>`+
  `<svg class="grafik" id="grafik" viewBox="0 0 360 182" data-n="${n}" role="img" aria-label="Grafik penjualan dan laba bersih per hari">${s}</svg>`+
  (GR.ringkas?'<p class="s ci">Bulan ini sudah diringkas (Tutup bulan), jadi rincian per hari tidak lengkap.</p>':'')+
  `<details class="angka"><summary>Angka per hari</summary>${h.map((x,i)=>x.p||x.l?kv(i+1+' '+BL[+bulanGrafik.slice(5)-1],N(x.p)+' · '+N(x.l)):'').join('')||'<p class="s ci">Belum ada transaksi.</p>'}<p class="s ci">Urutan angka: penjualan · laba bersih.</p></details></section>`}
// Sentuh atau geser di grafik: tampilkan angka tanggal yang dipilih.
function sorot(svg,clientX){const b=svg.getBoundingClientRect(),x=(clientX-b.left)*360/b.width,n=+svg.dataset.n,
  i=Math.max(0,Math.min(GR.h.length-1,Math.round((x-46)*(n-1)/304))),g=svg.querySelector('#gsor'),px=46+i*(304/(n-1));
 g.setAttribute('x1',px);g.setAttribute('x2',px);g.classList.remove('hide');svg.parentNode.querySelector('#gbaca').innerHTML=ketHari(i)}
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
  return grafikHarian()+'<p class="s">Kartu di bawah menghitung sejak awal, bukan hanya bulan di grafik.</p>'+Object.entries(m).map(([l,v])=>{const z=v.p-v.h-v.b-v.s;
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
