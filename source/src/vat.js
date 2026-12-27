/* ================= VAT: purchase invoices register + VAT return ================= */
const vatRate=()=>Number((A.biz||{}).rate??15)||15;
function vatPeriod(){const q=tabState.vatP||'m';const [y,m]=VM.split('-').map(Number);
  if(q==='q'){const qs=Math.floor((m-1)/3)*3+1;return {k:'q',label:'الربع '+(Math.floor((m-1)/3)+1)+' — '+y,months:[0,1,2].map(i=>y+'-'+String(qs+i).padStart(2,'0'))}}
  return {k:'m',label:ymName(VM),months:[VM]}}
function vatCalc(P){P=P||vatPeriod();const rt=vatRate();
  const sales=P.months.reduce((a,ym)=>a+(ym===VM?report(S):report(monthView(A,ym))).revenue,0);
  const outVat=Math.round(sales*rt/(100+rt)*100)/100;
  const inv=vatEntries(P.months);
  const net=inv.reduce((a,r)=>a+(Number(r.net)||0),0),inVat=inv.reduce((a,r)=>a+(Number(r.vatAmt)||0),0),gross=inv.reduce((a,r)=>a+(Number(r.gross)||0),0);
  return {P,rt,sales,salesNet:sales-outVat,outVat,inv,net,inVat,gross,due:Math.round((outVat-inVat)*100)/100}}
/* every purchase with VAT, from all sections: the register + warehouse + expenses + supplier invoices/returns */
function vatEntries(months){const inP=r=>months.includes(String(r.date||'').slice(0,7));const out=[];
  (A.vatIn||[]).filter(inP).forEach(r=>out.push({key:'vatIn',id:r.id,date:r.date,invNo:r.invNo,supplier:r.supplier,supplierVat:r.supplierVat,net:+r.net||0,vatAmt:+r.vatAmt||0,gross:+r.gross||0,src:'فاتورة مشتريات'}));
  const add=(key,src,sup,sign=1)=>r=>out.push({key,id:r.id,date:r.date,invNo:r.invNo||r.invoice||'',supplier:sup(r),supplierVat:r.supplierVat||'',net:sign*(+r.vatNet||0),vatAmt:sign*(+r.vatAmt||0),gross:sign*(+r.vatGross||0),src});
  (A.warehouse||[]).filter(r=>inP(r)&&r.vatMode).forEach(add('warehouse','المستودع',r=>r.supplier||r.item));
  (A.expenses||[]).filter(r=>inP(r)&&r.vatMode).forEach(add('expenses','المصروفات',r=>r.supplier||r.item));
  (A.debtMoves||[]).filter(r=>inP(r)&&r.vatMode&&r.kind==='فاتورة جديدة').forEach(add('debtMoves','فاتورة شركة',r=>r.creditor));
  (A.debtMoves||[]).filter(r=>inP(r)&&r.vatMode&&(r.kind==='رجيع فاتورة'||r.kind==='رجيع بعد سداد')).forEach(add('debtMoves','مرتجع شركة',r=>r.creditor,-1));
  return out.sort((a,b)=>String(a.date).localeCompare(b.date))}
/* live VAT preview in any form that has the VAT switch */
function vatPreview(){const sg=document.querySelector('#mf [data-k=vatMode]');if(!sg)return;let pv=$('#vatPrev');
  if(!pv){pv=document.createElement('div');pv.id='vatPrev';pv.className='hint vprev';sg.closest('.fl').after(pv)}
  const mode=sg.dataset.v,base=document.querySelector('#mf [data-k=amount]')||document.querySelector('#mf [data-k=due]')||document.querySelector('#mf [data-k=net]');const rt=vatRate();
  const fl=sg.closest('.fl');if(!mode||!base||fl.hidden){pv.hidden=true;return}pv.hidden=false;const x=Number(base.value)||0;
  const net=mode==='excl'?x:x/(1+rt/100),vat=net*rt/100,g=net+vat;pv.innerHTML=`بدون ضريبة <b class="n">${fm(net)}</b> · الضريبة ${rt}% <b class="n">${fm(vat)}</b> · الإجمالي <b class="n">${fm(g)}</b>${mode==='excl'?' <small>(ينحفظ المبلغ بالإجمالي)</small>':''}`}
document.addEventListener('input',e=>{if(e.target.closest('#mf'))vatPreview()});document.addEventListener('click',e=>{if(e.target.closest('#mf .seg'))setTimeout(vatPreview,0)});
F.vatIn=crud('vatIn','فاتورة مشتريات',[
  {k:'day',l:'تاريخ الفاتورة (اليوم)',t:'num',min:1,max:31,req:1},{k:'invNo',l:'رقم الفاتورة',t:'text',req:1},
  {k:'supplier',l:'اسم المورد',t:'text',list:()=>[...new Set([...(A.creditors||[]).map(c=>c.name),...(A.vatIn||[]).map(r=>r.supplier)].filter(Boolean))],req:1,w:1},
  {k:'supplierVat',l:'الرقم الضريبي للمورد (15 رقم)',t:'text',req:1,valid:v=>VAT_NO_OK(v)?'':'الرقم الضريبي للمورد لازم 15 رقم يبدأ وينتهي بـ 3'},
  {k:'net',l:'سعر الشراء (بدون ضريبة)',t:'num',req:1},{k:'vatAmt',l:'مبلغ ضريبة القيمة المضافة',t:'num'},{k:'gross',l:'الإجمالي (شامل الضريبة)',t:'num'},
  {k:'note',l:'ملاحظة',t:'text',w:1},{k:'img',l:'صورة الفاتورة',t:'img',w:1}],{hint:'اكتب السعر بدون ضريبة وتنحسب الضريبة والإجمالي تلقائياً — أو اكتب الإجمالي وينحسب الباقي.'});
/* auto-calc inside the invoice form */
document.addEventListener('input',e=>{const id=e.target.id;if(!['f_net','f_gross','f_vatAmt','f_supplier'].includes(id)||!$('#f_supplierVat'))return;const rt=vatRate(),g=i=>Number(($('#'+i)||{}).value)||0,s=(i,v)=>{const el=$('#'+i);if(el)el.value=Math.round(v*100)/100};
  if(id==='f_net'){s('f_vatAmt',g('f_net')*rt/100);s('f_gross',g('f_net')*(1+rt/100))}
  else if(id==='f_gross'){const n=g('f_gross')/(1+rt/100);s('f_net',n);s('f_vatAmt',g('f_gross')-n)}
  else if(id==='f_vatAmt'){s('f_gross',g('f_net')+g('f_vatAmt'))}
  else if(id==='f_supplier'&&!$('#f_supplierVat').value){const p=['vatIn','warehouse','expenses'].flatMap(k=>A[k]||[]).filter(r=>r.supplier===e.target.value&&r.supplierVat).pop();if(p)$('#f_supplierVat').value=p.supplierVat}});
V.vat=()=>{
  const C=vatCalc(),bz=A.biz||{};
  const card=(l,v,s,c='')=>`<div class="kpi ${c}"><span>${l}</span><b class="n">${fm(v)}<small>ر.س</small></b>${s?`<small>${s}</small>`:''}</div>`;
  return `<div class="ph"><div><h2>ضريبة القيمة المضافة</h2><p>${bz.vat?'الرقم الضريبي <b class="n">'+esc(bz.vat)+'</b>':'<a href="#setup" data-goset="org">أضف الرقم الضريبي من الإعدادات ← المنشأة</a>'} · النسبة ${C.rt}%</p></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="vatXlsx"><svg class="i"><use href="#i-dl"/></svg>Excel</button></div></div>
  <div class="fper vper" role="group" aria-label="فترة الإقرار"><button type="button" data-vatp="m" aria-pressed="${C.P.k==='m'}">شهري — ${esc(ymName(VM))}</button><button type="button" data-vatp="q" aria-pressed="${C.P.k==='q'}">ربع سنوي — ${esc(C.P.k==='q'?C.P.label:'الربع '+(Math.floor((Number(VM.slice(5))-1)/3)+1))}</button></div>
  <section class="vret"><h3>الإقرار الضريبي — ${esc(C.P.label)}</h3>
   <div class="vrow"><span>المبيعات (شاملة الضريبة)</span><b class="n">${fm(C.sales)}</b></div>
   <div class="vrow sub"><span>المبيعات بدون ضريبة</span><b class="n">${fm(C.salesNet)}</b></div>
   <div class="vrow"><span>ضريبة المبيعات (المخرجات) <small>= المبيعات × ${C.rt} ÷ ${100+C.rt}</small></span><b class="n">${fm(C.outVat)}</b></div>
   <div class="vrow"><span>ضريبة المشتريات (المدخلات) <small>${C.inv.length} فاتورة · مشتريات ${fm(C.net)} بدون ضريبة</small></span><b class="n">− ${fm(C.inVat)}</b></div>
   <div class="vrow tot ${C.due>=0?'':'neg'}"><span>${C.due>=0?'صافي الضريبة المستحقة عليك':'صافي ضريبة مستردة لك'}</span><b class="n">${fm(Math.abs(C.due))}</b></div>
   <p class="fnote">تقدير من مبيعات البرنامج وفواتير المشتريات المسجلة — راجعه مع المحاسب قبل التقديم في الزكاة والضريبة.</p></section>
  <div class="card"><header><h3>المشتريات الخاضعة للضريبة</h3><small>${C.inv.length} عملية — تنضاف تلقائياً من المدفوعات (المستودع، المصروفات، فواتير الشركات) لما تختار شامل أو غير شامل الضريبة</small></header>
   ${table([{h:'التاريخ',v:r=>r.date},{h:'رقم الفاتورة',v:r=>r.invNo},{h:'المورد',v:r=>r.supplier},{h:'الرقم الضريبي',v:r=>r.supplierVat||''},{h:'المصدر',v:r=>r.src},{h:'بدون ضريبة',v:r=>Number(r.net)||0,n:1},{h:'الضريبة',v:r=>Number(r.vatAmt)||0,n:1},{h:'الإجمالي',v:r=>Number(r.gross)||0,n:1}],C.inv.map(r=>({...r,_k:r.key})),{key:'vatAny',foot:['الإجمالي',null,null,null,null,C.net,C.inVat,C.gross],empty:'ما فيه فواتير مشتريات في هالفترة — اضغط «فاتورة مشتريات»'})}</div>`;
};
async function exportVatXlsx(){try{await loadXLSX()}catch(e){toast('تعذّر تحميل مكتبة Excel');return}
  const C=vatCalc(),wb=XLSX.utils.book_new(),add=(n,rows)=>{const ws=XLSX.utils.json_to_sheet(rows);ws['!views']=[{RTL:true}];XLSX.utils.book_append_sheet(wb,ws,n)};
  add('فواتير المشتريات',[...C.inv.map(r=>({'تاريخ الفاتورة':r.date,'رقم الفاتورة':r.invNo,'اسم المورد':r.supplier,'الرقم الضريبي':r.supplierVat||'','المصدر':r.src,'سعر الشراء بدون ضريبة':Number(r.net)||0,'مبلغ ضريبة القيمة المضافة':Number(r.vatAmt)||0,'الإجمالي':Number(r.gross)||0,'ملاحظة':r.note||''})),{'تاريخ الفاتورة':'الإجمالي','سعر الشراء بدون ضريبة':C.net,'مبلغ ضريبة القيمة المضافة':C.inVat,'الإجمالي':C.gross}]);
  add('الإقرار الضريبي',[{'البند':'الفترة','المبلغ':C.P.label},{'البند':'الرقم الضريبي للمنشأة','المبلغ':(A.biz||{}).vat||''},{'البند':'المبيعات شاملة الضريبة','المبلغ':C.sales},{'البند':'المبيعات بدون ضريبة','المبلغ':C.salesNet},{'البند':'ضريبة المبيعات (المخرجات)','المبلغ':C.outVat},{'البند':'المشتريات بدون ضريبة','المبلغ':C.net},{'البند':'ضريبة المشتريات (المدخلات)','المبلغ':C.inVat},{'البند':C.due>=0?'صافي الضريبة المستحقة':'صافي الضريبة المستردة','المبلغ':Math.abs(C.due)}]);
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});saveFile(`ضريبة-القيمة-المضافة-${C.P.k==='q'?C.P.label.replace(/\s+/g,'-'):VM}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
}
PDF.vat=()=>{const C=vatCalc();const bz=A.biz||{};
  return {name:'ضريبة-القيمة-المضافة',html:pdfHead('ضريبة القيمة المضافة','الفترة: '+C.P.label+(bz.vat?' · الرقم الضريبي '+bz.vat:''),[C.due>=0?'المستحق':'المسترد',fm(Math.abs(C.due))+' ر.س'])+
   pk([['المبيعات شاملة الضريبة',C.sales],['ضريبة المخرجات',C.outVat],['ضريبة المدخلات',C.inVat],[C.due>=0?'الصافي المستحق':'الصافي المسترد',Math.abs(C.due)]])+
   '<h2 data-b>فواتير المشتريات</h2>'+ptable([{h:'التاريخ',v:r=>r.date},{h:'رقم الفاتورة',v:r=>r.invNo},{h:'المورد',v:r=>r.supplier},{h:'الرقم الضريبي',v:r=>r.supplierVat||''},{h:'المصدر',v:r=>r.src},{h:'بدون ضريبة',v:r=>Number(r.net)||0,n:1},{h:'الضريبة',v:r=>Number(r.vatAmt)||0,n:1},{h:'الإجمالي',v:r=>Number(r.gross)||0,n:1}],C.inv,['الإجمالي','','','','',C.net,C.inVat,C.gross])+
   '<p style="font-size:11px;color:#6b6888;margin-top:14px">ضريبة المخرجات محسوبة من المبيعات الشاملة للضريبة (المبيعات × '+C.rt+' ÷ '+(100+C.rt)+'). تقدير للمراجعة مع المحاسب.</p>'+pfoot()}};
document.addEventListener('click',e=>{const p=e.target.closest('[data-vatp]');if(p){tabState.vatP=p.dataset.vatp;render()}});

document.addEventListener('click',e=>{if(!e.target.closest('#mf [data-k=vatMode]'))return;setTimeout(()=>{const v=$('#f_supplierVat'),c=$('#f_creditor');if(v&&c&&!v.value&&c.value){const p=(A.debtMoves||[]).filter(m=>m.creditor===c.value&&m.supplierVat).pop();if(p)v.value=p.supplierVat}},0)});
