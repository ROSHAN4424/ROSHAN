/* ================= اليومية (daily closing slip) ================= */
const diffOpts=()=>[['cash','النقد'],...(L('bankAccounts').length?L('bankAccounts'):BANK_SRC).map(b=>['bank:'+b,'تحويل — '+diffLabel('bank:'+b)]),['mada','المدى'],['madaDriver','مدى سايق']];
const nameOf=u=>{const x=USERS.find(y=>y.username===u);return x?x.name:u};
const WD=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const short=a=>String(a).replace('حساب ','').replace(' - المؤسسة','');
const num=v=>{v=String(v??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g,'.').replace(/[^\d.\-]/g,'');return v===''?null:Number(v)};
const bankList=row=>{const base=L('bankAccounts').length?L('bankAccounts'):['حساب الراجحي - المؤسسة','حساب الأهلي - المؤسسة'];return [...new Set([...base,...Object.keys((row&&row.bank)||{}).filter(k=>Number(row.bank[k]))])]};
function dayInfo(day){const {y,m}=monthInfo(S);const d=new Date(y,m-1,day);return `${WD[d.getDay()]} ${day} ${MONTHS[m-1]} ${y}`}
V.daily=()=>{
  const bs=myBranches();if(!bs.length)return '<div class="empty">لا يوجد فرع مسموح لحسابك</div>';
  const br=bs.includes(tabState.dBr)?tabState.dBr:bs[0];tabState.dBr=br;
  const n=monthInfo(S).days;let day=tabState.dDay||Math.min(new Date().getDate(),n);if(day>n)day=n;tabState.dDay=day;
  const r0=S.days.find(d=>d.branch===br&&Number(d.day)===day)||{};const saved=!!r0.id;const ro=saved&&!canEditDay(r0);const cc=saved&&canConfirmRecv(VM);
  /* a draft left on this phone: a new day opens with it straight away; a saved day asks first */
  const dk=drKey(br,day),dr=ro?null:drGet(dk,r0),useDr=!!dr&&(!saved||tabState.drUse===dk);const r=useDr?{...r0,...dr.d,id:r0.id,day:r0.day}:r0;
  setTimeout(()=>{DR_K=ro?null:dk;try{DR0=useDr?null:JSON.stringify(slipRead())}catch(e){DR0=null}},0);
  const v=k=>r[k]==null||r[k]===''?'':r[k];
  const inp=(k,lbl,extra='')=>`<label class="sr2"><span>${lbl}</span><input data-k="${k}" inputmode="decimal" autocomplete="off" value="${esc(v(k))}" placeholder="0" ${extra}></label>`;
  const banks=bankList(r);
  const done=S.days.filter(d=>d.branch===br).map(d=>Number(d.day));
  const today=VM===thisMonth()?new Date().getDate():n+1;const WS=['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];const {y,m}=monthInfo(S);
  return `<div class="dtop">
   ${bs.length>1?`<div class="bchips" role="group" aria-label="الفرع">${bs.map(b=>`<button type="button" data-dbr="${esc(b)}" aria-pressed="${b===br}">فرع ${esc(b)}</button>`).join('')}</div>`:`<div class="bone">فرع ${esc(br)}</div>`}
   <div class="dstrip" id="dstrip">${Array.from({length:n},(_,i)=>i+1).map(d=>{const st=done.includes(d)?'ok':d<today?'miss':'fut';return `<button type="button" class="dch ${st} ${d===day?'on':''}" data-dday="${d}"><small>${WS[new Date(y,m-1,d).getDay()]}</small><b>${d}</b><i></i></button>`}).join('')}</div>
   <div class="dsum"><div><b>${esc(dayInfo(day))}</b><span class="dst ${saved?'ok':''}">${saved?'✓ محفوظة':'جديدة — لم تُحفظ'}</span></div>${saved&&(r.edited||r.by)?`<small>آخر تعديل: ${esc(nameOf(r.edited||r.by))}</small>`:''}
    <select id="dDay" class="dpick" aria-label="اختر اليوم">${Array.from({length:n},(_,i)=>i+1).map(d=>`<option value="${d}" ${d===day?'selected':''}>${done.includes(d)?'✓ ':''}${dayInfo(d)}</option>`).join('')}</select></div>
  </div>
  ${saved?lockBanner(r,ro,cc):''}${dr?(useDr?`<div class="drb on">📝 ${saved?'رجّعنا مسودتك':'كمّلنا من مسودتك'} (${esc(drTime(dr.at))}) — ما انحفظت للحين، اضغط حفظ لما تخلص <button type="button" class="btn sm" data-drdel>تجاهل المسودة</button></div>`:`<div class="drb">📝 فيه تعديلات ما انحفظت على هذي اليومية (${esc(drTime(dr.at))}) <span><button type="button" class="btn sm pri" data-druse>استرجاع</button><button type="button" class="btn sm" data-drdel>تجاهل</button></span></div>`):''}${shDayStrip(br,dateFromDay(day))}${shBar(br,dateFromDay(day))}<div id="edwho"></div>
  <form id="slip" class="slip ${ro?'ro':''}" autocomplete="off"><fieldset class="slipf" ${ro?'disabled':''}>
   ${slipStore(r)}
   <div class="rvt">
    <button type="button" class="rv" data-rv="cash"><span class="rvi">💵</span><span class="rvx"><b>إيرادات النقد</b><small data-o="sCash">النقد والمصروف اليومي</small></span><b class="n" data-o="tCash">0</b><em>‹</em></button>
    <button type="button" class="rv" data-rv="bank"><span class="rvi">🏦</span><span class="rvx"><b>إيرادات التحويل البنكي</b><small data-o="sBank">اختر البنك</small></span><b class="n" data-o="tBank">0</b><em>‹</em></button>
    <button type="button" class="rv" data-rv="card"><span class="rvi">💳</span><span class="rvx"><b>إيرادات البطاقة الائتمانية</b><small data-o="sCard">نوع البطاقة ومبلغها ورسومها</small></span><b class="n" data-o="tCard">0</b><em>‹</em></button>
   </div>
   <div class="rvsum">
    <div><span>الكاش</span><b class="n" data-o="fcash">0</b></div><div><span>المدى</span><b class="n" data-o="vMada">0</b></div><div><span>مدى سايق</span><b class="n" data-o="vDrv">0</b></div>
    <div class="tt"><span>الإجمالي</span><b class="n" data-o="total">0</b></div><div class="rm"><span>المبلغ المتبقي</span><b class="n" data-o="rem">0</b></div>
   </div>
   ${isAdmin()?matchBlock(r,inp):''}
   <section class="sb4">
    <div class="dopt"><div class="sr2 spd"><span>جهة الصرف</span><b>${esc(r.spender||ME.name||ME.username)}</b></div>
    </div></section></fieldset>
   <section class="sb5">${recvBlock(r,saved)}</section>
   <div class="dact">${ro?'':`<button class="btn pri big" type="submit">${saved?'حفظ التعديل':'حفظ اليومية'}</button>`}${saved?'<button class="btn ico wa" type="button" data-act="img" aria-label="إرسال صورة واتساب" title="إرسال صورة واتساب"><svg viewBox="0 0 24 24" class="ii"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.6 7.6c.3-.6.6-.6.9-.6h.6c.2 0 .5 0 .7.5l.9 2.1c.1.3 0 .5-.1.7l-.6.7c-.2.2-.2.4 0 .7.8 1.3 1.9 2.3 3.2 2.9.3.1.5.1.7-.1l.8-.9c.2-.2.4-.3.7-.2l2 .9c.3.1.5.3.4.6-.1 1-.9 2-2 2.1-1.1.2-2.6-.2-4.4-1.4-2-1.3-3.4-3.2-3.9-4.4-.5-1.300-.3-2.5.1-3.1z" fill="currentColor"/></svg></button>':''}<button class="btn ico" type="button" data-act="copySlip" aria-label="نسخ كنص" title="نسخ كنص"><svg viewBox="0 0 24 24" class="ii"><rect x="8" y="8" width="12" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-7A2.5 2.5 0 0 0 4 5.5v9A2.5 2.5 0 0 0 6.5 17H8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>${saved&&canDel()&&!ro?'<button class="btn ico del" type="button" data-act="delSlip" aria-label="حذف اليومية" title="حذف اليومية"><svg viewBox="0 0 24 24" class="ii"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.5A2 2 0 0 0 9 21h6a2 2 0 0 0 2-1.5L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>':''}</div>
  </form>`;
};
function slipRead(){
  const f=$('#slip');if(!f)return null;const o={bank:{}};
  f.querySelectorAll('[data-k]').forEach(i=>o[i.dataset.k]=num(i.value));
  f.querySelectorAll('[data-bank]').forEach(i=>{const x=num(i.value);if(x)o.bank[i.dataset.bank]=x});
  {const cj=f.querySelector('[data-t=cardJ]');if(cj){let rows=[];try{rows=JSON.parse(cj.value||'[]')}catch(e){}o.cardRows=rows;const c={};rows.forEach(x=>{const k=x.k==='madaDriver'?'mada':x.k;const v=c[k]=c[k]||{a:0,n:0};v.a+=+x.a||0;v.n+=+x.n||0});
    const man=f.querySelector('[data-t=feesManual]');o.cards=Object.keys(c).length?c:null;o.feesManual=man&&man.value!==''?Number(man.value):null;delete o.cardJ}}
  if(!f.querySelector('[data-t=cardJ]')){const c={};f.querySelectorAll('.crow').forEach(rw=>{const k=rw.querySelector('[data-ct]').value,a=num(rw.querySelector('[data-ca]').value),n=num(rw.querySelector('[data-cn]').value);if(k&&(a||n)){const v=c[k]=c[k]||{a:0,n:0};v.a+=a||0;v.n+=n||0}});
   const man=f.querySelector('[data-fmode]')&&f.querySelector('[data-fmode]').value==='manual';o.cards=!man&&Object.keys(c).length?c:null;o.feesManual=man?num((f.querySelector('[data-fman]')||{}).value):null}
  f.querySelectorAll('[data-t]').forEach(i=>o[i.dataset.t]=i.type==='checkbox'?i.checked:(i.value.trim()||null));
  try{o.exps=JSON.parse(o.expsJ||'[]')}catch(e){o.exps=[]}delete o.expsJ;
  try{o.evL=JSON.parse(o.evJ||'[]')}catch(e){o.evL=[]}delete o.evJ;if(!o.evL||!o.evL.length)o.evL=null;
  try{o.pdR=JSON.parse(o.pdRJ||'[]')}catch(e){o.pdR=[]}delete o.pdRJ;if(!o.pdR||!o.pdR.length)o.pdR=null;
  try{const t=JSON.parse(o.bankJ||'{}');Object.keys(t).forEach(k=>{t[k]=(t[k]||[]).filter(x=>Number(x.a));if(!t[k].length)delete t[k]});o.bankT=Object.keys(t).length?t:null}catch(e){o.bankT=null}delete o.bankJ;
  if(!isAdmin()){const r0=A.days.find(d=>d.branch===tabState.dBr&&d.date===dateFromDay(tabState.dDay));['match','diffType','diffAmt','diffSrc','diffNote'].forEach(k=>o[k]=r0?r0[k]:null)}
  if(!o.branch)o.branch=tabState.dBr;if(!o.date&&tabState.dDay)o.date=dateFromDay(tabState.dDay);
  o.handed=!!o.handed;delete o.received;if(o.match!=='diff'){o.diffType=o.diffSrc=o.diffNote=null;o.diffAmt=null}
  return o;
}
function slipCalc(){
  const o=slipRead();if(!o)return;const N0=x=>Number(x)||0;
  const oa=adjRow(o);const banks=Object.values(oa.bank).reduce((a,b)=>a+b,0),cash=N0(oa.cash);
  const fcash=Math.round((N0(o.cash)+Object.values(o.bank).reduce((a,b)=>a+b,0))*100)/100;o.foodicsCash=fcash;
  const total=Math.round((cash+banks+N0(oa.mada)+N0(oa.madaDriver))*100)/100,exp=N0(o.wh)+N0(o.gas)+N0(o.fuel)+N0(o.other)+N0(o.pd);
  const set=(k,v)=>{const e=document.querySelector(`#slip [data-o=${k}]`);if(e)e.textContent=fm(v)};
  set('fcash',fcash);set('total',total);set('split',fcash);set('exp',exp);set('rem',cash-exp);set('h1',total);set('h2',fcash);set('h3',exp);
  {const bar=document.getElementById('slipBar');if(bar){const q=k=>bar.querySelector('[data-b='+k+']');q('t').textContent=fm(total);q('e').textContent=fm(exp);const r=q('r');r.textContent=fm(cash-exp);r.classList.toggle('neg',cash-exp<0)}}
  document.querySelectorAll('#slip .stp').forEach((sec,i)=>{const done=i===0?total>0:i===1?fcash>0:exp>0;sec.classList.toggle('done',done)});
  {const mt=N0(oa.mada)+N0(oa.madaDriver),fee=cardFees({cardFees:A.cardFees||DEF_FEES},o,mt);set('fees',fee);const cs=document.querySelector('#slip [data-o=csum]');
   document.querySelectorAll('#slip .crow').forEach(rw=>{const cf=(A.cardFees||DEF_FEES).find(x=>x.k===rw.querySelector('[data-ct]').value)||{pct:0,fix:0};const a=N0(rw.querySelector('[data-ca]').value),n=N0(rw.querySelector('[data-cn]').value);rw.querySelector('[data-cf]').textContent=fm((a*cf.pct/100+n*cf.fix)*(typeof feeVatOn==='function'&&feeVatOn()?1.15:1))});
   if(cs){const ca=o.cards?Object.values(o.cards).reduce((a,v)=>a+N0(v.a),0):0;cs.innerHTML=`<span>إجمالي البطاقات <b class="n">${fm(mt)}</b></span><span>الرسوم <b class="n bad">− ${fm(fee)}</b></span><span>الصافي للبنك <b class="n">${fm(mt-fee)}</b></span>`+(o.cards&&Math.abs(ca-mt)>0.009?`<em>مجموع البطاقات ${fm(ca)} ${ca>mt?'أكثر':'أقل'} من المدى + مدى سايق (${fm(mt)}) بـ ${fm(Math.abs(ca-mt))}</em>`:'')+(!o.cards&&o.feesManual==null&&mt?'<em>أضف البطاقات أو اكتب الرسوم يدوياً — وإلا ما تنحسب رسوم</em>':'')}}
  const ds=document.querySelector('#slip [data-o=dsum]');if(ds){const a=N0(o.diffAmt),k=diffKey(o);const sh=o.diffType!=='over';const sl=document.querySelector('#fdiff [data-t=diffSrc]'),lb=sl&&sl.closest('label').querySelector('span');if(lb&&o.diffType)lb.textContent='مكان '+(sh?'العجز':'الفايض');const al=document.querySelector('#fdiff [data-k=diffAmt]'),alb=al&&al.closest('label').querySelector('span');if(alb&&o.diffType)alb.textContent='مبلغ '+(sh?'العجز':'الفايض');
    if(o.match==='diff'&&a&&k){const bef=k==='cash'?N0(o.cash):k==='mada'?N0(o.mada):k==='madaDriver'?N0(o.madaDriver):N0(o.bank[k.slice(5)]);ds.innerHTML=`${sh?'عجز':'فايض'} <b class="n">${fm(a)}</b> في ${esc(diffLabel(k))}: <b class="n">${fm(bef)}</b> ${sh?'−':'+'} ${fm(a)} = <b class="n">${fm(bef+(sh?-a:a))}</b><small>الإجمالي والمتبقي محسوبين بعد ${sh?'الخصم':'الإضافة'}</small>`}
    else ds.textContent=o.match==='diff'&&a?(o.diffType?'حدّد المكان':''):'';ds.className='dsumm '+(o.diffType||'')}
  document.querySelectorAll('#slip [data-adj]').forEach(e=>e.remove());
  if(o.match==='diff'&&diffSigned(o)){const k=diffKey(o),sel=k==='cash'?'[data-k=cash]':k==='mada'?'[data-k=mada]':k==='madaDriver'?'[data-k=madaDriver]':`[data-bank="${CSS.escape(k.slice(5))}"]`;const inp=document.querySelector('#slip '+sel);
    if(inp){const t=document.createElement('small');t.dataset.adj=1;t.className='adjb '+(diffSigned(o)<0?'bad':'ok');t.textContent=(diffSigned(o)<0?'− ':'+ ')+fm(Math.abs(diffSigned(o)))+(diffSigned(o)<0?' عجز':' فايض');(inp.closest('label')||document.querySelector('#slip [data-rv='+(k==='cash'?'cash':k.startsWith('bank:')?'bank':'card')+'] .rvx')||{appendChild(){}}).appendChild(t)}}
  {const rm=document.querySelector('#slip [data-o=rem]');if(rm)rm.classList.toggle('neg',cash-exp<0)}
  set('vMada',N0(oa.mada));set('vDrv',N0(oa.madaDriver));set('tCash',N0(oa.cash));set('tBank',banks);set('tCard',N0(oa.mada)+N0(oa.madaDriver));
  {const q=k=>document.querySelector('#slip [data-o='+k+']');const ex=expRowsOf(o);if(q('sCash'))q('sCash').textContent=exp?`مصروفات ${fm(exp)} · ${ex.length} بند · المتبقي ${fm(cash-exp)}`:'النقد والمصروف اليومي';
   const bk=Object.entries(oa.bank).filter(([,v])=>v);if(q('sBank'))q('sBank').textContent=bk.length?bk.map(([b,v])=>diffLabel('bank:'+b)+' '+fm(v)).join(' · ')+(depSum(o)?' · منها عربون '+fm(depSum(o)):''):'اختر البنك';
   const fee=cardFees({cardFees:A.cardFees||DEF_FEES},o,N0(o.mada)+N0(o.madaDriver));const cr=cardRowsOf(o);if(q('sCard'))q('sCard').textContent=cr.length?cr.map(x=>cardName(x.k)+' '+fm(x.a)).join(' · ')+(fee?' · رسوم '+fm(fee):''):'نوع البطاقة ومبلغها ورسومها'}
  /* a cash deposit delivered today shows in the slip's totals, but is never saved into the day's own cash (adjRow adds it on read) */
  return {o,cash:Math.round((cash-N0(oa.depCash))*100)/100,total,banks,exp};
}
function slipText(){
  const c=slipCalc();if(!c)return '';const o=c.o,line='——————————-',f=x=>fm(Number(x)||0);
  return [`التاريخ : ${tabState.dDay} ${MONTHS[monthInfo(S).m-1]}`,`الفرع : ${tabState.dBr}`,line,
   `الكاش : ${f(o.foodicsCash)}`,`المدى : ${f(o.mada)}`,`مدى سايق : ${f(o.madaDriver)}`,`الإجمالي : ${f(c.total)}`,...(o.match==='ok'?['المطابقة : ✓ مطابق فودكس']:o.match==='diff'?[`المطابقة : ✕ غير مطابق — ${o.diffType==='over'?'فايض':'عجز'} ${f(o.diffAmt)} (${o.diffSrc||'—'})${o.diffNote?' — '+o.diffNote:''}`]:[]),line,
   `النقد : ${f(c.cash)}`,...Object.entries(o.bank).map(([a,x])=>`${short(a)} : ${f(x)}`),...(depSum(o)?[`منها عربون مناسبات : ${f(depSum(o))}`,...depRows(o).map(x=>`  🎉 ${f(x.a)} — ${x.ph} — مناسبة ${x.ed}${x.pl?' — '+x.pl:''}`)]:[]),line,
   'مصروفات :',...expRowsOf(o).map(x=>{const cc=EXC.find(e=>e[0]===x.c)||EXC[3];return `${cc[2]}${x.n?' ('+x.n+')':''} : ${f(x.a)}`}),`الإجمالي : ${f(c.exp)}`,line,
   `المتبقي : ${f(c.cash-c.exp)}`].join('\n');
}
function slipSave(){
  if(!guard())return;const c=slipCalc();if(!c)return;const o=c.o;
  if(!c.total&&!c.exp){toast('اكتب أرقام اليومية أولاً');return}
  if(!isAdmin()){['match','diffType','diffAmt','diffSrc','diffNote'].forEach(k=>delete o[k])}
  else if(!o.match){toast('حدّد: مطابق فودكس أو غير مطابق');const b=document.querySelector('#slip .fmatch');b&&b.scrollIntoView({block:'center',behavior:'smooth'});b&&b.classList.add('shake');setTimeout(()=>b&&b.classList.remove('shake'),600);return}
  if(isAdmin()&&o.match==='diff'&&(!o.diffType||!Number(o.diffAmt)||!o.diffSrc)){toast('غير مطابق: حدّد عجز أو فايض، والمبلغ، ومصدر الفرق');return}
  o.cash=c.cash;const date=dateFromDay(tabState.dDay);
  /* an event on this day: its money must be added to the slip before it can be saved */
  {const br=tabState.dBr,evs=fOn('deps')&&!(typeof bkOn==='function'&&bkOn())?(A.deps||[]).filter(x=>x.branch===br&&x.ed===date&&!x.rf):[];
   if(evs.length){const L=evLinked({branch:br,date}),cur=(o.evL||[]).map(evKey);const miss=[];
    evs.forEach(x=>{const un=evPartsOf(x).filter(p=>!L[evKey(p)]&&!cur.includes(evKey(p)));const noRem=!x.done&&x.tot&&(Number(x.tot)-Number(x.a))>0.009;if(un.length||noRem)miss.push({x,un,noRem})});
    if(miss.length&&tabState.evSkip!==br+'|'+date){const li=miss.map(({x,un,noRem})=>`<li><b>مناسبة #${esc(x.no||'')}</b>${x.pl?' — '+esc(x.pl):''}<br>${noRem?`⚠️ الباقي <b class="n">${fm(Number(x.tot)-Number(x.a))}</b> ر.س ما تسدّد — من «المناسبات» اضغط «تسديد الباقي» أول<br>`:''}${un.map(p=>`➕ ${p.lbl} ${esc(viaLbl(p.k))} <b class="n">${fm(p.a)}</b> — أضفه من ${p.k==='cash'?'«إيرادات النقد»':'«إيرادات التحويل البنكي»'} ← «＋ مناسبة»`).join('<br>')}</li>`).join('');
     $('#ovl').innerHTML=`<div class="ov" id="ov"><div class="modal evwarn"><header><h3>🎉 فيه مناسبات اليوم ما انضافت</h3></header><div class="mb"><p>قبل ما تحفظ يومية <b>فرع ${esc(br)}</b> ليوم ${esc(date)}، لازم تضيف مبالغ المناسبات:</p><ul>${li}</ul></div>
       <footer><button class="btn pri" type="button" id="evOk">تمام، بضيفها</button>${isAdmin()?'<button class="btn" type="button" id="evSkip">احفظ بدونها (مدير)</button>':''}</footer></div></div>`;
     $('#evOk').onclick=()=>{$('#ovl').innerHTML=''};if($('#evSkip'))$('#evSkip').onclick=()=>{$('#ovl').innerHTML='';tabState.evSkip=br+'|'+date;slipSave()};
     return}tabState.evSkip=null}}
  /* cashier checklist: every item ticked before the daily is saved */
  if(fOn('check')&&!isAdmin()&&tabState.ckOk!==tabState.dBr+'|'+date){const br=tabState.dBr,N=x=>Number(x)||0,bank=Object.values(o.bank||{}).reduce((a,v)=>a+N(v),0),cards=N(o.mada)+N(o.madaDriver);
    const items=[`عدّيت النقد اللي في الصندوق: <b class="n">${fm(N(c.cash)-N(c.exp))}</b> ر.س (مبيعات النقد ${fm(c.cash)} − المصروفات ${fm(c.exp)})`,`سجّلت كل تحويلات البنوك (<b class="n">${fm(bank)}</b>) ومدى والبطاقات (<b class="n">${fm(cards)}</b>)`,`سجّلت كل مصروفات اليوم من النقد: غاز، بنزين، مستودع، أخرى (<b class="n">${fm(c.exp)}</b> ر.س)`,'طابقت الإجمالي مع تقرير فودكس لنهاية اليوم'];
    $('#ovl').innerHTML=`<div class="ov" id="ov"><div class="modal evwarn ckl"><header><h3>✅ قبل ما تحفظ اليومية</h3></header><div class="mb"><p>فرع ${esc(br)} — ${esc(date)} · إجمالي المبيعات <b class="n">${fm(c.total)}</b> ر.س</p>${items.map((t,i)=>`<label class="ckr"><input type="checkbox" data-ck="${i}"><span>${t}</span></label>`).join('')}<p class="ckh" id="ckH">علّم على كل البنود عشان تقدر تحفظ</p></div>
      <footer><button class="btn pri" type="button" id="ckGo">حفظ اليومية</button><button class="btn" type="button" id="ckBack">رجوع للتعديل</button></footer></div></div>`;
    $('#ckBack').onclick=()=>{$('#ovl').innerHTML=''};
    $('#ckGo').onclick=()=>{const all=[...document.querySelectorAll('[data-ck]')].every(x=>x.checked);if(!all){const h=$('#ckH');h.classList.add('bad');h.textContent='باقي بنود ما علّمت عليها — راجعها قبل الحفظ';return}$('#ovl').innerHTML='';tabState.ckOk=br+'|'+date;try{slipSave()}finally{tabState.ckOk=null}};
    return}
  {const lk=lockMsg(date);if(lk){toast(lk,5000);return}}
  if(typeof whxMerge==='function'){o.exps=whxMerge(Array.isArray(o.exps)?o.exps:[],tabState.dBr,date);const w=o.exps.filter(x=>x.c==='wh').reduce((a,x)=>a+(Number(x.a)||0),0);o.wh=w?Math.round(w*100)/100:'';
   const why=whSaveBlock(tabState.dBr,date,o.exps);if(why){toast(why,6000);return}}
  let r=A.days.find(d=>d.branch===tabState.dBr&&d.date===date);const isNew=!r;if(r&&!canEditDay(r)){toast(r.returnedAt&&r.by?'هذي اليومية أدخلها '+nameOf(r.by)+' — التعديل له هو':'اليومية مقفلة — اطلب من المسؤول إرجاعها للتعديل');return}
  {const ed=editorOf(tabState.dBr,date);if(ed&&!isAdmin()){toast(ed.n+' يدخل هذي اليومية الحين — انتظر لين يحفظها',4000);return}}o.spender=(r&&r.spender)||ME.name||ME.username;
  if(!r){r={id:uid('da'),branch:tabState.dBr,date,by:ME.username,at:new Date().toISOString()};A.days.push(r)}
  if(!r.received){if(o.handed&&!r.handedBy){o.handedBy=ME.username;o.handedAt=new Date().toISOString()}else if(!o.handed){o.handedBy=null;o.handedAt=null}}
  delete o.handed;
  if(!isAdmin()&&!canConfirmRecv(date.slice(0,7))){o.returnedBy=null;o.returnedAt=null;o.returnNote=null}
  Object.assign(r,o,{edited:ME.username,editedAt:new Date().toISOString()});delete r.day;if(fOn('whx')&&(isNew||r.whNeed)&&(Number(r.wh)||0)>0)r.whNeed=1;
  audit(isNew?'إضافة':'تعديل','اليومية',`${tabState.dBr} — ${date} — ${fm(c.total)} ر.س`);
  drDel(drKey(tabState.dBr,tabState.dDay));DR0=null;commit('تم حفظ يومية '+tabState.dBr+' — '+tabState.dDay,'days');if(myEdit)edSet(null);
}

/* match / receive toggles inside the slip */
document.addEventListener('click',e=>{const f=e.target.closest('#slip');if(!f)return;
  const fmb=e.target.closest('[data-fm]');if(fmb){const v=fmb.dataset.fm;f.querySelector('[data-t=match]').value=v;f.querySelectorAll('[data-fm]').forEach(b=>b.setAttribute('aria-pressed',b===fmb));$('#fdiff').hidden=v!=='diff';if(v==='diff'){const t=f.querySelector('[data-t=diffType]');if(!t.value)setTimeout(()=>$('#fdiff').scrollIntoView({block:'nearest',behavior:'smooth'}),50)}slipCalc();return}
  const dt=e.target.closest('[data-dtyp]');if(dt){f.querySelector('[data-t=diffType]').value=dt.dataset.dtyp;f.querySelectorAll('[data-dtyp]').forEach(b=>b.setAttribute('aria-pressed',b===dt));slipCalc();return}
  const hb=e.target.closest('[data-hand]');if(hb){const h=f.querySelector('[data-t=handed]'),on=!h.value;h.value=on?'1':'';hb.setAttribute('aria-pressed',on);const ow=monthOwner(dateFromDay(tabState.dDay).slice(0,7));hb.querySelector('b').textContent=on?'تم التسليم':'تسليم المبلغ للمسؤول';hb.querySelector('small').textContent=on?'بانتظار تأكيد '+(ow||'المسؤول')+' — احفظ اليومية':'المسؤول: '+(ow||'لم يُحدَّد');hb.querySelector('em').textContent=on?'✓':'';return}
  const rc=e.target.closest('[data-rconf]');if(rc){const r=A.days.find(x=>x.id===rc.dataset.rconf);if(r)recvConfirm(r,()=>render())}
});

/* ===== cash handover: data entry hands over → month owner confirms ===== */
function recvBlock(r,saved){
  const ym=(r.date||dateFromDay(tabState.dDay)).slice(0,7),ow=monthOwner(ym),cc=canConfirmRecv(ym);
  if(r.received){const d=Number(r.recvDiff)||0;
    return `<div class="recvb done" aria-label="تم الاستلام"><svg class="i"><use href="#i-cash"/></svg><span><b>تم استلام المبلغ ✓</b>
      <small>${r.handedBy?'سلّمه '+esc(nameOf(r.handedBy))+' ← ':''}استلمه ${esc(nameOf(r.receivedBy||''))}${r.receivedAt?' · '+(d=>d.getDate()+' '+MONTHS[d.getMonth()])(new Date(r.receivedAt)):''}${r.recvAmt!=null?' · '+fm(r.recvAmt)+' ر.س':''}</small>
      ${d?`<small class="${d<0?'bad':'warn'}">${d<0?'ناقص':'زايد'} ${fm(Math.abs(d))} ر.س${d<0&&recvLeft(r)?' — باقي عند '+esc(nameOf(r.by||''))+' في محفظته':''}${r.recvNote?' — '+esc(r.recvNote):''}</small>`:''}${(r.recv2||[]).map(x=>`<small>+ استلام الباقي ${fm(x.amt)} ر.س · ${esc(nameOf(x.by))}</small>`).join('')}</span><em>✓</em></div>
      ${r.recvReq?`<div class="recvb req"><svg class="i"><use href="#i-cash"/></svg><span><b>طلب استلام الباقي ${fm(r.recvReq.amt)} ر.س</b><small>من ${esc(nameOf(r.recvReq.by))} — ${ME&&r.by===ME.username?'وافق عشان يتسجّل التسليم':'بانتظار موافقة '+esc(nameOf(r.by||''))}</small></span></div>${ME&&r.by===ME.username?`<div class="hovb"><button type="button" class="btn pri" data-hov="${r.id}" data-ok="1">موافق — سلّمت المبلغ</button><button type="button" class="btn" data-hov="${r.id}" data-ok="0">رفض</button></div>`:''}`:''}
      ${(recvLeft(r)&&!r.recvReq&&canConfirmRecv(String(r.date).slice(0,7)))||isAdmin()?`<div class="hovb">${recvLeft(r)&&!r.recvReq&&canConfirmRecv(String(r.date).slice(0,7))?`<button type="button" class="btn pri" data-recvleft="${r.id}">استلام الباقي ${fm(recvLeft(r))} ر.س</button>`:''}${isAdmin()?`<button type="button" class="btn" data-recvedit="${r.id}">✏️ تعديل الاستلام</button>`:''}</div>`:''}`}
  const holder=r.by?nameOf(r.by):(ME&&ME.name)||'';const mine=r.by&&ME&&r.by===ME.username;
  if(r.recvReq)return `<div class="recvb req"><svg class="i"><use href="#i-cash"/></svg><span><b>طلب استلام ${fm(r.recvReq.amt)} ر.س</b><small>من ${esc(nameOf(r.recvReq.by))} — ${mine?'وافق عشان يتسجّل التسليم':'بانتظار موافقة '+esc(holder)}</small></span></div>
     ${mine?`<div class="hovb"><button type="button" class="btn pri" data-hov="${r.id}" data-ok="1">موافق — سلّمت المبلغ</button><button type="button" class="btn" data-hov="${r.id}" data-ok="0">رفض</button></div>`:''}`;
  return `<div class="recvb"><svg class="i"><use href="#i-cash"/></svg><span><b>${saved?'المبلغ في محفظة '+esc(holder):'بعد الحفظ ينضاف المتبقي لمحفظتك'}</b><small>${saved?'المسؤول يطلب الاستلام، و'+esc(holder)+' يوافق على التسليم':'المسؤول: '+esc(ow||'لم يُحدَّد')}</small></span></div>
   ${saved&&cc&&!r.received?`<button type="button" class="btn pri" data-rconf="${r.id}" style="width:100%;margin-top:8px">طلب استلام المبلغ</button>`:''}`;
}

/* ===== lock after save: data entry can edit only after the month owner returns it ===== */
const sameU=(a,b)=>String(a||'').toLowerCase()===String(b||'').toLowerCase();
/* a saved slip belongs to whoever entered it: a returned slip is editable by its owner only */
function canEditDay(r){if(isPartner())return false;if(!r||!r.id)return true;const ym=String(r.date||'').slice(0,7)||VM;return isAdmin()||canConfirmRecv(ym)||(!!r.returnedAt&&(!r.by||sameU(r.by,ME&&ME.username)))}
/* live presence: who is typing a slip right now (kept in each user's own session doc) */
const ED_FRESH=150000;let myEdit=null,edPing=0;
function editorOf(b,d){const me=ME&&ME.username;for(const k in EDITING){const e=EDITING[k];if(e&&e.b===b&&e.d===d&&!sameU(e.u,me)&&Date.now()-Date.parse(e.at)<ED_FRESH)return e}return null}
function edSet(v){if(!FB_ON||!DB||!AUTHN||!AUTHN.currentUser)return;myEdit=v;DB.doc('kv/sess_'+AUTHN.currentUser.uid).set({edit:v,lvl:'p'},{merge:true}).catch(()=>{})}
function edBanner(){const x=document.getElementById('edwho');if(!x)return;const e=editorOf(tabState.dBr,dateFromDay(tabState.dDay));
  x.innerHTML=e?`<div class="lockb edw"><b>✍️ ${esc(e.n||nameOf(e.u))} يدخل هذي اليومية الحين</b><small>${isAdmin()?'انتبه — لا تعدّل فوقه':'انتظر لين يحفظها — ما تقدر تدخلها بنفس الوقت'}</small></div>`:''}
document.addEventListener('input',e=>{if(!e.target.closest('#slip:not(.ro)'))return;const v={b:tabState.dBr,d:dateFromDay(tabState.dDay),u:ME.username,n:ME.name||ME.username,at:new Date().toISOString()};
  if(!myEdit||myEdit.b!==v.b||myEdit.d!==v.d||Date.now()-edPing>30000){edPing=Date.now();edSet(v)}});
setInterval(()=>{if(myEdit&&(!document.querySelector('#slip:not(.ro)')||myEdit.b!==tabState.dBr||myEdit.d!==dateFromDay(tabState.dDay)))edSet(null);edBanner()},10000);
function lockBanner(r,ro,cc){
  if(r.returnedAt&&!cc&&!isAdmin())return `<div class="lockb ret"><b>↩ أرجعها ${esc(nameOf(r.returnedBy||''))} للتعديل</b>${r.returnNote?`<span>${esc(r.returnNote)}</span>`:''}<small>عدّل واحفظ — بعد الحفظ تنقفل مرة ثانية</small></div>`;
  if(ro)return `<div class="lockb"><b>🔒 اليومية محفوظة ومقفلة${r.by?' — أدخلها '+esc(nameOf(r.by)):''}</b><small>${r.returnedAt&&r.by&&!sameU(r.by,ME.username)?'مرجعة لـ '+esc(nameOf(r.by))+' — التعديل له هو':'للتعديل اطلب من '+esc(monthOwner(VM)||'المسؤول')+' إرجاعها'}</small></div>`;
  if(cc||isAdmin())return `<div class="lockb own">${r.returnedAt?`<b>↩ مرجعة للتعديل</b><small>بانتظار تعديل مدخل البيانات${r.returnNote?' — '+esc(r.returnNote):''}</small><button type="button" class="btn sm" data-relock="${r.id}">إلغاء الإرجاع</button>`:`<b>🔒 مقفلة على مدخل البيانات</b><button type="button" class="btn sm" data-return="${r.id}">إرجاع للتعديل</button>`}</div>`;
  return '';
}
document.addEventListener('click',e=>{
  const rt=e.target.closest('[data-return]');if(rt){const r=A.days.find(x=>x.id===rt.dataset.return);if(!r)return;
    openForm({title:'إرجاع اليومية للتعديل',fields:[{k:'note',l:'سبب الإرجاع / المطلوب تعديله',t:'text',w:1}],row:{},hint:`فرع ${esc(r.branch)} — ${r.date}`,
      onSave:o=>{if(!guard())return;Object.assign(r,{returnedBy:ME.username,returnedAt:new Date().toISOString(),returnNote:o.note||null});audit('إرجاع','اليومية',`${r.branch} — ${r.date}${o.note?' — '+o.note:''}`);commit('تم إرجاع اليومية للتعديل','days')}});return}
  const rl=e.target.closest('[data-relock]');if(rl){const r=A.days.find(x=>x.id===rl.dataset.relock);if(!r)return;r.returnedBy=r.returnedAt=r.returnNote=null;audit('قفل','اليومية',`${r.branch} — ${r.date}`);commit('تم قفل اليومية','days');return}
  /* hand over cash on a locked slip: saves immediately */
  const hn=e.target.closest('#slip.ro [data-hand]');if(hn){e.stopImmediatePropagation();const r=A.days.find(d=>d.branch===tabState.dBr&&d.date===dateFromDay(tabState.dDay));if(!r||r.received)return;
    if(r.handedBy){if(r.handedBy!==ME.username&&!isAdmin())return;r.handedBy=r.handedAt=null;audit('إلغاء تسليم','اليومية',`${r.branch} — ${r.date}`);commit('تم إلغاء التسليم','days')}
    else{r.handedBy=ME.username;r.handedAt=new Date().toISOString();audit('تسليم','اليومية',`${r.branch} — ${r.date} — ${fm(dayRem(r))} ر.س`);commit('تم التسليم — بانتظار تأكيد المسؤول','days')}}
},true);

/* card-fees block: by card type (rows) or a manual total */
function cardBlock(r){const cfg=A.cardFees||DEF_FEES,man=r.feesManual!=null&&r.feesManual!=='';const rows=r.cards&&Object.keys(r.cards).length?Object.entries(r.cards):[['mada',{}]];
  const row=(k,v)=>`<div class="crow"><select data-ct aria-label="نوع البطاقة">${cfg.map(x=>`<option value="${x.k}" ${x.k===k?'selected':''}>${esc(x.n)}</option>`).join('')}</select><input data-ca inputmode="decimal" placeholder="المبلغ" value="${esc(v.a??'')}"><input data-cn inputmode="numeric" placeholder="عمليات" value="${esc(v.n??'')}"><b class="n" data-cf>0</b><button type="button" class="pwx" data-crx aria-label="حذف">✕</button></div>`;
  return `<div class="cardf2 ${r.cards||r.feesManual!=null?'':'closed'}"><div class="cfh" data-cfh><b>💳 رسوم الشبكة</b><span class="n bad" data-o="fees">0</span><em class="chev">‹</em></div><div class="cfbody">
   <input type="hidden" data-fmode value="${man?'manual':'auto'}"><div class="cfm" role="group"><button type="button" data-cfm="auto" aria-pressed="${!man}">حسب نوع البطاقة</button><button type="button" data-cfm="manual" aria-pressed="${man}">أكتب الرسوم بنفسي</button></div>
   <div class="cfa" ${man?'hidden':''}><div class="crh"><span>البطاقة</span><span>المبلغ</span><span>عمليات</span><span>الرسوم</span><span></span></div>${rows.map(([k,v])=>row(k,v)).join('')}<button type="button" class="pwadd" data-cradd>+ نوع بطاقة ثاني</button>
    <small class="fnote">${typeof feeVatOn==='function'&&feeVatOn()?'الرسوم شاملة ضريبة 15% · ':''}النِّسب من الإعدادات ← المنشأة (مدى ${(cfg.find(x=>x.k==='mada')||{}).pct||0}%، فيزا ${(cfg.find(x=>x.k==='visa')||{}).pct||0}% + ${(cfg.find(x=>x.k==='visa')||{}).fix||0} ر.س…)</small></div>
   <label class="sr2 cfman" ${man?'':'hidden'}><span>إجمالي الرسوم من كشف البنك</span><input data-fman inputmode="decimal" placeholder="0" value="${esc(r.feesManual??'')}"></label>
   <div class="csum" data-o="csum"></div></div></div>`}
document.addEventListener('click',e=>{const f=e.target.closest('#slip');if(!f||f.classList.contains('ro'))return;
  const m=e.target.closest('[data-cfm]');if(m){const man=m.dataset.cfm==='manual';f.querySelector('[data-fmode]').value=man?'manual':'auto';f.querySelectorAll('[data-cfm]').forEach(b=>b.setAttribute('aria-pressed',b===m));f.querySelector('.cfa').hidden=man;f.querySelector('.cfman').hidden=!man;slipCalc();return}
  if(e.target.closest('[data-cradd]')){const used=new Set([...f.querySelectorAll('[data-ct]')].map(x=>x.value));const cfg=A.cardFees||DEF_FEES;const k=(cfg.find(x=>!used.has(x.k))||cfg[0]).k;const tmp=document.createElement('div');tmp.innerHTML=cardBlock({cards:{[k]:{}}});const rw=tmp.querySelector('.crow');e.target.closest('[data-cradd]').before(rw);rw.querySelector('[data-ca]').focus();slipCalc();return}
  const x=e.target.closest('[data-crx]');if(x){const rows=f.querySelectorAll('.crow');if(rows.length>1)x.closest('.crow').remove();else{x.closest('.crow').querySelectorAll('input').forEach(i=>i.value='')}slipCalc()}});
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('#slip [data-ct]'))slipCalc()});

/* ===== cash expenses: tap a category to add a line; each line has amount + note ===== */
const EXC=[['wh','📦','مستودع','مثال: دقيق، سكر'],['gas','🔥','غاز','مثال: أسطوانة'],['fuel','⛽','بنزين','مثال: سيارة التوصيل'],['other','🧾','أخرى','مثال: ريد، تسوية، صيانة'],['pd','🤝','دين شريك','ملاحظة (اختياري)']];
const PD_T=[['buy','فاتورة مشتريات من المحل'],['draw','سحبيات']];const pdT=k=>(PD_T.find(x=>x[0]===k)||[])[1]||'';
function expRowsOf(r){if(Array.isArray(r.exps)&&r.exps.length)return r.exps;const out=[];for(const [k] of EXC){const v=Number(r[k])||0;if(v)out.push({c:k,a:v,n:k==='other'?(r.otherNote||''):''})}return out}
function expBlock(r){const rows=expRowsOf(r);
  return `<div class="exb" data-exb><input type="hidden" data-t="expsJ" value='${esc(JSON.stringify(rows))}'>${EXC.map(([k])=>`<input type="hidden" data-k="${k}" value="${esc(r[k]??'')}">`).join('')}<input type="hidden" data-t="otherNote" value="${esc(r.otherNote||'')}">
   <div class="exchips" role="group" aria-label="أضف مصروف">${EXC.map(([k,ic,l])=>`<button type="button" data-exadd="${k}"><span>${ic}</span>${l}</button>`).join('')}</div>
   <div class="exrows">${rows.map(x=>expRowHtml(x)).join('')}</div>
   <div class="exempty" ${rows.length?'hidden':''}>ما فيه مصروفات — اضغط نوع المصروف فوق لإضافته</div>
   <div class="exsum" data-o="exsum"></div><datalist id="dlNotes">${L('otherNotes').map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>`}
function expRowHtml(x){const c=EXC.find(e=>e[0]===x.c)||EXC[3];const sv=x.sv&&c[0]==='wh'?x.sv:'',lk=!!x.lk;const st=sv&&typeof whxState==='function'?whxState(sv):'';
  return `<div class="exr ${sv?'exsv':''}" data-c="${c[0]}" ${sv?`data-sv="${esc(sv)}"`:''}><span class="exi" title="${c[2]}">${c[1]}<small>${c[2]}</small></span><input data-exa inputmode="decimal" placeholder="المبلغ" value="${esc(x.a??'')}" ${sv||lk?'readonly':''}><input data-exn list="dlNotes" placeholder="${c[3]}" value="${esc(x.n||'')}" ${sv||lk?'readonly':''}>${c[0]==='wh'&&!sv&&!lk&&fOn('whx')?'<button type="button" class="pwx exsvb" data-exsv aria-label="حفظ السحب الحين" title="حفظ السحب الحين">💾</button>':''}${lk||(sv&&String(st).startsWith('✓')&&!isAdmin())?'':'<button type="button" class="pwx" data-exx aria-label="حذف">✕</button>'}${sv?`<small class="exst">${st}</small>`:lk?'<small class="exst">🔒 استلمها أمين المستودع</small>':''}</div>`}
function expSync(f){const rows=[...f.querySelectorAll('.exr')].map(r=>({c:r.dataset.c,a:Number(String(r.querySelector('[data-exa]').value).replace(/[^\d.]/g,''))||0,n:r.querySelector('[data-exn]').value.trim(),...(r.dataset.sv?{sv:r.dataset.sv}:{})})).filter(x=>x.a||x.n);
  const sum={wh:0,gas:0,fuel:0,other:0};rows.forEach(x=>sum[x.c]=(sum[x.c]||0)+x.a);
  for(const k in sum){const i=f.querySelector(`[data-exb] [data-k=${k}]`);if(i)i.value=sum[k]?Math.round(sum[k]*100)/100:''}
  f.querySelector('[data-t=expsJ]').value=JSON.stringify(rows);f.querySelector('[data-exb] [data-t=otherNote]').value=rows.filter(x=>x.c==='other'&&x.n).map(x=>x.n).join(' + ');
  const e=f.querySelector('.exempty');if(e)e.hidden=!!f.querySelector('.exr');
  const s=f.querySelector('[data-o=exsum]');if(s){const used=EXC.filter(([k])=>sum[k]);s.innerHTML=used.map(([k,ic,l])=>`<span>${ic} ${l}<b class="n">${fm(sum[k])}</b></span>`).join('')}}
document.addEventListener('click',e=>{const f=e.target.closest('#slip');if(!f||f.classList.contains('ro'))return;
  const a=e.target.closest('[data-exadd]');if(a){const t=document.createElement('div');t.innerHTML=expRowHtml({c:a.dataset.exadd});const rw=t.firstChild;f.querySelector('.exrows').appendChild(rw);rw.querySelector('[data-exa]').focus();expSync(f);slipCalc();return}
  const sv=e.target.closest('[data-exsv]');if(sv){whxSave(sv.closest('.exr'),f);return}
  const x=e.target.closest('[data-exx]');if(x){const rw=x.closest('.exr');if(rw.dataset.sv){whxCancel(rw,f);return}rw.remove();expSync(f);slipCalc()}});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#slip .exr')){const f=e.target.closest('#slip');expSync(f);slipCalc()}},true);

/* Foodics reconciliation block — admins only */
function matchBlock(r,inp){return `<div class="fmatch" role="group" aria-label="مطابقة فودكس"><input type="hidden" data-t="match" value="${esc(r.match||'')}">
     <button type="button" class="fm ok" data-fm="ok" aria-pressed="${r.match==='ok'}"><i>✓</i>مطابق فودكس</button>
     <button type="button" class="fm bad" data-fm="diff" aria-pressed="${r.match==='diff'}"><i>✕</i>غير مطابق</button></div>
    <div class="fdiff" id="fdiff" ${r.match==='diff'?'':'hidden'}>
     <div class="dtype" role="group" aria-label="نوع الفرق"><input type="hidden" data-t="diffType" value="${esc(r.diffType||'')}">
      <button type="button" data-dtyp="short" aria-pressed="${r.diffType==='short'}">🔻 عجز</button><button type="button" data-dtyp="over" aria-pressed="${r.diffType==='over'}">🔺 فايض</button></div>
     ${inp('diffAmt','مبلغ الفرق')}
     <label class="sr2"><span>مكان ${r.diffType==='over'?'الفايض':'العجز'}</span><select data-t="diffSrc"><option value="">— اختر —</option>${diffOpts().map(([v,l])=>`<option value="${esc(v)}" ${diffKey(r)===v?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
     <label class="sr2 note"><span>التوضيح</span><input data-t="diffNote" value="${esc(r.diffNote||'')}" placeholder="مثال: فاتورة مدى ما انحسبت"></label>
     <div class="dsumm" data-o="dsum"></div></div>`}

/* ===== slip UX: collapsible steps + sticky summary bar ===== */
function slipEnhance(){const f=document.getElementById('slip');if(!f)return;edBanner();const ro=f.classList.contains('ro');
  const st=tabState.slipOpen||{1:1,2:1,3:1};f.querySelectorAll('.stp').forEach((sec,i)=>{if(!st[i+1])sec.classList.add('closed')});
  let bar=document.getElementById('slipBar');if(bar)bar.remove();
  bar=document.createElement('div');bar.id='slipBar';bar.className='slipbar';
  bar.innerHTML=`<div class="sbx"><span>الإيرادات</span><b class="n" data-b="t">0</b></div><div class="sbx"><span>المصروفات</span><b class="n" data-b="e">0</b></div><div class="sbx r"><span>المتبقي نقداً</span><b class="n" data-b="r">0</b></div>${ro?'':`<button type="button" class="btn pri" id="sbSave">${f.querySelector('.dact [type=submit]')?f.querySelector('.dact [type=submit]').textContent:'حفظ'}</button>`}`;
  document.body.appendChild(bar);const sv=$('#sbSave');if(sv)sv.onclick=()=>f.requestSubmit?f.requestSubmit():f.querySelector('[type=submit]').click();
  document.body.classList.add('has-slipbar')}
document.addEventListener('click',e=>{const h=e.target.closest('#slip [data-stp]');if(!h)return;const sec=h.closest('.stp');sec.classList.toggle('closed');tabState.slipOpen=tabState.slipOpen||{1:1,2:1,3:1};tabState.slipOpen[h.dataset.stp]=sec.classList.contains('closed')?0:1});
window.addEventListener('hashchange',()=>{if(!location.hash.startsWith('#daily')){const b=document.getElementById('slipBar');if(b)b.remove();document.body.classList.remove('has-slipbar')}});

document.addEventListener('click',e=>{const h=e.target.closest('#slip [data-cfh]');if(h)h.closest('.cardf2').classList.toggle('closed')});

/* ===== slip v4: hidden store + three revenue sheets ===== */
const cardName=k=>k==='madaDriver'?'مدى سايق':((A.cardFees||DEF_FEES).find(x=>x.k===k)||{n:k}).n;
function cardRowsOf(r){if(Array.isArray(r.cardRows)&&r.cardRows.length)return r.cardRows;const out=[];const c=r.cards||{};const N=x=>Number(x)||0;
  const cardSum=Object.values(c).reduce((a,v)=>a+N(v.a),0);Object.entries(c).forEach(([k,v])=>{if(N(v.a)||N(v.n))out.push({k,a:N(v.a),n:N(v.n)})});
  if(N(r.mada)>cardSum+0.009)out.unshift({k:'mada',a:Math.round((N(r.mada)-cardSum)*100)/100,n:''});if(N(r.madaDriver))out.push({k:'madaDriver',a:N(r.madaDriver),n:''});return out}
/* event deposits (عربون مناسبة) received by bank transfer */
const depRows=r=>Object.entries((r&&r.bankT)||{}).flatMap(([b,rs])=>(rs||[]).map((x,i)=>[x,i]).filter(([x])=>x.k==='dep').map(([x,i])=>({...x,bank:b,branch:r.branch,date:r.date,by:r.by,dayId:r.id,idx:i,key:x.id||(r.id+'|'+b+'|'+i),
  paid:Number(x.a0??x.a)||0,st:x.rf?'ref':x.done?'done':'open',rem:x.tot?Math.max(0,Math.round(((Number(x.tot)||0)-(Number(x.a0??x.a)||0))*100)/100):null})));
/* find the stored row of a deposit (it lives inside the bank transfers of the day it was received) */
function depFind(key){if(String(key).startsWith('c:')){const x=(A.deps||[]).find(d=>d.id===key.slice(2));return x?{cash:true,x}:null}for(const r of A.days||[]){if(!r.bankT)continue;for(const [b,rs] of Object.entries(r.bankT))for(let i=0;i<(rs||[]).length;i++){const x=rs[i];if(x.k==='dep'&&(x.id===key||(r.id+'|'+b+'|'+i)===key))return {r,b,x}}}return null}
/* where money can arrive: cash, mada, or one of the bank accounts */
const DEP_VIA=()=>[['cash','💵 نقد'],...WSRC().filter(x=>x[0].startsWith('bank:')).map(x=>[x[0],'🏦 '+x[1].replace('البنك ','')])];
const DEP_M=()=>DEP_VIA();
/* a deposit can be split: {cash:500,'bank:…':500} */
const depParts=x=>{if(x&&x.via==='split'&&x.split)return Object.entries(x.split).map(([k,v])=>[k,Number(v)||0]).filter(p=>p[1]>0);return [[(x&&x.via)||'cash',Number(x&&x.a)||0]]};
const depCashPart=x=>depParts(x).filter(p=>p[0]==='cash').reduce((s,p)=>s+p[1],0);
const viaTxt=x=>x&&x.via==='split'?depParts(x).map(([k,v])=>viaLbl(k)+' '+fm(v)).join(' + '):viaLbl((x&&x.via)||'cash');
const viaLbl=v=>v==='split'?'✂️ مقسّم':v==='pos'?'داخل فودكس':((DEP_VIA().find(x=>x[0]===v)||[,v||'نقد'])[1]);
/* event orders («عرابين المناسبات») live outside the daily:
   - a cash deposit stays with the cashier and joins the cash of the delivery day
   - a mada / bank deposit lands in that account on the day it was received
   - the remainder joins the day it was paid, by the way it was paid (unless it already went through Foodics) */
const cdRow=x=>{const via=x.via||'cash';return {...x,key:'c:'+x.id,src:via==='cash'?'cash':'acc',via,bank:via.startsWith('bank:')?via.slice(5):null,paid:Number(x.a)||0,st:x.rf?'ref':x.done?'done':'open',rem:x.tot?Math.max(0,Math.round(((Number(x.tot)||0)-(Number(x.a)||0))*100)/100):null}};
function depAll(bs){return [...(A.days||[]).filter(r=>bs.includes(r.branch)&&r.bankT).flatMap(depRows),...(A.deps||[]).filter(x=>bs.includes(x.branch)).map(cdRow)]}
/* event money enters the daily by hand: in the slip, «＋ مناسبة» next to cash / bank / mada picks an event part
   (its deposit or its remainder) and adds it to that field. The day keeps the link in r.evL = [{id,p,k,a,no}] */
function evPartsOf(x){if(!x||x.rf)return [];const no=x.no||'';const out=depParts(x).map(([k,a])=>({id:x.id,p:'d',k,a,no,lbl:'عربون'}));
  if(x.done&&x.done.m&&x.done.m!=='pos')depParts({via:x.done.m,split:x.done.split,a:x.done.a}).forEach(([k,a])=>out.push({id:x.id,p:'r',k,a,no,lbl:'الباقي'}));return out}
const evKey=l=>l.id+'|'+l.p+'|'+l.k;
function evLinked(skipDay){const m={};(A.days||[]).forEach(r=>{if(skipDay&&r.branch===skipDay.branch&&r.date===skipDay.date)return;(r.evL||[]).forEach(l=>{m[evKey(l)]={date:r.date,branch:r.branch}})});return m}
/* only the events of that day: the deposit and remainder join the daily of the event date (a remainder paid on another day joins that day) */
function evFree(br,kinds,skipDay,taken){const L=evLinked(skipDay),d=skipDay&&skipDay.date;return (A.deps||[]).filter(x=>x.branch===br&&!x.rf).flatMap(x=>evPartsOf(x).filter(p=>!d||x.ed===d||(p.p==='r'&&x.done&&x.done.date===d))).filter(p=>kinds.includes(p.k)&&!L[evKey(p)]&&!(taken||[]).includes(evKey(p)))}
/* one compact picker for «where did the money arrive»: tap one or more ways, type the amount under each.
   It drives the form's own fields (the way, the amount, and the split amounts), which stay hidden. */
function dpWidget(segK,aK,title){const f=$('#mf');if(!f)return;const seg=f.querySelector(`.seg[data-k="${segK}"]`),ai=f.querySelector(`[data-k="${aK}"]`);if(!seg||!ai)return;
  const hide=k=>{const el=f.querySelector(`[data-f="${k}"]`);if(el)el.classList.add('dphide')};hide(segK);hide(aK);f.querySelectorAll('[data-f^="p_"]').forEach(el=>el.classList.add('dphide'));
  const W=DEP_VIA();const amt={};let sel=[];const v0=seg.dataset.v;
  if(v0==='split')W.forEach(([k])=>{const i=f.querySelector(`[data-k="p_${k}"]`);const n=Number(i&&i.value)||0;if(n){sel.push(k);amt[k]=n}});else if(v0){sel=[v0];amt[v0]=Number(ai.value)||''}
  const box=document.createElement('div');box.className='fl w dpw';seg.closest('[data-f]').before(box);
  const sync=()=>{W.forEach(([k])=>{const i=f.querySelector(`[data-k="p_${k}"]`);if(i)i.value=''});
    if(sel.length>1){seg.dataset.v='split';sel.forEach(k=>{const i=f.querySelector(`[data-k="p_${k}"]`);if(i)i.value=amt[k]||''});ai.value=Math.round(sel.reduce((s,k)=>s+(Number(amt[k])||0),0)*100)/100}
    else if(sel.length===1){seg.dataset.v=sel[0];ai.value=amt[sel[0]]??''}else{seg.dataset.v='';ai.value=''}
    const t=box.querySelector('.dpt');if(t){const S=sel.reduce((s,k)=>s+(Number(amt[k])||0),0);t.hidden=sel.length<2;t.innerHTML=`المجموع <b class="n">${fm(S)}</b> ر.س`}};
  const paint=()=>{box.innerHTML=`<label>${esc(title)} <small>— اختر طريقة أو أكثر</small></label><div class="dpc">${W.map(([k,l])=>`<button type="button" data-dpk="${esc(k)}" aria-pressed="${sel.includes(k)}">${esc(l)}</button>`).join('')}</div>
    <div class="dprs">${sel.map(k=>`<label class="dpr"><span>${esc((W.find(x=>x[0]===k)||[,k])[1])}</span><input data-dpa="${esc(k)}" inputmode="decimal" placeholder="المبلغ" value="${esc(amt[k]??'')}"><i>ر.س</i></label>`).join('')}</div><div class="dpt" hidden></div>`;sync()};
  box.addEventListener('click',e=>{const b=e.target.closest('[data-dpk]');if(!b)return;const k=b.dataset.dpk;if(sel.includes(k))sel=sel.filter(x=>x!==k);else{sel.push(k);if(sel.length===1&&amt[k]==null&&ai.value)amt[k]=ai.value}paint();const i=box.querySelector(`[data-dpa="${CSS.escape(k)}"]`);i&&i.focus();f.dispatchEvent(new Event('change'))});
  box.addEventListener('input',e=>{const i=e.target.closest('[data-dpa]');if(!i)return;amt[i.dataset.dpa]=i.value;sync()});
  paint()}
const SPL=o=>o.via==='split'?Object.keys(o).filter(k=>k.startsWith('p_')).reduce((s,k)=>s+(Number(o[k])||0),0):(Number(o.a)||0);
function depForm(id){const x=id?(A.deps||[]).find(d=>d.id===id):null;if(x){const LK=evLinked();const lk=evPartsOf(x).find(p=>LK[evKey(p)]);if(lk)return toast('مبالغ المناسبة #'+(x.no||'')+' مضافة في يومية '+LK[evKey(lk)].date+' — للتعديل شيلها من اليومية أول',4000)}const bs=myBranches().filter(b=>salesBranches(S).includes(b));
  openForm({title:x?'تعديل مناسبة'+(x.no?' #'+x.no:''):'🎉 مناسبة جديدة',hint:'سجّل المناسبة ومبلغها والعربون هنا للمتابعة — ياخذ رقم تلقائي.<br>يوم المناسبة تضيف المبالغ في اليومية: في النقد أو البنك اضغط <b>«＋ مناسبة»</b> واختر رقمها.',
    row:x?{...x,...(typeof trayRow==='function'?trayRow(x):{}),via:x.via||'cash',...Object.fromEntries(Object.entries(x.split||{}).map(([k,v])=>['p_'+k,v]))}:{date:todayIso(),via:'cash',tr_via:'cash',branch:bs.length===1?bs[0]:(tabState.dBr&&bs.includes(tabState.dBr)?tabState.dBr:'')},
    fields:[...(bs.length>1?[{k:'branch',l:'الفرع',t:'seg',w:1,req:1,o:()=>bs.map(b=>[b,b])}]:[]),{k:'ed',l:'تاريخ المناسبة',t:'date',req:1},
      {k:'tot',l:'إجمالي مبلغ الطلب',t:'num',req:1,valid:(v,o)=>v>0?(SPL(o)>v?'العربون أكبر من الإجمالي':''):'اكتب إجمالي الطلب'},
      {k:'via',l:'وين وصل العربون',t:'seg',w:1,req:1,o:()=>[...DEP_VIA(),['split','✂️ مقسّم']]},
      {k:'a',l:'العربون',t:'num',req:1,show:o=>o.via!=='split',valid:v=>v>0?'':'اكتب مبلغ العربون'},
      ...DEP_VIA().map(([k,l],i)=>({k:'p_'+k,l:'العربون — '+l.replace(/^\S+ /,''),t:'num',blank:1,show:o=>o.via==='split',valid:i?null:(v,o)=>SPL(o)>0?'':'اكتب مبلغ العربون لكل طريقة'})),{k:'date',l:'تاريخ استلام العربون',t:'date',req:1},
      {k:'ph',l:'رقم الزبون',t:'text',req:1},{k:'pl',l:'مكان المناسبة',t:'text'},{k:'n',l:'ملاحظة',t:'text',w:1},...(typeof trayFields==='function'?trayFields(x):[])],
    onSave:o=>{if(typeof trayTakeDep==='function')trayTakeDep(o,x);if(!o.branch)o.branch=bs[0];o.tot=Number(o.tot)>0?Number(o.tot):null;o.via=o.via||'cash';
      const sp={};Object.keys(o).filter(k=>k.startsWith('p_')).forEach(k=>{const v=Number(o[k])||0;if(o.via==='split'&&v>0)sp[k.slice(2)]=v;delete o[k]});
      if(o.via==='split'){const ks=Object.keys(sp);if(ks.length===1){o.via=ks[0];o.a=sp[ks[0]];o.split=null}else{o.split=sp;o.a=Math.round(Object.values(sp).reduce((a,b)=>a+b,0)*100)/100}}else o.split=null;
      if(x){Object.assign(x,o,{edited:ME.username});audit('تعديل','العرابين','مناسبة #'+(x.no||'')+' · عربون '+fm(o.a))}
      else{A.deps=A.deps||[];const no=1+Math.max(0,...A.deps.map(d=>Number(d.no)||0));A.deps.push({...o,no,id:uid('dc'),by:ME.username,at:new Date().toISOString()});audit('إضافة','العرابين','مناسبة #'+no+' · عربون '+fm(o.a)+' · '+viaTxt(o))}commit('تم حفظ المناسبة','deps')},
    onDel:x&&!x.done&&!x.rf&&(isAdmin()||x.by===ME.username)?()=>{A.deps=A.deps.filter(d=>d!==x);audit('حذف','العرابين','مناسبة #'+(x.no||'')+' · عربون '+fm(x.a));commit('تم الحذف','deps')}:null});dpWidget('via','a','وين وصل العربون');if(typeof trayWidget==='function')trayWidget()}
const depCashForm=depForm;
function depDoneForm(key){const f=depFind(key);if(!f)return toast('ما لقيت العربون');const {x}=f;const CS=!!f.cash;const paid=Number(x.a0??x.a)||0,rem=x.tot?Math.max(0,(Number(x.tot)||0)-paid):'';const br=CS?x.branch:f.r.branch;
  openForm({title:'تسديد باقي المناسبة'+(x.no?' #'+x.no:''),hint:`العربون <b class="n">${fm(paid)}</b> ر.س${x.tot?` من إجمالي <b class="n">${fm(x.tot)}</b> — الباقي <b class="n">${fm(rem)}</b> ر.س`:''}<br>بعد ما تسجّل التسديد، أضف المبالغ في يومية <b>فرع ${esc(br)}</b>: في النقد أو البنك اضغط «＋ مناسبة» واختر <b>#${esc(x.no||'')}</b>.`,
    row:{a:rem,m:'cash',date:todayIso()},fields:[{k:'m',l:'طريقة تسديد الباقي',t:'seg',w:1,o:()=>[...DEP_M(),['split','✂️ مقسّم']],valid:(v,o)=>{if(!x.tot)return '';const T=v==='split'?Object.keys(o).filter(k=>k.startsWith('p_')).reduce((a,k)=>a+(Number(o[k])||0),0):(Number(o.a)||0);return T>rem+0.009?`المبلغ (${fm(T)}) أكثر من الباقي على الزبون (${fm(rem)} ر.س)`:''}},{k:'a',l:'المبلغ الباقي المستلم',t:'num',show:o=>o.m!=='split'},
      ...DEP_VIA().map(([k,l])=>({k:'p_'+k,l:'الباقي — '+l.replace(/^\S+ /,''),t:'num',blank:1,show:o=>o.m==='split'})),{k:'date',l:'تاريخ التسديد',t:'date',req:1},{k:'n',l:'ملاحظة',t:'text',w:1}],
    onSave:o=>{const sp={};Object.keys(o).filter(k=>k.startsWith('p_')).forEach(k=>{const v=Number(o[k])||0;if(o.m==='split'&&v>0)sp[k.slice(2)]=v;delete o[k]});
      if(o.m==='split'){const ks=Object.keys(sp);if(ks.length<=1){o.m=ks[0]||'cash';o.a=sp[ks[0]]||0}else o.a=Math.round(Object.values(sp).reduce((a,b)=>a+b,0)*100)/100}
      x.done={a:Number(o.a)||0,m:o.m||'cash',split:o.m==='split'?sp:null,date:o.date,n:o.n||null,by:ME.username,at:new Date().toISOString()};audit('تسليم','العرابين','مناسبة '+(x.no?'#'+x.no:'')+' · عربون '+fm(paid)+(o.a?' · الباقي '+fm(o.a)+' '+(o.m==='split'?viaTxt({via:'split',split:sp}):viaLbl(o.m)):'')+' · '+(x.ph||''));commit('تم تسديد المناسبة ✓',CS?'deps':'days')}});dpWidget('m','a','طريقة تسديد الباقي')}
function depRefForm(key){const f=depFind(key);if(!f)return toast('ما لقيت العربون');const {r,b,x}=f;const paid=Number(x.a0??x.a)||0;
  if(f.cash){const LK=evLinked();const lk=evPartsOf(x).filter(p=>LK[evKey(p)]);if(lk.length)return toast('مبالغ هالمناسبة مضافة في يومية '+LK[evKey(lk[0])].date+' — شيلها من اليومية أول',4000);const via=x.via||'cash';return openForm({title:'إلغاء المناسبة واسترجاع العربون'+(x.no?' #'+x.no:''),hint:via==='split'?`عربون <b class="n">${fm(paid)}</b> ر.س مقسّم: ${esc(viaTxt(x))}.<br>العربون ما دخل اليوميات، فالاسترجاع يسجّل الإلغاء بس.`:via==='cash'?`عربون نقدي <b class="n">${fm(paid)}</b> ر.س — فرع ${esc(x.branch)}.<br>العربون ما دخل اليوميات، فالاسترجاع يسجّل الإلغاء بس. لو احتفظت بجزء (رسوم إلغاء) أضفه في يومية يوم الاسترجاع كإيراد.`:`عربون <b class="n">${fm(paid)}</b> ر.س وصل على ${esc(viaLbl(via))} بتاريخ ${esc(x.date)}.<br>العربون ما دخل اليوميات، فالاسترجاع يسجّل الإلغاء بس.`,
    row:{a:paid,date:todayIso()},fields:[{k:'a',l:'المبلغ المسترجع للزبون',t:'num',req:1,valid:v=>v>=0&&v<=paid+0.001?'':'المسترجع لازم يكون بين 0 و '+fm(paid)},{k:'date',l:'تاريخ الاسترجاع',t:'date',req:1},{k:'n',l:'سبب الإلغاء / ملاحظة',t:'text',w:1}],
    onSave:o=>{x.rf={a:Math.round((Number(o.a)||0)*100)/100,date:o.date,n:o.n||null,by:ME.username,at:new Date().toISOString()};delete x.done;audit('استرجاع','العرابين','مناسبة #'+(x.no||'')+' · عربون '+fm(paid)+' · مسترجع '+fm(o.a));commit('تم تسجيل الاسترجاع','deps')}})}
  openForm({title:'إلغاء الطلب واسترجاع العربون',hint:`العربون <b class="n">${fm(paid)}</b> ر.س — استلمناه ${esc(r.date)} على ${esc(diffLabel('bank:'+b))}.<br>المبلغ المسترجع ينخصم من إيراد ذاك اليوم ومن رصيد الحساب. لو احتفظت بجزء (رسوم إلغاء) اكتب المسترجع فقط.`,
    row:{a:paid,date:todayIso()},fields:[{k:'a',l:'المبلغ المسترجع للزبون',t:'num',req:1,valid:v=>v>0&&v<=paid+0.001?'':'المسترجع لازم يكون بين 0 و '+fm(paid)},{k:'date',l:'تاريخ الاسترجاع',t:'date',req:1},{k:'n',l:'سبب الإلغاء / ملاحظة',t:'text',w:1}],
    onSave:o=>{const ra=Math.round((Number(o.a)||0)*100)/100;x.a0=paid;x.a=Math.round((paid-ra)*100)/100;x.rf={a:ra,date:o.date,n:o.n||null,by:ME.username,at:new Date().toISOString()};delete x.done;
      r.bank=r.bank||{};r.bank[b]=Math.round(((Number(r.bank[b])||0)-ra)*100)/100;audit('استرجاع','العرابين','عربون '+fm(paid)+' · مسترجع '+fm(ra)+' · '+(x.ph||''));commit('تم تسجيل الاسترجاع','days')}})}
function depUndo(key){const f=depFind(key);if(!f)return;const {r,b,x}=f;if(f.cash){if(x.done){const LK=evLinked();if(evPartsOf(x).some(p=>p.p==='r'&&LK[evKey(p)]))return toast('الباقي مضاف في يومية — شيله من اليومية أول',4000)}if(!confirm(x.rf?'تتراجع عن الاسترجاع؟':'تتراجع عن التسديد؟ ترجع المناسبة مفتوحة ويطلع الباقي من يومية يوم التسديد.'))return;delete x.rf;delete x.done;audit('تراجع','العرابين','عربون نقدي '+(x.ph||''));return commit('تم التراجع','deps')}if(!confirm(x.rf?'تتراجع عن الاسترجاع؟ يرجع العربون كامل لإيراد يوم استلامه.':'تتراجع عن التسليم؟ يرجع العربون مفتوح.'))return;
  if(x.rf){const ra=Number(x.rf.a)||0;x.a=Number(x.a0??x.a)||0;delete x.a0;delete x.rf;r.bank=r.bank||{};r.bank[b]=Math.round(((Number(r.bank[b])||0)+ra)*100)/100}else delete x.done;
  audit('تراجع','العرابين','عربون '+(x.ph||''));commit('تم التراجع','days')}
document.addEventListener('click',e=>{const t=e.target;let b;
  if(b=t.closest('[data-depdone]')){depDoneForm(b.dataset.depdone);return}
  if(b=t.closest('[data-depref]')){depRefForm(b.dataset.depref);return}
  if(b=t.closest('[data-depundo]')){depUndo(b.dataset.depundo);return}
  if(b=t.closest('[data-evxp]')){tabState.evId=b.dataset.evxp;exportSheet('event');return}
  if(b=t.closest('[data-depcash]')){e.preventDefault();e.stopPropagation();depForm(b.dataset.depcash||null)}});
const depSum=r=>depRows(r).reduce((a,x)=>a+(Number(x.a)||0),0);
function slipStore(r){const banks=bankList(r);const v=k=>r[k]==null?'':r[k];
  return `<div class="sstore" hidden><input type="hidden" data-k="cash" value="${esc(v('cash'))}"><input type="hidden" data-k="mada" value="${esc(v('mada'))}"><input type="hidden" data-k="madaDriver" value="${esc(v('madaDriver'))}">
   ${banks.map(a=>`<input type="hidden" data-bank="${esc(a)}" value="${esc((r.bank||{})[a]??'')}">`).join('')}
   <input type="hidden" data-t="bankJ" value='${esc(JSON.stringify(r.bankT||{}))}'><input type="hidden" data-t="cardJ" value='${esc(JSON.stringify(cardRowsOf(r)))}'><input type="hidden" data-t="feesManual" value="${esc(r.feesManual??'')}">
   <input type="hidden" data-t="expsJ" value='${esc(JSON.stringify(expRowsOf(r)))}'><input type="hidden" data-t="evJ" value='${esc(JSON.stringify(r.evL||[]))}'><input type="hidden" data-t="pdRJ" value='${esc(JSON.stringify(r.pdR||[]))}'>${EXC.map(([k])=>`<input type="hidden" data-k="${k}" value="${esc(r[k]??'')}">`).join('')}<input type="hidden" data-t="otherNote" value="${esc(r.otherNote||'')}"></div>`}
const SV=(sel,v)=>{const e=document.querySelector('#slip '+sel);if(e)e.value=v};const SG=sel=>{const e=document.querySelector('#slip '+sel);return e?e.value:''};
/* «＋ مناسبة» picker inside the slip sheets */
const evDay=()=>({branch:tabState.dBr,date:dateFromDay(tabState.dDay)});
const evGet=()=>{try{return JSON.parse(SG('[data-t=evJ]')||'[]')||[]}catch(e){return []}};
const evOptLbl=p=>`#${p.no} · ${p.lbl} ${fm(p.a)} ر.س`;
function evPickHtml(kinds,taken){if(!fOn('deps')||(typeof bkOn==='function'&&bkOn()))return '';const fr=evFree(evDay().branch,kinds,evDay(),taken);return `<select class="evsel" data-evsel aria-label="إضافة مناسبة"><option value="">${fr.length?'＋ مناسبة ('+fr.length+')':'✓ المناسبات المكتملة'}</option>${fr.map(p=>`<option value="${esc(evKey(p))}">${esc(evOptLbl(p))}</option>`).join('')}</select>`}
const evFind=k=>{for(const x of A.deps||[])for(const p of evPartsOf(x))if(evKey(p)===k)return p;return null};
function rvSheet(kind){const f=$('#slip');if(!f||f.classList.contains('ro'))return;const N=x=>Number(String(x).replace(/[^\d.]/g,''))||0;
  const shell=(t,ic,body,foot='')=>{$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet rvs" role="dialog" aria-label="${t}"><div class="grab"></div><div class="rvh"><span>${ic}</span><b>${t}</b></div>${body}<div class="rvf">${foot}<button type="button" class="btn pri" id="rvOk">تم</button></div></div></div>`;
    $('#ov').onclick=e=>{if(e.target.id==='ov')$('#ovl').innerHTML=''}};
  if(kind==='cash'){let rows=[];try{rows=JSON.parse(SG('[data-t=expsJ]')||'[]')}catch(e){}
    rows=typeof whxMerge==='function'?whxMerge(rows,tabState.dBr,dateFromDay(tabState.dDay)):rows;const WHL=typeof whDayLock==='function'?whDayLock(tabState.dBr,dateFromDay(tabState.dDay)):0;
    const PS=L('partners');
    const row=x=>{const c=EXC.find(e=>e[0]===x.c)||EXC[3];if(c[0]==='wh')return expRowHtml(WHL&&!x.sv?{...x,lk:1}:x);const qok=['other','gas','fuel'].includes(c[0])&&typeof fOn==='function'&&fOn('qrinv');return `<div class="exr ${c[0]==='pd'?'expd':''} ${x.qr?'hasqr':''} ${qok?'qrr':''}" data-c="${c[0]}" ${x.qr?`data-qr="${esc(JSON.stringify(x.qr))}"`:''}><span class="exi">${c[1]}<small>${c[2]}</small></span>${qok?`<label class="qrmini" title="فاتورة؟ صوّر رمز QR" aria-label="رمز QR الفاتورة"><span></span><input type="file" accept="image/*,application/pdf" hidden data-qrrow></label>`:''}<input data-exa inputmode="decimal" placeholder="المبلغ" value="${esc(x.a??'')}">${c[0]==='pd'?`<select data-exp aria-label="الشريك"><option value="">اختر الشريك</option>${PS.map(p=>`<option ${x.p===p?'selected':''}>${esc(p)}</option>`).join('')}</select><div class="pdt">${PD_T.map(([k,l])=>`<button type="button" class="${x.t===k?'on':''}" data-pdt="${k}">${l}</button>`).join('')}</div>`:''}<input data-exn list="dlNotes2" placeholder="${c[3]}" value="${esc(x.n||'')}"><button type="button" class="pwx" data-exx aria-label="حذف">✕</button>${x.qr?`<small class="qrtag">🧾 فاتورة ${esc(x.qr.s)} · ضريبة ${fm(x.qr.vat)} — تنحسب في ملف الضريبة</small>`:''}</div>`};
    let EVC=evGet().filter(l=>l.k==='cash');
    const evChips=()=>EVC.map(l=>`<span class="evchip">🎉 #${esc(l.no)} · ${l.p==='r'?'الباقي':'عربون'} <b class="n">${fm(l.a)}</b><button type="button" data-evrm="${esc(evKey(l))}" aria-label="شيل">✕</button></span>`).join('');
    shell('إيرادات النقد','💵',`<label class="rvbig"><span>النقد المستلم من الكاشير</span><input id="rvCash" inputmode="decimal" placeholder="0" value="${esc(SG('[data-k=cash]'))}"><i>ر.س</i></label>
      <div class="evpk" id="evC"><div class="evchips">${evChips()}</div>${evPickHtml(['cash'],EVC.map(evKey))}</div>
      <div class="pdrk" id="pdRk" ${fOn('pdrecv')?'':'hidden'}></div>
      <h4 class="rvsh">المصروف اليومي من النقد</h4>${WHL?`<div class="whlk">🔒 أمين المستودع استلم <b class="n">${fm(WHL)}</b> ر.س من سحبيات المستودع — ما تتعدل إلا إذا رجّعها للتعديل</div>`:''}<div class="exchips">${EXC.map(([k,ic,l])=>`<button type="button" data-exadd2="${k}"><span>${ic}</span>${l}</button>`).join('')}</div>
      <div class="exrows" id="rvEx">${rows.map(row).join('')}</div><datalist id="dlNotes2">${L('otherNotes').map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
      <div class="rvcalc" id="rvCalc"></div>`);
    const calc=()=>{const pr=+(($('#pdRk')||{}).dataset||{}).s||0,c=N($('#rvCash').value),e=[...document.querySelectorAll('#rvEx [data-exa]')].reduce((a,i)=>a+N(i.value),0);$('#rvCalc').innerHTML=`<span>النقد<b class="n">${fm(c)}</b></span><span>المصروفات<b class="n">− ${fm(e)}</b></span><span class="${c-e<0?'neg':''}">المتبقي<b class="n">${fm(c-e)}</b></span>`+(pr?`<span style="grid-column:1/-1">للتسليم مع سداد الشركاء<b class="n">${fm(c-e+pr)}</b></span>`:'')};calc();
    $('#ov').addEventListener('input',calc);
    let PDR=(()=>{try{return JSON.parse(SG('[data-t=pdRJ]')||'[]')||[]}catch(e){return []}})();
    const pdPaint=()=>{$('#pdRk').innerHTML=`${PDR.map(x=>`<span class="evchip pdchip">🤝 ${esc(x.p)} <b class="n">${fm(x.a)}</b>${x.ok?' ✓':' <small>بانتظار الاعتماد</small>'}${x.ok?'':`<button type="button" data-pdrm="${esc(x.id)}" aria-label="شيل">✕</button>`}</span>`).join('')}
      <button type="button" class="pdradd" data-pdradd>🤝 استلمت سداد دين شريك</button>${PDR.length?`<small class="hint">يتسلّم مع نقد اليوم — ويعتمده المدير</small>`:''}`;$('#pdRk').dataset.s=PDR.reduce((a,x)=>a+(+x.a||0),0);calc()};pdPaint();
    $('#ov').addEventListener('click',e=>{const rm=e.target.closest('[data-pdrm]');if(rm){PDR=PDR.filter(x=>x.id!==rm.dataset.pdrm);pdPaint();return}
      if(!e.target.closest('[data-pdradd]'))return;const P=L('partners');if(!P.length)return toast('ما فيه شركاء مسجلين');
      const box=document.createElement('div');box.className='pdrf';const lf=p=>pdLeftFor(p,PDR);
      box.innerHTML=`<select data-pdp>${P.map(p=>{const l=lf(p);return `<option value="${esc(p)}">${esc(p)}${l==null?'':l>0?' — عليه '+fm(l):' — ما عليه دين'}</option>`}).join('')}</select><input data-pda inputmode="decimal" placeholder="المبلغ"><input data-pdn placeholder="ملاحظة (اختياري)"><div><button type="button" class="btn sm pri" data-pdok>إضافة</button><button type="button" class="btn sm" data-pdx>إلغاء</button></div>`;
      $('#pdRk').querySelector('[data-pdradd]').replaceWith(box);box.querySelector('[data-pda]').focus();
      box.querySelector('[data-pdx]').onclick=pdPaint;box.querySelector('[data-pdok]').onclick=()=>{const a=Math.round((N(box.querySelector('[data-pda]').value))*100)/100;if(!(a>0))return toast('اكتب المبلغ');const pp=box.querySelector('[data-pdp]').value,l=lf(pp);
        if(l!=null&&a>l+0.009){const w=box.querySelector('.pdrw')||box.insertBefore(Object.assign(document.createElement('div'),{className:'pdrw'}),box.lastElementChild);w.innerHTML=l>0.009?`⚠️ الدين على <b>${esc(pp)}</b> <b class="n">${fm(l)}</b> ر.س بس — ما تقدر تسجّل أكثر منه`:`⚠️ ما على <b>${esc(pp)}</b> أي دين — ما تقدر تسجّل سداد`;return}
        PDR.push({id:uid('pr'),p:box.querySelector('[data-pdp]').value,a,n:box.querySelector('[data-pdn]').value.trim()||null,by:ME.username,at:new Date().toISOString()});pdPaint()}});
    const evPaint=()=>{$('#evC').innerHTML=`<div class="evchips">${evChips()}</div>${evPickHtml(['cash'],EVC.map(evKey))}`};
    $('#ov').addEventListener('change',e=>{const sl=e.target.closest('#evC [data-evsel]');if(!sl||!sl.value)return;const p=evFind(sl.value);if(p){EVC.push({id:p.id,p:p.p,k:p.k,a:p.a,no:p.no});$('#rvCash').value=Math.round((N($('#rvCash').value)+p.a)*100)/100}evPaint();calc()});
    $('#ov').addEventListener('click',e=>{const r=e.target.closest('#evC [data-evrm]');if(r){const l=EVC.find(x=>evKey(x)===r.dataset.evrm);if(l){EVC=EVC.filter(x=>x!==l);$('#rvCash').value=Math.max(0,Math.round((N($('#rvCash').value)-l.a)*100)/100)||''}evPaint();calc()}});
    $('#ov').addEventListener('click',e=>{const t=e.target.closest('[data-pdt]');if(t){t.parentNode.querySelectorAll('[data-pdt]').forEach(b=>b.classList.toggle('on',b===t));return}});
    $('#ov').addEventListener('click',e=>{const s=e.target.closest('[data-exsv]');if(s){e.stopImmediatePropagation();whxSave(s.closest('.exr'),null);setTimeout(calc,50);return}const xx=e.target.closest('[data-exx]');if(xx&&xx.closest('.exr').dataset.sv){e.stopImmediatePropagation();whxCancel(xx.closest('.exr'),null);return}},true);
    $('#ov').addEventListener('click',e=>{const a=e.target.closest('[data-exadd2]');if(a){if(a.dataset.exadd2==='pd'&&!L('partners').length){toast('أضف أسماء الشركاء أول من الإعدادات ← الموظفون والشركاء');return}const t=document.createElement('div');t.innerHTML=row({c:a.dataset.exadd2});$('#rvEx').appendChild(t.firstChild);$('#rvEx').lastChild.querySelector('[data-exa]').focus();calc();return}
      const x=e.target.closest('[data-exx]');if(x){x.closest('.exr').remove();calc()}});
    $('#rvOk').onclick=()=>{SV('[data-k=cash]',$('#rvCash').value.trim());SV('[data-t=evJ]',JSON.stringify([...evGet().filter(l=>l.k!=='cash'),...EVC]));SV('[data-t=pdRJ]',JSON.stringify(PDR));const rs=[...document.querySelectorAll('#rvEx .exr')].map(r=>{const o={c:r.dataset.c,a:N(r.querySelector('[data-exa]').value),n:r.querySelector('[data-exn]').value.trim()};if(r.dataset.sv)o.sv=r.dataset.sv;if(r.dataset.qr){try{o.qr=JSON.parse(r.dataset.qr)}catch(e){}}if(o.c==='pd'){o.p=(r.querySelector('[data-exp]')||{}).value||'';o.t=((r.querySelector('[data-pdt].on')||{}).dataset||{}).pdt||''}return o}).filter(x=>x.a||x.n);
      {const bad=rs.find(x=>x.c==='pd'&&(!x.p||!x.t||!x.a));if(bad){toast(!bad.p?'اختر اسم الشريك في دين الشريك':!bad.t?'حدد نوع دين الشريك: فاتورة مشتريات أو سحبيات':'اكتب مبلغ دين الشريك');return}}
      const sum={wh:0,gas:0,fuel:0,other:0,pd:0};rs.forEach(x=>sum[x.c]+=x.a);for(const k in sum)SV(`.sstore [data-k=${k}]`,sum[k]?Math.round(sum[k]*100)/100:'');SV('[data-t=expsJ]',JSON.stringify(rs));SV('.sstore [data-t=otherNote]',rs.filter(x=>x.c==='other'&&x.n).map(x=>x.n).join(' + '));
      $('#ovl').innerHTML='';slipCalc()};return}
  if(kind==='bank'){const banks=[...f.querySelectorAll('.sstore [data-bank]')].map(i=>[i.dataset.bank,i.value]);let BT={};try{BT=JSON.parse(SG('[data-t=bankJ]')||'{}')||{}}catch(e){}
    const WDN=d=>{if(!d)return '';const t=new Date(d+'T00:00');return isNaN(t)?'':WD[t.getDay()]};
    const XK=['a','k','n','ph','ed','pl','tot'];const xtra=x=>{const o={};Object.keys(x||{}).forEach(k=>{if(!XK.includes(k))o[k]=x[k]});return Object.keys(o).length?JSON.stringify(o):''};
    const row=x=>`<div class="bkr ${x.k==='dep'?'dep':''}" data-bxj="${esc(xtra(x))}"><div class="bkr1"><input data-ba inputmode="decimal" placeholder="مبلغ التحويل" value="${esc(x.a??'')}">${x.k==='dep'?`<div class="bkk"><button type="button" data-bk2="sale">بيع</button><button type="button" data-bk2="dep" class="on">🎉 عربون مناسبة</button></div>`:''}<button type="button" class="pwx" data-bx aria-label="حذف">✕</button></div>
      <div class="bkdep"><label><span>رقم الزبون</span><input data-bph type="tel" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" value="${esc(x.ph||'')}"></label><label><span>تاريخ المناسبة <em data-bwd>${WDN(x.ed)}</em></span><input data-bed type="date" value="${esc(x.ed||'')}"></label><label class="w"><span>مكان المناسبة</span><input data-bpl placeholder="مثلاً: قاعة ... / حي ..." value="${esc(x.pl||'')}"></label><label class="w"><span>إجمالي الطلب (اختياري — عشان يبين الباقي على الزبون)</span><input data-btot inputmode="decimal" placeholder="مثلاً 3000" value="${esc(x.tot??'')}"></label></div>
      <input data-bn placeholder="ملاحظة (اختياري)" value="${esc(x.n||'')}"></div>`;
    shell('إيرادات التحويل البنكي','🏦',`<p class="fnote">لكل حساب بطاقة: سجّل كل تحويل وصله لحاله. عرابين المناسبات تتسجّل من «المحفظة ← عرابين المناسبات».</p>
      <div id="rvBk">${banks.map(([b,v])=>{const rs=(BT[b]&&BT[b].length)?BT[b]:(Number(v)?[{a:v,k:'sale'}]:[]);return `<div class="bkc" data-bkrow="${esc(b)}"><div class="bkh"><span>🏦 ${esc('البنك '+diffLabel('bank:'+b))}</span><b class="n" data-bkt>0</b></div><div class="bkrs">${rs.map(row).join('')}</div><button type="button" class="btn sm" data-bkadd>+ تحويل</button>${evPickHtml(['bank:'+b],[])}</div>`}).join('')}</div>
      <div class="rvcalc" id="rvCalc"></div>`);
    const rowsOf=c=>[...c.querySelectorAll('.bkr')].map(r=>{const o={a:N(r.querySelector('[data-ba]').value),k:r.classList.contains('dep')?'dep':'sale',n:r.querySelector('[data-bn]').value.trim()};if(o.k==='dep'){o.ph=r.querySelector('[data-bph]').value.trim();o.ed=r.querySelector('[data-bed]').value;o.pl=r.querySelector('[data-bpl]').value.trim();const tt=N((r.querySelector('[data-btot]')||{}).value);o.tot=tt>0?tt:null}
      let x={};try{x=JSON.parse(r.dataset.bxj||'{}')||{}}catch(e){}Object.assign(o,x,{a:o.a});if(o.k==='dep'&&!o.id)o.id=uid('dp');return o});
    const calc=()=>{let t=0,d=0;document.querySelectorAll('#rvBk .bkc').forEach(c=>{const rs=rowsOf(c);const s=rs.reduce((a,x)=>a+x.a,0);t+=s;d+=rs.filter(x=>x.k==='dep').reduce((a,x)=>a+x.a,0);c.querySelector('[data-bkt]').textContent=fm(s)});
      $('#rvCalc').innerHTML=`<span class="tt">دخل الحسابات اليوم<b class="n">${fm(t)}</b></span><span>منها عربون<b class="n">${fm(d)}</b></span><span>مبيعات<b class="n">${fm(t-d)}</b></span>`};calc();
    $('#ov').addEventListener('input',e=>{if(e.target.matches('[data-bed]')){const w=e.target.closest('label').querySelector('[data-bwd]');if(w)w.textContent=WDN(e.target.value)}calc()});
    const bkTaken=()=>[...document.querySelectorAll('#rvBk .bkr')].map(r=>{try{return (JSON.parse(r.dataset.bxj||'{}')||{}).ev}catch(e){return null}}).filter(Boolean);
    $('#ov').addEventListener('change',e=>{const sl=e.target.closest('#rvBk [data-evsel]');if(!sl||!sl.value)return;const p=evFind(sl.value);const c=sl.closest('.bkc');
      if(p&&!bkTaken().includes(evKey(p))){const t=document.createElement('div');t.innerHTML=row({a:p.a,k:'sale',n:'🎉 مناسبة #'+p.no+' · '+p.lbl,ev:evKey(p),evn:p.no,evp:p.p});c.querySelector('.bkrs').appendChild(t.firstChild)}
      document.querySelectorAll('#rvBk .bkc').forEach(cc=>{const b=cc.dataset.bkrow,s2=cc.querySelector('[data-evsel]');const t=document.createElement('div');t.innerHTML=evPickHtml(['bank:'+b],bkTaken());s2.replaceWith(t.firstChild)});calc()});
    $('#ov').addEventListener('click',e=>{const ad=e.target.closest('[data-bkadd]');if(ad){const c=ad.closest('.bkc');const t=document.createElement('div');t.innerHTML=row({k:'sale'});c.querySelector('.bkrs').appendChild(t.firstChild);c.querySelector('.bkrs').lastChild.querySelector('[data-ba]').focus();calc();return}
      const k=e.target.closest('[data-bk2]');if(k){const r=k.closest('.bkr');r.classList.toggle('dep',k.dataset.bk2==='dep');r.querySelectorAll('[data-bk2]').forEach(b=>b.classList.toggle('on',b===k));if(k.dataset.bk2==='dep')r.querySelector('[data-bph]').focus();calc();return}
      const x=e.target.closest('[data-bx]');if(x){x.closest('.bkr').remove();calc()}});
    $('#rvOk').onclick=()=>{const out={};let bad=null;document.querySelectorAll('#rvBk .bkc').forEach(c=>{const b=c.dataset.bkrow;const rs=rowsOf(c).filter(x=>x.a);rs.filter(x=>x.k==='dep').forEach(x=>{if(!bad&&(!x.ph||!x.ed))bad=!x.ph?'اكتب رقم الزبون للعربون':'حدد تاريخ المناسبة للعربون'});if(rs.length)out[b]=rs;
        SV(`.sstore [data-bank="${CSS.escape(b)}"]`,rs.length?Math.round(rs.reduce((a,x)=>a+x.a,0)*100)/100:'')});
      if(bad){toast(bad,3500);return}SV('[data-t=bankJ]',JSON.stringify(out));
      {const bl=[];Object.entries(out).forEach(([b,rs])=>rs.forEach(x=>{if(x.ev){const [id,pp]=String(x.ev).split('|');bl.push({id,p:pp,k:'bank:'+b,a:x.a,no:x.evn})}}));SV('[data-t=evJ]',JSON.stringify([...evGet().filter(l=>!String(l.k).startsWith('bank:')),...bl]))}$('#ovl').innerHTML='';slipCalc()};return}
  if(kind==='card'){let rows=[];try{rows=JSON.parse(SG('[data-t=cardJ]')||'[]')}catch(e){}const cfg=A.cardFees||DEF_FEES;const types=[...cfg.map(x=>[x.k,x.n]),['madaDriver','مدى سايق']];
    const fcfg=k=>cfg.find(x=>x.k===(k==='madaDriver'?'mada':k))||{pct:0,fix:0};
    const row=x=>`<div class="crow"><select data-ct>${types.map(([k,n])=>`<option value="${k}" ${k===x.k?'selected':''}>${esc(n)}</option>`).join('')}</select><input data-ca inputmode="decimal" placeholder="المبلغ" value="${esc(x.a??'')}"><input data-cn inputmode="numeric" placeholder="عمليات" value="${esc(x.n??'')}"><b class="n" data-cf>0</b><button type="button" class="pwx" data-crx aria-label="حذف">✕</button></div>`;
    const man=SG('[data-t=feesManual]')!=='';
    shell('إيرادات البطاقة الائتمانية','💳',`<div class="cfm" role="group"><button type="button" data-cfm2="auto" aria-pressed="${!man}">الرسوم حسب البطاقة</button><button type="button" data-cfm2="manual" aria-pressed="${man}">أكتب الرسوم بنفسي</button></div>
      <div class="crh"><span>البطاقة</span><span>المبلغ</span><span>عمليات</span><span>الرسوم</span><span></span></div><div id="rvCr">${(rows.length?rows:[{k:'mada'}]).map(row).join('')}</div>
      <button type="button" class="pwadd" data-cradd2>+ بطاقة ثانية</button><label class="rvbig" id="rvMan" ${man?'':'hidden'}><span>إجمالي الرسوم من كشف البنك</span><input inputmode="decimal" placeholder="0" value="${esc(SG('[data-t=feesManual]'))}"><i>ر.س</i></label><div class="rvcalc" id="rvCalc"></div>`);
    let manual=man;const calc=()=>{let t=0,md=0,dr=0,fee=0;document.querySelectorAll('#rvCr .crow').forEach(rw=>{const k=rw.querySelector('[data-ct]').value,a=N(rw.querySelector('[data-ca]').value),n=N(rw.querySelector('[data-cn]').value),c=fcfg(k),f1=(a*c.pct/100+n*c.fix)*(typeof feeVatOn==='function'&&feeVatOn()?1.15:1);rw.querySelector('[data-cf]').textContent=fm(f1);fee+=f1;t+=a;if(k==='madaDriver')dr+=a;else md+=a});
      if(manual)fee=N($('#rvMan input').value);$('#rvCalc').innerHTML=`<span>المدى<b class="n">${fm(md)}</b></span><span>مدى سايق<b class="n">${fm(dr)}</b></span><span>الرسوم${!manual&&typeof feeVatOn==='function'&&feeVatOn()?' + ضريبتها':''}<b class="n">− ${fm(fee)}</b></span><span class="tt">الصافي للبنك<b class="n">${fm(t-fee)}</b></span>`};calc();
    $('#ov').addEventListener('input',calc);$('#ov').addEventListener('change',calc);
    $('#ov').addEventListener('click',e=>{const m=e.target.closest('[data-cfm2]');if(m){manual=m.dataset.cfm2==='manual';document.querySelectorAll('[data-cfm2]').forEach(b=>b.setAttribute('aria-pressed',b===m));$('#rvMan').hidden=!manual;calc();return}
      if(e.target.closest('[data-cradd2]')){const t=document.createElement('div');t.innerHTML=row({k:'visa'});$('#rvCr').appendChild(t.firstChild);$('#rvCr').lastChild.querySelector('[data-ca]').focus();calc();return}
      const x=e.target.closest('[data-crx]');if(x){if(document.querySelectorAll('#rvCr .crow').length>1)x.closest('.crow').remove();else x.closest('.crow').querySelectorAll('input').forEach(i=>i.value='');calc()}});
    $('#rvOk').onclick=()=>{const rs=[...document.querySelectorAll('#rvCr .crow')].map(rw=>({k:rw.querySelector('[data-ct]').value,a:N(rw.querySelector('[data-ca]').value),n:N(rw.querySelector('[data-cn]').value)})).filter(x=>x.a||x.n);
      SV('[data-t=cardJ]',JSON.stringify(rs));SV('.sstore [data-k=mada]',rs.filter(x=>x.k!=='madaDriver').reduce((a,x)=>a+x.a,0)||'');SV('.sstore [data-k=madaDriver]',rs.filter(x=>x.k==='madaDriver').reduce((a,x)=>a+x.a,0)||'');
      SV('[data-t=feesManual]',manual?$('#rvMan input').value.trim():'');$('#ovl').innerHTML='';slipCalc()}}}
document.addEventListener('click',e=>{const b=e.target.closest('#slip [data-rv]');if(b){e.preventDefault();rvSheet(b.dataset.rv)}});

/* ===== عرابين المناسبات: every event deposit received by transfer, upcoming first ===== */
V.deposits=()=>{const td=todayIso(),bs=myBranches();const all=depAll(bs);const LK=evLinked();
  const open=all.filter(x=>x.st==='open').sort((a,b)=>a.ed.localeCompare(b.ed)||a.date.localeCompare(b.date)),closed=all.filter(x=>x.st!=='open').sort((a,b)=>b.ed.localeCompare(a.ed));
  const up=open.filter(x=>x.ed>=td);
  const wd=d=>{const t=new Date(d+'T00:00');return isNaN(t)?d:WD[t.getDay()]+' '+t.getDate()+' '+MONTHS[t.getMonth()]};const sum=(a,f=x=>x.paid)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);
  const byBank={};all.filter(x=>String(x.date).startsWith(VM)).forEach(x=>(x.via?depParts(x):[['bank:'+x.bank,x.paid]]).forEach(([k,v])=>{byBank[k]=(byBank[k]||0)+(Number(v)||0)}));
  const heldC=all.filter(x=>x.via&&depCashPart(x)&&x.st==='open'),remT=sum(open,x=>x.rem||0),refT=sum(all.filter(x=>x.rf&&String(x.rf.date).startsWith(VM)),x=>x.rf.a);const adm=isAdmin();
  const card=x=>{const days=Math.round((new Date(x.ed+'T00:00')-new Date(td+'T00:00'))/864e5);const ph=String(x.ph||'').replace(/\D/g,'');const wa=ph?'966'+ph.replace(/^0/,''):'';
    const tag=x.st==='done'?'✓ تم التسليم':x.st==='ref'?'↩ ملغي ومسترجع':days===0?'اليوم':days===1?'بكرة':days>1?'بعد '+days+' يوم':'فات موعدها — ما تسلّم';
    const cls=x.st!=='open'?'done '+x.st:days===0?'today':days===1?'soon':days<0?'late':'';
    const money=`<div class="depm"><span>العربون<b class="n">${fm(x.paid)}</b></span>${x.tot?`<span>الإجمالي<b class="n">${fm(x.tot)}</b></span><span class="${x.st==='open'&&x.rem?'rem':''}">الباقي<b class="n">${fm(x.st==='done'?Math.max(0,(x.rem||0)-(Number(x.done.a)||0)):x.rem)}</b></span>`:''}${x.rf?`<span class="rf">المسترجع<b class="n">${fm(x.rf.a)}</b></span>`:''}</div>`;
    const stl=x.done?`<small class="deps2">✓ سُلّم ${esc(wd(x.done.date))}${x.done.a?' · استلمنا الباقي '+fm(x.done.a)+' ر.س'+(x.done.m?' ('+esc(viaTxt({via:x.done.m,split:x.done.split,a:x.done.a}))+')':''):''}${x.done.by?' · '+esc(nameOf(x.done.by)):''}${x.done.n?' · '+esc(x.done.n):''}</small>`:x.rf?`<small class="deps2">↩ استرجعنا ${fm(x.rf.a)} ر.س بتاريخ ${esc(x.rf.date)}${x.rf.by?' · '+esc(nameOf(x.rf.by)):''}${x.rf.n?' · '+esc(x.rf.n):''}</small>`:'';
    const evs=x.via&&!x.rf?(()=>{const P=evPartsOf(x);if(!P.length)return '';return `<div class="evst">${P.map(p=>{const l=LK[evKey(p)];return `<span class="${l?'ok':''}">${l?'✓':'⏳'} ${p.lbl} ${esc(viaLbl(p.k))} ${fm(p.a)}${l?' — في يومية '+esc(String(l.date).slice(8))+'/'+esc(String(l.date).slice(5,7)):' — ما انضاف لليومية'}</span>`}).join('')}</div>`})():'';
    const xpb=x.via?`<button type="button" class="btn sm" data-evxp="${esc(x.id)}">📄 تصدير</button>`:'';
    const acts=x.st==='open'?`<div class="depa"><button type="button" class="btn sm pri" data-depdone="${esc(x.key)}">✓ ${x.rem?'تسديد الباقي والتسليم':'تم التسليم'}</button>${x.via&&(adm||x.by===ME.username)?`<button type="button" class="btn sm" data-depcash="${esc(x.id)}">✏️ تعديل</button>`:''}${adm?`<button type="button" class="btn sm" data-depref="${esc(x.key)}">↩ إلغاء واسترجاع</button>`:''}${xpb}</div>`:`<div class="depa">${adm?`<button type="button" class="btn sm" data-depundo="${esc(x.key)}">تراجع</button>`:''}${xpb}</div>`;
    return `<div class="depc ${cls}"><div class="deph"><b>🎉 ${esc(wd(x.ed))}</b><em>${tag}</em></div>${money}
     <div class="depb"><span>📍 ${esc(x.pl||'—')}</span><span>📞 <a href="tel:${esc(x.ph)}" dir="ltr">${esc(x.ph||'—')}</a>${wa?` · <a href="https://wa.me/${wa}" target="_blank" rel="noopener">واتساب</a>`:''}</span>
     <small>${x.no?'<b>#'+x.no+'</b> · ':''}العربون استلم ${esc(wd(x.date))} · فرع ${esc(x.branch)} · ${x.via?esc(viaTxt(x))+(depCashPart(x)?' (النقد عند الكاشير)':''):esc(diffLabel('bank:'+x.bank))}${x.by?' · '+esc(nameOf(x.by)):''}${x.n?' · '+esc(x.n):''}</small>${stl}</div>${evs}${typeof trayHtml==='function'?trayHtml(x):''}${acts}</div>`};
  return `<div class="ph"><div><h2>عرابين المناسبات</h2><p>سجّل المناسبة والعربون هنا بدون اليومية — والتنبيه يطلع يوم المناسبة واليوم اللي قبله.</p></div><div><button class="btn pri" data-depcash="">＋ مناسبة جديدة</button><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button></div></div>
   ${depWalletCard(bs,1)}<div class="kpis">${heldC.length?kpi('عرابين نقدية عند الكاشير',sum(heldC),heldC.length+' عربون — خارج اليوميات لين التسليم'):''}${kpi('عرابين '+mName(),all.filter(x=>String(x.date).startsWith(VM)).reduce((s,x)=>s+(Number(x.a)||0),0),(Object.entries(byBank).map(([b,v])=>diffLabel(b)+' '+fm(v)).join(' · ')||'—')+(refT?' · مسترجع '+fm(refT):''))}</div>
   <div class="card"><header><h3>بانتظار التسليم</h3><small>${open.length}</small></header><div class="deps">${open.map(card).join('')||'<div class="empty">ما فيه عرابين مفتوحة</div>'}</div></div>
   ${closed.length?`<div class="card"><header><h3>المسلّمة والملغية</h3><small>${closed.length}</small></header><div class="deps">${closed.slice(0,60).map(card).join('')}</div></div>`:''}`};

/* follow-up card on the home screens */
function depHomeCard(){try{if(!fOn('deps')||!feat('deposits')||!can('deposits'))return '';const td=todayIso();const open=depAll(myBranches()).filter(x=>x.st==='open').sort((a,b)=>a.ed.localeCompare(b.ed));if(!open.length)return '';
  const sum=open.reduce((s,x)=>s+x.paid,0),late=open.filter(x=>x.ed<td).length,nx=open.find(x=>x.ed>=td),cash=open.filter(x=>x.via).reduce((s,x)=>s+depCashPart(x),0);
  const dd=d=>{const n=Math.round((new Date(d+'T00:00')-new Date(td+'T00:00'))/864e5);return n===0?'اليوم':n===1?'بكرة':'بعد '+n+' يوم'};
  return `<a class="dephc" href="#deposits"><span class="i1">🎉</span><span class="t"><b>العرابين المفتوحة · ${open.length}</b><small>${nx?'أقرب مناسبة '+dd(nx.ed)+(nx.pl?' — '+esc(nx.pl):''):''}${late?` · <em>${late} فات موعدها</em>`:''}${cash?' · نقد عند الكاشير '+fm(cash):''}</small></span><b class="n">${fm(sum)}<small> ر.س</small></b></a>`}catch(e){return ''}}
/* wallet card: every open event order, its total, the deposits taken and what is still due */
function depWalletCard(brs,here){try{if(!fOn('deps')||!feat('deposits')||!can('deposits'))return '';const td=todayIso();const all=depAll(brs);const open=all.filter(x=>x.st==='open');
  const S0=f=>open.reduce((s,x)=>s+(Number(f(x))||0),0);const tot=S0(x=>x.tot||x.paid),dep=S0(x=>x.paid),rem=S0(x=>x.rem||0),cash=open.filter(x=>x.via).reduce((s,x)=>s+depCashPart(x),0);
  const nx=open.filter(x=>x.ed>=td).sort((a,b)=>a.ed.localeCompare(b.ed))[0],late=open.filter(x=>x.ed<td).length;
  return `<a class="wcard wdep" href="#deposits"><div class="wtop"><span>عرابين المناسبات</span><span class="wdi">🎉</span></div><b class="wname">${open.length} مناسبة مفتوحة</b>
    <div class="wbal"><small>إجمالي مبالغ المناسبات</small><b class="n">${fm(tot)}<small class="cur">ر.س</small></b><small>${nx?'أقرب مناسبة '+esc(nx.ed)+(nx.pl?' · '+esc(nx.pl):''):'ما فيه مناسبات قادمة'}${late?' · '+late+' فات موعدها':''}</small></div>
    <div class="wmini"><span>العرابين<b class="n">${fm(dep)}</b></span><span>الباقي<b class="n">${fm(rem)}</b></span>${cash?`<span>نقد عند الكاشير<b class="n">${fm(cash)}</b></span>`:''}</div>
    ${here?'':'<button type="button" class="wdadd" data-depcash="">＋ مناسبة جديدة</button>'}</a>`.replace(here?/^<a class="wcard wdep" href="#deposits">([\s\S]*)<\/a>$/:/^$/,'<div class="wcard wdep big">$1</div>')}catch(e){return ''}}

/* ---- daily drafts: whatever is typed is kept on this phone until the daily is saved ---- */
let DR0=null,DR_K=null,DR_T=0;
const drKey=(br,day)=>'roshan-dr-'+(ME&&ME.username||'')+'-'+br+'-'+dateFromDay(day);
function drGet(k,rec){try{const x=JSON.parse(localStorage.getItem(k)||'null');if(!x||!x.d)return null;
  const st=rec&&(rec.editedAt||rec.at);if(st&&String(st)>x.at){localStorage.removeItem(k);return null}return x}catch(e){return null}}
function drDel(k){try{localStorage.removeItem(k)}catch(e){}}
const drTime=t=>{const d=new Date(t);return isNaN(d)?'':(d.toDateString()===new Date().toDateString()?'اليوم ':d.toLocaleDateString('ar-SA-u-nu-latn',{day:'numeric',month:'short'})+' ')+d.toLocaleTimeString('ar-SA-u-nu-latn',{hour:'numeric',minute:'2-digit'})};
function drWrite(){const f=$('#slip');if(!f||!DR_K||f.classList.contains('ro')||!location.hash.startsWith('#daily'))return;let cur;try{cur=JSON.stringify(slipRead())}catch(e){return}
  if(cur===DR0){drDel(DR_K);return}try{localStorage.setItem(DR_K,JSON.stringify({at:new Date().toISOString(),d:JSON.parse(cur)}))}catch(e){}}
function drSave(){clearTimeout(DR_T);DR_T=setTimeout(()=>{DR_T=0;drWrite()},500)}
['input','change'].forEach(ev=>document.addEventListener(ev,e=>{if(e.target.closest&&(e.target.closest('#slip')||e.target.closest('#ov')))drSave()},true));
document.addEventListener('click',e=>{if(!e.target.closest)return;
  if(e.target.closest('[data-druse]')){tabState.drUse=drKey(tabState.dBr,tabState.dDay);render();return}
  if(e.target.closest('[data-drdel]')){drDel(drKey(tabState.dBr,tabState.dDay));tabState.drUse=null;DR0=null;render();toast('انحذفت المسودة');return}
  if(document.getElementById('slip')&&e.target.closest('#ov,#slip'))drSave()});
window.addEventListener('pagehide',()=>{if(DR_T){clearTimeout(DR_T);DR_T=0;drWrite()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&DR_T){clearTimeout(DR_T);DR_T=0;drWrite()}});

/* ---- shift handover: the cashier ending a shift hands the drawer cash to the next one, who confirms what they counted ---- */
const shRows=(br,date)=>(A.shifts||[]).filter(x=>x.t!=='whx'&&(!br||x.branch===br)&&(!date||x.date===date));
/* waiting for me: from someone else, in a branch I work, not confirmed yet */
const shWaiting=()=>!ME?[]:(A.shifts||[]).filter(x=>x.st==='pend'&&x.from!==ME.username&&(isAdmin()||myBranches().includes(x.branch)));
function shiftCard(){if(!fOn('shifts')||!ME||!can('daily'))return '';const w=shWaiting(),mine=(A.shifts||[]).filter(x=>x.from===ME.username&&x.date===todayIso());
  return `<div class="card shc"><header><h3>🔄 تسليم الوردية</h3></header>
   ${w.map(x=>`<div class="shw"><div><b>${esc(x.fromN||x.from)} يسلّمك ${fm(x.a)} ر.س</b><small>فرع ${esc(x.branch)} · ${esc(drTime(x.at))}${x.note?' · '+esc(x.note):''}</small></div><span><button type="button" class="btn sm pri" data-shok="${esc(x.id)}">✓ استلمته كامل</button><button type="button" class="btn sm" data-shdiff="${esc(x.id)}">المبلغ مختلف</button></span></div>`).join('')}
   ${mine.map(x=>`<div class="shm">${x.st==='pend'?'⏳':'✓'} سلّمت ${fm(x.a)} ر.س — ${x.st==='pend'?'بانتظار الكاشير اللي بعدك':`استلمه ${esc(x.toN||x.to||'')}${x.diff?` · فرق <b class="${x.diff<0?'bad':'good'}">${fm(x.diff)}</b>`:''}`}${x.st==='pend'?'<span class="shed"><button type="button" class="btn sm" data-shedit="${esc(x.id)}">تعديل</button><button type="button" class="btn sm" data-shdel="${esc(x.id)}">إلغاء التسليم</button></span>':''}</div>`).join('')}
   ${(A.shifts||[]).filter(x=>x.st==='ok'&&x.to===ME.username&&shToday(x.okAt)).map(x=>`<div class="shm">✓ استلمت من ${esc(x.fromN||x.from)} ${fm(x.got)} ر.س <span class="shed"><button type="button" class="btn sm" data-shundo="${esc(x.id)}">تراجع عن الاستلام</button></span></div>`).join('')}
   ${mine.some(x=>x.st==='pend')?'':'<button type="button" class="btn shgo" data-shgive>🔄 سلّم ورديتي</button>'}</div>`}
function shDayStrip(br,date){if(!fOn('shifts'))return '';const L=shRows(br,date);if(!L.length)return '';
  return `<div class="shstrip">${L.map(x=>`<span>🔄 ${esc(x.fromN||x.from)} ← ${esc(x.toN||x.to||'…')} · <b class="n">${fm(x.a)}</b>${x.st==='pend'?' · بانتظار الاستلام':x.diff?` · فرق <b class="${x.diff<0?'bad':'good'}">${fm(x.diff)}</b>`:' ✓'}${isAdmin()?`<span class="shed">${x.st==='ok'?`<button type="button" class="btn sm" data-shundo="${esc(x.id)}">إعادة فتح</button>`:`<button type="button" class="btn sm" data-shedit="${esc(x.id)}">تعديل</button>`}<button type="button" class="btn sm" data-shdel="${esc(x.id)}">حذف</button></span>`:''}</span>`).join('')}</div>`}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;let b;
  if(t.closest('[data-shgive]')){const bs=myBranches();if(!bs.length)return;
    if(shRows(null,todayIso()).some(x=>x.from===ME.username&&x.st==='pend')){toast('عندك تسليم ينتظر الاستلام');return}
    openForm({title:'تسليم الوردية',row:{branch:tabState.dBr&&bs.includes(tabState.dBr)?tabState.dBr:bs[0],a:''},hint:'اكتب النقد اللي في الدرج الحين وتسلّمه للكاشير اللي بعدك. هو يعدّه ويأكد الاستلام، وأي فرق ينحسب عليك.',
      fields:[...(bs.length>1?[{k:'branch',l:'الفرع',t:'seg',w:1,o:()=>bs.map(x=>[x,x])}]:[]),{k:'a',l:'النقد اللي تسلّمه (ر.س)',t:'num',req:1},{k:'note',l:'ملاحظة (اختياري)',t:'text',w:1}],
      onSave:o=>{const br=o.branch||bs[0];A.shifts=A.shifts||[];A.shifts.push({id:uid('sh'),branch:br,date:todayIso(),from:ME.username,fromN:ME.name||ME.username,a:SPN(o.a),note:o.note||null,st:'pend',at:new Date().toISOString()});
        audit('تسليم وردية','فرع '+br,fm(o.a));commit('تم التسليم — ينتظر تأكيد الكاشير اللي بعدك','shifts')}});return}
  if(b=t.closest('[data-shok],[data-shdiff]')){const x=(A.shifts||[]).find(y=>y.id===(b.dataset.shok||b.dataset.shdiff));if(!x||x.st!=='pend')return;
    const fin=got=>{x.st='ok';x.to=ME.username;x.toN=ME.name||ME.username;x.got=got;x.diff=r2s(got-SPN(x.a));x.okAt=new Date().toISOString();audit('استلام وردية','فرع '+x.branch,`${fm(x.a)} → ${fm(got)}`);commit(x.diff?`تم الاستلام — فرق ${fm(x.diff)} ر.س على ${x.fromN||x.from}`:'تم الاستلام ✓','shifts')};
    if(b.dataset.shok)return fin(SPN(x.a));
    openForm({title:'المبلغ اللي استلمته',row:{got:''},hint:`${esc(x.fromN||x.from)} كتب إنه سلّمك <b class="n">${fm(x.a)}</b> ر.س — اكتب المبلغ اللي عدّيته فعلاً`,fields:[{k:'got',l:'المبلغ اللي لقيته (ر.س)',t:'num',req:1}],onSave:o=>fin(SPN(o.got))});return}
});

/* in the daily itself (cashier, today): confirm a handover waiting for this branch, or hand over my shift */
function shBar(br,date){if(!fOn('shifts')||!ME||isAdmin()||!can('daily')||date!==todayIso())return '';const w=shWaiting().filter(x=>x.branch===br),mine=(A.shifts||[]).find(x=>x.from===ME.username&&x.branch===br&&x.date===date&&x.st==='pend');
  return `<div class="shbar">${w.map(x=>`<div class="shw"><div><b>${esc(x.fromN||x.from)} يسلّمك ${fm(x.a)} ر.س</b><small>${esc(drTime(x.at))}${x.note?' · '+esc(x.note):''}</small></div><span><button type="button" class="btn sm pri" data-shok="${esc(x.id)}">✓ استلمته كامل</button><button type="button" class="btn sm" data-shdiff="${esc(x.id)}">المبلغ مختلف</button></span></div>`).join('')}
   ${mine?(x=>`<div class="shm">⏳ سلّمت ${fm(x.a)} ر.س — بانتظار الكاشير اللي بعدك<span class="shed"><button type="button" class="btn sm" data-shedit="${esc(x.id)}">تعديل</button><button type="button" class="btn sm" data-shdel="${esc(x.id)}">إلغاء التسليم</button></span></div>`)(mine):`<button type="button" class="btn shgo2" data-shgive>🔄 سلّم ورديتي للكاشير اللي بعدي</button>`}</div>`}

/* fixing a handover: the giver edits or cancels it until it is received; the receiver can undo the same day; the admin can reopen or delete any.
   (no browser confirm(): an in-app sheet asks, so it works the same in the installed app) */
function askSheet(msg,ok,fn){$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="تأكيد"><div class="grab"></div><p class="askm">${msg}</p><div class="askb"><button type="button" class="btn pri" id="askOk">${ok}</button><button type="button" class="btn" id="askNo">رجوع</button></div></div></div>`;
  $('#askNo').onclick=()=>{$('#ovl').innerHTML=''};$('#askOk').onclick=()=>{$('#ovl').innerHTML='';fn()};$('#ov').onclick=e=>{if(e.target.id==='ov')$('#ovl').innerHTML=''}}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;const b=t.closest('[data-shedit],[data-shdel],[data-shundo]');if(!b)return;e.preventDefault();
  const id=b.dataset.shedit||b.dataset.shdel||b.dataset.shundo,x=(A.shifts||[]).find(y=>y.id===id);if(!x){toast('ما لقيت التسليم — حدّث الصفحة');return}const adm=isAdmin();
  if(b.dataset.shedit){if(!(adm||(x.from===ME.username&&x.st==='pend')))return toast('ما تقدر تعدّل — انستلم التسليم');
    openForm({title:'تعديل التسليم',row:{a:x.a,note:x.note||''},fields:[{k:'a',l:'النقد اللي تسلّمه (ر.س)',t:'num',req:1},{k:'note',l:'ملاحظة (اختياري)',t:'text',w:1}],
      onSave:o=>{const old=x.a;x.a=SPN(o.a);x.note=o.note||null;x.editedAt=new Date().toISOString();audit('تعديل تسليم وردية','فرع '+x.branch,`${fm(old)} → ${fm(x.a)}`);commit('تم تعديل التسليم ✓','shifts')}});return}
  if(b.dataset.shdel){if(!(adm||(x.from===ME.username&&x.st==='pend')))return toast('ما تقدر تلغي — انستلم التسليم، كلّم المدير');
    askSheet(adm?`تحذف تسليم <b>${esc(x.fromN||x.from)}</b> (${fm(x.a)} ر.س) نهائياً؟`:`تلغي تسليم <b>${fm(x.a)} ر.س</b>؟ ينشال وما يوصل للكاشير اللي بعدك.`,adm?'حذف':'إلغاء التسليم',()=>{A.shifts=A.shifts.filter(y=>y.id!==x.id);audit('إلغاء تسليم وردية','فرع '+x.branch,fm(x.a));commit('تم إلغاء التسليم','shifts')});return}
  if(b.dataset.shundo){if(!(adm||(x.to===ME.username&&shToday(x.okAt))))return toast('التراجع متاح لنفس اليوم بس — كلّم المدير');
    askSheet('ترجّع التسليم لـ«بانتظار الاستلام»؟ وبعدها تأكده من جديد بالمبلغ الصحيح.','تراجع',()=>{x.st='pend';['to','toN','got','diff','okAt'].forEach(k=>delete x[k]);audit('تراجع عن استلام وردية','فرع '+x.branch,fm(x.a));commit('رجع التسليم بانتظار الاستلام','shifts')})}
});
const shToday=t=>!!t&&new Date(t).toDateString()===new Date().toDateString();
