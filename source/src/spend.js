/* ================= المصروفات: 5 pots — warehouse custody, branches, fixed, salaries, companies ================= */
const POTS=[['wh','مصروفات المستودع','📦','w2'],['br','مصروفات الفروع','🏪','w1'],['dly','المصروفات اليومية','🧾','w5'],['fixed','مصروفات ثابتة شهرية','🗓','w0'],['pay','مصروفات الرواتب','👥','wcash'],['co','مصروفات الشركات','🏭','w3']];
const SUPPLY=['بلاستيك','شوكولاته مستوردة','خام','أخرى'];
const SPN=x=>Number(x)||0,r2s=x=>Math.round(x*100)/100;
const spSrcs=()=>[['cash','النقد المستلم'],...(L('bankAccounts').length?L('bankAccounts'):BANK_SRC).map(b=>['bank:'+b,'تحويل '+diffLabel('bank:'+b)]),['mada','مدى']];
const spSrcL=k=>{if(String(k).startsWith('daily:'))return 'نقد فرع '+k.slice(6);if(k==='other')return 'أخرى';const s=spSrcs().find(x=>x[0]===k);return s?s[1]:(k||'—')};
const SRC_C=k=>k==='cash'||String(k).startsWith('daily:')?'#12a36f':k==='mada'?'#7c3aed':String(k).includes('الأهلي')?'#e0973a':'#2f6fed',SRC_I=k=>k==='cash'?'💵':String(k).startsWith('daily:')?'🏪':k==='mada'?'💳':'🏦';
const spVat=()=>SPN((A.biz||{}).rate??15)||15;
const coOf=id=>(A.companies||[]).find(c=>c.id===id);
const fxOf=id=>(A.fixedExp||[]).find(c=>c.id===id);
const stOf=id=>(A.staff||[]).find(c=>c.id===id);
const canSpendAll=()=>isAdmin()||pp('spend')>0;
const spPots=()=>canSpendAll()?POTS:POTS.filter(p=>p[0]==='wh');
/* moves of one pot (manual ones + daily-slip warehouse cash for wh) */
const spDaysR=()=>(A.days||[]).filter(d=>inRG(d.date));
/* cash a branch slip hands to the warehouse is a transfer (custody), not an expense — except what the cashier paid for the warehouse himself from his wallet (late) */
/* every «للمستودع» amount — in the slip or spent later from the cashier's custody — is cash handed to the warehouse card */
const whLate=d=>0;
/* money given back from a card to «نقد فرع X» (cash that came from a slip) lands in the received cash of the wallet */
const wSrc=r=>r&&r.ret&&/^daily:/.test(String(r.src||''))?'cash':r&&r.src;
const whXfer=d=>Math.max(0,Math.round(((Number(d.wh)||0)-whLate(d))*100)/100);
/* a payment recorded for the books but not transferred yet (pend): counts in profit / salary / company dues, but the money is still in the card until «تم التحويل» */
const isPend=r=>!!(r&&r.dir==='out'&&r.pend);
function spMoves(pot,inMonth=true){const R=RG();const ok=x=>{const d=String(x).slice(0,10);return inMonth?d>=R.from&&d<=R.to:d<R.from};const m=(A.spend||[]).filter(r=>r.pot===pot&&r.dir!=='req'&&r.dir!=='ack'&&ok(r.dir==='out'&&r.paidOn?r.paidOn:r.date));if(pot==='wh'&&typeof whxOpen==='function')whxOpen().filter(x=>ok(x.date)).forEach(x=>m.push({id:x.id,pot:'wh',dir:'in',amt:SPN(x.amt),src:'daily:'+x.branch,date:x.date,note:'سحب مستودع (قبل حفظ اليومية)'+(x.note?' — '+x.note:''),wx:1,by:x.by}));
  if(pot==='wh')(A.days||[]).forEach(d=>{const w=whXfer(d);if(!w)return;if(ok(d.date))m.push({id:'d_'+d.id,date:d.date,pot:'wh',dir:'in',amt:w,src:'daily:'+d.branch,auto:1,note:'من اليومية'})});
  return m.sort((a,b)=>String(b.date).localeCompare(a.date)||String(b.at||'').localeCompare(a.at||''))}
function spPot(pot){
  if(pot==='br'){const brs=gfB(myBranches().filter(b=>salesBranches(S).includes(b)));const by={};let inn=0,out=0,wh=0,rem=0;const src={};
    brs.forEach(b=>by[b]={cash:0,gas:0,fuel:0,other:0,wh:0,rem:0,n:0,pd:0});
    spDaysR().filter(d=>brs.includes(d.branch)).forEach(d=>{const r=adjRow(d),x=by[d.branch];x.n++;x.cash+=SPN(r.cash);['gas','fuel','other'].forEach(k=>x[k]+=SPN(r[k]));x.rem+=SPN(r.cash)-SPN(r.gas)-SPN(r.fuel)-SPN(r.other)-SPN(r.pd);x.pd+=SPN(r.pd)});
    let pd=0;brs.forEach(b=>{const x=by[b];inn+=x.cash;out+=x.gas+x.fuel+x.other;wh+=x.wh;rem+=x.rem;pd+=x.pd;src['daily:'+b]=x.cash});
    return {inn,out,rem,wh,by,src,open:0,pd:r2s(pd)}}
  const cur0=spMoves(pot),old=spMoves(pot,false).filter(r=>!isPend(r)),cur=cur0.filter(r=>!isPend(r));const bal=a=>a.reduce((s,r)=>s+(r.dir==='in'?1:-1)*SPN(r.amt),0);
  const inn=cur.filter(r=>r.dir==='in').reduce((s,r)=>s+SPN(r.amt),0),out=cur.filter(r=>r.dir==='out').reduce((s,r)=>s+SPN(r.amt),0),open=bal(old);
  const pend=(A.spend||[]).filter(r=>r.pot===pot&&isPend(r)),pendT=r2s(pend.reduce((a,r)=>a+SPN(r.amt),0));
  const src={};cur.filter(r=>r.dir==='in').forEach(r=>src[r.src]=(src[r.src]||0)+SPN(r.amt));
  const vat=cur.filter(r=>r.dir==='out').reduce((s,r)=>s+SPN(r.vat),0);
  const bal2={},sout={};[...old,...cur].forEach(r=>{if(r.dir==='in')bal2[r.src]=(bal2[r.src]||0)+SPN(r.amt);else Object.entries(r.paySrc||{}).forEach(([k,v])=>bal2[k]=(bal2[k]||0)-SPN(v))});
  cur.filter(r=>r.dir==='out').forEach(r=>Object.entries(r.paySrc||{}).forEach(([k,v])=>sout[k]=(sout[k]||0)+SPN(v)));
  return {pot,inn,out,open,rem:open+inn-out,src,moves:cur0,vat,bal:bal2,sout,pend,pendT}}
/* salary of one employee for the viewed month */
function salOf(s){const n=Number(ymEnd(VM).slice(8));const m=(s.m||{})[VM]||{};const days=m.days!=null&&m.days!==''?SPN(m.days):n;const basic=SPN(s.basic);
  const base=days>=n?basic:r2s(basic*days/n);const ot=SPN(m.ot),ded=SPN(m.ded),due=r2s(base+ot-ded);
  const paid=(A.spend||[]).filter(r=>r.pot==='pay'&&r.dir==='out'&&r.stId===s.id&&String(r.date).startsWith(VM)).reduce((a,r)=>a+SPN(r.amt),0);
  return {n,days,basic,base,ot,ded,due,paid,rem:r2s(due-paid),note:m.note||''}}
function fxPaid(f){return (A.spend||[]).filter(r=>r.pot==='fixed'&&r.dir==='out'&&r.fxId===f.id&&String(r.date).startsWith(VM)).reduce((a,r)=>a+SPN(r.amt),0)}
function coPaid(c){const m=(A.spend||[]).filter(r=>(r.pot==='co'||r.pot==='wh'||r.pot==='dly')&&r.dir==='out'&&r.coId===c.id&&String(r.date).startsWith(VM));return {co:m.filter(r=>r.pot==='co').reduce((a,r)=>a+SPN(r.amt),0),wh:m.filter(r=>r.pot==='wh').reduce((a,r)=>a+SPN(r.amt),0),n:m.length}}
const cur$=v=>`<b class="n">${fm(v)}<small class="cur">ر.س</small></b>`;
const brPdOn=()=>true;
if(brPdOn())document.body.classList.add('fix25');
const spTrip=p=>`<div class="sptrip"><span><small>الإيرادات</small><b class="n">${fm(p.inn)}</b></span><span><small>المصروف</small><b class="n">${fm(p.out)}</b></span>${brPdOn()&&p.pd>0.009?`<span><small>سحبيات الشركاء</small><b class="n">${fm(p.pd)}</b></span>`:''}<span><small>المتبقي</small><b class="n">${fm(p.rem-(p.pendT||0))}</b></span></div>${p.pendT?`<div class="sppend" role="button" data-sprsv="${p.pot}"><span>🔒 محجوز لسداد بانتظار التحويل (${p.pend.length})<small style="display:block;opacity:.85">${[...new Set(p.pend.map(resTxt))].join('، ')}</small></span><b class="n">${fm(p.pendT)} ر.س ›</b></div>`:''}`;
/* total of all expense cards for the viewed month (shown under the card deck) */
function spTotHero(pots){const P=pots.map(([k,l])=>[l.replace(/^مصروفات /,''),spPot(k)]);const out=P.reduce((a,[,p])=>a+SPN(p.out),0),inn=P.reduce((a,[,p])=>a+SPN(p.inn),0),fx2=!!window.ROSHAN_FIX2,rem=P.reduce((a,[,p])=>a+SPN(p.rem-(fx2?0:(p.pendT||0))),0),pend=fx2?P.reduce((a,[,p])=>a+SPN(p.pendT||0),0):0;
  return `<div class="v2hero v2av spth"><small>إجمالي المصروفات · ${esc(RG().label)}</small><b class="n">${fm(out)}</b><div class="v2src"><span>الإيرادات<b class="n">${fm(inn)}</b></span><span>المتبقي<b class="n">${fm(rem)}</b></span>${pend>0.009?`<span>بانتظار السداد<b class="n">${fm(pend)}</b></span>`:''}${P.filter(([,p])=>window.ROSHAN_STK3||SPN(p.out)>0.009).map(([l,p])=>`<span>${esc(l)}<b class="n">${fm(p.out)}</b></span>`).join('')}</div></div>`}
V.spend=()=>{
  const pots=spPots();const sel=tabState.sp;if(sel&&pots.some(p=>p[0]===sel))return spDetail(sel);
  return `<div class="ph"><div><h2>المصروفات</h2><p>${esc(RG().label)} — كل بطاقة توضح الإيرادات ومصدرها والمصروف والمتبقي.</p></div></div>${rgChip()}${window.ROSHAN_STK2?spTotHero(pots):''}
   <div class="wlist splist">${pots.map(([k,l,ic,c])=>{const p=spPot(k);const src=Object.entries(p.src).filter(([,v])=>v).sort((a,b)=>b[1]-a[1]);return `<button type="button" class="wcard ${c}" data-sp="${k}">
     <div class="wtop"><span>المصروفات</span><span class="spxw"><span class="spx" data-spx="${k}" role="button" aria-label="تصدير ${l}"><svg class="i"><use href="#i-dl"/></svg></span><span class="wic2">${ic}</span></span></div><b class="wname">${l.replace(/^مصروفات /,'')}</b>
     <div class="wbal"><small>المتبقي · ${esc(RG().label)}</small>${cur$(p.rem-(p.pendT||0))}<small>${k==='br'?'من نقد الفروع':src.length?'من '+src.slice(0,3).map(([s])=>esc(spSrcL(s).replace('تحويل ',''))).join(' + '):'ما فيه إيرادات بعد'}${p.open?' · رصيد سابق '+fm(p.open):''}</small></div>
     <div class="wmini"><span>${k==='br'?'النقد':'الإيرادات'}<b class="n">${fm(p.inn)}</b></span><span>المصروف<b class="n">${fm(p.out)}</b></span><span>المتبقي<b class="n">${fm(p.rem-(p.pendT||0))}</b></span></div>${p.pendT?`<div class="sppend" role="button" data-sprsv="${p.pot}"><span>🔒 محجوز لسداد بانتظار التحويل (${p.pend.length})<small style="display:block;opacity:.85">${[...new Set(p.pend.map(resTxt))].join('، ')}</small></span><b class="n">${fm(p.pendT)} ر.س ›</b></div>`:''}${spBudBar(k,1)}</button>`}).join('')}</div>`;
};
function spSrcList(p){const RB=p.pot?spResBy(p.pot):{};const ks=[...new Set([...Object.keys(p.src),...Object.keys(p.bal||{}),...Object.keys(RB).filter(k=>k!=='_')])].filter(k=>SPN(p.src[k])||SPN((p.bal||{})[k])||SPN((p.sout||{})[k]));if(!ks.length)return '';
  return `<div class="card"><header><h3>المصادر</h3><small>الوارد · المصروف · المتبقي</small></header><div class="sprows">${ks.map(k=>`<div class="sprow" style="--c:${SRC_C(k)}"><span class="sric sm">${SRC_I(k)}</span><span class="spt"><b>${esc(spSrcL(k))}</b><small>وارد ${fm(p.src[k]||0)} · مصروف ${fm((p.sout||{})[k]||0)}${RB[k]?` · <b style="color:var(--warn,#b26a00)">🔒 محجوز ${fm(RB[k])}</b>`:''}</small></span><span class="wcol"><b class="n ${SPN(p.bal[k])-(RB[k]||0)<-0.009?'bad':'good'}">${fm(r2s((p.bal[k]||0)-(RB[k]||0)))}</b><small>متبقي</small></span></div>`).join('')}${RB._?`<div class="sprow"><span class="sric sm">🔒</span><span class="spt"><b>محجوز بدون مصدر</b><small>افتح السداد واختر المصدر</small></span><span class="wcol"><b class="n">${fm(RB._)}</b><small>محجوز</small></span></div>`:''}</div></div>`}
const dl2=d=>{const x=new Date(d+'T00:00');return isNaN(x)?d:WD[x.getDay()]+' '+x.getDate()+' '+MONTHS[x.getMonth()]};
function spMoveRow(r){const out=r.dir==='out';const who=r.pot==='pay'?(stOf(r.stId)||{}).name:r.pot==='fixed'?(fxOf(r.fxId)||{}).name:r.coId?(coOf(r.coId)||{}).name:'';
  const t=out?[r.desc||who||'مصروف',r.desc&&who?who:'',r.invNo?'فاتورة '+r.invNo:'',SPN(r.vat)?'ضريبة '+fm(r.vat):''].filter(Boolean).join(' · ')+(r.paySrc&&Object.keys(r.paySrc).length?' — من '+Object.entries(r.paySrc).map(([k,v])=>spSrcL(k).replace('تحويل ','')+(Object.keys(r.paySrc).length>1?' '+fm(v):'')).join(' + '):''):(r.ret?'↩️ إرجاع إلى '+spSrcL(r.src).replace('تحويل ',''):spSrcL(r.src))+(r.grp?' (تقسيم)':'');
  const ed=!r.auto&&(canEd('spend')||r.by===ME.username);
  return `<${ed?'button type="button"':'div'} class="spmv ${out||r.ret?'out':'in'}${isPend(r)?' pendx':''}" ${ed?(r.ret?`data-spret="${esc(r.id)}"`:`data-spe="${esc(r.id)}"`):''}><span class="spic">${isPend(r)?'⏳':r.ret?'↩':out?'−':'+'}</span><span class="spt"><b>${esc(t)}</b><small>${esc(dl2(r.date))}${r.paidOn&&r.paidOn!==r.date?' · حُوّل '+esc(dl2(r.paidOn)):''}${r.note&&!r.auto?' · '+esc(r.note):''}${r.by?' · '+esc(nameOf(r.by)):''}</small>${isPend(r)?`<em class="pendt">🔒 محجوز من ${esc(resTxt(r))} — بانتظار التحويل${canEd('spend')?` <span class="costb" role="button" data-xfer="${esc(r.id)}">✓ تم التحويل</span>`:''}</em>`:''}</span><b class="n">${fm(r.amt)}</b></${ed?'button':'div'}>`}
function spDetail(k,opt={}){const P=POTS.find(p=>p[0]===k);const p=spPot(k);
  const head=(opt.my?'':`<div style="display:flex;justify-content:space-between;gap:8px"><button type="button" class="btn sm" data-spback>‹ المصروفات</button><span style="display:flex;gap:6px"><button type="button" class="btn sm" data-copyrep="spend" aria-label="نسخ">📋 نسخ</button><button type="button" class="btn sm pri" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير تقرير البطاقة</button></span></div>`)+`${rgChip()}
   <div class="wcard ${P[3]} big"><div class="wtop"><span>${P[1]}</span><span class="wic2">${P[2]}</span></div><div class="wbal"><small>المتبقي</small>${cur$(p.rem-(p.pendT||0))}${p.open?`<small>رصيد سابق ${fm(p.open)} ر.س</small>`:''}</div>${spTrip(p)}${spBudBar(k)}</div>${k==='wh'?whAdminBox():''}`;
  if(k==='br'){const rows=spDaysR().filter(d=>p.by[d.branch]).flatMap(d=>expRowsOf(d).filter(e=>e.c!=='wh'&&e.c!=='pd').map(e=>({d,e}))).sort((a,b)=>String(b.d.date).localeCompare(a.d.date));const cl=c=>(EXC.find(x=>x[0]===c)||[])[2]||c;
    return head+`<div class="wvsrcs">${Object.entries(p.by).map(([b,x])=>`<div class="wvsrc"><div class="wsh" style="cursor:default"><span class="wic">🏪</span><span class="wst"><b>فرع ${esc(b)}</b><small>نقد ${fm(x.cash)} · غاز ${fm(x.gas)} · بنزين ${fm(x.fuel)} · أخرى ${fm(x.other)}${brPdOn()&&x.pd>0.009?` · سحبيات الشركاء ${fm(x.pd)}`:''}</small></span><span class="wcol"><b class="n">${fm(x.gas+x.fuel+x.other)}</b><small>مصروف</small></span><span class="wcol"><b class="n good">${fm(x.rem)}</b><small>متبقي</small></span></div></div>`).join('')}</div>
     <div class="card"><header><h3>مصروفات الفروع بالتفصيل</h3><small>${rows.length} بند</small></header><div class="wdays">${rows.map(({d,e})=>`<div><span>${esc(d.branch)} · ${esc(dl2(d.date))}<small> — ${esc(cl(e.c))}${e.n?' · '+esc(e.n):''}</small></span><b class="n">${fm(e.a)}</b></div>`).join('')||'<div class="empty">ما فيه مصروفات هالشهر</div>'}</div></div>`}
  const acts=`<div class="spacts">${canEd('spend')?`<button type="button" class="btn" data-spin="${k}">＋ إضافة إيراد</button>`:''}${isAdmin()&&k!=='br'?`<button type="button" class="btn" data-spretf="${k}">↩️ إرجاع للمحفظة</button>`:''}${k==='wh'&&!(isPartner()&&!canEd('spend'))?`<button type="button" class="btn pri" data-spout="wh">− صرف من العهدة</button>`:''}${k==='dly'&&canEd('spend')?`<button type="button" class="btn pri" data-spout="dly">− مصروف يومي</button>`:''}</div>`;
  let items='';
  if(k==='fixed'){const all=(A.fixedExp||[]);const pinned=pickOn('fixed')||all.some(f=>f.pin);const L0=pinned?all.filter(f=>{const pd=fxPaid(f);return f.pin||(pd>0&&pd<SPN(f.amount))}):all;const hid=all.length-L0.length;
    items=`<div class="card"><header><h3>${pinned?'مصروفاتي الثابتة':'اختر المصروف للسداد'}</h3><span style="display:flex;gap:6px">${canEd('spend')&&all.length?`<button type="button" class="btn sm" data-fxpick>⚙️ اختر</button>`:''}<a class="btn sm" href="#fixedexp">إدارة القائمة</a></span></header>${!pinned&&all.length>6&&canEd('spend')?`<p class="hint" style="margin:8px 14px">القائمة طويلة؟ اضغط «اختر» وحدد اللي تسددها من هنا — الباقي يختفي.</p>`:''}<div class="sprows">${L0.map(f=>{const pd=fxPaid(f),rm=r2s(SPN(f.amount)-pd);return `<button type="button" class="sprow" data-spout="fixed" data-ref="${esc(f.id)}"><span class="spt"><b>${esc(f.name)}</b><small>${fm(f.amount)} ر.س${f.taxable?' · خاضع للضريبة':''}</small></span><span class="wcol"><b class="n ${rm>0?'warn':'good'}">${rm>0?fm(rm):'✓'}</b><small>${rm>0?'متبقي':'مسدد'}</small></span></button>`}).join('')||(pinned?'<div class="empty">ما اخترت أي مصروف — اضغط «اختر»</div>':'<div class="empty">ما فيه مصروفات ثابتة — أضفها من المزيد</div>')}</div>${hid>0?`<button type="button" class="ivstm" style="margin-top:10px" data-fxpick>${hid} مصروف مخفي — عرض / اختيار</button>`:''}</div>`}
  if(k==='pay'){const all=(A.staff||[]).filter(isWorking).map(s=>({s,x:salOf(s)})).sort((a,b)=>(a.x.rem<=0)-(b.x.rem<=0)||String(a.s.name).localeCompare(b.s.name,'ar'));const due=all.reduce((a,o)=>a+o.x.due,0),rem=all.reduce((a,o)=>a+Math.max(0,o.x.rem),0);
    const pinned=pickOn('pay')||all.some(o=>o.s.payPin);const L0=pinned?all.filter(o=>o.s.payPin||(o.x.paid>0&&o.x.rem>0)):all;const hid=all.length-L0.length;
    items=`<div class="card"><header><h3>${pinned?'موظفيني':'اختر الموظف للصرف'}</h3>${canEd('spend')?`<button type="button" class="btn sm" data-stpick>⚙️ اختر الموظفين</button>`:''}</header><p class="hint" style="margin:8px 14px">المستحق ${fm(due)} · المتبقي ${fm(rem)}${pinned?' — لكل الموظفين':''}</p>${!pinned&&all.length>6&&canEd('spend')?`<p class="hint" style="margin:0 14px 8px">القائمة طويلة؟ اضغط «اختر الموظفين» وحدد اللي تصرف رواتبهم من هنا — الباقي يختفي.</p>`:''}<div class="sprows">${L0.map(({s,x})=>`<button type="button" class="sprow" data-spout="pay" data-ref="${esc(s.id)}"><span class="spt"><b>${esc(s.name)}</b><small>راتب ${fm(x.basic)} · ${x.days}/${x.n} يوم${x.ot?' · إضافي '+fm(x.ot):''}${x.ded?' · حسم '+fm(x.ded):''}</small></span><span class="wcol"><b class="n ${x.rem>0?'warn':'good'}">${x.rem>0?fm(x.rem):'✓'}</b><small>${x.rem>0?'متبقي له':'مصروف'}</small></span></button>`).join('')||(pinned?'<div class="empty">ما اخترت أي موظف — اضغط «اختر الموظفين»</div>':'<div class="empty">ما فيه موظفين — أضفهم من المزيد ← الموظفين والرواتب</div>')}</div>${hid>0?`<button type="button" class="ivstm" style="margin-top:10px" data-stpick>${hid} موظف مخفي — عرض / اختيار</button>`:''}</div>`}
  if(k==='co'){const all=(A.companies||[]);const pinned=pickOn('co')||all.some(c=>c.pin);const act=c=>coLedger(c.id).due>0||coPaid(c).co>0;
    const L0=pinned?all.filter(c=>c.pin||act(c)):all;const hid=all.length-L0.length;
    items=`<div class="card"><header><h3>${pinned?'شركاتي':'اختر الشركة للصرف'}</h3>${canEd('spend')?`<button type="button" class="btn sm" data-copick>⚙️ اختر الشركات</button>`:''}</header>${!pinned&&all.length>4&&canEd('spend')?`<p class="hint" style="margin:8px 14px">القائمة طويلة؟ اضغط «اختر الشركات» وحدد اللي تتعامل معها — الباقي يختفي من هنا.</p>`:''}<div class="sprows">${L0.map(c=>{const x=coPaid(c);return `<button type="button" class="sprow" data-spout="co" data-ref="${esc(c.id)}"><span class="spt"><b>${esc(c.name)}</b><small>${esc(c.supply||'')}${c.vatNo?' · ض '+esc(c.vatNo):''}</small><span class="cochips"><span class="costb" data-addinv="${esc(c.id)}" role="button">＋ فاتورة</span>${can('costmt')?`<span class="costb" data-cost="${esc(c.id)}" role="button">📄 كشف</span>`:''}</span></span><span class="wcol"><b class="n ${coLedger(c.id).due>0?'warn':''}">${coLedger(c.id).due>0?fm(coLedger(c.id).due):fm(x.co)}</b><small>${coLedger(c.id).due>0?'مستحق من الفواتير':'مصروف هالشهر'}</small></span></button>`}).join('')||(pinned?'<div class="empty">ما اخترت أي شركة — اضغط «اختر الشركات»</div>':'<div class="empty">ما فيه شركات — أضفها من المزيد ← الشركات</div>')}</div>${hid>0?`<button type="button" class="ivstm" style="margin-top:10px" data-copick>${hid} شركة مخفية — عرض / اختيار</button>`:''}</div><a class="btn" href="#invoices" style="width:100%;justify-content:center;margin-bottom:12px">📑 فواتير الشركات المسجلة</a>`}
  const mv=p.moves;return head+(typeof spDueStrip==='function'?spDueStrip(k):'')+acts+(k==='wh'&&p.vat?`<p class="hint">ضريبة المشتريات المسجلة: <b class="n">${fm(p.vat)}</b> ر.س</p>`:'')+spSrcList(p)+items+
   `<div class="card"><header><h3>الحركات</h3><small>${mv.length} حركة</small></header><div class="spmvs">${mv.map(spMoveRow).join('')||'<div class="empty">ما فيه حركات هالشهر</div>'}</div></div>`}
/* ---- forms ---- */
/* all-time balance of a pot (not limited to the viewed range) — the real money left in it */
function spBalAll(pot,skip){const L0=(A.spend||[]).filter(r=>r.pot===pot&&(r.dir==='in'||r.dir==='out')&&!isPend(r)&&!(skip&&skip.has(r.id)));const bal={};let rem=0;
  L0.forEach(r=>{const v=SPN(r.amt);if(r.dir==='in'){rem+=v;bal[r.src]=(bal[r.src]||0)+v}else{rem-=v;Object.entries(r.paySrc||{}).forEach(([k,x])=>bal[k]=(bal[k]||0)-SPN(x))}});
  /* the warehouse also receives cash straight from the branch slips */
  if(pot==='wh')(A.days||[]).forEach(d=>{const w=whXfer(d);if(!w)return;rem+=w;const k='daily:'+d.branch;bal[k]=(bal[k]||0)+w});
  Object.keys(bal).forEach(k=>bal[k]=r2s(bal[k]));return {rem:r2s(rem),bal}}
/* where money can come from when a card is short */
function spWhere(pot){const P=POTS.find(p=>p[0]===pot)||[];if(!canEd('spend'))return pot==='wh'?'اطلب من المدير يضيف إيراد لعهدة المستودع.':'اطلب من المدير يضيف إيراد لـ'+(P[1]||'البطاقة')+'.';
  const av=Object.entries(srcAvail()).filter(([,v])=>v>0.009).sort((a,b)=>b[1]-a[1]);
  return av.length?'تقدر تضيف إيراد للبطاقة من: '+av.map(([k,v])=>spSrcL(k).replace('تحويل ','')+' '+fm(v)).join('، '):'ولا فيه رصيد متاح في أي مصدر (نقد/بنوك/مدى) حالياً.'}
/* money already promised from a card by payments marked «أحوّله بعدين» — it is not free to spend again */
/* where each «بعدين» payment is reserved from: {source: amount}; old ones with no source go under '_' */
function spResBy(pot,skipId){const o={};(A.spend||[]).filter(r=>r.pot===pot&&isPend(r)&&r.id!==skipId).forEach(r=>{const rs=r.resSrc&&Object.keys(r.resSrc).length?r.resSrc:{_:SPN(r.amt)};Object.entries(rs).forEach(([k,v])=>o[k]=r2s((o[k]||0)+SPN(v)))});return o}
const resTxt=r=>r&&r.resSrc&&Object.keys(r.resSrc).length?Object.entries(r.resSrc).map(([k,v])=>spSrcL(k).replace('تحويل ','')+(Object.keys(r.resSrc).length>1?' '+fm(v):'')).join(' + '):'غير محدد';
function spPendSum(pot,skipId){return r2s((A.spend||[]).filter(r=>r.pot===pot&&isPend(r)&&r.id!==skipId).reduce((a,r)=>a+SPN(r.amt),0))}
function spCheckRes(pot,amt,old,skipId,extra){const bal=r2s(spBalAll(pot).rem+(old||0)+(extra||0)),pd=spPendSum(pot,skipId),av=r2s(bal-pd);if(SPN(amt)<=av+0.001)return '';
  return pd>0.009?`مرفوض — رصيد البطاقة ${fm(bal)} ر.س، منها ${fm(pd)} محجوزة لسدادات «أحوّله بعدين» — المتاح ${fm(Math.max(0,av))} ر.س بس. ${spWhere(pot)}`:`مرفوض — رصيد البطاقة ${fm(Math.max(0,av))} ر.س ما يكفي. ${spWhere(pot)}`}
function spCheck(pot,amt,old){const av=r2s(spBalAll(pot).rem+(old||0));return SPN(amt)>av+0.001?`مرفوض — رصيد البطاقة ${fm(Math.max(0,av))} ر.س ما يكفي. ${spWhere(pot)}`:''}
/* the same expense must never be paid twice (from two cards or twice in one) */
function spDup(pot,o,ref,r){const id=r&&r.id,amt=SPN(o.amt),old=r?SPN(r.amt):0;
  if(pot==='fixed'){const f=fxOf(ref);if(!f)return '';const ym=String(o.date||VM).slice(0,7);const paid=(A.spend||[]).filter(x=>x.pot==='fixed'&&x.dir==='out'&&x.fxId===f.id&&x.id!==id&&String(x.date).startsWith(ym)).reduce((a,x)=>a+SPN(x.amt),0);
    const rm=r2s(SPN(f.amount)-paid);return amt>rm+0.009?(rm<=0.009?`${f.name} مسدد بالكامل لشهر ${ym} — ما ينصرف مرتين`:`${f.name}: المتبقي لشهر ${ym} ${fm(rm)} ر.س بس (المسدد ${fm(paid)})`):''}
  if(pot==='pay'){const s=stOf(ref);if(!s)return '';const x=salOf(s);const rm=r2s(x.rem+old);return amt>rm+0.009?(rm<=0.009?`راتب ${s.name} مصروف بالكامل — ما ينصرف مرتين`:`المتبقي لـ ${s.name} ${fm(rm)} ر.س بس`):''}
  const coId=pot==='co'?ref:((A.companies||[]).find(x=>x.name===o.coName)||{}).id;const inv=String(o.invNo||'').trim();
  if(coId&&inv){const same=(A.spend||[]).find(x=>x.id!==id&&x.coId===coId&&String(x.invNo||'').trim()===inv&&((x.dir==='out'&&(x.pot==='wh'||x.pot==='co'||x.pot==='dly'))||((pot==='wh'||pot==='dly')&&x.pot==='coinv')));
    if(same)return same.pot==='coinv'?`الفاتورة #${inv} مسجلة على الشركة كمستحق — سدادها من المدير، ما تنصرف من العهدة`:`الفاتورة #${inv} انصرفت قبل من ${(POTS.find(p=>p[0]===same.pot)||[])[1]||''} بتاريخ ${same.date} — ما تنصرف مرتين`}
  if(pot==='co'&&coId){const LD=coLedger(coId);if(LD.bills.length&&!inv){const due=r2s(LD.due+old);if(amt>due+0.009)return due<=0.009?'كل فواتير الشركة مسددة — ما فيه مستحق':`المستحق على الشركة ${fm(due)} ر.س بس`}}
  return ''}
const spSplitSrcs=()=>spSrcs().filter(x=>x[0]!=='other');
/* what is actually available in each payment source (cumulative to the end of the viewed month) */
function srcAvail(skip){const end=RG().to,brs=myBranches();const av={};spSplitSrcs().forEach(([k])=>av[k]=0);const add=(k,v)=>{if(k in av)av[k]+=v};
  (A.days||[]).filter(d=>String(d.date)<=end&&brs.includes(d.branch)).forEach(d=>{const r=adjRow(d);
    if(d.received)add('cash',d.recvAmt!=null?SPN(d.recvAmt):dayRem(d));
    Object.entries(r.bank||{}).forEach(([b,v])=>add('bank:'+b,SPN(v)));
    const m=SPN(r.mada),md=SPN(r.madaDriver),f=m+md?cardFees({cardFees:A.cardFees||[]},d,m+md):0;add('mada',m+md-f)});
  (A.spend||[]).filter(x=>x.dir==='in'&&String(x.date)<=end&&!(skip&&skip.has(x.id))).forEach(x=>add(wSrc(x),-SPN(x.amt)));
  /* partner repaid a debt in cash or by transfer: the money is back in that source */
  (A.spend||[]).filter(x=>x.pot==='pdpay'&&x.src&&x.src!=='offset'&&String(x.date)<=end&&!(skip&&skip.has(x.id))).forEach(x=>add(x.src,SPN(x.amt)));
  Object.keys(av).forEach(k=>av[k]=r2s(av[k]));return av}
/* source picker shared by income + spend forms */
function srcRowsHtml(list,pre,avail){return `<div class="srlist">${list.map(([k,l])=>`<div class="srow ${pre[k]!=null&&pre[k]!==0?'on':''}" data-s="${esc(k)}" ${avail?`data-avn="${SPN(avail[k])}"`:''} style="--c:${SRC_C(k)}"><button type="button" class="srhit" aria-pressed="${!!pre[k]}"><span class="sric">${SRC_I(k)}</span><span class="srl"><b>${esc(l)}</b><small>${avail?'المتاح '+fm(avail[k]||0):''}</small></span><span class="srck">✓</span></button><input type="number" inputmode="decimal" min="0" step="any" placeholder="المبلغ" value="${pre[k]||''}" aria-label="مبلغ ${esc(l)}"></div>`).join('')}</div>`}
const srcRows=()=>[...document.querySelectorAll('#mf .srow')];
const srcRead=()=>srcRows().filter(x=>x.classList.contains('on')).map(x=>({k:x.dataset.s,v:SPN(x.querySelector('input').value)}));
function srcBind(upd0,target){/* one source chosen: its amount is the total, so its own box hides */
  const upd=()=>{if(target){const on=srcRows().filter(x=>x.classList.contains('on'));const L=document.querySelector('#mf .srlist');if(L)L.classList.toggle('srone',on.length===1);if(on.length===1){const t=target();if(t)on[0].querySelector('input').value=r2s(t)}}upd0()};
  srcRows().forEach(x=>{x.querySelector('.srhit').onclick=()=>{const on=!x.classList.contains('on');x.classList.toggle('on',on);x.querySelector('.srhit').setAttribute('aria-pressed',on);const inp=x.querySelector('input');
   if(on){const t=target?target():0;if(t&&!inp.value){const left=r2s(t-srcRead().reduce((a,y)=>a+y.v,0));const av=x.dataset.avn!=null?SPN(x.dataset.avn):Infinity;const v=Math.min(left,av);if(v>0)inp.value=r2s(v)}setTimeout(()=>{if(inp.offsetParent)inp.focus()},60)}else inp.value='';upd()};x.querySelector('input').oninput=upd});upd()}
function spInForm(pot,id){if(!canEd('spend')||!guard())return;const r=id?(A.spend||[]).find(x=>x.id===id):null;const P=POTS.find(p=>p[0]===pot);
  const grp=r?(r.grp?(A.spend||[]).filter(x=>x.grp===r.grp):[r]):[];const SS=spSplitSrcs();const AV=srcAvail(new Set(grp.map(x=>x.id)));const pre={};grp.forEach(g=>pre[g.src]=(pre[g.src]||0)+SPN(g.amt));
  $('#ovl').innerHTML=`<div class="ov" id="ov"><form class="modal" id="mf" novalidate><header><h3>${esc((r?'تعديل إيراد — ':'إيراد لـ ')+P[1])}</h3><button type="button" class="ib" style="display:grid" id="mx" aria-label="إغلاق"><svg class="i"><use href="#i-x"/></svg></button></header>
   <div class="mb"><div class="srtot"><small>إجمالي الإيراد</small><div><b class="n" id="srT">0</b><small>ر.س</small></div><div class="srbar" id="srB"></div><span id="srN">اختر مصدر أو أكثر — وتقدر تقسم المبلغ بينهم</span></div>
    ${srcRowsHtml(SS,pre,AV)}
    <div class="fl"><label for="srD">التاريخ *</label><input type="date" id="srD" value="${esc(r?r.date:defDate())}"></div>
    <div class="fl w"><label for="srNo">ملاحظة</label><input type="text" id="srNo" value="${esc(r&&r.note||'')}"></div>
    <div class="hint" id="merr" hidden style="color:var(--bad)"></div></div>
   <footer><button class="btn pri" type="submit">حفظ</button><button class="btn" type="button" id="mc">إلغاء</button>${r&&canDel()?'<button class="btn del" type="button" id="md">حذف</button>':''}</footer></form></div>`;
  const close=()=>$('#ovl').innerHTML='';$('#mx').onclick=$('#mc').onclick=close;$('#ov').onclick=e=>{if(e.target.id==='ov')close()};
  const rows=srcRows;
  const upd=()=>{const on=rows().filter(x=>x.classList.contains('on')).map(x=>({k:x.dataset.s,v:SPN(x.querySelector('input').value)}));const t=on.reduce((a,x)=>a+x.v,0);
    $('#srT').textContent=fm(t);$('#srB').innerHTML=on.filter(x=>x.v>0).map(x=>`<i style="flex:${x.v};background:${SRC_C(x.k)}"></i>`).join('');
    $('#srN').textContent=!on.length?'اختر مصدر أو أكثر — وتقدر تقسم المبلغ بينهم':on.length===1?'من '+spSrcL(on[0].k):'مقسّم على '+on.length+' مصادر: '+on.map(x=>spSrcL(x.k).replace('تحويل ','')+(x.v?' '+fm(x.v):'')).join(' + ');
    rows().forEach(x=>{const v=SPN(x.querySelector('input').value),av=SPN(AV[x.dataset.s]),on=x.classList.contains('on'),over=on&&v>av+0.001;x.classList.toggle('over',over);
      x.querySelector('small').textContent=over?'غير متوفر — المتاح '+fm(av):'المتاح '+fm(av)+(on&&t&&v?' · '+fm(v/t*100,0)+'% من الإجمالي':'')})};
  srcBind(upd);
  $('#mf').onsubmit=e=>{e.preventDefault();if(!guard())return;const on=rows().filter(x=>x.classList.contains('on')).map(x=>({k:x.dataset.s,v:SPN(x.querySelector('input').value)})).filter(x=>x.v>0);
    const err=m=>{const b=$('#merr');b.hidden=false;b.textContent=m};const date=$('#srD').value;
    if(!on.length)return err('اختر مصدر واكتب المبلغ');{const bad=on.find(x=>x.v>SPN(AV[x.k])+0.001);if(bad)return err(`المبلغ غير متوفر — المتاح في ${spSrcL(bad.k)} ${fm(AV[bad.k])} ر.س بس`)}if(!date)return err('اختر التاريخ');
    {const ng=on.map(x=>({id:'_n',pot,dir:'in',src:x.k,amt:x.v}));const e2=spInGuard(pot,grp,ng);if(e2)return err(e2)}
    {const lk=lockMsg(date,r&&r.date);if(lk)return err(lk)}
    {const sb=$('#mf button[type=submit]');if(!r&&!sb.dataset.ok){const d=on.find(x=>(A.spend||[]).some(y=>y.pot===pot&&y.dir==='in'&&y.src===x.k&&Math.abs(SPN(y.amt)-x.v)<0.01&&y.date===date));if(d){sb.dataset.ok=1;sb.textContent='احفظه';return err(`⚠️ فيه إيراد ${fm(d.v)} من ${spSrcL(d.k)} لنفس البطاقة بنفس اليوم — إذا مو مكرر اضغط «احفظه» مرة ثانية`)}}}
    if(r){const ids=new Set(grp.map(x=>x.id));A.spend=A.spend.filter(x=>!ids.has(x.id))}
    const g=on.length>1?uid('sg'):null,note=$('#srNo').value.trim();const tot=on.reduce((a,x)=>a+x.v,0);
    on.forEach((x,i)=>A.spend.push({id:r&&!i&&!g?r.id:uid('sp'),pot,dir:'in',src:x.k,amt:x.v,date,note,...(pot==='wh'?{whNeed:1}:{}),...(g?{grp:g}:{}),by:r?r.by:ME.username,at:r?r.at:new Date().toISOString(),...(r?{edited:ME.username}:{})}));
    audit(r?'تعديل':'إضافة','المصروفات',P[1]+' إيراد '+fm(tot)+(g?' (مقسّم)':''));close();commit('تم الحفظ','spend')};
  if($('#md'))$('#md').onclick=()=>{const b=$('#md');if(b.dataset.c){if(!guard())return;{const e2=spInGuard(pot,grp,[]);if(e2){const m=$('#merr');m.hidden=false;m.textContent=e2;return}}const ids=new Set(grp.map(x=>x.id));A.spend=A.spend.filter(x=>!ids.has(x.id));audit('حذف','المصروفات',P[1]+' إيراد');close();commit('تم الحذف','spend')}else{b.dataset.c=1;b.textContent='تأكيد الحذف'}};
  if(!r)setTimeout(()=>{const f=rows()[0];if(f&&!grp.length)f.querySelector('.srhit').focus()},30)}
/* editing or deleting income must not leave money already spent without a source */
function spInGuard(pot,grp,ng){const skip=new Set(grp.map(x=>x.id));const b=spBalAll(pot,skip);let rem=b.rem;const bal={...b.bal};ng.forEach(x=>{rem+=x.amt;bal[x.src]=(bal[x.src]||0)+x.amt});
  if(rem<-0.009)return `ما ينفع — انصرف من البطاقة ${fm(-rem+ng.reduce((a,x)=>a+x.amt,0))} ر.س من هالإيراد، والرصيد يصير بالسالب (${fm(rem)})`;
  const k=Object.keys(bal).find(k=>bal[k]<-0.009);return k?`ما ينفع — انصرف من ${spSrcL(k)} مبالغ أكثر من الإيراد بعد التعديل (العجز ${fm(-bal[k])})`:''}
function spDel(r){{const lk=lockMsg(r.date);if(lk)return toast(lk,5000)}A.spend=A.spend.filter(x=>x.id!==r.id);audit('حذف','المصروفات',(POTS.find(p=>p[0]===r.pot)||[])[1]+' '+fm(r.amt));commit('تم الحذف','spend')}
/* VAT on any invoice: included (15%) or not; included needs the supplier's VAT number */
const coVatKnown=id=>{const c=coOf(id);if(c&&c.vatNo)return c.vatNo;const b=(A.spend||[]).filter(r=>r.coId===id&&r.supVat).sort((a,b)=>String(b.at||'').localeCompare(a.at||''))[0];return b?b.supVat:''};
/* a purchase is entered like its invoice QR: seller, VAT no., date, total incl. VAT, VAT, invoice no.; a running cost (workers' dinner, repair labour) just needs what it was */
function spPurchFields(items){const gc=o=>((A.companies||[]).find(x=>x.name===o.coName)||{}).id,inv=o=>o.xk!=='op';return [
  {k:'xk',l:'نوع الصرف',t:'seg',w:1,req:1,o:()=>[['inv','🧾 فاتورة شراء'],['op','🔧 مصروف تشغيلي']]},
  {k:'coName',l:'الشركة (اسم البائع)',t:'sel',w:1,req:1,show:inv,o:()=>(A.companies||[]).map(c=>c.name)},
  {k:'supVat',l:'الرقم الضريبي للبائع',t:'text',w:1,show:o=>inv(o)&&o.vatMode!=='excl',valid:(v,o)=>!inv(o)||o.vatMode==='excl'?'':(!v&&!coVatKnown(gc(o))?'الرقم الضريبي مطلوب للفاتورة الشاملة للضريبة':v&&!VAT_NO_OK(v)?'الرقم الضريبي لازم 15 رقم يبدأ وينتهي بـ 3':'')},
  {k:'desc',l:'البيان — مثلاً عشاء العمال، أجور إصلاح',t:'text',req:1,w:1,show:o=>!inv(o),list:()=>items||[]},
  {k:'date',l:'التاريخ',t:'date',req:1},
  {k:'amt',l:'الإجمالي شامل الضريبة',t:'num',req:1},
  {k:'vatMode',l:'الضريبة',t:'seg',w:1,req:1,show:inv,o:()=>[['incl','شامل الضريبة 15%'],['excl','بدون ضريبة']]},
  {k:'vat',l:'مبلغ الضريبة — فاضي يتحسب 15% تلقائياً',t:'num',blank:1,show:o=>inv(o)&&o.vatMode!=='excl'},
  {k:'invNo',l:'رقم الفاتورة',t:'text',show:inv},
  {k:'ref',l:'الرقم المرجعي (من رمز QR — تلقائي)',t:'text',show:o=>!!o.ref},
  {k:'note',l:'ملاحظة',t:'text',w:1}]}
function spVatFields(getCoId){return [{k:'vatMode',l:'الضريبة',t:'seg',w:1,req:1,o:()=>[['incl','شامل الضريبة 15%'],['excl','غير شامل الضريبة']]},
  {k:'supVat',l:'الرقم الضريبي للمورد (15 رقم) — مطلوب للفاتورة الشاملة للضريبة',t:'text',w:1,req:1,show:o=>o.vatMode==='incl'&&!coVatKnown(getCoId(o)),valid:v=>VAT_NO_OK(v)?'':'الرقم الضريبي لازم 15 رقم يبدأ وينتهي بـ 3'}]}
function spVatApply(o,coId){const rate=spVat();if(o.vatMode==='incl'){o.vat=r2s(SPN(o.amt)*rate/(100+rate));if(!o.supVat)o.supVat=coVatKnown(coId)||null;
    const c=coOf(coId);if(c&&!c.vatNo&&o.supVat&&canCo()){c.vatNo=o.supVat;dirty.add('companies')}}else{o.vat=0;o.supVat=null}}
const spVatRow=r=>r&&r.vatMode?r.vatMode:(r&&SPN(r.vat)>0?'incl':'incl');
function spOutForm(pot,ref,id,opt={}){if(isPartner()&&!canEd('spend')){toast('صلاحيتك عرض فقط');return}const r=id?(A.spend||[]).find(x=>x.id===id):null;const inv=pot==='wh'&&(opt.inv||(r&&r.kind==='inv'));if(r)ref=r.stId||r.fxId||r.coId||ref;const P=POTS.find(p=>p[0]===pot);const old=r?SPN(r.amt):0;
  const vatOn=o=>{const c=coOf(o.coId);return pot==='fixed'?!!(fxOf(ref)||{}).taxable:!!(c&&c.vatNo)};
  const coSel={k:'coName',l:'الشركة',t:'sel',w:1,o:()=>(A.companies||[]).map(c=>c.name)};
  let fields=[],row={date:defDate()},hint='';
  if(pot==='wh'&&inv){fields=[{...coSel,l:'الشركة',req:1},{k:'invNo',l:'رقم الفاتورة',t:'text',req:1},{k:'amt',l:'مبلغ الفاتورة (شامل الضريبة)',t:'num',req:1},{k:'vat',l:'مبلغ الضريبة',t:'num',blank:1},{k:'desc',l:'الأصناف / البيان',t:'text',w:1,list:()=>L('warehouseItems')},{k:'date',l:'تاريخ الفاتورة',t:'date',req:1},{k:'note',l:'ملاحظة',t:'text',w:1}];
    hint=(A.companies||[]).length?`تنصرف من عهدة المستودع — المتاح: <b class="n">${fm(spBalAll('wh').rem+(r&&isPend(r)?0:old))}</b> ر.س. الضريبة لو تركتها فاضية تنحسب 15% تلقائياً إذا الشركة لها رقم ضريبي.`:'ما فيه شركات مسجلة — اطلب من المدير يضيفها من المزيد ← الشركات.'}
  else if(pot==='wh'){fields=spPurchFields(L('warehouseItems'));
    hint=`المتبقي في العهدة: <b class="n">${fm(spBalAll('wh').rem+(r&&isPend(r)?0:old))}</b> ر.س`}
  if(pot==='dly'){fields=spPurchFields([...new Set((A.spend||[]).filter(x=>x.pot==='dly'&&x.desc).map(x=>x.desc))].slice(0,40));
    hint=`رصيد البطاقة: <b class="n">${fm(spBalAll('dly').rem+(r&&isPend(r)?0:old))}</b> ر.س — ${impOn()?'الشركة مطلوبة في فاتورة الشراء بس، والمصروف التشغيلي ما يحتاجها. والفاتورة اللي فيها رقم ضريبي تدخل في إقرار الضريبة.':'الشركة اختيارية، والفاتورة اللي فيها رقم ضريبي تدخل في إقرار الضريبة.'}`}
  if(pot==='fixed'){const f=fxOf(ref);if(!f)return;const rm=r2s(SPN(f.amount)-fxPaid(f)+old);row.amt=Math.max(0,rm);
    fields=[{k:'amt',l:'المبلغ المسدد',t:'num',req:1},{k:'invNo',l:'رقم الفاتورة / المرجع',t:'text'},{k:'ref',l:'الرقم المرجعي (من رمز QR — تلقائي)',t:'text',show:o=>!!o.ref},{k:'date',l:'التاريخ',t:'date',req:1},{k:'note',l:'ملاحظة',t:'text',w:1}];
    hint=`<b>${esc(f.name)}</b> — المبلغ الشهري ${fm(f.amount)} · المتبقي ${fm(rm)} ر.س${f.taxable?`<br>خاضع للضريبة: ${esc(f.offName||'')} · ${esc(f.vatNo||'')}`:''}<br>رصيد البطاقة: ${fm(spBalAll('fixed').rem+(r&&isPend(r)?0:old))} ر.س`}
  if(pot==='pay'){const s=stOf(ref);if(!s)return;const x=salOf(s);row.amt=Math.max(0,r2s(x.rem+old));
    fields=[{k:'amt',l:'المبلغ المصروف',t:'num',req:1},{k:'date',l:'التاريخ',t:'date',req:1},{k:'note',l:'ملاحظة',t:'text',w:1}];
    hint=`<b>${esc(s.name)}</b>${s.title?' · '+esc(s.title):''}<div class="sphint"><span>الراتب الأساسي<b class="n">${fm(x.basic)}</b></span><span>أيام العمل<b class="n">${x.days}/${x.n}</b></span><span>الإضافي<b class="n">${fm(x.ot)}</b></span><span>الحسم<b class="n">${fm(x.ded)}</b></span><span>المستحق<b class="n">${fm(x.due)}</b></span><span>المصروف<b class="n">${fm(x.paid-old)}</b></span><span>المتبقي له<b class="n">${fm(x.rem+old)}</b></span></div>رصيد البطاقة: ${fm(spBalAll('pay').rem+(r&&isPend(r)?0:old))} ر.س`}
  if(pot==='co'){const c=coOf(ref);if(!c)return;const LD=coLedger(c.id);if(!r&&LD.due>0)row.amt=LD.due;fields=[{k:'invNo',l:'رقم الفاتورة',t:'text'},{k:'ref',l:'الرقم المرجعي (من رمز QR — تلقائي)',t:'text',show:o=>!!o.ref},{k:'amt',l:'المبلغ الإجمالي',t:'num',req:1},...spVatFields(()=>c.id),{k:'date',l:'التاريخ',t:'date',req:1},{k:'note',l:'ملاحظة',t:'text',w:1}];
    hint=`<b>${esc(c.name)}</b> · ${esc(c.supply||'')}${c.vatNo?' · الرقم الضريبي '+esc(c.vatNo):' · بدون رقم ضريبي'}<br>رصيد البطاقة: ${fm(spBalAll('co').rem+(r&&isPend(r)?0:old))} ر.س${LD.due>0?`<br><b>المستحق من الفواتير: ${fm(LD.due)} ر.س</b> — ${LD.bills.filter(b=>(LD.st[b.id]||{}).rem>0).map(b=>'#'+esc(b.invNo)+' ('+fm(LD.st[b.id].rem)+')').join('، ')}`:''}`}
  {const pdS=spPendSum(pot,id);if(pdS>0.009&&hint){const RB=spResBy(pot,id);hint+=`<div class="sprsv">🔒 محجوز لسداد بانتظار التحويل <b class="n">${fm(pdS)}</b> ر.س (${Object.entries(RB).map(([k,v])=>(k==='_'?'بدون مصدر':esc(spSrcL(k).replace('تحويل ','')))+' '+fm(v)).join('، ')})<br>المتاح للصرف: <b class="n">${fm(Math.max(0,r2s(spBalAll(pot).rem+(r&&!isPend(r)?old:0)-pdS)))}</b> ر.س</div>`}}
  if(!r&&SPN(row.amt)>0){const fr=(isAdmin()||canSpendAll())&&pot!=='br'?Object.values(srcAvail()).reduce((a,v)=>a+Math.max(0,SPN(v)),0):0;const avT=Math.max(0,r2s(spBalAll(pot).rem-spPendSum(pot)+fr));if(SPN(row.amt)>avT)row.amt=avT||''}
  const XF=pot==='pay'||pot==='fixed'||pot==='co';if(XF){const di=fields.findIndex(f=>f.k==='date');fields.splice(di+1,0,{k:'xfer',l:'التحويل',t:'seg',w:1,req:1,o:()=>[['now','✅ حوّلته الحين'],['later','⏳ أحوّله بعدين']]});row.xfer=r&&isPend(r)?'later':'now'}
  const PB=spBalAll(pot),avail={...(PB.bal||{})},pre={...(r&&r.paySrc||{})};Object.entries(pre).forEach(([k,v])=>avail[k]=(avail[k]||0)+SPN(v));
  {const RB=spResBy(pot,r&&r.id);Object.entries(RB).forEach(([k,v])=>{if(k!=='_'&&avail[k]!=null)avail[k]=r2s(avail[k]-v)});if(r&&isPend(r)&&r.resSrc)Object.assign(pre,r.resSrc)}
  /* pay directly: money still sitting in the source (not yet moved to this card) can be used; the move is recorded automatically on save */
  const cardAv={...avail},DIRECT=(isAdmin()||canSpendAll())&&pot!=='br';let freeT=0;
  if(DIRECT){const fa=srcAvail();spSplitSrcs().forEach(([k])=>{const f=Math.max(0,r2s(SPN(fa[k])));if(f>0.009){avail[k]=r2s((avail[k]||0)+f);freeT+=f}})}
  if(DIRECT&&freeT>0.009)hint+=`<div class="sprsv dpay">💡 تقدر تدفع مباشرة من النقد أو البنوك — المبلغ ينتقل للبطاقة تلقائياً وقت الحفظ</div>`;
  const isLater=()=>{const g=document.querySelector('#mf .seg[data-k="xfer"]');return !!g&&g.dataset.v==='later'};
  const plist=Object.keys(avail).filter(k=>avail[k]>0.001||pre[k]).map(k=>[k,spSrcL(k)]);if(!r&&plist.length===1)pre[plist[0][0]]='';
  const payChk=v=>{const on=srcRead().filter(x=>x.v>0);if(!plist.length)return 'مرفوض — ما فيه رصيد في البطاقة. '+spWhere(pot);if(!on.length)return 'اختر مصدر الدفع واكتب مبلغه';const t=r2s(on.reduce((a,x)=>a+x.v,0));
    if(Math.abs(t-SPN(v))>0.009)return `مجموع مصادر الدفع ${fm(t)} لازم يساوي المبلغ ${fm(v)}`;const AV=isLater()?cardAv:avail;const bad=on.find(x=>x.v>SPN(AV[x.k])+0.001);return bad?`المتاح في ${spSrcL(bad.k)} ${fm(AV[bad.k]||0)} ر.س بس — اختر مصدر ثاني أو قسّم المبلغ`:''};
  const oldPaid=r&&!isPend(r)?old:0;fields.find(f=>f.k==='amt').valid=(v,o)=>SPN(v)>0?(spDup(pot,{...o,amt:v},ref,r)||(spCheckRes(pot,v,oldPaid,r&&r.id,isLater()?0:freeT)||payChk(v))):'اكتب المبلغ';
  if(r){Object.assign(row,r);if(r.coId)row.coName=(coOf(r.coId)||{}).name||''}
  if(fields.some(f=>f.k==='vatMode')&&!row.vatMode)row.vatMode=r?spVatRow(r):'incl';
  if(!r&&opt.pre)Object.assign(row,opt.pre);
  if((pot==='wh'||pot==='dly')&&!row.xk)row.xk=r?(r.xk||(r.coId?'inv':'op')):(opt.pre&&opt.pre.desc&&!opt.pre.coName?'op':'inv');
  openForm({title:inv?(r?'تعديل فاتورة':'فاتورة شركة جديدة'):(r?'تعديل — ':'')+P[1],fields,row,hint,ask:o=>r?'':spSoftDup(pot,o,ref),
   onSave:o=>{const vIn=SPN(o.vat);if(pot==='wh'||pot==='dly'){if(o.xk==='op'){o.coName='';o.vatMode='excl';o.supVat=null;o.invNo='';o.vat=0}else if(!o.desc)o.desc=o.coName||''}
     if(pot==='dly'){const c=(A.companies||[]).find(x=>x.name===o.coName);o.coId=c?c.id:null}if(pot==='wh'){const c=(A.companies||[]).find(x=>x.name===o.coName);o.coId=c?c.id:null;if(inv){o.kind='inv';if(!o.desc)o.desc='فاتورة '+(c?c.name:'')}}delete o.coName;
     if(pot==='fixed'){o.fxId=ref;o.fund=(fxOf(ref)||{}).fund||null}if(pot==='pay')o.stId=ref;if(pot==='co'){o.coId=ref;const ch=[...document.querySelectorAll('#mf .cobl input:checked')].map(i=>i.value);o.bills=ch.length?ch:null}
     if(o.xfer==='later'){o.pend=1;o.paySrc={};o.resSrc=Object.fromEntries(srcRead().filter(x=>x.v>0).map(x=>[x.k,x.v]));delete o.paidOn}else{o.paySrc=Object.fromEntries(srcRead().filter(x=>x.v>0).map(x=>[x.k,x.v]));if(r&&isPend(r))o.paidOn=todayIso();o.pend=null;o.resSrc=null}delete o.xfer;
     if(o.vatMode)spVatApply(o,o.coId);else if((o.vat==null||o.vat==='')&&vatOn(o))o.vat=r2s(SPN(o.amt)*spVat()/(100+spVat()));if(o.vatMode==='incl'&&vIn>0)o.vat=r2s(vIn);
     /* direct pay: move from the source to the card whatever the card did not have */
     let moved=0;if(DIRECT&&!o.pend&&o.paySrc)Object.entries(o.paySrc).forEach(([k,v])=>{const need=r2s(SPN(v)-Math.max(0,SPN(cardAv[k])));if(need>0.009){A.spend.push({id:uid('sp'),pot,dir:'in',amt:need,src:k,date:o.date||todayIso(),note:'تحويل تلقائي — دفع مباشر',auto:1,by:ME.username,at:new Date().toISOString()});moved+=need}});
     if(r){const was=SPN(r.amt),wd=r.date;Object.assign(r,o,{edited:ME.username});audit('تعديل','المصروفات',P[1]+' — '+(spWho(r)||r.desc||'')+(Math.abs(was-SPN(o.amt))>0.009?` · كان ${fm(was)} صار ${fm(o.amt)}`:' · '+fm(o.amt))+(wd!==o.date?` · التاريخ ${wd} ← ${o.date}`:''))}else{A.spend.push({...o,id:uid('sp'),pot,dir:'out',by:ME.username,at:new Date().toISOString()});audit('إضافة','المصروفات',P[1]+' '+fm(o.amt))}commit(moved?`تم الحفظ — وتحوّل ${fm(moved)} ر.س للبطاقة تلقائياً`:'تم الحفظ','spend')},
   onDel:r&&(canDel()||r.by===ME.username)?()=>spDel(r):null});
  const af=document.querySelector('#mf [data-f="amt"]'),ai=document.querySelector('#mf [data-k="amt"]');if(!af)return;
  if(pot==='co'){const LD=coLedger(ref,r&&r.id),mine=new Set(r&&Array.isArray(r.bills)?r.bills:[]);const bl=LD.bills.filter(b=>(LD.st[b.id]||{}).rem>0.009||mine.has(b.id));
    if(bl.length>1||mine.size){const ii=document.querySelector('#mf [data-k="invNo"]');
      af.insertAdjacentHTML('beforebegin',`<div class="fl w cobl"><label>الفواتير اللي تسددها <small>(اختياري — بدون تحديد يتوزع على الأقدم)</small></label><div class="coblh"><button type="button" data-cba>تحديد الكل</button><button type="button" data-cbn>إلغاء التحديد</button></div>${bl.map(b=>`<label class="cobr"><input type="checkbox" value="${esc(b.id)}" data-a="${LD.st[b.id].rem}" data-n="${esc(b.invNo||'')}" ${mine.has(b.id)?'checked':''}><span><b>#${esc(b.invNo||'—')}</b><small>${esc(b.date)}${SPN(b.amt)!==LD.st[b.id].rem?' · من '+fm(b.amt):''}</small></span><em class="n">${fm(LD.st[b.id].rem)}</em></label>`).join('')}<div class="cobt" hidden>المحدد: <b class="n"></b> ر.س</div></div>`);
      const box=document.querySelector('#mf .cobl'),sync=()=>{const on=[...box.querySelectorAll('input:checked')];const t=r2s(on.reduce((a,i)=>a+SPN(i.dataset.a),0));const tt=box.querySelector('.cobt');tt.hidden=!on.length;tt.querySelector('b').textContent=fm(t);
        if(on.length){ai.value=t;if(ii)ii.value=on.map(i=>i.dataset.n).filter(Boolean).join('، ');ai.dispatchEvent(new Event('input',{bubbles:true}))}};
      box.addEventListener('change',sync);box.querySelector('[data-cba]').onclick=()=>{box.querySelectorAll('input').forEach(i=>i.checked=true);sync()};box.querySelector('[data-cbn]').onclick=()=>{box.querySelectorAll('input').forEach(i=>i.checked=false);sync()};
      if(mine.size)box.querySelector('.cobt').hidden=false,box.querySelector('.cobt b').textContent=fm([...mine].reduce((a,id)=>a+((LD.st[id]||{}).rem||0),0))}}
  const RBu=spResBy(pot,r&&r.id)._||0;af.insertAdjacentHTML('afterend',`<div class="fl w srpay"><label>مصدر الدفع * <small id="srPN"></small></label>${RBu>0.009?`<div class="sprsv">⚠️ فيه ${fm(RBu)} ر.س محجوزة بدون مصدر — المتاح الكلي للصرف ${fm(Math.max(0,r2s(spBalAll(pot).rem+(r&&!isPend(r)?old:0)-spPendSum(pot,r&&r.id))))} ر.س. حدد مصدرها من الحركة المحجوزة عشان يطلع المتاح لكل مصدر صح.</div>`:''}${plist.length?srcRowsHtml(plist,pre,avail):'<div class="hint" style="color:var(--bad)">ما فيه رصيد في البطاقة — '+esc(spWhere(pot))+'</div>'}</div>`);
  const upd=()=>{const on=srcRead(),t=on.reduce((a,x)=>a+x.v,0),A0=SPN(ai.value);const n=$('#srPN');if(n)n.textContent=on.length>1||(on.length&&A0&&Math.abs(t-A0)>0.009)?`— المختار ${fm(t)} من ${fm(A0)}`:''};
  srcBind(upd,()=>SPN(ai.value));ai.addEventListener('input',()=>{const on=srcRows().filter(x=>x.classList.contains('on'));if(on.length===1)on[0].querySelector('input').value=ai.value;upd()});
  if(!r&&plist.length===1&&ai.value){const x=srcRows()[0];if(x)x.querySelector('input').value=ai.value;upd()}
  if(XF){const sp=document.querySelector('#mf .srpay'),xs=()=>{const g=document.querySelector('#mf .seg[data-k="xfer"]');const later=!!g&&g.dataset.v==='later';if(sp){const lb=sp.querySelector('label');if(lb&&lb.firstChild)lb.firstChild.textContent=later?'محجوز من * ':'مصدر الدفع * '}};xs();document.querySelector('#mf').addEventListener('click',e=>{if(e.target.closest('.seg[data-k="xfer"]'))setTimeout(xs,0)})}}
document.addEventListener('click',e=>{const t=e.target;let b;
  if(b=t.closest('[data-spx]')){e.stopPropagation();tabState.sp=b.dataset.spx;render();scrollTo(0,0);exportSheet('spend');return}
  if(b=t.closest('[data-sp]')){tabState.sp=b.dataset.sp;render();scrollTo(0,0);return}
  if(t.closest('[data-spback]')){tabState.sp=null;render();return}
  if(b=t.closest('[data-spin]')){spInForm(b.dataset.spin);return}
  if(b=t.closest('[data-spout]')){spOutForm(b.dataset.spout,b.dataset.ref);return}
  if(b=t.closest('[data-spe]')){const r=(A.spend||[]).find(x=>x.id===b.dataset.spe);if(!r)return;r.dir==='in'?spInForm(r.pot,r.id):spOutForm(r.pot,null,r.id,{inv:r.kind==='inv'});return}
  if(b=t.closest('[data-co]')){coForm(b.dataset.co||null);return}
  if(b=t.closest('[data-fx]')){fxForm(b.dataset.fx||null);return}
  if(b=t.closest('[data-salm]')){salMonthForm(b.dataset.salm);return}
  if(b=t.closest('[data-salst]')){staffForm(b.dataset.salst||null);return}
});
/* ---- المزيد: الشركات ---- */
const canCo=()=>isAdmin()||(!!ME&&ME.role==='wh');
function coForm(id){if(!canCo())return;const r=id?coOf(id):null;
  openForm({title:r?'تعديل شركة':'شركة جديدة',row:r?{...r}:{supply:'خام'},fields:[{k:'name',l:'اسم الشركة',t:'text',req:1,w:1},{k:'supply',l:'نوع التوريد',t:'seg',w:1,req:1,o:()=>SUPPLY.map(x=>[x,x])},
    {k:'supplyNote',l:'وصف التوريد',t:'text',w:1,show:o=>o.supply==='أخرى'},{k:'vatNo',l:'الرقم الضريبي (15 رقم)',t:'text',valid:v=>!v||VAT_NO_OK(v)?'':'الرقم الضريبي لازم 15 رقم يبدأ وينتهي بـ 3'},{k:'crNo',l:'رقم السجل التجاري',t:'text'},
    {k:'contact',l:'اسم المسؤول',t:'text'},{k:'phone',l:'الجوال',t:'text'},{k:'iban',l:'الآيبان / الحساب البنكي',t:'text',w:1},{k:'addr',l:'العنوان',t:'text',w:1},{k:'note',l:'ملاحظة',t:'text',w:1}],
   onSave:o=>{A.companies=A.companies||[];if(r){Object.assign(r,o);audit('تعديل','الشركات',o.name)}else{A.companies.push({...o,id:uid('co')});audit('إضافة','الشركات',o.name)}commit('تم الحفظ','companies')},
   onDel:r&&canDel()?()=>{A.companies=A.companies.filter(x=>x.id!==id);audit('حذف','الشركات',r.name);commit('تم الحذف','companies')}:null})}
V.companies=()=>{const L0=(A.companies||[]).slice().sort((a,b)=>String(a.name).localeCompare(b.name,'ar'));
  return `<div class="ph"><div><h2>الشركات</h2><p>معلومات الشركات والموردين — تظهر كقائمة في بطاقات المصروفات. ما تدخل في أي حسبة.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button><button class="btn pri" data-co=""><svg class="i"><use href="#i-plus"/></svg>شركة جديدة</button></div></div>
  ${SUPPLY.map(s=>{const g=L0.filter(c=>(SUPPLY.includes(c.supply)?c.supply:'أخرى')===s);return g.length?`<div class="mgrp"><h4>${esc(s)} <small>${g.length}</small></h4>${g.map(c=>`<button type="button" class="mrow" data-co="${esc(c.id)}"><span class="mi">🏭</span><span class="mt"><b>${esc(c.name)}</b><small>${[c.vatNo?'ض '+c.vatNo:'بدون رقم ضريبي',c.crNo?'س.ت '+c.crNo:'',c.phone||''].filter(Boolean).map(esc).join(' · ')}</small></span>${can('costmt')?`<span class="costb" data-cost="${esc(c.id)}" role="button">📄 كشف</span>`:''}<span class="mch">‹</span></button>`).join('')}</div>`:''}).join('')||'<div class="empty card">ما فيه شركات بعد — أضف أول شركة</div>'}`};
/* ---- المزيد: المصروفات الثابتة ---- */
function fxForm(id){if(!isAdmin())return;const r=id?fxOf(id):null;const tx=o=>!!o.taxable;
  openForm({title:r?'تعديل مصروف ثابت':'مصروف ثابت جديد',row:r?{...r}:{taxable:false},fields:[{k:'name',l:'اسم المصروف',t:'text',req:1,w:1,list:()=>['إيجار','كهرباء','ماء','إنترنت','اشتراك','تأمين']},{k:'amount',l:'المبلغ الشهري',t:'num',req:1},{k:'payDay',l:'يوم السداد في الشهر — يذكّرك قبلها بـ3 أيام',t:'num',min:1,max:31},
    {k:'fund',l:'يحوّل إلى صندوق؟',t:'seg',w:1,o:()=>[['','لا'],...BOXES.map(b=>[b[0],b[1].replace('صندوق ','')])]},{k:'taxable',l:'خاضع للضريبة؟',t:'bool',w:1},{k:'offName',l:'الاسم الرسمي',t:'text',w:1,req:1,show:tx},{k:'vatNo',l:'الرقم الضريبي',t:'text',req:1,show:tx,valid:v=>VAT_NO_OK(v)?'':'الرقم الضريبي لازم 15 رقم يبدأ وينتهي بـ 3'},{k:'crNo',l:'رقم السجل التجاري',t:'text',show:tx},{k:'note',l:'ملاحظة',t:'text',w:1}],
   onSave:o=>{if(!o.taxable){o.offName=o.vatNo=o.crNo=null}A.fixedExp=A.fixedExp||[];if(r){Object.assign(r,o);audit('تعديل','المصروفات الثابتة',o.name)}else{A.fixedExp.push({...o,id:uid('fx')});audit('إضافة','المصروفات الثابتة',o.name)}commit('تم الحفظ','fixedExp')},
   onDel:r&&canDel()?()=>{A.fixedExp=A.fixedExp.filter(x=>x.id!==id);audit('حذف','المصروفات الثابتة',r.name);commit('تم الحذف','fixedExp')}:null})}
V.fixedexp=()=>{const L0=(A.fixedExp||[]);const tot=L0.reduce((a,f)=>a+SPN(f.amount),0);
  return `<div class="ph"><div><h2>المصروفات الثابتة</h2><p>القائمة فقط — ما تدخل مبالغها في أي حسبة. السداد يكون من بطاقة "مصروفات ثابتة شهرية".</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button><button class="btn pri" data-fx=""><svg class="i"><use href="#i-plus"/></svg>مصروف ثابت</button></div></div>
  <div class="kpis">${kpi('الإجمالي الشهري',tot,L0.length+' مصروف','main')}${kpi('الخاضع للضريبة',L0.filter(f=>f.taxable).reduce((a,f)=>a+SPN(f.amount),0))}</div>
  <div class="mgrp">${L0.map(f=>`<button type="button" class="mrow" data-fx="${esc(f.id)}"><span class="mi">🗓</span><span class="mt"><b>${esc(f.name)} ${f.taxable?tag('خاضع للضريبة','p'):tag('غير خاضع','')}${f.fund&&bxOf(f.fund)?' '+tag('→ '+bxOf(f.fund)[1],'g'):''}</b><small>${f.taxable?esc([f.offName,f.vatNo?'ض '+f.vatNo:'',f.crNo?'س.ت '+f.crNo:''].filter(Boolean).join(' · ')):''}${f.payDay?' · يوم '+f.payDay:''}</small></span><b class="n">${fm(f.amount)}</b><span class="mch">‹</span></button>`).join('')||'<div class="empty">ما فيه مصروفات ثابتة بعد</div>'}</div>`};
/* ---- المزيد: الموظفين والرواتب ---- */
function salMonthForm(id){if(!isAdmin())return;const s=stOf(id);if(!s)return;const x=salOf(s);
  openForm({title:'راتب '+s.name+' — '+mName(),row:{days:x.days,ot:x.ot||'',ded:x.ded||'',note:x.note},hint:`الراتب الأساسي ${fm(x.basic)} ر.س · أيام الشهر ${x.n}`,fields:[{k:'days',l:'عدد أيام العمل',t:'num',min:0,max:x.n,req:1},{k:'ot',l:'الأوفر تايم (مبلغ)',t:'num',blank:1},{k:'ded',l:'الحسم (مبلغ)',t:'num',blank:1},{k:'note',l:'ملاحظة',t:'text',w:1}],
   onSave:o=>{s.m=s.m||{};s.m[VM]={days:Math.min(x.n,Math.max(0,SPN(o.days))),ot:SPN(o.ot),ded:SPN(o.ded),note:o.note||''};audit('تعديل','الرواتب',s.name+' '+mName());commit('تم الحفظ','staff')}})}
const DOCF=[['iqamaEnd','الإقامة'],['workPermitEnd','رخصة العمل'],['healthEnd','الشهادة الصحية'],['insuranceEnd','التأمين الطبي'],['passportEnd','الجواز'],['contractEnd','العقد']];
function stDocs(s){return DOCF.map(([k,l])=>{const d=docStatus(s[k]);return d.days==null?null:{l,days:d.days}}).filter(Boolean)}
V.salaries=()=>{const L0=(A.staff||[]).slice().sort((a,b)=>(stStatus(a)==='inactive')-(stStatus(b)==='inactive')||String(a.name).localeCompare(b.name,'ar'));const act=L0.filter(isWorking).map(s=>salOf(s));
  const T=k=>act.reduce((a,x)=>a+x[k],0);
  return `<div class="ph"><div><h2>الموظفين والرواتب</h2><p>${esc(mName())} — البيانات فقط، ما تدخل في أي حسبة. الصرف من بطاقة "مصروفات الرواتب".</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button><button class="btn pri" data-salst=""><svg class="i"><use href="#i-plus"/></svg>موظف جديد</button></div></div>
  <div class="kpis">${kpi('المستحق هالشهر',T('due'),act.length+' موظف','main')}${kpi('المصروف',T('paid'))}${kpi('المتبقي',T('rem'))}</div>
  <div class="salgrid">${L0.map(s=>{const x=salOf(s),dc=stDocs(s),bad=dc.filter(d=>d.days<=60);return `<div class="card salc ${stStatus(s)==='inactive'?'off':''}"><div class="salh"><span class="oav">${esc(String(s.name).trim()[0]||'?')}</span><span class="spt"><b>${esc(s.name)}</b><small>${esc([s.title,s.branch,s.nationality,s.phone].filter(Boolean).join(' · '))}</small></span>${staffTag(s)}</div>
    <div class="salnums"><span><small>الراتب</small><b class="n">${fm(x.basic)}</b></span><span><small>أيام العمل</small><b class="n">${x.days}/${x.n}</b></span><span><small>الأوفر تايم</small><b class="n">${fm(x.ot)}</b></span><span><small>الحسم</small><b class="n">${fm(x.ded)}</b></span><span><small>المستحق</small><b class="n">${fm(x.due)}</b></span><span class="${x.rem>0?'warn':'good'}"><small>المتبقي له</small><b class="n">${fm(x.rem)}</b></span></div>
    <div class="saldocs">${dc.length?dc.map(d=>`<span class="${d.days<0?'bad':d.days<=60?'warn':'ok'}">${esc(d.l)}: ${d.days<0?'منتهية':d.days<=60?'باقي '+d.days+' يوم':'سارية'}</span>`).join(''):'<span>ما فيه وثائق مسجلة</span>'}</div>
    <div class="salbtn"><button type="button" class="btn sm" data-salm="${esc(s.id)}">أيام العمل والإضافي والحسم</button><button type="button" class="btn sm" data-salst="${esc(s.id)}">معلومات الموظف والوثائق</button></div></div>`}).join('')||'<div class="empty card">ما فيه موظفين بعد</div>'}</div>`};
/* ---- export: one report per card (PDF / image / Excel share the same tables) ---- */
const spWho=r=>r.dir==='in'?spSrcL(r.src):r.pot==='pay'?(stOf(r.stId)||{}).name||'':r.pot==='fixed'?(fxOf(r.fxId)||{}).name||'':r.pot==='co'?(coOf(r.coId)||{}).name||'':r.desc||'';
function spMovesSec(p){let bal=p.open||0;const mv=p.moves.slice().reverse().map(r=>{bal+=(r.dir==='in'?1:-1)*SPN(r.amt);return {...r,bal}});
  return {t:'الحركات بالتفصيل',cols:[{h:'التاريخ',v:r=>r.date},{h:'النوع',v:r=>r.dir==='in'?'إيراد':'صرف'},{h:'البيان',v:spWho},...(p.moves.some(r=>r.coId&&r.pot==='wh')?[{h:'الشركة',v:r=>r.pot==='wh'&&r.coId?(coOf(r.coId)||{}).name||'':''}]:[]),{h:'رقم الفاتورة',v:r=>r.invNo||''},{h:'المصدر',v:r=>r.dir==='in'?'':isPend(r)?'محجوز من '+resTxt(r)+' — بانتظار التحويل':Object.entries(r.paySrc||{}).map(([k,v])=>spSrcL(k).replace('تحويل ','')+(Object.keys(r.paySrc).length>1?' '+fm(v):'')).join(' + ')},{h:'الضريبة',v:r=>SPN(r.vat)||'',n:1},{h:'إيراد',v:r=>r.dir==='in'?SPN(r.amt):'',n:1},{h:'صرف',v:r=>r.dir==='out'?SPN(r.amt):'',n:1},{h:'الرصيد',v:r=>r2s(r.bal),n:1},{h:'بواسطة',v:r=>r.by?nameOf(r.by):''},{h:'ملاحظة',v:r=>r.auto?'':r.note||''}],
   rows:mv,foot:r=>['الإجمالي','','',...(r.cols.length===12?['']:[]),'','',p.vat||'',p.inn,r2s(p.out+(p.pendT||0)),r2s(p.rem-(p.pendT||0)),'','']}}
function spSrcSec(p){const e=Object.entries(p.src).filter(([,v])=>v);return e.length?{t:'مصادر الإيرادات',cols:[{h:'المصدر',v:r=>spSrcL(r[0])},{h:'المبلغ',v:r=>r[1],n:1},{h:'النسبة',v:r=>fm(p.inn?r[1]/p.inn*100:0,1)+'%'}],rows:e.sort((a,b)=>b[1]-a[1]),foot:()=>['الإجمالي',p.inn,'100%']}:null}
function spReport(k){const P=POTS.find(x=>x[0]===k),p=spPot(k);const secs=[];let kp;
  if(k==='br'){const by=Object.entries(p.by);kp=[['النقد',p.inn],['المصروف',p.out],['المتبقي',p.rem]];
    secs.push({t:'حسب الفرع',cols:[{h:'الفرع',v:r=>r[0]},{h:'عدد اليوميات',v:r=>r[1].n,n:1},{h:'النقد',v:r=>r[1].cash,n:1},{h:'غاز',v:r=>r[1].gas,n:1},{h:'بنزين',v:r=>r[1].fuel,n:1},{h:'أخرى',v:r=>r[1].other,n:1},{h:'المصروف',v:r=>r[1].gas+r[1].fuel+r[1].other,n:1},{h:'المتبقي',v:r=>r[1].rem,n:1}],rows:by,
      foot:()=>['الإجمالي',by.reduce((a,x)=>a+x[1].n,0),p.inn,...['gas','fuel','other'].map(c=>by.reduce((a,x)=>a+x[1][c],0)),p.out,p.rem]});
    const days=spDaysR().filter(d=>p.by[d.branch]).sort((a,b)=>String(a.date).localeCompare(b.date)||String(a.branch).localeCompare(b.branch)).map(d=>{const r=adjRow(d);return {date:d.date,b:d.branch,cash:SPN(r.cash),gas:SPN(r.gas),fuel:SPN(r.fuel),other:SPN(r.other)}});
    secs.push({t:'يوم بيوم',cols:[{h:'التاريخ',v:r=>r.date},{h:'الفرع',v:r=>r.b},{h:'النقد',v:r=>r.cash,n:1},{h:'غاز',v:r=>r.gas||'',n:1},{h:'بنزين',v:r=>r.fuel||'',n:1},{h:'أخرى',v:r=>r.other||'',n:1},{h:'المتبقي',v:r=>r2s(r.cash-r.gas-r.fuel-r.other),n:1}],rows:days});
    const cl=c=>(EXC.find(x=>x[0]===c)||[])[2]||c;const lines=spDaysR().filter(d=>p.by[d.branch]).flatMap(d=>expRowsOf(d).filter(e=>e.c!=='wh'&&e.c!=='pd').map(e=>({date:d.date,b:d.branch,c:cl(e.c),n:e.n||'',a:SPN(e.a),by:d.by?nameOf(d.by):''}))).sort((a,b)=>String(a.date).localeCompare(b.date));
    secs.push({t:'بنود المصروفات',cols:[{h:'التاريخ',v:r=>r.date},{h:'الفرع',v:r=>r.b},{h:'النوع',v:r=>r.c},{h:'البيان',v:r=>r.n},{h:'المبلغ',v:r=>r.a,n:1},{h:'المدخل',v:r=>r.by}],rows:lines,foot:()=>['الإجمالي','','','',p.out,'']});
  }else{kp=[...(p.open?[['رصيد سابق',p.open]]:[]),['الإيرادات',p.inn],['المصروف',p.out],...(p.pendT?[['محجوز لسداد',p.pendT]]:[]),['المتبقي',r2s(p.rem-(p.pendT||0))],...(p.vat?[['الضريبة',p.vat]]:[])];const ss=spSrcSec(p);if(ss)secs.push(ss);
    if(k==='wh'){const g={};p.moves.filter(r=>r.dir==='out').forEach(r=>{const c=coOf(r.coId);const key=c?c.name:'بدون شركة';const x=g[key]=g[key]||{n:key,vat:c&&c.vatNo||'',c:0,a:0,t:0};x.c++;x.a+=SPN(r.amt);x.t+=SPN(r.vat)});
      const it={};p.moves.filter(r=>r.dir==='out').forEach(r=>{const key=r.desc||'—';const x=it[key]=it[key]||{n:key,c:0,a:0};x.c++;x.a+=SPN(r.amt)});
      secs.push({t:'حسب الشركة',cols:[{h:'الشركة',v:r=>r.n},{h:'الرقم الضريبي',v:r=>r.vat},{h:'عدد الفواتير',v:r=>r.c,n:1},{h:'الضريبة',v:r=>r.t,n:1},{h:'المبلغ',v:r=>r.a,n:1}],rows:Object.values(g).sort((a,b)=>b.a-a.a),foot:()=>['الإجمالي','',p.moves.filter(r=>r.dir==='out').length,p.vat,p.out]});
      secs.push({t:'حسب البند',cols:[{h:'البند',v:r=>r.n},{h:'العدد',v:r=>r.c,n:1},{h:'المبلغ',v:r=>r.a,n:1}],rows:Object.values(it).sort((a,b)=>b.a-a.a)})}
    if(k==='fixed'){const L0=A.fixedExp||[];secs.push({t:'المصروفات الثابتة',cols:[{h:'المصروف',v:f=>f.name},{h:'المبلغ الشهري',v:f=>SPN(f.amount),n:1},{h:'المسدد',v:f=>fxPaid(f),n:1},{h:'المتبقي',v:f=>r2s(SPN(f.amount)-fxPaid(f)),n:1},{h:'الضريبة',v:f=>f.taxable?'خاضع':'غير خاضع'},{h:'الاسم الرسمي',v:f=>f.offName||''},{h:'الرقم الضريبي',v:f=>f.vatNo||''},{h:'السجل التجاري',v:f=>f.crNo||''}],rows:L0,
      foot:()=>['الإجمالي',L0.reduce((a,f)=>a+SPN(f.amount),0),L0.reduce((a,f)=>a+fxPaid(f),0),L0.reduce((a,f)=>a+SPN(f.amount)-fxPaid(f),0),'','','','']})}
    if(k==='pay'){const L0=(A.staff||[]).filter(isWorking).map(s=>({s,x:salOf(s)}));const T=c=>L0.reduce((a,o)=>a+o.x[c],0);
      secs.push({t:'رواتب الموظفين',cols:[{h:'الموظف',v:o=>o.s.name},{h:'المسمى',v:o=>o.s.title||''},{h:'الفرع',v:o=>o.s.branch||''},{h:'الراتب',v:o=>o.x.basic,n:1},{h:'أيام العمل',v:o=>o.x.days+'/'+o.x.n},{h:'الإضافي',v:o=>o.x.ot||'',n:1},{h:'الحسم',v:o=>o.x.ded||'',n:1},{h:'المستحق',v:o=>o.x.due,n:1},{h:'المصروف',v:o=>o.x.paid,n:1},{h:'المتبقي',v:o=>o.x.rem,n:1}],rows:L0,
       foot:()=>['الإجمالي','','',T('basic'),'',T('ot'),T('ded'),T('due'),T('paid'),T('rem')]})}
    if(k==='co'){const L0=(A.companies||[]).map(c=>({c,x:coPaid(c)}));secs.push({t:'الشركات',cols:[{h:'الشركة',v:o=>o.c.name},{h:'نوع التوريد',v:o=>o.c.supply==='أخرى'&&o.c.supplyNote?o.c.supplyNote:o.c.supply||''},{h:'الرقم الضريبي',v:o=>o.c.vatNo||''},{h:'السجل التجاري',v:o=>o.c.crNo||''},{h:'الجوال',v:o=>o.c.phone||''},{h:'الآيبان',v:o=>o.c.iban||''},{h:'مصروف من البطاقة',v:o=>o.x.co,n:1},{h:'من عهدة المستودع',v:o=>o.x.wh||'',n:1}],rows:L0,
      foot:()=>['الإجمالي','','','','','',L0.reduce((a,o)=>a+o.x.co,0),L0.reduce((a,o)=>a+o.x.wh,0)]})}
    secs.push(spMovesSec(p))}
  return {P,p,kp,secs}}
PDF.spend=()=>{const sel=tabState.sp;
  if(!sel){const rows=spPots().map(([k,l])=>{const p=spPot(k);return {l,inn:p.inn,out:p.out,rem:p.rem,open:p.open}});
    return {name:'المصروفات-'+RG().from,html:pdfHead('المصروفات — '+RG().label,null,['المتبقي',fm(rows.reduce((a,r)=>a+r.rem,0))+' ر.س'])+ptable([{h:'البطاقة',v:r=>r.l},{h:'رصيد سابق',v:r=>r.open||'',n:1},{h:'الإيرادات',v:r=>r.inn,n:1},{h:'المصروف',v:r=>r.out,n:1},{h:'المتبقي',v:r=>r.rem,n:1}],rows,['الإجمالي','',rows.reduce((a,r)=>a+r.inn,0),rows.reduce((a,r)=>a+r.out,0),rows.reduce((a,r)=>a+r.rem,0)])+pfoot()}}
  const R=spReport(sel);
  return {name:R.P[1].replace(/\s/g,'-')+'-'+RG().from,html:pdfHead(R.P[1]+' — '+RG().label,null,['المتبقي',fm(R.p.rem)+' ر.س'])+pk(R.kp)+
   R.secs.map(x=>`<h2 data-b>${esc(x.t)}</h2>`+(x.rows.length?ptable(x.cols,x.rows,x.foot?x.foot(x):null):'<p data-b style="color:#6b6888">لا يوجد</p>')).join('')+
   '<div class="sg" data-b><div>المسؤول عن البطاقة</div><div>المدير</div></div>'+pfoot()}};
async function exportSpendXlsx(){try{await loadXLSX()}catch(e){toast('تعذّر تحميل مكتبة Excel');return}
  const wb=XLSX.utils.book_new(),add=(n,d)=>{const ws=XLSX.utils.json_to_sheet(d.length?d:[{'':'لا يوجد'}]);ws['!views']=[{RTL:true}];XLSX.utils.book_append_sheet(wb,ws,n.slice(0,31))};
  const sel=tabState.sp,ks=sel?[sel]:spPots().map(p=>p[0]);
  if(!sel)add('الملخص',ks.map(k=>{const p=spPot(k);return {'البطاقة':POTS.find(x=>x[0]===k)[1],'رصيد سابق':p.open||0,'الإيرادات':p.inn,'المصروف':p.out,'المتبقي':p.rem}}));
  ks.forEach(k=>{const R=spReport(k);if(sel)add('الملخص',R.kp.map(([a,b])=>({'البند':a,'المبلغ':b})));
    R.secs.forEach(x=>add((sel?'':R.P[1].replace(/^مصروفات /,'')+' - ')+x.t,x.rows.map(r=>{const o={};x.cols.forEach(c=>{const v=c.v(r);o[c.h]=c.n?(v===''||v==null||isNaN(Number(v))?(v&&isNaN(Number(v))?v:0):Number(v)):(v==null||String(v).trim()===''?'-':v)});return o})))});
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});saveFile(`روشان-${sel?POTS.find(x=>x[0]===sel)[1].replace(/\s/g,'-'):'المصروفات'}-${VM}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}
/* ---- reports for the More pages ---- */
PDF.companies=()=>{const L0=(A.companies||[]).slice().sort((a,b)=>String(a.supply).localeCompare(b.supply,'ar')||String(a.name).localeCompare(b.name,'ar'));const P=L0.map(c=>({c,x:coPaid(c)}));
  return {name:'الشركات-'+VM,html:pdfHead('الشركات والموردين — '+mName(),null,['عدد الشركات',String(L0.length)])+pk(SUPPLY.map(s=>[s,L0.filter(c=>(c.supply||'أخرى')===s).length]))+
   ptable([{h:'الشركة',v:o=>o.c.name},{h:'نوع التوريد',v:o=>o.c.supply==='أخرى'&&o.c.supplyNote?o.c.supplyNote:o.c.supply},{h:'الرقم الضريبي',v:o=>o.c.vatNo},{h:'السجل التجاري',v:o=>o.c.crNo},{h:'المسؤول',v:o=>o.c.contact},{h:'الجوال',v:o=>o.c.phone},{h:'الآيبان',v:o=>o.c.iban},{h:'مصروف هالشهر',v:o=>o.x.co+o.x.wh,n:1}],P,['الإجمالي','','','','','','',P.reduce((a,o)=>a+o.x.co+o.x.wh,0)])+pfoot()}};
PDF.fixedexp=()=>{const L0=A.fixedExp||[];const T=f=>L0.reduce((a,x)=>a+f(x),0);
  return {name:'المصروفات-الثابتة-'+VM,html:pdfHead('المصروفات الثابتة — '+mName(),null,['الإجمالي الشهري',fm(T(f=>SPN(f.amount)))+' ر.س'])+pk([['الإجمالي الشهري',T(f=>SPN(f.amount))],['المسدد',T(fxPaid)],['المتبقي',T(f=>SPN(f.amount)-fxPaid(f))]])+
   ptable([{h:'المصروف',v:f=>f.name},{h:'المبلغ الشهري',v:f=>SPN(f.amount),n:1},{h:'يوم السداد',v:f=>f.payDay,n:1},{h:'المسدد',v:f=>fxPaid(f),n:1},{h:'المتبقي',v:f=>r2s(SPN(f.amount)-fxPaid(f)),n:1},{h:'الضريبة',v:f=>f.taxable?'خاضع':'غير خاضع'},{h:'الاسم الرسمي',v:f=>f.offName},{h:'الرقم الضريبي',v:f=>f.vatNo},{h:'السجل التجاري',v:f=>f.crNo}],L0,['الإجمالي',T(f=>SPN(f.amount)),'',T(fxPaid),T(f=>SPN(f.amount)-fxPaid(f)),'','','',''])+pfoot()}};
PDF.salaries=()=>{const L0=(A.staff||[]).filter(isWorking).map(s=>({s,x:salOf(s)}));const T=k=>L0.reduce((a,o)=>a+o.x[k],0);const dd=(s,k)=>{const v=s[k];if(!v)return '';const d=docStatus(v);return v+(d.days!=null&&d.days<=60?(d.days<0?' (منتهية)':' ('+d.days+' يوم)'):'')};
  return {name:'الموظفين-والرواتب-'+VM,html:pdfHead('الموظفين والرواتب — '+mName(),null,['المستحق',fm(T('due'))+' ر.س'])+pk([['المستحق',T('due')],['المصروف',T('paid')],['المتبقي',T('rem')],['عدد الموظفين',L0.length]])+
   '<h2 data-b>الرواتب</h2>'+ptable([{h:'الموظف',v:o=>o.s.name},{h:'المسمى',v:o=>o.s.title},{h:'الفرع',v:o=>o.s.branch},{h:'الراتب',v:o=>o.x.basic,n:1},{h:'أيام العمل',v:o=>o.x.days+'/'+o.x.n},{h:'الإضافي',v:o=>o.x.ot,n:1},{h:'الحسم',v:o=>o.x.ded,n:1},{h:'المستحق',v:o=>o.x.due,n:1},{h:'المصروف',v:o=>o.x.paid,n:1},{h:'المتبقي',v:o=>o.x.rem,n:1}],L0,['الإجمالي','','',T('basic'),'',T('ot'),T('ded'),T('due'),T('paid'),T('rem')])+
   '<h2 data-b>معلومات الموظفين والوثائق</h2>'+ptable([{h:'الموظف',v:o=>o.s.name},{h:'الجنسية',v:o=>o.s.nationality},{h:'الجوال',v:o=>o.s.phone},{h:'رقم الإقامة',v:o=>o.s.iqamaNo},...DOCF.map(([k,l])=>({h:l,v:o=>dd(o.s,k)}))],L0)+pfoot()}};

{const _pm=PDF.mywallet;PDF.mywallet=()=>{if(typeof isCustody==='function'&&isCustody()){const o=tabState.sp;tabState.sp='wh';const d=PDF.spend();tabState.sp=o;d.name='محفظتي-عهدة-المستودع-'+RG().from;return d}return _pm()}}

/* ===== فواتير الشركات: the warehouse keeper records supplier bills; the admin pays them from the companies card ===== */
const billsOf=id=>(A.spend||[]).filter(r=>r.pot==='coinv'&&(!id||r.coId===id));
/* paid status per bill: company payments (companies card) are applied to its bills oldest-first */
function coLedger(id,skip){const end=RG().to;const bills=billsOf(id).filter(r=>String(r.date)<=end).sort((a,b)=>String(a.date).localeCompare(b.date)||String(a.at||'').localeCompare(b.at||''));
  const pays=(A.spend||[]).filter(r=>r.pot==='co'&&r.dir==='out'&&r.coId===id&&String(r.date)<=end&&r.id!==skip).sort((a,b)=>String(a.date).localeCompare(b.date)||String(a.at||'').localeCompare(b.at||''));
  const paid=pays.reduce((a,r)=>a+SPN(r.amt),0);
  /* a payment that names its bills settles those first; whatever is left (and every payment that names none) goes oldest-first */
  const rem={};bills.forEach(b=>rem[b.id]=SPN(b.amt));let pool=0;
  pays.forEach(p=>{let a=SPN(p.amt);(Array.isArray(p.bills)?p.bills:[]).forEach(bid=>{if(rem[bid]>0&&a>0){const x=Math.min(rem[bid],a);rem[bid]-=x;a-=x}});pool+=a});
  const st={};bills.forEach(b=>{const x=Math.min(rem[b.id],Math.max(0,pool));rem[b.id]-=x;pool-=x;st[b.id]={paid:r2s(SPN(b.amt)-rem[b.id]),rem:r2s(rem[b.id])}});
  const total=bills.reduce((a,b)=>a+SPN(b.amt),0);return {bills,st,total:r2s(total),paid:r2s(paid),due:r2s(Math.max(0,total-paid)),credit:r2s(Math.max(0,paid-total))}}
const billSt=(L,b)=>{const x=L.st[b.id]||{paid:0,rem:SPN(b.amt)};return x.rem<=0.009?['ok','مسددة']:x.paid>0?['part','مسدد '+fm(x.paid)]:['due','غير مسددة']};
const invRows=()=>billsOf().filter(r=>inRG(r.date)).sort((a,b)=>String(b.date).localeCompare(a.date)||String(b.at||'').localeCompare(a.at||''));
function billForm(id,co){if(isPartner()){toast('صلاحيتك عرض فقط');return}const r=id?(A.spend||[]).find(x=>x.id===id):null;if(r&&!(isAdmin()||r.by===ME.username))return;
  const Lr=r?coLedger(r.coId):null;if(r&&!isAdmin()&&Lr&&(Lr.st[r.id]||{}).paid>0){toast('الفاتورة انسدد منها مبلغ — التعديل من المدير');return}
  openForm({title:r?'تعديل فاتورة':'فاتورة شركة جديدة',row:r?{...r,coName:(coOf(r.coId)||{}).name||'',vatMode:spVatRow(r)}:{date:defDate(),vatMode:'incl',coName:co&&coOf(co)?coOf(co).name:'',supVat:co?coVatKnown(co)||'':''},
   hint:(A.companies||[]).length?'تنسجل على الشركة كمستحق — السداد يكون من المدير.':'ما فيه شركات مسجلة — اطلب من المدير يضيفها من المزيد ← الشركات.',
   fields:[{k:'coName',l:'الشركة (اسم البائع)',t:'sel',w:1,req:1,o:()=>(A.companies||[]).map(c=>c.name)},
    {k:'supVat',l:'الرقم الضريبي للبائع',t:'text',w:1,show:o=>o.vatMode!=='excl',valid:(v,o)=>{const k=coVatKnown(((A.companies||[]).find(x=>x.name===o.coName)||{}).id);return !v&&!k?'الرقم الضريبي مطلوب للفاتورة الشاملة للضريبة':v&&!VAT_NO_OK(v)?'الرقم الضريبي لازم 15 رقم يبدأ وينتهي بـ 3':''}},
    {k:'date',l:'تاريخ الفاتورة',t:'date',req:1},
    {k:'amt',l:'الإجمالي شامل الضريبة',t:'num',req:1,valid:v=>SPN(v)>0?'':'اكتب المبلغ'},
    {k:'vatMode',l:'الضريبة',t:'seg',w:1,req:1,o:()=>[['incl','شامل الضريبة 15%'],['excl','بدون ضريبة']]},
    {k:'vat',l:'مبلغ الضريبة — فاضي يتحسب 15% تلقائياً',t:'num',blank:1,show:o=>o.vatMode!=='excl'},
    {k:'invNo',l:'رقم الفاتورة',t:'text',valid:(v,o)=>{if(!v)return '';const c=(A.companies||[]).find(x=>x.name===o.coName);return c&&billsOf(c.id).some(b=>b.id!==(r&&r.id)&&String(b.invNo).trim()===String(v).trim())?'هالرقم مسجل قبل لنفس الشركة':''}},
    {k:'ref',l:'الرقم المرجعي (من رمز QR — تلقائي)',t:'text',show:o=>!!o.ref},
    {k:'desc',l:'الأصناف / البيان',t:'text',w:1,list:()=>L('warehouseItems')},{k:'note',l:'ملاحظة',t:'text',w:1}],
   onSave:o=>{const c=(A.companies||[]).find(x=>x.name===o.coName);delete o.coName;if(!c)return;o.coId=c.id;const vIn=SPN(o.vat);spVatApply(o,c.id);if(o.vatMode==='incl'&&vIn>0)o.vat=r2s(vIn);
     if(o.supVat&&!c.vatNo&&VAT_NO_OK(o.supVat)){c.vatNo=o.supVat;dirty.add('companies')}
     if(!String(o.ref||'').trim())o.ref='REF-'+String(o.date||'').replace(/\D/g,'')+'-'+Math.round(SPN(o.amt)*100);
     if(billsOf(c.id).some(b=>b.id!==(r&&r.id)&&b.ref&&b.ref===o.ref)){toast(String(o.ref).startsWith('QR-')?'هالفاتورة مسجلة قبل لنفس الشركة (نفس رمز QR)':'فيه فاتورة بنفس التاريخ والمبلغ لنفس الشركة — تأكد إنها مو مكررة',6000);if(String(o.ref).startsWith('QR-'))return;o.ref+='-'+Date.now().toString(36)}
     if(r){Object.assign(r,o,{edited:ME.username});audit('تعديل','فواتير الشركات',c.name+' #'+o.invNo)}else{A.spend.push({...o,id:uid('bl'),pot:'coinv',dir:'bill',by:ME.username,at:new Date().toISOString()});audit('إضافة','فواتير الشركات',c.name+' #'+o.invNo+' '+fm(o.amt))}commit('تم تسجيل الفاتورة','spend')},
   onDel:r&&(isAdmin()||(r.by===ME.username&&!((Lr.st[r.id]||{}).paid>0)))?()=>{A.spend=A.spend.filter(x=>x.id!==r.id);audit('حذف','فواتير الشركات',(coOf(r.coId)||{}).name+' #'+r.invNo);commit('تم الحذف','spend')}:null})}
function invRow(r,L,showCo){const c=coOf(r.coId)||{};const [cls,lb]=billSt(L||coLedger(r.coId),r);const ed=isAdmin()||r.by===ME.username;
  return `<${ed?'button type="button"':'div'} class="ivr" ${ed?`data-bill="${esc(r.id)}"`:''}><span class="ivn"><b>${showCo?esc(c.name||'')+' · ':''}${esc(r.invNo?'#'+r.invNo:(r.ref&&String(r.ref).startsWith('QR-')?'مرجع '+r.ref:'بدون رقم'))}</b><small>${esc(dl2(r.date))}${r.desc?' · '+esc(r.desc):''}${r.by&&isAdmin()?' · '+esc(nameOf(r.by)):''}</small></span><span class="ivv"><b class="n">${fm(r.amt)}</b><small>${r.vatMode==='excl'?'غير شامل الضريبة':SPN(r.vat)?'ضريبة '+fm(r.vat):''}</small><em class="ivst ${cls}">${lb}</em></span></${ed?'button':'div'}>`}
V.invoices=()=>{const L0=invRows();const g={};L0.forEach(r=>(g[r.coId]=g[r.coId]||[]).push(r));const ids=[...new Set([...Object.keys(g),...(canSpendAll()?(A.companies||[]).filter(c=>coLedger(c.id).due>0).map(c=>c.id):[])])];
  const LG={};ids.forEach(id=>LG[id]=coLedger(id));const due=Object.values(LG).reduce((a,x)=>a+x.due,0),T=L0.reduce((a,r)=>a+SPN(r.amt),0),V0=L0.reduce((a,r)=>a+SPN(r.vat),0);
  return `<div class="ph"><div><h2>فواتير الشركات</h2><p>${isAdmin()?'الفواتير اللي يسجلها أمين المستودع — السداد من بطاقة مصروفات الشركات.':'سجّل فواتير الشركات — السداد يكون من المدير.'}</p></div></div>
  <button type="button" class="ivadd" data-addinv><span>＋</span><b>إضافة فاتورة شركة</b><small>تنسجل كمستحق على الشركة</small></button><button type="button" class="ivadd txadd" data-vx=""><span>🧾</span><b>فاتورة مشتريات للضريبة</b><small>للإقرار الضريبي فقط — ما تدخل في أي حسبة</small></button>${rgChip()}
  <div class="ivsum"><span><small>فواتير الفترة</small><b class="n">${L0.length}</b></span><span><small>إجماليها</small><b class="n">${fm(T)}</b></span><span class="${due>0?'warn':''}"><small>غير مسدد</small><b class="n">${fm(due)}</b></span></div>
  ${(()=>{const X=(A.spend||[]).filter(r=>r.pot==='vatx'&&inRG(r.date)&&(isAdmin()||r.by===ME.username)).sort((a,b)=>String(b.date).localeCompare(a.date));return X.length?`<div class="card ivco"><header><span class="ivci">🧾</span><span class="spt"><b>فواتير مشتريات للضريبة</b><small>للإقرار الضريبي فقط — ما تدخل في أي حسبة</small></span><span class="wcol"><b class="n">${fm(X.reduce((a,r)=>a+SPN(r.vat),0))}</b><small>ضريبة</small></span></header>${X.map(r=>`<button type="button" class="ivr" data-vx="${esc(r.id)}"><span class="ivn"><b>${esc(r.name)} · #${esc(r.invNo||'')}</b><small>${esc(dl2(r.date))} · ض ${esc(r.supVat||'')}</small></span><span class="ivv"><b class="n">${fm(r.amt)}</b><small>ضريبة ${fm(r.vat)}</small></span></button>`).join('')}</div>`:''})()}
  ${ids.map(id=>{const c=coOf(id)||{name:'—'},L=LG[id],rs=g[id]||[];return `<div class="card ivco"><header><span class="ivci">🏭</span><span class="spt"><b>${esc(c.name)}</b><small>فواتير ${fm(L.total)} · مسدد ${fm(L.paid)}</small></span><span class="wcol"><b class="n ${L.due>0?'warn':'good'}">${L.due>0?fm(L.due):'✓'}</b><small>${L.due>0?'مستحق':'مسدد بالكامل'}</small></span></header>
    ${rs.map(r=>invRow(r,L)).join('')||'<div class="ivr"><small class="hint">ما فيه فواتير لها في هالفترة</small></div>'}${canEd('spend')&&L.due>0?`<button type="button" class="ivpay" data-spout="co" data-ref="${esc(id)}">سداد ${esc(c.name)} — ${fm(L.due)} ر.س</button>`:''}<div class="ivbar"><button type="button" class="ivstm" data-addinv="${esc(id)}">＋ إضافة فاتورة</button>${can('costmt')?`<button type="button" class="ivstm" data-cost="${esc(id)}">📄 كشف الحساب</button>`:''}</div></div>`}).join('')||'<div class="empty card">ما فيه فواتير في هالفترة — اضغط "إضافة فاتورة شركة"</div>'}`};
PDF.invoices=()=>{const L0=invRows().slice().reverse();const T=k=>L0.reduce((a,r)=>a+SPN(r[k]),0);const LG={};L0.forEach(r=>LG[r.coId]=LG[r.coId]||coLedger(r.coId));
  return {name:'فواتير-الشركات-'+RG().from,html:pdfHead('فواتير الشركات — '+RG().label,null,['الإجمالي',fm(T('amt'))+' ر.س'])+pk([['عدد الفواتير',L0.length],['الإجمالي',T('amt')],['الضريبة',T('vat')],['غير مسدد',Object.values(LG).reduce((a,x)=>a+x.due,0)]])+
   ptable([{h:'التاريخ',v:r=>r.date},{h:'الشركة',v:r=>(coOf(r.coId)||{}).name},{h:'الرقم الضريبي',v:r=>r.supVat||(coOf(r.coId)||{}).vatNo},{h:'رقم الفاتورة',v:r=>r.invNo},{h:'البيان',v:r=>r.desc},{h:'الضريبة',v:r=>r.vatMode==='excl'?'غير شامل':SPN(r.vat)},{h:'المبلغ',v:r=>SPN(r.amt),n:1},{h:'الحالة',v:r=>billSt(LG[r.coId],r)[1]},{h:'سجّلها',v:r=>r.by?nameOf(r.by):''}],L0,['الإجمالي','','','','',T('vat'),T('amt'),'',''])+pfoot()}};
document.addEventListener('click',e=>{const t=e.target,a=t.closest('[data-addinv]');if(a){e.stopPropagation();e.preventDefault();billForm(null,a.dataset.addinv||null)}},true);
document.addEventListener('click',e=>{const t=e.target;let b;if(b=t.closest('[data-bill]')){billForm(b.dataset.bill)}});
function custodyHome(){const hr=new Date().getHours(),p=spPot('wh'),L0=invRows().slice(0,5);
  return `<div class="hello"><h2>${hr<12?'صباح الخير':'مساء الخير'}، ${esc(ME.name||'')}</h2><small>${esc(RG().label)}</small></div>
   ${whDash()}
   <div class="chact"><button type="button" class="cha pri" data-addinv><span>🧾</span><b>إضافة فاتورة شركة</b><small>تنسجل على الشركة — السداد من المدير</small></button>
    <button type="button" class="cha" data-spout="wh"><span>💸</span><b>صرف من العهدة</b><small>مشتريات نقدية صغيرة</small></button>
    <a class="cha" href="#invoices"><span>📑</span><b>فواتير الشركات</b><small>${invRows().length} فاتورة</small></a>
    <a class="cha" href="#spend" data-sp="wh"><span>📦</span><b>حركات العهدة</b><small>الوارد والمصروف</small></a>
    <button type="button" class="cha tx" data-vx=""><span>🧾</span><b>فاتورة مشتريات للضريبة</b><small>للإقرار الضريبي فقط — ما تنخصم من العهدة</small></button></div>
   <div class="card ivco"><header><h3>آخر الفواتير</h3><a class="smlnk" href="#invoices">عرض الكل</a></header>${L0.map(r=>invRow(r,null,1)).join('')||'<div class="empty">ما سجلت فواتير هالفترة</div>'}</div>`}

/* ===== كشف حساب شركة: every bill and every payment, with what is still owed after each ===== */
function coStmt(id){const end=RG().to;const L=coLedger(id);
  const pays=(A.spend||[]).filter(r=>r.pot==='co'&&r.dir==='out'&&r.coId===id&&String(r.date)<=end);
  const mv=[...L.bills.map(r=>({r,k:'bill',d:r.date,a:SPN(r.amt)})),...pays.map(r=>({r,k:'pay',d:r.date,a:SPN(r.amt)}))]
    .sort((a,b)=>String(a.d).localeCompare(b.d)||(a.k===b.k?String(a.r.at||'').localeCompare(b.r.at||''):a.k==='bill'?-1:1));
  let bal=0;mv.forEach(x=>{bal=r2s(bal+(x.k==='bill'?x.a:-x.a));x.bal=bal});
  const cashBuy=(A.spend||[]).filter(r=>(r.pot==='wh'||r.pot==='dly')&&r.dir==='out'&&r.coId===id&&String(r.date)<=end).sort((a,b)=>String(a.date).localeCompare(b.date));
  return {L,mv,pays,cashBuy,cashT:r2s(cashBuy.reduce((a,r)=>a+SPN(r.amt),0))}}
const paySrcTxt=r=>Object.keys(r.paySrc||{}).map(k=>spSrcL(k).replace('تحويل ','')).join(' + ');
V.costmt=()=>{const L0=(A.companies||[]);let id=tabState.co;if(!coOf(id))id=tabState.co=null;
  if(!id){return `<div class="ph"><div><h2>كشف حساب الشركات</h2><p>اختر الشركة — تشوف كل فواتيرها وكل سداد لها والمتبقي عليك.</p></div></div>
    <div class="card"><div class="sprows">${L0.map(c=>{const L=coLedger(c.id);return `<button type="button" class="ivr" data-cost="${esc(c.id)}"><span class="ivn"><b>${esc(c.name)}</b><small>فواتير ${fm(L.total)} · مسدد ${fm(L.paid)}</small></span><span class="ivv"><b class="n ${L.due>0?'warn':'good'}">${L.due>0?fm(L.due):'✓'}</b><small>${L.due>0?'مستحق':'ما عليك شي'}</small></span></button>`}).join('')||'<div class="empty">ما فيه شركات مسجلة</div>'}</div></div>`}
  const c=coOf(id),X=coStmt(id),L=X.L;XP_NAME.costmt='كشف حساب '+c.name;
  const row=x=>{const r=x.r,bill=x.k==='bill';return `<${bill&&(isAdmin()||r.by===ME.username)?`button type="button" data-bill="${esc(r.id)}"`:'div'} class="ivr"><span class="ivn"><b>${bill?'🧾 فاتورة '+esc(r.invNo?'#'+r.invNo:'بدون رقم'):'💵 سداد'}</b><small>${esc(dl2(r.date))}${bill?(r.desc?' · '+esc(r.desc):''):(paySrcTxt(r)?' · من '+esc(paySrcTxt(r)):'')+(r.invNo?' · #'+esc(r.invNo):'')}${r.note&&!r.auto?' · '+esc(r.note):''}</small></span><span class="ivv"><b class="n ${bill?'':'good'}">${bill?'':'−'}${fm(x.a)}</b><small>المتبقي ${fm(Math.max(0,x.bal))}${x.bal<0?' · لك '+fm(-x.bal):''}</small>${bill?`<em class="ivst ${billSt(L,r)[0]}">${billSt(L,r)[1]}</em>`:''}</span></${bill&&(isAdmin()||r.by===ME.username)?'button':'div'}>`};
  return `<div class="ph"><div><h2>كشف حساب ${esc(c.name)}</h2><p>${esc(c.supply||'')}${c.vatNo?' · ض '+esc(c.vatNo):''} — كل الحركات لين ${esc(dl2(RG().to))}</p></div></div>
  <button type="button" class="btn sm" data-cost="" style="margin-bottom:10px">‹ كل الشركات</button>
  <div class="ivsum"><span><small>إجمالي الفواتير</small><b class="n">${fm(L.total)}</b></span><span><small>المسدد</small><b class="n">${fm(L.paid)}</b></span><span class="${L.due>0?'warn':''}"><small>${L.credit>0?'لك عندهم':'المتبقي عليك'}</small><b class="n">${fm(L.credit>0?L.credit:L.due)}</b></span></div>
  ${canEd('spend')&&L.due>0?`<button type="button" class="ivpay" style="width:100%;margin:0 0 12px" data-spout="co" data-ref="${esc(id)}">سداد ${esc(c.name)} — ${fm(L.due)} ر.س</button>`:''}
  ${isPartner()&&!canEd('spend')?'':`<button type="button" class="ivadd" data-addinv="${esc(id)}"><span>＋</span><b>إضافة فاتورة على ${esc(c.name)}</b><small>تنسجل كمستحق عليك لها</small></button>`}<div class="card ivco"><header><span class="ivci">📒</span><span class="spt"><b>الفواتير والسداد</b><small>${L.bills.length} فاتورة · ${X.pays.length} سداد — الأحدث فوق</small></span></header>
   ${X.mv.slice().reverse().map(row).join('')||'<div class="ivr"><small class="hint">ما فيه فواتير ولا سداد لهالشركة</small></div>'}</div>
  ${X.cashBuy.length?`<div class="card ivco"><header><span class="ivci">🛒</span><span class="spt"><b>مشتريات انصرفت مباشرة</b><small>من عهدة المستودع أو المصروفات اليومية — مدفوعة وما تدخل في المستحق</small></span><span class="wcol"><b class="n">${fm(X.cashT)}</b><small>الإجمالي</small></span></header>
   ${X.cashBuy.slice().reverse().map(r=>`<div class="ivr"><span class="ivn"><b>${esc(r.desc||'مشتريات')}${r.invNo?' · #'+esc(r.invNo):''}</b><small>${esc(dl2(r.date))} · ${esc((POTS.find(p=>p[0]===r.pot)||[])[1]||'')}</small></span><span class="ivv"><b class="n">${fm(r.amt)}</b><small>${SPN(r.vat)?'ضريبة '+fm(r.vat):''}</small></span></div>`).join('')}</div>`:''}`};
PDF.costmt=()=>{const id=tabState.co,c=coOf(id);if(!c){const L0=(A.companies||[]).map(c=>({c,L:coLedger(c.id)}));
    return {name:'كشف-حساب-الشركات-'+VM,html:pdfHead('كشف حساب الشركات — لين '+RG().to,null,['المستحق',fm(L0.reduce((a,o)=>a+o.L.due,0))+' ر.س'])+ptable([{h:'الشركة',v:o=>o.c.name},{h:'الفواتير',v:o=>o.L.total,n:1},{h:'المسدد',v:o=>o.L.paid,n:1},{h:'المتبقي',v:o=>o.L.due,n:1}],L0,['الإجمالي',L0.reduce((a,o)=>a+o.L.total,0),L0.reduce((a,o)=>a+o.L.paid,0),L0.reduce((a,o)=>a+o.L.due,0)])+pfoot()}}
  const X=coStmt(id),L=X.L;
  return {name:('كشف-حساب-'+c.name).replace(/\s+/g,'-')+'-'+RG().to,html:pdfHead('كشف حساب '+c.name+' — لين '+RG().to,null,[L.credit>0?'لك عندهم':'المتبقي عليك',fm(L.credit>0?L.credit:L.due)+' ر.س'])+
   pk([['إجمالي الفواتير',L.total],['المسدد',L.paid],['المتبقي',L.due],...(X.cashT?[['مشتريات مباشرة',X.cashT]]:[])])+
   `<h2 data-b>الفواتير والسداد</h2>`+(X.mv.length?ptable([{h:'التاريخ',v:x=>x.d},{h:'الحركة',v:x=>x.k==='bill'?'فاتورة':'سداد'},{h:'رقم الفاتورة',v:x=>x.r.invNo||''},{h:'البيان',v:x=>x.k==='bill'?(x.r.desc||''):paySrcTxt(x.r)},{h:'فاتورة',v:x=>x.k==='bill'?x.a:'',n:1},{h:'سداد',v:x=>x.k==='pay'?x.a:'',n:1},{h:'المتبقي',v:x=>x.bal,n:1}],X.mv,['الإجمالي','','','',L.total,L.paid,r2s(L.total-L.paid)]):'<p data-b style="color:#6b6888">لا يوجد</p>')+
   (X.cashBuy.length?`<h2 data-b>مشتريات انصرفت مباشرة</h2>`+ptable([{h:'التاريخ',v:r=>r.date},{h:'البيان',v:r=>r.desc||''},{h:'رقم الفاتورة',v:r=>r.invNo||''},{h:'من بطاقة',v:r=>(POTS.find(p=>p[0]===r.pot)||[])[1]||''},{h:'الضريبة',v:r=>SPN(r.vat)||'',n:1},{h:'المبلغ',v:r=>SPN(r.amt),n:1}],X.cashBuy,['الإجمالي','','','',X.cashBuy.reduce((a,r)=>a+SPN(r.vat),0),X.cashT]):'')+pfoot()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-cost]');if(!b)return;e.stopPropagation();e.preventDefault();tabState.co=b.dataset.cost||null;if(location.hash!=='#costmt')location.hash='costmt';else render();scrollTo(0,0)},true);

/* choose which companies / employees show on their spend card */
const pickOn=m=>!!(A.biz&&A.biz.pick&&A.biz.pick[m]);
function pickSheet(title,note,all,key,commitKey,unit,mode){const any=pickOn(mode)||all.some(o=>o[key]);
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="grab"></div><h3 style="margin:0 0 2px">${esc(title)}</h3><small style="color:var(--mute)">${esc(note)}</small>
   <input id="cpQ" placeholder="🔍 ابحث بالاسم" style="display:block;width:100%;box-sizing:border-box;margin:10px 0">
   <div id="cpL" style="display:grid;gap:6px;max-height:52vh;overflow:auto">${all.map(o=>`<label class="ftr" data-n="${esc(o.name)}"><span><b>${esc(o.name)}</b><small>${esc(o.supply||o.title||o.branch||(o.amount!=null?fm(o.amount)+' ر.س':''))}</small></span><input type="checkbox" class="sw" data-cp="${esc(o.id)}" ${o[key]||!any?'checked':''}></label>`).join('')}</div>
   <div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn pri" id="cpS" style="flex:1">حفظ</button><button type="button" class="btn cpon" id="cpA">✓ فتح الكل</button><button type="button" class="btn cpoff" id="cpN">✕ قفل الكل</button></div></div></div>`;
  const close=()=>$('#ovl').innerHTML='';$('#ov').onclick=e=>{if(e.target.id==='ov')close()};
  $('#cpQ').oninput=e=>{const q=e.target.value.trim();document.querySelectorAll('#cpL label').forEach(l=>l.hidden=q&&!l.dataset.n.includes(q))};
  $('#cpA').onclick=()=>document.querySelectorAll('#cpL input').forEach(i=>i.checked=true);$('#cpN').onclick=()=>document.querySelectorAll('#cpL input').forEach(i=>i.checked=false);
  $('#cpS').onclick=()=>{const on=new Set([...document.querySelectorAll('#cpL input:checked')].map(i=>i.dataset.cp));const allOn=on.size===all.length;
    all.forEach(o=>{if(!allOn&&on.has(o.id))o[key]=true;else delete o[key]});A.biz={...(A.biz||{}),pick:{...((A.biz||{}).pick||{}),[mode]:!allOn}};close();commit(allOn?'تظهر القائمة كاملة':on.size?'تم — '+on.size+' '+unit+' في البطاقة':'تم — ما فيه '+unit+' في البطاقة',commitKey,'meta')}}
const coPick=()=>pickSheet('اختر الشركات اللي تظهر في البطاقة','الشركة اللي عليها مستحق أو انصرف لها هالشهر تظهر دايم حتى لو ما اخترتها.',(A.companies||[]).slice().sort((a,b)=>String(a.name).localeCompare(b.name,'ar')).map(c=>Object.assign(c,{})),'pin','companies','شركة','co');
const stPick=()=>pickSheet('اختر الموظفين اللي تظهر في بطاقة الرواتب','الموظف اللي انصرف له جزء من راتبه هالشهر يظهر لين يكمل.',(A.staff||[]).filter(isWorking).slice().sort((a,b)=>String(a.name).localeCompare(b.name,'ar')),'payPin','staff','موظف','pay');
const fxPick=()=>pickSheet('اختر المصروفات الثابتة اللي تظهر في البطاقة','المصروف اللي سددت جزء منه هالشهر يظهر لين يكمل.',(A.fixedExp||[]).slice().sort((a,b)=>String(a.name).localeCompare(b.name,'ar')),'pin','fixedExp','مصروف','fixed');
document.addEventListener('click',e=>{if(e.target.closest('[data-fxpick]')){e.preventDefault();e.stopPropagation();fxPick();return}if(e.target.closest('[data-copick]')){e.preventDefault();e.stopPropagation();coPick()}else if(e.target.closest('[data-stpick]')){e.preventDefault();e.stopPropagation();stPick()}},true);

/* «تم التحويل»: pick where the money actually went out from, and when */
function xferForm(r){if(!r||!isPend(r)||!canEd('spend'))return;const pot=r.pot,P=POTS.find(p=>p[0]===pot),PB=spBalAll(pot),avail={...(PB.bal||{})};
  Object.entries(spResBy(pot,r.id)).forEach(([k,v])=>{if(k!=='_'&&avail[k]!=null)avail[k]=r2s(avail[k]-v)});
  const plist=Object.keys(avail).filter(k=>avail[k]>0.001).map(k=>[k,spSrcL(k)]),amt=SPN(r.amt);const pre={...(r.resSrc||{})};if(!Object.keys(pre).length&&plist.length===1)pre[plist[0][0]]=amt;
  openForm({title:'تم التحويل — '+P[1],fields:[{k:'paidOn',l:'تاريخ التحويل',t:'date',req:1,w:1,valid:()=>{const on=srcRead().filter(x=>x.v>0);if(!plist.length)return 'ما فيه رصيد في البطاقة — '+spWhere(pot);if(!on.length)return 'اختر مصدر التحويل';const t=r2s(on.reduce((a,x)=>a+x.v,0));if(Math.abs(t-amt)>0.009)return `المجموع ${fm(t)} لازم يساوي ${fm(amt)}`;const bad=on.find(x=>x.v>SPN(avail[x.k])+0.001);return bad?`المتاح في ${spSrcL(bad.k)} ${fm(avail[bad.k]||0)} ر.س بس`:''}}],row:{paidOn:todayIso()},
    hint:`${esc(spWho(r))} — <b class="n">${fm(amt)}</b> ر.س · مسجّل بتاريخ ${esc(r.date)}`,
    onSave:o=>{r.paySrc=Object.fromEntries(srcRead().filter(x=>x.v>0).map(x=>[x.k,x.v]));r.paidOn=o.paidOn;r.pend=null;r.resSrc=null;audit('تم التحويل','المصروفات',P[1]+' '+spWho(r)+' '+fm(amt));commit('تم تسجيل التحويل ✓','spend')}});
  const f=document.querySelector('#mf [data-f="paidOn"]');if(f){f.insertAdjacentHTML('afterend',`<div class="fl w srpay"><label>حوّلته من *</label>${plist.length?srcRowsHtml(plist,pre,avail):'<div class="hint" style="color:var(--bad)">ما فيه رصيد في البطاقة — '+esc(spWhere(pot))+'</div>'}</div>`);srcBind(()=>{},()=>amt)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-xfer]');if(!b)return;e.preventDefault();e.stopPropagation();xferForm((A.spend||[]).find(x=>x.id===b.dataset.xfer))},true);

/* tap the reserved line: list every «بعدين» payment of the card with where it is reserved from */
function spRsvSheet(pot){const P=POTS.find(x=>x[0]===pot)||[0,''],L0=(A.spend||[]).filter(r=>r.pot===pot&&isPend(r)).sort((a,b)=>String(a.date).localeCompare(b.date)),tot=r2s(L0.reduce((a,r)=>a+SPN(r.amt),0)),RB=spResBy(pot),ed=canEd('spend');
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="المحجوز"><div class="grab"></div>
   <div class="rhead"><span style="font-size:26px">🔒</span><div><h3>المحجوز لسداد</h3><small>${esc(P[1])} — بانتظار التحويل</small></div><b class="n">${fm(tot)}</b></div>
   <div class="rsvby">${Object.entries(RB).map(([k,v])=>`<span class="${k==='_'?'bad':''}">${k==='_'?'⚠️ بدون مصدر':SRC_I(k)+' '+esc(spSrcL(k).replace('تحويل ',''))}<b class="n">${fm(v)}</b></span>`).join('')}</div>
   ${L0.map(r=>`<div class="rsvrow"><div class="rsvt"><b>${esc(spWho(r)||'—')}</b><small>${esc(dl2(r.date))}${r.note?' · '+esc(r.note):''}${r.by?' · '+esc(nameOf(r.by)):''}</small><em class="${r.resSrc&&Object.keys(r.resSrc).length?'':'bad'}">${r.resSrc&&Object.keys(r.resSrc).length?'محجوز من '+esc(resTxt(r)):'⚠️ بدون مصدر — اضغط تعديل واختر المصدر'}</em></div>
     <div class="rsva"><b class="n">${fm(r.amt)}</b>${ed?`<span><button type="button" class="btn sm" data-rsved="${esc(r.id)}">تعديل</button><button type="button" class="btn sm pri" data-rsvx="${esc(r.id)}">✓ تم التحويل</button></span>`:''}</div></div>`).join('')||'<div class="wok">✓ ما فيه مبالغ محجوزة</div>'}</div></div>`;
  $('#ov').onclick=e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}const a=e.target.closest('[data-rsved],[data-rsvx]');if(!a)return;const r=(A.spend||[]).find(x=>x.id===(a.dataset.rsved||a.dataset.rsvx));$('#ovl').innerHTML='';if(!r)return;
    if(a.dataset.rsvx)xferForm(r);else spOutForm(r.pot,null,r.id)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sprsv]');if(!b||!b.dataset.sprsv||b.dataset.sprsv==='undefined')return;e.preventDefault();e.stopPropagation();spRsvSheet(b.dataset.sprsv)},true);

/* ---- report: each payment way (cash / banks / mada) — what came in, where it went, what is left ---- */
function srcFlow(){const R=RG(),inP=d=>{d=String(d).slice(0,10);return d>=R.from&&d<=R.to},brs=myBranches(),SRC=spSplitSrcs(),N=SPN;
  const POT=POTS.filter(p=>p[0]!=='br'),potL=k=>(POT.find(p=>p[0]===k)||[0,k])[1];
  const av=srcAvail(),cards={};POT.forEach(([k])=>cards[k]=spPot(k).bal||{});
  return SRC.map(([k,l])=>{const inc=[],out=[];let fee=0;
    (A.days||[]).filter(d=>inP(d.date)&&brs.includes(d.branch)).forEach(d=>{const r=adjRow(d);let v=0;
      if(k==='cash'){if(d.received)v=d.recvAmt!=null?N(d.recvAmt):dayRem(d)}
      else if(k==='mada'){const m=N(r.mada)+N(r.madaDriver);const f=m?cardFees({cardFees:A.cardFees||[]},d,m):0;v=m;fee+=f}
      else v=N((r.bank||{})[k.slice(5)]);
      if(v)inc.push({t:'مبيعات فرع '+d.branch,b:d.branch,date:d.date,a:v})});
    (A.spend||[]).filter(x=>x.pot==='pdpay'&&x.src===k&&inP(x.date)).forEach(x=>inc.push({t:'سداد دين شريك — '+(x.p||''),date:x.date,a:N(x.amt),pd:1}));
    if(k==='cash')(A.spend||[]).filter(x=>x.dir==='in'&&x.ret&&wSrc(x)==='cash'&&x.src!=='cash'&&inP(x.date)).forEach(x=>inc.push({t:'رجع من بطاقة '+potL(x.pot)+' ('+spSrcL(x.src)+')',date:x.date,a:-N(x.amt),rt:1}));
    (A.spend||[]).filter(x=>x.dir==='out'&&!isPend(x)&&x.paySrc&&N(x.paySrc[k])&&POT.some(p=>p[0]===x.pot)&&inP(x.paidOn||x.date)).forEach(x=>out.push({date:x.paidOn||x.date,pot:x.pot,card:potL(x.pot),t:spWho(x)||x.desc||'—',inv:x.invNo||'',a:N(x.paySrc[k]),r:x}));
    out.sort((a,b)=>String(a.date).localeCompare(b.date));
    const sales=r2s(inc.filter(x=>!x.pd&&!x.rt).reduce((s,x)=>s+x.a,0)),pdIn=r2s(inc.filter(x=>x.pd).reduce((s,x)=>s+x.a,0)),rtIn=r2s(inc.filter(x=>x.rt).reduce((s,x)=>s+x.a,0)),incT=r2s(sales+pdIn+rtIn-fee),outT=r2s(out.reduce((s,x)=>s+x.a,0));
    const inCards=POT.map(([p])=>[potL(p),r2s(N(cards[p][k]))]).filter(x=>Math.abs(x[1])>0.009),free=r2s(N(av[k])),close=r2s(free+inCards.reduce((s,x)=>s+x[1],0)),open=r2s(close-incT+outT);
    const rsv=(A.spend||[]).filter(x=>isPend(x)&&x.resSrc&&N(x.resSrc[k])).map(x=>({card:potL(x.pot),t:spWho(x)||'—',date:x.date,a:N(x.resSrc[k])})),rsvT=r2s(rsv.reduce((s,x)=>s+x.a,0));
    const byCard={};out.forEach(x=>byCard[x.card]=r2s((byCard[x.card]||0)+x.a));
    const byBr={};inc.filter(x=>x.b).forEach(x=>byBr[x.b]=r2s((byBr[x.b]||0)+x.a));
    return {k,l,inc,out,fee:r2s(fee),sales,pdIn,incT,outT,open,close,free,inCards,rsv,rsvT,byCard,byBr,left:k==='cash'?cashData(brs).pend:0}}).filter(s=>s.incT||s.outT||Math.abs(s.close)>0.009||Math.abs(s.open)>0.009)}
PDF.srcflow=()=>{{const fb=tabState.flowB&&myBranches().includes(tabState.flowB)?tabState.flowB:null;if(tabState.flowK==='cashg'||fb)return PDF.flowb(tabState.flowK||'cashg',fb)}const fk=tabState.flowK==='cashg'?'cash':tabState.flowK;const F=srcFlow().filter(s=>!fk||s.k===fk),T=f=>r2s(F.reduce((a,s)=>a+f(s),0)),ic=k=>k==='cash'?'💵':k==='mada'?'💳':'🏦',nm=s=>s.l.replace(/^تحويل /,'');
  let h=pdfHead('تقرير وسائل الدفع',null,['المتبقي في كل الوسائل',fm(T(s=>s.close))+' ر.س'])+
   pk([['الوارد',T(s=>s.incT)],['المصروف',T(s=>s.outT)],['المتبقي',T(s=>s.close)],...(T(s=>s.rsvT)?[['منه محجوز لسداد',T(s=>s.rsvT)]]:[])])+
   '<h2 data-b>الملخص حسب وسيلة الدفع</h2>'+ptable([{h:'الوسيلة',v:s=>nm(s)},{h:'رصيد سابق',v:s=>s.open,n:1},{h:'الوارد',v:s=>s.incT,n:1},{h:'المصروف',v:s=>s.outT,n:1},{h:'المتبقي',v:s=>s.close,n:1},{h:'محجوز',v:s=>s.rsvT,n:1},{h:'المتاح',v:s=>r2s(s.close-s.rsvT),n:1}],F,['الإجمالي',T(s=>s.open),T(s=>s.incT),T(s=>s.outT),T(s=>s.close),T(s=>s.rsvT),T(s=>s.close-s.rsvT)]);
  /* spending of all ways together, by card */
  const cards={};F.forEach(s=>Object.entries(s.byCard).forEach(([c,a])=>{cards[c]=cards[c]||{};cards[c][s.k]=a}));
  if(Object.keys(cards).length)h+='<h2 data-b>المصروف حسب البطاقة ووسيلة الدفع</h2>'+ptable([{h:'البطاقة',v:r=>r[0]},...F.map(s=>({h:nm(s),v:r=>r[1][s.k]||0,n:1})),{h:'الإجمالي',v:r=>Object.values(r[1]).reduce((a,b)=>a+b,0),n:1}],Object.entries(cards).sort((a,b)=>Object.values(b[1]).reduce((x,y)=>x+y,0)-Object.values(a[1]).reduce((x,y)=>x+y,0)),['الإجمالي',...F.map(s=>s.outT),T(s=>s.outT)]);
  const un=(A.spend||[]).filter(x=>isPend(x)&&!(x.resSrc&&Object.keys(x.resSrc).length));if(un.length)h+=`<div class="note" data-b>⚠️ فيه ${un.length} سداد محجوز بدون مصدر (${fm(un.reduce((a,x)=>a+SPN(x.amt),0))} ر.س) — حدد مصدره عشان يظهر تحت وسيلته.</div>`;
  F.forEach(s=>{let n=0;const H3=t=>`<h3 data-b>${++n}. ${t}</h3>`;
    h+=`<div class="mhd" data-b data-pb><span>${ic(s.k)} ${esc(nm(s))}</span><small>المتبقي ${fm(s.close)} ر.س</small></div>`+pk([['رصيد سابق',s.open],['الوارد',s.incT],['المصروف',s.outT],['المتبقي',s.close]]);
    const inRows=[...Object.entries(s.byBr).map(([b,a])=>['مبيعات فرع '+b+(s.k==='cash'?' (المستلم)':''),a]),...(s.pdIn?[['سداد ديون شركاء',s.pdIn]]:[]),...(s.fee?[['رسوم البطاقات (تنخصم)',-s.fee]]:[])];
    h+=H3('الوارد')+ptable([{h:'البند',v:r=>r[0]},{h:'المبلغ',v:r=>r[1],n:1}],inRows,['إجمالي الوارد',s.incT]);
    if(s.k==='cash'&&s.left>0.009)h+=`<div class="note" data-b>نقد باقي في الفروع ما انستلم للحين: <b>${fm(s.left)} ر.س</b> — ما ينحسب في الوارد لين تستلمه.</div>`;
    if(s.out.length){const byC=Object.entries(s.byCard).sort((a,b)=>b[1]-a[1]);
      h+=H3('وين انصرف — حسب البطاقة')+ptable([{h:'البطاقة',v:r=>r[0]},{h:'المبلغ',v:r=>r[1],n:1},{h:'النسبة',v:r=>s.outT?Math.round(r[1]/s.outT*100)+'%':''}],byC,['الإجمالي',s.outT,'100%']);
      h+=H3('تفاصيل المصروف');byC.forEach(([c,a])=>{const rows=s.out.filter(x=>x.card===c);h+=`<div class="sub" data-b><span>${esc(c)} (${rows.length})</span><span>${fm(a)} ر.س</span></div>`+ptable([{h:'التاريخ',v:r=>r.date},{h:'البيان',v:r=>r.t},{h:'الفاتورة',v:r=>r.inv},{h:'المبلغ',v:r=>r.a,n:1}],rows)})}
    else h+=H3('وين انصرف')+'<div class="note" data-b>ما انصرف شي من هذي الوسيلة في الفترة.</div>';
    h+=H3('وين المتبقي')+ptable([{h:'المكان',v:r=>r[0]},{h:'المبلغ',v:r=>r[1],n:1}],[['غير موزع (في الوسيلة نفسها)',s.free],...s.inCards.map(([c,a])=>['في بطاقة '+c,a])],['المتبقي',s.close]);
    if(s.rsv.length)h+=H3('🔒 المحجوز لسداد (بانتظار التحويل)')+ptable([{h:'التاريخ',v:r=>r.date},{h:'البطاقة',v:r=>r.card},{h:'البيان',v:r=>r.t},{h:'المبلغ',v:r=>r.a,n:1}],s.rsv,['الإجمالي','','',s.rsvT])});
  if(!F.length)h+='<div class="note" data-b>ما فيه حركات في هذي الفترة.</div>';
  return {name:'تقرير-وسائل-الدفع',html:h+pfoot()}};
document.addEventListener('click',e=>{if(e.target.closest('[data-srcxp]')){e.preventDefault();e.stopPropagation();exportSheet('srcflow')}},true);

/* monthly budget per spend card: a bar of how much of this month's budget is used (pay-later counts too) */
const spBudget=k=>Number((((A.biz||{}).budgets)||{})[k])||0;
function spMonthUsed(k,ym){ym=ym||thisMonth();if(k==='br'){const bs=myBranches();let t=0;(A.days||[]).filter(d=>String(d.date).slice(0,7)===ym&&bs.includes(d.branch)).forEach(d=>expRowsOf(d).forEach(e=>{if(['gas','fuel','other'].includes(e.c))t+=Number(e.a)||0}));return r2s(t)}return r2s((A.spend||[]).filter(r=>r.pot===k&&r.dir==='out'&&String(isPend(r)?r.date:(r.paidOn||r.date)).slice(0,7)===ym).reduce((a,r)=>a+SPN(r.amt),0))}
function spBudBar(k,mini){if(!fOn('budget'))return '';const b=spBudget(k);const ym=RG().to.slice(0,7);
  if(!b)return !mini&&isAdmin()?`<button type="button" class="budset" data-budset="${k}">🎯 حدد ميزانية شهرية لهذي البطاقة</button>`:'';
  const u=spMonthUsed(k,ym),pc=Math.round(u/b*100),cl=pc>=100?'over':pc>=80?'warn':'ok';
  return `<div class="budbar ${cl}" ${!mini&&isAdmin()?`data-budset="${k}" role="button"`:''}><div class="budt"><span>🎯 ميزانية ${esc(ymName(ym))}: ${fm(b)}</span><b class="n">${pc}%</b></div><div class="budtr"><i style="width:${Math.min(100,pc)}%"></i></div>${mini?'':`<small>${pc>=100?`تجاوزت الميزانية بـ ${fm(u-b)} ر.س`:`صرفت ${fm(u)} — باقي ${fm(b-u)} ر.س`}</small>`}</div>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-budset]');if(!t||!isAdmin())return;e.preventDefault();e.stopPropagation();const k=t.dataset.budset,P=POTS.find(p=>p[0]===k)||[0,k];
  openForm({title:'ميزانية '+P[1],row:{amt:spBudget(k)||''},fields:[{k:'amt',l:'الميزانية الشهرية (ر.س) — اتركها فاضية للإلغاء',t:'num',w:1}],
   onSave:o=>{const v=SPN(o.amt);A.biz={...(A.biz||{})};A.biz.budgets={...(A.biz.budgets||{})};if(v>0)A.biz.budgets[k]=v;else delete A.biz.budgets[k];audit('تعديل','الميزانية',P[1]+': '+(v>0?fm(v):'إلغاء'));commit('تم حفظ الميزانية ✓')}})},true);

/* ---- warehouse keeper: home panel, top-up requests, low-balance alert, quick repeat ---- */
const isWhK=()=>!!ME&&ME.role==='wh';
const whAvail=()=>r2s(spBalAll('wh').rem-spPendSum('wh')-(typeof whPendT==='function'?whPendT():0));
const whLow=()=>Number(((A.biz||{}).whLow))||0;
const whReqs=()=>(A.spend||[]).filter(r=>r.pot==='wh'&&r.dir==='req'&&r.kind!=='ret'&&!r.st);
function whQuick(){const since=new Date(Date.now()-120*864e5).toISOString().slice(0,10),c={};
  (A.spend||[]).filter(r=>r.pot==='wh'&&r.dir==='out'&&r.kind!=='inv'&&r.desc&&String(r.date)>=since).forEach(r=>{const k=r.desc+'|'+(r.coName||'');c[k]=c[k]||{desc:r.desc,coName:r.coName||'',n:0};c[k].n++});
  return Object.values(c).sort((a,b)=>b.n-a.n).slice(0,6)}
function whDash(){if(!(typeof isCustody==='function'&&isCustody()))return '';const av=whAvail(),low=whLow(),td=todayIso(),ym=td.slice(0,7);
  const outs=(A.spend||[]).filter(r=>r.pot==='wh'&&r.dir==='out'&&!isPend(r));const sum=f=>r2s(outs.filter(f).reduce((a,r)=>a+SPN(r.amt),0));
  const last=[...outs].sort((a,b)=>String(b.date).localeCompare(a.date)||String(b.at||'').localeCompare(a.at||'')).slice(0,5);
  const unpaid=(A.companies||[]).map(c=>[c,typeof coLedger==='function'?coLedger(c.id).due:0]).filter(x=>x[1]>0);
  const q=whQuick(),lastOne=last[0],myReq=(A.spend||[]).filter(r=>r.pot==='wh'&&r.dir==='req'&&r.kind!=='ret'&&r.by===ME.username).sort((a,b)=>String(b.at).localeCompare(a.at))[0];
  return `<div class="whd">
   <div class="wcard wme big"><div class="wtop"><span>عهدة المستودع — المتاح</span><span class="wic2">📦</span></div><div class="wbal">${cur$(av)}${fOn('whreq')&&low&&av<low?`<small style="color:#ffe1dc">⚠️ أقل من الحد (${fm(low)} ر.س)</small>`:''}</div>
    <div class="wmini"><span>صرف اليوم<b class="n">${fm(sum(r=>r.date===td))}</b></span><span>صرف ${esc(ymName(ym))}<b class="n">${fm(sum(r=>String(r.date).slice(0,7)===ym))}</b></span></div>
    <div class="whbtns"><a class="btn" href="#spend" data-sp="wh">📦 حركات العهدة</a>${fOn('whreq')?'<button type="button" class="btn" data-whreq>💵 اطلب تعبئة</button>':''}<button type="button" class="btn" data-whret>↩️ رجّعت الباقي</button></div>
    ${(()=>{const m=(A.spend||[]).filter(r=>r.pot==='wh'&&r.dir==='req'&&r.kind==='ret'&&r.by===ME.username).sort((a,b)=>String(b.at).localeCompare(a.at))[0];return m&&!m.st?`<div class="whst">⏳ رجّعت ${fm(m.amt)} ر.س — بانتظار تأكيد المدير</div>`:m&&m.st==='ok'&&String(m.okAt||'').slice(0,10)>=new Date(Date.now()-3*864e5).toISOString().slice(0,10)?`<div class="whst">✓ المدير أكّد استلام ${fm(m.amt)} ر.س</div>`:m&&m.st==='no'&&String(m.okAt||'').slice(0,10)>=new Date(Date.now()-3*864e5).toISOString().slice(0,10)?`<div class="whst">✕ المدير رفض إرجاع ${fm(m.amt)} ر.س</div>`:''})()}
    ${myReq&&!myReq.st?`<div class="whst">⏳ طلبت تعبئة ${fm(myReq.amt)} ر.س — بانتظار المدير</div>`:myReq&&myReq.st==='ok'&&String(myReq.okAt||'').slice(0,10)>=new Date(Date.now()-3*864e5).toISOString().slice(0,10)?`<div class="whst">✓ المدير اعتمد طلب التعبئة (${fm(myReq.amt)} ر.س)</div>`:''}</div>
   ${typeof whPendCard==='function'?whPendCard():''}${typeof whAckedCard==='function'?whAckedCard():''}
   ${q.length||lastOne?`<div class="card"><header><h3>⚡ تسجيل سريع</h3></header><div class="whq">${lastOne?`<button type="button" class="whqb rep" data-whrep>↻ كرر آخر شراء<small>${esc(lastOne.desc||'')} · ${fm(lastOne.amt)}</small></button>`:''}${q.map((x,i)=>`<button type="button" class="whqb" data-whq="${i}">${esc(x.desc)}${x.coName?`<small>${esc(x.coName)}</small>`:''}</button>`).join('')}</div></div>`:''}
   ${last.length?`<div class="card"><header><h3>آخر المشتريات</h3></header><div class="wdays">${last.map(r=>`<div><span><b>${esc(r.desc||spWho(r)||'—')}</b><small> — ${esc(dl2(r.date))}${r.coName?' · '+esc(r.coName):''}</small></span><b class="n">${fm(r.amt)}</b></div>`).join('')}</div></div>`:''}
   ${unpaid.length?`<a class="card whunp" href="#invoices"><header><h3>🧾 فواتير تنتظر سداد</h3><small>${unpaid.length}</small></header><div class="wdays">${unpaid.slice(0,4).map(([c,v])=>`<div><span>${esc(c.name)}</span><b class="n">${fm(v)}</b></div>`).join('')}</div></a>`:''}
  </div>`}
function whAdminBox(){if(!isAdmin())return '';if(!fOn('whreq'))return whRetBox()+whPendCard();const q=whReqs(),low=whLow();
  return `${whRetBox()}${whPendCard()}${q.length?`<div class="card pdreq"><header><h3>💵 طلبات تعبئة العهدة</h3><small>${q.length}</small></header><div class="wdays">${q.map(r=>`<div><span><b>${fm(r.amt)} ر.س</b><small> — ${esc(nameOf(r.by||''))} · ${esc(dl2(r.date))}${r.note?' · '+esc(r.note):''}</small></span><span class="pdra"><button type="button" class="btn sm pri" data-whok="${esc(r.id)}">✓ اعتماد</button><button type="button" class="btn sm" data-whno="${esc(r.id)}">✕</button></span></div>`).join('')}</div></div>`:''}
   <button type="button" class="btn" style="width:100%;margin:8px 0" data-whlow>🔔 حد تنبيه العهدة: ${low?fm(low)+' ر.س':'غير محدد'}</button>`}
document.addEventListener('click',e=>{const t=e.target;let b;
  if(t.closest('[data-whout]')){spOutForm('wh');return}
  if(b=t.closest('[data-whq]')){const x=whQuick()[+b.dataset.whq];if(x)spOutForm('wh',null,null,{pre:{desc:x.desc,coName:x.coName||''}});return}
  if(t.closest('[data-whrep]')){const l=(A.spend||[]).filter(r=>r.pot==='wh'&&r.dir==='out'&&r.kind!=='inv'&&!isPend(r)).sort((a,b)=>String(b.date).localeCompare(a.date)||String(b.at||'').localeCompare(a.at||''))[0];if(l)spOutForm('wh',null,null,{pre:{desc:l.desc,coName:l.coName||'',amt:l.amt}});return}
  if(t.closest('[data-whreq]')){if(whReqs().some(r=>r.by===ME.username)){toast('عندك طلب تعبئة ينتظر المدير');return}
    openForm({title:'طلب تعبئة العهدة',row:{amt:''},hint:`المتاح الحين: <b class="n">${fm(whAvail())}</b> ر.س — الطلب يوصل للمدير ويعتمده`,fields:[{k:'amt',l:'المبلغ المطلوب',t:'num',req:1},{k:'note',l:'ملاحظة (اختياري)',t:'text',w:1}],
      onSave:o=>{A.spend=A.spend||[];A.spend.push({id:uid('rq'),pot:'wh',dir:'req',amt:SPN(o.amt),note:o.note||null,date:todayIso(),by:ME.username,at:new Date().toISOString()});audit('طلب','تعبئة العهدة',fm(o.amt));commit('تم إرسال الطلب للمدير ✓','spend')}});return}
  if(b=t.closest('[data-whok],[data-whno]')){if(!isAdmin())return;const r=(A.spend||[]).find(x=>x.id===(b.dataset.whok||b.dataset.whno));if(!r)return;
    if(b.dataset.whno){if(!confirm('ترفض طلب التعبئة؟'))return;r.st='no';r.okBy=ME.username;r.okAt=new Date().toISOString();commit('تم رفض الطلب','spend');return}
    r.st='ok';r.okBy=ME.username;r.okAt=new Date().toISOString();audit('اعتماد','تعبئة العهدة',fm(r.amt));commit('','spend');spInForm('wh');toast(`سجّل الإيراد للعهدة بمبلغ ${fm(r.amt)} ر.س واختر المصدر`);return}
  if(t.closest('[data-whlow]')){if(!isAdmin())return;openForm({title:'حد تنبيه عهدة المستودع',row:{amt:whLow()||''},fields:[{k:'amt',l:'نبهني إذا نزل المتاح تحت (ر.س) — فاضي للإلغاء',t:'num',w:1}],
    onSave:o=>{const v=SPN(o.amt);A.biz={...(A.biz||{})};if(v>0)A.biz.whLow=v;else delete A.biz.whLow;commit('تم الحفظ ✓')}});return}
},true);

/* ---- تقرير وسائل الدفع: what came in, where it went, what is left — and anything that has no explanation ---- */
const bankRec=()=>((A.biz||{}).bankRec)||{};
V.flow=()=>{const fb=tabState.flowB&&myBranches().includes(tabState.flowB)?tabState.flowB:null;if(tabState.flowK==='cashg')return flowBranch('cashg',fb);if(fb)return flowBranch(tabState.flowK||'cashg',fb);if(tabState.flowK)return flowOne(tabState.flowK);const F=srcFlow(),R=RG(),N=SPN,nm=s=>s.l.replace(/^تحويل /,''),ic=k=>k==='cash'?'💵':k==='mada'?'💳':'🏦';const T=f=>r2s(F.reduce((a,s)=>a+f(s),0));
  const inT=T(s=>s.incT),outT=T(s=>s.outT),closeT=T(s=>s.close),openT=T(s=>s.open),left=(F.find(s=>s.k==='cash')||{}).left||0;
  const cards={};F.forEach(s=>Object.entries(s.byCard).forEach(([c,a])=>cards[c]=r2s((cards[c]||0)+a)));const cardL=Object.entries(cards).sort((a,b)=>b[1]-a[1]);
  const pdIn=T(s=>s.pdIn),fees=T(s=>s.fee);
  /* things with no explanation */
  const inP=d=>String(d).slice(0,10)>=R.from&&String(d).slice(0,10)<=R.to,brs=myBranches();
  const fdx=(A.days||[]).filter(d=>brs.includes(d.branch)&&inP(d.date)&&d.match==='diff').reduce((a,d)=>a+(d.diffType==='over'?1:-1)*N(d.diffAmt),0);
  const shd=(A.shifts||[]).filter(x=>x.st==='ok'&&x.diff&&brs.includes(x.branch)&&inP(x.date)).reduce((a,x)=>a+x.diff,0);
  const BR=bankRec(),bkd=Object.entries(BR).reduce((a,[k,v])=>a+N(v.diff),0);
  const noSrc=(A.spend||[]).filter(x=>isPend(x)&&!(x.resSrc&&Object.keys(x.resSrc).length)).reduce((a,x)=>a+N(x.amt),0);
  const U=[['فروقات فودكس (عجز وفائض)',r2s(fdx),'#branches'],['فروقات تسليم الورديات',r2s(shd),'#daily'],['فرق مطابقة البنك',r2s(bkd),''],['مبالغ محجوزة بدون مصدر',-r2s(noSrc),'#spend']].filter(x=>Math.abs(x[1])>0.009);
  const uT=r2s(U.reduce((a,x)=>a+x[1],0));
  const row=(t,v,sub,cls)=>`<div class="flr ${cls||''}"><span>${t}${sub?`<small>${sub}</small>`:''}</span><b class="n">${fm(v)}</b></div>`;
  return `<div class="ph"><div><h2>وسائل الدفع</h2><p>${esc(R.label)} — وش دخل، ووين راح، ووش الباقي.</p></div><button type="button" class="btn" data-srcxp><svg class="i"><use href="#i-dl"/></svg>تقرير</button></div>${rgChip('g',1)}
   ${flowPick()}<div class="flsum"><span>رصيد أول الفترة<b class="n">${fm(openT)}</b></span><em>+</em><span>دخل<b class="n good">${fm(inT)}</b></span><em>−</em><span>راح<b class="n bad">${fm(outT)}</b></span><em>=</em><span>الباقي<b class="n">${fm(closeT)}</b></span></div>
   <div class="card fl1"><header><h3>① وش دخل</h3><b class="n">${fm(inT)}</b></header>
    ${F.filter(s=>s.sales).map(s=>row(`${ic(s.k)} ${esc(nm(s))}`,s.sales,s.k==='cash'?'النقد اللي استلمته من الفروع':'')).join('')}${pdIn?row('🤝 سداد ديون الشركاء',pdIn):''}${fees?row(typeof feeVatOn==='function'&&feeVatOn()?'رسوم الشبكة + ضريبتها 15% (تنخصم)':'رسوم الشبكة (تنخصم)',-fees,'','neg'):''}</div>
   <div class="card fl1"><header><h3>② وين راح</h3><b class="n">${fm(outT)}</b></header>
    ${cardL.length?cardL.map(([c,a])=>row(esc(c),a,inT?Math.round(a/inT*100)+'% من اللي دخل':'')).join(''):'<div class="wok">ما انصرف شي في الفترة</div>'}</div>
   <div class="card fl1"><header><h3>③ وين الباقي</h3><b class="n">${fm(closeT)}</b></header>
    ${F.map(s=>{const bk=s.k.startsWith('bank:'),rc=BR[s.k];return `<div class="flr"><span>${ic(s.k)} ${esc(nm(s))}<small>${s.inCards.length?'منها في البطاقات '+fm(s.inCards.reduce((a,x)=>a+x[1],0)):'كله في الحساب'}${bk?(rc?` · ${Math.abs(N(rc.diff))<0.01?'<b class="good">مطابق للبنك ✓</b>':`<b class="bad">فرق مع البنك ${fm(rc.diff)}</b>`} (${esc(dl2(String(rc.at).slice(0,10)))})`:' · ما تطابق مع البنك'):''}</small></span><b class="n">${fm(s.close)}</b>${bk&&isAdmin()?`<button type="button" class="btn sm" data-bkrec="${esc(s.k)}" data-book="${s.close}">مطابقة</button>`:''}</div>`}).join('')}
    ${left>0.009?row('🏪 نقد في الفروع ما انستلم',left,'ما ينحسب في الباقي لين تستلمه','muted'):''}</div>
   <div class="card fl1 ${U.length?'flbad':'flok'}"><header><h3>④ فرق ما له تفسير</h3><b class="n">${fm(uT)}</b></header>
    ${U.length?U.map(([t,v,h])=>`<a class="flr" ${h?`href="${h}"`:''}><span>${t}</span><b class="n ${v<0?'bad':'good'}">${fm(v)}</b></a>`).join('')+'<div class="flhint">اضغط على أي بند تشوف تفاصيله وتصححه.</div>':'<div class="wok">✓ كل ريال معروف وين راح</div>'}</div>`};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bkrec]');if(!b||!isAdmin())return;e.preventDefault();const k=b.dataset.bkrec,book=SPN(b.dataset.book),L=spSrcL(k).replace('تحويل ','');
  openForm({title:'مطابقة '+L,row:{act:''},hint:`الرصيد في البرنامج: <b class="n">${fm(book)}</b> ر.س — افتح تطبيق البنك واكتب الرصيد اللي تشوفه الحين.${RG().to<todayIso()?'<br>⚠️ الفترة المختارة قديمة — للمطابقة الصحيحة اختر الشهر الحالي.':''}`,fields:[{k:'act',l:'رصيد البنك الحين (ر.س)',t:'num',req:1}],
   onSave:o=>{const act=SPN(o.act),diff=r2s(act-book);A.biz={...(A.biz||{})};A.biz.bankRec={...bankRec(),[k]:{actual:act,book,diff,at:new Date().toISOString(),by:ME.username}};audit('مطابقة البنك',L,`البنك ${fm(act)} · البرنامج ${fm(book)}`);commit(Math.abs(diff)<0.01?'مطابق ✓':`فيه فرق ${fm(diff)} ر.س — راجع حركات ${L}`)}})},true);

/* choose one payment way (cash, a bank, mada) and see it in full */
function flowPick(){const L=spSplitSrcs(),k=tabState.flowK||'',bs=myBranches().filter(b=>salesBranches(S).includes(b)),fb=tabState.flowB||'';
  const brRow=bs.length>1?`<div class="flpick flbr"><span>الفرع:</span>${[['','كل الفروع'],...bs.map(b=>[b,'فرع '+b])].map(([x,l])=>`<button type="button" data-flowb="${esc(x)}" aria-pressed="${x===fb}">${esc(l)}</button>`).join('')}</div>`:'';
  return brRow+`<div class="flpick">${[...(fb?[]:[['','الكل']]),['cashg','النقد'],...L.map(([x,l])=>[x,l.replace(/^تحويل /,'')])].map(([x,l])=>`<button type="button" data-flowk="${esc(x)}" aria-pressed="${x===k}">${esc(l)}</button>`).join('')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-flowk],[data-flowb]');if(!b)return;if(b.dataset.flowb!=null){tabState.flowB=b.dataset.flowb||null;if(tabState.flowB&&!tabState.flowK)tabState.flowK='cashg'}else tabState.flowK=b.dataset.flowk||null;render()});
function flowOne(k){const s=srcFlow().find(x=>x.k===k),R=RG(),nm=spSrcL(k).replace(/^تحويل /,''),ic=k==='cash'?'💵':k==='mada'?'💳':'🏦';
  const head=`<div class="ph"><div><h2>وسائل الدفع — ${esc(nm)}</h2><p>${esc(R.label)} — الإيرادات والمصروف بالتفصيل، وكم الباقي ووين مكانه.</p></div><button type="button" class="btn" data-srcxp><svg class="i"><use href="#i-dl"/></svg>تقرير</button></div>${rgChip('g',1)}${flowPick()}`;
  if(!s)return head+'<div class="empty">ما فيه حركات لهذي الوسيلة في الفترة</div>';
  const row=(t,sub,v,cls)=>`<div class="flr ${cls||''}"><span>${t}${sub?`<small>${sub}</small>`:''}</span><b class="n">${fm(v)}</b></div>`;
  const byDate={};s.inc.forEach(x=>{const d=x.date;byDate[d]=byDate[d]||[];byDate[d].push(x)});
  const days=Object.keys(byDate).sort().reverse();
  const cards=Object.entries(s.byCard).sort((a,b)=>b[1]-a[1]);
  const BR=bankRec()[k];
  return head+`<div class="flsum"><span>رصيد أول الفترة<b class="n">${fm(s.open)}</b></span><em>+</em><span>إيرادات<b class="n good">${fm(s.incT)}</b></span><em>−</em><span>مصروف<b class="n bad">${fm(s.outT)}</b></span><em>=</em><span>الباقي<b class="n">${fm(s.close)}</b></span></div>
   <div class="card fl1"><header><h3>① الإيرادات من ${esc(nm)}</h3><b class="n">${fm(s.incT)}</b></header>
    ${Object.entries(s.byBr).map(([b,a])=>row(`فرع ${esc(b)}`,k==='cash'?'النقد اللي استلمته':'',a)).join('')}${s.pdIn?row('🤝 سداد ديون الشركاء','',s.pdIn):''}${s.fee?row(typeof feeVatOn==='function'&&feeVatOn()?'رسوم الشبكة + ضريبتها 15% (تنخصم)':'رسوم الشبكة (تنخصم)','',-s.fee,'neg'):''}
    ${days.length?`<div class="flsub">يوم بيوم</div><div class="wdays">${days.map(d=>`<div><span><b>${esc(dl2(d))}</b><small> — ${byDate[d].map(x=>x.pd?'سداد دين':'فرع '+(x.b||'')).join(' + ')}</small></span><b class="n">${fm(byDate[d].reduce((a,x)=>a+x.a,0))}</b></div>`).join('')}</div>`:''}</div>
   <div class="card fl1"><header><h3>② المصروف من ${esc(nm)}</h3><b class="n">${fm(s.outT)}</b></header>
    ${cards.length?cards.map(([c,a])=>{const L=s.out.filter(x=>x.card===c).sort((x,y)=>String(y.date).localeCompare(x.date));return `<div class="flsub"><span>${esc(c)} (${L.length})</span><b class="n">${fm(a)}</b></div><div class="wdays">${L.map(x=>`<div><span><b>${esc(x.t)}</b><small> — ${esc(dl2(x.date))}${x.inv?' · فاتورة '+esc(x.inv):''}</small></span><b class="n">${fm(x.a)}</b></div>`).join('')}</div>`}).join(''):'<div class="wok">ما انصرف شي من هذي الوسيلة في الفترة</div>'}</div>
   <div class="card fl1"><header><h3>③ الباقي ووين مكانه</h3><b class="n">${fm(s.close)}</b></header>
    ${row(`${ic} في ${esc(nm)} نفسه`,'ما توزع على أي بطاقة',s.free)}
    ${s.inCards.map(([c,a])=>row('في بطاقة '+esc(c),'تحوّل لها وما انصرف للحين',a)).join('')}
    ${s.rsvT?row('🔒 منه محجوز لسداد','بانتظار التحويل',s.rsvT,'muted'):''}
    ${k==='cash'&&s.left>0.009?row('🏪 في الفروع ما انستلم','ما ينحسب في الباقي لين تستلمه',s.left,'muted'):''}
    ${k.startsWith('bank:')?`<div class="flr"><span>مطابقة البنك<small>${BR?(Math.abs(SPN(BR.diff))<0.01?'<b class="good">مطابق ✓</b>':`<b class="bad">فرق ${fm(BR.diff)}</b>`)+' — '+esc(dl2(String(BR.at).slice(0,10))):'ما تطابق مع البنك للحين'}</small></span>${isAdmin()?`<button type="button" class="btn sm" data-bkrec="${esc(k)}" data-book="${s.close}">مطابقة</button>`:''}</div>`:''}</div>`}

/* one branch: what its sales brought in by this payment way, what it spent from its own cash before handing over, and where the rest is */
function flowBranch(k,b){const R=RG(),N=SPN,inP=d=>String(d).slice(0,10)>=R.from&&String(d).slice(0,10)<=R.to,nm=k==='cashg'?'النقد':spSrcL(k).replace(/^تحويل /,''),bs=b?[b]:myBranches(),bl=b?'فرع '+b:'كل الفروع';
  const days=(A.days||[]).filter(d=>bs.includes(d.branch)&&inP(d.date)).sort((x,y)=>String(y.date).localeCompare(x.date));
  const head=`<div class="ph"><div><h2>${esc(bl)} — ${esc(nm)}</h2><p>${esc(R.label)} — إيرادات الفرع، ووش انصرف منها، ووين الباقي.</p></div><button type="button" class="btn" data-srcxp><svg class="i"><use href="#i-dl"/></svg>تقرير</button></div>${rgChip('g',1)}${flowPick()}`;
  const row=(t,sub,v,cls)=>`<div class="flr ${cls||''}"><span>${t}${sub?`<small>${sub}</small>`:''}</span><b class="n">${fm(v)}</b></div>`;
  if(k==='cash'){const L=days.filter(d=>d.received).map(d=>[d,d.recvAmt!=null?N(d.recvAmt):dayRem(d)]).filter(x=>x[1]);const t=r2s(L.reduce((a,x)=>a+x[1],0)),lf=r2s(days.filter(d=>!d.received).reduce((a,d)=>a+Math.max(0,dayRem(d)),0));
    return head+`<div class="card fl1"><header><h3>① النقد اللي استلمته من ${esc(bl)}</h3><b class="n">${fm(t)}</b></header>${L.length?`<div class="wdays">${L.map(([d,a])=>`<div><span><b>${esc(dl2(d.date))}</b>${b?'':`<small> — فرع ${esc(d.branch)}</small>`}${d.recvBy?`<small> · استلمه ${esc(nameOf(d.recvBy))}</small>`:''}</span><b class="n">${fm(a)}</b></div>`).join('')}</div>`:'<div class="wok">ما استلمت شي للحين</div>'}${lf>0.009?row('🏪 عند الفرع ما انستلم','ينتظر التسليم',lf):''}</div>
     <div class="card fl1"><header><h3>② وين راح</h3></header><div class="flhint" style="padding:12px 16px">النقد المستلم يصير في محفظتك، والصرف منه مشترك لكل الفروع.</div><div style="padding:0 16px 12px"><button type="button" class="btn sm" data-flowb="">عرض النقد المستلم لكل الفروع</button></div></div>`}
  if(k!=='cash'&&k!=='cashg'){const amt=d=>{const r=adjRow(d);return k==='mada'?N(r.mada)+N(r.madaDriver):N((r.bank||{})[k.slice(5)])};const L=days.map(d=>[d,amt(d)]).filter(x=>x[1]);const t=r2s(L.reduce((a,x)=>a+x[1],0));
    return head+`<div class="card fl1"><header><h3>① إيرادات ${esc(nm)} — ${esc(bl)}</h3><b class="n">${fm(t)}</b></header>${L.length?`<div class="wdays">${L.map(([d,a])=>`<div><span><b>${esc(dl2(d.date))}</b></span><b class="n">${fm(a)}</b></div>`).join('')}</div>`:'<div class="wok">ما فيه إيرادات</div>'}</div>
     <div class="card fl1"><header><h3>② وين راحت</h3></header><div class="flhint" style="padding:12px 16px">مبالغ ${esc(nm)} تدخل حساب المحل مباشرة، والصرف منها مشترك لكل الفروع — شوف تفاصيله في «الكل».</div><div style="padding:0 16px 12px">${b?`<button type="button" class="btn sm" data-flowb="">عرض ${esc(nm)} لكل الفروع</button>`:''}</div></div>`}
  const C=[],cats={};let gross=0,rec=0,left=0;
  let pdr=0;days.forEach(d=>{const r=adjRow(d),xf=N(r.whXfer||0);gross+=N(r.cash);pdr+=typeof pdRecvOf==='function'?pdRecvOf(d):0;expRowsOf(d).forEach(e=>{if(e.c==='pd'&&e.t!=='draw'&&e.t!=='buy'&&!e.p)return;const a=N(e.a)-(e.c==='wh'?0:0);if(!a)return;const c=(EXC.find(x=>x[0]===e.c)||[0,'🧾','أخرى'])[2];(cats[c]=cats[c]||[]).push({d,a,n:e.n||e.p||''})});
    if(d.received)rec+=d.recvAmt!=null?N(d.recvAmt):dayRem(d);else left+=Math.max(0,dayRem(d))});
  const exT=r2s(Object.values(cats).flat().reduce((a,x)=>a+x.a,0));gross=r2s(gross);rec=r2s(rec);left=r2s(left);pdr=r2s(pdr);
  const hand=r2s(gross+pdr-exT),diff=r2s(hand-rec-left);
  return head+`<div class="flsum"><span>نقد المبيعات<b class="n good">${fm(gross)}</b></span><em>−</em><span>${b?'صرف الفرع':'صرف الفروع'}<b class="n bad">${fm(exT)}</b></span>${pdr?`<em>+</em><span>سداد ديون<b class="n good">${fm(pdr)}</b></span>`:''}<em>=</em><span>للتسليم<b class="n">${fm(hand)}</b></span></div>
   <div class="card fl1"><header><h3>① نقد المبيعات — ${esc(bl)}</h3><b class="n">${fm(gross)}</b></header>${days.length?`<div class="wdays">${days.filter(d=>N(adjRow(d).cash)).map(d=>`<div><span><b>${esc(dl2(d.date))}</b>${b?'':`<small> — فرع ${esc(d.branch)}</small>`}${d.by?`<small> · ${esc(nameOf(d.by))}</small>`:''}</span><b class="n">${fm(N(adjRow(d).cash))}</b></div>`).join('')}</div>`:'<div class="wok">ما فيه يوميات</div>'}</div>
   <div class="card fl1"><header><h3>② المصروف من نقد ${b?'الفرع':'الفروع'} قبل التسليم</h3><b class="n">${fm(exT)}</b></header>${Object.keys(cats).length?Object.entries(cats).sort((a,b)=>b[1].reduce((s,x)=>s+x.a,0)-a[1].reduce((s,x)=>s+x.a,0)).map(([c,L])=>`<div class="flsub"><span>${esc(c)} (${L.length})</span><b class="n">${fm(L.reduce((s,x)=>s+x.a,0))}</b></div><div class="wdays">${L.map(x=>`<div><span><b>${esc(dl2(x.d.date))}</b>${b?'':`<small> — فرع ${esc(x.d.branch)}</small>`}${x.n?`<small> · ${esc(x.n)}</small>`:''}</span><b class="n">${fm(x.a)}</b></div>`).join('')}</div>`).join(''):`<div class="wok">ما انصرف شي من نقد ${b?'الفرع':'الفروع'}</div>`}</div>
   <div class="card fl1"><header><h3>③ الباقي ووين مكانه</h3><b class="n">${fm(hand)}</b></header>
    ${pdr?row('🤝 منه سداد ديون شركاء','استلمه الكاشير مع نقد اليوم — مو من المبيعات',pdr,'muted'):''}
    ${row('✓ سلّمته الفروع واستلمته','دخل «النقد المستلم» — اختر «النقد المستلم» تشوف وين انصرف',rec)}
    ${row('🏪 عند الفرع ما انستلم','ينتظر التسليم',left,left>0.009?'':'muted')}
    ${Math.abs(diff)>0.009?row('⚠️ فرق','بين نقد المبيعات وصرف الفرع والتسليم',diff,'neg'):''}</div>`}

/* return money from a spend card back to where it came from (cash / a bank): a negative move into the card, kept as its own dated line */
function spRetForm(pot,opt={}){const P=POTS.find(x=>x[0]===pot)||[0,pot],PB=spBalAll(pot),RB=spResBy(pot);const av={};Object.entries(PB.bal||{}).forEach(([k,v])=>{const a=r2s(SPN(v)-SPN(RB[k]||0));if(a>0.009)av[k]=a});
  const L=Object.keys(av);if(!L.length)return toast('ما فيه مبلغ متاح في البطاقة يرجع');
  const L0=opt.amt?(L.slice().sort((a,b)=>av[b]-av[a])[0]):L[0];
  openForm({title:'إرجاع من '+P[1],row:{src:L0,amt:opt.amt?Math.min(opt.amt,av[L0]):av[L0],date:todayIso()},hint:`المبلغ يطلع من البطاقة ويرجع للمصدر اللي تختاره، ويصير متاح في المحفظة.<br>${L.map(k=>`${esc(spSrcL(k).replace('تحويل ',''))}: <b class="n">${fm(av[k])}</b>`).join(' · ')}`,
   fields:[{k:'src',l:'يرجع إلى',t:'seg',w:1,o:()=>L.map(k=>[k,spSrcL(k).replace('تحويل ','')])},{k:'amt',l:'المبلغ',t:'num',req:1,valid:(v,o)=>SPN(v)>0?(SPN(v)>SPN(av[o.src])+0.009?`المتاح في البطاقة من ${spSrcL(o.src).replace('تحويل ','')} ${fm(av[o.src]||0)} ر.س بس`:''):'اكتب المبلغ'},{k:'date',l:'التاريخ',t:'date',req:1},{k:'note',l:'ملاحظة (اختياري)',t:'text',w:1}],
   onSave:o=>{A.spend.push({id:uid('sp'),pot,dir:'in',amt:-r2s(SPN(o.amt)),src:o.src,date:o.date,note:o.note||null,ret:1,by:ME.username,at:new Date().toISOString()});if(opt.done)opt.done();audit('إرجاع للمحفظة',P[1],fm(o.amt)+' → '+spSrcL(o.src));commit(`رجع ${fm(o.amt)} ر.س إلى ${spSrcL(o.src).replace('تحويل ','')} ✓`,'spend')}})
  const mf=$('#mf');if(mf){let last=L0;mf.addEventListener('change',()=>{const sg=mf.querySelector('.seg[data-k=src]'),am=mf.querySelector('[data-k=amt]');if(!sg||!am)return;const k=sg.dataset.v;if(k&&k!==last){last=k;am.value=av[k]||'';am.dispatchEvent(new Event('input',{bubbles:true}))}})}}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;let b;
  if(b=t.closest('[data-spretf]')){e.stopPropagation();if(!isAdmin())return;spRetForm(b.dataset.spretf);return}
  if(b=t.closest('[data-spret]')){if(!isAdmin())return;const r=(A.spend||[]).find(x=>x.id===b.dataset.spret);if(!r)return;
    askSheet(`تحذف الإرجاع (${fm(-SPN(r.amt))} ر.س إلى ${esc(spSrcL(r.src).replace('تحويل ',''))})؟ يرجع المبلغ للبطاقة.`,'حذف الإرجاع',()=>{A.spend=A.spend.filter(x=>x.id!==r.id);audit('حذف إرجاع',(POTS.find(x=>x[0]===r.pot)||[0,''])[1],fm(-SPN(r.amt)));commit('انحذف الإرجاع','spend')})}},true);

/* PDF for the branch / «النقد» views of the payment-methods page */
function flowbH(k,b){const R=RG(),N=SPN,inP=d=>String(d).slice(0,10)>=R.from&&String(d).slice(0,10)<=R.to,nm=k==='cashg'?'النقد':spSrcL(k).replace(/^تحويل /,''),bs=b?[b]:myBranches(),bl=b?'فرع '+b:'كل الفروع';
  const days=(A.days||[]).filter(d=>bs.includes(d.branch)&&inP(d.date)).sort((x,y)=>String(x.date).localeCompare(y.date));
  const dcol={h:'التاريخ',v:r=>dl2(r.d.date)+(b?'':' — فرع '+r.d.branch)};
  if(k==='cash'){const L=days.filter(d=>d.received).map(d=>({d,a:d.recvAmt!=null?N(d.recvAmt):dayRem(d)})).filter(x=>x.a);const t=r2s(L.reduce((a,x)=>a+x.a,0)),lf=r2s(days.filter(d=>!d.received).reduce((a,d)=>a+Math.max(0,dayRem(d)),0));
    return pdfHead(bl+' — النقد المستلم',null,['المستلم',fm(t)+' ر.س'])+pk([['المستلم',t],['عند الفرع ما انستلم',lf]])+'<h2 data-b>النقد المستلم حسب اليوم</h2>'+ptable([dcol,{h:'استلمه',v:r=>r.d.recvBy?nameOf(r.d.recvBy):''},{h:'المبلغ',v:r=>r.a,n:1}],L,['الإجمالي','',t])}
  if(k!=='cashg'){const amt=d=>{const r=adjRow(d);return k==='mada'?N(r.mada)+N(r.madaDriver):N((r.bank||{})[k.slice(5)])};const L=days.map(d=>({d,a:amt(d)})).filter(x=>x.a);const t=r2s(L.reduce((a,x)=>a+x.a,0));
    return pdfHead(bl+' — '+nm,null,['الإيرادات',fm(t)+' ر.س'])+'<h2 data-b>إيرادات '+esc(nm)+' حسب اليوم</h2>'+ptable([dcol,{h:'المبلغ',v:r=>r.a,n:1}],L,['الإجمالي',t])+'<div class="note" data-b>المبالغ تدخل حساب المحل مباشرة، والصرف منها مشترك لكل الفروع.</div>'}
  const cats={};let gross=0,rec=0,left=0,pdr=0;const G=[];
  days.forEach(d=>{const r=adjRow(d);if(N(r.cash))G.push({d,a:N(r.cash)});gross+=N(r.cash);pdr+=typeof pdRecvOf==='function'?pdRecvOf(d):0;expRowsOf(d).forEach(e=>{if(e.c==='pd'&&e.t!=='draw'&&e.t!=='buy'&&!e.p)return;const a=N(e.a);if(!a)return;const c=(EXC.find(x=>x[0]===e.c)||[0,'🧾','أخرى'])[2];(cats[c]=cats[c]||[]).push({d,a,n:e.n||e.p||''})});
    if(d.received)rec+=d.recvAmt!=null?N(d.recvAmt):dayRem(d);else left+=Math.max(0,dayRem(d))});
  const exT=r2s(Object.values(cats).flat().reduce((a,x)=>a+x.a,0));gross=r2s(gross);rec=r2s(rec);left=r2s(left);pdr=r2s(pdr);const hand=r2s(gross+pdr-exT),diff=r2s(hand-rec-left);
  let h=pdfHead(bl+' — النقد',null,['للتسليم',fm(hand)+' ر.س'])+pk([['نقد المبيعات',gross],[b?'صرف الفرع':'صرف الفروع',exT],...(pdr?[['سداد ديون',pdr]]:[]),['للتسليم',hand]]);
  h+='<h2 data-b>① نقد المبيعات</h2>'+ptable([dcol,{h:'الكاشير',v:r=>r.d.by?nameOf(r.d.by):''},{h:'المبلغ',v:r=>r.a,n:1}],G,['الإجمالي','',gross]);
  const CE=Object.entries(cats).sort((a,c)=>c[1].reduce((s,x)=>s+x.a,0)-a[1].reduce((s,x)=>s+x.a,0));
  h+='<h2 data-b>② المصروف من نقد '+(b?'الفرع':'الفروع')+' قبل التسليم</h2>';
  if(CE.length){h+=ptable([{h:'البند',v:r=>r[0]},{h:'عدد',v:r=>r[1].length,n:1},{h:'المبلغ',v:r=>r[1].reduce((s,x)=>s+x.a,0),n:1}],CE,['الإجمالي',CE.reduce((s,c)=>s+c[1].length,0),exT]);
    CE.forEach(([c,L])=>{h+='<h3 data-b>'+esc(c)+'</h3>'+ptable([dcol,{h:'البيان',v:r=>r.n},{h:'المبلغ',v:r=>r.a,n:1}],L.slice().sort((x,y)=>String(x.d.date).localeCompare(y.d.date)),['الإجمالي','',r2s(L.reduce((s,x)=>s+x.a,0))])})}
  else h+='<div class="note" data-b>ما انصرف شي من النقد.</div>';
  const W=[...(pdr?[['منه سداد ديون شركاء',pdr]]:[]),['سلّمته الفروع واستلمته',rec],['عند الفرع ما انستلم',left],...(Math.abs(diff)>0.009?[['فرق',diff]]:[])];
  h+='<h2 data-b>③ الباقي ووين مكانه</h2>'+ptable([{h:'البند',v:r=>r[0]},{h:'المبلغ',v:r=>r[1],n:1}],W,['للتسليم',hand]);
  return h}
PDF.flowb=(k,b)=>{k=k||'cashg';const nm=k==='cashg'?'النقد':k==='cash'?'النقد-المستلم':spSrcL(k).replace(/^تحويل /,'');return {name:'تقرير-وسائل-الدفع-'+(b?'فرع-'+b+'-':'')+nm.replace(/\s+/g,'-'),html:flowbH(k,b)+pfoot()}};
