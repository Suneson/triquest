import{Pa as e}from"./c-FIQQSSAH.js";import{a as g}from"./c-JJVZEIZG.js";import{$a as A,Ib as W,Mb as v,Nb as z,Ob as D,Ya as U,Za as k,_a as O,ab as x,cb as $,db as L,fb as F,gb as G,hb as P,ib as R,jb as T,sc as K,wb as h,xb as J}from"./c-GEWMXBL5.js";import{F as I,t as y,v as m}from"./c-AYDCO7VV.js";import{g as s,l as S}from"./c-M7FVYHNN.js";var es="icons/Pixelart/GEAR/coin.png",as="icons/Gels/ui-carbs.webp",ts=o=>`icons/Builders/face-${o}.webp`,Q=ts;function C(o){let i=Math.ceil(o/1e3),a=Math.floor(i/86400),u=Math.floor(i%86400/3600),n=Math.floor(i%3600/60);return a?s("jobs.dh",{d:a,h:u}):u?s("jobs.hm",{h:u,m:n}):s("jobs.ms",{m:n,s:i%60})}var rs=o=>o>=24&&o%24===0?s("jobs.days",{n:o/24}):s("jobs.hours",{n:o}),V=()=>document.dispatchEvent(new CustomEvent("builds-changed")),X=o=>A(v(),o,h());function ls(o){let i=h(),a=x(v(),o,i);return a?{to:a.to_level,left:$(a,i),who:a.builder}:null}function hs(o,i){let a=ls(o);return a?(g("refuse"),y(e(s("jobs.inUse",{name:i,t:C(a.left)})),{icon:m("clock")}),!0):!1}function gs({target:o,name:i,art:a}){let u=I("upgrade",{className:"mk-layer up-layer",reuse:!1,onClose:()=>clearInterval(_)}),n=null,E=X(o),j=()=>{let t=h(),c=v(),d=J().inventory,b=A(c,o,t),f=x(c,o,t),p=G(c,o,t),{coins:M,carbs:N}=K([]),q=P(c,d,t);(!n||!q.find(r=>r.who===n&&r.hired&&!r.job))&&(n=R(c,d,t));let w;if(f)w=`<div class="up-pics"><figure class="up-pic is-next"><img src="${a(f.to_level)}" alt="" draggable="false"></figure></div>
        <p class="up-lvl">${e(s("jobs.building",{n:f.to_level}))}</p>
        <div class="up-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(L(f,t)*100)}"><i style="--f:${L(f,t).toFixed(4)}"></i></div>
        <p class="up-who"><img src="${Q(f.builder)}" alt=""><span>${e(s("jobs.onIt",{who:s(`jobs.who.${f.builder}`)}))}</span>
          <b class="data-num" data-up-left>${e(C($(f,t)))}</b></p>`;else if(!p)w=`<div class="up-pics"><figure class="up-pic"><img src="${a(b)}" alt="" draggable="false"></figure></div>
        <p class="up-lvl">${e(s("jobs.top",{n:b}))}</p>`;else{let r=z()?n?T({jobs:c,inventory:d,coins:M,carbs:N,target:o,builder:n,now:t}):"nobody":"closed",Z=q.map(l=>{let os=l.hired?l.job?"is-busy":l.who===n?"is-on":"":"is-locked",H=l.hired?l.job?C($(l.job,t)):s("jobs.free"):s("jobs.notHired");return`<button class="up-b ${os}" data-up-who="${l.who}" ${!l.hired||l.job?"disabled":""} aria-pressed="${l.who===n}"
          aria-label="${e(s("jobs.pickAria",{who:s(`jobs.who.${l.who}`),note:H}))}">
          <img src="${Q(l.who)}" alt="">${l.hired?"":`<span class="up-lock">${m("lock")}</span>`}<small>${e(H)}</small></button>`}).join(""),B=r==="closed"?s("jobs.closed"):r==="nobody"?s("jobs.nobody"):r==="gear:insufficient"?s("gear.err.insufficient"):r==="gear:insufficient_carbs"?s("gear.err.insufficient_carbs"):r==="gear:hall_low"?s("jobs.hallLow",{n:F(p.to,o)}):"",ss=o===U&&k[p.to]>k[b]?`<p class="up-gives">${m("lock")}<span>${e(s("jobs.hallGives",{n:k[p.to]}))}</span></p>`:"";w=`<div class="up-pics">
          <figure class="up-pic"><img src="${a(b)}" alt="" draggable="false"><figcaption>${e(s("jobs.level",{n:b}))}</figcaption></figure>
          <span class="up-arrow" aria-hidden="true">${m("chevron")}</span>
          <figure class="up-pic is-next"><img src="${a(p.to)}" alt="" draggable="false"><figcaption>${e(s("jobs.level",{n:p.to}))}</figcaption></figure>
        </div>
        ${ss}
        <p class="up-time">${m("clock")}<span>${e(s("jobs.takes",{t:rs(p.hours)}))}</span></p>
        <p class="up-pick">${e(s("jobs.pick"))}</p>
        <div class="up-crew">${Z}</div>
        ${B?`<p class="up-msg">${e(B)}</p>`:""}
        <button class="mk-up up-go" data-up-go ${r?"disabled":""}><b>${e(s("jobs.go",{n:p.to}))}</b>
          <span class="data-num${M<p.coins?" is-short":""}">${S(p.coins)}<img src="${es}" alt="${e(s("jobs.coins"))}"></span>
          <span class="data-num${N<p.carbs?" is-short":""}">${S(p.carbs)}<img src="${as}" alt="${e(s("jobs.carbs"))}"></span></button>`}u.innerHTML=`<div class="modal-backdrop" data-layer-close></div>
      <div class="mk-info up" role="dialog" aria-modal="true" aria-labelledby="up-h">
        <header class="mk-info-head">
          <h2 id="up-h">${e(i)}</h2>
          <button class="mk-x" data-layer-close aria-label="${e(s("city.market.close"))}">×</button>
        </header>
        <div class="mk-info-body">
          <p class="up-of">${e(s("jobs.of",{n:b,max:O(o)}))}</p>
          ${w}
        </div>
      </div>`,u.querySelectorAll("[data-up-who]").forEach(r=>r.addEventListener("click",()=>{n=r.dataset.upWho,g("tap"),j()})),u.querySelector("[data-up-go]")?.addEventListener("click",Y)},Y=async t=>{let c=t.currentTarget;c.disabled=!0;let d=n;try{await D(o,d),g("record"),y(e(s("jobs.started",{who:s(`jobs.who.${d}`),name:i})),{icon:m("check")}),V()}catch(b){y(e(W(b)))}j()},_=setInterval(()=>{if(!u.isConnected){clearInterval(_);return}let t=X(o);if(t!==E){E=t,g("levelUp"),V(),j();return}let c=x(v(),o,h()),d=u.querySelector("[data-up-left]");c&&d&&(d.textContent=C($(c,h())),u.querySelector(".up-bar i")?.style.setProperty("--f",L(c,h()).toFixed(4)))},1e3);return j(),u}export{ts as a,C as b,V as c,X as d,ls as e,hs as f,gs as g};
