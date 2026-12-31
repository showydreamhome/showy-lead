/* The 3D room: loads one GLB file and lets people turn it, cut the ceiling off, or stand inside. Fetched only when someone opens a 3D file. */
import * as T from "./three.module.min.js";
import {GLTFLoader} from "./GLTFLoader.js";
import {OrbitControls} from "./OrbitControls.js";
import {MeshoptDecoder} from "./meshopt_decoder.module.js";
const EYE=1.55;
export async function openRoom(holder,data,{phone,lost,stood}){
 const gl=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
 const cv=gl.domElement;cv.tabIndex=0;cv.setAttribute("aria-label","3D room");
 let model,dead=false,frame=0;const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.05,500);
 const tidy=()=>{dead=true;cancelAnimationFrame(frame);size?.disconnect();orbit?.dispose();model?.traverse(o=>{o.geometry?.dispose();for(const m of [o.material||[]].flat()){for(const k in m)if(m[k]?.isTexture){m[k].image?.close?.();m[k].dispose()}m.dispose()}});gl.dispose();gl.forceContextLoss();cv.remove()};
 let size,orbit;
 try{
  const g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data,"");model=g.scene;
 }catch(e){tidy();throw e}
 // Big textures fill a phone's memory and close the page: make them smaller before they reach the graphics chip.
 const most=phone?1024:2048,done=new Set();
 model.traverse(o=>{for(const m of [o.material||[]].flat()){m.side=T.DoubleSide;for(const k in m){const t=m[k];if(!t?.isTexture||done.has(t.source))continue;done.add(t.source);const i=t.image,b=Math.max(i?.width||0,i?.height||0);if(b<=most)continue;const c=document.createElement("canvas");c.width=Math.max(1,i.width*most/b|0);c.height=Math.max(1,i.height*most/b|0);c.getContext("2d").drawImage(i,0,0,c.width,c.height);t.source.data=c;i.close?.();t.needsUpdate=true}}});
 model.updateMatrixWorld(true);let box=new T.Box3().setFromObject(model,true);if(box.isEmpty()){tidy();throw new Error("empty")}
 // Put the middle of the floor at zero.
 const mid=box.getCenter(new T.Vector3());model.position.sub(new T.Vector3(mid.x,box.min.y,mid.z));model.updateMatrixWorld(true);box=new T.Box3().setFromObject(model,true);
 const s=box.getSize(new T.Vector3()),wide=Math.hypot(s.x,s.z),far=Math.max(wide,s.y);cam.near=Math.max(.02,far/2000);cam.far=far*20;
 scene.background=new T.Color(0xe9ecef);scene.add(model,new T.HemisphereLight(0xffffff,0xe6e1da,2.5));
 for(const [x,y,z,p] of [[3,6,4,.9],[-5,2,-2,.45]]){const l=new T.DirectionalLight(0xffffff,p);l.position.set(x,y,z);scene.add(l)}
 const ray=new T.Raycaster(),hit=(x,y)=>{ray.setFromCamera(new T.Vector2(x,y),cam);return ray.intersectObject(model,true)[0]};
 // Is there a ceiling? Look straight down at a few places; if most of them meet something close to the top, start with it cut off.
 let tops=[];for(let i=1;i<6;i++)for(let k=1;k<6;k++){ray.set(new T.Vector3(box.min.x+s.x*i/6,box.max.y+1,box.min.z+s.z*k/6),new T.Vector3(0,-1,0));const h=ray.intersectObject(model,true)[0];tops.push(h?h.point.y:0)}
 const high=tops.filter(y=>y>s.y*.8),roof=high.length>12,start=roof?Math.max(.55,(Math.min(...high)-.35*Math.min(1,s.y/2.7))/s.y):1;
 const plane=new T.Plane(new T.Vector3(0,-1,0),s.y*2);gl.clippingPlanes=[plane];
 let cut=start,mode="out";const canStand=s.y>1.9&&s.y<60&&Math.min(s.x,s.z)>1.5&&wide<400;
 orbit=new OrbitControls(cam,cv);orbit.maxPolarAngle=Math.PI*.495;orbit.minDistance=far*.05;orbit.maxDistance=far*4;orbit.zoomSpeed=1.2;
 const draw=()=>{if(!dead&&!frame)frame=requestAnimationFrame(()=>{frame=0;if(!dead)gl.render(scene,cam)})};orbit.addEventListener("change",draw);
 const setCut=v=>{cut=v;plane.constant=mode==="in"||v>=.995?s.y*2:s.y*v;draw()};
 const fit=()=>{const w=holder.clientWidth,h=holder.clientHeight;if(!w||!h)return;gl.setPixelRatio(Math.min(devicePixelRatio||1,2));gl.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();draw()};
 const outside=()=>{mode="out";orbit.enabled=true;cam.fov=50;fit();const v=cam.fov*Math.PI/360,ang=Math.min(v,Math.atan(Math.tan(v)*cam.aspect)),d=Math.hypot(wide,s.y)/2/Math.sin(ang)*1.02,up=(roof?54:32)*Math.PI/180,sx=.55;orbit.target.set(0,s.y*.38,0);cam.up.set(0,1,0);cam.position.set(Math.sin(sx)*Math.cos(up)*d,s.y*.38+Math.sin(up)*d,Math.cos(sx)*Math.cos(up)*d);orbit.update();setCut(cut);draw()};
 let yaw=0,tilt=0,walking=0;const look=()=>{cam.rotation.set(tilt,yaw,0,"YXZ");draw()};
 // How far one can go that way before something solid.
 const clear=(from,dir,n)=>{ray.set(from,dir);const h=ray.intersectObject(model,true)[0];return h?Math.max(0,Math.min(n,h.distance-.35)):n};
 const floorAt=(x,z,from)=>{ray.set(new T.Vector3(x,from,z),new T.Vector3(0,-1,0));return ray.intersectObject(model,true)[0]};
 // The floor is the height that most places share. Slabs, skirting or a step can sit lower than it.
 const spots=[];for(let i=1;i<9;i++)for(let k=1;k<9;k++)spots.push([i/9,k/9]);spots.sort((a,b)=>Math.hypot(a[0]-.5,a[1]-.5)-Math.hypot(b[0]-.5,b[1]-.5));let ground=null;
 const findFloor=()=>{const bins={},t0=performance.now();for(const p of spots){if(performance.now()-t0>500&&Object.keys(bins).length)break;const h=floorAt(box.min.x+s.x*p[0],box.min.z+s.z*p[1],Math.min(1.9,s.y*.7));p.y=h?h.point.y:null;if(h&&h.point.y<Math.min(1.2,s.y*.4)){const b=Math.round(h.point.y/.06);(bins[b]??=[]).push(h.point.y)}}const l=Object.values(bins).sort((a,b)=>b.length-a.length)[0];ground=l?l.reduce((a,b)=>a+b,0)/l.length:0};
 const inside=at=>{mode="in";orbit.enabled=false;cam.fov=68;fit();if(ground===null)findFloor();const eye=ground+Math.min(EYE,(s.y-ground)*.62);
  // Stand where there is the most empty space, and face the longest view.
  let best=null;const t0=performance.now();
  // Someone tapped a place from above: stand there, a little away from walls, facing the longest view.
  if(at){const p=new T.Vector3(at.x,eye,at.z);for(let a=0;a<8;a++){const t=a*Math.PI/4,v=new T.Vector3(Math.sin(t),0,Math.cos(t)),d=clear(p,v,.45);if(d<.45)p.addScaledVector(v,-(.45-d)*.6)}let long=0,ya=0;for(let a=0;a<8;a++){const t=a*Math.PI/4,d=clear(p,new T.Vector3(-Math.sin(t),0,-Math.cos(t)),30);if(d<29&&d>long){long=d;ya=t}}best={p,ya}}
  else for(const q of spots){if(performance.now()-t0>900)break;if(q.y==null||Math.abs(q.y-ground)>.09)continue;const p=new T.Vector3(box.min.x+s.x*q[0],eye,box.min.z+s.z*q[1]);let near=9,long=0,ya=0;for(let a=0;a<8;a++){const t=a*Math.PI/4,d=clear(p,new T.Vector3(-Math.sin(t),0,-Math.cos(t)),30);if(d>=29)continue;near=Math.min(near,d);if(d>long){long=d;ya=t}}const score=Math.min(near,.5)*4+long;if(near<9&&(!best||score>best.score))best={score,p,ya}}
  cam.position.copy(best?best.p:new T.Vector3(0,eye,0));yaw=best?best.ya:0;tilt=-.06;setCut(cut);look()};
 const walk=to=>{cancelAnimationFrame(walking);const a=cam.position.clone(),t0=performance.now(),still=matchMedia("(prefers-reduced-motion: reduce)").matches;const step=t=>{if(dead||mode!=="in")return;const k=still?1:Math.min(1,(t-t0)/450),e=k*(2-k);cam.position.lerpVectors(a,to,e);draw();if(k<1)walking=requestAnimationFrame(step)};walking=requestAnimationFrame(step)};
 const go=n=>{const dir=new T.Vector3(-Math.sin(yaw)*Math.sign(n),0,-Math.cos(yaw)*Math.sign(n)),d=clear(cam.position,dir,Math.abs(n));if(d>.02)walk(cam.position.clone().addScaledVector(dir,d))};
 const tapped=(x,y)=>{const h=hit(x,y);if(!h)return;const to=h.point.clone().setY(cam.position.y).sub(cam.position),n=to.length();if(n<.1)return;to.normalize();const d=clear(cam.position,to,Math.min(n,4));if(d>.05)walk(cam.position.clone().addScaledVector(to,d))};
 // Inside: drag to look, two fingers to come closer, tap to walk.
 const fingers=new Map();let moved=0,gap=0;
 cv.addEventListener("pointerdown",e=>{if(mode!=="in")return;fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size===1)moved=0;else moved=99;gap=0;cv.setPointerCapture(e.pointerId)});
 cv.addEventListener("pointermove",e=>{const p=fingers.get(e.pointerId);if(!p||mode!=="in")return;const dx=e.clientX-p[0],dy=e.clientY-p[1];fingers.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);if(fingers.size===1){const k=cam.fov*Math.PI/180/cv.clientHeight;yaw+=dx*k;tilt=Math.max(-1.4,Math.min(1.4,tilt+dy*k));look()}else{const [a,b]=[...fingers.values()],n=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom(gap/n);gap=n}});
 const up=e=>{const on=fingers.delete(e.pointerId);gap=0;if(on&&e.type==="pointerup"&&!fingers.size&&moved<9&&mode==="in"){const r=cv.getBoundingClientRect();tapped((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)}};
 for(const t of ["pointerup","pointercancel"])cv.addEventListener(t,up);
 // From above: a tap (not a drag) on a room goes inside it.
 let press=null;cv.addEventListener("pointerdown",e=>{press=mode==="out"&&e.isPrimary&&!e.button?[e.clientX,e.clientY,performance.now()]:null});cv.addEventListener("pointermove",e=>{if(press&&(!e.isPrimary||Math.hypot(e.clientX-press[0],e.clientY-press[1])>9))press=null});
 cv.addEventListener("pointerup",e=>{if(!press||mode!=="out"||!canStand||performance.now()-press[2]>600)return;press=null;const r=cv.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);const from=ray.ray.clone();if(ground===null)findFloor();ray.ray.copy(from);const flat=new T.Vector3(),way=from.direction.clone().setY(0).normalize();
  // The floor, a bed or a table is used as it is. For a wall, a curtain, a fan or a lamp: the floor just in front of it, if there is one.
  let place=null;for(const x of ray.intersectObject(model,true)){if(x.point.y>plane.constant)continue;if(x.point.y>ground-.1&&x.point.y<ground+1&&Math.abs(flat.copy(x.face.normal).transformDirection(x.object.matrixWorld).y)>.7){place=x.point;break}const p=x.point.clone().addScaledVector(way,-.5),f=floorAt(p.x,p.z,Math.max(ground+.1,Math.min(x.point.y,ground+1.9)));if(f&&f.point.y>ground-.1&&f.point.y<ground+1){place=p;break}}
  if(place){inside(place);stood()}
 });
 const zoom=k=>{cam.fov=Math.max(18,Math.min(80,cam.fov*k));cam.updateProjectionMatrix();draw()};
 cv.addEventListener("wheel",e=>{if(mode!=="in")return;e.preventDefault();zoom(1+Math.max(-.15,Math.min(.15,e.deltaY*.002)))},{passive:false});
 cv.addEventListener("keydown",e=>{const k=e.key;if(!/^Arrow/.test(k))return;e.preventDefault();if(mode==="in"){if(k==="ArrowUp")go(.6);else if(k==="ArrowDown")go(-.6);else{yaw+=(k==="ArrowLeft"?1:-1)*.2;look()}}else{const o=cam.position.clone().sub(orbit.target),q=new T.Spherical().setFromVector3(o);if(k==="ArrowLeft")q.theta-=.2;if(k==="ArrowRight")q.theta+=.2;if(k==="ArrowUp")q.phi=Math.max(.02,q.phi-.12);if(k==="ArrowDown")q.phi=Math.min(orbit.maxPolarAngle,q.phi+.12);cam.position.copy(orbit.target).add(o.setFromSpherical(q));orbit.update();draw()}});
 cv.addEventListener("webglcontextlost",e=>{e.preventDefault();if(!dead)lost()});
 holder.append(cv);size=new ResizeObserver(fit);size.observe(holder);outside();cv.focus({preventScroll:true});
 return {close:tidy,outside:()=>{cut=start;outside();return start},inside:()=>inside(),go,setCut,canStand,start,size:[s.x,s.y,s.z],get mode(){return mode},get place(){return {p:cam.position.toArray(),yaw,tilt,fov:cam.fov}},shot:()=>{gl.render(scene,cam);return cv.toDataURL("image/png")}};
}
