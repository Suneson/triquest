import{B as w,C as I,D as F,E as G,F as C,G as U,I as D,J as B,K,L as P,N as W,O as z,S as E,U as k,V as J,W as Q,X as V,Y as q}from"./c-ZHSEVKJA.js";import{La as n,Ra as H}from"./c-BX5P42UG.js";import"./c-R55G22SK.js";import{a as y}from"./c-TM7KLOOL.js";import"./c-R5WPMUQ6.js";import"./c-XIYXM3ID.js";import{kc as j}from"./c-CYPQWNAT.js";import"./c-G2KM3QJA.js";import{E as _,F as L,g as O,k as N,q as M,t as A,v as f}from"./c-DWFUCDC4.js";import"./c-RL77TTD5.js";import"./c-4BRJQOM3.js";import{P as T,c as x,d as S}from"./c-RMYVCHLO.js";import{g as e,j as R,l as u}from"./c-MUTUGSQN.js";import"./c-CZMYSVP5.js";import"./c-VHNSBD2M.js";var Z=t=>new URL(`../../icons/UI/ranks/rank-${t}.webp`,import.meta.url).href,ee=t=>R(t,{weekday:"short",day:"numeric",month:"short"}),te={distance:"route",longest:"clock",fastest:"bolt"},ae=()=>typeof navigator>"u"||navigator.onLine!==!1;function X(){let t=B(),o=Number(t?.trophies)||0,d=Number(t?.duels)||0,r=t?.tier||J(o,d);return{trophies:o,duels:d,tier:r,board:t?.board||Q(r)}}async function we(){let{cover:t,uncover:o}=await import("./c-X4SOK3EM.js");await t("gate"),se(),requestAnimationFrame(()=>requestAnimationFrame(()=>o()))}function re(t){let o=V(t.trophies,t.duels),d,r;if(t.tier==="placement"){let a=k.placementDuels;d=t.duels/a,r=e("ranked.placementLeft",{n:u(Math.min(a,t.duels+1)),of:u(a)})}else o?(d=(t.trophies-o.from)/(o.at-o.from),r=e("ranked.toNext",{n:u(o.at-t.trophies),tier:e(`ranked.tier.${o.tier}`)})):(d=1,r=e("ranked.top"));return`<section class="rk-card" aria-label="${n(e(`ranked.tier.${t.tier}`))}">
    <img class="rk-badge" src="${Z(t.tier)}" alt="" width="96" height="96" decoding="async">
    <div class="rk-who">
      <b class="rk-tier">${n(e(`ranked.tier.${t.tier}`))}</b>
      <span class="rk-trophies">${f("trophy")} <b class="data-num">${n(e("ranked.trophies",{n:t.trophies}).replace(String(t.trophies),u(t.trophies)))}</b></span>
      <div class="rk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(d*100)}"><i style="width:${Math.max(0,Math.min(1,d))*100}%"></i></div>
      <small class="rk-next">${n(r)}</small>
    </div>
  </section>`}function se(){let t=null,o=M("ranked",{className:"gear-layer",instant:!0,reuse:!1,onClose:()=>t?.()}),d=()=>{let r=U(),a=x(),p=X(),m;if(!C())m=H({who:e("ranked.title"),icon:"trophy",text:e("chx.signIn"),cls:"empty-dlg"});else if(!r.ready)m=`<p class="gw-note">${e("chx.loading")}</p>`;else{let i=r.list.filter(l=>l.visibility==="ranked"),c=i.filter(l=>D(l.id)==="joined"&&l.state!=="cancelled").sort((l,$)=>String($.starts_on).localeCompare(String(l.starts_on))).slice(0,8),s=i.filter(l=>l.rank_tier===p.board&&I(l,a)==="open"&&!D(l.id)),h=l=>`<div class="chc-list">${l.map($=>z($)).join("")}</div>`;m=`${p.tier==="placement"?`<p class="gw-note rk-place">${e("ranked.placementNote",{of:k.placementDuels})}</p>`:""}
        ${c.length?`<section class="gw-row"><h3 class="gw-row-h">${e("ranked.yours")}</h3>${h(c)}</section>`:""}
        <section class="gw-row rk-board"><h3 class="gw-row-h">${e("ranked.board",{tier:n(e(`ranked.tier.${p.board}`))})}</h3>
          ${s.length?h(s):`<p class="gw-note">${e("ranked.boardEmpty")}</p>`}
          <p class="gw-note">${e("ranked.boardNote")}</p></section>`}let b=o.querySelector(".fh-screen")?.scrollTop||0;o.innerHTML=`<div class="fh-screen gw-screen rk-screen" data-tier="${n(p.board)}" role="dialog" aria-modal="true" aria-labelledby="rk-title">
      ${L({lead:"back",icon:"trophy",title:e("ranked.title"),id:"rk-title",action:""})}
      ${re(p)}
      <section class="sg-entry" aria-labelledby="sg-entry-h">
        <img src="icons/siege/hex-arena.webp" width="72" height="72" alt="" decoding="async">
        <div><b id="sg-entry-h">${e("siege.enter")}</b><small>${e("siege.enterNote")}</small></div>
        <div class="sg-entry-btns"><button class="btn primary" data-sg-enter="lobby">${e("siege.lobby.title")}</button></div>
      </section>
      ${C()?`<div class="ch-new-row"><button class="btn primary" data-rk-post>${f("plus")} ${e("ranked.post")}</button></div>`:""}
      ${m}
      <details class="cho-rules"><summary>${e("ranked.how")}</summary><ul>
        <li>${e("ranked.term.trophies",{win:k.win,loss:k.loss})}</li>
        <li>${e("ranked.term.placement",{n:k.placementDuels})}</li>
        <li>${e("ranked.term.pot",{fee:w.feeBp/100})}</li>
        <li>${e("ranked.term.cap",{tier:n(e(`ranked.tier.${p.board}`)),n:u(q(p.board))})}</li>
        <li>${e("ranked.term.limits",{max:k.maxActive})}</li></ul></details>
      <p class="gw-note gw-honest">${f("check")} ${e("ranked.honest")}</p>
    </div>`,b&&(o.querySelector(".fh-screen").scrollTop=b)};return t=G(()=>{o.isConnected&&d()}),o.onclick=r=>{if(r.target.closest("[data-rk-post]")){y("tick"),ne();return}if(r.target.closest("[data-sg-enter]")){y("tick"),import("./c-Q5UVITNN.js").then(m=>m.openSiegeLobby());return}let p=r.target.closest("[data-ch-open]");p&&E(p.dataset.chOpen)},o.onkeydown=r=>{(r.key==="Enter"||r.key===" ")&&r.target.matches(".chc[data-ch-open]")&&(r.preventDefault(),E(r.target.dataset.chOpen))},d(),P(),o}function ne(){let t=M("ranked-new",{className:"gear-layer",instant:!0,reuse:!1}),o=x(),d=X(),r=q(d.board),a={kind:"distance",sport:"run",days:3,stake:0,dist:"5k",targetMin:60},p=()=>({kind:a.kind,sport:a.sport,days:a.days,stake:Math.max(0,Math.min(r,Math.round(Number(a.stake)||0))),params:a.kind==="fastest"?{dist:a.dist}:a.kind==="longest"?{targetMin:Math.round(Number(a.targetMin)||0)}:{}}),m=(i,c,s,h)=>`<div class="rk-chips" role="group" aria-label="${n(e(`ranked.f.${i}`))}">${c.map(l=>`<button type="button" class="rk-chip" data-rk-f="${i}" data-v="${n(l)}" aria-pressed="${String(l)===String(s)}">${h(l)}</button>`).join("")}</div>`,b=()=>{let i=Object.keys(w.fastest[a.sport]||{});a.kind==="fastest"&&!i.includes(a.dist)&&(a.dist=i[0]);let c=w.longestMaxMin[a.sport],s=p(),h=Number(s.params.targetMin),l=a.kind==="longest"&&!(h>=10&&h<=c)?e("chx.err.target"):null,$=j(T()).coins,v=s.stake>$?e("chx.err.balance"):null,Y={...s,starts_on:S(o,1),ends_on:S(o,s.days),payout:"winner"};t.innerHTML=`<div class="fh-screen gw-screen rk-screen chn-screen" data-tier="${n(d.board)}" role="dialog" aria-modal="true" aria-labelledby="rkn-title">
      ${L({lead:"back",icon:"plus",title:e("ranked.new"),id:"rkn-title",action:""})}
      <form class="chn-form rk-form" data-rk-form>
        <h3 class="gw-row-h">${e("ranked.f.kind")}</h3>
        ${m("kind",Object.keys(k.kinds),a.kind,g=>`${f(te[g])} ${n(e(`chx.kind.${g}`))}`)}
        <h3 class="gw-row-h">${e("ranked.f.sport")}</h3>
        ${m("sport",k.kinds[a.kind],a.sport,g=>n(e(`chx.sport.${g}`)))}
        ${a.kind==="fastest"?`<h3 class="gw-row-h">${e("ranked.f.dist")}</h3>${m("dist",i,a.dist,g=>n(e(`ch.dist.${g}`)))}`:""}
        ${a.kind==="longest"?`<label class="field"><span>${e("ranked.f.target",{max:c})}</span><input type="number" name="targetMin" min="10" max="${c}" step="5" inputmode="numeric" value="${n(a.targetMin)}"></label>`:""}
        <h3 class="gw-row-h">${e("ranked.f.days")}</h3>
        ${m("days",k.windows,a.days,g=>n(e("ranked.days",{n:g})))}
        <label class="field rk-stake"><span>${e("ranked.f.stake",{max:u(r)})}</span>
          <input type="range" name="stake" min="0" max="${r}" step="${r>=1e3?50:10}" value="${s.stake}">
          <b class="rk-stake-n">${s.stake?`<img class="cur-ico is-img" src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt=""> <span class="data-num">${u(s.stake)}</span>`:n(e("chx.free"))}</b></label>
        <div class="chn-preview" aria-live="polite">
          <p class="chc-rule">${n(F(Y,ee))}</p>
          <p class="gw-note">${e("ranked.when",{days:n(e("ranked.days",{n:s.days}))})}</p>
          ${s.stake?`<p class="gw-note">${e("ranked.stakeNote",{n:u(s.stake)})}</p>`:""}
          ${l||v?`<p class="ch-block">${f("warn")} ${n(l||v)}</p>`:""}
        </div>
        <button class="btn primary block" type="submit" ${l||v||!ae()?"disabled":""}>${s.stake?e("ranked.postStake",{n:u(s.stake)}):e("ranked.postFree")}</button>
      </form>
    </div>`};t.onclick=i=>{let c=i.target.closest("[data-rk-f]");if(!c)return;y("tick");let s=c.dataset.rkF,h=c.dataset.v;a[s]=s==="days"?Number(h):h,s==="kind"&&!k.kinds[a.kind].includes(a.sport)&&(a.sport=k.kinds[a.kind][0]);let l=t.querySelector(".fh-screen")?.scrollTop||0;b(),t.querySelector(".fh-screen").scrollTop=l,t.querySelector(`[data-rk-f="${s}"][data-v="${CSS.escape(String(h))}"]`)?.focus({preventScroll:!0})},t.oninput=i=>{if(i.target.name!=="stake")return;a.stake=Number(i.target.value)||0;let c=t.querySelector(".rk-stake-n");c&&(c.innerHTML=a.stake?`<img class="cur-ico is-img" src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt=""> <span class="data-num">${u(a.stake)}</span>`:n(e("chx.free")))},t.onchange=i=>{if(!i.target.name)return;a[i.target.name]=i.target.value;let c=t.querySelector(".fh-screen")?.scrollTop||0;b(),t.querySelector(".fh-screen").scrollTop=c},t.onsubmit=async i=>{if(!i.target.matches("[data-rk-form]"))return;i.preventDefault();let c=i.target.querySelector('[type="submit"]');await _(c,async()=>{try{await W(p()),O(),y("record"),N(`<b>${n(e("ranked.posted",{tier:e(`ranked.tier.${d.board}`)}))}</b>`,{icon:f("trophy")}),A(t)}catch(s){N(n(K(s)),{icon:f("warn")})}})},b()}export{we as enterRanked,se as openRanked};
