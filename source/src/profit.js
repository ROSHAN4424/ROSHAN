/* ===== صافي الأرباح — profit & loss for any period (cash basis, VAT taken out) =====
   Revenue: every sale in the slips. Costs: what was actually paid out — branch daily expenses, bank card fees,
   and every expense from the spend cards and the boxes. Transfers into the boxes are savings (not a cost);
   partner debts / withdrawals are not costs either (shown apart). */
function pnl(R){const N=x=>Number(x)||0,inR=d=>String(d)>=R.from&&String(d)<=R.to,brs=salesBranches(S).length?salesBranches(S):[...new Set((A.days||[]).map(d=>d.branch))];
  const o={sales:0,cash:0,bank:0,cards:0,brExp:{wh:0,gas:0,fuel:0,other:0},fees:0,pd:{buy:0,draw:0},byBr:{},pots:{},boxes:0,boxIn:0,inVat:0,n:0,months:{}};
  const gb=GF().b.length?gfB(brs):null;o.gb=gb;
  (A.days||[]).filter(d=>inR(d.date)&&(!gb||gb.includes(d.branch))).forEach(d0=>{const r=adjRow(d0),b=bdRow(d0);o.n++;o.sales+=b.sales;o.cash+=b.cash;o.bank+=b.bank;o.cards+=b.cards;o.fees+=b.fees;
    const xf=whXfer(d0);o.whXfer=(o.whXfer||0)+xf;['wh','gas','fuel','other'].forEach(k=>o.brExp[k]+=N(r[k])-(k==='wh'?xf:0));expRowsOf(d0).filter(e=>e.c==='pd').forEach(e=>o.pd[e.t==='draw'?'draw':'buy']+=N(e.a));
    const x=o.byBr[d0.branch]=o.byBr[d0.branch]||{sales:0,exp:0,fees:0};x.sales+=b.sales;x.exp+=N(r.wh)-xf+N(r.gas)+N(r.fuel)+N(r.other);x.fees+=b.fees;
    expRowsOf(d0).filter(e=>e.c==='pd').forEach(e=>{const q=(o.pdBy=o.pdBy||{})[e.p||'—']=(o.pdBy||{})[e.p||'—']||{draw:0,buy:0};q[e.t==='draw'?'draw':'buy']+=N(e.a)});
    const m=String(d0.date).slice(0,7),mm=o.months[m]=o.months[m]||{sales:0,cost:0};mm.sales+=b.sales;mm.cost+=N(r.wh)-xf+N(r.gas)+N(r.fuel)+N(r.other)+b.fees});
  (A.spend||[]).filter(x=>x.dir==='out'&&inR(x.date)).forEach(x=>{const a=N(x.amt),m=String(x.date).slice(0,7),mm=o.months[m]=o.months[m]||{sales:0,cost:0};
    /* the shop's boxes are its own expense: the monthly amount moved into a box counts as spent then;
       paying from the box later is just using money already counted */
    if(x.pot==='fixed'&&x.fund)o.boxIn+=a;
    if(String(x.pot).startsWith('box:')){o.boxSpent=(o.boxSpent||0)+a;return}o.pots[x.pot]=(o.pots[x.pot]||0)+a;
    if(x.pend){o.pendT=(o.pendT||0)+a;(o.pendBy=o.pendBy||{})[x.pot]=((o.pendBy||{})[x.pot]||0)+a}const v=N(x.vat);if(v>0&&x.vatMode!=='excl')o.inVat+=v;mm.cost+=a});
  o.brExpT=Object.values(o.brExp).reduce((a,v)=>a+v,0);o.potsT=Object.values(o.pots).reduce((a,v)=>a+v,0);
  /* VAT is left out of the profit on purpose (owner's choice): sales and costs as paid */
  o.outVat=o.sales*15/115;o.netSales=o.sales;
  o.costs=o.brExpT+o.fees+o.potsT+o.boxes;o.costsNet=o.costs;
  o.net=o.netSales-o.costsNet;o.margin=o.netSales?o.net/o.netSales*100:0;
  o.vatDue=o.outVat-o.inVat;o.afterDraw=o.net-o.pd.draw;
  o.unpaid=(A.companies||[]).reduce((s,c)=>s+(coLedger(c.id).due||0),0);
  return o}
/* profit split between the partners: share by percentage, minus what each still owes (debts / withdrawals not yet settled) */
const pnlPartners=()=>{const L0=(A.lists&&A.lists.partners)||[];return L0.length?L0:[]};
function pnlShares(){const P=pnlPartners(),sh=(A.biz&&A.biz.shares)||{};const set=P.filter(p=>Number(sh[p])>0);
  if(!set.length)return Object.fromEntries(P.map(p=>[p,P.length?100/P.length:0]));return Object.fromEntries(P.map(p=>[p,Number(sh[p])||0]))}
function pnlSplit(o,R){const sh=pnlShares(),bal=typeof pdBal==='function'?pdBal(null,R.to):{};
  const off=p=>(A.spend||[]).filter(x=>x.pot==='pdpay'&&x.src==='offset'&&x.p===p&&String(x.date)>=R.from&&String(x.date)<=R.to).reduce((t,x)=>t+(Number(x.amt)||0),0);
  return Object.entries(sh).map(([p,pct])=>{const share=o.net*pct/100,open=Math.max(0,(bal[p]||{}).rem||0),done=off(p),owe=open+done;return {p,pct,share,owe,open,done,due:share-owe}})}
function pnlShareForm(){if(!isAdmin())return;const P=pnlPartners();if(!P.length){toast('أضف أسماء الشركاء أول من الإعدادات ← الموظفون والشركاء');return}const sh=pnlShares();
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog"><div class="grab"></div><h3 style="margin:0 0 4px">نسب الشركاء في الأرباح</h3><small style="color:var(--mute)">لازم مجموعها 100%</small>
   <div style="display:grid;gap:10px;margin-top:12px">${P.map(p=>`<label class="pshr"><span>${esc(p)}</span><input type="number" inputmode="decimal" min="0" max="100" step="any" data-sh="${esc(p)}" value="${Math.round(sh[p]*100)/100}"><i>%</i></label>`).join('')}</div>
   <div class="err" id="shE"></div><div style="display:flex;gap:10px;margin-top:12px"><button class="btn pri" id="shOk" style="flex:1">حفظ</button><button class="btn" id="shEq">بالتساوي</button><button class="btn" id="shX">إلغاء</button></div></div></div>`;
  $('#shX').onclick=()=>$('#ovl').innerHTML='';$('#shEq').onclick=()=>document.querySelectorAll('[data-sh]').forEach(i=>i.value=Math.round(10000/P.length)/100);
  $('#shOk').onclick=()=>{const v={};let t=0;document.querySelectorAll('[data-sh]').forEach(i=>{v[i.dataset.sh]=Number(i.value)||0;t+=v[i.dataset.sh]});if(Math.abs(t-100)>0.05){$('#shE').textContent='المجموع '+fm(t,2)+'% — لازم يكون 100%';return}
    A.biz={...(A.biz||{}),shares:v};audit('تعديل','نسب الشركاء',Object.entries(v).map(([k,x])=>k+' '+x+'%').join('، '));$('#ovl').innerHTML='';commit('تم حفظ النسب','meta')}}
function pnlSettle(){if(!isAdmin())return;const R=RG(),o=pnl(R);const rows=pnlSplit(o,R).filter(x=>x.open>0.009&&x.share>0);if(!rows.length){toast('ما فيه ديون على الشركاء تنخصم');return}
  if(!confirm('خصم ديون الشركاء من أرباحهم لهذي الفترة؟\n'+rows.map(x=>`${x.p}: ${fm(Math.min(x.open,x.share-x.done))} ر.س`).join('\n')))return;
  A.spend=A.spend||[];rows.forEach(x=>A.spend.push({id:uid('pp'),pot:'pdpay',dir:'pdpay',p:x.p,amt:r2s(Math.min(x.open,x.share-x.done)),src:'offset',date:R.to>todayIso()?todayIso():R.to,note:'خصم من أرباح '+R.label,by:ME.username,at:new Date().toISOString()}));
  audit('تسوية','ديون الشركاء من الأرباح',R.label);commit('تم خصم الديون من الأرباح','spend')}
document.addEventListener('click',e=>{if(e.target.closest('[data-shares]')){e.preventDefault();pnlShareForm()}else if(e.target.closest('[data-settle]')){e.preventDefault();pnlSettle()}},true);
const PNL_LINES=o=>[['مصروفات الفروع اليومية (غاز، بنزين، أخرى)',o.brExpT],['رسوم الشبكة (مدى والبطاقات)',o.fees],
  ...POTS.filter(p=>p[0]!=='br'&&o.pots[p[0]]).map(p=>[p[1],o.pots[p[0]]]),...(o.boxes?[['الصرف من الصناديق',o.boxes]]:[])];
V.profit=()=>{const R=RG(),o=pnl(R);const L=PNL_LINES(o);const mx=Math.max(1,...L.map(x=>x[1]));const ms=Object.entries(o.months).sort();
  return `<div class="ph"><div><h2>صافي الأرباح</h2><p>${esc(R.label)} — المبيعات ناقص كل اللي انصرف فعلياً، بدون حساب الضريبة.</p></div><div><button class="btn pri" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button></div></div>${rgChip()}${GF().b.length?`<div class="pfnote">🏪 مصفّى على: ${GF().b.map(esc).join('، ')} — المبيعات ومصروفات الفروع لهالفروع فقط، والمصروفات العامة (الرواتب والثابتة والشركات) محسوبة كاملة.</div>`:''}
  ${pnlPayCard(o)}
  <div class="card pnlh ${o.net>=0?'ok':'bad'}"><small>${o.net>=0?'صافي الربح':'صافي الخسارة'}</small><b class="n">${fm(Math.abs(o.net))}<small> ر.س</small></b>
   <span>هامش الربح <b class="n">${fm(o.margin,1)}%</b> من صافي المبيعات</span></div>
  <div class="card"><header><h3>الحساب</h3></header><div class="pnl">
   <div class="pr hd"><span>إجمالي المبيعات</span><b class="n">${fm(o.sales)}</b></div>
   <div class="pr sub"><span>نقد ${fm(o.cash)} · تحويلات ${fm(o.bank)} · مدى والبطاقات ${fm(o.cards)} · ${o.n} يومية</span></div>
   ${L.map(([l,v])=>`<div class="pr neg"><span>− ${esc(l)}</span><b class="n">${fm(v)}</b><i style="width:${(v/mx*100).toFixed(1)}%"></i></div>`).join('')}
   <div class="pr tot"><span>إجمالي المصروفات</span><b class="n">${fm(o.costsNet)}</b></div>
   <div class="pr fin ${o.net>=0?'ok':'bad'}"><span>${o.net>=0?'صافي الربح':'صافي الخسارة'}</span><b class="n">${fm(o.net)}</b></div></div></div>
  ${pnlVsWalletCard(o,R)}
  ${typeof lockCard==='function'?lockCard(R):''}
  <div class="card"><header><h3>للعلم — ما تدخل في الحساب</h3></header><div class="pnl">
   ${o.boxIn?`<div class="pr"><span>منها محوّل للصناديق (انحسب مصروف وقت التحويل)</span><b class="n">${fm(o.boxIn)}</b></div>`:''}
   ${o.boxSpent?`<div class="pr"><span>صُرف من الصناديق هالفترة (محسوب من قبل — ما ينخصم مرة ثانية)</span><b class="n">${fm(o.boxSpent)}</b></div>`:''}
   <div class="pr"><span>سحبيات الشركاء</span><b class="n">${fm(o.pd.draw)}</b></div>
   <div class="pr"><span>مشتريات الشركاء من المحل (دين عليهم)</span><b class="n">${fm(o.pd.buy)}</b></div>
   <div class="pr"><span>صافي الربح بعد سحبيات الشركاء</span><b class="n">${fm(o.afterDraw)}</b></div>
   ${o.pendT?`<div class="pr warn"><span>منها مسجّل وبانتظار التحويل (رواتب / ثابتة / شركات)</span><b class="n">${fm(o.pendT)}</b></div>`:''}
   ${o.whXfer?`<div class="pr"><span>نقد اليوميات المسلّم لعهدة المستودع (تحويل — ينحسب مصروف لما يصرفه أمين المستودع)</span><b class="n">${fm(o.whXfer)}</b></div>`:''}
   ${o.unpaid?`<div class="pr warn"><span>فواتير شركات ما انسددت للحين (تزيد المصروف لما تنسدد)</span><b class="n">${fm(o.unpaid)}</b></div>`:''}</div></div>
  ${(()=>{const sp=pnlSplit(o,R);if(!sp.length)return `<div class="card"><header><h3>توزيع الأرباح على الشركاء</h3></header><div class="bd"><p class="hint">أضف أسماء الشركاء من الإعدادات ← الموظفون والشركاء، وبعدها يتوزع الربح عليهم هنا.</p></div></div>`;
   return `<div class="card"><header><h3>توزيع الأرباح على الشركاء</h3>${isAdmin()?'<button type="button" class="btn sm" data-shares>النسب</button>':''}</header><div class="pshare">${sp.map(x=>`<div class="psr"><div class="psh"><span class="oav">${esc(x.p.trim().slice(0,2))}</span><b>${esc(x.p)}</b><em>${fm(x.pct,2)}%</em></div>
     <div class="psg"><span>حصته من الربح<b class="n ${x.share>=0?'good':'bad'}">${fm(x.share)}</b></span><span>عليه ديون/سحبيات<b class="n ${x.owe?'bad':''}">${x.owe?'− '+fm(x.owe):'0'}</b></span><span class="tt">المستحق له<b class="n ${x.due>=0?'good':'bad'}">${fm(x.due)}</b></span></div></div>`).join('')}</div>
     <p class="hint" style="margin:0 16px 12px">«عليه» = ديونه وسحبياته اللي ما انسددت لين نهاية الفترة + اللي انخصم من أرباح هالفترة. ${isAdmin()&&sp.some(x=>x.open>0.009&&x.share>0)?'<button type="button" class="linkb" data-settle>خصم الديون من الأرباح الحين</button>':''}</p></div>`})()}
  ${ms.length>1?`<div class="card"><header><h3>شهر بشهر</h3></header><div class="pnl">${ms.map(([m,x])=>{const ns=x.sales;const c=x.cost;const n=ns-c;return `<div class="pr"><span>${esc(ymName(m))}<small> — مبيعات ${fm(x.sales)} · مصروف ${fm(c)}</small></span><b class="n ${n>=0?'good':'bad'}">${fm(n)}</b></div>`}).join('')}</div></div>`:''}
  <div class="card"><header><h3>المبيعات حسب الفرع</h3></header><div class="pnl">${Object.entries(o.byBr).map(([b,x])=>`<div class="pr"><span>فرع ${esc(b)}<small> — مصروفاته اليومية ${fm(x.exp)}</small></span><b class="n">${fm(x.sales)}</b></div>`).join('')||'<div class="empty">ما فيه يوميات</div>'}</div></div>`};
PDF.profit=()=>{const R=RG(),o=pnl(R),N=x=>Number(x)||0;
  /* the month before, for comparison */
  const pm=(()=>{const [y,m]=R.from.slice(0,7).split('-').map(Number),d=new Date(y,m-2,1),ym=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');return {from:ym+'-01',to:ymEnd(ym),label:ymName?ymName(ym):ym}})();const q=pnl(pm),hasP=q.n>0||q.potsT>0;
  const potL=k=>(POTS.find(p=>p[0]===k)||[0,k])[1];
  const L=o=>({wh0:N(o.brExp.wh),gas:N(o.brExp.gas),fuel:N(o.brExp.fuel),oth:N(o.brExp.other),fees:N(o.fees),wh:N(o.pots.wh),dly:N(o.pots.dly),fix:N(o.pots.fixed)-N(o.boxIn),pay:N(o.pots.pay),co:N(o.pots.co),box:N(o.boxIn)});
  const a=L(o),b=L(q),op=x=>x.wh0+x.gas+x.fuel+x.oth+x.fees+x.wh+x.dly,fx=x=>x.fix+x.pay+x.co;
  const S1=o.sales,S0=q.sales,opP=S1-op(a),opQ=S0-op(b),bfP=opP-fx(a),bfQ=opQ-fx(b);
  const pc=v=>S1?(Math.round(v/S1*1000)/10)+'%':'—',ch=(v,w)=>{if(!hasP)return '';const d=r2s(v-w);return d===0?'—':(d>0?'▲ ':'▼ ')+fm(Math.abs(d))};
  const row=(t,v,w,cls,neg)=>`<tr data-b class="${cls||''}"><td style="text-align:start">${t}</td><td class="n">${neg&&v?'−'+fm(v):fm(v)}</td><td class="n">${cls==='tt'||cls==='gt'||!neg?pc(v):pc(v)}</td>${hasP?`<td class="n">${neg&&w?'−'+fm(w):fm(w)}</td><td class="n">${ch(v,w)}</td>`:''}</tr>`;
  const ln=(t,k,neg=1)=>a[k]||b[k]?row(t,a[k],b[k],'',neg):'';
  const sec=t=>`<tr data-b class="sc"><td colspan="${hasP?5:3}" style="text-align:start">${t}</td></tr>`;
  const calc=`<table class="pl"><thead><tr data-b><th style="text-align:start">البند</th><th class="n">${esc(R.label)}</th><th class="n">% من المبيعات</th>${hasP?`<th class="n">${esc(pm.label)}</th><th class="n">التغيّر</th>`:''}</tr></thead><tbody>
    ${row('<b>إجمالي المبيعات</b>',S1,S0,'tt')}
    ${sec('١. مصاريف التشغيل')}${ln('سحبيات المستودع من نقد الفروع','wh0')}${ln('غاز','gas')}${ln('بنزين','fuel')}${ln('مصروفات أخرى في الفروع','oth')}${ln('رسوم الشبكة (مدى والبطاقات)','fees')}${ln('مصروفات المستودع (العهدة)','wh')}${ln('المصروفات اليومية','dly')}
    ${row('<b>الربح التشغيلي</b>',opP,opQ,'tt')}
    ${sec('٢. المصروفات الثابتة والرواتب والشركات')}${ln('مصروفات ثابتة شهرية (بدون الصناديق)','fix')}${ln('الرواتب','pay')}${ln('الشركات والموردين','co')}
    ${row('<b>صافي الربح قبل الادخار</b>',bfP,bfQ,'tt')}
    ${a.box||b.box?sec('٣. الادخار')+ln('تحويل للصناديق','box'):''}
    ${row('<b>صافي الربح</b>',o.net,q.net,'gt')}</tbody></table>`;
  const pend=Object.entries(o.pendBy||{}).filter(x=>x[1]);
  const brs=Object.entries(o.byBr).map(([b,x])=>({b,s:x.sales,e:x.exp+x.fees,p:x.sales-x.exp-x.fees})).sort((x,y)=>y.s-x.s);
  const sp=pnlSplit(o,R).map(r=>({...r,draw:N(((o.pdBy||{})[r.p]||{}).draw),buy:N(((o.pdBy||{})[r.p]||{}).buy)}));
  const top=(A.spend||[]).filter(x=>x.dir==='out'&&!String(x.pot).startsWith('box:')&&String(x.date)>=R.from&&String(x.date)<=R.to).sort((x,y)=>SPN(y.amt)-SPN(x.amt)).slice(0,10);
  return {name:'صافي-الأرباح-'+R.from,html:pdfHead('صافي الأرباح — '+R.label,null,[o.net>=0?'صافي الربح':'صافي الخسارة',fm(o.net)+' ر.س'])+
   pk([['إجمالي المبيعات',S1],['إجمالي المصروفات',o.costsNet],['صافي الربح',o.net],['هامش الربح',(Math.round(o.margin*10)/10)+'%']])+
   '<h2 data-b>حساب الربح</h2>'+calc+
   (pend.length?`<div class="note" data-b>🔒 من المصروفات أعلاه <b>${fm(o.pendT)} ر.س</b> مسجّلة وبانتظار التحويل (${pend.map(([k,v])=>esc(potL(k))+' '+fm(v)).join('، ')}) — محسوبة على الشهر لأنها مستحقة عليه.</div>`:'')+
   (o.boxIn?`<div class="note" data-b>💰 التحويل للصناديق (${fm(o.boxIn)} ر.س) ادخار للمحل — محسوب من المصروفات، والصرف من الصناديق بعدين ما ينحسب مرة ثانية.</div>`:'')+
   (brs.length>1?'<h2 data-b>ربح كل فرع (قبل المصروفات المشتركة)</h2>'+ptable([{h:'الفرع',v:r=>r.b},{h:'المبيعات',v:r=>r.s,n:1},{h:'مصاريفه المباشرة',v:r=>r.e,n:1},{h:'الربح المباشر',v:r=>r.p,n:1},{h:'% من المبيعات',v:r=>r.s?(Math.round(r.p/r.s*1000)/10)+'%':'—'}],brs,['الإجمالي',S1,brs.reduce((t,r)=>t+r.e,0),brs.reduce((t,r)=>t+r.p,0),''])+`<div class="note" data-b>المصروفات المشتركة (المستودع، اليومية، الثابتة، الرواتب، الشركات، الصناديق): <b>${fm(r2s(a.wh+a.dly+fx(a)+a.box))} ر.س</b>.</div>`:'')+
   (sp.length?'<h2 data-b>توزيع الأرباح على الشركاء</h2>'+ptable([{h:'الشريك',v:r=>r.p},{h:'النسبة',v:r=>fm(r.pct,2)+'%'},{h:'حصته من الربح',v:r=>r.share,n:1},{h:'سحب هالشهر',v:r=>r.draw,n:1},{h:'مشتريات هالشهر',v:r=>r.buy,n:1},{h:'الباقي عليه',v:r=>r.owe,n:1},{h:'المستحق له',v:r=>r.due,n:1}],sp,['الإجمالي','100%',o.net,sp.reduce((t,x)=>t+x.draw,0),sp.reduce((t,x)=>t+x.buy,0),sp.reduce((t,x)=>t+x.owe,0),sp.reduce((t,x)=>t+x.due,0)])+
     '<div class="note" data-b>المستحق له = حصته − الباقي عليه. السحبيات والمشتريات اللي انسددت ما تنخصم من حصته.</div>':'')+
   pnlAllExp(R,pc)+
   (o.unpaid?`<div class="note" data-b>فواتير شركات غير مسددة: <b>${fm(o.unpaid)} ر.س</b> — ما تدخل في الربح لين تنسدد.</div>`:'')+pfoot()}};

PDF.deposits=()=>{const td=todayIso(),bs=myBranches();const all=depAll(bs);
  const up=all.filter(x=>x.st==='open').sort((a,b)=>a.ed.localeCompare(b.ed)),past=all.filter(x=>x.st!=='open').sort((a,b)=>b.ed.localeCompare(a.ed));
  const wd=d=>{const t=new Date(d+'T00:00');return isNaN(t)?d:WD[t.getDay()]};const S=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);const sum=a=>S(a,x=>x.paid);
  const cols=[{h:'رقم',v:r=>r.no?'#'+r.no:''},{h:'تاريخ المناسبة',v:r=>r.ed},{h:'اليوم',v:r=>wd(r.ed)},{h:'المكان',v:r=>r.pl||''},{h:'رقم الزبون',v:r=>r.ph||''},{h:'الفرع',v:r=>r.branch},{h:'طريقة العربون',v:r=>r.via?viaTxt(r):diffLabel('bank:'+r.bank)},{h:'الحالة',v:r=>r.st==='done'?'تم التسليم':r.st==='ref'?'ملغية':'مفتوحة'},{h:'الإجمالي',v:r=>r.tot?Number(r.tot):'',n:1},{h:'العربون',v:r=>Number(r.paid)||0,n:1},{h:'الباقي',v:r=>r.rem!=null?r.rem:'',n:1}];
  const foot=a=>['الإجمالي','','','','','','','',S(a,x=>x.tot||0),sum(a),S(a,x=>x.rem||0)];
  const byWay={};all.filter(x=>x.st!=='ref').forEach(x=>(x.via?depParts(x):[['bank:'+x.bank,x.paid]]).forEach(([k,v])=>{byWay[k]=(byWay[k]||0)+(Number(v)||0)}));
  return {name:'عرابين-المناسبات-'+td,html:pdfHead('عرابين المناسبات',null,['بانتظار التسليم',fm(sum(up))+' ر.س'])+pk([['مناسبات مفتوحة',up.length],['إجمالي مبالغها',S(up,x=>x.tot||0)],['عرابينها',sum(up)],['الباقي على الزبائن',S(up,x=>x.rem||0)]])+
   '<h2 data-b>بانتظار التسليم</h2>'+ptable(cols,up,foot(up))+
   (past.length?'<h2 data-b>المسلّمة والملغية</h2>'+ptable(cols,past,foot(past)):'')+
   '<h2 data-b>العرابين حسب طريقة الاستلام</h2>'+ptable([{h:'الطريقة',v:r=>viaLbl(r[0]).replace(/^\S+ /,'')},{h:'العرابين',v:r=>r[1],n:1}],Object.entries(byWay),['الإجمالي',Object.values(byWay).reduce((a,b)=>a+b,0)])+pfoot()}};
/* one event: its own statement */
PDF.event=()=>{const x=(A.deps||[]).find(d=>d.id===tabState.evId);if(!x)return {name:'مناسبة',html:''};const r=cdRow(x),LK=evLinked();const wd=d=>{const t=new Date(d+'T00:00');return isNaN(t)?d:WD[t.getDay()]+' '+d};
  const info=[['رقم المناسبة','#'+(x.no||'')],['تاريخ المناسبة',wd(x.ed)],['المكان',x.pl||'—'],['رقم الزبون',x.ph||'—'],['الفرع',x.branch],['تاريخ العربون',wd(x.date)],['سجّلها',nameOf(x.by||'')],['الحالة',r.st==='done'?'تم التسليم'+(x.done?' '+x.done.date:''):r.st==='ref'?'ملغية — مسترجع '+fm(x.rf.a)+' ر.س':'مفتوحة'],...(x.n?[['ملاحظة',x.n]]:[])];
  const pays=[...depParts(x).map(([k,a])=>({t:'عربون',k,a,d:x.date,key:evKey({id:x.id,p:'d',k})})),...(x.done&&x.done.m?depParts({via:x.done.m,split:x.done.split,a:x.done.a}).map(([k,a])=>({t:'الباقي',k,a,d:x.done.date,key:evKey({id:x.id,p:'r',k})})):[])];
  const paid=pays.reduce((s,p)=>s+p.a,0);
  return {name:'مناسبة-'+(x.no||'')+'-'+x.ed,html:pdfHead('مناسبة #'+(x.no||''),null,['إجمالي المناسبة',fm(x.tot||x.a)+' ر.س'])+pk([['إجمالي المناسبة',Number(x.tot)||0],['المدفوع',paid],['الباقي',Math.max(0,(Number(x.tot)||0)-paid)],['تاريخ المناسبة',x.ed]])+
   '<h2 data-b>بيانات المناسبة</h2>'+ptable([{h:'البند',v:r=>r[0]},{h:'التفاصيل',v:r=>r[1]}],info)+
   '<h2 data-b>المدفوعات</h2>'+ptable([{h:'النوع',v:p=>p.t},{h:'الطريقة',v:p=>viaLbl(p.k).replace(/^\S+ /,'')},{h:'التاريخ',v:p=>p.d},{h:'في اليومية',v:p=>LK[p.key]?'✓ يومية '+LK[p.key].date:'لم يُضف'},{h:'المبلغ',v:p=>p.a,n:1}],pays,['الإجمالي','','','',paid])+pfoot()}};

/* shortage / surplus by cashier (who entered the daily) */
PDF.cashvar=()=>{const R=RG(),rows=(A.days||[]).filter(d=>myBranches().includes(d.branch)&&String(d.date)>=R.from&&String(d.date)<=R.to);const N=x=>Number(x)||0,by={};
  rows.forEach(d=>{const k=d.by||'—',o=by[k]=by[k]||{u:k,n:0,ok:0,sn:0,sa:0,on:0,oa:0,br:new Set(),list:[]};o.n++;o.br.add(d.branch);
    if(d.match==='ok')o.ok++;else if(d.match==='diff'){const a=N(d.diffAmt);if(d.diffType==='over'){o.on++;o.oa+=a}else{o.sn++;o.sa+=a}o.list.push(d)}});
  const L=Object.values(by).map(o=>({...o,name:o.u==='—'?'غير محدد (يوميات قديمة)':(nameOf(o.u)||o.u),net:r2s(o.oa-o.sa),acc:o.n?Math.round(o.ok/o.n*100):0})).sort((a,b)=>a.net-b.net);const T=f=>L.reduce((a,o)=>a+f(o),0);
  let h=pdfHead('العجز والفائض حسب الكاشير',null,['صافي الفرق',fm(T(o=>o.net))+' ر.س'])+pk([['يوميات',T(o=>o.n)],['مطابقة',T(o=>o.ok)],['إجمالي العجز',r2s(T(o=>o.sa))],['إجمالي الفائض',r2s(T(o=>o.oa))]])+
   '<h2 data-b>الملخص لكل كاشير</h2>'+ptable([{h:'الكاشير',v:o=>o.name},{h:'الفرع',v:o=>[...o.br].join('، ')},{h:'يوميات',v:o=>o.n,n:1},{h:'مطابقة',v:o=>o.ok,n:1},{h:'نسبة المطابقة',v:o=>o.acc+'%'},{h:'مرات العجز',v:o=>o.sn,n:1},{h:'مبلغ العجز',v:o=>r2s(o.sa),n:1},{h:'مرات الفائض',v:o=>o.on,n:1},{h:'مبلغ الفائض',v:o=>r2s(o.oa),n:1},{h:'الصافي',v:o=>o.net,n:1}],L,['الإجمالي','',T(o=>o.n),T(o=>o.ok),'',T(o=>o.sn),r2s(T(o=>o.sa)),T(o=>o.on),r2s(T(o=>o.oa)),r2s(T(o=>o.net))]);
  L.filter(o=>o.list.length).forEach(o=>{h+=`<div class="sub" data-b><span>${esc(o.name)} — ${o.list.length} يوم غير مطابق</span><span>${fm(o.net)} ر.س</span></div>`+ptable([{h:'التاريخ',v:d=>d.date},{h:'الفرع',v:d=>d.branch},{h:'النوع',v:d=>d.diffType==='over'?'فائض':'عجز'},{h:'المبلغ',v:d=>N(d.diffAmt),n:1},{h:'التوضيح',v:d=>d.diffNote||''}],o.list)});
  {const sh=(A.shifts||[]).filter(x=>x.st==='ok'&&x.diff&&myBranches().includes(x.branch)&&String(x.date)>=R.from&&String(x.date)<=R.to);
   if(sh.length)h+='<h2 data-b>فروقات التسليم بين الورديات</h2>'+ptable([{h:'التاريخ',v:x=>x.date},{h:'الفرع',v:x=>x.branch},{h:'سلّم',v:x=>x.fromN||x.from},{h:'استلم',v:x=>x.toN||x.to},{h:'المكتوب',v:x=>SPN(x.a),n:1},{h:'المستلم فعلاً',v:x=>SPN(x.got),n:1},{h:'الفرق (على المسلّم)',v:x=>x.diff,n:1}],sh,['الإجمالي','','','','','',r2s(sh.reduce((a,x)=>a+x.diff,0))])}
  if(!L.length)h+='<div class="note" data-b>ما فيه يوميات في هذي الفترة.</div>';
  return {name:'العجز-والفائض-'+R.from,html:h+pfoot()}};

/* why the profit differs from what is left in the wallet: the wallet counts money as gone when it leaves (moved to a card, handed to the warehouse,
   taken by a partner); the profit counts it only when it is actually spent. Every line here is one of those, and the last line closes the gap exactly. */
function pnlVsWallet(o,R){if(typeof allData!=='function')return null;const brs=gfB(myBranches().filter(b=>salesBranches(S).includes(b)));if(!brs.length)return null;
  const D=allData(brs),N=x=>Number(x)||0,inR=d=>String(d).slice(0,10)>=R.from&&String(d).slice(0,10)<=R.to,potL=k=>((typeof POTS!=='undefined'?POTS:[]).find(p=>p[0]===k)||[])[1]||k;
  const srcs=new Set(WSRCF().map(x=>x[0]));const pots={};
  (A.spend||[]).filter(x=>inR(x.date)).forEach(x=>{if(x.dir==='in'&&srcs.has(wSrc(x)))pots[x.pot]=(pots[x.pot]||0)+N(x.amt);
    else if(x.dir==='out'&&!String(x.pot).startsWith('box:'))pots[x.pot]=(pots[x.pot]||0)-N(x.amt)});
  /* money that came into a card from the card itself (direct pay creates matching in-rows): only the wallet part counts */
  let pd=0;(A.days||[]).filter(d=>inR(d.date)&&brs.includes(d.branch)).forEach(d=>pd+=N(adjRow(d).pd));
  const L=[];
  /* the warehouse keeper: what reached him (from the dailies + moved to his card) minus what he spent = still with him */
  if(o.whXfer||pots.wh){const got=r2s(N(o.whXfer)),wv=r2s(pots.wh||0),held=r2s(got+wv);delete pots.wh;
    if(Math.abs(held)>0.009)L.push([held>0?'عند أمين المستودع ما انصرف':'صرف أمين المستودع أكثر من اللي وصله هالفترة',held,'وصله '+fm(r2s(got+wv+N(o.pots.wh)))+' ريال'+(N(o.pots.wh)?' وصرف منها '+fm(N(o.pots.wh))+' ريال':' وما صرف منها شي')])}
  Object.entries(pots).forEach(([k,v])=>{v=r2s(v);if(Math.abs(v)>0.009)L.push([v>0?'باقي في بطاقة «'+potL(k)+'» ما انصرف':'انصرف من بطاقة «'+potL(k)+'» أكثر من اللي انحوّل لها هالفترة',v,v>0?'انحسب خارج من المحفظة، بس للحين ما صار مصروف':'من رصيد سابق أو سداد مسجّل ينتظر التحويل'])});
  if(pd)L.push(['سحبيات وديون الشركاء من النقد',r2s(pd),'طلعت من النقد، بس ما هي مصروف على المحل']);
  {let rp=0;(A.spend||[]).filter(x=>x.pot==='pdpay'&&x.src&&x.src!=='offset'&&inR(x.date)).forEach(x=>rp+=N(x.amt));if(rp>0.009)L.push(['سداد الشركاء لديونهم',r2s(-rp),'رجع للمحفظة، بس ما هو مبيعات'])}
  {const sd=r2s(o.sales-D.all);if(Math.abs(sd)>0.009)L.push(['مبيعات ما تظهر في المحفظة',sd,'وسائل دفع مخفية من المحفظة أو فروع ما تظهر فيها'])}
  const diff=r2s(o.net-D.rem),sum=r2s(L.reduce((a,x)=>a+x[1],0)),rest=r2s(diff-sum);if(Math.abs(rest)>0.009)L.push(['فروقات أخرى (رسوم الشبكة وغيرها)',rest,'']);
  return {net:o.net,rem:D.rem,diff,L}}
function pnlVsWalletCard(o,R){if(GF().b.length||GF().p.length)return '';const x=pnlVsWallet(o,R);if(!x)return '';
  return `<div class="card"><header><h3>ليش الربح يختلف عن المتبقي في المحفظة؟</h3></header><div class="pnl">
   <div class="pr hd"><span>صافي الربح</span><b class="n">${fm(x.net)}</b></div>
   ${x.L.map(([l,v,h])=>`<div class="pr ${v>0?'neg':''}"><span>${v>0?'−':'+'} ${esc(l)}${h?`<small> — ${esc(h)}</small>`:''}</span><b class="n">${fm(Math.abs(v))}</b></div>`).join('')}
   <div class="pr tot"><span>= المتبقي في المحفظة</span><b class="n">${fm(x.rem)}</b></div></div>
   <p class="hint" style="margin:0 16px 12px">المحفظة تحسب الفلوس راحت أول ما تطلع منها، والربح يحسبها بس لما تنصرف فعلاً.</p></div>`}

/* the payment-method filter on the profit page: expenses are shared by all ways of payment, so the profit itself stays whole;
   this card shows the chosen methods' sales, their card fees and their share */
function pnlPayCard(o){const ps=GF().p;if(!ps.length||typeof allData!=='function')return '';const brs=gfB(myBranches().filter(b=>salesBranches(S).includes(b)));
  const M=allData(brs).M.filter(m=>ps.includes(m.k));if(!M.length)return '';const N=x=>Number(x)||0;
  const fee=m=>N((m.uses.find(u=>u.t==='f')||{}).v),t=r2s(M.reduce((a,m)=>a+m.t,0)),f=r2s(M.reduce((a,m)=>a+fee(m),0)),pct=o.sales?t/o.sales*100:0;
  return `<div class="card"><header><h3>💳 ${esc(M.map(m=>m.l).join(' + '))}</h3><b class="n">${fm(t)}</b></header><div class="pnl">
   ${M.map(m=>`<div class="pr"><span>مبيعات ${esc(m.l)}</span><b class="n">${fm(m.t)}</b></div>`).join('')}
   ${f?`<div class="pr neg"><span>− رسوم الشبكة عليها</span><b class="n">${fm(f)}</b></div>`:''}
   <div class="pr tot"><span>الصافي بعد الرسوم</span><b class="n">${fm(r2s(t-f))}</b></div>
   <div class="pr"><span>نسبتها من كل المبيعات</span><b class="n">${fm(pct,1)}%</b></div></div>
   <p class="hint" style="margin:0 16px 12px">الربح تحت يبقى لكل وسائل الدفع، لأن المصروفات مشتركة بينها. تبي تعرف وين انصرفت فلوس كل وسيلة؟ <a href="#flow" class="linkb">تقرير وسائل الدفع</a></p></div>`}

/* every expense of the period: first what is recorded and still waiting to be paid, then everything paid — card by card, then the branches' daily spending */
function pnlAllExp(R,pc){const inR=d=>String(d).slice(0,10)>=R.from&&String(d).slice(0,10)<=R.to,potL=k=>((typeof POTS!=='undefined'?POTS:[]).find(p=>p[0]===k)||[])[1]||k,N=SPN;
  const OUT=(A.spend||[]).filter(x=>x.dir==='out'&&!String(x.pot).startsWith('box:')&&inR(x.date)).sort((a,b)=>String(a.date).localeCompare(b.date)||N(b.amt)-N(a.amt));
  const pend=OUT.filter(x=>isPend(x)),paid=OUT.filter(x=>!isPend(x));
  const cols=[{h:'التاريخ',v:r=>r.date},{h:'البيان',v:r=>(spWho(r)||r.desc||'—')+(r.invNo?' · فاتورة '+r.invNo:'')},{h:'المبلغ',v:r=>N(r.amt),n:1},{h:'% من المبيعات',v:r=>pc(N(r.amt))}];
  const T=L=>r2s(L.reduce((a,x)=>a+N(x.amt),0));let h='';
  if(pend.length){h+='<h2 data-b>⏳ مصروفات بانتظار السداد</h2>'+ptable([{h:'التاريخ',v:r=>r.date},{h:'البطاقة',v:r=>potL(r.pot)},{h:'البيان',v:r=>spWho(r)||r.desc||'—'},{h:'المبلغ',v:r=>N(r.amt),n:1}],pend,['الإجمالي','','',T(pend)])+'<div class="note" data-b>مسجّلة على الشهر ومحسوبة في الربح، بس فلوسها للحين ما انحوّلت.</div>'}
  h+='<h2 data-b>✅ جميع المصروفات المسددة</h2>';
  const byPot={};paid.forEach(x=>(byPot[x.pot]=byPot[x.pot]||[]).push(x));
  Object.entries(byPot).sort((a,b)=>T(b[1])-T(a[1])).forEach(([k,L])=>{h+=`<h3 data-b>${esc(potL(k))} — ${fm(T(L))} ر.س</h3>`+ptable(cols,L,['الإجمالي','',T(L),pc(T(L))])});
  /* the branches' own spending from the daily slips (gas, fuel, other) */
  const brs=gfB(myBranches().filter(b=>salesBranches(S).includes(b))),BR=[];
  (A.days||[]).filter(d=>inR(d.date)&&brs.includes(d.branch)).forEach(d=>expRowsOf(d).forEach(e=>{if(!['gas','fuel','other'].includes(e.c))return;const a=N(e.a);if(!a)return;BR.push({date:d.date,b:d.branch,c:(EXC.find(x=>x[0]===e.c)||[])[2]||e.c,n:e.n||'',a})}));
  if(BR.length){BR.sort((a,b)=>String(a.date).localeCompare(b.date));const t=r2s(BR.reduce((s,x)=>s+x.a,0));
    h+=`<h3 data-b>مصروفات الفروع اليومية — ${fm(t)} ر.س</h3>`+ptable([{h:'التاريخ',v:r=>r.date},{h:'الفرع',v:r=>r.b},{h:'البند',v:r=>r.c+(r.n?' · '+r.n:'')},{h:'المبلغ',v:r=>r.a,n:1}],BR,['الإجمالي','','',t])}
  return h}
