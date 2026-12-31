// Membaca 4 file: margin, replenishment, penjualan bulan ini, penjualan bulan lalu.
function sheetRows(X,buf){
 const ws=Object.values(X.read(buf,{cellDates:true}).Sheets)[0];
 // sebagian ekspor salah menulis ukuran sheet, jadi dihitung ulang
 let R=0,C=0;for(const k in ws){if(k[0]==='!')continue;const c=X.utils.decode_cell(k);R=Math.max(R,c.r);C=Math.max(C,c.c)}
 ws['!ref']=X.utils.encode_range({s:{r:0,c:0},e:{r:R,c:C}});
 return X.utils.sheet_to_json(ws,{header:1,defval:null});
}
function table(rows){
 const h=rows.findIndex(r=>r.includes('Item Code')||r.includes('Item No'));
 if(h<0)throw Error('Ada file yang formatnya tidak dikenali');
 return{cols:rows[h],data:rows.slice(h+1).map(r=>Object.fromEntries(rows[h].map((c,i)=>[c,r[i]])))};
}
const num=v=>Number(v)||0,code=v=>v==null?'':String(v).trim().padStart(10,'0');
function build(tables){
 let margin,rep;const sales=[];
 for(const t of tables){
  if(t.cols.includes('Type Brand Description'))margin=t.data;
  else if(t.cols.includes('Stock On Hand'))rep=t.data;
  else if(t.cols.includes('Amount Exclude Sales')){
   const d=t.data.filter(r=>r['Receipt date']).map(r=>{const x=new Date(+new Date(r['Receipt date'])+43200000);return{c:r['Category']||'',k:code(r['Item No']),a:num(r['Amount Exclude Sales']),m:x.getUTCFullYear()*12+x.getUTCMonth(),d:x.getUTCDate()}});
   sales.push(d);
  }
 }
 if(!margin||!rep||sales.length!==2)throw Error('Pilih sekaligus: file margin, replenishment, dan 2 file penjualan');
 const top=d=>d.reduce((a,r)=>Math.max(a,r.m),0);
 sales.sort((a,b)=>top(a)-top(b));
 const[prev,cur]=sales;
 if(top(cur)-top(prev)!==1)throw Error('Dua file penjualan harus dari dua bulan berurutan');
 const cut=cur.reduce((a,r)=>Math.max(a,r.d),0);
 const sum=d=>d.reduce((o,r)=>(o[r.k]=(o[r.k]||0)+r.a,o),{});
 const A=sum(prev.filter(r=>r.d<=cut)),B=sum(prev),Cn=sum(cur);
 // total sales per category (semua item), untuk denah
 const dept={};
 [prev.filter(r=>r.d<=cut),prev,cur].forEach((l,i)=>l.forEach(r=>{(dept[r.c]=dept[r.c]||[0,0,0])[i]+=r.a}));
 for(const k in dept)dept[k]=dept[k].map(Math.round);
 const R=new Map(rep.filter(r=>r['Is Posted Replenishment']==='Yes').map(r=>[code(r['Item No']),r]));
 const items=[];
 for(const m of margin){
  const k=code(m['Item Code']),r=R.get(k);
  if(!r)continue;
  const q=num(m['Base Sales Qty']),s=num(m['Sales Exclude Tax']),g=num(m['Gross Margin (Percentage)']),h=num(r['Stock On Hand']);
  if(q<=0||s<=0||g<=0||g>1||h<=0)continue;
  const mg=Math.round(g*1000)/10;
  items.push({kode:k,nama:m['Item Name'],brand:m['Item Master Brand'],tipe:m['Type Brand Description']||'Lainnya',category:m['Category Description'],function:m['Function'],saran:mg>=35&&h>=10,
   margin:mg,stok:h,potensi:Math.round(h*s/q*g),nov:Math.round(A[k]||0),novfull:Math.round(B[k]||0),des:Math.round(Cn[k]||0)});
 }
 return{items,info:{hari:cut,dept}};
}
if(typeof module!=='undefined')module.exports={sheetRows,table,build};
