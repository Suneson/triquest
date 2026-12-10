import{Ya as a,z as y}from"./c-KO5RTJX5.js";import{a as f}from"./c-JJVZEIZG.js";import{d as N}from"./c-YM45KAEM.js";import{h as d,i as m,j as g}from"./c-JJHUO3QJ.js";import{F as v,K as L}from"./c-C7GIIF6Z.js";import{g as e}from"./c-S6WP53G3.js";import{a as w}from"./c-AB2LOL74.js";var I="moske-test-levels",h=()=>{try{return N()||w()}catch{return!1}};function u(){try{return JSON.parse(localStorage.getItem(I))||{}}catch{return{}}}function E(o){try{localStorage.setItem(I,JSON.stringify(o))}catch{}}var H=()=>h()&&Number(u().base)||0,J=()=>h()?u().items||{}:{},O=()=>h()?[...d,...y].map(([o])=>({item_id:o})):[],x=()=>document.dispatchEvent(new CustomEvent("dg-room",{bubbles:!0}));function R(){let o=v("test-levels",{className:"gear-layer tl-layer",sheet:!0}),b=()=>{let c=u(),l=c.items||{},s=(r,t,n,i,M,$="")=>`<div class="tl-row">
        ${$?`<img src="${$}" alt="" width="44" height="44" loading="lazy" decoding="async">`:"<span></span>"}
        <span class="tl-name">${a(M)}</span>
        <button type="button" class="fe-step" data-tl="${r}:${t}:-1" aria-label="${a(e("testLevels.down"))}"${n<=1?" disabled":""}>−</button>
        <b class="tl-n">${n}<small>/${i}</small></b>
        <button type="button" class="fe-step" data-tl="${r}:${t}:1" aria-label="${a(e("testLevels.up"))}"${n>=i?" disabled":""}>+</button>
      </div>`,p=["core","machine","show","decor","wall"];o.innerHTML=`<div class="fh-screen gw-screen is-shop tl-screen" role="dialog" aria-modal="true" aria-labelledby="tl-title">
      ${L({title:a(e("testLevels.title")),lead:"back",noLead:!0,id:"tl-title"})}
      <p class="wr-note tl-note">${a(e("testLevels.note"))}</p>
      <section class="wr-sec"><h3>${a(e("testLevels.base"))}</h3>${s("base","base",Number(c.base)||1,10,e("testLevels.platform"))}</section>
      ${p.map(r=>`<section class="wr-sec"><h3>${a(e(`testLevels.group.${r}`))}</h3>
        ${d.filter(t=>t[4]===r).map(([t,,,n])=>{let i=Math.min(m(t),Number(l[t])||1);return s("item",t,i,m(t),`${e(`cp.item.${t}`)} · ${e("testLevels.unlocks",{n})}`,g(t,i))}).join("")}</section>`).join("")}
      <section class="wr-sec fe-actions"><button type="button" class="fe-btn" data-tl-reset>${a(e("testLevels.reset"))}</button></section>
    </div>`};return o.addEventListener("click",c=>{let l=c.target.closest("button");if(!l||!o.contains(l))return;let s=u();if(l.dataset.tl){let[p,r,t]=l.dataset.tl.split(":");p==="base"?s.base=Math.max(1,Math.min(10,(Number(s.base)||1)+Number(t))):(s.items={...s.items||{}},s.items[r]=Math.max(1,Math.min(m(r),(Number(s.items[r])||1)+Number(t))))}else if(l.hasAttribute("data-tl-reset")){E({}),b(),x(),f("tick");return}else return;E(s),b(),x(),f("tick")}),b(),o}export{h as a,H as b,J as c,O as d,R as e};
