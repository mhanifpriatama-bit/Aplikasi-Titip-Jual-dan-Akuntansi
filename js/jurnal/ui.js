// ui.js: Halaman Jurnal di dalam aplikasi utama. Tampil di Shadow DOM (#halJurnal) supaya CSS tidak bentrok. Status, render, event.
let H=null,mode='rekap',tab='jurnal',akun='Kas',raw=null,akar=null;
const KUNCI_WA_LAPORAN='catatTitipan.nomorWaLaporan';
const IK={jurnal:'M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM9 8h6M9 12h6',besar:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19v2h15M9 8h6',saldo:'M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z',kas:'M3 6h18v12H3zM3 10h18M7 15h3',lr:'M3 17l6-6 4 4 8-8M15 7h6v6',batch:'M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5',neraca:'M4 21V9l8-6 8 6v12M9 21v-7h6v7'};
function render(){
 const t=$('#tabs');t.classList.toggle('hide',!H);
 if(!H){$('#out').innerHTML='';return}
 t.innerHTML=TB.map(([k,n])=>`<button data-t="${k}" title="${n}" aria-label="${n}" class="${k===tab?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[k]}"/></svg></button>`).join('');
 $('#jdl').textContent=(TB.find(x=>x[0]===tab)||[])[1]||'';
 $('#mode').classList.toggle('on',mode==='rekap');
 $('#info').innerHTML=H.W.length?`<details class="warn"><summary>Perlu dicek (${H.W.length})</summary>${H.W.map(esc).join('<br>')}</details>`:'';
 $('#out').innerHTML=V[tab]();const sa=$('#sa');if(sa&&window.App&&App.utils.kombo)App.utils.kombo(sa)}
function $(s){return akar.querySelector(s)}
function muat(){if(!raw)return;try{H=hitung(raw,'next')}catch(e){H=null;$('#info').innerHTML='<div class="warn">Gagal menghitung jurnal: '+esc(e.message)+'</div>'}
 ['mode','csv','prn','wa'].forEach(i=>$('#'+i).classList.toggle('hide',!H));render()}
function tujuanLaporanWA(){
 let tersimpan;
 try{tersimpan=localStorage.getItem(KUNCI_WA_LAPORAN)}catch(e){App.utils.showNotif('Nomor WA tidak dapat dibaca dari penyimpanan perangkat.');return''}
 const nomorTersimpan=normalisasiNomorWALaporan(tersimpan);
 if(nomorTersimpan)return nomorTersimpan;
 const input=window.prompt('Masukkan nomor WhatsApp tujuan laporan (contoh: 081234567890 atau 6281234567890):');
 if(input===null)return'';
 const nomor=normalisasiNomorWALaporan(input);
 if(!nomor){App.utils.showNotif('Nomor WhatsApp tidak valid.');return''}
 try{localStorage.setItem(KUNCI_WA_LAPORAN,nomor)}catch(e){App.utils.showNotif('Nomor WA tidak dapat disimpan di perangkat ini.');return''}
 return nomor;
}
// Baca database aplikasi utama langsung (hanya baca), lewat koneksi yang sudah dibuka aplikasi.
function bacaDB(){return new Promise((ok,no)=>{
 const d=window.App&&App.state&&App.state.db;
 if(!d)return no(Error('Penyimpanan aplikasi tidak tersedia.'));
 const S=['mitra','produk','penjualan','kas','pengeluaran'];
 if(d.objectStoreNames.contains('rekap'))S.push('rekap');
 if(d.objectStoreNames.contains('produksiLog'))S.push('produksiLog');
 if(d.objectStoreNames.contains('order'))S.push('order');
 if(!S.every(n=>d.objectStoreNames.contains(n)))return no(Error('Database aplikasi belum lengkap.'));
 const tx=d.transaction(S,'readonly'),data={};
 S.forEach(n=>{tx.objectStore(n).getAll().onsuccess=e=>{data[n]=e.target.result}});
 tx.oncomplete=()=>ok({aplikasi:'CatatTitipan',versi:1,data});
 tx.onerror=()=>no(tx.error)})}
function dariDB(){bacaDB().then(r=>{raw=r;muat()}).catch(e=>{H=null;render();$('#info').innerHTML='<div class="warn">'+esc(e.message)+'</div>'})}
function pasang(){
$('#mode').onclick=()=>{mode=mode==='rekap'?'rinci':'rekap';render()};$('#prn').onclick=()=>window.print();
$('#wa').onclick=()=>{const nomor=tujuanLaporanWA();if(!nomor)return;
 window.open('https://wa.me/'+nomor+'?text='+encodeURIComponent(laporanHarian(raw.data,H.J,Date.now())),'_blank','noopener')};
$('#tabs').onclick=e=>{const b=e.target.closest('button'),t=b&&b.dataset.t;if(t){tab=t;render()}};
const titik=e=>{const s=e.target.closest('#grafik');if(s)sorot(s,e.clientX)};
$('#out').onpointerdown=titik;$('#out').onpointermove=titik;
$('#out').onclick=e=>{const nav=e.target.closest('#gmundur,#gmaju');
 if(nav){bulanGrafik=eom(mi(bulanGrafik+'-01')+(nav.id==='gmaju'?1:-1)).slice(0,7);render();return}
 const g=e.target.closest('.gb.ada');if(g)g.classList.toggle('open')};
$('#out').onchange=e=>{if(e.target.id==='sa'){akun=e.target.value;render()}};
$('#csv').onclick=()=>{const q=v=>'"'+String(v).replace(/"/g,'""')+'"',rows=[['Tanggal','No','Keterangan','Akun','Debit','Kredit','Lini','Batch','Produk','Qty']];
 JT().forEach(j=>j.L.forEach(x=>rows.push([j.d,j.no,j.ket,x.a,x.d,x.k,x.l,x.b,x.p,x.q||''])));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));
 a.download='jurnal.csv';a.click()};
}
// Dipanggil tiap halaman Jurnal dibuka: pasang tampilan sekali, lalu baca data terbaru.
function buka(){
 if(!akar){akar=document.getElementById('halJurnal').attachShadow({mode:'open'});
  akar.appendChild(document.getElementById('tplJurnal').content.cloneNode(true));pasang()}
 dariDB()}
window.Jurnal={buka};
