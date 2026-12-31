// tutupdb.js: Tutup bulan untuk halaman Backup. Baca/tulis database, tanpa DOM. Memakai ringkas() (tutup.js) dan bacaDB() (ui.js).
// Bulan terakhir yang boleh ditutup: bulan lalu (format YYYY-MM).
function bulanTutupAkhir(){return eom(mi(wib(Date.now()))-1).slice(0,7)}
// Langkah 1: baca data dan siapkan berkas arsip. Tidak mengubah data.
async function arsipTutup(bln){
 if(!/^\d{4}-\d\d$/.test(bln)||bln>bulanTutupAkhir())throw Error('Pilih bulan yang sudah lewat.');
 const r=await bacaDB();
 if(!r.data.rekap)throw Error('Database belum punya tempat rekap. Muat ulang aplikasi lalu coba lagi.');
 return{s:eom(mi(bln+'-01')),nama:'arsip-'+bln+'.json',teks:JSON.stringify(r),isi:JSON.stringify(r.data)}}
// Langkah 2: hitung ringkasan dan periksa. Data baru berubah saat tulis() dipanggil.
async function rencanaTutup(a){
 const r=await bacaDB();
 if(JSON.stringify(r.data)!==a.isi)throw Error('Data berubah sejak arsip diunduh. Unduh arsip lagi.');
 const h=ringkas(r,'next',a.s);
 if(!h.nota&&!h.biaya)throw Error('Tidak ada yang bisa diringkas sampai bulan itu.');
 if(!h.sama)throw Error('Hasil ringkasan tidak sama dengan rincian. Dibatalkan, data tidak diubah.');
 return{nota:h.nota,biaya:h.biaya,sampai:fd(a.s),nama:a.nama,tulis:()=>tulisDB(h.db.data,a.isi)}}
// Hapus dan tulis dalam satu transaksi; batal seluruhnya bila ada yang gagal atau data sudah berubah.
function tulisDB(data,lama){return new Promise((ok,no)=>{const d=window.App&&App.state&&App.state.db;
 if(!d)return no(Error('Penyimpanan aplikasi tidak tersedia.'));
 const S=['mitra','produk','penjualan','kas','pengeluaran','rekap'];if(d.objectStoreNames.contains('produksiLog'))S.push('produksiLog');
 const tx=d.transaction(S,'readwrite'),kini={};
 tx.oncomplete=()=>ok();tx.onabort=()=>no(tx.error||Error('Dibatalkan, data tidak diubah.'));
 let n=0;S.forEach(s=>{tx.objectStore(s).getAll().onsuccess=e=>{kini[s]=e.target.result;if(++n<S.length)return;
  const urut={};S.forEach(k=>urut[k]=kini[k]);if(JSON.stringify(urut)!==lama)return tx.abort();
  ['penjualan','kas','pengeluaran','rekap'].forEach(k=>{const st=tx.objectStore(k);st.clear();data[k].forEach(x=>st.put(x))})}})})}
window.Jurnal=Object.assign(window.Jurnal||{},{tutupBulan:{bulanAkhir:bulanTutupAkhir,arsip:arsipTutup,rencana:rencanaTutup}});
