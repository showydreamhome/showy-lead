/* Reads an old Excel file (.xls), like the ones OnTime makes. Gives sheets as rows of text. Nothing leaves the phone or computer. */
function readXls(buf){
 const v=new DataView(buf),n=buf.byteLength,u8=new Uint8Array(buf);
 if(n<1536||v.getUint32(0)!==0xd0cf11e0)throw new Error("not xls");
 const S=1<<v.getUint16(30,true),END=0xfffffffa,at=s=>(s+1)*S,fat=[],max=Math.ceil(n/S)+1;
 let list=[];for(let i=0;i<109;i++)list.push(v.getUint32(76+i*4,true));
 for(let s=v.getUint32(68,true),g=0;s<END&&g++<max;){for(let i=0;i<S/4-1;i++)list.push(v.getUint32(at(s)+i*4,true));s=v.getUint32(at(s)+S-4,true)}
 for(const s of list)if(s<END)for(let i=0;i<S/4;i++)fat.push(v.getUint32(at(s)+i*4,true));
 const join=(parts,len)=>{const o=new Uint8Array(parts.reduce((a,p)=>a+p.length,0));let k=0;for(const p of parts){o.set(p,k);k+=p.length}return len==null?o:o.slice(0,len)};
 const chain=(s,len)=>{const p=[];for(let g=0;s<END&&g++<max;s=fat[s])p.push(u8.subarray(at(s),at(s)+S));return join(p,len)};
 const dir=chain(v.getUint32(48,true)),dv=new DataView(dir.buffer);let book=null,root=null;
 for(let o=0;o+128<=dir.length;o+=128){const l=dv.getUint16(o+64,true),name=new TextDecoder("utf-16le").decode(dir.subarray(o,o+Math.max(0,l-2))),e={start:dv.getUint32(o+116,true),size:dv.getUint32(o+120,true)};if(dir[o+66]===5)root=e;if(/^(Workbook|Book)$/i.test(name))book=e}
 if(!book)throw new Error("no workbook");
 let w;if(book.size>=v.getUint32(56,true))w=chain(book.start,book.size);
 else{const mini=chain(root.start),mf=new DataView(chain(v.getUint32(60,true)).buffer),p=[];for(let s=book.start,g=0;s<END&&g++<1e5;s=mf.getUint32(s*4,true))p.push(mini.subarray(s*64,s*64+64));w=join(p,book.size)}
 const d=new DataView(w.buffer),recs=[];for(let o=0;o+4<=w.length;){const t=d.getUint16(o,true),l=d.getUint16(o+2,true);if(!t&&!l)break;recs.push({t,o:o+4,l,at:o});o+=4+l}
 const chars=(o,c,wide)=>{let s="";for(let i=0;i<c;i++)s+=String.fromCharCode(wide?d.getUint16(o+i*2,true):w[o+i]);return s},str=o=>chars(o+3,d.getUint16(o,true),w[o+2]&1);
 // shared texts can run over into the records that follow
 const sst=[];{const k=recs.findIndex(r=>r.t===0xfc);if(k>=0){const seg=[recs[k]];for(let i=k+1;recs[i]?.t===0x3c;i++)seg.push(recs[i]);let g=0,o=seg[0].o+8,end=()=>seg[g].o+seg[g].l;const next=()=>{o=seg[++g].o},skip=c=>{while(c>0){if(o>=end())next();const x=Math.min(c,end()-o);o+=x;c-=x}};
  for(let total=d.getUint32(seg[0].o+4,true);total-->0;){if(o>=end()){if(!seg[g+1])break;next()}let c=d.getUint16(o,true),f=w[o+2];o+=3;let run=0,ext=0;if(f&8){run=d.getUint16(o,true);o+=2}if(f&4){ext=d.getUint32(o,true);o+=4}let s="";while(c>0){if(o>=end()){next();f=w[o++]}const z=f&1?2:1,x=Math.min(c,Math.floor((end()-o)/z));if(!x)break;s+=chars(o,x,f&1);o+=x*z;c-=x}skip(run*4+ext);sst.push(s)}}}
 const fmt={},xf=[],names=[];let sheets=[],cur=null,base=0,pend=null;for(const r of recs){if(r.t===0x41e)fmt[d.getUint16(r.o,true)]=str(r.o+2);if(r.t===0xe0)xf.push(d.getUint16(r.o+2,true));if(r.t===0x22)base=d.getUint16(r.o,true)?1462:0;if(r.t===0x85)names.push([d.getUint32(r.o,true),chars(r.o+8,w[r.o+6],w[r.o+7]&1)])}
 const p2=x=>String(x).padStart(2,"0"),num=(x,k)=>{const f=xf[k],c=(fmt[f]||"").replace(/"[^"]*"|\[[^\]]*\]|\\./g,""),time=f>=18&&f<=22||f>=45&&f<=47||/[hs]/i.test(c),day=f>=14&&f<=17||f===22||/[yd]/i.test(c);if(!time&&!day)return String(Math.round(x*1e9)/1e9);const t=Math.round((x+(x>=1?base:0)-25569)*86400),q=new Date(t*1000),D=`${q.getUTCFullYear()}-${p2(q.getUTCMonth()+1)}-${p2(q.getUTCDate())}`,T=`${p2(q.getUTCHours())}:${p2(q.getUTCMinutes())}`;return day&&time?D+" "+T:day?D:T},
  rk=o=>{const i=d.getInt32(o,true);let x;if(i&2)x=i>>2;else{const b=new DataView(new ArrayBuffer(8));b.setInt32(4,i&~3,true);x=b.getFloat64(0,true)}return i&1?x/100:x},put=(r,c,s)=>{if(cur&&c<400)(cur.rows[r]??=[])[c]=String(s).trim()};
 for(const r of recs){const o=r.o;if(r.t===0x809){cur=d.getUint16(o+2,true)===0x10?{name:(names.find(x=>x[0]===r.at)||[])[1]||"",rows:[]}:null;if(cur)sheets.push(cur);continue}if(!cur)continue;const R=()=>d.getUint16(o,true),C=()=>d.getUint16(o+2,true),X=()=>d.getUint16(o+4,true);
  if(r.t===0xfd)put(R(),C(),sst[d.getUint32(o+6,true)]??"");else if(r.t===0x204)put(R(),C(),str(o+6));else if(r.t===0x203)put(R(),C(),num(d.getFloat64(o+6,true),X()));else if(r.t===0x27e)put(R(),C(),num(rk(o+6),X()));
  else if(r.t===0xbd)for(let i=0;i<(r.l-6)/6;i++)put(R(),C()+i,num(rk(o+6+i*6),d.getUint16(o+4+i*6,true)));
  else if(r.t===6){if(d.getUint16(o+12,true)===0xffff){if(w[o+6]===0)pend=[R(),C()]}else put(R(),C(),num(d.getFloat64(o+6,true),X()))}else if(r.t===0x207&&pend){put(...pend,str(o));pend=null}}
 return sheets.map(s=>({name:s.name,rows:Array.from(s.rows,x=>Array.from(x||[],y=>y??""))}))}
