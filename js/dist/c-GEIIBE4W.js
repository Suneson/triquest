import{Oa as l,Pa as E,a as g}from"./c-XJCUBY3M.js";import{a as k}from"./c-KHP42HUH.js";import{i as $,l as h,n as y,x as w,z as L}from"./c-QQ33QWAL.js";import{c as f}from"./c-ZRQKCOH6.js";import{g as t,l as b}from"./c-GZT2EZVD.js";async function S(e){let{isDemo:i,demoPublicProfile:c}=await import("./c-ZNIUVJJ7.js");if(i())return c(e);let p=await L(),{data:o,error:d}=await p.rpc("public_profile",{p_user:e});if(d)throw d;return o}var T=[{key:"first",icon:"target",got:e=>e.completed>=1},{key:"tenK",icon:"run",got:e=>e.km>=10},{key:"centurion",icon:"route",got:e=>e.km>=100},{key:"half",icon:"check",got:e=>e.completed>=50},{key:"king",icon:"flame",got:e=>e.longest>=7},{key:"beast",icon:"flame",got:e=>e.longest>=14}];function q({uid:e,name:i,rank:c,xp:p}){let o=$("profile-preview",{reuse:!1}),d=k(Number(p)||0).level,N=()=>h(o);o.innerHTML=`
    <div class="modal-backdrop" data-pp-close></div>
    <div class="modal pp-modal" role="dialog" aria-modal="true" aria-label="${t("pp.profile")}">
      ${w({icon:"user",title:t("pp.profile"),closeAttr:"data-pp-close"})}
      <div class="modal-body">
        <div class="pp-header">
          <div class="pp-avatar">${l((i||"A").trim().charAt(0).toUpperCase())}</div>
          <div><div class="pp-name">${l(i||t("pp.athlete"))}</div>
            <div class="pp-tier">${c?l(t("pp.rank",{rank:c})):""}${t("pp.level",{n:d})}</div></div>
        </div>
        <div id="pp-body">${A()}</div>
      </div>
    </div>`,o.querySelectorAll("[data-pp-close]").forEach(s=>s.addEventListener("click",N)),S(e).then(s=>{let r=Number(s.total_km)||0,n=g((s.dates||[]).map(a=>({date:a,completed:!0})),f()),m={completed:Number(s.completed)||0,km:r,longest:n.longest},P=`<div class="pp-stats">
      <div class="total"><small>${t("pp.workouts")}</small><b>${m.completed}</b></div>
      <div class="total"><small>${t("pp.distance")}</small><b>${E(r)||"0 km"}</b></div>
      <div class="total"><small>${t("pp.streak")}</small><b>${t("pg.ageDays",{n:n.current})}</b></div>
      <div class="total"><small>${t("pp.hours")}</small><b>${b((Number(s.total_min)||0)/60,{minimumFractionDigits:1,maximumFractionDigits:1})}</b></div>
    </div>`,D=`<h4 class="pp-h4">${t("pp.achievements")}</h4><div class="badge-wall">${T.map(a=>{let u=a.got(m);return`<div class="badge ${u?"unlocked":"locked"}"><div class="badge-ico">${y(u?a.icon:"lock")}</div><div class="badge-name">${l(t(`pp.ms.${a.key}`))}</div></div>`}).join("")}</div>`,v=document.getElementById("pp-body");v&&(v.innerHTML=P+D)}).catch(()=>{let s=document.getElementById("pp-body");s&&(s.innerHTML=`<p class="muted">${t("pp.failed")}</p>`)})}function A(){let e=i=>`<div class="total is-sk" style="--sk-i:${i}"><small><i class="sk-line" style="width:70%"></i></small><b><i class="sk-line" style="width:3ch"></i></b></div>`;return`<span class="sr">${t("pp.loading")}</span>
    <div class="pp-stats" aria-hidden="true">${[0,1,2,3].map(e).join("")}</div>
    <h4 class="pp-h4">${t("pp.achievements")}</h4>
    <div class="badge-wall" aria-hidden="true">${[0,1,2,3,4,5].map(i=>`<div class="badge sk-tile" style="--sk-i:${i+4}"></div>`).join("")}</div>`}export{S as a,q as b};
