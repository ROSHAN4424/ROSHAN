// ===== Roshan calculations (mirror the Excel workbook logic) =====
const N=x=>{x=Number(x);return isFinite(x)?x:0};
const sum=(a,f)=>a.reduce((s,x)=>s+N(f?f(x):x),0);
const r2=x=>Math.round(x*100)/100;
function monthInfo(S){const [y,m]=S.month.split('-').map(Number);return {y,m,days:new Date(y,m,0).getDate()}}
function dOf(S,day){const {y,m}=monthInfo(S);return `${y}-${String(m).padStart(2,'0')}-${String(day).padStart(2,'0')}`}
const BANK_SRC=['حساب الراجحي - المؤسسة','حساب الأهلي - المؤسسة'];
function txRevenue(S,t){ // returns {date, amount, note}
  if(t.type==='فاتورة') return {date:dOf(S,t.day),amount:N(t.amount)};
  if(t.type==='عربون'&&t.status==='محول لفاتورة') return {date:t.eventDate||null,amount:N(t.amount)};
  return {date:null,amount:0};
}
/* Foodics mismatch: shortage is taken off, surplus added to, the chosen place */
const DIFF_OLD={'النقد (الدرج)':'cash','النقد':'cash','المدى':'mada','مدى سايق':'madaDriver'};
function diffKey(r){const s=r&&r.diffSrc;if(!s)return null;if(s==='cash'||s==='mada'||s==='madaDriver'||String(s).startsWith('bank:'))return s;return DIFF_OLD[s]||null}
function diffSigned(r){if(!r||r.match!=='diff'||!diffKey(r))return 0;return (r.diffType==='over'?1:-1)*(Number(r.diffAmt)||0)}
function adjRow(r){const k=diffKey(r),a=diffSigned(r);if(!a)return r;const o={...r,bank:{...(r.bank||{})}};
  if(k==='cash')o.cash=(Number(r.cash)||0)+a;else if(k==='mada')o.mada=(Number(r.mada)||0)+a;else if(k==='madaDriver')o.madaDriver=(Number(r.madaDriver)||0)+a;else{const b=k.slice(5);o.bank[b]=(Number(o.bank[b])||0)+a}return o}
const diffLabel=k=>k==='cash'?'النقد':k==='mada'?'المدى':k==='madaDriver'?'مدى سايق':k&&k.startsWith('bank:')?k.slice(5).replace(/^حساب /,'').replace(/ - المؤسسة$/,''):'';
function salesBranches(S){return S.lists.salesBranches}
function branchDay(S,branch,day){
  const row0=S.days.find(d=>d.branch===branch&&N(d.day)===day)||{};const row=adjRow(row0);
  const date=dOf(S,day), tr={}, bank=row.bank||{};
  for(const src of new Set([...BANK_SRC,...Object.keys(bank)])) tr[src]=N(bank[src])+sum((S.transfers||[]).filter(t=>t.branch===branch&&t.source===src),t=>{const r=txRevenue(S,t);return r.date===date?r.amount:0});
  const cash=N(row.cash),trT=sum(Object.values(tr)),madaT=N(row.mada)+N(row.madaDriver);
  const foodics=row.foodicsCash!=null&&row.foodicsCash!==''?N(row.foodicsCash):cash+trT;
  const wd=N(row.wh)+N(row.gas)+N(row.fuel)+N(row.other)+N(row.pd);const fees=cardFees(S,row,madaT);
  return {fees,row:row0,adj:diffSigned(row0),adjKey:diffKey(row0),day,date,foodics,diff:foodics-(cash+trT),cash,tr,trT,mada:N(row.mada),madaDriver:N(row.madaDriver),madaT,total:cash+trT+madaT,wd,deliver:cash-wd,
    wh:N(row.wh),gas:N(row.gas),fuel:N(row.fuel),other:N(row.other)};
}
/* hidden card fees: per type % of amount + fixed fee per transaction; without a breakdown, all card sales count as mada */
function cardFees(S,row,madaT){if(row.feesManual!=null&&row.feesManual!=='')return Number(row.feesManual)||0;const cfg=S.cardFees||[];const c=row.cards;if(!c||!Object.keys(c).length)return 0;
  let f=0;for(const x of cfg){const v=c[x.k]||{};f+=N(v.a)*N(x.pct)/100+N(v.n)*N(x.fix)}if(feeVatOn())f*=1.15;return Math.round(f*100)/100}
/* VAT 15% on the network fees, as on the bank statement — off unless the owner turns it on (Settings → card fees) */
function feeVatOn(){try{return !!(typeof A!=='undefined'&&A.biz&&A.biz.feeVat)}catch(e){return false}}
function branchMonth(S,branch){
  const {days}=monthInfo(S);const rows=[];for(let d=1;d<=days;d++)rows.push(branchDay(S,branch,d));
  const t=k=>sum(rows,r=>r[k]);const tr={};for(const r of rows)for(const s in r.tr)tr[s]=(tr[s]||0)+r.tr[s];
  return {fees:t('fees'),rows,foodics:t('foodics'),cash:t('cash'),trT:t('trT'),tr,mada:t('mada'),madaDriver:t('madaDriver'),madaT:t('madaT'),total:t('total'),wd:t('wd'),deliver:t('deliver'),
    wh:t('wh'),gas:t('gas'),fuel:t('fuel'),other:t('other'),received:sum(rows.filter(r=>r.row.received),r=>r.deliver)};
}
function deposits(S){
  return S.transfers.filter(t=>t.type==='عربون').map(t=>({...t,st:t.status||'معلق'}));
}
function creditor(S,c){
  const mv=(S.debtMovesAll||S.debtMoves).filter(m=>m.creditor===c.name);
  const s=k=>sum(mv.filter(m=>m.kind===k),m=>m.amount);
  const commit=Math.max(0,N(c.opening)+s('فاتورة جديدة')-s('رجيع فاتورة'));
  const paid=Math.max(0,s('سداد فاتورة سابقه'));
  const credit=s('رجيع بعد سداد'), returns=s('رجيع فاتورة')+credit;
  const left=Math.max(0,commit-paid-credit);
  const today=new Date().toISOString().slice(0,10);
  const dd=c.due?Math.round((new Date(c.due)-new Date(today))/864e5):null;
  const status=paid>commit?'سداد زائد':left===0?'مغلق':(c.due&&c.due<today)?'متأخر':(dd!==null&&dd<=7)?'قريب الاستحقاق':'قائم';
  const last=mv.map(m=>m.date).filter(Boolean).sort().pop()||'';
  return {...c,commit,paid,credit,returns,left,status,dd,last,pct:commit===0?(paid>0?0:1):Math.min(1,paid/commit)};
}
function payrollRow(p){
  const wd=p.workDays==null||p.workDays===''?30:Math.min(30,N(p.workDays));const earned=wd>=30?N(p.basic):Math.round(N(p.basic)/30*wd*100)/100;
  const net=Math.max(0,earned-N(p.deduction)), ot=N(p.basic)/30*N(p.otDays);
  const due=Math.round(net+ot), paid=sum(Object.values(p.pay||{})), left=Math.max(0,due-paid);
  return {...p,net,ot,due,paid,left,status:due===0?'لا يوجد مستحق':left===0?'مسدد':paid>0?'سداد جزئي':'بانتظار السداد'};
}
function expenseRow(e){
  const carried=e.flag==='✗'?0:N(e.due)-N(e.paid);
  return {...e,carried,status:e.flag==='✗'?'مدفوع ولم يُسلّم':carried>0?'مرحل':e.flag==='✓'?'مسدد':'غير مؤكد'};
}
function docStatus(end){
  if(!end)return {days:null,st:'—',lvl:'none'};
  const today=new Date(new Date().toISOString().slice(0,10));const d=Math.round((new Date(end)-today)/864e5);
  return {days:d,st:d<0?'منتهية':d<=30?'تجديد فوري':d<=90?'تنبيه':'سارية',lvl:d<0?'exp':d<=30?'urg':d<=90?'soon':'ok'};
}
function warehouse(S){
  const whIn=S.whIn||[];
  const srcs=[...new Set([...S.lists.paySources,...whIn.map(w=>w.method),...S.warehouse.map(w=>w.source)].filter(Boolean))];
  const fromBranches=sum(S.days,d=>d.wh);
  const rows=srcs.map(s=>{
    const inc=(s==='النقد'?fromBranches:0)+sum(S.expenses.filter(e=>e.item==='المستودع'&&e.source===s&&e.flag),e=>e.paid)+sum(whIn.filter(w=>w.method===s),w=>w.amount);
    const out=sum(S.warehouse.filter(w=>w.source===s),w=>w.amount);
    return {src:s,inc,out,left:inc-out};
  });
  const inc=sum(S.days,d=>d.wh)+sum(S.expenses.filter(e=>e.item==='المستودع'),e=>e.paid)+sum(whIn,w=>w.amount);
  return {rows,inc,out:sum(rows,r=>r.out),left:sum(rows,r=>r.left)};
}
function report(S){
  const br=salesBranches(S).map(b=>({name:b,...branchMonth(S,b)}));
  const revenue=sum(br,b=>b.total);
  const exps=S.expenses.map(expenseRow), pay=S.payroll.map(payrollRow), creds=S.creditors.map(c=>creditor(S,c));
  const wh=warehouse(S);
  const isOps=e=>e.flag&&e.item!=='المستودع'&&!String(e.item).startsWith('مديونية');
  const debtPay=S.debtMoves.filter(m=>m.kind==='سداد فاتورة سابقه');
  const pdM=S.partnerDebts.filter(p=>!S.month||String(p.date||'').startsWith(S.month));const fm_=S.fundMoves||[];
  const lines=[
    {k:'مصروفات الفروع',due:sum(br,b=>b.gas+b.fuel+b.other),paid:sum(br,b=>b.gas+b.fuel+b.other)},
    {k:'مصروفات المستودع',due:wh.inc,paid:wh.out},
    {k:'المصروفات التشغيلية',due:sum(exps.filter(isOps),e=>e.due),paid:sum(exps.filter(isOps),e=>e.paid),done:sum(exps.filter(e=>isOps(e)&&e.flag==='✓'),e=>e.paid)},
    {k:'الرواتب',due:sum(pay,p=>p.due),paid:sum(pay,p=>p.paid)},
    {k:'رسوم البطاقات (البنوك)',due:sum(br,b=>b.fees),paid:sum(br,b=>b.fees)},
    {k:'سداد الديون والالتزامات',due:sum(debtPay,m=>m.amount),paid:sum(debtPay,m=>m.amount),done:sum(debtPay.filter(m=>m.flag==='✓'),m=>m.amount)},
    {k:'ديون الشركاء',due:sum(pdM,p=>p.amount),paid:sum(pdM,p=>p.paid),rem:sum(pdM,p=>N(p.amount)-N(p.paid))},
  ];
  // liquidity by source
  const used=new Set([...S.lists.paySources]);if(sum(br,b=>b.fees))used.add('المدى');S.expenses.forEach(e=>e.source&&used.add(e.source));S.debtMoves.forEach(m=>m.source&&used.add(m.source));S.payroll.forEach(p=>Object.keys(p.pay||{}).forEach(k=>used.add(k)));br.forEach(b=>Object.keys(b.tr).forEach(k=>{if(b.tr[k])used.add(k)}));S.warehouse.forEach(w=>w.source&&used.add(w.source));(S.whIn||[]).forEach(w=>w.method&&used.add(w.method));fm_.forEach(m=>m.source&&used.add(m.source));
  const liq=[...used].map(src=>{
    let inc=0,out=0;
    if(src==='النقد'){inc=sum(br,b=>b.cash);out+=sum(br,b=>b.wd)}
    else if(src==='المدى'){inc=sum(br,b=>b.madaT);out+=sum(br,b=>b.fees)}
    else inc=sum(br,b=>b.tr[src]||0);
    out+=sum(fm_.filter(m=>m.type==='in'&&m.source===src),m=>m.amount)+sum((S.whIn||[]).filter(w=>w.method===src),w=>w.amount)+sum(debtPay.filter(m=>m.source===src),m=>m.amount)+sum(S.expenses.filter(e=>e.source===src),e=>e.paid)+sum(S.payroll,p=>(p.pay||{})[src]||0);
    return {src,inc,out,left:inc-out};
  });
  const outflow=sum(liq,l=>l.out);
  const depM=sum(fm_.filter(m=>m.type==='in'),m=>m.amount),wdM=sum(fm_.filter(m=>m.type==='out'),m=>m.amount);
  const funds=fundsCalc(S);
  if(depM)lines.push({k:'صناديق الدعم (إيداعات)',due:depM,paid:depM,rem:0});
  const owed={debts:sum(creds,c=>c.left),salaries:sum(pay,p=>p.left),carried:sum(exps.filter(e=>!String(e.item).startsWith('مديونية')),e=>e.carried),funds:0};
  owed.total=owed.debts+owed.salaries+owed.carried+owed.funds;
  const partners={};for(const p of S.partnerDebts){const o=partners[p.name]||(partners[p.name]={amount:0,paid:0});o.amount+=N(p.amount);o.paid+=N(p.paid)}
  return {br,revenue,outflow,net:revenue-outflow,lines,liq,owed,wh,creds,pay,exps,partners,funds,depM,wdM};
}
/* ---- support funds (policy-driven) ---- */
function fundRuleText(f){const v=N(f.value);return f.rule==='pctRev'?`${v}% من إيرادات الشهر`:f.rule==='pctProfit'?`${v}% من صافي ربح الشهر`:`${v.toLocaleString('en-US')} ر.س شهرياً`}
function fundsCalc(S){
  const isF=(e,f)=>e.fund&&(e.fund===f.id||e.fund===f.name);const ep=a=>sum(a,e=>N(e.paid));
  return (S.funds||[]).map(f=>{
    const mvB=(S.fundMovesBefore||[]).filter(m=>m.fund===f.id),mv=(S.fundMoves||[]).filter(m=>m.fund===f.id);
    const exB=(S.expFundBefore||[]).filter(e=>isF(e,f)),ex=(S.expenses||[]).filter(e=>isF(e,f));
    const before=N(f.opening)+sum(mvB.filter(m=>m.type==='in'),m=>m.amount)-sum(mvB.filter(m=>m.type==='out'),m=>m.amount)+ep(exB);
    const dep=sum(mv.filter(m=>m.type==='in'),m=>m.amount)+ep(ex),wd=sum(mv.filter(m=>m.type==='out'),m=>m.amount);
    return {...f,before,dep,wd,required:0,balance:before+dep-wd,status:'',moves:mv,expDeps:ex};
  });
}
/* ---- continuous data: build one month's view from all records ---- */
function ymEnd(ym){const [y,m]=ym.split('-').map(Number);return ym+'-'+String(new Date(y,m,0).getDate()).padStart(2,'0')}
function monthView(A,ym){
  const inM=r=>String(r.date||'').startsWith(ym),end=ymEnd(ym),start=ym+'-01';
  const withDay=a=>(a||[]).filter(inM).map(r=>({...r,day:Number(String(r.date).slice(8,10))}));
  return {month:ym,shop:A.shop,biz:A.biz||{},cardFees:A.cardFees||[],vatIn:withDay(A.vatIn),lists:A.lists,fundPolicy:A.fundPolicy,
    days:withDay(A.days),warehouse:withDay(A.warehouse),whIn:withDay(A.whIn),expenses:withDay(A.expenses),
    partnerDebts:(A.partnerDebts||[]).filter(r=>inM(r)||(String(r.date||'')<start&&N(r.amount)>N(r.paid))),
    debtMoves:(A.debtMoves||[]).filter(inM),debtMovesAll:(A.debtMoves||[]).filter(r=>String(r.date||'')<=end),
    fundMoves:(A.fundMoves||[]).filter(inM),fundMovesBefore:(A.fundMoves||[]).filter(r=>String(r.date||'')<start),expFundBefore:(A.expenses||[]).filter(r=>r.fund&&String(r.date||'')<start),
    payroll:(A.payroll||[]).filter(r=>r.month===ym),creditors:A.creditors||[],permits:A.permits||[],empDocs:A.empDocs||[],funds:A.funds||[],transfers:[]};
}
if(typeof module!=='undefined')module.exports={monthView,fundsCalc,ymEnd,report,branchMonth,creditor,payrollRow,expenseRow,warehouse,docStatus,txRevenue,monthInfo,dOf,BANK_SRC,salesBranches};
