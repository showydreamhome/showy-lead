"use strict";
/* Showy Office: tasks and projects. The rules (who sees and does what) are on the server, in supabase/work.sql. */
const LIVE=location.hostname==="showydreamhome.github.io",REAL=LIVE||new URLSearchParams(location.search).get("api")==="live";   // on this Mac the test server is used unless ?api=live
const API=REAL?"https://vmxhftguyudgytctlhre.supabase.co/functions/v1/office":"http://localhost:8798/";
const HOME="https://showydreamhome.github.io/showy-lead/office/";
const STAGES=["Design","Material","Site work","Handover"];
const DID={Start:"Started",Done:"Done",Stuck:"Need help",Note:"Comment",Reopen:"Opened again",Edited:"Changed",Update:"Update",Stage:"Project",Progress:"Work",Drawing:"Drawing",Material:"Material",Meeting:"Client meeting"};
const LOCK={wrong_login:"That email, user ID or password isn't right. Check both, or ask your admin.",no_access:"This email isn't on the Showy Office team. Please ask your admin.",login_required:"Please sign in again.",too_many_tries:"Too many wrong tries. Please wait 10 minutes.",busy:"The system is busy. Please try again."};

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const KEY=REAL?"showyoffice.":"showyoffice-test.";
const store={get(k){try{return localStorage.getItem(KEY+k)}catch{return null}},set(k,v){try{v==null?localStorage.removeItem(KEY+k):localStorage.setItem(KEY+k,v)}catch{}}};
const limit=s=>AbortSignal.timeout?.(s*1000);
const TOUCH=matchMedia("(pointer:coarse)").matches;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const inDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const nice=s=>{const d=new Date(s.length===10?s+"T12:00":s);return isNaN(d)?"":d.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",...(d.getFullYear()!==new Date().getFullYear()?{year:"numeric"}:{})})};
const when=s=>{const d=new Date(s),day=iso(d),t=d.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});return day===inDays(0)?t:day===inDays(-1)?"Yesterday, "+t:nice(s)};
const clock=t=>/^\d\d:\d\d$/.test(t||"")?`${(+t.slice(0,2)+11)%12+1}:${t.slice(3)} ${+t.slice(0,2)<12?"am":"pm"}`:"";
const mobile=v=>{const d=String(v??"").replace(/\D/g,"").replace(/^(91|0)(?=\d{10}$)/,"");return /^[6-9]\d{9}$/.test(d)?d:""};
const gmap=v=>String(v||"").match(/https:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|(?:www\.|maps\.)?google\.(?:com|co\.in)\/maps|maps\.google\.(?:com|co\.in))[^\s"'<>]*/)?.[0]||"";
const count=(n,one,many=one+"s")=>`${n} ${n===1?one:many}`;
const ICON={back:svg('<path d="M15 5l-7 7 7 7"/>'),cam:svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>'),ok:svg('<circle cx="12" cy="12" r="9"/><path d="M8 12.500l2.700 2.700L16 9.500"/>'),plus:svg('<path d="M12 5v14M5 12h14"/>'),pin:svg('<path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>')};
Object.assign(ICON,{play:svg('<path d="M7 4.500l12 7.500-12 7.500z"/>'),tick:svg('<path d="M4.500 12.500l5 5L20 7"/>'),hand:svg('<path d="M8 13V6a1.500 1.500 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8.500a6 6 0 0 1-6 6.500c-3 0-4.500-1.500-6-4.500L3.500 13.500A1.500 1.500 0 0 1 6 12z"/>'),
 mic:svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),ear:svg('<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'),list:svg('<path d="M4 6l1.500 1.500L8 5M4 12.500L5.500 14 8 11.500M4 19l1.500 1.500L8 18M12 6.500h8M12 13h8M12 19.500h8"/>'),
 eye:svg('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>'),plan:svg('<path d="M4 4h16v16H4zM4 11h7v9M11 4v3M15 11h5M15 11v4"/>'),gauge:svg('<path d="M4 17a8 8 0 1 1 16 0zM12 17l4-5"/>')});
// What stops work on site, as pictures.
const WHYS={"No material":"no-material","No workers":"no-workers","Need drawing":"need-drawing","Site locked":"locked","No power or water":"no-power","Other work pending":"waiting","Client not ready":"client"};
const whyPic=s=>pic(WHYS[Object.keys(WHYS).find(k=>String(s).startsWith(k))]||"help");
// A coloured circle with the person's initials.
const face1=n=>{const u=faceUrl(D?.people.find(p=>p.name===n));return u?`<img class="ava" src="${esc(u)}" alt="" loading="lazy">`:initials(n)};
const initials=n=>`<span class="ava" aria-hidden="true" style="background:hsl(${[...String(n)].reduce((a,c)=>(a*31+c.charCodeAt(0))%997,7)*137%360} 48% 34%)">${esc(String(n).split(/\s+/).map(x=>[...x][0]||"").slice(0,2).join("").toUpperCase())}</span>`;
const projPhoto=p=>D.updates.find(u=>u.project===p.id&&u.kind!=="Drawing"&&u.kind!=="Material"&&u.photos.some(x=>fileUrl(x)&&!isPdf(x)))?.photos.find(x=>fileUrl(x)&&!isPdf(x));
const projPic=p=>{const u=p.cover&&fileUrl(p.cover)?p.cover:projPhoto(p);return u?`<img class="pic" src="${esc(small(u))}" alt="" loading="lazy">`:pic(p.general?"office":STAGEPIC[p.stage]||"site")};
const taskPic=t=>fileUrl(t.photo)&&!isPdf(t.photo)?`<img class="pic" src="${esc(small(t.photo))}" alt="" loading="lazy">`:pic(WORK[t.work]||guess(t.title)||(project(t.project)?.general?"office":"task"));
const tiles=(name,opts,cur,type="radio")=>`<div class="tiles">${opts.map(([v,l,pic,s])=>`<label class="tile"><input type="${type}" name="${name}" value="${esc(v)}" ${String(v)===String(cur)?"checked":""}><span>${pic}<b>${esc(l)}</b>${s?`<small>${esc(s)}</small>`:""}</span></label>`).join("")}</div>`;
const isPdf=u=>u instanceof Blob?u.type==="application/pdf":/\.pdf($|\?|#)/.test(String(u))||pdfs.has(u),pdfs=new Set();
const panel=$("#panel");

/* ---------- data: what the server sent, plus what is still waiting on this phone ---------- */
let base=null,D=null,queue=[],offline=false,stamp=0,sending=null,failed=false;
const keep=(()=>{let db;const open=()=>db??=new Promise((ok,no)=>{const r=indexedDB.open(REAL?"showy-office":"showy-office-test",1);r.onupgradeneeded=()=>{r.result.createObjectStore("queue",{keyPath:"id"});r.result.createObjectStore("kv")};r.onsuccess=()=>ok(r.result);r.onerror=()=>{db=null;no(r.error)}});
 const run=async(s,mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction(s,mode),r=f(t.objectStore(s));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})};
 return {all:s=>run(s,"readonly",o=>o.getAll()),get:(s,k)=>run(s,"readonly",o=>o.get(k)),put:(s,v,k)=>run(s,"readwrite",o=>k?o.put(v,k):o.put(v)),del:(s,k)=>run(s,"readwrite",o=>o.delete(k))}})();
const uid=()=>crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));
const mineId=()=>store.get("id"),boss=()=>D?.role==="admin";
const person=id=>D.people.find(p=>p.id===id)?.name||"Nobody",project=id=>D.projects.find(p=>p.id===id),task=id=>D.tasks.find(t=>t.id===id);
const team=()=>D.people.filter(p=>p.active);
const previews=new Map();      // photos not sent yet
const preview=b=>{if(!previews.has(b)){const u=URL.createObjectURL(b);previews.set(b,u);if(b.type==="application/pdf")pdfs.add(u);sentAs.set(u,extOf(b))}return previews.get(b)};
const fileUrl=u=>{u=String(u||"");if(u.startsWith("new:"))return fresh.has(u)?preview(fresh.get(u)):"";if(/^(crm|site):/.test(u))u=D?.files?.[u]||HUB?.files[u]||"";return /^(https:\/\/|blob:)/.test(u)||(!REAL&&u.startsWith("http://localhost:8798/"))?u:""};
const small=u=>String(u||"").startsWith("crm:")?fileUrl(u.replace(/\.jpg$/,"-s.jpg"))||fileUrl(u):fileUrl(u);

// Puts one waiting change on top of the list, the same way the server will.
function apply(d,q){
 const b=q.body,me=q.by,name=q.name,at=new Date(b.at||Date.now()).toISOString();
 const shots=[...(b.photos||[]),...(q.photos||[]).map(preview)],log=(t,p,kind,note)=>{if(!d.updates.some(u=>u.id===b.id))d.updates.unshift({id:b.id,project:p,task:t,by:name,member:me,kind,note:note||"",photos:shots,at,waiting:true})};
 if(b.action==="saveTask"){if(!d.tasks.some(t=>t.id===b.id))d.tasks.push({id:b.id,project:b.project,to:b.to||me,by:me,title:b.title,details:b.details||"",due:b.due||"",time:b.time||"",priority:b.priority||"Medium",work:b.work||"",status:"to_do",stuck:"",photo:q.photo?preview(q.photo):b.photo||"",voice:q.voice?preview(q.voice):b.voice||"",at,waiting:true})}
 else if(b.action==="projectUpdate")log(null,b.ref,"Update",b.note);
 else if(b.action==="setProgress"){let g=d.progress.find(g=>g.project===b.ref&&g.type===b.type);log(null,b.ref,"Progress",`${b.type}: ${g?g.percent+"% to ":""}${b.percent}%${b.note?"\n"+b.note:""}`);if(!g)d.progress.push(g={project:b.ref,type:b.type});Object.assign(g,{percent:+b.percent,by:name,at,waiting:true})}
 else if(b.action==="addDrawing"){let w=d.drawings.find(w=>w.id===b.drawing);if(!w)d.drawings.push(w={id:b.drawing,project:b.ref,name:b.name,kind:b.kind,versions:[]});if(!w.versions.some(v=>v.id===b.id)){w.versions.unshift({id:b.id,no:(w.versions[0]?.no||0)+1,files:shots,lists:q.check?shots.slice(-q.check):[],link:b.link||"",note:b.note||"",status:"waiting",by:name,at,answer:"",waiting:true});w.changing=true}}
 else if(b.action==="addQuote"){let v=d.vendors.find(v=>v.id===b.vendor);if(!v&&b.name)d.vendors.push(v={id:b.vendor,name:b.name,company:"",phone:b.phone||"",service:b.work||"",address:"",note:"",projects:[]});if(!d.quotes.some(x=>x.id===b.id))d.quotes.push({id:b.id,project:b.ref,vendor:b.vendor,vendorName:v?.name||"",work:b.work||"",amount:+b.amount,files:shots,note:b.note||"",status:"new",by:name,member:me,at,decidedBy:"",waiting:true})}
 else if(b.action==="addMaterial"){if(!d.materials.some(x=>x.id===b.id))d.materials.unshift({id:b.id,project:b.ref,kind:b.kind,name:b.name,place:b.place||"",files:shots,note:b.note||"",status:d.role==="admin"?"approved":"waiting",by:name,member:me,at,decidedBy:"",answer:"",waiting:true})}
 else if(b.action==="askMaterial"){if(!d.requests.some(x=>x.id===b.id))d.requests.unshift({id:b.id,project:b.ref,name:b.name,qty:b.qty||"",need:b.need||"",files:shots,note:b.note||"",status:"asked",answer:"",by:name,member:me,at,movedBy:"",waiting:true})}
 else if(b.action==="saveRoom"||b.action==="confirmRoom")applyRoom(d,q,at);
 else if(b.action==="moveRequest"){const x=d.requests.find(x=>x.id===b.ref);if(!x)return;if(b.to==="remove")d.requests=d.requests.filter(y=>y!==x);else Object.assign(x,{status:b.to,answer:b.to==="reached"?x.answer:b.note||"",movedBy:name,movedAt:at,waiting:true})}
 else{const t=d.tasks.find(t=>t.id===b.ref);if(!t)return;
  if(b.action==="editTask"){Object.assign(t,b.changes);log(t.id,t.project,"Edited","Details changed.")}
  else{log(t.id,t.project,b.kind,b.note);if(b.kind!=="Note"){t.status=b.kind==="Done"?"completed":b.kind==="Reopen"?"to_do":"in_progress";t.stuck=b.kind==="Stuck"?b.note||"See photo":"";t.doneAt=b.kind==="Done"?at:null}}
  t.waiting=true}
}
function merge(){if(!base)return;D=structuredClone(base);for(const q of queue)if(q.by===mineId()&&!q.bad)apply(D,q);D.updates.sort((a,b)=>a.at<b.at?1:-1);
 document.body.classList.toggle("boss",boss());$("[data-tab=team]").hidden=!boss();$("#me").innerHTML=`${face1(D.name||"")}<span>${esc((D.name||"").split(" ")[0])}</span>`;$("#me").setAttribute("aria-label","Your account, "+D.name);drawSide()}

async function call(body){
 for(;;){
  const res=await fetch(API,{method:"POST",body:JSON.stringify({app:"work",...body,token:store.get("token")||""}),signal:limit(40)}),data=await res.json();
  if(data&&Object.hasOwn(LOCK,data.status)){if(data.status==="busy")throw new Error("busy");store.set("token",null);await signIn(LOCK[data.status]);continue}
  return data;
 }
}
async function load(quiet){
 try{const d=await call({action:"list"});if(!Array.isArray(d?.tasks))throw 0;d.progress??=[];for(const k of ["drawings","vendors","quotes","materials","requests","rooms","samples"])d[k]??=[];d.days??={};d.dayMarks??={};base=d;stamp=Date.now();offline=false;failed=false;store.set("id",d.me);store.set("name",d.name);
  keep.put("kv",{base,stamp},"list").catch(()=>{})}
 catch{offline=true;failed=!base;drawWait();if(!quiet||failed)route();return}
 const first=!D;merge();drawWait();quiet&&!first?redraw():route();
}
// A refresh never redraws a page where someone may be typing.
const page=()=>location.hash.slice(1).split("/").map(x=>{try{return decodeURIComponent(x)}catch{return x}});
function redraw(){const p=page()[0]||"work",y=panel.scrollTop;if(/^(work|tasks|projects|updates|project|task|drawing|requests|bring)$/.test(p)&&!$("#panel form")){const open=$$("details[open]",panel).map(d=>d.id);route(true);for(const id of open)$("#"+id)?.setAttribute("open","");panel.scrollTop=y}}

async function enqueue(body,more={}){
 const q={id:body.id,by:mineId(),name:D.name,body:{at:Date.now(),...body},...more};await keep.put("queue",q);queue.push(q);merge();drawWait();sync();navigator.storage?.persist?.().catch(()=>{});return q}
function sync(){return sending??=(async()=>{
 const tried=new Set();let q,sent=0;drawWait();
 while(q=queue.find(x=>!tried.has(x.id)&&!x.bad&&x.by===mineId())){tried.add(q.id);sendingNow=q;
  try{
   if(q.keys)await sendPictures(q);
   while(q.photos?.length){const x=q.photos[0],u=await(extOf(x)==="jpg"?uploadPhoto(x):sendFile(x));q.body.photos=[...(q.body.photos||[]),u];if(q.photos.length<=(q.check||0))q.body.lists=[...(q.body.lists||[]),u];q.photos=q.photos.slice(1);await keep.put("queue",q)}
   if(q.photo){q.body.photo=await uploadPhoto(q.photo);delete q.photo;await keep.put("queue",q)}
   if(q.voice){q.body.voice=await sendFile(q.voice);delete q.voice;await keep.put("queue",q)}
   const r=await call(q.body);if(r?.status!=="success"){q.bad=r?.status==="changed"?"Someone else changed this room at the same time. Try again keeps yours.":r?.status==="gone"?"This task was removed.":r?.status==="not_allowed"?"You no longer have access to this.":"The server didn't accept it.";await keep.put("queue",q);continue}
   await keep.del("queue",q.id);queue=queue.filter(x=>x!==q);apply(base,q);sent++;offline=false;drawWait();
  }catch(e){if(e?.bad){q.bad="A photo or recording couldn't be sent.";await keep.put("queue",q).catch(()=>{});continue}offline=true;break}
 }
 if(sent)await load(true);else if(queue.some(q=>q.bad)){merge();redraw()}
})().catch(()=>{}).finally(()=>{sending=sendingNow=null;drawWait();if(!offline&&queue.some(q=>!q.bad&&q.by===mineId()))sync()})}
function drawWait(){
 const w=$("#wait"),n=queue.length,bad=queue.filter(q=>q.bad).length,other=queue.filter(q=>q.by!==mineId()),off=offline||!navigator.onLine;
 w.hidden=!n&&!off;w.className=bad||other.length?"bad":"";
 w.innerHTML=`<span>${sending&&n&&!off?`Sending ${n}…`:bad?`<b>${count(bad,"item")} couldn't be saved</b>`:n?`${off?"No internet. ":""}<b>${n} waiting to send</b>${other.length?`. ${esc(other[0].name)} must sign in to send ${other.length===1?"it":"them"}`:", safe on this phone"}`:stamp?`No internet. Showing work from ${when(stamp)}`:"No internet"}</span>${sending&&!off?"":bad?'<a class="linkish" href="#waiting">See</a>':`<button type="button">${n?"Send now":"Try again"}</button>`}`;
 const b=$("button",w);if(b)b.onclick=()=>queue.length?sync():load(true);
 const s=$("#sent");if(s)s.textContent=queue.some(q=>q.id===s.dataset.id)?sending&&!off?"Saved on this phone. Sending…":"Saved on this phone. It will be sent when the internet is back.":"Sent.";
}
addEventListener("online",()=>{offline=false;sync().then(()=>load(true))});addEventListener("offline",drawWait);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&store.get("token")&&(queue.length||offline||Date.now()-stamp>60000))sync().then(()=>load(true))});
setInterval(()=>{if(document.hidden||!store.get("token"))return;if(queue.some(q=>!q.bad))sync();else if(Date.now()-stamp>300000)load(true)},60000);

/* ---------- photos and voice ---------- */
async function smaller(file,size=1280){try{const b=await createImageBitmap(file),k=Math.min(1,size/Math.max(b.width,b.height)),c=document.createElement("canvas");c.width=b.width*k;c.height=b.height*k;c.getContext("2d").drawImage(b,0,0,c.width,c.height);return await new Promise((ok,no)=>c.toBlob(x=>x?ok(x):no(),"image/jpeg",.8))}catch{throw Object.assign(new Error("photo"),{photo:true})}}
async function sendFile(blob,at){const r=at||await call({action:"uploadUrl",kind:blob.type});if(r?.status!=="success")throw Object.assign(new Error("upload"),{bad:true});
 const q=await fetch(r.url,{method:"PUT",headers:{"content-type":blob.type.split(";")[0]},body:blob,signal:limit(Math.max(120,blob.size/25000))});if(!q.ok)throw Object.assign(new Error("upload"),{bad:q.status>=400&&q.status<500&&q.status!==429&&q.status!==408});return r.path}
async function uploadPhoto(blob){const big=await call({action:"uploadUrl",kind:"image/jpeg"});if(big?.status!=="success")throw Object.assign(new Error("upload"),{bad:true});
 await sendFile(await smaller(blob,240),{status:"success",url:big.smallUrl});return sendFile(blob,big)}
const shots=list=>{const l=(list||[]).filter(u=>fileUrl(u));return l.length?`<div class="shots">${l.map((u,k)=>isPdf(u)?`<a class="pdf" href="${esc(fileUrl(u))}" target="_blank" rel="noopener">${ICON.plan}PDF</a>`:`<a href="${esc(fileUrl(u))}" target="_blank" rel="noopener"><img src="${esc(small(u))}" alt="Photo ${k+1}" loading="lazy"></a>`).join("")}</div>`:""};
// A photo box for any form. Returns the chosen photos, already made smaller.
const photoBox=(max,label)=>`<div class="field" data-photos><label for="ph">${label}</label><div class="photo">${ICON.cam}<span>${TOUCH?"Take a photo":"Choose photos"}</span><input id="ph" type="file" accept="image/*" ${TOUCH?'capture="environment"':max>1?"multiple":""}></div>${TOUCH?`<div class="plain gallery">Choose from gallery<input type="file" accept="image/*" ${max>1?"multiple":""} aria-label="Choose from the gallery"></div>`:""}<div class="shots" hidden></div><p class="err" role="alert"></p></div>`;
function photos(root,max){const box=$("[data-photos]",root),list=[],grid=$(".shots",box),err=$(".err",box);let busy=Promise.resolve();
 const draw=()=>{grid.hidden=!list.length;grid.innerHTML=list.map((b,k)=>`<span><img src="${preview(b)}" alt="Photo ${k+1}"><button type="button" data-k="${k}" aria-label="Remove photo ${k+1}">×</button></span>`).join("");$$("button",grid).forEach(b=>b.onclick=()=>{list.splice(b.dataset.k,1);draw()})};
 $$("input[type=file]",box).forEach(i=>i.onchange=()=>{const f=[...i.files];i.value="";err.textContent="";busy=busy.then(async()=>{for(const x of f){if(max===1)list.length=0;if(list.length>=max){err.textContent=`Up to ${max} photos at a time.`;break}try{list.push(await smaller(x))}catch{err.textContent="This photo can't be opened. Please take or choose another one."}}draw()})});
 return {list,ready:()=>busy}}
function voice(root){const b=$("#rec",root),msg=$("#recMsg",root),out={blob:null,on:()=>r?.state==="recording",stop:()=>{gone=true;if(r?.state==="recording")r.stop()}};let r,gone=false;
 b.onclick=async()=>{if(out.on())return r.stop();let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true})}catch{return msg.textContent="Allow the microphone to record."}
  const parts=[];r=new MediaRecorder(s);r.ondataavailable=e=>parts.push(e.data);r.onstop=()=>{s.getTracks().forEach(t=>t.stop());if(gone)return;out.blob=new Blob(parts,{type:r.mimeType});b.textContent="Record again";msg.textContent="";const a=$("#recPlay",root);a.hidden=false;a.src=URL.createObjectURL(out.blob)};
  r.start();b.textContent="Stop";msg.textContent="Recording…"};return out}

/* ---------- speak instead of typing, and listen instead of reading: both are free and built into the phone ---------- */
const TALK=[["en-IN","English"],["kn-IN","ಕನ್ನಡ"],["hi-IN","हिन्दी"],["te-IN","తెలుగు"],["ta-IN","தமிழ்"]],Hear=window.SpeechRecognition||window.webkitSpeechRecognition;
let hearing=null;
function mics(root=panel){if(!Hear)return;$$("[data-mic]:not([data-on])",root).forEach(f=>{f.dataset.on=1;const en=f.dataset.mic==="en",d=document.createElement("div");d.className=en?"mic small":"mic";
 d.innerHTML=`<button type="button" class="plain">${ICON.mic}<span>Speak</span></button><select aria-label="Language you speak">${TALK.map(([v,l])=>`<option value="${v}" ${v===(store.get("talk")||"en-IN")?"selected":""}>${l}</option>`).join("")}</select><small role="status"></small>`;f.after(d);
 const b=$("button",d),w=$("span",b),l=$("select",d),m=$("small",d);if(en){l.value="en-IN";l.hidden=true;b.setAttribute("aria-label","Speak")}l.onchange=()=>{store.set("talk",l.value);$$(".mic:not(.small) select").forEach(x=>x.value=l.value)};
 b.onclick=()=>{if(hearing){const was=hearing;hearing.stop();if(was.box===b)return}
  const r=hearing=new Hear();r.box=b;r.lang=l.value;r.interimResults=true;const before=f.value.trim();let text="";m.textContent="";b.classList.add("on");w.textContent="Listening… tap to stop";
  r.onresult=e=>{text=[...e.results].map(x=>x[0].transcript).join(" ").trim();f.value=[before,text].filter(Boolean).join(" ").slice(0,f.maxLength>0?f.maxLength:2000)};
  r.onerror=e=>m.textContent={"not-allowed":"Allow the microphone to speak.","service-not-allowed":"Speaking isn't available on this phone.","no-speech":"Didn't hear anything. Try again.",network:"Speaking needs internet. Use a voice note or type.","language-not-supported":"This phone doesn't know that language."}[e.error]||(e.error==="aborted"?"":"Didn't work. Please try again.");
  r.onend=()=>{if(hearing===r)hearing=null;b.classList.remove("on");w.textContent="Speak";if(text)f.dispatchEvent(new Event("input",{bubbles:true}))};
  try{r.start()}catch{r.onend()}}})}
const canRead=!!window.speechSynthesis;
function readOut(text){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=/[\u0c80-\u0cff]/.test(text)?"kn-IN":/[\u0c00-\u0c7f]/.test(text)?"te-IN":/[\u0b80-\u0bff]/.test(text)?"ta-IN":/[\u0900-\u097f]/.test(text)?"hi-IN":"en-IN";u.rate=.9;speechSynthesis.speak(u)}

/* ---------- sign in: the same email and password as before, once per phone ---------- */
let signing=null;
const showBtn=(b,i)=>b.onclick=()=>{const s=i.type==="password";i.type=s?"text":"password";b.textContent=s?"Hide":"Show"};
const pwField=(id,label,auto,note)=>`<div class="field"><label for="${id}">${label}</label><div class="pinrow"><input id="${id}" name="${id}" type="password" autocomplete="${auto}" autocapitalize="off" autocorrect="off" spellcheck="false"><button type="button" class="plain" data-show>Show</button></div><small>${note}</small></div>`;
const askApi=async body=>{try{return await(await fetch(API,{method:"POST",body:JSON.stringify({app:"work",...body}),signal:limit(40)})).json()}catch{return {status:"offline"}}};
const sayApi=s=>s==="offline"?"No internet connection. Please try again.":{same_password:"That's the password you have now. Please choose a new one.",short_password:"Use 8 to 72 characters."}[s]||LOCK[s]||"Something went wrong. Please try again.";
function signIn(msg=""){
 return signing??=new Promise(done=>{
  const box=$("#signin");box.hidden=false;
  const enter=d=>{if(mineId()&&mineId()!==d.id){base=D=null;store.set("draft",null);stamp=0;forget3d();keep.del("kv","list").catch(()=>{})}store.set("id",d.id);store.set("name",d.name);store.set("token",d.token);box.hidden=true;box.innerHTML="";signing=null;done()};
  box.innerHTML=`<form method="post" novalidate><img class="logo" src="icon-192.png" alt="" width="72" height="72"><h1>Welcome to Showy Office</h1>
  <div class="field"><label for="siMail">Email or user ID</label><input id="siMail" name="email" type="text" inputmode="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(store.get("mail")||"")}"></div>
  ${pwField("siPass","Password","current-password","Use your Showy Task Manager password. No login yet, or forgot it? Ask your admin.")}
  <p class="err" role="alert">${esc(msg)}</p><button class="primary">Sign in</button><a class="plain more link danger" href="tel:112">Emergency? Call 112</a></form>`;
  addInstall($("form",box));
  const mail=$("#siMail"),pass=$("#siPass"),err=$(".err",box),btn=$(".primary",box);(mail.value?pass:mail).focus();showBtn($("[data-show]",box),pass);
  $("form",box).onsubmit=async e=>{e.preventDefault();const m=mail.value.trim().toLowerCase();
   if(!m){err.textContent="Enter your email or user ID.";return mail.focus()}if(!pass.value){err.textContent="Enter your password.";return pass.focus()}
   btn.disabled=true;btn.textContent="Checking…";err.textContent="";const d=await askApi({action:"signIn",email:m,password:pass.value});btn.disabled=false;btn.textContent="Sign in";
   if(d.status!=="success"){err.textContent=sayApi(d.status);return pass.select()}
   store.set("mail",m);d.mustChange?choose(m,d):enter(d)};
  // First time in, or after the admin gave a new password: the person picks their own.
  function choose(m,d){
   box.innerHTML=`<form method="post" novalidate><h1>Hello ${esc(d.name)}, choose your password</h1><p>Only you will know it. When your phone offers to save it, tap Save.</p><input class="away" type="text" name="email" autocomplete="username" value="${esc(m)}" readonly tabindex="-1" aria-hidden="true">
   ${pwField("newPass","New password","new-password","At least 8 characters.")}<p class="err" role="alert"></p><button class="primary">Save and open</button></form>`;
   const p=$("#newPass"),err=$(".err",box),btn=$(".primary",box);p.focus();showBtn($("[data-show]",box),p);
   $("form",box).onsubmit=async e=>{e.preventDefault();if(p.value.length<8){err.textContent="Use at least 8 characters.";return p.focus()}
    btn.disabled=true;err.textContent="";const r=await askApi({action:"changePassword",token:d.token,password:p.value});btn.disabled=false;if(r.status==="success")return enter(d);err.textContent=sayApi(r.status)}}
 });
}
let installer=null;const installed=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();installer=e});
addEventListener("appinstalled",()=>{installer=null;$$(".install").forEach(x=>x.innerHTML='<p role="status">Installed. Open Showy Office from your home screen.</p>')});
function addInstall(where){
 if(installed())return;const d=document.createElement("div");d.className="install";d.innerHTML='<button type="button" class="plain more">Install the app on this phone</button><p role="status"></p>';where.append(d);
 const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 $("button",d).onclick=async()=>{if(installer){const i=installer;installer=null;i.prompt();await i.userChoice;return}
  $("p",d).textContent=queue.length&&iphone?"Some items are still waiting to send. Let them send first, then install.":iphone?"In Safari, tap the Share button, then Add to Home Screen, then Add. Open it from your home screen and sign in there once.":"Open this page in Chrome, tap the menu (three dots), then Install app or Add to Home screen."};
}

/* ---------- tasks ---------- */
const isDone=t=>t.status==="completed",isLate=t=>!isDone(t)&&!!t.due&&(t.due<inDays(0)||(t.due===inDays(0)&&!!t.time&&t.time<new Date().toTimeString().slice(0,5)));
const dueText=t=>!t.due?"No date":[t.due===inDays(0)?"Today":t.due===inDays(1)?"Tomorrow":nice(t.due),clock(t.time)].filter(Boolean).join(", ");
const order=(a,b)=>((b.priority==="High")-(a.priority==="High"))||((a.due||"9")+(a.time||"99")<(b.due||"9")+(b.time||"99")?-1:1);
const canMove=t=>boss()||t.to===mineId(),canEdit=t=>boss()||(t.to===mineId()&&t.by===mineId());
const tags=t=>`${isDone(t)?'<span class="tag done">Done</span> ':t.stuck?'<span class="tag stuck">Need help</span> ':t.status==="in_progress"?'<span class="tag doing">Started</span> ':""}${t.priority==="High"&&!isDone(t)?'<span class="tag high">Urgent</span> ':""}${t.waiting?'<span class="tag wait">Waiting to send</span>':""}`;
function row(t,{name=false,proj=true,big=false}={}){
 const line=[name?person(t.to):"",proj?project(t.project)?.name:"",!name&&t.by&&t.by!==t.to?"from "+person(t.by).split(" ")[0]:""].filter(Boolean).join(" · "),tg=tags(t);
 return `<li class="task ${isDone(t)?"isdone":""} ${big?"bigt":""} ${big&&isLate(t)?"islate":""}"><a class="open" href="#task/${t.id}">${taskPic(t)}<span class="txt"><strong>${esc(t.title)}</strong>${line?`<span>${esc(line)}</span>`:""}${isDone(t)?(t.doneAt?`<span>Done ${esc(when(t.doneAt))}</span>`:""):`<span class="${isLate(t)?"late":""}">${isLate(t)?"Late: ":""}${esc(dueText(t))}</span>`}${t.stuck?`<span class="why">${big?"":whyPic(t.stuck)}<em>${esc(t.stuck)}</em></span>`:""}${tg&&!isDone(t)?`<span class="tags">${tg}</span>`:""}</span></a>
 ${big&&!isDone(t)?`<div class="tapbar">${t.status==="to_do"?`<button type="button" class="go" data-start="${t.id}">${ICON.play}Start</button>`:`<a class="ok" href="#task/${t.id}/done">${ICON.tick}Done</a>`}${t.stuck?"":`<a class="no" href="#task/${t.id}/help">${ICON.hand}Need help</a>`}</div>`:""}</li>`}
const rows=(l,o)=>`<ul class="rows">${l.map(t=>row(t,o)).join("")}</ul>`;
function wireRows(root=panel){$$("[data-start]",root).forEach(b=>b.onclick=async()=>{b.disabled=true;const t=task(b.dataset.start);await move(t,"Start").then(()=>{redraw();said(`Started: ${t.title}`)},()=>{b.disabled=false;said("Not saved. This phone's storage may be full.")})})}
const move=(t,kind,note="",list=[])=>enqueue({action:"taskUpdate",id:uid(),ref:t.id,kind,note},{photos:list});
let saidTimer;function said(text,undo){$("#saidBar")?.remove();const d=document.createElement("div");d.id="saidBar";d.setAttribute("role","status");d.innerHTML=`<span>${esc(text)}</span>`;if(undo){const b=document.createElement("button");b.type="button";b.textContent="Undo";b.onclick=()=>{d.remove();undo()};d.append(b)}document.body.append(d);clearTimeout(saidTimer);saidTimer=setTimeout(()=>d.remove(),6000)}

let view="mine",pickNum="",pickWho="";
function drawWork(){
 const head=boss()?`<div class="seg"><button type="button" data-v="mine" aria-pressed="${view==="mine"}">My tasks</button><button type="button" data-v="all" aria-pressed="${view==="all"}">Everyone</button></div>`:"";
 panel.innerHTML=head+(boss()&&view==="all"?everyone():mine());
 $$("[data-v]",panel).forEach(b=>b.onclick=()=>{view=b.dataset.v;store.set("view",view);pickNum=pickWho="";drawWork()});
 $$("[data-n]",panel).forEach(b=>b.onclick=()=>{pickNum=pickNum===b.dataset.n?"":b.dataset.n;pickWho="";drawWork()});
 $$("[data-w]",panel).forEach(b=>b.onclick=()=>{pickWho=b.dataset.w;pickNum="";drawWork();panel.scrollTop=0});
 const c=$("#clear");if(c)c.onclick=()=>{pickNum=pickWho="";drawWork()};wireRows();wireTable();wireReq(drawWork);wireMore(drawWork);
}
function mine(){
 const l=D.tasks.filter(t=>t.to===mineId()),open=l.filter(t=>!isDone(t)).sort(order),today=inDays(0);
 const late=open.filter(isLate),now=open.filter(t=>!isLate(t)&&t.due===today),going=open.filter(t=>!isLate(t)&&t.due!==today&&t.status==="in_progress"),next=open.filter(t=>!isLate(t)&&t.due>today&&t.status==="to_do"),any=open.filter(t=>!t.due&&t.status==="to_do");
 const done=l.filter(t=>isDone(t)&&t.doneAt>new Date(Date.now()-7*864e5).toISOString()).sort((a,b)=>a.doneAt<b.doneAt?1:-1);
 const part=(h,x)=>x.length?`<h2>${h} <b>${x.length}</b></h2>${rows(x,{big:true}).replace('class="rows"','class="rows bigs"')}`:"";
 const top=boss()?"<h1>My tasks</h1>":hero(late.length?`${count(late.length,"task")} late. Please finish ${late.length===1?"it":"these"} first.`:now.length?`${count(now.length,"task")} for today.`:"Nothing is late. Good work.",`<a class="gobtn" href="#add">${ICON.plus}Plan a task</a>`)+`<div class="nums n3">${numLink("#tasks/open",open.length,"To do","task")}${numLink("#tasks/today",open.filter(t=>t.due===today).length,"Today","morning")}${numLink("#tasks/late",late.length,"Late","waiting",true)}</div>`,ps=openProjects();
 return `${top}${bringTool()}${joinTool()?`<div class="tools">${joinTool()}</div>`:""}${boss()?"":deptHome()}${open.length?part("Late",late)+(now.length?part("Today",now):late.length||going.length?"":`<div class="empty">${pic("rest")}Nothing planned for today.<br><a class="plain link" href="#add">Plan today's work</a></div>`)+part("Started",going)+part("Coming up",next)+part("No date",any):`<div class="empty">${pic("rest")}No open tasks.<br><a class="plain link" href="#add">Plan your work</a></div>`}${!boss()&&ps.length?secHead("My projects",'<a href="#projects">See all</a>')+projCards(ps.slice(0,6)):""}
 ${done.length?`<details id="dDone"><summary>Done this week (${done.length})</summary>${rows(done)}</details>`:""}`}
function everyone(){
 const open=D.tasks.filter(t=>!isDone(t)).sort(order),today=inDays(0),sets={stuck:open.filter(t=>t.stuck),late:open.filter(isLate),today:open.filter(t=>t.due===today)},name={stuck:"Need help",late:"Late",today:"Due today"},art={stuck:"help",late:"waiting",today:"task"};
 const nums=`<div class="nums n5">${numLink("#projects",openProjects().filter(p=>!p.general).length,"Projects","site")}${numLink("#tasks/open",open.length,"Open tasks","office")}${Object.keys(sets).map(k=>`<button type="button" data-n="${k}" class="${k!=="today"&&sets[k].length?"hot":""}" aria-pressed="${pickNum===k}"><b>${sets[k].length}${pic(art[k])}</b>${name[k]}</button>`).join("")}</div>`;
 if(pickNum||pickWho){const l=pickNum?sets[pickNum]:open.filter(t=>t.to===pickWho),done=pickWho?D.tasks.filter(t=>t.to===pickWho&&isDone(t)).sort((a,b)=>a.doneAt<b.doneAt?1:-1).slice(0,20):[];
  return `<h1>Everyone</h1>${nums}<h2>${esc(pickNum?name[pickNum]:person(pickWho))} <button type="button" class="linkish" id="clear">Show all</button></h2>${l.length?rows(l,{name:!!pickNum}):`<div class="empty">${pic(pickNum?"done":"rest")}${pickNum?"None. Good.":"No open tasks."}</div>`}${pickWho?`<a class="plain link" href="#add//${pickWho}">Give ${esc(person(pickWho).split(" ")[0])} a task</a>`:""}${done.length?`<details id="dDone"><summary>Done (${done.length})</summary>${rows(done)}</details>`:""}`}
 const list=D.people.filter(p=>p.active||open.some(t=>t.to===p.id)).map(p=>{const l=open.filter(t=>t.to===p.id);return {p,l,late:l.filter(isLate).length,stuck:l.filter(t=>t.stuck).length,busy:l.some(t=>t.due===today||t.status==="in_progress"),did:D.tasks.filter(t=>t.to===p.id&&isDone(t)&&iso(new Date(t.doneAt))===today).length}}).sort((a,b)=>b.stuck-a.stuck||b.late-a.late||b.l.length-a.l.length);
 const lost=open.filter(t=>!t.to||!D.people.some(p=>p.id===t.to));
 const ps=openProjects(),people=list.map(x=>`<li><button type="button" class="open who" data-w="${x.p.id}">${face1(x.p.name)}<span class="txt"><strong>${esc(x.p.name)}${x.p.active?"":" (left the team)"}</strong><span>${esc(x.p.dept||x.p.job||"")}</span><span>${x.l.length?count(x.l.length,"open task"):"No open tasks"}${x.did?`, ${x.did} done today`:""}</span>${x.late||x.stuck?`<span class="late">${[x.stuck?count(x.stuck,"needs","need")+" help":"",x.late?x.late+" late":""].filter(Boolean).join(", ")}</span>`:""}</span></button>${waBtn(x.p)}</li>`).join("");
 const line=[sets.stuck.length?`${count(sets.stuck.length,"task")} ${sets.stuck.length===1?"needs":"need"} help`:"",sets.late.length?`${sets.late.length} late`:"",`${sets.today.length} due today`].filter(Boolean).join(", ");
 return `${hero(line[0].toUpperCase()+line.slice(1)+".",`<a class="gobtn" href="#add">${ICON.plus}Give a task</a>`)}${nums}${sets.stuck.length?`<h2>Needs your help <b>${sets.stuck.length}</b></h2>${rows(sets.stuck,{name:true})}`:""}
 ${toApprove().length?`<h2>Drawings to approve <b>${toApprove().length}</b></h2>${drawRows(toApprove(),true)}`:""}${matsToApprove().length?`<h2>Materials to approve <b>${matsToApprove().length}</b></h2><p class="err" id="vErr" role="alert"></p><ul class="hist mats">${matsToApprove().map(x=>materialCard(x,true)).join("")}</ul>`:""}
 ${secHead("Projects",'<a href="#new-project">New project</a>')}${projCards(ps.slice(0,6))}${ps.length>6?'<a class="plain link more" href="#projects">See all projects</a>':""}
 ${secHead("Office")}<div class="tools">${attTool()}${reqTool()}${tool("#staff","team-hr","Employees",D.hrTodo&&D.hrTodo.join+D.hrTodo.leave?`${D.hrTodo.join+D.hrTodo.leave} waiting`:"Details, letters, salary",D.hrTodo&&D.hrTodo.join+D.hrTodo.leave)}${estTool()}${tool("#hub","laminate","Materials","Samples, sizes, what is this?")}${tool("#reminders","morning","WhatsApp reminders","Messages for each person")}${tool("#report","evening","End-of-day report","For the MD, and Excel").replace('class="tool ','class="tool eod ')}${learnTool()}</div>
 ${secHead("Team",'<a href="#team">Manage team</a>')}<ul class="rows team">${people}</ul>${lost.length?`<h2>Given to nobody <b>${lost.length}</b></h2>${rows(lost)}`:""}
 ${open.length?secHead("Open tasks",'<a href="#tasks/open">See all</a>')+taskList(open.slice(0,8)):""}`}

const history=(l,{proj=false,tk=true,pick=false}={})=>l.length?`<ul class="hist">${l.map(u=>{const t=u.task&&task(u.task);return `<li><div class="head">${face1(u.by||"?")}<b>${esc(u.by||"Someone")}</b><small>${esc(when(u.at))}</small></div>${proj?`<small>${esc(project(u.project)?.name||"")}</small>`:""}${tk&&t?`<p><span class="tag ${u.kind==="Done"?"done":u.kind==="Stuck"?"stuck":u.kind==="Start"?"doing":""}">${DID[u.kind]||u.kind}</span> <a class="on" href="#task/${t.id}">${esc(t.title)}</a></p>`:u.kind==="Update"?"":`<p><span class="tag ${u.kind==="Done"?"done":u.kind==="Stuck"?"stuck":u.kind==="Start"?"doing":""}">${DID[u.kind]||u.kind}</span></p>`}${u.note?`<p class="noted">${u.kind==="Progress"?badge(u.note.split(":")[0]):u.kind==="Stuck"?whyPic(u.note):""}<span>${esc(u.note)}</span></p>`:""}${shots(u.photos)}${u.waiting?'<span class="tag wait">Waiting to send</span>':pick?`<button type="button" class="plain eye ${u.shown?"on":""}" data-eye="${u.id}" aria-pressed="${!!u.shown}">${ICON.eye}${u.shown?"Client can see this":"Show to client"}</button>`:""}</li>`}).join("")}</ul>`:"";
const back=(h,t)=>`<a class="back" href="${h}">${ICON.back}${t}</a>`;
let last="#work";const lastName=()=>({work:"Home",tasks:"Tasks",projects:"Projects",project:"Project",updates:"Updates",report:"Report",requests:"Material needed",hub:"Materials"}[last.slice(1).split("/")[0]]||"Tasks");
const missing=what=>`${back("#work","Tasks")}<div class="empty">This ${what} isn't here any more, or you don't have access to it.</div>`;
const waShare=text=>`https://wa.me/?text=${encodeURIComponent(text)}`;
const taskNote=t=>`*${t.title}*\n${project(t.project)?.name||""}\nDay: ${dueText(t)}${t.priority==="High"?"\nUrgent":""}${t.details?"\n"+t.details:""}\n\n${HOME}#task/${t.id}`;

function drawTask(id,ask){
 const t=task(id);if(!t)return panel.innerHTML=missing("task");
 const p=project(t.project),log=D.updates.filter(u=>u.task===t.id),mv=canMove(t),started=t.status==="in_progress";
 panel.innerHTML=`<div class="headrow">${back(last,lastName())}${canEdit(t)&&!isDone(t)?`<a class="back" href="#edit/${t.id}">Edit</a>`:""}</div><div class="titled">${taskPic(t).replace('class="pic"','class="badge"')}<h1>${esc(t.title)}</h1>${canRead?`<button type="button" class="hear" id="hear" aria-label="Listen to this task">${ICON.ear}</button>`:""}</div><p class="lead">${tags(t)} <span class="${isLate(t)?"late":""}">${isDone(t)?"":(isLate(t)?"Late: ":"")+esc(dueText(t))}</span></p>
 ${t.stuck?`<div class="note noted">${whyPic(t.stuck)}<span><b>Need help:</b> ${esc(t.stuck)}</span></div>`:""}
 ${mv?isDone(t)?`<div class="move"><button type="button" class="plain" data-k="Reopen">Not finished? Open it again</button></div>`:`<div class="big3 pb">${started&&!t.stuck?`<span class="is go">${pic("site")}<b>Started</b></span>`:`<button type="button" class="go" data-k="Start">${pic("site")}<b>${t.stuck?"Start again":"Start"}</b></button>`}<button type="button" class="ok" data-k="Done">${pic("done")}<b>Done</b></button><button type="button" class="no" data-k="Stuck">${pic("help")}<b>Need help</b></button></div>`:""}
 <div id="say"></div>
 <dl><div><dt>Project</dt><dd><a href="#project/${t.project}">${esc(p?.name||"")}</a></dd></div><div><dt>For</dt><dd>${esc(person(t.to))}${t.by&&t.by!==t.to?`, given by ${esc(person(t.by))}`:""}</dd></div>${t.details?`<div><dt>Details</dt><dd class="words">${esc(t.details)}</dd></div>`:""}${fileUrl(t.photo)?`<div><dt>Photo</dt><dd>${shots([t.photo])}</dd></div>`:""}${fileUrl(t.voice)?`<div><dt>Voice note</dt><dd><audio controls preload="none" src="${esc(fileUrl(t.voice))}"></audio></dd></div>`:""}</dl>
 <h2>Updates</h2>${history(log,{tk:false})||'<p class="hintline left">No updates yet.</p>'}
 <button type="button" class="plain more" data-k="Note">Add a comment or photo</button>
 ${boss()&&t.to!==mineId()?`<a class="plain more link" target="_blank" rel="noopener" href="${esc(waTo(phoneOf(t.to),taskNote(t)))}">Send on WhatsApp</a>`:""}
 ${canEdit(t)?'<div id="delBox"><button type="button" class="plain more danger" id="del">Remove this task</button></div>':""}`;
 const hr=$("#hear");if(hr)hr.onclick=()=>readOut([t.title,t.details,isDone(t)?"":dueText(t)].filter(Boolean).join(". "));
 const say=$("#say"),texts={Done:["What was done?","Add a photo if there is something to see.","Mark as done"],Stuck:["What is the problem?","","Ask for help"],Note:["Comment","","Save"]};
 const open=kind=>{const [h,tip,go]=texts[kind];
  say.innerHTML=`<form class="card" novalidate><h2>${h}</h2>${kind==="Stuck"?tiles("why",Object.keys(WHYS).map(k=>[k,k,pic(WHYS[k])]),""):""}<div class="field"><label ${kind==="Stuck"?"":`class="away"`} for="sayText">${kind==="Stuck"?`Say more <span class="opt">if needed</span>`:h}</label><textarea id="sayText" maxlength="1900" data-mic></textarea>${tip?`<small>${tip}</small>`:""}</div>${photoBox(6,"Photos")}<p class="err" id="sayErr" role="alert"></p><button class="primary">${go}</button><button type="button" class="plain more" id="sayNo">Cancel</button></form>`;
  const f=$("form",say),ph=photos(f,6),txt=$("#sayText"),err=$("#sayErr"),btn=$(".primary",f);mics(f);if(kind==="Note"&&!TOUCH)txt.focus();f.scrollIntoView({block:"start"});$("#sayNo").onclick=()=>say.innerHTML="";
  f.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;btn.disabled=true;await ph.ready();const note=[val(f,"why"),txt.value.trim()].filter(Boolean).join(". ");
   if(kind==="Stuck"&&!note){btn.disabled=false;err.textContent="Tap a picture or write the reason.";return txt.focus()}
   if(kind==="Note"&&!note&&!ph.list.length){btn.disabled=false;err.textContent="Write something or add a photo.";return txt.focus()}
   try{await move(t,kind,note,ph.list);if(kind==="Note")drawTask(t.id);else{location.hash=last;said(kind==="Done"?`Done: ${t.title}`:`Help asked: ${t.title}`,kind==="Done"?()=>move(t,"Reopen").then(redraw):null)}}catch{btn.disabled=false;err.textContent="Not saved. This phone's storage may be full or in private mode."}}};
 $$("[data-k]",panel).forEach(b=>b.onclick=async()=>{const k=b.dataset.k;if(k!=="Start"&&k!=="Reopen")return open(k);b.disabled=true;try{await move(t,k);drawTask(t.id)}catch{b.disabled=false;said("Not saved. This phone's storage may be full.")}});
 const del=$("#del");if(del)del.onclick=()=>{$("#delBox").innerHTML=`<div class="card"><b>Remove "${esc(t.title)}"?</b><p>It disappears for everyone. An admin can bring it back from Team.</p><p class="err" role="alert"></p><div class="two"><button type="button" class="plain" id="keep">Keep</button><button type="button" class="plain danger" id="yes">Remove</button></div></div>`;$("#keep").focus();$("#keep").onclick=()=>drawTask(t.id);
  $("#yes").onclick=async e=>{e.target.disabled=true;try{const r=await call({action:"removeTask",ref:t.id});if(r?.status!=="success")throw 0;await load(true);location.hash=last}catch{e.target.disabled=false;$("#delBox .err").textContent="Not removed. This needs internet. Please try again."}}};
 if(mv&&!isDone(t)&&(ask==="done"||ask==="help"))open(ask==="done"?"Done":"Stuck");
}

/* ---------- give or plan a task ---------- */
let form=null;const stopForm=()=>{form?.voice?.stop();form=null};
const chips=(name,opts,val)=>`<div class="chips">${opts.map(([v,l])=>`<label class="chip"><input type="radio" name="${name}" value="${esc(v)}" ${v===val?"checked":""}><span>${esc(l)}</span></label>`).join("")}</div>`;
const val=(f,n)=>($(`[name=${n}]:checked`,f)||$(`[name=${n}]:not([type=radio])`,f))?.value??"";
const choice=(name,label,opts,cur)=>opts[0]?.[2]&&opts.length<=18?`<fieldset class="field" data-c="${name}"><legend>${label}</legend>${tiles(name,opts,cur)}<p class="err" role="alert"></p></fieldset>`:opts.length>6?`<div class="field"><label for="f_${name}">${label}</label><select id="f_${name}" name="${name}"><option value="">Choose</option>${opts.map(([v,l])=>`<option value="${esc(v)}" ${v===cur?"selected":""}>${esc(l)}</option>`).join("")}</select><p class="err" role="alert"></p></div>`:`<fieldset class="field" data-c="${name}"><legend>${label}</legend>${chips(name,opts,cur)}<p class="err" role="alert"></p></fieldset>`;
const openProjects=()=>D.projects.filter(p=>p.active);
function drawTaskForm(pid,to,id){
 const t=id&&task(id);if(id&&(!t||!canEdit(t)))return location.replace("#work");
 const ps=openProjects(),draft=!t&&!pid&&!to?JSON.parse(store.get("draft")||"{}"):{},cur=t||{title:"",details:"",priority:"Medium",...draft,due:inDays(0),time:"",project:pid||draft.project||(ps.length===1?ps[0].id:""),to:to||mineId()};
 const dayNow=!cur.due?"none":cur.due===inDays(0)?"0":cur.due===inDays(1)?"1":"pick",people=[...team().filter(p=>p.id===mineId()).map(p=>[p.id,"Me",face1(p.name)]),...team().filter(p=>p.id!==mineId()).sort((a,b)=>Object.keys(DEPT).indexOf(a.dept||"Office")-Object.keys(DEPT).indexOf(b.dept||"Office")).map(p=>[p.id,p.name,face1(p.name),p.dept])];
 panel.innerHTML=`${back(t?"#task/"+t.id:last,t?"Task":lastName())}${t?"":`<div class="seg"><a href="#add" aria-current="page">Task</a><a href="#add-update">Project update</a></div>`}<h1>${t?"Edit task":boss()?"New task":"Plan my task"}</h1>
 <form class="f" novalidate><fieldset class="field"><legend>What work is it?</legend>${tiles("work",[...Object.keys(WORK).map(k=>[k,k,pic(WORK[k])]),["","Other",pic("task")]],cur.work||"")}</fieldset>
 <div class="field" data-c="title"><label for="title">What needs to be done?</label><input id="title" name="title" data-mic maxlength="160" autocomplete="off" value="${esc(cur.title)}"><p class="err" role="alert"></p></div>
 ${boss()?choice("to","Who will do it?",people,cur.to):""}
 ${t?"":choice("project","Which project?",ps.map(p=>[p.id,p.name,projPic(p)]),cur.project)}
 <fieldset class="field" data-c="day"><legend>Which day?</legend>${chips("day",[["0","Today"],["1","Tomorrow"],["pick","Pick a day"],["none","No date"]],dayNow)}<div class="pair" id="dayBox" style="margin-top:10px"><div id="dateIn"><small>Day</small><input type="date" name="due" aria-label="Day" value="${esc(cur.due)}"></div></div><p class="err" role="alert"></p></fieldset>
 <div class="field"><label class="chip"><input type="checkbox" name="urgent" ${cur.priority==="High"?"checked":""}><span>Urgent</span></label></div>
 ${t?"":`${photoBox(1,'Photo <span class="opt">if needed</span>')}<div class="field"><label for="rec">Voice note <span class="opt">they will hear your voice</span></label><button type="button" class="plain" id="rec">Record</button> <span id="recMsg" role="status"></span><audio id="recPlay" controls hidden></audio></div>`}
 <details id="moreF" ${cur.time||cur.details?"open":""}><summary>Add time or details</summary><div class="field" id="timeIn"><label for="f_time">Time</label><input type="time" id="f_time" name="time" value="${esc(cur.time)}"></div><div class="field"><label for="details">Details</label><textarea id="details" name="details" data-mic maxlength="2000">${esc(cur.details)}</textarea></div></details>
 <div class="savebar"><p class="err" id="saveErr" role="alert"></p><button class="primary">${t?"Save changes":"Save task"}</button></div></form>`;
 const f=$("form",panel),me=form={},err=$("#saveErr"),btn=$(".primary",f);if(!t){me.photo=photos(f,1);me.voice=voice(f)}
 const day=()=>{const d=val(f,"day");$("#dayBox").hidden=d!=="pick";$("#timeIn").hidden=d==="none"};day();
 // Tapping a picture fills in the words; anything already written stays.
 $$("[name=work]",f).forEach(i=>i.addEventListener("change",()=>{if(!f.title.value.trim()||f.title.value===me.auto)f.title.value=me.auto=i.value?i.value+" work":""}));
 f.oninput=()=>{day();if(!t)store.set("draft",JSON.stringify({title:f.title.value,details:f.details.value,project:val(f,"project")}))};f.onchange=f.oninput;
 if(boss()&&!t){const go=$(".primary",f),n=()=>{const w=val(f,"to");go.textContent=w&&w!==mineId()?`Give to ${person(w).split(" ")[0]}`:"Save task"};n();f.addEventListener("change",n)}
 const bad=(n,msg)=>{const w=$(`[data-c=${n}]`,f)||$(`#f_${n}`,f).parentElement;$(".err",w).textContent=msg;return msg?$("input,select",w):null};
 f.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;err.textContent="";
  const d=val(f,"day"),due=d==="none"?"":d==="pick"?f.due.value:inDays(+d),v={title:f.title.value.trim(),details:f.details.value.trim(),due,time:due?f.time.value:"",priority:f.urgent.checked?"High":"Medium",work:val(f,"work")};
  if(t&&v.priority==="Medium"&&t.priority==="Low")v.priority="Low";if(boss())v.to=val(f,"to");
  const first=[bad("title",v.title?"":"Write what needs to be done"),boss()?bad("to",v.to?"":"Choose a person"):null,t?null:bad("project",val(f,"project")?"":"Choose a project"),bad("day",d==="pick"&&(!due||(due<inDays(0)&&due!==t?.due))?"Choose a day from today onwards":"")].find(Boolean);
  if(first){first.focus();first.scrollIntoView({block:"center"});return}
  if(me.voice?.on())return err.textContent="Stop the voice recording first.";
  btn.disabled=true;
  try{
   if(t){const changes={};for(const k in v)if(v[k]!==(t[k]??""))changes[k]=v[k];if(!Object.keys(changes).length){btn.disabled=false;return err.textContent="Nothing has changed yet."}
    await enqueue({action:"editTask",id:uid(),ref:t.id,changes});stopForm();return location.hash="#task/"+t.id}
   await me.photo.ready();const q=await enqueue({action:"saveTask",id:me.id??=uid(),project:val(f,"project"),...v},{...(me.photo.list[0]?{photo:me.photo.list[0]}:{}),...(me.voice.blob?{voice:me.voice.blob}:{})});
   store.set("draft",null);stopForm();drawSaved(q);
  }catch{btn.disabled=false;err.textContent="Not saved. This phone's storage may be full or in private mode. Your details are still here."}};
}
function drawSaved(q){const t=task(q.id),other=t.to!==mineId();document.body.dataset.view="list";panel.scrollTop=0;
 panel.innerHTML=`<div class="done">${pic("done")}<h1>${other?`Given to ${esc(person(t.to))}`:"Task saved"}</h1><p>${esc(t.title)}, ${esc(dueText(t))}</p><p id="sent" data-id="${q.id}" role="status"></p><div class="stack">${other?`<a class="primary green" target="_blank" rel="noopener" href="${esc(waTo(phoneOf(t.to),taskNote(t)))}">Tell them on WhatsApp</a>`:""}<button type="button" class="plain" id="another">Add another task</button><a class="plain" href="#work">Go to Tasks</a></div></div>`;
 drawWait();$("#another").onclick=()=>{const h="#add/"+t.project+(other?"/"+t.to:"");location.hash===h?route():location.hash=h}}

/* ---------- projects ---------- */
const progress=p=>{const l=D.tasks.filter(t=>t.project===p.id),d=l.filter(isDone).length;return {l,all:l.length,done:d,late:l.filter(isLate).length,stuck:l.filter(t=>t.stuck).length}};
function drawProjects(){const on=openProjects(),old=D.projects.filter(p=>!p.active),vend='<a class="plain more link" href="#vendors">All vendors</a>';
 panel.innerHTML=`<div class="headrow plainrow"><h1>Projects</h1>${boss()?`<a class="gobtn" href="#new-project">${ICON.plus}New project</a>`:""}</div>${on.length?`<ul class="rows projs">${on.map(projectRow).join("")}</ul>`:`<div class="empty">${pic("design")}No projects yet.</div>`}${boss()?vend:D.prices?vend:on.every(p=>p.general)?'<p class="hintline">Your admin adds you to a project. It will show here.</p>':""}${old.length?`<details id="dOld"><summary>Finished projects (${old.length})</summary><ul class="rows">${old.map(projectRow).join("")}</ul></details>`:""}`}
function drawProject(id,tab="tasks"){
 const p=project(id);if(!p)return panel.innerHTML=missing("project");if(p.general)tab="tasks";
 const x=progress(p),open=x.l.filter(t=>!isDone(t)).sort((a,b)=>!!b.stuck-!!a.stuck||isLate(b)-isLate(a)||order(a,b)),done=x.l.filter(isDone).sort((a,b)=>a.doneAt<b.doneAt?1:-1),log=D.updates.filter(u=>u.project===p.id&&u.kind!=="Start"&&u.kind!=="Edited"),all=page()[3]==="all",map=gmap(p.mapLink)||(p.location?"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(p.location):""),phone=mobile(p.clientPhone);
 const draws=D.drawings.filter(w=>w.project===p.id),works=D.progress.filter(g=>g.project===p.id),wait=draws.filter(w=>D.designs&&w.versions[0].status==="waiting").length;
 const tabs=[["tasks","Tasks",ICON.list,open.length],["drawings","Drawings",ICON.plan,boss()?wait:0],["materials","Materials",SWATCH,boss()?D.materials.filter(m=>m.project===p.id&&m.status==="waiting").length+openReq().filter(x=>x.project===p.id).length:D.buys?openReq().filter(x=>x.project===p.id).length:0],["work","Work",ICON.gauge,0],["photos","Photos",ICON.cam,0],["vendors","Vendors",SHOP,boss()?toDecide(p.id):0],["meeting","Client meeting and colours",MEET,0],...(D.prices?[["estimate","Estimate",RUPEE,(EST?.me===mineId()&&boss()?EST.estimates.filter(e=>e.project===p.id&&e.status==="check").length:0)]]:[])];
 const body={
  tasks:()=>`<h2>Open tasks <b>${x.all?`${x.done} of ${x.all} done`:""}</b></h2>${open.length?rows(open,{name:true,proj:false}):`<div class="empty">${pic("rest")}No open tasks.</div>`}${done.length?`<details id="dDone"><summary>Done (${done.length})</summary>${rows(done,{name:true,proj:false})}</details>`:""}`,
  drawings:()=>draws.length?["2D","3D","Other"].map(k=>[k,draws.filter(w=>w.kind===k)]).filter(k=>k[1].length).map(([k,l])=>`<h2>${k==="Other"?"Other drawings":k+" drawings"}</h2>${drawRows(l)}`).join(""):`<div class="empty">${pic("design")}${D.designs?"No drawings yet. Add the first one.":"No approved drawings yet. They show here once your admin approves them."}</div>`,
  work:()=>works.length?`<ul class="works">${works.map(g=>`<li><a href="${p.active?`#add-work/${p.id}/${encodeURIComponent(g.type)}`:"#project/"+p.id+"/work"}">${badge(g.type)}<span class="txt"><strong>${esc(g.type)}</strong><span>${esc(g.by)}, ${esc(when(g.at))}</span></span>${pie(g.percent)}<b>${g.percent}%</b></a></li>`).join("")}</ul>`:`<div class="empty">${pic("site")}No work marked yet. Tap Update work and choose a picture.</div>`,
  materials:()=>requestsBody(p)+choiceTable(p)+materialsBody(p),meeting:()=>meetingBody(p),estimate:()=>D.prices?estimateBody(p):"",vendors:()=>vendorsBody(p),
  photos:()=>history(all?log:log.slice(0,15),{pick:p.clientPage})+(log.length>15&&!all?`<a class="plain more link" href="#project/${p.id}/photos/all">Show all ${log.length}</a>`:"")||'<div class="empty">No updates yet. Add a photo from the site.</div>'};
 if(!body[tab])tab="tasks";
 const add={tasks:`<a href="#add/${p.id}">${ICON.plus}${boss()?"Give a task":"Plan a task"}</a>`,drawings:D.designs?`<a href="#add-drawing/${p.id}">${ICON.plus}Add a drawing</a>`:"",work:`<a href="#add-work/${p.id}">${ICON.gauge}Update work</a>`,photos:`<a href="#add-update/${p.id}">${ICON.cam}Add photos</a>`,materials:`<a href="#ask/${p.id}">${ICON.plus}Ask for material</a>${D.designs?`<a href="#add-material/${p.id}">${ICON.plus}Add to list</a>`:""}`,vendors:D.prices?`<a href="#add-quote/${p.id}">${ICON.plus}Add a quotation</a>`:"",meeting:D.designs?`<a href="#add-room/${p.id}">${ICON.plus}Add a room</a>`:"",estimate:D.prices?`<a href="#estimate-new/${p.id}" id="eNew">${ICON.plus}New estimate</a>`:""}[tab];
 panel.innerHTML=`<div class="headrow">${back("#projects","Projects")}${boss()&&!p.general?`<a class="back" href="#edit-project/${p.id}">Edit</a>`:""}</div><h1>${esc(p.name)}</h1>
 ${p.active?"":'<div class="note">This project is finished.</div>'}${p.general?"":`${stageBar(p.stage)}
 <nav class="four" aria-label="Project">${tabs.map(([k,l,i,n])=>`<a ${k==="meeting"?'class="meetlink"':""} href="#project/${p.id}/${k}" ${k===tab?'aria-current="page"':""}>${i}${l}${n?`<i>${n}</i>`:""}</a>`).join("")}</nav>`}
 ${body[tab]()}
 ${p.general?"":`<details id="dAbout"><summary>Brief, site, client and team</summary>${p.details?`<div class="brief">${pic("brief")}<div><b>Project brief</b><p class="words">${esc(p.details)}</p></div></div>`:""}<dl>${p.location||map?`<div><dt>Site</dt><dd>${esc(p.location)} ${map?`<a href="${esc(map)}" target="_blank" rel="noopener">Open in Maps</a>`:""}</dd></div>`:""}${p.client?`<div><dt>Client</dt><dd>${esc(p.client)}${phone?` <a href="tel:+91${phone}">Call</a>`:""}</dd></div>`:""}${p.target?`<div><dt>Finish by</dt><dd>${esc(nice(p.target))}</dd></div>`:""}<div><dt>Team</dt><dd>${esc(p.team.map(person).join(", "))||"Nobody added yet"}</dd></div></dl>
 ${boss()?`<div id="cliBox">${clientBox(p)}</div><div id="closeBox"><button type="button" class="plain more" id="close">${p.active?"Project finished":"Open this project again"}</button><p class="err" role="alert"></p></div>`:""}</details>`}
 ${p.active&&add?`<div class="actbar one">${add}</div>`:""}`;if(tab==="meeting")wireRooms(p);if($("#eNew"))$("#eNew").onclick=e=>{e.preventDefault();newEst(p.id)};
 wireRows();wireClient(p);wireMore(()=>drawProject(id,tab));wireReq(()=>drawProject(id,tab));
 const c=$("#close");if(c)c.onclick=()=>{const go=async b=>{b.disabled=true;try{const r=await call({action:"closeProject",ref:p.id,close:p.active});if(r?.status!=="success")throw 0;await load(true);location.hash="#projects"}catch{b.disabled=false;$("#closeBox .err").textContent="Not saved. This needs internet. Please try again."}};
  if(!p.active)return go(c);$("#closeBox").innerHTML=`<div class="card"><b>Mark ${esc(p.name)} as finished?</b><p>${open.length?`It still has ${count(open.length,"open task")}. `:""}It moves to Finished projects and the team can't add to it. You can open it again.</p><p class="err" role="alert"></p><div class="two"><button type="button" class="plain" id="keep">Not yet</button><button type="button" class="plain gold" id="yes">Finished</button></div></div>`;$("#keep").onclick=()=>{drawProject(id,tab);$("#dAbout").open=true};$("#keep").focus();$("#yes").onclick=e=>go(e.target)};
}

/* ---------- the client's own page: a private link and a PIN ---------- */
const CLIENT=(REAL?HOME:location.origin+"/office/")+"client.html#";
const clientBox=p=>`<div class="card"><h2>Client page</h2><p>${p.clientPage?`The client's link is on. ${p.clientSeen?"Last opened "+esc(when(p.clientSeen))+".":"Not opened yet."} To choose what they see, open Photos and tap Show to client.`:"A private page for this client. They see the stage, work finished, approved drawings and only the photos you choose. They never see tasks or your team's comments."}</p><p class="err" role="alert"></p><button type="button" class="plain more" data-cl="new">${p.clientPage?"Make a new link and PIN":"Make the client's link"}</button>${p.clientPage?'<button type="button" class="plain more danger" data-cl="off">Turn the link off</button>':""}</div>`;
function wireClient(p){const box=$("#cliBox");
 $$("[data-eye]",panel).forEach(b=>b.onclick=async()=>{const u=base.updates.find(u=>u.id===b.dataset.eye),show=!u.shown;b.disabled=true;try{const r=await call({action:"showClient",ref:u.id,show});if(r?.status!=="success")throw 0;u.shown=show;merge();redraw();said(show?"The client can see this now":"Hidden from the client")}catch{b.disabled=false;said("Not changed. This needs internet.")}});
 if(!box)return;const err=$(".err",box);
 $("[data-cl=new]",box).onclick=async e=>{const b=e.target;if(p.clientPage&&b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="The old link will stop. Tap again";return}
  const r=await ask(b,{action:"clientLink",ref:p.id},err,"Making…");if(!r)return;const url=CLIENT+r.link,t=`Hello${p.client?" "+p.client:""}, you can see the progress of ${p.name} here:\n${url}\nPIN: ${r.pin}`,m=mobile(p.clientPhone);
  box.innerHTML=`<div class="card"><h2>Client link is ready</h2><p>PIN</p><p class="bigpin">${esc(r.pin)}</p><p>Send it now. The link and PIN won't be shown again, but you can make new ones.</p><div class="acts"><a class="w" target="_blank" rel="noopener" href="${esc(`https://wa.me/${m?"91"+m:""}?text=${encodeURIComponent(t)}`)}">Send on WhatsApp</a></div><a class="plain more link" target="_blank" rel="noopener" href="${esc(url)}">See what the client sees</a></div>`;const q=base.projects.find(x=>x.id===p.id);if(q){q.clientPage=true;q.clientSeen=null;merge()}};
 const off=$("[data-cl=off]",box);if(off)off.onclick=async()=>{if(off.dataset.sure!=="1"){off.dataset.sure="1";off.textContent="Client can't open it any more. Tap again";return}if(await ask(off,{action:"clientOff",ref:p.id},err)){await load(true);$("#dAbout").open=true}}}

/* ---------- drawings: the newest approved version is the one to use ---------- */
const drawing=id=>D.drawings.find(w=>w.id===id),inUse=w=>w.versions.find(v=>v.status==="approved"),toApprove=()=>boss()?D.drawings.filter(w=>w.versions[0].status==="waiting"&&project(w.project)?.active):[];
const state=(w,v)=>{const use=inUse(w);return v===use?["use","Use this"]:use&&v.no<use.no?["old","Old, don't use"]:v.status==="change"?["stuck","Change asked"]:["high","Waiting for approval"]};
const face=u=>isDoc(u||"")?`<span class="thumb pdfs">${CUBE}</span>`:isPdf(u)||!fileUrl(u)?`<span class="thumb pdfs">${ICON.plan}<small>${isPdf(u)?"PDF":""}</small></span>`:`<img class="thumb" src="${esc(small(u))}" alt="" loading="lazy">`;
const drawRows=(l,proj)=>`<ul class="rows draws">${l.map(w=>{const v=D.designs?w.versions[0]:inUse(w)||w.versions[0],[c,t]=state(w,v);return `<li><a class="open" href="#drawing/${w.id}">${face(v.files.find(u=>!isDoc(u)&&!isList(v,u))||v.files[0]||(v.link?"x.skp":""))}<span class="txt"><strong>${esc(w.name)}</strong><span>${proj?esc(project(w.project)?.name||"")+" · ":""}Version ${v.no}, ${esc(v.by)}</span><span class="tags"><span class="tag ${c}">${t}</span>${fileTags(v)}${!D.designs&&w.changing?' <span class="tag high">New one coming</span>':""}${v.waiting?' <span class="tag wait">Waiting to send</span>':""}</span></span></a></li>`}).join("")}</ul>`;
function drawDrawing(id){
 const w=drawing(id);if(!w)return panel.innerHTML=missing("drawing");const p=project(w.project),top=w.versions[0],use=inUse(w);
 const card=(v,k)=>{const [c,t]=state(w,v),see=v.files.filter(u=>!isDoc(u)&&!isList(v,u)),ask=boss()&&v===top&&!v.waiting&&v.status!=="approved";return `<li class="ver ${c}"><div class="flag">${c==="use"?ICON.ok:c==="old"?svg('<circle cx="12" cy="12" r="9"/><path d="M6 18L18 6"/>'):""}${t}</div><div class="head"><b>Version ${v.no}</b><small>${esc(v.by)}, ${esc(when(v.at))}</small></div>${v.note?`<p>${esc(v.note)}</p>`:""}${see.length===1&&!isPdf(see[0])&&fileUrl(see[0])?`<a class="full" href="${esc(fileUrl(see[0]))}" target="_blank" rel="noopener"><img src="${esc(fileUrl(see[0]))}" alt="${esc(w.name)}, version ${v.no}"></a>`:shots(see)}${c==="old"&&!D.designs?"":fileRows(w,v)}${v.answer?`<p><b>${esc(v.decidedBy)}:</b> ${esc(v.answer)}</p>`:v.status==="approved"&&v.decidedBy?`<small>Approved by ${esc(v.decidedBy)}, ${esc(when(v.decidedAt))}</small>`:""}${v.waiting?'<span class="tag wait">Waiting to send</span>':""}${ask?`<div class="big3 two2"><button type="button" class="ok" data-ok="${v.id}">${ICON.tick}Approve</button><button type="button" class="no" data-no="${v.id}">${ICON.hand}Ask for change</button></div><div class="ans"></div>`:""}</li>`};
 panel.innerHTML=`${back("#project/"+w.project+"/drawings",esc(p?.name||"Project"))}<h1>${esc(w.name)}</h1>${use&&w.changing?`<div class="note"><b>A new version is being made.</b> ${D.designs?"The site still uses version "+use.no+".":"Ask before you start new work from this drawing."}</div>`:""}
 <p class="err" id="dErr" role="alert"></p><ul class="hist vers">${w.versions.map(card).join("")}</ul>
 ${use&&boss()?`<a class="plain more link" target="_blank" rel="noopener" href="${esc(waShare(`*${w.name}*, version ${use.no} is approved.\n${p?.name||""}\nOld versions: don't use.\n\n${HOME}#drawing/${w.id}`))}">Tell the team on WhatsApp</a>`:""}
 ${boss()?'<div id="delBox"><button type="button" class="plain more danger" id="del">Remove this drawing</button></div>':""}
 ${D.designs&&p?.active?`<div class="actbar one"><a href="#add-drawing/${w.project}/${w.id}">${ICON.plus}Add new version</a></div>`:""}`;
 const err=$("#dErr"),decide=async(b,v,ok,note="")=>{const r=await ask(b,{action:"decideDrawing",ref:v,ok,note},err);if(r){await load(true);drawDrawing(id);said(ok?"Approved. The site can see it now.":"Sent back for a change")}};
 $$("[data-ok]",panel).forEach(b=>b.onclick=()=>decide(b,b.dataset.ok,true));
 $$("[data-no]",panel).forEach(b=>b.onclick=()=>{const a=$(".ans",b.closest("li"));a.innerHTML=`<form novalidate><div class="field"><label for="ansText">What should change?</label><textarea id="ansText" maxlength="1000" data-mic></textarea></div><p class="err" role="alert"></p><button class="primary">Send back</button></form>`;mics(a);const f=$("form",a);f.scrollIntoView({block:"center"});f.onsubmit=e=>{e.preventDefault();const n=$("#ansText").value.trim();if(!n)return $(".err",f).textContent="Say what should change.";decide($(".primary",f),b.dataset.no,false,n)}});
 const del=$("#del");if(del)del.onclick=()=>{$("#delBox").innerHTML=`<div class="card"><b>Remove ${esc(w.name)}?</b><p>All its versions disappear for everyone.</p><div class="two"><button type="button" class="plain" id="keep">Keep</button><button type="button" class="plain danger" id="yes">Remove</button></div></div>`;$("#keep").onclick=()=>drawDrawing(id);$("#keep").focus();$("#yes").onclick=async e=>{if(await ask(e.target,{action:"removeDrawing",ref:id},err)){await load(true);location.hash="#project/"+w.project+"/drawings"}}};
}
/* ---------- how far each kind of work has come: pictures and taps, no typing needed ---------- */
function drawWorkForm(pid,type){
 const p=project(pid);if(!p||p.general||!p.active)return location.replace("#projects");
 if(!WORK[type]&&!OWNWORK.test(type||"")){const own=D.progress.filter(g=>g.project===pid&&!WORK[g.type]).map(g=>g.type);panel.innerHTML=`${back("#project/"+pid+"/work",esc(p.name))}<h1>Which work?</h1><div class="tiles pickw">${[...Object.keys(WORK),...own].map(k=>{const g=D.progress.find(g=>g.project===pid&&g.type===k);return `<a class="tile" href="#add-work/${pid}/${encodeURIComponent(k)}"><span>${badge(k)}<b>${esc(k)}</b>${g?`<small>${g.percent}%</small>`:""}</span></a>`}).join("")}</div><form class="card ownw" novalidate><label for="ownW"><b>Other work</b></label><input id="ownW" maxlength="30" autocomplete="off" placeholder="Lift, garden, solar"><p class="err" role="alert"></p><button class="plain gold">Use this name</button></form>`;$(".ownw").onsubmit=e=>{e.preventDefault();const v=$("#ownW").value.trim().replace(/\s+/g," "),k=Object.keys(WORK).find(k=>k.toLowerCase()===v.toLowerCase())||v;if(!OWNWORK.test(k))return $(".ownw .err").textContent="Write a short name in English letters.";location.hash=`#add-work/${pid}/${encodeURIComponent(k)}`};return}
 const g=D.progress.find(g=>g.project===pid&&g.type===type);
 panel.innerHTML=`${back("#project/"+pid+"/work",esc(p.name))}<div class="titled">${badge(type)}<h1>${esc(type)}</h1></div><form class="f" novalidate><fieldset class="field"><legend>How much is done?</legend>${tiles("pc",[0,25,50,75,100].map(n=>[n,n===100?"Finished":n?n+"%":"Not started",pie(n)]),g?.percent??"").replace('class="tiles"','class="tiles pies"')}</fieldset>
 ${photoBox(6,"Photo")}<div class="field"><label for="wNote">Say something <span class="opt">if needed</span></label><textarea id="wNote" maxlength="1900" data-mic></textarea></div>
 ${boss()&&g?`<button type="button" class="plain more danger" id="wDel">Remove ${esc(type)} from this project</button>`:""}<div class="savebar"><p class="err" id="saveErr" role="alert"></p><button class="primary">Save</button></div></form>`;
 const f=$("form",panel),ph=photos(f,6),err=$("#saveErr"),btn=$(".primary",f);
 f.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;const pc=val(f,"pc");if(pc==="")return err.textContent="Tap a circle to show how much is done.";btn.disabled=true;await ph.ready();
  try{await enqueue({action:"setProgress",id:uid(),ref:pid,type,percent:+pc,note:$("#wNote").value.trim()},{photos:ph.list});location.hash="#project/"+pid+"/work";said(`${type}: ${pc}%`)}catch{btn.disabled=false;err.textContent="Not saved. This phone's storage may be full or in private mode."}};
 const d=$("#wDel");if(d)d.onclick=async()=>{if(!d.dataset.sure){d.dataset.sure=1;d.textContent="Tap again to remove";return}if(await ask(d,{action:"removeWork",ref:pid,type},err)){await load(true);location.hash="#project/"+pid+"/work"}};
}
function drawUpdateForm(pid){
 const ps=openProjects(),cur=pid||(ps.length===1?ps[0].id:"");
 panel.innerHTML=`${back(pid?"#project/"+pid+"/photos":last,pid?"Project":lastName())}${pid?"":`<div class="seg"><a href="#add">Task</a><a href="#add-update" aria-current="page">Project update</a></div>`}<h1>${pid?esc(project(pid)?.name||"Project")+" update":"Project update"}</h1>
 <form class="f" novalidate>${pid?`<input type="hidden" name="project" value="${esc(pid)}">`:choice("project","Which project?",ps.map(p=>[p.id,p.name,projPic(p)]),cur)}${photoBox(6,"Photos")}<div class="field"><label for="note">What happened?</label><textarea id="note" data-mic maxlength="2000"></textarea><small>Work done, material reached, design changes, problems</small></div>
 <div class="savebar"><p class="err" id="saveErr" role="alert"></p><button class="primary">Save update</button></div></form>`;
 const f=$("form",panel),ph=photos(f,6),err=$("#saveErr"),btn=$(".primary",f);
 f.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;const p=val(f,"project"),note=$("#note").value.trim();if(!p)return err.textContent="Choose a project.";btn.disabled=true;await ph.ready();
  if(!note&&!ph.list.length){btn.disabled=false;return err.textContent="Add a photo or write what happened."}
  try{await enqueue({action:"projectUpdate",id:uid(),ref:p,note},{photos:ph.list});location.hash="#project/"+p+"/photos";said("Update saved")}catch{btn.disabled=false;err.textContent="Not saved. This phone's storage may be full or in private mode. Your details are still here."}}}
function drawProjectForm(id){
 if(!boss())return location.replace("#projects");const p=id?project(id):null;if(id&&!p)return location.replace("#projects");const v=p||{name:"",stage:"Design",location:"",client:"",clientPhone:"",mapLink:"",target:"",details:"",team:[]},newId=id||uid();
 const text=(n,l,o="",h="")=>`<div class="field" data-c="${n}"><label for="p_${n}">${l}</label><input id="p_${n}" name="${n}" autocomplete="off" value="${esc(v[n])}" ${o}>${h?`<small>${h}</small>`:""}<p class="err" role="alert"></p></div>`;
 panel.innerHTML=`${back(p?"#project/"+p.id:"#projects",p?"Project":"Projects")}<h1>${p?"Edit project":"New project"}</h1><form class="f" novalidate>${text("name","Project name",'maxlength="160"')}
 ${photoBox(1,`Project photo <span class="opt">${v.cover?"choose one to change it":"the house or the building"}</span>`)}<fieldset class="field"><legend>Stage</legend>${tiles("stage",STAGES.map(s=>[s,s,pic(STAGEPIC[s])]),v.stage)}</fieldset>
 <fieldset class="field"><legend>Who works on it?</legend><div class="tiles">${team().map(m=>`<label class="tile"><input type="checkbox" name="team" value="${m.id}" ${v.team.includes(m.id)?"checked":""}><span>${face1(m.name)}<b>${esc(m.name)}</b>${m.dept?`<small>${m.dept}</small>`:""}</span></label>`).join("")}</div><small>They can see this project. Admins and procurement see every project.</small></fieldset>
 ${text("location","Site address",'maxlength="300"')}${text("mapLink","Google Maps link",'inputmode="url" maxlength="1000"',"In Google Maps, open the place, tap Share, then Copy link")}
 ${text("client","Client name",'maxlength="120"')}${text("clientPhone","Client's phone",'type="tel" inputmode="tel" maxlength="20"',"Only admins see the number")}${text("target","Finish by",'type="date"')}
 <div class="field"><label for="p_details">Project brief and notes <span class="opt">what the client wants, budget, likes</span></label><textarea id="p_details" name="details" maxlength="2000" data-mic>${esc(v.details)}</textarea></div>
 <div class="savebar"><p class="err" id="saveErr" role="alert"></p><button class="primary">${p?"Save changes":"Create project"}</button></div></form>`;
 const f=$("form",panel),ph=photos(f,1),err=$("#saveErr"),btn=$(".primary",f),bad=(n,m)=>{const w=$(`[data-c=${n}]`,f);$(".err",w).textContent=m;return m?$("input",w):null},el=n=>$(`[name=${n}]`,f);
 f.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;err.textContent="";const g=n=>el(n).value.trim();
  const first=[bad("name",g("name")?"":"Enter the project name"),bad("mapLink",!g("mapLink")||gmap(g("mapLink"))||g("mapLink")===v.mapLink?"":"Paste a Google Maps link, or leave it empty"),bad("clientPhone",!g("clientPhone")||mobile(g("clientPhone"))?"":"Enter a 10-digit mobile number, or leave it empty")].find(Boolean);if(first){first.focus();first.scrollIntoView({block:"center"});return}
  btn.disabled=true;try{const r=await call({action:"saveProject",id:newId,name:g("name"),stage:val(f,"stage"),team:$$("[name=team]:checked",f).map(x=>x.value),location:g("location"),mapLink:gmap(g("mapLink")),client:g("client"),clientPhone:mobile(g("clientPhone")),target:g("target"),details:g("details")});if(r?.status!=="success")throw 0;await ph.ready();if(ph.list[0])await savePic("project",newId,ph.list[0]);await load(true);location.hash="#project/"+newId}
  catch{btn.disabled=false;err.textContent="Not saved. This needs internet. Your details are still here, so try again."}};
}

/* ---------- updates from every project ---------- */
let pickProj="",more=30;
function drawUpdates(){const ps=D.projects.filter(p=>p.active&&D.updates.some(u=>u.project===p.id)),l=D.updates.filter(u=>u.kind!=="Edited"&&(!pickProj||u.project===pickProj));
 panel.innerHTML=`<h1>Updates</h1>${ps.length>1?`<div class="filters"><button type="button" data-p="" aria-pressed="${!pickProj}">All</button>${ps.map(p=>`<button type="button" data-p="${p.id}" aria-pressed="${pickProj===p.id}">${esc(p.name)}</button>`).join("")}</div>`:""}${history(l.slice(0,more),{proj:!pickProj})||`<div class="empty">${pic("site")}Nothing yet. Updates and photos from your projects show here.</div>`}${l.length>more?'<button type="button" class="plain more" id="moreUp">Show more</button>':""}`;
 $$("[data-p]",panel).forEach(b=>b.onclick=()=>{pickProj=b.dataset.p;more=30;drawUpdates()});const m=$("#moreUp");if(m)m.onclick=()=>{more+=30;drawUpdates()}}

/* ---------- team: people and logins, for admins ---------- */
const WHY={left_day:"Choose the last working day, up to today.",left_early:"The last day is before the joining date.",ask_admin:"This person can also open other Showy pages. Please ask your admin.",no_used:"Someone else already has this employee ID.",leave_days:"Check the dates. You can ask up to 15 days back and 6 months ahead.",leave_twice:"You already asked for leave on these days.",own_leave:"An admin approves your own leave.",slip_going:"The email is being sent. Try again in a few minutes.",form_closed:"HR already has your details. Ask HR to open the form again.",must_agree:"Tick the box to agree.",check_box:"Some details are still empty or wrong.",gone:"This isn't here any more.",month_open:"The month is not over yet.",no_rules:"Set the salary rules first.",number_used:"Someone else already has this number. Check the number on the machine.",est_locked:"This estimate is already approved, so it can't be changed. Make a copy to change it.",est_changed:"Someone else changed this estimate. Open it again to see the new one.",name_taken:"That name is already in the team. Add an initial, like Ajay K.",bad_name:"Use letters for the name, up to 40 characters.",admin_only:"Only an admin can do this.",owner_only:"Only the owner can do this.",newer_version:"There is a newer version now. Open this again.",phone_taken:"Another person in the team already has that phone number.",bad_email:"Check the email address.",email_taken:"Another person in the team already uses that email."};
async function ask(b,body,err,busy="Saving…"){const t=b.textContent;b.disabled=true;b.textContent=busy;err.textContent="";try{const r=await call(body);if(r?.status!=="success")throw r;return r}catch(r){err.textContent=WHY[r?.status]||"That didn't work. Check your internet and try again.";err.scrollIntoView({block:"center"})}finally{b.disabled=false;b.textContent=t}}
function drawTeam(){
 if(!boss())return location.replace("#work");
 panel.innerHTML=`<div class="headrow plainrow"><h1>Team</h1><button type="button" class="gobtn" id="goAdd">${ICON.plus}Add a person</button></div><div id="out" role="status"></div><div id="people"><p class="empty">Loading…</p></div>
 <form class="card" id="addP" novalidate style="margin-top:20px"><h2>Add a person</h2><div class="field"><label for="pName">Name</label><input id="pName" maxlength="40" autocomplete="off"></div><div class="field"><label for="pJob">Their work</label><input id="pJob" maxlength="60" autocomplete="off" placeholder="Designer, Site supervisor, Accounts"></div><div class="field"><label for="pDept">Department</label><select id="pDept"><option value="">Choose</option>${Object.keys(DEPT).map(d=>`<option>${d}</option>`).join("")}</select></div><div class="field"><label for="pMail">Email</label><input id="pMail" type="email" inputmode="email" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false"></div><p class="err" role="alert"></p><button class="plain gold">Add person</button></form>
 <a class="plain more link" href="#removed">Removed tasks</a><button type="button" class="plain more" id="backup">Download a backup</button><p class="hintline" id="backMsg" role="status"></p>`;
 const box=$("#people"),f=$("#addP"),err=$(".err",f);$("#goAdd").onclick=()=>{f.scrollIntoView({block:"start"});$("#pName").focus({preventScroll:true})};
 const showLogin=r=>{const t=`Hello ${r.name}, here is your Showy Office login.\nOpen: ${HOME}\nEmail: ${r.email}\n${r.password?`Temporary password: ${r.password}\nYou will choose your own password when you sign in. Please keep it private.`:"Password: the one you already use for Showy."}`;
  $("#out").innerHTML=`<div class="card"><h2>Login for ${esc(r.name)}</h2><p>${esc(r.email)}</p>${r.password?`<p class="bigpin">${esc(r.password)}</p><p>Send this temporary password now. It won't be shown again. They choose their own when they sign in.</p>`:"<p>This email already has a Showy login. The same password works here.</p>"}<div class="acts"><a class="w" target="_blank" rel="noopener" href="${esc(waShare(t))}">Send on WhatsApp</a></div></div>`;$("#out").scrollIntoView({block:"nearest"})};
 const people=async()=>{let r;try{r=await call({action:"listTeam"});if(r?.status!=="success")throw 0}catch{if(box.isConnected)box.innerHTML='<p class="empty">Couldn\'t load the team. Check your internet and open this again.</p>';return}
  if(!box.isConnected)return;
  r.people.forEach((p,k)=>p.k=k);box.innerHTML=deptGroups(r.people).map(([d,l])=>`${deptHead(d,l.length)}<ul class="hist crew">${l.map(p=>`<li data-p="${p.k}"><div class="head">${face1(p.name)}<b>${esc(p.name)}</b><small>${p.boss?"Owner":p.admin?"Admin":p.quotes?"Sees prices":""}</small></div><small>${esc(p.job)}${p.email?", "+esc(p.email.replace("@staff.showydreamhome.com","")):""}</small><small>${p.waiting?"Hasn't chosen a password yet":p.login?"":"No login yet"}</small>${(()=>{const o=D.tasks.filter(t=>t.to===p.id&&!isDone(t)),lt=o.filter(isLate).length;return `<small>${o.length?count(o.length,"open task"):"No open tasks"}${lt?`, <span class="late">${lt} late</span>`:""}</small>`})()}${waBtn(p)}${p.boss||(p.admin&&!D.owner)?"":'<button type="button" class="linkish" data-change>Change</button>'}</li>`).join("")}</ul>`).join("");
  $$("[data-change]",box).forEach(b=>{const li=b.closest("li"),p=r.people[li.dataset.p];b.onclick=()=>{
   li.innerHTML=`<b>${esc(p.name)}</b><form novalidate><div class="field" style="margin-top:12px"><label for="cJob">Their work</label><input id="cJob" maxlength="60" value="${esc(p.job)}"></div><fieldset class="field"><legend>Department</legend>${tiles("dept",Object.keys(DEPT).map(d=>[d,d,pic(DEPT[d])]),p.dept||(p.designer?"Design":""))}<small id="cSay" role="status"></small></fieldset><fieldset class="field"><legend>What else can they do?</legend><div class="chips"><label class="chip"><input type="checkbox" name="des" ${p.designer?"checked":""}><span>Add drawings and materials</span></label><label class="chip"><input type="checkbox" name="quotes" ${p.quotes?"checked":""}><span>See prices and add quotations</span></label>${D.owner?`<label class="chip"><input type="checkbox" name="adm" ${p.admin?"checked":""}><span>Admin</span></label>`:""}</div><small>An admin sees everything, gives tasks and approves. Use it for the MD.</small></fieldset>${photoBox(1,'Photo <span class="opt">of their face</span>')}<div class="field"><label for="cPhone">WhatsApp number</label><input id="cPhone" type="tel" inputmode="tel" maxlength="20" autocomplete="off" value="${esc(mobile(p.phone))}"></div><div class="field"><label for="cMail">Email</label><input id="cMail" type="email" inputmode="email" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(p.email)}"></div><p class="err" role="alert"></p><button class="plain gold more">Save</button>${p.login?'<button type="button" class="plain more" data-new>Make a new password</button>':p.email?'<button type="button" class="plain more" data-give>Give login</button>':""}<button type="button" class="plain more danger" data-rm>Remove from team</button><button type="button" class="plain more" data-keep>Cancel</button></form>`;
   const g=$("form",li),er=$$(".err",g).pop(),ph=photos(g,1),setMail=(btn,m)=>ask(btn,{action:"setLogin",how:"email",person:p.id,email:m},er);$("[data-keep]",li).onclick=people;const say=()=>{$("#cSay").textContent=DEPTSAY[val(g,"dept")]||"Choose a department"};say();$$("[name=dept]",g).forEach(i=>i.addEventListener("change",()=>{say();g.des.checked=i.value==="Design";g.quotes.checked=i.value==="Procurement"}));
   g.onsubmit=async e=>{e.preventDefault();const btn=$(".gold",g),job=$("#cJob").value.trim(),m=$("#cMail").value.trim(),dept=$("[name=dept]:checked",g)?.value||"",adm=g.adm?g.adm.checked:p.admin,des=g.des.checked,qu=g.quotes.checked,num=mobile($("#cPhone").value),old=mobile(p.phone);
    if(!num&&($("#cPhone").value.trim()||old))return er.textContent="Enter a 10-digit mobile number.";
    if(job!==p.job||adm!==p.admin||des!==p.designer||dept!==p.dept||qu!==p.quotes||num!==old)if(!await ask(btn,{action:"setPerson",person:p.id,admin:adm,designer:des,job,dept,quotes:qu,...(num!==old?{phone:num}:{})},er))return;
    if(m&&m.toLowerCase()!==p.email.toLowerCase()){const q=await setMail(btn,m);if(!q)return;showLogin(q)}await ph.ready();if(ph.list[0]){btn.disabled=true;btn.textContent="Saving photo…";try{await savePic("person",p.id,ph.list[0])}catch{btn.disabled=false;btn.textContent="Save";return er.textContent="The photo is not saved. Check your internet and try again."}}await load(true);people()};
   const gv=$("[data-give]",li);if(gv)gv.onclick=async()=>{const q=await setMail(gv,p.email);if(q){showLogin(q);people()}};
   const sure=(text,yes,go)=>{li.innerHTML=`<b>${text[0]}</b><p>${text[1]}</p><p class="err" role="alert"></p><div class="two"><button type="button" class="plain" data-keep>Cancel</button><button type="button" class="plain ${text[2]}" data-yes>${yes}</button></div>`;$("[data-keep]",li).onclick=people;$("[data-keep]",li).focus();$("[data-yes]",li).onclick=e=>go(e.target,$(".err",li))};
   const nw=$("[data-new]",li);if(nw)nw.onclick=()=>sure([`New password for ${esc(p.name)}?`,"Their old password stops working everywhere in Showy. You'll get a temporary one to send.","gold"],"Make new password",async(b,er)=>{const q=await ask(b,{action:"setLogin",how:"password",person:p.id},er,"Making…");if(q){showLogin(q);people()}});
   const n=D.tasks.filter(t=>t.to===p.id&&!isDone(t)).length;
   $("[data-rm]",li).onclick=()=>sure([`Remove ${esc(p.name)}?`,`They can't open Showy Office any more. The older Showy Office is separate. Everything they did stays.${n?` They still have ${count(n,"open task")}. Give those to someone else from Tasks, Everyone.`:""}`,"danger"],"Remove",async(b,er)=>{if(await ask(b,{action:"removePerson",person:p.id},er,"Removing…")){people();load(true)}});
  }})};
 f.onsubmit=async e=>{e.preventDefault();const n=$("#pName").value.trim(),m=$("#pMail").value.trim();if(!n){err.textContent="Enter a name.";return $("#pName").focus()}if(!$("#pDept").value){err.textContent="Choose their department.";return $("#pDept").focus()}if(!m){err.textContent="Enter their email.";return $("#pMail").focus()}const r=await ask($(".gold",f),{action:"setLogin",how:"add",name:n,email:m,job:$("#pJob").value.trim(),dept:$("#pDept").value},err,"Adding…");if(r){f.reset();showLogin(r);people();load(true)}};
 $("#backup").onclick=async e=>{const b=e.target,m=$("#backMsg");b.disabled=true;m.textContent="Preparing…";try{const r=await call({action:"backup"});if(r?.status!=="success")throw 0;const u=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:"application/json"})),l=document.createElement("a");l.href=u;l.download=`showy-office-backup-${inDays(0)}.json`;l.click();setTimeout(()=>URL.revokeObjectURL(u),9e3);m.textContent="Downloaded. Keep the file somewhere safe."}catch{m.textContent="Not downloaded. Check your internet and try again."}b.disabled=false};
 people();
}
async function drawRemoved(){
 if(!boss())return location.replace("#work");
 panel.innerHTML=`${back("#team","Team")}<h1>Removed tasks</h1><p class="err" role="alert"></p><div id="rm"><p class="empty">Loading…</p></div>`;const box=$("#rm"),err=$(".err",panel);
 try{const r=await call({action:"listRemoved"});if(r?.status!=="success")throw 0;if(!box.isConnected)return;
  box.innerHTML=r.tasks.length?`<ul class="hist">${r.tasks.map(t=>`<li class="undo"><div><b>${esc(t.title)}</b><small>Removed by ${esc(t.by)}, ${esc(when(t.at))}</small></div><button type="button" class="plain" data-r="${t.id}">Bring back</button></li>`).join("")}</ul>`:'<p class="empty">No removed tasks.</p>';
  $$("[data-r]",box).forEach(b=>b.onclick=async()=>{if(await ask(b,{action:"restoreTask",ref:b.dataset.r},err)){load(true);drawRemoved()}});
 }catch{if(box.isConnected)box.innerHTML='<p class="empty">Couldn\'t load this. Check your internet and open it again.</p>'}
}

/* ---------- your account, and items that couldn't be sent ---------- */
function drawMe(){
 panel.innerHTML=`${back(last,lastName())}<div class="mehead">${face1(D.name)}<div><h1>${esc(D.name)}</h1><p class="lead">${[D.dept,store.get("mail")].filter(Boolean).map(esc).join(", ")}</p><label class="plain mypic">${ICON.cam}<span>Change my photo</span><input type="file" id="myPic" accept="image/*"></label><p class="err" id="picErr" role="alert"></p></div></div>${D.people.find(p=>p.id===D.me)?.owner?"":'<a class="primary hrbig" href="#papers">My papers and leave</a><div id="myAtt"></div>'}<form class="card" novalidate><h2>Change my password</h2><input class="away" type="text" name="email" autocomplete="username" value="${esc(store.get("mail")||"")}" readonly tabindex="-1" aria-hidden="true">${pwField("cPass","New password","new-password","At least 8 characters. It changes your Showy password everywhere.")}<p class="err" role="alert"></p><button class="plain gold">Save password</button></form>${boss()?'<a class="plain more link" href="../">Open the sales CRM</a>':""}<button type="button" class="plain more" id="out1">Sign out on this phone</button><p class="err" id="outErr" role="alert"></p>`;
 if($("#myAtt"))myAttendance($("#myAtt"));
 $("#myPic").onchange=async e=>{const x=e.target.files[0],s=$(".mypic span"),er=$("#picErr");if(!x)return;er.textContent="";s.textContent="Saving…";try{await savePic("person",mineId(),await smaller(x,480));await load(true);if(page()[0]==="me")drawMe();said("Photo changed")}catch(z){s.textContent="Change my photo";er.textContent=z.photo?"This photo can't be opened. Please choose another one.":"Not saved. Check your internet and try again."}};
 const f=$("form",panel),p=$("#cPass"),err=$(".err",f),b=$(".gold",f);showBtn($("[data-show]",f),p);
 f.onsubmit=async e=>{e.preventDefault();if(p.value.length<8){err.textContent="Use at least 8 characters.";return p.focus()}b.disabled=true;err.textContent="";const r=await askApi({action:"changePassword",token:store.get("token"),password:p.value});b.disabled=false;if(r.status==="success"){p.value="";said("Password changed")}else err.textContent=sayApi(r.status)};
 $("#out1").onclick=()=>{if(queue.some(q=>q.by===mineId()&&!q.bad))return $("#outErr").textContent="Some items are still waiting to send. Let them send first.";store.set("token",null);forget3d();HUB=EST=E=null;looks.clear();store.set("est",null);store.set("short",null);Promise.all([keep.del("kv","list"),keep.del("kv","hub")]).catch(()=>{}).then(()=>{location.hash="#work";location.reload()})};addInstall(panel)}
function drawWaiting(){const l=queue.filter(q=>q.bad);
 panel.innerHTML=`${back(last,lastName())}<h1>Not saved</h1>${l.length?`<ul class="hist">${l.map(q=>`<li><b>${esc(q.body.title||q.body.note||(q.body.kind?DID[q.body.kind]:"Change"))}</b><small>${esc(q.bad)} ${esc(when(q.body.at))}</small>${shots([...(q.photos||[]).map(preview)])}<div class="two"><button type="button" class="plain" data-again="${q.id}">Try again</button><button type="button" class="plain danger" data-drop="${q.id}">Discard</button></div></li>`).join("")}</ul>`:'<p class="empty">Everything is saved.</p>'}`;
 $$("[data-again]",panel).forEach(b=>b.onclick=async()=>{const q=queue.find(q=>q.id===b.dataset.again);delete q.bad;if(q.body.action==="saveRoom")q.body.seen.push(base.rooms.find(r=>r.id===q.body.room)?.save||"");await sync();drawWaiting()});
 $$("[data-drop]",panel).forEach(b=>b.onclick=async()=>{if(b.textContent==="Discard"){b.textContent="Tap again to discard";return}await keep.del("queue",b.dataset.drop);queue=queue.filter(q=>q.id!==b.dataset.drop);merge();drawWait();drawWaiting()})}

/* ---------- pages ---------- */
const scrolls={};let joinSeen=false;
function route(same){
 const [a="work",b,c]=page(),p=a||"work",isForm=/^(meeting|add-room|add|add-update|add-drawing|add-work|add-quote|add-material|ask|vendor|edit|new-project|edit-project|add-item|edit-item|add-book|edit-book|add-name|edit-name|ask-bring|add-sop|edit-sop|join|leave)$/.test(p);if(!same)stopForm();if(E?.dirty&&!E.stuck&&p!=="estimate")saveEst();if(M?.dirty)flushRoom();document.body.dataset.page=p;
 document.body.dataset.view=isForm?"form":"list";$$("[data-tab]").forEach(t=>{const on=t.dataset.tab===({project:"projects",drawing:"projects",task:last.slice(1).split("/")[0].replace("project","projects").replace("projectss","projects").replace("report","work"),removed:"team",tasks:"work",report:"work",reminders:"work",attendance:"work",requests:"work",vendors:"projects",vendor:"projects","pick-vendors":"projects",choices:"projects",item:"hub",books:"hub",labels:"hub",scan:"hub",what:"hub",name:"hub",sizes:"hub",estimates:"projects",estimate:"projects","estimate-print":"projects",rates:"projects",bring:"hub","ask-bring":"hub",learn:"work",sop:"work",quiz:"work",staff:"work",join:"work",papers:"work",leave:"work"}[p]||p);on?t.setAttribute("aria-current","page"):t.removeAttribute("aria-current")});
 if(p==="sos"){drawSos();if(!same)panel.scrollTop=0;return}
 if(!D){panel.innerHTML=failed?'<div class="empty">Couldn\'t load your work. Check your internet.<br><button type="button" class="plain" id="again" style="margin-top:16px">Try again</button></div>':'<div class="empty">Loading…</div>';const g=$("#again");if(g)g.onclick=()=>load();return}
 if(p==="work"&&D.join?.status==="form"&&!joinSeen){joinSeen=true;return location.replace("#join")}
 if(!/^(staff|join|papers)$/.test(p))ONE=HR=null;
 if(/^(work|tasks|projects|project|updates|report|requests|hub)$/.test(p))last=location.hash||"#work";
 ({tasks:()=>drawTasks(b),projects:drawProjects,project:()=>drawProject(b,c),drawing:()=>drawDrawing(b),"add-drawing":()=>drawDrawingForm(b,c),"add-work":()=>drawWorkForm(b,c),updates:drawUpdates,task:()=>drawTask(b,c),add:()=>drawTaskForm(b,c),edit:()=>drawTaskForm("","",b),"add-update":()=>drawUpdateForm(b),"new-project":()=>drawProjectForm(),"edit-project":()=>drawProjectForm(b),team:drawTeam,removed:drawRemoved,me:drawMe,waiting:drawWaiting,report:()=>drawReport(b),reminders:()=>drawReminders(b),attendance:()=>drawAttendance(b,c),requests:drawRequests,meeting:()=>drawMeeting(b,c),choices:()=>drawChoices(b),"add-room":()=>drawRoomForm(b),ask:()=>drawAsk(b),vendors:drawVendors,vendor:()=>drawVendorForm(b,c),"pick-vendors":()=>drawPickVendors(b),"add-quote":()=>drawQuoteForm(b),"add-material":()=>drawMaterialForm(b),hub:drawHub,item:()=>drawItem(b),"add-item":()=>drawItemForm(),"edit-item":()=>drawItemForm(b),books:drawBooks,"add-book":()=>drawBookForm(),"edit-book":()=>drawBookForm(b),bring:drawBring,"ask-bring":()=>drawAskBring(b),learn:drawLearn,sop:()=>drawSop(b),"add-sop":()=>drawSopForm(),"edit-sop":()=>drawSopForm(b),quiz:drawQuiz,labels:drawLabels,scan:drawScan,what:drawWhat,name:()=>drawName(b),"add-name":()=>drawNameForm(),"edit-name":()=>drawNameForm(b),sizes:drawSizes,estimates:drawEstimates,estimate:()=>drawEstimate(b),"estimate-print":()=>drawEstPrint(b),rates:()=>drawRates(),staff:()=>drawStaff(b,c,page()[3]),join:()=>drawJoin(b,c),papers:()=>drawPapers(b,c),leave:drawLeaveForm}[p]||drawWork)();
 drawSide();mics();if(!same)window.speechSynthesis?.cancel();if(!same&&hearing)hearing.abort();
 if(!same&&!(p==="task"&&c))panel.scrollTop=scrolls[location.hash||"#work"]||0;
}
addEventListener("hashchange",e=>{const from=new URL(e.oldURL).hash||"#work",to=location.hash||"#work";if(/^#(work|tasks|projects|updates|hub|project\/)/.test(from))scrolls[from]=panel.scrollTop;if(!/^#(task|edit|drawing|item)/.test(from))delete scrolls[to];route()});
// Tapping the page you are already on opens it fresh.
$$(".tabs a").forEach(t=>t.addEventListener("click",()=>{if(t.hash===location.hash){delete scrolls[t.hash];route()}}));
$("#testTag").hidden=REAL;view=store.get("view")||"all";
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
(async()=>{
 try{queue=await keep.all("queue");const k=await keep.get("kv","list");if(k&&store.get("token")&&k.base.me===mineId()&&k.base.requests&&k.base.days){base=k.base;base.samples??=[];stamp=k.stamp;merge()}}catch{}
 route();drawWait();
 if(!store.get("token"))await signIn();
 await sync();await load(!!D);watchSamples();loadHub().catch(()=>{});bringPics();if(D?.prices)loadEst();
})();
