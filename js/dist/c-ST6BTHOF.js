import{B as v,C as G,D as K,E as z,F as E,G as B,I as L,J as P,K as W,L as J,N as Q,O as V,S as O}from"./c-BHMDTBBP.js";import{La as o,Ra as U}from"./c-MKJ2ROBG.js";import"./c-P4UOGYG2.js";import{a as y}from"./c-TM7KLOOL.js";import"./c-R5WPMUQ6.js";import"./c-4VXPEM3V.js";import{kc as H}from"./c-URDSILJB.js";import"./c-4BRJQOM3.js";import"./c-Y3TUX33W.js";import{E as j,F as D,g as F,k as M,q as C,t as I,v as g}from"./c-QLFBMTXX.js";import"./c-RL77TTD5.js";import{P as _,c as S,d as N}from"./c-G2FJ2AU6.js";import{g as e,j as A,l as f}from"./c-6YO5RVT3.js";import"./c-TIXC7UUI.js";import"./c-VHNSBD2M.js";var p={placementDuels:3,win:30,loss:20,tiers:[["bronze",0],["silver",300],["gold",700],["platinum",1200],["diamond",1800],["champion",2500]],stakeCap:{bronze:200,silver:400,gold:700,platinum:1200,diamond:2e3,champion:3e3},weekCapTimes:2,maxActive:3,windows:[1,3,7],kinds:{distance:["run","bike","swim"],longest:["run","bike","swim"],fastest:["run","bike","swim"]}},w=p.tiers.map(([t])=>t);function R(t,n){if((Number(n)||0)<p.placementDuels)return"placement";let c=w[0];for(let[a,r]of p.tiers)(Number(t)||0)>=r&&(c=a);return c}var T=t=>t==="placement"?w[0]:t;function X(t,n){let c=R(t,n);if(c==="placement")return null;let a=w.indexOf(c);return a<w.length-1?{tier:w[a+1],at:p.tiers[a+1][1],from:p.tiers[a][1]}:null}var q=t=>p.stakeCap[T(t)];var ee=t=>new URL(`../../icons/UI/ranks/rank-${t}.webp`,import.meta.url).href,te=t=>A(t,{weekday:"short",day:"numeric",month:"short"}),re={distance:"route",longest:"clock",fastest:"bolt"},ae=()=>typeof navigator>"u"||navigator.onLine!==!1;function Y(){let t=P(),n=Number(t?.trophies)||0,c=Number(t?.duels)||0,a=t?.tier||R(n,c);return{trophies:n,duels:c,tier:a,board:t?.board||T(a)}}async function xe(){let{cover:t,uncover:n}=await import("./c-X4SOK3EM.js");await t("gate"),se(),requestAnimationFrame(()=>requestAnimationFrame(()=>n()))}function ne(t){let n=X(t.trophies,t.duels),c,a;if(t.tier==="placement"){let r=p.placementDuels;c=t.duels/r,a=e("ranked.placementLeft",{n:f(Math.min(r,t.duels+1)),of:f(r)})}else n?(c=(t.trophies-n.from)/(n.at-n.from),a=e("ranked.toNext",{n:f(n.at-t.trophies),tier:e(`ranked.tier.${n.tier}`)})):(c=1,a=e("ranked.top"));return`<section class="rk-card" aria-label="${o(e(`ranked.tier.${t.tier}`))}">
    <img class="rk-badge" src="${ee(t.tier)}" alt="" width="96" height="96" decoding="async">
    <div class="rk-who">
      <b class="rk-tier">${o(e(`ranked.tier.${t.tier}`))}</b>
      <span class="rk-trophies">${g("trophy")} <b class="data-num">${o(e("ranked.trophies",{n:t.trophies}).replace(String(t.trophies),f(t.trophies)))}</b></span>
      <div class="rk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(c*100)}"><i style="width:${Math.max(0,Math.min(1,c))*100}%"></i></div>
      <small class="rk-next">${o(a)}</small>
    </div>
  </section>`}function se(){let t=null,n=C("ranked",{className:"gear-layer",instant:!0,reuse:!1,onClose:()=>t?.()}),c=()=>{let a=B(),r=S(),m=Y(),k;if(!E())k=U({who:e("ranked.title"),icon:"trophy",text:e("chx.signIn"),cls:"empty-dlg"});else if(!a.ready)k=`<p class="gw-note">${e("chx.loading")}</p>`;else{let i=a.list.filter(l=>l.visibility==="ranked"),d=i.filter(l=>L(l.id)==="joined"&&l.state!=="cancelled").sort((l,$)=>String($.starts_on).localeCompare(String(l.starts_on))).slice(0,8),s=i.filter(l=>l.rank_tier===m.board&&G(l,r)==="open"&&!L(l.id)),u=l=>`<div class="chc-list">${l.map($=>V($)).join("")}</div>`;k=`${m.tier==="placement"?`<p class="gw-note rk-place">${e("ranked.placementNote",{of:p.placementDuels})}</p>`:""}
        ${d.length?`<section class="gw-row"><h3 class="gw-row-h">${e("ranked.yours")}</h3>${u(d)}</section>`:""}
        <section class="gw-row rk-board"><h3 class="gw-row-h">${e("ranked.board",{tier:o(e(`ranked.tier.${m.board}`))})}</h3>
          ${s.length?u(s):`<p class="gw-note">${e("ranked.boardEmpty")}</p>`}
          <p class="gw-note">${e("ranked.boardNote")}</p></section>`}let b=n.querySelector(".fh-screen")?.scrollTop||0;n.innerHTML=`<div class="fh-screen gw-screen rk-screen" data-tier="${o(m.board)}" role="dialog" aria-modal="true" aria-labelledby="rk-title">
      ${D({lead:"back",icon:"trophy",title:e("ranked.title"),id:"rk-title",action:""})}
      ${ne(m)}
      <section class="sg-entry" aria-labelledby="sg-entry-h">
        <img src="icons/siege/hex-arena.webp" width="72" height="72" alt="" decoding="async">
        <div><b id="sg-entry-h">${e("siege.enter")}</b><small>${e("siege.enterNote")}</small></div>
        <div class="sg-entry-btns"><button class="btn primary" data-sg-enter="lobby">${e("siege.lobby.title")}</button></div>
      </section>
      ${E()?`<div class="ch-new-row"><button class="btn primary" data-rk-post>${g("plus")} ${e("ranked.post")}</button></div>`:""}
      ${k}
      <details class="cho-rules"><summary>${e("ranked.how")}</summary><ul>
        <li>${e("ranked.term.trophies",{win:p.win,loss:p.loss})}</li>
        <li>${e("ranked.term.placement",{n:p.placementDuels})}</li>
        <li>${e("ranked.term.pot",{fee:v.feeBp/100})}</li>
        <li>${e("ranked.term.cap",{tier:o(e(`ranked.tier.${m.board}`)),n:f(q(m.board))})}</li>
        <li>${e("ranked.term.limits",{max:p.maxActive})}</li></ul></details>
      <p class="gw-note gw-honest">${g("check")} ${e("ranked.honest")}</p>
    </div>`,b&&(n.querySelector(".fh-screen").scrollTop=b)};return t=z(()=>{n.isConnected&&c()}),n.onclick=a=>{if(a.target.closest("[data-rk-post]")){y("tick"),oe();return}if(a.target.closest("[data-sg-enter]")){y("tick"),import("./c-PGA2BWJI.js").then(k=>k.openSiegeLobby());return}let m=a.target.closest("[data-ch-open]");m&&O(m.dataset.chOpen)},n.onkeydown=a=>{(a.key==="Enter"||a.key===" ")&&a.target.matches(".chc[data-ch-open]")&&(a.preventDefault(),O(a.target.dataset.chOpen))},c(),J(),n}function oe(){let t=C("ranked-new",{className:"gear-layer",instant:!0,reuse:!1}),n=S(),c=Y(),a=q(c.board),r={kind:"distance",sport:"run",days:3,stake:0,dist:"5k",targetMin:60},m=()=>({kind:r.kind,sport:r.sport,days:r.days,stake:Math.max(0,Math.min(a,Math.round(Number(r.stake)||0))),params:r.kind==="fastest"?{dist:r.dist}:r.kind==="longest"?{targetMin:Math.round(Number(r.targetMin)||0)}:{}}),k=(i,d,s,u)=>`<div class="rk-chips" role="group" aria-label="${o(e(`ranked.f.${i}`))}">${d.map(l=>`<button type="button" class="rk-chip" data-rk-f="${i}" data-v="${o(l)}" aria-pressed="${String(l)===String(s)}">${u(l)}</button>`).join("")}</div>`,b=()=>{let i=Object.keys(v.fastest[r.sport]||{});r.kind==="fastest"&&!i.includes(r.dist)&&(r.dist=i[0]);let d=v.longestMaxMin[r.sport],s=m(),u=Number(s.params.targetMin),l=r.kind==="longest"&&!(u>=10&&u<=d)?e("chx.err.target"):null,$=H(_()).coins,x=s.stake>$?e("chx.err.balance"):null,Z={...s,starts_on:N(n,1),ends_on:N(n,s.days),payout:"winner"};t.innerHTML=`<div class="fh-screen gw-screen rk-screen chn-screen" data-tier="${o(c.board)}" role="dialog" aria-modal="true" aria-labelledby="rkn-title">
      ${D({lead:"back",icon:"plus",title:e("ranked.new"),id:"rkn-title",action:""})}
      <form class="chn-form rk-form" data-rk-form>
        <h3 class="gw-row-h">${e("ranked.f.kind")}</h3>
        ${k("kind",Object.keys(p.kinds),r.kind,h=>`${g(re[h])} ${o(e(`chx.kind.${h}`))}`)}
        <h3 class="gw-row-h">${e("ranked.f.sport")}</h3>
        ${k("sport",p.kinds[r.kind],r.sport,h=>o(e(`chx.sport.${h}`)))}
        ${r.kind==="fastest"?`<h3 class="gw-row-h">${e("ranked.f.dist")}</h3>${k("dist",i,r.dist,h=>o(e(`ch.dist.${h}`)))}`:""}
        ${r.kind==="longest"?`<label class="field"><span>${e("ranked.f.target",{max:d})}</span><input type="number" name="targetMin" min="10" max="${d}" step="5" inputmode="numeric" value="${o(r.targetMin)}"></label>`:""}
        <h3 class="gw-row-h">${e("ranked.f.days")}</h3>
        ${k("days",p.windows,r.days,h=>o(e("ranked.days",{n:h})))}
        <label class="field rk-stake"><span>${e("ranked.f.stake",{max:f(a)})}</span>
          <input type="range" name="stake" min="0" max="${a}" step="${a>=1e3?50:10}" value="${s.stake}">
          <b class="rk-stake-n">${s.stake?`<img class="cur-ico is-img" src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt=""> <span class="data-num">${f(s.stake)}</span>`:o(e("chx.free"))}</b></label>
        <div class="chn-preview" aria-live="polite">
          <p class="chc-rule">${o(K(Z,te))}</p>
          <p class="gw-note">${e("ranked.when",{days:o(e("ranked.days",{n:s.days}))})}</p>
          ${s.stake?`<p class="gw-note">${e("ranked.stakeNote",{n:f(s.stake)})}</p>`:""}
          ${l||x?`<p class="ch-block">${g("warn")} ${o(l||x)}</p>`:""}
        </div>
        <button class="btn primary block" type="submit" ${l||x||!ae()?"disabled":""}>${s.stake?e("ranked.postStake",{n:f(s.stake)}):e("ranked.postFree")}</button>
      </form>
    </div>`};t.onclick=i=>{let d=i.target.closest("[data-rk-f]");if(!d)return;y("tick");let s=d.dataset.rkF,u=d.dataset.v;r[s]=s==="days"?Number(u):u,s==="kind"&&!p.kinds[r.kind].includes(r.sport)&&(r.sport=p.kinds[r.kind][0]);let l=t.querySelector(".fh-screen")?.scrollTop||0;b(),t.querySelector(".fh-screen").scrollTop=l,t.querySelector(`[data-rk-f="${s}"][data-v="${CSS.escape(String(u))}"]`)?.focus({preventScroll:!0})},t.oninput=i=>{if(i.target.name!=="stake")return;r.stake=Number(i.target.value)||0;let d=t.querySelector(".rk-stake-n");d&&(d.innerHTML=r.stake?`<img class="cur-ico is-img" src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt=""> <span class="data-num">${f(r.stake)}</span>`:o(e("chx.free")))},t.onchange=i=>{if(!i.target.name)return;r[i.target.name]=i.target.value;let d=t.querySelector(".fh-screen")?.scrollTop||0;b(),t.querySelector(".fh-screen").scrollTop=d},t.onsubmit=async i=>{if(!i.target.matches("[data-rk-form]"))return;i.preventDefault();let d=i.target.querySelector('[type="submit"]');await j(d,async()=>{try{await Q(m()),F(),y("record"),M(`<b>${o(e("ranked.posted",{tier:e(`ranked.tier.${c.board}`)}))}</b>`,{icon:g("trophy")}),I(t)}catch(s){M(o(W(s)),{icon:g("warn")})}})},b()}export{xe as enterRanked,se as openRanked};
