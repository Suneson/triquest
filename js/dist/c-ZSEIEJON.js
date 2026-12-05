import{La as a}from"./c-CB72OBV3.js";import{a as d}from"./c-VSCAWRW2.js";import{Da as f,Fa as u,oa as m,ra as v}from"./c-5NPVMPGE.js";import{g as i}from"./c-6YO5RVT3.js";async function $(t){let{isDemo:e,demoPublicProfile:l}=await import("./c-QVKHRUEU.js");if(e())return l(t);let r=await u(),{data:o,error:p}=await r.rpc("public_profile",{p_user:t});if(p)throw p;return o}function D({uid:t,name:e,rank:l,xp:r}){let o=m("profile-preview",{reuse:!1}),p=d(Number(r)||0).level,b=()=>v(o);o.innerHTML=`
    <div class="modal-backdrop" data-pp-close></div>
    <div class="modal pp-modal" role="dialog" aria-modal="true" aria-label="${i("pp.profile")}">
      ${f({icon:"user",title:i("pp.profile"),closeAttr:"data-pp-close"})}
      <div class="modal-body">
        <div class="pp-header">
          <div class="pp-avatar">${a((e||"A").trim().charAt(0).toUpperCase())}</div>
          <div><div class="pp-name">${a(e||i("pp.athlete"))}</div>
            <div class="pp-tier">${l?a(i("pp.rank",{rank:l})):""}${i("pp.level",{n:p})}</div></div>
        </div>
        <div id="pp-body">${k()}</div>
      </div>
    </div>`,o.querySelectorAll("[data-pp-close]").forEach(s=>s.addEventListener("click",b)),$(t).then(s=>{let h=s.sport_xp||{},y=`<div class="pp-stats">
      ${["swim","bike","run","gym"].map(n=>`<div class="total"><small>${a(i(`pp.sportLv.${n}`))}</small><b>${d(Number(h[n])||0).level}</b></div>`).join("")}
    </div>`,c=document.getElementById("pp-body");c&&(c.innerHTML=y)}).catch(()=>{let s=document.getElementById("pp-body");s&&(s.innerHTML=`<p class="muted">${i("pp.failed")}</p>`)})}function k(){let t=e=>`<div class="total is-sk" style="--sk-i:${e}"><small><i class="sk-line" style="width:70%"></i></small><b><i class="sk-line" style="width:3ch"></i></b></div>`;return`<span class="sr">${i("pp.loading")}</span>
    <div class="pp-stats" aria-hidden="true">${[0,1,2,3].map(t).join("")}</div>
    <h4 class="pp-h4">${i("pp.achievements")}</h4>
    <div class="badge-wall" aria-hidden="true">${[0,1,2,3,4,5].map(e=>`<div class="badge sk-tile" style="--sk-i:${e+4}"></div>`).join("")}</div>`}export{$ as a,D as b};
