"use strict";
/* What a client sees for one project. The private link and PIN are checked on the server, which sends only what a client may see. */
const REAL=location.hostname==="showydreamhome.github.io"||new URLSearchParams(location.search).get("api")==="live";
const API=REAL?"https://vmxhftguyudgytctlhre.supabase.co/functions/v1/office":"http://localhost:8798/";
const STAGES=["Design","Material","Site work","Handover"];
const panel=document.querySelector("#panel"),$=s=>panel.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const nice=s=>new Date(s.length===10?s+"T12:00":s).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
const link=()=>location.hash.slice(1),key=()=>"showyofficeclient."+link().slice(0,12);
const saved={get(){try{return localStorage.getItem(key())||""}catch{return ""}},set(v){try{v?localStorage.setItem(key(),v):localStorage.removeItem(key())}catch{}}};
const TELL={wrong_pin:"That PIN isn't right. Please check the message from Showy.",wait:"Too many wrong tries. Please wait 15 minutes and try again."};
const view=pin=>fetch(API,{method:"POST",body:JSON.stringify({app:"work",action:"clientView",link:link(),pin}),signal:AbortSignal.timeout?.(40000)}).then(r=>r.json());

function askPin(msg=""){
 panel.innerHTML=`<h1>Welcome to your project</h1><form class="card" novalidate><div class="field"><label for="pin">Enter your 4-digit PIN</label><input id="pin" inputmode="numeric" autocomplete="off" maxlength="4"><small>It is in the message Showy sent you.</small></div><p class="err" role="alert">${esc(msg)}</p><button class="primary">Open my project</button></form>`;
 $("form").onsubmit=e=>{e.preventDefault();const v=$("#pin").value.trim();if(!/^\d{4}$/.test(v)){$(".err").textContent="Enter the 4 numbers.";return $("#pin").focus()}$(".primary").disabled=true;open(v)};
}
async function open(pin){
 let r;try{r=await view(pin);if(!r?.status||r.status==="busy"||r.status==="error")throw 0}
 catch{panel.innerHTML='<div class="empty">Couldn\'t open the page. Please check your internet.<br><button type="button" class="plain" style="margin-top:16px">Try again</button></div>';$("button").onclick=()=>open(pin);return}
 if(r.status==="success"){saved.set(pin);return draw(r)}
 if(r.status==="link_off")return panel.innerHTML='<div class="empty">This link doesn\'t work any more. Please ask Showy for a new one.</div>';
 if(r.status!=="wait")saved.set("");askPin(TELL[r.status]);
}
function draw(d){
 const url=u=>{const x=d.files?.[u]||"";return /^https:\/\//.test(x)||(!REAL&&x.startsWith("http://localhost:8798/"))?x:""},pdf=u=>/\.pdf$/.test(u);
 const files=l=>l.filter(url).map(u=>pdf(u)?`<a class="plain more link" style="margin:12px" href="${esc(url(u))}" target="_blank" rel="noopener">Open the PDF</a>`:`<a href="${esc(url(u))}" target="_blank" rel="noopener"><img src="${esc(url(u))}" alt="" loading="lazy"></a>`).join("");
 panel.innerHTML=`${d.client?`<p>Hello ${esc(d.client)}</p>`:""}<h1>${esc(d.name)}</h1>
 ${d.active?"":'<div class="note">This project is finished.</div>'}
 ${stageBar(d.stage)}
 ${d.target&&d.active?`<p>Planned finish: <b>${esc(nice(d.target))}</b></p>`:""}
 <h2>Work finished</h2>${d.progress.length?`<div class="cw">${d.progress.map(g=>`<div>${badge(g.type)}<span class="wname">${esc(g.type)}</span><span class="got">${pie(g.percent)}<b>${g.percent>=100?"Finished":g.percent>0?g.percent+"%":"Not started"}</b></span></div>`).join("")}</div>`:`<div class="empty">${pic("site")}Work progress will show here once it starts.</div>`}
 <h2>Photos and news</h2>${d.updates.map(u=>`<article class="news">${files(u.photos)}<div>${u.note?`<p>${esc(u.note)}</p>`:""}<small>${esc(nice(u.at))}</small></div></article>`).join("")||'<div class="empty">Photos from your home will show here.</div>'}
 ${d.drawings.length?`<h2>Your drawings</h2>${d.drawings.map(w=>`<article class="news">${files(w.files)}<div><p><b>${esc(w.name)}</b></p><small>${w.kind==="Other"?"":w.kind+" drawing, "}${esc(nice(w.at))}</small></div></article>`).join("")}`:""}`;
}
addEventListener("hashchange",()=>open(saved.get()));
panel.innerHTML='<div class="empty">Opening…</div>';open(saved.get());
