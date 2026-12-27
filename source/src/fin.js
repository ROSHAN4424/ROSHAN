/* ================= interactive "Roshan financial status" hero on the home screen ================= */
const FIN_P=[['m','هذا الشهر',1],['q','٣ شهور',3],['h','٦ شهور',6],['y','١٢ شهر',12]];
function finMonths(n){const out=[];let m=VM;for(let i=0;i<n;i++){out.unshift(m);m=shiftYm(m,-1)}return out}
function finData(){
  const p=FIN_P.find(x=>x[0]===(tabState.finP||'m'))||FIN_P[0];const ms=finMonths(p[2]);
  const per=ms.map(ym=>{const R=ym===VM?report(S):report(monthView(A,ym));return {ym,R,rev:R.revenue,out:R.outflow,net:R.net}});
  const cur=per[per.length-1].R;const sumK=k=>per.reduce((a,x)=>a+x[k],0);
  const rev=sumK('rev'),out=sumK('out'),net=rev-out,margin=rev?net/rev*100:0;
  const br={};per.forEach(x=>x.R.br.forEach(b=>{const o=br[b.name]||(br[b.name]={total:0,cash:0,trT:0,madaT:0});o.total+=b.total;o.cash+=b.cash;o.trT+=b.trT;o.madaT+=b.madaT}));
  const lines={};per.forEach(x=>x.R.lines.forEach(l=>{lines[l.k]=(lines[l.k]||0)+(Number(l.paid)||0)}));
  const pend=Object.values(cashPending()).reduce((a,o)=>a+o.sum,0);
  const liq=cur.liq.filter(l=>Math.abs(l.left)>0.009);
  return {p,per,cur,rev,out,net,margin,br,lines,pend,liq};
}
function finHealth(m,rev){if(!rev)return ['لا توجد إيرادات بعد','none'];return m>=20?['ممتاز','ok']:m>=10?['جيد','ok']:m>=0?['تحت المراقبة','warn']:['خسارة','bad']}
function finHero(){
  const D=finData();const [hl,hc]=finHealth(D.margin,D.rev);const sel=tabState.finD||'';
  const C=2*Math.PI*42,frac=Math.max(0,Math.min(1,D.margin/40));
  const tile=(k,l,v,sub,cls='')=>`<button type="button" class="ftile ${cls} ${sel===k?'on':''}" data-fin="${k}" aria-expanded="${sel===k}"><span>${l}</span><b class="n" data-cnt="${Math.round(v)}">${fm(v)}</b><small>${sub}</small></button>`;
  const pv=D.per.length>1?null:(()=>{const R=report(monthView(A,shiftYm(VM,-1)));return R})();
  const dl=(a,b,inv)=>{if(!b)return 'ر.س';const p=(a-b)/Math.abs(b)*100;const up=p>=0;return `<span class="dlt ${(up!==!!inv)?'up':'dn'}">${up?'▲':'▼'} ${fm(Math.abs(p),1)}%</span>`};
  return `<section class="fin" aria-label="الوضع المالي لروشان">
   <div class="fhead"><div><h2>الوضع المالي لروشان</h2><small>${D.p[2]===1?esc(ymName(VM)):esc(ymName(D.per[0].ym))+' ← '+esc(ymName(VM))}</small></div>
    <div class="fper" role="group" aria-label="الفترة">${FIN_P.map(([k,l])=>`<button type="button" data-finp="${k}" aria-pressed="${(tabState.finP||'m')===k}">${l}</button>`).join('')}</div></div>
   <div class="fmain">
    <div class="fring ${hc}" role="img" aria-label="هامش الربح ${fm(D.margin,1)}%"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="tr"/><circle cx="50" cy="50" r="42" class="pg" style="stroke-dasharray:${C};stroke-dashoffset:${C*(1-frac)}"/></svg>
     <div><b class="n">${fm(D.margin,1)}%</b><small>هامش الربح</small></div></div>
    <div class="fnet"><span>${D.net>=0?'صافي الربح':'صافي الخسارة'}</span><b class="n ${D.net>=0?'good':'bad'}" data-cnt="${Math.round(D.net)}">${fm(D.net)}</b><small>ر.س · الحالة: <em class="${hc}">${hl}</em></small>
     <div class="fsplit" aria-hidden="true"><i style="flex:${Math.max(D.out,0.0001)}" class="o"></i><i style="flex:${Math.max(D.net,0)}" class="g"></i></div>
     <small class="fleg"><span><i class="o"></i>مدفوعات ${fm(D.rev?D.out/D.rev*100:0,0)}%</span><span><i class="g"></i>ربح ${fm(Math.max(0,D.margin),0)}%</span></small></div>
   </div>
   <div class="ftiles">
    ${tile('rev','الإيرادات',D.rev,pv?dl(D.rev,pv.revenue):'ر.س','main')}
    ${tile('out','المدفوعات',D.out,pv?dl(D.out,pv.outflow,1):'ر.س')}
    ${tile('owed','المستحقات القائمة',D.cur.owed.total,'ديون · رواتب · مرحّل',D.cur.owed.total>0?'bad':'')}
    ${tile('liq','السيولة المتاحة',D.liq.reduce((a,l)=>a+l.left,0),'حسب مصدر الدفع')}
    ${tile('cash','نقد لم يُستلم',D.pend,'في الفروع',D.pend>0?'warn':'')}
    ${(()=>{const a=D.per.length>1?D.per[D.per.length-1].rev:D.rev,b=D.per.length>1?D.per[D.per.length-2].rev:report(monthView(A,shiftYm(VM,-1))).revenue;const pc=b?(a-b)/Math.abs(b)*100:null;
      return `<button type="button" class="ftile ${sel==='trend'?'on':''}" data-fin="trend" aria-expanded="${sel==='trend'}"><span>اتجاه الشهور</span><b class="${pc==null?'':pc>=0?'up':'dn'}">${pc==null?'—':(pc>=0?'▲ ':'▼ ')+fm(Math.abs(pc),1)+'%'}</b><small>الإيرادات مقارنة بالشهر السابق</small></button>`})()}
   </div>
   <div class="fdet" id="finDet" ${sel?'':'hidden'}>${sel?finDetail(sel,D):''}</div>
  </section>`;
}
function finBars(rows,color){const mx=Math.max(1,...rows.map(r=>Math.abs(r[1])));
  return rows.map(([k,v,extra])=>`<div class="fbr"><span>${esc(k)}</span><b class="n ${v<0?'bad':''}">${fm(v)}</b><div class="bar"><i style="width:${Math.abs(v)/mx*100}%;background:${v<0?'var(--bad)':color||'var(--p)'}"></i></div>${extra?`<small>${extra}</small>`:''}</div>`).join('')}
function finDetail(k,D){
  D=D||finData();const R=D.cur;
  if(k==='rev'){const bs=Object.entries(D.br).sort((a,b)=>b[1].total-a[1].total);const t=D.rev||1;
    const mix=[['النقد',bs.reduce((a,[,b])=>a+b.cash,0)],['تحويلات بنكية',bs.reduce((a,[,b])=>a+b.trT,0)],['مدى',bs.reduce((a,[,b])=>a+b.madaT,0)]];
    return `<h4>الإيرادات حسب الفرع</h4>${finBars(bs.map(([n,b])=>[ 'فرع '+n,b.total,fm(b.total/t*100,1)+'% من الإجمالي']),'var(--c1)')}
     <h4>طرق التحصيل</h4>${finBars(mix.map(([n,v])=>[n,v,fm(v/t*100,1)+'%']),'var(--c2)')}<a class="btn sm" href="#branches">سجل الفروع</a>`}
  if(k==='out'){const ls=Object.entries(D.lines).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);const t=D.out||1;
    return `<h4>وين راحت الفلوس</h4>${ls.length?finBars(ls.map(([n,v])=>[n,v,fm(v/t*100,1)+'% من المدفوعات']),'#d98a00'):'<div class="empty">لا توجد مدفوعات</div>'}<a class="btn sm" href="#report">التقرير المالي</a>`}
  if(k==='owed'){const o=R.owed;const top=R.creds.filter(c=>c.left>0).sort((a,b)=>b.left-a.left).slice(0,5);
    return `<h4>المستحقات القائمة — ${esc(ymName(VM))}</h4>${finBars([['ديون الموردين والجهات',o.debts],['رواتب غير مسددة',o.salaries],['مصروفات مرحّلة',o.carried]],'var(--bad)')}
     ${top.length?`<h4>أكبر الجهات الدائنة</h4>${finBars(top.map(c=>[c.name,c.left,esc(c.status||'')]),'var(--bad)')}`:''}<a class="btn sm" href="#debts">الديون والموردين</a>`}
  if(k==='liq'){return `<h4>السيولة حسب المصدر — ${esc(ymName(VM))}</h4><p class="fnote">الوارد − المصروف من كل مصدر</p>${D.liq.length?finBars(D.liq.sort((a,b)=>b.left-a.left).map(l=>[payLabel(l.src),l.left,'وارد '+fm(l.inc)+' · صرف '+fm(l.out)]),'#0f8a5f'):'<div class="empty">لا توجد حركة</div>'}`}
  if(k==='cash'){const pc=Object.entries(cashPending());const hand=A.days.filter(r=>r.handedBy&&!r.received&&myBranches().includes(r.branch));
    return `<h4>النقد اللي ما انستلم من الفروع</h4>${pc.length?finBars(pc.map(([b,o])=>['فرع '+b,o.sum,o.n+' يومية · أقدمها '+o.oldest]),'#d98a00'):'<div class="empty">✓ كل النقد مستلم</div>'}
     ${hand.length?`<p class="fnote">${hand.length} يومية مسلّمة بانتظار تأكيد المسؤول</p>`:''}<button type="button" class="btn sm pri" data-openrecv>استلام المبالغ</button>`}
  if(k==='trend'){const ms=D.per.length>1?D.per:finMonths(6).map(ym=>{const Rm=ym===VM?report(S):report(monthView(A,ym));return {ym,rev:Rm.revenue,out:Rm.outflow,net:Rm.net}});
    const mx=Math.max(1,...ms.map(x=>Math.max(x.rev,x.out)));const sm=tabState.finM;
    return `<h4>الإيرادات والمدفوعات شهرياً</h4><p class="fnote">اضغط على أي شهر لتفاصيله</p>
     <div class="ftrend" role="list">${ms.map(x=>`<button type="button" role="listitem" class="fmo ${sm===x.ym?'on':''}" data-finm="${x.ym}" aria-label="${esc(ymName(x.ym))}: صافي ${fm(x.net)}">
       <div class="cols"><i class="r" style="height:${x.rev/mx*100}%"></i><i class="o" style="height:${x.out/mx*100}%"></i></div><b class="n ${x.net<0?'bad':'good'}">${x.net>=1000||x.net<=-1000?fm(x.net/1000,1)+'k':fm(x.net)}</b><small>${esc(MONTHS[Number(x.ym.slice(5))-1].slice(0,6))}</small></button>`).join('')}</div>
     <small class="fleg"><span><i class="r"></i>إيرادات</span><span><i class="o"></i>مدفوعات</span></small>
     ${sm&&ms.find(x=>x.ym===sm)?(x=>`<div class="fmsel"><b>${esc(ymName(x.ym))}</b><span>إيرادات <b class="n">${fm(x.rev)}</b></span><span>مدفوعات <b class="n">${fm(x.out)}</b></span><span>الصافي <b class="n ${x.net<0?'bad':'good'}">${fm(x.net)}</b></span>${x.ym!==VM?`<button type="button" class="btn sm" data-gom="${x.ym}">افتح الشهر</button>`:''}</div>`)(ms.find(x=>x.ym===sm)):''}`}
  return '';
}
/* count-up animation for the big numbers */
function finAnimate(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.querySelectorAll('.fin [data-cnt]').forEach(el=>{const to=Number(el.dataset.cnt)||0;if(!to)return;const t0=performance.now(),dur=700;
    const step=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=fm(Math.round(to*e));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}
document.addEventListener('click',e=>{
  const fin=e.target.closest('.fin');if(!fin)return;
  const p=e.target.closest('[data-finp]');if(p){tabState.finP=p.dataset.finp;tabState.finM=null;render();return}
  const t=e.target.closest('[data-fin]');if(t){const k=t.dataset.fin;tabState.finD=tabState.finD===k?'':k;
    fin.querySelectorAll('[data-fin]').forEach(b=>{const on=b.dataset.fin===tabState.finD;b.classList.toggle('on',on);b.setAttribute('aria-expanded',on)});
    const d=$('#finDet');d.hidden=!tabState.finD;d.innerHTML=tabState.finD?finDetail(tabState.finD):'';if(tabState.finD)setTimeout(()=>d.scrollIntoView({block:'nearest',behavior:'smooth'}),30);return}
  const m=e.target.closest('[data-finm]');if(m){tabState.finM=tabState.finM===m.dataset.finm?null:m.dataset.finm;$('#finDet').innerHTML=finDetail('trend');return}
  const g=e.target.closest('[data-gom]');if(g){setVM(g.dataset.gom);tabState.finM=null;render();return}
  if(e.target.closest('[data-openrecv]')){e.stopPropagation();recvSheet()}
});
/* ================= reports hub: every report in one place ================= */
/* reports: [id, icon, title, description, permission, kind, setup] */
/* reports: one line per report; a report with variants (branch, card, box…) asks which one when you tap it
   item: [key, icon, title, description, view needed, pdf kind, setup, options?] — options: [[label, setup]] */
const RPT=()=>{const brs=myBranches().filter(b=>salesBranches(S).includes(b)),money=isAdmin()||isPartner()||canEd('spend');
  const potsOk=POTS.filter(p=>canSpendAll()||p[0]==='wh');return [
 ['⭐ الأساسية',[['finrep','i-chart','التقرير المالي الشامل','الإيرادات والمصروفات والسيولة والالتزامات والصناديق والديون — كل شي','finrep','finrep',()=>{}],
   ['sm','i-chart','الملخص','المبيعات وطرق الدفع — لليوم أو للشهر كامل','summary','summary',()=>{},[['ملخص اليوم',()=>{tabState.smM='d';tabState.smD=VM===thisMonth()?todayIso():ymEnd(VM)}],['ملخص الشهر — يوم بيوم مع الفروع',()=>{tabState.smM='m';tabState.smD=VM===thisMonth()?todayIso():ymEnd(VM)}]]],
   ...(money?[['srcflow','i-wallet','تقرير وسائل الدفع','وش دخل، ووين راح، ووش الباقي — لكل من النقد والبنوك ومدى','wallet','srcflow',()=>{},[['كل الوسائل',()=>{tabState.flowK=null}],...spSplitSrcs().map(([k,l])=>[l.replace(/^تحويل /,''),()=>{tabState.flowK=k}])]]]:[]),
   ['wal','i-wallet','المحافظ','إيرادات الفروع يوم بيوم لكل مصدر','wallet','wallet',()=>{},[...(brs.length>1?[['كل الفروع — التقرير الشامل',()=>{tabState.wBr='__all'}]]:[]),...brs.map(b=>['محفظة فرع '+b,()=>{tabState.wBr=b}])]],
   ['profit','i-chart','صافي الأرباح وتوزيعها','المبيعات ناقص كل المصروفات وحصة كل شريك','profit','profit',()=>{}]]],
 ['💵 النقد والمطابقة',[['recv','i-cash','تسليم واستلام المبالغ','النقد المستلم ومين سلّم ومين استلم','recvR','recv',()=>{}],
   ['match','i-ex','مطابقة فودكس','المطابق وغير المطابق والعجز والفايض','wallet','match',()=>{}],
   ...(isAdmin()||isPartner()?[['cashvar','i-users','العجز والفائض حسب الكاشير','كل كاشير: مرات العجز والفائض ومبالغها','wallet','cashvar',()=>{}]]:[]),
   ...(!isAdmin()?[['mywallet','i-wallet','محفظتي','المبالغ اللي عندك ووين راحت','mywallet','mywallet',()=>{}]]:[])]],
 ['🧾 المصروفات والصناديق',[['sp','i-spend','المصروفات','الإيرادات والمصروف والمتبقي — كل البطاقات أو بطاقة وحدة','spend','spend',()=>{},[...(canSpendAll()?[['كل البطاقات',()=>{tabState.sp=null}]]:[]),...potsOk.map(p=>[p[2]+' '+p[1],()=>{tabState.sp=p[0]}])]],
   ['whrep','i-spend','التقرير الشامل للمستودع','الوارد والمصروف حسب المصدر والصنف وديون الموردين','whrep','whrep',()=>{tabState.sp='wh'}],
   ['bx','i-fund','الصناديق','الإيراد والمصروف والرصيد — كلها أو صندوق واحد','boxes','boxes',()=>{},[['كل الصناديق',()=>{tabState.bx=null}],...BOXES.map(b=>[b[2]+' '+b[1],()=>{tabState.bx=b[0]}])]]]],
 ['📋 أخرى',[...(fOn('deps')?[['deposits','i-files','عرابين المناسبات','القادمة والسابقة — رقم الزبون والمكان والمبلغ','deposits','deposits',()=>{}]]:[]),
   ...(fOn('deps')&&typeof trayRptOn==='function'&&trayRptOn()?[['traysum','i-files','تأمين الصواني','المستلم والمرجّع والمحتفظ فيه وتأمين الصواني اللي ما رجعت — بطريقة الدفع','deposits','traysum',()=>{}]]:[]),
   ['tax','i-tax','إقرار ضريبة القيمة المضافة','الربع الحالي: الإقرار وتحليل الإيرادات والمشتريات','tax','tax',()=>{}]],1]]};
function reportsList(){
  const rows=RPT().map(([g,items,closed])=>{const its=items.filter(x=>can(x[4])&&(!x[7]||x[7].length));if(!its.length)return '';const st=(tabState.acc||{})['rp-'+g];
    return `<details class="acc" data-acc="rp-${esc(g)}" ${st===true||(st==null&&!closed)?'open':''}><summary><span>${g}</span><small>${its.length} ${its.length>2?'تقارير':'تقرير'}</small></summary><div class="accb">${its.map(([k,ic,t,d,,,,o])=>`<button type="button" class="rpi" data-rpt="${esc(k)}"><svg class="i"><use href="#${ic}"/></svg><span><b>${esc(t)}</b><small>${esc(d)}</small></span><span class="btn sm">${o&&o.length>1?'اختر ‹':'تصدير'}</span></button>`).join('')}</div></details>`}).join('');
  return rows||'<div class="empty">ما فيه تقارير مسموحة لحسابك</div>';
}
function runReport(k){const it=RPT().flatMap(g=>g[1]).find(x=>x[0]===k);if(!it||!can(it[4]))return;const o=it[7];
  if(o&&o.length>1){$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="${esc(it[2])}"><div class="grab"></div><div class="rhead"><svg class="i"><use href="#${it[1]}"/></svg><div><h3>${esc(it[2])}</h3><small>اختر التقرير — ${esc(RG().label)}</small></div></div>
     <div class="rpopts">${o.map(([l],i)=>`<button type="button" class="rpo" data-rpo="${i}"><span>${esc(l)}</span><em>‹</em></button>`).join('')}</div></div></div>`;
    $('#ov').onclick=e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}const b=e.target.closest('[data-rpo]');if(!b)return;$('#ovl').innerHTML='';it[6]();o[+b.dataset.rpo][1]();exportSheet(it[5])};return}
  it[6]();if(o&&o.length===1)o[0][1]();exportSheet(it[5])}
document.addEventListener('click',e=>{const b=e.target.closest('[data-rpt]');if(b){e.preventDefault();runReport(b.dataset.rpt);return}});
/* ================= role-based home ================= */
const fullHome=()=>!!ME&&(isAdmin()||(ME.perms||[]).includes('home')||(isPartner()&&pp('summary')>0));
V.home=()=>{if(!fullHome())return entryHome();if(OFF.has('report'))return ownerTasks()+V.brdash();const t=tabState.homeTab||'g';return `<div class="htabs" role="tablist"><button role="tab" data-htab="g" aria-selected="${t==='g'}">عام</button><button role="tab" data-htab="b" aria-selected="${t==='b'}">الفروع</button></div>`+(t==='b'?V.brdash():ownerTasks()+V.homeFull())};
V.reports=()=>`<div class="ph"><div><h2>كل التقارير</h2><p>تقارير ${esc(mName())} — غيّر الشهر من فوق.</p></div></div><div class="card rpcard">${reportsList()}</div>`;
function ownerTasks(){
  if(!canConfirmRecv(VM))return '';const rs=A.days.filter(r=>r.handedBy&&!r.received&&myBranches().includes(r.branch)&&canConfirmRecv(String(r.date).slice(0,7))).sort((a,b)=>String(a.date).localeCompare(b.date));
  if(!rs.length)return '';
  return `<section class="tasks"><h3>مطلوب منك <span class="n">${rs.length}</span></h3>${rs.slice(0,6).map(r=>`<div class="tk"><span><b>تأكيد استلام — فرع ${esc(r.branch)}</b><small>${esc(dayLbl(r.date))} · سلّمه ${esc(nameOf(r.handedBy))}</small></span><b class="n">${fm(dayRem(r))}</b><button type="button" class="btn sm pri" data-rconf="${r.id}">تأكيد</button></div>`).join('')}
   ${rs.length>6?`<button type="button" class="btn sm" data-follow="rc" style="width:100%;margin-top:8px">عرض الكل (${rs.length})</button>`:''}</section>`;
}
const dayLbl=d=>{const x=new Date(d+'T00:00');return WD[x.getDay()]+' '+x.getDate()+' '+MONTHS[x.getMonth()]};
function entryHome(){if(typeof isCustody==='function'&&isCustody())return custodyHome();if(can('daily'))return (shWaiting().length?shiftCard()+entrySummary():entrySummary()+shiftCard())+myDiffCard()+(typeof depHomeCard==='function'?depHomeCard():'');
  const hr=new Date().getHours(),bs=myBranches(),isCur=VM===thisMonth(),td=isCur?new Date().getDate():null;
  const dayRow=(b,d)=>A.days.find(r=>r.branch===b&&r.date===dateFromDay(d));
  const today=td&&can('daily')?bs.map(b=>{const r=dayRow(b,td);return `<button type="button" class="eh-day ${r?'ok':''}" data-slip="${esc(b)}|${td}"><span><b>فرع ${esc(b)}</b><small>${r?'✓ محفوظة'+(r.handedBy?' · سُلّم المبلغ':''):'لم تُدخل بعد'}</small></span><em>${r?'عرض':'إدخال'}</em></button>`}).join(''):'';
  const ret=A.days.filter(r=>r.returnedAt&&bs.includes(r.branch));
  const ms=can('daily')?missingSlips():[];
  const toHand=A.days.filter(r=>bs.includes(r.branch)&&!r.handedBy&&!r.received&&dayRem(r)>0&&String(r.date)<=todayIso()).sort((a,b)=>String(a.date).localeCompare(b.date));
  const wait=A.days.filter(r=>bs.includes(r.branch)&&r.handedBy&&!r.received);
  const hub=SECTIONS.filter(([k])=>k!=='home'&&k!=='setup'&&can(k)).slice(0,8);
  return `<div class="hello"><h2>${hr<12?'صباح الخير':'مساء الخير'}، ${esc(ME.name||'')}</h2><small>${esc(ymName(VM))}${monthOwner(VM)?' · المسؤول: '+esc(monthOwner(VM)):''}</small></div>
   ${myWalletCard()}
   ${today?`<section class="eh"><h3>يومية اليوم</h3>${today}</section>`:''}
   ${ret.length?`<section class="eh warn"><h3>↩ مرجعة لك للتعديل</h3>${ret.map(r=>`<button type="button" class="eh-day" data-slip="${esc(r.branch)}|${Number(String(r.date).slice(8))}"><span><b>فرع ${esc(r.branch)} · ${esc(dayLbl(r.date))}</b><small>${esc(r.returnNote||'بدون ملاحظة')} — أرجعها ${esc(nameOf(r.returnedBy||''))}</small></span><em>تعديل</em></button>`).join('')}</section>`:''}
   ${''}
   ${wait.length?`<section class="eh soft"><h3>بانتظار تأكيد المسؤول</h3>${wait.map(r=>`<div class="tk"><span><b>فرع ${esc(r.branch)}</b><small>${esc(dayLbl(r.date))}</small></span><b class="n">${fm(dayRem(r))}</b></div>`).join('')}</section>`:''}
   ${ms.length?`<section class="eh soft"><h3>يوميات ناقصة</h3>${ms.map(m=>`<div class="tk"><span><b>فرع ${esc(m.branch)}</b><small>${m.days.length} يوم: ${m.days.slice(0,10).join('، ')}${m.days.length>10?'…':''}</small></span><button type="button" class="btn sm" data-slip="${esc(m.branch)}|${m.days[0]}">إدخال</button></div>`).join('')}</section>`:''}
   ${!today&&!ret.length&&!toHand.length&&!ms.length?'<div class="empty card">كل شيء تمام ✓ ما عليك مهام الحين</div>':''}
   ${hub.length?`<section class="eh"><h3>أقسامك</h3><div class="ehub">${hub.map(([k,n,ic])=>`<a href="#${k}"><svg class="i"><use href="#${ic}"/></svg><span>${n}</span></a>`).join('')}</div></section>`:''}`;
}
/* ================= follow-up center (bell): alerts · cash receipts · partner debts ================= */
function followCounts(){const rc=A.days.filter(r=>!r.received&&myBranches().includes(r.branch)&&String(r.date)<=todayIso()&&dayRem(r)>0).length;const pd=can('pdebts')||isAdmin()?Object.keys(partnerOwed()).length:0;return {rc,pd}}
function followSheet(tab){
  const c=followCounts(),al=alertsList();
  if(tab==='rc')recvSheet();else if(tab==='pd')walletSheet();
  else{$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="التنبيهات"><div class="grab"></div>
    <div class="rhead"><svg class="i"><use href="#i-bell"/></svg><div><h3>التنبيهات</h3><small>${al.length?al.length+' تنبيه يحتاج متابعة':'لا توجد تنبيهات'}</small></div></div>
    ${al.map((x,i)=>`<a class="nt" href="#${x.h}" ${x.act?`data-ai="${i}"`:''}><i class="${x.bad?'bad':''}"></i><div>${esc(x.t)}<small>${esc(x.s)}</small></div></a>`).join('')||'<div class="wok">✓ كل شيء تمام</div>'}</div></div>`;
    $('#ov').onclick=e=>{if(e.target.id==='ov'||e.target.closest('a'))$('#ovl').innerHTML=''}}
  const sh=$('#ovl .sheet');if(!sh)return;const g=sh.querySelector('.grab');
  const tb=document.createElement('div');tb.className='ftabs';tb.setAttribute('role','tablist');
  tb.innerHTML=[['al','التنبيهات',al.length],['rc','استلام المبالغ',c.rc],...(c.pd||can('pdebts')?[['pd','ديون الشركاء',c.pd]]:[])].map(([k,l,n])=>`<button type="button" role="tab" aria-selected="${k===tab}" data-ftab="${k}">${l}${n?` <span class="n">${n>99?'99+':n}</span>`:''}</button>`).join('');
  g.after(tb);tb.onclick=e=>{const b=e.target.closest('[data-ftab]');if(b){e.stopPropagation();followSheet(b.dataset.ftab)}};
}
document.addEventListener('click',e=>{
  const f=e.target.closest('[data-follow]');if(f){followSheet(f.dataset.follow);return}
  const h=e.target.closest('[data-handnow]');if(h){const r=A.days.find(x=>x.id===h.dataset.handnow);if(!r||r.handedBy||r.received)return;if(!guard())return;
    r.handedBy=ME.username;r.handedAt=new Date().toISOString();audit('تسليم','اليومية',`${r.branch} — ${r.date} — ${fm(dayRem(r))} ر.س`);commit('تم التسليم — بانتظار تأكيد المسؤول','days')}
});

/* collapsible groups (More page + reports): tap a title to show its options */
function accMore(){document.querySelectorAll('#view .mgrp').forEach(g=>{if(g.hasAttribute('data-noacc'))return;const h=g.querySelector(':scope>h4');if(!h)return;if(!g.querySelector(':scope>.mrow,:scope>.mfr')){g.remove();return}const t=h.textContent.trim(),key='mo-'+t;
  const d=document.createElement('details');d.className='mgrp acc';d.dataset.acc=key;{const st=(tabState.acc||{})[key];if(st||(st==null&&g.hasAttribute('data-open')))d.open=true}
  const sm=document.createElement('summary');sm.innerHTML=`<span>${esc(t)}</span><small>${g.querySelectorAll(':scope>.mrow,:scope>.mfr').length} خيار</small>`;h.remove();
  const b=document.createElement('div');b.className='accb';while(g.firstChild)b.appendChild(g.firstChild);d.append(sm,b);g.replaceWith(d)})}
document.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('details.acc[data-acc]')){tabState.acc=tabState.acc||{};tabState.acc[d.dataset.acc]=d.open}},true);
/* after you pick something from a group, the groups fold back: coming back to المزيد / التقارير shows them closed again */
try{localStorage.removeItem('roshan-acc')}catch(e){}
window.addEventListener('hashchange',()=>{const v=(location.hash||'').slice(1).split(/[?#]/)[0];if(v!=='more'&&v!=='reports')tabState.acc={}});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('details.acc .mrow,details.acc [data-rpt],details.acc a');if(a)tabState.acc={}},true);

/* ===== ملخص موظف الإدخال: today first, then the week, then the month — not a copy of "محفظتي" ===== */
function entrySummary(){const hr=new Date().getHours(),bs=myBranches(),today=todayIso(),me=ME.username;
  const rowOf=(b,d)=>A.days.find(r=>r.branch===b&&r.date===d);const N0=x=>Number(x)||0;
  const tot=r=>{const a=adjRow(r);return N0(a.cash)+Object.values(a.bank||{}).reduce((x,v)=>x+N0(v),0)+N0(a.mada)+N0(a.madaDriver)};
  const todayCards=bs.map(b=>{const r=rowOf(b,today);const st=r?(r.returnedAt?['ret','↩ مرجعة لك للتعديل']:r.received?['ok','✓ محفوظة ومستلمة']:r.handedBy?['wait','✓ محفوظة — بانتظار المسؤول']:['ok','✓ محفوظة']):['new','لم تُدخل بعد'];
    return `<button type="button" class="es-today ${st[0]}" data-slip="${esc(b)}|${Number(today.slice(8))}"><span class="es-l"><small>يومية اليوم</small><b>فرع ${esc(b)}</b><em>${st[1]}</em></span>
     ${r?`<span class="es-n"><b class="n">${fm(tot(r))}</b><small>الإجمالي · نقد ${fm(dayRem(r))}</small></span>`:`<span class="es-go">إدخال ‹</span>`}</button>`}).join('');
  const days=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push(isoD(d))}
  const week=`<div class="es-week">${days.map(d=>{const x=new Date(d+'T00:00');const sts=bs.map(b=>{const r=rowOf(b,d);return r?(r.returnedAt?'ret':'ok'):(d<today?'miss':'none')});
    return `<div class="${d===today?'td':''}"><small>${WD[x.getDay()].replace('ال','').slice(0,5)}</small><b>${x.getDate()}</b><span>${sts.map(s=>`<i class="${s}"></i>`).join('')}</span></div>`}).join('')}</div>`;
  const isMe=x=>String(x||'').toLowerCase()===String(me).toLowerCase();const mine=A.days.filter(r=>bs.includes(r.branch)&&String(r.date||'').startsWith(VM)&&String(r.date)<=today);const sales=mine.reduce((a,r)=>a+tot(r),0);const dim=VM===thisMonth()?new Date().getDate():Number(ymEnd(VM).slice(8));
  const held=A.days.filter(r=>isMe(r.by)&&heldAmt(r)>0).reduce((a,r)=>a+heldAmt(r),0),handed=mine.filter(r=>r.received&&(isMe(r.by)||isMe(r.handedBy))).reduce((a,r)=>a+(r.recvAmt!=null?N0(r.recvAmt):dayRem(r)),0);
  const ret=A.days.filter(r=>r.returnedAt&&bs.includes(r.branch)),ms=missingSlips(),req=A.days.filter(r=>r.recvReq&&!r.received&&isMe(r.by));
  const tasks=[...ret.map(r=>`<button type="button" class="es-task bad" data-slip="${esc(r.branch)}|${Number(String(r.date).slice(8))}"><span>↩</span><b>مرجعة للتعديل — فرع ${esc(r.branch)} · ${esc(dayLbl(r.date))}</b><small>${esc(r.returnNote||'')}</small></button>`),
    ...req.map(r=>`<a class="es-task" href="#home" data-follow="rc"><span>🤝</span><b>طلب استلام ${fm(r.recvReq.amt)} — فرع ${esc(r.branch)}</b><small>من ${esc(nameOf(r.recvReq.by))} · وافق أو ارفض</small></a>`),
    ...ms.map(m=>`<button type="button" class="es-task warn" data-slip="${esc(m.branch)}|${m.days[0]}"><span>⚠️</span><b>يوميات ناقصة — فرع ${esc(m.branch)}</b><small>${m.days.length} يوم: ${m.days.slice(0,8).join('، ')}${m.days.length>8?'…':''}</small></button>`)];
  return `<div class="hello"><h2>${hr<12?'صباح الخير':'مساء الخير'}، ${esc(ME.name||'')}</h2><small>${esc(dayLblFull?dayLblFull(today):today)}</small></div>
   <div class="es-todays">${todayCards}</div>
   <section class="eh"><h3>آخر 7 أيام</h3>${week}<div class="es-lg"><span><i class="ok"></i>محفوظة</span><span><i class="miss"></i>ناقصة</span><span><i class="ret"></i>مرجعة</span></div></section>
   ${tasks.length?`<section class="eh"><h3>مهامك (${tasks.length})</h3><div class="es-tasks">${tasks.join('')}</div></section>`:''}
   <section class="eh"><h3>شهر ${esc(ymName(VM))}</h3><div class="es-stats"><span><small>يوميات الشهر${bs.length>1?' (كل الفروع)':''}</small><b class="n">${mine.length} / ${dim*bs.length}</b></span><span><small>مبيعات الشهر</small><b class="n">${fm(sales)}</b></span>
    <a href="#mywallet"><small>النقد اللي عندي</small><b class="n ${held>0?'warn':''}">${fm(held)}</b><em>محفظتي ‹</em></a><span><small>سلّمته واستُلم</small><b class="n">${fm(handed)}</b></span></div></section>`}

/* cashier: his own Foodics differences — this month and the last ones */
function myDiffCard(){if(!ME||isAdmin())return '';const N=x=>Number(x)||0,mine=(A.days||[]).filter(d=>d.by===ME.username),mo=mine.filter(d=>String(d.date).slice(0,7)===VM);
  if(!mine.some(d=>d.match))return '';const df=mo.filter(d=>d.match==='diff'),sh=df.filter(d=>d.diffType!=='over'),ov=df.filter(d=>d.diffType==='over'),S=a=>a.reduce((x,d)=>x+N(d.diffAmt),0),ok=mo.filter(d=>d.match==='ok').length,chk=ok+df.length;
  const last=mine.filter(d=>d.match==='diff').sort((a,b)=>String(b.date).localeCompare(a.date)).slice(0,5);
  return `<div class="card mydf"><header><h3>⚖️ سجل الفروقات حقي</h3><small>${esc(ymName(VM))}</small></header>
   <div class="mydg"><span>مطابقة<b class="n">${chk?Math.round(ok/chk*100):0}%</b><small>${ok} من ${chk} يوم</small></span><span class="bad">عجز<b class="n">${fm(S(sh))}</b><small>${sh.length} ${sh.length===1?'مرة':'مرات'}</small></span><span class="good">فائض<b class="n">${fm(S(ov))}</b><small>${ov.length} ${ov.length===1?'مرة':'مرات'}</small></span></div>
   ${last.length?`<div class="wdays">${last.map(d=>`<div><span><b>${d.diffType==='over'?'فائض':'عجز'}</b><small> — ${esc(dl2(d.date))} · فرع ${esc(d.branch)}${d.diffNote?' · '+esc(d.diffNote):''}</small></span><b class="n ${d.diffType==='over'?'good':'bad'}">${fm(N(d.diffAmt))}</b></div>`).join('')}</div>`:`<div class="wok">✓ ما عندك فروقات — ممتاز</div>`}</div>`}
