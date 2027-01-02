/* ---- المناسبات، بطاقة توضيحية (demo first: window.ROSHAN_BK) ----
   Each booking shows: the booking itself, the deposit (and where it came in), the tray insurance, and the handover.
   It never enters the dailies, the finance wallets, the profit or the closings — it is for follow-up only.
   Money taken for a booking is held as custody: cash by the cashier who took it, transfers (Rajhi / Ahli) by the
   partner responsible for that month. The owner presses «استلمت» to clear a holder's custody.
   Stored on the same records as before (A.deps): nm, tm added; custody receipts in x.rc[lineKey]={at,by}. */
/* off until the owner turns it on: Settings → الميزات → «بطاقة المناسبات الجديدة» (or the demo flag) */
function bkOn(){return !!window.ROSHAN_BK||!!(((typeof A!=='undefined'&&A&&A.biz)||{}).featOn||{}).bk}
const bkWd=d=>{const t=new Date(String(d)+'T00:00');return isNaN(t)?String(d||''):WD[t.getDay()]+' '+t.getDate()+' '+MONTHS[t.getMonth()]};
const bkTm=t=>{const m=String(t||'').match(/^(\d{1,2}):(\d{2})/);if(!m)return String(t||'');let h=+m[1];const p=h<12?'الصبح':h<16?'الظهر':h<19?'العصر':'الليل';h=h%12||12;return h+':'+m[2]+' '+p};
const bkWay=k=>viaLbl(k).replace(/^\S+ /,'');
function bkHolder(k,by,date){return k==='cash'?'u:'+(by||''):'o:'+(typeof monthOwner==='function'?(monthOwner(String(date||'').slice(0,7))||''):'')}
function bkHolderName(h){if(h.startsWith('u:'))return 'الكاشير '+(nameOf(h.slice(2))||'—');const p=h.slice(2);return p?'مستلم الشهر: '+p:'مستلم الشهر (ما تحدد)'}
/* every amount held for one booking: + taken, − given back */
function bkLines(x){const L=[];if(!x||!x.via)return L;const add=(key,kind,k,a,h,date)=>{a=Math.round((Number(a)||0)*100)/100;if(Math.abs(a)>0.004)L.push({x,key,kind,k,a,h,date,ok:!!(x.rc&&x.rc[key])})};
  depParts(x).forEach(([k,v])=>add('d|'+k,'عربون',k,v,bkHolder(k,x.by,x.date),x.date));
  if(x.rf){const al=trayAlloc({via:x.via,split:x.split,a:x.a},Number(x.rf.a)||0);Object.entries(al).forEach(([k,v])=>add('r|'+k,'استرجاع العربون',k,-v,bkHolder(k,x.by,x.date),x.rf.date))}
  if(x.done&&Number(x.done.a)>0)depParts({via:x.done.m,split:x.done.split,a:x.done.a}).forEach(([k,v])=>add('f|'+k,'المستلم عند التسليم',k,v,bkHolder(k,x.done.by,x.done.date),x.done.date));
  const T=x.tray;if(T){trayParts(T).forEach(([k,v])=>add('t|'+k,'تأمين الصواني',k,v,bkHolder(k,T.by,T.date),T.date));
    const B=x.trayBack;if(B&&Number(B.a)>0){const P=B.via==='split'&&B.split?Object.entries(B.split):[[B.via||T.via||'cash',B.a]];P.forEach(([k,v])=>add('tb|'+k,'إرجاع التأمين',k,-v,bkHolder(k,T.by,T.date),B.date))}}
  return L}
function bkAllLines(bs){return (A.deps||[]).filter(x=>bs.includes(x.branch)).flatMap(bkLines)}
/* custody by holder (what is still with each person) */
function bkCustody(bs){const by={};bkAllLines(bs).filter(l=>!l.ok).forEach(l=>{(by[l.h]=by[l.h]||{h:l.h,a:0,n:0,L:[]});by[l.h].a+=l.a;by[l.h].n++;by[l.h].L.push(l)});
  const me='u:'+(ME&&ME.username||'');return Object.values(by).filter(g=>Math.abs(g.a)>0.004||g.L.length).filter(g=>isAdmin()||isPartner()||g.h===me).sort((a,b)=>b.a-a.a)}
function bkCustodyCard(bs){const G=bkCustody(bs);const adm=isAdmin();
  return `<div class="card bkw"><header><h3>محفظة المناسبات</h3><small>عهدة — ما تدخل مالية روشان</small></header>
   ${G.length?G.map(g=>`<div class="bkwr"><span><b>${esc(bkHolderName(g.h))}</b><small>${g.n} حركة · ${[...new Set(g.L.map(l=>bkWay(l.k)))].map(esc).join(' · ')}</small></span><b class="n">${fm(g.a)}</b>${adm?`<button type="button" class="btn sm pri" data-bkrc="${esc(g.h)}">استلمت</button>`:''}</div>`).join(''):'<p class="bkw0">ما فيه عهدة مناسبات الحين ✓</p>'}
   <p class="bkwh">النقد عهدة عند الكاشير اللي استلمه، والتحويل (الراجحي / الأهلي) عهدة عند مستلم الشهر.</p></div>`}
function bkReceive(h){const g=bkCustody(myBranches()).find(x=>x.h===h);if(!g)return toast('ما فيه عهدة');
  openForm({title:'استلام عهدة المناسبات',hint:`من <b>${esc(bkHolderName(h))}</b> — <b class="n">${fm(g.a)}</b> ر.س (${g.n} حركة).<br>بعد الاستلام تصير عهدته صفر. هذا للتوضيح بس وما يدخل اليومية ولا المالية.`,fields:[{k:'n',l:'ملاحظة (اختياري)',t:'text',w:1}],row:{},
    onSave:o=>{const at=new Date().toISOString();g.L.forEach(l=>{l.x.rc=l.x.rc||{};l.x.rc[l.key]={at,by:ME.username,...(o.n?{n:o.n}:{})}});audit('استلام','عهدة المناسبات',bkHolderName(h)+' · '+fm(g.a)+' ر.س');commit('تم استلام العهدة ✓','deps')}})}
/* one booking: a short card; the full breakdown opens under «التفاصيل» */
function bkCard(x,td){const r=cdRow(x);const st=r.st,days=Math.round((new Date(x.ed+'T00:00')-new Date(td+'T00:00'))/864e5);
  const tag=st==='done'?'✓ سُلّم':st==='ref'?'↩ ملغي':days===0?'اليوم':days===1?'بكرة':days>1?'بعد '+days+' يوم':'فات موعدها';
  const cls=st!=='open'?'done '+st:days===0?'today':days===1?'soon':days<0?'late':'';
  const tot=Number(x.tot)||0,dep=Number(x.a)||0,got=x.done?Number(x.done.a)||0:0,rem=Math.max(0,tot-dep-got);
  const ph=String(x.ph||'').replace(/\D/g,''),wa=ph?'966'+ph.replace(/^0/,''):'';const T=x.tray,B=x.trayBack;
  const row=(l,v)=>`<div class="bkr"><span>${l}</span><b>${v}</b></div>`;
  const held=bkLines(x).filter(l=>!l.ok&&l.a>0);
  const when=[esc(bkWd(x.ed)),x.tm?esc(bkTm(x.tm)):'',x.pl?'📍 '+esc(x.pl):''].filter(Boolean).join(' · ');
  return `<div class="bkc2 ${cls}">
   <div class="bkh"><b>${x.no?'#'+esc(x.no)+' ':''}${esc(x.nm||'بدون اسم')}</b><em>${tag}</em></div>
   <div class="bkw2">${when}</div>
   <div class="bkm"><span>المبلغ<b class="n">${fm(tot)}</b></span><span>العربون<b class="n">${fm(dep)}</b></span>${got?`<span>استلمنا<b class="n">${fm(got)}</b></span>`:''}<span class="${rem>0.009?'due':''}">الباقي<b class="n">${fm(rem)}</b></span></div>
   ${T?`<div class="bktr">🍽️ ${fm(T.n)} صواني · تأمين ${fm(T.a)}${B?' · رجعت ✓':' · عند العميل'}</div>`:''}
   <div class="bka">${st==='open'?`<button type="button" class="btn sm pri" data-depdone="${esc(r.key)}">✓ تسليم</button>`:''}${T&&!B&&st!=='ref'?`<button type="button" class="btn sm" data-trayback="${esc(x.id)}">↩ الصواني</button>`:''}${ph?`<a class="btn sm" href="tel:${esc(x.ph)}">📞</a>`:''}${wa?`<a class="btn sm" href="https://wa.me/${wa}" target="_blank" rel="noopener">واتساب</a>`:''}</div>
   <details class="bkd"><summary>التفاصيل</summary>
    ${row('العربون',fm(dep)+' · '+esc(viaTxt(x).replace(/^\S+ /,''))+' · '+esc(dl2(x.date)))}
    ${x.rf?row('المسترجع',fm(x.rf.a)+' · '+esc(dl2(x.rf.date))):''}
    ${T?row('التأمين',fm(T.a)+' · '+esc(trayViaT(T).replace(/^\S+ /,''))+(B?' · رجّعنا '+fm(B.a):'')):''}
    ${x.done?row('التسليم',fm(got)+(got?' · '+esc(viaTxt({via:x.done.m,split:x.done.split,a:x.done.a}).replace(/^\S+ /,'')):'')+' · '+esc(dl2(x.done.date))):''}
    ${row('العهدة',held.length?held.map(l=>esc(bkWay(l.k))+' '+fm(l.a)+' عند '+esc(bkHolderName(l.h).replace('مستلم الشهر: ','').replace('الكاشير ',''))).join('<br>'):'ما فيه ✓')}
    ${row('الفرع',esc(x.branch||'')+(x.by?' · '+esc(nameOf(x.by)):''))}${x.n?row('ملاحظة',esc(x.n)):''}
    <div class="bka">${st==='open'?`<button type="button" class="btn sm" data-depcash="${esc(x.id)}">✏️ تعديل</button>${isAdmin()?`<button type="button" class="btn sm" data-depref="${esc(r.key)}">↩ إلغاء</button>`:''}`:(isAdmin()?`<button type="button" class="btn sm" data-depundo="${esc(r.key)}">تراجع</button>`:'')}${T?`<button type="button" class="btn sm" data-trayadd="${esc(x.id)}">🍽️ التأمين</button>`:st==='open'?`<button type="button" class="btn sm" data-trayadd="${esc(x.id)}">🍽️ إضافة تأمين</button>`:''}<button type="button" class="btn sm" data-evxp="${esc(x.id)}">📄 تصدير</button></div>
   </details></div>`}
function bkPage(){const td=todayIso(),bs=myBranches();const all=(A.deps||[]).filter(x=>bs.includes(x.branch)&&x.via);
  const st=x=>cdRow(x).st;const open=all.filter(x=>st(x)==='open').sort((a,b)=>String(a.ed).localeCompare(b.ed)),closed=all.filter(x=>st(x)!=='open').sort((a,b)=>String(b.ed).localeCompare(a.ed));
  const S=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);const G=bkCustody(bs);const adm=isAdmin();
  return `<div class="ph"><div><h2>المناسبات</h2><p>للمتابعة بس — ما تدخل اليوميات ولا المالية.</p></div><div><button class="btn pri" data-depcash="">＋ حجز</button><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير الكل</button></div></div>
   <div class="bksum"><span><b class="n">${open.length}</b>مفتوحة</span><span><b class="n">${fm(S(open,x=>x.a))}</b>عرابين</span><span><b class="n">${fm(S(open,x=>Math.max(0,(Number(x.tot)||0)-(Number(x.a)||0))))}</b>باقي على العملاء</span></div>
   ${G.length?`<div class="bkw"><b>العهدة</b>${G.map(g=>`<div class="bkwr"><span>${esc(bkHolderName(g.h))}</span><b class="n">${fm(g.a)}</b>${adm?`<button type="button" class="btn sm pri" data-bkrc="${esc(g.h)}">استلمت</button>`:''}</div>`).join('')}</div>`:''}
   <div class="bkl">${open.map(x=>bkCard(x,td)).join('')||'<div class="empty">ما فيه حجوزات مفتوحة — اضغط «＋ حجز»</div>'}</div>
   ${closed.length?`<details class="bkold"><summary>المسلّمة والملغية (${closed.length})</summary><div class="bkl">${closed.slice(0,60).map(x=>bkCard(x,td)).join('')}</div></details>`:''}`}
/* booking form: only what is needed; the rest under «المزيد» */
function bkTime(){const f=document.getElementById('mf');const tm=f&&f.querySelector('[data-k="tm"]');if(tm){tm.type='time';tm.dir='ltr'}}
function bkForm(id){const x=id?(A.deps||[]).find(d=>d.id===id):null;const bs=myBranches().filter(b=>salesBranches(S).includes(b));
  const more=o=>o.more===true||o.more==='1'||o.more===1;
  const tf=(typeof trayFields==='function'?trayFields(x):[]).map(f=>({...f,show:o=>more(o)&&(f.show?f.show(o):true)}));
  openForm({title:x?'تعديل الحجز'+(x.no?' #'+x.no:''):'حجز جديد',hint:'ما يدخل اليومية ولا المالية — للمتابعة بس.',
    row:x?{...x,...(typeof trayRow==='function'?trayRow(x):{}),via:x.via||'cash',more:!!(x.ph||x.pl||x.tm||x.tray||x.n),...Object.fromEntries(Object.entries(x.split||{}).map(([k,v])=>['p_'+k,v]))}:{date:todayIso(),via:'cash',tr_via:'cash',branch:bs.length===1?bs[0]:(tabState.dBr&&bs.includes(tabState.dBr)?tabState.dBr:'')},
    fields:[...(bs.length>1?[{k:'branch',l:'الفرع',t:'seg',w:1,req:1,o:()=>bs.map(b=>[b,b])}]:[]),
      {k:'nm',l:'العميل',t:'text',req:1},{k:'ed',l:'تاريخ المناسبة',t:'date',req:1},
      {k:'tot',l:'مبلغ المناسبة',t:'num',req:1,valid:(v,o)=>v>0?(SPL(o)>v?'العربون أكبر من المبلغ':''):'اكتب المبلغ'},
      {k:'a',l:'العربون',t:'num',req:1,show:o=>o.via!=='split',valid:v=>v>0?'':'اكتب العربون'},
      {k:'via',l:'العربون وصل',t:'seg',w:1,req:1,o:()=>[...DEP_VIA(),['split','✂️ أكثر']]},
      ...DEP_VIA().map(([k,l],i)=>({k:'p_'+k,l:l.replace(/^\S+ /,''),t:'num',blank:1,show:o=>o.via==='split',valid:i?null:(v,o)=>SPL(o)>0?'':'اكتب العربون لكل مصدر'})),
      {k:'more',l:'➕ الجوال والمكان والوقت والتأمين',t:'bool',w:1},
      {k:'ph',l:'رقم العميل',t:'text',show:more},{k:'pl',l:'المكان',t:'text',show:more},{k:'tm',l:'وقت الاستلام',t:'text',show:more},
      {k:'date',l:'تاريخ استلام العربون',t:'date',req:1,show:more},...tf,{k:'n',l:'ملاحظة',t:'text',w:1,show:more}],
    onSave:o=>{delete o.more;if(typeof trayTakeDep==='function')trayTakeDep(o,x);if(!o.branch)o.branch=bs[0];if(!o.date)o.date=todayIso();o.tot=Number(o.tot)>0?Number(o.tot):null;o.via=o.via||'cash';
      const sp={};Object.keys(o).filter(k=>k.startsWith('p_')).forEach(k=>{const v=Number(o[k])||0;if(o.via==='split'&&v>0)sp[k.slice(2)]=v;delete o[k]});
      if(o.via==='split'){const ks=Object.keys(sp);if(ks.length===1){o.via=ks[0];o.a=sp[ks[0]];o.split=null}else{o.split=sp;o.a=Math.round(Object.values(sp).reduce((a,b)=>a+b,0)*100)/100}}else o.split=null;
      if(x){Object.assign(x,o,{edited:ME.username});audit('تعديل','المناسبات','حجز #'+(x.no||'')+' · '+(o.nm||'')+' · عربون '+fm(o.a))}
      else{A.deps=A.deps||[];const no=1+Math.max(0,...A.deps.map(d=>Number(d.no)||0));A.deps.push({...o,no,id:uid('dc'),by:ME.username,at:new Date().toISOString()});audit('إضافة','المناسبات','حجز #'+no+' · '+(o.nm||'')+' · عربون '+fm(o.a)+' · '+viaTxt(o))}
      commit('تم حفظ الحجز','deps')},
    onDel:x&&!x.done&&!x.rf&&(isAdmin()||x.by===ME.username)?()=>{A.deps=A.deps.filter(d=>d!==x);audit('حذف','المناسبات','حجز #'+(x.no||'')+' · '+(x.nm||''));commit('تم الحذف','deps')}:null});
  dpWidget('via','a','العربون وصل');if(typeof trayWidget==='function')trayWidget();bkTime();
  const f=document.getElementById('mf');if(f)f.addEventListener('change',()=>setTimeout(bkTime,30))}
function bkDoneForm(key){const f=depFind(key);if(!f)return toast('ما لقيت الحجز');const {x}=f;const paid=Number(x.a)||0,tot=Number(x.tot)||0,rem=Math.max(0,tot-paid);
  openForm({title:'تسليم الحجز'+(x.no?' #'+x.no:''),hint:`المتبقي على العميل <b class="n">${fm(rem)}</b> ر.س — اكتب كم استلمت الحين.`,
    row:{a:rem,m:'cash',date:todayIso()},fields:[{k:'a',l:'المبلغ المستلم',t:'num',show:o=>o.m!=='split',valid:v=>v>=0&&v<=rem+0.009?'':`المبلغ لازم يكون بين 0 و ${fm(rem)}`},
      {k:'m',l:'وصل',t:'seg',w:1,o:()=>[...DEP_M(),['split','✂️ أكثر']]},
      ...DEP_VIA().map(([k,l])=>({k:'p_'+k,l:'المستلم — '+l.replace(/^\S+ /,''),t:'num',blank:1,show:o=>o.m==='split'})),{k:'date',l:'تاريخ التسليم',t:'date',req:1}],
    onSave:o=>{const sp={};Object.keys(o).filter(k=>k.startsWith('p_')).forEach(k=>{const v=Number(o[k])||0;if(o.m==='split'&&v>0)sp[k.slice(2)]=v;delete o[k]});
      if(o.m==='split'){const ks=Object.keys(sp);if(ks.length<=1){o.m=ks[0]||'cash';o.a=sp[ks[0]]||0}else o.a=Math.round(Object.values(sp).reduce((a,b)=>a+b,0)*100)/100}
      if((Number(o.a)||0)>rem+0.009)return toast('المبلغ أكثر من المتبقي');
      x.done={a:Number(o.a)||0,m:o.m||'cash',split:o.m==='split'?sp:null,date:o.date,n:o.n||null,by:ME.username,at:new Date().toISOString()};
      audit('تسليم','المناسبات','حجز #'+(x.no||'')+' · '+(x.nm||'')+' · المستلم '+fm(o.a)+' · الباقي '+fm(Math.max(0,rem-(Number(o.a)||0))));commit('تم التسليم ✓','deps')}});dpWidget('m','a','طريقة الاستلام')}
/* exports: one booking, or all of them — one tidy two-column table per booking */
function bkPdfOne(x,noKp){const tot=Number(x.tot)||0,dep=Number(x.a)||0,got=x.done?Number(x.done.a)||0:0,T=x.tray,B=x.trayBack,st=cdRow(x).st,rem=Math.max(0,tot-dep-got);
  const clean=t=>String(t||'').replace(/[💵🏦✂️]\uFE0F?\s?/g,'');const sec=t=>`<tr class="sc"><td colspan="2" style="text-align:right">${esc(t)}</td></tr>`;const r=(a,b)=>`<tr><td style="text-align:right;color:#6c6a85">${esc(a)}</td><td style="text-align:right;font-weight:600">${esc(b)}</td></tr>`;
  const rows=[sec('معلومات الحجز'),r('رقم الحجز','#'+(x.no||'')),r('العميل',x.nm||'—'),r('رقم العميل',x.ph||'—'),r('مبلغ المناسبة كامل',fm(tot)+' ر.س'),r('تاريخ المناسبة',bkWd(x.ed)+' ('+x.ed+')'),r('مكان المناسبة',x.pl||'—'),r('وقت استلام الحجز',x.tm?bkTm(x.tm):'—'),r('الفرع',x.branch||''),r('الحالة',st==='done'?'تم التسليم':st==='ref'?'ملغي':'مفتوح'),
    sec('العربون'),r('مبلغ العربون',fm(dep)+' ر.س'),r('تاريخ استلام العربون',x.date||'—'),r('المبلغ المتبقي',fm(Math.max(0,tot-dep))+' ر.س'),r('وصل',clean(viaTxt(x))),...(x.rf?[r('المسترجع',fm(x.rf.a)+' ر.س — '+x.rf.date)]:[]),
    sec('التأمين'),...(T?[r('مبلغ التأمين',fm(T.a)+' ر.س'),r('عدد الصواني',fm(T.n)),r('وصل',clean(trayViaT(T))),r('الحالة',B?'رجعت '+fm(B.n)+' صينية · رجّعنا '+fm(B.a)+' ر.س':'عند العميل')]:[r('التأمين','ما فيه')]),
    sec('التسليم'),...(x.done?[r('المبلغ المستلم',fm(got)+' ر.س'),r('الباقي على العميل',fm(rem)+' ر.س'),r('تاريخ التسليم',x.done.date),...(got?[r('وصل',clean(viaTxt({via:x.done.m,split:x.done.split,a:x.done.a})))]:[])]:[r('التسليم','ما تسلّم بعد')])];
  const L=bkLines(x);
  return (noKp?'':pk([['مبلغ المناسبة',tot],['العربون',dep],['المستلم',got],['الباقي على العميل',rem]]))+
   `<table class="pl bkpt" data-b><colgroup><col style="width:36%"><col></colgroup><tbody>${rows.join('')}</tbody></table>`+
   (L.length?'<h3 data-b>العهدة</h3>'+ptable([{h:'البند',v:l=>l.kind},{h:'وصل',v:l=>bkWay(l.k)},{h:'عند',v:l=>bkHolderName(l.h)},{h:'الحالة',v:l=>l.ok?'استُلمت':'عهدة'},{h:'المبلغ',v:l=>l.a,n:1}],L):'')}
{const _dep=V.deposits,_pe=PDF.event,_pd=PDF.deposits;
  V.deposits=function(){return bkOn()?bkPage():_dep.apply(this,arguments)};
  PDF.event=()=>{if(!bkOn())return _pe();const x=(A.deps||[]).find(d=>d.id===tabState.evId);if(!x)return {name:'حجز',html:''};
    return {name:'حجز-'+(x.no||'')+'-'+x.ed,html:pdfHead('حجز مناسبة #'+(x.no||''),null,['مبلغ المناسبة',fm(x.tot||0)+' ر.س'])+bkPdfOne(x)+pfoot()}};
  PDF.deposits=()=>{if(!bkOn())return _pd();const td=todayIso(),bs=myBranches();const all=(A.deps||[]).filter(x=>bs.includes(x.branch)&&x.via).sort((a,b)=>String(a.ed).localeCompare(b.ed));const S=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);
    const cols=[{h:'رقم',v:r=>'#'+(r.no||'')},{h:'العميل',v:r=>r.nm||''},{h:'تاريخ المناسبة',v:r=>r.ed},{h:'المكان',v:r=>r.pl||''},{h:'وقت الاستلام',v:r=>r.tm?bkTm(r.tm):''},{h:'الحالة',v:r=>{const s=cdRow(r).st;return s==='done'?'تم التسليم':s==='ref'?'ملغي':'مفتوح'}},{h:'مبلغ المناسبة',v:r=>Number(r.tot)||0,n:1},{h:'العربون',v:r=>Number(r.a)||0,n:1},{h:'المستلم عند التسليم',v:r=>r.done?Number(r.done.a)||0:0,n:1},{h:'الباقي',v:r=>Math.max(0,(Number(r.tot)||0)-(Number(r.a)||0)-(r.done?Number(r.done.a)||0:0)),n:1},{h:'التأمين',v:r=>r.tray?Number(r.tray.a)||0:0,n:1},{h:'الصواني',v:r=>r.tray?Number(r.tray.n)||0:0,n:1}];
    const foot=['الإجمالي','','','','','',S(all,x=>x.tot),S(all,x=>x.a),S(all,x=>x.done&&x.done.a),S(all,x=>Math.max(0,(Number(x.tot)||0)-(Number(x.a)||0)-(x.done?Number(x.done.a)||0:0))),S(all,x=>x.tray&&x.tray.a),S(all,x=>x.tray&&x.tray.n)];
    const G=bkCustody(bs);
    return {name:'المناسبات-'+td,html:pdfHead('المناسبات',null,['حجوزات',String(all.length)])+'<h2 data-b>كل الحجوزات</h2>'+ptable(cols,all,foot)+
      '<h2 data-b>محفظة المناسبات (العهدة)</h2>'+ptable([{h:'عند',v:g=>bkHolderName(g.h)},{h:'عدد الحركات',v:g=>g.n,n:1},{h:'المبلغ',v:g=>g.a,n:1}],G,['الإجمالي',G.reduce((s,g)=>s+g.n,0),G.reduce((s,g)=>s+g.a,0)])+
      all.map(x=>'<h2 data-b>حجز #'+esc(x.no||'')+' — '+esc(x.nm||'')+'</h2>'+bkPdfOne(x,1)).join('')+pfoot()}};
  document.addEventListener('click',e=>{if(!bkOn())return;const t=e.target.closest&&e.target.closest('[data-depcash],[data-depdone],[data-bkrc]');if(!t)return;
    if(t.hasAttribute('data-bkrc')){e.preventDefault();e.stopImmediatePropagation();return bkReceive(t.dataset.bkrc)}
    if(t.hasAttribute('data-depcash')){e.preventDefault();e.stopImmediatePropagation();return bkForm(t.dataset.depcash||null)}
    if(t.hasAttribute('data-depdone')){const f=depFind(t.dataset.depdone);if(f&&f.cash){e.preventDefault();e.stopImmediatePropagation();return bkDoneForm(t.dataset.depdone)}}},true);
}
