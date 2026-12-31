const sb=supabase.createClient('https://aidhaxobfykxdubyfery.supabase.co','sb_publishable_oB4YtWJKMja0Gfn5pqoywA_NOYo3EKj');
const $=i=>document.getElementById(i),n=v=>Number(v).toLocaleString('id-ID');
const e=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const say=t=>$('msg').textContent=t;
let SEC,D=[],editor=false,lim=50,info={},cur='',openC='';
async function all(table){
 let out=[];
 for(let i=0;;i+=1000){const{data,error}=await sb.from(table).select('*').order('kode').range(i,i+999);if(error)throw error;out=out.concat(data);if(data.length<1000)return out}
}
async function load(){
 try{
  const{data:{session}}=await sb.auth.getSession();
  editor=!!session&&(await sb.rpc('fd_is_editor')).data===true;
  $('login').hidden=!!session;
  document.querySelectorAll('.ed').forEach(x=>x.hidden=!editor);
  if(session&&!editor){say('Akun ini belum terdaftar sebagai editor.');await sb.auth.signOut();$('login').hidden=false}
  const items=await all('fd_items');
  const M=new Map(editor?(await all('fd_metrics')).map(m=>[m.kode,m]):[]);
  info=editor?(await sb.from('fd_meta').select('info').maybeSingle()).data?.info||{}:{};
  D=items.map(i=>({...i,...M.get(i.kode),m:M.has(i.kode)}));
  $('who').textContent=editor?session.user.email:'';
  $('c').innerHTML='<option value="">Semua category</option>'+[...new Set(D.map(r=>r.category))].sort().map(x=>`<option>${e(x)}</option>`).join('');
  say(D.length?(editor&&info.hari?'Penjualan dibandingkan sampai tanggal '+info.hari+'.':''):'Belum ada data. Editor perlu upload 4 file Excel.');
  draw();drawMap();
 }catch(x){say('Gagal memuat: '+x.message)}
}
const theme=r=>r.category+' / '+r.function;
const gr=r=>{const a=+r[$('pr').value];return a>0?(r.des-a)/a*100:null};
const status=r=>{const a=+r[$('pr').value],b=+r.des;return !a&&!b?'n':a<=0&&b>0?'b':b>=a?'p':'m'};
function draw(){
 const q=$('q').value.toLowerCase(),c=$('c').value,tp=$('tp').value,f=$('fd').value;
 let l=D.filter(r=>(editor?r.m&&r.margin>=+$('mm').value&&r.stok>=+$('ms').value&&(!$('gs').value||status(r)===$('gs').value):r.saran)
  &&(!c||r.category===c)&&(!tp||r.tipe===tp)&&(!f||+r.floor===+f)&&[r.kode,r.nama,r.brand,r.lokasi].join(' ').toLowerCase().includes(q));
 const pot=a=>a.reduce((s,r)=>s+(editor?+r.potensi:0),0);
 const G={},C={};l.forEach(r=>{(G[theme(r)]=G[theme(r)]||[]).push(r);(C[r.category]=C[r.category]||[]).push(r)});
 const cats=Object.keys(C).sort((a,b)=>pot(C[b])-pot(C[a])||a.localeCompare(b));
 const of=k=>Object.keys(G).filter(t=>G[t][0].category===k).sort((a,b)=>pot(G[b])-pot(G[a])||a.localeCompare(b));
 if(c)openC=c;
 if(q&&!G[cur]&&cats.length){openC=cats[0];cur=of(openC)[0]}
 if(!G[cur])cur='';
 const growth=a=>{if(!editor)return'';const x=a.reduce((s,r)=>s+ +r[$('pr').value],0),y=a.reduce((s,r)=>s+ +r.des,0);if(x<=0)return'';const g=Math.round((y-x)/x*1000)/10;return`<span class="${g<0?'neg':'pos'}">${g>0?'+':''}${n(g)}%</span>`};
 const sec=$('sec')||SEC;SEC=sec;
 $('nav').innerHTML=cats.map(k=>`<button data-c="${e(k)}" aria-expanded="${k===openC}"><span>${e(k)}</span><span>${C[k].length} ${growth(C[k])}</span></button>`+(k!==openC?'':of(k).map(t=>`<button class="fn" data-t="${e(t)}" aria-expanded="${t===cur}"><span>${e(G[t][0].function)}</span><span>${G[t].length} ${growth(G[t])}</span></button>`+(t===cur?'<div id="slot"></div>':'')).join(''))).join('');
 ($('slot')||$('store')).appendChild(sec);
 $('sum').textContent=n(l.length)+' item dalam '+Object.keys(G).length+' tema, '+n(l.filter(r=>r.floor).length)+' sudah floor display';
 l=G[cur]||[];
 $('hd').textContent=cur?'Tema: '+cur:'Tidak ada item yang cocok';
 $('hs').innerHTML=n(l.length)+' item, '+n(l.filter(r=>r.floor).length)+' sudah floor display'+(editor&&l.length?', potensi margin Rp '+n(pot(l))+', growth '+(growth(l)||'-'):'');
 const o=$('so').value;
 l.sort((a,b)=>{if(!editor)return theme(a).localeCompare(theme(b));if(o!=='up'&&o!=='dn')return b[o]-a[o];const x=gr(a),y=gr(b);return x===null?1:y===null?-1:o==='up'?y-x:x-y});
 $('th').innerHTML='<tr><th>Item</th>'+(editor?'<th>Margin</th><th>Stok</th><th>Potensi margin</th><th>Sales lalu</th><th>Sales ini</th><th>Growth</th>':'')+'<th>Floor display</th><th>No lokasi</th></tr>';
 $('tb').innerHTML=l.slice(0,lim).map(r=>{
  const g=editor?gr(r):null,d=editor?'':'disabled';
  return `<tr><td>${e(r.nama)}<small>${e(r.kode)}, ${e(r.brand)}<br>${e(r.tipe)}</small></td>`+
  (editor?`<td data-h="Margin"><span class="tag">${n(r.margin)}%</span></td><td data-h="Stok">${n(r.stok)}</td><td data-h="Potensi margin">${n(r.potensi)}</td><td data-h="Sales lalu">${n(r[$('pr').value])}</td><td data-h="Sales ini">${n(r.des)}</td><td data-h="Growth" class="${g<0?'neg':'pos'}">${g===null?(r.des>0?'Baru':'-'):n(Math.round(g*10)/10)+'%'}</td>`:'')+
  `<td data-h="Floor display"><input type="checkbox" data-k="${e(r.kode)}" aria-label="Floor display" ${r.floor?'checked':''} ${d}></td><td data-h="No lokasi"><input data-k="${e(r.kode)}" aria-label="No lokasi" list="locs" size="12" maxlength="30" value="${e(r.lokasi)}" ${d}></td></tr>`}).join('');
 $('more').hidden=l.length<=lim;
}
document.querySelector('main').addEventListener('input',v=>{if(!v.target.dataset.k&&!['up','em','pw'].includes(v.target.id)){lim=50;draw()}});
$('nav').onclick=v=>{const b=v.target.closest('button');if(!b)return;const{c,t}=b.dataset;
 if(c!==undefined){openC=openC===c?'':c;cur=''}else cur=cur===t?'':t;
 if(c!==undefined&&$('c').value)$('c').value='';
 lim=50;draw()};
$('more').onclick=()=>{lim+=100;draw()};
$('tb').onchange=async v=>{
 const i=v.target,r=D.find(x=>x.kode===i.dataset.k);
 const p=i.type==='checkbox'?{floor:i.checked}:{lokasi:i.value.trim().toUpperCase()};
 say('Menyimpan…');
 const{data,error}=await sb.from('fd_items').update(p).eq('kode',r.kode).select('kode');
 if(error||!data.length)return say('Gagal menyimpan '+r.kode+'. Coba masuk ulang.');
 Object.assign(r,p);drawMap();say('Tersimpan.');
};
$('login').onsubmit=async v=>{v.preventDefault();const{error}=await sb.auth.signInWithPassword({email:$('em').value,password:$('pw').value});if(error)return say('Email atau password salah.');$('pw').value='';load()};
$('out').onclick=async()=>{await sb.auth.signOut();load()};
$('up').onchange=async()=>{
 try{
  say('Membaca file…');
  const tables=[];for(const f of $('up').files)tables.push(table(sheetRows(XLSX,await f.arrayBuffer())));
  const{items,info}=build(tables);
  if(!items.length)throw Error('Tidak ada item yang cocok di file ini');
  say('Mengunggah '+items.length+' item…');
  const{error}=await sb.rpc('fd_import',{items,info});
  if(error)throw error;
  await load();say('Upload selesai: '+items.length+' item.');
 }catch(x){say('Upload gagal: '+x.message)}
 $('up').value='';
};
load();

// Denah toko: [nama, x, y, lebar, tinggi] dalam ukuran gambar 1050 x 1600
const AREA=[['LUAR MITRA10 QBIG',0,13,378,132],['ELECTROLUX',419,13,85,40],['ADVANCE',419,65,85,40],['WAITING AREA',419,118,85,39],['VIP',335,157,84,40],['OFFICE',419,157,85,40],['CLEARANCE AREA',545,13,504,92],['PND',545,118,168,40],['CASHIER',880,118,169,40],
['KITCHEN',0,210,168,381],['HOUSEWARE & HOBBIES',335,210,169,381],['APPLIANCES',545,210,168,381],['ELECTRICAL AND LIGHTING',880,210,169,381],['DOORS AND WINDOWS',0,603,168,381],['HARDWARE',880,603,169,381],['BUILDING MATERIAL',0,996,168,381],['BATHROOM',335,734,169,643],['PLUMBING',545,734,168,643],['TOOLS',880,996,169,381],['FLOORING AND WALL',0,1416,504,184],['PAINT AND SUNDRIES',545,1416,504,184]];
const ICON={'KITCHEN':'🍳','HOUSEWARE & HOBBIES':'🏠','APPLIANCES':'🔌','ELECTRICAL AND LIGHTING':'💡','DOORS AND WINDOWS':'🚪','HARDWARE':'🔩','BUILDING MATERIAL':'🧱','BATHROOM':'🛁','PLUMBING':'🚰','TOOLS':'🛠️','FLOORING AND WALL':'🧩','PAINT AND SUNDRIES':'🎨','LUAR MITRA10 QBIG':'🅿️'};
const LOK=Array.from({length:30},(_,i)=>'D13'+String(i+1).padStart(3,'0')+'0103');
const at=r=>D.filter(x=>String(x.lokasi||'').trim().toUpperCase()===r);
const pos=(x,y,w,h)=>`style="left:${x/10.5}%;top:${y/16}%;width:${w/10.5}%;height:${h/16}%"`;
// growth gabungan sekumpulan item, hanya untuk editor
function trend(l){
 const m=editor?l.filter(r=>r.m):[];
 const a=m.reduce((t,r)=>t+ +r[$('pr').value],0),b=m.reduce((t,r)=>t+ +r.des,0);
 const cls=!m.length||a===b?'':b>a?'up':'down';
 const text=a>0?(b>a?'+':'')+n(Math.round((b-a)/a*1000)/10)+'%':b>0?'Baru':'-';
 return{cls,text};
}
const box=l=>{const t=trend(l);return`<span class="box ${t.cls||'flat'}">${t.text}</span>`};
const rp=v=>Math.abs(v)>=1e9?n(Math.round(v/1e7)/100)+' M':Math.abs(v)>=1e6?n(Math.round(v/1e5)/10)+' jt':n(v);
// sales, sales lalu, dan growth per area (hanya editor)
function dept(t){
 const v=editor&&info.dept&&info.dept[t];if(!v)return'';
 const a=v[$('pr').value==='nov'?0:1],b=v[2],g=a>0?Math.round((b-a)/a*1000)/10:null;
 return `<span class="sls">Aktual <b>${rp(b)}</b><br>Lalu ${rp(a)}</span><span class="box ${g===null||b===a?'flat':g>0?'up':'down'}">${g===null?'-':(g>0?'+':'')+n(g)+'%'}</span>`;
}
function drawMap(){
 const y=i=>210+i*39.35;
 $('plan').innerHTML=AREA.map(([t,x,yy,w,h],i)=>`<div class="${i?(h>100?(/KITCHEN|APPLIANCES|DOORS|HARDWARE|BATHROOM|PAINT/.test(t)?'b':''):''):'out'}" ${pos(x,yy,w,h)}>${h>100&&ICON[t]?'<i aria-hidden="true">'+ICON[t]+'</i>':''}${e(t)}${dept(t)}</div>`).join('')+
 LOK.map((k,i)=>`<div class="rak" style="left:20%;top:${y(i)/16}%;width:8%;height:1.69%"></div><button data-l="${k}" class="${at(k).length?'isi ':''}${trend(at(k)).cls}" ${pos(755,y(i),84,27)}>${k}${at(k).length?' ('+at(k).length+')':''}</button>`).join('');
 $('locs').innerHTML=LOK.map(k=>`<option value="${k}">`).join('');
}
$('plan').onclick=v=>{
 const b=v.target.closest('button');if(!b)return;const k=b.dataset.l,l=at(k);
 $('dt').textContent='Lokasi '+k;
 $('di').textContent=l.length?l.length+' item, '+l.filter(r=>r.floor).length+' sudah floor display':'Belum ada item. Isi "'+k+'" di kolom No Lokasi pada menu Daftar Item.';
 $('dtb').innerHTML=l.length?'<tr><th>Item</th>'+(editor?'<th>Margin</th><th>Stok</th><th>Sales lalu</th><th>Sales ini</th><th>Growth</th>':'')+'<th>Floor display</th></tr>'+l.map(r=>`<tr><td>${e(r.nama)}<small>${e(r.kode)}, ${e(r.brand)}<br>${e(theme(r))}</small></td>`+(editor?(r.m?`<td>${n(r.margin)}%</td><td>${n(r.stok)}</td><td>${n(r[$('pr').value])}</td><td>${n(r.des)}</td><td>${box([r])}</td>`:'<td>-</td>'.repeat(5)):'')+`<td>${r.floor?'Sudah':'Belum'}</td></tr>`).join(''):'';
 $('dlg').showModal();
};
const tab=m=>{$('map').hidden=!m;$('list').hidden=m;$('tabM').setAttribute('aria-pressed',m);$('tabL').setAttribute('aria-pressed',!m)};
$('tabL').onclick=()=>tab(false);$('tabM').onclick=()=>tab(true);
$('pr').addEventListener('input',drawMap);
