import{a as E,b as H,c as N,d as U}from"./c-M7SOQNNM.js";import{vc as e}from"./c-B643YQJB.js";import"./c-UGWMBX5L.js";import"./c-TDHYNLT5.js";import{a as m}from"./c-ZPBQFG27.js";import"./c-XSZN5HE6.js";import"./c-NVIVG7LB.js";import"./c-O633GY76.js";import"./c-JEIMKCYX.js";import{e as q}from"./c-GNJBP7QP.js";import{F as x,I as A}from"./c-VXEOXAYB.js";import{b as C}from"./c-A3CB5CPD.js";import"./c-WACLXLEW.js";import"./c-RL77TTD5.js";import{Q as M}from"./c-H3NXYJBI.js";import{g as n,l as u}from"./c-YXGH7HOV.js";import"./c-AB2LOL74.js";import"./c-VHNSBD2M.js";var f="icons/battle-pass/";function j(a){let t=new Date(a),r=`${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,"0")}`;return q(M()||[]).filter(i=>String(i.w.date||"").startsWith(r)).reduce((i,l)=>i+l.xp,0)}var B=a=>{let t=Math.floor(a/864e5),r=Math.floor(a%864e5/36e5);return t>0?`${t}d ${r}h`:`${r}h ${Math.floor(a%36e5/6e4)}m`};function O(a,{locked:t,got:r}){let i=H(a),l=n(`bp.reward.${a.kind}`),b=a.n>1||["coins","carbs","medals"].includes(a.kind)?`${u(a.n)}`:"";return`<span class="bp-reward${t?" is-locked":""}${r?" is-got":""}" title="${e(l)}">
    ${i?`<img src="${i}" alt="" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'bp-stand-in',textContent:'${e(a.kind.slice(0,2).toUpperCase())}'}))">`:`<i class="bp-stand-in">${e(a.kind.slice(0,2).toUpperCase())}</i>`}
    ${b?`<b class="bp-n">${b}</b>`:""}
    ${t?'<i class="bp-lock" aria-hidden="true"></i>':""}
    <span class="sr-only">${e(l)}${b?` ${b}`:""}</span>
  </span>`}function J({now:a=Date.now()}={}){let t=x("battle-pass",{className:"bp-layer",instant:!0,reuse:!1}),r=U(a),{m:i}=C(r.month),l=i?.key||"gingerbread",b=E(l),F=j(a),c=N(F),d={pass:!1},P=String(r.month>12?r.month-12:r.month).padStart(2,"0"),g=`${f}month-${P}-${l}.webp`,h=n("bp.bannerAlt",{name:n(`skin.${l}`)}),y=`${f}seasons/season-${String(r.month).padStart(2,"0")}-${l}.webp`,k=new Image;k.onload=()=>{t.style.setProperty("--bp-season",`url('${new URL(y,location.href).href}')`),t.classList.add("has-season")},k.src=y;let w=()=>{let s=b.map(p=>{let v=p.level<=c.level;return`<li class="bp-row${v?" is-reached":""}${p.level===c.level+1?" is-next":""}">
        <div class="bp-plate is-free">${O(p.free,{locked:!1,got:v})}</div>
        <div class="bp-node"><b>${p.level}</b></div>
        <div class="bp-plate is-pass">${O(p.pass,{locked:!d.pass,got:v&&d.pass})}</div>
      </li>`}).join(""),$=Math.round(c.into/c.need*100);t.innerHTML=`<div class="bp-screen" style="--bp-art:url('../${f}')">
      <header class="bp-top">
        <button type="button" class="bp-banner-btn" data-bp-banner aria-label="${e(n("bp.bannerOpen",{name:n(`skin.${l}`)}))}">
          <img class="bp-banner" src="${e(g)}" alt="${e(h)}" onerror="this.style.visibility='hidden'"></button>
        <img class="bp-frame" src="${f}top.webp" alt="">
        <span class="bp-timer">${e(B(r.ends-a))}</span>
        <span class="bp-bar"><i style="width:${$}%"></i><em>${u(c.into)} / ${u(c.need)}</em></span>
        <b class="bp-level" aria-label="${e(n("bp.level",{n:c.level}))}">${c.level}</b>
      </header>
      <div class="bp-heads"><span>${e(n("bp.free"))}</span><span>${e(n("bp.pass"))}</span></div>
      <ol class="bp-track" aria-label="${e(n("bp.title"))}">${s}</ol>
      <footer class="bp-bottom">
        <button type="button" class="b2 is-pass bp-buy" data-bp-buy>${e(n(d.pass?"bp.previewOff":"bp.preview"))}</button>
        <button type="button" class="b2 bp-ok" data-bp-ok>${e(n("bp.ok"))}</button>
      </footer>
    </div>`;let o=t.querySelector(".bp-track"),S=t.querySelector(".bp-row.is-next")||t.querySelector(".bp-row.is-reached"),L=0,T=()=>{let p=o.scrollHeight-o.clientHeight;t.style.setProperty("--bp-climb",p>0?String(Math.min(1,Math.abs(o.scrollTop-L)/p)):"0")};requestAnimationFrame(()=>{o.scrollTop=o.scrollHeight,L=o.scrollTop,S&&(o.scrollTop=S.offsetTop-o.clientHeight/2),T()}),o.addEventListener("scroll",T,{passive:!0})},W=()=>{m("select");let s=document.createElement("div");s.className="bp-view",s.setAttribute("role","dialog"),s.setAttribute("aria-modal","true"),s.setAttribute("aria-label",h),s.innerHTML=`<figure class="bp-view-frame"><img src="${e(g)}" alt="${e(h)}">
      <figcaption>${e(n("bp.viewTitle",{name:n(`skin.${l}`)}))}<small>${e(n("bp.viewNote"))}</small></figcaption></figure>
      <button type="button" class="bp-view-x" data-bp-view-close aria-label="${e(n("sheet.close"))}">${e(n("sheet.close"))}</button>`;let $=()=>{s.classList.add("is-out"),setTimeout(()=>s.remove(),160),t.querySelector("[data-bp-banner]")?.focus()};s.addEventListener("click",o=>{(o.target===s||o.target.closest("[data-bp-view-close]"))&&(m("tick"),$())}),s.addEventListener("keydown",o=>{o.key==="Escape"&&$()}),t.appendChild(s),s.querySelector("[data-bp-view-close]").focus()};return t.onclick=s=>{if(s.target.closest("[data-bp-banner]")){W();return}if(s.target.closest("[data-bp-ok]")){m("tick"),A();return}s.target.closest("[data-bp-buy]")&&(m("select"),d.pass=!d.pass,w())},w(),t}export{J as openBattlePass};
