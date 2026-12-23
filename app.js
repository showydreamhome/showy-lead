"use strict";
/* Showy CRM v2. Data and photos are in Showy's own Supabase project; see supabase/ and SETUP.md. */
const LIVE=location.hostname==="showydreamhome.github.io",WHICH=location.hostname==="localhost"?new URLSearchParams(location.search).get("api"):"",HERE=WHICH==="local"||WHICH==="live";   // on this Mac only: ?api=local is a test copy, ?api=live is the real data
const API=WHICH==="local"?"http://localhost:8798/":"https://vmxhftguyudgytctlhre.supabase.co/functions/v1/crm";
// Real data is used only on the real website. Anywhere else is practice mode.
const DEMO=!HERE&&(!LIVE||new URLSearchParams(location.search).has("demo"));
let TEAM=["Hari","Ajay","Thejas","Chandan","Kiran","Krishna Murty","Naidu","Eshwar","Shivananda","Sangamesh","Nityanand","Devendrapaa"];
const KIND={lead:"Lead",project:"Project",branding:"Branding",vendor:"Vendor",meeting:"Meeting"};
const PREFIX={lead:"SHOWY",project:"PRJ",branding:"BRD",vendor:"VEN",meeting:"MTG"};
const FORMS={
 lead:{title:"New lead",tip:"A photo and the location are enough. Tap Save now and add the rest later.",place:"propertyName",main:[
  {id:"siteStage",label:"Stage of the site",type:"one",opts:["Foundation","Structure","Plastering","Finishing","Ready to move in"]},
  {id:"metWho",label:"Who did you meet?",type:"one",opts:["Owner","Builder","Engineer","Contractor","Watchman","Nobody"]},
  {id:"interest",label:"How interested?",type:"one",opts:["Hot","Warm","Cold"]},
  {id:"marketing2",label:"Who is with you?",type:"team",hint:"Both of you get the credit. Remembered for today."},
  {id:"clientName",label:"Client name"},
  {id:"whatsapp",label:"Client's WhatsApp number",type:"tel",check:"Enter a 10-digit mobile number, or leave it empty",hint:"Leave empty if you didn't get it"},
  {id:"service",label:"What do they need?",type:"multi",opts:["Interiors","Construction","Home Automation","Painting","False Ceiling","Electrical","Plumbing","UPVC","Solar","CCTV"]},
  {id:"voice",type:"voice",label:"Voice note",hint:"Quicker than typing"},
  {id:"remarks",label:"Remarks",type:"area",hint:"Budget, timing, when to call back"}],
 more:[{id:"propertyName",label:"Property name"},
  {id:"propertyType",label:"Property type",type:"one",opts:["Apartment","Villa","Individual House","Commercial","Office"]},
  {id:"staffDetails1",label:"Watchman or staff contact"},{id:"staffDetails2",label:"Another staff contact"},
  {id:"phone",label:"Client's other phone number",type:"tel"},{id:"email",label:"Email",type:"email"},
  {id:"grade",label:"Property grade",type:"one",opts:["A","B","C"]},{id:"costSqft",label:"Cost per sq ft",mode:"numeric"},
  {id:"constructionWorker",label:"Worker contacts",hint:"Better: save each one as a vendor"}]},
 vendor:{title:"New vendor or engineer",tip:"In a hurry? A photo of the visiting card is enough.",photo:"Photo of the visiting card or their work",place:"vendorName",main:[
  {id:"vendorName",label:"Name"},{id:"phone",label:"Phone number",type:"tel",check:"Enter a 10-digit mobile number, or leave it empty"},
  {id:"vendorType",label:"What work do they do?",type:"multi",opts:["Builder","Engineer","Mason","Carpenter","Electrician","Plumber","Painter","Tiles","False ceiling","Fabricator","Glass and UPVC","Material supplier","Contractor","Watchman","Other"]},
  {id:"siteName",label:"Where did you meet?"},{id:"remarks",label:"Remarks",type:"area",hint:"Rates, team size, quality of work"}],more:[]},
 meeting:{title:"Plan a meeting",tip:"It shows on Today for the person going, on the day of the meeting.",plan:true,place:"personName",main:[
  {id:"personName",label:"Who are you meeting?",need:"Enter the person's name"},
  {id:"phone",label:"Phone number",type:"tel",check:"Enter a 10-digit number, or leave it empty"},
  {id:"company",label:"Company"},{id:"reason",label:"Reason for the meeting",need:"Enter the reason"},
  {id:"meetDate",label:"Day",type:"date",need:"Choose a day from today onwards",test:v=>v>=inDays(0)},{id:"meetTime",label:"Time",type:"time"},
  {id:"address",label:"Location",hint:"Area, building or office"},
  {id:"mapLink",label:"Google Maps link",mode:"url",check:"Paste a Google Maps link, or leave it empty",test:v=>!v||!!gmap(v),hint:"In Google Maps, open the place, tap Share, then Copy link"},
  {id:"meetBy",label:"Who will go?",type:"team"},{id:"meetWith",label:"Who else is going?",type:"team"},
  {id:"remarks",label:"Notes",type:"area",hint:"What to carry, what to ask"}],more:[]},
 project:{title:"New project",place:"projectName",main:[
  {id:"projectName",label:"Project name",need:"Enter the project name"},{id:"builderName",label:"Builder name"},
  {id:"projectType",label:"Project type",type:"one",opts:["Apartment","Villa","Plots","Commercial","Office"]},
  {id:"projectStage",label:"Stage of work",type:"one",opts:["Planning","Excavation","Foundation","Structure","Finishing","Completed"]},
  {id:"units",label:"Number of units",mode:"numeric"},{id:"remarks",label:"Remarks",type:"area"}],more:[]},
 branding:{title:"New branding spot",place:"locationName",main:[
  {id:"locationName",label:"Name of the spot",need:"Enter a name for the spot"},
  {id:"brandingType",label:"Type of branding",type:"one",opts:["Hoarding","Billboard","Pole Kiosk","Bus Shelter","Wall Painting","Metro Branding","Apartment Gate Branding","Construction Fence Branding","LED Screen"]},
  {id:"visibility",label:"How well can people see it?",type:"one",opts:["High","Medium","Low"]},
  {id:"remarks",label:"Remarks",type:"area",hint:"Size, which road it faces, traffic"}],more:[]}
};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const store={get(k){try{return localStorage.getItem("showy."+k)}catch{return null}},set(k,v){try{v==null?localStorage.removeItem("showy."+k):localStorage.setItem("showy."+k,v)}catch{}}};
const mobile=v=>{const d=String(v??"").replace(/\D/g,"").replace(/^(91|0)(?=\d{10}$)/,"");return /^[6-9]\d{9}$/.test(d)?d:""};
let files={};      // private photos and voice notes: short-lived links, renewed with every refresh
const safeUrl=u=>{u=String(u||"");if(u.startsWith("crm:"))u=files[u]||"";return /^https:\/\//.test(u)||(HERE&&u.startsWith("http://localhost:8798/"))?u:""};
const smallUrl=u=>String(u||"").startsWith("crm:")?safeUrl(u.replace(/\.jpg$/,"-s.jpg")):safeUrl(u).replace("/image/upload/","/image/upload/w_168,h_168,c_fill,q_auto/");
const who=i=>i.f?.meetBy||i.marketing1||i.capturedBy||"";
const pal=i=>i.type==="lead"?i.f?.marketing2||"":i.type==="meeting"&&i.f?.meetWith!==who(i)?i.f?.meetWith||"":"";
// A Google Maps link, also when it was pasted with other words around it.
const gmap=v=>String(v||"").match(/https:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|(?:www\.|maps\.)?google\.(?:com|co\.in)\/maps|maps\.google\.(?:com|co\.in))[^\s"'<>]*/)?.[0]||"";
const mapPoint=u=>{let t=u;try{t=decodeURIComponent(u)}catch{}const m=t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||t.match(/[?&](?:q|query|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/)||t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);return m?[+m[1],+m[2]]:null};
const placeUrl=i=>i.type!=="meeting"?hasLoc(i)?dirs(i):"":gmap(i.f?.mapLink)||(i.f?.address?"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(i.f.address):"");
const num=i=>i.type==="vendor"||i.type==="meeting"?tel(i):mobile(i.whatsapp);
const planned=i=>i.type==="meeting"&&!i.f?.meetStatus,clock=t=>/^\d\d:\d\d$/.test(t||"")?`${(+t.slice(0,2)+11)%12+1}:${t.slice(3)} ${+t.slice(0,2)<12?"am":"pm"}`:"";
const dayOf=i=>{const d=i.f?.meetDate||"";return d===inDays(0)?"Today":d===inDays(1)?"Tomorrow":nice(d)};
const whenText=i=>[dayOf(i),clock(i.f?.meetTime)].filter(Boolean).join(", "),byTime=(a,b)=>(a.f.meetDate+(a.f.meetTime||"99"))<(b.f.meetDate+(b.f.meetTime||"99"))?-1:1;
const both=i=>[who(i),pal(i)].filter(Boolean).join(" + "),isMine=i=>[who(i),pal(i)].includes(store.get("me"));
const byBoth=h=>h.by+(h.with?" + "+h.with:"");
// The partner chosen today is filled in again for the next lead or visit.
const partner=()=>{const [d,n]=(store.get("with")||"").split("|");return d===inDays(0)&&n!==store.get("me")&&TEAM.includes(n)?n:""},setPartner=n=>store.set("with",inDays(0)+"|"+n);
const hasLoc=i=>Number(i.lat)&&Number(i.lng);
const panel=$("#panel"),ICON={plus:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
 wa:'<svg viewBox="0 0 24 24"><path d="M4 20l1.300-4A8 8 0 1 1 8 18.700z"/><path d="M9 9c0 3 3 6 6 6l1-2-2-1-1 1c-1 0-2-1-2-2l1-1-1-2z"/></svg>',
 back:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',cam:'<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/></svg>',
 call:'<svg viewBox="0 0 24 24"><path d="M6 3h3l2 5-2.500 2a12 12 0 0 0 5.500 5.500L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/></svg>',
 pen:'<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>',
 go:'<svg viewBox="0 0 24 24"><path d="M12 3l8 18-8-4-8 4z"/></svg>',
 ok:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>'};
const STATUS=["New","Contacted","Site visit","Designing","Quotation","Won","Making","Installing","Completed","Lost","Not required"],NR="Not required";
const WON=["Won","Making","Installing","Completed"],CLOSED=["Completed","Lost",NR];
const toServer=b=>b.status===NR?{...b,status:"Lost",about:NR}:b,fromStep=h=>h.status==="Lost"&&h.about===NR?{...h,status:NR,about:""}:h;
const WHYNOT=["Given to others","Work already finished","Not interested","Other reason"],TOLD=["Owner","Builder","Watchman","Neighbour","Someone else"];
const dropped=i=>i.type==="lead"&&stat(i)===NR,whyNot=i=>(i.history.find((h,k,l)=>h.status===NR&&l[k+1]?.status!==NR)?.note||"").split(". ")[0].replace(/\.$/,"");
const statusOpts=(i,on)=>STATUS.map(s=>`<option ${s===on?"selected":""}>${s}</option>`).join("");
const nrBox=(p,i)=>{const c=(n,a)=>`<div class="chips">${a.map(x=>`<label class="chip"><input type="radio" name="${p+n}" value="${x}"><span>${x}</span></label>`).join("")}</div>`;return `<div id="${p}Nr" class="nr" hidden><p>The whole team will see that nobody should go there.</p><fieldset class="field"><legend>Why is it not required?</legend>${c("Why",WHYNOT)}</fieldset><fieldset class="field"><legend>Who told you? <small>if you know</small></legend>${c("Told",TOLD)}</fieldset></div>`};
const nrNote=(p,note)=>{const g=n=>$(`[name=${p+n}]:checked`)?.value||"";return [g("Why"),g("Told")&&"Told by "+g("Told").toLowerCase(),note].filter(Boolean).join(". ")};
const KINDS=[["Call","Called"],["No answer","No answer"],["Visit","Visited"],["Update","Our update"]],ABOUT=["Design","Quotation","Materials","Site work","Payment","Other"];
const ord=n=>n+(n%100>10&&n%100<14?"th":["th","st","nd","rd"][n%10]||"th");
const isAdmin=()=>store.get("role")==="admin";
const OWNER={lead:"marketing1",project:"capturedBy",branding:"capturedBy",meeting:"capturedBy"};
const nameOf=i=>i.title&&i.title!=="Lead"?i.title:i.clientName||(i.type==="lead"?(i.f?.address?"Site at "+String(i.f.address).split(",").slice(0,2).join(","):i.addedOn?"Site saved "+nice(i.addedOn):"Site with no name"):i.type==="vendor"?"Vendor, name missing":"No name");
const missing=i=>i.type==="lead"&&isOpen(i)?[!i.clientName&&"name",!tel(i)&&"number"].filter(Boolean):i.type==="vendor"?[!i.f?.vendorName&&"name",!tel(i)&&"number"].filter(Boolean):[];
// New IDs never repeat, so they link safely. Old leads need ID plus saved time.
const linkOf=i=>/^[A-Z]+-\d{13,}$/.test(i.leadID||"")?i.leadID:i.ref;
const byKey=k=>items.find(x=>x.key===k)||items.find(x=>x.leadID&&"q"+x.leadID===k);
const vendorsAt=i=>items.filter(x=>x.type==="vendor"&&x.f?.siteRef&&x.f.siteRef===linkOf(i));
const PLACES={today:"Today",list:"List",near:"Near me",map:"Map"};let from="list";
const TOUCH=matchMedia("(pointer:coarse)").matches;
const metres=(a,b,c,d)=>{const r=Math.PI/180,s=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742000*Math.asin(Math.sqrt(s))};
const far=m=>m<1000?`${Math.max(10,Math.round(m/10)*10)} m`:`${(m/1000).toFixed(m<10000?1:0)} km`;
const dirs=i=>`https://www.google.com/maps/dir/?api=1&destination=${Number(i.lat)},${Number(i.lng)}`;
const tries=i=>(i.history||[]).filter(h=>h.kind==="Call"||h.kind==="No answer").length;
const visits=i=>(i.history||[]).filter(h=>h.kind==="Visit").reverse();
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const inDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const nice=s=>{const d=new Date(s.length===10?s+"T12:00":s);return isNaN(d)?"":d.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})};
const last=i=>i.history?.[0];
const stat=i=>last(i)?.status||"New";
const isOpen=i=>i.type==="lead"&&!CLOSED.includes(stat(i));
const next=i=>isOpen(i)?last(i)?.next||"":"";
const never=i=>i.type==="lead"&&!i.history?.length;
const late=i=>!!next(i)&&next(i)<inDays(0);
const tel=i=>mobile(i.phone)||mobile(i.whatsapp);
const dueText=i=>{const n=next(i);return !n?"":n===inDays(0)?"Call today":n===inDays(1)?"Call tomorrow":late(i)?`Late since ${new Date(n+"T12:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`:`Call ${nice(n)}`};
let deleted=[],demoTeam=["Ajay","Thejas","Kiran","Naidu"].map((name,i)=>({name,email:i<3?name.toLowerCase()+"@example.com":"",waiting:i===2}));
let sumMonth=inDays(0).slice(0,7);
let stage="",who4=store.get("today")||"mine";
let items=[],filter="all",mine=false,query="",state="loading",form=null;

/* ---------- talking to the Google script ---------- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LOCK={wrong_login:"That email or password isn't right. Check both, or ask your admin.",no_access:"This email isn't on the CRM team. Please ask your admin.",login_required:"Please sign in again.",too_many_tries:"Too many wrong tries. Please wait 10 minutes.",busy:"The system is busy. Please try again."};
const demoItems=[
 {type:"lead",title:"Green Meadows Villa 14",clientName:"Sample Client A",whatsapp:"9000000001",marketing1:"Ajay",service:"Interiors, False Ceiling",remarks:"Wants a 3D design. Call after 6 pm.",lat:13.2466,lng:77.712},
 {type:"lead",title:"Lakeview Apartments B-302",clientName:"Sample Client B",whatsapp:"9000000002",marketing1:"Hari",service:"Interiors",marketing2:"Ajay",remarks:"Handover next month",lat:13.2301,lng:77.701},
 {type:"lead",title:"Corner house, 4th Cross",clientName:"Sample Client C",whatsapp:"",marketing1:"Kiran",service:"Painting, Electrical",remarks:"",lat:"",lng:""},
 {type:"lead",title:"Lead",clientName:"",whatsapp:"",marketing1:"Ajay",service:"",remarks:"Watchman says the owner comes on Sundays",siteStage:"Plastering",metWho:"Watchman",interest:"Warm",address:"5th Cross, Vijayapura Road, Devanahalli",lat:13.2441,lng:77.7131},
 {type:"vendor",title:"Sample Carpenter",vendorName:"Sample Carpenter",phone:"9000000021",vendorType:"Carpenter",siteName:"5th Cross site",siteRef:"demo|3",capturedBy:"Ajay",remarks:"Team of 4",lat:13.2441,lng:77.7131},
 {type:"project",title:"Sample Heights",builderName:"Sample Builders",projectType:"Apartment",capturedBy:"Thejas",remarks:"Structure stage, 120 units",lat:13.255,lng:77.69},
 {type:"branding",title:"Highway junction hoarding",brandingType:"Hoarding",visibility:"High",capturedBy:"Hari",remarks:"40 x 20 ft, faces main road",lat:13.22,lng:77.72}];
{demoItems.push({type:"meeting",title:"Mr Sample Builder",personName:"Mr Sample Builder",phone:"9000000007",company:"Sample Constructions",reason:"Interiors for 12 villas",meetDate:inDays(0),meetTime:"15:30",address:"Airport Road, Devanahalli",mapLink:"",meetBy:"Hari",meetWith:"Ajay",capturedBy:"Hari",remarks:"Carry the villa photos",lat:"",lng:""});const h=(status,n,note,ago,kind="Call",about="",mate="")=>({kind,about,with:mate,status,next:n,note,by:"Hari",at:new Date(Date.now()-ago*864e5).toISOString()});
 demoItems.forEach((x,i)=>{if(x.type!=="lead")return;x.ref="demo|"+i;x.addedOn=new Date(Date.now()-(9-i*3)*864e5).toISOString();x.history=[]});
 demoItems[0].history=[h("Quotation",inDays(-2),"Sent quotation, wants a lower price",4,"Update","Quotation"),h("Designing",inDays(-3),"Showed the 3D design, asked for a lighter colour",5,"Visit"),h("Designing","","First 3D design is ready",6,"Update","Design"),h("Site visit","","Took measurements for 2 wardrobes",7,"Visit","","Ajay"),h("Contacted",inDays(-7),"Spoke for 5 minutes",8),h("New",inDays(-8),"",9,"No answer")];
 demoItems[1].history=[h("Site visit",inDays(0),"Confirm the site visit time",2)];
 demoItems.push({type:"lead",title:"Palm Grove Plot 7",clientName:"Sample Client D",whatsapp:"9000000004",marketing1:"Hari",service:"Construction",remarks:"",lat:13.262,lng:77.725,ref:"demo|9",addedOn:new Date().toISOString(),history:[]},
 {type:"lead",title:"Rose Garden 11",clientName:"Sample Client E",whatsapp:"9000000005",marketing1:"Hari",service:"Interiors",remarks:"",lat:13.238,lng:77.73,ref:"demo|10",addedOn:new Date(Date.now()-20*864e5).toISOString(),history:[h("Won","","Advance received",1,"Update","Payment")]});}
const demoFix=x=>{if(!x.f){const {history,f,...own}=x;x.f={...own,[FORMS[x.type].place]:x.title==="Lead"?"":x.title}}
 Object.assign(x,x.f,{title:x.f[FORMS[x.type].place]||(x.type==="lead"?"Lead":"")});x.ref??="demo|"+x.type+x.title;return x};
let demoOff=false;
async function call(body){
 if(DEMO){await sleep(350);if(demoOff||!navigator.onLine)throw new Error("offline");if(body.action==="list")return structuredClone({name:store.get("me"),role:store.get("role"),team:["Hari",...demoTeam.map(p=>p.name)],items:demoItems.map(demoFix)});
  const person=demoTeam.findIndex(p=>p.name===body.name);
  if(body.action==="listTeam")return {status:"success",admin:"Hari",email:"hi@example.com",people:structuredClone(demoTeam)};
  if(body.action==="setLogin"){const n=body.name.trim(),mail=(body.email||demoTeam[person]?.email||"").trim().toLowerCase();if(body.how==="add"){if(["hari",...demoTeam.map(p=>p.name.toLowerCase())].includes(n.toLowerCase()))return {status:"name_taken"};if(!/^\p{L}/u.test(n))return {status:"bad_name"}}
   if(!/^\S+@\S+\.\S+$/.test(mail))return {status:"bad_email"};if(demoTeam.some((p,k)=>p.email===mail&&k!==person))return {status:"email_taken"};
   if(body.how==="add")demoTeam.push({name:n,email:mail,waiting:true});else Object.assign(demoTeam[person],{email:mail,waiting:true});return {status:"success",name:n,email:mail,password:"abcd-2345-wxyz"}}
  if(body.action==="removePerson"){demoTeam.splice(person,1);return {status:"success"}}
  if(body.action==="backup")return {status:"success",practice:true,items:demoItems};
  const at=demoItems.findIndex(x=>x.ref===body.ref);
  if(body.action==="editItem"){Object.assign(demoItems[at].f,body.changes);return {status:"success"}}
  if(body.action==="deleteItem"){const [x]=demoItems.splice(at,1);deleted.unshift({x,ref:x.ref,type:x.type,name:nameOf(x),by:body.by,at:new Date().toISOString()});return {status:"success"}}
  if(body.action==="listDeleted")return {status:"success",items:deleted.map(({x,...r})=>r)};
  if(body.action==="restoreItem"){const k=deleted.findIndex(r=>r.ref===body.ref);demoItems.push(deleted[k].x);deleted.splice(k,1);return {status:"success"}}
  if(body.action==="followUp"){const x=demoItems.find(x=>x.ref===body.ref||x.leadID===body.ref);if(!x)return {status:"error"};x.history.unshift({...body,at:new Date(body.at).toISOString()});return {status:"success"}}
  if(body.action==="saveItem"){if(!demoItems.some(x=>x.leadID===body.id))demoItems.push(localItem(body));return {status:"success"}}
  return {status:"error"}}
 for(;;){
  const res=await fetch(API,{method:"POST",body:JSON.stringify({...body,token:store.get("token")||""}),signal:limit(40)});
  const data=await res.json();
  if(data&&!Array.isArray(data)&&Object.hasOwn(LOCK,data.status)){if(data.status==="busy")throw new Error("busy");if(data.status==="login_required"){store.set("token",null);keep.del("kv","list").catch(()=>{})}await signIn(LOCK[data.status]);continue}
  return data;
 }
}
const limit=s=>AbortSignal.timeout?.(s*1000);
async function load(quiet){
 const first=state!=="ready";if(!quiet&&first){state="loading";route()}
 try{const d=await call({action:"list"});if(!Array.isArray(d?.items))throw 0;TEAM=d.team;store.set("me",d.name);store.set("role",d.role);drawMe();
  files=d.files||{};raw=d.items.map(fromServer);stamp=Date.now();offline=false;keepList()}catch{offline=true;if(state!=="ready")state="error";drawWait();if(!quiet)route();return}
 state="ready";merge();first?route():redraw();drawWait();
}
// A quiet refresh never redraws a page where someone may be typing.
function redraw(){const p=location.hash.slice(1).split("/")[0]||"today",y=panel.scrollTop;
 if(p==="list"&&$(".search"))rows();else if(/^(today|list|summary)$/.test(p)){route();panel.scrollTop=y}}

/* ---------- saved on the phone first, then sent ---------- */
let raw=[],queue=[],offline=false,stamp=0,sending=null;
const keep=(()=>{let db;const open=()=>db??=new Promise((ok,no)=>{const r=indexedDB.open(DEMO?"showy-practice":"showy",1);r.onupgradeneeded=()=>{r.result.createObjectStore("queue",{keyPath:"id"});r.result.createObjectStore("kv")};r.onsuccess=()=>ok(r.result);r.onerror=()=>{db=null;no(r.error)}});
 const run=async(s,mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction(s,mode),r=f(t.objectStore(s));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})};
 return {all:s=>run(s,"readonly",o=>o.getAll()),get:(s,k)=>run(s,"readonly",o=>o.get(k)),put:(s,v,k)=>run(s,"readwrite",o=>k?o.put(v,k):o.put(v)),del:(s,k)=>run(s,"readwrite",o=>o.delete(k))}})();
const keepList=()=>{if(!DEMO)keep.put("kv",{raw,stamp,files,team:TEAM},"list").catch(()=>{})};
const newId=t=>`${t}-${Date.now()}${String(Math.floor(Math.random()*1000)).padStart(3,"0")}`;
const fromServer=x=>x.id?{...x.f,f:x.f,type:x.type,ref:x.id,leadID:x.id,addedOn:x.addedOn,history:x.history,title:x.f[FORMS[x.type].place]||(x.type==="lead"?"Lead":"")}:x;
function localItem(b){const {action,id,at,by,type,...f}=b;return {...f,f,type,title:f[FORMS[type].place]||(type==="lead"?"Lead":""),leadID:id,ref:id,addedOn:new Date(at).toISOString(),history:[]}}
const localStep=b=>({...b,at:new Date(b.at).toISOString()});
function merge(){
 const steps=queue.filter(q=>q.body.action==="followUp").reverse(),mineToo=(x,h)=>[...steps.filter(q=>q.body.ref===x.ref||q.body.ref===x.leadID).map(q=>localStep(q.body)),...h].map(fromStep).sort((a,b)=>new Date(b.at)-new Date(a.at));
 const wait=queue.filter(q=>q.body.action==="saveItem"&&!raw.some(x=>x.leadID===q.id)).map(q=>({...localItem(q.body),pending:true}));
 items=[...raw.map((x,i)=>({...x,key:x.ref||"r"+i})),...wait.map(x=>({...x,key:"q"+x.leadID}))].map(x=>x.type==="lead"?{...x,history:mineToo(x,x.history||[])}:x).map(x=>queue.filter(q=>q.body.action==="editItem"&&q.body.ref===(x.ref||x.leadID)).reduce((y,q)=>({...y,...q.body.changes,f:{...y.f,...q.body.changes}}),x)).sort((a,b)=>(b.addedOn||"")<(a.addedOn||"")?-1:1);
 drawPins();
}
async function enqueue(q){await keep.put("queue",q);queue.push(q);merge();drawWait();sync()}
function landed(q){if(q.body.action==="saveItem")raw.push(localItem(q.body));else if(q.body.action==="editItem"){const x=raw.find(x=>x.ref===q.body.ref);if(x){Object.assign(x,q.body.changes);x.f={...x.f,...q.body.changes}}}else{const x=raw.find(x=>x.ref===q.body.ref||x.leadID===q.body.ref);if(x)x.history=[localStep(q.body),...(x.history||[])]}}
function sync(){return sending??=(async()=>{
 const tried=new Set();let q,sent=0;drawWait();
 while(q=queue.find(x=>!tried.has(x.id)&&x.by===store.get("me"))){tried.add(q.id);
  try{
   for(const [k,kind,url] of [["photo","image","photoURL"],["voice","voice","voiceURL"]])if(q[k]){q.body[url]=await upload(kind,q[k]);delete q[k];await keep.put("queue",q)}
   const r=await call(q.body);if(r?.status!=="success"){q.bad=true;continue}
   await keep.del("queue",q.id);queue=queue.filter(x=>x!==q);landed(q);keepList();sent++;offline=false;drawWait();
  }catch(e){if(e?.bad){q.bad=true;continue}offline=true;break}
 }
 if(sent)await load(true);
})().catch(()=>{}).finally(()=>{sending=null;drawWait();if(!offline&&queue.some(q=>!q.bad&&q.by===store.get("me")))sync()})}
function drawWait(){
 const w=$("#wait"),n=queue.length,bad=queue.filter(q=>q.bad).length,other=queue.filter(q=>q.by!==store.get("me")),off=offline||!navigator.onLine;
 w.hidden=!n&&!off;w.className=bad||other.length?"bad":"";
 w.innerHTML=`<span>${sending&&n?`Sending ${n}…`:`${off?"No internet. ":""}${n?`<b>${n} waiting to send</b>${bad?`. ${bad} had a problem, please tell your admin`:other.length?`. ${esc(other[0].by)} must sign in to send ${other.length===1?"it":"them"}`:off?", safe on this phone":""}`:stamp?`Showing leads from ${new Date(stamp).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}`:"You can still add leads"}`}</span>${sending?"":`<button type="button">${n?"Send now":"Try again"}</button>`}`;
 const b=$("button",w);if(b)b.onclick=()=>queue.length?sync():load(true);
 const s=$("#sent");if(s)s.textContent=queue.some(q=>q.id===s.dataset.id)?sending&&!off?"Saved on this phone. Sending…":"Saved on this phone. It will be sent when the internet is back.":"Sent.";
}
addEventListener("online",()=>{offline=false;sync().then(()=>load(true))});addEventListener("offline",drawWait);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&(queue.length||offline||(store.get("token")&&Date.now()-stamp>120000)))sync().then(()=>offline||!queue.length?load(true):0)});
setInterval(()=>{if(!document.hidden&&queue.length)sync()},60000);

/* ---------- sign in: email and password, once per phone ---------- */
let signing=null;
const showBtn=(b,i)=>b.onclick=()=>{const s=i.type==="password";i.type=s?"text":"password";b.textContent=s?"Hide":"Show"};
const pwField=(id,label,auto,note="")=>`<div class="field"><label for="${id}">${label}</label><div class="pinrow"><input id="${id}" name="${id}" type="password" autocomplete="${auto}" autocapitalize="off" autocorrect="off" spellcheck="false"><button type="button" class="plain" data-show>Show</button></div>${note?`<small>${note}</small>`:""}</div>`;
function signIn(msg="",canCancel=false){
 return signing??=new Promise(done=>{
  const box=$("#signin");box.hidden=false;
  const ask=async body=>{try{const r=await(await fetch(API,{method:"POST",body:JSON.stringify(body),signal:limit(40)})).json();return r}catch{return {status:"offline"}}};
  const say=s=>s==="offline"?"No internet connection. Please try again.":LOCK[s]||"Something went wrong. Please try again.";
  const enter=d=>{store.set("me",d.name);store.set("token",d.token);store.set("role",d.role||"team");box.hidden=true;box.innerHTML="";signing=null;drawMe();drawWait();done(true)};
  box.innerHTML=`<form method="post" novalidate><img class="logo" src="icon-192.png" alt="" width="72" height="72"><h1>Welcome to Showy CRM</h1>
  <div class="field"><label for="siMail">Email</label><input id="siMail" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(store.get("mail")||"")}"></div>
  ${pwField("siPass","Password","current-password",DEMO?"Practice mode: use admin as the email to try as admin, or anything else as staff. Any password works.":"No login yet, or forgot your password? Ask your admin. You only sign in once on this phone.")}
  <p class="err" role="alert">${esc(msg)}</p><button class="primary">Sign in</button>${canCancel?'<br><button type="button" class="plain more" id="siCancel">Cancel</button>':""}</form>`;
  if(canCancel)$("#siCancel").onclick=()=>{box.hidden=true;box.innerHTML="";signing=null;done(false)};
  addInstall($("form",box));
  const mail=$("#siMail"),pass=$("#siPass"),err=$(".err",box),btn=$(".primary",box);(mail.value?pass:mail).focus();showBtn($("[data-show]",box),pass);
  $("form",box).onsubmit=async e=>{e.preventDefault();const m=mail.value.trim().toLowerCase();
   if(!m){err.textContent="Enter your email.";return mail.focus()}if(!pass.value){err.textContent="Enter your password.";return pass.focus()}
   btn.disabled=true;btn.textContent="Checking…";err.textContent="";
   const d=DEMO?{status:"success",token:"practice",name:m.startsWith("admin")?"Hari":"Ajay",role:m.startsWith("admin")?"admin":"team",mustChange:m.startsWith("new")}:await ask({action:"signIn",email:m,password:pass.value});
   btn.disabled=false;btn.textContent="Sign in";
   if(d.status!=="success"){err.textContent=say(d.status);return pass.select()}
   store.set("mail",m);if(d.mustChange)choose(m,d);else enter(d)};
  // First time in, or after the admin gave a new password: the person picks their own.
  function choose(m,d){
   box.innerHTML=`<form method="post" novalidate><h1>Hello ${esc(d.name)}, choose your password</h1><p>Only you will know it. When your phone offers to save it, tap Save.</p><input class="away" type="text" name="email" autocomplete="username" value="${esc(m)}" readonly tabindex="-1" aria-hidden="true">
   ${pwField("newPass","New password","new-password","At least 8 characters.")}<p class="err" role="alert"></p><button class="primary">Save and open CRM</button></form>`;
   const p=$("#newPass"),err=$(".err",box),btn=$(".primary",box);p.focus();showBtn($("[data-show]",box),p);
   $("form",box).onsubmit=async e=>{e.preventDefault();if(p.value.length<8){err.textContent="Use at least 8 characters.";return p.focus()}
    btn.disabled=true;btn.textContent="Saving…";err.textContent="";const r=DEMO?{status:"success"}:await ask({action:"changePassword",token:d.token,password:p.value});btn.disabled=false;btn.textContent="Save and open CRM";
    if(r.status==="success")return enter(d);err.textContent={same_password:"That's the temporary password. Please choose a new one.",short_password:"Use 8 to 72 characters."}[r.status]||say(r.status)}}
 });
}

/* ---------- put the CRM on the phone like an app ---------- */
let installer=null;const installed=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();installer=e});
addEventListener("appinstalled",()=>{installer=null;$$(".install").forEach(x=>x.innerHTML='<p role="status">Installed. Open Showy CRM from your home screen.</p>')});
function addInstall(where){
 if(installed())return;const d=document.createElement("div");d.className="install";d.innerHTML='<button type="button" class="plain more">Install the app on this phone</button><p role="status"></p>';where.append(d);
 const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 $("button",d).onclick=async()=>{if(installer){const i=installer;installer=null;i.prompt();await i.userChoice;return}
  $("p",d).textContent=queue.length&&iphone?"Some items are still waiting to send. Let them send first, then install.":iphone?"In Safari, tap the Share button, then Add to Home Screen, then Add. Open it from your home screen and sign in there once.":"Open this page in Chrome, tap the menu (three dots), then Install app or Add to Home screen."};
}
function drawMe(){$("#me").textContent=(store.get("me")||"Sign in")+(isAdmin()?" (admin)":"")}
$("#me").onclick=async()=>{if(await signIn("",!!store.get("me"))){if(!form)route()}};

/* ---------- list ---------- */
function shown(){const q=query.toLowerCase();return items.filter(i=>(filter==="all"||i.type===filter)&&(!mine||isMine(i))&&(!stage||(stage==="missing"&&missing(i).length)||(i.type==="lead"&&stage!=="missing"&&(stage==="never"?never(i):stage==="late"?late(i):stage==="hot"?i.f?.interest==="Hot":stat(i)===stage)))&&(!q||[i.title,i.clientName,i.builderName,i.service,i.remarks,i.whatsapp,i.phone,i.f?.vendorType,i.f?.siteName,i.f?.address,i.f?.siteStage,i.f?.company,i.f?.reason,nameOf(i),pal(i),who(i)].join(" ").toLowerCase().includes(q)))}
function thumb(i){const u=safeUrl(i.photoURL);return u?`<img class="thumb" loading="lazy" alt="" src="${esc(smallUrl(i.photoURL))}" data-full="${esc(u)}">`:`<span class="thumb t-${esc(i.type)}" aria-hidden="true">${KIND[i.type]?.[0]||"?"}</span>`}
function row(i,o={}){const m=num(i),miss=missing(i),k=encodeURIComponent(i.key),sub=i.type==="lead"?[i.clientName,i.service]:i.type==="project"?[i.builderName,i.projectType]:i.type==="vendor"?[i.f?.vendorType,i.f?.siteName&&"met at "+i.f.siteName]:i.type==="meeting"?[i.f?.reason,i.f?.company]:[i.brandingType,i.visibility&&i.visibility+" visibility"];
 return `<li class="${dropped(i)?"off":""}"><a class="open" href="#item/${k}">${o.call?"":thumb(i)}<span class="txt"><strong>${esc(nameOf(i))}</strong><span>${esc(sub.filter(Boolean).join(" · ")||i.f?.siteStage||"No details yet")}</span><span><b class="kind t-${esc(i.type)}">${KIND[i.type]||""}</b>${who(i)?(i.type==="meeting"?" for ":" by ")+esc(both(i)):""}${hasLoc(i)||i.type==="meeting"?"":' · <b class="warn">No location</b>'}</span><span class="tags">${o.near!=null?`<b class="tag">${far(o.near)} away</b> `:""}${i.pending?'<b class="tag wait">Waiting to send</b> ':""}${i.type==="lead"?`${i.f?.interest==="Hot"?'<b class="tag hot">Hot</b> ':""}<b class="tag ${stat(i)}">${esc(stat(i))}</b> <b class="${late(i)?"late":""}">${dropped(i)?"Don't go"+(whyNot(i)?". "+esc(whyNot(i)):""):dueText(i)}</b>${visits(i).length?" "+ord(visits(i).length)+" visit done":""}`:""}${i.type==="meeting"?`<b class="tag ${i.f?.meetStatus==="Done"?"Completed":i.f?.meetStatus?"Lost":""}">${esc(i.f?.meetStatus||"Planned")}</b> <b class="${planned(i)&&i.f.meetDate<inDays(0)?"late":""}">${esc(whenText(i))}</b>`:""}${miss.length?` <b class="warn">Needs ${miss.join(" and ")}</b>`:""}</span></span></a>${o.near!=null?`<a class="wa go" target="_blank" rel="noopener" href="${dirs(i)}" aria-label="Directions to ${esc(nameOf(i))}">${ICON.go}</a>`:`${(o.call||i.type==="vendor"||i.type==="meeting")&&tel(i)?`<a class="wa" href="tel:+91${tel(i)}" aria-label="Call ${esc(i.clientName||nameOf(i))}">${ICON.call}</a>`:""}${i.type==="meeting"&&placeUrl(i)?`<a class="wa go" target="_blank" rel="noopener" href="${esc(placeUrl(i))}" aria-label="Directions to ${esc(nameOf(i))}">${ICON.go}</a>`:""}${m&&i.type!=="vendor"&&i.type!=="meeting"?`<a class="wa" href="#msg/${k}" aria-label="WhatsApp ${esc(i.clientName||nameOf(i))}">${ICON.wa}</a>`:""}`}</li>`}
function drawList(){
 const n=t=>items.filter(i=>(t==="all"||i.type===t)&&(!mine||isMine(i))).length;
 panel.innerHTML=`<input class="search" type="search" aria-label="Search" placeholder="Search name, property or service" value="${esc(query)}">
 <div class="filters"><a class="chipl" href="#near">${ICON.go}Near me</a>${[["all","All"],["lead","Leads"],["project","Projects"],["vendor","Vendors"],["meeting","Meetings"],["branding","Branding"]].map(([k,l])=>`<button type="button" data-f="${k}" aria-pressed="${filter===k}">${l}<b>${n(k)}</b></button>`).join("")}<button type="button" data-mine aria-pressed="${mine}">Only mine</button></div>${filter==="all"||filter==="lead"?`<div class="field"><select id="stage" aria-label="Filter leads by status"><option value="">Any status</option>${STATUS.map(s=>`<option ${s===stage?"selected":""}>${s}</option>`).join("")}<option value="never" ${stage==="never"?"selected":""}>Never contacted</option><option value="late" ${stage==="late"?"selected":""}>Late calls</option><option value="hot" ${stage==="hot"?"selected":""}>Hot leads</option><option value="missing" ${stage==="missing"?"selected":""}>Details missing</option></select></div>`:""}<div id="rows"></div>`;
 $(".search").oninput=e=>{query=e.target.value;rows();drawPins()};
 $$("[data-f]",panel).forEach(b=>b.onclick=()=>{filter=b.dataset.f;if(!/all|lead/.test(filter))stage="";drawList();drawPins()});
 $("[data-mine]").onclick=()=>{mine=!mine;drawList();drawPins()};if($("#stage"))$("#stage").onchange=e=>{stage=e.target.value;rows();drawPins()};rows();
}
function rows(){const r=$("#rows"),s=shown();if(filter==="meeting")s.sort((a,b)=>planned(b)-planned(a)||byTime(a,b)*(planned(a)?1:-1));
 r.innerHTML=state==="loading"?'<p class="empty">Loading your leads…</p>':state==="error"?'<div class="empty"><p>Couldn\'t load the leads. Check your internet.</p><br><button class="plain" type="button" id="again">Try again</button></div>':s.length?`<ul class="rows">${s.map(i=>row(i)).join("")}</ul>`:`<div class="empty">${items.length?"Nothing matches. Try another word or filter.":"No records yet. Tap Add new to save the first one."}</div>`;
 if($("#again"))$("#again").onclick=()=>load();
 $$("img.thumb",r).forEach(m=>m.onerror=()=>{m.onerror=null;m.src=m.dataset.full});
}

/* ---------- one record ---------- */
function drawItem(key){key=decodeURIComponent(key);
 const i=byKey(key);if(!i)return state==="loading"?drawList():location.replace("#list");
 const m=num(i),c=tel(i),can=i.ref&&!i.pending,p=safeUrl(i.photoURL),v=safeUrl(i.voiceURL);
 const bar=(c?`<a href="tel:+91${c}">${ICON.call}Call</a>`:"")+(m?`<a class="w" href="#msg/${encodeURIComponent(i.key)}">${ICON.wa}WhatsApp</a>`:"")+(placeUrl(i)?`<a target="_blank" rel="noopener" href="${esc(placeUrl(i))}">${ICON.go}Directions</a>`:"")+(i.type==="lead"&&i.ref?`<button type="button" id="toFu">${ICON.pen}Update</button>`:"");
 const d=[["Day",i.type==="meeting"&&whenText(i)],["Reason",i.f?.reason],["Company",i.f?.company],["Who will go",i.type==="meeting"&&both(i)],["What happened",i.f?.outcome],["Work",i.f?.vendorType],["Met at",i.f?.siteName],["Site stage",i.f?.siteStage],["Who we met",i.f?.metWho],["Interest",i.f?.interest],["Client",i.clientName],["WhatsApp",i.whatsapp],["Needs",i.service],["Builder",i.builderName],["Project type",i.projectType],["Branding type",i.brandingType],["Visibility",i.visibility],["Phone",i.f?.phone],["Email",i.f?.email],[i.type==="meeting"?"Location":"Address",i.f?.address],["Property type",i.f?.propertyType],["Grade",i.f?.grade],["Cost per sq ft",i.f?.costSqft],["Staff contact 1",i.f?.staffDetails1],["Staff contact 2",i.f?.staffDetails2],["Worker contacts",i.f?.constructionWorker],["Stage of work",i.f?.projectStage],["Units",i.f?.units],["Added by",[i.type==="meeting"?i.capturedBy:both(i),i.addedOn&&nice(i.addedOn)].filter(Boolean).join(", ")],["Remarks",i.remarks]].filter(x=>x[1]&&x[1]!=="-");
 panel.innerHTML=`<div class="headrow"><a class="back" href="#${from}">${ICON.back}${PLACES[from]}</a>${can?`<a class="back" href="#edit/${encodeURIComponent(i.key)}">Edit details</a>`:""}</div><h1>${esc(nameOf(i))}</h1>${p?`<img class="hero" src="${esc(p)}" alt="Photo of ${esc(i.title)}">`:""}
 ${i.pending?`<p class="note">Saved on this phone and waiting to send. You can edit it after it is sent.</p>`:""}${i.type==="lead"&&!tel(i)?`<p class="note"><b>No client number yet.</b> ${vendorsAt(i).length?"Ask one of the vendors below":i.f?.staffDetails1?"Ask "+esc(i.f.staffDetails1):"Ask the watchman or a vendor at the site"}${can?`, then <a href="#edit/${encodeURIComponent(i.key)}">add it here</a>`:""}.</p>`:""}
 ${i.type==="lead"&&i.ref?followCard(i):""}
 ${i.type==="meeting"?meetCard(i):""}
 ${hasLoc(i)||i.type==="meeting"?"":'<p class="note">This record was saved without a location, so it isn\'t on the map.</p>'}
 <dl>${d.map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}${v?`<div><dt>Voice note</dt><dd><audio controls src="${esc(v)}"></audio></dd></div>`:""}</dl>${isAdmin()&&can?`<div id="delBox"><button type="button" class="plain danger" id="del">Delete ${KIND[i.type].toLowerCase()}</button></div>`:""}${bar?`<div class="actbar">${bar}</div>`:""}`;
 if($("#del"))$("#del").onclick=()=>askDelete(i);
 if($("#fu"))followForm(i);if($("#mt"))meetForm(i);if($("#mtBack"))meetDone(i);
 if($("#toFu"))$("#toFu").onclick=()=>{$("#fu").scrollIntoView();$("[name=kind]").focus({preventScroll:true})};
 if(hasLoc(i)&&innerWidth>=900)map.setView([+i.lat,+i.lng],16);
}

/* ---------- admin: delete and restore ---------- */
function askDelete(i){
 const b=$("#delBox");b.innerHTML=`<div class="card" role="group" aria-label="Confirm delete"><h2>Delete ${esc(nameOf(i))}?</h2><p>It leaves the list and map for everyone. You can bring it back from the admin board.</p><p class="err" role="alert"></p><div class="acts"><button type="button" id="keep">Keep it</button><button type="button" class="red" id="yesDel">Delete</button></div></div>`;
 $("#keep").onclick=()=>drawItem(encodeURIComponent(i.key));$("#keep").focus();b.scrollIntoView({block:"end"});
 $("#yesDel").onclick=async e=>{const t=e.target;t.disabled=true;t.textContent="Deleting…";
  try{const r=await call({action:"deleteItem",type:i.type,ref:i.ref,by:store.get("me")});if(r?.status!=="success")throw r;
   items=items.filter(x=>x!==i);drawPins();location.hash="#list"}
  catch(r){t.disabled=false;t.textContent="Delete";$(".err",b).textContent=r?.status==="admin_only"?"Only the admin can delete.":"Not deleted. Check your internet and try again."}};
}
const backNote=()=>{const d=store.get("backup");return d?`Last backup on this device: ${nice(d)}.${d<inDays(-7)?" Please download a new one.":""}`:"No backup from this device yet. Once a week is a good habit."};
async function drawAdmin(){
 if(!isAdmin())return location.replace("#summary");
 panel.innerHTML=`<a class="back" href="#summary">${ICON.back}Team</a><h1>Admin board</h1>
 <form class="card" id="addP" novalidate><h2>Add a person</h2><div class="field"><label for="pName">Name</label><input id="pName" maxlength="40" autocomplete="off"></div><div class="field"><label for="pMail">Email</label><input id="pMail" type="email" inputmode="email" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false"></div><p class="err" role="alert"></p><button class="plain gold">Add person</button></form>
 <div id="pinOut" role="status"></div><h2>Team members</h2><div id="people"><p class="empty">Loading…</p></div>
 <a class="plain more link" href="#deleted">Deleted records</a><button type="button" class="plain more" id="backup">Download a backup</button><p class="hintline" id="backMsg" role="status">${backNote()}</p>`;
 $("#backup").onclick=async e=>{const b=e.target,m=$("#backMsg");b.disabled=true;m.textContent="Preparing…";try{const r=await call({action:"backup"});if(r?.status!=="success")throw 0;const u=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:"application/json"})),l=document.createElement("a");l.href=u;l.download=`showy-crm-backup-${inDays(0)}.json`;l.click();setTimeout(()=>URL.revokeObjectURL(u),9e3);store.set("backup",inDays(0));m.textContent="Downloaded. Keep the file somewhere safe: it has your clients' details."}catch{m.textContent="Not downloaded. Check your internet and try again."}b.disabled=false};
 const box=$("#people"),f=$("#addP"),err=$(".err",f);
 const why={name_taken:"That name is already in the team. Add an initial, like Ajay K.",bad_name:"Use letters for the name, up to 40 characters.",admin_only:"Only the admin can do this.",bad_email:"Check the email address.",email_taken:"Another person in the team already uses that email."};
 const showLogin=r=>{const t=encodeURIComponent(`Hello ${r.name}, here is your Showy CRM login.\nOpen: https://showydreamhome.github.io/showy-lead/\nEmail: ${r.email}\n${r.password?`Temporary password: ${r.password}\nYou will choose your own password when you sign in. Please keep it private.`:"Password: the one you use for the Showy Task Manager."}`);
  $("#pinOut").innerHTML=`<div class="card"><h2>Login for ${esc(r.name)}</h2><p>${esc(r.email)}</p>${r.password?`<p class="bigpin">${esc(r.password)}</p><p>Send this temporary password now. It won't be shown again. They choose their own when they sign in.</p>`:"<p>This email already has a Showy Task Manager login. The same password works here.</p>"}<div class="acts"><a class="w" target="_blank" rel="noopener" href="https://wa.me/?text=${t}">Send on WhatsApp</a></div>${DEMO?"<p><b>Practice only:</b> this login doesn't work.</p>":""}</div>`;$("#pinOut").scrollIntoView({block:"nearest"})};
 const ask=async(b,body,busy)=>{const t=b.textContent;b.disabled=true;b.textContent=busy;err.textContent="";try{const r=await call(body);if(r?.status!=="success")throw r;return r}catch(r){err.textContent=why[r?.status]||"That didn't work. Check your internet and try again.";err.scrollIntoView({block:"center"})}finally{b.disabled=false;b.textContent=t}};
 const people=async()=>{try{const r=await call({action:"listTeam"});if(r?.status!=="success")throw 0;if(!box.isConnected)return;TEAM=[r.admin,...r.people.map(p=>p.name)];
  box.innerHTML=`<ul class="hist"><li><b>${esc(r.admin)}</b><small>Admin${r.email?", "+esc(r.email):""}</small></li>${r.people.map((p,k)=>`<li data-p="${k}"><b>${esc(p.name)}</b><small>${p.email?esc(p.email)+(p.waiting?", hasn't chosen a password yet":""):"No login yet"}</small><div class="two">${p.email?'<button type="button" class="plain" data-new>New password</button>':""}<button type="button" class="plain" data-mail>${p.email?"Change email":"Give login"}</button><button type="button" class="plain danger" data-rm>Remove</button></div></li>`).join("")}</ul>`;
  $$("[data-p]",box).forEach(li=>{const p=r.people[li.dataset.p];
   const nb=$("[data-new]",li);if(nb)nb.onclick=()=>{li.innerHTML=`<b>New password for ${esc(p.name)}?</b><p>Their old password stops working, here and in the Task Manager. You'll get a temporary one to send.</p><div class="two"><button type="button" class="plain" data-keep>Cancel</button><button type="button" class="plain gold" data-yes>Make new password</button></div>`;
    $("[data-keep]",li).onclick=people;$("[data-keep]",li).focus();$("[data-yes]",li).onclick=async e=>{const q=await ask(e.target,{action:"setLogin",how:"password",name:p.name},"Making…");if(q){showLogin(q);people()}}};
   $("[data-mail]",li).onclick=()=>{li.innerHTML=`<form novalidate><div class="field"><label for="newMail">Email for ${esc(p.name)}</label><input id="newMail" type="email" inputmode="email" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(p.email)}"></div><div class="two"><button type="button" class="plain" data-keep>Cancel</button><button class="plain gold">Save</button></div></form>`;
    $("#newMail").focus();$("[data-keep]",li).onclick=people;$("form",li).onsubmit=async e=>{e.preventDefault();const m=$("#newMail").value.trim();if(m.toLowerCase()===p.email)return people();const q=await ask($(".gold",li),{action:"setLogin",how:"email",name:p.name,email:m},"Saving…");if(q){showLogin(q);people()}}};
   $("[data-rm]",li).onclick=()=>{const n=items.filter(i=>isOpen(i)&&who(i)===p.name).length;
    li.innerHTML=`<b>Remove ${esc(p.name)}?</b><p>They can't open the CRM any more. Their Task Manager login is not changed. Everything they saved stays.${n?` They still have ${n} open ${n===1?"lead":"leads"}. Open each one, tap Edit details and change "Assigned to".`:""}</p><div class="two"><button type="button" class="plain" data-keep>Keep</button><button type="button" class="plain danger" data-yes>Remove</button></div>`;
    $("[data-keep]",li).onclick=people;$("[data-keep]",li).focus();$("[data-yes]",li).onclick=async e=>{if(await ask(e.target,{action:"removePerson",name:p.name},"Removing…"))people()}}});
 }catch{if(box.isConnected)box.innerHTML='<p class="empty">Couldn\'t load the team. Check your internet and open this again.</p>'}};
 f.onsubmit=async e=>{e.preventDefault();const n=$("#pName").value.trim(),m=$("#pMail").value.trim();if(!n){err.textContent="Enter a name.";return $("#pName").focus()}if(!m){err.textContent="Enter their email.";return $("#pMail").focus()}const r=await ask($(".gold",f),{action:"setLogin",how:"add",name:n,email:m},"Adding…");if(r){f.reset();showLogin(r);people()}};
 people();
}
async function drawDeleted(){
 if(!isAdmin())return location.replace("#summary");
 panel.innerHTML=`<a class="back" href="#admin">${ICON.back}Admin board</a><h1>Deleted records</h1><p class="err" role="alert"></p><div id="rows"><p class="empty">Loading…</p></div>`;
 const rowsBox=$("#rows"),err=$(".err",panel);
 try{const r=await call({action:"listDeleted"});if(r?.status!=="success")throw 0;if(!rowsBox.isConnected)return;
  rowsBox.innerHTML=r.items.length?`<ul class="hist">${r.items.map((x,k)=>`<li class="undo"><div><b>${esc(x.name||"No name")}</b><small>${KIND[x.type]||""}, deleted by ${esc(x.by)}, ${nice(x.at)}</small></div><button type="button" class="plain" data-k="${k}">Restore</button></li>`).join("")}</ul>`:'<p class="empty">Nothing has been deleted.</p>';
  $$("[data-k]",rowsBox).forEach(b=>b.onclick=async()=>{b.disabled=true;b.textContent="Restoring…";err.textContent="";try{const q=await call({action:"restoreItem",ref:r.items[b.dataset.k].ref,by:store.get("me")});if(q?.status!=="success")throw 0;await load(true);if(rowsBox.isConnected)drawDeleted()}catch{b.disabled=false;b.textContent="Restore";err.textContent="Not restored. Please try again."}});
 }catch{if(rowsBox.isConnected)rowsBox.innerHTML='<p class="empty">Couldn\'t load this. Check your internet and open it again.</p>'}
}

/* ---------- meetings ---------- */
function meetCard(i){return planned(i)?`<form class="card" id="mt" novalidate><h2>After the meeting</h2><div class="field"><label for="mtNote">What happened?</label><textarea id="mtNote" maxlength="1000"></textarea></div><p class="err" role="alert"></p><button class="primary">Meeting done</button><button type="button" class="plain more" id="mtNo">Meeting cancelled</button>${i.pending?"":`<p class="hintline">New day or time? <a href="#edit/${encodeURIComponent(i.key)}">Change the meeting</a></p>`}</form>`
 :`<p class="note">${i.f.meetStatus==="Done"?`Meeting done. <button type="button" class="linkish" id="mtLead">Save ${esc(i.f.personName)} as a lead</button>`:"This meeting was cancelled."} <button type="button" class="linkish" id="mtBack">Undo</button></p>`}
function meetForm(i){const f=$("#mt"),note=()=>$("#mtNote").value.trim();
 f.onsubmit=e=>{e.preventDefault();if(!note()){$(".err",f).textContent="Write what happened, so the team knows.";return $("#mtNote").focus()}setMeeting(i,{meetStatus:"Done",outcome:note()},$(".primary",f))};
 $("#mtNo").onclick=e=>setMeeting(i,{meetStatus:"Cancelled",outcome:note()},e.target)}
function meetDone(i){$("#mtBack").onclick=e=>setMeeting(i,{meetStatus:""},e.target);
 if($("#mtLead"))$("#mtLead").onclick=()=>{if(!store.get("draft.lead"))store.set("draft.lead",JSON.stringify({clientName:i.f.personName,whatsapp:tel(i),remarks:[i.f.company,i.f.reason,i.f.outcome].filter(Boolean).join(". ")}));location.hash="#add/lead"}}
function setMeeting(i,changes,b){const id=newId("FUP"),me=store.get("me");b.disabled=true;
 return enqueue({id,by:me,body:{action:"editItem",id,at:Date.now(),type:"meeting",ref:i.ref||i.leadID,by:me,changes}}).then(()=>{if(location.hash.startsWith("#item/")){drawItem(encodeURIComponent(i.key));panel.scrollTop=0;$("h1",panel).insertAdjacentHTML("afterend",`<p class="note" role="status">Saved. <span id="sent" data-id="${id}"></span> <a href="#today">Back to Today</a></p>`);drawWait()}}).catch(()=>{b.disabled=false;const e=$("#mt .err");if(e)e.textContent="Not saved. Your note is still here. This phone's storage may be full."})}

/* ---------- follow-ups ---------- */
const visitSteps=i=>{const v=visits(i);return `<ol class="steps">${[0,1,2].concat(v.slice(3).map((_,k)=>k+3)).map(k=>v[k]?`<li class="ok"><b>${ord(k+1)} visit</b><span>${nice(v[k].at)}, ${esc(byBoth(v[k]))}</span>${v[k].note?`<p>${esc(v[k].note)}</p>`:""}</li>`:`<li><b>${ord(k+1)} visit</b><span>Not done yet</span></li>`).join("")}</ol>`};
// The visit list on the edit page. A visit is saved as a normal update, so the history, counts and credit stay right.
const VISIT=["evWhen","evNext","evWhy","evTold"];
const newest=(i,day)=>{const h=i.history?.[0];return !h||day>=iso(new Date(h.at))};      // only the newest entry sets the status and next call
function visitBox(i){const n=next(i),radios=(name,a,on)=>`<div class="chips">${a.map(([k,l])=>`<label class="chip"><input type="radio" name="${name}" value="${k}" ${k===on?"checked":""}><span>${l}</span></label>`).join("")}</div>`;
 return `<div class="field" id="evBox"><h2 class="evh">Visits</h2>${visitSteps(i)}<button type="button" class="plain more" id="evOpen">${ICON.plus}Add ${ord(visits(i).length+1)} visit</button>
 <div class="card" id="evForm" hidden><h2>${ord(visits(i).length+1)} visit</h2><fieldset class="field"><legend>When did you visit?</legend>${radios("evWhen",[["0","Today"],["-1","Yesterday"],["date","Pick a date"]],"0")}<div id="evDateBox" hidden><label for="evDate">Visit date</label><input type="date" id="evDate" min="${inDays(-50)}" max="${inDays(0)}"></div></fieldset>
 <div class="field"><label for="evWith">Who went with you? <small>Both of you get the credit</small></label><select id="evWith"><option value="">Nobody</option>${TEAM.filter(t=>t!==store.get("me")).map(t=>`<option ${t===partner()?"selected":""}>${esc(t)}</option>`).join("")}</select></div>
 <div class="field"><label for="evNote">What happened?</label><textarea id="evNote" maxlength="1000"></textarea></div>
 <div id="evNow"><div class="field"><label for="evStatus">Status now</label><select id="evStatus">${statusOpts(i,["New","Contacted"].includes(stat(i))?"Site visit":stat(i))}</select></div>${dropped(i)?"":nrBox("ev")}
 <fieldset class="field" id="evNextBox"><legend>When to call next?</legend>${radios("evNext",[...(n&&n>=inDays(0)?[["keep","Keep "+nice(n)]]:[]),["1","Tomorrow"],["3","In 3 days"],["7","Next week"],["date","Pick a date"],["none","No call needed"]],n&&n>=inDays(0)?"keep":"")}<div id="evNextDateBox" hidden><label for="evNextDate">Date</label><input type="date" id="evNextDate" min="${inDays(0)}"></div></fieldset></div>
 <p class="err" id="evErr" role="alert"></p><button type="button" class="plain more" id="evNo">Don't add a visit</button></div></div>`}
const evPick=n=>$(`[name=${n}]:checked`)?.value||"",evDay=()=>evPick("evWhen")==="date"?$("#evDate").value:inDays(+evPick("evWhen"));
function wireVisit(i){const b=$("#evForm");if(!b)return;
 const sync=()=>{$("#evDateBox").hidden=evPick("evWhen")!=="date";const d=evDay();$("#evNow").hidden=!!d&&!newest(i,d);if($("#evNr"))$("#evNr").hidden=$("#evStatus").value!==NR;$("#evNextBox").hidden=CLOSED.includes($("#evStatus").value);$("#evNextDateBox").hidden=evPick("evNext")!=="date"};
 b.onchange=()=>{$("#evErr").textContent="";sync()};sync();
 $("#evOpen").onclick=()=>{b.hidden=false;$("#evOpen").hidden=true;b.scrollIntoView({block:"start"})};$("#evNo").onclick=()=>{b.hidden=true;$("#evOpen").hidden=false;$("#evOpen").focus()}}
// Reads the visit being added. Returns null when there is none, or false when something is missing.
function readVisit(i){const b=$("#evForm");if(!b||b.hidden)return null;
 const no=(t,x)=>{$("#evErr").textContent=t;const e=$(x);e.focus();e.scrollIntoView({block:"center"});return false},day=evDay();
 if(!day||day>inDays(0)||day<inDays(-50))return no("Pick the day of the visit, up to 50 days back.","#evDate");
 const now=newest(i,day),st=now?$("#evStatus").value:stat(i),nr=now&&st===NR&&!!$("#evNr");let d="";
 if(nr&&!evPick("evWhy"))return no("Choose why it is not required.","[name=evWhy]");
 if(now&&!CLOSED.includes(st)){let k=evPick("evNext");if(!k&&WON.includes(st))k="none";if(!k)return no("Choose when to call next, so this lead isn't forgotten.","[name=evNext]");
  d=k==="none"?"":k==="keep"?next(i):k==="date"?$("#evNextDate").value:inDays(+k);if(k==="date"&&(!d||d<inDays(0)))return no("Pick a date from today onwards.","#evNextDate")}
 const last=i.history?.[0],noon=+new Date(day+"T12:00"),at=day===inDays(0)?Date.now():now&&last&&iso(new Date(last.at))===day?Math.max(noon,+new Date(last.at)+6e4):noon;
 return {at,kind:"Visit",about:"",status:st,next:d,note:nr?nrNote("ev",$("#evNote").value.trim()):$("#evNote").value.trim(),with:$("#evWith").value}}
function profile(i){const h=i.history||[],v=visits(i),na=h.filter(x=>x.kind==="No answer").length,up=h.filter(x=>x.kind==="Update"),l=h[0];
 const upd=ABOUT.map(k=>up.find(x=>(x.about||"Other")===k)).filter(Boolean);
 return `<div class="facts"><div><b>${tries(i)}</b>${tries(i)===1?"call":"calls"}${na?`<small>${na} not answered</small>`:""}</div><div><b>${v.length}</b>${v.length===1?"visit":"visits"}</div><div><b class="s">${esc(stat(i))}</b>status</div><div><b class="s">${l?nice(l.at):"Not yet"}</b>last updated${l?`<small>by ${esc(byBoth(l))}</small>`:""}</div></div>
 <h2>Visits</h2>${visitSteps(i)}
 <h2>Updates from our side</h2>${upd.length?`<dl>${upd.map(x=>`<div><dt>${esc(x.about||"Other")}, ${nice(x.at)}</dt><dd>${esc(x.note||"Updated")}</dd></div>`).join("")}</dl>`:'<p class="empty">No design, quotation or work updates yet.</p>'}`}
function vendorCard(i){const v=vendorsAt(i);return `<h2>Vendors met here <b>${v.length||""}</b></h2>${v.length?`<ul class="rows">${v.map(x=>row(x)).join("")}</ul>`:""}<a class="plain more link" href="#add/vendor/${encodeURIComponent(linkOf(i))}">Add a vendor from this site</a>`}
function followCard(i){const h=i.history||[],picks=[["1","Tomorrow"],["3","In 3 days"],["7","Next week"],["date","Pick a date"],["none","No call needed"]],nth=ord(visits(i).length+1);
 const chips=(name,a,on)=>`<div class="chips">${a.map(([k,l])=>`<label class="chip"><input type="radio" name="${name}" value="${k}" ${k===on?"checked":""}><span>${l}</span></label>`).join("")}</div>`;
 let n=visits(i).length;
 const nrAt=dropped(i)&&h.find((x,k)=>x.status===NR&&h[k+1]?.status!==NR);
 return `${nrAt?`<div class="stop" role="note"><b>Not required. Please don't go there.</b>${nrAt.note?`<p>${esc(nrAt.note)}</p>`:""}<small>${esc(byBoth(nrAt))}, ${nice(nrAt.at)}</small><button type="button" class="plain" id="nrBack">Needed again?</button></div>`:""}${profile(i)}${nrAt||WON.includes(stat(i))?"":'<button type="button" class="plain more" id="nrGo">Mark as not required</button>'}<form class="card" id="fu" novalidate><h2>Add an update <b class="${late(i)?"late":""}">${dueText(i)}</b></h2>
 <fieldset class="field"><legend>What did you do?</legend>${chips("kind",KINDS.map(([k,l])=>[k,k==="Visit"?`${nth} visit`:l]))}</fieldset>
 <fieldset class="field" id="aboutBox" hidden><legend>What is the update about?</legend>${chips("about",ABOUT.map(x=>[x,x]))}</fieldset>
 <div class="field" id="withBox" hidden><label for="fuWith">Who went with you? <small>Both of you get the credit</small></label><select id="fuWith"><option value="">Nobody</option>${TEAM.filter(t=>t!==store.get("me")).map(t=>`<option ${t===partner()?"selected":""}>${esc(t)}</option>`).join("")}</select></div>
 <div class="field"><label for="fuNote">Note</label><textarea id="fuNote" maxlength="1000"></textarea></div>
 <div class="field"><label for="fuStatus">Status now</label><select id="fuStatus">${statusOpts(i,stat(i))}</select></div>${dropped(i)?"":nrBox("fu")}
 <fieldset class="field" id="nextBox"><legend>When to call next?</legend>${chips("next",picks)}<div id="dateBox" hidden><label for="nextDate">Date</label><input type="date" id="nextDate" min="${inDays(0)}"></div></fieldset>
 <p class="err" role="alert"></p><button class="primary">Save update</button></form>
 ${h.length?`<h2>Full history <b>${h.length}</b></h2><ul class="hist">${h.map(x=>{const t=x.kind==="Visit"?ord(n--)+" visit":x.kind==="Update"?(x.about||"Our update"):x.kind==="No answer"?"Call, no answer":"Call";return `<li><b>${esc(t)}</b> <span class="tag ${esc(x.status)}">${esc(x.status)}</span>${x.note?`<div>${esc(x.note)}</div>`:""}<small>${esc(byBoth(x))}, ${nice(x.at)}${x.next?` · next call ${nice(x.next)}`:""}</small></li>`}).join("")}</ul>`:""}${vendorCard(i)}<h2>Client details</h2>`}
function followForm(i){
 const f=$("#fu"),err=$(".err",f),btn=$(".primary",f),pick=n=>$(`[name=${n}]:checked`,f)?.value||"",sel=$("#fuStatus");
 const sync=()=>{$("#nextBox").hidden=CLOSED.includes(sel.value);$("#dateBox").hidden=pick("next")!=="date";$("#aboutBox").hidden=pick("kind")!=="Update"||sel.value===NR;if($("#fuNr"))$("#fuNr").hidden=sel.value!==NR;$("#withBox").hidden=pick("kind")!=="Visit"};f.onchange=sync;sync();
 const jump=v=>{sel.value=v;sync();f.scrollIntoView({block:"start"})};if($("#nrGo"))$("#nrGo").onclick=()=>jump(NR);if($("#nrBack"))$("#nrBack").onclick=()=>jump("Contacted");
 f.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;err.textContent="";
  const need=(msg,s)=>{err.textContent=msg;$(s,f).focus()};
  const kind=pick("kind"),s=sel.value;let k=$("#nextBox").hidden?"none":pick("next");
  if(!kind)return need("Choose what you did: called, visited or our update.","[name=kind]");
  const nr=s===NR&&!!$("#fuNr");if(nr&&!pick("fuWhy"))return need("Choose why it is not required.","[name=fuWhy]");
  if(kind==="Update"&&s!==NR&&!pick("about"))return need("Choose what the update is about.","[name=about]");
  if(!k&&WON.includes(s))k="none";
  if(!k)return need("Choose when to call next, so this lead isn't forgotten.","[name=next]");
  const d=k==="none"?"":k==="date"?$("#nextDate").value:inDays(+k);
  if(k==="date"&&(!d||d<inDays(0)))return need("Pick a date from today onwards.","#nextDate");
  btn.disabled=true;btn.textContent="Saving…";
  const id=newId("FUP"),me=store.get("me"),mate=kind==="Visit"?$("#fuWith").value:"";if(kind==="Visit")setPartner(mate);
  try{await enqueue({id,by:me,body:toServer({action:"followUp",id,at:Date.now(),ref:i.ref,kind,about:kind==="Update"?pick("about"):"",status:s,next:d,note:nr?nrNote("fu",$("#fuNote").value.trim()):$("#fuNote").value.trim(),by:me,with:mate})});
   if(!f.isConnected)return;drawItem(encodeURIComponent(i.key));panel.scrollTop=0;$("h1",panel).insertAdjacentHTML("afterend",`<p class="note" role="status">Saved.${d?` Next call: ${nice(d)}.`:""} <span id="sent" data-id="${id}"></span> <a href="#today">Back to today's calls</a></p>`);drawWait();
  }catch{btn.disabled=false;btn.textContent="Save update";err.textContent="Not saved. Your note is still here. This phone's storage may be full."}};
}
function drawToday(){
 if(state!=="ready"){panel.innerHTML='<div id="rows"></div>';return rows()}
 const own=i=>who4==="all"||isMine(i),L=items.filter(i=>isOpen(i)&&own(i)),t=inDays(0),by=(a,b)=>next(a)<next(b)?-1:1;
 const due=L.filter(i=>next(i)&&next(i)<=t).sort(by),soon=L.filter(i=>next(i)>t&&next(i)<=inDays(7)).sort(by),nev=L.filter(i=>never(i)&&tel(i)),miss=items.filter(i=>own(i)&&missing(i).length);
 const M=items.filter(i=>planned(i)&&own(i)).sort(byTime),mNow=M.filter(i=>i.f.meetDate<=t),mSoon=M.filter(i=>i.f.meetDate>t&&i.f.meetDate<=inDays(7));
 const sec=(title,a,max=99)=>a.length?`<h2>${title} <b>${a.length}</b></h2><ul class="rows">${a.slice(0,max).map(i=>row(i,{call:true})).join("")}</ul>`:"";
 panel.innerHTML=`<h1>${due.length?`${due.length} ${due.length===1?"call":"calls"} to make today`:"No calls due today"}</h1>
 <div class="switch filters">${[["mine","My leads"],["all","Whole team"]].map(([k,l])=>`<button type="button" data-w="${k}" aria-pressed="${who4===k}">${l}</button>`).join("")}</div>
 <a class="plain more link nearbtn" href="#near">${ICON.go}Sites near me</a>
 ${sec("Meetings today",mNow)}${sec("Call now",due)}${sec("Never contacted",nev,5)}${nev.length>5?'<button type="button" class="plain more" id="allNever">See all '+nev.length+"</button>":""}${sec("Details missing",miss,5)}${miss.length>5?'<button type="button" class="plain more" id="allMiss">See all '+miss.length+"</button>":""}${sec("Meetings in the next 7 days",mSoon)}${sec("Calls in the next 7 days",soon)}<a class="plain more link" href="#add/meeting">Plan a meeting</a>
 ${due.length||nev.length||soon.length||miss.length||mNow.length||mSoon.length?"":'<p class="empty">Nothing waiting here. Add a lead, or open one and set its next call.</p>'}`;
 $$("[data-w]",panel).forEach(b=>b.onclick=()=>{who4=b.dataset.w;store.set("today",who4);route()});
 if($("#allMiss"))$("#allMiss").onclick=()=>{show("missing",who4==="mine");filter="all"};
 if($("#allNever"))$("#allNever").onclick=()=>show("never",who4==="mine");
 $$("img.thumb",panel).forEach(m=>m.onerror=()=>{m.onerror=null;m.src=m.dataset.full});
}
async function drawNear(){
 panel.innerHTML=`<a class="back" href="#today">${ICON.back}Today</a><h1>Near me</h1><div id="near" role="status"><p class="empty">Finding where you are…</p></div>`;const box=$("#near");
 try{const [la,ln]=await getPos();if(!box.isConnected)return;
  const a=items.filter(hasLoc).map(i=>[metres(la,ln,+i.lat,+i.lng),i]).sort((x,y)=>x[0]-y[0]).slice(0,30);
  box.innerHTML=a.length?`<ul class="rows">${a.map(([m,i])=>row(i,{near:m})).join("")}</ul>`:`<p class="empty">${state==="ready"?"No saved sites have a location yet.":"The leads haven't loaded yet. Check your internet and open this again."}</p>`;
  $$("img.thumb",box).forEach(m=>m.onerror=()=>{m.onerror=null;m.src=m.dataset.full});
 }catch{if(!box.isConnected)return;box.innerHTML='<div class="empty"><p>Couldn\'t get your location. Turn on location for this site.</p><br><button class="plain" type="button">Try again</button></div>';$("button",box).onclick=drawNear}
}

/* ---------- ready-made WhatsApp messages ---------- */
const SITE="https://showydreamhome.com/",OFFICE="+91 97409 25180";
const WORK=[["Interiors","Interiors","interior/"],["Construction","Construction","construction/"],["Home Automation","Home automation","home-automation/"],["Painting","Wall painting","wall-painting/"]];
function messages(i){
 const me=store.get("me"),hi=`Hello${i.clientName||i.f?.vendorName||i.f?.personName?" "+(i.clientName||i.f.vendorName||i.f.personName):""}, this is ${me} from Showy Dream Home Solutions, Devanahalli.`,n=late(i)?"":next(i);
 if(i.type==="vendor")return [["Hello",`${hi} It was good to meet you${i.f?.siteName?" at "+i.f.siteName:""}. Please save my number. We may have work for you.`],["Ask for rates",`${hi} Please send me your rates and a few photos of your recent work. We will call you when we have a suitable job.`],["Ask about the owner",`${hi} Could you please share the site owner's number, or give them mine? We do interiors and construction.`]];
 const want=WORK.filter(([s])=>(i.service||"").includes(s)),links=(want.length?want:WORK.slice(0,2)).map(([,l,u])=>`${l}: ${SITE}${u}`).join("\n"),work=`Interiors, construction and more. See our work here:\n${links}\nAll projects: ${SITE}projects/\nInstagram: https://www.instagram.com/showydreamhome/`,end=`\n\nReply here or call ${OFFICE} any time.`;
 if(i.type==="meeting"){const at=`${nice(i.f.meetDate)}${clock(i.f.meetTime)?" at "+clock(i.f.meetTime):""}`;return [["Confirm the meeting",`${hi} I would like to confirm our meeting on ${at}${i.f.address?", at "+i.f.address:""}. Does this suit you?`],["On my way",`${hi} I am on my way to meet you.`],["Change the time",`${hi} I need to change our meeting on ${at}. Which day and time suits you?`],["Thank you + our work",`${hi} Thank you for your time today.\n\n${work}${end}`]]}
 return [["Thank you + our work",`${hi} Thank you for your time today.\n\n${work}${end}`],["Our work",`${hi}\n\n${work}${end}`],
  ["Fix a visit",`${hi} We would like to visit your site and take measurements.${n?` Does ${nice(n)} suit you?`:" Which day and time suits you?"}`],
  ["Design ready",`${hi} Your design is ready. When can we show it to you?`],["Quotation ready",`${hi} Your quotation is ready. Shall I send it here, or explain it on a call?`],
  ["Couldn't reach you",`${hi} I tried calling you today. Please tell me a good time to call.`]];
}
function drawMsg(key){const i=byKey(decodeURIComponent(key));if(!i)return state==="loading"?drawList():location.replace("#list");
 const m=num(i),t=messages(i);
 panel.innerHTML=`<a class="back" href="#item/${encodeURIComponent(i.key)}">${ICON.back}${esc(nameOf(i))}</a><h1>Choose a message</h1><fieldset class="field"><legend>Message</legend><div class="chips">${t.map(([l],k)=>`<label class="chip"><input type="radio" name="tpl" value="${k}" ${k?"":"checked"}><span>${l}</span></label>`).join("")}</div></fieldset>
 <div class="field"><label for="msgText">You can change the words</label><textarea id="msgText" class="tall"></textarea></div><a class="primary green" id="sendWa" target="_blank" rel="noopener">Open WhatsApp</a><p class="hintline">${m?`To +91 ${m}. `:"No number saved, so choose the contact in WhatsApp. "}You press Send there.</p>`;
 const box=$("#msgText"),link=()=>$("#sendWa").href=`https://wa.me/${m?"91"+m:""}?text=${encodeURIComponent(box.value)}`;
 $$("[name=tpl]",panel).forEach(r=>r.onchange=()=>{box.value=t[r.value][1];link()});box.oninput=link;box.value=t[0][1];link();
}
function show(s,m=false){stage=s;filter="lead";mine=m;query="";drawPins();location.hash="#list"}
function drawSummary(){
 if(state!=="ready"){panel.innerHTML='<div id="rows"></div>';return rows()}
 const L=items.filter(i=>i.type==="lead"),n=f=>L.filter(f).length,max=Math.max(1,...STATUS.map(s=>n(i=>stat(i)===s)));
 const months=[...Array(12)].map((_,k)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-k);return [iso(d).slice(0,7),d.toLocaleDateString("en-IN",{month:"long",year:"numeric"})]});
 const inM=t=>!sumMonth||(!!t&&iso(new Date(t)).startsWith(sumMonth)),wonAt=i=>WON.includes(stat(i))?[...i.history].reverse().find(h=>WON.includes(h.status))?.at:"";
 const did=L.flatMap(i=>i.history||[]).filter(h=>inM(h.at)),names=[...new Set([...TEAM,...L.flatMap(i=>[who(i)||"No name",pal(i)]),...did.flatMap(h=>[h.by,h.with])])].filter(Boolean);
 const people=names.map(p=>{const a=L.filter(i=>(who(i)||"No name")===p||pal(i)===p),add=a.filter(i=>inM(i.addedOn)),won=a.filter(i=>wonAt(i)&&inM(wonAt(i))),v=did.filter(h=>h.kind==="Visit"&&(h.by===p||h.with===p));
  return [p,[add.length,add.filter(pal).length],[v.length,v.filter(h=>h.with).length],[did.filter(h=>h.by===p&&(h.kind==="Call"||h.kind==="No answer")).length,0],[won.length,won.filter(pal).length]]}).filter(r=>r.slice(1).some(x=>x[0])).sort((a,b)=>b[1][0]-a[1][0]);
 panel.innerHTML=`<h1>Team summary</h1><div class="big"><a href="#list" data-s="never"><b>${n(never)}</b>never contacted</a><a href="#list" data-s="late"><b class="${n(late)?"late":""}">${n(late)}</b>late calls</a></div>
 <h2>Leads by status <b>${L.length} in total</b></h2><ul class="bars">${STATUS.map(s=>{const k=n(i=>stat(i)===s);return `<li><a href="#list" data-s="${s}"><span>${s}</span><i style="width:${k/max*100}%"></i><span>${k}</span></a></li>`}).join("")}</ul>
 <h2>By person</h2><div class="field"><select id="sumMonth" aria-label="Month"><option value="">All time</option>${months.map(([v,l])=>`<option value="${v}" ${v===sumMonth?"selected":""}>${l}</option>`).join("")}</select></div>
 ${people.length?`<div class="teamwrap"><table class="team"><thead><tr><th scope="col">Name</th><th scope="col">Leads</th><th scope="col">Visits</th><th scope="col">Calls</th><th scope="col">Won</th></tr></thead><tbody>${people.map(([p,...c])=>`<tr><th scope="row">${esc(p)}</th>${c.map(([x,t])=>`<td>${x}${t?`<small>${t} shared</small>`:""}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="hintline">Shared work counts for both people, so the columns can add up to more than the total.</p>`:'<p class="empty">Nothing recorded in this month.</p>'}${isAdmin()?'<a class="plain more link" href="#admin">Admin board</a>':""}`;
 $("#sumMonth").onchange=e=>{const y=panel.scrollTop;sumMonth=e.target.value;drawSummary();panel.scrollTop=y;$("#sumMonth").focus()};
 $$("[data-s]",panel).forEach(b=>b.onclick=e=>{e.preventDefault();show(b.dataset.s)});
}

/* ---------- add ---------- */
function drawPick(){panel.innerHTML=`<h1>What are you adding?</h1><div class="pick"><a href="#add/lead"><strong>Lead</strong><span>Photo and location are enough. Add the rest later.</span></a><a href="#add/vendor"><strong>Vendor or engineer</strong><span>An engineer, mason, carpenter, supplier or other person you met</span></a><a href="#add/meeting"><strong>Meeting</strong><span>Plan to meet someone on a day: name, number, reason and place</span></a><a href="#add/project"><strong>Project</strong><span>A building site or new development</span></a><a href="#add/branding"><strong>Branding spot</strong><span>A place for a hoarding or our boards</span></a></div>${DEMO?`<p class="note demo">Practice: <button type="button" id="demoNet">${demoOff?"turn the internet back on":"try it without internet"}</button></p>`:""}`;
 if(DEMO)$("#demoNet").onclick=()=>{demoOff=!demoOff;drawPick();demoOff?(offline=true,drawWait()):sync().then(()=>load(true))}}
function field(f,cur){
 cur=(f.type==="multi"?String(cur??"").split(", "):[String(cur??"")]).filter(o=>o&&f.opts&&!f.opts.includes(o));
 const h=f.hint?` <small id="h-${f.id}">${f.hint}</small>`:"";
 const chips=(t)=>`<fieldset class="field"><legend>${f.label}${h}</legend><div class="chips">${[...f.opts,...cur].map(o=>`<label class="chip"><input type="${t}" name="${f.id}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join("")}</div></fieldset>`;
 if(f.type==="multi")return chips("checkbox");if(f.type==="one")return chips("radio");
 if(f.type==="voice")return `<div class="field"><label>${f.label}${h}</label><button type="button" class="plain" id="rec">Record</button> <span id="recMsg" role="status"></span><audio id="recPlay" controls hidden></audio></div>`;
 const c=f.type==="area"?`<textarea id="${f.id}" name="${f.id}"></textarea>`:f.type==="team"?`<select id="${f.id}" name="${f.id}"><option value="">Nobody</option>${TEAM.filter(t=>f.id!=="marketing2"||form?.it||t!==store.get("me")).map(t=>`<option>${esc(t)}</option>`).join("")}</select>`:`<input id="${f.id}" name="${f.id}" type="${f.type||"text"}" autocomplete="off" enterkeyhint="next" ${f.type?"":`autocapitalize="${/name|company/i.test(f.id)?"words":"sentences"}"`} ${f.mode?`inputmode="${f.mode}"`:""} ${f.need?'aria-required="true"':""}>`,e=f.need||f.check;
 return `<div class="field" data-field="${f.id}"><label for="${f.id}">${f.label}${h}</label>${c}${e?`<p class="err" id="e-${f.id}" role="alert"></p>`:""}</div>`}
// The builder, engineer, contractor or watchman met at a site is also saved as a vendor, linked to the lead.
const MET=["metName","metPhone","metWork"],isContact=w=>!!w&&w!=="Owner"&&w!=="Nobody";
const metBox=()=>`<div class="card" id="metBox" hidden><h2 id="metTitle"></h2><p class="hintline left">Also saved in Vendors, linked to this site. Leave empty if you didn't get the details.</p>
 <div class="field"><label for="metName">Name</label><input id="metName" name="metName" autocomplete="off" autocapitalize="words" enterkeyhint="next"></div>
 <div class="field" data-field="metPhone"><label for="metPhone">Phone number</label><input id="metPhone" name="metPhone" type="tel" autocomplete="off"><p class="err" id="e-metPhone" role="alert"></p></div><p class="note" id="metKnown" role="status" hidden></p>
 <div class="field"><label for="metWork">What work do they do?</label><select id="metWork" name="metWork">${FORMS.vendor.main.find(x=>x.id==="vendorType").opts.map(o=>`<option>${o}</option>`).join("")}</select></div></div>`;
const knownVendor=p=>mobile(p)&&items.find(x=>x.type==="vendor"&&tel(x)===mobile(p));
function metToggle(f,reset){const w=$("[name=metWho]:checked",f)?.value||"",b=$("#metBox",f);if(!b)return;b.hidden=!isContact(w);$("#metTitle").textContent=w+"'s details";
 if(reset&&isContact(w))$("#metWork").value=w;const k=knownVendor($("#metPhone").value);$("#metKnown").hidden=!k;$("#metKnown").textContent=k?`Already in Vendors as ${nameOf(k)}. We'll note them on this lead and not add them twice.`:""}
function drawForm(type,it,site){
 const def=FORMS[type];if(!def)return location.replace("#add");
 stopForm();form={type,def,lat:"",lng:"",address:"",photo:null,voiceURL:"",voiceBusy:null,okNoLoc:false,alive:true,it,site,id:it?"edit/"+it.key:type+(site?"/"+site:"")};
 const at=site&&items.find(x=>linkOf(x)===site);
 const fv=x=>it&&x.id==="marketing2"&&!isAdmin()?"":field(x,it?.f?.[x.id]),extra=it&&isAdmin()&&!def.plan?[{id:OWNER[type],label:"Assigned to",type:"team"}]:[];
 panel.innerHTML=`<a class="back" href="${it?"#item/"+encodeURIComponent(it.key):"#add"}">${ICON.back}${it?"Cancel":"Back"}</a><h1>${it?"Edit "+esc(nameOf(it)):def.title}</h1><form class="f" novalidate>
 <div id="draft"></div>${it||!def.tip?"":`<p class="tip">${def.tip}</p>`}
 ${it?.ref&&type==="lead"?visitBox(it):""}${def.plan?"":`<div class="field"><label for="photo">Photo</label><div class="photo" id="photoBox">${ICON.cam}<span>${def.photo||(TOUCH?"Take a photo":"Take or choose a photo")}</span><input id="photo" type="file" accept="image/*" ${TOUCH?'capture="environment"':""}></div>${TOUCH?'<div class="plain gallery">Choose from gallery<input id="gallery" type="file" accept="image/*" aria-label="Choose a photo from the gallery"></div>':""}</div>
 <div class="field"><label>Location</label><div class="loc"><p id="locMsg" role="status">Finding where you are…</p><div class="mini" id="mini" hidden></div><button type="button" class="plain" id="reloc" hidden>Try again</button></div></div>`}
 <div id="dup" role="alert"></div>
 ${[...def.main,...extra].map(x=>fv(x)+(x.id==="metWho"&&!(it&&vendorsAt(it).length)?metBox():"")).join("")}
 ${def.more.length?`<details><summary>More details (optional)</summary>${def.more.map(fv).join("")}</details>`:""}
 <div class="savebar"><p class="err" id="saveErr" role="alert"></p><button class="primary">${it?"Save changes":"Save "+KIND[type].toLowerCase()}</button></div></form>`;
 const f=$("form.f"),saved=it?null:JSON.parse(store.get("draft."+type)||"null");
 if(it){for(const el of $$("[name]",f)){if(VISIT.includes(el.name))continue;const v=String(it.f[el.name]??"");if(/radio|checkbox/.test(el.type))el.checked=el.type==="radio"?v===el.value:v.split(", ").includes(el.value);else{if(el.tagName==="SELECT"&&v&&![...el.options].some(o=>o.value===v))el.add(new Option(v,v));el.value=v}}form.base=values(f);if(!def.plan&&safeUrl(it.photoURL)){$("#photoBox svg").remove();$("#photoBox span").hidden=true;$("#photoBox").insertAdjacentHTML("afterbegin",`<img alt="Current photo. Tap to change it." src="${esc(safeUrl(it.photoURL))}">`)}}
 if(saved){for(const el of $$("[name]",f)){const v=saved[el.name];if(v==null)continue;if(/radio|checkbox/.test(el.type))el.checked=v.includes(el.value);else el.value=v}
  $("#draft").innerHTML='<p class="note">We kept what you typed last time. <button type="button">Start fresh</button></p>';$("#draft button").onclick=()=>{store.set("draft."+type,null);drawForm(type,null,site)}}
 if(!it&&!saved&&$("#marketing2"))$("#marketing2").value=partner();if(!it&&!saved&&$("#meetBy"))$("#meetBy").value=store.get("me");if(!it&&$("#meetDate"))$("#meetDate").min=inDays(0);
 if(at&&$("#siteName"))$("#siteName").value=nameOf(at).replace(/^Site at /,"");
 metToggle(f,!saved);if(it)wireVisit(it);
 f.oninput=e=>{if(/^met(Who|Phone)$/.test(e.target.name))metToggle(f,e.target.name==="metWho");const d=values(f);if(!it)store.set("draft."+type,Object.values(d).some(v=>v.length)?JSON.stringify(d):null);const b=e.target.closest(".bad");if(b){b.classList.remove("bad");$(".err",b).textContent=""}};
 f.onsubmit=e=>{e.preventDefault();save(f)};
 if(TOUCH)f.onkeydown=e=>{const box="input:not([type=radio],[type=checkbox],[type=file])";if(e.key!=="Enter"||!e.target.matches(box))return;e.preventDefault();const all=$$(box+",textarea,select",f).filter(x=>x.offsetWidth),n=all[all.indexOf(e.target)+1];n?n.focus():e.target.blur()};
 if(def.plan)return;
 const usePhoto=e=>{const p=e.target.files[0];if(!p)return;form.photo=p;const u=URL.createObjectURL(p);$("#photoBox svg")?.remove();$("#photoBox img")?.remove();$("#photoBox span").hidden=true;$("#photoBox").insertAdjacentHTML("afterbegin",`<img alt="Your photo. Tap to change it." src="${u}">`)};$("#photo").onchange=usePhoto;if($("#gallery"))$("#gallery").onchange=usePhoto;
 $("#reloc").onclick=locate;if($("#rec"))$("#rec").onclick=record;
 if(!it)locate();else if(hasLoc(it)){showSpot(form,+it.lat,+it.lng);$("#locMsg").textContent=(it.f.address?it.f.address+". ":"")+"Drag the pin to correct it.";$("#reloc").textContent="Use my location";$("#reloc").hidden=false}else{$("#locMsg").textContent="No location saved. If you are at the site now, add it.";$("#reloc").textContent="Use my location";$("#reloc").hidden=false}
}
function values(f){const o={};for(const el of $$("[name]",f)){if(/radio|checkbox/.test(el.type)){o[el.name]??=[];if(el.checked)o[el.name].push(el.value)}else o[el.name]=el.value.trim()}return o}
function stopForm(){if(form){form.alive=false;form.mini?.remove();if(form.recorder?.state==="recording")form.recorder.stop();form=null}}
const getPos=()=>DEMO?sleep(500).then(()=>[13.2437,77.7123]):new Promise((ok,no)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>ok([p.coords.latitude,p.coords.longitude]),no,{enableHighAccuracy:true,timeout:20000}):no());
function locate(){
 const me=form;$("#locMsg").textContent="Finding where you are…";$("#reloc").hidden=true;
 getPos().then(([la,ln])=>{if(!me.alive)return;showSpot(me,la,ln);place(me,la,ln)},()=>{if(!me.alive)return;$("#locMsg").textContent="Couldn't get your location. Turn on location for this site, then try again.";$("#reloc").hidden=false});
}
function showSpot(me,la,ln){
 $("#mini").hidden=false;
 if(me.mini){me.mini.setView([la,ln],17);me.pin.setLatLng([la,ln]);return}
 me.mini=L.map("mini",{zoomControl:false,scrollWheelZoom:false,dragging:!TOUCH}).setView([la,ln],17);tiles().addTo(me.mini);
 me.pin=L.marker([la,ln],{draggable:true,icon:pinIcon(me.type)}).addTo(me.mini);me.pin.on("dragend",()=>{const p=me.pin.getLatLng();place(me,p.lat,p.lng)});
}
async function place(me,la,ln){
 me.lat=la;me.lng=ln;const turn=me.turn=(me.turn||0)+1,fresh=()=>me.alive&&me.turn===turn;
 const say=t=>{if(fresh())$("#locMsg").textContent=t};say("Location found. Drag the pin if it's not exact.");
 if(DEMO){me.address="Practice address, Devanahalli";say(me.address+". Drag the pin if it's not exact.")}
 else fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${la}&lon=${ln}`).then(r=>r.json()).then(d=>{if(fresh()&&d.display_name){me.address=d.display_name;say(d.display_name+". Drag the pin if it's not exact.")}}).catch(()=>{});
 if(me.type==="lead"&&!me.it){const near=items.filter(i=>(i.type==="lead"||i.type==="project")&&hasLoc(i)).map(i=>[metres(la,ln,+i.lat,+i.lng),i]).filter(x=>x[0]<=60).sort((x,y)=>x[0]-y[0]).slice(0,3);
  $("#dup").innerHTML=near.length?`<div class="note"><b>Already saved near here.</b> If it's the same site, open it and add a visit.${near.map(([m,i])=>`<a class="same" href="#item/${encodeURIComponent(i.key)}">${esc(nameOf(i))}<small>${far(m)} away${who(i)?", by "+esc(who(i)):""}</small>${dropped(i)?`<b class="late">Not required${whyNot(i)?": "+esc(whyNot(i)):""}</b>`:""}</a>`).join("")}</div>`:""}
}
async function record(){
 const me=form,b=$("#rec"),msg=$("#recMsg");
 if(me.recorder?.state==="recording")return me.recorder.stop();
 let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true})}catch{return msg.textContent="Allow the microphone to record."}
 const parts=[],r=me.recorder=new MediaRecorder(s);r.ondataavailable=e=>parts.push(e.data);
 r.onstop=()=>{s.getTracks().forEach(t=>t.stop());if(!me.alive)return;me.voice=new Blob(parts,{type:r.mimeType});me.voiceURL="";b.textContent="Record again";msg.textContent="";$("#recPlay").hidden=false;$("#recPlay").src=URL.createObjectURL(me.voice)};
 r.start();b.textContent="Stop";msg.textContent="Recording…";
}
async function smaller(file,size=1280){try{const b=await createImageBitmap(file),k=Math.min(1,size/Math.max(b.width,b.height)),c=document.createElement("canvas");c.width=b.width*k;c.height=b.height*k;c.getContext("2d").drawImage(b,0,0,c.width,c.height);return await new Promise((ok,no)=>c.toBlob(x=>x?ok(x):no(),"image/jpeg",.8))}catch{throw Object.assign(new Error("photo"),{photo:true})}}
// Asks the server for a one-time place, then sends the file straight there. Photos also get a small copy for lists.
async function sendFile(blob,at){const r=at||await call({action:"uploadUrl",kind:blob.type});if(r?.status!=="success")throw Object.assign(new Error("upload"),{bad:true});
 const q=await fetch(r.url,{method:"PUT",headers:{"content-type":blob.type.split(";")[0]},body:blob,signal:limit(120)});if(!q.ok)throw Object.assign(new Error("upload"),{bad:q.status>=400&&q.status<500&&q.status!==429&&q.status!==408});return r.path}
async function upload(kind,blob){if(DEMO){await sleep(500);if(demoOff||!navigator.onLine)throw new Error("offline");return ""}
 if(kind!=="image")return sendFile(blob);
 const big=await call({action:"uploadUrl",kind:"image/jpeg"});if(big?.status!=="success")throw Object.assign(new Error("upload"),{bad:true});
 await sendFile(await smaller(blob,240),{status:"success",url:big.smallUrl});return sendFile(blob,big)}
async function save(f){
 const me=form,v=values(f),err=$("#saveErr"),btn=$(".primary",f);if(btn.disabled)return;err.textContent="";let first=null;
 for(const x of me.def.main.filter(x=>(x.need||x.check)&&!(me.it&&v[x.id]===me.base[x.id]))){const good=x.test?x.test(v[x.id]):x.check?!v[x.id]||mobile(v[x.id]):v[x.id];const w=$(`[data-field=${x.id}]`);w.classList.toggle("bad",!good);$(".err",w).textContent=good?"":x.need||x.check;$("#"+x.id).setAttribute("aria-invalid",!good);if(!good)first??=$("#"+x.id)}
 const met={name:v.metName||"",phone:v.metPhone||"",work:v.metWork||""},hasMet=isContact((v.metWho||[])[0])&&!!(met.name||met.phone);for(const k of [...MET,...VISIT])delete v[k];
 if(hasMet&&met.phone&&!mobile(met.phone)){const w=$("[data-field=metPhone]");w.classList.add("bad");$(".err",w).textContent="Enter a 10-digit mobile number, or leave it empty";first??=$("#metPhone")}
 const known=hasMet&&knownVendor(met.phone);if(known&&!v.staffDetails1)v.staffDetails1=[nameOf(known),tel(known)].join(", ");
 if(first){first.closest("details")?.setAttribute("open","");first.focus();first.scrollIntoView({block:"center"});return}
 if(me.recorder?.state==="recording"){err.textContent="Stop the voice recording first.";return}
 if(!me.it&&!me.photo&&!me.voice){const need={lead:["clientName","propertyName","whatsapp","remarks"],vendor:["vendorName","phone"]}[me.type];if(need&&!hasMet&&!need.some(k=>v[k])){err.textContent=me.type==="lead"?"Add a photo, a name or a remark first, so you can recognise this site later.":"Add a photo, a name or a phone number first.";return}}
 if(me.def.plan){if(v.mapLink)v.mapLink=gmap(v.mapLink);if(v.meetWith===v.meetBy)v.meetWith="";const p=mapPoint(v.mapLink||"");if(p&&v.mapLink!==me.base?.mapLink)[me.lat,me.lng]=p}
 if(!me.it&&!me.def.plan&&!me.lat&&!me.okNoLoc){me.okNoLoc=true;err.textContent="No location yet, so this won't show on the map. Tap Save again to save it anyway.";return}
 const changes={},visit=me.it?readVisit(me.it):null;if(visit===false)return;
 if(me.it){const s=x=>Array.isArray(x)?x.join(", "):x;for(const k in v)if(s(v[k])!==s(me.base[k]))changes[k]=k==="whatsapp"||(k==="phone"&&/vendor|meeting/.test(me.type))?mobile(v[k]):s(v[k]);
  if(me.lat)Object.assign(changes,{lat:me.lat,lng:me.lng},me.address?{address:me.address}:{});
  if(!Object.keys(changes).length&&!me.photo&&!me.voice&&!(hasMet&&!known)&&!visit){err.textContent="Nothing has changed yet.";return}}
 const label=btn.textContent;btn.disabled=true;btn.textContent="Saving…";
 const saveMet=async(ref,lead)=>{if(!hasMet||known||me.metSaved)return;const id=newId(PREFIX.vendor),by=store.get("me"),ad=lead.address||"";
  await enqueue({id,by,body:{action:"saveItem",id,at:Date.now(),by,type:"vendor",vendorName:met.name,phone:mobile(met.phone),vendorType:met.work,siteName:lead.propertyName||lead.clientName||String(ad).split(",").slice(0,2).join(","),siteRef:ref,address:ad,lat:lead.lat||"",lng:lead.lng||"",capturedBy:by}});me.metSaved=true};
 if(!me.it)try{
  const flat=Object.fromEntries(Object.entries(v).map(([k,x])=>[k,Array.isArray(x)?x.join(", "):x])),id=me.newId??=newId(PREFIX[me.type]),by=store.get("me");
  for(const k of ["whatsapp",...(/vendor|meeting/.test(me.type)?["phone"]:[])])if(flat[k])flat[k]=mobile(flat[k]);
  const body={...flat,action:"saveItem",id,at:Date.now(),by,type:me.type,...(me.def.plan?{}:{address:me.address}),lat:me.lat,lng:me.lng,[OWNER[me.type]]:by,...(me.site?{siteRef:me.site}:{})},q={id,by,body};
  if(me.type==="lead")setPartner(flat.marketing2);
  if(me.photo)q.photo=await smaller(me.photo);if(me.voice)q.voice=me.voice;
  if(me.type==="lead")await saveMet(id,body);await enqueue(q);navigator.storage?.persist?.().catch(()=>{});store.set("draft."+me.type,null);
  if(form===me){stopForm();drawDone(byKey("q"+id),hasMet&&(known?nameOf(known)+" was already in Vendors, so they are noted on this lead.":(met.name||"Your contact")+" is saved in Vendors too."))}return;
 }catch(x){if(me.alive){btn.disabled=false;btn.textContent=label;err.textContent=x?.photo?"This photo can't be opened. Please take or choose another one.":"Not saved. This phone's storage may be full or in private mode. Your details are still here."}return}
 try{
  if(me.photo&&!me.photoURL){btn.textContent="Uploading photo…";me.photoURL=await upload("image",await smaller(me.photo))}
  if(me.voice&&!me.voiceURL){btn.textContent="Uploading voice note…";me.voiceURL=await upload("voice",me.voice)}
  btn.textContent="Saving…";if(me.photoURL)changes.photoURL=me.photoURL;if(me.voiceURL)changes.voiceURL=me.voiceURL;
  if(Object.keys(changes).length){const r=await call({action:"editItem",type:me.type,ref:me.it.ref,by:store.get("me"),changes});if(r?.status!=="success")throw new Error("save")}
  if(me.type==="lead")await saveMet(linkOf(me.it),{...me.it.f,...changes,lat:me.lat||me.it.lat,lng:me.lng||me.it.lng});
  if(Object.keys(changes).length||hasMet)await load(true);if(form!==me)return;
  if(visit){const id=newId("FUP"),by=store.get("me");setPartner(visit.with);await enqueue({id,by,body:toServer({action:"followUp",id,ref:me.it.ref,by,...visit})});if(form!==me)return;$("#evForm").hidden=true}      // hidden, so trying again can't add it twice
  location.hash="#item/"+encodeURIComponent(me.it.key);
 }catch(x){if(me.alive){btn.disabled=false;btn.textContent=label;err.textContent=x?.photo?"This photo can't be opened. Please take or choose another one.":"Not saved. Editing needs internet. Your changes are still here, so try again when the signal is back."}}
}
function drawDone(i,also){document.body.dataset.view="list";panel.scrollTop=0;const k=encodeURIComponent(i.key),miss=missing(i),m=num(i);
 panel.innerHTML=`<div class="done">${ICON.ok}<h1>${KIND[i.type]} saved</h1><p>${esc(nameOf(i))}${DEMO?" (practice only)":""}</p><p id="sent" data-id="${esc(i.leadID)}" role="status"></p>${also?`<p>${esc(also)}</p>`:""}${miss.length?`<p>Still needs a ${miss.join(" and a ")}. It's in Today, under Details missing.</p>`:""}
 <div class="stack">${m?`<a class="primary green" href="#msg/${k}">Send a WhatsApp message</a>`:""}${i.type==="lead"?`<a class="plain" href="#add/vendor/${encodeURIComponent(i.leadID)}">Add a vendor from this site</a><a class="plain" href="#item/${k}">Open it, or set the next call</a>`:""}<button class="plain" type="button" id="another">Add another ${KIND[i.type].toLowerCase()}</button><a class="plain" href="#today">Go to Today</a></div></div>`;
 drawWait();$("#another").onclick=()=>{if(location.hash==="#add/"+i.type){document.body.dataset.view="form";drawForm(i.type)}else location.hash="#add/"+i.type}}

/* ---------- map ---------- */
const tiles=()=>L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"});
const pinIcon=(t,off)=>L.divIcon({className:"",html:`<div class="pin ${KIND[t]?t:"lead"} ${off?"off":""}"></div>`,iconSize:[30,30],iconAnchor:[15,34]});
const map=L.map("map",{zoomControl:false}).setView([13.2437,77.7123],12);tiles().addTo(map);L.control.zoom({position:"topright"}).addTo(map);
const group=L.markerClusterGroup({showCoverageOnHover:false,disableClusteringAtZoom:16}).addTo(map);let fitted=false,meDot;
function drawPins(){group.clearLayers();for(const i of shown())if(hasLoc(i))group.addLayer(L.marker([+i.lat,+i.lng],{icon:pinIcon(i.type,dropped(i)),title:(dropped(i)?"Not required: ":"")+(i.title||""),alt:`${dropped(i)?"Not required. ":""}${KIND[i.type]}: ${i.title||""}`}).on("click",()=>location.hash="#item/"+encodeURIComponent(i.key)));fit()}
function fit(){if(!fitted&&$("#map").offsetWidth&&group.getLayers().length){map.fitBounds(group.getBounds(),{padding:[40,40],maxZoom:15});fitted=true}}
$("#locate").onclick=e=>{const b=e.currentTarget;b.textContent="Finding…";navigator.geolocation.getCurrentPosition(p=>{const c=[p.coords.latitude,p.coords.longitude];meDot?.remove();meDot=L.circleMarker(c,{radius:9,color:"#fff",weight:3,fillColor:"#1d5fc4",fillOpacity:1}).addTo(map);map.setView(c,16);b.textContent="My location"},()=>{b.textContent="Location is off";setTimeout(()=>b.textContent="My location",2500)},{enableHighAccuracy:true,timeout:15000})};

/* ---------- pages ---------- */
function route(){
 const [a,b,c]=(location.hash.slice(1)||"today").split("/");const view=a==="map"?"map":(a==="add"||a==="edit")&&b?"form":"list";
 if(view==="form"&&form?.id===(a==="edit"?"edit/"+decodeURIComponent(b):b+(c?"/"+decodeURIComponent(c):"")))return;
 if(view!=="form")stopForm();
 document.body.dataset.view=view;$$("[data-tab]").forEach(t=>{const on=t.dataset.tab===(a==="item"||a==="msg"?"list":a==="near"?"today":a==="deleted"||a==="admin"?"summary":a);on?t.setAttribute("aria-current","page"):t.removeAttribute("aria-current")});
 if(a==="edit"){const x=byKey(decodeURIComponent(b));if(x)drawForm(x.type,x);else if(state==="loading"){document.body.dataset.view="list";drawList()}else location.replace("#list")}else if(a==="add"&&b)drawForm(b,null,c&&decodeURIComponent(c));else if(a==="near")drawNear();else if(a==="msg")drawMsg(b);else if(a==="deleted")drawDeleted();else if(a==="admin")drawAdmin();else if(a==="add")drawPick();else if(a==="item")drawItem(b);else if(a==="list")drawList();else if(a==="summary")drawSummary();else if(a==="map"){}else{drawToday();addInstall(panel)}
 if(a!=="list")panel.scrollTop=0;map.invalidateSize();fit();
}
const scrolls={};
addEventListener("hashchange",e=>{const page=u=>(new URL(u).hash.slice(1)||"today").split("/")[0],a=page(e.oldURL),b=page(e.newURL);
 if(PLACES[a]&&a!=="map")scrolls[a]=panel.scrollTop;if(PLACES[a]&&b==="item")from=a;route();if(PLACES[b]&&/^(item|msg|edit|map)$/.test(a))panel.scrollTop=scrolls[b]||0});
$("#demoTag").hidden=!DEMO;drawMe();
if("serviceWorker" in navigator&&(!DEMO||/[?&]sw\b/.test(location.search)))navigator.serviceWorker.register("sw.js").catch(()=>{});
(async()=>{
 try{queue=(await keep.all("queue")).sort((a,b)=>a.body.at-b.body.at);const k=!DEMO&&await keep.get("kv","list");if(k&&store.get("token")){({raw,stamp,files={}}=k);TEAM=k.team||TEAM;state="ready"}}catch{}
 if(!store.get("me")||!store.get("token"))await signIn();
 if(state==="ready"||queue.length)merge();
 if(state==="ready")route();
 await load(state==="ready");if(queue.length)sync();
})();
