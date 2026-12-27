/* ---- tidier layout (demo first: window.ROSHAN_TIDY; live switch: features → tidy) ----
   1) money: الأرصدة · وسائل الدفع · الصناديق as one section (the big «التقرير الشامل» page becomes a PDF only)
   3) one reports page: the tiles + every PDF export under them
   4) home: one «مصروفات الشهر» card (commitments + card balances)
   5) spending: البطاقات · فواتير الشركات; the staff / fixed / companies lists move to «المزيد ← القوائم» */
const tidyOn=()=>!!window.ROSHAN_TIDY||(typeof fOn==='function'?fOn('tidy'):true);
const TD_KIDS={};
function tidyNav(){if(!window.V2T)return;const on=tidyOn();V2T.forEach(t=>{if(!TD_KIDS[t.k])TD_KIDS[t.k]=t.kids.slice();t.kids=TD_KIDS[t.k].slice()});if(!on)return;const T=k=>V2T.find(t=>t.k===k);
  const m=T('money');if(m)m.kids=[['wallet','الأرصدة'],['flow','وسائل الدفع'],['boxes','الصناديق']];
  const e=T('exp');if(e)e.kids=[['spend','البطاقات'],['invoices','فواتير الشركات']];
  const r=T('rep');if(r)r.kids=r.kids.filter(([k])=>k!=='reports'&&k!=='finrep')}
{const _bn4=buildNav;buildNav=function(){try{tidyNav()}catch(e){}return _bn4.apply(this,arguments)}}
{const _ht4=hubTabs;hubTabs=function(){try{tidyNav()}catch(e){}return _ht4.apply(this,arguments)}}
/* 3) reports: tiles, then all exports */
{const _rh=V.rhub;if(_rh)V.rhub=()=>{let h=_rh();if(!tidyOn())return h;
  h=h.replace(/<a href="#(finrep|reports)" class="rht">[\s\S]*?<\/a>/g,'');
  const acc=tabState.acc||{},rl=typeof reportsList==='function'?reportsList().replace(/<details class="acc" data-acc="([^"]+)" open>/g,(m,k)=>acc[k]===true?m:`<details class="acc" data-acc="${k}">`):'';
  return h+(rl?`<div class="card tdrep"><header><h3>📄 تصدير PDF</h3><small>${esc(RG().label)}</small></header>${rl}</div>`:'')}}
/* 5) the lists the owner edits once in a while, under «المزيد» */
{const _m=V.more;if(_m)V.more=()=>{const h=_m();if(!tidyOn())return h;const L=[['salaries','👥','الموظفين','الرواتب ويوم الاستحقاق والوثائق'],['fixedexp','🏠','المصروفات الثابتة','الإيجار والكهرباء ويوم السداد'],['companies','🏭','الشركات والموردين','الرقم الضريبي وكشف الحساب']].filter(([k])=>V[k]&&can(k));
  if(!L.length)return h;return `<div class="card tdlists"><header><h3>📋 القوائم</h3></header><div class="tdl">${L.map(([k,ic,l,s])=>`<a href="#${k}"><span>${ic}</span><b>${l}</b><small>${s}</small><em>‹</em></a>`).join('')}</div></div>`+h}}
/* 4) one spending card on the home page */
function tidyHome(v){const cm=v.querySelector('.hcm'),hp=v.querySelector('.hpots');if(!cm||!hp)return;const row=hp.querySelector('.hpotr');if(!row)return;
  const h3=cm.querySelector('header h3');if(h3)h3.textContent='مصروفات '+ymName(VM);
  const box=document.createElement('div');box.className='tdpots';box.innerHTML='<small>أرصدة البطاقات</small>';box.appendChild(row);cm.appendChild(box);hp.remove()}
{const _r=render;render=function(){const o=_r.apply(this,arguments);try{if(tidyOn()){document.body.classList.add('tidy');const v=document.getElementById('view');if(v&&cur()==='summary')tidyHome(v)}}catch(e){}return o}}
/* 1) back button sits in the header (where the logo is) instead of its own bar */
{const _ub=uxBack;uxBack=function(){_ub();if(!tidyOn())return;const b=document.getElementById('uxBack'),ah=document.querySelector('.ah');if(!ah)return;let hb=document.getElementById('uxBackH');const on=!!(b&&!b.hidden);
  if(b){b.hidden=true;document.body.classList.remove('uxbk')}
  if(!on){if(hb)hb.remove();document.body.classList.remove('uxbkh');return}
  if(!hb){hb=document.createElement('button');hb.type='button';hb.id='uxBackH';ah.insertBefore(hb,ah.firstChild)}
  const s=b.querySelector('#uxBk span:last-child');hb.innerHTML=`<span class="uxar">‹</span><span>${esc(s?s.textContent:'رجوع')}</span>`;hb.onclick=()=>{const k=document.getElementById('uxBk');if(k)k.click()};document.body.classList.add('uxbkh')}}
/* 2) «المواسم الجاية» only when one is within 30 days */
{const _oc=occCard;occCard=function(){if(!tidyOn())return _oc();return occSeasons().some(s=>s.days<=30)?_oc():''}}
/* 6) rarely used empty fields fold under «خيارات إضافية» */
const TD_OPT=['note','notes','memo','att','attach','file','photo','pic','tags','otherNote','remark'];
new MutationObserver(()=>{if(!tidyOn())return;const f=document.querySelector('#mf');if(!f||f.dataset.td)return;f.dataset.td=1;
  const fl=[...f.querySelectorAll('.fl[data-f]')].filter(x=>TD_OPT.includes(x.dataset.f)&&!x.querySelector('[required]')&&!/\*/.test((x.querySelector('label')||{}).textContent||'')&&![...x.querySelectorAll('input,textarea,select')].some(i=>i.type!=='hidden'&&String(i.value||'').trim()));
  if(!fl.length)return;const d=document.createElement('details');d.className='tdmore';d.innerHTML='<summary>خيارات إضافية</summary>';const host=fl[0].parentElement;host.appendChild(d);fl.forEach(x=>d.appendChild(x))}).observe(document.getElementById('ovl')||document.body,{childList:true,subtree:true});
/* 7) «المزيد»: the admin settings group folds into one row */
{const _m2=V.more;if(_m2)V.more=()=>{const h=_m2();if(!tidyOn())return h;return h.replace(/<div class="mgrp"><h4>الإدارة والإعدادات<\/h4>/,'<details class="mgrp tdset"><summary><h4>⚙️ الإدارة والإعدادات</h4></summary>').replace(/(<details class="mgrp tdset">[\s\S]*?)<\/div>(\s*<div class="mgrp"><h4>الحساب)/,'$1</details>$2')}}
