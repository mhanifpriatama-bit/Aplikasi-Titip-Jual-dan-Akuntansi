// util.js: Fungsi bantu: format, tanggal, normalisasi batch.
const R=n=>(n<0?'-':'')+'Rp'+Math.abs(Math.round(n)).toLocaleString('id-ID'),
N=n=>(n<0?'-':'')+Math.abs(Math.round(n)).toLocaleString('id-ID'),
esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
num=v=>parseFloat(v)||0,fd=d=>d.split('-').reverse().join('/'),
wib=w=>new Date(new Date(w).getTime()+7*36e5).toISOString().slice(0,10),
ymd=s=>{const m=/^(\d\d)-(\d\d)-(\d\d)$/.exec(s||'');return m?`20${m[3]}-${m[2]}-${m[1]}`:null},
tg=s=>{const m=/^(\d{1,2})[-\/. ](\d{1,2})[-\/. ](\d{2}|\d{4})$/.exec(String(s||'').trim());if(!m||+m[1]<1||+m[1]>31||+m[2]<1||+m[2]>12)return null;
 return`${m[3].length===2?'20'+m[3]:m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`},
mi=d=>+d.slice(0,4)*12+ +d.slice(5,7)-1,
eom=m=>new Date(Date.UTC(Math.floor(m/12),m%12+1,0)).toISOString().slice(0,10);
function nb(b,d){if(!b)return'';b=String(b);let m;
 if(m=/^(\d{4})-(\d\d)-(\d\d)/.exec(b))return`${m[3]}-${m[2]}-${m[1].slice(2)}`;
 if(/^\d\d-\d\d-\d\d$/.test(b))return b;
 if(/^\d\d-\d\d$/.test(b))return`${b}-${(d||'2026').slice(2,4)}`;return b}

const mnt=w=>Math.floor((new Date(w).getTime()+7*36e5)/6e4)%1440;
