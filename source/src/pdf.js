/* ================= PDF export (rendered in an isolated frame, A4, row-safe page breaks) ================= */
const PDF_LIBS=[libSrc('html2canvas.min.js','https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),libSrc('jspdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')];
function loadJs(src){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`)&&(window.html2canvas||window.jspdf))return ok();const s=document.createElement('script');s.src=src;libSri(s,src.split('/').pop());s.onload=ok;s.onerror=no;document.head.append(s)})}
const PDF_CSS=`*{box-sizing:border-box}body{margin:0;background:#fff;color:#1c1a33;font:13px/1.55 'Readex Pro',Tahoma,sans-serif;direction:rtl;width:794px}
.pg{padding:44px 48px 30px}
.ih{display:flex;flex-direction:column;gap:22px;margin-bottom:26px}.ilogo{text-align:left}.ilogo img{width:220px;height:auto}
.ittl{text-align:right}.ittl .en{color:#6b2fb3;font-weight:700;font-size:21px;letter-spacing:.5px;direction:ltr;text-align:right}.ittl .ar{color:#6b2fb3;font-weight:700;font-size:22px;margin-top:2px}
.ib{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:18px}.ifrom{font-size:13.5px;line-height:1.75;color:#1c1a33}.ifrom b{font-size:16px;display:block;margin-bottom:2px}
.ibal{text-align:left}.ibal small{display:block;font-weight:700;font-size:14px;color:#111;text-align:left}.ibal b{display:block;font-size:30px;font-weight:700;color:#243057;direction:ltr;text-align:left;margin-top:2px}
.im{display:grid;grid-template-columns:repeat(5,1fr);gap:0;border-top:2px solid #9a97b3;border-bottom:1px solid #e3def2;padding:10px 0;margin-bottom:20px}.imt span{display:block;font-size:11.5px;color:#55536e}.imt b{font-size:13.5px;color:#111}
.kp{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 14px}.kp div{border:1px solid #e3def2;border-inline-start:3px solid #6b2fb3;border-radius:6px;padding:8px 10px}.kp span{display:block;font-size:11px;color:#6c6a85}.kp b{font-size:16px;direction:ltr;display:block;text-align:right}
h2{font-size:15px;color:#6b2fb3;margin:20px 0 8px}h3{font-size:13.5px;color:#243057;margin:18px 0 6px;padding-inline-start:8px;border-inline-start:3px solid #6b2fb3}.note{font-size:12px;line-height:1.7;color:#555;background:#f4f1fc;border-radius:8px;padding:8px 12px;margin:8px 0}.pl tr.sc td{background:#f3eefb;color:#6b2fb3;font-weight:800}.pl tr.tt td{font-weight:800;border-top:1.5px solid #c9bde6}.pl tr.gt td{font-weight:800;font-size:14px;background:#6b2fb3;color:#fff}.mhd{display:flex;justify-content:space-between;align-items:center;background:#6b2fb3;color:#fff;border-radius:10px;padding:12px 16px;margin:0 0 12px;font-size:17px;font-weight:800}.mhd small{font-size:12px;font-weight:600;opacity:.9}.sub{display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;color:#243057;background:#f3eefb;border-radius:6px;padding:6px 10px;margin:12px 0 4px}
table{width:100%;border-collapse:separate;border-spacing:0;font-size:12px}th{background:#6b2fb3;color:#fff;text-align:center;padding:8px 8px;font-weight:700;border-inline-start:2px solid #fff}th:first-child{border-inline-start:0}
td{padding:7px 8px;border-bottom:1px solid #eeebf5;color:#111;text-align:center}td.n,th.n{text-align:center;direction:ltr;white-space:nowrap}td.n{font-weight:600}tfoot td{font-weight:700;background:#f3eefb;border-top:2px solid #6b2fb3;border-bottom:0}
.slip{border:1px solid #e3def2;border-radius:12px;padding:6px 16px;margin-bottom:10px}.slip .r{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed #e3def2;font-size:14px}.slip .r b{direction:ltr}.slip .t{font-weight:700;background:#f4f1fc;margin:0 -16px;padding:7px 16px}
.rem{display:flex;justify-content:space-between;background:#6b2fb3;color:#fff;border-radius:12px;padding:12px 16px;font-size:18px;font-weight:700}.rem b{direction:ltr}
.ft{margin-top:26px;color:#8a87a3;font-size:10.5px;border-top:1px solid #eeebf5;padding-top:8px;text-align:center}
.sg{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:30px}.sgn div{display:grid;gap:3px}.sgn span{color:#6b6888;font-size:12px}.sgn b{font-size:15px;color:#1c1a2e}.sgn b i{font-style:normal;font-weight:500;color:#9a97b3;font-size:13px}.sgn small{font-size:11.5px;color:#6b6888}.sg div{border-top:1px solid #9a97b3;padding-top:6px;font-size:12px;color:#4b4866}`;
/* reports follow the app identity chosen by the admin */
function pdfCss(){let b=null;try{b=typeof brandOf==='function'?brandOf((A.biz&&A.biz.brand)||'roshan'):null}catch(e){}if(!b||!b.p)return PDF_CSS;
  return PDF_CSS.split('#6b2fb3').join(b.p).split('#f3eefb').join(b.soft[0]).split('#f4f1fc').join(b.soft[0]).split('#e3def2').join(b.line[0]).split('#243057').join(b.pd)}
const pblank=x=>x==null||(typeof x==='number'?isNaN(x):String(x).trim()==='');
const pcell=(c,x)=>c.n?(pblank(x)?'0':typeof x==='number'||!isNaN(Number(x))?fm(Number(x)):esc(x)):(pblank(x)?'-':typeof x==='number'?fm(x):esc(x));
const ptable=(cols,rows,foot)=>`<table><thead><tr data-b>${cols.map(c=>`<th class="${c.n?'n':''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr data-b>${cols.map(c=>`<td class="${c.n?'n':''}">${pcell(c,c.v(r))}</td>`).join('')}</tr>`).join('')}</tbody>${foot?`<tfoot><tr data-b>${cols.map((c,i)=>`<td class="${c.n?'n':''}">${pcell(c,foot[i])}</td>`).join('')}</tr></tfoot>`:''}</table>`;
const pk=items=>`<div class="kp" data-b>${items.map(([a,b])=>`<div><span>${esc(a)}</span><b>${typeof b==='number'?fm(b):esc(b)}</b></div>`).join('')}</div>`;
const WM_P='__WMP__';
const PDF_EN={'العجز والفائض حسب الكاشير':'CASHIER VARIANCE','تقرير وسائل الدفع':'PAYMENT METHODS REPORT','محفظة':'WALLET','المحفظة المالية':'FINANCIAL WALLET','كشف حساب':'STATEMENT OF ACCOUNT','ضريبة القيمة المضافة':'VAT RETURN','مطابقة فودكس':'FOODICS RECONCILIATION','تسليم واستلام المبالغ':'CASH HANDOVER','قاعدة الموظفين':'STAFF','مديونية الشركاء':'PARTNER DEBTS','مصروفات الفروع':'BRANCH EXPENSES','التقرير المالي':'FINANCIAL REPORT','أرشيف الشهور':'MONTHLY ARCHIVE','التصاريح والوثائق':'PERMITS & DOCUMENTS','الديون والموردين':'DEBTS & SUPPLIERS','المستودع':'WAREHOUSE STATEMENT','المصروفات التشغيلية':'OPERATING EXPENSES','سجل فرع':'BRANCH STATEMENT','صناديق الدعم':'SUPPORT FUNDS','كشف الرواتب':'PAYROLL STATEMENT','يومية فرع':'DAILY CLOSING SLIP'};
function pdfHead(title,sub,right){
  const en=PDF_EN[title]||PDF_EN[Object.keys(PDF_EN).find(k=>title.startsWith(k))]||'STATEMENT';
  const no='RSH-'+VM.replace('-','')+'-'+String(Math.abs([...title].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%900+100);
  const d=new Date(),dd=String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
  return `<div class="ih" data-b><div class="ilogo"><img src="${(typeof brandLogoUrl==='function'&&brandLogoUrl())||WM_P}" alt="ROSHAN"></div><div class="ittl"><div class="en">${esc(en)}</div><div class="ar">${esc(title)}</div></div></div>
  <div class="ib" data-b><div class="ifrom"><b>${esc((S.shop&&typeof S.shop==='object'?S.shop.name:S.shop)||'حلويات روشان')}</b><div>${(S.biz||A.biz||{}).vat?'الرقم الضريبي: '+esc((S.biz||A.biz).vat):'برنامج حسابات روشان'}${(A.biz||{}).cr?' · س.ت '+esc(A.biz.cr):''}</div><div>${esc(sub||'الفترة: '+mName())}</div></div>
   ${right?`<div class="ibal"><small>${esc(right[0])}</small><b>${esc(right[1])}</b></div>`:''}</div>
  <div class="im" data-b><div class="imt"><span>رقم المستند</span><b dir="ltr">${no}</b></div><div class="imt"><span>الفترة</span><b>${esc(mName())}</b></div><div class="imt"><span>تاريخ الإصدار</span><b dir="ltr">${dd}</b></div><div class="imt"><span>المسؤول عن الشهر</span><b>${esc(monthOwner()||'—')}</b></div><div class="imt"><span>أعدّه</span><b>${esc(ME?ME.name:'')}</b></div></div>`}
const pfoot=()=>`<div class="ft" data-b>أُعدّ بواسطة ${esc(ME?ME.name:'')} · ${new Date().toLocaleString('en-GB')} · برنامج حسابات روشان</div>`;
/* builders per page */
const PDF={
 pdebts(){const rows=(A.partnerDebts||[]).filter(p=>String(p.date||'').startsWith(VM)&&myBranches().includes(p.branch)).sort((a,b)=>String(a.date).localeCompare(b.date));const r=p=>((+p.amount||0)-(+p.paid||0));const s=f=>rows.reduce((a,p)=>a+f(p),0);
  return {name:'مديونية-الشركاء',html:pdfHead('مديونية الشركاء',null,['المتبقي',fm(s(r))+' ر.س'])+ptable([{h:'التاريخ',v:p=>p.date},{h:'الشريك',v:p=>p.name},{h:'الفرع',v:p=>p.branch},{h:'المبلغ',v:p=>+p.amount||0,n:1},{h:'المسدد',v:p=>+p.paid||0,n:1},{h:'المتبقي',v:r,n:1},{h:'ملاحظة',v:p=>p.note||''}],rows,['الإجمالي',null,null,s(p=>+p.amount||0),s(p=>+p.paid||0),s(r),null])+pfoot()}},
 brexp(){const rows=S.days.filter(d=>myBranches().includes(d.branch)).map(d=>({b:d.branch,d:d.date,wh:+d.wh||0,gas:+d.gas||0,fuel:+d.fuel||0,other:+d.other||0,n:d.otherNote||''})).map(r=>({...r,t:r.wh+r.gas+r.fuel+r.other})).filter(r=>r.t).sort((a,b)=>String(a.d).localeCompare(b.d));const s=k=>rows.reduce((a,r)=>a+r[k],0);
  return {name:'مصروفات-الفروع',html:pdfHead('مصروفات الفروع',null,['الإجمالي',fm(s('t'))+' ر.س'])+ptable([{h:'التاريخ',v:r=>r.d},{h:'الفرع',v:r=>r.b},{h:'مستودع',v:r=>r.wh,n:1},{h:'غاز',v:r=>r.gas,n:1},{h:'بنزين',v:r=>r.fuel,n:1},{h:'أخرى',v:r=>r.other,n:1},{h:'الإجمالي',v:r=>r.t,n:1},{h:'توضيح',v:r=>r.n}],rows,['الإجمالي',null,s('wh'),s('gas'),s('fuel'),s('other'),s('t'),null])+pfoot()}},
 funds(){const FS=report(S).funds.filter(f=>f.active!==false);const fn=id=>(A.funds.find(f=>f.id===id)||{}).name||'—';
  return {name:'صناديق-الدعم',html:pdfHead('صناديق الدعم',null,['إجمالي الصناديق',fm(FS.reduce((a,f)=>a+f.balance,0))+' ر.س'])+
   ptable([{h:'الصندوق',v:r=>r.name},{h:'رصيد بداية الشهر',v:r=>r.before,n:1},{h:'الإيداعات',v:r=>r.dep,n:1},{h:'السحوبات',v:r=>r.wd,n:1},{h:'الموجود',v:r=>r.balance,n:1}],FS)+
   '<h2 data-b>السحوبات</h2>'+ptable([{h:'التاريخ',v:r=>r.date},{h:'الصندوق',v:r=>fn(r.fund)},{h:'المبلغ',v:r=>r.amount,n:1},{h:'السبب',v:r=>[r.reason,r.note].filter(Boolean).join(' — ')}],S.fundMoves.filter(m=>m.type==='out'))+pfoot()}},
 archive(){const ms=monthsRange().reverse();return {name:'أرشيف-الشهور',html:pdfHead('أرشيف الشهور',null,null)+ptable([{h:'الشهر',v:r=>ymName(r)},{h:'الإيرادات',v:r=>snapOf(r).revenue,n:1},{h:'المدفوعات',v:r=>snapOf(r).outflow,n:1},{h:'الصافي',v:r=>snapOf(r).net,n:1},{h:'المسؤول',v:r=>monthOwner(r)||'—'},{h:'الحالة',v:r=>isClosed(r)?'مقفل':'مفتوح'}],ms)+pfoot()}},
 report(){const R=report(S);const rem=r=>r.rem??Math.max(0,r.due-(r.done??r.paid));const funds=R.funds;
  return {name:'التقرير-المالي',html:pdfHead('التقرير المالي',null,[R.net>=0?'صافي ربح الفترة':'صافي خسارة الفترة',fm(R.net)+' ر.س'])+
   pk([['إجمالي الإيرادات',R.revenue],['إجمالي المدفوعات',R.outflow],['المستحقات القائمة',R.owed.total],['رصيد المستودع',R.wh.left]])+
   '<h2 data-b>أداء الفروع</h2>'+ptable([{h:'الفرع',v:r=>r.name},{h:'النقد',v:r=>r.cash,n:1},{h:'تحويلات بنكية',v:r=>r.trT,n:1},{h:'مدى',v:r=>r.madaT,n:1},{h:'الإجمالي',v:r=>r.total,n:1}],R.br,['الإجمالي',R.br.reduce((s,b)=>s+b.cash,0),R.br.reduce((s,b)=>s+b.trT,0),R.br.reduce((s,b)=>s+b.madaT,0),R.revenue])+
   '<h2 data-b>المصروفات والالتزامات</h2>'+ptable([{h:'البند',v:r=>r.k},{h:'الالتزام',v:r=>r.due,n:1},{h:'المسدد',v:r=>r.paid,n:1},{h:'المتبقي',v:r=>rem(r),n:1}],R.lines,['الإجمالي',R.lines.reduce((s,r)=>s+r.due,0),R.lines.reduce((s,r)=>s+r.paid,0),R.lines.reduce((s,r)=>s+rem(r),0)])+
   '<h2 data-b>السيولة حسب المصدر</h2>'+ptable([{h:'المصدر',v:r=>payLabel(r.src)},{h:'الوارد',v:r=>r.inc,n:1},{h:'المدفوع',v:r=>r.out,n:1},{h:'المتاح',v:r=>r.left,n:1}],R.liq.filter(l=>l.inc||l.out),['الإجمالي',R.revenue,R.outflow,R.net])+
   '<h2 data-b>المستحقات القائمة</h2>'+ptable([{h:'النوع',v:r=>r[0]},{h:'المبلغ',v:r=>r[1],n:1}],[['ديون والتزامات',R.owed.debts],['رواتب غير مسددة',R.owed.salaries],['مصروفات مرحّلة',R.owed.carried]],['الإجمالي',R.owed.total])+
   (Object.keys(R.partners).length?'<h2 data-b>مديونية الشركاء</h2>'+ptable([{h:'الشريك',v:r=>r[0]},{h:'المديونية',v:r=>r[1].amount,n:1},{h:'المسدد',v:r=>r[1].paid,n:1},{h:'المتبقي',v:r=>(r[1].amount-r[1].paid),n:1}],Object.entries(R.partners)):'')+
   (funds.length?'<h2 data-b>صناديق الدعم</h2>'+ptable([{h:'الصندوق',v:r=>r.name},{h:'الإيداعات',v:r=>r.dep,n:1},{h:'السحوبات',v:r=>r.wd,n:1},{h:'الموجود',v:r=>r.balance,n:1}],funds):'')+
   '<div class="sg" data-b><div>المحاسب</div><div>المدير</div></div>'+pfoot()}},
 daily(){const c=slipCalc();if(!c)return null;const o=c.o,f=x=>fm(Number(x)||0),r=(a,b,t)=>`<div class="r ${t?'t':''}"><span>${esc(a)}</span><b>${b}</b></div>`;
  return {name:`يومية-${tabState.dBr}-${tabState.dDay}`,html:pdfHead('يومية فرع '+tabState.dBr,dayInfo(tabState.dDay))+
   '<h2 data-b>1. فودكس (الكونسول)</h2><div class="slip" data-b>'+r('الكاش',f(o.foodicsCash))+r('المدى',f(o.mada))+r('مدى سايق',f(o.madaDriver))+r('الإجمالي',f(c.total),1)+(o.match==='ok'?r('المطابقة','✓ مطابق فودكس'):o.match==='diff'?r('المطابقة: '+(o.diffType==='over'?'فايض':'عجز')+' — '+(diffLabel(diffKey(o))||o.diffSrc||'')+(o.diffNote?' ('+o.diffNote+')':''),f(o.diffAmt)):'')+'</div>'+
   '<h2 data-b>2. توزيع الكاش</h2><div class="slip" data-b>'+r('النقد',f(c.cash))+Object.entries(o.bank).map(([a,x])=>r(short(a),f(x))).join('')+r('المجموع',f(c.cash+c.banks),1)+'</div>'+
   '<h2 data-b>3. مصروفات من النقد</h2><div class="slip" data-b>'+(expRowsOf(o).map(x=>{const cc=EXC.find(e=>e[0]===x.c)||EXC[3];return r(cc[2]+(x.n?' — '+x.n:''),f(x.a))}).join('')||r('لا توجد مصروفات','0'))+r('الإجمالي',f(c.exp),1)+'</div>'+
   `<div class="rem" data-b><span>المتبقي</span><b>${f(c.cash-c.exp)}</b></div>`+(()=>{const r=A.days.find(d=>d.branch===tabState.dBr&&d.date===dateFromDay(tabState.dDay))||{};const dt=x=>x?(d=>d.getDate()+' '+MONTHS[d.getMonth()]+' · '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'))(new Date(x)):'';
     const giver=r.handedBy||(r.received?(r.by||''):''),ow=monthOwner(String(r.date||dateFromDay(tabState.dDay)).slice(0,7));
     const cell=(t,name,when,extra,pending)=>`<div><span>${t}</span><b>${name?esc(nameOf(name)):'<i>'+pending+'</i>'}</b>${when?`<small>${when}</small>`:''}${extra?`<small>${extra}</small>`:''}</div>`;
     return '<div class="sg sgn" data-b>'+cell('المسلِّم',giver,dt(r.handedAt),'','لم يُسلَّم بعد')+cell('المستلِم',r.received?r.receivedBy:'',dt(r.receivedAt),r.received&&r.recvAmt!=null?'المبلغ المستلم: '+f(r.recvAmt)+(r.recvDiff?' ('+(r.recvDiff<0?'ناقص ':'زايد ')+f(Math.abs(r.recvDiff))+')':''):'',r.handedBy?'بانتظار تأكيد '+esc(ow||'المسؤول'):'—')+'</div>'})()+pfoot()}},
 branches(){const b=tabState.branch||myBranches()[0];const M=branchMonth(S,b);const rows=M.rows.filter(r=>r.row.id);
  return {name:`سجل-فرع-${b}`,html:pdfHead('سجل فرع '+b)+pk([['إجمالي الفرع',M.total],['الكاش (فودكس)',M.foodics],['المدى + مدى سايق',M.madaT],['المتبقي المسلَّم',M.deliver]])+
   ptable([{h:'اليوم',v:r=>r.day},{h:'الكاش',v:r=>r.foodics,n:1},{h:'المدى',v:r=>r.mada,n:1},{h:'مدى سايق',v:r=>r.madaDriver,n:1},{h:'الإجمالي',v:r=>r.total,n:1},{h:'النقد',v:r=>r.cash,n:1},{h:'تحويلات',v:r=>r.trT,n:1},{h:'مصروفات',v:r=>r.wd,n:1},{h:'المتبقي',v:r=>r.deliver,n:1}],rows,['الإجمالي',M.foodics,M.mada,M.madaDriver,M.total,M.cash,M.trT,M.wd,M.deliver])+pfoot()}},
 warehouse(){const W=warehouse(S);const ins=[...S.days.filter(d=>Number(d.wh)).map(d=>({day:d.day,amount:Number(d.wh),method:'النقد',from:d.branch,notes:'من اليومية'})),...(S.whIn||[])].sort((a,b)=>a.day-b.day);
  const out=S.warehouse.slice().sort((a,b)=>a.day-b.day);
  return {name:'المستودع',html:pdfHead('المستودع')+pk([['الوارد',W.inc],['المصروف',W.out],['المتبقي',W.left],['عدد الحركات',String(out.length)]])+
   '<h2 data-b>الرصيد حسب الطريقة</h2>'+ptable([{h:'الطريقة',v:r=>payLabel(r.src)},{h:'الوارد',v:r=>r.inc,n:1},{h:'المصروف',v:r=>r.out,n:1},{h:'المتبقي',v:r=>r.left,n:1}],W.rows.filter(r=>r.inc||r.out))+
   '<h2 data-b>الوارد</h2>'+ptable([{h:'اليوم',v:r=>r.day},{h:'الطريقة',v:r=>payLabel(r.method)},{h:'من',v:r=>r.from},{h:'المبلغ',v:r=>r.amount,n:1},{h:'ملاحظات',v:r=>r.notes}],ins,['الإجمالي',null,null,ins.reduce((s,r)=>s+Number(r.amount||0),0),null])+
   '<h2 data-b>المصروفات</h2>'+ptable([{h:'اليوم',v:r=>r.day},{h:'الجهة',v:r=>r.item},{h:'جهة الصرف',v:r=>r.spender},{h:'المصدر',v:r=>payLabel(r.source)},{h:'المبلغ',v:r=>r.amount,n:1},{h:'فواتير',v:r=>r.invoices||'—'}],out,['الإجمالي',null,null,null,W.out,null])+pfoot()}},
 expenses(){const E=S.expenses.map(expenseRow);return {name:'المصروفات-التشغيلية',html:pdfHead('المصروفات التشغيلية')+
   ptable([{h:'البند',v:r=>r.item},{h:'المستحق',v:r=>r.due,n:1},{h:'المسدد',v:r=>r.paid,n:1},{h:'جهة الصرف',v:r=>r.spender},{h:'المصدر',v:r=>payLabel(r.source)},{h:'المرحّل',v:r=>r.carried,n:1},{h:'الحالة',v:r=>r.status}],E,['الإجمالي',E.reduce((s,e)=>s+e.due,0),E.reduce((s,e)=>s+e.paid,0),null,null,E.reduce((s,e)=>s+e.carried,0),null])+pfoot()}},
 debts(){const C=S.creditors.map(c=>creditor(S,c)).sort((a,b)=>b.left-a.left);const sm=k=>C.reduce((s,c)=>s+c[k],0);return {name:'الديون-والموردين',html:pdfHead('الديون والموردين')+
   pk([['إجمالي الالتزامات',sm('commit')],['المسدد',sm('paid')],['المتبقي',sm('left')],['المرتجعات',sm('returns')]])+
   ptable([{h:'الجهة',v:r=>r.name},{h:'النوع',v:r=>r.type},{h:'الالتزام',v:r=>r.commit,n:1},{h:'المسدد',v:r=>r.paid,n:1},{h:'المتبقي',v:r=>r.left,n:1},{h:'الاستحقاق',v:r=>r.due||'—'},{h:'الحالة',v:r=>r.status}],C,['الإجمالي',null,sm('commit'),sm('paid'),sm('left'),null,null])+pfoot()}},
 payroll(){const P=S.payroll.map(payrollRow);const sm=k=>P.reduce((s,p)=>s+p[k],0);return {name:'كشف-الرواتب',html:pdfHead('كشف الرواتب')+
   ptable([{h:'الموظف',v:r=>r.name},{h:'الأساسي',v:r=>r.basic,n:1},{h:'الحسم',v:r=>r.deduction,n:1},{h:'الإضافي',v:r=>r.ot,n:1},{h:'المستحق',v:r=>r.due,n:1},{h:'المدفوع',v:r=>r.paid,n:1},{h:'المتبقي',v:r=>r.left,n:1},{h:'الحالة',v:r=>r.status}],P,['الإجمالي',sm('basic'),sm('deduction'),sm('ot'),sm('due'),sm('paid'),sm('left'),null])+
   '<div class="sg" data-b><div>المحاسب</div><div>المدير</div></div>'+pfoot()}},
 docs(){const P=S.permits.map(p=>({...p,...docStatus(p.end)})).sort((a,b)=>(a.days??1e9)-(b.days??1e9));return {name:'التصاريح-والوثائق',html:pdfHead('التصاريح والوثائق','حتى '+new Date().toISOString().slice(0,10))+
   '<h2 data-b>تصاريح المنشأة</h2>'+ptable([{h:'التصريح',v:r=>r.type},{h:'المنشأة',v:r=>r.entity},{h:'الرقم',v:r=>r.number},{h:'الانتهاء',v:r=>r.end},{h:'الأيام المتبقية',v:r=>r.days??'—'},{h:'الحالة',v:r=>r.st}],P)+
   '<h2 data-b>وثائق الموظفين</h2>'+ptable([{h:'الموظف',v:r=>r.name},{h:'الفرع',v:r=>r.branch||'—'},...DOCF.map(([k,l])=>({h:l,v:r=>pdDoc(r[k])}))],pdStaffDocs())+pfoot()}},
};
/* employee documents live on each staff record (الموظفين) — the old separate list is kept only if it still has rows */
function pdStaffDocs(){const st=(A.staff||[]).filter(x=>typeof isWorking!=='function'||isWorking(x)).filter(x=>DOCF.some(([k])=>x[k]));
  const old=(S.empDocs||[]).filter(e=>!st.some(x=>x.name===e.name)).map(e=>({name:e.name,branch:e.branch,iqamaEnd:e.iqamaEnd,workPermitEnd:e.workPermit,healthEnd:e.health,insuranceEnd:e.medical,passportEnd:e.passport}));
  const soon=r=>Math.min(...DOCF.map(([k])=>{const d=docStatus(r[k]).days;return d==null?1e9:d}));return [...st,...old].sort((a,b)=>soon(a)-soon(b))}
function pdDoc(v){if(!v)return '—';const d=docStatus(v).days;return d==null?v:d<0?v+' (منتهية)':d<=30?v+' (باقي '+d+')':v}
let pdfBusy=false;
async function exportPdf(kind,asImg,ret){
  if(pdfBusy)return;const b=PDF[kind];if(!b){toast('لا يوجد PDF لهذه الصفحة');return}
  const doc=b();if(!doc)return;pdfBusy=true;if(!ret)toast(asImg?'جارٍ تجهيز الصورة…':'جارٍ تجهيز ملف PDF…');const prog=t=>{const e=document.getElementById('xpStep');if(e)e.textContent=t};prog('تجهيز الصفحة…');
  const fr=document.createElement('iframe');fr.setAttribute('aria-hidden','true');fr.style.cssText='position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;visibility:hidden';
  document.body.append(fr);
  try{
    await Promise.all(PDF_LIBS.map(loadJs));
    const d=fr.contentDocument;d.open();d.write(`<!DOCTYPE html><html lang="${LANG}" dir="${LANG==='en'?'ltr':'rtl'}"><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;600;700&display=swap" rel="stylesheet"><style>${pdfCss()}${LANG==='en'?'body{direction:ltr}td.n,th.n{text-align:center}.ilogo{text-align:right}.ittl,.ittl .en{text-align:left}.ibal,.ibal small,.ibal b{text-align:right}':''}</style></head><body><div class="pg">${trStr(doc.html)}</div></body></html>`);d.close();
    await new Promise(r=>setTimeout(r,150));try{await d.fonts.ready}catch(e){}
    await Promise.all([...d.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
    const body=d.body,H=body.scrollHeight;fr.style.height=H+'px';
    const R0=x=>window.html2canvas(body,{scale:x.s||2,backgroundColor:'#ffffff',x:0,y:x.y,width:794,height:x.h,windowWidth:794,windowHeight:H,scrollX:0,scrollY:0,logging:false,useCORS:true});
    if(asImg){prog('رسم التقرير…');/* one picture: keep it under the phone's canvas size limit */const sc=Math.max(.6,Math.min(2,Math.floor(Math.sqrt(16e6/(794*H))*100)/100)),cv=await R0({y:0,h:H,s:sc});
      const blob=await new Promise(r=>cv.toBlob(r,'image/png'));const fn=`روشان-${doc.name}-${S.month}.png`;
      if(ret){const t=document.createElement('canvas'),w=360,th=Math.min(cv.height,cv.width*1.414)*w/cv.width;t.width=w;t.height=th;t.getContext('2d').drawImage(cv,0,0,cv.width,th*cv.width/w,0,0,w,th);return {blob,fn,thumb:t.toDataURL('image/jpeg',.8),pages:1,title:doc.name}}
      try{const f=new File([blob],fn,{type:'image/png'});if(!window.__roshanSave&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:doc.name});return}}catch(e){if(e&&e.name==='AbortError')return}
      await saveFile(fn,blob);toast('حُفظت الصورة — افتح واتساب وأرفقها من الصور');return}
    /* pagination in the page itself: every A4 page is its own box, filled block by block (a table row by row, its header
       repeated on each page; a heading never stays alone at the bottom; [data-pb] starts a new page) — then each box is drawn
       alone, so a font or size difference on the phone can never move a cut into the middle of a row */
    const PH=1123,PAD_T=44,PAD_B=56,AV=PH-PAD_T-PAD_B,src=body.querySelector('.pg')||body;const blocks=[...src.children];
    const host=d.createElement('div');host.style.cssText='position:absolute;top:0;left:0;width:794px';body.append(host);src.style.display='none';
    const pages=[];let cur=null;
    const newPage=()=>{const pg=d.createElement('div');pg.style.cssText=`width:794px;height:${PH}px;overflow:hidden;background:#fff;position:relative;box-sizing:border-box;padding:${PAD_T}px 48px 0`;
      const c=d.createElement('div');pg.append(c);host.append(pg);pages.push(pg);cur=c;return c};
    const fits=()=>cur.scrollHeight<=AV;
    const isHead=e=>e&&(/^H[234]$/.test(e.tagName)||e.classList.contains('sub')||e.classList.contains('mhd'));
    const carry=()=>{const hs=[];while(isHead(cur.lastElementChild)&&cur.childElementCount>1){const h=cur.lastElementChild;h.remove();hs.unshift(h)}newPage();hs.forEach(h=>cur.append(h))};
    function place(el){
      /* the "prepared by" line sits at the bottom of the last page instead of taking a page of its own */
      if(el.classList&&el.classList.contains('ft')){cur.append(el);if(!fits()){el.remove();el.style.cssText+=';position:absolute;left:48px;right:48px;bottom:26px;margin:0';cur.parentNode.append(el)}return}
      if(el.hasAttribute&&el.hasAttribute('data-pb')&&cur.childElementCount)newPage();
      const room=AV-cur.scrollHeight;cur.append(el);if(fits())return;el.remove();
      /* a long table goes on filling this page (header repeated on the next), instead of leaving a big gap */
      if(el.tagName==='TABLE'&&room>200&&el.tBodies[0]&&el.tBodies[0].rows.length>=5)return splitTable(el);
      /* not enough room: start a new page (taking any heading along) if the block fits on a page of its own */
      const hadMore=[...cur.children].some(x=>!isHead(x));
      if(hadMore){carry();cur.append(el);if(fits())return;el.remove()}
      if(el.tagName==='TABLE')return splitTable(el);
      const kids=[...el.children];if(kids.length>1){let sh=el.cloneNode(false);cur.append(sh);
        for(const k of kids){sh.append(k);if(!fits()&&sh.childElementCount>1){k.remove();sh=el.cloneNode(false);newPage();cur.append(sh);sh.append(k)}}return}
      cur.append(el)}
    function splitTable(t){const th=t.tHead,tf=t.tFoot,rows=[...(t.tBodies[0]?t.tBodies[0].rows:[])];
      const shell=()=>{const n=t.cloneNode(false);if(th)n.append(th.cloneNode(true));const tb=d.createElement('tbody');n.append(tb);cur.append(n);return tb};
      let tb=shell();if(!fits()&&cur.childElementCount>1){tb.parentNode.remove();carry();tb=shell()}
      for(const r of rows){tb.append(r);if(!fits()&&tb.rows.length>1){r.remove();const lr=tb.rows[tb.rows.length-1],mv=lr&&lr.classList.contains('sc')&&tb.rows.length>1?lr:null;if(mv)mv.remove();newPage();tb=shell();if(mv)tb.append(mv);tb.append(r)}}
      if(tf){tb.parentNode.append(tf);if(!fits()&&tb.rows.length>1){tf.remove();const last=tb.rows[tb.rows.length-1];last.remove();newPage();tb=shell();tb.append(last);tb.parentNode.append(tf)}}}
    newPage();blocks.forEach(place);
    /* the footer line goes at the end; drop empty trailing pages */
    while(pages.length>1&&!pages[pages.length-1].firstChild.childElementCount){pages.pop().remove()}
    await new Promise(r=>setTimeout(r,60));
    const {jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'pt',format:'a4',orientation:'portrait'});const pw=pdf.internal.pageSize.getWidth(),ph=pdf.internal.pageSize.getHeight();let thumb='';
    for(let i=0;i<pages.length;i++){prog(`رسم الصفحة ${i+1} من ${pages.length}…`);
      const pc=await window.html2canvas(pages[i],{scale:2,backgroundColor:'#ffffff',width:794,height:PH,windowWidth:794,logging:false,useCORS:true});
      if(!i){const t=document.createElement('canvas'),w=360,th=pc.height*w/pc.width;t.width=w;t.height=th;t.getContext('2d').drawImage(pc,0,0,w,th);thumb=t.toDataURL('image/jpeg',.8)}
      if(i)pdf.addPage();pdf.addImage(pc.toDataURL('image/jpeg',0.92),'JPEG',0,0,pw,ph);
      pdf.setFontSize(8);pdf.setTextColor(140);pdf.text(`${i+1} / ${pages.length}`,pw/2,ph-12,{align:'center'})}
    const cuts=[0,...pages.map(()=>0)];
    prog('إنشاء الملف…');const blob=pdf.output('blob');if(ret)return {blob,fn:`روشان-${doc.name}-${S.month}.pdf`,thumb,pages:cuts.length-1,title:doc.name};await saveFile(`روشان-${doc.name}-${S.month}.pdf`,blob);
  }catch(e){console.error(e);toast('تعذّر إنشاء PDF — تحقق من الاتصال وأعد المحاولة');if(ret)return null}
  finally{fr.remove();pdfBusy=false}
}

PDF.whin=PDF.warehouse;
PDF.match=()=>{const rows=S.days.filter(d=>myBranches().includes(d.branch)).sort((a,b)=>String(a.date).localeCompare(b.date)||String(a.branch).localeCompare(b.branch));
  const dif=rows.filter(r=>r.match==='diff'),sh=dif.filter(r=>r.diffType==='short'),ov=dif.filter(r=>r.diffType==='over'),s=a=>a.reduce((x,r)=>x+(Number(r.diffAmt)||0),0);
  const src={};dif.forEach(r=>{const k=diffLabel(diffKey(r))||r.diffSrc||'—';src[k]=(src[k]||0)+(r.diffType==='over'?1:-1)*(Number(r.diffAmt)||0)});
  return {name:'مطابقة-فودكس',html:pdfHead('مطابقة فودكس',null,['صافي الفرق',fm(s(ov)-s(sh))+' ر.س'])+pk([['أيام مطابقة',rows.filter(r=>r.match==='ok').length],['غير مطابقة',dif.length],['إجمالي العجز',s(sh)],['إجمالي الفايض',s(ov)]])+
   (Object.keys(src).length?'<h2 data-b>الفرق حسب المصدر</h2>'+ptable([{h:'المصدر',v:r=>r[0]},{h:'صافي الفرق (− عجز / + فايض)',v:r=>r[1],n:1}],Object.entries(src)):'')+
   '<h2 data-b>الأيام غير المطابقة</h2>'+ptable([{h:'التاريخ',v:r=>r.date},{h:'الفرع',v:r=>r.branch},{h:'النوع',v:r=>r.diffType==='over'?'فايض':'عجز'},{h:'المبلغ',v:r=>Number(r.diffAmt)||0,n:1},{h:'المكان',v:r=>diffLabel(diffKey(r))||r.diffSrc||''},{h:'التوضيح',v:r=>r.diffNote||''},{h:'أدخلها',v:r=>nameOf(r.by||'')}],dif)+
   '<h2 data-b>أيام بدون تحديد مطابقة</h2>'+ptable([{h:'التاريخ',v:r=>r.date},{h:'الفرع',v:r=>r.branch}],rows.filter(r=>!r.match))+pfoot()}};
PDF.recv=()=>{const rows=S.days.filter(d=>myBranches().includes(d.branch)).map(r=>({...r,rem:dayRem(r)})).filter(r=>r.rem>0).sort((a,b)=>String(a.date).localeCompare(b.date));
  const st=r=>r.received?'مستلم':r.handedBy?'بانتظار التأكيد':'لم يُسلَّم';const s=f=>rows.filter(f).reduce((x,r)=>x+r.rem,0);const tm=x=>x?String(x).slice(0,16).replace('T',' '):'';
  return {name:'تسليم-واستلام-المبالغ',html:pdfHead('تسليم واستلام المبالغ',null,['غير مستلم',fm(s(r=>!r.received))+' ر.س'])+pk([['النقد المتبقي',s(()=>1)],['المستلم',s(r=>r.received)],['بانتظار التأكيد',s(r=>r.handedBy&&!r.received)],['لم يُسلَّم',s(r=>!r.handedBy&&!r.received)]])+
   ptable([{h:'التاريخ',v:r=>r.date},{h:'الفرع',v:r=>r.branch},{h:'المتبقي',v:r=>r.rem,n:1},{h:'المسلِّم',v:r=>r.handedBy?nameOf(r.handedBy):''},{h:'وقت التسليم',v:r=>tm(r.handedAt)},{h:'المستلِم',v:r=>r.received?nameOf(r.receivedBy||''):''},{h:'وقت الاستلام',v:r=>tm(r.receivedAt)},{h:'المستلم فعلياً',v:r=>r.recvAmt??'',n:1},{h:'الفرق',v:r=>r.recvDiff||'',n:1},{h:'الحالة',v:st}],rows)+
   '<div class="sg" data-b><div>المحاسب</div><div>مسؤول الشهر: '+esc(monthOwner(VM)||'')+'</div></div>'+pfoot()}};
PDF.staff=()=>{const st={active:'على رأس العمل',leave:'إجازة',inactive:'غير نشط'};const rows=(A.staff||[]).slice().sort((a,b)=>String(a.name).localeCompare(b.name,'ar'));
  return {name:'قاعدة-الموظفين',html:pdfHead('قاعدة الموظفين',null,['إجمالي الرواتب',fm(rows.filter(r=>stStatus(r)!=='inactive').reduce((a,r)=>a+(Number(r.basic)||0),0))+' ر.س'])+
   pk([['عدد الموظفين',rows.length],['على رأس العمل',rows.filter(r=>stStatus(r)==='active').length],['إجازة',rows.filter(r=>stStatus(r)==='leave').length],['غير نشط',rows.filter(r=>stStatus(r)==='inactive').length]])+
   ptable([{h:'الموظف',v:r=>r.name},{h:'المسمى',v:r=>r.title||''},{h:'الجنسية',v:r=>r.nationality||''},{h:'الفرع',v:r=>r.branch||''},{h:'الراتب',v:r=>Number(r.basic)||0,n:1},{h:'يوم الاستحقاق',v:r=>r.payDay||''},{h:'الحالة',v:r=>st[stStatus(r)]||''},{h:'الجوال',v:r=>r.phone||''}],rows)+pfoot()}};
