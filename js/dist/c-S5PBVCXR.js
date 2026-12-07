import{a as S,b as z,c as J,e as nt,i as N}from"./c-3RHP7WDU.js";import"./c-54SWU4UZ.js";import{A as rt,B as st,a as u,b as B,c as K,d as W,e as R,f as Q,g as M,i as V,k as X,n as T,o as Y,p as A,q as Z,s as I,u as tt,y as et,z as at}from"./c-3GYN2ZB6.js";import{La as n,Ra as P}from"./c-2BBKTNEE.js";import"./c-X35MHDBM.js";import{a as $}from"./c-JJVZEIZG.js";import"./c-BDNHDZFI.js";import"./c-QE7Q763V.js";import{kc as G}from"./c-NK6O5W2R.js";import"./c-LGWYUIOU.js";import"./c-2HGT5KO7.js";import{A as g,J as D,K as O,l as L,p as v,v as q,y as F}from"./c-ZQJPPNXM.js";import"./c-RL77TTD5.js";import{P as U,c as E,d as C}from"./c-TJX4XSNZ.js";import{g as t,j as H,l as f}from"./c-H2YJAQ4L.js";import"./c-BTXXXAJE.js";import"./c-VHNSBD2M.js";var it=e=>new URL(`../../icons/UI/ranks/rank-${e}.webp`,import.meta.url).href,lt=e=>H(e,{weekday:"short",day:"numeric",month:"short"}),ct={xp:"xp",sessions:"calendar",distance:"route",longest:"clock",fastest:"bolt"},dt=()=>typeof navigator>"u"||navigator.onLine!==!1;function ot(){let e=Y(),o=Number(e?.trophies)||0,l=Number(e?.duels)||0,k=e?.tier||B(o,l);return{trophies:o,duels:l,tier:k,board:e?.board||K(k)}}async function Dt(){let{cover:e,uncover:o}=await import("./c-PRS7SYMP.js");await e("gate"),ht(),requestAnimationFrame(()=>requestAnimationFrame(()=>o()))}function pt(e){let o=W(e.trophies,e.duels),l,k;if(e.tier==="placement"){let a=u.placementDuels;l=e.duels/a,k=t("ranked.placementLeft",{n:f(Math.min(a,e.duels+1)),of:f(a)})}else o?(l=(e.trophies-o.from)/(o.at-o.from),k=t("ranked.toNext",{n:f(o.at-e.trophies),tier:t(`ranked.tier.${o.tier}`)})):(l=1,k=t("ranked.top"));return`<section class="rk-card" aria-label="${n(t(`ranked.tier.${e.tier}`))}">
    <img class="rk-badge" src="${it(e.tier)}" alt="" width="96" height="96" decoding="async">
    <div class="rk-who">
      <b class="rk-tier">${n(t(`ranked.tier.${e.tier}`))}</b>
      <span class="rk-trophies">${g("trophy")} <b class="data-num">${n(t("ranked.trophies",{n:e.trophies}).replace(String(e.trophies),f(e.trophies)))}</b></span>
      <div class="rk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(l*100)}"><i style="width:${Math.max(0,Math.min(1,l))*100}%"></i></div>
      <small class="rk-next">${n(k)}</small>
    </div>
  </section>`}var kt=["run","bike","swim"],_=e=>`<img class="ui3" src="icons/UI/ranked/${e}.webp" width="220" height="220" alt="" draggable="false">`,j="run";function mt(){let e=A();return e?`<section class="rk-match is-on" aria-live="polite">
      <span class="rk-radar" aria-hidden="true">${_(`sport-${e.sport}`)}</span>
      <div><b>${t(`ranked.m.looking.${e.sport}`)}</b><small>${t("ranked.m.lookingNote")}</small></div>
      <button type="button" class="rk-stop" data-rk-stop>${t("ranked.m.stop")}</button></section>`:`<section class="rk-match" aria-labelledby="rk-m-h">
    <div class="rk-m-txt">${_("match")}<h3 id="rk-m-h">${t("ranked.m.title")}</h3><small>${t("ranked.m.sub")}</small></div>
    <div class="rk-sports" role="group" aria-label="${n(t("ranked.f.sport"))}">${kt.map(o=>`<button type="button" data-rk-sport="${o}" aria-pressed="${o===j}">${_(`sport-${o}`)}<span>${n(t(`chx.sport.${o}`))}</span></button>`).join("")}</div>
    <button type="button" class="btn primary block" data-rk-search>${g("search")} ${t("ranked.m.search")}</button></section>`}function ht(){let e=null,o=null,l=q("ranked",{className:"gear-layer",instant:!0,reuse:!1,onClose:()=>{e?.(),clearInterval(o)}}),k=()=>{let c=V(),b=E(),r=ot(),i;if(!M())i=P({who:t("ranked.title"),icon:"trophy",text:t("chx.signIn"),cls:"empty-dlg"});else if(!c.ready)i=`<p class="gw-note">${t("chx.loading")}</p>`;else{let d=c.list.filter(p=>p.visibility==="ranked"),h=d.filter(p=>T(p.id)==="joined"&&p.state!=="cancelled").sort((p,m)=>String(m.starts_on).localeCompare(String(p.starts_on))).slice(0,8),x=d.filter(p=>p.rank_tier===r.board&&z(p,b)==="open"&&!T(p.id)&&!p.matched&&X(p.id).filter(m=>m.status==="joined").length<2),w=p=>`<div class="chc-list">${p.map(m=>nt(m)).join("")}</div>`;i=`${r.tier==="placement"?`<p class="gw-note rk-place">${t("ranked.placementNote",{of:u.placementDuels})}</p>`:""}
        ${h.length?`<section class="gw-row"><h3 class="gw-row-h">${t("ranked.yours")}</h3>${w(h)}</section>`:""}
        <section class="gw-row rk-board"><h3 class="gw-row-h">${t("ranked.board",{tier:n(t(`ranked.tier.${r.board}`))})}</h3>
          ${x.length?w(x):`<p class="gw-note">${t("ranked.boardEmpty")}</p>`}
          <p class="gw-note">${t("ranked.boardNote")}</p></section>`}let s=l.querySelector(".fh-screen")?.scrollTop||0;l.innerHTML=`<div class="fh-screen gw-screen rk-screen" data-tier="${n(r.board)}" role="dialog" aria-modal="true" aria-labelledby="rk-title">
      ${O({lead:"back",icon:"trophy",title:t("ranked.title"),id:"rk-title",action:""})}
      ${pt(r)}
      ${M()&&c.ready?mt():""}
      ${M()?`<div class="ch-new-row"><button class="btn secondary" data-rk-post>${g("plus")} ${t("ranked.post")}</button></div>`:""}
      <section class="sg-entry" aria-labelledby="sg-entry-h">
        <img src="icons/siege/hex-arena.webp" width="72" height="72" alt="" decoding="async">
        <div><b id="sg-entry-h">${t("siege.enter")}</b><small>${t("siege.enterNote")}</small></div>
        <div class="sg-entry-btns"><button class="btn primary" data-sg-enter="lobby">${t("siege.lobby.title")}</button></div>
      </section>
      ${i}
      <details class="cho-rules"><summary>${t("ranked.how")}</summary><ul>
        <li>${t("ranked.m.how")}</li>
        <li>${t("ranked.term.trophies",{win:u.win,loss:u.loss})}</li>
        <li>${t("ranked.term.placement",{n:u.placementDuels})}</li>
        <li>${t("ranked.term.pot",{fee:S.feeBp/100})}</li>
        <li>${t("ranked.term.cap",{tier:n(t(`ranked.tier.${r.board}`)),n:f(R(r.board))})}</li>
        <li>${t("ranked.term.limits",{max:u.maxActive})}</li></ul></details>
      <p class="gw-note gw-honest">${g("check")} ${t("ranked.honest")}</p>
    </div>`,s&&(l.querySelector(".fh-screen").scrollTop=s)};e=Q(()=>{l.isConnected&&k()});let a=()=>{L(),$("record"),v(`<b>${n(t("ranked.m.found"))}</b>`,{icon:g("trophy")}),N(Z()[0].id)},y=!1;return o=setInterval(async()=>{if(!(y||document.hidden||!A())){y=!0;try{await rt()&&a()}catch{}finally{y=!1}}},6e3),l.onclick=async c=>{let b=c.target.closest("[data-rk-sport]");if(b){$("tick"),j=b.dataset.rkSport,b.parentElement.querySelectorAll("[data-rk-sport]").forEach(d=>d.setAttribute("aria-pressed",String(d===b)));return}let r=c.target.closest("[data-rk-search], [data-rk-stop]");if(r){$("tick"),await D(r,async()=>{try{r.matches("[data-rk-stop]")?await st():await at(j)&&a()}catch(d){v(n(I(d)),{icon:g("warn")})}});return}if(c.target.closest("[data-rk-post]")){$("tick"),ut();return}if(c.target.closest("[data-sg-enter]")){$("tick"),import("./c-7URITSMY.js").then(d=>d.openSiegeLobby());return}let s=c.target.closest("[data-ch-open]");s&&N(s.dataset.chOpen)},l.onkeydown=c=>{(c.key==="Enter"||c.key===" ")&&c.target.matches(".chc[data-ch-open]")&&(c.preventDefault(),N(c.target.dataset.chOpen))},k(),tt(),l}function ut(){let e=q("ranked-new",{className:"gear-layer",instant:!0,reuse:!1}),o=E(),l=ot(),k=R(l.board),a={kind:"xp",sport:"run",days:3,stake:0,dist:"5k",targetMin:60},y=()=>({kind:a.kind,sport:a.sport,days:a.days,stake:Math.max(0,Math.min(k,Math.round(Number(a.stake)||0))),params:a.kind==="fastest"?{dist:a.dist}:a.kind==="longest"?{targetMin:Math.round(Number(a.targetMin)||0)}:{}}),c=(r,i,s,d)=>`<div class="rk-chips" role="group" aria-label="${n(t(`ranked.f.${r}`))}">${i.map(h=>`<button type="button" class="rk-chip" data-rk-f="${r}" data-v="${n(h)}" aria-pressed="${String(h)===String(s)}">${d(h)}</button>`).join("")}</div>`,b=()=>{let r=Object.keys(S.fastest[a.sport]||{});a.kind==="fastest"&&!r.includes(a.dist)&&(a.dist=r[0]);let i=S.longestMaxMin[a.sport],s=y(),d=Number(s.params.targetMin),h=a.kind==="longest"&&!(d>=10&&d<=i)?t("chx.err.target"):null,x=G(U()).coins,w=s.stake>x?t("chx.err.balance"):null,p={...s,starts_on:C(o,1),ends_on:C(o,s.days),payout:"winner"};e.innerHTML=`<div class="fh-screen gw-screen rk-screen chn-screen" data-tier="${n(l.board)}" role="dialog" aria-modal="true" aria-labelledby="rkn-title">
      ${O({lead:"back",icon:"plus",title:t("ranked.new"),id:"rkn-title",action:""})}
      <form class="chn-form rk-form" data-rk-form>
        <h3 class="gw-row-h">${t("ranked.f.kind")}</h3>
        ${c("kind",Object.keys(u.kinds),a.kind,m=>`${g(ct[m])} ${n(t(`chx.kind.${m}`))}`)}
        <h3 class="gw-row-h">${t("ranked.f.sport")}</h3>
        ${c("sport",u.kinds[a.kind],a.sport,m=>n(t(`chx.sport.${m}`)))}
        ${a.kind==="fastest"?`<h3 class="gw-row-h">${t("ranked.f.dist")}</h3>${c("dist",r,a.dist,m=>n(t(`ch.dist.${m}`)))}`:""}
        ${a.kind==="longest"?`<label class="field"><span>${t("ranked.f.target",{max:i})}</span><input type="number" name="targetMin" min="10" max="${i}" step="5" inputmode="numeric" value="${n(a.targetMin)}"></label>`:""}
        <h3 class="gw-row-h">${t("ranked.f.days")}</h3>
        ${c("days",u.windows,a.days,m=>n(t("ranked.days",{n:m})))}
        <label class="field rk-stake"><span>${t("ranked.f.stake",{max:f(k)})}</span>
          <input type="range" name="stake" min="0" max="${k}" step="${k>=1e3?50:10}" value="${s.stake}">
          <b class="rk-stake-n">${s.stake?`<img class="cur-ico is-img" src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt=""> <span class="data-num">${f(s.stake)}</span>`:n(t("chx.free"))}</b></label>
        <div class="chn-preview" aria-live="polite">
          <p class="chc-rule">${n(J(p,lt))}</p>
          <p class="gw-note">${t("ranked.when",{days:n(t("ranked.days",{n:s.days}))})}</p>
          ${s.stake?`<p class="gw-note">${t("ranked.stakeNote",{n:f(s.stake)})}</p>`:""}
          ${h||w?`<p class="ch-block">${g("warn")} ${n(h||w)}</p>`:""}
        </div>
        <button class="btn primary block" type="submit" ${h||w||!dt()?"disabled":""}>${s.stake?t("ranked.postStake",{n:f(s.stake)}):t("ranked.postFree")}</button>
      </form>
    </div>`};e.onclick=r=>{let i=r.target.closest("[data-rk-f]");if(!i)return;$("tick");let s=i.dataset.rkF,d=i.dataset.v;a[s]=s==="days"?Number(d):d,s==="kind"&&!u.kinds[a.kind].includes(a.sport)&&(a.sport=u.kinds[a.kind][0]);let h=e.querySelector(".fh-screen")?.scrollTop||0;b(),e.querySelector(".fh-screen").scrollTop=h,e.querySelector(`[data-rk-f="${s}"][data-v="${CSS.escape(String(d))}"]`)?.focus({preventScroll:!0})},e.oninput=r=>{if(r.target.name!=="stake")return;a.stake=Number(r.target.value)||0;let i=e.querySelector(".rk-stake-n");i&&(i.innerHTML=a.stake?`<img class="cur-ico is-img" src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt=""> <span class="data-num">${f(a.stake)}</span>`:n(t("chx.free")))},e.onchange=r=>{if(!r.target.name)return;a[r.target.name]=r.target.value;let i=e.querySelector(".fh-screen")?.scrollTop||0;b(),e.querySelector(".fh-screen").scrollTop=i},e.onsubmit=async r=>{if(!r.target.matches("[data-rk-form]"))return;r.preventDefault();let i=r.target.querySelector('[type="submit"]');await D(i,async()=>{try{await et(y()),L(),$("record"),v(`<b>${n(t("ranked.posted",{tier:t(`ranked.tier.${l.board}`)}))}</b>`,{icon:g("trophy")}),F(e)}catch(s){v(n(I(s)),{icon:g("warn")})}})},b()}export{Dt as enterRanked,ht as openRanked};
