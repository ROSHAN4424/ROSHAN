/* ================= ضريبة القيمة المضافة — quarterly: sales analysis, purchases analysis, VAT return ================= */
const TXR=()=>SPN((A.biz||{}).rate??15)||15;
const txQ=()=>{const v=tabState.vq;if(v&&/^\d{4}-Q[1-4]$/.test(v))return v;const [y,m]=VM.split('-').map(Number);return y+'-Q'+Math.ceil(m/3)};
function txRange(q){const [y,n]=[Number(q.slice(0,4)),Number(q.slice(6))];const m0=3*n-2,m1=3*n;const p=x=>String(x).padStart(2,'0');
  const from=`${y}-${p(m0)}-01`,to=ymEnd(`${y}-${p(m1)}`);const dl=n===4?`${y+1}-01-31`:ymEnd(`${y}-${p(m1+1)}`);
  return {q,y,n,from,to,due:dl,label:`الربع ${['','الأول','الثاني','الثالث','الرابع'][n]} ${y}`,months:`${MONTHS[m0-1]} – ${MONTHS[m1-1]}`}}
const txShift=(q,d)=>{let y=Number(q.slice(0,4)),n=Number(q.slice(6))+d;while(n<1){n+=4;y--}while(n>4){n-=4;y++}return y+'-Q'+n};
const txSplit=t=>{const r=TXR();const vat=r2s(SPN(t)*r/(100+r));return {total:r2s(SPN(t)),vat,net:r2s(SPN(t)-vat)}};
/* revenue: every slip, all channels (sales — not the collection method — are the basis) */
function txSales(R){const brs=myBranches();return (A.days||[]).filter(r=>r.date>=R.from&&r.date<=R.to&&brs.includes(r.branch)).sort((a,b)=>String(a.date).localeCompare(b.date)||String(a.branch).localeCompare(b.branch))
  .map(r=>{const x=bdRow(r);return {date:r.date,b:r.branch,cash:x.cash,bank:x.bank,cards:x.cards,...txSplit(x.sales)}})}
/* purchases: only invoices that carry a supplier VAT number */
function txPurch(R){const out=[];const inR=d=>String(d)>=R.from&&String(d)<=R.to;
  const billKey=new Set((A.spend||[]).filter(r=>r.pot==='coinv').map(r=>r.coId+'|'+String(r.invNo||'').trim()));
  (A.spend||[]).forEach(r=>{if(!inR(r.date))return;let name='',vno='',src='',vat=SPN(r.vat);
    if(r.pot==='coinv'){const c=coOf(r.coId)||{};name=c.name;vno=r.supVat||c.vatNo;src='فاتورة شركة'}
    else if((r.pot==='wh'||r.pot==='dly')&&r.dir==='out'){const c=coOf(r.coId)||{};name=c.name||r.desc;vno=r.supVat||c.vatNo;src=r.pot==='dly'?'المصروفات اليومية':'عهدة المستودع'}
    else if(r.pot==='co'&&r.dir==='out'){if(billKey.has(r.coId+'|'+String(r.invNo||'').trim()))return;const c=coOf(r.coId)||{};name=c.name;vno=r.supVat||c.vatNo;src='مصروفات الشركات'}
    else if(r.pot==='vatx'){name=r.name;vno=r.supVat;src='فاتورة خارجية'}
    else if(r.pot==='fixed'&&r.dir==='out'){const f=fxOf(r.fxId)||{};if(!f.taxable&&!r.supVat)return;name=f.offName||f.name;vno=r.supVat||f.vatNo;src='مصروف ثابت';if(!vat&&f.taxable)vat=txSplit(r.amt).vat}
    else return;
    if(r.vatMode==='excl')return;
    if(!vno||!VAT_NO_OK(vno)||!(vat>0))return;
    out.push({id:r.id,x:r.pot==='vatx',date:r.date,src,name:name||'—',vno,inv:r.invNo||r.ref||'',total:r2s(SPN(r.amt)),vat:r2s(vat),net:r2s(SPN(r.amt)-vat)})});
  /* invoices read from a QR on the daily slip (other / gas / fuel lines) */
  {const brs=myBranches();(A.days||[]).filter(d=>inR(d.date)&&brs.includes(d.branch)).forEach(d=>(Array.isArray(d.exps)?d.exps:[]).forEach((e,i)=>{const q=e.qr;if(!q||!VAT_NO_OK(q.v)||!(SPN(q.vat)>0))return;
    out.push({id:d.id+'#'+i,x:false,date:q.d||d.date,src:'يومية فرع '+d.branch,name:q.s||'—',vno:q.v,inv:q.ref||'',total:r2s(SPN(e.a)||SPN(q.t)),vat:r2s(SPN(q.vat)),net:r2s((SPN(e.a)||SPN(q.t))-SPN(q.vat))})}))}
  return out.sort((a,b)=>String(a.date).localeCompare(b.date))}
function txData(q){const R=txRange(q),S0=txSales(R),P=txPurch(R);const T=(a,k)=>r2s(a.reduce((s,x)=>s+SPN(x[k]),0));
  const st=txSplit(T(S0,'total')),pt={total:T(P,'total'),vat:T(P,'vat'),net:T(P,'net')};
  const byB={};S0.forEach(x=>{const o=byB[x.b]=byB[x.b]||{total:0,vat:0,net:0,cash:0,bank:0,cards:0,n:0};['total','vat','net','cash','bank','cards'].forEach(k=>o[k]+=x[k]);o.n++});
  const byM={};S0.forEach(x=>{const m=x.date.slice(0,7);const o=byM[m]=byM[m]||{total:0,vat:0,net:0};['total','vat','net'].forEach(k=>o[k]+=x[k])});
  const byS={};P.forEach(x=>{const o=byS[x.vno]=byS[x.vno]||{name:x.name,vno:x.vno,n:0,total:0,vat:0,net:0};o.n++;['total','vat','net'].forEach(k=>o[k]+=x[k])});
  return {R,S:S0,P,st,pt,byB,byM,byS,due:r2s(st.vat-pt.vat)}}
const TX_CHECK=['مطابقة المبيعات مع تقارير جميع القنوات','مراجعة الكاش ومدى والتحويل البنكي','فصل عمولات المنصات إن وجدت','مراجعة فواتير المشتريات والمصروفات','التحقق من أهلية خصم ضريبة المدخلات','مراجعة المرتجعات والإشعارات','مطابقة ضريبة المخرجات والمدخلات','اعتماد الإقرار وحفظ نسخة منه','سداد الضريبة والحصول على إثبات السداد'];
const txState=q=>{if(!Array.isArray(A.vatQ))A.vatQ=[];let s=A.vatQ.find(x=>x.q===q);if(!s){s={q,checks:[]};A.vatQ.push(s)}if(!Array.isArray(s.checks))s.checks=[];return s};
V.tax=()=>{const q=txQ(),D=txData(q),R=D.R,tab=tabState.vt||'ret';const left=Math.ceil((new Date(R.due+'T23:59')-new Date())/864e5);const stt=txState(q);
  const kp=(l,v,c='')=>`<span class="${c}"><small>${l}</small><b class="n">${fm(v)}</b></span>`;
  const head=`<div class="ph"><div><h2>ضريبة القيمة المضافة</h2><p>${esc(R.label)} · ${esc(R.months)} — الإقرار ربع سنوي، النسبة ${TXR()}% والمبيعات شاملة الضريبة.</p></div><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button></div>
   <div class="txq"><button type="button" class="btn sm" data-vq="${txShift(q,-1)}">‹ السابق</button><div class="txqs">${[1,2,3,4].map(n=>`<button type="button" class="${R.n===n?'on':''}" data-vq="${R.y}-Q${n}">ر${n}</button>`).join('')}</div><button type="button" class="btn sm" data-vq="${txShift(q,1)}">التالي ›</button></div>
   <div class="txdue ${stt.paid?'ok':left<0?'bad':left<=15?'warn':''}">${stt.paid?'✓ تم السداد':left<0?'⛔ فات موعد التقديم والسداد':'آخر موعد للتقديم والسداد'} — <b>${esc(dayLbl(R.due))} ${R.due.slice(0,4)}</b>${!stt.paid&&left>=0?` · باقي ${left} يوم`:''}</div>
   <div class="smseg txtab" role="tablist">${[['ret','الإقرار'],['sales','الإيرادات'],['pur','المشتريات']].map(([k,l])=>`<button type="button" role="tab" aria-selected="${tab===k}" data-vt="${k}">${l}</button>`).join('')}</div>`;
  if(tab==='sales')return head+`<div class="txk">${kp('إجمالي المبيعات شامل الضريبة',D.st.total)}${kp('المبيعات قبل الضريبة',D.st.net)}${kp('ضريبة المخرجات',D.st.vat,'hi')}</div>
   <p class="hint">المبيعات قبل الضريبة = الإجمالي ÷ 1.15 · ضريبة المخرجات = الإجمالي × 15 ÷ 115 — من كل الإيرادات: الكاش والتحويل البنكي ومدى والبطاقات.</p>
   <div class="card"><header><h3>حسب الفرع</h3></header><div class="txt"><table><thead><tr><th>الفرع</th><th>الكاش</th><th>تحويل</th><th>مدى/بطاقات</th><th>الإجمالي</th><th>الضريبة</th></tr></thead><tbody>${Object.entries(D.byB).map(([b,o])=>`<tr><td>${esc(b)}</td><td class="n">${fm(o.cash)}</td><td class="n">${fm(o.bank)}</td><td class="n">${fm(o.cards)}</td><td class="n">${fm(o.total)}</td><td class="n b">${fm(o.vat)}</td></tr>`).join('')||'<tr><td colspan="6">لا يوجد</td></tr>'}</tbody></table></div></div>
   <div class="card"><header><h3>حسب الشهر</h3></header><div class="txt"><table><thead><tr><th>الشهر</th><th>الإجمالي</th><th>قبل الضريبة</th><th>الضريبة</th></tr></thead><tbody>${Object.entries(D.byM).map(([m,o])=>`<tr><td>${esc(ymName(m))}</td><td class="n">${fm(o.total)}</td><td class="n">${fm(o.net)}</td><td class="n b">${fm(o.vat)}</td></tr>`).join('')||'<tr><td colspan="4">لا يوجد</td></tr>'}</tbody></table></div></div>
   <div class="card"><header><h3>كل إيراد وضريبته</h3><small>${D.S.length} يومية</small></header><div class="txt"><table><thead><tr><th>التاريخ</th><th>الفرع</th><th>الإجمالي</th><th>قبل الضريبة</th><th>الضريبة</th></tr></thead><tbody>${D.S.map(x=>`<tr><td>${esc(x.date.slice(5))}</td><td>${esc(x.b)}</td><td class="n">${fm(x.total)}</td><td class="n">${fm(x.net)}</td><td class="n b">${fm(x.vat)}</td></tr>`).join('')||'<tr><td colspan="5">لا يوجد</td></tr>'}</tbody></table></div></div>`;
  if(tab==='pur')return head+`<div class="txk">${kp('المشتريات شامل الضريبة',D.pt.total)}${kp('قبل الضريبة',D.pt.net)}${kp('ضريبة المدخلات',D.pt.vat,'hi')}</div>
   ${isAdmin()?`<button type="button" class="ivadd txadd" data-vx=""><span>＋</span><b>فاتورة مشتريات خارجية</b><small>للضريبة فقط — ما تدخل في أي حسبة مالية ولا تنخصم من أي محفظة</small></button>`:''}
   <p class="hint">تدخل هنا بس الفواتير اللي فيها رقم ضريبي صحيح للمورد: فواتير الشركات، وعهدة المستودع، ومصروفات الشركات، والمصروفات الثابتة الخاضعة للضريبة، والفواتير الخارجية.</p>
   <div class="card"><header><h3>حسب المنشأة</h3></header><div class="txt"><table><thead><tr><th>المنشأة</th><th>الرقم الضريبي</th><th>عدد</th><th>سعر الشراء</th><th>الضريبة</th><th>بدون ضريبة</th></tr></thead><tbody>${Object.values(D.byS).map(o=>`<tr><td>${esc(o.name)}</td><td class="n">${esc(o.vno)}</td><td class="n">${o.n}</td><td class="n">${fm(o.total)}</td><td class="n b">${fm(o.vat)}</td><td class="n">${fm(o.net)}</td></tr>`).join('')||'<tr><td colspan="6">لا يوجد</td></tr>'}</tbody></table></div></div>
   <div class="card"><header><h3>كل الفواتير</h3><small>${D.P.length} فاتورة</small></header><div class="txt"><table><thead><tr><th>التاريخ</th><th>المنشأة</th><th>الرقم الضريبي</th><th>رقم الفاتورة</th><th>سعر الشراء</th><th>الضريبة</th><th>بدون ضريبة</th></tr></thead><tbody>${D.P.map(x=>`<tr ${x.x&&isAdmin()?`data-vx="${esc(x.id)}" class="txx"`:''}><td>${esc(x.date.slice(5))}</td><td>${esc(x.name)}<small> · ${esc(x.src)}</small></td><td class="n">${esc(x.vno)}</td><td>${esc(x.inv)}</td><td class="n">${fm(x.total)}</td><td class="n b">${fm(x.vat)}</td><td class="n">${fm(x.net)}</td></tr>`).join('')||'<tr><td colspan="7">لا يوجد</td></tr>'}</tbody></table></div></div>`;
  return head+`<div class="txret"><div><span>المبيعات قبل الضريبة</span><b class="n">${fm(D.st.net)}</b></div><div><span>ضريبة المخرجات (${TXR()}%)</span><b class="n">${fm(D.st.vat)}</b></div>
    <div><span>المشتريات قبل الضريبة</span><b class="n">${fm(D.pt.net)}</b></div><div><span>ضريبة المدخلات (من المشتريات)</span><b class="n">− ${fm(D.pt.vat)}</b></div>
    <div class="tot"><span>${D.due>=0?'صافي الضريبة المستحقة':'رصيد دائن (مسترد)'}</span><b class="n">${fm(Math.abs(D.due))} <small>ر.س</small></b></div></div>
   <div class="card"><header><h3>قائمة التدقيق النهائية</h3><small>${stt.checks.length}/${TX_CHECK.length}</small></header><div class="txcl">${TX_CHECK.map((c,i)=>`<label><input type="checkbox" data-vck="${i}" ${stt.checks.includes(i)?'checked':''} ${isAdmin()?'':'disabled'}><span>${esc(c)}</span></label>`).join('')}</div>
    ${isAdmin()?`<div class="txst"><button type="button" class="btn ${stt.filed?'pri':''}" data-vst="filed">${stt.filed?'✓ تم تقديم الإقرار':'تم تقديم الإقرار'}</button><button type="button" class="btn ${stt.paid?'pri':''}" data-vst="paid">${stt.paid?'✓ تم السداد':'تم السداد'}</button></div>`:''}</div>
   <div class="card txwarn"><header><h3>أخطاء يجب تجنبها</h3></header><ul><li>تسجيل صافي التحويل بدلاً من إجمالي المبيعات</li><li>خصم ضريبة فاتورة غير مستوفية (بدون رقم ضريبي)</li><li>إدخال مشتريات شخصية</li><li>تكرار الفاتورة أو المبيعات</li></ul>
    <p class="hint">الغرامات: التأخر في التقديم من 5% إلى 25% · التأخر في السداد 5% عن كل شهر · إقرار خاطئ أدى لنقص الضريبة 50%.</p></div>`};
document.addEventListener('click',e=>{const t=e.target;let b;
  if(b=t.closest('[data-vq]')){tabState.vq=b.dataset.vq;render();return}
  if(b=t.closest('[data-vt]')){tabState.vt=b.dataset.vt;render();return}
  if(b=t.closest('[data-vst]')){if(!isAdmin()||!guard())return;const s=txState(txQ());s[b.dataset.vst]=!s[b.dataset.vst];audit('تعديل','الضريبة',txQ()+' '+b.dataset.vst);commit('تم الحفظ','vatQ');return}});
document.addEventListener('change',e=>{const c=e.target.closest('[data-vck]');if(!c||!isAdmin()||!guard())return;const s=txState(txQ()),i=Number(c.dataset.vck);s.checks=c.checked?[...new Set([...s.checks,i])]:s.checks.filter(x=>x!==i);commit('','vatQ')});
PDF.tax=()=>{const q=txQ(),D=txData(q),R=D.R;
  return {name:'إقرار-الضريبة-'+q,html:pdfHead('ضريبة القيمة المضافة — '+R.label,null,['صافي المستحق',fm(D.due)+' ر.س'])+
   pk([['المبيعات قبل الضريبة',D.st.net],['ضريبة المخرجات',D.st.vat],['ضريبة المدخلات',D.pt.vat],['صافي الضريبة',D.due]])+
   `<p data-b>الفترة: ${esc(R.months)} ${R.y} · آخر موعد للتقديم والسداد: ${esc(R.due)}${(()=>{const b=A.biz||{},v=b.vat||b.vatNo;return (b.legal?' · المكلف: '+esc(b.legal):'')+(v?' · الرقم الضريبي: '+esc(v):'')+(b.cr?' · السجل التجاري: '+esc(b.cr):'')})()}</p>`+
   '<h2 data-b>الإقرار</h2>'+ptable([{h:'البند',v:r=>r[0]},{h:'المبلغ',v:r=>r[1],n:1},{h:'الضريبة',v:r=>r[2],n:1}],[['المبيعات (شامل الضريبة '+D.st.total+')',D.st.net,D.st.vat],['المشتريات المؤهلة (شامل الضريبة '+D.pt.total+')',D.pt.net,D.pt.vat]],['صافي الضريبة المستحقة','',D.due])+
   '<h2 data-b>تحليل الإيرادات — حسب الفرع</h2>'+ptable([{h:'الفرع',v:r=>r[0]},{h:'اليوميات',v:r=>r[1].n,n:1},{h:'الكاش',v:r=>r[1].cash,n:1},{h:'تحويل بنكي',v:r=>r[1].bank,n:1},{h:'مدى وبطاقات',v:r=>r[1].cards,n:1},{h:'الإجمالي',v:r=>r[1].total,n:1},{h:'قبل الضريبة',v:r=>r[1].net,n:1},{h:'الضريبة',v:r=>r[1].vat,n:1}],Object.entries(D.byB),['الإجمالي','','','','',D.st.total,D.st.net,D.st.vat])+
   '<h2 data-b>تحليل الإيرادات — كل إيراد</h2>'+ptable([{h:'التاريخ',v:x=>x.date},{h:'الفرع',v:x=>x.b},{h:'الكاش',v:x=>x.cash,n:1},{h:'تحويل',v:x=>x.bank,n:1},{h:'مدى/بطاقات',v:x=>x.cards,n:1},{h:'الإجمالي',v:x=>x.total,n:1},{h:'قبل الضريبة',v:x=>x.net,n:1},{h:'الضريبة',v:x=>x.vat,n:1}],D.S,['الإجمالي','','','','',D.st.total,D.st.net,D.st.vat])+
   '<h2 data-b>تحليل المشتريات — حسب المنشأة</h2>'+ptable([{h:'المنشأة',v:o=>o.name},{h:'الرقم الضريبي',v:o=>o.vno},{h:'عدد',v:o=>o.n,n:1},{h:'سعر الشراء',v:o=>o.total,n:1},{h:'الضريبة',v:o=>o.vat,n:1},{h:'بدون ضريبة',v:o=>o.net,n:1}],Object.values(D.byS),['الإجمالي','','',D.pt.total,D.pt.vat,D.pt.net])+
   '<h2 data-b>تحليل المشتريات — كل الفواتير</h2>'+ptable([{h:'التاريخ',v:x=>x.date},{h:'المنشأة',v:x=>x.name},{h:'الرقم الضريبي',v:x=>x.vno},{h:'رقم الفاتورة',v:x=>x.inv},{h:'المصدر',v:x=>x.src},{h:'سعر الشراء',v:x=>x.total,n:1},{h:'الضريبة',v:x=>x.vat,n:1},{h:'بدون ضريبة',v:x=>x.net,n:1}],D.P,['الإجمالي','','','','',D.pt.total,D.pt.vat,D.pt.net])+
   '<div class="sg" data-b><div>المحاسب</div><div>المدير</div></div>'+pfoot()}};
async function exportTaxXlsx(){try{await loadXLSX()}catch(e){toast('تعذّر تحميل مكتبة Excel');return}const q=txQ(),D=txData(q);
  const wb=XLSX.utils.book_new(),add=(n,d)=>{const ws=XLSX.utils.json_to_sheet(d.length?d:[{'':'-'}]);ws['!views']=[{RTL:true}];XLSX.utils.book_append_sheet(wb,ws,n)};
  add('الإقرار',[{'البند':'المبيعات','شامل الضريبة':D.st.total,'قبل الضريبة':D.st.net,'الضريبة':D.st.vat},{'البند':'المشتريات المؤهلة','شامل الضريبة':D.pt.total,'قبل الضريبة':D.pt.net,'الضريبة':D.pt.vat},{'البند':'صافي الضريبة المستحقة','شامل الضريبة':'','قبل الضريبة':'','الضريبة':D.due}]);
  add('الإيرادات',D.S.map(x=>({'التاريخ':x.date,'الفرع':x.b,'الكاش':x.cash,'تحويل بنكي':x.bank,'مدى وبطاقات':x.cards,'الإجمالي شامل الضريبة':x.total,'قبل الضريبة':x.net,'ضريبة القيمة المضافة':x.vat})));
  add('المشتريات',D.P.map(x=>({'التاريخ':x.date,'اسم المنشأة':x.name,'الرقم الضريبي':x.vno,'رقم الفاتورة':x.inv,'المصدر':x.src,'سعر الشراء':x.total,'ضريبة القيمة المضافة':x.vat,'السعر بدون ضريبة':x.net})));
  add('حسب المنشأة',Object.values(D.byS).map(o=>({'اسم المنشأة':o.name,'الرقم الضريبي':o.vno,'عدد الفواتير':o.n,'سعر الشراء':o.total,'الضريبة':o.vat,'بدون ضريبة':o.net})));
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});saveFile(`روشان-ضريبة-القيمة-المضافة-${q}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}

/* external purchase invoices: VAT input only, never touch wallets/cards/monthly figures */
const canVatx=()=>isAdmin()||(!isPartner()&&can('spend'));
function vatxForm(id){if(!canVatx())return;const r=id?(A.spend||[]).find(x=>x.id===id&&x.pot==='vatx'):null;if(r&&!isAdmin()&&r.by!==ME.username)return;
  openForm({title:r?'تعديل فاتورة خارجية':'فاتورة مشتريات خارجية',row:r?{...r}:{date:defDate()},hint:'للاستفادة من ضريبتها في الإقرار فقط — ما تدخل في الحسبة المالية الشهرية ولا تنخصم من أي محفظة أو بطاقة.',fields:[
    {k:'name',l:'اسم المنشأة (المورد)',t:'text',req:1,w:1,list:()=>[...new Set((A.spend||[]).filter(x=>x.pot==='vatx').map(x=>x.name))]},
    {k:'supVat',l:'الرقم الضريبي للمورد (15 رقم)',t:'text',req:1,valid:v=>VAT_NO_OK(v)?'':'الرقم الضريبي لازم 15 رقم يبدأ وينتهي بـ 3'},{k:'invNo',l:'رقم الفاتورة',t:'text',req:1},{k:'ref',l:'الرقم المرجعي (من رمز QR — تلقائي)',t:'text',show:o=>!!o.ref},
    {k:'amt',l:'سعر الشراء شامل الضريبة',t:'num',req:1,valid:v=>SPN(v)>0?'':'اكتب المبلغ'},{k:'vat',l:'مبلغ الضريبة (اتركه فاضي = 15% تلقائي)',t:'num',blank:1},
    {k:'date',l:'تاريخ الفاتورة',t:'date',req:1},{k:'note',l:'البيان / ملاحظة',t:'text',w:1}],
   onSave:o=>{if(o.vat==null||o.vat==='')o.vat=txSplit(o.amt).vat;o.vatMode='incl';if(o.ref&&(A.spend||[]).some(x=>x.pot==='vatx'&&x.id!==(r&&r.id)&&x.ref===o.ref&&x.supVat===o.supVat)){toast('هالفاتورة مسجلة قبل (نفس رمز QR)',5000);return}if(r){Object.assign(r,o,{edited:ME.username});audit('تعديل','الضريبة','فاتورة خارجية '+o.name)}else{A.spend.push({...o,id:uid('vx'),pot:'vatx',dir:'bill',by:ME.username,at:new Date().toISOString()});audit('إضافة','الضريبة','فاتورة خارجية '+o.name+' '+fm(o.amt))}commit('تم الحفظ','spend')},
   onDel:r&&(isAdmin()||r.by===ME.username)?()=>{A.spend=A.spend.filter(x=>x.id!==r.id);audit('حذف','الضريبة','فاتورة خارجية '+r.name);commit('تم الحذف','spend')}:null})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-vx]');if(b)vatxForm(b.dataset.vx||null)});
