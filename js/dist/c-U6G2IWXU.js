import{B as v,C as K,D as z,E as B,F as O,G,I as T,J as W,K as J,L as P,N as Q,O as V,S as E}from"./c-UH3ICTMY.js";import{Oa as o,Va as U}from"./c-COQRLU7M.js";import"./c-CSTAI57L.js";import{a as y}from"./c-TM7KLOOL.js";import"./c-N5HCU273.js";import"./c-DBDDBN5B.js";import{ic as H}from"./c-CHQ2TRXW.js";import"./c-OVDWEPUY.js";import"./c-WBXQ57MT.js";import{Ga as j,Ha as D,J as A,c as S,d as N,ea as F,ia as M,sa as C,va as I,xa as f}from"./c-YOJKNCRQ.js";import{g as t,j as _,l as m}from"./c-L3A65B2R.js";import"./c-RFZXABSU.js";import"./c-VHNSBD2M.js";var p={placementDuels:3,win:30,loss:20,tiers:[["bronze",0],["silver",300],["gold",700],["platinum",1200],["diamond",1800],["champion",2500]],stakeCap:{bronze:200,silver:400,gold:700,platinum:1200,diamond:2e3,champion:3e3},weekCapTimes:2,maxActive:3,windows:[1,3,7],kinds:{distance:["run","bike","swim"],longest:["run","bike","swim"],fastest:["run","bike","swim"]}},w=p.tiers.map(([e])=>e);function L(e,n){if((Number(n)||0)<p.placementDuels)return"placement";let c=w[0];for(let[a,r]of p.tiers)(Number(e)||0)>=r&&(c=a);return c}var R=e=>e==="placement"?w[0]:e;function X(e,n){let c=L(e,n);if(c==="placement")return null;let a=w.indexOf(c);return a<w.length-1?{tier:w[a+1],at:p.tiers[a+1][1],from:p.tiers[a][1]}:null}var q=e=>p.stakeCap[R(e)];var ee=e=>new URL(`../../icons/UI/ranks/rank-${e}.webp`,import.meta.url).href,te=e=>_(e,{weekday:"short",day:"numeric",month:"short"}),re={distance:"route",longest:"clock",fastest:"bolt"},ae=()=>typeof navigator>"u"||navigator.onLine!==!1;function Y(){let e=W(),n=Number(e?.trophies)||0,c=Number(e?.duels)||0,a=e?.tier||L(n,c);return{trophies:n,duels:c,tier:a,board:e?.board||R(a)}}async function xe(){let{cover:e,uncover:n}=await import("./c-NVFJBKBT.js");await e("gate"),se(),requestAnimationFrame(()=>requestAnimationFrame(()=>n()))}function ne(e){let n=X(e.trophies,e.duels),c,a;if(e.tier==="placement"){let r=p.placementDuels;c=e.duels/r,a=t("ranked.placementLeft",{n:m(Math.min(r,e.duels+1)),of:m(r)})}else n?(c=(e.trophies-n.from)/(n.at-n.from),a=t("ranked.toNext",{n:m(n.at-e.trophies),tier:t(`ranked.tier.${n.tier}`)})):(c=1,a=t("ranked.top"));return`<section class="rk-card" aria-label="${o(t(`ranked.tier.${e.tier}`))}">
    <img class="rk-badge" src="${ee(e.tier)}" alt="" width="96" height="96" decoding="async">
    <div class="rk-who">
      <b class="rk-tier">${o(t(`ranked.tier.${e.tier}`))}</b>
      <span class="rk-trophies">${f("trophy")} <b class="data-num">${o(t("ranked.trophies",{n:e.trophies}).replace(String(e.trophies),m(e.trophies)))}</b></span>
      <div class="rk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(c*100)}"><i style="width:${Math.max(0,Math.min(1,c))*100}%"></i></div>
      <small class="rk-next">${o(a)}</small>
    </div>
  </section>`}function se(){let e=null,n=C("ranked",{className:"gear-layer",instant:!0,reuse:!1,onClose:()=>e?.()}),c=()=>{let a=G(),r=S(),u=Y(),h;if(!O())h=U({who:t("ranked.title"),icon:"trophy",text:t("chx.signIn"),cls:"empty-dlg"});else if(!a.ready)h=`<p class="gw-note">${t("chx.loading")}</p>`;else{let i=a.list.filter(l=>l.visibility==="ranked"),d=i.filter(l=>T(l.id)==="joined"&&l.state!=="cancelled").sort((l,b)=>String(b.starts_on).localeCompare(String(l.starts_on))).slice(0,8),s=i.filter(l=>l.rank_tier===u.board&&K(l,r)==="open"&&!T(l.id)),k=l=>`<div class="chc-list">${l.map(b=>V(b)).join("")}</div>`;h=`${u.tier==="placement"?`<p class="gw-note rk-place">${t("ranked.placementNote",{of:p.placementDuels})}</p>`:""}
        ${d.length?`<section class="gw-row"><h3 class="gw-row-h">${t("ranked.yours")}</h3>${k(d)}</section>`:""}
        <section class="gw-row rk-board"><h3 class="gw-row-h">${t("ranked.board",{tier:o(t(`ranked.tier.${u.board}`))})}</h3>
          ${s.length?k(s):`<p class="gw-note">${t("ranked.boardEmpty")}</p>`}
          <p class="gw-note">${t("ranked.boardNote")}</p></section>`}let $=n.querySelector(".fh-screen")?.scrollTop||0;n.innerHTML=`<div class="fh-screen gw-screen rk-screen" data-tier="${o(u.board)}" role="dialog" aria-modal="true" aria-labelledby="rk-title">
      ${D({lead:"back",icon:"trophy",title:t("ranked.title"),id:"rk-title",action:""})}
      ${ne(u)}
      ${O()?`<div class="ch-new-row"><button class="btn primary" data-rk-post>${f("plus")} ${t("ranked.post")}</button></div>`:""}
      ${h}
      <details class="cho-rules"><summary>${t("ranked.how")}</summary><ul>
        <li>${t("ranked.term.trophies",{win:p.win,loss:p.loss})}</li>
        <li>${t("ranked.term.placement",{n:p.placementDuels})}</li>
        <li>${t("ranked.term.pot",{fee:v.feeBp/100})}</li>
        <li>${t("ranked.term.cap",{tier:o(t(`ranked.tier.${u.board}`)),n:m(q(u.board))})}</li>
        <li>${t("ranked.term.limits",{max:p.maxActive})}</li></ul></details>
      <p class="gw-note gw-honest">${f("check")} ${t("ranked.honest")}</p>
    </div>`,$&&(n.querySelector(".fh-screen").scrollTop=$)};return e=B(()=>{n.isConnected&&c()}),n.onclick=a=>{if(a.target.closest("[data-rk-post]")){y("tick"),oe();return}let r=a.target.closest("[data-ch-open]");r&&E(r.dataset.chOpen)},n.onkeydown=a=>{(a.key==="Enter"||a.key===" ")&&a.target.matches(".chc[data-ch-open]")&&(a.preventDefault(),E(a.target.dataset.chOpen))},c(),P(),n}function oe(){let e=C("ranked-new",{className:"gear-layer",instant:!0,reuse:!1}),n=S(),c=Y(),a=q(c.board),r={kind:"distance",sport:"run",days:3,stake:0,dist:"5k",targetMin:60},u=()=>({kind:r.kind,sport:r.sport,days:r.days,stake:Math.max(0,Math.min(a,Math.round(Number(r.stake)||0))),params:r.kind==="fastest"?{dist:r.dist}:r.kind==="longest"?{targetMin:Math.round(Number(r.targetMin)||0)}:{}}),h=(i,d,s,k)=>`<div class="rk-chips" role="group" aria-label="${o(t(`ranked.f.${i}`))}">${d.map(l=>`<button type="button" class="rk-chip" data-rk-f="${i}" data-v="${o(l)}" aria-pressed="${String(l)===String(s)}">${k(l)}</button>`).join("")}</div>`,$=()=>{let i=Object.keys(v.fastest[r.sport]||{});r.kind==="fastest"&&!i.includes(r.dist)&&(r.dist=i[0]);let d=v.longestMaxMin[r.sport],s=u(),k=Number(s.params.targetMin),l=r.kind==="longest"&&!(k>=10&&k<=d)?t("chx.err.target"):null,b=H(A()).coins,x=s.stake>b?t("chx.err.balance"):null,Z={...s,starts_on:N(n,1),ends_on:N(n,s.days),payout:"winner"};e.innerHTML=`<div class="fh-screen gw-screen rk-screen chn-screen" data-tier="${o(c.board)}" role="dialog" aria-modal="true" aria-labelledby="rkn-title">
      ${D({lead:"back",icon:"plus",title:t("ranked.new"),id:"rkn-title",action:""})}
      <form class="chn-form rk-form" data-rk-form>
        <h3 class="gw-row-h">${t("ranked.f.kind")}</h3>
        ${h("kind",Object.keys(p.kinds),r.kind,g=>`${f(re[g])} ${o(t(`chx.kind.${g}`))}`)}
        <h3 class="gw-row-h">${t("ranked.f.sport")}</h3>
        ${h("sport",p.kinds[r.kind],r.sport,g=>o(t(`chx.sport.${g}`)))}
        ${r.kind==="fastest"?`<h3 class="gw-row-h">${t("ranked.f.dist")}</h3>${h("dist",i,r.dist,g=>o(t(`ch.dist.${g}`)))}`:""}
        ${r.kind==="longest"?`<label class="field"><span>${t("ranked.f.target",{max:d})}</span><input type="number" name="targetMin" min="10" max="${d}" step="5" inputmode="numeric" value="${o(r.targetMin)}"></label>`:""}
        <h3 class="gw-row-h">${t("ranked.f.days")}</h3>
        ${h("days",p.windows,r.days,g=>o(t("ranked.days",{n:g})))}
        <label class="field rk-stake"><span>${t("ranked.f.stake",{max:m(a)})}</span>
          <input type="range" name="stake" min="0" max="${a}" step="${a>=1e3?50:10}" value="${s.stake}">
          <b class="rk-stake-n">${s.stake?`${f("coin","cur-ico")} <span class="data-num">${m(s.stake)}</span>`:o(t("chx.free"))}</b></label>
        <div class="chn-preview" aria-live="polite">
          <p class="chc-rule">${o(z(Z,te))}</p>
          <p class="gw-note">${t("ranked.when",{days:o(t("ranked.days",{n:s.days}))})}</p>
          ${s.stake?`<p class="gw-note">${t("ranked.stakeNote",{n:m(s.stake)})}</p>`:""}
          ${l||x?`<p class="ch-block">${f("warn")} ${o(l||x)}</p>`:""}
        </div>
        <button class="btn primary block" type="submit" ${l||x||!ae()?"disabled":""}>${s.stake?t("ranked.postStake",{n:m(s.stake)}):t("ranked.postFree")}</button>
      </form>
    </div>`};e.onclick=i=>{let d=i.target.closest("[data-rk-f]");if(!d)return;y("tick");let s=d.dataset.rkF,k=d.dataset.v;r[s]=s==="days"?Number(k):k,s==="kind"&&!p.kinds[r.kind].includes(r.sport)&&(r.sport=p.kinds[r.kind][0]);let l=e.querySelector(".fh-screen")?.scrollTop||0;$(),e.querySelector(".fh-screen").scrollTop=l,e.querySelector(`[data-rk-f="${s}"][data-v="${CSS.escape(String(k))}"]`)?.focus({preventScroll:!0})},e.oninput=i=>{if(i.target.name!=="stake")return;r.stake=Number(i.target.value)||0;let d=e.querySelector(".rk-stake-n");d&&(d.innerHTML=r.stake?`${f("coin","cur-ico")} <span class="data-num">${m(r.stake)}</span>`:o(t("chx.free")))},e.onchange=i=>{if(!i.target.name)return;r[i.target.name]=i.target.value;let d=e.querySelector(".fh-screen")?.scrollTop||0;$(),e.querySelector(".fh-screen").scrollTop=d},e.onsubmit=async i=>{if(!i.target.matches("[data-rk-form]"))return;i.preventDefault();let d=i.target.querySelector('[type="submit"]');await j(d,async()=>{try{await Q(u()),F(),y("record"),M(`<b>${o(t("ranked.posted",{tier:t(`ranked.tier.${c.board}`)}))}</b>`,{icon:f("trophy")}),I(e)}catch(s){M(o(J(s)),{icon:f("warn")})}})},$()}export{xe as enterRanked,se as openRanked};
