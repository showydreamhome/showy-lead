"use strict";
/* Vendors, quotations, materials, WhatsApp reminders and emergency help. Uses the helpers in work.js.
   Prices reach this phone only for admins and the people an admin chose; the server decides that. */
const MATERIAL={Laminate:"laminate",Paint:"paint","Tiles and stone":"tiles",Lights:"lights",Handles:"handles",Fabric:"fabric",Bathroom:"bathroom",Other:"samples"};
const vendor=id=>D.vendors.find(v=>v.id===id),rupees=n=>"₹"+Number(n).toLocaleString("en-IN",{maximumFractionDigits:2});
const waTo=(phone,text)=>{const m=mobile(phone);return `https://wa.me/${m?"91"+m:""}?text=${encodeURIComponent(text)}`};
const phoneOf=id=>D.people.find(p=>p.id===id)?.phone||"";
const PHONE=svg('<path d="M5 4h4l1.500 4.500L8 10.500a12 12 0 0 0 5.500 5.500l2-2.500L20 15v4a1.500 1.500 0 0 1-1.500 1.500C10.500 20.500 3.500 13.500 3.500 5.500A1.500 1.500 0 0 1 5 4z"/>'),CHAT=svg('<path d="M4 20l1.300-4A8 8 0 1 1 8.500 19z"/>');
const SWATCH=svg('<path d="M4 4h6v16H4zM10 9l5-5 5 5-10 10M14 20h6v-6"/>'),SHOP=svg('<path d="M4 9l1.500-5h13L20 9M4 9h16M5.500 9v11h13V9M10 20v-6h4v6"/>');
// Works that have a price but nothing chosen yet.
const toDecide=pid=>{const l=D.quotes.filter(q=>q.project===pid);return new Set(l.filter(q=>q.status==="new"&&!l.some(x=>x.work===q.work&&x.work&&x.status==="chosen")).map(q=>q.work)).size};
const callBar=(phone,text="")=>{const m=mobile(phone);return m?`<div class="tapbar"><a class="go" href="tel:+91${m}">${PHONE}Call</a><a class="ok" target="_blank" rel="noopener" href="${esc(waTo(m,text))}">${CHAT}WhatsApp</a></div>`:""};
const workPic=w=>pic(WORK[w]||"vendor");
const vendorPic=v=>pic(WORK[Object.keys(WORK).find(k=>v.service.toLowerCase().includes(k.toLowerCase()))]||"vendor");
const vendorCard=(v,edit)=>`<li class="vend1"><div class="open">${vendorPic(v)}<span class="txt"><strong>${esc(v.name)}</strong>${v.service?`<span>${esc(v.service)}</span>`:""}${v.company&&v.company!==v.name?`<span>${esc(v.company)}</span>`:""}${mobile(v.phone)?`<span>${esc(mobile(v.phone))}</span>`:""}${v.address?`<span>${esc(v.address)}</span>`:""}</span></div>${edit?`<a class="linkish" href="#vendor/${v.id}">Change</a>`:""}${callBar(v.phone)}</li>`;
// Photos or PDFs for a form. Gives back the chosen files, photos already made smaller.
const fileBox=(label,max=6)=>`<div class="field" data-files="${max}"><span class="flabel">${label}</span><div class="photo">${ICON.cam}<span>Take a photo or choose files</span><input type="file" accept="image/*,application/pdf" multiple aria-label="Take a photo or choose files"></div><div class="shots" hidden></div><p class="err" role="alert"></p></div>`;
function files(root){const box=$("[data-files]",root),max=+box.dataset.files,list=[],grid=$(".shots",box),err=$(".err",box);let busy=Promise.resolve();
 const show=()=>{grid.hidden=!list.length;grid.innerHTML=list.map((b,k)=>`<span class="${isPdf(b)?"pdf":""}">${isPdf(b)?ICON.plan+"PDF":`<img src="${preview(b)}" alt="File ${k+1}">`}<button type="button" data-k="${k}" aria-label="Remove file ${k+1}">×</button></span>`).join("");$$("button",grid).forEach(b=>b.onclick=()=>{list.splice(b.dataset.k,1);show()})};
 $("input",box).onchange=e=>{const l=[...e.target.files];e.target.value="";err.textContent="";busy=busy.then(async()=>{for(const x of l){if(list.length>=max){err.textContent=`Up to ${max} files at a time.`;break}
   if(x.type==="application/pdf"){if(x.size>10485760)err.textContent=`${x.name} is bigger than 10 MB. Take photos of it instead.`;else list.push(new Blob([x],{type:x.type}));continue}
   try{list.push(await smaller(x,1800))}catch{err.textContent="This file can't be opened. Choose a photo or a PDF."}}show()})};
 return {list,ready:()=>busy}}
const NOROOM="Not saved. This phone's storage may be full or in private mode. Your details are still here.";

/* ---------- inside a project: vendors and quotations ---------- */
const TAGS={chosen:["done","Chosen"],no:["stuck","Not chosen"],new:["high","To decide"]};
function vendorsBody(p){
 const on=D.vendors.filter(v=>v.projects.includes(p.id)),quotes=D.quotes.filter(q=>q.project===p.id),by={};
 for(const q of quotes)(by[q.work]??=[]).push(q);
 const card=(q,low)=>{const [c,t]=TAGS[q.status],mineNew=q.member===mineId()&&q.status==="new";return `<li class="quote ${q.status}"><div class="head"><b>${esc(q.vendorName)}</b><b class="amt">${rupees(q.amount)}</b></div><div class="tags"><span class="tag ${c}">${t}</span>${low?' <span class="tag use1">Lowest</span>':""}${q.waiting?' <span class="tag wait">Waiting to send</span>':""}</div>${q.note?`<p>${esc(q.note)}</p>`:""}${shots(q.files)}<small>${esc(q.by)}, ${esc(when(q.at))}${q.decidedBy?`. ${q.status==="chosen"?"Chosen":"Decided"} by ${esc(q.decidedBy)}`:""}</small>
  ${boss()&&!q.waiting&&p.active?`<div class="tapbar">${q.status==="chosen"?`<button type="button" class="no" data-pick="new" data-q="${q.id}">Undo</button>`:`<button type="button" class="ok" data-pick="chosen" data-q="${q.id}">${ICON.tick}Choose</button>${q.status==="no"?"":`<button type="button" class="no" data-pick="no" data-q="${q.id}">Not this one</button>`}`}</div>`:""}${(boss()||mineNew)&&!q.waiting?`<button type="button" class="linkish" data-rmq="${q.id}">Remove</button>`:""}</li>`};
 return `<p class="err" id="vErr" role="alert"></p><h2>Vendors on this project <b>${on.length||""}</b></h2>${on.length?`<ul class="rows vends">${on.map(v=>vendorCard(v)).join("")}</ul>`:`<div class="empty">${pic("vendor")}${D.prices?"No vendors chosen yet.":"No vendors yet. Your admin adds them here."}</div>`}
 ${D.prices&&p.active?`<a class="plain more link" href="#pick-vendors/${p.id}">Choose vendors</a>`:""}
 ${D.prices?`<h2>Quotations <b>${quotes.length||""}</b></h2><p class="hintline left">Only admins and people allowed to see prices can see these.</p>${quotes.length?Object.keys(by).sort().map(w=>{const l=by[w].sort((a,b)=>(b.status==="chosen")-(a.status==="chosen")||a.amount-b.amount),min=Math.min(...l.map(q=>+q.amount));return `<div class="qhead">${workPic(w)}<h3>${esc(w||"Other work")}</h3></div><ul class="hist">${l.map(q=>card(q,l.length>1&&+q.amount===min)).join("")}</ul>`}).join(""):`<div class="empty">${pic("quote")}No quotations yet. Add each vendor's price, then choose one.</div>`}`:""}`;
}
function materialCard(x,proj){
 const p=project(x.project),[c,t]=x.status==="approved"?["done","Approved, use this"]:x.status==="change"?["stuck","Change asked"]:["high","Waiting for approval"];
 return `<li class="mat ${x.status}"><div class="open">${pic(MATERIAL[x.kind]||"samples")}<span class="txt"><strong>${esc(x.name)}</strong><span>${esc([proj?p?.name:"",x.kind,x.place].filter(Boolean).join(" · "))}</span><span class="tags"><span class="tag ${c}">${t}</span>${x.waiting?' <span class="tag wait">Waiting to send</span>':""}</span></span></div>${x.note?`<p>${esc(x.note)}</p>`:""}${x.answer?`<p><b>${esc(x.decidedBy)}:</b> ${esc(x.answer)}</p>`:""}${shots(x.files)}<small>${esc(x.by)}, ${esc(when(x.at))}</small>
 ${boss()&&x.status!=="approved"&&!x.waiting&&p?.active?`<div class="tapbar"><button type="button" class="ok" data-mok="${x.id}">${ICON.tick}Approve</button><button type="button" class="no" data-mno="${x.id}">${ICON.hand}Ask for change</button></div><div class="ans"></div>`:""}${!proj&&!x.waiting&&(boss()||(x.member===mineId()&&x.status!=="approved"))?`<button type="button" class="linkish" data-rmm="${x.id}">Remove</button>`:""}</li>`}
const matsToApprove=()=>boss()?D.materials.filter(x=>x.status==="waiting"&&project(x.project)?.active):[];
function materialsBody(p){
 const l=D.materials.filter(x=>x.project===p.id),part=(h,x)=>x.length?`<h2>${h} <b>${x.length}</b></h2><ul class="hist mats">${x.map(m=>materialCard(m)).join("")}</ul>`:"";
 return `<p class="err" id="vErr" role="alert"></p>${part("Waiting for approval",l.filter(x=>x.status==="waiting"))}${part("Change asked",l.filter(x=>x.status==="change"))}${part("Use these",l.filter(x=>x.status==="approved"))||(l.length?"":`<div class="empty">${pic("samples")}${D.designs?"No materials yet. Add the laminate, paint and fittings for this project.":"No approved materials yet. They show here once your admin approves them."}</div>`)}`;
}
// The buttons on quotation and material cards. A second tap confirms a removal.
function wireMore(again){
 const err=()=>$("#vErr")||$(".err",panel)||document.createElement("p"),go=async(b,body,msg)=>{if(await ask(b,body,err())){await load(true);again();said(msg)}};
 $$("[data-pick]",panel).forEach(b=>b.onclick=()=>go(b,{action:"decideQuote",ref:b.dataset.q,pick:b.dataset.pick},{chosen:"Chosen. The team can call this vendor now.",no:"Marked as not chosen",new:"Not decided yet"}[b.dataset.pick]));
 $$("[data-rmq],[data-rmm]",panel).forEach(b=>b.onclick=()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to remove";return}go(b,b.dataset.rmq?{action:"removeQuote",ref:b.dataset.rmq}:{action:"removeMaterial",ref:b.dataset.rmm},"Removed")});
 $$("[data-mok]",panel).forEach(b=>b.onclick=()=>go(b,{action:"decideMaterial",ref:b.dataset.mok,ok:true},"Approved. The site can see it now."));
 $$("[data-mno]",panel).forEach(b=>b.onclick=()=>{const a=$(".ans",b.closest("li"));a.innerHTML=`<form novalidate><div class="field"><label for="mAns">What should change?</label><textarea id="mAns" maxlength="1000" data-mic></textarea></div><p class="err" role="alert"></p><button class="primary">Send back</button></form>`;mics(a);const f=$("form",a);f.scrollIntoView({block:"center"});
  f.onsubmit=async e=>{e.preventDefault();const n=$("#mAns").value.trim();if(!n)return $(".err",f).textContent="Say what should change.";if(await ask($(".primary",f),{action:"decideMaterial",ref:b.dataset.mno,ok:false,note:n},$(".err",f))){await load(true);again();said("Sent back for a change")}}});
}
function drawPickVendors(pid){
 const p=project(pid);if(!p||p.general||!D.prices)return location.replace("#projects");
 const l=D.vendors;panel.innerHTML=`${back("#project/"+pid+"/vendors",esc(p.name))}<h1>Choose vendors</h1><p class="lead">The team on this project can call the vendors you tick.</p>${l.length?`<div class="tiles">${l.map(v=>`<label class="tile"><input type="checkbox" value="${v.id}" ${v.projects.includes(pid)?"checked":""}><span>${vendorPic(v)}<b>${esc(v.name)}</b><small>${esc(v.service)}</small></span></label>`).join("")}</div>`:`<div class="empty">${pic("vendor")}No vendors saved yet.</div>`}<p class="err" role="alert"></p><a class="plain more link" href="#vendor/new/${pid}">New vendor</a>`;
 $$(".tile input",panel).forEach(i=>i.onchange=async()=>{const on=i.checked,err=$(".err",panel);i.disabled=true;err.textContent="";try{const r=await call({action:"linkVendor",ref:pid,vendor:i.value,on});if(r?.status!=="success")throw 0;const v=base.vendors.find(v=>v.id===i.value);v.projects=v.projects.filter(x=>x!==pid);if(on)v.projects.push(pid);merge();said(on?"Added to this project":"Taken off this project")}catch{i.checked=!on;err.textContent="Not saved. This needs internet. Please try again."}i.disabled=false})}

/* ---------- every vendor, saved once ---------- */
function drawVendors(){
 if(!D.prices)return location.replace("#projects");
 panel.innerHTML=`${back("#projects","Projects")}<h1>Vendors</h1>${D.vendors.length>7?'<input class="search" id="vFind" type="search" placeholder="Search name or work" aria-label="Search vendors">':""}<ul class="rows vends">${D.vendors.map(v=>vendorCard(v,true)).join("")}</ul>${D.vendors.length?"":`<div class="empty">${pic("vendor")}No vendors yet. Save each one once, then choose them in any project.</div>`}<div class="actbar one"><a href="#vendor/new">${ICON.plus}New vendor</a></div>`;
 const s=$("#vFind");if(s)s.oninput=()=>{const q=s.value.trim().toLowerCase();$$(".vend1",panel).forEach((li,k)=>{const v=D.vendors[k];li.hidden=!!q&&!`${v.name} ${v.company} ${v.service}`.toLowerCase().includes(q)})}}
function drawVendorForm(id,pid){
 if(!D.prices)return location.replace("#projects");const v=id==="new"?null:vendor(id);if(id!=="new"&&!v)return location.replace("#vendors");
 const c=v||{name:"",company:"",phone:"",service:"",address:"",note:""},newId=v?.id||uid(),words=c.service.split(",").map(x=>x.trim()).filter(Boolean),has=k=>words.some(w=>w.toLowerCase()===k.toLowerCase()),rest=words.filter(w=>!Object.keys(WORK).some(k=>k.toLowerCase()===w.toLowerCase())).join(", ");
 const text=(n,l,o="",h="")=>`<div class="field"><label for="v_${n}">${l}</label><input id="v_${n}" name="${n}" autocomplete="off" value="${esc(c[n])}" ${o}>${h?`<small>${h}</small>`:""}</div>`,to=pid?"#project/"+pid+"/vendors":"#vendors";
 panel.innerHTML=`${back(to,pid?"Project":"Vendors")}<h1>${v?"Change vendor":"New vendor"}</h1><form class="f" novalidate>${text("name","Name",'maxlength="80"')}${text("phone","Phone",'type="tel" inputmode="tel" maxlength="20"')}
 <fieldset class="field"><legend>What work do they do?</legend><div class="tiles">${Object.keys(WORK).map(k=>`<label class="tile"><input type="checkbox" name="svc" value="${esc(k)}" ${has(k)?"checked":""}><span>${pic(WORK[k])}<b>${k}</b></span></label>`).join("")}</div></fieldset>
 <div class="field"><label for="v_rest">Other work or material <span class="opt">if needed</span></label><input id="v_rest" maxlength="120" autocomplete="off" value="${esc(rest)}"></div>${text("company","Shop or company",'maxlength="120"')}${text("address","Address",'maxlength="300"')}
 <div class="field"><label for="v_note">Notes <span class="opt">only people who can see prices read this</span></label><textarea id="v_note" maxlength="2000">${esc(c.note)}</textarea></div>
 ${v&&boss()?'<button type="button" class="plain more danger" id="vDel">Remove this vendor</button>':""}<div class="savebar"><p class="err" id="saveErr" role="alert"></p><button class="primary">${v?"Save changes":"Save vendor"}</button></div></form>`;
 const f=$("form",panel),err=$("#saveErr"),btn=$(".primary",f),g=n=>$("#v_"+n).value.trim();
 f.onsubmit=async e=>{e.preventDefault();if(!g("name")){err.textContent="Enter the vendor's name.";return $("#v_name").focus()}if(g("phone")&&!mobile(g("phone"))&&g("phone")!==c.phone){err.textContent="Enter a 10-digit mobile number, or leave it empty.";return $("#v_phone").focus()}
  const service=[...$$("[name=svc]:checked",f).map(x=>x.value),g("rest")].filter(Boolean).join(", ");
  if(!await ask(btn,{action:"saveVendor",id:newId,name:g("name"),phone:mobile(g("phone"))||g("phone"),company:g("company"),address:g("address"),note:$("#v_note").value.trim(),service},err))return;
  if(pid&&!v)await call({action:"linkVendor",ref:pid,vendor:newId,on:true}).catch(()=>{});await load(true);location.hash=to;said(v?"Vendor changed":"Vendor saved")};
 const d=$("#vDel");if(d)d.onclick=async()=>{if(!d.dataset.sure){d.dataset.sure=1;d.textContent="Tap again to remove from every project";return}if(await ask(d,{action:"removeVendor",ref:v.id},err,"Removing…")){await load(true);location.hash="#vendors";said("Vendor removed")}}}

/* ---------- add a quotation, add a material: both also work without internet ---------- */
function drawQuoteForm(pid){
 const p=project(pid);if(!p||p.general||!p.active||!D.prices)return location.replace("#projects");const newV=uid(),vs=[...D.vendors].sort((a,b)=>b.projects.includes(pid)-a.projects.includes(pid));
 panel.innerHTML=`${back("#project/"+pid+"/vendors",esc(p.name))}<div class="titled">${pic("quote","badge")}<h1>Add a quotation</h1></div><form class="f" novalidate><fieldset class="field"><legend>For which work?</legend>${tiles("work",[...Object.keys(WORK).map(k=>[k,k,pic(WORK[k])]),["","Other",pic("samples")]],null)}</fieldset>
 ${vs.length?choice("vendor","From which vendor?",[...vs.map(v=>[v.id,v.name,vendorPic(v)]),["new","New vendor",pic("vendor")]],""):'<input type="hidden" name="vendor" value="new">'}
 <div id="newV" ${vs.length?"hidden":""}><div class="field"><label for="qName">Vendor's name</label><input id="qName" maxlength="80" autocomplete="off"></div><div class="field"><label for="qPhone">Vendor's phone</label><input id="qPhone" type="tel" inputmode="tel" maxlength="20" autocomplete="off"></div></div>
 <div class="field"><label for="qAmt">Total price in rupees</label><input id="qAmt" inputmode="decimal" autocomplete="off" maxlength="15"><small id="qSay" role="status"></small></div>
 ${fileBox("Quotation photo or PDF")}<div class="field"><label for="qNote">Notes <span class="opt">GST, delivery, days needed</span></label><textarea id="qNote" maxlength="2000" data-mic></textarea></div>
 <div class="savebar"><p class="err" id="saveErr" role="alert"></p><button class="primary">Save quotation</button></div></form>`;
 const f=$("form",panel),fl=files(f),err=$("#saveErr"),btn=$(".primary",f),amt=()=>$("#qAmt").value.replace(/[₹,\s]/g,"");
 f.onchange=()=>{$("#newV").hidden=val(f,"vendor")!=="new"};$("#qAmt").oninput=()=>{const n=amt();$("#qSay").textContent=/^\d{1,9}(\.\d{1,2})?$/.test(n)&&+n?rupees(n):""};
 f.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;err.textContent="";const v=val(f,"vendor"),n=amt(),name=$("#qName").value.trim().replace(/\s+/g," "),phone=$("#qPhone").value.trim(),no=(m,el)=>{err.textContent=m;el?.focus();el?.scrollIntoView({block:"center"})};
  if(!$("[name=work]:checked",f))return no("Tap the kind of work.",$("[name=work]",f));if(!v)return no("Choose the vendor.",$("[name=vendor]",f));if(v==="new"&&!name)return no("Enter the vendor's name.",$("#qName"));if(v==="new"&&phone&&!mobile(phone))return no("Enter a 10-digit mobile number, or leave it empty.",$("#qPhone"));
  if(!/^\d{1,9}(\.\d{1,2})?$/.test(n)||!+n)return no("Enter the price, like 45000.",$("#qAmt"));btn.disabled=true;await fl.ready();
  try{await enqueue({action:"addQuote",id:uid(),ref:pid,vendor:v==="new"?newV:v,...(v==="new"?{name,phone:mobile(phone)}:{}),work:val(f,"work"),amount:n,note:$("#qNote").value.trim()},{photos:fl.list});location.hash="#project/"+pid+"/vendors";said("Quotation saved")}catch{btn.disabled=false;err.textContent=NOROOM}}}
function drawMaterialForm(pid){
 const p=project(pid);if(!p||p.general||!p.active||!D.designs)return location.replace("#projects");
 panel.innerHTML=`${back("#project/"+pid+"/materials",esc(p.name))}<h1>Add a material</h1><form class="f" novalidate><fieldset class="field"><legend>What is it?</legend>${tiles("kind",Object.keys(MATERIAL).map(k=>[k,k,pic(MATERIAL[k])]),null)}</fieldset>
 <div class="field"><label for="mName">Name, brand or code</label><input id="mName" maxlength="120" autocomplete="off" data-mic></div>
 <div class="field"><label for="mPlace">Where will it be used?</label><input id="mPlace" maxlength="120" autocomplete="off"><div class="chips" style="margin-top:10px">${["Kitchen","Living room","Master bedroom","Wardrobe","Bathroom","Pooja room"].map(n=>`<button type="button" class="plain" data-place="${n}">${n}</button>`).join("")}</div></div>
 ${fileBox("Photo of the sample")}<div class="field"><label for="mNote">Notes <span class="opt">if needed</span></label><textarea id="mNote" maxlength="2000" data-mic></textarea></div>
 <div class="savebar"><p class="err" id="saveErr" role="alert"></p><button class="primary">${boss()?"Save as approved":"Send for approval"}</button></div></form>`;
 const f=$("form",panel),fl=files(f),err=$("#saveErr"),btn=$(".primary",f);$$("[data-place]",f).forEach(b=>b.onclick=()=>{$("#mPlace").value=b.dataset.place});
 f.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;err.textContent="";const kind=val(f,"kind"),name=$("#mName").value.trim().replace(/\s+/g," ");if(!$("[name=kind]:checked",f))return err.textContent="Tap a picture to say what it is.";if(!name){err.textContent="Write its name, brand or code.";return $("#mName").focus()}btn.disabled=true;await fl.ready();
  try{await enqueue({action:"addMaterial",id:uid(),ref:pid,kind,name,place:$("#mPlace").value.trim(),note:$("#mNote").value.trim()},{photos:fl.list});location.hash="#project/"+pid+"/materials";said(boss()?"Saved. The site can see it now.":"Sent for approval")}catch{btn.disabled=false;err.textContent=NOROOM}}}

/* ---------- WhatsApp reminders: the message is ready, the admin presses send in WhatsApp ---------- */
const isMorning=()=>new Date().getHours()<14;
function reminder(p,early){
 const open=D.tasks.filter(t=>t.to===p.id&&!isDone(t)).sort(order),today=inDays(0),l=open.filter(t=>isLate(t)||t.due===today||t.status==="in_progress"),show=l.length?l:open.slice(0,5),line=(t,k)=>`${k+1}. ${t.title} (${project(t.project)?.name||""})${isLate(t)?", late":t.due===today&&t.time?", "+clock(t.time):""}`;
 return {open,today:l,text:early?`Good morning ${p.name.split(" ")[0]}. ${l.length?"Your work for today:":"Your next work:"}\n${show.map(line).join("\n")}\n\nTap Start when you begin:\n${HOME}`:`Hello ${p.name.split(" ")[0]}. Please update your work before you leave:\n${show.map(line).join("\n")}\n\nTap Done or Need help, and add a photo:\n${HOME}`}}
function drawReminders(which){
 if(!boss())return location.replace("#work");if(which==="auto")return drawAuto();const early=which?which==="morning":isMorning(),kind=early?"morning":"evening",all=team().filter(p=>p.id!==mineId()).map(p=>({p,...reminder(p,early)})),busy=all.filter(x=>x.open.length).sort((a,b)=>b.today.length-a.today.length||(a.p.name<b.p.name?-1:1)),free=all.filter(x=>!x.open.length);
 const key="sent."+kind,saved=JSON.parse(store.get(key)||"{}"),sent=new Set(saved.day===inDays(0)?saved.ids:[]);
 const group=`${early?"Good morning team. Work for today:":"Hello team. Please update your work before you leave:"}\n${busy.map(x=>`\n*${x.p.name}*\n${(x.today.length?x.today:x.open.slice(0,2)).map(t=>"• "+t.title).join("\n")}`).join("\n")}\n\n${HOME}`;
 panel.innerHTML=`${back("#work","Tasks")}<h1>WhatsApp reminders</h1>${remSeg(early?"morning":"evening")}
 <div class="titled">${pic(early?"morning":"evening","badge")}<p>Tap a name. WhatsApp opens with the message ready, and you press send there.</p></div>
 ${busy.length?`<ul class="rows rem">${busy.map(x=>`<li class="${sent.has(x.p.id)?"was":""}"><a class="open" target="_blank" rel="noopener" data-to="${x.p.id}" href="${esc(waTo(x.p.phone,x.text))}">${face1(x.p.name)}<span class="txt"><strong>${esc(x.p.name)}</strong><span>${x.today.length?count(x.today.length,"task")+" for today":count(x.open.length,"open task")+", none for today"}</span>${mobile(x.p.phone)?"":'<span class="late">No phone number yet</span>'}</span><span class="wa">${sent.has(x.p.id)?ICON.tick:CHAT}</span></a></li>`).join("")}</ul><a class="plain more link" target="_blank" rel="noopener" href="${esc(waShare(group))}">Send one message to a group</a>`:`<div class="empty">${pic("rest")}Nobody has open tasks.</div>`}
 ${free.length?`<h2>No work given <b>${free.length}</b></h2><ul class="rows">${free.map(x=>`<li><a class="open" href="#add//${x.p.id}">${face1(x.p.name)}<span class="txt"><strong>${esc(x.p.name)}</strong><span>Tap to give a task</span></span></a></li>`).join("")}</ul>`:""}`;
 $$("[data-to]",panel).forEach(a=>a.addEventListener("click",()=>{sent.add(a.dataset.to);store.set(key,JSON.stringify({day:inDays(0),ids:[...sent]}));a.parentElement.classList.add("was");$(".wa",a).innerHTML=ICON.tick}));
}

/* ---------- automatic reminders: the server sends them by itself at the set times ---------- */
const remSeg=k=>`<div class="seg">${[["morning","Morning"],["evening","Evening"],["auto","Automatic"]].map(([x,l])=>`<a href="#reminders/${x}" ${x===k?'aria-current="page"':""}>${l}</a>`).join("")}</div>`;
const AUTO={today:["morning","Pending work","Each person, their open work"],late:["waiting","Late work","Each person, their late work"],mark:["attendance","Attendance not marked","HR only"],absent:["no-workers","Absent without permission","The person marked Absent. Not for Leave"],evening:["evening","No update today","People who have not updated their work"],boss:["team-hr","Day's summary","Admins: late, need help, absent"]};
const AUTOSAY={practice:["","Practice, not sent"],sent:["done","Sent"],failed:["stuck","Not sent"],sending:["high","Not sure it was sent"]};
const autoTimes=Array.from({length:25},(_,k)=>`${String(8+(k>>1)).padStart(2,"0")}:${k%2?"30":"00"}`),autoWeek=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
function drawAuto(){
 const here=location.hash;panel.innerHTML=`${back("#work","Tasks")}<h1>WhatsApp reminders</h1>${remSeg("auto")}<div id="auto"><p class="empty">Loading…</p></div>`;const box=$("#auto");let A,busy=false,open=new Set();
 const fail=()=>{if(location.hash===here)box.innerHTML='<div class="empty">Automatic reminders need internet. Check it and open this again.</div>'};
 const save=async more=>{if(busy)return;busy=true;const body={action:"saveAuto",live:A.live,rules:A.rules,off:A.off,people:{},...more};$$("input,select,button",box).forEach(x=>x.disabled=true);
  try{const r=await call(body);if(r?.status!=="success")throw 0;A=r;if(location.hash===here){draw();$("#autoS").textContent="Saved"}}catch{if(location.hash===here){draw();$("#autoE").textContent="Not saved. Check the internet and try again."}}busy=false};
 const draw=()=>{const on=A.people.filter(p=>p.wa&&p.phone),can=A.people.filter(p=>p.phone&&!p.wa),next=A.next.filter(n=>on.some(p=>p.id===n.member)&&A.rules[n.kind].on),days=[...new Set(A.log.map(x=>x.day))],offNow=A.off.includes(A.dayOff);
  box.innerHTML=`<div class="card autoc ${A.live?"on":""}"><label class="switch"><span><b>${A.live?"Automatic reminders are on":"Automatic reminders are off"}</b><small>${A.live?`${count(on.length,"person","people")} will get them`:"Nothing is sent by itself"}</small></span><input type="checkbox" id="aLive" ${A.live?"checked":""}></label></div>
  ${A.connected?"":'<p class="note autop"><b>Practice only.</b> Showy\'s WhatsApp number is not connected yet, so messages are listed below but nobody receives them.</p>'}
  <p class="err" id="autoE" role="alert"></p><p class="hintline" id="autoS" role="status"></p>
  <h2>What to send</h2><ul class="rows autor">${Object.entries(AUTO).map(([k,[img,h,t]])=>`<li><label class="switch">${pic(img)}<span><b>${h}</b><small>${t}</small></span><input type="checkbox" data-on="${k}" ${A.rules[k].on?"checked":""}></label>${A.rules[k].on?`<div class="when"><label>Send at <select data-at="${k}">${autoTimes.map(x=>`<option value="${x}" ${x===A.rules[k].at?"selected":""}>${esc(clock(x))}</option>`).join("")}</select></label></div>`:""}<details data-d="${k}" ${open.has(k)?"open":""}><summary>See the message</summary><p class="bubble">${esc(A.texts[k])}</p></details></li>`).join("")}</ul>
  <fieldset class="field"><legend>Weekly off: no work messages</legend><div class="chips autod">${autoWeek.map((d,k)=>`<button type="button" data-off="${k}" aria-pressed="${A.off.includes(k)}">${d.slice(0,3)}</button>`).join("")}</div></fieldset>
  <h2>Who gets them <b>${on.length}</b></h2><p class="hintline left">Tick only people who said yes to WhatsApp messages. Anyone on leave gets no work messages that day.</p>${can.length>1?`<button type="button" class="plain more" id="aAll">Everyone with a number said yes: tick ${can.length}</button>`:""}
  <ul class="rows autow">${A.people.map(p=>`<li>${p.phone?`<label class="switch">${face1(p.name)}<span><b>${esc(p.name)}</b></span><input type="checkbox" data-who="${p.id}" ${p.wa?"checked":""}></label>`:`<a class="switch" href="#team">${face1(p.name)}<span><b>${esc(p.name)}</b><small class="late">No mobile number. Add it in Team</small></span></a>`}</li>`).join("")}</ul>
  <h2>Still to go today <b>${offNow?next.filter(n=>n.kind==="absent").length:next.length}</b></h2>${!A.live?'<p class="hintline left">Turn it on to start.</p>':offNow?`<p class="hintline left">${autoWeek[A.dayOff]} is a weekly off.</p>`:""}<p class="hintline left">As things are now. If the work gets done before the time, the message is not sent.</p>${next.length&&A.live&&!offNow?`<ul class="autol">${next.sort((a,b)=>A.rules[a.kind].at<A.rules[b.kind].at?-1:1).map(n=>`<li><small>${esc(person(n.member))}, ${esc(clock(A.rules[n.kind].at))}, ${AUTO[n.kind][1]}</small><p class="bubble">${esc(n.text)}</p></li>`).join("")}</ul>`:""}
  <h2>Last 7 days <b>${A.log.length}</b></h2>${days.length?days.map(d=>`<h3>${d===inDays(0)?"Today":esc(nice(d))}</h3><ul class="autol">${A.log.filter(x=>x.day===d).map(x=>`<li><small>${esc(x.name)}, ${esc(new Date(x.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}))} <span class="tag ${AUTOSAY[x.status][0]}">${AUTOSAY[x.status][1]}</span></small><p class="bubble">${esc(x.text)}</p>${x.error?`<small class="late">WhatsApp said: ${esc(x.error)}</small>`:""}</li>`).join("")}</ul>`).join(""):'<p class="hintline left">No messages yet.</p>'}`;
  $("#aLive").onchange=e=>save({live:e.target.checked});
  $$("[data-on]",box).forEach(x=>x.onchange=()=>save({rules:{...A.rules,[x.dataset.on]:{...A.rules[x.dataset.on],on:x.checked}}}));
  $$("[data-at]",box).forEach(x=>x.onchange=()=>save({rules:{...A.rules,[x.dataset.at]:{...A.rules[x.dataset.at],at:x.value}}}));
  $$("[data-off]",box).forEach(x=>x.onclick=()=>{const k=+x.dataset.off;save({off:A.off.includes(k)?A.off.filter(y=>y!==k):[...A.off,k]})});
  $$("[data-who]",box).forEach(x=>x.onchange=()=>save({people:{[x.dataset.who]:x.checked}}));
  $$("[data-d]",box).forEach(x=>x.ontoggle=()=>x.open?open.add(x.dataset.d):open.delete(x.dataset.d));
  const all=$("#aAll");if(all)all.onclick=()=>save({people:Object.fromEntries(can.map(p=>[p.id,true]))})};
 call({action:"auto"}).then(r=>{if(location.hash!==here)return;if(r?.status!=="success")return fail();A=r;draw()}).catch(fail)}

/* ---------- emergency: opens even before the work has loaded ---------- */
function drawSos(){
 const big=(n,img,h,t)=>`<a class="soscard" href="tel:${n}">${pic(img)}<span><b>${h}</b><small>${t}</small></span><strong>${PHONE}${n}</strong></a>`,sites=(D?.projects||[]).filter(p=>p.active&&!p.general&&p.location);
 panel.innerHTML=`${back(last,lastName())}<h1>Emergency</h1><p class="lead">Tap to call. These numbers are free.</p><div class="soslist">${big(112,"siren","Any emergency","Police, fire or ambulance")}${big(108,"ambulance","Ambulance","Someone is hurt or unwell")}${big(101,"fire","Fire","Fire or gas leak")}${big(100,"police","Police","Theft, fight or threat")}
 <a class="soscard" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=hospital+near+me">${pic("hospital")}<span><b>Hospital near me</b><small>Opens Google Maps</small></span></a></div>
 <h2>Tell them where you are</h2><button type="button" class="soscard" id="where">${pic("pin")}<span><b>Show my location</b><small>To read out or send</small></span></button><div id="whereBox" role="status"></div>${sites.length?`<ul class="lines">${sites.map(p=>`<li><b>${esc(p.name)}</b><small>${esc(p.location)}</small></li>`).join("")}</ul>`:""}`;
 $("#where").onclick=()=>{const b=$("#whereBox");if(!navigator.geolocation)return b.textContent="This phone can't show its location.";b.textContent="Finding you…";
  navigator.geolocation.getCurrentPosition(g=>{const c=g.coords.latitude.toFixed(6)+","+g.coords.longitude.toFixed(6),u="https://www.google.com/maps/search/?api=1&query="+c;b.innerHTML=`<div class="card"><p>You are at</p><p class="bigpin where">${esc(c.replace(",",", "))}</p><div class="acts"><a class="w" target="_blank" rel="noopener" href="${esc(waShare("I need help. I am here: "+u))}">Send on WhatsApp</a></div><a class="plain more link" target="_blank" rel="noopener" href="${esc(u)}">Open in Maps</a></div>`},()=>{b.textContent="Couldn't find the location. Turn on location and allow it, or read out the site address."},{enableHighAccuracy:true,timeout:15000,maximumAge:60000})}}
