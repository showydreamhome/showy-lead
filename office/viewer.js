"use strict";
/* Photos and drawings open on top of the page, with Close. The phone's own Back button closes them too. Used by the team page and the client page. */
(()=>{
 const icon=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,box=document.createElement("dialog");
 box.id="viewer";box.setAttribute("aria-label","Photo");
 box.innerHTML=`<div class="vtop"><button type="button" data-do="close">${icon('<path d="M15 5l-7 7 7 7"/>')}Back</button><span role="status"></span><button type="button" data-do="close" class="x" aria-label="Close">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}Close</button></div><div class="vpic"><img alt=""></div><div class="vend"><button type="button" data-do="prev">${icon('<path d="M15 5l-7 7 7 7"/>')}Previous</button><button type="button" data-do="zoom"></button><button type="button" data-do="next">Next${icon('<path d="M9 5l7 7-7 7"/>')}</button></div>`;
 document.body.append(box);
 const q=s=>box.querySelector(s),img=q("img"),pic=q(".vpic");let list=[],at=0,from=null,down=null;
 const zoom=on=>{box.classList.toggle("big",on);q("[data-do=zoom]").textContent=on?"Smaller":"Bigger";if(on){pic.scrollLeft=(pic.scrollWidth-pic.clientWidth)/2;pic.scrollTop=(pic.scrollHeight-pic.clientHeight)/2}};
 const show=k=>{at=k;zoom(false);img.src=list[k];img.alt=`Photo ${k+1} of ${list.length}`;q("[role=status]").textContent=list.length>1?`${k+1} of ${list.length}`:"";for(const [d,off] of [["prev",k===0],["next",k===list.length-1]]){const b=q(`[data-do=${d}]`);b.hidden=list.length<2;b.disabled=off}};
 const shut=()=>{if(box.open){box.close();img.removeAttribute("src");if(from?.isConnected)from.focus({preventScroll:true})}};
 const close=()=>window.history.state?.viewer?window.history.back():shut();          // history.back() ends in popstate, which shuts it
 addEventListener("popstate",shut);
 img.onerror=()=>{if(img.hasAttribute("src"))q("[role=status]").textContent="Photo didn't load. Check your internet."};
 box.addEventListener("cancel",e=>{e.preventDefault();close()});
 box.addEventListener("click",e=>{const d=e.target.closest("[data-do]")?.dataset.do;if(d==="close"||e.target===pic&&!box.classList.contains("big"))close();else if(d==="zoom"||e.target===img)zoom(!box.classList.contains("big"));else if(d==="prev")show(at-1);else if(d==="next")show(at+1)});
 box.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"&&at>0)show(at-1);if(e.key==="ArrowRight"&&at<list.length-1)show(at+1)});
 // Swipe sideways for the next photo.
 pic.addEventListener("touchstart",e=>down=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null,{passive:true});
 pic.addEventListener("touchend",e=>{if(!down||box.classList.contains("big"))return;const t=e.changedTouches[0],x=t.clientX-down[0],y=t.clientY-down[1];down=null;if(Math.abs(x)<60||Math.abs(x)<Math.abs(y)*1.5)return;if(x<0&&at<list.length-1)show(at+1);if(x>0&&at>0)show(at-1)},{passive:true});
 document.addEventListener("click",e=>{
  const a=e.target.closest(".shots a,a.full,.news a");if(!a||!a.querySelector("img")||e.metaKey||e.ctrlKey)return;
  e.preventDefault();const all=[...a.parentElement.children].filter(x=>x.matches("a")&&x.querySelector("img"));from=a;list=all.map(x=>x.href);window.history.pushState({viewer:true},"");box.showModal();show(all.indexOf(a));
 });
})();
