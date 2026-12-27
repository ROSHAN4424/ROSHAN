/* ================= التقرير المالي الشامل + التقرير الشامل للمستودع =================
   One data builder each; the screen and the PDF render the same numbers. */
const FN=x=>Number(x)||0,F2=x=>Math.round((Number(x)||0)*100)/100;
const inRng=(d,R)=>String(d)>=R.from&&String(d)<=R.to;
function frData(){const R=RG(),o=pnl(R),brs=[...new Set([...(salesBranches(S)||[]),...(A.days||[]).filter(d=>inRng(d.date,R)).map(d=>d.branch)])].filter(b=>!GF().b.length||gfB(gfAllB()).includes(b));
  const SP=(A.spend||[]).filter(x=>inRng(x.dir==='out'&&x.paidOn?x.paidOn:x.date,R));const SPd=(A.spend||[]).filter(x=>inRng(x.date,R));
  /* branches */
  const br=brs.map(b=>{const w=walletData(b,1);const bank=Object.keys(w.tot).filter(k=>k.startsWith('bank:')).reduce((a,k)=>a+w.tot[k],0);return {b,all:w.all,cash:w.tot.cash||0,bank,mada:(w.tot.mada||0)+(w.tot.madaDriver||0)}}).filter(x=>x.all);
  /* expenses & commitments */
  const wh=spPot('wh');const pend=(pot,f)=>SPd.filter(x=>x.pot===pot&&x.dir==='out'&&x.pend&&(!f||f(x))).reduce((a,x)=>a+FN(x.amt),0);
  const outs=(pot,f)=>SPd.filter(x=>x.pot===pot&&x.dir==='out'&&(!f||f(x))).reduce((a,x)=>a+FN(x.amt),0);
  const staff=(A.staff||[]).filter(s=>typeof isWorking!=='function'||isWorking(s));const sal=staff.map(s=>salOf(s));
  const salDue=sal.reduce((a,x)=>a+x.due,0),salPaid=sal.reduce((a,x)=>a+x.paid,0);
  const FX=(A.fixedExp||[]),fxP=f=>outs('fixed',x=>x.fxId===f.id);
  const fixC=FX.filter(f=>!f.fund).reduce((a,f)=>a+Math.max(FN(f.amount),fxP(f)),0),fixPd=outs('fixed',x=>!x.fund),fixPe=pend('fixed',x=>!x.fund);
  const boxC=FX.filter(f=>f.fund).reduce((a,f)=>a+Math.max(FN(f.amount),fxP(f)),0),boxPd=outs('fixed',x=>!!x.fund),boxPe=pend('fixed',x=>!!x.fund);
  const cos=(A.companies||[]).map(c=>({c,L:coLedger(c.id)})).filter(x=>x.L.total||x.L.paid);const coDue=cos.reduce((a,x)=>a+x.L.due,0),coPd=outs('co'),coPe=pend('co');
  const pdD=typeof pdData==='function'?pdData(brs):{tot:0,paid:0,rem:0};const pdb=typeof pdBal==='function'?pdBal(null,R.to):{};
  const exp=[
    {l:'🏪 مصروفات الفروع (غاز، بنزين، أخرى)',c:o.brExpT,p:o.brExpT,pe:0,r:0},
    {l:'📦 المستودع (المعطى للمستودع / المصروف منه)',c:wh.inn,p:wh.out,pe:0,r:F2(wh.inn-wh.out)},
    {l:'🧾 المصروفات اليومية',c:outs('dly'),p:outs('dly'),pe:pend('dly'),r:0},
    {l:'👥 الرواتب',c:salDue,p:salPaid,pe:pend('pay'),r:F2(Math.max(0,salDue-salPaid))},
    {l:'⚙️ المصروفات الثابتة',c:fixC,p:fixPd,pe:fixPe,r:F2(Math.max(0,fixC-fixPd))},
    {l:'🛡️ الصناديق',c:boxC,p:boxPd,pe:boxPe,r:F2(Math.max(0,boxC-boxPd))},
    {l:'📌 الشركات والموردين',c:F2(coPd+coDue),p:coPd,pe:coPe,r:coDue},
    {l:'🤝 ديون الشركاء',c:pdD.tot,p:pdD.paid,pe:0,r:pdD.rem}];
  exp.forEach(x=>x.act=F2(x.p-x.pe));
  /* liquidity per source */
  const ad=allData(brs.filter(b=>(A.days||[]).some(d=>d.branch===b)));const av=srcAvail();
  const revOf=k=>k==='mada'?ad.M.filter(m=>m.k==='mada'||m.k==='madaDriver').reduce((a,m)=>a+m.t,0):((ad.M.find(m=>m.k===k)||{}).t||0);
  const liq=spSplitSrcs().map(([k,l])=>{const fund=SP.filter(x=>x.dir==='in'&&wSrc(x)===k&&!String(x.pot).startsWith('box:')).reduce((a,x)=>a+FN(x.amt),0);
    const back=SP.filter(x=>x.pot==='pdpay'&&x.src===k).reduce((a,x)=>a+FN(x.amt),0);
    const brUse=k==='cash'?ad.M.filter(m=>m.k==='cash').reduce((a,m)=>a+m.used-(m.uses.filter(u=>u.t==='s').reduce((s,u)=>s+u.v,0)),0):k==='mada'?ad.M.filter(m=>m.k==='mada'||m.k==='madaDriver').reduce((a,m)=>a+m.uses.filter(u=>u.t==='f').reduce((s,u)=>s+u.v,0),0):0;
    return {k,l:l.replace('تحويل ',''),rev:revOf(k),back,brUse,fund,av:av[k]||0}}).filter(x=>x.rev||x.fund||x.av);
  /* boxes, pending, permits */
  const boxes=(typeof BOXES!=='undefined'?BOXES:[]).map(b=>({b,d:bxData(b[0])})).filter(x=>x.d.open||x.d.inn||x.d.out||x.d.rem);
  const pendL=(A.spend||[]).filter(x=>x.dir==='out'&&x.pend).sort((a,b)=>String(a.date).localeCompare(b.date));
  const td=todayIso(),dd=e=>Math.round((new Date(e+'T00:00')-new Date(td+'T00:00'))/864e5);
  const perms=(A.permits||[]).filter(p=>p.end).map(p=>({...p,left:dd(p.end)}));
  const fixUnpaid=FX.reduce((a,f)=>a+Math.max(0,FN(f.amount)-fxP(f)),0);
  const due={co:coDue,sal:F2(Math.max(0,salDue-salPaid)),fix:F2(fixUnpaid),pend:pendL.reduce((a,x)=>a+FN(x.amt),0)};
  return {R,o,br,exp,liq,pdb,boxes,cos,coDue,pendL,perms,due,wh}}
const FR_SRC=k=>k?spSrcL(k).replace('تحويل ',''):'';
function finSections(D){const o=D.o,T=(rows,k)=>rows.reduce((a,x)=>a+FN(x[k]),0);
  const S=[];
  S.push({t:'🏪 أداء الفروع',cols:[{h:'الفرع',v:x=>x.b},{h:'النقد',v:x=>x.cash,n:1},{h:'الحسابات البنكية',v:x=>x.bank,n:1},{h:'مدى',v:x=>x.mada,n:1},{h:'الإجمالي',v:x=>x.all,n:1},{h:'الحصة',v:x=>o.sales?fm(x.all/o.sales*100,1)+'%':'-'}],
    rows:D.br,foot:['الإجمالي',T(D.br,'cash'),T(D.br,'bank'),T(D.br,'mada'),T(D.br,'all'),'100%']});
  S.push({t:'🧾 المصروفات والالتزامات',cols:[{h:'البند',v:x=>x.l},{h:'الالتزام',v:x=>x.c,n:1},{h:'المسدد',v:x=>x.p,n:1},{h:'منها بانتظار التحويل',v:x=>x.pe,n:1},{h:'المسدد فعلياً',v:x=>x.act,n:1},{h:'المتبقي',v:x=>x.r,n:1}],
    rows:D.exp,foot:['الإجمالي',T(D.exp,'c'),T(D.exp,'p'),T(D.exp,'pe'),T(D.exp,'act'),T(D.exp,'r')]});
  S.push({t:'💧 السيولة حسب المصدر',note:'الإيراد في الفترة، اللي انصرف منه على الفروع، اللي انحوّل للبطاقات (مصروفات/رواتب/شركات…)، والمتاح الحين شامل المرحّل.',cols:[{h:'المصدر',v:x=>x.l},{h:'الإيرادات',v:x=>x.rev,n:1},{h:'مصروفات الفروع/الرسوم',v:x=>x.brUse,n:1},{h:'المحوّل للبطاقات',v:x=>x.fund,n:1},{h:'سداد ديون شركاء',v:x=>x.back,n:1},{h:'المتاح',v:x=>x.av,n:1}],
    rows:D.liq,foot:['الإجمالي',T(D.liq,'rev'),T(D.liq,'brUse'),T(D.liq,'fund'),T(D.liq,'back'),T(D.liq,'av')]});
  const pd=Object.entries(D.pdb).filter(([,v])=>v.owed||v.paid);
  if(pd.length)S.push({t:'🤝 مديونية الشركاء',cols:[{h:'الشريك',v:x=>x[0]},{h:'الدين',v:x=>x[1].owed,n:1},{h:'المسدد',v:x=>x[1].paid,n:1},{h:'المتبقي',v:x=>x[1].rem<-0.009?'زيادة '+fm(-x[1].rem):fm(Math.max(0,x[1].rem))}],rows:pd,foot:['الإجمالي',pd.reduce((a,x)=>a+x[1].owed,0),pd.reduce((a,x)=>a+x[1].paid,0),pd.reduce((a,x)=>a+Math.max(0,x[1].rem),0)]});
  if(D.boxes.length)S.push({t:'🛡️ صناديق خطة الأمان',cols:[{h:'الصندوق',v:x=>x.b[1]},{h:'رصيد سابق',v:x=>x.d.open,n:1},{h:'المحوّل للصندوق',v:x=>x.d.inn,n:1},{h:'المصروف منه',v:x=>x.d.out,n:1},{h:'الرصيد',v:x=>x.d.rem,n:1}],rows:D.boxes,foot:['الإجمالي',T(D.boxes.map(x=>x.d),'open'),T(D.boxes.map(x=>x.d),'inn'),T(D.boxes.map(x=>x.d),'out'),T(D.boxes.map(x=>x.d),'rem')]});
  const ob=[['📌 ديون الشركات القائمة',D.due.co],['👥 رواتب غير مسددة',D.due.sal],['⚙️ مصروفات ثابتة ما انسددت (هالشهر)',D.due.fix],['⏳ مسجّل وبانتظار التحويل',D.due.pend]];
  S.push({t:'📋 الالتزامات والمستحقات',cols:[{h:'النوع',v:x=>x[0]},{h:'المبلغ',v:x=>x[1],n:1},{h:'الحالة',v:x=>x[1]>0.009?'يحتاج متابعة':'✓ مسدد'}],rows:ob,foot:['الإجمالي',D.due.co+D.due.sal+D.due.fix+D.due.pend,'']});
  if(D.cos.length)S.push({t:'📒 ديون الشركات والموردين',cols:[{h:'الشركة',v:x=>x.c.name},{h:'إجمالي الفواتير',v:x=>x.L.total,n:1},{h:'المسدد',v:x=>x.L.paid,n:1},{h:'المتبقي',v:x=>x.L.due,n:1},{h:'نسبة السداد',v:x=>x.L.total?fm(Math.min(100,x.L.paid/x.L.total*100),1)+'%':'-'}],rows:D.cos.slice().sort((a,b)=>b.L.due-a.L.due),foot:['الإجمالي',T(D.cos.map(x=>x.L),'total'),T(D.cos.map(x=>x.L),'paid'),D.coDue,'']});
  if(D.pendL.length)S.push({t:'⏳ مسجّل وبانتظار التحويل',cols:[{h:'التاريخ',v:x=>x.date},{h:'البطاقة',v:x=>(POTS.find(p=>p[0]===x.pot)||[])[1]||x.pot},{h:'البند',v:x=>spWho(x)},{h:'المصدر المتوقع',v:x=>FR_SRC(x.plannedSrc)},{h:'المبلغ',v:x=>FN(x.amt),n:1}],rows:D.pendL,foot:['الإجمالي','','','',D.due.pend]});
  const exp=D.perms.filter(p=>p.left<0),soon=D.perms.filter(p=>p.left>=0&&p.left<=90);
  S.push({t:'🪪 التصاريح والوثائق',cols:[{h:'الحالة',v:x=>x[0]},{h:'العدد',v:x=>x[1],n:1}],rows:[['✅ سارية',D.perms.length-exp.length-soon.length],['⏳ تنتهي خلال 90 يوم',soon.length],['⛔ منتهية',exp.length]]});
  if(exp.length||soon.length)S.push({t:'🚨 تصاريح تحتاج إجراء',cols:[{h:'التصريح',v:x=>x.type},{h:'الجهة',v:x=>x.entity||''},{h:'ينتهي',v:x=>x.end},{h:'الحالة',v:x=>x.left<0?'منتهي منذ '+(-x.left)+' يوم':'باقي '+x.left+' يوم'}],rows:[...exp,...soon].sort((a,b)=>a.left-b.left)});
  return S}
const frKpis=D=>[['💰 إجمالي الإيرادات',D.o.sales],['💸 إجمالي المصروفات',D.o.costs],[D.o.net>=0?'📈 صافي الربح':'📉 صافي الخسارة',D.o.net],['📌 المستحقات القائمة',D.due.co+D.due.sal+D.due.fix],['⏳ بانتظار التحويل',D.due.pend],['📦 المتبقي مع المستودع',D.wh.rem]];
/* on the phone a wide table becomes one small card per row (label on top, the numbers in a grid) */
const frCell=(c,x)=>pcell(c,x);
const frRowCard=(s,vals,foot)=>`<div class="rcd${foot?' rsum':''}"><b class="rcl">${esc(String(vals[0]??''))}</b><div class="rcg">${s.cols.slice(1).map((c,i)=>{const v=vals[i+1];if(foot&&(v===''||v==null))return '';return `<span><small>${esc(c.h)}</small><b class="${c.n?'n':''}">${frCell(c,v)}</b></span>`}).join('')}</div></div>`;
const frTable=s=>`<div class="card rtab"><header><h3>${esc(s.t)}</h3></header>${s.note?`<p class="hint" style="margin:6px 14px 0">${esc(s.note)}</p>`:''}${s.cols.length>4?`<div class="rcds">${s.rows.map(r=>frRowCard(s,s.cols.map(c=>c.v(r)))).join('')}${s.foot?frRowCard(s,s.foot,1):''}</div>`:`<div class="rtw">${ptable(s.cols,s.rows,s.foot)}</div>`}</div>`;
V.finrep=()=>{const D=frData();return `<div class="ph"><div><h2>التقرير المالي الشامل</h2><p>${esc(D.R.label)} — الإيرادات والمصروفات والسيولة والالتزامات في صفحة وحدة.</p></div><div style="display:flex;gap:6px"><button class="btn" data-copyrep="finrep">📋 نسخ</button><button class="btn pri" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button></div></div>${rgChip()}${GF().b.length?`<div class="pfnote">🏪 مصفّى على: ${GF().b.map(esc).join('، ')} — المبيعات ومصروفات الفروع لهالفروع فقط، والمصروفات العامة (الرواتب والثابتة والشركات) محسوبة كاملة.</div>`:''}
  <div class="frk">${frKpis(D).map(([l,v],i)=>`<div class="${i===2?(v>=0?'good':'bad'):''}"><small>${esc(l)}</small><b class="n">${fm(v)}</b></div>`).join('')}</div>
  ${finSections(D).map(frTable).join('')}`};
PDF.finrep=()=>{const D=frData();return {name:'التقرير-المالي-الشامل-'+D.R.from,html:pdfHead('التقرير المالي الشامل — '+D.R.label,null,[D.o.net>=0?'صافي الربح':'صافي الخسارة',fm(D.o.net)+' ر.س'])+pk(frKpis(D))+finSections(D).map(s=>`<h2 data-b>${esc(s.t)}</h2>`+ptable(s.cols,s.rows,s.foot)).join('')+pfoot()}};

/* ---------- warehouse ---------- */
function whData(){const R=RG(),p=spPot('wh');const mv=p.moves;const outs=mv.filter(r=>r.dir==='out'&&!r.pend),ins=mv.filter(r=>r.dir==='in');
  const srcs=[...new Set([...ins.map(r=>r.src),...outs.flatMap(r=>Object.keys(r.paySrc||{}))])];
  const bySrc=srcs.map(k=>({k,l:spSrcL(k).replace('تحويل ',''),inn:ins.filter(r=>r.src===k).reduce((a,r)=>a+FN(r.amt),0),out:outs.reduce((a,r)=>a+FN((r.paySrc||{})[k]),0),n:outs.filter(r=>FN((r.paySrc||{})[k])).length})).map(x=>({...x,rem:F2(x.inn-x.out)}));
  const g={};outs.forEach(r=>{const k=r.coId&&coOf(r.coId)?coOf(r.coId).name:(String(r.desc||'').trim()||'بدون بيان');const x=g[k]=g[k]||{k,a:0,n:0};x.a+=FN(r.amt);x.n++});
  const items=Object.values(g).sort((a,b)=>b.a-a.a);const tot=outs.reduce((a,r)=>a+FN(r.amt),0);
  const days={};mv.forEach(r=>{const d=String(r.date).slice(0,10);const x=days[d]=days[d]||{d,inn:0,out:0,n:0};if(r.dir==='in')x.inn+=FN(r.amt);else if(!r.pend){x.out+=FN(r.amt);x.n++}});
  let bal=p.open;const dayL=Object.values(days).sort((a,b)=>a.d.localeCompare(b.d)).map(x=>{bal+=x.inn-x.out;return {...x,bal:F2(bal)}});
  const sup=(A.companies||[]).map(c=>({c,L:coLedger(c.id)})).filter(x=>x.L.bills.length);
  return {R,p,bySrc,items,tot,dayL,sup,n:outs.length}}
function whSections(D){const T=(rows,k)=>rows.reduce((a,x)=>a+FN(x[k]),0);const S=[];
  S.push({t:'💳 حسب آلية الدفع',cols:[{h:'المصدر',v:x=>x.l},{h:'إيرادات المستودع',v:x=>x.inn,n:1},{h:'المصروفات',v:x=>x.out,n:1},{h:'المتبقي',v:x=>x.rem,n:1},{h:'عدد الحركات',v:x=>x.n,n:1}],rows:D.bySrc,foot:['الإجمالي',T(D.bySrc,'inn'),T(D.bySrc,'out'),T(D.bySrc,'rem'),T(D.bySrc,'n')]});
  S.push({t:'🧺 حسب الصنف / الجهة',cols:[{h:'الصنف / الجهة',v:x=>x.k},{h:'المصروفات',v:x=>x.a,n:1},{h:'عدد الحركات',v:x=>x.n,n:1},{h:'النسبة',v:x=>D.tot?fm(x.a/D.tot*100,1)+'%':'-'}],rows:D.items,foot:['الإجمالي',D.tot,D.n,'100%']});
  if(D.sup.length)S.push({t:'📒 ديون الموردين والشركات',cols:[{h:'الشركة',v:x=>x.c.name},{h:'إجمالي الالتزام',v:x=>x.L.total,n:1},{h:'المسدد',v:x=>x.L.paid,n:1},{h:'المتبقي',v:x=>x.L.due,n:1},{h:'نسبة السداد',v:x=>x.L.total?fm(Math.min(100,x.L.paid/x.L.total*100),1)+'%':'-'}],rows:D.sup,foot:['الإجمالي',T(D.sup.map(x=>x.L),'total'),T(D.sup.map(x=>x.L),'paid'),T(D.sup.map(x=>x.L),'due'),'']});
  S.push({t:'📅 يوم بيوم',cols:[{h:'اليوم',v:x=>x.d},{h:'وارد',v:x=>x.inn,n:1},{h:'مصروف',v:x=>x.out,n:1},{h:'حركات',v:x=>x.n,n:1},{h:'الرصيد',v:x=>x.bal,n:1}],rows:D.dayL,foot:['الإجمالي',T(D.dayL,'inn'),T(D.dayL,'out'),T(D.dayL,'n'),D.p.rem]});
  return S}
const whKpis=D=>{const L=D.sup.map(x=>x.L),t=L.reduce((a,x)=>a+x.total,0),pd=L.reduce((a,x)=>a+x.paid,0);return [['إجمالي الإيرادات',D.p.inn],['إجمالي المصروفات',D.p.out],['صافي المتبقي',D.p.rem],['عدد الحركات',D.n],...(D.p.open?[['رصيد سابق',D.p.open]]:[]),...(t?[['ديون الموردين المتبقية',F2(t-pd)],['نسبة السداد',fm(t?pd/t*100:0,1)+'%']]:[])]};
V.whrep=()=>{const D=whData();return `<div class="ph"><div><h2>التقرير الشامل للمستودع</h2><p>${esc(D.R.label)} — الوارد والمصروف حسب المصدر والصنف، وديون الموردين.</p></div><div style="display:flex;gap:6px"><button class="btn" data-copyrep="whrep">📋 نسخ</button><button class="btn pri" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button></div></div>${rgChip()}
  <div class="frk">${whKpis(D).map(([l,v])=>`<div><small>${esc(l)}</small><b class="n">${typeof v==='number'?fm(v):esc(v)}</b></div>`).join('')}</div>
  ${whSections(D).map(frTable).join('')}`};
PDF.whrep=()=>{const D=whData();return {name:'التقرير-الشامل-للمستودع-'+D.R.from,html:pdfHead('التقرير الشامل للمستودع — '+D.R.label,null,['صافي المتبقي',fm(D.p.rem)+' ر.س'])+pk(whKpis(D))+whSections(D).map(s=>`<h2 data-b>${esc(s.t)}</h2>`+ptable(s.cols,s.rows,s.foot)).join('')+pfoot()}};
