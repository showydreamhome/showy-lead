"use strict";
/* End-of-day report for admins: on screen, as a WhatsApp message and as an Excel file. Uses the helpers in work.js. */
function dayReport(day){
 const on=s=>s&&iso(new Date(s))===day,open=D.tasks.filter(t=>!isDone(t)),ups=D.updates.filter(u=>on(u.at)&&u.kind!=="Edited");
 const done=D.tasks.filter(t=>isDone(t)&&on(t.doneAt)),stuck=open.filter(t=>t.stuck),late=open.filter(isLate),going=open.filter(t=>t.status==="in_progress"&&!t.stuck);
 const people=D.people.filter(p=>p.active||[...done,...open].some(t=>t.to===p.id)).map(p=>{const n=l=>l.filter(t=>t.to===p.id).length;return {name:p.name,done:n(done),going:n(going),stuck:n(stuck),late:n(late),open:n(open),said:ups.some(u=>u.member===p.id)}}).sort((a,b)=>b.done-a.done||b.stuck-a.stuck||(a.name<b.name?-1:1));
 return {day,done,stuck,late,going,ups,people,quiet:people.filter(p=>p.open&&!p.said),work:ups.filter(u=>u.kind==="Progress"),site:ups.filter(u=>u.kind==="Update"),wait:toApprove()};
}
const pname=t=>project(t.project)?.name||"";
function reportText(r){
 const list=(h,l,f)=>l.length?`\n*${h} (${l.length})*\n${l.slice(0,12).map(x=>"• "+f(x)).join("\n")}${l.length>12?`\n…and ${l.length-12} more`:""}\n`:"";
 return `*Showy Office, ${nice(r.day)}*\nDone ${r.done.length}, need help ${r.stuck.length}, late ${r.late.length}\n${list("Done",r.done,t=>`${t.title} (${person(t.to)}, ${pname(t)})`)}${list("Need help now",r.stuck,t=>`${t.title} (${person(t.to)}): ${t.stuck}`)}${list("Late now",r.late,t=>`${t.title} (${person(t.to)}), ${dueText(t)}`)}${list("Work progress",r.work,u=>`${project(u.project)?.name||""}, ${u.note.split("\n")[0]}`)}${list("Site updates",r.site.filter(u=>u.note),u=>`${project(u.project)?.name||""}: ${u.note.slice(0,120)}`)}${list("Drawings to approve",r.wait,w=>`${w.name} (${project(w.project)?.name||""})`)}${r.quiet.length?`\nNo update today: ${r.quiet.map(p=>p.name).join(", ")}\n`.replace("today",r.day===inDays(0)?"today":"that day"):""}`.trim();
}
function reportExcel(r){
 const st=t=>isDone(t)?"Done":t.stuck?"Need help":t.status==="in_progress"?"Started":"Not started",tm=s=>new Date(s).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});
 const all=[...r.done,...D.tasks.filter(t=>!isDone(t)).sort((a,b)=>!!b.stuck-!!a.stuck||isLate(b)-isLate(a)||order(a,b))];
 return xlsx([
  ["Summary",[26,12,12,12,12,20],[["Showy Office, end-of-day report"],[nice(r.day)],[],["Tasks done",r.done.length],["Need help now",r.stuck.length],["Late now",r.late.length],["Drawings to approve",r.wait.length],[],["Person","Done","Working on","Need help","Late","Sent an update"],...r.people.map(p=>[p.name,p.done,p.going,p.stuck,p.late,p.said?"Yes":"No"])],[0,8]],
  ["Tasks",[40,24,20,14,18,14,8,40],[["Task","Project","Person","Status","Kind of work","Finish by","Late","Problem"],...all.map(t=>[t.title,pname(t),person(t.to),st(t),t.work,t.due,isLate(t)?"Yes":"",t.stuck])],[0]],
  ["Work progress",[26,18,12,20,16],[["Project","Work","Percent","Updated by","Updated on"],...D.progress.filter(g=>project(g.project)?.active).map(g=>[project(g.project).name,g.type,g.percent,g.by,nice(g.at)])],[0]],
  ["Updates",[12,24,20,14,36,60,8],[["Time","Project","Person","Type","Task","What they said","Photos"],...r.ups.map(u=>[tm(u.at),project(u.project)?.name||"",u.by,DID[u.kind]||u.kind,u.task?task(u.task)?.title||"":"",u.note,u.photos.length])],[0]]]);
}
// A small Excel writer, so nothing extra has to be downloaded. An .xlsx file is a zip of a few text files.
function xlsx(sheets){
 const x=v=>String(v??"").replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',N="http://schemas.openxmlformats.org/",col=k=>(k>25?String.fromCharCode(64+Math.floor(k/26)):"")+String.fromCharCode(65+k%26);
 const sheet=([,w,rows,bold])=>`${H}<worksheet xmlns="${N}spreadsheetml/2006/main"><cols>${w.map((v,k)=>`<col min="${k+1}" max="${k+1}" width="${v}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((r,i)=>`<row r="${i+1}">${r.map((v,k)=>{const at=`r="${col(k)}${i+1}" s="${bold.includes(i)?1:2}"`;return typeof v==="number"?`<c ${at}><v>${v}</v></c>`:v===""||v==null?"":`<c ${at} t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`}).join("")}</row>`).join("")}</sheetData></worksheet>`;
 const files={"[Content_Types].xml":`${H}<Types xmlns="${N}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,k)=>`<Override PartName="/xl/worksheets/sheet${k+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`,
  "_rels/.rels":`${H}<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="rId1" Type="${N}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  "xl/workbook.xml":`${H}<workbook xmlns="${N}spreadsheetml/2006/main" xmlns:r="${N}officeDocument/2006/relationships"><sheets>${sheets.map((s,k)=>`<sheet name="${x(s[0])}" sheetId="${k+1}" r:id="rId${k+1}"/>`).join("")}</sheets></workbook>`,
  "xl/_rels/workbook.xml.rels":`${H}<Relationships xmlns="${N}package/2006/relationships">${sheets.map((_,k)=>`<Relationship Id="rId${k+1}" Type="${N}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k+1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length+1}" Type="${N}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
  "xl/styles.xml":`${H}<styleSheet xmlns="${N}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>`};
 sheets.forEach((s,k)=>files[`xl/worksheets/sheet${k+1}.xml`]=sheet(s));
 const enc=new TextEncoder(),crc=b=>{let c=~0;for(const v of b){c^=v;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xEDB88320:0)}return ~c>>>0},out=[],dir=[];let pos=0;
 const le=(...p)=>{const b=[];for(const [v,n] of p)for(let k=0;k<n;k++)b.push(v>>>8*k&255);return new Uint8Array(b)};
 for(const [name,text] of Object.entries(files)){const n=enc.encode(name),d=enc.encode(text),c=crc(d),head=[[20,2],[2048,2],[0,2],[0,2],[33,2],[c,4],[d.length,4],[d.length,4],[n.length,2],[0,2]];
  out.push(le([0x04034b50,4],...head),n,d);dir.push(le([0x02014b50,4],[20,2],...head,[0,2],[0,2],[0,2],[0,4],[pos,4]),n);pos+=30+n.length+d.length}
 const size=dir.reduce((s,b)=>s+b.length,0),k=Object.keys(files).length;
 return new Blob([...out,...dir,le([0x06054b50,4],[0,2],[0,2],[k,2],[k,2],[size,4],[pos,4],[0,2])],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
function drawReport(which){
 if(!boss())return location.replace("#work");
 const yes=which==="yesterday",r=dayReport(inDays(yes?-1:0)),sec=(h,l,f)=>l.length?`<h2>${h} <b>${l.length}</b></h2><ul class="lines">${l.map(f).join("")}</ul>`:"",cell=(n,hot)=>`<td class="${hot&&n?"hot":""}">${n||"–"}</td>`;
 panel.innerHTML=`${back("#work","Tasks")}<h1>End-of-day report</h1><div class="seg"><a href="#report" ${yes?"":'aria-current="page"'}>Today</a><a href="#report/yesterday" ${yes?'aria-current="page"':""}>Yesterday</a></div>
 <p class="lead">${esc(nice(r.day))}${offline?". No internet, so this may be old.":""}</p>
 <div class="nums"><span><b>${r.done.length}${pic("done")}</b>Done</span><span class="${r.stuck.length?"hot":""}"><b>${r.stuck.length}${pic("help")}</b>Need help</span><span class="${r.late.length?"hot":""}"><b>${r.late.length}${pic("waiting")}</b>Late now</span></div>
 <a class="primary link" target="_blank" rel="noopener" href="${esc(waShare(reportText(r)))}">Send on WhatsApp</a><button type="button" class="plain more" id="xl">Download Excel</button><button type="button" class="plain more" id="xlSend" hidden>Send the Excel file</button><p class="hintline" id="xlMsg" role="status"></p>
 <h2>People</h2><table class="rep"><thead><tr><th>Name</th><th>Done</th><th>Working</th><th>Need help</th><th>Late</th></tr></thead><tbody>${r.people.map(p=>`<tr><td>${esc(p.name)}${p.open&&!p.said?"<small>No update</small>":""}</td>${cell(p.done)}${cell(p.going)}${cell(p.stuck,1)}${cell(p.late,1)}</tr>`).join("")}</tbody></table>
 ${sec("Done",r.done,t=>`<li><a class="on" href="#task/${t.id}">${esc(t.title)}</a><small>${esc(person(t.to))}, ${esc(pname(t))}</small></li>`)}
 ${sec("Need help now",r.stuck,t=>`<li><a class="on" href="#task/${t.id}">${esc(t.title)}</a><span class="late"> ${esc(t.stuck)}</span><small>${esc(person(t.to))}, ${esc(pname(t))}</small></li>`)}
 ${sec("Late now",r.late,t=>`<li><a class="on" href="#task/${t.id}">${esc(t.title)}</a><small>${esc(person(t.to))}, ${esc(pname(t))}, ${esc(dueText(t))}</small></li>`)}
 ${sec("Work progress",r.work,u=>`<li>${esc(u.note)}<small>${esc(project(u.project)?.name||"")}, ${esc(u.by)}</small></li>`)}
 ${sec("Site updates",r.site,u=>`<li>${esc(u.note||"Photo")}<small>${esc(project(u.project)?.name||"")}, ${esc(u.by)}</small>${shots(u.photos)}</li>`)}
 ${sec("Drawings to approve",r.wait,w=>`<li><a class="on" href="#drawing/${w.id}">${esc(w.name)}</a><small>${esc(project(w.project)?.name||"")}</small></li>`)}`;
 const name=`Showy-report-${r.day}.xlsx`,msg=$("#xlMsg");
 $("#xl").onclick=()=>{const u=URL.createObjectURL(reportExcel(r)),l=document.createElement("a");l.href=u;l.download=name;l.click();setTimeout(()=>URL.revokeObjectURL(u),9e3);msg.textContent="Downloaded: "+name};
 // Phones can pass the file straight to WhatsApp or email.
 const file=()=>new File([reportExcel(r)],name,{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),b=$("#xlSend");
 if(TOUCH&&navigator.canShare?.({files:[file()]})){b.hidden=false;b.onclick=()=>navigator.share({files:[file()],title:"Showy end-of-day report"}).catch(e=>{if(e.name!=="AbortError")msg.textContent="Couldn't send from here. Use Download Excel."})}
}
