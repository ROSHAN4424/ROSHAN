/* ---------- export ---------- */
let dlNS=null;
async function saveFile(filename,data){
  if(!dlNS&&window.__roshanSave)return window.__roshanSave(filename,data);
  if(!dlNS){const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);toast('تم التنزيل');return}
  try{await dlNS.save({filename,data});toast('تم التنزيل')}catch(e){toast('لم يتم التنزيل')}
}
function loadXLSX(){return new Promise((ok,no)=>{if(window.XLSX)return ok();const s=document.createElement('script');s.src=libSrc('xlsx.full.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');libSri(s,'xlsx.full.min.js');s.onload=ok;s.onerror=no;document.head.append(s)})}
async function exportXlsx(){
  toast('جارٍ تجهيز الملف…');
  try{await loadXLSX()}catch(e){toast('تعذّر تحميل مكتبة Excel');return}
  const R=report(S),wb=XLSX.utils.book_new();
  const add=(n,rows)=>{const ws=XLSX.utils.json_to_sheet(rows);ws['!views']=[{RTL:true}];XLSX.utils.book_append_sheet(wb,ws,n)};
  add('التقرير المالي',[{البند:'إجمالي الإيرادات',المبلغ:R.revenue},{البند:'إجمالي المدفوعات',المبلغ:R.outflow},{البند:'صافي الفترة',المبلغ:R.net},{البند:'المستحقات القائمة',المبلغ:R.owed.total},{البند:'المتبقي مع المستودع',المبلغ:R.wh.left},
    ...R.lines.map(l=>({البند:l.k,'مبلغ الالتزام':l.due,المسدد:l.paid})),...R.liq.map(l=>({البند:'سيولة: '+l.src,الإيرادات:l.inc,المدفوع:l.out,المتاح:l.left}))]);
  R.br.forEach(b=>add('فرع '+b.name,b.rows.map(r=>({التاريخ:r.day,النقد:r.cash,...Object.fromEntries(BANK_SRC.map(s=>[s,r.tr[s]])),المدى:r.mada,'مدى سائق':r.madaDriver,الإجمالي:r.total,'المستودع (نقداً)':r.wh,'الغاز (نقداً)':r.gas,'البنزين (نقداً)':r.fuel,'مصروفات أخرى':r.other,'توضيح':r.row.otherNote||'','جهة الصرف':r.row.spender||'','المتبقي المسلم':r.deliver,'تم الاستلام':r.row.received?'☑':''}))));
  add('ديون الشركاء',S.partnerDebts.map(p=>({الفرع:p.branch,التاريخ:p.date,'اسم المديون':p.name,'مبلغ المديونية':p.amount,'المبلغ المسدد':p.paid,المتبقي:Math.max(0,p.amount-(p.paid||0)),الحالة:p.note||''})));
  add('سجل المستودع',S.warehouse.map(w=>({اليوم:w.day,'بيان الصرف':w.item,'جهة الصرف':w.spender,'مصدر الدفع':w.source,المبلغ:w.amount,'عدد الفواتير':w.invoices,ملاحظات:w.notes||''})));
  add('وارد المستودع',[...S.days.filter(d=>Number(d.wh)).map(d=>({اليوم:d.day,'الطريقة':'نقد','من':d.branch,المبلغ:Number(d.wh),ملاحظات:'سحب من اليومية'})),...(S.whIn||[]).map(w=>({اليوم:w.day,'الطريقة':payLabel(w.method),'من':w.from||'',المبلغ:w.amount,ملاحظات:w.notes||''}))]);
  add('حركة المصروفات',S.expenses.map(expenseRow).map(e=>({'بيان الصرف':e.item,'المبلغ المستحق':e.due,'المبلغ المسدد':e.paid,'جهة الصرف':e.spender,'عدد الفواتير':e.invoices,'مصدر الدفع':e.source,'تم الدفع':e.flag,'المبلغ المرحل':e.carried,الحالة:e.status})));
  add('سجل الديون',R.creds.map(c=>({'الجهة الدائنة':c.name,'الرصيد الافتتاحي':c.opening,'نوع الدائن':c.type,'تاريخ الاستحقاق':c.due,'إجمالي المرتجع':c.returns,'إجمالي الالتزام':c.commit,'إجمالي المسدد':c.paid,الحالة:c.status,'الرصيد المتبقي':c.left})));
  add('الديون والسدادات',S.debtMoves.map(m=>({'تاريخ الحركة':m.date,'الجهة الدائنة':m.creditor,'مصدر العملية':m.origin,'رقم الفاتورة':m.invoice,المبلغ:m.amount,'مصدر الدفع':m.source||'','تم الدفع':m.flag,'نوع الفاتورة':m.kind})));
  add('الرواتب الشهرية',R.pay.map(p=>({'اسم الموظف':p.name,'الراتب الأساسي':p.basic,الحسم:p.deduction,'أيام الإضافي':p.otDays,'إجمالي المستحق':p.due,...Object.fromEntries(PSRC.map(s=>[s,(p.pay||{})[s]||0])),'إجمالي المدفوع':p.paid,المتبقي:p.left,'حالة السداد':p.status})));
  add('التصاريح',S.permits.map(p=>({'نوع التصريح':p.type,المنشأة:p.entity,'رقم الوثيقة':p.number,'تاريخ البداية':p.start,'تاريخ الانتهاء':p.end,الحالة:docStatus(p.end).st})));
  add('وثائق الموظفين',(typeof pdStaffDocs==='function'?pdStaffDocs():S.empDocs).map(e=>({'اسم الموظف':e.name,الجنسية:e.nationality||'',المسمى:e.title||'',الفرع:e.branch||'','انتهاء الإقامة':e.iqamaEnd||'','انتهاء رخصة العمل':e.workPermitEnd||e.workPermit||'','انتهاء الشهادة الصحية':e.healthEnd||e.health||'','انتهاء التأمين الطبي':e.insuranceEnd||e.medical||'','انتهاء الجواز':e.passportEnd||e.passport||'','انتهاء العقد':e.contractEnd||''})));
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  saveFile(`روشان-${S.month}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
}

/* ---------- router & events ---------- */
