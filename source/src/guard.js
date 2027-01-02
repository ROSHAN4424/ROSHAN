/* ================= guards: month lock, duplicate warnings, permits renewal, daily summary, warehouse return, automatic backup ================= */

/* ---- 1. month lock: once the owner closes a month, only the owner can add, change or delete anything dated in it ---- */
const lockM=()=>((A.biz||{}).lockM)||{};
const isLockedD=d=>!!d&&!!lockM()[String(d).slice(0,7)];
function lockMsg(...ds){if(typeof isAdmin==='function'&&isAdmin())return '';const d=ds.find(isLockedD);return d?`شهر ${ymName(String(d).slice(0,7))} مقفل — ما يمديك تضيف أو تعدّل أو تحذف فيه. كلّم المدير`:''}
function lockCard(R){if(!isAdmin()||!R||String(R.from).slice(0,7)!==String(R.to).slice(0,7))return '';const ym=String(R.from).slice(0,7),L=lockM()[ym];
  return `<div class="card lockc ${L?'on':''}"><div class="lockr"><span>${L?'🔒':'🔓'} <b>شهر ${esc(ymName(ym))} ${L?'مقفل':'مفتوح'}</b><small>${L?`قفلته ${esc(nameOf(L.by||''))} — ${esc(dl2(String(L.at).slice(0,10)))}. الموظفين ما يقدرون يعدّلون فيه، وأنت تقدر.`:'بعد ما تراجع الشهر اقفله، عشان أرقامه ما تتغير بعد التقارير.'}</small></span>
   <button type="button" class="btn sm ${L?'':'pri'}" data-lockm="${ym}">${L?'فتح الشهر':'إقفال الشهر'}</button></div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lockm]');if(!b||!isAdmin())return;e.preventDefault();const ym=b.dataset.lockm,L=lockM()[ym];
  askSheet(L?`تفتح شهر ${esc(ymName(ym))}؟ الموظفين يقدرون يعدّلون فيه مرة ثانية.`:`تقفل شهر ${esc(ymName(ym))}؟<br><small>الموظفين ما يقدرون يضيفون أو يعدّلون أو يحذفون أي شي بتاريخه. أنت تقدر تفتحه أي وقت.</small>`,L?'فتح الشهر':'إقفال الشهر',()=>{
    const m={...lockM()};if(L)delete m[ym];else m[ym]={by:ME.username,at:new Date().toISOString()};A.biz={...(A.biz||{}),lockM:m};audit(L?'فتح الشهر':'إقفال الشهر','الإعدادات',ymName(ym));commit(L?'انفتح الشهر':'انقفل الشهر 🔒')})});

/* ---- 2. duplicate warnings: same card, same amount, same day (or the same partner paying the same amount within 3 days) ---- */
function spSoftDup(pot,o,ref){const a=SPN(o.amt);if(!a)return '';const who=String(o.coName||o.desc||'').trim();
  const d=(A.spend||[]).find(x=>x.pot===pot&&x.dir==='out'&&Math.abs(SPN(x.amt)-a)<0.01&&x.date===o.date&&(!ref||x.fxId===ref||x.stId===ref||x.coId===ref||!(x.fxId||x.stId||x.coId))&&(!who||!x.desc&&!x.coName||String(x.coName||x.desc||'').trim()===who||ref));
  return d?`فيه مصروف ${fm(a)} ر.س مسجّل بنفس اليوم على نفس البطاقة${d.desc||d.coName?` (${String(d.desc||d.coName)})`:''}`:''}
function pdSoftDup(o){const a=SPN(o.amt),p=o.p;if(!a||!p)return '';const t=new Date(o.date||todayIso()).getTime(),near=d=>Math.abs(new Date(d).getTime()-t)<=3*864e5;
  const s=(A.spend||[]).find(x=>x.pot==='pdpay'&&x.p===p&&Math.abs(SPN(x.amt)-a)<0.01&&near(x.date));
  if(s)return `فيه سداد ${fm(a)} ر.س من ${p} مسجّل ${s.src==='day'?'من الكاشير':''} بتاريخ ${s.date}`;
  const d=(A.days||[]).find(r=>near(r.date)&&(r.pdR||[]).some(x=>x.p===p&&Math.abs(SPN(x.a)-a)<0.01));
  return d?`الكاشير استلم ${fm(a)} ر.س من ${p} في يومية فرع ${d.branch} (${d.date})`:''}

/* ---- 3. permits: what needs renewing, a quick «جددتها», and entries that look repeated ---- */
function permitsTop(){const P=(A.permits||[]).map(p=>({...p,...docStatus(p.end)})).filter(p=>p.days!=null);const need=P.filter(p=>p.days<=30).sort((a,b)=>a.days-b.days);
  const g={};(A.permits||[]).forEach(p=>{const nk=x=>typeof nmKey==='function'?nmKey(x):String(x||'').trim(),k=nk(p.type)+'|'+nk(p.entity)+'|'+String(p.number||'').trim();(g[k]=g[k]||[]).push(p)});const dups=Object.values(g).filter(l=>l.length>1);
  if(!need.length&&!dups.length)return '';
  return `${need.length?`<div class="card pmn"><header><h3>🔁 يحتاج تجديد</h3><small>${need.length}</small></header><div class="wdays">${need.map(p=>`<div><span><b>${esc(p.type)}</b><small> — ${esc(p.entity)} · ${p.days<0?`منتهي من ${-p.days} يوم`:`باقي ${p.days} يوم`}</small></span>${isAdmin()?`<button type="button" class="btn sm ${p.days<0?'pri':''}" data-renew="${esc(p.id)}">جددتها</button>`:''}</div>`).join('')}</div></div>`:''}
  ${dups.length?`<div class="card pmd"><header><h3>⚠️ وثائق شكلها مكررة</h3></header><div class="wdays">${dups.map(l=>`<div><span><b>${esc(l[0].type)}</b><small> — ${esc(l[0].entity)} · مسجّلة ${l.length} مرات (${l.map(x=>esc(x.end||'—')).join('، ')})</small></span></div>`).join('')}</div><p class="hint" style="margin:0 16px 12px">إذا هي وثيقة وحدة احذف الزايدة من الجدول تحت. إذا هي سيارتين أو وثيقتين، اكتب رقم الوثيقة لكل وحدة عشان تتميز.</p></div>`:''}`}
{const _vd=V.docs;V.docs=()=>{const h=_vd();if(tabState.docs!=='permits')return h;const i=h.indexOf('<div class="kpis">');return i<0?permitsTop()+h:h.slice(0,i)+permitsTop()+h.slice(i)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-renew]');if(!b||!isAdmin())return;e.preventDefault();const p=(A.permits||[]).find(x=>x.id===b.dataset.renew);if(!p)return;
  const nx=(()=>{const d=new Date(p.end||todayIso());if(d<new Date())return '';d.setFullYear(d.getFullYear()+1);return d.toISOString().slice(0,10)})();
  openForm({title:'تجديد — '+p.type,row:{start:todayIso(),end:nx,number:p.number||''},hint:`${esc(p.entity)} · كانت تنتهي ${esc(p.end||'—')}`,
    fields:[{k:'start',l:'تاريخ التجديد',t:'date',req:1},{k:'end',l:'تاريخ الانتهاء الجديد',t:'date',req:1,valid:v=>v&&v<=todayIso()?'تاريخ الانتهاء لازم يكون بعد اليوم':''},{k:'number',l:'رقم الوثيقة',t:'text',w:1}],
    onSave:o=>{const was=p.end;Object.assign(p,{start:o.start,end:o.end,number:o.number||p.number||''});audit('تجديد','التصاريح',`${p.type} — ${p.entity}: ${was||'—'} ← ${o.end}`);commit('تم التجديد ✓','permits')}})},true);

/* ---- 4. end-of-day summary, ready to send on WhatsApp ---- */
function daySummaryText(date){const N=x=>Number(x)||0,bs=myBranches(),days=(A.days||[]).filter(d=>d.date===date&&bs.includes(d.branch));const L=[`📊 ملخص ${dl2(date)} — ${A.shop&&A.shop.name||'روشان'}`,''];
  let tot=0,ex=0;bs.forEach(b=>{const d=days.find(x=>x.branch===b);if(!d){L.push(`🏪 فرع ${b}: ⏳ ما انحفظت يومية`);return}const r=adjRow(d),bank=Object.values(r.bank||{}).reduce((a,v)=>a+N(v),0),t=N(r.cash)+N(r.mada)+N(r.madaDriver)+bank;
    const e=expRowsOf(d).filter(x=>!(x.c==='pd'&&x.t!=='draw'&&x.t!=='buy'&&!x.p)).reduce((a,x)=>a+N(x.a),0);tot+=t;ex+=e;
    L.push(`🏪 فرع ${b}: مبيعات ${fm(t)} (نقد ${fm(r.cash)} · مدى ${fm(N(r.mada)+N(r.madaDriver))} · تحويلات ${fm(bank)})`);if(e)L.push(`   صرف من النقد ${fm(e)}`);L.push(`   ${d.received?'✅ النقد انستلم':`💵 النقد عند الفرع ${fm(dayRem(d))}`}`)});
  L.push('',`💰 مبيعات اليوم: ${fm(tot)} ر.س`);if(ex)L.push(`🧾 صرف الفروع: ${fm(ex)} ر.س`);
  const so=(A.spend||[]).filter(x=>x.dir==='out'&&x.date===date&&!String(x.pot).startsWith('box:'));if(so.length)L.push(`💸 مصروفات البطاقات: ${fm(so.reduce((a,x)=>a+SPN(x.amt),0))} ر.س (${so.length} حركة)`);
  const av=srcAvail();const W=spSplitSrcs().map(([k,l])=>[l.replace('تحويل ',''),N(av[k])]).filter(x=>Math.abs(x[1])>0.009);if(W.length){L.push('','👛 المتاح في المحفظة:');W.forEach(([l,v])=>L.push(`   ${l}: ${fm(v)}`));L.push(`   الإجمالي: ${fm(W.reduce((a,x)=>a+x[1],0))}`)}
  const al=(typeof alertsList==='function'?alertsList():[]).filter(a=>a.bad);if(al.length){L.push('',`⚠️ يحتاجك (${al.length}):`);al.slice(0,6).forEach(a=>L.push('   • '+a.t))}
  return L.join('\n')}
function daySumCard(){if(!isAdmin()||!fOn('daysum'))return '';return `<button type="button" class="btn dsum" data-daysum>📤 ملخص اليوم — أرسله واتساب</button>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-daysum]');if(!b)return;e.preventDefault();const td=todayIso();
  openForm({title:'ملخص اليوم',row:{date:td},hint:'يجمع مبيعات كل فرع، الصرف، النقد، المتاح في المحفظة واللي يحتاجك.',fields:[{k:'date',l:'اليوم',t:'date',req:1}],
    onSave:o=>{const t=daySummaryText(o.date);setTimeout(()=>{$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet"><div class="grab"></div><pre class="dsumt">${esc(t)}</pre><div class="askb"><a class="btn pri" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">واتساب</a><button type="button" class="btn" id="dsCp">نسخ</button><button type="button" class="btn" id="dsX">إغلاق</button></div></div></div>`;
      $('#dsX').onclick=()=>$('#ovl').innerHTML='';$('#dsCp').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>toast('انسخ ✓'))};$('#ov').onclick=x=>{if(x.target.id==='ov')$('#ovl').innerHTML=''}},40)}})});

/* ---- 5. the warehouse keeper gives back what is left of his custody: he asks, the owner approves and picks where it goes ---- */
const whRetReqs=()=>(A.spend||[]).filter(r=>r.pot==='wh'&&r.dir==='req'&&r.kind==='ret'&&!r.st);
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;let b;
  if(t.closest('[data-whret]')){if(whRetReqs().some(r=>r.by===ME.username)){toast('عندك إرجاع ينتظر المدير');return}const av=whAvail();if(av<=0.009){toast('ما عندك مبلغ في العهدة');return}
    openForm({title:'إرجاع باقي العهدة',row:{amt:av},hint:`المتاح عندك: <b class="n">${fm(av)}</b> ر.س — سلّم المبلغ للمدير، وهو يعتمد الإرجاع`,fields:[{k:'amt',l:'المبلغ اللي سلّمته',t:'num',req:1,valid:v=>SPN(v)<=0?'اكتب المبلغ':SPN(v)>av+0.009?`المتاح عندك ${fm(av)} ر.س بس`:''},{k:'note',l:'ملاحظة (اختياري)',t:'text',w:1}],
      onSave:o=>{A.spend=A.spend||[];A.spend.push({id:uid('rq'),pot:'wh',dir:'req',kind:'ret',amt:SPN(o.amt),note:o.note||null,date:todayIso(),by:ME.username,at:new Date().toISOString()});audit('طلب إرجاع','عهدة المستودع',fm(o.amt));commit('تم إرسال الإرجاع للمدير ✓','spend')}});return}
  if(b=t.closest('[data-whrok],[data-whrno]')){if(!isAdmin())return;const r=(A.spend||[]).find(x=>x.id===(b.dataset.whrok||b.dataset.whrno));if(!r)return;
    if(b.dataset.whrno){askSheet(`ترفض إرجاع ${fm(r.amt)} ر.س من ${esc(nameOf(r.by||''))}؟`,'رفض',()=>{r.st='no';r.okBy=ME.username;r.okAt=new Date().toISOString();commit('تم الرفض','spend')});return}
    spRetForm('wh',{amt:r.amt,done:()=>{r.st='ok';r.okBy=ME.username;r.okAt=new Date().toISOString()}});return}
},true);
function whRetBox(){if(!isAdmin())return '';const q=whRetReqs();if(!q.length)return '';
  return `<div class="card pdreq"><header><h3>↩️ إرجاع عهدة المستودع</h3><small>${q.length}</small></header><div class="wdays">${q.map(r=>`<div><span><b>${fm(r.amt)} ر.س</b><small> — ${esc(nameOf(r.by||''))} سلّمها · ${esc(dl2(r.date))}${r.note?' · '+esc(r.note):''}</small></span><span class="pdra"><button type="button" class="btn sm pri" data-whrok="${esc(r.id)}">✓ استلمتها</button><button type="button" class="btn sm" data-whrno="${esc(r.id)}">✕</button></span></div>`).join('')}</div></div>`}

/* ---- 6. automatic weekly backup, kept on this device (last 4), downloadable from «النسخ الاحتياطي» ---- */
const AB={db:null,open(){return new Promise((ok,no)=>{if(this.db)return ok(this.db);try{const r=indexedDB.open('roshan-autobk',1);r.onupgradeneeded=()=>r.result.createObjectStore('b',{keyPath:'t'});r.onsuccess=()=>{this.db=r.result;ok(this.db)};r.onerror=()=>no(r.error)}catch(e){no(e)}})},
  async list(){const db=await this.open();return new Promise(ok=>{const q=db.transaction('b').objectStore('b').getAll();q.onsuccess=()=>ok((q.result||[]).sort((a,b)=>String(b.t).localeCompare(a.t)));q.onerror=()=>ok([])})},
  async put(o){const db=await this.open();return new Promise(ok=>{const tx=db.transaction('b','readwrite');tx.objectStore('b').put(o);tx.oncomplete=ok;tx.onerror=ok})},
  async del(t){const db=await this.open();return new Promise(ok=>{const tx=db.transaction('b','readwrite');tx.objectStore('b').delete(t);tx.oncomplete=ok;tx.onerror=ok})}};
async function autoBackup(force){try{if(!isAdmin()||!fOn('autobk'))return;const L=await AB.list(),last=L[0];if(!force&&last&&Date.now()-new Date(last.t).getTime()<7*864e5)return;
  const data=exportBackup();if(!data||!(data.days||data.data))return;await AB.put({t:new Date().toISOString(),by:ME.username,size:JSON.stringify(data).length,data});for(const x of (await AB.list()).slice(4))await AB.del(x.t);
  try{bkMark()}catch(e){}if(force)toast('انحفظت نسخة على هالجهاز ✓')}catch(e){if(force)toast('تعذّر حفظ النسخة على هالجهاز')}}
setTimeout(()=>autoBackup(false),15000);setInterval(()=>autoBackup(false),6*3600e3);
async function autoBkPane(){const el=document.getElementById('abkL');if(!el)return;const L=await AB.list().catch(()=>[]);
  el.innerHTML=L.length?L.map(x=>`<div><span><b>${esc(dl2(x.t.slice(0,10)))}</b><small> — ${esc(new Date(x.t).toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'}))} · ${fm(x.size/1024,0)} KB</small></span><button type="button" class="btn sm" data-abkdl="${esc(x.t)}">⬇️ تنزيل</button></div>`).join(''):'<div><span>ما فيه نسخ للحين — أول نسخة تنحفظ تلقائياً</span></div>'}
document.addEventListener('click',async e=>{const t=e.target;if(!t.closest)return;let b;
  if(t.closest('[data-abknow]')){e.preventDefault();await autoBackup(true);autoBkPane();return}
  if(b=t.closest('[data-abkdl]')){e.preventDefault();const x=(await AB.list()).find(y=>y.t===b.dataset.abkdl);if(x)saveFile(`روشان-نسخة-تلقائية-${x.t.slice(0,10)}.json`,new Blob([JSON.stringify(x.data)],{type:'application/json'}));return}});
{const _vh=V.home;V.home=()=>{const h=_vh();return typeof fullHome==='function'&&fullHome()&&isAdmin()&&!h.includes('data-daysum')?h+daySumCard():h}}

/* ---- 7. warehouse withdrawals saved mid-day by the cashier, and the keeper's «استلمت» on everything that comes into his custody ---- */
/* early withdrawals live with the shift handovers (the cashier can write that month document); once the daily is saved they are part of it */
/* wallet → warehouse sends (demo first: window.ROSHAN_WLACK): counted in the warehouse only after the keeper's «استلمت» */
const wlOn=()=>!!window.ROSHAN_WLACK&&typeof fOn==='function'&&fOn('whack');
const wlIs=x=>!!(x&&x.late&&x.c==='wh'&&x.wl);
const wlRef=(d,x)=>'wl:'+d.id+':'+String(x.at||'');
const wlLate=d=>wlOn()?(Array.isArray(d.exps)?d.exps:[]).filter(wlIs).reduce((t,x)=>t+(Number(x.a)||0),0):0;
const whxAbs=()=>{const s=new Set();(A.days||[]).forEach(d=>(Array.isArray(d.exps)?d.exps:[]).forEach(x=>{if(x.sv)s.add(x.sv)}));return s};
const whxOpen=()=>{const ab=whxAbs();return (A.shifts||[]).filter(x=>x.t==='whx'&&!ab.has(x.id))};
const whAcks=()=>{const a={},rj={};(A.spend||[]).filter(x=>x.pot==='wh'&&x.dir==='ack').forEach(x=>{if(x.rej)rj[x.ref]=x;else a[x.ref]=(a[x.ref]||0)+SPN(x.amt)});return {a,rj}};
function whPendItems(){const {a,rj}=whAcks(),out=[],ab=whxAbs(),N=x=>Number(x)||0;
  const push=(ref,amt,t,s,extra={})=>{amt=r2s(amt);if(amt<=0.009)return;const r=rj[ref];if(r&&Math.abs(SPN(r.pend)-amt)<0.01)return;out.push({ref,amt,t,s,...extra})};
  (A.days||[]).filter(d=>d.whNeed&&N(d.wh)-wlLate(d)>0).forEach(d=>{const sv=(Array.isArray(d.exps)?d.exps:[]).filter(x=>x.sv).map(x=>x.sv);const got=N(a['day:'+d.id])+sv.reduce((t,id)=>t+N(a['wx:'+id]),0);
    push('day:'+d.id,N(d.wh)-wlLate(d)-got,'من كاشير فرع '+d.branch,dl2(d.date)+(d.by?' · '+nameOf(d.by):''),{date:d.date})});
  (A.shifts||[]).filter(x=>x.t==='whx'&&!ab.has(x.id)).forEach(x=>push('wx:'+x.id,SPN(x.amt)-N(a['wx:'+x.id]),'من كاشير فرع '+x.branch,dl2(x.date)+' · '+(x.byN||nameOf(x.by||''))+(x.note?' · '+x.note:''),{date:x.date}));
  (A.spend||[]).filter(x=>x.pot==='wh'&&x.dir==='in'&&x.whNeed&&!x.ret&&!x.auto).forEach(x=>push('sp:'+x.id,SPN(x.amt)-N(a['sp:'+x.id]),'من المدير — '+spSrcL(x.src).replace('تحويل ',''),dl2(x.date)+(x.note?' · '+x.note:''),{date:x.date}));
  /* cash the cashier sent to the warehouse later from his wallet (محفظتي ← صرف من العهدة ← للمستودع): the keeper's «استلمت» on each one */
  if(wlOn())(A.days||[]).forEach(d=>(Array.isArray(d.exps)?d.exps:[]).forEach(x=>{if(!wlIs(x))return;const ref=wlRef(d,x);push(ref,SPN(x.a)-N(a[ref]),'من محفظة '+(nameOf(x.by||d.by||'')||'الكاشير')+' — فرع '+d.branch,dl2(String(x.at||d.date).slice(0,10))+(x.n?' · '+x.n:''),{date:String(x.at||d.date).slice(0,10)})}));
  return out.sort((p,q)=>String(p.date).localeCompare(q.date))}
const whPendT=()=>fOn('whack')?r2s(whPendItems().reduce((t,x)=>t+x.amt,0)):0;
function wlState(x){const d=(A.days||[]).find(r=>(r.exps||[]).includes(x))||(A.days||[]).find(r=>(r.exps||[]).some(e=>e.at===x.at&&e.wl));if(!d)return '';const ref=wlRef(d,x),{a,rj}=whAcks();const g=SPN(a[ref]);
  return g>=SPN(x.a)-0.009?'✓ استلمها أمين المستودع':rj[ref]&&!g?'✕ أمين المستودع قال ما استلمها':'⏳ بانتظار أمين المستودع'}
function whxState(id){const {a,rj}=whAcks(),x=(A.shifts||[]).find(y=>y.id===id);const g=SPN(a['wx:'+id]);if(rj['wx:'+id]&&!g)return '✕ أمين المستودع قال ما استلمها';return g>0.009?'✓ أمين المستودع استلمها':x?'💾 محفوظة · ⏳ بانتظار أمين المستودع':'💾 محفوظة'}
function whxSave(rw,f){const a=Number(String(rw.querySelector('[data-exa]').value).replace(/[^\d.]/g,''))||0;if(!a){toast('اكتب المبلغ أول');return}const br=tabState.dBr,date=dateFromDay(tabState.dDay);
  if((A.days||[]).some(d=>d.branch===br&&d.date===date)){toast('اليومية محفوظة — احفظ اليومية نفسها عشان يتحدث السحب');return}{const lk=lockMsg(date);if(lk){toast(lk,5000);return}}
  const n=rw.querySelector('[data-exn]').value.trim(),id=uid('wx');A.shifts=A.shifts||[];A.shifts.push({id,t:'whx',branch:br,date,amt:a,note:n||null,by:ME.username,byN:ME.name||ME.username,at:new Date().toISOString()});
  audit('سحب مستودع','اليومية',`فرع ${br} — ${fm(a)}`);rw.outerHTML=expRowHtml({c:'wh',a,n,sv:id});if(f){expSync(f);slipCalc()}else try{const rs=JSON.parse(document.querySelector('[data-t=expsJ]').value||'[]');rs.push({c:'wh',a,n,sv:id});document.querySelector('[data-t=expsJ]').value=JSON.stringify(rs)}catch(e){}try{typeof drSave==='function'&&drSave()}catch(e){}commit(`انحفظ سحب المستودع ${fm(a)} ر.س — وصل لأمين المستودع ✓`,'shifts')}
function whxCancel(rw,f){const id=rw.dataset.sv,{a}=whAcks();if(SPN(a['wx:'+id])>0.009&&!isAdmin()){toast('أمين المستودع استلمها — ما تنحذف. كلّم المدير',5000);return}
  {const bx=rw.querySelector('[data-exx]');if(bx&&!rw.dataset.cf){rw.dataset.cf=1;bx.textContent='إلغاء؟';bx.classList.add('cf');setTimeout(()=>{if(rw.isConnected){delete rw.dataset.cf;bx.textContent='✕';bx.classList.remove('cf')}},4000);return}}
  (()=>{A.shifts=(A.shifts||[]).filter(x=>x.id!==id);rw.remove();if(f){expSync(f);slipCalc()}else try{const el=document.querySelector('[data-t=expsJ]');el.value=JSON.stringify(JSON.parse(el.value||'[]').filter(x=>x.sv!==id))}catch(e){}try{typeof drSave==='function'&&drSave()}catch(e){}audit('إلغاء سحب مستودع','اليومية',id);commit('انلغى السحب','shifts')})()}
function whPendCard(){if(!fOn('whack'))return '';const L=whPendItems();if(!L.length)return '';const can=typeof isCustody==='function'&&isCustody();
  return `<div class="card pdreq whack"><header><h3>📥 ${can?'بانتظار موافقتك':'بانتظار موافقة أمين المستودع'}</h3><small>${fm(L.reduce((t,x)=>t+x.amt,0))} ر.س</small></header><div class="wdays">${L.map(x=>`<div><span><b>${fm(x.amt)} ر.س</b><small> — ${esc(x.t)} · ${esc(x.s)}</small></span>${can?`<span class="pdra"><button type="button" class="btn sm pri" data-wack="${esc(x.ref)}" data-amt="${x.amt}">✓ استلمت</button><button type="button" class="btn sm" data-wrej="${esc(x.ref)}" data-amt="${x.amt}">✕</button></span>`:''}</div>`).join('')}</div>${can?'<p class="hint" style="margin:0 16px 12px">المبلغ ما يصير متاح تصرف منه إلا بعد ما تأكد إنك استلمته.</p>':''}</div>`}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;const b=t.closest('[data-wack],[data-wrej]');if(!b)return;e.preventDefault();if(!(typeof isCustody==='function'&&isCustody()))return;
  const ref=b.dataset.wack||b.dataset.wrej,amt=SPN(b.dataset.amt),rej=!!b.dataset.wrej;
  askSheet(rej?`ما استلمت ${fm(amt)} ر.س؟ يوصل تنبيه للمدير.`:`تأكد إنك استلمت ${fm(amt)} ر.س؟`,rej?'ما استلمتها':'استلمتها',()=>{A.spend=A.spend||[];
    A.spend.push(rej?{id:uid('ak'),pot:'wh',dir:'ack',ref,amt:0,pend:amt,rej:1,date:todayIso(),by:ME.username,at:new Date().toISOString()}:{id:uid('ak'),pot:'wh',dir:'ack',ref,amt,date:todayIso(),by:ME.username,at:new Date().toISOString()});
    audit(rej?'رفض استلام':'استلام','عهدة المستودع',`${ref} — ${fm(amt)}`);commit(rej?'وصل للمدير إنك ما استلمتها':'تم — صار المبلغ متاح لك ✓','spend')})},true);
function whRejAlerts(){if(!isAdmin()||!fOn('whack'))return [];const {a,rj}=whAcks();return Object.values(rj).filter(r=>!SPN(a[r.ref])&&String(r.at).slice(0,10)>=new Date(Date.now()-14*864e5).toISOString().slice(0,10)).map(r=>({bad:true,t:'📦 أمين المستودع ما استلم '+fm(r.pend)+' ر.س',s:(r.ref.startsWith('sp:')?'تحويل منك للعهدة':'سحب من كاشير')+' — راجعه وصحّحه',h:'spend',act:()=>{tabState.sp='wh';render();scrollTo(0,0)}}))}

/* the daily always carries the withdrawals saved earlier that day (so they are never lost or counted twice) */
function whxMerge(rows,br,date){const have=new Set(rows.filter(x=>x.sv).map(x=>x.sv));const add=(A.shifts||[]).filter(x=>x.t==='whx'&&x.branch===br&&x.date===date&&!have.has(x.id)).map(x=>({c:'wh',a:SPN(x.amt),n:x.note||'',sv:x.id}));return add.length?[...rows,...add]:rows}
/* what the keeper already confirmed for this daily: the cashier can't go below it unless the keeper hands it back */
function whDayAck(d){const {a}=whAcks();return r2s(SPN(a['day:'+d.id]))}
function whDayLock(br,date){if(isAdmin()||!fOn('whack'))return 0;const d=(A.days||[]).find(x=>x.branch===br&&x.date===date);return d?whDayAck(d):0}
function whSaveBlock(br,date,exps){if(isAdmin()||!fOn('whack'))return '';const {a}=whAcks(),d=(A.days||[]).find(x=>x.branch===br&&x.date===date);
  /* saved withdrawals the keeper took: same amount, can't be removed */
  const old=d&&Array.isArray(d.exps)?d.exps:[];for(const x of old.filter(x=>x.sv&&SPN(a['wx:'+x.sv])>0.009)){const n=exps.find(y=>y.sv===x.sv);if(!n||Math.abs(SPN(n.a)-SPN(x.a))>0.009)return `أمين المستودع استلم سحب ${fm(x.a)} ر.س — ما تقدر تعدّله أو تحذفه. اطلب منه يرجعه للتعديل`}
  if(!d)return '';const got=whDayAck(d);if(got<=0.009)return '';const nw=exps.filter(x=>x.c==='wh'&&!x.sv).reduce((t,x)=>t+SPN(x.a),0);
  return nw+0.009<got?`أمين المستودع استلم ${fm(got)} ر.س من سحبيات المستودع — ما تقدر تنقصها. اطلب منه يرجعها للتعديل`:''}
/* the keeper hands a confirmed amount back for editing (last 7 days) */
function whAckedItems(){const {a}=whAcks(),since=new Date(Date.now()-7*864e5).toISOString().slice(0,10),out=[];
  Object.entries(a).filter(([,v])=>v>0.009).forEach(([ref,v])=>{const last=(A.spend||[]).filter(x=>x.pot==='wh'&&x.dir==='ack'&&x.ref===ref&&!x.rej).sort((p,q)=>String(q.at).localeCompare(p.at))[0];if(!last||String(last.at).slice(0,10)<since)return;
    let t='';if(ref.startsWith('day:')){const d=(A.days||[]).find(x=>x.id===ref.slice(4));if(!d)return;t='يومية فرع '+d.branch+' · '+dl2(d.date)}else if(ref.startsWith('wx:')){const x=(A.shifts||[]).find(y=>y.id===ref.slice(3));if(!x)return;t='سحب فرع '+x.branch+' · '+dl2(x.date)}else return;out.push({ref,amt:r2s(v),t})});return out}
function whAckedCard(){if(!fOn('whack')||!(typeof isCustody==='function'&&isCustody()))return '';const L=whAckedItems();if(!L.length)return '';
  return `<div class="card"><header><h3>✓ استلمتها من الكاشير</h3></header><div class="wdays">${L.map(x=>`<div><span><b>${fm(x.amt)} ر.س</b><small> — ${esc(x.t)}</small></span><button type="button" class="btn sm" data-wunl="${esc(x.ref)}" data-amt="${x.amt}">↩️ رجّعها للتعديل</button></div>`).join('')}</div><p class="hint" style="margin:0 16px 12px">الكاشير ما يقدر يعدّل مبلغ استلمته. إذا فيه غلط رجّعه له يعدّله، وبعدها تأكد من المبلغ الجديد.</p></div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wunl]');if(!b||!(typeof isCustody==='function'&&isCustody()))return;e.preventDefault();const ref=b.dataset.wunl,amt=SPN(b.dataset.amt);
  askSheet(`ترجّع ${fm(amt)} ر.س للكاشير يعدّلها؟ تنشال من رصيدك المتاح لين تأكد المبلغ الجديد.`,'رجّعها للتعديل',()=>{A.spend.push({id:uid('ak'),pot:'wh',dir:'ack',ref,amt:-amt,unlock:1,date:todayIso(),by:ME.username,at:new Date().toISOString()});audit('إرجاع للتعديل','عهدة المستودع',`${ref} — ${fm(amt)}`);commit('رجعت للكاشير يعدّلها ✓','spend')})},true);

/* employee documents come from the staff file (each employee's iqama, work permit, health card, insurance, passport, contract dates) */
function empDocsTab(){const L=(A.staff||[]).filter(s=>typeof isWorking!=='function'||isWorking(s)).map(s=>({s,d:stDocs(s).sort((a,b)=>a.days-b.days)}));
  const exp=L.filter(x=>x.d.some(z=>z.days<0)),soon=L.filter(x=>!x.d.some(z=>z.days<0)&&x.d.some(z=>z.days<=30)),none=L.filter(x=>!x.d.length);
  const row=x=>`<button type="button" class="sprow" data-staff="${esc(x.s.id)}"><span class="spt"><b>${esc(x.s.name)}</b><small>${esc(x.s.title||'')}${x.s.branch?' · '+esc(x.s.branch):''}</small></span><span class="edl">${x.d.length?x.d.slice(0,3).map(z=>`<em class="${z.days<0?'bad':z.days<=30?'warn':'ok'}">${esc(z.l)} ${z.days<0?`منتهية ${-z.days} يوم`:`${z.days} يوم`}</em>`).join(''):'<em class="mut">ما فيه تواريخ — اضغط وسجّلها</em>'}</span></button>`;
  return `<div class="kpis"><div class="kpi"><span>الموظفين</span><b class="n">${L.length}</b></div><div class="kpi ${exp.length?'bad':''}"><span>عندهم وثيقة منتهية</span><b class="n">${exp.length}</b></div><div class="kpi"><span>تنتهي خلال 30 يوم</span><b class="n">${soon.length}</b></div><div class="kpi"><span>بدون تواريخ</span><b class="n">${none.length}</b></div></div>
   <div class="tabs" role="tablist"><button role="tab" data-docs="permits" aria-selected="false">تصاريح المنشأة</button><button role="tab" data-docs="emp" aria-selected="true">وثائق الموظفين</button></div>
   ${exp.length?`<div class="card"><header><h3>⛔ وثائق منتهية</h3><small>${exp.length}</small></header><div class="sprows">${exp.map(row).join('')}</div></div>`:''}
   ${soon.length?`<div class="card"><header><h3>⏳ تنتهي قريب</h3><small>${soon.length}</small></header><div class="sprows">${soon.map(row).join('')}</div></div>`:''}
   ${(()=>{const R=L.filter(x=>!exp.includes(x)&&!soon.includes(x));return R.length?`<div class="card"><header><h3>باقي الموظفين</h3><small>${R.length}</small></header><div class="sprows">${R.map(row).join('')}</div></div>`:''})()}
   <p class="hint">التواريخ تنحفظ في ملف الموظف (الإقامة، رخصة العمل، الشهادة الصحية، التأمين، الجواز، العقد). اضغط على أي موظف وعدّلها.</p>`}
{const _vd2=V.docs;V.docs=()=>{const h=_vd2();if(tabState.docs!=='emp')return h;const i=h.indexOf('<div class="kpis">');return (i<0?h:h.slice(0,i)).replace(/data-act="addEd"[^>]*>[\s\S]*?<\/button>/,'data-salst="">＋ موظف جديد</button>')+empDocsTab()}}

/* ---- 8. read a ZATCA invoice QR: photo → seller, VAT no., date, total, VAT. The photo is never kept or uploaded ---- */
function zatcaParse(txt){try{const raw=atob(String(txt).trim().replace(/\s+/g,''));const b=Uint8Array.from(raw,c=>c.charCodeAt(0));const o={};let i=0;const dec=new TextDecoder('utf-8');
  while(i+2<=b.length){const t=b[i++];let l=b[i++];if(l&0x80){const n=l&0x7f;l=0;for(let k=0;k<n;k++)l=(l<<8)|b[i++]}if(i+l>b.length)break;if(t>=1&&t<=5)o[t]=dec.decode(b.slice(i,i+l));i+=l;if(t>=5&&o[1]&&o[4])break}
  if(!o[1]||!o[4])return null;return {seller:o[1].trim(),vatNo:(o[2]||'').replace(/\D/g,''),ts:o[3]||'',total:Number(o[4])||0,vat:Number(o[5])||0}}catch(e){return null}}
function jsqrLoad(){if(window.jsQR)return true;const s=document.getElementById('jsqrsrc');if(!s)return false;const e=document.createElement('script');e.textContent=s.textContent;document.head.appendChild(e);return !!window.jsQR}
const PDFJS=libBase()?libSrc('',''):'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
function pdfjsLoad(){return window.pdfjsLib?Promise.resolve(window.pdfjsLib):new Promise((ok,no)=>{const e=document.createElement('script');e.src=PDFJS+'pdf.min.js';libSri(e,'pdf.min.js');e.onload=()=>{try{window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}catch(x){}ok(window.pdfjsLib)};e.onerror=()=>no(new Error('pdfjs'));document.head.appendChild(e)})}
/* a PDF invoice: draw its pages (first 3) as pictures and look for the QR on each */
async function pdfPages(f){const lib=await pdfjsLoad();const doc=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;const out=[];
  for(let p=1;p<=Math.min(3,doc.numPages);p++){const pg=await doc.getPage(p),vp=pg.getViewport({scale:2.5}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;out.push(c)}return out}
async function qrFromFile(f){if(/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name||'')){let pages;try{pages=await pdfPages(f)}catch(e){toast('ما قدرت أفتح ملف PDF — تأكد من الإنترنت أو صوّر الرمز',5000);return null}
    for(const c of pages){const r=await qrFromImage(c);c.width=c.height=0;if(r)return r}return null}
  const img=await new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);ok(im)};im.onerror=no;im.src=u});return qrFromImage(img)}
async function qrFromImage(img){
  if('BarcodeDetector' in window){try{const r=await new BarcodeDetector({formats:['qr_code']}).detect(img);if(r&&r[0])return r[0].rawValue}catch(e){}}
  if(!jsqrLoad())return null;for(const W of [1400,1000,2000,700]){const k=Math.min(1,W/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height);const r=jsQR(d.data,c.width,c.height,{inversionAttempts:'attemptBoth'});c.width=c.height=0;if(r&&r.data)return r.data}
  return null}
function qrFill(q){const f=document.getElementById('mf');if(!f)return;const set=(k,v)=>{const el=f.querySelector(`[data-k="${k}"]`);if(!el||v==null||v==='')return false;if(el.classList.contains('seg')){const b=el.querySelector(`[data-v="${v}"]`)||[...el.querySelectorAll('button')].find(x=>x.dataset.v===v);b&&b.click();return true}
    el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return true};
  const nk=x=>typeof nmKey==='function'?nmKey(x):String(x||'').trim();A.companies=A.companies||[];
  const byVat=q.vatNo&&A.companies.find(x=>String(x.vatNo||'').replace(/\D/g,'')===q.vatNo);let c=byVat||A.companies.find(x=>nk(x.name)===nk(q.seller));let added=false,isNew=false,renamed='',revat=false;
  if(!c&&f.querySelector('[data-k=coName]')){c={id:uid('co'),name:q.seller,supply:'أخرى',...(q.vatNo?{vatNo:q.vatNo}:{})};A.companies.push(c);added=isNew=true}
  else if(c){/* the company file follows the latest invoice: its name (when the VAT no. matches) and its VAT no. (when the name matches) */
    if(byVat&&q.seller&&c.name!==q.seller&&!A.companies.some(x=>x!==c&&x.name===q.seller)){renamed=c.name;const sel=f.querySelector('[data-k=coName]');if(sel)[...sel.options].forEach(o=>{if(o.value===c.name){o.value=q.seller;o.textContent=q.seller}});c.name=q.seller;added=true}
    if(q.vatNo&&String(c.vatNo||'').replace(/\D/g,'')!==q.vatNo){revat=!!c.vatNo;c.vatNo=q.vatNo;added=true}
    if(added)try{audit('تحديث من فاتورة','الشركات',`${renamed?renamed+' ← ':''}${c.name}${q.vatNo?' · '+q.vatNo:''}`)}catch(e){}}
  if(added){try{commit('','companies')}catch(e){}const sel=f.querySelector('[data-k=coName]');if(sel&&sel.tagName==='SELECT'&&![...sel.options].some(o=>o.value===c.name)){const o=document.createElement('option');o.value=o.textContent=c.name;sel.appendChild(o)}}
  if(c)set('coName',c.name);{const nm=f.querySelector('[data-k=name]');if(nm&&!nm.value)set('name',q.seller)}if(q.vatNo)set('supVat',q.vatNo);set('amt',String(q.total));const dt=/^\d{4}-\d{2}-\d{2}/.test(q.ts)?q.ts.slice(0,10):'';if(dt)set('date',dt);
  if(q.vat>0){set('vatMode','incl');set('vat',String(q.vat));setTimeout(()=>{set('vat',String(q.vat));if(q.vatNo)set('supVat',q.vatNo)},80)}
  /* the QR carries no invoice number: give a fixed reference from its date and time, so the same invoice can't be entered twice */
  const ref=q.ts?'QR-'+String(q.ts).replace(/\D/g,'').slice(0,14):'';let refSet=false;if(ref){const rf=f.querySelector('[data-k=ref]');if(rf){rf.closest('.fl,.f,div')&&(rf.closest('[hidden]')?rf.closest('[hidden]').hidden=false:0);set('ref',ref);rf.readOnly=true;refSet=true}}
  const h=f.querySelector('.qrres')||Object.assign(document.createElement('div'),{className:'qrres'});h.innerHTML=`✓ انقرأت الفاتورة: <b>${esc(q.seller)}</b>${q.vatNo?` · ${esc(q.vatNo)}`:''} · <b class="n">${fm(q.total)}</b> ر.س${q.vat?` (ضريبة ${fm(q.vat)})`:''}${dt?` · ${esc(dt)}`:''}${isNew?' · <small>شركة جديدة انضافت</small>':''}${renamed?` · <small>انحدّث اسم الشركة (كان: ${esc(renamed)})</small>`:''}${!isNew&&added&&!renamed?` · <small>${revat?'انحدّث':'انحفظ'} رقمها الضريبي</small>`:''}<br><small>انحفظ الرقم المرجعي ${esc(ref)} — اكتب رقم الفاتورة بنفسك</small>`;
  const mb=f.querySelector('.mb')||f;mb.insertBefore(h,mb.firstChild);const inv=f.querySelector('[data-k=invNo]');inv&&setTimeout(()=>inv.focus(),150)}
/* the button sits at the top of any form that records a company purchase or invoice */
new MutationObserver(()=>{const f=document.getElementById('mf');if(!f||f.dataset.qr||!fOn('qrinv'))return;if(!f.querySelector('[data-k=amt]')||!(f.querySelector('[data-k=coName]')||f.querySelector('[data-k=invNo]')))return;f.dataset.qr=1;
  const box=document.createElement('label');box.className='qrbtn';box.title='رمز QR الفاتورة — صوّر أو اختر من الاستديو أو الملفات';box.setAttribute('aria-label','رمز QR الفاتورة');box.innerHTML='<span>⌗</span><input type="file" accept="image/*,application/pdf" hidden>';
  const hd=f.querySelector('header');if(hd){const x=hd.querySelector('#mx,.ib');x?hd.insertBefore(box,x):hd.appendChild(box)}else{const mb=f.querySelector('.mb')||f;mb.insertBefore(box,mb.firstChild)}
  box.querySelector('input').addEventListener('change',async e=>{const file=e.target.files&&e.target.files[0];e.target.value='';if(!file)return;box.classList.add('busy');
    try{const txt=await qrFromFile(file);const q=txt&&zatcaParse(txt);if(!q){toast(txt?'الرمز مو رمز فاتورة ضريبية':'ما لقيت رمز QR في الصورة أو الملف — خلّ الرمز واضح',5000)}else qrFill(q)}catch(x){toast('تعذّرت قراءة الصورة')}
    box.classList.remove('busy')})}).observe(document.documentElement,{childList:true,subtree:true});

/* quick add: cards that pay a specific item (fixed cost, salary, company) first ask which one */
function itemPick(title,items,fn,empty){if(!items.length){toast(empty||'القائمة فاضية');return}
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="grab"></div><h3>${esc(title)}</h3><div class="rpopts ipk">${items.map(([id,l,sub,done])=>`<button type="button" class="rpo ${done?'done':''}" data-ip="${esc(id)}"><span><b>${esc(l)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span><em>‹</em></button>`).join('')}</div></div></div>`;
  $('#ov').onclick=e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}const b=e.target.closest('[data-ip]');if(!b)return;$('#ovl').innerHTML='';fn(b.dataset.ip)}}
function spPickGo(pot){if(pot==='fixed')return itemPick('أي مصروف ثابت؟',(A.fixedExp||[]).map(f=>{const rm=r2s(SPN(f.amount)-fxPaid(f));return [f.id,f.name,rm>0.009?`المتبقي ${fm(rm)} من ${fm(f.amount)}`:'✓ مسدد هالشهر',rm<=0.009]}).sort((a,b)=>a[3]-b[3]),id=>spOutForm('fixed',id),'ما فيه مصروفات ثابتة — أضفها من «إدارة القائمة»');
  if(pot==='pay')return itemPick('راتب مين؟',(A.staff||[]).filter(s=>typeof isWorking!=='function'||isWorking(s)).map(s=>{const x=salOf(s);return [s.id,s.name,x.rem>0.009?`المتبقي ${fm(x.rem)} من ${fm(x.due)}`:'✓ مصروف بالكامل',x.rem<=0.009]}).sort((a,b)=>a[3]-b[3]||String(a[1]).localeCompare(b[1],'ar')),id=>spOutForm('pay',id),'ما فيه موظفين');
  if(pot==='co')return itemPick('أي شركة؟',(A.companies||[]).map(c=>{let d=0;try{d=coLedger(c.id).due}catch(e){}return [c.id,c.name,d>0.009?`مستحق ${fm(d)}`:'ما عليها فواتير مستحقة',d<=0.009]}).sort((a,b)=>a[3]-b[3]||String(a[1]).localeCompare(b[1],'ar')),id=>spOutForm('co',id),'ما فيه شركات');
  return spOutForm(pot)}

document.addEventListener('change',e=>{const sel=e.target.closest&&e.target.closest('#mf [data-k=coName]');if(!sel)return;const f=document.getElementById('mf'),v=f&&f.querySelector('[data-k=supVat]');if(!v||v.value)return;const c=(A.companies||[]).find(x=>x.name===sel.value);const k=c&&(c.vatNo||(typeof coVatKnown==='function'?coVatKnown(c.id):''));if(k){v.value=k;v.dispatchEvent(new Event('input',{bubbles:true}))}},true);

/* the daily slip: an «other / gas / fuel» line that is a tax invoice — read its QR, fill the amount and keep the invoice details for the VAT file */
document.addEventListener('change',async e=>{const inp=e.target.closest&&e.target.closest('[data-qrrow]');if(!inp)return;const f=inp.files&&inp.files[0];inp.value='';if(!f)return;const rw=inp.closest('.exr'),lb=inp.closest('.qrmini');lb&&lb.classList.add('busy');
  try{const txt=await qrFromFile(f);const q=txt&&zatcaParse(txt);if(!q){toast(txt?'الرمز مو رمز فاتورة ضريبية':'ما لقيت رمز QR في الصورة أو الملف',5000);return}
    const ref=q.ts?'QR-'+String(q.ts).replace(/\D/g,'').slice(0,14):'';const o={s:q.seller,v:q.vatNo,d:/^\d{4}-\d{2}-\d{2}/.test(q.ts)?q.ts.slice(0,10):'',t:q.total,vat:q.vat,ref};
    rw.dataset.qr=JSON.stringify(o);rw.classList.add('hasqr');const a=rw.querySelector('[data-exa]'),n=rw.querySelector('[data-exn]');a.value=q.total;if(n&&!n.value)n.value=q.seller;a.dispatchEvent(new Event('input',{bubbles:true}));
    let tg=rw.querySelector('.qrtag');if(!tg){tg=document.createElement('small');tg.className='qrtag';rw.appendChild(tg)}tg.textContent=`🧾 فاتورة ${q.seller} · ضريبة ${fm(q.vat)} — تنحسب في ملف الضريبة`;
    if(q.vatNo&&q.vat>0)toast('انقرأت الفاتورة ✓ — اضغط «تم» ثم احفظ اليومية',3500)}catch(x){toast('تعذّرت قراءة الصورة')}finally{lb&&lb.classList.remove('busy')}},true);
