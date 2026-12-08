// ui.js: Status aplikasi, render, dan pengikat event.
let H=null,mode='rekap',tab='jurnal',akun='Kas',raw=null;
function render(){
 const t=$('#tabs');t.classList.toggle('hide',!H);
 if(!H){$('#out').innerHTML='';return}
 t.innerHTML=TB.map(([k,n])=>`<button data-t="${k}" class="${k===tab?'on':''}">${n}</button>`).join('');
 $('#info').innerHTML=(H.W.length?`<div class="warn"><b>Perlu dicek:</b><br>${H.W.map(esc).join('<br>')}</div>`:'')+
  `<p class="s">${JT().length} jurnal sampai ${fd(H.maxD)}. Saldo kas menurut buku ${R(H.kas)}.</p>`;
 $('#out').innerHTML=V[tab]()}
function $(s){return document.querySelector(s)}
function muat(){if(!raw)return;try{H=hitung(raw,$('#dep').value)}catch(e){H=null;$('#info').innerHTML='<div class="warn">Gagal menghitung jurnal: '+esc(e.message)+'</div>'}
 ['csv','prn'].forEach(i=>$('#'+i).classList.toggle('hide',!H));render()}
// Baca database aplikasi utama langsung (hanya baca). Jalan bila satu alamat web (GitHub Pages).
function bacaDB(){return new Promise((ok,no)=>{
 if(!window.indexedDB||!/^https?:$/.test(location.protocol))return no(Error('Data aplikasi hanya terbaca lewat alamat web yang sama dengan aplikasi.'));
 let ada=true;const q=indexedDB.open('DaftarMitraDB2');
 q.onupgradeneeded=()=>{ada=false;q.transaction.abort()};
 q.onerror=()=>no(ada?q.error:Error('Belum ada data di aplikasi.'));
 q.onsuccess=()=>{const d=q.result,S=['mitra','produk','penjualan','kas','pengeluaran'];
  if(!S.every(n=>d.objectStoreNames.contains(n))){d.close();return no(Error('Database aplikasi belum lengkap.'))}
  const tx=d.transaction(S,'readonly'),data={};
  S.forEach(n=>{tx.objectStore(n).getAll().onsuccess=e=>{data[n]=e.target.result}});
  tx.oncomplete=()=>{d.close();ok({aplikasi:'CatatTitipan',versi:1,data})};
  tx.onerror=()=>{d.close();no(tx.error)}}})}
function dariDB(){bacaDB().then(r=>{raw=r;muat()}).catch(e=>{H=null;render();$('#info').innerHTML='<div class="warn">'+esc(e.message)+' Pilih file backup sebagai gantinya.</div>'})}
$('#db').onclick=dariDB;dariDB();
$('#f').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{try{raw=JSON.parse(r.result);if(raw.aplikasi!=='CatatTitipan')throw Error('Bukan file backup CatatTitipan.');muat()}
  catch(x){raw=null;H=null;render();$('#info').innerHTML='<div class="warn">File tidak bisa dibaca: '+esc(x.message)+'</div>'}};r.readAsText(f)};
$('#dep').onchange=muat;$('#mode').onchange=e=>{mode=e.target.value;render()};$('#prn').onclick=()=>window.print();
$('#tabs').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;render()}};
$('#out').onchange=e=>{if(e.target.id==='sa'){akun=e.target.value;render()}};
$('#csv').onclick=()=>{const q=v=>'"'+String(v).replace(/"/g,'""')+'"',rows=[['Tanggal','No','Keterangan','Akun','Debit','Kredit','Lini','Batch','Produk','Qty']];
 JT().forEach(j=>j.L.forEach(x=>rows.push([j.d,j.no,j.ket,x.a,x.d,x.k,x.l,x.b,x.p,x.q||''])));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));
 a.download='jurnal.csv';a.click()};
