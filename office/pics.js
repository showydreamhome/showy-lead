"use strict";
/* Pictures used by the team page and the client page. */
const pie=p=>`<svg class="pie" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" class="ring"/>${p>=100?'<circle cx="20" cy="20" r="17" class="full"/><path class="tk" d="M12 20.500l5.500 5.500L28.500 15"/>':p>0?`<path class="full" d="M20 20V3A17 17 0 ${p>50?1:0} 1 ${(20+17*Math.sin(p/50*Math.PI)).toFixed(2)} ${(20-17*Math.cos(p/50*Math.PI)).toFixed(2)}z"/>`:""}</svg>`;
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
// Pictures live in pics/. The order is the order of work in a house. The server accepts these names, "Carpentry" (the old name of Wood work) and a short name of your own.
const pic=(n,c="pic")=>`<img class="${c}" src="pics/${n}.webp" alt="" width="320" height="320" decoding="async">`;
const WORK={Demolition:"demolition","Civil work":"civil","Slab work":"slab",Fabrication:"fabrication",Waterproofing:"waterproof",Plumbing:"plumbing",Electrical:"electrical",AC:"ac","False ceiling":"ceiling",Tiles:"tiles",Flooring:"flooring","Granite and stone":"stone","Wood work":"carpentry",Kitchen:"kitchen",Painting:"painting",Wallpaper:"wallpaper",Glass:"glass",Curtains:"curtains",Furniture:"furniture","Debris removal":"debris","Site cleaning":"cleaning"};
const OWNWORK=/^[A-Za-z][A-Za-z0-9 &\/-]{1,29}$/;
const STAGEPIC={Design:"design",Material:"material","Site work":"site",Handover:"handover"};
const badge=t=>WORK[t]?pic(WORK[t],"badge"):t?pic("task","badge"):"";
const stageBar=stage=>{const at=STAGES.indexOf(stage);return `<ol class="stages" aria-label="Stage">${STAGES.map((s,k)=>`<li class="${k<at?"was":k===at?"now":""}" ${k===at?'aria-current="step"':""}>${pic(STAGEPIC[s])}<span>${s}</span></li>`).join("")}</ol>`};
