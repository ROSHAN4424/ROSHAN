/* ---------- generic form ---------- */
const L=k=>A.lists[k]||[];
const payKind=x=>x==='النقد'?'cash':x==='المدى'?'mada':'bank';
const payLabel=x=>x==='النقد'?'نقد':x==='المدى'?'مدى':'تحويل — '+String(x||'').replace('حساب ','').replace(' - المؤسسة','');
const payIcon=x=>x==='النقد'?'﷼':x==='المدى'?'م':'⇄';
function openForm({title,fields,row,onSave,onDel,hint,ask}){
  const v=Object.assign({},row||{});
  const f=fields.map(fd=>{
    const val=v[fd.k]??'';const id='f_'+fd.k;const lst=typeof fd.list==='function'?fd.list():fd.list;
    let inp;
    if(fd.t==='sel'){const opts=typeof fd.o==='function'?fd.o(v):fd.o;
      inp=`<select id="${id}" data-k="${fd.k}"><option value="">—</option>${opts.map(o=>{const [ov,ol]=Array.isArray(o)?o:[o,o];return `<option value="${esc(ov)}" ${ov==val?'selected':''}>${esc(ol)}</option>`}).join('')}${val&&!opts.some(o=>(Array.isArray(o)?o[0]:o)==val)?`<option selected>${esc(val)}</option>`:''}</select>`}
    else if(fd.t==='flag')inp=`<div class="seg" data-k="${fd.k}" data-v="${esc(val)}">${[['✓','تم الدفع ✓'],['✗','مدفوع ولم يُسلّم ✗'],['','غير مؤكد']].map(([a,b])=>`<button type="button" data-v="${a}" aria-pressed="${a===val}">${b}</button>`).join('')}</div>`
    else if(fd.t==='seg'){const opts=fd.o(v);inp=`<div class="seg wrap" data-k="${fd.k}" data-v="${esc(val)}">${opts.map(([a,b])=>`<button type="button" data-v="${esc(a)}" aria-pressed="${a===val}">${esc(b)}</button>`).join('')}</div>`}
    else if(fd.t==='bool')inp=`<div class="seg" data-k="${fd.k}" data-v="${val?'1':''}" data-bool="1"><button type="button" data-v="1" aria-pressed="${!!val}">نعم</button><button type="button" data-v="" aria-pressed="${!val}">لا</button></div>`
    else if(fd.t==='img'){if(!ASSETS&&!val)return '';inp=`<div class="imgf" data-img="${fd.k}">${val?`<a href="/_blob/${esc(val)}" target="_blank" rel="noopener"><img src="/_blob/${esc(val)}" alt="صورة الفاتورة"></a><button type="button" class="btn sm del" data-rmimg="${fd.k}">إزالة الصورة</button>`:''}${ASSETS?`<label class="btn sm"><svg class="i"><use href="#i-cam"/></svg>${val?'تغيير الصورة':'إرفاق صورة الفاتورة'}<input type="file" accept="image/*" data-file="${fd.k}" hidden></label><span class="imgname"></span>`:''}</div>`}
    else if(fd.t==='pay')inp=payWidget(fd,val);
    else if(fd.t==='area')inp=`<textarea id="${id}" data-k="${fd.k}">${esc(val)}</textarea>`
    else inp=`<input id="${id}" data-k="${fd.k}" type="${fd.t==='num'?'number':fd.t==='date'?'date':'text'}" ${fd.t==='num'?'step="any" inputmode="decimal"':''} ${fd.min!=null?`min="${fd.min}" max="${fd.max}"`:''} value="${esc(val)}" ${lst?`list="dl_${fd.k}"`:''}>${lst?`<datalist id="dl_${fd.k}">${lst.map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:''}`;
    return `<div class="fl ${fd.w?'w':''}" data-f="${fd.k}"><label for="${id}">${esc(fd.l)}${fd.req?' *':''}</label>${inp}</div>`}).join('');
  $('#ovl').innerHTML=`<div class="ov" id="ov"><form class="modal" id="mf" novalidate><header><h3>${esc(title)}</h3><button type="button" class="ib" style="display:grid" id="mx" aria-label="إغلاق"><svg class="i"><use href="#i-x"/></svg></button></header>
  <div class="mb">${hint?`<div class="hint">${hint}</div>`:''}${f}<div class="hint" id="merr" hidden style="color:var(--bad)"></div></div>
  <footer><button class="btn pri" type="submit">حفظ</button><button class="btn" type="button" id="mc">إلغاء</button>${onDel?'<button class="btn del" type="button" id="md">حذف</button>':''}</footer></form></div>`;
  const close=()=>$('#ovl').innerHTML='';
  $('#mx').onclick=$('#mc').onclick=close;$('#ov').onclick=e=>{if(e.target.id==='ov')close()};
  document.querySelectorAll('#mf .seg').forEach(sg=>sg.onclick=e=>{const b=e.target.closest('button');if(!b)return;sg.dataset.v=b.dataset.v;sg.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#mf').dispatchEvent(new Event('change'))});
  const vis=()=>fields.forEach(fd=>{if(fd.show){const cur=read();document.querySelector(`[data-f="${fd.k}"]`).hidden=!fd.show(cur)}});
  const read=()=>{const o=Object.assign({},v);document.querySelectorAll('#mf [data-k]').forEach(el=>{const fd=fields.find(x=>x.k===el.dataset.k);let x=el.classList.contains('seg')?el.dataset.v:el.value;if(fd.t==='seg'&&!x)x=null;
    if(el.dataset.bool)x=!!x;else if(fd.t==='num')x=x===''?(fd.blank?null:0):Number(x);else x=typeof x==='string'?x.trim()||(fd.t==='flag'?'':null):x;o[fd.k]=x});return o};
  $('#mf').addEventListener('input',vis);$('#mf').addEventListener('change',vis);vis();
  document.querySelectorAll('#mf [data-rmimg]').forEach(b=>b.onclick=()=>{v[b.dataset.rmimg]=null;b.closest('.imgf').querySelector('a')?.remove();b.remove()});
  document.querySelectorAll('#mf [data-file]').forEach(inp=>inp.onchange=()=>{const f=inp.files[0];inp.closest('.imgf').querySelector('.imgname').textContent=f?'✓ '+f.name:''});
  $('#mf').onsubmit=async e=>{e.preventDefault();if(!guard())return;const o=read();
    for(const inp of document.querySelectorAll('#mf [data-file]')){const f=inp.files[0];if(!f)continue;const sb=$('#mf button[type=submit]');sb.disabled=true;sb.textContent='جارٍ رفع الصورة…';
      try{o[inp.dataset.file]=await uploadImg(f)}catch(x){sb.disabled=false;sb.textContent='حفظ';const m=$('#merr');m.hidden=false;m.textContent='تعذّر رفع الصورة — جرّب مرة ثانية أو احفظ بدونها';inp.value='';return}}
    for(const k in v)if(fields.some(fd=>fd.k===k&&fd.t==='img')&&!(k in o))o[k]=v[k];const miss=fields.filter(fd=>fd.req&&(o[fd.k]==null||o[fd.k]==='')&&!(fd.show&&!fd.show(o)));
    if(miss.length){const m=$('#merr');m.hidden=false;m.textContent='أكمل الحقول المطلوبة: '+miss.map(x=>x.l).join('، ');return}
    {const bad=fields.map(fd=>fd.valid&&!(fd.show&&!fd.show(o))?fd.valid(o[fd.k],o):'').filter(Boolean);if(bad.length){const m=$('#merr');m.hidden=false;m.textContent=bad[0];return}}
    {const lk=typeof lockMsg==='function'?lockMsg(o.date,row&&row.date):'';if(lk){const m=$('#merr');m.hidden=false;m.textContent=lk;return}}
    {const sb=$('#mf button[type=submit]');const am=ask&&!sb.dataset.ok?ask(o):'';if(am){const m=$('#merr');m.hidden=false;m.textContent='⚠️ '+am+' — إذا مو مكرر اضغط «احفظه» مرة ثانية';sb.dataset.ok=1;sb.textContent='احفظه';return}}
    onSave(o);close()};
  if(onDel)$('#md').onclick=()=>{const b=$('#md');{const lk=typeof lockMsg==='function'?lockMsg(row&&row.date):'';if(lk){toast(lk,5000);return}}if(b.dataset.c){if(!guard())return;onDel();close()}else{b.dataset.c=1;b.textContent='تأكيد الحذف'}};
  setTimeout(()=>{const x=document.querySelector('#mf input,#mf select');x&&x.focus()},30);
}
const labelOf=o=>[o.name||o.item||o.creditor||o.type||o.method&&payLabel(o.method)||'',o.amount!=null?fm(o.amount)+' ر.س':o.due!=null?fm(o.due)+' ر.س':''].filter(Boolean).join(' — ');
function toDated(key,o,base){if(MONTHLY[key]==='date'){if('day' in o){const ym=base&&base.date?String(base.date).slice(0,7):VM;const n=Number(ymEnd(ym).slice(8));o.date=ym+'-'+String(Math.max(1,Math.min(Number(o.day)||1,n))).padStart(2,'0');delete o.day}if(!o.date)o.date=(base&&base.date)||defDate()}if(MONTHLY[key]==='month'&&!o.month)o.month=(base&&base.month)||VM;return o}
const VAT_NO_OK=v=>/^3\d{13}3$/.test(String(v||'').replace(/\s/g,''));
const VATF=(show=()=>true,sup=true)=>[{k:'vatMode',l:'ضريبة القيمة المضافة',t:'seg',w:1,o:()=>[['','بدون ضريبة'],['incl','السعر شامل الضريبة'],['excl','السعر غير شامل الضريبة']],show},
  ...(sup?[{k:'supplier',l:'اسم المورد',t:'text',req:1,list:()=>[...new Set([...(A.creditors||[]).map(c=>c.name),...['vatIn','warehouse','expenses'].flatMap(k=>(A[k]||[]).map(r=>r.supplier))].filter(Boolean))],show:o=>show(o)&&!!o.vatMode}]:[]),
  {k:'supplierVat',l:'الرقم الضريبي للمورد (15 رقم)',t:'text',req:1,show:o=>show(o)&&!!o.vatMode,valid:v=>VAT_NO_OK(v)?'':'الرقم الضريبي للمورد لازم 15 رقم يبدأ وينتهي بـ 3'},
  {k:'invNo',l:'رقم الفاتورة',t:'text',show:o=>show(o)&&!!o.vatMode}];
function vatApply(o,base){if(base==='due')o.paid=o.due;const rt=Number((A.biz||{}).rate??15)||15;const r2=x=>Math.round(x*100)/100;
  if(o.kind==='سداد فاتورة سابقه')o.vatMode=null;
  if(!o.vatMode||o[base]==null){o.vatMode=null;o.vatNet=o.vatAmt=o.vatGross=null;return o}
  if(o.vatMode==='excl'){const net=Number(o[base])||0,g=r2(net*(1+rt/100));if(base==='due'&&Number(o.paid)===net)o.paid=g;o.vatNet=net;o.vatAmt=r2(g-net);o.vatGross=g;o[base]=g}
  else{const g=Number(o[base])||0,net=r2(g/(1+rt/100));o.vatNet=net;o.vatAmt=r2(g-net);o.vatGross=g}return o}
function vatLoad(row,base){if(row.vatMode==='excl'&&row.vatNet!=null){if(base==='due'&&Number(row.paid)===Number(row[base]))row.paid=row.vatNet;row[base]=row.vatNet}return row}
function crud(key,title,fields,extra={}){
  return {fields,add:(def={})=>openForm({title:'إضافة '+title,fields,row:def,hint:extra.hint,onSave:o=>{if(extra.vat)vatApply(o,extra.vat);o.id=uid(key.slice(0,2));o.by=ME.username;if(key==='warehouse'||key==='expenses')o.spender=ME.name||ME.username;o.at=new Date().toISOString();toDated(key,o);A[key].push(o);audit('إضافة',title,labelOf(o));commit('تمت الإضافة',key)}}),
    edit:id=>{const r=A[key].find(x=>x.id===id);if(!r)return;const row={...r};if(extra.vat)vatLoad(row,extra.vat);if(MONTHLY[key]==='date'&&fields.some(f=>f.k==='day'))row.day=dayOfRow(r);
      openForm({title:'تعديل '+title,fields,row,hint:extra.hint,onSave:o=>{if(extra.vat)vatApply(o,extra.vat);toDated(key,o,r);Object.assign(r,o,{edited:ME.username,editedAt:new Date().toISOString()});delete r.day;audit('تعديل',title,labelOf(r));commit('تم الحفظ',key)},
       onDel:canDel()?()=>{A[key]=A[key].filter(x=>x.id!==id);audit('حذف',title,labelOf(r));commit('تم الحذف',key)}:null})}};
}
function table(cols,rows,{key,foot,empty='لا توجد بيانات بعد'}={}){
  if(!rows.length)return `<div class="empty">${empty}</div>`;
  return `<div class="tw"><table><thead><tr>${cols.map(c=>`<th class="${c.n?'num':''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr ${key?`class="rl" data-ed="${key}" data-id="${esc(r.id)}" tabindex="0"`:''}>${cols.map((c,ci)=>`<td class="${c.n?'num':''}${ci===0?' t1':''}" data-l="${esc(c.h)}">${c.html?c.v(r):c.n?fm(c.v(r)):esc(c.v(r)??'')}</td>`).join('')}</tr>`).join('')}</tbody>${foot?`<tfoot><tr>${cols.map((c,i)=>`<td class="${c.n?'num':''}${i===0?' t1':''}${foot[i]==null?' nil':''}" data-l="${esc(c.h)}">${foot[i]==null?'':typeof foot[i]==='number'?fm(foot[i]):esc(foot[i])}</td>`).join('')}</tr></tfoot>`:''}</table></div>`;
}
const rem=r=>r.rem??Math.max(0,r.due-(r.done??r.paid));
const kpi=(l,v,s,c)=>`<div class="kpi ${c||''}"><span>${esc(l)}</span><b class="n">${fm(v)}<small>ر.س</small></b>${s?`<small>${s}</small>`:''}</div>`;

/* ---------- schemas ---------- */
const dayOpts=()=>{const n=monthInfo(S).days;return Array.from({length:n},(_,i)=>String(i+1))};
const F={
 transfers:crud('transfers','تحويل',[
  {k:'day',l:'اليوم من الشهر',t:'num',min:1,max:31,req:1},{k:'amount',l:'المبلغ',t:'num',req:1},
  {k:'source',l:'مصدر الدفع (الحساب)',t:'sel',o:()=>BANK_SRC,req:1},{k:'branch',l:'الفرع',t:'sel',o:()=>myBranches(),req:1},
  {k:'type',l:'نوع العملية',t:'sel',o:()=>L('txTypes'),req:1},{k:'status',l:'حالة العربون',t:'sel',o:()=>L('depStatus'),show:o=>o.type==='عربون'},
  {k:'eventDate',l:'تاريخ المناسبة',t:'date',show:o=>o.type==='عربون'}],{hint:'الفاتورة تُحتسب إيراداً في يومها. العربون يُحتسب فقط عندما يتحول لفاتورة، بتاريخ المناسبة.'}),
 partnerDebts:crud('partnerDebts','مديونية شريك',[
  {k:'branch',l:'الفرع',t:'sel',o:()=>myBranches(),req:1},{k:'date',l:'التاريخ',t:'date',req:1},
  {k:'name',l:'اسم المديون',t:'text',list:()=>L('partners'),req:1},{k:'amount',l:'مبلغ المديونية',t:'num',req:1},
  {k:'paid',l:'المبلغ المسدد',t:'num'},{k:'note',l:'الحالة / ملاحظة',t:'text'}]),
 warehouse:crud('warehouse','مصروف مستودع',[
  {k:'day',l:'اليوم من الشهر',t:'num',min:1,max:31,req:1},{k:'amount',l:'المبلغ',t:'num',req:1},
  {k:'item',l:'بيان الصرف',t:'text',list:()=>L('warehouseItems'),req:1,w:1},
  {k:'source',l:'مصدر الدفع',t:'sel',o:()=>L('paySources'),req:1},{k:'invoices',l:'عدد الفواتير',t:'num'},{k:'notes',l:'ملاحظات',t:'text'},...VATF(),{k:'img',l:'صورة الفاتورة',t:'img',w:1}],{vat:'amount'}),
 expenses:crud('expenses','مصروف',[
  {k:'item',l:'بيان الصرف',t:'text',list:()=>L('expenseItems'),req:1,w:1},{k:'fund',l:'إيداع في صندوق (اختياري)',t:'sel',o:()=>A.funds.filter(f=>f.active!==false).map(f=>f.name),w:1},{k:'day',l:'اليوم من الشهر',t:'num',min:1,max:31,req:1},{k:'due',l:'المبلغ',t:'num',req:1},
  {k:'source',l:'مصدر الدفع',t:'sel',o:()=>L('paySources')},
  {k:'invoices',l:'عدد الفواتير',t:'num'},{k:'flag',l:'تم الدفع فعلياً؟',t:'flag',w:1},...VATF(),{k:'img',l:'صورة الفاتورة',t:'img',w:1}],{vat:'due',hint:'بند «المستودع» يُحوَّل كرصيد للمستودع ولا يدخل في المصروفات التشغيلية.'}),
 whIn:crud('whIn','وارد للمستودع',[
  {k:'method',l:'طريقة الوارد',t:'seg',w:1,req:1,o:()=>L('paySources').map(x=>[x,payLabel(x)])},
  {k:'amount',l:'المبلغ',t:'num',req:1},{k:'day',l:'اليوم من الشهر',t:'num',min:1,max:31,req:1},
  {k:'from',l:'من (الفرع / الجهة)',t:'sel',o:()=>L('branches')},{k:'notes',l:'ملاحظات',t:'text'}],{hint:'سحوبات «مستودع» النقدية من اليوميات تنضاف تلقائياً — هنا سجّل أي وارد آخر: نقد، تحويل، أو مدى.'}),
 creditors:crud('creditors','جهة دائنة',[
  {k:'name',l:'الجهة الدائنة',t:'text',req:1,w:1},{k:'type',l:'نوع الدائن',t:'sel',o:()=>L('creditorTypes'),req:1},
  {k:'opening',l:'الرصيد الافتتاحي',t:'num'},{k:'due',l:'تاريخ الاستحقاق',t:'date'}]),
 debtMoves:crud('debtMoves','حركة دين / سداد',[
  {k:'date',l:'تاريخ الحركة',t:'date',req:1},{k:'kind',l:'نوع الحركة',t:'sel',o:()=>L('debtKinds'),req:1},
  {k:'creditor',l:'الجهة الدائنة',t:'sel',o:()=>S.creditors.map(c=>c.name),req:1},{k:'amount',l:'المبلغ',t:'num',req:1},
  {k:'origin',l:'مصدر العملية',t:'sel',o:()=>L('origins')},{k:'invoice',l:'رقم الفاتورة',t:'text',show:o=>!o.vatMode},
  {k:'source',l:'مصدر الدفع',t:'sel',o:()=>L('paySources'),show:o=>o.kind==='سداد فاتورة سابقه'},
  {k:'flag',l:'تم الدفع فعلياً؟',t:'flag',w:1,show:o=>o.kind==='سداد فاتورة سابقه'},...VATF(o=>o.kind!=='سداد فاتورة سابقه',false),{k:'note',l:'ملاحظة',t:'text',w:1}],{vat:'amount'}),
 payroll:crud('payroll','موظف',[
  {k:'name',l:'اسم الموظف',t:'text',list:()=>[...new Set([...(A.staff||[]).map(s=>s.name),...L('employees')])],req:1,w:1},{k:'basic',l:'الراتب الأساسي',t:'num',req:1},{k:'deduction',l:'الحسم',t:'num'},
  {k:'otDays',l:'أيام الإضافي',t:'num'},{k:'confirmed',l:'تأكيد الدفع',t:'bool'}]),
 permits:crud('permits','تصريح',[
  {k:'type',l:'نوع التصريح / الرخصة',t:'text',list:()=>L('permitTypes'),req:1,w:1},{k:'entity',l:'المنشأة / الفرع',t:'sel',o:()=>L('branches'),req:1},
  {k:'number',l:'رقم الوثيقة',t:'text'},{k:'start',l:'تاريخ البداية',t:'date'},{k:'end',l:'تاريخ الانتهاء',t:'date',req:1}]),
 empDocs:crud('empDocs','وثائق موظف',[
  {k:'name',l:'اسم الموظف',t:'text',list:()=>L('employees'),req:1},{k:'nationality',l:'الجنسية',t:'sel',o:()=>L('nationalities')},
  {k:'iqama',l:'رقم الإقامة',t:'text'},{k:'title',l:'المسمى الوظيفي',t:'sel',o:()=>L('jobTitles')},{k:'branch',l:'الفرع',t:'sel',o:()=>L('branches')},
  {k:'passport',l:'انتهاء الجواز',t:'date'},{k:'iqamaEnd',l:'انتهاء الإقامة',t:'date'},{k:'workPermit',l:'انتهاء رخصة العمل',t:'date'},
  {k:'medical',l:'انتهاء التأمين الطبي',t:'date'},{k:'health',l:'انتهاء الشهادة الصحية',t:'date'}]),
};
// payroll: payment split fields
const PSRC=['النقد','المدى','حساب الراجحي - المؤسسة','حساب الأهلي - المؤسسة'];
function payForm(id){
  const r=id?A.payroll.find(x=>x.id===id):{pay:{},month:VM};if(!r)return;const SR=[...new Set([...PSRC,...Object.keys(r.pay||{})])];const row=Object.assign({},r);
  row.payJ=JSON.stringify(r.pay||{});if(row.workDays==null)row.workDays=id?'':30;
  const fields=[...F.payroll.fieldsList,{k:'payJ',l:'الدفع',t:'pay',w:1,srcs:SR,due:o=>payrollRow({basic:o.basic,deduction:o.deduction,otDays:o.otDays,pay:{}}).due}];
  const save=o=>{if(!id&&!Number(o.basic)){const st=(A.staff||[]).find(s=>s.name===o.name);if(st)o.basic=st.basic}
    try{o.pay=JSON.parse(o.payJ||'{}')}catch(e){o.pay={}}for(const k in o)if(/^p\d+$/.test(k))delete o[k];for(const k in o.pay)if(!(Number(o.pay[k])>0))delete o.pay[k];delete o.payJ;
    if(id){Object.assign(r,o);audit('تعديل','الرواتب',r.name)}else{o.id=uid('pa');o.month=VM;A.payroll.push(o);audit('إضافة','الرواتب',o.name)}commit('تم الحفظ','payroll')};
  openForm({title:id?'تعديل راتب — '+mName():'إضافة موظف — '+mName(),fields,row,onSave:save,onDel:id&&canDel()?()=>{A.payroll=A.payroll.filter(x=>x.id!==id);audit('حذف','الرواتب',r.name);commit('تم الحذف','payroll')}:null,hint:'المستحق = (الأساسي ÷ 30 × أيام العمل) − الحسم + (الأساسي ÷ 30 × أيام الإضافي). الموظف اللي انضاف راتبه هالشهر ما يطلع في القائمة.'});
}
F.payroll.fieldsList=[
  {k:'name',l:'اسم الموظف',t:'sel',req:1,w:1,o:v=>{const taken=new Set(A.payroll.filter(p=>p.month===VM&&p.id!==v.id).map(p=>p.name));const st=(A.staff||[]).filter(s=>stStatus(s)!=='inactive').map(s=>s.name);return (st.length?st:L('employees')).filter(n=>!taken.has(n))}},
  {k:'basic',l:'الراتب الأساسي (من قاعدة الموظفين)',t:'num',req:1},{k:'workDays',l:'عدد أيام العمل',t:'num',min:0,max:30},{k:'deduction',l:'الحسم',t:'num'},
  {k:'otDays',l:'أيام الإضافي',t:'num'},{k:'confirmed',l:'تأكيد الدفع',t:'bool'}];

/* ---------- views ---------- */
const V={};let tabState={branch:null,debt:'creditors',docs:'permits'},flt={};
V.homeFull=()=>{
  const R=report(S);const nb=R.br.length;const {days}=monthInfo(S);
  const late=R.creds.filter(c=>c.status==='متأخر'||c.status==='قريب الاستحقاق');
  const docs=[...S.permits.map(p=>({n:p.type+' — '+p.entity,...docStatus(p.end)})),...S.empDocs.flatMap(e=>[['الإقامة',e.iqamaEnd],['رخصة العمل',e.workPermit],['الشهادة الصحية',e.health],['التأمين الطبي',e.medical],['الجواز',e.passport]].map(([k,d])=>({n:k+' — '+e.name,...docStatus(d)})))].filter(d=>d.days!=null&&d.days<=60).sort((a,b)=>a.days-b.days);
  const pv=report(monthView(A,shiftYm(VM,-1)));const dl=(a,b,inv)=>{if(!b)return '';const p=(a-b)/Math.abs(b)*100;const up=p>=0;return `<span class="dlt ${(up!==!!inv)?'up':'dn'}">${up?'▲':'▼'} ${fm(Math.abs(p),1)}% عن ${esc(ymName(shiftYm(VM,-1)))}</span>`};
  const ms=missingSlips(),pc=pendingCash(),fd=[];
  const al=[...late.map(c=>`<a class="al" href="#debts"><i class="${c.status==='متأخر'?'bad':''}"></i><div>${esc(c.name)}<small>${esc(c.status)} · متبقٍ ${fm(c.left)} ر.س</small></div></a>`),
    ...docs.slice(0,8).map(d=>`<a class="al" href="#docs"><i class="${d.days<0?'bad':''}"></i><div>${esc(d.n)}<small>${d.days<0?'منتهية منذ '+(-d.days)+' يوم':'تنتهي خلال '+d.days+' يوم'}</small></div></a>`),
    ...ms.map(m=>`<a class="al" href="#daily"><i class="${m.days.length>2?'bad':''}"></i><div>يوميات ناقصة — ${esc(m.branch)}<small>${m.days.length} يوم: ${m.days.slice(0,8).join('، ')}${m.days.length>8?'…':''}</small></div></a>`),
    ...Object.entries(pc).map(([b,o])=>`<a class="al" href="#branches"><i class="bad"></i><div>نقد لم يُستلم — ${esc(b)}<small>${o.n} يومية · ${fm(o.sum)} ر.س</small></div></a>`),
    ...fd.map(f=>`<a class="al" href="#funds"><i class="${f.status==='متأخر'?'bad':''}"></i><div>صندوق ${esc(f.name)}<small>${esc(f.status)} · باقي ${fm(Math.max(0,f.required-f.dep))} ر.س</small></div></a>`)].join('');
  const mix=[['النقد',R.br.reduce((s,b)=>s+b.cash,0),'var(--c2)'],['تحويلات بنكية',R.br.reduce((s,b)=>s+b.trT,0),'var(--c1)'],['مدى',R.br.reduce((s,b)=>s+b.madaT,0),'var(--c4)']];
  const hr=new Date().getHours();
  return `<div class="hello"><h2>${hr<12?'صباح الخير':'مساء الخير'}، ${esc((ME&&ME.name)||'')}</h2>${ownerChip()}</div>
  ${finHero()}
  <div class="g2"><div class="card"><header><h3>الإيراد اليومي حسب الفرع</h3><div class="legend">${R.br.map((b,i)=>`<span><i style="background:${i?'var(--c2)':'var(--c1)'}"></i>${esc(b.name)}</span>`).join('')}</div></header><div class="bd"><div class="fig" id="chart"><svg></svg></div></div></div>
   <div class="card"><header><h3>تنبيهات تحتاج متابعة</h3></header><div class="alerts">${al||'<div class="empty">لا توجد تنبيهات ✓</div>'}</div></div></div>
  <div class="g3">${R.br.map((b,i)=>`<div class="card"><header><h3>فرع ${esc(b.name)}</h3><b class="n">${fm(b.total)}</b></header><div class="bd rows">
    ${[['النقد',b.cash],['التحويلات',b.trT],['مدى',b.madaT]].map(([k,v])=>`<div class="rw"><span>${k}</span>${money(v)}<div class="bar"><i style="width:${b.total?v/b.total*100:0}%;background:${i?'var(--c2)':'var(--c1)'}"></i></div></div>`).join('')}
    <small style="color:var(--mute)">حصة الفرع ${fm(R.revenue?b.total/R.revenue*100:0,1)}% · مسحوبات نقدية ${fm(b.wd)} ر.س</small></div></div>`).join('')}
   <div class="card"><header><h3>طرق التحصيل</h3></header><div class="bd rows">${mix.map(([k,v,c])=>`<div class="rw"><span>${k}</span>${money(v)}<div class="bar"><i style="width:${R.revenue?v/R.revenue*100:0}%;background:${c}"></i></div></div>`).join('')}</div></div></div>
  <div class="card"><header><h3>المصروفات والالتزامات</h3><a class="btn sm" href="#report">التقرير الكامل</a></header>${table([{h:'البند',v:r=>r.k},{h:'مبلغ الالتزام',v:r=>r.due,n:1},{h:'المسدد',v:r=>r.paid,n:1},{h:'المتبقي',v:r=>rem(r),n:1}],R.lines,{foot:['الإجمالي',R.lines.reduce((s,r)=>s+r.due,0),R.lines.reduce((s,r)=>s+r.paid,0),R.lines.reduce((s,r)=>s+rem(r),0)]})}</div>`;
};
function drawChart(){
  const box=$('#chart');if(!box)return;const s=box.querySelector('svg');
  const R=report(S);const n=monthInfo(S).days;
  const draw=()=>{const W=box.clientWidth,H=box.clientHeight,pl=48,pb=24,pt=8;if(W<80)return;const iw=W-pl-8,ih=H-pb-pt;
    const tot=Array.from({length:n},(_,d)=>R.br.reduce((s,b)=>s+b.rows[d].total,0));const mx=Math.max(1,...tot);
    const step=10**Math.floor(Math.log10(mx));const top=Math.ceil(mx/step)*step;const bw=iw/n;
    let g='';for(let k=0;k<=4;k++){const v=top*k/4,y=pt+ih-ih*k/4;g+=`<line x1="${pl}" x2="${W-8}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${pl-8}" y="${y+4}" text-anchor="end" font-size="11" fill="var(--mute)">${v>=1000?fm(v/1000,1)+'k':fm(v)}</text>`}
    for(let d=0;d<n;d++){let y=pt+ih;R.br.forEach((b,i)=>{const h=ih*b.rows[d].total/top;y-=h;g+=`<rect x="${pl+d*bw+bw*.15}" y="${y}" width="${bw*.7}" height="${Math.max(0,h)}" rx="2" fill="${i?'var(--c2)':'var(--c1)'}"><title>يوم ${d+1} — ${esc(b.name)}: ${fm(b.rows[d].total)}</title></rect>`});
      g+=`<rect class="hit" data-cday="${d}" x="${pl+d*bw}" y="${pt}" width="${bw}" height="${ih}" fill="transparent"/>`;
      if(W>520?(d%2===0):(d%5===0))g+=`<text x="${pl+d*bw+bw/2}" y="${H-6}" text-anchor="middle" font-size="11" fill="var(--mute)">${d+1}</text>`}
    s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.innerHTML=`<g direction="ltr">${g}</g>`};
  draw();new ResizeObserver(draw).observe(box);
  s.onclick=e=>{const h=e.target.closest('[data-cday]');let tip=box.querySelector('.ctip');if(!h){if(tip)tip.remove();return}const d=+h.dataset.cday;
    if(!tip){tip=document.createElement('div');tip.className='ctip';box.appendChild(tip)}s.querySelectorAll('.hit').forEach(x=>x.classList.toggle('on',x===h));
    const tot=R.br.reduce((a,b)=>a+b.rows[d].total,0);tip.innerHTML=`<b>${esc(dayInfo(d+1))}</b>${R.br.map((b,i)=>`<span><i style="background:${i?'var(--c2)':'var(--c1)'}"></i>${esc(b.name)} <b class="n">${fm(b.rows[d].total)}</b></span>`).join('')}<span>الإجمالي <b class="n">${fm(tot)}</b></span>`;
    const x=+h.getAttribute('x')+(+h.getAttribute('width'))/2;tip.style.insetInlineStart='auto';tip.style.left=Math.max(4,Math.min(box.clientWidth-tip.offsetWidth-4,x-tip.offsetWidth/2))+'px'};
}
V.transfers=()=>{
  const q=flt.tx||{};let rows=S.transfers.filter(t=>myBranches().includes(t.branch)).map(t=>({...t,rev:txRevenue(S,t)}));
  if(q.b)rows=rows.filter(r=>r.branch===q.b);if(q.t)rows=rows.filter(r=>r.type===q.t);if(q.s)rows=rows.filter(r=>r.source===q.s);
  if(q.q)rows=rows.filter(r=>JSON.stringify(r).includes(q.q));
  const dep=S.transfers.filter(t=>t.type==='عربون');const ds=k=>dep.filter(t=>t.status===k).reduce((s,t)=>s+t.amount,0);
  return `<div class="ph"><div><h2>التحويلات والعربون</h2><p>سجل كل تحويل بنكي يصل للحسابات — يُوزَّع تلقائياً على الفروع والأيام.</p></div><button class="btn pri" data-act="addTx"><svg class="i"><use href="#i-plus"/></svg>إضافة تحويل</button></div>
  <div class="kpis">${kpi('الإيراد المحتسب',S.transfers.reduce((s,t)=>s+txRevenue(S,t).amount,0),S.transfers.length+' عملية','main')}${kpi('عربون محول لفاتورة',ds('محول لفاتورة'))}${kpi('عربون معلق',ds('معلق'),dep.filter(t=>t.status==='معلق').length+' عربون',ds('معلق')?'bad':'')}${kpi('عربون ملغي',ds('ملغي'))}</div>
  <div class="card"><div class="tools"><input id="qq" placeholder="بحث…" value="${esc(q.q||'')}"><select id="qb"><option value="">كل الفروع</option>${myBranches().map(b=>`<option ${q.b===b?'selected':''}>${esc(b)}</option>`).join('')}</select>
   <select id="qt"><option value="">كل الأنواع</option>${L('txTypes').map(b=>`<option ${q.t===b?'selected':''}>${esc(b)}</option>`).join('')}</select><select id="qs"><option value="">كل الحسابات</option>${BANK_SRC.map(b=>`<option ${q.s===b?'selected':''}>${esc(b)}</option>`).join('')}</select></div>
  ${table([{h:'اليوم',v:r=>r.day,n:1},{h:'مصدر الدفع',v:r=>r.source},{h:'الفرع',v:r=>r.branch},{h:'النوع',v:r=>r.type==='عربون'?tag('عربون','p'):tag('فاتورة'),html:1},{h:'المبلغ',v:r=>r.amount,n:1},
   {h:'حالة العربون',v:r=>r.type==='عربون'?stTag(r.status||'معلق'):'',html:1},{h:'تاريخ الاحتساب',v:r=>r.rev.date||'—'},{h:'الإيراد المحتسب',v:r=>r.rev.amount,n:1}],rows.slice().reverse(),
   {key:'transfers',foot:['الإجمالي',null,null,null,rows.reduce((s,r)=>s+r.amount,0),null,null,rows.reduce((s,r)=>s+r.rev.amount,0)]})}</div>`;
};
V.branches=()=>{
  const bs=myBranches();const b=tabState.branch&&bs.includes(tabState.branch)?tabState.branch:bs[0];tabState.branch=b;
  const M=branchMonth(S,b);const pd=S.partnerDebts.filter(p=>p.branch===b);const mon=MONTHS[monthInfo(S).m-1];
  const rows=M.rows.filter(r=>r.row.id).map(r=>({...r,id:r.day}));
  return `<div class="ph"><div><h2>سجل الفروع الشهري</h2><p>كل اليوميات المحفوظة. اضغط على أي يوم لفتح يوميته وتعديلها.</p></div>${can('daily')?'<a class="btn pri" href="#daily"><svg class="i"><use href="#i-plus"/></svg>يومية جديدة</a>':''}</div>
  <div class="tabs" role="tablist">${bs.map(x=>`<button role="tab" aria-selected="${x===b}" data-br="${esc(x)}">فرع ${esc(x)}</button>`).join('')}</div>
  <div class="kpis">${kpi('إجمالي الفرع',M.total,'الكاش + المدى + مدى سايق','main')}${kpi('الكاش (فودكس)',M.foodics)}${kpi('المدى + مدى سايق',M.madaT)}${kpi('مصروفات من النقد',M.wd)}${kpi('المتبقي المسلَّم',M.deliver,'المستلم ✓ '+fm(M.received)+' ر.س')}</div>
  ${(()=>{const n=rows.filter(r=>!r.row.received&&r.row.date<todayIso()).length;return n?`<div class="banner"><span>💵 ${n} يومية نقدها ما انستلم بعد بمبلغ <b class="n">${fm(rows.filter(r=>!r.row.received&&r.row.date<todayIso()).reduce((s,r)=>s+r.deliver,0))}</b> ر.س</span><button class="btn sm pri" data-rall="${esc(b)}">استلام الكل ✓</button></div>`:''})()}
  <div class="card"><header><h3>يوميات ${mon} — ${rows.length} يوم</h3></header><div class="scroll">
  ${table([{h:'التاريخ',v:r=>dayInfo(r.day)},{h:'الكاش',v:r=>r.foodics,n:1},{h:'المدى',v:r=>r.mada,n:1},{h:'مدى سايق',v:r=>r.madaDriver,n:1},{h:'الإجمالي',v:r=>`<b class="n">${fm(r.total)}</b>`,html:1},
   {h:'النقد',v:r=>r.cash,n:1},{h:'تحويلات بنكية',v:r=>r.trT,n:1},{h:'المصروفات',v:r=>r.wd,n:1},{h:'المتبقي',v:r=>r.deliver,n:1},
   {h:'الحالة',v:r=>(Math.abs(r.diff)>0.009?tag('فرق '+fm(r.diff),'bad')+' ':'')+(r.row.received?tag('مستلم ✓','ok'):r.row.handedBy?tag('سُلّم — بانتظار التأكيد','info'):tag('لم يُستلم','warn')),html:1}],
   rows,{key:'day',empty:'لا توجد يوميات محفوظة لهذا الفرع بعد',foot:['الإجمالي',M.foodics,M.mada,M.madaDriver,M.total,M.cash,M.trT,M.wd,M.deliver,null]})}</div></div>
  <div class="card"><header><h3>ديون الشركاء من النقد — ${esc(b)}</h3><button class="btn sm pri" data-act="addPd"><svg class="i"><use href="#i-plus"/></svg>إضافة</button></header>
  ${table([{h:'التاريخ',v:r=>r.date},{h:'اسم المديون',v:r=>r.name},{h:'المديونية',v:r=>r.amount,n:1},{h:'المسدد',v:r=>r.paid,n:1},{h:'المتبقي',v:r=>(r.amount-(r.paid||0)),n:1},{h:'الحالة',v:r=>stTag((r.amount-(r.paid||0))===0?'مسدد بالكامل':(r.paid?'سداد جزئي':'غير مسدد')),html:1},{h:'ملاحظة',v:r=>r.note}],pd,
   {key:'partnerDebts',foot:['الإجمالي',null,pd.reduce((s,r)=>s+r.amount,0),pd.reduce((s,r)=>s+(r.paid||0),0),pd.reduce((s,r)=>s+(r.amount-(r.paid||0)),0),null,null]})}</div>`;
};
V.whin=()=>V.warehouse();
V.warehouse=()=>{
  const W=warehouse(S);const q=flt.wh||{};let rows=S.warehouse.slice();
  if(q.s)rows=rows.filter(r=>r.source===q.s);if(q.q)rows=rows.filter(r=>JSON.stringify(r).includes(q.q));
  rows.sort((a,b)=>(Number(b.day)||0)-(Number(a.day)||0));
  const byDay={};rows.forEach(r=>(byDay[r.day||0]=byDay[r.day||0]||[]).push(r));
  const sumR=a=>a.reduce((s,r)=>s+(Number(r.amount)||0),0);
  const card=r=>`<button type="button" class="wcard" data-wh="${esc(r.id)}">
     <div class="wtop"><span class="wav" style="--h:${[...String(r.item||'?')].reduce((h,c)=>h+c.charCodeAt(0),0)%360}">${esc(String(r.item||'?').trim()[0])}</span>
      <div class="wname"><b>${esc(r.item||'—')}</b><small>${esc(r.spender||'')}${r.spender&&r.source?' · ':''}${esc(r.source||'')}</small></div>
      <b class="wamt n">${fm(r.amount)}<small> ر.س</small></b></div>
     <div class="wfoot">${r.invoices?tag(r.invoices+' فاتورة','ok'):tag('بدون فاتورة','warn')}${r.img?'<span class="clip">📎 صورة</span>':''}${r.notes?`<span class="wnote">${esc(r.notes)}</span>`:''}</div></button>`;
  const tab=cur()==='whin'?'in':'out';
  const ins=[...S.days.filter(d=>Number(d.wh)).map(d=>({auto:1,day:d.day,amount:Number(d.wh),method:'النقد',from:d.branch,notes:'سحب من يومية الفرع'})),...(S.whIn||[])].sort((a,b)=>(Number(b.day)||0)-(Number(a.day)||0));
  const inDay={};ins.forEach(r=>(inDay[r.day||0]=inDay[r.day||0]||[]).push(r));
  const inCard=r=>`<button type="button" class="wcard ${r.auto?'auto':''}" ${r.auto?`data-slip="${esc(r.from)}|${esc(r.day)}"`:`data-whin="${esc(r.id)}"`}>
     <div class="wtop"><span class="wav mt-${payKind(r.method)}">${payIcon(r.method)}</span>
      <div class="wname"><b>${esc(payLabel(r.method))}</b><small>${esc(r.from||'')}</small></div>
      <b class="wamt n" style="color:var(--ok)">+${fm(r.amount)}<small> ر.س</small></b></div>
     ${r.notes?`<div class="wfoot"><span class="wnote">${esc(r.notes)}</span>${r.auto?tag('تلقائي'):''}</div>`:''}</button>`;
  const head=`<div class="ph"><div><h2>المستودع</h2><p>الوارد للمستودع (نقد، تحويل، مدى) ناقص مصروفاته = المتبقي.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="addWhIn"><svg class="i"><use href="#i-plus"/></svg>وارد للمستودع</button><button class="btn" data-act="addWh"><svg class="i"><use href="#i-plus"/></svg>مصروف مستودع</button></div></div>`;
  return `${head}
  <div class="kpis">${kpi('إيرادات المستودع',W.inc,'','main')}${kpi('مصروفات المستودع',W.out,S.warehouse.length+' حركة')}${kpi('المتبقي',W.left,'',W.left<0?'bad':'good')}</div>
  <div class="wsrc">${W.rows.filter(r=>r.inc||r.out).map(r=>`<div class="wsc"><span>${esc(payLabel(r.src))}</span><b class="n" style="color:${r.left<0?'var(--bad)':'inherit'}">${fm(r.left)}</b><small>وارد ${fm(r.inc)} · مصروف ${fm(r.out)}</small></div>`).join('')}</div>
  ${tab==='in'?(ins.length?Object.keys(inDay).sort((a,b)=>b-a).map(d=>`<div class="wday"><h4><span>${Number(d)?dayInfo(Number(d)):'بدون تاريخ'}</span><b class="n" style="color:var(--ok)">+${fm(sumR(inDay[d]))} ر.س</b></h4><div class="wgrid">${inDay[d].map(inCard).join('')}</div></div>`).join(''):'<div class="empty card">لا يوجد وارد بعد</div>'):`
  <div class="tools wtools"><input id="wq" placeholder="ابحث باسم الجهة أو الملاحظة…" value="${esc(q.q||'')}"><select id="ws"><option value="">كل المصادر</option>${L('paySources').map(b=>`<option value="${esc(b)}" ${q.s===b?'selected':''}>${esc(payLabel(b))}</option>`).join('')}</select></div>
  ${rows.length?Object.keys(byDay).sort((a,b)=>b-a).map(d=>`<div class="wday"><h4><span>${Number(d)?dayInfo(Number(d)):'بدون تاريخ'}</span><b class="n">${fm(sumR(byDay[d]))} ر.س</b></h4><div class="wgrid">${byDay[d].map(card).join('')}</div></div>`).join('')
   :'<div class="empty card">لا توجد مصروفات مستودع بعد</div>'}`}`;
};
V.expenses=()=>{
  const E=S.expenses.map(expenseRow);const bySrc=L('paySources').map(s=>({s,v:E.filter(e=>e.source===s).reduce((a,e)=>a+e.paid,0),c:E.filter(e=>e.source===s).length})).filter(x=>x.c);
  const due=E.filter(e=>e.flag).reduce((s,e)=>s+e.due,0),paid=E.filter(e=>e.flag).reduce((s,e)=>s+e.paid,0),car=E.reduce((s,e)=>s+e.carried,0);
  return `<div class="ph"><div><h2>مصروفات ثابتة وغيرها</h2><p>الإيجارات والكهرباء والاشتراكات وأي مصروف شهري — مع المرحّل وحالة الدفع.</p></div><button class="btn pri" data-act="addExp"><svg class="i"><use href="#i-plus"/></svg>إضافة مصروف</button></div>
  <div class="kpis">${kpi('إجمالي المستحق',due,'','main')}${kpi('إجمالي المسدد',paid)}${kpi('إجمالي المرحّل',car,'',car?'bad':'')}</div>
  <div class="card"><header><h3>المصروف حسب مصدر الدفع</h3></header><div class="bd rows">${bySrc.map(x=>`<div class="rw"><span>${esc(x.s)} <small style="color:var(--mute)">· ${x.c} عملية</small></span>${money(x.v)}<div class="bar"><i style="width:${paid?x.v/paid*100:0}%"></i></div></div>`).join('')}</div></div>
  <div class="card"><header><h3>سجل المصروفات</h3></header>${table([{h:'#',v:r=>r.i},{h:'بيان الصرف',v:r=>esc(r.item||'')+(r.img?' <span class="clip">📎</span>':''),html:1},{h:'المستحق',v:r=>r.due,n:1},{h:'المسدد',v:r=>r.paid,n:1},{h:'جهة الصرف',v:r=>r.spender},{h:'مصدر الدفع',v:r=>r.source},{h:'المرحّل',v:r=>r.carried,n:1},{h:'الحالة',v:r=>stTag(r.status),html:1}],E.map((e,i)=>({...e,i:i+1})),{key:'expenses',foot:['','الإجمالي',E.reduce((s,e)=>s+e.due,0),E.reduce((s,e)=>s+e.paid,0),null,null,car,null]})}</div>`;
};
V.debtsOld=()=>{
  const C=S.creditors.map(c=>creditor(S,c));const t=tabState.debt;const sm=k=>C.reduce((s,c)=>s+c[k],0);
  const mv=S.debtMoves.slice().sort((a,b)=>String(b.date).localeCompare(a.date));
  return `<div class="ph"><div><h2>مدفوعات الشركات</h2><p>فواتير الموردين والجهات، وسدادها — الرصيد يتحدّث تلقائياً.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="addInv"><svg class="i"><use href="#i-plus"/></svg>فاتورة</button><button class="btn pri" data-act="addPayMv"><svg class="i"><use href="#i-plus"/></svg>سداد</button><button class="btn" data-act="addMv">حركة أخرى</button><button class="btn" data-act="addCr">جهة دائنة</button></div></div>
  <div class="kpis">${kpi('إجمالي الالتزامات',sm('commit'),'','main')}${kpi('إجمالي المسدد',sm('paid'),fm(sm('commit')?sm('paid')/sm('commit')*100:0,1)+'% نسبة السداد')}${kpi('الرصيد المتبقي',sm('left'),'',sm('left')?'bad':'good')}${kpi('إجمالي المرتجعات',sm('returns'))}</div>
  <div class="tabs" role="tablist"><button role="tab" data-dt="creditors" aria-selected="${t==='creditors'}">الجهات الدائنة (${C.length})</button><button role="tab" data-dt="moves" aria-selected="${t==='moves'}">سجل الحركات (${mv.length})</button></div>
  <div class="card">${t==='creditors'?table([{h:'الجهة الدائنة',v:r=>r.name},{h:'النوع',v:r=>r.type},{h:'الافتتاحي',v:r=>r.opening,n:1},{h:'إجمالي الالتزام',v:r=>r.commit,n:1},{h:'المسدد',v:r=>r.paid,n:1},{h:'المتبقي',v:r=>r.left,n:1},{h:'السداد',v:r=>`<div class="bar" style="width:80px"><i style="width:${r.pct*100}%;background:var(--ok)"></i></div>`,html:1},{h:'الاستحقاق',v:r=>r.due||'—'},{h:'الحالة',v:r=>stTag(r.status),html:1}],
    C.sort((a,b)=>b.left-a.left),{key:'creditors',foot:['الإجمالي',null,sm('opening'),sm('commit'),sm('paid'),sm('left'),null,null,null]})
   :table([{h:'التاريخ',v:r=>r.date},{h:'الجهة',v:r=>r.creditor},{h:'النوع',v:r=>tag(r.kind,r.kind==='سداد فاتورة سابقه'?'ok':r.kind==='فاتورة جديدة'?'p':'warn'),html:1},{h:'المبلغ',v:r=>r.amount,n:1},{h:'رقم الفاتورة',v:r=>r.invoice},{h:'المصدر',v:r=>r.origin},{h:'مصدر الدفع',v:r=>r.source},{h:'تم الدفع',v:r=>r.flag==='✓'?tag('✓','ok'):r.flag==='✗'?tag('✗','bad'):'',html:1}],mv,{key:'debtMoves'})}</div>`;
};
V.payroll=()=>{
  const P=S.payroll.map(payrollRow);const sm=k=>P.reduce((s,p)=>s+p[k],0);
  const src=PSRC.map(s=>({s,v:P.reduce((a,p)=>a+((p.pay||{})[s]||0),0)})).filter(x=>x.v);
  return `<div class="ph"><div><h2>الرواتب الشهرية</h2><p>${P.length} موظف · ${P.filter(p=>p.status==='مسدد').length} مسدد بالكامل · ${P.filter(p=>p.status==='سداد جزئي').length} سداد جزئي · ${P.filter(p=>p.status==='بانتظار السداد').length} بانتظار السداد</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">${missingStaffPay().length?`<button class="btn pri" data-act="addMonthPay">إضافة رواتب ${esc(mName())} من قاعدة الموظفين (${missingStaffPay().length})</button>`:''}${!P.length&&!(A.staff||[]).length&&A.payroll.some(p=>p.month===shiftYm(VM,-1))?`<button class="btn" data-act="copyPay">نسخ الموظفين من ${esc(ymName(shiftYm(VM,-1)))}</button>`:''}<button class="btn pri" data-act="addPay"><svg class="i"><use href="#i-plus"/></svg>إضافة موظف</button></div></div>
  <div class="kpis">${kpi('إجمالي المستحق',sm('due'),'','main')}${kpi('إجمالي المدفوع',sm('paid'),fm(sm('due')?sm('paid')/sm('due')*100:0,1)+'% نسبة السداد')}${kpi('المتبقي',sm('left'),'',sm('left')?'bad':'good')}</div>
  <div class="card"><header><h3>توزيع المدفوع حسب المصدر</h3></header><div class="bd rows">${src.map(x=>`<div class="rw"><span>${esc(x.s)}</span>${money(x.v)}<div class="bar"><i style="width:${x.v/sm('paid')*100}%"></i></div></div>`).join('')}</div></div>
  <div class="card"><header><h3>كشف الرواتب</h3></header><div class="scroll">${table([{h:'الموظف',v:r=>esc(r.name)+(r.leaveNote?`<small class="lvn">🏖️ ${esc(r.leaveNote)}</small>`:''),html:1},{h:'الأساسي',v:r=>r.basic,n:1},{h:'الحسم',v:r=>r.deduction,n:1},{h:'الإضافي',v:r=>r.ot,n:1},{h:'المستحق',v:r=>r.due,n:1},{h:'المدفوع',v:r=>r.paid,n:1},{h:'طريقة الدفع',v:r=>Object.keys(r.pay||{}).map(k=>k.replace('حساب ','').replace(' - المؤسسة','')).join('، ')},{h:'المتبقي',v:r=>r.left,n:1},{h:'الاستحقاق',v:r=>payDayOf(r.name)?'يوم '+payDayOf(r.name):'—'},{h:'الحالة',v:r=>stTag(r.left>0&&lateSalaries().some(x=>x.id===r.id)?'متأخر':r.status),html:1}],P,
   {key:'payroll',foot:['الإجمالي',sm('basic'),sm('deduction'),sm('ot'),sm('due'),sm('paid'),null,sm('left'),null]})}</div></div>`;
};
V.docs=()=>{
  const t=tabState.docs;const P=S.permits.map(p=>({...p,...docStatus(p.end)}));
  const E=S.empDocs.map(e=>{const ds=[['الجواز',e.passport],['الإقامة',e.iqamaEnd],['رخصة العمل',e.workPermit],['التأمين الطبي',e.medical],['الشهادة الصحية',e.health]].map(([k,d])=>({k,...docStatus(d)})).filter(x=>x.days!=null);
    const near=ds.sort((a,b)=>a.days-b.days)[0];return {...e,near,exp:ds.filter(x=>x.days<0).map(x=>x.k).join('، ')}});
  const cnt=l=>P.filter(p=>p.lvl===l).length;
  const sd=s=>tag(s.st,{exp:'bad',urg:'bad',soon:'warn',ok:'ok'}[s.lvl]);
  return `<div class="ph"><div><h2>التصاريح والوثائق</h2><p>تنبيه قبل 90 يوماً، وتجديد فوري قبل 30 يوماً من الانتهاء.</p></div><button class="btn pri" data-act="${t==='permits'?'addPm':'addEd'}"><svg class="i"><use href="#i-plus"/></svg>${t==='permits'?'إضافة تصريح':'إضافة موظف'}</button></div>
  <div class="kpis">${[['إجمالي التصاريح',P.length,''],['منتهية',cnt('exp'),'bad'],['تجديد فوري',cnt('urg'),'bad'],['تنبيه أقل من 3 أشهر',cnt('soon'),''],['سجلات الموظفين',E.length,'']].map(([a,b,c])=>`<div class="kpi ${b&&c?c:''}"><span>${a}</span><b class="n">${b}</b></div>`).join('')}</div>
  <div class="tabs" role="tablist"><button role="tab" data-docs="permits" aria-selected="${t==='permits'}">تصاريح المنشأة</button><button role="tab" data-docs="emp" aria-selected="${t==='emp'}">وثائق الموظفين</button></div>
  <div class="card">${t==='permits'?table([{h:'نوع التصريح',v:r=>r.type},{h:'المنشأة / الفرع',v:r=>r.entity},{h:'رقم الوثيقة',v:r=>`<span class="n">${esc(r.number)}</span>`,html:1},{h:'البداية',v:r=>r.start},{h:'الانتهاء',v:r=>r.end},{h:'الأيام المتبقية',v:r=>r.days,n:1},{h:'الحالة',v:r=>sd(r),html:1}],P.sort((a,b)=>(a.days??1e9)-(b.days??1e9)),{key:'permits'})
  :table([{h:'الموظف',v:r=>r.name},{h:'الجنسية',v:r=>r.nationality},{h:'رقم الإقامة',v:r=>`<span class="n">${esc(r.iqama)}</span>`,html:1},{h:'المسمى',v:r=>r.title},{h:'الفرع',v:r=>r.branch},{h:'أقرب استحقاق',v:r=>r.near?`${esc(r.near.k)} — <span class="n">${r.near.days}</span> يوم`:'—',html:1},{h:'الحالة',v:r=>r.near?sd(r.near):'',html:1},{h:'المنتهية',v:r=>r.exp}],E,{key:'empDocs'})}</div>`;
};
V.report=()=>{
  const R=report(S);const funds=R.creds.filter(c=>c.type==='صناديق التشغيل');const today=new Date().toISOString().slice(0,10);
  return `<div class="ph"><div><h2>التقرير المالي الشهري</h2><p>يُحدَّث تلقائياً من جميع السجلات.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير PDF</button><button class="btn" data-act="xlsx"><svg class="i"><use href="#i-dl"/></svg>تصدير Excel</button></div></div>
  <div class="stmt"><div class="sh"><img src="${$('#splash img').src}" alt=""><div><h3>حلويات روشان — التقرير المالي</h3><p>الفترة: ${mName()} · أُعدّ في ${today}</p></div><div class="sp"><small>${R.net>=0?'صافي ربح الفترة':'صافي خسارة الفترة'}</small><b class="n">${fm(R.net)} ر.س</b></div></div><div class="sb">
  <h4>ملخص الفترة</h4>${table([{h:'البند',v:r=>r[0]},{h:'المبلغ',v:r=>r[1],n:1}],[['إجمالي الإيرادات (مبيعات الفرعين)',R.revenue],['إجمالي المدفوعات (مصروفات ورواتب وسداد التزامات)',R.outflow],[R.net>=0?'صافي ربح الفترة':'صافي خسارة الفترة',R.net],['المستحقات القائمة',R.owed.total],['المتبقي مع المستودع',R.wh.left]])}
  <h4>أداء الفروع</h4>${table([{h:'الفرع',v:r=>r.name},{h:'النقد',v:r=>r.cash,n:1},{h:'الحسابات البنكية',v:r=>r.trT,n:1},{h:'مدى',v:r=>r.madaT,n:1},{h:'الإجمالي',v:r=>r.total,n:1},{h:'الحصة',v:r=>fm(R.revenue?r.total/R.revenue*100:0,1)+'%'}],R.br,{foot:['الإجمالي',R.br.reduce((s,b)=>s+b.cash,0),R.br.reduce((s,b)=>s+b.trT,0),R.br.reduce((s,b)=>s+b.madaT,0),R.revenue,'100%']})}
  <h4>المصروفات والالتزامات المسددة</h4>${table([{h:'البند',v:r=>r.k},{h:'مبلغ الالتزام',v:r=>r.due,n:1},{h:'مبلغ السداد',v:r=>r.paid,n:1},{h:'المتبقي غير المسدد',v:r=>rem(r),n:1},{h:'المسدد فعلياً ✓',v:r=>r.done??r.paid,n:1}],R.lines,{foot:['الإجمالي',...['due','paid'].map(k=>R.lines.reduce((s,r)=>s+r[k],0)),R.lines.reduce((s,r)=>s+rem(r),0),R.lines.reduce((s,r)=>s+(r.done??r.paid),0)]})}
  <h4>حركة السيولة حسب مصدر التحصيل والدفع</h4>${table([{h:'المصدر',v:r=>r.src},{h:'الإيرادات',v:r=>r.inc,n:1},{h:'المدفوع',v:r=>r.out,n:1},{h:'المتاح',v:r=>r.left,n:1}],R.liq,{foot:['الإجمالي',R.revenue,R.outflow,R.net]})}
  <h4>الالتزامات والمستحقات</h4>${table([{h:'النوع',v:r=>r[0]},{h:'المبلغ القائم',v:r=>r[1],n:1},{h:'الحالة',v:r=>stTag(r[1]?'قائم':'مسدد'),html:1}],[['ديون والتزامات قائمة',R.owed.debts],['رواتب غير مسددة',R.owed.salaries],['مصروفات مرحّلة',R.owed.carried]],{foot:['الإجمالي',R.owed.total,null]})}
  <h4>مديونية الشركاء</h4>${table([{h:'الشريك',v:r=>r[0]},{h:'المديونية',v:r=>r[1].amount,n:1},{h:'المسدد',v:r=>r[1].paid,n:1},{h:'المتبقي',v:r=>(r[1].amount-r[1].paid),n:1}],Object.entries(R.partners))}
  ${funds.length?`<h4>صناديق خطة الأمان للمحل</h4>${table([{h:'الصندوق',v:r=>r.name},{h:'قيمة الصندوق',v:r=>r.commit,n:1},{h:'المسدد',v:r=>r.paid,n:1},{h:'المتبقي',v:r=>r.left,n:1},{h:'الحالة',v:r=>stTag(r.status),html:1}],funds)}`:''}
  </div></div>`;
};
/*SETUP*/

/* ---------- export ---------- */

V.brexp=()=>{
  const rows=S.days.filter(d=>myBranches().includes(d.branch)).map(d=>({...d,day:dayOfRow(d),wh:Number(d.wh)||0,gas:Number(d.gas)||0,fuel:Number(d.fuel)||0,other:Number(d.other)||0})).map(r=>({...r,tot:r.wh+r.gas+r.fuel+r.other})).filter(r=>r.tot>0).sort((a,b)=>b.day-a.day);
  const sm=k=>rows.reduce((a,r)=>a+r[k],0);const byDay={};rows.forEach(r=>(byDay[r.day]=byDay[r.day]||[]).push(r));
  const bs=myBranches();const perB=bs.map(b=>({b,v:rows.filter(r=>r.branch===b).reduce((a,r)=>a+r.tot,0)}));
  const card=r=>`<button type="button" class="wcard" data-slip="${esc(r.branch)}|${r.day}"><div class="wtop"><span class="wav" style="--h:${[...r.branch].reduce((h,c)=>h+c.charCodeAt(0),0)%360}">${esc(r.branch.trim()[0])}</span><div class="wname"><b>فرع ${esc(r.branch)}</b><small>${[['مستودع',r.wh],['غاز',r.gas],['بنزين',r.fuel],['أخرى',r.other]].filter(x=>x[1]).map(x=>x[0]+' '+fm(x[1])).join(' · ')}</small></div><b class="wamt n">${fm(r.tot)}<small> ر.س</small></b></div>${r.otherNote?`<div class="wfoot"><span class="wnote">${esc(r.otherNote)}</span></div>`:''}</button>`;
  return `<div class="ph"><div><h2>مصروفات الفروع اليومية</h2><p>المصروف من نقد الفرع يتسجّل من اليومية تلقائياً (مستودع، غاز، بنزين، أخرى). اضغط أي بطاقة تفتح يوميتها.</p></div>${can('daily')?'<a class="btn pri" href="#daily"><svg class="i"><use href="#i-plus"/></svg>يومية جديدة</a>':''}</div>
  <div class="kpis">${kpi('إجمالي مصروفات الفروع',sm('tot'),perB.map(x=>esc(x.b)+' '+fm(x.v)).join(' · '),'main')}${kpi('للمستودع',sm('wh'))}${kpi('الغاز',sm('gas'))}${kpi('البنزين',sm('fuel'))}${kpi('أخرى',sm('other'))}</div>
  ${rows.length?Object.keys(byDay).sort((a,b)=>b-a).map(d=>`<div class="wday"><h4><span>${dayInfo(Number(d))}</span><b class="n">${fm(byDay[d].reduce((a,r)=>a+r.tot,0))} ر.س</b></h4><div class="wgrid">${byDay[d].map(card).join('')}</div></div>`).join(''):'<div class="empty card">لا توجد مصروفات فروع في هذا الشهر</div>'}`;
};


/* ===== payment widget: one tap for a single source, or split across several ===== */
function payWidget(fd,val){let p={};try{p=JSON.parse(val||'{}')}catch(e){}const ent=Object.entries(p).filter(([,v])=>Number(v));
  const mode=ent.length>1?'split':ent.length===1?ent[0][0]:'';
  return `<div class="pwk" data-pw data-srcs='${esc(JSON.stringify(fd.srcs))}'><input type="hidden" data-k="${fd.k}" value='${esc(JSON.stringify(p))}'>
   <div class="pwc" role="group" aria-label="طريقة الدفع"><button type="button" data-pm="" aria-pressed="${!mode}">لم يُدفع</button>${fd.srcs.map(s=>`<button type="button" data-pm="${esc(s)}" aria-pressed="${mode===s}">${esc(payShort(s))}</button>`).join('')}<button type="button" data-pm="split" aria-pressed="${mode==='split'}">✂ تقسيم</button></div>
   <div class="pwb"></div><div class="pwsum"></div></div>`}
const payShort=s=>{const l=payLabel(s);return l.replace(/^تحويل — /,'')};
function pwState(w){return JSON.parse(w.querySelector('[data-k]').value||'{}')}
function pwSet(w,p){w.querySelector('[data-k]').value=JSON.stringify(p);pwSum(w)}
function pwDue(){const g=k=>Number(($('#f_'+k)||{}).value)||0;const w=$('#f_workDays');return payrollRow({basic:g('basic'),deduction:g('deduction'),otDays:g('otDays'),workDays:w&&w.value!==''?Number(w.value):null,pay:{}}).due}
function pwRender(w){const srcs=JSON.parse(w.dataset.srcs),p=pwState(w),mode=w.dataset.mode;const b=w.querySelector('.pwb');
  if(!mode){b.innerHTML='';}
  else if(mode!=='split'){b.innerHTML=`<label class="pwone"><span>المبلغ من ${esc(payLabel(mode))}</span><input type="number" inputmode="decimal" step="any" data-pwa="${esc(mode)}" value="${p[mode]??''}"></label>`}
  else{const rows=Object.keys(p).length?Object.entries(p):[[srcs[0],'']];
    b.innerHTML=rows.map(([s,v])=>`<div class="pwr"><select data-pws>${srcs.map(x=>`<option value="${esc(x)}" ${x===s?'selected':''}>${esc(payLabel(x))}</option>`).join('')}</select><input type="number" inputmode="decimal" step="any" placeholder="0" data-pwv value="${v}"><button type="button" class="pwx" data-pwx aria-label="حذف">✕</button></div>`).join('')+
      (rows.length<srcs.length?`<button type="button" class="pwadd" data-pwadd>+ إضافة مصدر</button>`:'')}
  pwSum(w)}
function pwRead(w){const m=w.dataset.mode;const p={};if(m==='split')w.querySelectorAll('.pwr').forEach(r=>{const s=r.querySelector('[data-pws]').value,v=Number(r.querySelector('[data-pwv]').value)||0;if(s)p[s]=(p[s]||0)+v});
  else if(m){const i=w.querySelector('[data-pwa]');p[m]=Number(i&&i.value)||0}pwSet(w,p)}
function pwSum(w){const due=pwDue(),p=pwState(w),paid=Object.values(p).reduce((a,v)=>a+(Number(v)||0),0),pct=due>0?Math.min(100,paid/due*100):0,left=due-paid;
  w.querySelector('.pwsum').innerHTML=`<div class="pwbar"><i style="width:${pct}%"></i></div><div class="pwnums"><span>المستحق<b class="n">${fm(due)}</b></span><span>المدفوع<b class="n">${fm(paid)}</b></span><span class="${left>0.009?'bad':'ok'}">${left>0.009?'المتبقي':left<-0.009?'زيادة':'الحالة'}<b class="n">${Math.abs(left)>0.009?fm(Math.abs(left)):'مسدد ✓'}</b></span></div>`}
document.addEventListener('click',e=>{const w=e.target.closest('[data-pw]');if(!w)return;
  const m=e.target.closest('[data-pm]');if(m){const v=m.dataset.pm,prev=pwState(w),tot=Object.values(prev).reduce((a,x)=>a+(Number(x)||0),0);w.dataset.mode=v;
    w.querySelectorAll('[data-pm]').forEach(b=>b.setAttribute('aria-pressed',b===m));
    if(!v)pwSet(w,{});else if(v==='split'){if(!Object.keys(prev).length)pwSet(w,{})}else pwSet(w,{[v]:tot||pwDue()||''});pwRender(w);const f=w.querySelector('input[type=number],input[data-num]');f&&f.focus();return}
  if(e.target.closest('[data-pwadd]')){const srcs=JSON.parse(w.dataset.srcs),p=pwState(w);const used=new Set([...w.querySelectorAll('[data-pws]')].map(x=>x.value));const s=srcs.find(x=>!used.has(x));if(s){p[s]=p[s]||0;pwRead(w);const q=pwState(w);q[s]=0;pwSet(w,q);pwRender(w)}return}
  if(e.target.closest('[data-pwx]')){e.target.closest('.pwr').remove();pwRead(w);if(!w.querySelector('.pwr'))pwRender(w);return}});
document.addEventListener('input',e=>{const w=e.target.closest('[data-pw]');if(w){pwRead(w);return}if(e.target.closest('#mf')){const x=$('#mf [data-pw]');if(x)pwSum(x)}});
document.addEventListener('change',e=>{const w=e.target.closest('[data-pw]');if(w)pwRead(w)});
/* init when a form with the widget opens */
new MutationObserver(()=>{const w=document.querySelector('#mf [data-pw]:not([data-init])');if(!w)return;w.dataset.init=1;const p=pwState(w),k=Object.keys(p).filter(x=>Number(p[x]));w.dataset.mode=k.length>1?'split':k[0]||'';pwRender(w)}).observe(document.getElementById('ovl'),{childList:true});

/* payroll: picking an employee fills the basic salary from the staff database */
document.addEventListener('change',e=>{if(e.target.id!=='f_name'||!$('#f_workDays'))return;const st=(A.staff||[]).find(s=>s.name===e.target.value);if(st){$('#f_basic').value=st.basic||'';const w=$('#f_workDays');if(!w.value)w.value=30}const x=$('#mf [data-pw]');if(x)pwSum(x)});
