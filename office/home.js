"use strict";
/* The home page, side menu, all-tasks page, and photos of people and projects. Uses the helpers in work.js. */
const WIDE=matchMedia("(min-width:1000px)");
/* ---------- photos of people and projects ---------- */
const faceUrl=p=>p?.face?small(p.face):"";
const pct=x=>x.all?Math.round(x.done/x.all*100):0;
async function savePic(kind,ref,blob,was){const photo=blob?await uploadPhoto(blob):"";const r=await call({action:"setPhoto",kind,ref,photo,...(was==null?{}:{was})});if(r?.status!=="success"&&r?.status!=="gone")throw new Error("photo");return photo}
// Photos from the older Task Manager can be several MB. The first time an admin opens this, a small copy of each is saved here.
let bringing=false;
async function bringPics(){
 if(bringing||!boss()||offline)return;const l=[...D.people.map(p=>["person",p.id,p.face]),...D.projects.map(p=>["project",p.id,p.cover])].filter(x=>/^site:/.test(x[2])&&fileUrl(x[2]));if(!l.length)return;
 bringing=true;let n=0;for(const [kind,ref,was] of l)try{const r=await fetch(fileUrl(was),{signal:limit(60)});if(!r.ok)continue;await savePic(kind,ref,await smaller(await r.blob(),kind==="person"?480:1280),was);n++}catch{}
 if(n){await load(true);if(page()[0]==="work"||!page()[0])redraw()}
}
/* ---------- words and small parts ---------- */
const hello=()=>{const h=new Date().getHours();return h<12?"Good morning":h<17?"Good afternoon":"Good evening"};
const nowText=()=>{const d=new Date();return d.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})+", "+d.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"})};
const hero=(line,btn="")=>`<div class="hero">${face1(D.name)}<div><h1>${hello()}, ${esc(D.name.split(" ")[0])}</h1><p>${line}</p></div>${btn}</div>`;
const numLink=(h,n,label,img,hot)=>`<a href="${h}" class="${hot&&n?"hot":""}"><b>${n}${pic(img)}</b>${label}</a>`;
const waBtn=p=>{const n=mobile(p.phone);return n?`<a class="wab" href="https://wa.me/91${n}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(p.name)}">${CHAT}<span>WhatsApp</span></a>`:""};
// The kind of work in a task's own words, so its picture says what it is.
const GUESS=[[/break|demoli|hack/i,"Demolition"],[/debri|rubble/i,"Debris removal"],[/clean/i,"Site cleaning"],[/\bg[eyzs]{2,5}r\b|sink|tap\b|plumb|pipe|leak|drain/i,"Plumbing"],[/\bac\b|air ?con/i,"AC"],[/fabricat|grill|gate|weld/i,"Fabrication"],[/kitchen|chimney|hob\b/i,"Kitchen"],[/wardrobe|wardobe|loft|door|carpent|plywood|wood/i,"Wood work"],[/ceiling|pop\b/i,"False ceiling"],[/tile/i,"Tiles"],[/floor/i,"Flooring"],[/granite|marble|stone/i,"Granite and stone"],[/wallpaper/i,"Wallpaper"],[/paint|polish|putty/i,"Painting"],[/curtain|blind/i,"Curtains"],[/glass|mirror/i,"Glass"],[/light|electric|wiring|switch/i,"Electrical"],[/waterproof/i,"Waterproofing"],[/slab/i,"Slab work"],[/civil|plaster|cement/i,"Civil work"],[/b(ed|red)room|sofa|furniture|\bbed\b|table/i,"Furniture"]];
const guess=t=>/rest ?room|bath|toilet/i.test(t)?"bathroom":/draw|design|layout/i.test(t)?"design":/bill|account|payment/i.test(t)?"team-accounts":/client|customer/i.test(t)?"client":/vendor/i.test(t)?"vendor":WORK[(GUESS.find(g=>g[0].test(t))||[])[1]]||"";
/* ---------- the side menu on a computer ---------- */
function drawSide(){
 const s=$("#side");if(!s||!D)return;const [p="work",id]=page(),b=boss(),d=D.dept,open=D.tasks.filter(t=>!isDone(t)&&(b||t.to===mineId())).length;
 const at={task:"tasks",edit:"tasks",drawing:"projects","new-project":"projects","edit-project":"projects",item:"hub",books:"hub",labels:"hub",what:"hub",name:"hub",sizes:"hub",scan:"hub",vendor:"vendors","pick-vendors":"vendors",estimate:"estimates",rates:"estimates",sop:"learn",quiz:"learn",removed:"team",papers:"staff"}[p]||p||"work";
 const a=(h,img,t,n)=>`<a href="#${h}" ${h===at?'aria-current="page"':""}>${pic(img)}<span>${t}</span>${n?`<i>${n}</i>`:""}</a>`,ps=openProjects();
 const more=[b||d==="HR"?a("attendance","attendance","Attendance"):"",b||d==="HR"?a("staff","team-hr","Employees",D.hrTodo?D.hrTodo.join+D.hrTodo.leave:0):"",b||d==="Procurement"?a("requests","delivery","Material needed",openReq().length):"",b||D.prices||d==="Procurement"?a("vendors","vendor","Vendors"):"",b||D.prices?a("estimates","quote","Estimates"):"",b?a("reminders","morning","Reminders"):"",b?a("report","evening","Day report"):"",a("learn","brief","How we work")].join("");
 const y=s.scrollTop;s.innerHTML=`<a class="logo" href="#work">${pic("logo").replace('alt=""','alt="Showy, home"')}</a><nav aria-label="Menu">${a("work","office","Home")}${a("tasks","task",b?"All tasks":"My tasks",open)}${a("projects","site","Projects")}${a("hub","laminate","Materials")}${a("updates","done","Updates")}${b?a("team","team-site","Team"):""}<h2>Office</h2>${more}${ps.length?`<h2>${b?"Projects":"My projects"}</h2>${ps.slice(0,8).map(x=>`<a href="#project/${x.id}" ${p==="project"&&id===x.id?'aria-current="page"':""}>${projPic(x)}<span>${esc(x.name)}</span></a>`).join("")}`:""}${b?`<a href="#new-project" class="newp">${ICON.plus}<span>New project</span></a>`:""}</nav>`;s.scrollTop=y;
 $("#clock").textContent=nowText();
}
setInterval(()=>{if(D){const c=$("#clock");if(c)c.textContent=nowText()}},30000);
/* ---------- projects as cards ---------- */
const projShare=p=>{const x=progress(p),open=x.l.filter(t=>!isDone(t)).sort(order);return `*${p.name}*${p.location?"\n"+p.location:""}\nStage: ${p.stage}\nTasks done: ${x.done} of ${x.all} (${pct(x)}%)${open.length?`\n\n*Still to do*\n${open.slice(0,12).map(t=>`• ${t.title} (${person(t.to).split(" ")[0]}, ${dueText(t)})`).join("\n")}${open.length>12?`\n…and ${open.length-12} more`:""}`:""}`};
function projectRow(p){const x=progress(p),u=D.updates.find(u=>u.project===p.id),n=pct(x),ph=p.cover&&fileUrl(p.cover)?p.cover:projPhoto(p),src=ph&&(fileUrl(ph));
 return `<li><a class="open" href="#project/${p.id}"><span class="cover">${src?`<img class="pic" src="${esc(src)}" alt="" loading="lazy">`:pic(p.general?"office":STAGEPIC[p.stage]||"site")}${p.general?"":`<em>${esc(p.stage)}</em>`}</span><span class="txt"><strong>${esc(p.name)}</strong><span>${p.general?"Accounts, office and other work":esc(p.location||"No address yet")}</span>${x.all?`<span class="pgr"><span>${x.done} of ${count(x.all,"task")} done</span><b>${n}%</b></span><div class="bar"><i style="width:${n}%"></i></div>`:`<span>No tasks yet</span>`}${x.late||x.stuck?`<span class="late">${[x.stuck?count(x.stuck,"needs","need")+" help":"",x.late?x.late+" late":""].filter(Boolean).join(", ")}</span>`:""}${u?`<small>Updated ${esc(when(u.at))}</small>`:""}</span></a>${p.active?`<div class="pact"><a href="#add/${p.id}">${ICON.plus}Task</a>${p.general?"":`<a href="#add-update/${p.id}">${ICON.cam}Photo</a>`}${boss()&&!p.general?`<a href="${esc(waShare(projShare(p)))}" target="_blank" rel="noopener">${CHAT}Share</a>`:""}</div>`:""}</li>`}
const projCards=l=>`<ul class="rows projs">${l.map(projectRow).join("")}</ul>`;
const secHead=(t,more="")=>`<div class="sech"><h2>${t}</h2>${more}</div>`;
/* ---------- tasks as a table on a computer, as cards on a phone ---------- */
const PRI={High:["high","Urgent"],Medium:["","Normal"],Low:["low","Low"]};
const stateTag=t=>isDone(t)?'<span class="tag done">Done</span>':t.stuck?'<span class="tag stuck">Need help</span>':isLate(t)?'<span class="tag stuck">Late</span>':t.status==="in_progress"?'<span class="tag doing">Started</span>':'<span class="tag">To do</span>';
const taskList=(l,o={name:true})=>!WIDE.matches?rows(l,o):`<div class="ttw"><table class="tt"><thead><tr><th>Task</th><th>Project</th>${o.name?"<th>Person</th>":""}<th>Day</th><th>Priority</th><th>Status</th></tr></thead><tbody>${l.map(t=>{const [c,w]=PRI[t.priority]||PRI.Medium;return `<tr data-go="#task/${t.id}"><td><a href="#task/${t.id}">${taskPic(t)}<strong>${esc(t.title)}</strong></a></td><td>${esc(project(t.project)?.name||"")}</td>${o.name?`<td><span class="pn">${face1(person(t.to))}${esc(person(t.to))}</span></td>`:""}<td class="${isLate(t)?"late":""}">${esc(isDone(t)&&t.doneAt?"Done "+when(t.doneAt):dueText(t))}</td><td><span class="tag ${c}">${w}</span></td><td>${stateTag(t)}${t.waiting?' <span class="tag wait">Waiting to send</span>':""}</td></tr>`}).join("")}</tbody></table></div>`;
const wireTable=(r=panel)=>$$("[data-go]",r).forEach(x=>x.onclick=e=>{if(!e.target.closest("a"))location.hash=x.dataset.go});
let TF={s:"open",q:"",p:"",w:""},tfFor="";
const TSETS={open:["Open",t=>!isDone(t)],late:["Late",t=>isLate(t)],today:["Today",t=>!isDone(t)&&t.due===inDays(0)],started:["Started",t=>t.status==="in_progress"],help:["Need help",t=>!isDone(t)&&t.stuck],done:["Done",t=>isDone(t)],all:["All",()=>true]};
function drawTasks(set){
 const b=boss(),mine=D.tasks.filter(t=>b||t.to===mineId());if(TSETS[set]&&tfFor!==location.hash){TF={s:set,q:"",p:"",w:""}}tfFor=location.hash;
 const get=()=>{const q=TF.q.toLowerCase();return mine.filter(t=>TSETS[TF.s][1](t)&&(!TF.p||t.project===TF.p)&&(!TF.w||t.to===TF.w)&&(!q||(t.title+" "+t.details+" "+person(t.to)+" "+(project(t.project)?.name||"")).toLowerCase().includes(q))).sort(TF.s==="done"?(x,y)=>(x.doneAt||"")<(y.doneAt||"")?1:-1:(x,y)=>isDone(x)-isDone(y)||order(x,y))};
 const ps=D.projects.filter(p=>mine.some(t=>t.project===p.id)),ws=D.people.filter(p=>mine.some(t=>t.to===p.id));
 panel.innerHTML=`<div class="headrow plainrow"><h1>${b?"All tasks":"My tasks"}</h1>${b?'<button type="button" class="plain" id="tXl">Download Excel</button>':""}</div>
 <div class="filters tfs">${Object.entries(TSETS).map(([k,v])=>`<button type="button" data-s="${k}" aria-pressed="${TF.s===k}">${v[0]} ${mine.filter(v[1]).length}</button>`).join("")}</div>
 <div class="tfind"><input type="search" id="tQ" placeholder="Search tasks" aria-label="Search tasks" value="${esc(TF.q)}"><select id="tP" aria-label="Project"><option value="">All projects</option>${ps.map(p=>`<option value="${p.id}" ${TF.p===p.id?"selected":""}>${esc(p.name)}</option>`).join("")}</select>${b?`<select id="tW" aria-label="Person"><option value="">Everyone</option>${ws.map(p=>`<option value="${p.id}" ${TF.w===p.id?"selected":""}>${esc(p.name)}</option>`).join("")}</select>`:""}</div><div id="tOut"></div>`;
 const out=()=>{const l=get();$("#tOut").innerHTML=l.length?taskList(l.slice(0,200),{name:b})+(l.length>200?'<p class="hintline">Showing the first 200. Search to find others.</p>':""):`<div class="empty">${pic(TF.s==="late"||TF.s==="help"?"done":"rest")}No tasks here.</div>`;wireTable();$$("[data-s]",panel).forEach(x=>x.setAttribute("aria-pressed",x.dataset.s===TF.s))};
 $$("[data-s]",panel).forEach(x=>x.onclick=()=>{TF.s=x.dataset.s;out()});$("#tQ").oninput=e=>{TF.q=e.target.value.trim();out()};$("#tP").onchange=e=>{TF.p=e.target.value;out()};if(b)$("#tW").onchange=e=>{TF.w=e.target.value;out()};
 if(b)$("#tXl").onclick=()=>{const l=get(),u=URL.createObjectURL(xlsx([["Tasks",[40,24,20,14,12,14,16,40],[["Task","Project","Person","Day","Priority","Status","Kind of work","Details"],...l.map(t=>[t.title,project(t.project)?.name||"",person(t.to),t.due,(PRI[t.priority]||PRI.Medium)[1],isDone(t)?"Done":t.stuck?"Need help":isLate(t)?"Late":t.status==="in_progress"?"Started":"To do",t.work,t.details])],[0]]])),x=document.createElement("a");x.href=u;x.download=`Showy-tasks-${inDays(0)}.xlsx`;x.click();setTimeout(()=>URL.revokeObjectURL(u),9e3);said("Downloaded")};
 out();
}
WIDE.onchange=()=>{if(D&&/^(work|tasks)$/.test(page()[0]||"work"))route(true)};
