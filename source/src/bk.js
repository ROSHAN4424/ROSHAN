/* ---- المناسبات، بطاقة توضيحية (demo first: window.ROSHAN_BK) ----
   Each booking shows: the booking itself, the deposit (and where it came in), the tray insurance, and the handover.
   It never enters the dailies, the finance wallets, the profit or the closings — it is for follow-up only.
   Money taken for a booking is held as custody: cash by the cashier who took it, transfers (Rajhi / Ahli) by the
   partner responsible for that month. The owner presses «استلمت» to clear a holder's custody.
   Stored on the same records as before (A.deps): nm, tm added; custody receipts in x.rc[lineKey]={at,by}. */
const bkOn=()=>!!window.ROSHAN_BK;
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
/* one booking card */
function bkCard(x,td){const r=cdRow(x);const st=r.st,days=Math.round((new Date(x.ed+'T00:00')-new Date(td+'T00:00'))/864e5);
  const tag=st==='done'?'✓ تم التسليم':st==='ref'?'↩ ملغي':days===0?'اليوم':days===1?'بكرة':days>1?'بعد '+days+' يوم':'فات موعدها';
  const cls=st!=='open'?'done '+st:days===0?'today':days===1?'soon':days<0?'late':'';
  const tot=Number(x.tot)||0,dep=Number(x.a)||0,got=x.done?Number(x.done.a)||0:0,rem1=Math.max(0,tot-dep),rem2=Math.max(0,tot-dep-got);
  const ph=String(x.ph||'').replace(/\D/g,''),wa=ph?'966'+ph.replace(/^0/,''):'';const T=x.tray,B=x.trayBack;
  const row=(l,v,c)=>`<div class="bkr${c?' '+c:''}"><span>${l}</span><b>${v}</b></div>`;
  const held=bkLines(x).filter(l=>!l.ok&&l.a>0).map(l=>bkWay(l.k)+' '+fm(l.a)+' عند '+bkHolderName(l.h).replace('مستلم الشهر: ','')).join(' · ');
  return `<div class="bkc depc ${cls}">
   <div class="bkh"><span><b>${x.no?'#'+esc(x.no)+' · ':''}${esc(x.nm||'—')}</b><small>فرع ${esc(x.branch||'')}${x.by?' · سجّلها '+esc(nameOf(x.by)):''}</small></span><em>${tag}</em></div>
   <div class="bks"><h4>معلومات الحجز</h4>
    ${row('مبلغ المناسبة كامل',`<span class="n">${fm(tot)}</span> ر.س`)}
    ${row('تاريخ المناسبة',esc(bkWd(x.ed)))}
    ${row('مكان المناسبة',esc(x.pl||'—'))}
    ${row('وقت استلام الحجز',esc(x.tm?bkTm(x.tm):'—'))}
    ${row('رقم العميل',ph?`<a href="tel:${esc(x.ph)}" dir="ltr">${esc(x.ph)}</a>${wa?` · <a href="https://wa.me/${wa}" target="_blank" rel="noopener">واتساب</a>`:''}`:'—')}</div>
   <div class="bks"><h4>العربون</h4>
    <div class="bk3"><span>مبلغ العربون<b class="n">${fm(dep)}</b></span><span>تاريخ الاستلام<b>${esc(dl2(x.date))}</b></span><span>المتبقي<b class="n">${fm(rem1)}</b></span></div>
    <small class="bkvia">استلم: ${esc(viaTxt(x))}</small>${x.rf?`<small class="bkvia rf">↩ استرجعنا ${fm(x.rf.a)} ر.س بتاريخ ${esc(dl2(x.rf.date))}${x.rf.n?' · '+esc(x.rf.n):''}</small>`:''}</div>
   <div class="bks"><h4>التأمين</h4>${T?`<div class="bk3"><span>مبلغ التأمين<b class="n">${fm(T.a)}</b></span><span>عدد الصواني<b class="n">${fm(T.n)}</b></span><span>الحالة<b>${B?(B.ok?'✓ رجعت':'رجعت '+fm(B.n)):'عند الزبون'}</b></span></div><small class="bkvia">${esc(trayViaT(T))}${B?` · رجّعنا للزبون ${fm(B.a)} ر.س${(Number(T.a)||0)-(Number(B.a)||0)>0.009?' · محتفظين بـ '+fm((Number(T.a)||0)-(Number(B.a)||0)):''}`:''}</small>`:'<small class="bkvia">ما فيه تأمين صواني</small>'}${typeof trayHtml==='function'?trayHtml(x).replace(/^<div class="trayc[^"]*"><div>[\s\S]*?<\/div><small>[\s\S]*?<\/small>/,'<div class="trayc bkt">'):''}</div>
   <div class="bks"><h4>التسليم</h4>${x.done?`<div class="bk3"><span>المستلم<b class="n">${fm(got)}</b></span><span>الباقي<b class="n ${rem2>0.009?'bkdue':''}">${fm(rem2)}</b></span><span>تاريخ التسليم<b>${esc(dl2(x.done.date))}</b></span></div>${got?`<small class="bkvia">${esc(viaTxt({via:x.done.m,split:x.done.split,a:x.done.a}))}${x.done.by?' · '+esc(nameOf(x.done.by)):''}</small>`:''}`:`<small class="bkvia">${st==='ref'?'ملغي':'ما تسلّم بعد — الباقي على العميل '+fm(rem1)+' ر.س'}</small>`}</div>
   ${held?`<div class="bkheld">العهدة: ${esc(held)}</div>`:''}
   <div class="depa">${st==='open'?`<button type="button" class="btn sm pri" data-depdone="${esc(r.key)}">✓ التسليم</button><button type="button" class="btn sm" data-depcash="${esc(x.id)}">✏️ تعديل</button>${isAdmin()?`<button type="button" class="btn sm" data-depref="${esc(r.key)}">↩ إلغاء واسترجاع</button>`:''}`:(isAdmin()?`<button type="button" class="btn sm" data-depundo="${esc(r.key)}">تراجع</button>`:'')}<button type="button" class="btn sm" data-evxp="${esc(x.id)}">📄 تصدير</button></div></div>`}
function bkPage(){const td=todayIso(),bs=myBranches();const all=(A.deps||[]).filter(x=>bs.includes(x.branch)&&x.via);
  const st=x=>cdRow(x).st;const open=all.filter(x=>st(x)==='open').sort((a,b)=>String(a.ed).localeCompare(b.ed)),closed=all.filter(x=>st(x)!=='open').sort((a,b)=>String(b.ed).localeCompare(a.ed));
  const S=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);
  return `<div class="ph"><div><h2>المناسبات</h2><p>للتوضيح والمتابعة بس — ما تدخل اليوميات ولا المالية.</p></div><div><button class="btn pri" data-depcash="">＋ حجز جديد</button><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير الكل</button></div></div>
   <div class="kpis">${kpi('حجوزات مفتوحة',open.length,'مبالغها '+fm(S(open,x=>x.tot))+' ر.س')}${kpi('العرابين المستلمة',S(open,x=>x.a),'المتبقي على العملاء '+fm(S(open,x=>Math.max(0,(Number(x.tot)||0)-(Number(x.a)||0)))))}</div>
   ${bkCustodyCard(bs)}
   <div class="card"><header><h3>بانتظار التسليم</h3><small>${open.length}</small></header><div class="deps bkl">${open.map(x=>bkCard(x,td)).join('')||'<div class="empty">ما فيه حجوزات مفتوحة</div>'}</div></div>
   ${closed.length?`<div class="card"><header><h3>المسلّمة والملغية</h3><small>${closed.length}</small></header><div class="deps bkl">${closed.slice(0,60).map(x=>bkCard(x,td)).join('')}</div></div>`:''}`}
/* booking form: the three parts in order, with small headings */
function bkSecs(){const f=document.getElementById('mf');if(!f)return;const sec=(k,t)=>{const el=f.querySelector(`[data-f="${k}"]`);if(el&&!el.previousElementSibling?.classList?.contains('bksec'))el.insertAdjacentHTML('beforebegin',`<h4 class="bksec">${t}</h4>`)};
  sec(f.querySelector('[data-f="branch"]')?'branch':'nm','معلومات الحجز');sec('via','العربون');sec('tr_a','التأمين');
  const tm=f.querySelector('[data-k="tm"]');if(tm){tm.type='time';tm.dir='ltr'}}
function bkForm(id){const x=id?(A.deps||[]).find(d=>d.id===id):null;const bs=myBranches().filter(b=>salesBranches(S).includes(b));
  openForm({title:x?'تعديل الحجز'+(x.no?' #'+x.no:''):'🎉 حجز مناسبة جديد',hint:'للتوضيح والمتابعة بس — <b>ما يدخل اليومية ولا المالية</b>. النقد يصير عهدة عندك، والتحويل عهدة عند مستلم الشهر.',
    row:x?{...x,...(typeof trayRow==='function'?trayRow(x):{}),via:x.via||'cash',...Object.fromEntries(Object.entries(x.split||{}).map(([k,v])=>['p_'+k,v]))}:{date:todayIso(),via:'cash',tr_via:'cash',branch:bs.length===1?bs[0]:(tabState.dBr&&bs.includes(tabState.dBr)?tabState.dBr:'')},
    fields:[...(bs.length>1?[{k:'branch',l:'الفرع',t:'seg',w:1,req:1,o:()=>bs.map(b=>[b,b])}]:[]),
      {k:'nm',l:'العميل',t:'text',req:1},{k:'ph',l:'رقم العميل',t:'text'},
      {k:'tot',l:'مبلغ المناسبة كامل',t:'num',req:1,valid:(v,o)=>v>0?(SPL(o)>v?'العربون أكبر من مبلغ المناسبة':''):'اكتب مبلغ المناسبة'},
      {k:'ed',l:'تاريخ المناسبة',t:'date',req:1},{k:'pl',l:'مكان المناسبة',t:'text'},{k:'tm',l:'وقت استلام الحجز',t:'text'},
      {k:'via',l:'وين وصل العربون',t:'seg',w:1,req:1,o:()=>[...DEP_VIA(),['split','✂️ أكثر من مصدر']]},
      {k:'a',l:'مبلغ العربون',t:'num',req:1,show:o=>o.via!=='split',valid:v=>v>0?'':'اكتب مبلغ العربون'},
      ...DEP_VIA().map(([k,l],i)=>({k:'p_'+k,l:'العربون — '+l.replace(/^\S+ /,''),t:'num',blank:1,show:o=>o.via==='split',valid:i?null:(v,o)=>SPL(o)>0?'':'اكتب مبلغ العربون لكل مصدر'})),
      {k:'date',l:'تاريخ استلام العربون',t:'date',req:1},
      ...(typeof trayFields==='function'?trayFields(x):[]),{k:'n',l:'ملاحظة',t:'text',w:1}],
    onSave:o=>{if(typeof trayTakeDep==='function')trayTakeDep(o,x);if(!o.branch)o.branch=bs[0];o.tot=Number(o.tot)>0?Number(o.tot):null;o.via=o.via||'cash';
      const sp={};Object.keys(o).filter(k=>k.startsWith('p_')).forEach(k=>{const v=Number(o[k])||0;if(o.via==='split'&&v>0)sp[k.slice(2)]=v;delete o[k]});
      if(o.via==='split'){const ks=Object.keys(sp);if(ks.length===1){o.via=ks[0];o.a=sp[ks[0]];o.split=null}else{o.split=sp;o.a=Math.round(Object.values(sp).reduce((a,b)=>a+b,0)*100)/100}}else o.split=null;
      if(x){Object.assign(x,o,{edited:ME.username});audit('تعديل','المناسبات','حجز #'+(x.no||'')+' · '+(o.nm||'')+' · عربون '+fm(o.a))}
      else{A.deps=A.deps||[];const no=1+Math.max(0,...A.deps.map(d=>Number(d.no)||0));A.deps.push({...o,no,id:uid('dc'),by:ME.username,at:new Date().toISOString()});audit('إضافة','المناسبات','حجز #'+no+' · '+(o.nm||'')+' · عربون '+fm(o.a)+' · '+viaTxt(o))}
      commit('تم حفظ الحجز','deps')},
    onDel:x&&!x.done&&!x.rf&&(isAdmin()||x.by===ME.username)?()=>{A.deps=A.deps.filter(d=>d!==x);audit('حذف','المناسبات','حجز #'+(x.no||'')+' · '+(x.nm||''));commit('تم الحذف','deps')}:null});
  dpWidget('via','a','وين وصل العربون');if(typeof trayWidget==='function')trayWidget();bkSecs()}
function bkDoneForm(key){const f=depFind(key);if(!f)return toast('ما لقيت الحجز');const {x}=f;const paid=Number(x.a)||0,tot=Number(x.tot)||0,rem=Math.max(0,tot-paid);
  openForm({title:'تسليم الحجز'+(x.no?' #'+x.no:''),hint:`مبلغ المناسبة <b class="n">${fm(tot)}</b> · العربون <b class="n">${fm(paid)}</b> · المتبقي <b class="n">${fm(rem)}</b> ر.س<br>اكتب المبلغ اللي استلمته الحين. النقد يصير عهدة عندك، والتحويل عهدة عند مستلم الشهر — <b>ما يدخل اليومية</b>.`,
    row:{a:rem,m:'cash',date:todayIso()},fields:[{k:'a',l:'المبلغ المستلم',t:'num',show:o=>o.m!=='split',valid:v=>v>=0&&v<=rem+0.009?'':`المبلغ لازم يكون بين 0 و ${fm(rem)}`},
      {k:'m',l:'طريقة الاستلام',t:'seg',w:1,o:()=>[...DEP_M(),['split','✂️ أكثر من مصدر']]},
      ...DEP_VIA().map(([k,l])=>({k:'p_'+k,l:'المستلم — '+l.replace(/^\S+ /,''),t:'num',blank:1,show:o=>o.m==='split'})),{k:'date',l:'تاريخ التسليم',t:'date',req:1},{k:'n',l:'ملاحظة',t:'text',w:1}],
    onSave:o=>{const sp={};Object.keys(o).filter(k=>k.startsWith('p_')).forEach(k=>{const v=Number(o[k])||0;if(o.m==='split'&&v>0)sp[k.slice(2)]=v;delete o[k]});
      if(o.m==='split'){const ks=Object.keys(sp);if(ks.length<=1){o.m=ks[0]||'cash';o.a=sp[ks[0]]||0}else o.a=Math.round(Object.values(sp).reduce((a,b)=>a+b,0)*100)/100}
      if((Number(o.a)||0)>rem+0.009)return toast('المبلغ أكثر من المتبقي');
      x.done={a:Number(o.a)||0,m:o.m||'cash',split:o.m==='split'?sp:null,date:o.date,n:o.n||null,by:ME.username,at:new Date().toISOString()};
      audit('تسليم','المناسبات','حجز #'+(x.no||'')+' · '+(x.nm||'')+' · المستلم '+fm(o.a)+' · الباقي '+fm(Math.max(0,rem-(Number(o.a)||0))));commit('تم التسليم ✓','deps')}});dpWidget('m','a','طريقة الاستلام')}
/* exports: one booking, or all of them */
function bkPdfOne(x){const tot=Number(x.tot)||0,dep=Number(x.a)||0,got=x.done?Number(x.done.a)||0:0,T=x.tray,B=x.trayBack,st=cdRow(x).st;
  const kv=R=>ptable([{h:'البند',v:r=>r[0]},{h:'التفاصيل',v:r=>r[1]}],R);
  return '<h2 data-b>معلومات الحجز</h2>'+kv([['رقم الحجز','#'+(x.no||'')],['العميل',x.nm||'—'],['رقم العميل',x.ph||'—'],['مبلغ المناسبة كامل',fm(tot)+' ر.س'],['تاريخ المناسبة',bkWd(x.ed)+' — '+x.ed],['مكان المناسبة',x.pl||'—'],['وقت استلام الحجز',x.tm?bkTm(x.tm):'—'],['الفرع',x.branch||''],['الحالة',st==='done'?'تم التسليم':st==='ref'?'ملغي':'مفتوح']])+
   '<h2 data-b>العربون</h2>'+kv([['مبلغ العربون',fm(dep)+' ر.س'],['تاريخ استلام العربون',x.date],['المبلغ المتبقي',fm(Math.max(0,tot-dep))+' ر.س'],['المصدر',viaTxt(x).replace(/[💵🏦✂️]\s?/g,'')],...(x.rf?[['المسترجع',fm(x.rf.a)+' ر.س — '+x.rf.date]]:[])])+
   '<h2 data-b>التأمين</h2>'+(T?kv([['مبلغ التأمين',fm(T.a)+' ر.س'],['عدد الصواني',fm(T.n)],['الطريقة',trayViaT(T).replace(/[💵🏦✂️]\s?/g,'')],['الحالة',B?('رجعت '+fm(B.n)+' · رجّعنا '+fm(B.a)+' ر.س'):'عند العميل']]):'<p>ما فيه تأمين صواني</p>')+
   '<h2 data-b>التسليم</h2>'+(x.done?kv([['المبلغ المستلم',fm(got)+' ر.س'],['الباقي',fm(Math.max(0,tot-dep-got))+' ر.س'],['تاريخ التسليم',x.done.date],...(got?[['الطريقة',viaTxt({via:x.done.m,split:x.done.split,a:x.done.a}).replace(/[💵🏦✂️]\s?/g,'')]]:[])]):'<p>ما تسلّم بعد</p>')+
   '<h2 data-b>العهدة</h2>'+ptable([{h:'البند',v:l=>l.kind},{h:'الطريقة',v:l=>bkWay(l.k)},{h:'عند',v:l=>bkHolderName(l.h)},{h:'الحالة',v:l=>l.ok?'استُلمت':'عهدة'},{h:'المبلغ',v:l=>l.a,n:1}],bkLines(x))}
if(bkOn()){
  V.deposits=bkPage;
  PDF.event=()=>{const x=(A.deps||[]).find(d=>d.id===tabState.evId);if(!x)return {name:'حجز',html:''};
    return {name:'حجز-'+(x.no||'')+'-'+x.ed,html:pdfHead('حجز مناسبة #'+(x.no||''),null,['مبلغ المناسبة',fm(x.tot||0)+' ر.س'])+bkPdfOne(x)+pfoot()}};
  PDF.deposits=()=>{const td=todayIso(),bs=myBranches();const all=(A.deps||[]).filter(x=>bs.includes(x.branch)&&x.via).sort((a,b)=>String(a.ed).localeCompare(b.ed));const S=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);
    const cols=[{h:'رقم',v:r=>'#'+(r.no||'')},{h:'العميل',v:r=>r.nm||''},{h:'تاريخ المناسبة',v:r=>r.ed},{h:'المكان',v:r=>r.pl||''},{h:'وقت الاستلام',v:r=>r.tm?bkTm(r.tm):''},{h:'الحالة',v:r=>{const s=cdRow(r).st;return s==='done'?'تم التسليم':s==='ref'?'ملغي':'مفتوح'}},{h:'مبلغ المناسبة',v:r=>Number(r.tot)||0,n:1},{h:'العربون',v:r=>Number(r.a)||0,n:1},{h:'المستلم عند التسليم',v:r=>r.done?Number(r.done.a)||0:0,n:1},{h:'الباقي',v:r=>Math.max(0,(Number(r.tot)||0)-(Number(r.a)||0)-(r.done?Number(r.done.a)||0:0)),n:1},{h:'التأمين',v:r=>r.tray?Number(r.tray.a)||0:0,n:1},{h:'الصواني',v:r=>r.tray?Number(r.tray.n)||0:0,n:1}];
    const foot=['الإجمالي','','','','','',S(all,x=>x.tot),S(all,x=>x.a),S(all,x=>x.done&&x.done.a),S(all,x=>Math.max(0,(Number(x.tot)||0)-(Number(x.a)||0)-(x.done?Number(x.done.a)||0:0))),S(all,x=>x.tray&&x.tray.a),S(all,x=>x.tray&&x.tray.n)];
    const G=bkCustody(bs);
    return {name:'المناسبات-'+td,html:pdfHead('المناسبات',null,['حجوزات',String(all.length)])+'<h2 data-b>كل الحجوزات</h2>'+ptable(cols,all,foot)+
      '<h2 data-b>محفظة المناسبات (العهدة)</h2>'+ptable([{h:'عند',v:g=>bkHolderName(g.h)},{h:'عدد الحركات',v:g=>g.n,n:1},{h:'المبلغ',v:g=>g.a,n:1}],G,['الإجمالي',G.reduce((s,g)=>s+g.n,0),G.reduce((s,g)=>s+g.a,0)])+
      all.map(x=>'<div class="pbrk" data-b></div><h2 data-b>حجز #'+esc(x.no||'')+' — '+esc(x.nm||'')+'</h2>'+bkPdfOne(x)).join('')+pfoot()}};
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-depcash],[data-depdone],[data-bkrc]');if(!t)return;
    if(t.hasAttribute('data-bkrc')){e.preventDefault();e.stopImmediatePropagation();return bkReceive(t.dataset.bkrc)}
    if(t.hasAttribute('data-depcash')){e.preventDefault();e.stopImmediatePropagation();return bkForm(t.dataset.depcash||null)}
    if(t.hasAttribute('data-depdone')){const f=depFind(t.dataset.depdone);if(f&&f.cash){e.preventDefault();e.stopImmediatePropagation();return bkDoneForm(t.dataset.depdone)}}},true);
}
