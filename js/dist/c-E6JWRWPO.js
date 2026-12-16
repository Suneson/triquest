import{a as W,b as u,c as P}from"./c-TM3XWYAA.js";import{vc as a}from"./c-SCIRTLGX.js";import"./c-TAJGWVT3.js";import"./c-ROLG5Z5Q.js";import{a as E}from"./c-ZPBQFG27.js";import"./c-XSZN5HE6.js";import"./c-NVIVG7LB.js";import"./c-GRLLOKGT.js";import{Db as _,Eb as R,Pb as U,Tb as D,Wb as w,Xb as F,Yb as J,a as I,d as H,ib as N,kb as h,rb as O,sb as T,tb as A}from"./c-3YFTIUOY.js";import"./c-GHEUPHUB.js";import{F as B,t as g,v}from"./c-64DCVZIR.js";import"./c-A3CB5CPD.js";import"./c-RL77TTD5.js";import"./c-WACLXLEW.js";import"./c-CRV2R4FD.js";import{g as t}from"./c-IKGXEAIF.js";import"./c-AB2LOL74.js";import"./c-VHNSBD2M.js";var Q=36e5,X=e=>`icons/Builders/scene-${e}.webp`,Y=e=>`icons/Items/builder-${e}-2-a.webp`,Z=e=>({model:`models/chars/mechanic-${e}.glb`,clips:`models/chars/mechanic-${e==="green"?"blue":e}-clips.glb`}),V=e=>t(e==="locker"?"cp.room.locker":`cp.item.${e}`);function be(e){if(!I.some(s=>s.who===e))return null;let m=null,i=B("builder-info",{className:"mk-layer bi-layer",reuse:!1,onClose:()=>{clearInterval(L),m?.dispose()}}),j=t(`jobs.who.${e}`),p=O[e],f=(s,o,r,l)=>`<li class="bi-stat is-${s}" style="--i:${["ability","effect","rest","status"].indexOf(s)}">
      <span class="bi-stat-ico" aria-hidden="true">${v(o)}</span>
      <span class="bi-stat-txt"><small>${a(r)}</small><b data-bi-v="${s}">${a(l)}</b></span>
      ${s==="ability"?'<i class="bi-bar" data-bi-recharge aria-hidden="true"></i>':""}</li>`;i.innerHTML=`<div class="modal-backdrop" data-layer-close></div>
    <div class="mk-info bi is-${e}" role="dialog" aria-modal="true" aria-labelledby="bi-h">
      <header class="mk-info-head">
        <h2 id="bi-h">${a(j)}</h2>
        <span class="bi-role">${a(t(`crewInfo.role.${e}`))}</span>
        <button class="mk-x" data-layer-close aria-label="${a(t("city.market.close"))}">×</button>
      </header>
      <div class="bi-body">
        <figure class="bi-stage is-${e}" data-bi-stage>
          <img class="bi-bg" src="${X(e)}" alt="" draggable="false" onerror="this.remove()">
          <img class="bi-hut" src="${Y(e)}" alt="" draggable="false">
          <img class="bi-face" src="${W(e)}" alt="" draggable="false">
        </figure>
        <div class="bi-info">
          <ul class="bi-stats">
            ${f("ability","spark",t("crewInfo.stat.ability"),t(`crewInfo.ability.${e}`))}
            ${f("effect","clock",t("crewInfo.stat.effect"),t(`crewInfo.effect.${e}`))}
            ${f("rest","moon",t("crewInfo.stat.rest"),t("jobs.hours",{n:p.cooldown}))}
            ${f("status","wrench",t("crewInfo.stat.status"),"")}
          </ul>
          <section class="bi-job-card" aria-labelledby="bi-job-h"><h3 id="bi-job-h">${a(t("crewInfo.jobHead"))}</h3><div data-bi-job></div></section>
          <p class="bi-about">${a(t(`crewInfo.about.${e}`))}</p>
        </div>
      </div>
      <footer class="bi-foot">
        <p class="bi-does"><b>${a(t(`crewInfo.ability.${e}`))}:</b> ${a(t(`crewInfo.does.${e}`))} <span>${a(t("crewInfo.rest",{t:t("jobs.hours",{n:p.cooldown})}))}</span></p>
        <div class="bi-use-row" data-bi-use></div>
      </footer>
    </div>`;let y=()=>{let s=_(),o=D(),r=R().inventory,l=H(I.find(K=>K.who===e),r),n=N(o,e,s);i.querySelector("[data-bi-job]").innerHTML=l?n?`<p class="bi-job"><b>${a(V(n.target))}</b> <span>${a(t("jobs.level",{n:n.to_level}))}</span><i class="data-num">${a(u(Math.max(0,Date.parse(n.finishes_at)-s)))}</i></p>
           <i class="bi-bar is-job" style="--f:${h(n,s).toFixed(3)}" role="progressbar" aria-label="${a(V(n.target))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(h(n,s)*100)}"></i>`:`<p class="bi-note">${a(t("crewInfo.noJob"))}</p>`:`<p class="bi-note">${a(t("crewInfo.notHired"))}</p>`;let k=l?n?"busy":"free":"off",x=i.querySelector('[data-bi-v="status"]');x.textContent=t(`crewInfo.status.${k}`),x.parentElement.parentElement.dataset.st=k;let c=F()?A({jobs:o,inventory:r,uses:w(),who:e,now:s}):"soon",b=T(w(),e,s),G=b?1-(b-s)/(p.cooldown*Q):1;i.querySelector("[data-bi-recharge]").style.setProperty("--f",Math.max(0,Math.min(1,G)).toFixed(3)),i.querySelector(".bi-stat.is-ability").classList.toggle("is-ready",!b&&l);let q=c==="soon"?t("crewInfo.soon"):c==="gear:not_hired"?t("crewInfo.notHired"):c==="gear:cooldown"?t("crewInfo.again",{t:u(b-s)}):c==="gear:idle"?t("crewInfo.noJobNote"):"",d=i.querySelector("[data-bi-use]");d.firstChild||(d.innerHTML='<button class="mk-up bi-use" data-bi-go><b></b></button><p class="bi-note" role="status" hidden></p>',d.querySelector("[data-bi-go]").addEventListener("click",z));let C=d.querySelector("[data-bi-go]");$||(C.disabled=!!c),C.querySelector("b").textContent=c==="gear:cooldown"?t("crewInfo.again",{t:u(b-s)}):t("crewInfo.useName",{name:t(`crewInfo.ability.${e}`)});let M=d.querySelector(".bi-note");M.hidden=!q||c==="gear:cooldown"||c==="gear:not_hired",M.textContent=q},$=!1,z=async s=>{let o=s.currentTarget;o.disabled=!0,$=!0,o.classList.add("is-busy");try{await J(e),E("record"),g(a(t("crewInfo.used",{who:j,name:t(`crewInfo.ability.${e}`)})),{icon:v("check")}),m?.play?.("happy");let r=i.querySelector(".bi-stat.is-ability");r.classList.remove("is-used"),r.offsetWidth,r.classList.add("is-used"),P()}catch(r){g(a(U(r)))}$=!1,o.classList.remove("is-busy"),y()},L=setInterval(()=>{i.isConnected?y():clearInterval(L)},1e3);y();let S=i.querySelector("[data-bi-stage]");return import("./c-ZXTYX6HH.js").then(({mountWardrobe:s})=>s(S,{editor:!0})).then(async s=>{if(!s||!i.isConnected){s?.dispose();return}m=s;let o=Z(e);await s.show(o.model,o.clips,{skin:"fair",eyes:"brown"},[]),s.setView({yaw:.35,focus:"body"}),s.setMoving(!0),S.classList.add("is-3d")}).catch(()=>{}),i}export{be as openBuilderInfo};
