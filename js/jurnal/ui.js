// ui.js: Halaman Jurnal di dalam aplikasi utama. Tampil di Shadow DOM (#halJurnal) supaya CSS tidak bentrok. Status, render, event.
let H=null,dariApp=false,arsip=null,mode='rekap',tab='jurnal',akun='Kas',raw=null,akar=null;
function siapTutup(a){arsip=a;$('#ringkas').disabled=!a}
function render(){
 const t=$('#tabs');t.classList.toggle('hide',!H);
 if(!H){$('#out').innerHTML='';return}
 t.innerHTML=TB.map(([k,n])=>`<button data-t="${k}" class="${k===tab?'on':''}">${n}</button>`).join('');
 $('#info').innerHTML=(H.W.length?`<div class="warn"><b>Perlu dicek:</b><br>${H.W.map(esc).join('<br>')}</div>`:'')+
  `<p class="s">${JT().length} jurnal sampai ${fd(H.maxD)}. Saldo kas menurut buku ${R(H.kas)}.</p>`;
 $('#out').innerHTML=V[tab]()}
function $(s){return akar.querySelector(s)}
function muat(){$('#tutup').classList.toggle('hide',!dariApp);siapTutup(null);if(!raw)return;try{H=hitung(raw,$('#dep').value)}catch(e){H=null;$('#info').innerHTML='<div class="warn">Gagal menghitung jurnal: '+esc(e.message)+'</div>'}
 ['csv','prn'].forEach(i=>$('#'+i).classList.toggle('hide',!H));render()}
// Baca database aplikasi utama langsung (hanya baca), lewat koneksi yang sudah dibuka aplikasi.
function bacaDB(){return new Promise((ok,no)=>{
 const d=window.App&&App.state&&App.state.db;
 if(!d)return no(Error('Penyimpanan aplikasi tidak tersedia.'));
 const S=['mitra','produk','penjualan','kas','pengeluaran'];
 if(d.objectStoreNames.contains('rekap'))S.push('rekap');
 if(!S.every(n=>d.objectStoreNames.contains(n)))return no(Error('Database aplikasi belum lengkap.'));
 const tx=d.transaction(S,'readonly'),data={};
 S.forEach(n=>{tx.objectStore(n).getAll().onsuccess=e=>{data[n]=e.target.result}});
 tx.oncomplete=()=>ok({aplikasi:'CatatTitipan',versi:1,data});
 tx.onerror=()=>no(tx.error)})}
function dariDB(){bacaDB().then(r=>{raw=r;dariApp=true;muat()}).catch(e=>{dariApp=false;$('#tutup').classList.add('hide');H=null;render();$('#info').innerHTML='<div class="warn">'+esc(e.message)+' Pilih file backup sebagai gantinya.</div>'})}
function pasang(){
$('#db').onclick=dariDB;
$('#f').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();dariApp=false;$('#tutup').classList.add('hide');e.target.value='';
 r.onload=()=>{try{raw=JSON.parse(r.result);if(raw.aplikasi!=='CatatTitipan')throw Error('Bukan file backup CatatTitipan.');muat()}
  catch(x){raw=null;H=null;render();$('#info').innerHTML='<div class="warn">File tidak bisa dibaca: '+esc(x.message)+'</div>'}};r.readAsText(f)};
$('#dep').onchange=muat;$('#mode').onchange=e=>{mode=e.target.value;render()};$('#prn').onclick=()=>window.print();
$('#tabs').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;render()}};
$('#out').onchange=e=>{if(e.target.id==='sa'){akun=e.target.value;render()}};
$('#csv').onclick=()=>{const q=v=>'"'+String(v).replace(/"/g,'""')+'"',rows=[['Tanggal','No','Keterangan','Akun','Debit','Kredit','Lini','Batch','Produk','Qty']];
 JT().forEach(j=>j.L.forEach(x=>rows.push([j.d,j.no,j.ket,x.a,x.d,x.k,x.l,x.b,x.p,x.q||''])));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));
 a.download='jurnal.csv';a.click()};
// Tutup bulan: 1) unduh arsip lengkap, 2) ganti rincian dengan rekap. Hanya untuk data aplikasi.
const hariIni=wib(Date.now()),blnLalu=eom(mi(hariIni)-1).slice(0,7);
$('#bln').max=$('#bln').value=blnLalu;$('#bln').onchange=()=>siapTutup(null);
function batasPilih(){const v=$('#bln').value;if(!/^\d{4}-\d\d$/.test(v)||v>blnLalu){alert('Pilih bulan yang sudah lewat.');return null}return eom(mi(v+'-01'))}
$('#arsip').onclick=()=>{const s=batasPilih();if(!s)return;bacaDB().then(r=>{
 if(!r.data.rekap)throw Error('Buka aplikasi utama sekali (versi terbaru), lalu muat ulang halaman ini.');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:'application/json'}));
 a.download='arsip-'+s.slice(0,7)+'.json';a.click();siapTutup({s,isi:JSON.stringify(r.data)})}).catch(e=>alert(e.message))};
$('#ringkas').onclick=async()=>{try{
 const r=await bacaDB();
 if(JSON.stringify(r.data)!==arsip.isi){siapTutup(null);throw Error('Data berubah sejak arsip diunduh. Unduh arsip lagi.')}
 const h=ringkas(r,$('#dep').value,arsip.s);
 if(!h.nota&&!h.biaya)throw Error('Tidak ada yang bisa diringkas sampai bulan itu.');
 if(!h.sama)throw Error('Hasil ringkasan tidak sama dengan rincian. Dibatalkan, data tidak diubah.');
 if(!confirm('Pastikan '+'arsip-'+arsip.s.slice(0,7)+'.json sudah tersimpan.\n\n'+h.nota+' nota dan '+h.biaya+' biaya sampai '+fd(arsip.s)+' akan diganti rekap dan tidak bisa diedit lagi. Lanjutkan?'))return;
 await tulisDB(h.db.data,arsip.isi);alert('Tutup bulan selesai.');dariDB()}catch(e){alert(e.message)}};
}
// Hapus dan tulis dalam satu transaksi; batal seluruhnya bila ada yang gagal atau data sudah berubah.
function tulisDB(data,lama){return new Promise((ok,no)=>{const d=window.App&&App.state&&App.state.db;
 if(!d)return no(Error('Penyimpanan aplikasi tidak tersedia.'));
 const S=['mitra','produk','penjualan','kas','pengeluaran','rekap'],tx=d.transaction(S,'readwrite'),kini={};
 tx.oncomplete=()=>ok();tx.onabort=()=>no(tx.error||Error('Dibatalkan, data tidak diubah.'));
 let n=0;S.forEach(s=>{tx.objectStore(s).getAll().onsuccess=e=>{kini[s]=e.target.result;if(++n<S.length)return;
  const urut={};S.forEach(k=>urut[k]=kini[k]);if(JSON.stringify(urut)!==lama)return tx.abort();
  ['penjualan','kas','pengeluaran','rekap'].forEach(k=>{const st=tx.objectStore(k);st.clear();data[k].forEach(x=>st.put(x))})}})})}
// Dipanggil tiap halaman Jurnal dibuka: pasang tampilan sekali, lalu baca data terbaru.
function buka(){
 if(!akar){akar=document.getElementById('halJurnal').attachShadow({mode:'open'});
  akar.appendChild(document.getElementById('tplJurnal').content.cloneNode(true));pasang()}
 dariDB()}
window.Jurnal={buka};
