/* ---- تأمين الصواني (demo first: window.ROSHAN_TRAY; live: features → tray) ----
   A refundable deposit for serving trays, inside an event order. It is held money only:
   it never enters the dailies, the wallet, the cards or the profit. The cashier takes it,
   and gives it back when the trays come back. Stored on the event: x.tray, x.trayBack. */
const trayOn=()=>!!window.ROSHAN_TRAY||(typeof fOn==='function'?fOn('tray'):true);
const trayDep=id=>(A.deps||[]).find(d=>d.id===id);
const trayVia=v=>viaLbl(v||'cash');
const trayParts=T=>T&&T.via==='split'&&T.split?Object.entries(T.split).filter(p=>Number(p[1])>0):[[(T&&T.via)||'cash',Number(T&&T.a)||0]];
const trayViaT=T=>T&&T.via==='split'?trayParts(T).map(([k,v])=>trayVia(k)+' '+fm(v)).join(' + '):trayVia(T&&T.via);
const trayCash=T=>trayParts(T).filter(p=>p[0]==='cash').reduce((a,p)=>a+(Number(p[1])||0),0);
const tray2On=()=>true;
const tray3On=()=>true;
/* the refund goes back the way the insurance came in; a partial refund is shared out in the same proportions */
function trayAlloc(T,a){const P=trayParts(T),tot=P.reduce((s,p)=>s+(Number(p[1])||0),0)||1;let left=r2s(a);const out={};P.forEach(([k,v],i)=>{const x=i===P.length-1?left:r2s(a*(Number(v)||0)/tot);out[k]=x;left=r2s(left-x)});return out}
function trayBy(T,a){const al=trayAlloc(T,a),ks=Object.keys(al).filter(k=>al[k]>0.009);return ks.length>1?{via:'split',split:Object.fromEntries(ks.map(k=>[k,al[k]]))}:{via:ks[0]||trayParts(T)[0][0],split:null}}
function trayHtml(x){if(!trayOn()||!x||!x.via||x.rf&&!x.tray)return '';const T=x.tray,B=x.trayBack;
  if(!T)return x.st==='open'?`<div class="trayb"><button type="button" class="btn sm" data-trayadd="${esc(x.id)}">🍽️ تأمين الصواني</button></div>`:'';
  const head=`🍽️ <b>صواني ${fm(T.n)}</b> · تأمين <b class="n">${fm(T.a)}</b> ر.س · ${esc(trayViaT(T))}`;
  if(B){const kept=r2s((Number(T.a)||0)-(Number(B.a)||0));return `<div class="trayc ok"><div>${head}</div><small>${B.ok?'✓ رجعت سليمة':'⚠️ رجعت '+fm(B.n)+' من '+fm(T.n)+(B.n<T.n?' — ناقصة':'')+(B.dmg?' · فيها كسر':'')} · ${esc(dl2(B.date))} · رجّعنا للزبون <b class="n">${fm(B.a)}</b> ر.س ${esc(B.via==='split'?trayViaT(B):trayVia(B.via))}${kept>0.009?` · محتفظين بـ ${fm(kept)} (خارج المالية)`:''}${B.by?' · '+esc(nameOf(B.by)):''}${B.n2?' · '+esc(B.n2):''}</small>
    <div class="trayb"><button type="button" class="btn sm" data-trayback="${esc(x.id)}">✏️ تعديل</button><button type="button" class="btn sm" data-trayxp="${esc(x.id)}">📄 تصدير</button>${isAdmin()?`<button type="button" class="btn sm" data-trayundo="${esc(x.id)}">تراجع</button>`:''}</div></div>`}
  return `<div class="trayc"><div>${head}</div><small>⏳ الصواني عند الزبون من ${esc(dl2(T.date))} — التأمين عند ${T.via==='cash'?'الكاشير':T.via==='split'?(trayCash(T)?'الكاشير والحساب':'الحسابات'):'الحساب'} وما يدخل مالية روشان${T.by?' · '+esc(nameOf(T.by)):''}</small>
   <div class="trayb"><button type="button" class="btn sm pri" data-trayback="${esc(x.id)}">↩ إرجاع الصواني</button><button type="button" class="btn sm" data-trayadd="${esc(x.id)}">✏️ تعديل</button><button type="button" class="btn sm" data-trayxp="${esc(x.id)}">📄 تصدير</button></div></div>`}
function trayForm(id){const x=trayDep(id);if(!x)return toast('ما لقيت المناسبة');const T=x.tray;
  openForm({title:'🍽️ تأمين الصواني'+(x.no?' — مناسبة #'+x.no:''),hint:'مبلغ تأمين على الصواني، يرجع للزبون لما يرجّعها سليمة.<br><b>ما يدخل اليومية ولا مالية روشان</b> — لا تضيفه في اليومية.',
    row:{...trayRow(x),date:(T&&T.date)||todayIso(),nt:T&&T.nt||''},
    fields:[...trayFields(x,1),{k:'date',l:'تاريخ الاستلام',t:'date',req:1},{k:'nt',l:'ملاحظة',t:'text',w:1}],
    onSave:o=>{const t=trayTake(o,x);if(!t)return toast('اكتب المبلغ وعدد الصواني');t.date=o.date||t.date;t.nt=o.nt||null;x.tray=t;
      audit(T?'تعديل':'إضافة','تأمين الصواني','مناسبة #'+(x.no||'')+' · '+t.n+' صينية · '+fm(t.a)+' · '+trayViaT(t));commit('تم حفظ تأمين الصواني','deps')},
    onDel:T&&(isAdmin()||T.by===ME.username)?()=>{delete x.tray;audit('حذف','تأمين الصواني','مناسبة #'+(x.no||''));commit('تم الحذف','deps')}:null});trayWidget()}
function trayBackForm(id){const x=trayDep(id);if(!x||!x.tray)return;const T=x.tray,B0=x.trayBack;
  openForm({title:(x.trayBack?'✏️ تعديل إرجاع الصواني':'↩ إرجاع الصواني')+(x.no?' — مناسبة #'+x.no:''),hint:`أخذ <b>${fm(T.n)}</b> صينية وتأمين <b class="n">${fm(T.a)}</b> ر.س (${esc(trayViaT(T))}).<br>إذا رجعت كاملة وسليمة يرجع التأمين كامل${tray3On()?' بنفس طريقة الدفع':''}. المبلغ اللي ما يرجع يبقى <b>خارج مالية روشان</b>.${tray3On()?'<br><span id="trRef"></span>':''}`,
    row:x.trayBack?{st:x.trayBack.ok?'ok':'bad',n:x.trayBack.n,dmg:x.trayBack.dmg?'1':'',a:x.trayBack.a,via:x.trayBack.via==='split'?trayParts(x.trayBack)[0][0]:x.trayBack.via,date:x.trayBack.date,n2:x.trayBack.n2||''}:{st:'ok',n:T.n,a:T.a,via:T.via==='split'?trayParts(T)[0][0]:T.via,date:todayIso()},
    fields:[{k:'st',l:'حالة الصواني',t:'seg',w:1,req:1,o:()=>[['ok','✓ كاملة وسليمة'],['bad','⚠️ ناقصة أو فيها كسر']]},
      {k:'n',l:'عدد الصواني الراجعة',t:'num',req:1,show:o=>o.st==='bad',valid:(v,o)=>o.st!=='bad'||(v>=0&&v<=T.n)?'':'العدد بين 0 و '+T.n},
      {k:'dmg',l:'فيها كسر؟',t:'seg',w:1,show:o=>o.st==='bad',o:()=>[['','لا'],['1','نعم']]},
      {k:'a',l:'المبلغ المرجّع للزبون',t:'num',req:1,show:o=>o.st==='bad',valid:(v,o)=>o.st!=='bad'||(v>=0&&v<=Number(T.a)+0.001)?'':'المبلغ بين 0 و '+fm(T.a)},
      ...(tray3On()?[]:[{k:'via',l:'رجّعناه عن طريق',t:'seg',w:1,req:1,o:()=>DEP_VIA()}]),{k:'date',l:'تاريخ الإرجاع',t:'date',req:1},{k:'n2',l:'ملاحظة',t:'text',w:1}],
    onSave:o=>{const ok=o.st!=='bad';x.trayBack={ok,n:ok?T.n:Number(o.n)||0,dmg:ok?false:!!o.dmg,a:ok?Number(T.a)||0:r2s(Number(o.a)||0),...(tray3On()?trayBy(T,ok?Number(T.a)||0:Number(o.a)||0):{via:o.via||T.via}),date:o.date,n2:o.n2||null,by:ME.username,at:new Date().toISOString()};
      audit(B0?'تعديل الإرجاع':'إرجاع','تأمين الصواني','مناسبة #'+(x.no||'')+' · رجعت '+x.trayBack.n+'/'+T.n+(ok?' سليمة':'')+' · مرجّع '+fm(x.trayBack.a));commit(ok?'تم إرجاع الصواني والتأمين ✓':'تم تسجيل الإرجاع','deps')}});if(tray3On()){const f=$('#mf');const upd=()=>{const el=document.getElementById('trRef');if(!el||!f)return;const st=(f.querySelector('.seg[data-k="st"]')||{dataset:{}}).dataset.v;const ai=f.querySelector('[data-k="a"]');const a=st==='bad'?Number(ai&&ai.value)||0:Number(T.a)||0;const al=trayAlloc(T,a);el.innerHTML='↩ يرجع للزبون: <b>'+Object.entries(al).filter(p=>p[1]>0.009).map(([k,v])=>esc(trayVia(k))+' '+fm(v)).join(' + ')+(a>0?'':'0')+'</b> ر.س'};if(f){f.addEventListener('input',upd);f.addEventListener('change',upd);f.addEventListener('click',()=>setTimeout(upd,0))}upd()}}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;let b;
  if(b=t.closest('[data-trayadd]')){e.preventDefault();trayForm(b.dataset.trayadd);return}
  if(b=t.closest('[data-trayback]')){e.preventDefault();trayBackForm(b.dataset.trayback);return}
  if(b=t.closest('[data-trayundo]')){e.preventDefault();const x=trayDep(b.dataset.trayundo);if(!x||!confirm('تتراجع عن إرجاع الصواني؟ ترجع الصواني عند الزبون.'))return;delete x.trayBack;audit('تراجع','تأمين الصواني','مناسبة #'+(x.no||''));commit('تم التراجع','deps')}});
/* summary on the page: tray deposits held right now (outside Roshan's money) */
{const _dv=V.deposits;V.deposits=function(){const h=_dv.apply(this,arguments);if(!trayOn())return h;const bs=myBranches();
  const held=(A.deps||[]).filter(x=>bs.includes(x.branch)&&x.tray&&!x.trayBack);if(!held.length)return h;
  const S=held.reduce((s,x)=>s+(Number(x.tray.a)||0),0),N=held.reduce((s,x)=>s+(Number(x.tray.n)||0),0),C=held.reduce((s,x)=>s+trayCash(x.tray),0);
  return h.replace('<div class="kpis">','<div class="kpis">'+kpi('🍽️ تأمين صواني ما رجعت (عندنا)',S,(typeof ux2On==='function'&&ux2On()?N+' صينية · '+held.length+(held.length>2&&held.length<11?' زبائن':' زبون')+(C?' · نقد '+fm(C):''):N+' صينية عند '+held.length+(held.length>2&&held.length<11?' زبائن':' زبون')+(C?' · نقد عند الكاشير '+fm(C):'')+' — خارج المالية')))}}
/* reminder: trays still out 3+ days after the event */
{const _al2=alertsList;alertsList=function(){const out=_al2.apply(this,arguments);try{if(trayOn()&&(can('deposits')||isAdmin())){const td=todayIso(),mb=myBranches();
  (A.deps||[]).filter(x=>mb.includes(x.branch)&&x.tray&&!x.trayBack&&!x.rf&&x.ed).forEach(x=>{const d=Math.round((new Date(td+'T00:00')-new Date(x.ed+'T00:00'))/864e5);
    if(d>=3)out.push({bad:d>=7,t:`🍽️ صواني مناسبة #${x.no||''} ما رجعت`,s:`${fm(x.tray.n)} صينية · تأمين ${fm(x.tray.a)} ر.س · من ${d} يوم${x.ph?' · '+x.ph:''}`,h:can('deposits')?'deposits':'home'})})}}catch(e){}return out}}

/* the same tray fields inside the event entry form (optional) */
function trayFields(x,solo){if(!trayOn())return [];const two=tray2On();
  return [{k:'tr_a',l:solo?'مبلغ التأمين':'🍽️ تأمين الصواني (اختياري)',t:'num',blank:!solo,req:solo?1:0,valid:v=>solo&&!(v>0)?'اكتب مبلغ التأمين':!v||v>0?'':'المبلغ لازم يكون أكبر من صفر'},
  ...(two?DEP_VIA().map(([k,l])=>({k:'tr_p_'+k,l:'التأمين — '+l.replace(/^\S+ /,''),t:'num',blank:1})):[]),
  {k:'tr_via',l:'طريقة دفع التأمين',t:'seg',w:1,show:o=>Number(o.tr_a)>0,o:()=>[...DEP_VIA(),...(two?[['split','✂️ مقسّم']]:[])]},
  {k:'tr_n',l:'عدد الصواني',t:'num',req:solo?1:0,show:o=>solo||Number(o.tr_a)>0,valid:(v,o)=>!(Number(o.tr_a)>0)||(v>0&&Number.isInteger(Number(v)))?'':'اكتب عدد الصواني'}]}
function trayRow(x){const T=x&&x.tray;if(!T)return {tr_via:'cash'};const r={tr_a:T.a,tr_n:T.n,tr_via:T.via};if(T.via==='split'&&T.split)Object.entries(T.split).forEach(([k,v])=>r['tr_p_'+k]=v);return r}
function trayTake(o,x){if(!('tr_a' in o)&&!('tr_n' in o))return;const sp={};Object.keys(o).filter(k=>k.startsWith('tr_p_')).forEach(k=>{const v=Number(o[k])||0;if(o.tr_via==='split'&&v>0)sp[k.slice(5)]=v;delete o[k]});
  let a=r2s(Number(o.tr_a)||0),via=o.tr_via||'cash',split=null;const n=Number(o.tr_n)||0;delete o.tr_a;delete o.tr_n;delete o.tr_via;
  if(via==='split'){const ks=Object.keys(sp);if(ks.length===1){via=ks[0];a=sp[ks[0]]}else if(ks.length>1){split=sp;a=r2s(Object.values(sp).reduce((s,v)=>s+v,0))}else via='cash'}
  const T=x&&x.tray;if(a>0&&n>0)return {...(T||{}),n,a,via,split,date:(T&&T.date)||o.date||todayIso(),by:(T&&T.by)||ME.username,at:(T&&T.at)||new Date().toISOString()};
  return null}
/* the depForm hook: puts the tray on the event (or clears it while the trays have not come back) */
function trayTakeDep(o,x){if(!('tr_a' in o)&&!('tr_n' in o))return;const t=trayTake(o,x);if(t)o.tray=t;else if(x&&x.tray&&!x.trayBack)o.tray=null}
/* «choose one or more» picker for the tray money, like the deposit one; drives the hidden tr_ fields */
function trayWidget(){if(!trayOn()||!tray2On())return;const f=$('#mf');if(!f)return;const seg=f.querySelector('.seg[data-k="tr_via"]'),ai=f.querySelector('[data-k="tr_a"]');if(!seg||!ai)return;
  const W=DEP_VIA();const hide=k=>{const el=f.querySelector(`[data-f="${k}"]`);if(el)el.classList.add('dphide')};hide('tr_via');hide('tr_a');W.forEach(([k])=>hide('tr_p_'+k));
  const amt={};let sel=[];const v0=seg.dataset.v;if(v0==='split')W.forEach(([k])=>{const i=f.querySelector(`[data-k="tr_p_${k}"]`);const n=Number(i&&i.value)||0;if(n){sel.push(k);amt[k]=n}});else if(v0&&Number(ai.value)>0){sel=[v0];amt[v0]=Number(ai.value)}
  const box=document.createElement('div');box.className='fl w dpw';(ai.closest('[data-f]')||seg.closest('[data-f]')).before(box);const lbl=(ai.closest('[data-f]').querySelector('label')||{}).textContent||'تأمين الصواني';
  const sync=()=>{W.forEach(([k])=>{const i=f.querySelector(`[data-k="tr_p_${k}"]`);if(i)i.value=''});
    if(sel.length>1){seg.dataset.v='split';sel.forEach(k=>{const i=f.querySelector(`[data-k="tr_p_${k}"]`);if(i)i.value=amt[k]||''});ai.value=Math.round(sel.reduce((s,k)=>s+(Number(amt[k])||0),0)*100)/100}
    else if(sel.length===1){seg.dataset.v=sel[0];ai.value=amt[sel[0]]??''}else{seg.dataset.v='cash';ai.value=''}
    const t=box.querySelector('.dpt');if(t){const S=sel.reduce((s,k)=>s+(Number(amt[k])||0),0);t.hidden=sel.length<2;t.innerHTML=`المجموع <b class="n">${fm(S)}</b> ر.س`}};
  const paint=()=>{box.innerHTML=`<label>${esc(lbl.replace(/\s*\*$/,''))} <small>— اختر طريقة أو أكثر</small></label><div class="dpc">${W.map(([k,l])=>`<button type="button" data-trk="${esc(k)}" aria-pressed="${sel.includes(k)}">${esc(l)}</button>`).join('')}</div>
    <div class="dprs">${sel.map(k=>`<label class="dpr"><span>${esc((W.find(x=>x[0]===k)||[,k])[1])}</span><input data-tra="${esc(k)}" inputmode="decimal" placeholder="المبلغ" value="${esc(amt[k]??'')}"><i>ر.س</i></label>`).join('')}</div><div class="dpt" hidden></div>`;sync()};
  box.addEventListener('click',e=>{const b=e.target.closest('[data-trk]');if(!b)return;const k=b.dataset.trk;if(sel.includes(k))sel=sel.filter(x=>x!==k);else sel.push(k);paint();const i=box.querySelector(`[data-tra="${CSS.escape(k)}"]`);i&&i.focus();f.dispatchEvent(new Event('change'))});
  box.addEventListener('input',e=>{const i=e.target.closest('[data-tra]');if(!i)return;amt[i.dataset.tra]=i.value;sync();f.dispatchEvent(new Event('change'))});paint()}
/* a corrected field clears the old «fix this» message */
document.addEventListener('input',e=>{if(!tray2On()||!e.target.closest||!e.target.closest('#mf'))return;const m=document.getElementById('merr');if(m&&!m.hidden)m.hidden=true},true);
/* home: total tray insurance held, on the event-orders card (or its own card when no event is open) */
{const _dh=depHomeCard;depHomeCard=function(){const h=_dh.apply(this,arguments);try{if(!trayOn()||!fOn('deps')||!can('deposits'))return h;const mb=myBranches();
  const held=(A.deps||[]).filter(x=>mb.includes(x.branch)&&x.tray&&!x.trayBack&&!x.rf);if(!held.length)return h;
  const S=held.reduce((s,x)=>s+(Number(x.tray.a)||0),0),N=held.reduce((s,x)=>s+(Number(x.tray.n)||0),0);
  if(h&&h.includes('</small></span><b class="n">'))return h.replace('</small></span><b class="n">',`</small><small class="trayh">🍽️ تأمين صواني ما رجعت (عندنا) <b class="n">${fm(S)}</b> ر.س · ${fm(N)} صينية — خارج المالية</small></span><b class="n">`);
  return h+`<a class="dephc" href="#deposits"><span class="i1">🍽️</span><span class="t"><b>تأمين صواني ما رجعت (عندنا) · ${held.length}</b><small>${fm(N)} صينية — خارج المالية</small></span><b class="n">${fm(S)}<small> ر.س</small></b></a>`}catch(e){return h}}}
/* export: a receipt of the tray insurance for one event (PDF / image / share, from the export sheet) */
XP_NAME.tray='تأمين الصواني';
PDF.tray=()=>{const x=(A.deps||[]).find(d=>d.id===tabState.evId);if(!x||!x.tray)return {name:'تأمين الصواني',html:''};const T=x.tray,B=x.trayBack;
  const wd=d=>{const t=new Date(String(d)+'T00:00');return isNaN(t)?(d||'—'):WD[t.getDay()]+' '+d};const kept=B?r2s((Number(T.a)||0)-(Number(B.a)||0)):0;
  const st=B?(B.ok?'رجعت كاملة وسليمة':'رجعت '+B.n+' من '+T.n+(B.dmg?' · فيها كسر':'')):'الصواني عند الزبون';
  const info=[['رقم المناسبة','#'+(x.no||'')],['تاريخ المناسبة',wd(x.ed)],['المكان',x.pl||'—'],['رقم الزبون',x.ph||'—'],['الفرع',x.branch],['عدد الصواني',String(T.n)],['تاريخ الاستلام',wd(T.date)],['سجّله',nameOf(T.by||'')],['الحالة',st],...(T.nt?[['ملاحظة',T.nt]]:[]),...(B&&B.n2?[['ملاحظة الإرجاع',B.n2]]:[])];
  const rows=[...trayParts(T).map(([k,a])=>({t:'استلام التأمين',k,a:Number(a)||0,d:T.date})),...(B?trayParts(B).filter(p=>Number(p[1])>0).map(([k,a])=>({t:'إرجاع للزبون',k,a:-(Number(a)||0),d:B.date})):[])];
  return {name:'تأمين-صواني-'+(x.no||'')+'-'+(x.ed||''),html:pdfHead('تأمين الصواني — مناسبة #'+(x.no||''),'فرع '+x.branch+' · مناسبة '+(x.ed||''),['مبلغ التأمين',fm(T.a)+' ر.س'])+
    pk([['مبلغ التأمين',Number(T.a)||0],['المرجّع للزبون',B?Number(B.a)||0:0],['المتبقي عندنا',B?kept:Number(T.a)||0],['عدد الصواني',Number(T.n)||0]])+
    '<p style="margin:6px 0 10px;font-size:12px">مبلغ تأمين على الصواني، يرجع للزبون عند إرجاعها سليمة — وما يدخل ضمن إيرادات المحل.</p>'+
    '<h2 data-b>البيانات</h2>'+ptable([{h:'البند',v:r=>r[0]},{h:'التفاصيل',v:r=>r[1]}],info)+
    '<h2 data-b>الحركات</h2>'+ptable([{h:'الحركة',v:p=>p.t},{h:'الطريقة',v:p=>trayVia(p.k).replace(/^\S+ /,'')},{h:'التاريخ',v:p=>p.d},{h:'المبلغ',v:p=>p.a,n:1}],rows,['الصافي عندنا','','',rows.reduce((s,p)=>s+p.a,0)])+pfoot()}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-trayxp]');if(!b)return;e.preventDefault();tabState.evId=b.dataset.trayxp;exportSheet('tray')});
/* report «تأمين الصواني» (reports → أخرى): the month's tray insurance in one place */
const trayRptOn=()=>trayOn();
XP_NAME.traysum='تأمين الصواني';
PDF.traysum=()=>{const R=RG(),bs=myBranches(),inR=d=>d&&String(d)>=R.from&&String(d)<=R.to;const N=x=>Number(x)||0;
  const all=(A.deps||[]).filter(x=>bs.includes(x.branch)&&x.tray);
  const heldAt=x=>String(x.tray.date)<=R.to&&!(x.trayBack&&String(x.trayBack.date)<=R.to);
  const rows=all.filter(x=>inR(x.tray.date)||(x.trayBack&&inR(x.trayBack.date))||heldAt(x)).sort((a,b)=>String(a.tray.date).localeCompare(b.tray.date));
  const by={};const add=(k,f,v)=>{by[k]=by[k]||{in:0,out:0,held:0};by[k][f]+=v};
  let inA=0,inN=0,outA=0,keep=0,heldA=0,heldN=0;
  rows.forEach(x=>{const T=x.tray,B=x.trayBack;
    if(inR(T.date)){inA+=N(T.a);inN+=N(T.n);trayParts(T).forEach(([k,v])=>add(k,'in',N(v)))}
    if(B&&inR(B.date)){outA+=N(B.a);keep+=Math.max(0,N(T.a)-N(B.a));trayParts(B).filter(p=>N(p[1])>0).forEach(([k,v])=>add(k,'out',N(v)))}
    if(heldAt(x)){heldA+=N(T.a);heldN+=N(T.n);trayParts(T).forEach(([k,v])=>add(k,'held',N(v)))}});
  const st=x=>{const B=x.trayBack;if(!B||String(B.date)>R.to)return 'عند الزبون';return B.ok?'رجعت سليمة':'رجعت '+B.n+'/'+x.tray.n+(B.dmg?' · كسر':'')};
  const ways=Object.entries(by).map(([k,v])=>({k,...v}));
  return {name:'تأمين-الصواني-'+R.from.slice(0,7),html:pdfHead('تأمين الصواني',null,['تأمين صواني ما رجعت (عندنا)',fm(heldA)+' ر.س'])+
    pk([['استلمنا خلال الفترة',r2s(inA)],['رجّعنا للزبائن',r2s(outA)],['محتفظين فيه',r2s(keep)],['تأمين صواني ما رجعت (عندنا)',r2s(heldA)]])+
    `<p style="margin:6px 0 10px;font-size:12px">استلمنا ${fm(inN)} صينية · صواني ما رجعت ${fm(heldN)} صينية وتأمينها عندنا. التأمين مبلغ أمانة يرجع للزبون — ما يدخل ضمن إيرادات المحل ولا مالية روشان.</p>`+
    '<h2 data-b>حسب طريقة الدفع</h2>'+ptable([{h:'الطريقة',v:w=>trayVia(w.k).replace(/^\S+ /,'')},{h:'استلمنا',v:w=>r2s(w.in),n:1},{h:'رجّعنا',v:w=>r2s(w.out),n:1},{h:'ما رجعت (عندنا)',v:w=>r2s(w.held),n:1}],ways,['الإجمالي',r2s(inA),r2s(outA),r2s(heldA)])+
    '<h2 data-b>التأمينات</h2>'+ptable([{h:'المناسبة',v:x=>'#'+(x.no||'')+' · '+(x.ed||'')},{h:'الزبون',v:x=>x.ph||'—'},{h:'الفرع',v:x=>x.branch},{h:'استلام',v:x=>x.tray.date},{h:'صواني',v:x=>x.tray.n},{h:'الطريقة',v:x=>trayViaT(x.tray).replace(/[💵🏦]\s?/g,'')},{h:'الحالة',v:st},{h:'التأمين',v:x=>N(x.tray.a),n:1},{h:'المرجّع',v:x=>x.trayBack&&String(x.trayBack.date)<=R.to?N(x.trayBack.a):0,n:1}],rows,
      ['الإجمالي','','','','','','',r2s(rows.reduce((s,x)=>s+N(x.tray.a),0)),r2s(rows.reduce((s,x)=>s+(x.trayBack&&String(x.trayBack.date)<=R.to?N(x.trayBack.a):0),0))])+pfoot()}};
