"use strict";
/* Opens a 3D room (a GLB file from SketchUp) on top of the page. The 3D program itself is in 3d/ and comes only when needed. Loaded before design.js. */
const HEAVY=20*1048576,SAVED3="showy-3d";
// What is inside a GLB file, or why it can't be used. Read from the start of the file, without opening the model.
async function check3d(b){
 const h=new DataView(await b.slice(0,20).arrayBuffer());
 if(h.byteLength<20||h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2)return {bad:"This is not a 3D room file. In SketchUp choose Export, 3D Model, GLTF Binary File (.glb)."};
 if(h.getUint32(8,true)>b.size)return {bad:"This file is not complete. Export it again."};
 let j;try{j=JSON.parse(await b.slice(20,20+h.getUint32(12,true)).text())}catch{return {bad:"This file is damaged. Export it again."}}
 if((j.extensionsRequired||[]).some(x=>/draco|basisu/i.test(x)))return {bad:"This file is packed in a way phones can't open. Export it from SketchUp without compression."};
 if([...(j.images||[]),...(j.buffers||[])].some(x=>x.uri&&!x.uri.startsWith("data:")))return {bad:"Some parts are in other files. Export it as GLTF Binary File (.glb)."};
 if(!j.meshes?.length)return {bad:"This file has no 3D model in it."};
 const used={};for(const n of j.nodes||[])if(n.mesh!==undefined)used[n.mesh]=(used[n.mesh]||0)+1;
 let faces=0;j.meshes.forEach((m,k)=>{for(const p of m.primitives||[])faces+=(j.accessors?.[p.indices??p.attributes?.POSITION]?.count||0)/3*(used[k]||0)});
 return {faces:Math.round(faces),heavy:b.size>HEAVY||faces>1500000,big:b.size>8*1048576||faces>500000}}
// Makes a phone copy on this computer. Gives nothing back if it can't.
const light3d=(b,tell)=>new Promise(yes=>{let w;const end=x=>{clearTimeout(t);w?.terminate();yes(x)},t=setTimeout(()=>end(null),300000);try{w=new Worker("3d/light.js",{type:"module"});w.onmessage=e=>e.data.at!==undefined?tell(e.data.at):end(e.data.done||null);w.onerror=()=>end(null);w.postMessage(b)}catch{end(null)}});
const forget3d=()=>window.caches?caches.delete(SAVED3).catch(()=>{}):Promise.resolve();
(()=>{
 const icon=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,box=document.createElement("dialog");box.id="room3d";box.setAttribute("aria-label","3D room");
 box.innerHTML=`<div class="vtop"><button type="button" data-do="close">${icon('<path d="M15 5l-7 7 7 7"/>')}Back</button><b></b><button type="button" data-do="close" class="x" aria-label="Close">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}Close</button></div><div class="r3"><div class="msg" role="status"></div><p class="hint" hidden></p></div><div class="r3tools" hidden><label class="cutter"><span>Cut the top</span><input type="range" min="10" max="100" step="1"></label><div class="r3btns"><button type="button" data-do="out">${icon('<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>')}Full room</button><button type="button" data-do="in">${icon('<circle cx="12" cy="6" r="3"/><path d="M6 21v-4a6 6 0 0 1 12 0v4"/>')}Stand inside</button></div></div>`;
 document.body.append(box);
 const q=s=>box.querySelector(s),stage=q(".r3"),msg=q(".msg"),hint=q(".hint"),tools=q(".r3tools"),slide=q("input");let room=null,from=null,stop=null,turn=0,hide;
 const say=t=>{msg.hidden=!t;msg.textContent=t||""};
 const tell=t=>{hint.textContent=t;hint.hidden=false;clearTimeout(hide);hide=setTimeout(()=>hint.hidden=true,7000)};
 const mark=()=>{const on=room?.mode;for(const k of ["out","in"])q(`[data-do=${k}]`).setAttribute("aria-pressed",String(on===k));q(".cutter").classList.toggle("off",on==="in")};
 const finger=()=>matchMedia("(pointer:coarse)").matches;
 const full=()=>{slide.value=Math.round(room.outside()*100);mark();tell(finger()?`Drag to turn. Use two fingers to come closer.${room.canStand?" Tap a room to stand in it.":""}`:`Drag to turn. Scroll to come closer.${room.canStand?" Click a room to stand in it.":""}`)};
 const stand=at=>{if(!at)room.inside();mark();tell(finger()?"Drag to look around. Tap the floor to walk there.":"Drag to look around. Click the floor to walk there, or use the arrow keys.")};
 const shut=()=>{turn++;stop?.abort();stop=null;room?.close();room=null;clearTimeout(hide);if(box.open){box.close();if(from?.isConnected)from.focus({preventScroll:true})}};
 const close=()=>window.history.state?.viewer?window.history.back():shut();
 addEventListener("popstate",shut);box.addEventListener("cancel",e=>{e.preventDefault();close()});
 box.addEventListener("click",e=>{const d=e.target.closest("[data-do]")?.dataset.do;if(d==="close")close();else if(room&&d==="out")full();else if(room&&d==="in")stand()});
 slide.oninput=()=>room?.setCut(slide.value/100);
 // Kept on the phone after the first time, so it opens at a site without internet. Only the last four.
 async function bring(url,key,signal,mine){
  const shelf=window.caches&&key?await caches.open(SAVED3).catch(()=>null):null,name="/3d-file/"+encodeURIComponent(key||""),had=await shelf?.match(name);if(had)return had.arrayBuffer();
  const r=await fetch(url,{signal});if(!r.ok)throw Object.assign(new Error("net"),{net:true});const all=+r.headers.get("content-length")||0,parts=[];let n=0;
  if(r.body){const rd=r.body.getReader();for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;if(mine())say(`Getting the 3D room: ${mb(n)}${all>=n?" of "+mb(all):""}`)}}else parts.push(await r.arrayBuffer());
  const b=new Blob(parts,{type:"model/gltf-binary"});
  if(shelf)try{await shelf.put(name,new Response(b));for(const k of (await shelf.keys()).slice(0,-4))await shelf.delete(k)}catch{}
  return b.arrayBuffer()}
 window.see3d=async(url,key,title,btn)=>{
  const me=++turn,mine=()=>me===turn;from=btn||null;stop=new AbortController();q("b").textContent=title||"3D room";tools.hidden=true;hint.hidden=true;say("Opening the 3D room…");
  if(!box.open){window.history.pushState({viewer:true},"");box.showModal()}
  let data;try{data=await bring(url,key,stop.signal,mine)}catch{if(mine())say("The 3D room didn't load. Check your internet and open it again.");return}
  if(!mine())return;say("Building the room…");await new Promise(r=>setTimeout(r,60));
  try{const {openRoom}=await import("./3d/room.js");if(!mine())return;const made=await openRoom(stage,data,{phone:finger()||Math.min(screen.width,screen.height)<700,stood:()=>stand(true),lost:()=>{room?.close();room=null;tools.hidden=true;hint.hidden=true;say("This phone ran out of memory. Close other apps, or see the photos instead.")}});if(!mine())return made.close();room=made}
  catch(e){if(mine())say(/fetch|import|module script/i.test(e?.message||"")?"The 3D viewer didn't load. Check your internet and open it again.":/webgl/i.test(e?.message||"")?"This phone can't show 3D. See the photos instead.":"This 3D file can't be opened. Ask the designer to export it again.");return}
  say("");tools.hidden=false;q("[data-do=in]").hidden=!room.canStand;full()};
 window.room3d=()=>room;
 document.addEventListener("click",e=>{const b=e.target.closest("[data-see3d]");if(b){e.preventDefault();see3d(b.dataset.see3d,b.dataset.key,b.dataset.title,b)}});
})();
