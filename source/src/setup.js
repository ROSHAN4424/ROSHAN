/* ================= settings (tabs) ================= */
tabState.set='org';
/* --- list metadata: where each dropdown is used, how to count & rename --- */
const LM={
 salesBranches:{n:'فروع المبيعات',d:'الفروع اللي لها يومية وإيرادات.',use:[['days','branch'],['partnerDebts','branch']],also:['branches','origins']},
 branches:{n:'كل الفروع والجهات',d:'تظهر في التصاريح ووثائق الموظفين ووارد المستودع.',use:[['permits','entity'],['empDocs','branch'],['whIn','from']]},
 paySources:{n:'مصادر الدفع',d:'من وين ينصرف المبلغ: في المصروفات والمستودع والرواتب والديون.',use:[['expenses','source'],['warehouse','source'],['debtMoves','source'],['whIn','method'],['payroll','pay*']],lock:['النقد','المدى']},
 bankAccounts:{n:'الحسابات البنكية في اليومية',d:'تظهر في قسم «توزيع الكاش» داخل اليومية.',use:[['days','bank*']],sync:'paySources'},
 spenders:{n:'جهات الصرف (الأشخاص)',d:'الشخص اللي صرف المبلغ.',use:[['days','spender'],['warehouse','spender'],['expenses','spender']]},
 expenseItems:{n:'بنود المصروفات التشغيلية',d:'أسماء البنود في المصروفات التشغيلية.',use:[['expenses','item']],lock:['المستودع']},
 warehouseItems:{n:'جهات صرف المستودع',d:'الموردين والمحلات اللي يشتري منها المستودع.',use:[['warehouse','item']]},
 otherNotes:{n:'توضيح «مصروفات أخرى»',d:'اختيارات سريعة لخانة التوضيح في اليومية.',use:[['days','otherNote']]},
 employees:{n:'أسماء الموظفين',d:'في الرواتب ووثائق الموظفين.',use:[['payroll','name'],['empDocs','name']]},
 jobTitles:{n:'المسميات الوظيفية',d:'في وثائق الموظفين.',use:[['empDocs','title']]},
 nationalities:{n:'الجنسيات',d:'في وثائق الموظفين.',use:[['empDocs','nationality']]},
 partners:{n:'الشركاء / المديونون',d:'في ديون الشركاء من النقد.',use:[['partnerDebts','name']]},
 creditorTypes:{n:'أنواع الدائنين',d:'تصنيف الموردين والجهات الدائنة.',use:[['creditors','type']]},
 fundReasons:{n:'أسباب السحب من الصناديق',d:'الأسباب المسموحة عند السحب من صناديق الدعم.',use:[['fundMoves','reason']]},
 permitTypes:{n:'أنواع التصاريح والرخص',d:'في متابعة التصاريح.',use:[['permits','type']]},
};
const ROLE=u=>u.role==='admin'?'مدير (أدمن)':u.role==='driver'?'سائق':u.role==='wh'?'أمين مستودع':u.role==='partner'?'شريك':'كاشير';
const ROLE_PRESET={wh:['spend'],entry:['daily'],driver:['drvme']};
const CATS=[
 ['org','المنشأة','i-set'],['brand','هوية البرنامج','i-rp'],['feat','الميزات','i-set'],['branches','الفروع والحسابات','i-br',['salesBranches','branches','paySources','bankAccounts']],
 ['exp','المصروفات والمستودع','i-wh',['expenseItems','warehouseItems','otherNotes']],['emp','الموظفون والشركاء','i-pr',['employees','jobTitles','nationalities','partners']],
 ['debt','الديون والصناديق والتصاريح','i-doc',['creditorTypes','fundReasons','permitTypes']],['users','المستخدمون والصلاحيات','i-pr'],['audit','سجل التعديلات','i-arch'],['backup','النسخ والتصدير','i-dl'],['security','الأمان','i-key']];
function listUse(k,val){let n=0;for(const [key,f] of LM[k].use){for(const r of (A[key]||[])){
  if(f==='pay*'){if(r.pay&&r.pay[val])n++}else if(f==='bank*'){if(r.bank&&r.bank[val])n++}else if(r[f]===val)n++}}return n}
function listRename(k,from,to){const touched=new Set();for(const [key,f] of LM[k].use){for(const r of (A[key]||[])){
  if(f==='pay*'||f==='bank*'){const o=r[f==='pay*'?'pay':'bank'];if(o&&from in o){o[to]=(o[to]||0)+o[from];delete o[from];touched.add(key)}}
  else if(r[f]===from){r[f]=to;touched.add(key)}}}return [...touched]}
const short2=x=>k=>k==='paySources'||k==='bankAccounts'?payLabel(x):x;
function listCard(k){
  const m=LM[k],items=L(k),q=(tabState.lq||{})[k]||'';const shown=q?items.filter(x=>x.includes(q)):items;
  return `<div class="lcd" id="lc_${k}"><div class="lch"><div><b>${m.n}</b><small>${m.d}</small></div><span class="lcn">${items.length}</span></div>
   <form class="ladd" data-ladd="${k}"><input placeholder="أضف عنصر… (تقدر تلصق أكثر من سطر)" aria-label="إضافة إلى ${m.n}"><button class="btn pri sm" type="submit"><svg class="i"><use href="#i-plus"/></svg>إضافة</button></form>
   ${items.length>8?`<input class="lsrch" data-lsq="${k}" placeholder="بحث في القائمة…" value="${esc(q)}">`:''}
   <ul class="lchips">${shown.map(x=>{const i=items.indexOf(x),u=listUse(k,x),lk=(m.lock||[]).includes(x);
     return `<li><span class="lt">${esc(k==='paySources'||k==='bankAccounts'?payLabel(x):x)}${u?`<em title="مستخدم في ${u} سجل">${u}</em>`:''}${lk?'<em class="lock" title="أساسي">🔒</em>':''}</span>
      <span class="la">${q?'':`<button type="button" data-lmv="${k}|${i}|-1" aria-label="تحريك لأعلى" ${i===0?'disabled':''}>↑</button><button type="button" data-lmv="${k}|${i}|1" aria-label="تحريك لأسفل" ${i===items.length-1?'disabled':''}>↓</button>`}
      ${lk?'':`<button type="button" data-lrn="${k}|${i}" aria-label="تعديل">✎</button><button type="button" class="ldel" data-ldl="${k}|${i}" aria-label="حذف">✕</button>`}</span></li>`}).join('')||`<li class="lempty">${q?'لا نتائج':'القائمة فاضية — أضف أول عنصر'}</li>`}</ul></div>`;
}
function chipCard(k){
  const m=LM[k],items=L(k);
  return `<div class="ccd"><div class="cch"><b>${m.n}</b><span class="lcn">${items.length}</span></div>
   <div class="cchips">${items.map((x,i)=>`<span class="cchip"><button type="button" class="cl" data-lrn="${k}|${i}">${esc(x)}${listUse(k,x)?`<em>${listUse(k,x)}</em>`:''}</button><button type="button" class="cx" data-ldl="${k}|${i}" aria-label="حذف">✕</button></span>`).join('')||'<span class="cempty">فاضية</span>'}</div>
   <form class="ladd mini" data-ladd="${k}"><input placeholder="إضافة ${m.n}…" aria-label="إضافة إلى ${m.n}"><button class="btn sm" type="submit" aria-label="إضافة"><svg class="i"><use href="#i-plus"/></svg></button></form></div>`;
}
function itemRows(k,amt,cnt,ph,icon){
  const items=L(k),m=LM[k],q=(tabState.lq||{})[k]||'';const lock=m.lock||[];
  const rows=items.map((x,i)=>({x,i,a:amt(x),c:cnt(x)})).filter(r=>!q||r.x.includes(q)).sort((a,b)=>b.a-a.a||b.c-a.c);
  return `${items.length>8?`<div class="pad" style="padding-bottom:0"><input class="lsrch" data-lsq="${k}" placeholder="بحث…" value="${esc(q)}"></div>`:''}
   <div class="srows">${rows.map(r=>`<div class="srow"><span class="oav ic">${icon}</span><span class="sm1"><b>${esc(r.x)}${lock.includes(r.x)?' 🔒':''}</b><span class="stags">${r.a?tag(fm(r.a)+' ر.س '+mName(),'p'):''}${r.c?tag(r.c+' سجل',''):tag('ما استُخدم بعد','')}</span></span>${lock.includes(r.x)?'':`<span class="la"><button type="button" data-lrn="${k}|${r.i}" aria-label="تعديل">✎</button><button type="button" class="ldel" data-ldl="${k}|${r.i}" aria-label="حذف">✕</button></span>`}</div>`).join('')||`<div class="empty">${q?'لا نتائج':'فاضية — أضف أول عنصر'}</div>`}</div>
   <form class="ladd mini pad" data-ladd="${k}"><input placeholder="${ph}" aria-label="${ph}"><button class="btn sm pri" type="submit"><svg class="i"><use href="#i-plus"/></svg>إضافة</button></form>`;
}
function expSettings(){
  const inM=r=>String(r.date||'').startsWith(VM);
  const eAmt=x=>A.expenses.filter(e=>e.item===x&&inM(e)).reduce((a,e)=>a+(Number(e.paid)||0),0),eCnt=x=>A.expenses.filter(e=>e.item===x).length;
  const wAmt=x=>A.warehouse.filter(w=>w.item===x&&inM(w)).reduce((a,w)=>a+(Number(w.amount)||0),0),wCnt=x=>A.warehouse.filter(w=>w.item===x).length;
  const eTot=L('expenseItems').reduce((a,x)=>a+eAmt(x),0),wTot=L('warehouseItems').reduce((a,x)=>a+wAmt(x),0);
  return `<div class="scard"><header><div><h3>بنود المصروفات الثابتة</h3><small>${L('expenseItems').length} بند · صرف ${esc(mName())}: ${fm(eTot)} ر.س</small></div></header>
   ${itemRows('expenseItems',eAmt,eCnt,'بند جديد… (إيجار، كهرباء، اشتراك)','🧾')}</div>
  <div class="scard"><header><div><h3>موردين ومحلات المستودع</h3><small>${L('warehouseItems').length} جهة · مشتريات ${esc(mName())}: ${fm(wTot)} ر.س</small></div></header>
   ${itemRows('warehouseItems',wAmt,wCnt,'مورد أو محل جديد…','🏪')}</div>
  <div class="ccgrid">${chipCard('otherNotes')}</div>`;
}
const sdi=(k,v,c)=>v==null||v===''?'':`<div><dt>${esc(k)}</dt><dd class="${c||''}">${v}</dd></div>`;
function staffInfo(s){const st={active:'على رأس العمل',leave:'إجازة',inactive:'غير نشط'}[stStatus(s)];const dd=d=>{if(!d)return '';const x=docStatus(d);return esc(d)+` <em class="dst ${x.lvl}">${x.st}${x.days!=null&&x.days>=0?' · '+x.days+' يوم':''}</em>`};
  const docs=[['انتهاء الإقامة','iqamaEnd'],['رخصة العمل','workPermitEnd'],['الشهادة الصحية','healthEnd'],['التأمين الطبي','insuranceEnd'],['الجواز','passportEnd'],['العقد','contractEnd']];
  return `<div class="sinfo"><dl>${sdi('الحالة',esc(st))}${sdi('الراتب الأساسي',fm(s.basic)+' ر.س')}${sdi('يوم الاستحقاق',s.payDay?'يوم '+esc(s.payDay):'')}${sdi('المسمى الوظيفي',esc(s.title||''))}${sdi('الفرع',esc(s.branch||''))}${sdi('الجنسية',esc(s.nationality||''))}${sdi('الجوال',s.phone?`<a href="tel:${esc(s.phone)}" dir="ltr">${esc(s.phone)}</a>`:'')}${sdi('تاريخ التعيين',esc(s.start||''))}${sdi('رقم الإقامة / الهوية',s.iqamaNo?`<span dir="ltr">${esc(s.iqamaNo)}</span>`:'')}
   ${stStatus(s)==='leave'?sdi('الإجازة',esc([s.leaveStart,s.leaveEnd].filter(Boolean).join(' ← '))+(s.returnDate?' · المباشرة '+esc(s.returnDate):'')):''}${docs.map(([l,k])=>sdi(l,dd(s[k]))).join('')}${sdi('ملاحظة',esc(s.note||''))}</dl>
   <div class="sacts"><button type="button" class="btn sm pri" data-staff="${esc(s.id)}">✎ تعديل</button></div></div>`}
function empSettings(){
  const st=(A.staff||[]).slice().sort((a,b)=>(stStatus(a)==='inactive')-(stStatus(b)==='inactive')||String(a.name).localeCompare(b.name,'ar'));
  const docOf=n=>(A.empDocs||[]).find(e=>String(e.name).trim()===String(n).trim());
  const docSt=n=>{const e=docOf(n);if(!e)return '';const ds=[e.iqamaEnd,e.workPermit,e.health,e.medical,e.passport].map(docStatus).filter(d=>d.days!=null);const mn=Math.min(...ds.map(d=>d.days));return isFinite(mn)?(mn<0?tag('وثيقة منتهية','bad'):mn<=60?tag('وثيقة تنتهي قريب','warn'):tag('الوثائق سارية','ok')):''};
  const owed=partnerOwed();const owners={};{const yms=new Set([...Object.keys(ARCH.months||{}),...(A.owners||[]).map(x=>x.ym)]);yms.forEach(ym=>{const o=monthOwner(ym);if(o)owners[o]=(owners[o]||0)+1})}
  const P=L('partners');const tot=st.filter(isWorking).reduce((a,s)=>a+(Number(s.basic)||0),0);
  return `<div class="scard"><header><div><h3>الموظفين</h3><small>${st.filter(s=>stStatus(s)==='active').length} على رأس العمل${st.filter(s=>stStatus(s)==='leave').length?' · '+st.filter(s=>stStatus(s)==='leave').length+' إجازة':''} · رواتب ${fm(tot)} ر.س شهرياً</small></div><button class="btn sm pri" data-act="addStaff"><svg class="i"><use href="#i-plus"/></svg>موظف</button></header>
   ${st.length?`<div class="srows">${st.map(s=>`<details class="sdet ${stStatus(s)==='inactive'?'off':''}"><summary class="srow"><span class="oav">${esc(String(s.name).trim().slice(0,2))}</span><span class="sm1"><b>${esc(s.name)}</b><small>${esc([s.title,s.branch].filter(Boolean).join(' · ')||'—')}</small><span class="stags">${staffTag(s)}${docSt(s.name)}</span></span><b class="n sm2">${fm(s.basic)}<small> ر.س</small></b><span class="sch">‹</span></summary>${staffInfo(s)}</details>`).join('')}</div>`:'<div class="empty">ما فيه موظفين — اضغط «موظف» لإضافة أول واحد</div>'}
  </div>
  <div class="scard"><header><div><h3>الشركاء</h3><small>يظهرون في ديون الشركاء والمسؤول عن الشهر</small></div></header>
   <div class="srows">${P.map((n,i)=>`<details class="sdet"><summary class="srow"><span class="oav">${esc(n.trim().slice(0,2))}</span><span class="sm1"><b>${esc(n)}</b><span class="stags">${owed[n]?tag('عليه '+fm(owed[n])+' ر.س','bad'):tag('ما عليه شي','ok')}</span></span><span class="sch">‹</span></summary>
     <div class="sinfo"><dl>${sdi('المديونية الحالية',owed[n]?fm(owed[n])+' ر.س':'ما عليه شي')}${sdi('مسؤول عن',owners[n]?owners[n]+' شهر':'—')}${sdi('الأشهر',Object.keys(Object.fromEntries([...new Set([...Object.keys(ARCH.months||{}),...(A.owners||[]).map(x=>x.ym)])].filter(ym=>monthOwner(ym)===n).map(ym=>[ymName(ym),1]))).join('، ')||'—')}</dl>
     <div class="sacts">${owed[n]?'<a class="btn sm" href="#pdebts">ديون الشركاء</a>':''}<button type="button" class="btn sm" data-lrn="partners|${i}">✎ تعديل الاسم</button><button type="button" class="btn sm del" data-ldl="partners|${i}">✕ حذف</button></div></div></details>`).join('')||'<div class="empty">ما فيه شركاء</div>'}</div>
   <form class="ladd mini pad" data-ladd="partners"><input placeholder="اسم شريك جديد…" aria-label="إضافة شريك"><button class="btn sm pri" type="submit"><svg class="i"><use href="#i-plus"/></svg>إضافة</button></form>
  </div>
`;
}
V.setup=()=>{
  const t=CATS.some(c=>c[0]===tabState.set)?tabState.set:'org';const cat=CATS.find(c=>c[0]===t);
  let body='';
  if(cat[3])body=t==='emp'?empSettings():t==='exp'?expSettings():`<div class="lgrid">${cat[3].map(listCard).join('')}</div>`;
  if(t==='feat')body=isAdmin()?featPane():'<div class="card"><div class="bd">الميزات يغيّرها المدير فقط.</div></div>';
  if(t==='brand')body=isAdmin()?brandPane():'<div class="card"><div class="bd">هوية البرنامج يغيّرها المدير فقط.</div></div>';
  if(t==='org')body=`<div class="card"><header><h3>بيانات المنشأة</h3></header><div class="bd sform">
     <div class="fl"><label for="shop">اسم المنشأة</label><input id="shop" value="${esc(A.shop)}"></div>
     <div class="fl"><label for="bzLegal">اسم المكلف (كما في شهادة الضريبة)</label><input id="bzLegal" value="${esc((A.biz||{}).legal||'')}"></div>
     <div class="fl"><label for="bzVat">الرقم الضريبي (15 رقم)</label><input id="bzVat" dir="ltr" inputmode="numeric" maxlength="15" value="${esc((A.biz||{}).vat||'')}" placeholder="3xxxxxxxxxxxxx3"></div>
     <div class="fl"><label for="bzCr">رقم السجل التجاري</label><input id="bzCr" dir="ltr" inputmode="numeric" value="${esc((A.biz||{}).cr||'')}"></div>
     <div class="fl"><label for="bzRate">نسبة ضريبة القيمة المضافة %</label><input id="bzRate" inputmode="decimal" value="${esc((A.biz||{}).rate??15)}"></div>
     <div class="fl"><label for="bzAddr">العنوان</label><input id="bzAddr" value="${esc((A.biz||{}).addr||'')}"></div>
     <div class="fl"><label for="bzVatFrom">تاريخ نفاذ التسجيل في الضريبة</label><input id="bzVatFrom" type="date" value="${esc((A.biz||{}).vatFrom||'')}"></div>
     <div class="fl"><label for="bzCrMain">سجل المنشأة الرئيسي (في شهادة الضريبة)</label><input id="bzCrMain" dir="ltr" inputmode="numeric" value="${esc((A.biz||{}).crMain||'')}"></div>
     <div class="fl"><label for="bzPhone">الجوال</label><input id="bzPhone" dir="ltr" inputmode="tel" value="${esc((A.biz||{}).phone||'')}"></div>
     <button class="btn pri" data-act="saveGen">حفظ</button></div></div>
   <div class="card"><header><h3>رسوم البطاقات (الشبكة)</h3><small>تنخصم تلقائياً من مبيعات البطاقات</small></header><div class="bd">
     <div class="feeg"><b>البطاقة</b><b>النسبة %</b><b>ثابت لكل عملية</b>${(A.cardFees||DEF_FEES).map(x=>`<span>${esc(x.n)}</span><input data-fee="${x.k}|pct" inputmode="decimal" value="${x.pct}"><input data-fee="${x.k}|fix" inputmode="decimal" value="${x.fix}">`).join('')}</div>
     <label class="feevat"><input type="checkbox" id="feeVat" ${(A.biz||{}).feeVat?'checked':''}><span><b>أضف ضريبة 15% على الرسوم</b><small>مثل كشف البنك: الرسوم + ضريبتها تنخصم من مبيعات البطاقات. مقفل = الحساب مثل قبل بالضبط.</small></span></label>
     <button class="btn pri" data-act="saveFees" style="margin-top:10px">حفظ الرسوم</button></div></div>
   <div class="card"><header><h3>طريقة عمل البرنامج</h3></header><div class="bd sp">البرنامج مستمر وما يتصفّر: كل سجل محفوظ بتاريخه، وتتنقل بين الشهور من أعلى الشاشة. أرصدة الموردين والصناديق تنتقل تلقائياً من شهر لشهر. لإقفال شهر وحفظ تقريره استخدم <a href="#archive">أرشيف الشهور</a>.</div></div>`;
  if(t==='audit'){const q=tabState.aq||{};let rows=A.audit.slice().reverse();if(q.u)rows=rows.filter(r=>r.u===q.u);if(q.s)rows=rows.filter(r=>r.s===q.s);const tot=rows.length;rows=rows.slice(0,300);
    const secs=[...new Set(A.audit.map(r=>r.s))],users=[...new Set(A.audit.map(r=>r.u))];
    body=`<div class="card"><header><h3>سجل التعديلات</h3><small>${tot} عملية${tot>300?' — يظهر آخر 300':''}</small></header>
     <div class="tools"><select id="aqU"><option value="">كل المستخدمين</option>${users.map(u=>`<option value="${esc(u)}" ${q.u===u?'selected':''}>${esc(nameOf(u))}</option>`).join('')}</select><select id="aqS"><option value="">كل الأقسام</option>${secs.map(x=>`<option ${q.s===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
     ${rows.length?`<ul class="alog">${rows.map(r=>`<li><span class="ad ${r.a==='حذف'?'bad':r.a==='إضافة'?'ok':''}">${esc(r.a)}</span><div><b>${esc(r.s)}</b> ${esc(r.l)}<small>${esc(r.n||r.u)} · ${esc(new Date(r.t).toLocaleString('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}))}</small></div></li>`).join('')}</ul>`:'<div class="empty">لا توجد عمليات مسجّلة بعد</div>'}</div>`}
  if(t==='users')body=`<div class="card"><header><h3>حسابات البرنامج</h3><small>${USERS.length} حساب</small><button class="btn pri sm" data-act="addUser"><svg class="i"><use href="#i-plus"/></svg>مستخدم جديد</button></header>
    ${USERS.map(u=>`<div class="ucard" data-user="${esc(u.id)}" tabindex="0"><span class="av">${esc((u.name||'?').trim()[0])}</span><div><b>${esc(u.name)}</b> <span class="n" style="color:var(--mute);font-size:13px">@${esc(u.username)}</span>
      <small>${ROLE(u)} · ${u.role==='admin'||!u.branch||u.branch==='all'?'كل الفروع':'فرع '+esc(u.branch)}${u.role==='admin'?'':' · '+(u.role==='partner'?Object.values(u.pp||{}).filter(v=>v>0).length:(u.perms||[]).length)+' أقسام'}</small><span class="uact" data-uact="${esc(String(u.username||'').toLowerCase())}">${FB_ON?'…':''}</span></div>
      ${u.active===false?tag('موقوف','bad'):tag('نشط','ok')}</div>`).join('')}</div>
    <p class="sp">المدير يرى كل شيء ويدير الإعدادات. مدخل البيانات يرى الأقسام المسموحة له فقط، ويمكن حصره على فرع واحد.</p>`;
  if(t==='backup')body=`<div class="card"><header><h3>التصدير والنسخ الاحتياطي</h3></header><div class="bd" style="display:flex;gap:10px;flex-wrap:wrap">
    <button class="btn pri" data-act="xlsx"><svg class="i"><use href="#i-dl"/></svg>تصدير Excel كامل</button><button class="btn" data-act="json">نسخة احتياطية JSON</button>
    <label class="btn">استرجاع نسخة JSON<input type="file" id="imp" accept=".json" hidden></label></div>
    <p class="sp" style="margin:0 18px 16px">الاسترجاع يستبدل كل بيانات البرنامج (عدا الحسابات) بمحتوى الملف. ملفات «الدمج» تضيف فقط وما تحذف شي.</p></div>
    ${fOn('autobk')?`<div class="card"><header><h3>🗄️ النسخ التلقائية على هالجهاز</h3><button type="button" class="btn sm" data-abknow>احفظ نسخة الحين</button></header><div class="wdays" id="abkL"><div><span>…</span></div></div><p class="sp" style="margin:0 18px 16px">كل أسبوع تنحفظ نسخة كاملة تلقائياً على هالجهاز، ويبقى آخر 4. نزّل أي وحدة وترجعها من «استرجاع نسخة JSON».</p></div>${(setTimeout(()=>autoBkPane(),60),'')}`:''}
    <div class="card"><header><h3>استيراد ودمج (بدون حذف)</h3></header><div class="bd" style="display:flex;gap:10px;flex-wrap:wrap"><label class="btn pri">اختر ملف الاستيراد<input type="file" id="impMerge" hidden></label></div>
    <p class="sp" style="margin:0 18px 16px">يضيف من الملف <b>بدون ما يمسح شي</b>: الموظفين والتصاريح والشركات والمصروفات الثابتة، أو ملف شهر كامل (يوميات ومصروفات ورواتب وفواتير). الموجود بنفس الاسم أو نفس اليوم يتركه.</p></div>`;
  if(t==='security'&&FB_ON)body=`<div class="card"><header><h3>استعادة الحساب</h3></header><div class="bd sp">في نسختك ما فيه مفتاح استعادة. لو نسيت كلمة المرور: اضغط «نسيت كلمة المرور؟» في شاشة الدخول ويوصلك رابط على إيميلك — بشرط تربط الإيميل أول من <b>المزيد ← إيميل الاسترجاع</b>.<br><br>كلمات مرور الموظفين تغيّرها أنت من <b>المستخدمون والصلاحيات ← تعديل</b>.</div></div>`;
  else if(t==='security')body=`<div class="card"><header><h3>مفتاح استعادة الأدمن</h3></header><div class="bd"><p class="sp">أنشئ مفتاحاً جديداً إذا ضاع القديم. المفتاح القديم يتوقف عن العمل فوراً.</p>
    <button class="btn" data-act="newKey">إنشاء مفتاح استعادة جديد</button><div id="newKeyOut"></div></div></div>
    <div class="card"><header><h3>ملاحظة</h3></header><div class="bd sp">كلمات المرور تُحفظ مشفّرة. الصلاحيات تتحكم بما يظهر داخل البرنامج؛ أما من يستطيع فتح الصفحة نفسها فيتحدد من زر المشاركة في Claude.</div></div>`;
  return `<div class="ph"><div><h2>الإعدادات</h2><p>${esc(cat[1])}</p></div></div>
  <div class="setwrap ${tabState.setPicked?'picked':''}"><nav class="setnav" aria-label="أقسام الإعدادات">${CATS.filter(([k])=>!OFF_SET.has(k)).map(([k,n,ic,ls])=>`<button type="button" data-set="${k}" aria-current="${t===k}"><svg class="i"><use href="#${ic}"/></svg><span>${n}${ls?`<small>${ls.length} قوائم</small>`:''}</span></button>`).join('')}</nav>
  <div class="setbody"><button class="btn sm setback" data-act="setBack">› رجوع للإعدادات</button>${body}</div></div>`;
};
function listAdd(k,raw){
  const parts=String(raw||'').split(/\n|،|,/).map(x=>x.trim()).filter(Boolean);if(!parts.length)return;
  const cur=L(k).slice(),added=[],dup=[];for(const x of parts){if(cur.includes(x)||added.includes(x))dup.push(x);else added.push(x)}
  if(!added.length){toast('موجود مسبقاً: '+dup.join('، '));return}
  A.lists[k]=[...cur,...added];const sy=LM[k].sync;if(sy)added.forEach(x=>{if(!L(sy).includes(x))A.lists[sy]=[...L(sy),x]});
  (LM[k].also||[]).forEach(a=>added.forEach(x=>{if(!L(a).includes(x))A.lists[a]=[...L(a),x]}));
  audit('إضافة','القوائم',LM[k].n+': '+added.join('، '));
  commit(`أُضيف ${added.length}${dup.length?' · '+dup.length+' مكرر تُجوهل':''}`);
  setTimeout(()=>{const i=document.querySelector(`[data-ladd="${k}"] input`);i&&i.focus()},30);
}
/* merge one partner name into another: every record moves to the kept name, the extra name leaves the list */
function partnerMerge(from,to){const keys=new Set();
  (A.partnerDebts||[]).forEach(r=>{if(r.name===from){r.name=to;keys.add('partnerDebts')}});
  (A.spend||[]).forEach(r=>{if(r.p===from){r.p=to;keys.add('spend')}});
  (A.debtMoves||[]).forEach(r=>['name','p'].forEach(f=>{if(r[f]===from){r[f]=to;keys.add('debtMoves')}}));
  (A.days||[]).forEach(d=>{let t=0;(Array.isArray(d.exps)?d.exps:[]).forEach(e=>{if(e.p===from){e.p=to;t=1}});if(t)keys.add('days')});
  const sh=A.biz&&A.biz.shares;if(sh&&from in sh){if(!(to in sh))sh[to]=sh[from];delete sh[from]}
  Object.values((typeof ARCH!=='undefined'&&ARCH.months)||{}).forEach(m=>{if(m&&m.owner===from)m.owner=to});
  A.lists.partners=L('partners').filter(x=>x!==from);return [...keys]}
function fixPartnerDup(){try{if(!isAdmin())return;const P=L('partners');const F='مهدي';
  const left=P.includes(F)||(A.spend||[]).some(r=>r.p===F)||(A.partnerDebts||[]).some(r=>r.name===F)||(A.debtMoves||[]).some(r=>r.name===F||r.p===F)||(A.days||[]).some(d=>(Array.isArray(d.exps)?d.exps:[]).some(e=>e.p===F));
  if(P.includes('مهدي حمد')&&left){const ks=partnerMerge('مهدي','مهدي حمد');audit('دمج','القوائم','الشركاء: مهدي ← مهدي حمد');commit('تم حذف «مهدي» ونقل سجلاته إلى «مهدي حمد»',...ks)}}catch(e){console.warn(e)}}
async function syncMembersW(){try{if(!FB_ON||!isAdmin())return;const K='roshan-mw-v3-'+((ME&&ME.username)||'');if(localStorage.getItem(K))return;
  for(const u of USERS){if(u.uid&&u.role!=='admin')await fbSyncMember(u)}localStorage.setItem(K,'1')}catch(e){console.warn(e)}}
function listRenameUI(k,i){
  const old=L(k)[i];const u=listUse(k,old);
  openForm({title:'تعديل عنصر',fields:[{k:'v',l:'الاسم',t:'text',req:1,w:1}],row:{v:old},hint:u?`مستخدم في ${u} سجل — التعديل يتحدث في كل السجلات تلقائياً.`:'',
   onSave:o=>{const nv=o.v;if(!nv||nv===old)return;if(L(k).includes(nv)){if(k==='partners'){if(!confirm('«'+nv+'» موجود — ندمج «'+old+'» معه وننقل كل سجلاته؟'))return;const ks=partnerMerge(old,nv);audit('دمج','القوائم','الشركاء: '+old+' ← '+nv);return commit('تم الدمج',...ks)}toast('الاسم موجود مسبقاً');return}
     const arr=L(k).slice();arr[i]=nv;A.lists[k]=arr;const keys=listRename(k,old,nv);
     [LM[k].sync,...(LM[k].also||[])].filter(Boolean).forEach(a=>{const j=L(a).indexOf(old);if(j>=0){const b=L(a).slice();b[j]=nv;A.lists[a]=b}});
     audit('تعديل','القوائم',LM[k].n+': '+old+' ← '+nv);
     commit('تم التعديل'+(keys.length?' في السجلات':''),...keys)}});
}
function userForm(id){
  const u=id?USERS.find(x=>x.id===id):{role:'entry',branch:'all',perms:['daily','branches'],active:true,canDelete:false};if(!u)return;
  const secs=SECTIONS.filter(s=>s[0]!=='setup'&&!OFF.has(s[0]));
  $('#ovl').innerHTML=`<div class="ov" id="ov"><form class="modal" id="uf" novalidate><header><h3>${id?'تعديل مستخدم':'مستخدم جديد'}</h3><button type="button" class="ib" style="display:grid" id="ux" aria-label="إغلاق"><svg class="i"><use href="#i-x"/></svg></button></header>
  <div class="mb">
   <div class="fl"><label for="uName">الاسم *</label><input id="uName" value="${esc(u.name||'')}"></div>
   <div class="fl"><label for="uUser">اسم المستخدم *</label><input id="uUser" dir="ltr" autocapitalize="off" value="${esc(u.username||'')}"></div>
   <div class="fl"><label for="uRole">الصلاحية</label><select id="uRole"><option value="entry" ${u.role!=='admin'&&u.role!=='wh'&&u.role!=='partner'&&u.role!=='driver'?'selected':''}>كاشير (مدخل بيانات)</option><option value="wh" ${u.role==='wh'?'selected':''}>أمين مستودع</option>${window.ROSHAN_DRV?`<option value="driver" ${u.role==='driver'?'selected':''}>سائق (توصيل)</option>`:''}<option value="partner" ${u.role==='partner'?'selected':''}>شريك (صلاحيات تحددها)</option><option value="admin" ${u.role==='admin'?'selected':''}>مدير (أدمن)</option></select></div>
   <div class="fl" id="uBrW"><label for="uBr">الفرع</label><select id="uBr"><option value="all">كل الفروع</option>${L('salesBranches').map(b=>`<option ${u.branch===b?'selected':''}>${esc(b)}</option>`).join('')}</select></div>
   <div class="perm" id="uPerms">${secs.map(([k,n])=>`<label><input type="checkbox" value="${k}" ${(u.perms||[]).includes(k)?'checked':''}>${n}</label>`).join('')}</div>
   <div id="uFeat"></div>
   <div id="uPP"><div class="pph"><b>صلاحيات الشريك</b><small>حدد لكل قسم: مخفي، أو عرض فقط، أو عرض وتعديل</small></div>${P_SECS.map(([k,n,mx])=>{const v=Number((u.pp||{})[k]||0);return `<div class="ppr"><span>${esc(n)}</span><div class="seg ppseg" data-pp="${k}" data-v="${v}">${[[0,'مخفي'],[1,'عرض'],...(mx>1?[[2,'تعديل']]:[])].map(([x,l])=>`<button type="button" data-v="${x}" aria-pressed="${v===x}">${l}</button>`).join('')}</div></div>`}).join('')}<p class="hint">الشركات والثابتة والرواتب والسيارات والضريبة: عرض فقط — تعديلها للمالك.</p></div>
   <div class="perm" id="uFlags"><label><input type="checkbox" id="uDel" ${u.canDelete?'checked':''}>يسمح له بالحذف</label><label><input type="checkbox" id="uAct" ${u.active!==false?'checked':''}>الحساب نشط</label></div>
   <div class="fl w"><label for="uPass">${id?'كلمة مرور جديدة (اتركها فارغة للإبقاء)':'كلمة المرور *'}</label><input id="uPass" type="text" dir="ltr" autocomplete="new-password"></div>
   <div class="hint" id="uErr" hidden style="color:var(--bad)"></div>
  </div><footer><button class="btn pri" type="submit">حفظ</button><button class="btn" type="button" id="uc">إلغاء</button>${id&&id!==ME.id?'<button class="btn del" type="button" id="ud">حذف المستخدم</button>':''}</footer></form></div>`;
  const close=()=>$('#ovl').innerHTML='';$('#ux').onclick=$('#uc').onclick=close;
  const featPaint=r=>{const box=$('#uFeat');const L=FEAT[r];if(!L){box.innerHTML='';box.hidden=true;return}box.hidden=false;const same=r===(u.role==='wh'?'wh':u.role==='entry'||!u.role?'entry':'');
    const on=([k,,,d])=>{const [t,x]=k.split(':');if(t==='p')return same?(u.perms||[]).includes(x):!!d;const f=same?(u.feat||{}):{};return x in f?!!f[x]:!!d};
    box.innerHTML=`<div class="pph"><b>وش يشوف ويتابع ${r==='wh'?'أمين المستودع':'الكاشير'}</b><small>شغّل الأقسام اللي تبيه يشوفها — الباقي يختفي عنده</small></div>`+L.filter(x=>ALLF?x[0].startsWith('f:'):true).map(x=>`<label class="ftr"><span><b>${esc(x[1])}</b><small>${esc(x[2])}</small></span><input type="checkbox" class="sw" data-ft="${x[0]}" ${on(x)?'checked':''}></label>`).join('')};
  const sync=()=>{const r=$('#uRole').value,a=r==='admin',p=r==='partner';$('#uPerms').hidden=a||p||!ALLF;$('#uBrW').hidden=a;$('#uPP').hidden=!p;featPaint(a||p?'':r)};
  document.querySelectorAll('#uPP .ppseg').forEach(sg=>sg.onclick=e=>{const b=e.target.closest('button');if(!b)return;sg.dataset.v=b.dataset.v;sg.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))});$('#uRole').onchange=()=>{const p=ROLE_PRESET[$('#uRole').value];if(p)document.querySelectorAll('#uPerms input').forEach(i=>i.checked=p.includes(i.value));sync()};sync();
  const ud=$('#ud');if(ud)ud.onclick=async()=>{if(!ud.dataset.c){ud.dataset.c=1;ud.textContent='تأكيد الحذف';return}if(FB_ON&&u.uid){try{await DB.doc('members/'+u.uid).delete()}catch(x){}}USERS=USERS.filter(x=>x.id!==id);await saveUsers();close();toast('تم حذف المستخدم');render()};
  $('#uf').onsubmit=async e=>{e.preventDefault();const er=$('#uErr');const name=$('#uName').value.trim(),un=$('#uUser').value.trim(),pw=$('#uPass').value,role=$('#uRole').value;
    const fail=m=>{er.hidden=false;er.textContent=m};
    if(!name||!un)return fail('اكتب الاسم واسم المستخدم');
    if(!/^[A-Za-z0-9._-]{3,}$/.test(un))return fail('اسم المستخدم: حروف إنجليزية وأرقام فقط، 3 أحرف على الأقل');
    let dup=findUser(un);
    if(dup&&dup.id!==id&&FB_ON){/* leftover entry from before a reset: no live login behind it → replace it */
      let live=false;try{live=!!dup.uid&&(await DB.doc('members/'+dup.uid).get()).exists}catch(x){live=true}
      if(!live){USERS=USERS.filter(x=>x.id!==dup.id);dup=null}}
    if(dup&&dup.id!==id)return fail('اسم المستخدم مستخدم مسبقاً لـ «'+(dup.name||dup.username)+'» — اختر اسم ثاني أو عدّل حسابه من القائمة');
    if(FB_ON&&id&&pw&&id!==ME.id&&pw.length<6)return fail('كلمة المرور 6 أحرف على الأقل');
    if(FB_ON&&id&&u.username.toLowerCase()!==un.toLowerCase())return fail('ما يمكن تغيير اسم المستخدم بعد الإنشاء');
    if(FB_ON&&!id&&pw.length<6)return fail('كلمة المرور 6 أحرف على الأقل');
    if(!id&&pw.length<4)return fail('كلمة المرور 4 أحرف على الأقل');if(pw&&pw.length<4)return fail('كلمة المرور 4 أحرف على الأقل');
    if(id===ME.id&&role!=='admin')return fail('لا يمكنك إزالة صلاحية الأدمن عن نفسك');
    if(id===ME.id&&!$('#uAct').checked)return fail('لا يمكنك إيقاف حسابك');
    const o=id?u:{id:uid('u'),created:new Date().toISOString()};
    Object.assign(o,{name,username:un,role,branch:role==='admin'?'all':$('#uBr').value,perms:role==='partner'||role==='admin'?[]:ALLF?[...document.querySelectorAll('#uPerms input:checked')].map(x=>x.value):[...document.querySelectorAll('#uFeat [data-ft^="p:"]:checked')].map(x=>x.dataset.ft.slice(2)),feat:role==='wh'||role==='entry'?Object.fromEntries([...document.querySelectorAll('#uFeat [data-ft^="f:"]')].map(x=>[x.dataset.ft.slice(2),x.checked])):null,pp:role==='partner'?Object.fromEntries([...document.querySelectorAll('#uPP .ppseg')].map(x=>[x.dataset.pp,Number(x.dataset.v)||0])):null,canDelete:role==='admin'||$('#uDel').checked,active:$('#uAct').checked});
    if(FB_ON){
      try{if(!id)o.uid=await fbCreateMember(un,pw,role,$('#uAct').checked);else if(id===ME.id&&pw)return fail('غيّر كلمة مرورك من: المزيد ← تغيير كلمة المرور');else if(pw||!u.uid)o.uid=pw?(u.uid?await fbResetStaffPass(u,pw):await fbCreateMember(un,pw,role,$('#uAct').checked)):u.uid}catch(x){return fail(x.code==='roshan/exists'?'اسم المستخدم هذا له حساب دخول قديم في Firebase — اختر اسم مستخدم ثاني، أو احذف الحساب القديم من Firebase ← Authentication':x.code==='auth/weak-password'?'كلمة المرور 6 أحرف على الأقل':'تعذّر إنشاء الحساب: '+(x.code||x.message))}
    }else if(pw){o.salt=rnd(10);o.hash=await hash(pw,o.salt)}
    if(!id)USERS.push(o);
    try{if(FB_ON)await fbSyncMember(o);await saveUsers()}catch(x){return fail('تعذّر الحفظ')}
    if(id===ME.id){ME=o;lsSet('roshan-session',{u:o.username,h:o.hash})}
    close();toast('تم حفظ المستخدم');render()};
  setTimeout(()=>$('#uName').focus(),30);
}
function passForm(){
  $('#ovl').innerHTML=`<div class="ov" id="ov"><form class="modal" id="pf"><header><h3>تغيير كلمة المرور</h3></header><div class="mb">
   <div class="fl w"><label for="p0">كلمة المرور الحالية</label><input id="p0" type="password" dir="ltr"></div>
   <div class="fl"><label for="p1">الجديدة</label><input id="p1" type="password" dir="ltr"></div><div class="fl"><label for="p2">تأكيد الجديدة</label><input id="p2" type="password" dir="ltr"></div>
   <div class="hint" id="pErr" hidden style="color:var(--bad)"></div></div><footer><button class="btn pri" type="submit">حفظ</button><button class="btn" type="button" id="pc">إلغاء</button></footer></form></div>`;
  $('#pc').onclick=()=>$('#ovl').innerHTML='';
  $('#pf').onsubmit=async e=>{e.preventDefault();const er=$('#pErr');er.hidden=false;
    if(FB_ON){if($('#p1').value.length<6||$('#p1').value!==$('#p2').value){er.textContent='الجديدة 6 أحرف على الأقل ويجب أن تتطابق';return}
      try{await fbChangePass($('#p0').value,$('#p1').value);$('#ovl').innerHTML='';toast('تم تغيير كلمة المرور')}catch(x){er.textContent=/wrong-password|invalid-credential/.test(x.code||'')?'كلمة المرور الحالية غير صحيحة':'تعذّر التغيير: '+(x.code||x.message)}return}
    if(await hash($('#p0').value,ME.salt)!==ME.hash){er.textContent='كلمة المرور الحالية غير صحيحة';return}
    if($('#p1').value.length<4||$('#p1').value!==$('#p2').value){er.textContent='الجديدة 4 أحرف على الأقل ويجب أن تتطابق';return}
    const u=findUser(ME.username);u.salt=rnd(10);u.hash=await hash($('#p1').value,u.salt);await saveUsers();ME=u;lsSet('roshan-session',{u:u.username,h:u.hash});$('#ovl').innerHTML='';toast('تم تغيير كلمة المرور')};
}

/* ===== admin: when each user signed in / out ===== */
let ACT_ALL=null;
const actT=s=>{const d=new Date(s);return d.getDate()+' '+MONTHS[d.getMonth()]+' · '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const actDur=(a,b)=>{const m=Math.max(0,Math.round((new Date(b)-new Date(a))/60000));return m<60?m+' د':Math.floor(m/60)+' س '+(m%60)+' د'};
function actOf(key){if(!ACT_ALL||ACT_ALL.__err)return [];const u=USERS.find(x=>String(x.username||'').toLowerCase()===key||x.uid===key)||{};const un=String(u.username||'').toLowerCase(),uid=u.uid;
  return Object.entries(ACT_ALL).filter(([id,v])=>(uid&&id===uid)||(un&&String((v||{}).u||'').toLowerCase()===un)).flatMap(([,v])=>(v&&v.s)||[]).sort((a,b)=>String(a.i).localeCompare(b.i))}
function actLine(uid){if(ACT_ALL&&ACT_ALL.__err)return `<em class="uoff">تعذّر تحميل السجل (${esc(ACT_ALL.__err)})</em>`;const s=actOf(uid);if(!s.length)return '<em class="uoff">ما سجّل دخول بعد التحديث</em>';const c=s[s.length-1];
  const on=!c.o&&!c.x&&Date.now()-new Date(c.l)<5*60000;
  return on?`<em class="uon">● متصل الحين — من ${actT(c.i)}</em>`:`<em class="uoff">آخر دخول ${actT(c.i)} · ${c.o?'خرج '+actT(c.o):'آخر ظهور '+actT(c.l)}</em>`}
let ACT_AT=0,ACT_BUSY=false;
function actPaint(){document.querySelectorAll('[data-uact]').forEach(e=>{if(e.dataset.done==='1')return;const id=e.dataset.uact;e.dataset.done='1';e.innerHTML=id?actLine(id)+` <button type="button" class="ulog" data-ulog="${esc(id)}">السجل ‹</button>`:''})}
async function actFill(){if(!FB_ON||!isAdmin()||!document.querySelector('[data-uact]'))return;
  if(ACT_ALL)actPaint();
  if(ACT_BUSY||(ACT_ALL&&Date.now()-ACT_AT<30000))return;ACT_BUSY=true;
  try{const v=await Promise.race([actAll(),new Promise(r=>setTimeout(()=>r(null),8000))]);if(v){ACT_ALL=v;ACT_AT=v.__err?0:Date.now()}else if(!ACT_ALL)ACT_ALL={__err:'لا يوجد اتصال'}}finally{ACT_BUSY=false}
  document.querySelectorAll('[data-uact]').forEach(e=>e.dataset.done='');actPaint()}
/* the users list can be redrawn by live updates: paint it again whenever it appears */
new MutationObserver(()=>{if(document.querySelector('[data-uact]:not([data-done="1"])'))actFill()}).observe(document.getElementById('view')||document.body,{childList:true,subtree:true});
function actSheet(uid){const u=USERS.find(x=>String(x.username||'').toLowerCase()===uid||x.uid===uid)||{};const s=actOf(uid).slice().reverse();
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog"><div class="grab"></div><h3 style="margin:0 0 4px">سجل الدخول والخروج — ${esc(u.name||'')}</h3><small style="color:var(--mute)">آخر ${s.length} جلسة · يشوفه المدير فقط</small>
   <div class="alog">${s.map(x=>{const end=x.o||x.l;return `<div class="alr"><div><b>${actT(x.i)}</b><small>${esc(x.d||'')}</small></div><div><span>دخول ${actT(x.i).split(' · ')[1]}</span><span>${x.o?'خروج '+actT(x.o).split(' · ')[1]:'آخر ظهور '+actT(x.l).split(' · ')[1]}</span><em>${actDur(x.i,end)}</em></div></div>`}).join('')||'<div class="empty">ما فيه سجل بعد</div>'}</div>
   <button type="button" class="btn" id="alc" style="width:100%;margin-top:12px">إغلاق</button></div></div>`;
  const c=()=>$('#ovl').innerHTML='';$('#alc').onclick=c;$('#ov').onclick=e=>{if(e.target.id==='ov')c()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ulog]');if(b){e.stopPropagation();e.preventDefault();actSheet(b.dataset.ulog)}},true);

/* ===== merge import: staff + permits from a file, never deletes anything ===== */
const nmKey=x=>String(x||'').trim().toLowerCase().replace(/[ة]/g,'ه').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/\s+/g,' ');
function importMerge(d){if(d.biz&&typeof d.biz==='object'){A.biz={...(A.biz||{}),...Object.fromEntries(Object.entries(d.biz).filter(([k,v])=>v!==''&&v!=null))}}A.staff=A.staff||[];A.permits=A.permits||[];let sa=0,su=0,pa=0,ps=0;const lists=A.lists=A.lists||{};
  const addL=(k,v)=>{if(!v)return;lists[k]=lists[k]||[];if(!lists[k].includes(v))lists[k].push(v)};
  (d.staff||[]).forEach(x=>{if(!x||!x.name)return;const e=A.staff.find(s=>nmKey(s.name)===nmKey(x.name))||(x.iqamaNo?A.staff.find(s=>String(s.iqamaNo||'').trim()===String(x.iqamaNo).trim()):null);
    if(!e&&x.onlyUpdate)return;const clean=Object.fromEntries(Object.entries(x).filter(([k,v])=>v!==''&&v!=null&&k!=='m'&&k!=='onlyUpdate'&&!(e&&k==='name')));
    if(e){Object.assign(e,clean);if(x.m){e.m=e.m||{};Object.entries(x.m).forEach(([ym,v])=>e.m[ym]={...(e.m[ym]||{}),...v})}su++}
    else{A.staff.push({id:uid('st'),payDay:'28',status:'active',...clean,m:x.m||{}});sa++}
    addL('jobTitles',x.title);addL('nationalities',x.nationality);addL('branches',x.branch)});
  (d.permits||[]).forEach(x=>{if(!x||!x.type)return;const k=p=>[nmKey(p.type),nmKey(p.entity),String(p.number||'').trim()].join('|');
    if(A.permits.some(p=>k(p)===k(x))){ps++;return}A.permits.push({id:uid('pm'),type:x.type,entity:x.entity||'',number:x.number||'',start:x.start||'',end:x.end||''});pa++;addL('branches',x.entity);addL('permitTypes',x.type)});
  let ca=0,cu=0,fa=0,fu=0;A.companies=A.companies||[];A.fixedExp=A.fixedExp||[];
  (d.companies||[]).forEach(x=>{if(!x||!x.name)return;const e=A.companies.find(c=>nmKey(c.name)===nmKey(x.name));const clean=Object.fromEntries(Object.entries(x).filter(([k,v])=>v!==''&&v!=null));
    if(e){Object.assign(e,clean);cu++}else{A.companies.push({id:uid('co'),supply:'أخرى',...clean});ca++}});
  (d.fixedExp||[]).forEach(x=>{if(!x||!x.name)return;const e=A.fixedExp.find(f=>nmKey(f.name)===nmKey(x.name));const clean=Object.fromEntries(Object.entries(x).filter(([k,v])=>v!==''&&v!=null));
    if(e){Object.assign(e,clean);fu++}else{A.fixedExp.push({id:uid('fx'),taxable:false,...clean});fa++}});
  let ka=0,ku=0;A.cars=A.cars||[];const pk=v=>String(v||'').replace(/\s+/g,'');
  (d.cars||[]).forEach(x=>{if(!x||!x.plate)return;const e=A.cars.find(c=>pk(c.plate)===pk(x.plate));const clean=Object.fromEntries(Object.entries(x).filter(([k,v])=>v!==''&&v!=null&&k!=='id'));
    if(e){Object.assign(e,clean);ku++}else{A.cars.push({id:uid('car'),...clean});ka++}});
  if(ka+ku)audit('استيراد','السيارات',`سيارات +${ka} / تحديث ${ku}`);
  if(ca+cu+fa+fu)audit('استيراد','الشركات والمصروفات الثابتة',`شركات +${ca} / تحديث ${cu} · ثابتة +${fa} / تحديث ${fu}`);
  audit('استيراد','الموظفين والتصاريح',`موظفين +${sa} / تحديث ${su} · تصاريح +${pa} / مكرر ${ps}`);
  commit([sa+su?`${sa} موظف جديد${su?' و'+su+' تحديث':''}`:'',pa+ps?`${pa} تصريح${ps?' ('+ps+' مكرر)':''}`:'',ca+cu?`${ca} شركة${cu?' و'+cu+' تحديث':''}`:'',fa+fu?`${fa} مصروف ثابت${fu?' و'+fu+' تحديث':''}`:'',ka+ku?`${ka} سيارة${ku?' و'+ku+' تحديث':''}`:''].filter(Boolean).join('، ')?'تم الاستيراد: '+[sa+su?`${sa} موظف جديد${su?' و'+su+' تحديث':''}`:'',pa+ps?`${pa} تصريح${ps?' ('+ps+' مكرر)':''}`:'',ca+cu?`${ca} شركة${cu?' و'+cu+' تحديث':''}`:'',fa+fu?`${fa} مصروف ثابت${fu?' و'+fu+' تحديث':''}`:'',ka+ku?`${ka} سيارة${ku?' و'+ku+' تحديث':''}`:''].filter(Boolean).join('، '):'تم حفظ بيانات المنشأة','staff','permits','companies','fixedExp','cars','meta');return {sa,su,pa,ps,ka,ku}}
document.addEventListener('change',e=>{if(e.target.id!=='impMerge')return;if(!isAdmin())return;const f=e.target.files[0];if(!f)return;const rd=new FileReader();
  rd.onload=()=>{let d;try{d=JSON.parse(String(rd.result||'').replace(/^\uFEFF/,'').trim())}catch(x){toast('الملف ما ينقرأ — تأكد إنك اخترت ملف روشان (.json) نفسه',5000);e.target.value='';return}if(d&&d.v===2&&d.merge&&d.data){const nd=(d.data.days||[]).length,ns=(d.data.spend||[]).length;
      if(!confirm(`ملف دمج${d.source?' — '+d.source:''}\nفيه ${nd} يومية و${ns} حركة (مصروفات، رواتب، شركات وفواتير…).\nيضيفها بدون ما يحذف أو يغيّر شي — واليوم الموجود عندك يتركه. أضيفها؟`)){e.target.value='';return}
      IMPORTED=-1;importBackup(d);ensureFunds();ensureLists();audit('إضافة','النسخ الاحتياطي','دمج ملف: '+IMPORTED+' سجل');commit('تمت إضافة '+IMPORTED+' سجل بدون حذف أي شي ✓',...DATA_KEYS);e.target.value='';return}
    try{if(!d||(!d.staff&&!d.permits&&!d.biz&&!d.companies&&!d.fixedExp&&!d.cars))throw 0;const n=(d.staff||[]).length,m=(d.permits||[]).length,nc=(d.companies||[]).length,nf=(d.fixedExp||[]).length,nk=(d.cars||[]).length;
    if(nc+nf){if(!confirm(`الملف فيه ${nc} شركة و${nf} مصروف ثابت${n||m?` و${n} موظف و${m} تصريح`:''}. أضيفها؟ (ما ينمسح شي)`))return}else if(!confirm(d.biz&&!n&&!m?'الملف فيه بيانات المنشأة (الاسم الضريبي، الرقم الضريبي، السجل التجاري). أحفظها؟':`الملف فيه ${n} موظف و${m} تصريح${nk?' و'+nk+' سيارة':''}${d.biz?' وبيانات المنشأة':''}. أضيفها؟ (ما ينمسح شي)`))return;importMerge(d)}catch(x){toast(x&&x.message?'تعذّر الاستيراد: '+x.message:'الملف ما فيه موظفين ولا تصاريح ولا بيانات منشأة',5000)}e.target.value=''};rd.readAsText(f,'utf-8')},true);

/* ===== هوية البرنامج: the admin picks the colours for everyone (saved with the business settings) ===== */
const BRANDS=[
 {k:'roshan',n:'روشان الأصلية',d:'البنفسجي الأساسي'},
 {k:'violet',n:'بنفسجي ذهبي',d:'عصري بلمسة ذهبية',p:'#4F46E5',pd:'#3730A3',g:'#F59E0B',bg:['#F8FAFC','#0B1026'],card:['#ffffff','#141A36'],line:['#E5E7EF','#262E52'],soft:['#EEF0FD','#1C2346'],pl:['#EEF0FD','#22285A'],h:['#3730A3','#4F46E5','#7C73F0']},
 {k:'navy',n:'كحلي ذهبي',d:'فخم ورسمي',p:'#284B70',pd:'#142B4A',g:'#C5A15B',bg:['#F5F7FA','#101923'],card:['#ffffff','#182533'],line:['#E3E8EF','#223244'],soft:['#EEF2F7','#1C2B3B'],pl:['#E8EEF6','#223244'],h:['#142B4A','#284B70','#3D6A96']},
 {k:'blue',n:'أزرق عصري',d:'أزرق وتركوازي',p:'#0B63CE',pd:'#084C9E',g:'#14B8A6',bg:['#F5F8FC','#0A1424'],card:['#ffffff','#111E33'],line:['#E3EAF3','#1E2E48'],soft:['#EAF2FC','#16253D'],pl:['#E6F0FC','#17305A'],h:['#084C9E','#0B63CE','#3B8BEB']},
 {k:'royal',n:'أزرق ملكي',d:'أزرق ساطع',p:'#2D5BFF',pd:'#1E40C8',g:'#FFB547',bg:['#F4F6FD','#0C1226'],card:['#ffffff','#141C38'],line:['#E3E8F7','#232D52'],soft:['#EBF0FF','#1A2347'],pl:['#E8EEFF','#1E2C66'],h:['#1E40C8','#2D5BFF','#6A8CFF']},
 {k:'teal',n:'تركوازي كحلي',d:'هادئ ومريح',p:'#1F9E92',pd:'#2A3342',g:'#5FD0C4',bg:['#F3F8F8','#0E1517'],card:['#ffffff','#162024'],line:['#E0ECEC','#22323A'],soft:['#E6F4F3','#1A2A2E'],pl:['#E3F4F2','#183A3A'],h:['#2A3342','#1F6F6A','#1F9E92']},
 {k:'green',n:'أخضر طبيعي',d:'أخضر زيتوني',p:'#3F7D5C',pd:'#2C5A42',g:'#C9A86A',bg:['#F4F7F5','#0E1712'],card:['#ffffff','#15211A'],line:['#E1EAE4','#223428'],soft:['#E9F2EC','#1A2A20'],pl:['#E6F1EA','#1F3A2A'],h:['#2C5A42','#3F7D5C','#6AA584']},
 {k:'maroon',n:'عنّابي ذهبي',d:'فاخر ودافئ',p:'#7A2232',pd:'#5A1622',g:'#C5A15B',bg:['#FAF6F5','#170D10'],card:['#ffffff','#221418'],line:['#EFE3E3','#3A2228'],soft:['#F6EBEC','#2A181C'],pl:['#F5E6E8','#3A1A21'],h:['#5A1622','#7A2232','#A84455']},
 {k:'bronze',n:'برونزي',d:'برتقالي دافئ',p:'#D9682A',pd:'#A84E1C',g:'#F0A35E',bg:['#FAF6F2','#17110D'],card:['#ffffff','#211812'],line:['#EFE4DA','#33261C'],soft:['#FBEFE5','#2A1E16'],pl:['#FCEBDD','#3A2414'],h:['#7A3A14','#D9682A','#F0A35E']}];
const brandOf=k=>BRANDS.find(b=>b.k===k)||BRANDS[0];
/* card colours in harmony with the identity: neighbours of its main hue, plus its accent */
const hexHsl=x=>{const n=parseInt(x.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/2,d=M-m;let h=0,s=0;
  if(d){s=d/(1-Math.abs(2*l-1));h=M===r?((g-b)/d)%6:M===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}return [h,s*100,l*100]};
const tone=(h,s,dl=0)=>{h=((h%360)+360)%360;s=Math.max(22,Math.min(78,s));const L=x=>Math.max(14,Math.min(70,x+dl));return `linear-gradient(135deg,hsl(${h} ${s}% ${L(22)}%),hsl(${h} ${s}% ${L(36)}%) 60%,hsl(${h} ${s-8}% ${L(54)}%))`};
/* each card type keeps its meaning colour (green = branches, orange = warehouse, blue = daily…), in a depth that suits the identity */
function brandCards(b){const [,S,Lp]=hexHsl(b.p),[G,GS]=hexHsl(b.g);const sat=Math.max(48,Math.min(70,S)),dl=Lp<35?-3:Lp>50?3:0;const t=(h,ds=0)=>tone(h,sat+ds,dl);
  const map={w1:t(155,-6),w2:t(24,6),w5:t(214),wcash:t(186,-4),w3:t(2,-4),wpd:t(342,-8),wme:t(236,-6),bx1:t(4),bx2:t(168,-4),bx3:t(232)};
  return Object.entries(map).map(([k,v])=>`.wcard.${k}{background:${v}}`).join('')+
   `.wcard.wdep{background:linear-gradient(135deg,${b.pd},${b.p} 45%,${b.g} 130%)}`}
function brandCss(b){if(!b||!b.p)return '';const ld=a=>`light-dark(${a[0]},${a[1]})`;
  return `:root{--p:${b.p};--pd:${b.pd};--c1:${b.p};--gold:${b.g};--bg:${ld(b.bg)};--card:${ld(b.card)};--line:${ld(b.line)};--soft:${ld(b.soft)};--pl:${ld(b.pl)};--soft2:${ld(b.soft)}}
  .wcard.w0{background:linear-gradient(135deg,${b.h[0]},${b.h[1]} 60%,${b.h[2]})}.wcard.wall{background:linear-gradient(135deg,${b.pd} 0%,${b.p} 60%,${b.g} 150%)}
  #login,#intro{background:radial-gradient(circle at 50% -10%,${b.h[2]} 0,${b.pd} 55%,#0b0a14 100%)}
  .smhero{background:radial-gradient(120% 120% at 100% 0,${b.h[2]} 0,${b.h[1]} 45%,${b.h[0]} 100%);box-shadow:0 14px 30px ${b.p}40}
  ${brandCards(b)}
  .ivadd,.es-today:not(.wait),.cha.pri{background:linear-gradient(135deg,${b.h[0]},${b.h[1]} 60%,${b.h[2]})}.rvsum{background:linear-gradient(135deg,${b.h[0]},${b.h[1]})}.es-go{color:${b.p}}`}
/* the ROSHAN wordmark, recoloured to the identity (light screens and reports) */
const BLOGO={};let BLOGO_BUSY=0;
function brandLogoUrl(){const b=brandOf((A&&A.biz&&A.biz.brand)||(()=>{try{return localStorage.getItem('roshan-brand')}catch(e){return null}})()||'roshan');return b.p&&BLOGO[b.p]||null}
function tintLogo(color,cb){if(BLOGO[color])return cb(BLOGO[color]);if(BLOGO_BUSY)return;let src;try{src=WM_P}catch(e){return}if(!src||src.startsWith('__'))return;BLOGO_BUSY=1;
  const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,c.width,c.height);BLOGO[color]=c.toDataURL('image/png');cb(BLOGO[color])}catch(e){}BLOGO_BUSY=0};im.onerror=()=>{BLOGO_BUSY=0};im.src=src}
function applyBrand(k){if(k===undefined){k=(A&&A.biz&&A.biz.brand)||null;if(!k){try{k=localStorage.getItem('roshan-brand')}catch(e){}}}k=k||'roshan';
  if(typeof ME!=='undefined'&&ME){const e0=document.getElementById('brandEarly');if(e0)e0.remove()}
  let el=document.getElementById('brandCss');if(!el){el=document.createElement('style');el.id='brandCss';document.head.append(el)}const b=brandOf(k);
  const css=()=>brandCss(b)+(b.p&&BLOGO[b.p]?`img.ahl{content:url("${BLOGO[b.p]}")}[data-theme=dark] img.ahl{content:normal}@media(prefers-color-scheme:dark){:root:not([data-theme=light]) img.ahl{content:normal}}`:'');
  const tag=k+(b.p&&BLOGO[b.p]?'+l':'');if(el.dataset.k!==tag){el.dataset.k=tag;el.textContent=css()}
  if(b.p&&!BLOGO[b.p])tintLogo(b.p,()=>{el.dataset.k=k+'+l';el.textContent=css()});
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=b.pd||'#48089a';try{localStorage.setItem('roshan-brand',k)}catch(e){}
  try{brandIcon(b)}catch(e){}}
/* home-screen icon in the identity colours (used when the app is added to the home screen) */
let BICON_K=null;
function brandIcon(b){const k=b.k;if(BICON_K===k)return;BICON_K=k;const ln=document.querySelector('link[rel=apple-touch-icon]'),mf=document.querySelector('link[rel=manifest]');
  if(ln)ln.href=b.p?`icon-${k}-180.png`:'icon-192.png';if(mf)mf.href=b.p?`manifest-${k}.json`:'manifest.json'}
let BPUB=0;function brandPubSync(){if(BPUB||typeof FB_ON==='undefined'||!FB_ON||!isAdmin()||typeof DB==='undefined')return;BPUB=1;const k=(A.biz&&A.biz.brand)||'roshan';
  DB.doc('pub/brand').get().then(d=>{if(!d.exists||d.data().k!==k)return DB.doc('pub/brand').set({k,at:new Date().toISOString()})}).catch(()=>{})}
function brandPane(){const cur=(A.biz&&A.biz.brand)||'roshan';
  return `<div class="card"><header><h3>🎨 هوية البرنامج</h3><small>تتطبق على كل المستخدمين</small></header><div class="bd"><p class="hint" style="margin:0 0 12px">اختر ألوان البرنامج. التغيير يوصل لكل الموظفين والشركاء، في الوضع الفاتح والداكن.</p>
   <div class="brg">${BRANDS.map(b=>{const P=b.p||'#5418c4',PD=b.pd||'#48089a',G=b.g||'#d4b06a';return `<button type="button" class="brc" data-brand="${b.k}" aria-pressed="${cur===b.k}">
     <span class="brs" style="background:linear-gradient(135deg,${PD},${P} 60%,${G} 140%)"><i style="background:${G}"></i></span><b>${esc(b.n)}</b><small>${esc(b.d)}</small>${cur===b.k?'<em>✓ الحالية</em>':''}</button>`}).join('')}</div></div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-brand]');if(!b)return;if(!isAdmin())return toast('للمدير فقط');const k=b.dataset.brand;
  A.biz={...(A.biz||{}),brand:k};applyBrand(k);try{if(typeof FB_ON!=='undefined'&&FB_ON&&typeof DB!=='undefined')DB.doc('pub/brand').set({k,at:new Date().toISOString()})}catch(e){}audit('تعديل','الإعدادات','هوية البرنامج: '+brandOf(k).n);commit('تم تغيير الهوية ✓')});
try{applyBrand()}catch(e){}

/* ---- feature switches: each extra turns off everywhere (buttons, cards, alerts) for everyone ---- */
const FEATS=[['+bk','🗂️','بطاقة المناسبات الجديدة','مقفلة. إذا شغّلتها: الحجز للمتابعة بس (ما يدخل اليومية ولا المالية)، عهدة المناسبات، وتصدير كل حجز أو الكل'],['deps','🎉','المناسبات والعرابين','تبويب المناسبات، بطاقاتها، «＋ مناسبة» في اليومية، ومنع الحفظ قبل إضافتها'],
 ['shifts','🔄','تسليم الورديات','زر «سلّم ورديتي» وتأكيد الاستلام بين الكاشيرين'],
 ['check','✅','قائمة التحقق قبل حفظ اليومية','الكاشير يعلّم على 4 بنود قبل الحفظ'],
 ['pdrecv','🤝','سداد دين الشريك من الكاشير','زر «استلمت سداد دين شريك» في اليومية واعتماده'],
 ['budget','🎯','ميزانيات بطاقات الصرف','شريط الميزانية وتنبيه 80%'],
 ['fixdue','⏰','تذكير مواعيد المصروفات الثابتة','تنبيه قبل يوم السداد بـ3 أيام وبعد التأخير'],
 ['whreq','💵','طلب تعبئة عهدة المستودع','طلبات أمين المستودع وتنبيه الرصيد المنخفض'],
 ['backup','💾','تذكير النسخة الاحتياطية','تنبيه أسبوعي لتنزيل نسخة'],
 ['qrinv','📷','قراءة QR الفاتورة','زر في نماذج فواتير ومشتريات الشركات يقرأ رمز الفاتورة الضريبية ويعبّي البيانات'],
 ['v2nav','🧭','التنقل الجديد','الشريط: الرئيسية · المالية · المصروفات · التقارير، وملفات الشركات'],
 ['pushforce','🔔','إشعارات إجبارية للموظفين','الكاشير وأمين المستودع ما يقدرون يستخدمون البرنامج إلا بعد ما يسمحون بالإشعارات'],
 ['tidy','🧹','ترتيب مختصر','المالية والمصروفات بتبويبات أقل، التقارير صفحة وحدة، زر الرجوع مكان الشعار، والخانات النادرة مطوية'],
 ['fx','🎬','الحركات','الأرقام تعدّ، البطاقات تطلع بالتتابع، ضغطة الأزرار، علامة ✓ عند الحفظ، والأشرطة تتعبى'],
 ['bxsp','💰','الصناديق في المصروفات','بطاقة «الصناديق الاستثمارية» في المصروفات بإجمالي الصناديق، وتفتح بطاقات الصناديق كلها'],
 ['tray','🍽️','تأمين الصواني','تأمين على الصواني مع طلب المناسبة، يرجع للزبون عند إرجاعها وما يدخل مالية روشان'],
 ['emil','🎞️','حركة أهدأ وواجهة دخول جديدة','صفحات تظهر على طول بدون بطاقات تطلع وحدة وحدة، أرقام بدون عدّ، شاشة فتح قصيرة مرة باليوم'],
 ['imp','🎯','مراجعة التصميم','أيقونات موحدة بدل الإيموجي، كتابات أوضح (12 بكسل كحد أدنى)، أزرار ما ينقص كلامها'],
 ['ux2','✨','تحسينات الواجهة','خط أوضح، أزرار أسهل للضغط، شهر واحد بالصفحة، كروت رواتب مختصرة'],
 ['ux','✨','اللمس والألوان','شريط الفترة الثابت، زر الرجوع، سحب أيام اليومية، الضغط المطوّل، والألوان الموحدة'],
 ['newhome','🏠','الرئيسية الجديدة','شاشة تفاعلية مختصرة مع التزامات الشهر'],
 ['whx','💾','حفظ سحب المستودع من اليومية','زر 💾 جنب سطر المستودع يحفظ السحب الحين قبل اليومية'],
 ['whack','📥','موافقة أمين المستودع على الإيراد','أي مبلغ يدخل العهدة ما يصير متاح إلا بعد «استلمت»'],
 ['autobk','🗄️','نسخة احتياطية تلقائية','كل أسبوع تنحفظ نسخة على جهاز المدير (آخر 4 نسخ)'],
 ['daysum','📤','ملخص اليوم','زر في الرئيسية يجمع اليوم ويرسله واتساب']];
function featPane(){return `<div class="card"><header><h3>الميزات</h3><small>اطفِ اللي ما تستخدمه — يختفي عندك وعند الموظفين، وترجعه بضغطة</small></header><div class="fts">${FEATS.map(([k,ic,t,d])=>`<label class="ftr"><span class="fti">${ic}</span><span class="ftt"><b>${t}</b><small>${d}</small></span><input type="checkbox" class="swi" data-feat="${k}" ${(k[0]==='+'?!!((A.biz||{}).featOn||{})[k.slice(1)]:fOn(k))?'checked':''}><span class="tg"></span></label>`).join('')}</div></div>`}
document.addEventListener('change',e=>{const c=e.target.closest&&e.target.closest('[data-feat]');if(!c||!isAdmin())return;const k=c.dataset.feat;A.biz={...(A.biz||{})};if(k[0]==='+'){const on={...(A.biz.featOn||{})};if(c.checked)on[k.slice(1)]=1;else delete on[k.slice(1)];A.biz.featOn=on}else{const o={...(A.biz.featOff||{})};if(c.checked)delete o[k];else o[k]=1;A.biz.featOff=o}
  audit('تعديل','الميزات',(FEATS.find(f=>f[0]===k)||[0,0,k])[2]+(c.checked?' — تشغيل':' — إيقاف'));commit(c.checked?'تم التشغيل ✓':'تم الإيقاف')});
