import{Na as e}from"./c-KSJDCMHY.js";import{a as v}from"./c-TM7KLOOL.js";import{Ab as $,Bb as W,Cb as z,Ma as _,Na as k,Oa as B,Pa as E,Qa as x,Sa as g,Ta as L,Ua as O,Va as F,Wa as P,Xa as G,Ya as T,cc as D,kb as h,lb as J,wb as R}from"./c-CKXQIGNV.js";import{i as U,n as m}from"./c-D5BJRVLS.js";import{ma as y}from"./c-TLJ42KQ7.js";import{g as o,l as I}from"./c-MSMQFJOO.js";var so="icons/Pixelart/GEAR/coin.png",eo=s=>`icons/Builders/face-${s}.webp`,K=eo;function C(s){let r=Math.ceil(s/1e3),t=Math.floor(r/86400),p=Math.floor(r%86400/3600),n=Math.floor(r%3600/60);return t?o("jobs.dh",{d:t,h:p}):p?o("jobs.hm",{h:p,m:n}):o("jobs.ms",{m:n,s:r%60})}var to=s=>s>=24&&s%24===0?o("jobs.days",{n:s/24}):o("jobs.hours",{n:s}),Q=()=>document.dispatchEvent(new CustomEvent("builds-changed")),V=s=>E($(),s,h());function ao(s){let r=h(),t=x($(),s,r);return t?{to:t.to_level,left:g(t,r),who:t.builder}:null}function mo(s,r){let t=ao(s);return t?(v("refuse"),y(e(o("jobs.inUse",{name:r,t:C(t.left)})),{icon:m("clock")}),!0):!1}function ho({target:s,name:r,art:t}){let p=U("upgrade",{className:"mk-layer up-layer",reuse:!1,onClose:()=>clearInterval(A)}),n=null,S=V(s),j=()=>{let a=h(),i=$(),d=J().inventory,b=E(i,s,a),f=x(i,s,a),u=F(i,s,a),M=D([]).coins,N=P(i,d,a);(!n||!N.find(c=>c.who===n&&c.hired&&!c.job))&&(n=G(i,d,a));let w;if(f)w=`<div class="up-pics"><figure class="up-pic is-next"><img src="${t(f.to_level)}" alt="" draggable="false"></figure></div>
        <p class="up-lvl">${e(o("jobs.building",{n:f.to_level}))}</p>
        <div class="up-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(L(f,a)*100)}"><i style="--f:${L(f,a).toFixed(4)}"></i></div>
        <p class="up-who"><img src="${K(f.builder)}" alt=""><span>${e(o("jobs.onIt",{who:o(`jobs.who.${f.builder}`)}))}</span>
          <b class="data-num" data-up-left>${e(C(g(f,a)))}</b></p>`;else if(!u)w=`<div class="up-pics"><figure class="up-pic"><img src="${t(b)}" alt="" draggable="false"></figure></div>
        <p class="up-lvl">${e(o("jobs.top",{n:b}))}</p>`;else{let c=W()?n?T({jobs:i,inventory:d,coins:M,target:s,builder:n,now:a}):"nobody":"closed",Y=N.map(l=>{let oo=l.hired?l.job?"is-busy":l.who===n?"is-on":"":"is-locked",H=l.hired?l.job?C(g(l.job,a)):o("jobs.free"):o("jobs.notHired");return`<button class="up-b ${oo}" data-up-who="${l.who}" ${!l.hired||l.job?"disabled":""} aria-pressed="${l.who===n}"
          aria-label="${e(o("jobs.pickAria",{who:o(`jobs.who.${l.who}`),note:H}))}">
          <img src="${K(l.who)}" alt="">${l.hired?"":`<span class="up-lock">${m("lock")}</span>`}<small>${e(H)}</small></button>`}).join(""),q=c==="closed"?o("jobs.closed"):c==="nobody"?o("jobs.nobody"):c==="gear:insufficient"?o("gear.err.insufficient"):c==="gear:hall_low"?o("jobs.hallLow",{n:O(u.to)}):"",Z=s===_&&k[u.to]>k[b]?`<p class="up-gives">${m("lock")}<span>${e(o("jobs.hallGives",{n:k[u.to]}))}</span></p>`:"";w=`<div class="up-pics">
          <figure class="up-pic"><img src="${t(b)}" alt="" draggable="false"><figcaption>${e(o("jobs.level",{n:b}))}</figcaption></figure>
          <span class="up-arrow" aria-hidden="true">${m("chevron")}</span>
          <figure class="up-pic is-next"><img src="${t(u.to)}" alt="" draggable="false"><figcaption>${e(o("jobs.level",{n:u.to}))}</figcaption></figure>
        </div>
        ${Z}
        <p class="up-time">${m("clock")}<span>${e(o("jobs.takes",{t:to(u.hours)}))}</span></p>
        <p class="up-pick">${e(o("jobs.pick"))}</p>
        <div class="up-crew">${Y}</div>
        ${q?`<p class="up-msg">${e(q)}</p>`:""}
        <button class="mk-up up-go" data-up-go ${c?"disabled":""}><b>${e(o("jobs.go",{n:u.to}))}</b>
          <span class="data-num${M<u.coins?" is-short":""}">${I(u.coins)}<img src="${so}" alt=""></span></button>`}p.innerHTML=`<div class="modal-backdrop" data-layer-close></div>
      <div class="mk-info up" role="dialog" aria-modal="true" aria-labelledby="up-h">
        <header class="mk-info-head">
          <h2 id="up-h">${e(r)}</h2>
          <button class="mk-x" data-layer-close aria-label="${e(o("city.market.close"))}">×</button>
        </header>
        <div class="mk-info-body">
          <p class="up-of">${e(o("jobs.of",{n:b,max:B(s)}))}</p>
          ${w}
        </div>
      </div>`,p.querySelectorAll("[data-up-who]").forEach(c=>c.addEventListener("click",()=>{n=c.dataset.upWho,v("tap"),j()})),p.querySelector("[data-up-go]")?.addEventListener("click",X)},X=async a=>{let i=a.currentTarget;i.disabled=!0;let d=n;try{await z(s,d),v("record"),y(e(o("jobs.started",{who:o(`jobs.who.${d}`),name:r})),{icon:m("check")}),Q()}catch(b){y(e(R(b)))}j()},A=setInterval(()=>{if(!p.isConnected){clearInterval(A);return}let a=V(s);if(a!==S){S=a,v("levelUp"),Q(),j();return}let i=x($(),s,h()),d=p.querySelector("[data-up-left]");i&&d&&(d.textContent=C(g(i,h())),p.querySelector(".up-bar i")?.style.setProperty("--f",L(i,h()).toFixed(4)))},1e3);return j(),p}export{eo as a,C as b,Q as c,V as d,ao as e,mo as f,ho as g};
