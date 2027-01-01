/* ================= support funds (صناديق الدعم) ================= */
let ASSETS=null;
async function uploadImg(file){
  if(!ASSETS)throw new Error('no assets');
  const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(file)});
  const k=Math.min(1,1600/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.82));const res=await ASSETS.upload(blob);return res.id;
}
F.funds={fields:[{k:'name',l:'اسم الصندوق',t:'text',req:1,w:1},{k:'opening',l:'الرصيد الافتتاحي',t:'num'},{k:'active',l:'الصندوق فعّال',t:'bool'}]};
const FUND_DEF=['صندوق الأزمات','صندوق شرايح سمبوسة','صندوق الأعياد'];
function ensureFunds(){
  if(!isAdmin())return;let ch=false;
  A.funds.forEach(f=>{if(f.name==='صندوق شرايح'){const old=f.name;f.name='صندوق شرايح سمبوسة';A.expenses.forEach(e=>{if(e.fund===old)e.fund=f.name});ch=true}});
  FUND_DEF.forEach(n=>{if(!A.funds.some(f=>f.name===n)){A.funds.push({id:uid('fu'),name:n,opening:0,active:true});ch=true}});
  if(ch)commit('','funds','expenses')
}
function fundForm(id){
  if(!isAdmin()){toast('للمدير فقط');return}
  const r=id?A.funds.find(f=>f.id===id):{active:true,opening:0};if(!r)return;
  openForm({title:id?'تعديل '+r.name:'صندوق جديد',fields:F.funds.fields,row:r,
    onSave:o=>{if(id){Object.assign(r,o);audit('تعديل','صناديق الدعم',r.name)}else{o.id=uid('fu');A.funds.push(o);audit('إضافة','صناديق الدعم',o.name)}commit('تم الحفظ','funds')},
    onDel:id?()=>{if(A.fundMoves.some(m=>m.fund===id)||A.expenses.some(e=>e.fund===r.name||e.fund===id)){toast('الصندوق عليه حركات — أوقفه بدل الحذف');return}A.funds=A.funds.filter(f=>f.id!==id);audit('حذف','صناديق الدعم',r.name);commit('تم الحذف','funds')}:null});
}
function fundDeposit(fid){const fu=A.funds.find(f=>f.id===fid);if(!fu)return;if(!can('expenses')){toast('الإيداع من المصروفات الشهرية الثابتة');return}F.expenses.add({flag:'✓',item:'إيداع '+fu.name,fund:fu.name,day:defDay(),source:'النقد'})}
function fundMoveForm(fid,type,mid){
  const fu=A.funds.find(f=>f.id===fid);if(!fu)return;const m=mid?A.fundMoves.find(x=>x.id===mid):null;type=m?m.type:'out';
  const S0=report(S).funds.find(f=>f.id===fid)||{balance:0};
  const fields=[{k:'amount',l:'مبلغ السحب',t:'num',req:1},{k:'reason',l:'سبب الصرف',t:'text',req:1,w:1,list:()=>L('fundReasons')},{k:'day',l:'اليوم من الشهر',t:'num',min:1,max:31,req:1}];
  const row=m?{...m,day:dayOfRow(m),reason:[m.reason,m.note].filter(Boolean).join(' — ')}:{day:defDay(),source:'النقد'};
  openForm({title:(m&&m.type==='in'?'إيداع في ':'سحب من ')+fu.name,fields,row,hint:`الرصيد الموجود: <b class="n">${fm(S0.balance)}</b> ر.س`,
    onSave:o=>{const amt=Number(o.amount)||0;if(amt<=0){toast('اكتب مبلغ صحيح');return}
      if(type==='out'&&amt>S0.balance+(m&&m.type==='out'?Number(m.amount):0)){toast('المبلغ أكبر من الموجود في الصندوق ('+fm(S0.balance)+')');return}
      const x=m||{id:uid('fm'),fund:fid,type,by:ME.username,at:new Date().toISOString()};Object.assign(x,o);delete x.note;toDated('fundMoves',x,m);if(!m)A.fundMoves.push(x);
      audit(m?'تعديل':'سحب','صناديق الدعم',`${fu.name} — ${fm(amt)} ر.س — ${o.reason||''}`);commit(m?'تم الحفظ':'تم السحب من '+fu.name,'fundMoves')},
    onDel:m&&canDel()?()=>{A.fundMoves=A.fundMoves.filter(x=>x.id!==mid);audit('حذف','صناديق الدعم',fu.name+' — '+fm(m.amount));commit('تم الحذف','fundMoves')}:null});
}
V.funds=()=>{
  const FS=report(S).funds.filter(f=>f.active!==false).sort((a,b)=>{const i=x=>{const k=FUND_DEF.indexOf(x.name);return k<0?99:k};return i(a)-i(b)});const tot=FS.reduce((a,f)=>a+f.balance,0);
  const fn=id=>(A.funds.find(f=>f.id===id)||{}).name||'—';
  const ICO={'صندوق الأزمات':'🛟','صندوق شرايح سمبوسة':'🥟','صندوق الأعياد':'🌙'};
  const mv=[...S.fundMoves.map(m=>({...m,k:'m'})),...FS.flatMap(f=>f.expDeps.map(e=>({k:'e',id:e.id,date:e.date,fund:f.id,type:'in',amount:Number(e.paid)||0,reason:e.item})))].sort((a,b)=>String(b.date).localeCompare(a.date));
  return `<div class="ph"><div><h2>صناديق الدعم</h2><p>المبالغ تنجمع من المصروفات الشهرية الثابتة. اضغط على الصندوق للسحب منه.</p></div></div>
  <div class="ftot"><span>إجمالي الصناديق</span><b class="n">${fm(tot)} <small>ر.س</small></b></div>
  <div class="fbig">${FS.map(f=>`<button type="button" class="fb" data-fcard="${esc(f.id)}"><span class="fe">${ICO[f.name]||'💰'}</span><span class="fnm">${esc(f.name)}</span><b class="n">${fm(f.balance)}<small> ر.س</small></b><span class="fsub">${f.dep?`+${fm(f.dep)} هذا الشهر`:''}${f.dep&&f.wd?' · ':''}${f.wd?`−${fm(f.wd)} سحب`:''}${!f.dep&&!f.wd?'اضغط للسحب':''}</span></button>`).join('')||'<div class="empty card">لا توجد صناديق</div>'}</div>
  <div class="fhint">💡 للإيداع: أضف مصروف من <a href="#expenses">المدفوعات الشهرية ← ثابتة وغيرها</a> واختر الصندوق${can('expenses')?` — أو <button type="button" class="lnk" data-fin="${esc((FS[0]||{}).id||'')}">إيداع سريع</button>`:''}</div>
  <div class="card"><header><h3>حركات ${esc(mName())}</h3><small>${mv.length}</small></header>
  ${mv.length?`<div class="wgrid pad">${mv.map(m=>`<button type="button" class="wcard" ${m.k==='m'?`data-fmv="${esc(m.id)}"`:`data-ed="expenses" data-id="${esc(m.id)}"`}><div class="wtop"><span class="wav ${m.type==='in'?'mt-cash':'mt-out'}">${m.type==='in'?'+':'−'}</span><div class="wname"><b>${esc(fn(m.fund))}</b><small>${esc(m.date)}${m.reason?' · '+esc(m.reason):''}</small></div><b class="wamt n" style="color:${m.type==='in'?'var(--ok)':'var(--bad)'}">${m.type==='in'?'+':'−'}${fm(m.amount)}</b></div></button>`).join('')}</div>`:'<div class="empty">لا توجد حركات في هذا الشهر</div>'}</div>
  ${isAdmin()?`<div class="fadm"><button class="btn sm" data-act="addFund">+ صندوق جديد</button>${A.funds.map(f=>`<button class="btn sm" data-fed="${esc(f.id)}">✎ ${esc(f.name)}</button>`).join('')}</div>`:''}`;
};
/* ================= archive & month switching ================= */
function monthsRange(){
  const ds=[...A.days,...A.warehouse,...A.expenses,...A.debtMoves,...A.fundMoves].map(r=>String(r.date||'').slice(0,7)).filter(x=>/^\d{4}-\d{2}$/.test(x));
  A.payroll.forEach(p=>p.month&&ds.push(p.month));
  let first=ds.sort()[0]||thisMonth();const last=[thisMonth(),VM].sort().pop();if(first>VM)first=VM;
  const out=[];let m=first;while(m<=last&&out.length<120){out.push(m);m=shiftYm(m,1)}return out;
}
function snapOf(ym){const R=report(monthView(A,ym));return {revenue:R.revenue,outflow:R.outflow,net:R.net,owed:R.owed.total,wh:R.wh.left,funds:R.funds.reduce((a,f)=>a+f.balance,0),slips:monthView(A,ym).days.length}}
V.archive=()=>{
  const ms=monthsRange().reverse();const rows=ms.map(ym=>({ym,s:snapOf(ym),a:ARCH.months[ym]}));const maxAbs=Math.max(1,...rows.map(r=>Math.abs(r.s.net)));
  return `<div class="ph"><div><h2>أرشيف الشهور</h2><p>كل شهر محفوظ بتقريره. أقفل الشهر بعد مراجعته عشان ما يتعدّل، وتقدر تطلع تقريره PDF أي وقت.</p></div></div>
  <div class="card"><header><h3>صافي الربح شهر بشهر</h3></header><div class="bd anet">${rows.slice().reverse().map(r=>`<div class="an"><span>${esc(ymName(r.ym))}</span><div class="anb"><i class="${r.s.net<0?'neg':''}" style="width:${Math.round(Math.abs(r.s.net)/maxAbs*100)}%"></i></div><b class="n" style="color:${r.s.net<0?'var(--bad)':'var(--ok)'}">${fm(r.s.net)}</b></div>`).join('')}</div></div>
  <div class="agrid">${rows.map(({ym,s,a})=>{const changed=a&&a.closed&&a.snap&&Math.abs(a.snap.net-s.net)>0.009;
    return `<div class="acard ${ym===VM?'cur':''}"><div class="ach"><b>${esc(ymName(ym))}</b>${a&&a.closed?tag('مقفل ✓','ok'):ym===thisMonth()?tag('الشهر الحالي','p'):tag('مفتوح','warn')}</div>
     <ul class="frule"><li><span>الإيرادات</span><b class="n">${fm(s.revenue)}</b></li><li><span>المدفوعات</span><b class="n">${fm(s.outflow)}</b></li><li><span>الصافي</span><b class="n" style="color:${s.net<0?'var(--bad)':'var(--ok)'}">${fm(s.net)}</b></li><li><span>المستحقات</span><b class="n">${fm(s.owed)}</b></li><li><span>اليوميات</span><b>${s.slips}</b></li><li><span>المسؤول</span><b>${monthOwner(ym)?esc(monthOwner(ym)):'<span style="color:var(--mute)">غير محدد</span>'}${isAdmin()?` <button type="button" class="lnk" data-owner="${ym}">✎</button>`:''}</b></li></ul>
     ${a&&a.closed?`<small class="amet">أُقفل ${esc(String(a.at||'').slice(0,10))} بواسطة ${esc(nameOf(a.by))}${changed?` — <span style="color:var(--bad)">تغيّر الصافي بعد الإقفال (كان ${fm(a.snap.net)})</span>`:''}</small>`:''}
     <div class="fact"><button class="btn sm" data-vm="${ym}">عرض الشهر</button><button class="btn sm" data-apdf="${ym}">PDF التقرير</button>${isAdmin()?(a&&a.closed?`<button class="btn sm" data-aopen="${ym}">إعادة فتح</button>`:ym<thisMonth()||ym===thisMonth()?`<button class="btn sm pri" data-aclose="${ym}">إقفال وأرشفة</button>`:''):''}</div></div>`}).join('')}</div>`;
};
async function setArchive(ym,closed){
  if(!isAdmin())return;const a=ARCH.months[ym]||{};
  if(closed){Object.assign(a,{closed:true,at:new Date().toISOString(),by:ME.username,snap:snapOf(ym)})}else{a.closed=false;a.reopenedAt=new Date().toISOString();a.reopenedBy=ME.username}
  ARCH.months[ym]=a;audit(closed?'إقفال':'إعادة فتح','الأرشيف',ymName(ym));commit(closed?'تم إقفال '+ymName(ym)+' وأرشفته':'تم فتح '+ymName(ym),'archive');
}
function monthBar(){
  const ms=monthsRange();if(!ms.includes(VM))ms.push(VM);ms.sort();
  return `<button class="mnav" data-mv="-1" aria-label="الشهر السابق">›</button><select id="vmSel" aria-label="الشهر">${ms.map(m=>`<option value="${m}" ${m===VM?'selected':''}>${esc(ymName(m))}${isClosed(m)?' 🔒':''}</option>`).join('')}</select><button class="mnav" data-mv="1" aria-label="الشهر التالي">‹</button>`;
}

/* ================= alerts: missing slips, cash not received, funds ================= */
function missingSlips(){
  const out=[];const tYm=thisMonth();if(VM>tYm)return out;
  const first=A.days.map(d=>d.date).filter(Boolean).sort()[0];if(!first)return out;
  const lastDay=VM===tYm?new Date().getDate()-1:Number(ymEnd(VM).slice(8));
  for(const b of myBranches()){const miss=[];for(let d=1;d<=lastDay;d++){const dt=VM+'-'+String(d).padStart(2,'0');if(dt<first)continue;if(!A.days.some(x=>x.branch===b&&x.date===dt))miss.push(d)}
    if(miss.length)out.push({branch:b,days:miss})}
  return out;
}
function pendingCash(){
  const lim=new Date();lim.setDate(lim.getDate()-2);const limIso=lim.getFullYear()+'-'+String(lim.getMonth()+1).padStart(2,'0')+'-'+String(lim.getDate()).padStart(2,'0');
  const out={};for(const r of A.days){if((r.received&&!recvLeft(r))||!myBranches().includes(r.branch)||String(r.date)>limIso)continue;
    const rem=r.received?recvLeft(r):(Number(r.cash)||0)-((Number(r.wh)||0)+(Number(r.gas)||0)+(Number(r.fuel)||0)+(Number(r.other)||0)+(Number(r.pd)||0));if(rem<=0)continue;
    const o=out[r.branch]||(out[r.branch]={n:0,sum:0,oldest:r.date});o.n++;o.sum+=rem;if(r.date<o.oldest)o.oldest=r.date}
  return out;
}
/* bulk receive: money held by another employee needs his approval first (request), unless he already handed it */
function recvOrReq(r){const a=dayRem(r),now=new Date().toISOString();if(r.by&&r.by!==ME.username&&!r.handedBy){if(r.recvReq)return 'q';r.recvReq={by:ME.username,at:now,amt:a,note:null};return 'q'}
  Object.assign(r,{received:true,receivedBy:ME.username,receivedAt:now,recvAmt:a});return 'r'}
const recvMsg=(n,q)=>[n?`تم استلام ${n} يومية`:'',q?`انرسل ${q} طلب استلام للموظف — ينتظر موافقته`:''].filter(Boolean).join(' · ');
function receiveAll(branch){
  if(!canConfirmRecv(VM)){toast('تأكيد الاستلام لمسؤول الشهر أو المدير');return}if(!guard())return;const lim=todayIso();let n=0;
  let q=0;for(const r of A.days){if(r.branch===branch&&String(r.date).startsWith(VM)&&!r.received&&r.date<=lim){recvOrReq(r)==='q'?q++:n++}}
  if(!n&&!q){toast('لا توجد مبالغ معلّقة');return}audit('استلام','اليومية',`${branch} — ${n} يوم${q?' · '+q+' طلب':''} — ${mName()}`);commit(recvMsg(n,q),'days');
}
function copyPayroll(){
  if(!guard())return;const prev=shiftYm(VM,-1);const src=A.payroll.filter(p=>p.month===prev);if(!src.length){toast('ما فيه رواتب في '+ymName(prev));return}
  src.forEach(p=>A.payroll.push({id:uid('pa'),month:VM,name:p.name,basic:p.basic,deduction:0,otDays:0,pay:{},confirmed:false,by:ME.username}));
  audit('نسخ','الرواتب',`${src.length} موظف من ${ymName(prev)}`);commit(`تم نسخ ${src.length} موظف من ${ymName(prev)}`,'payroll');
}

/* ================= partner responsible for the month ================= */
const ownRec=ym=>(Array.isArray(A.owners)?A.owners:[]).find(x=>x.ym===(ym||VM));
const monthOwner=ym=>{const r=ownRec(ym);return r?r.owner||'':((ARCH.months[ym||VM]||{}).owner)||''};
const nrm=s=>String(s||'').replace(/\s+/g,' ').trim().toLowerCase();
const canConfirmRecv=ym=>!!ME&&(isAdmin()||canEd('recv')||(!!monthOwner(ym)&&nrm(ME.name)===nrm(monthOwner(ym))));
function recvConfirm(r,after){
  const rem=dayRem(r),ym=String(r.date).slice(0,7);if(!canConfirmRecv(ym)){toast('تأكيد الاستلام لمسؤول الشهر '+(monthOwner(ym)||'')+' أو المدير');return}
  openForm({title:'تأكيد استلام — فرع '+r.branch+' · '+r.date,fields:[{k:'amt',l:'المبلغ المستلم فعلياً',t:'num',req:1,w:1},{k:'note',l:'ملاحظة (إذا فيه فرق)',t:'text',w:1}],row:{amt:rem},
    hint:`المتبقي حسب اليومية ${fm(rem)} ر.س${r.by&&r.by!==ME.username?' — المبلغ في محفظة '+nameOf(r.by)+'، ولازم يوافق على التسليم':''}`,
    onSave:o=>{if(!guard())return;const a=Number(o.amt)||0,d=Math.round((a-rem)*100)/100;
      const holder=r.by&&r.by!==ME.username?r.by:null;
      if(holder){r.recvReq={by:ME.username,at:new Date().toISOString(),amt:a,note:o.note||null};audit('طلب استلام','اليومية',`${r.branch} — ${r.date} — ${fm(a)} ر.س من ${nameOf(holder)}`);commit('انرسل طلب الاستلام لـ '+nameOf(holder)+' — ينتظر موافقته','days');after&&after();return}
      Object.assign(r,{received:true,receivedBy:ME.username,receivedAt:new Date().toISOString(),recvAmt:a,recvDiff:d||null,recvNote:o.note||null});
      audit('استلام','اليومية',`${r.branch} — ${r.date} — ${fm(a)} ر.س${d?' (فرق '+fm(d)+')':''}`);commit(d?`تم الاستلام — فرق ${fm(d)} ر.س`:'تم تأكيد الاستلام ✓','days');after&&after()}});
}
/* the short part of a handover stays with the employee until it is handed over too (or the owner corrects the receipt) */
function recvAdd(r,a,by,note){r.recvAmt=Math.round(((Number(r.recvAmt)||0)+a)*100)/100;r.recvDiff=Math.round(((Number(r.recvDiff)||0)+a)*100)/100||null;
  r.recv2=[...(Array.isArray(r.recv2)?r.recv2:[]),{amt:a,by,at:new Date().toISOString(),note:note||null}]}
function recvLeftForm(r){const left=recvLeft(r),ym=String(r.date).slice(0,7);if(!left)return;if(!canConfirmRecv(ym)){toast('الاستلام لمسؤول الشهر أو المدير');return}
  const holder=r.by&&r.by!==ME.username?r.by:null;
  openForm({title:'استلام الباقي — فرع '+r.branch+' · '+r.date,fields:[{k:'amt',l:'المبلغ المستلم',t:'num',req:1,w:1,valid:v=>{const a=Number(v)||0;return a<=0?'اكتب المبلغ':a>left+0.009?`الباقي ${fm(left)} ر.س بس`:''}},{k:'note',l:'ملاحظة',t:'text',w:1}],row:{amt:left},
    hint:`باقي عند ${esc(holder?nameOf(holder):'الموظف')} <b class="n">${fm(left)}</b> ر.س من تسليم هاليومية${holder?' — يوصله طلب ويوافق عليه':''}`,
    onSave:o=>{if(!guard())return;const a=Math.round((Number(o.amt)||0)*100)/100;
      if(holder){r.recvReq={by:ME.username,at:new Date().toISOString(),amt:a,note:o.note||null};audit('طلب استلام الباقي','اليومية',`${r.branch} — ${r.date} — ${fm(a)} ر.س من ${nameOf(holder)}`);commit('انرسل الطلب لـ '+nameOf(holder)+' — ينتظر موافقته','days');return}
      recvAdd(r,a,ME.username,o.note);audit('استلام الباقي','اليومية',`${r.branch} — ${r.date} — ${fm(a)} ر.س`);commit('تم استلام الباقي ✓','days')}});
}
function recvEditForm(r){if(!isAdmin()){toast('تعديل الاستلام للمدير فقط');return}const rem=dayRem(r);
  openForm({title:'تعديل الاستلام — فرع '+r.branch+' · '+r.date,fields:[{k:'act',l:'وش تبي تسوي',t:'seg',w:1,req:1,o:()=>[['edit','✏️ تعديل المبلغ'],['undo','↩️ إلغاء الاستلام']]},{k:'amt',l:'المبلغ المستلم فعلياً',t:'num',w:1},{k:'note',l:'ملاحظة',t:'text',w:1}],row:{act:'edit',amt:r.recvAmt!=null?r.recvAmt:rem,note:r.recvNote||''},
    hint:`المتبقي حسب اليومية <b class="n">${fm(rem)}</b> ر.س — «إلغاء الاستلام» يرجّع المبلغ كامل لمحفظة ${esc(nameOf(r.by||''))}`,
    onSave:o=>{if(!guard())return;
      if(o.act==='undo'){['received','receivedBy','receivedAt','recvAmt','recvDiff','recvNote','recv2','handedBy','handedAt','recvReq','shortOk'].forEach(k=>delete r[k]);audit('إلغاء استلام','اليومية',`${r.branch} — ${r.date}`);commit('تم إلغاء الاستلام — المبلغ رجع لمحفظة الموظف','days');return}
      const a=Math.round((Number(o.amt)||0)*100)/100;if(a<0){toast('اكتب المبلغ');return}const d=Math.round((a-rem)*100)/100;const was=r.recvAmt;
      Object.assign(r,{recvAmt:a,recvDiff:d||null,recvNote:o.note||null});delete r.recv2;
      audit('تعديل استلام','اليومية',`${r.branch} — ${r.date} — ${fm(was)} ← ${fm(a)} ر.س`);commit(d<0?`تم — باقي ${fm(-d)} ر.س عند الموظف`:'تم تعديل الاستلام ✓','days')}});
}
document.addEventListener('click',e=>{const a=e.target.closest('[data-recvleft],[data-recvedit]');if(!a)return;e.preventDefault();const r=A.days.find(x=>x.id===(a.dataset.recvleft||a.dataset.recvedit));if(!r)return;a.dataset.recvleft?recvLeftForm(r):recvEditForm(r)});
function ownerForm(ym){
  ym=ym||VM;if(!isAdmin()){toast('تحديد المسؤول للمدير فقط');return}
  const ps=L('partners');if(!ps.length){toast('أضف الشركاء أولاً من الإعدادات ← الموظفون والشركاء');return}
  const a=ownRec(ym)||ARCH.months[ym]||{};
  openForm({title:'المسؤول عن '+ymName(ym),fields:[{k:'owner',l:'الشريك المسؤول',t:'seg',w:1,req:1,o:()=>ps.map(p=>[p,p])},{k:'ownerNote',l:'ملاحظة (اختياري)',t:'text',w:1}],row:{owner:a.owner||'',ownerNote:a.ownerNote||''},
    hint:'الشريك المسؤول يتابع يوميات الشهر واستلام النقد وإيداع الصناديق، ويطلع اسمه في التقارير و PDF.',
    onSave:o=>{if(!Array.isArray(A.owners))A.owners=[];let m=ownRec(ym);const old=monthOwner(ym);if(!m){m={ym};A.owners.push(m)}m.owner=o.owner;m.ownerNote=o.ownerNote||'';m.ownerBy=ME.username;m.ownerAt=new Date().toISOString();
      audit(old?'تعديل':'تحديد','المسؤول عن الشهر',`${ymName(ym)}: ${old?old+' ← ':''}${o.owner}`);commit('تم تحديد '+o.owner+' مسؤولاً عن '+ymName(ym),'owners')}});
}
const ownerChip=ym=>{const o=monthOwner(ym);return o?`<button type="button" class="ochip" data-owner="${ym||VM}" ${isAdmin()?'':'disabled'}><span class="oav">${esc(o.trim().slice(0,2))}</span><span><small>المسؤول عن ${esc(ymName(ym||VM))}</small><b>${esc(o)}</b></span>${isAdmin()?'<i>✎</i>':''}</button>`:isAdmin()?`<button type="button" class="ochip empty" data-owner="${ym||VM}"><span class="oav">+</span><span><small>${esc(ymName(ym||VM))}</small><b>حدد الشريك المسؤول</b></span></button>`:''};

/* ================= المزيد ================= */
V.more=()=>{
  const row=(href,ic,t,s,attr='')=>`<a class="mrow" href="${href}" ${attr}><span class="mi"><svg class="i"><use href="#${ic}"/></svg></span><span class="mt"><b>${t}</b>${s?`<small>${s}</small>`:''}</span><span class="mch">‹</span></a>`;
  const set=(k,ic,t,s)=>OFF_SET.has(k)?'':row('#setup',ic,t,s,`data-goset="${k}"`);
  const th=lsGet('roshan-theme')||'auto';
  return `<div class="mprof"><span class="aav">${esc((ME.name||'?').trim().slice(0,2))}</span><div><b>${esc(ME.name)}</b><small>@${esc(ME.username)} · ${isAdmin()?'شريك / مدير':isPartner()?'شريك':'موظف'}${!isAdmin()&&ME.branch&&ME.branch!=='all'?' · فرع '+esc(ME.branch):''}</small></div></div>
  ${ownerChip()?`<div class="mown">${ownerChip()}</div>`:''}

  ${(()=>{const I=moreItems(),fav=favGet().map(h=>I.find(x=>x.k===h)).filter(Boolean);
    const r=x=>`<div class="mfr">${row(x.h,x.ic,x.t,x.s,x.a||'')}<button type="button" class="mfav ${favGet().includes(x.k)?'on':''}" data-fav="${esc(x.k)}" aria-label="${favGet().includes(x.k)?'شيل من المفضلة':'أضف للمفضلة'}">★</button></div>`;
    return (fav.length?`<div class="mgrp" data-noacc><h4>⭐ المفضلة</h4><div class="mfavs">${fav.map(x=>`<a class="mfc" href="${x.h}" ${x.a||''}><svg class="i"><use href="#${x.ic}"/></svg>${esc(x.t)}</a>`).join('')}</div></div>`:`<div class="mfhint">اضغط ★ جنب أي صفحة عشان تثبّتها فوق في المفضلة</div>`)+
      [['المال'],['الأشخاص'],['المحل'],['المتابعة']].map(([g])=>{const L=I.filter(x=>x.g===g);return L.length?`<div class="mgrp"><h4>${g}</h4>${L.map(r).join('')}</div>`:''}).join('')})()}
  ${isAdmin()?`<div class="mgrp"><h4>الإدارة والإعدادات</h4>${set('feat','i-set','الميزات','شغّل أو اطفِ الميزات الإضافية')}${set('users','i-pr','المستخدمون والصلاحيات','الشركاء والموظفين')}${set('brand','i-rp','هوية البرنامج','الألوان والشعار')}${set('branches','i-br','الفروع والحسابات','')}${set('exp','i-wh','قوائم المصروفات والمستودع','')}${set('emp','i-pr','الموظفون والشركاء','')}${set('debt','i-db','الديون والصناديق والتصاريح','')}${set('audit','i-arch','سجل التعديلات','مين عدّل وش ومتى')}${set('backup','i-dl','النسخ الاحتياطي والتصدير','')}${set('org','i-set','بيانات المنشأة','')}</div>`:''}
  <div class="mgrp"><h4>الحساب</h4>
   <div class="mrow"><span class="mi"><svg class="i"><use href="#i-set"/></svg></span><span class="mt"><b>المظهر</b></span><span class="thsw" role="group">${[['light','فاتح'],['dark','داكن'],['auto','تلقائي']].map(([k,n])=>`<button type="button" data-mth="${k}" aria-pressed="${th===k}">${n}</button>`).join('')}</span></div>${typeof layRow==='function'?layRow():''}
   <div class="mrow fsrow"><span class="mi"><b style="font-size:15px">Aa</b></span><span class="mt"><b>حجم الخط <small id="fsVal" class="n">${getFS()}%</small></b>
     <span class="fsl"><span class="fsa s">ع</span><input type="range" id="fsRange" min="${FS_MIN}" max="${FS_MAX}" step="5" value="${getFS()}" aria-label="حجم الخط"><span class="fsa b">ع</span></span></span></div>
   <div class="mrow"><span class="mi">🔔</span><span class="mt"><b>نغمة الافتتاح</b></span><span class="thsw" role="group"><button type="button" data-snd="on" aria-pressed="${SND_ON()}">تشغيل</button><button type="button" data-snd="off" aria-pressed="${!SND_ON()}">إيقاف</button></span></div>
   <div class="mrow"><span class="mi"><svg class="i"><use href="#i-grid"/></svg></span><span class="mt"><b>اللغة · Language</b></span><span class="thsw" role="group"><button type="button" data-lang="ar" aria-pressed="${LANG==='ar'}">العربية</button><button type="button" data-lang="en" aria-pressed="${LANG==='en'}">English</button></span></div>
   ${FB_ON?`<button type="button" class="mrow" data-mpa="email"><span class="mi">✉️</span><span class="mt"><b>إيميل الاسترجاع</b><small>${(()=>{const e=AUTHN&&AUTHN.currentUser&&AUTHN.currentUser.email;return e&&!e.endsWith('@roshan-app.com')?esc(e):'غير مربوط — اربطه عشان تقدر تسترجع كلمة المرور'})()}</small></span><span class="mch">‹</span></button>`:''}
   <button type="button" class="mrow" data-mpa="upd"><span class="mi"><svg class="i"><use href="#i-refresh"/></svg></span><span class="mt"><b>تحديث</b><small>${esc(verLabel()||'جلب آخر نسخة')}</small></span><span class="mch">‹</span></button>
   <button type="button" class="mrow" data-mpa="pass"><span class="mi"><svg class="i"><use href="#i-key"/></svg></span><span class="mt"><b>تغيير كلمة المرور</b></span><span class="mch">‹</span></button>
   ${isAdmin()&&!FB_ON?set('security','i-key','مفتاح الاستعادة',''):''}
   ${isAdmin()?`<button type="button" class="mrow bad" data-mpa="reset"><span class="mi">🗑</span><span class="mt"><b>حذف البيانات وبداية جديدة</b><small>يمسح المدخلات ويبقي الإعدادات</small></span><span class="mch">‹</span></button>`:''}
   <button type="button" class="mrow bad" data-mpa="out"><span class="mi"><svg class="i"><use href="#i-out"/></svg></span><span class="mt"><b>تسجيل الخروج</b></span></button></div>
  <p class="mver">روشان · برنامج الحسابات</p>`;
};

/* ================= مديونية الشركاء + الاستلام ================= */
const pdRem=p=>Math.round(((Number(p.amount)||0)-(Number(p.paid)||0))*100)/100;
V.pdebts=()=>{
  const bs=myBranches();const rows=(A.partnerDebts||[]).filter(p=>String(p.date||'').startsWith(VM)&&bs.includes(p.branch));
  const old=(A.partnerDebts||[]).filter(p=>String(p.date||'')<VM+'-01'&&pdRem(p)>0&&bs.includes(p.branch));
  const sm=(a,k)=>a.reduce((x,p)=>x+(k==='rem'?pdRem(p):Number(p[k])||0),0);
  const by={};[...rows,...old].forEach(p=>{const o=by[p.name]||(by[p.name]={name:p.name,amount:0,paid:0,rem:0,items:[]});if(String(p.date).startsWith(VM)){o.amount+=Number(p.amount)||0;o.paid+=Number(p.paid)||0}o.rem+=pdRem(p);o.items.push(p)});
  const P=Object.values(by).sort((a,b)=>b.rem-a.rem);
  const item=p=>`<button type="button" class="pdi" data-ed="partnerDebts" data-id="${esc(p.id)}"><span>${esc(String(p.date).slice(5).split('-').reverse().join('/'))} · ${esc(p.branch)}${p.note?' · '+esc(p.note):''}</span><b class="n">${fm(p.amount)}</b>${pdRem(p)>0?`<em class="n">باقي ${fm(pdRem(p))}</em>`:pdRem(p)<0?`<em class="n over">زيادة سداد ${fm(-pdRem(p))}</em>`:'<em class="ok">مسدد ✓</em>'}</button>`;
  return `<div class="ph"><div><h2>مديونية الشركاء</h2><p>المبالغ اللي سحبها الشركاء من نقد الفروع خلال ${esc(mName())}، وسدادها.</p></div><div><button class="btn pri" data-act="addPd2"><svg class="i"><use href="#i-plus"/></svg>دين على شريك</button></div></div>
  <div class="kpis">${kpi('ديون '+mName(),sm(rows,'amount'),rows.length+' عملية','main')}${kpi('المسدد',sm(rows,'paid'))}${kpi('المتبقي على الشركاء',sm(rows,'rem')+sm(old,'rem'),sm(rows,'rem')+sm(old,'rem')<0?'السداد أكثر من الدين بـ '+fm(-(sm(rows,'rem')+sm(old,'rem'))):old.length?'يشمل '+fm(sm(old,'rem'))+' من شهور سابقة':'',(sm(rows,'rem')+sm(old,'rem'))>0?'bad':(sm(rows,'rem')+sm(old,'rem'))<0?'':'good')}</div>
  ${P.length?`<div class="pdg">${P.map(o=>`<div class="pdc"><div class="pdh"><span class="oav">${esc(o.name.trim().slice(0,2))}</span><div><b>${esc(o.name)}</b><small>${o.items.length} عملية · مسدد ${fm(o.paid)}</small></div><b class="n ${o.rem>0?'bad':o.rem<0?'over':'ok'}">${o.rem?fm(o.rem):'✓'}</b></div><div class="pdl">${o.items.sort((a,b)=>String(b.date).localeCompare(a.date)).map(item).join('')}</div></div>`).join('')}</div>`:'<div class="empty card">لا توجد ديون على الشركاء في هذا الشهر ✓</div>'}`;
};
function cashPending(){
  const out={};for(const r of A.days){if(r.received||!myBranches().includes(r.branch)||String(r.date)>todayIso())continue;
    const rem=(Number(r.cash)||0)-((Number(r.wh)||0)+(Number(r.gas)||0)+(Number(r.fuel)||0)+(Number(r.other)||0)+(Number(r.pd)||0));if(rem<=0)continue;
    const o=out[r.branch]||(out[r.branch]={n:0,sum:0,months:new Set()});o.n++;o.sum+=rem;o.months.add(String(r.date).slice(0,7))}
  return out;
}
function partnerOwed(){const by={};(A.partnerDebts||[]).filter(p=>myBranches().includes(p.branch)).forEach(p=>{by[p.name]=(by[p.name]||0)+pdRem(p)});if(typeof pdBal==='function'){const b=pdBal(myBranches(),null);Object.entries(b).forEach(([k,z])=>{by[k]=(by[k]||0)+z.rem})}for(const k in by)if(by[k]<=0.009)delete by[k];return by}
function walletBadge(){const a=Object.values(cashPending()).reduce((s,o)=>s+o.n,0),b=Object.keys(partnerOwed()).length;const e=$('#walletN'),r=$('#recvN');if(e){e.hidden=!b;e.textContent=b}if(r){r.hidden=!a;r.textContent=a>99?'99+':a}}
/* cash to hand over: the day's cash after its expenses, plus partner repayments the cashier took in that day */
const pdRecvOf=r=>(Array.isArray(r&&r.pdR)?r.pdR:[]).reduce((a,x)=>a+(Number(x.a)||0),0);
const dayRem=r0=>{const r=adjRow(r0);return (Number(r.cash)||0)-((Number(r.wh)||0)+(Number(r.gas)||0)+(Number(r.fuel)||0)+(Number(r.other)||0)+(Number(r.pd)||0))+pdRecvOf(r0);}
function recvSheet(){
  const pend=A.days.filter(r=>!r.received&&myBranches().includes(r.branch)&&String(r.date)<=todayIso()&&dayRem(r)>0).sort((a,b)=>String(a.date).localeCompare(b.date));
  const by={};pend.forEach(r=>(by[r.branch]=by[r.branch]||[]).push(r));const tot=pend.reduce((a,r)=>a+dayRem(r),0);
  const recent=A.days.filter(r=>r.received&&r.receivedAt&&myBranches().includes(r.branch)).sort((a,b)=>String(b.receivedAt).localeCompare(a.receivedAt)).slice(0,5);
  const dl=d=>{const x=new Date(d+'T00:00');return WD[x.getDay()]+' '+x.getDate()+' '+MONTHS[x.getMonth()]};const cc=r=>canConfirmRecv(String(r.date).slice(0,7));const ow=monthOwner(VM);
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="استلام المبالغ"><div class="grab"></div>
   <div class="rhead"><svg class="i"><use href="#i-cash"/></svg><div><h3>استلام المبالغ</h3><small>المسؤول عن ${esc(ymName(VM))}: ${esc(ow||'لم يُحدَّد')}${canConfirmRecv(VM)?' — أنت تأكد الاستلام':''}</small></div><b class="n ${tot?'bad':''}">${fm(tot)}</b></div>
   ${pend.length?Object.entries(by).map(([b,rs])=>`<div class="rbr"><div class="rbh"><b>فرع ${esc(b)}</b><span>${rs.length} يوم · ${fm(rs.reduce((a,r)=>a+dayRem(r),0))} ر.س</span>${rs.every(cc)?`<button type="button" class="btn sm pri" data-rall="${esc(b)}">تأكيد الكل</button>`:''}</div>
     ${rs.map(r=>`<div class="rday"><span>${esc(dl(r.date))}<small class="${r.handedBy?'hd':'nh'}">${r.handedBy?'سلّمه '+esc(nameOf(r.handedBy))+' — بانتظار التأكيد':'لم يُسلَّم بعد'}</small></span><b class="n">${fm(dayRem(r))}</b>${cc(r)?`<button type="button" class="btn sm ${r.handedBy?'pri':''}" data-rone="${r.id}">تأكيد</button>`:''}</div>`).join('')}</div>`).join('')
   :'<div class="wok">✓ كل المبالغ مستلمة</div>'}
   ${recent.length?`<h4 class="rlast">آخر استلام</h4>${recent.map(r=>`<div class="rday done"><span>فرع ${esc(r.branch)} · ${esc(dl(r.date))}<small>${r.handedBy?esc(nameOf(r.handedBy))+' ← ':''}${esc(nameOf(r.receivedBy||''))}${r.recvDiff?' · فرق '+fm(r.recvDiff):''}</small></span><b class="n">${fm(dayRem(r))}</b></div>`).join('')}`:''}
  </div></div>`;
  $('#ov').onclick=e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}
    const one=e.target.closest('[data-rone]');if(one){const r=A.days.find(x=>x.id===one.dataset.rone);if(!r)return;$('#ovl').innerHTML='';recvConfirm(r,()=>setTimeout(recvSheet,50));return}
    const all=e.target.closest('[data-rall]');if(all){if(!all.dataset.c){all.dataset.c=1;all.textContent='تأكيد؟';return}if(!guard())return;const b=all.dataset.rall;let n=0,q=0,s=0;for(const r of A.days){if(r.branch===b&&!r.received&&String(r.date)<=todayIso()&&dayRem(r)>0){if(!canConfirmRecv(String(r.date).slice(0,7)))continue;s+=dayRem(r);recvOrReq(r)==='q'?q++:n++}}
      if(n||q){audit('استلام','اليومية',`${b} — ${n} يوم${q?' · '+q+' طلب':''} — ${fm(s)} ر.س`);commit(recvMsg(n,q),'days')}recvSheet()}};
}
function walletSheet(){
  const ps=Object.entries(partnerOwed()).sort((a,b)=>b[1]-a[1]);const pt=ps.reduce((a,x)=>a+x[1],0);
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="ديون الشركاء"><div class="grab"></div>
   <div class="rhead"><svg class="i"><use href="#i-users"/></svg><div><h3>ديون على الشركاء</h3><small>المتبقي على كل شريك</small></div><b class="n ${pt?'bad':''}">${fm(pt)}</b></div>
   ${ps.length?ps.map(([n,v])=>`<div class="wrow"><div><span class="oav">${esc(n.trim().slice(0,2))}</span><b>${esc(n)}</b></div><b class="n bad">${fm(v)}</b></div>`).join(''):'<div class="wok">✓ لا توجد ديون على الشركاء</div>'}
   <a class="btn" href="#pdebts" style="width:100%;margin-top:12px">صفحة مديونية الشركاء</a></div></div>`;
  $('#ov').onclick=e=>{if(e.target.id==='ov'||e.target.closest('a'))$('#ovl').innerHTML=''};
}

/* ================= قاعدة بيانات الموظفين ================= */
F.staff={fields:[{k:'name',l:'اسم الموظف',t:'text',req:1,w:1},{k:'basic',l:'الراتب الأساسي',t:'num',req:1},{k:'payDay',l:'يوم الاستحقاق في الشهر',t:'num',min:1,max:31,req:1},
  {k:'title',l:'المسمى الوظيفي',t:'sel',o:()=>L('jobTitles')},{k:'branch',l:'الفرع',t:'sel',o:()=>L('branches')},{k:'nationality',l:'الجنسية',t:'sel',o:()=>L('nationalities')},{k:'phone',l:'الجوال',t:'text'},
  {k:'start',l:'تاريخ التعيين',t:'date'},
  {k:'status',l:'الحالة',t:'seg',w:1,req:1,o:()=>[['active','على رأس العمل'],['leave','إجازة'],['inactive','غير نشط']]},
  {k:'leaveStart',l:'بداية الإجازة',t:'date',req:1,show:o=>o.status==='leave'},{k:'leaveEnd',l:'نهاية الإجازة',t:'date',req:1,show:o=>o.status==='leave'},
  {k:'returnDate',l:'تاريخ المباشرة (العودة)',t:'date',req:1,show:o=>o.status==='leave'},
  {k:'leavePaid',l:'استثناء: يُصرف راتب شهر المباشرة كامل (مثلاً باشر يوم 15)',t:'bool',w:1,show:o=>o.status==='leave'},
  {k:'leaveNote',l:'نوع الإجازة / ملاحظة',t:'text',w:1,show:o=>o.status==='leave'},
  {k:'iqamaNo',l:'رقم الإقامة / الهوية',t:'text'},{k:'iqamaEnd',l:'انتهاء الإقامة',t:'date'},{k:'workPermitEnd',l:'انتهاء رخصة العمل',t:'date'},{k:'healthEnd',l:'انتهاء الشهادة الصحية',t:'date'},{k:'insuranceEnd',l:'انتهاء التأمين الطبي',t:'date'},{k:'passportEnd',l:'انتهاء الجواز',t:'date'},{k:'contractEnd',l:'انتهاء العقد',t:'date'},
  {k:'note',l:'ملاحظة',t:'text',w:1}]};
const stStatus=s=>s.status||(s.active===false?'inactive':'active');
const isWorking=s=>stStatus(s)!=='inactive';
/* unpaid leave days of a staff member inside month ym (salary counts again from the return date) */
function leaveDaysIn(s,ym){
  const lv=[...(s.leaves||[])];if(stStatus(s)==='leave'&&s.leaveStart&&!lv.some(l=>l.start===s.leaveStart))lv.push({start:s.leaveStart,end:s.leaveEnd,ret:s.returnDate,paid:s.leavePaid});
  const n=Number(ymEnd(ym).slice(8));let days=0;const det=[];
  for(const l of lv){if(!l.start)continue;if(l.paid&&l.ret&&String(l.ret).slice(0,7)===ym)continue;const stop=l.ret||(l.end?(()=>{const d=new Date(l.end);d.setDate(d.getDate()+1);return d.toISOString().slice(0,10)})():null);
    let c=0;for(let d=1;d<=n;d++){const ds=ym+'-'+String(d).padStart(2,'0');if(ds>=l.start&&(!stop||ds<stop))c++}
    if(c){days+=c;det.push(`إجازة ${l.start} → ${l.end||'—'} · يباشر ${l.ret||'—'} (${c} يوم بدون راتب)`)}}
  return {days:Math.min(days,n),n,note:det.join(' | ')};
}
function leaveDeduction(s,ym){const {days,n,note}=leaveDaysIn(s,ym);return {ded:days?Math.round((Number(s.basic)||0)*days/n):0,note}}
function syncLeavePayroll(s){ // update unpaid, unconfirmed payroll rows for this employee
  for(const p of A.payroll){if(p.name!==s.name||p.confirmed||Object.values(p.pay||{}).some(v=>Number(v)))continue;
    const {ded,note}=leaveDeduction(s,p.month);p.deduction=ded;p.leaveNote=note||null;dirty.add('payroll')}
}
function staffForm(id){
  const r0=id?(A.staff||[]).find(s=>s.id===id):{payDay:28,status:'active'};if(!r0)return;const r=r0;const row={...r0,status:stStatus(r0)};
  openForm({title:id?'تعديل موظف':'موظف جديد',fields:F.staff.fields,row,hint:'الراتب ويوم الاستحقاق يُستخدمون تلقائياً عند إضافة رواتب كل شهر. في الإجازة يُحسب الراتب من تاريخ المباشرة. الاستثناء: يُصرف راتب شهر المباشرة كامل.',
    onSave:o=>{A.staff=A.staff||[];if(id&&o.name&&o.name!==r.name){const old=r.name;A.payroll.forEach(p=>{if(p.name===old)p.name=o.name});A.empDocs.forEach(p=>{if(p.name===old)p.name=o.name});dirty.add('payroll');dirty.add('empDocs')}
      if(!L('employees').includes(o.name))A.lists.employees=[...L('employees'),o.name];
      o.active=o.status!=='inactive';
      if(o.status==='leave'){if(o.returnDate&&o.leaveStart&&o.returnDate<o.leaveStart){toast('تاريخ المباشرة لازم يكون بعد بداية الإجازة');return}
        const lv=(r.leaves||[]).filter(l=>l.start!==o.leaveStart);lv.push({start:o.leaveStart,end:o.leaveEnd,ret:o.returnDate,paid:!!o.leavePaid,note:o.leaveNote||''});o.leaves=lv.sort((a,b)=>String(a.start).localeCompare(b.start))}
      if(id){Object.assign(r,o);audit('تعديل','الموظفين',r.name+(o.status==='leave'?' — إجازة '+o.leaveStart+' → '+o.leaveEnd:''))}else{o.id=uid('st');A.staff.push(o);audit('إضافة','الموظفين',o.name)}
      syncLeavePayroll(id?r:o);commit('تم الحفظ','staff','payroll')},
    onDel:id&&canDel()?()=>{A.staff=A.staff.filter(s=>s.id!==id);audit('حذف','الموظفين',r.name);commit('تم الحذف','staff')}:null});
}
const staffTag=s=>{const t=stStatus(s);if(t==='inactive')return tag('غير نشط','bad');if(t==='leave')return tag('إجازة حتى '+(s.leaveEnd||'—')+(s.returnDate?' · يباشر '+s.returnDate:'')+(s.leavePaid?' · شهر المباشرة كامل':''),'warn');return ''};
/* who can be a "جهة الصرف": partners + staff on the job + app users (+ any legacy names) */
function spenderOpts(cur){const s=new Set();(L('partners')||[]).forEach(x=>x&&s.add(x));(A.staff||[]).filter(x=>stStatus(x)!=='inactive').forEach(x=>x.name&&s.add(x.name));
  (typeof USERS!=='undefined'?USERS:[]).filter(u=>u.active!==false&&u.name).forEach(u=>s.add(u.name));(L('spenders')||[]).forEach(x=>x&&s.add(x));if(cur)s.add(cur);return [...s]}
const payDayOf=name=>{const s=(A.staff||[]).find(x=>x.name===name);return s?Number(s.payDay)||null:null};
function lateSalaries(){
  if(VM>thisMonth())return [];const today=VM<thisMonth()?99:new Date().getDate();
  return S.payroll.map(payrollRow).filter(p=>p.left>0&&payDayOf(p.name)&&today>payDayOf(p.name));
}
function missingStaffPay(){const have=new Set(S.payroll.map(p=>p.name));return (A.staff||[]).filter(s=>isWorking(s)&&!have.has(s.name))}
function addMonthPayroll(){
  if(!guard())return;const m=missingStaffPay();if(!m.length){toast('كل الموظفين مضافين لهذا الشهر');return}
  m.forEach(s=>{const {ded,note}=leaveDeduction(s,VM);A.payroll.push({id:uid('pa'),month:VM,name:s.name,basic:Number(s.basic)||0,deduction:ded,leaveNote:note||null,otDays:0,pay:{},confirmed:false,by:ME.username})});
  audit('إضافة','الرواتب',`${m.length} موظف من قاعدة الموظفين — ${mName()}`);commit(`تمت إضافة رواتب ${m.length} موظف لـ ${mName()}`,'payroll');
}
V.staff=()=>{
  const L0=(A.staff||[]).slice().sort((a,b)=>(stStatus(a)==='inactive')-(stStatus(b)==='inactive')||String(a.name).localeCompare(b.name,'ar'));
  const act=L0.filter(isWorking);const tot=act.reduce((a,s)=>a+(Number(s.basic)||0),0);
  const byDay={};act.forEach(s=>{const d=Number(s.payDay)||0;byDay[d]=(byDay[d]||0)+(Number(s.basic)||0)});
  return `<div class="ph"><div><h2>قاعدة بيانات الموظفين</h2><p>بيانات ثابتة لكل موظف: الراتب الأساسي ويوم الاستحقاق. منها تنضاف رواتب كل شهر بضغطة.</p></div><div><button class="btn pri" data-act="addStaff"><svg class="i"><use href="#i-plus"/></svg>موظف جديد</button></div></div>
  <div class="kpis">${kpi('إجمالي الرواتب الشهرية',tot,act.length+' موظف على رأس العمل','main')}${Object.keys(byDay).sort((a,b)=>a-b).slice(0,3).map(d=>kpi('يستحق يوم '+d,byDay[d])).join('')}</div>
  ${L0.length?`<div class="wgrid">${L0.map(s=>`<button type="button" class="wcard ${stStatus(s)==='inactive'?'auto':''}" data-staff="${esc(s.id)}"><div class="wtop"><span class="wav" style="--h:${[...String(s.name)].reduce((h,c)=>h+c.charCodeAt(0),0)%360}">${esc(String(s.name).trim()[0]||'?')}</span><div class="wname"><b>${esc(s.name)}</b><small>${esc([s.title,s.branch,s.nationality].filter(Boolean).join(' · '))}</small></div><b class="wamt n">${fm(s.basic)}<small> ر.س</small></b></div><div class="wfoot">${tag('يستحق يوم '+(s.payDay||'—'),'p')}${staffTag(s)}${s.phone?`<span class="wnote" dir="ltr">${esc(s.phone)}</span>`:''}</div></button>`).join('')}</div>`:'<div class="empty card">ما فيه موظفين بعد — أضف أول موظف</div>'}`;
};

/* one-time: job titles & nationalities set by the owner (v3) */
function ensureLists(){
  if(!isAdmin())return;const first=(A.listVer||0)<3;
  if(first){A.lists.jobTitles=['شيف غربي','شيف شرقي','شيف معجنات وموالح','مساعد شيف','سائق','كاشير','مندوب','أمين مستودع'];A.lists.nationalities=['السعودية 🇸🇦','مصر 🇪🇬','سوريا 🇸🇾','بنغلاديش 🇧🇩','الهند 🇮🇳','اليمن 🇾🇪','قبائل نازحة'];}
  const NM={'سعودي':'السعودية 🇸🇦','سعودية':'السعودية 🇸🇦','السعودية':'السعودية 🇸🇦','مصري':'مصر 🇪🇬','مصر':'مصر 🇪🇬','سوري':'سوريا 🇸🇾','سوريا':'سوريا 🇸🇾','بنجلاديشي':'بنغلاديش 🇧🇩','بنغلاديشي':'بنغلاديش 🇧🇩','بنقالي':'بنغلاديش 🇧🇩','هندي':'الهند 🇮🇳','الهند':'الهند 🇮🇳','يمني':'اليمن 🇾🇪','اليمن':'اليمن 🇾🇪'};
  let ch=false;[...(A.empDocs||[]),...(A.staff||[])].forEach(r=>{if(r.nationality&&NM[r.nationality]&&NM[r.nationality]!==r.nationality){r.nationality=NM[r.nationality];ch=true}});
  if(first||ch){A.listVer=3;commit('','empDocs','staff')}
}


/* ===== wipe entries to start fresh (admin) ===== */
function resetForm(){if(!isAdmin())return;
  const opt=(k,l,d,on)=>`<label class="rsto"><input type="checkbox" data-rs="${k}" ${on?'checked':''}><span><b>${l}</b><small>${d}</small></span></label>`;
  $('#ovl').innerHTML=`<div class="ov" id="ov"><form class="modal" id="rsf"><header><h3>حذف البيانات وبداية جديدة</h3></header><div class="mb">
   <div class="hint" style="background:#fdecec;color:var(--bad)">⚠️ الحذف نهائي وما يرجع. نزّل نسخة احتياطية أول — الزر تحت.</div>
   ${opt('tx','كل المدخلات اليومية والمالية','اليوميات، المستودع، المصروفات، الرواتب، حركات الشركات، الصناديق، ديون الشركاء، الضريبة، الأرشيف',1)}
   ${opt('creditors','الشركات والموردين','أسماء الشركات وأرصدتها الافتتاحية',0)}
   ${opt('staff','قاعدة الموظفين','الموظفين ورواتبهم',0)}
   ${opt('docs','التصاريح والوثائق','الرخص ووثائق الموظفين',0)}
   <p class="fnote">يبقى: الإعدادات والقوائم والفروع والمستخدمين وبيانات المنشأة وسجل التعديلات.</p>
   <div class="fl w"><label for="rsTxt">للتأكيد اكتب: حذف</label><input id="rsTxt" autocomplete="off"></div><div class="hint" id="rsErr" hidden style="color:var(--bad)"></div></div>
   <footer><button class="btn del" type="submit">حذف نهائي</button><button class="btn" type="button" id="rsb">نسخة احتياطية</button><button class="btn" type="button" id="rsc">إلغاء</button></footer></form></div>`;
  $('#rsc').onclick=()=>$('#ovl').innerHTML='';$('#rsb').onclick=()=>saveFile(`روشان-نسخة-كاملة-${todayIso()}.json`,new Blob([JSON.stringify(exportBackup())],{type:'application/json'}));
  $('#rsf').onsubmit=e=>{e.preventDefault();if($('#rsTxt').value.trim()!=='حذف'){const x=$('#rsErr');x.hidden=false;x.textContent='اكتب كلمة «حذف» بالضبط';return}
    const on=k=>document.querySelector(`[data-rs=${k}]`).checked;const keys=[];
    if(on('tx')){Object.keys(MONTHLY).filter(k=>k!=='audit').forEach(k=>{A[k]=[];keys.push(k)});A.funds=(A.funds||[]).map(f=>({...f,opening:0}));keys.push('funds');ARCH={months:{}};keys.push('archive')}
    if(on('creditors')){A.creditors=[];A.companies=[];A.fixedExp=[];keys.push('creditors','companies','fixedExp')}if(on('staff')){A.staff=[];keys.push('staff')}if(on('docs')){A.permits=[];A.empDocs=[];keys.push('permits','empDocs')}
    if(!keys.length){$('#ovl').innerHTML='';return}
    audit('حذف','الإعدادات','بداية جديدة — '+['tx','creditors','staff','docs'].filter(on).join('، '));$('#ovl').innerHTML='';tabState.cred=null;commit('تم الحذف — البرنامج جاهز لبداية جديدة',...keys)};
}

/* ===== employee approves a receive request (handover) ===== */
function approveHandover(r,ok){if(!r||!r.recvReq||r.by!==ME.username)return;if(!guard())return;const q=r.recvReq,rem=dayRem(r);
  if(ok&&r.received){const a=Number(q.amt)||0;recvAdd(r,a,q.by,q.note);r.handedBy=ME.username;r.recvReq=null;
    audit('تسليم الباقي','اليومية',`${r.branch} — ${r.date} — ${fm(a)} ر.س لـ ${nameOf(q.by)}`);commit('تم تسليم الباقي ✓','days');return}
  if(ok){const a=Number(q.amt)||0,d=Math.round((a-rem)*100)/100;Object.assign(r,{received:true,receivedBy:q.by,receivedAt:new Date().toISOString(),recvAmt:a,recvDiff:d||null,recvNote:q.note||null,handedBy:ME.username,handedAt:new Date().toISOString(),recvReq:null});
    audit('تسليم','اليومية',`${r.branch} — ${r.date} — ${fm(a)} ر.س لـ ${nameOf(q.by)}`);commit('تم التسليم ✓','days')}
  else{r.recvReq=null;audit('رفض تسليم','اليومية',`${r.branch} — ${r.date} — طلب ${nameOf(q.by)}`);commit('رفضت الطلب','days')}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-hov]');if(!b)return;const r=A.days.find(x=>x.id===b.dataset.hov);approveHandover(r,b.dataset.ok==='1')});

/* المزيد: every page in groups; ★ pins it to the favourites row (kept per user on this phone) */
function favGet(){try{return JSON.parse(lsGet('roshan-fav-'+(ME&&ME.username||''))||'[]')||[]}catch(e){return []}}
function moreItems(){const A0=[],add=(k,g,h,ic,t,s,ok,a)=>{if(ok)A0.push({k,g,h,ic,t,s,a})};const adm=isAdmin(),lean=fullHome()&&!ALLF;
  const multi=can('wallet')&&myBranches().filter(b=>salesBranches(S).includes(b)).length>1;
  add('reports','المال','#reports','i-files','كل التقارير','PDF وصورة وExcel',RPT().some(g=>g[1].some(x=>can(x[4]))));
  add('flow','المال','#flow','i-wallet','تقرير وسائل الدفع','وش دخل، وين راح، وش الباقي — ومطابقة البنك',can('profit'));
  add('finrep','المال','#finrep','i-chart','التقرير المالي الشامل','الإيرادات والمصروفات والسيولة والالتزامات',can('profit'));
  add('profit','المال','#profit','i-chart','صافي الأرباح','المبيعات ناقص كل المصروفات',can('profit'));
  add('boxes','المال','#boxes','i-fund','الصناديق','الأزمات والأعياد والشرايح',fullHome()&&can('boxes'));
  add('funds','المال','#funds','i-fund','صناديق الدعم','الأرصدة والسياسة',can('funds')&&!fullHome());
  add('tax','المال','#tax','i-tax','ضريبة القيمة المضافة','الإقرار الربع سنوي',adm&&can('tax'));
  add('vat','المال','#vat','i-tax','الضريبة','الإقرار والمشتريات الخاضعة',!adm&&can('vat'));
  add('report','المال','#report','i-rp','التقرير المالي','الإيرادات والمدفوعات والصافي',can('report'));
  add('archive','المال','#archive','i-arch','أرشيف الشهور','إقفال الشهر وتقاريره',can('archive'));
  add('salaries','الأشخاص','#salaries','i-users','الموظفين والرواتب','الراتب والإضافي والحسم والوثائق',adm&&can('salaries'));
  add('pdebts','الأشخاص','#wallet','i-pr','ديون الشركاء','السحبيات والسداد والمتبقي',typeof canPdPay==='function'&&canPdPay()&&can('wallet'),'data-wbr="__pd"');
  add('daily','المحل','#daily','i-ex','اليومية','إدخال ومراجعة يوميات الفروع',lean&&can('daily'));
  add('deposits','المحل','#deposits','i-files','المناسبات','العرابين والمواعيد القادمة',can('deposits')&&fullHome()&&fOn('deps'));
  add('companies','المحل','#companies','i-db','الشركات','الرقم الضريبي ونوع التوريد',can('companies'));
  add('invoices','المحل','#invoices','i-files','فواتير الشركات','المسجلة والمستحقة',can('invoices')||adm);
  add('costmt','المحل','#costmt','i-files','كشف حساب الشركات','فواتير كل شركة وسدادها',adm,'data-cost=""');
  add('fixedexp','المحل','#fixedexp','i-cal','المصروفات الثابتة','الإيجار والكهرباء والاشتراكات',adm&&can('fixedexp'));
  add('whrep','المحل','#whrep','i-spend','التقرير الشامل للمستودع','الوارد والمصروف وديون الموردين',can('whrep'));
  add('cars','المتابعة','#cars','i-cal','السيارات','الاستمارة والتأمين والفحص'+((()=>{const n=(A.cars||[]).flatMap(carDocs).filter(d=>d.days<=60).length;return n?' — '+n+' تحتاج تجديد':''})()),can('cars'));
  add('docs','المتابعة','#docs','i-doc','التصاريح والوثائق','الإقامات والرخص والعقود',can('docs'));
  return A0}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fav]');if(!b)return;e.preventDefault();e.stopPropagation();const k=b.dataset.fav,f=favGet(),i=f.indexOf(k);if(i>=0)f.splice(i,1);else f.push(k);lsSet('roshan-fav-'+(ME&&ME.username||''),JSON.stringify(f));render()},true);
