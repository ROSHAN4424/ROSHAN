/* ---- تأمين الصواني (demo first: window.ROSHAN_TRAY; live: features → tray) ----
   A refundable deposit for serving trays, inside an event order. It is held money only:
   it never enters the dailies, the wallet, the cards or the profit. The cashier takes it,
   and gives it back when the trays come back. Stored on the event: x.tray, x.trayBack. */
const trayOn=()=>!!window.ROSHAN_TRAY||(typeof fOn==='function'?fOn('tray'):true);
const trayDep=id=>(A.deps||[]).find(d=>d.id===id);
const trayVia=v=>viaLbl(v||'cash');
function trayHtml(x){if(!trayOn()||!x||!x.via||x.rf&&!x.tray)return '';const T=x.tray,B=x.trayBack;
  if(!T)return x.st==='open'?`<div class="trayb"><button type="button" class="btn sm" data-trayadd="${esc(x.id)}">🍽️ تأمين الصواني</button></div>`:'';
  const head=`🍽️ <b>صواني ${fm(T.n)}</b> · تأمين <b class="n">${fm(T.a)}</b> ر.س · ${esc(trayVia(T.via))}`;
  if(B){const kept=r2s((Number(T.a)||0)-(Number(B.a)||0));return `<div class="trayc ok"><div>${head}</div><small>${B.ok?'✓ رجعت سليمة':'⚠️ رجعت '+fm(B.n)+' من '+fm(T.n)+(B.n<T.n?' — ناقصة':'')+(B.dmg?' · فيها كسر':'')} · ${esc(dl2(B.date))} · رجّعنا للزبون <b class="n">${fm(B.a)}</b> ر.س ${esc(trayVia(B.via))}${kept>0.009?` · محتفظين بـ ${fm(kept)} (خارج المالية)`:''}${B.by?' · '+esc(nameOf(B.by)):''}${B.n2?' · '+esc(B.n2):''}</small>
    ${isAdmin()?`<div class="trayb"><button type="button" class="btn sm" data-trayundo="${esc(x.id)}">تراجع</button></div>`:''}</div>`}
  return `<div class="trayc"><div>${head}</div><small>⏳ الصواني عند الزبون من ${esc(dl2(T.date))} — التأمين عند ${T.via==='cash'?'الكاشير':'الحساب'} وما يدخل مالية روشان${T.by?' · '+esc(nameOf(T.by)):''}</small>
   <div class="trayb"><button type="button" class="btn sm pri" data-trayback="${esc(x.id)}">↩ إرجاع الصواني</button><button type="button" class="btn sm" data-trayadd="${esc(x.id)}">✏️ تعديل</button></div></div>`}
function trayForm(id){const x=trayDep(id);if(!x)return toast('ما لقيت المناسبة');const T=x.tray;
  openForm({title:'🍽️ تأمين الصواني'+(x.no?' — مناسبة #'+x.no:''),hint:'مبلغ تأمين على الصواني، يرجع للزبون لما يرجّعها سليمة.<br><b>ما يدخل اليومية ولا مالية روشان</b> — لا تضيفه في اليومية.',
    row:T?{...T}:{n:'',a:'',via:'cash',date:todayIso()},
    fields:[{k:'n',l:'عدد الصواني',t:'num',req:1,valid:v=>v>0&&Number.isInteger(Number(v))?'':'اكتب عدد الصواني'},{k:'a',l:'مبلغ التأمين',t:'num',req:1,valid:v=>v>0?'':'اكتب المبلغ'},
      {k:'via',l:'طريقة الدفع',t:'seg',w:1,req:1,o:()=>DEP_VIA()},{k:'date',l:'تاريخ الاستلام',t:'date',req:1},{k:'nt',l:'ملاحظة',t:'text',w:1}],
    onSave:o=>{x.tray={n:Number(o.n)||0,a:r2s(Number(o.a)||0),via:o.via||'cash',date:o.date,nt:o.nt||null,by:(T&&T.by)||ME.username,at:(T&&T.at)||new Date().toISOString()};
      audit(T?'تعديل':'إضافة','تأمين الصواني','مناسبة #'+(x.no||'')+' · '+x.tray.n+' صينية · '+fm(x.tray.a)+' · '+trayVia(x.tray.via));commit('تم حفظ تأمين الصواني','deps')},
    onDel:T&&(isAdmin()||T.by===ME.username)?()=>{delete x.tray;audit('حذف','تأمين الصواني','مناسبة #'+(x.no||''));commit('تم الحذف','deps')}:null})}
function trayBackForm(id){const x=trayDep(id);if(!x||!x.tray)return;const T=x.tray;
  openForm({title:'↩ إرجاع الصواني'+(x.no?' — مناسبة #'+x.no:''),hint:`أخذ <b>${fm(T.n)}</b> صينية وتأمين <b class="n">${fm(T.a)}</b> ر.س (${esc(trayVia(T.via))}).<br>إذا رجعت كاملة وسليمة يرجع التأمين كامل. المبلغ اللي ما يرجع يبقى <b>خارج مالية روشان</b>.`,
    row:{st:'ok',n:T.n,a:T.a,via:T.via,date:todayIso()},
    fields:[{k:'st',l:'حالة الصواني',t:'seg',w:1,req:1,o:()=>[['ok','✓ كاملة وسليمة'],['bad','⚠️ ناقصة أو فيها كسر']]},
      {k:'n',l:'عدد الصواني الراجعة',t:'num',req:1,show:o=>o.st==='bad',valid:(v,o)=>o.st!=='bad'||(v>=0&&v<=T.n)?'':'العدد بين 0 و '+T.n},
      {k:'dmg',l:'فيها كسر؟',t:'seg',w:1,show:o=>o.st==='bad',o:()=>[['','لا'],['1','نعم']]},
      {k:'a',l:'المبلغ المرجّع للزبون',t:'num',req:1,show:o=>o.st==='bad',valid:(v,o)=>o.st!=='bad'||(v>=0&&v<=Number(T.a)+0.001)?'':'المبلغ بين 0 و '+fm(T.a)},
      {k:'via',l:'رجّعناه عن طريق',t:'seg',w:1,req:1,o:()=>DEP_VIA()},{k:'date',l:'تاريخ الإرجاع',t:'date',req:1},{k:'n2',l:'ملاحظة',t:'text',w:1}],
    onSave:o=>{const ok=o.st!=='bad';x.trayBack={ok,n:ok?T.n:Number(o.n)||0,dmg:ok?false:!!o.dmg,a:ok?Number(T.a)||0:r2s(Number(o.a)||0),via:o.via||T.via,date:o.date,n2:o.n2||null,by:ME.username,at:new Date().toISOString()};
      audit('إرجاع','تأمين الصواني','مناسبة #'+(x.no||'')+' · رجعت '+x.trayBack.n+'/'+T.n+(ok?' سليمة':'')+' · مرجّع '+fm(x.trayBack.a));commit(ok?'تم إرجاع الصواني والتأمين ✓':'تم تسجيل الإرجاع','deps')}})}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;let b;
  if(b=t.closest('[data-trayadd]')){e.preventDefault();trayForm(b.dataset.trayadd);return}
  if(b=t.closest('[data-trayback]')){e.preventDefault();trayBackForm(b.dataset.trayback);return}
  if(b=t.closest('[data-trayundo]')){e.preventDefault();const x=trayDep(b.dataset.trayundo);if(!x||!confirm('تتراجع عن إرجاع الصواني؟ ترجع الصواني عند الزبون.'))return;delete x.trayBack;audit('تراجع','تأمين الصواني','مناسبة #'+(x.no||''));commit('تم التراجع','deps')}});
/* summary on the page: tray deposits held right now (outside Roshan's money) */
{const _dv=V.deposits;V.deposits=function(){const h=_dv.apply(this,arguments);if(!trayOn())return h;const bs=myBranches();
  const held=(A.deps||[]).filter(x=>bs.includes(x.branch)&&x.tray&&!x.trayBack);if(!held.length)return h;
  const S=held.reduce((s,x)=>s+(Number(x.tray.a)||0),0),N=held.reduce((s,x)=>s+(Number(x.tray.n)||0),0),C=held.filter(x=>x.tray.via==='cash').reduce((s,x)=>s+(Number(x.tray.a)||0),0);
  return h.replace('<div class="kpis">','<div class="kpis">'+kpi('🍽️ تأمين الصواني عند الزبائن',S,N+' صينية عند '+held.length+(held.length>2&&held.length<11?' زبائن':' زبون')+(C?' · نقد عند الكاشير '+fm(C):'')+' — خارج المالية'))}}
/* reminder: trays still out 3+ days after the event */
{const _al2=alertsList;alertsList=function(){const out=_al2.apply(this,arguments);try{if(trayOn()&&(can('deposits')||isAdmin())){const td=todayIso(),mb=myBranches();
  (A.deps||[]).filter(x=>mb.includes(x.branch)&&x.tray&&!x.trayBack&&!x.rf&&x.ed).forEach(x=>{const d=Math.round((new Date(td+'T00:00')-new Date(x.ed+'T00:00'))/864e5);
    if(d>=3)out.push({bad:d>=7,t:`🍽️ صواني مناسبة #${x.no||''} ما رجعت`,s:`${fm(x.tray.n)} صينية · تأمين ${fm(x.tray.a)} ر.س · من ${d} يوم${x.ph?' · '+x.ph:''}`,h:can('deposits')?'deposits':'home'})})}}catch(e){}return out}}

/* the same tray fields inside the event entry form (optional) */
function trayFields(x){if(!trayOn())return [];return [{k:'tr_a',l:'🍽️ تأمين الصواني (اختياري)',t:'num',blank:1,valid:v=>!v||v>0?'':'المبلغ لازم يكون أكبر من صفر'},
  {k:'tr_n',l:'عدد الصواني',t:'num',show:o=>Number(o.tr_a)>0,valid:(v,o)=>!(Number(o.tr_a)>0)||(v>0&&Number.isInteger(Number(v)))?'':'اكتب عدد الصواني'},
  {k:'tr_via',l:'طريقة دفع التأمين',t:'seg',w:1,show:o=>Number(o.tr_a)>0,o:()=>DEP_VIA()}]}
function trayRow(x){const T=x&&x.tray;return T?{tr_a:T.a,tr_n:T.n,tr_via:T.via}:{tr_via:'cash'}}
function trayTake(o,x){if(!('tr_a' in o)&&!('tr_n' in o))return;const a=r2s(Number(o.tr_a)||0),n=Number(o.tr_n)||0,via=o.tr_via||'cash';delete o.tr_a;delete o.tr_n;delete o.tr_via;
  const T=x&&x.tray;if(a>0&&n>0)o.tray={...(T||{}),n,a,via,date:(T&&T.date)||o.date||todayIso(),by:(T&&T.by)||ME.username,at:(T&&T.at)||new Date().toISOString()};
  else if(T&&!x.trayBack)o.tray=null}
/* home: total tray insurance held, on the event-orders card (or its own card when no event is open) */
{const _dh=depHomeCard;depHomeCard=function(){const h=_dh.apply(this,arguments);try{if(!trayOn()||!fOn('deps')||!can('deposits'))return h;const mb=myBranches();
  const held=(A.deps||[]).filter(x=>mb.includes(x.branch)&&x.tray&&!x.trayBack&&!x.rf);if(!held.length)return h;
  const S=held.reduce((s,x)=>s+(Number(x.tray.a)||0),0),N=held.reduce((s,x)=>s+(Number(x.tray.n)||0),0);
  if(h&&h.includes('</small></span><b class="n">'))return h.replace('</small></span><b class="n">',`</small><small class="trayh">🍽️ تأمين صواني عند الزبائن <b class="n">${fm(S)}</b> ر.س · ${fm(N)} صينية — خارج المالية</small></span><b class="n">`);
  return h+`<a class="dephc" href="#deposits"><span class="i1">🍽️</span><span class="t"><b>تأمين الصواني عند الزبائن · ${held.length}</b><small>${fm(N)} صينية — خارج المالية</small></span><b class="n">${fm(S)}<small> ر.س</small></b></a>`}catch(e){return h}}}
