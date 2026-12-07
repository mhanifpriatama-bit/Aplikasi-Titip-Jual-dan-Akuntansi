// ui.js: Status aplikasi, render, dan pengikat event.
let H=null,tab='jurnal',akun='Kas',raw=null;
function render(){
 const t=$('#tabs');t.classList.toggle('hide',!H);
 if(!H){$('#out').innerHTML='';return}
 t.innerHTML=TB.map(([k,n])=>`<button data-t="${k}" class="${k===tab?'on':''}">${n}</button>`).join('');
 $('#info').innerHTML=(H.W.length?`<div class="warn"><b>Perlu dicek:</b><br>${H.W.map(esc).join('<br>')}</div>`:'')+
  `<p class="s">${H.J.length} jurnal sampai ${fd(H.maxD)}. Saldo kas menurut buku ${R(H.kas)}.</p>`;
 $('#out').innerHTML=V[tab]()}
function $(s){return document.querySelector(s)}
function muat(){if(!raw)return;try{H=hitung(raw,$('#dep').value)}catch(e){H=null;$('#info').innerHTML='<div class="warn">Gagal menghitung jurnal: '+esc(e.message)+'</div>'}
 ['csv','prn'].forEach(i=>$('#'+i).classList.toggle('hide',!H));render()}
$('#f').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{try{raw=JSON.parse(r.result);if(raw.aplikasi!=='CatatTitipan')throw Error('Bukan file backup CatatTitipan.');muat()}
  catch(x){raw=null;H=null;render();$('#info').innerHTML='<div class="warn">File tidak bisa dibaca: '+esc(x.message)+'</div>'}};r.readAsText(f)};
$('#dep').onchange=muat;$('#prn').onclick=()=>window.print();
$('#tabs').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;render()}};
$('#out').onchange=e=>{if(e.target.id==='sa'){akun=e.target.value;render()}};
$('#csv').onclick=()=>{const q=v=>'"'+String(v).replace(/"/g,'""')+'"',rows=[['Tanggal','No','Keterangan','Akun','Debit','Kredit','Lini','Batch']];
 H.J.forEach(j=>j.L.forEach(x=>rows.push([j.d,j.no,j.ket,x.a,x.d,x.k,x.l,x.b])));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));
 a.download='jurnal.csv';a.click()};
