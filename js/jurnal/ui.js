// ui.js: Halaman Jurnal di dalam aplikasi utama. Tampil di Shadow DOM (#halJurnal) supaya CSS tidak bentrok. Status, render, event.
let H=null,mode='rekap',tab='jurnal',akun='Kas',raw=null,akar=null;
function render(){
 const t=$('#tabs');t.classList.toggle('hide',!H);
 if(!H){$('#out').innerHTML='';return}
 t.innerHTML=TB.map(([k,n])=>`<button data-t="${k}" class="${k===tab?'on':''}">${n}</button>`).join('');
 const on=t.querySelector('.on');if(on)t.scrollLeft=on.offsetLeft-(t.clientWidth-on.offsetWidth)/2;
 const lb=laba();
 $('#info').innerHTML=(H.W.length?`<details class="warn"><summary>Perlu dicek (${H.W.length})</summary>${H.W.map(esc).join('<br>')}</details>`:'')+
  `<div class="kpi"><div class="kp"><span>Saldo kas</span><b>${R(H.kas)}</b></div><div class="kp"><span>Laba sejak awal</span><b class="${lb<0?'bad':'ok'}">${R(lb)}</b></div>`+
  `<div class="kp"><span>Jurnal</span><b>${JT().length}</b><small>s.d. ${fd(H.maxD).replace(/\/20(\d\d)$/,'/$1')}</small></div></div>`;
 $('#out').innerHTML=V[tab]();const sa=$('#sa');if(sa&&window.App&&App.utils.kombo)App.utils.kombo(sa)}
function $(s){return akar.querySelector(s)}
function muat(){if(!raw)return;try{H=hitung(raw,$('#dep').value)}catch(e){H=null;$('#info').innerHTML='<div class="warn">Gagal menghitung jurnal: '+esc(e.message)+'</div>'}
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
function dariDB(){bacaDB().then(r=>{raw=r;muat()}).catch(e=>{H=null;render();$('#info').innerHTML='<div class="warn">'+esc(e.message)+'</div>'})}
function pasang(){
$('#dep').onchange=muat;$('#mode').onchange=e=>{mode=e.target.value;render()};$('#prn').onclick=()=>window.print();
$('#tabs').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;render()}};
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
