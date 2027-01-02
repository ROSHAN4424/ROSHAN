/* ================= router, nav, top bar ================= */
const TITLES=Object.assign({more:'المزيد',staff:'الموظفين',pdebts:'مديونية الشركاء',costmt:'كشف حساب الشركات',finrep:'التقرير المالي الشامل',whrep:'التقرير الشامل للمستودع'},Object.fromEntries(SECTIONS.map(s=>[s[0],s[1]])),{brexp:'مصروفات الفروع',warehouse:'مصروفات المستودع',whin:'التحويلات والوارد',debts:'مدفوعات الشركات',payroll:'الرواتب',expenses:'مصروفات ثابتة وغيرها',daily:'اليومية',summary:'الملخص',boxes:'الصناديق',cars:'السيارات',help:'الشرح',tax:'ضريبة القيمة المضافة',invoices:'فواتير الشركات',spend:'المصروفات',companies:'الشركات',fixedexp:'المصروفات الثابتة',salaries:'الموظفين والرواتب'});
const cur=()=>{const h=location.hash.slice(1);return V[h]?h:(can('daily')?'daily':'home')};
function alertsList(){
  const out=[];
  /* payments recorded for the books but not transferred yet */
  if(typeof isPend==='function'&&canEd('spend')){const td0=todayIso(),P=(A.spend||[]).filter(r=>isPend(r)&&!(r.date&&(new Date(td0)-new Date(String(r.date).slice(0,10)))/864e5>=7));if(P.length){const t=P.reduce((a,r)=>a+(Number(r.amt)||0),0);
    out.push({bad:P.some(r=>String(r.date)<shiftYm(thisMonth(),0)+'-01'),t:'تحويلات مسجّلة ما انحولت — '+P.length,s:fm(t)+' ر.س · '+[...new Set(P.map(r=>(POTS.find(p=>p[0]===r.pot)||[])[1]))].join('، ')+' — افتح البطاقة واضغط «تم التحويل»',h:'spend',act:()=>spRsvSheet(P[0].pot)})}}
  /* cash still not received (slips older than today) */
  {const td=todayIso(),bs=myBranches(),me=String((ME||{}).username||'').toLowerCase();
   const open=A.days.filter(r=>bs.includes(r.branch)&&!r.received&&String(r.date)<=td&&dayRem(r)>0&&(fullHome()||String(r.by||'').toLowerCase()===me));
   if(open.length){const by={};open.forEach(r=>by[r.branch]=(by[r.branch]||0)+dayRem(r));const tot=open.reduce((a,r)=>a+dayRem(r),0);const old=open.map(r=>r.date).sort()[0];
     out.unshift({bad:true,t:(fullHome()?'مبالغ غير مستلمة':'مبالغ عندك ما سلّمتها')+' — '+fm(tot)+' ر.س',s:Object.entries(by).map(([b,v])=>b+' '+fm(v)).join(' · ')+' · '+open.length+' يومية من '+dayLbl(old),h:fullHome()?'wallet':'mywallet'})}}
  S.creditors.map(c=>creditor(S,c)).filter(c=>c.status==='متأخر'||c.status==='قريب الاستحقاق').forEach(c=>out.push({bad:c.status==='متأخر',t:c.name,s:`${c.status} · متبقٍ ${fm(c.left)} ر.س`,h:'debts'}));
  S.permits.forEach(p=>{const d=docStatus(p.end);if(d.days!=null&&d.days<=60)out.push({bad:d.days<0||d.days<=30,t:p.type+' — '+p.entity,s:(d.days<0?'منتهية منذ '+(-d.days)+' يوم':'تنتهي خلال '+d.days+' يوم')+(isAdmin()?' · اضغط إذا جددتها':''),h:'docs',act:isAdmin()?()=>{location.hash='docs';setTimeout(()=>{const b=document.querySelector(`[data-renew="${p.id}"]`);b?b.click():0},120)}:null})});
  S.empDocs.forEach(e=>[['الإقامة',e.iqamaEnd],['رخصة العمل',e.workPermit],['الشهادة الصحية',e.health],['التأمين الطبي',e.medical],['الجواز',e.passport]].forEach(([k,dt])=>{const d=docStatus(dt);if(d.days!=null&&d.days<=60)out.push({bad:d.days<0,t:k+' — '+e.name,s:d.days<0?'منتهية منذ '+(-d.days)+' يوم':'تنتهي خلال '+d.days+' يوم',h:'docs'})}));
  if(typeof stDocs==='function')(A.staff||[]).filter(x=>typeof isWorking!=='function'||isWorking(x)).forEach(st=>stDocs(st).forEach(z=>{if(z.days<=30)out.push({bad:z.days<0,t:z.l+' — '+st.name,s:z.days<0?'منتهية منذ '+(-z.days)+' يوم':'تنتهي خلال '+z.days+' يوم',h:'docs',act:()=>{tabState.docs='emp';location.hash='docs';render()}})}));
  if(typeof coLedger==='function'&&isAdmin()){const d=(A.companies||[]).map(c=>[c,coLedger(c.id).due]).filter(x=>x[1]>0);if(d.length)out.push({bad:false,t:'فواتير شركات غير مسددة',s:d.map(([c,v])=>c.name+' '+fm(v)).join(' · '),h:'invoices'})}
  if(typeof CARF!=='undefined'&&isAdmin())(A.cars||[]).forEach(c=>carDocs(c).filter(d=>d.days<=60).forEach(d=>out.push({bad:d.days<0,t:d.l+' — سيارة '+c.plate,s:d.days<0?'منتهية منذ '+(-d.days)+' يوم':'تنتهي خلال '+d.days+' يوم',h:'cars'})));
  if(typeof DOCF!=='undefined')(A.staff||[]).filter(isWorking).forEach(st=>stDocs(st).filter(d=>d.days<=60).forEach(d=>out.push({bad:d.days<0,t:d.l+' — '+st.name,s:d.days<0?'منتهية منذ '+(-d.days)+' يوم':'تنتهي خلال '+d.days+' يوم',h:'salaries'})));
  {const td=todayIso();(A.staff||[]).filter(s=>stStatus(s)==='leave'&&s.returnDate&&s.returnDate<td).forEach(s=>out.push({bad:true,t:'تجاوز تاريخ المباشرة — '+s.name,s:'كان المفروض يباشر '+s.returnDate+' — حدّث حالته',h:'staff'}));(A.staff||[]).filter(s=>stStatus(s)==='leave'&&s.returnDate===td).forEach(s=>out.push({bad:false,t:'يباشر اليوم — '+s.name,s:'بعد إجازة من '+s.leaveStart,h:'staff'}))}
  /* event-deposit reminders: today's and tomorrow's events */
  {const td=todayIso(),tm=(()=>{const d=new Date(td+'T00:00');d.setDate(d.getDate()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})(),bs=myBranches();
   (fOn('deps')?depAll(bs):[]).filter(x=>x.st==='open'&&(x.ed===td||x.ed===tm)).sort((a,b)=>a.ed.localeCompare(b.ed)).forEach(x=>out.unshift({bad:x.ed===td,t:(x.ed===td?'🎉 اليوم مناسبة — ':'🎉 بكرة مناسبة — ')+(x.no?'#'+x.no+' · ':'')+'عربون '+fm(x.paid)+' ر.س'+(x.rem?' · الباقي '+fm(x.rem):''),s:`مستلم بتاريخ ${x.date} · فرع ${x.branch} · الزبون ${x.ph}${x.pl?' · '+x.pl:''}${x.n?' · '+x.n:''}`,h:'deposits'}))}
  {const rt=A.days.filter(r=>r.returnedAt&&myBranches().includes(r.branch)&&!isAdmin()&&!canConfirmRecv(String(r.date).slice(0,7)));if(rt.length)out.push({bad:true,t:'يوميات مرجعة للتعديل',s:rt.map(r=>`${r.branch} ${String(r.date).slice(8)}${r.returnNote?' ('+r.returnNote+')':''}`).join('، '),h:'daily'})}
  {if(fOn('pdrecv')&&typeof canPdPay==='function'&&canPdPay()){const q=pdReqs();if(q.length)out.unshift({bad:true,t:'🤝 سداد دين شريك من الكاشير ينتظر اعتمادك',s:q.map(({r,x})=>`${x.p} ${fm(x.a)} · ${r.branch} ${String(r.date).slice(8)}`).join('، '),h:'wallet',act:()=>{tabState.wBr='__pd';render();scrollTo(0,0)}})}}
  {if(isAdmin()&&typeof pdBal==='function'){const ov=Object.entries(pdBal(null,null)).filter(([,z])=>z.rem<-0.009);if(ov.length)out.unshift({bad:true,t:'🤝 سداد شريك أكثر من دينه — غالباً مسجّل مرتين',s:ov.map(([p,z])=>`${p}: دينه ${fm(z.owed)} · المسدد ${fm(z.paid)}`).join('، '),h:'wallet',act:()=>{tabState.wBr='__pd';render();scrollTo(0,0)}})}}
  {const rq=A.days.filter(r=>r.recvReq&&ME&&r.by===ME.username&&!r.received);if(rq.length)out.push({bad:true,t:'طلبات استلام تنتظر موافقتك',s:rq.map(r=>`${r.branch} ${String(r.date).slice(8)}: ${fm(r.recvReq.amt)} لـ ${nameOf(r.recvReq.by)}`).join('، '),h:'mywallet'})}
  {const ls=lateSalaries();if(ls.length)out.push({bad:true,t:'رواتب متأخرة',s:`${ls.length} موظف تجاوز يوم استحقاقه · ${fm(ls.reduce((a,p)=>a+p.left,0))} ر.س`,h:'payroll'});const ms=missingStaffPay();if(ms.length&&VM<=thisMonth()&&S.payroll.length===0)out.push({bad:false,t:'رواتب '+mName()+' ما انضافت',s:`${ms.length} موظف في قاعدة الموظفين`,h:'payroll'})}
  if(canEd('spend')){const td=todayIso(),old=(A.spend||[]).filter(r=>isPend(r)&&r.date&&(new Date(td)-new Date(String(r.date).slice(0,10)))/864e5>=7);
    if(old.length){const by={};old.forEach(r=>by[r.pot]=(by[r.pot]||0)+SPN(r.amt));const k0=Object.keys(by)[0];out.push({bad:true,t:'🔒 سداد «بعدين» متأخر أكثر من 7 أيام',s:`${old.length} مبلغ · ${Object.entries(by).map(([k,v])=>(POTS.find(p=>p[0]===k)||[0,k])[1].replace('مصروفات ','')+' '+fm(v)).join('، ')}`,h:'spend',act:()=>spRsvSheet(k0)})}}
  if(fOn('fixdue')&&isAdmin()&&VM===thisMonth()){const d=new Date().getDate(),ym=thisMonth();(A.fixedExp||[]).filter(f=>Number(f.payDay)>0&&!f.off).forEach(f=>{const pd=Number(f.payDay);if(d<pd-3)return;
    const paid=(A.spend||[]).some(r=>r.pot==='fixed'&&r.dir==='out'&&r.fxId===f.id&&String(r.date).slice(0,7)===ym);if(paid)return;
    out.push({bad:d>pd,t:(d>pd?'⏰ متأخر: ':'⏰ قرّب موعد: ')+f.name,s:d>pd?`كان موعده يوم ${pd} — ${fm(f.amount)} ر.س ما انسدد`:d===pd?`موعده اليوم — ${fm(f.amount)} ر.س`:`موعده يوم ${pd} (بعد ${pd-d} ${pd-d===1?'يوم':'أيام'}) — ${fm(f.amount)} ر.س`,h:'spend',act:()=>spOutForm('fixed',f.id)})})}
  if(fOn('budget')&&isAdmin()){POTS.filter(p=>spBudget(p[0])).forEach(p=>{const b=spBudget(p[0]),u=spMonthUsed(p[0]),pc=Math.round(u/b*100);if(pc>=80)out.push({bad:pc>=100,t:`🎯 ${p[1]}: ${pc>=100?'تجاوزت':'وصلت'} ${pc}% من الميزانية`,s:`صرفت ${fm(u)} من ${fm(b)} ر.س هالشهر`,h:'spend',act:()=>{tabState.sp=p[0];render();scrollTo(0,0)}})})}
  if(fOn('backup')&&isAdmin()){const l=bkLast(),days=l?Math.floor((Date.now()-new Date(l))/864e5):null;if(days==null||days>=7)out.push({bad:days!=null&&days>=14,t:'💾 حمّل نسخة احتياطية',s:days==null?'ما نزّلت نسخة احتياطية من قبل — بضغطة وحدة':`آخر نسخة قبل ${days} يوم`,h:'more',act:bkNow})}
  if(typeof whRejAlerts==='function')out.unshift(...whRejAlerts());
  if(typeof whPendItems==='function'&&fOn('whack')&&typeof isCustody==='function'&&isCustody()){const L=whPendItems();if(L.length)out.unshift({bad:true,t:'📥 مبلغ وصلك ينتظر تأكيدك',s:L.map(x=>fm(x.amt)+' — '+x.t).join('، '),h:'home'})}
  if(typeof whRetReqs==='function'&&isAdmin()){const q=whRetReqs();if(q.length)out.unshift({bad:true,t:'↩️ أمين المستودع رجّع باقي العهدة',s:q.map(r=>fm(r.amt)+' ر.س — '+nameOf(r.by||'')).join('، '),h:'spend',act:()=>{tabState.sp='wh';render();scrollTo(0,0)}})}
  if(fOn('whreq')&&typeof whReqs==='function'){if(isAdmin()){const q=whReqs();if(q.length)out.unshift({bad:true,t:'💵 طلب تعبئة عهدة المستودع',s:q.map(r=>fm(r.amt)+' ر.س — '+nameOf(r.by||'')).join('، '),h:'spend',act:()=>{tabState.sp='wh';render();scrollTo(0,0)}})}
    if((isAdmin()||(typeof isCustody==='function'&&isCustody()))&&whLow()){const av=whAvail();if(av<whLow())out.push({bad:true,t:'📦 عهدة المستودع قربت تخلص',s:`المتاح ${fm(av)} ر.س — أقل من الحد ${fm(whLow())} ر.س`+(!isAdmin()?' · اطلب تعبئة':''),h:'spend',act:()=>{if(isAdmin()){tabState.sp='wh';render()}}})}}
  if(fOn('shifts')&&typeof shWaiting==='function'){const w=shWaiting();if(w.length)out.unshift({bad:true,t:'🔄 تسليم وردية ينتظرك',s:w.map(x=>`${x.fromN||x.from} يسلّم ${fm(x.a)} ر.س — فرع ${x.branch}`).join('، '),h:fullHome()?'daily':'home',act:()=>{if(fullHome()){tabState.dBr=w[0].branch;tabState.dDay=Number(String(w[0].date).slice(8));render()}}})}
  missingSlips().forEach(m=>out.push({bad:m.days.length>2,t:'يوميات ناقصة — '+m.branch,s:`${m.days.length} يوم بدون يومية: ${m.days.slice(0,8).join('، ')}${m.days.length>8?'…':''}`,h:'daily',act:()=>openSlip(m.branch,Number(String(m.days[0]).replace(/\D.*$/,''))||1)}));
  Object.entries(pendingCash()).forEach(([b,o])=>out.push({bad:true,t:'نقد لم يُستلم — '+b,s:`${o.n} يومية بمبلغ ${fm(o.sum)} ر.س · أقدمها ${o.oldest}`,h:'branches',act:()=>{tabState.branch=b;render()}}));
  if(isAdmin()&&!monthOwner(VM)&&VM<=thisMonth())out.push({bad:false,t:'حدد المسؤول عن '+mName(),s:'اختر الشريك المسؤول عن متابعة الشهر',h:'home'});
  if(isAdmin()){const pm=shiftYm(thisMonth(),-1);if(!isClosed(pm)&&monthsRange().includes(pm)&&new Date().getDate()>=5)out.push({bad:false,t:'أقفل شهر '+ymName(pm),s:'راجع الشهر الماضي وأقفله للأرشيف',h:'archive'})}
  {const keep=out.filter(x=>!x.h||can(String(x.h).split(/[?#]/)[0]));out.length=0;out.push(...keep)}
  return out.filter(a=>can(a.h)).sort((a,b)=>b.bad-a.bad);
}
/* ---- mobile app navigation ---- */
const TABS=[
 {k:'summary',l:'الملخص',ic:'i-chart',groups:[['',[['summary','الملخص']]]]},
 {k:'wallet',l:'المحفظة',ic:'i-wallet',groups:[['',[['wallet','المحفظة المالية']]]]},
 {k:'daily',l:'اليومية',ic:'i-ex',groups:[['',[['daily','إدخال اليومية'],['branches','سجل الشهر'],['pdebts','ديون الشركاء']]]]},
 {k:'spend',l:'المصروفات',ic:'i-spend',groups:[['',[['spend','المصروفات']]]]},
 {k:'boxes',l:'الصناديق',ic:'i-fund',groups:[['',[['boxes','الصناديق']]]]},
 {k:'pay',l:'المدفوعات',ic:'i-db',groups:[['يومية',[['brexp','مصروفات الفروع'],['warehouse','المستودع'],['whin','التحويلات']]],['الشركات',[['debts','فواتير وسداد']]],['شهرية',[['payroll','الرواتب'],['staff','الموظفين'],['expenses','ثابتة وغيرها'],['funds','الصناديق']]]]},
 {k:'nums',l:'الملخص',ic:'i-rp',groups:[['',[['home','الملخص'],['invoices','فواتير الشركات']]]]},
 {k:'mywal',l:'محفظتي',ic:'i-wallet',groups:[['',[['mywallet','محفظتي']]]]},
 {k:'events',l:'المناسبات',ic:'i-cal',groups:[['',[['deposits','عرابين المناسبات']]]]},
 {k:'more',l:'المزيد',ic:'i-menu',groups:[['',[['more','المزيد'],['flow','تقرير وسائل الدفع'],['docs','الوثائق'],['setup','الإعدادات'],['reports','كل التقارير'],['report','التقرير المالي'],['vat','الضريبة'],['archive','الأرشيف'],['companies','الشركات'],['fixedexp','المصروفات الثابتة'],['salaries','الموظفين والرواتب'],['cars','السيارات'],['tax','ضريبة القيمة المضافة']]]]}];
const tabKids=t=>t.groups.map(([g,k])=>[g,k.filter(c=>can(c[0]))]).filter(x=>x[1].length);
const tabOf=v=>TABS.find(t=>t.groups.some(g=>g[1].some(c=>c[0]===v)))||TABS[0];
const tabFirst=t=>{const g=tabKids(t);return g.length?g[0][1][0][0]:null};
const hubKids=t=>tabKids(t).flatMap(g=>g[1]);
function buildNav(){
  const v=cur();const ct=tabOf(v);const lean=fullHome()&&!ALLF;let ts=TABS.filter(t=>tabFirst(t)&&!(lean&&(t.k==='daily'||t.k==='nums'))&&!((t.k==='events'||t.k==='mywal'||t.k==='boxes')&&fullHome())&&!(t.k==='events'&&!fOn('deps')));
  /* staff bar: home · daily · events, then the rest */
  if(!fullHome()){const ord=['nums','daily','events','mywal'];ts=[...ord.map(k=>ts.find(t=>t.k===k)).filter(Boolean),...ts.filter(t=>!ord.includes(t.k))]}
  const btn=t=>{const lite=(t.k==='nums'&&!fullHome())||(t.k==='summary'&&fullHome());return `<a href="#${tabFirst(t)}" class="tb1 ${t===ct?'on':''}" data-tab="${t.k}"><span class="tbi"><svg class="i"><use href="#${lite?'i-home':t.ic}"/></svg><span class="bd" data-hbd="${t.k}" hidden></span></span><span>${lite?'الرئيسية':t.l}</span></a>`};
  const half=Math.ceil(ts.length/2);
  $('#tabbar').classList.remove('nofab');
  $('#tabbar').innerHTML=ts.slice(0,half).map(btn).join('')+`<button type="button" class="fab" id="fab" aria-label="إضافة سريعة"><svg class="i"><use href="#i-plus"/></svg></button>`+ts.slice(half).map(btn).join('');
}
function hubTabs(v){
  const t=tabOf(v);if(v==='more')return '';if(t.k==='more'||((t.k==='events'||t.k==='mywal'||t.k==='boxes')&&fullHome()))return `<a class="backm" href="#more">‹ المزيد</a>`;const G=tabKids(t);const gi=Math.max(0,G.findIndex(g=>g[1].some(c=>c[0]===v)));
  let h='';
  if(G.length>1)h+=`<nav class="segnav" aria-label="${esc(t.l)}">${G.map(([g,k],i)=>`<a href="#${k[0][0]}" class="${i===gi?'on':''}">${g}</a>`).join('')}</nav>`;
  const K=(G[gi]||['',[]])[1].filter(c=>c[0]!=='more');
  if(K.length>1)h+=`<nav class="${G.length>1?'chips':'segnav'}">${K.map(([c,n])=>`<a href="#${c}" class="${c===v?'on':''}">${n}<span class="bd" data-bd="${c}" hidden></span></a>`).join('')}</nav>`;
  return h;
}
/* pick a spend card, then run fn(pot) */
function potPick(title,fn,only){const P=POTS.filter(p=>p[0]!=='br'&&(!only||only(p[0])));$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="grab"></div><h3>${esc(title)}</h3><div class="rpopts">${P.map(p=>`<button type="button" class="rpo" data-pp="${p[0]}"><span>${p[2]} ${esc(p[1])}</span><em>‹</em></button>`).join('')}</div></div></div>`;
  $('#ov').onclick=e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}const b=e.target.closest('[data-pp]');if(!b)return;$('#ovl').innerHTML='';fn(b.dataset.pp)}}
const QUICKA=()=>{const td=thisMonth()===VM?new Date().getDate():1,brs=myBranches().filter(b=>salesBranches(S).includes(b));return [
 ['spend','i-spend','صرف','من أي بطاقة صرف',()=>potPick('الصرف من بطاقة',p=>setTimeout(()=>spPickGo(p),30))],
 ['spend','i-cash','إيراد لبطاقة','تحويل مبلغ لبطاقة صرف',()=>potPick('إيراد لبطاقة',p=>spInForm(p))],
 ['spend','i-db','سداد شركة','سداد فواتير شركة',()=>spPickGo('co')],
 ['wallet','i-pr','سداد دين شريك','يخصم من دين الشريك',()=>{if(typeof canPdPay==='function'&&canPdPay())pdPayForm();else toast('ما عندك صلاحية')}],
 ...(fOn('deps')?[['deposits','i-cal','مناسبة','تسجيل مناسبة وعربونها',()=>depForm()]]:[]),
 ...brs.map(b=>['daily','i-ex','يومية فرع '+b,A.days.some(r=>r.branch===b&&r.date===todayIso())?'محفوظة — اضغط للعرض':'إدخال يومية اليوم',()=>openSlip(b,td)])]};
const QUICKF=()=>fullHome()?QUICKA():[
 ['spend','i-spend','صرف من عهدة المستودع','فاتورة أو مصروف للمستودع',()=>spOutForm('wh')],
 ...(()=>{const td=thisMonth()===VM?new Date().getDate():null;return td&&ME&&!fullHome()?myBranches().flatMap(b=>[['daily','i-ex','يومية اليوم — فرع '+b,A.days.some(r=>r.branch===b&&r.date===todayIso())?'محفوظة — اضغط للعرض':'إدخال إقفالية اليوم',()=>openSlip(b,td)],['daily','i-cash','النقد والمصروف — فرع '+b,'مصروف، مستودع، دين شريك',()=>openSlip(b,td,'cash')]]):[['daily','i-ex','يومية فرع','إقفالية اليوم',()=>openSlip(myBranches()[0],td||1)]]})(),
 ['spend','i-files','إضافة فاتورة شركة','تنسجل على الشركة — السداد من المدير',()=>billForm()],
 ['spend','i-tax','فاتورة مشتريات للضريبة','للإقرار الضريبي فقط',()=>vatxForm()],
 ['warehouse','i-wh','مصروف مستودع','شراء أو مصروف من المستودع',()=>F.warehouse.add({day:defDay(),source:'النقد',invoices:1})],
 ['whin','i-tr','تحويل للمستودع','وارد للمستودع: تحويل، نقد، مدى',()=>F.whIn.add({day:defDay(),method:'النقد'})],
 ['debts','i-doc','فاتورة شركة','فاتورة جديدة من مورد',()=>F.debtMoves.add({date:defDate(),kind:'فاتورة جديدة'})],
 ['debts','i-db','سداد شركة','سداد فاتورة سابقة',()=>F.debtMoves.add({date:defDate(),kind:'سداد فاتورة سابقه'})],
 ['expenses','i-cal','مصروف شهري','إيجار، كهرباء، اشتراك…',()=>F.expenses.add({flag:'✓'})],
 ['payroll','i-pr','راتب موظف','إضافة أو دفع راتب',()=>payForm()],
 ['pdebts','i-pr','دين على شريك','سحب شريك من نقد الفرع',()=>F.partnerDebts.add({branch:myBranches()[0],date:defDate()})],
 ['funds','i-fund','سحب من صندوق','الأزمات، الشرايح، الأعياد',()=>{location.hash='#funds'}]];
function openSlip(b,d,sheet){tabState.dBr=b;tabState.dDay=Number(d);if(location.hash==='#daily')render();else location.hash='#daily';if(!sheet)return;let n=0;const go=()=>{const f=$('#slip');if(!f||tabState.dBr!==b){if(++n<25)setTimeout(go,120);return}if(f.classList.contains('ro')){toast('يومية اليوم محفوظة ومقفلة — للتعديل اطلب من المسؤول إرجاعها');return}rvSheet(sheet)};setTimeout(go,150)}
function quickSheet(){
  const it=QUICKF().filter(q=>can(q[0]));if(!it.length){toast('ما فيه إضافات سريعة لحسابك');return}if(it.length===1){it[0][4]();return}
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="إضافة سريعة"><div class="grab"></div><h3>إضافة سريعة</h3><div class="qgrid">${it.map((q,i)=>`<button type="button" data-q="${i}"><span class="qi"><svg class="i"><use href="#${q[1]}"/></svg></span><b>${q[2]}</b><small>${q[3]}</small></button>`).join('')}</div></div></div>`;
  $('#ov').onclick=e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}const b=e.target.closest('[data-q]');if(!b)return;$('#ovl').innerHTML='';it[+b.dataset.q][4]()};
}
$('#tabbar').addEventListener('click',e=>{if(e.target.closest('#fab')){e.preventDefault();quickSheet()}});
function render(){try{typeof applyBrand==='function'&&applyBrand()}catch(e){}try{typeof pdOpenSync==='function'&&pdOpenSync()}catch(e){}
  if(!ME)return;
  let v=cur();if(!can(v)){v=firstAllowed();if(location.hash!=='#'+v){history.replaceState(null,'','#'+v)}}
  const act=document.activeElement;const aid=act&&act.id,pos=act&&act.selectionStart;
  buildNav();{const bv=$('#bVat');if(bv){bv.hidden=!can('vat');bv.classList.toggle('on',v==='vat')}}
  $('#view').innerHTML=hubTabs(v)+V[v]();if(typeof actFill==='function'&&FB_ON&&isAdmin())setTimeout(actFill,0);document.body.dataset.v=v;{const ph=$('#view .ph')||$('#view .dsum');if(ph&&PDF[v]&&!ph.querySelector('[data-act=pdf]')){const b=document.createElement('button');b.type='button';b.className='btn sm pdfchip';b.dataset.act='pdf';b.innerHTML='<svg class="i"><use href="#i-dl"/></svg>تصدير';const act=ph.querySelector(':scope>div:not(:first-child)');(act||ph).appendChild(b)}}
  try{colEnhance(v)}catch(e){}
  $('#mBar').innerHTML=monthBar();$('#lockBar').hidden=!isClosed(VM);$('#lockBar').innerHTML=isClosed(VM)?`🔒 شهر ${esc(mName())} مقفل ومؤرشف${isAdmin()?' — أنت مدير وتقدر تعدّل، وأي تعديل يتسجّل':' — للعرض فقط'}`:'';
  $('#bMe').textContent=(ME.name||'?').trim()[0];
  
  const late=S.creditors.map(c=>creditor(S,c)).filter(c=>c.status==='متأخر').length;
  const dexp=[...S.permits.map(p=>p.end),...S.empDocs.flatMap(e=>[e.passport,e.iqamaEnd,e.workPermit,e.medical,e.health])].filter(d=>{const s=docStatus(d);return s.days!=null&&s.days<=30}).length;
  const fl=0;
  [['debts',late],['docs',dexp],['funds',fl]].forEach(([k,n])=>{const e=document.querySelector(`[data-bd="${k}"]`);if(e){e.hidden=!n;e.textContent=n}});
  const cnt={debts:late,docs:dexp,funds:fl};TABS.forEach(t=>{const e=document.querySelector(`[data-hbd="${t.k}"]`);if(!e)return;const n=hubKids(t).reduce((a,c)=>a+(cnt[c[0]]||0),0);e.hidden=!n;e.textContent=n});
  {const al=alertsList().length+followCounts().rc+followCounts().pd;$('#bellN').hidden=!al;$('#bellN').textContent=al>99?'99+':al}
  
  if(v!=='daily'){const b=document.getElementById('slipBar');if(b)b.remove();document.body.classList.remove('has-slipbar')}
  if(v==='more')accMore();
  if(v==='home'){drawChart();finAnimate()}if(v==='daily'){slipEnhance();{const sf=$('#slip');if(sf&&sf.querySelector('[data-exb]'))expSync(sf)}slipCalc();const st=$('#dstrip'),on=st&&st.querySelector('.on');if(on)st.scrollLeft=on.offsetLeft-st.clientWidth/2+on.clientWidth/2}
  if(aid&&document.getElementById(aid)&&!document.getElementById('ov')){const e=document.getElementById(aid);e.focus();try{e.setSelectionRange(pos,pos)}catch(x){}}
}
/* back keeps your place: each page remembers where you scrolled; a new page opens at the top */
const SCR={};let NAVBACK=false,LASTV=null;window.addEventListener('popstate',()=>{NAVBACK=true});
window.addEventListener('scroll',()=>{if(LASTV)SCR[LASTV]=window.scrollY},{passive:true});
window.addEventListener('hashchange',()=>{$('#ovl').innerHTML='';$('#pop').innerHTML='';const back=NAVBACK;NAVBACK=false;render();const v=cur();LASTV=v;if(back&&SCR[v]!=null)requestAnimationFrame(()=>scrollTo(0,SCR[v]));else scrollTo(0,0)});
document.addEventListener('click',e=>{const a=e.target.closest('[data-ai]');if(!a)return;const x=alertsList()[+a.dataset.ai];if(!x||!x.act)return;e.preventDefault();$('#pop').innerHTML='';$('#ovl').innerHTML='';const go=()=>{try{x.act()}catch(er){}};if(location.hash!=='#'+x.h){location.hash=x.h;setTimeout(go,180)}else go()},true);
/* popovers */
function pop(kind){
  const p=$('#pop');if(p.dataset.k===kind&&p.innerHTML){p.innerHTML='';p.dataset.k='';return}p.dataset.k=kind;
  if(kind==='bell'){const a=alertsList();p.innerHTML=`<div class="pop"><div class="who"><b>التنبيهات</b><small>${a.length?a.length+' تنبيه يحتاج متابعة':'لا توجد تنبيهات'}</small></div>${a.map((x,i)=>`<a class="nt" href="#${x.h}" ${x.act?`data-ai="${i}"`:''}><i class="${x.bad?'bad':''}"></i><div>${esc(x.t)}<small>${esc(x.s)}</small></div></a>`).join('')||'<div class="empty">كل شيء تمام ✓</div>'}</div>`}
  if(kind==='me'){const th=lsGet('roshan-theme')||'auto';p.innerHTML=`<div class="pop"><div class="who"><b>${esc(ME.name)}</b><small class="n">@${esc(ME.username)}</small><small>${ME.role==='admin'?'مدير (أدمن)':ME.role==='wh'?'أمين مستودع':ME.role==='partner'?'شريك':'كاشير'}</small></div>
    <div class="thsw" role="group" aria-label="المظهر">${[['light','فاتح'],['dark','داكن'],['auto','تلقائي']].map(([k,n])=>`<button type="button" data-th="${k}" aria-pressed="${th===k}">${n}</button>`).join('')}</div>
    <button type="button" data-pa="upd"><svg class="i"><use href="#i-refresh"/></svg>تحديث<small class="pv">${esc(verLabel())}</small></button>
    <button type="button" data-pa="pass"><svg class="i"><use href="#i-key"/></svg>تغيير كلمة المرور</button>
    ${typeof qlOff==="function"&&qlOff()?"":`<button type="button" data-pa="ql"><svg class="i"><use href="#i-key"/></svg>${window.ROSHAN_FACE?"الدخول بـ "+qlFaceLabel():"الدخول السريع"}<small class="pv">${(()=>{const q=typeof qlGet==='function'&&qlGet();return q&&ME&&q.un===String(ME.username).toLowerCase()?(window.ROSHAN_FACE?'مفعّل':q.fid?'رمز + '+qlFaceLabel():'رمز'):'غير مفعّل'})()}</small></button>`}
    ${isAdmin()?'<a class="pi" href="#setup"><svg class="i"><use href="#i-set"/></svg>الإعدادات والمستخدمون</a>':''}
    <button type="button" data-pa="out" style="color:var(--bad)"><svg class="i"><use href="#i-out"/></svg>تسجيل الخروج</button></div>`}
}
$('#bVat').onclick=e=>{e.stopPropagation();location.hash='#vat'};$('#bBell').onclick=e=>{e.stopPropagation();$('#pop').innerHTML='';followSheet('al')};$('#bMe').onclick=e=>{e.stopPropagation();pop('me')};
$('#pop').addEventListener('click',e=>{e.stopPropagation();const t=e.target.closest('[data-th]');if(t){lsSet('roshan-theme',t.dataset.th);applyTheme();pop('me');pop('me');return}
  const a=e.target.closest('[data-pa]');if(a){if(a.dataset.pa==='upd')return forceUpdate(a);$('#pop').innerHTML='';if(a.dataset.pa==='pass')passForm();else if(a.dataset.pa==='ql')qlMenu();else logout()}
  if(e.target.closest('a'))$('#pop').innerHTML=''});
document.addEventListener('click',()=>{$('#pop').innerHTML='';$('#pop').dataset.k=''});

$('#mBar').addEventListener('click',e=>{const b=e.target.closest('[data-mv]');if(b){setVM(shiftYm(VM,Number(b.dataset.mv)));render()}});
$('#mBar').addEventListener('change',e=>{if(e.target.id==='vmSel'){setVM(e.target.value);render()}});
$('#sync').onclick=()=>{if(dirty.size)flush()};
/* view events */
const view=$('#view');
const openRow=tr=>{const k=tr.dataset.ed,id=tr.dataset.id;if(k==='day'){tabState.dBr=tabState.branch;tabState.dDay=Number(id);location.hash='#daily';return}if(k==='payroll')return payForm(id);if(k==='vatAny'){const e=vatEntries(vatPeriod().months).find(x=>x.id===id);if(e)F[e.key].edit(id);return}F[k]&&F[k].edit(id)};
const today=()=>defDate(),dToday=()=>defDay();
view.addEventListener('click',e=>{
  const uc=e.target.closest('[data-user]');if(uc)return userForm(uc.dataset.user);
  {const g=e.target.closest('[data-goset]');if(g){e.preventDefault();tabState.set=g.dataset.goset;tabState.setPicked=true;location.hash='#setup';render();return}
   const sn=e.target.closest('[data-snd]');if(sn){try{localStorage.setItem('roshan-snd',sn.dataset.snd)}catch(x){}if(sn.dataset.snd==='on'){chimed=false;chime()}return render()}
   const lg=e.target.closest('[data-lang]');if(lg){if(lg.dataset.lang!==LANG)setLang(lg.dataset.lang);return}
   const mt=e.target.closest('[data-mth]');if(mt){lsSet('roshan-theme',mt.dataset.mth);applyTheme();return render()}
   const mp=e.target.closest('[data-mpa]');if(mp){if(mp.dataset.mpa==='upd')return forceUpdate(mp);if(mp.dataset.mpa==='reset')return resetForm();return mp.dataset.mpa==='pass'?passForm():mp.dataset.mpa==='email'?fbEmailForm():logout()}}
  const q=s=>e.target.closest(s);let z;
  if(z=q('[data-fin]'))return fundDeposit(z.dataset.fin);if(z=q('[data-fcard]'))return fundMoveForm(z.dataset.fcard,'out');if(z=q('[data-fout]'))return fundMoveForm(z.dataset.fout,'out');if(z=q('[data-fed]'))return fundForm(z.dataset.fed);
  if(z=q('[data-fmv]')){const m=A.fundMoves.find(x=>x.id===z.dataset.fmv);return m&&fundMoveForm(m.fund,m.type,m.id)}
  if(z=q('[data-vm]')){setVM(z.dataset.vm);location.hash='#report';return render()}
  if(z=q('[data-apdf]')){const old=VM;setVM(z.dataset.apdf);exportPdf('report').finally(()=>{setVM(old);render()});return}
  if(z=q('[data-aclose]')){if(!z.dataset.c){z.dataset.c=1;z.textContent='تأكيد الإقفال';return}return setArchive(z.dataset.aclose,true)}
  if(z=q('[data-staff]'))return staffForm(z.dataset.staff);
  if(z=q('[data-owner]'))return ownerForm(z.dataset.owner);
  if(z=q('[data-aopen]'))return setArchive(z.dataset.aopen,false);
  if(z=q('[data-rall]')){if(!z.dataset.c){z.dataset.c=1;z.textContent='تأكيد الاستلام';return}return receiveAll(z.dataset.rall)}
  const lm=e.target.closest('[data-lmv]');if(lm){const [k,i,d]=lm.dataset.lmv.split('|');const a2=L(k).slice(),x=+i,y=x+(+d);if(y<0||y>=a2.length)return;[a2[x],a2[y]]=[a2[y],a2[x]];A.lists[k]=a2;return commit('')}
  const lr=e.target.closest('[data-lrn]');if(lr){const [k,i]=lr.dataset.lrn.split('|');return listRenameUI(k,+i)}
  const ld=e.target.closest('[data-ldl]');if(ld){const [k,i]=ld.dataset.ldl.split('|');const x=L(k)[+i];
    if(!ld.dataset.c){ld.dataset.c=1;ld.classList.add('sure');const u=listUse(k,x);ld.textContent=u?`حذف؟ (مستخدم ${u})`:'حذف؟';setTimeout(()=>{if(ld.isConnected){delete ld.dataset.c;ld.classList.remove('sure');ld.textContent='✕'}},3000);return}
    A.lists[k]=L(k).filter((_,j)=>j!==+i);audit('حذف','القوائم',LM[k].n+': '+x);return commit('تم حذف «'+x+'»')}
  {const dd=e.target.closest('[data-dday]');if(dd){tabState.dDay=Number(dd.dataset.dday);return render()}}
  const wc=e.target.closest('[data-wh]');if(wc)return F.warehouse.edit(wc.dataset.wh);
  const wi=e.target.closest('[data-whin]');if(wi)return F.whIn.edit(wi.dataset.whin);
  const ws=e.target.closest('[data-slip]');if(ws){const [bb,dd]=ws.dataset.slip.split('|');tabState.dBr=bb;tabState.dDay=Number(dd);location.hash='#daily';return}
  const wt=e.target.closest('[data-wtab]');if(wt){tabState.wh=wt.dataset.wtab;return render()}
  const tr=e.target.closest('[data-ed]');if(tr)return openRow(tr);
  const b=e.target.closest('[data-act],[data-br],[data-dt],[data-docs],[data-set],[data-dbr],[data-dd]');if(!b)return;
  if(b.dataset.dbr){tabState.dBr=b.dataset.dbr;return render()}if(b.dataset.dd){const n=monthInfo(S).days;tabState.dDay=Math.min(n,Math.max(1,tabState.dDay+Number(b.dataset.dd)));return render()}
  if(b.dataset.br){tabState.branch=b.dataset.br;return render()}if(b.dataset.dt){tabState.debt=b.dataset.dt;return render()}if(b.dataset.docs){tabState.docs=b.dataset.docs;return render()}if(b.dataset.set){tabState.set=b.dataset.set;tabState.setPicked=true;scrollTo(0,0);return render()}
  const a=b.dataset.act;
  if(a==='addInv'){F.debtMoves.add({date:today(),kind:'فاتورة جديدة'});return}if(a==='addPayMv'){F.debtMoves.add({date:today(),kind:'سداد فاتورة سابقه'});return}
  if(a==='addPd2'){F.partnerDebts.add({branch:myBranches()[0],date:defDate()});return}
  if(a==='addStaff'){staffForm();return}if(a==='addMonthPay'){addMonthPayroll();return}
  if(a==='setBack'){tabState.setPicked=false;return render()}
  if(a==='addFund')fundForm();else if(a==='copyPay')copyPayroll();
  else if(a==='addExp')F.expenses.add({flag:'✓'});else if(a==='addWh')F.warehouse.add({day:dToday(),source:'النقد',invoices:1});else if(a==='addWhIn')F.whIn.add({day:dToday(),method:'النقد'});
  else if(a==='addPd')F.partnerDebts.add({branch:tabState.branch,date:today()});
  else if(a==='addMv')F.debtMoves.add({date:today(),kind:'فاتورة جديدة'});else if(a==='addCr')F.creditors.add({type:'مورد'});
  else if(a==='addPay')payForm();else if(a==='addPm')F.permits.add();else if(a==='addEd')F.empDocs.add();
  else if(a==='addUser')userForm();
  else if(a==='copySlip'){const t=trStr(slipText());(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('تم نسخ الملخص'),()=>{toast('تعذّر النسخ')})}
  else if(a==='delSlip'){if(!guard())return;if(!b.dataset.c){b.dataset.c=1;b.textContent='تأكيد الحذف';return}const dt=dateFromDay(tabState.dDay);A.days=A.days.filter(d=>!(d.branch===tabState.dBr&&d.date===dt));audit('حذف','اليومية',tabState.dBr+' — '+dt);commit('تم حذف اليومية','days')}
  else if(a==='xlsx')exportXlsx();else if(a==='addVat')F.vatIn.add({day:dToday()});else if(a==='vatXlsx')exportVatXlsx();
  else if(a==='pdf')exportSheet(cur());
  else if(a==='img'){xpProgress(XP_NAME[cur()]||'',' img');exportPdf(cur(),true,true).then(r=>r?xpResult(r,'img'):($('#ovl').innerHTML=''))}
  else if(a==='json'){bkMark();saveFile(`روشان-نسخة-كاملة-${todayIso()}.json`,new Blob([JSON.stringify(exportBackup())],{type:'application/json'}))}
  else if(a==='saveGen'){A.shop=$('#shop').value.trim()||A.shop;const v=$('#bzVat').value.replace(/\D/g,'');if(v&&!/^3\d{13}3$/.test(v))toast('تنبيه: الرقم الضريبي السعودي 15 رقم يبدأ وينتهي بـ 3');
    A.biz={...(A.biz||{}),vat:v,legal:($('#bzLegal')||{value:''}).value.trim(),vatFrom:($('#bzVatFrom')||{value:''}).value,crMain:($('#bzCrMain')||{value:''}).value.trim(),cr:$('#bzCr').value.trim(),rate:Number($('#bzRate').value)||15,addr:$('#bzAddr').value.trim(),phone:$('#bzPhone').value.trim()};audit('تعديل','الإعدادات','بيانات المنشأة');commit('تم الحفظ')}
  else if(a==='saveFees'){{const fv=document.getElementById('feeVat');if(fv){const was=!!(A.biz||{}).feeVat;A.biz={...(A.biz||{}),feeVat:fv.checked};if(was!==fv.checked)audit('تعديل','الإعدادات',fv.checked?'تفعيل ضريبة 15% على رسوم الشبكة':'إيقاف ضريبة رسوم الشبكة')}}A.cardFees=(A.cardFees||DEF_FEES).map(x=>({...x,pct:Number(document.querySelector(`[data-fee="${x.k}|pct"]`).value)||0,fix:Number(document.querySelector(`[data-fee="${x.k}|fix"]`).value)||0}));audit('تعديل','الإعدادات','رسوم البطاقات');commit('تم حفظ الرسوم','days')}
  else if(a==='newKey'){(async()=>{const key=rnd(4)+'-'+rnd(4)+'-'+rnd(4),ks=rnd(10);AUTH={recSalt:ks,recHash:await hash(key.replace(/-/g,''),ks)};await saveDoc('kv/auth',FB_ON?{...AUTH,lvl:'s'}:AUTH);
    $('#newKeyOut').innerHTML=`<p style="margin:14px 0 6px;font-weight:600">المفتاح الجديد — احفظه الآن:</p><div class="keybox">${esc(key)}</div>`})()}
});
view.addEventListener('keydown',e=>{if(e.key==='Enter'){const tr=e.target.closest('tr[data-ed]');if(tr)openRow(tr);const uc=e.target.closest('[data-user]');if(uc)userForm(uc.dataset.user)}});
view.addEventListener('submit',e=>{if(e.target.id==='slip'){e.preventDefault();slipSave()}const la=e.target.closest('[data-ladd]');if(la){e.preventDefault();listAdd(la.dataset.ladd,la.querySelector('input').value)}});
view.addEventListener('paste',e=>{const la=e.target.closest('[data-ladd] input');if(la){const t=(e.clipboardData||{}).getData?e.clipboardData.getData('text'):'';if(/\n/.test(t)){e.preventDefault();listAdd(la.closest('[data-ladd]').dataset.ladd,t)}}});
view.addEventListener('input',e=>{if(e.target.id==='fsRange'){applyFS(Number(e.target.value));return}if(e.target.dataset&&e.target.dataset.lsq){(tabState.lq=tabState.lq||{})[e.target.dataset.lsq]=e.target.value;return render()}if(e.target.closest('#slip')){slipCalc();return}const id=e.target.id;const m={qq:['tx','q'],qb:['tx','b'],qt:['tx','t'],qs:['tx','s'],wq:['wh','q'],ws:['wh','s']}[id];if(m){(flt[m[0]]=flt[m[0]]||{})[m[1]]=e.target.value;render()}});
view.addEventListener('change',e=>{if(e.target.id==='fsRange'){try{localStorage.setItem('roshan-fs',e.target.value)}catch(x){}return}if(e.target.id==='aqU'||e.target.id==='aqS'){(tabState.aq=tabState.aq||{})[e.target.id==='aqU'?'u':'s']=e.target.value;return render()}if(e.target.id==='dDay'){tabState.dDay=Number(e.target.value);return render()}if(e.target.closest('#slip'))return;if(e.target.id==='imp'){const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{const o=JSON.parse(t);IMPORTED=-1;importBackup(o);ensureFunds();ensureLists();audit(IMPORTED>=0?'إضافة':'استرجاع','النسخ الاحتياطي',IMPORTED>=0?'دمج ملف: '+IMPORTED+' سجل':'استرجاع نسخة');commit(IMPORTED>=0?'تمت إضافة '+IMPORTED+' سجل بدون حذف أي شي'+(IMPDUP?' · '+IMPDUP+' سجل كان رقمه مكرر وانضاف برقم جديد':''):'تم استرجاع النسخة',...DATA_KEYS)}catch(x){toast('ملف غير صالح')}})}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#ovl').innerHTML='';$('#pop').innerHTML=''}});
/* start */
setTimeout(()=>{$('#splash').hidden=true},12000);
if(FB_ON){fbStart()}
else if(window.claude&&claude.use){
  claude.use('db').then(d=>{if(d){DB=d;startDb()}else loadLocal()},()=>loadLocal());
  claude.use('downloads').then(d=>{dlNS=d},()=>{});
  claude.use('assets').then(d=>{ASSETS=d||null},()=>{});
}else loadLocal();
window.__roshanDbg=()=>({_me:()=>ME,exportPdf,qlSetup,V,PDF,pdfCss,brandIcon,brandOf,fixPartnerDup,depFind,depRows,depAll,adjRow,openSlip,L,xferForm,spOutForm,isPend,pnl,allData,cashData,walletData,spBalAll,pdBal,coLedger,dayRem,POTS,BOXES:typeof BOXES!=='undefined'?BOXES:[],boxPot:typeof boxPot==='function'?boxPot:null,recvLeft,recvLeftForm,recvEditForm,approveHandover,myWalletData,pendingCash,heldAmt,recvBlock,featOn,privacyMigrate,logout,commit,audit,setVM:v=>{VM=v;tabState.rng=null;refreshView()},me:()=>ME,U:()=>USERS,ARCH,PDF_CSS,srcAvail,RG,myBranches,spPot,salOf,PDF,ld:(s,ym)=>leaveDeduction(s,ym),A,S,R:report(S),ME,users:USERS.length,closed:isClosed,tab:tabState,VM,owner:monthOwner,render,can,whAvail,isCustody});
/* number fields: iPhone's Arabic keyboard types «٫» or «,» and Arabic digits, which a type=number field silently drops.
   Every number field becomes a decimal text field that turns those into «.» and 0-9 as you type. */
(function(){
  const fix=el=>{if(el.tagName!=='INPUT'||el.type!=='number'||el.dataset.num)return;el.dataset.num='1';el.type='text';el.setAttribute('inputmode','decimal');el.setAttribute('autocomplete','off')};
  const scan=root=>{if(root.nodeType!==1)return;if(root.tagName==='INPUT')fix(root);root.querySelectorAll&&root.querySelectorAll('input[type=number]').forEach(fix)};
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(scan))).observe(document.documentElement,{childList:true,subtree:true});
  scan(document.body||document.documentElement);
  document.addEventListener('input',e=>{const el=e.target;if(!el||!el.dataset||!el.dataset.num)return;const v=el.value;
    let n=v.replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-0x6F0)).replace(/[٫,،]/g,'.').replace(/[^\d.\-]/g,'');
    const i=n.indexOf('.');if(i>-1)n=n.slice(0,i+1)+n.slice(i+1).replace(/\./g,'');
    if(n!==v){const p=Math.max(0,(el.selectionStart||n.length)-(v.length-n.length));el.value=n;try{el.setSelectionRange(p,p)}catch(x){}}},true);
})();

/* global search: names, companies, invoice numbers, event numbers/phones, amounts — tap opens the item */
function srchItems(q){q=String(q||'').trim();if(q.length<2)return [];const qn=q.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٬]/g,''),num=/^\d+([.٫]\d+)?$/.test(qn)?Number(qn.replace('٫','.')):null;
  const has=v=>v!=null&&String(v).toLowerCase().includes(q.toLowerCase()),out=[],add=(g,t,s,a,fn)=>{if(out.length<60)out.push({g,t,s,a,fn})};
  const potL=k=>(POTS.find(p=>p[0]===k)||[0,k])[1];
  if(can('salaries')||can('payroll'))(A.staff||[]).filter(x=>has(x.name)||has(x.iqama)||has(x.phone)).forEach(x=>add('الموظفين',x.name,x.title||x.branch||'',null,()=>{location.hash='#salaries'}));
  (A.lists&&A.lists.partners||[]).filter(has).forEach(p=>add('الشركاء',p,'ديون الشريك وسداده',null,()=>{tabState.wBr='__pd';location.hash='#wallet';render()}));
  if(can('companies'))(A.companies||[]).filter(c=>has(c.name)||has(c.vatNo)||has(c.phone)).forEach(c=>add('الشركات',c.name,c.supply||'',null,()=>{tabState.co=c.id;location.hash='#costmt'}));
  if(isAdmin())(A.fixedExp||[]).filter(f=>has(f.name)).forEach(f=>add('المصروفات الثابتة',f.name,'شهري '+fm(f.amount),null,()=>fxForm(f.id)));
  if(can('deposits'))(A.deps||[]).filter(x=>has(x.no)||has('#'+x.no)||has(x.phone)||has(x.place)||has(x.name)||(num!=null&&(SPN(x.tot)===num||SPN(x.a)===num))).forEach(x=>add('المناسبات','مناسبة #'+(x.no||''),[x.ed,x.place,x.phone,x.branch].filter(Boolean).join(' · '),SPN(x.tot),()=>{location.hash='#deposits';setTimeout(()=>depForm(x.id),200)}));
  if(can('spend')||isAdmin())(A.spend||[]).filter(r=>r.dir!=='req').filter(r=>has(r.invNo)||has(r.desc)||has(r.note)||has(typeof spWho==='function'?spWho(r):'')||(num!=null&&SPN(r.amt)===num)).sort((a,b)=>String(b.date).localeCompare(a.date)).slice(0,30).forEach(r=>{
    const lbl=r.pot==='pdpay'?'سداد دين — '+(r.p||''):(spWho(r)||r.desc||'—');add('المصروفات والحركات',lbl,[r.date,potL(r.pot),r.invNo?'فاتورة '+r.invNo:''].filter(Boolean).join(' · '),SPN(r.amt),()=>{if(r.pot==='pdpay')pdPayForm(r.p,r.id);else if(r.dir==='in')spInForm(r.pot,r.id);else if(r.dir==='out')spOutForm(r.pot,null,r.id);else{tabState.sp=r.pot;location.hash='#spend'}})});
  if(can('daily')&&num!=null)(A.days||[]).filter(d=>myBranches().includes(d.branch)&&[d.cash,d.recvAmt,d.mada,d.total].some(v=>SPN(v)===num)).slice(0,10).forEach(d=>add('اليوميات','يومية '+d.date,'فرع '+d.branch,num,()=>openSlip(d.branch,Number(String(d.date).slice(8)))));
  return out}
function srchOpen(){$('#pop').innerHTML='';$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog" aria-label="بحث"><div class="grab"></div><div class="srch"><input id="srQ" type="search" placeholder="اسم، شركة، رقم فاتورة، رقم مناسبة، مبلغ…" autocomplete="off"></div><div class="srres" id="srR"><div class="mfhint">اكتب حرفين أو أكثر — يدوّر في الموظفين والشركاء والشركات والمصروفات والفواتير والمناسبات واليوميات</div></div></div></div>`;
  let L=[];const paint=()=>{L=srchItems($('#srQ').value);let g='';$('#srR').innerHTML=L.length?L.map((x,i)=>(x.g!==g?`<div class="srg">${esc(g=x.g)}</div>`:'')+`<button type="button" class="sri" data-sri="${i}"><span><b>${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}</span>${x.a!=null?`<em class="n">${fm(x.a)}</em>`:''}</button>`).join(''):($('#srQ').value.trim().length>=2?'<div class="empty">ما لقيت شي</div>':'')};
  $('#srQ').addEventListener('input',paint);setTimeout(()=>$('#srQ').focus(),50);
  $('#ov').onclick=e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}const b=e.target.closest('[data-sri]');if(!b)return;const x=L[+b.dataset.sri];$('#ovl').innerHTML='';try{x.fn()}catch(er){}}}
$('#bSrch').onclick=e=>{e.stopPropagation();srchOpen()};

/* ---- fold & show more: any card in a page folds from its title (remembered per page), long lists show 5 rows with «عرض الكل», and «طي الكل / فتح الكل» at the top ---- */
const COL_SKIP=new Set(['daily','setup','help']);
function colGet(){try{return JSON.parse(localStorage.getItem('roshan-col')||'{}')||{}}catch(e){return {}}}
function colSet(o){try{localStorage.setItem('roshan-col',JSON.stringify(o))}catch(e){}}
function colEnhance(v){const view=$('#view');if(!view||COL_SKIP.has(v))return;const st=colGet();
  const cards=[...view.querySelectorAll('.card')].filter(c=>!c.closest('form,#slip,.slip,.nocol')&&c.querySelector(':scope>header>h3')&&c.children.length>1);
  cards.forEach(c=>{const h=c.querySelector(':scope>header'),t=h.querySelector('h3').textContent.trim(),key=v+'|'+t;c.dataset.colk=key;h.classList.add('colh');
    if(!h.querySelector('.colc'))h.insertAdjacentHTML('beforeend','<span class="colc" aria-hidden="true"></span>');h.setAttribute('role','button');h.setAttribute('aria-expanded',st[key]?'false':'true');h.tabIndex=0;c.classList.toggle('col',!!st[key])});
  /* long lists */
  view.querySelectorAll('.wdays,.sprows,.spmvs,.card table tbody,.rsvlist').forEach(L=>{if(L.closest('form,#slip,.nocol'))return;const kids=[...L.children].filter(x=>!x.classList.contains('lmore'));const lim=L.tagName==='TBODY'?8:5;if(kids.length<=lim+1)return;
    const key=v+'|L|'+(L.closest('.card')?.dataset.colk||'')+'|'+kids.length,open=!!st[key];kids.forEach((k,i)=>k.classList.toggle('lhide',!open&&i>=lim));
    const btn=document.createElement(L.tagName==='TBODY'?'tr':'div');btn.className='lmore';btn.dataset.lk=key;const lab=open?'عرض أقل ⌃':`عرض الكل (${kids.length}) ⌄`;
    btn.innerHTML=L.tagName==='TBODY'?`<td colspan="20"><button type="button">${lab}</button></td>`:`<button type="button">${lab}</button>`;L.appendChild(btn)});
  /* fold all / open all */
  const ph=view.querySelector('.ph');if(ph&&cards.length>=3&&!view.querySelector('.colall')){const allC=cards.every(c=>c.classList.contains('col'));ph.insertAdjacentHTML('afterend',`<div class="colall"><button type="button" data-colall="${allC?'open':'fold'}">${allC?'⌄ فتح الكل':'⌃ طي الكل'}</button></div>`)}}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  const lm=t.closest('.lmore button');if(lm){const r=lm.closest('.lmore'),st=colGet();if(st[r.dataset.lk])delete st[r.dataset.lk];else st[r.dataset.lk]=1;colSet(st);const y=scrollY;render();scrollTo(0,y);return}
  const ca=t.closest('[data-colall]');if(ca){const st=colGet(),fold=ca.dataset.colall==='fold';document.querySelectorAll('#view .card[data-colk]').forEach(c=>{if(fold)st[c.dataset.colk]=1;else delete st[c.dataset.colk]});colSet(st);const y=scrollY;render();scrollTo(0,y);return}
  const h=t.closest('#view .card>header.colh');if(!h||t.closest('button,a,input,select,label,[data-act]'))return;const c=h.parentElement,k=c.dataset.colk,st=colGet();
  const now=!c.classList.contains('col');c.classList.toggle('col',now);h.setAttribute('aria-expanded',now?'false':'true');if(now)st[k]=1;else delete st[k];colSet(st);
  if(!now){c.classList.add('colopen');setTimeout(()=>c.classList.remove('colopen'),300)}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('#view .card>header.colh')){e.preventDefault();e.target.click()}});

/* ===== V2 layout (trial copy only: window.ROSHAN_V2) — 4 places for the owner: اليوم · الفلوس · المصروفات · التقارير ===== */
{
 window.V2T=[{k:'today',l:'الرئيسية',ic:'i-home',go:'summary',kids:[['summary','الرئيسية']]},
  {k:'money',l:'المالية',ic:'i-wallet',go:'wallet',kids:[['wallet','المحفظة'],['flow','وسائل الدفع'],['finrep','التقرير الشامل'],['boxes','الصناديق']]},
  {k:'exp',l:'المصروفات',ic:'i-spend',go:'spend',kids:[['spend','البطاقات'],['invoices','فواتير الشركات'],['companies','الشركات'],['salaries','الموظفين'],['fixedexp','الثابتة']]},
  {k:'rep',l:'التقارير',ic:'i-rp',go:'rhub',kids:[['rhub','التقارير'],['profit','الربح'],['tax','الضريبة'],['reports','كل التقارير'],['docs','الوثائق'],['more','المزيد'],['setup','الإعدادات']]}];
 window.v2Of=v=>V2T.find(t=>t.kids.some(c=>c[0]===v));
 /* the owner always lands on the home screen first */
 if(!location.hash||location.hash==='#daily'||location.hash==='#home')history.replaceState(null,'','#summary');
 V.rhub=()=>{const T=[['profit','📈','صافي الأرباح','الربح والمصروفات والتزامات الشهر'],['flow','💳','وسائل الدفع','وش دخل، وين راح، والباقي'],['finrep','🧾','التقرير الشامل','كل شي في ملف واحد'],['tax','🏛','الضريبة','المبيعات والمشتريات والإقرار'],['docs','📄','الوثائق','التصاريح ووثائق الموظفين'],['reports','🗂','كل التقارير','تصدير PDF لأي تقرير'],['pdebts','🤝','ديون الشركاء','الديون والسداد'],['more','⚙️','المزيد والإعدادات','المستخدمين، الميزات، النسخ']].filter(x=>V[x[0]]&&can(x[0]));
  return `<div class="ph"><div><h2>التقارير</h2><p>${esc(ymName(VM))} — اختر التقرير</p></div></div><div class="rhub">${T.map(([k,ic,l,s])=>`<a href="#${k}" class="rht"><span>${ic}</span><b>${l}</b><small>${s}</small></a>`).join('')}</div>`};
 const _bn=buildNav,_ht=hubTabs;
 buildNav=function(){if(!fullHome()||!isAdmin()||!fOn('v2nav'))return _bn();const v=cur(),ct=v2Of(v);const btn=t=>`<a href="#${t.go}" class="tb1 ${t===ct?'on':''}" data-tab="${t.k}"><span class="tbi"><svg class="i"><use href="#${t.ic}"/></svg><span class="bd" data-hbd="${t.k}" hidden></span></span><span>${t.l}</span></a>`;
  $('#tabbar').classList.remove('nofab');$('#tabbar').innerHTML=V2T.slice(0,2).map(btn).join('')+`<button type="button" class="fab" id="fab" aria-label="إضافة سريعة"><svg class="i"><use href="#i-plus"/></svg></button>`+V2T.slice(2).map(btn).join('')};
 hubTabs=function(v){if(!fullHome()||!isAdmin()||!fOn('v2nav'))return _ht(v);const t=v2Of(v);if(!t||t.k==='today')return '';const K=t.kids.filter(c=>V[c[0]]&&can(c[0])&&!(t.k==='rep'&&['more','setup'].includes(c[0])&&v!==c[0]));if(t.k==='rep'&&v==='rhub')return '';
  return `<nav class="v2seg" aria-label="${esc(t.l)}">${K.map(([c,n])=>`<a href="#${c}" class="${c===v?'on':''}">${n}</a>`).join('')}</nav>`};
}
{
 /* stage 2: one file per company — bills, payments and what is due */
 V.cofile=()=>{const id=tabState.cof,c=id&&coOf(id);const N=SPN;
  if(!c){const L=(A.companies||[]).map(c=>{let L0=null;try{L0=coLedger(c.id)}catch(e){}return {c,due:L0?L0.due:0,bills:billsOf(c.id).filter(r=>inRG(r.date)).length,paid:(A.spend||[]).filter(r=>r.pot==='co'&&r.dir==='out'&&r.coId===c.id&&inRG(r.paidOn||r.date)).reduce((a,r)=>a+N(r.amt),0)}}).sort((a,b)=>b.due-a.due||String(a.c.name).localeCompare(b.c.name,'ar'));
   const T=L.reduce((a,x)=>a+x.due,0);
   return `<div class="ph"><div><h2>ملفات الشركات</h2><p>${esc(ymName(VM))} — اضغط أي شركة تفتح ملفها</p></div><button class="btn sm" data-v2coadd>＋ شركة</button></div>
    <div class="v2hero"><small>المستحق على كل الشركات</small><b class="n">${fm(T)}</b><span>${L.filter(x=>x.due>0.009).length} شركة عليها فواتير</span></div>
    <div class="card"><div class="sprows">${L.map(x=>`<button type="button" class="sprow" data-cof="${esc(x.c.id)}"><span class="spt"><b>${esc(x.c.name)}</b><small>${x.c.vatNo?'ض: '+esc(x.c.vatNo):'بدون رقم ضريبي'} · ${x.bills} فاتورة هالشهر · مدفوع ${fm(x.paid)}</small></span><span class="v2due ${x.due>0.009?'bad':'ok'}">${x.due>0.009?fm(x.due):'✓'}</span></button>`).join('')||'<div class="empty">ما فيه شركات</div>'}</div></div>`}
  const LD=coLedger(c.id),B=billsOf(c.id).slice().sort((a,b)=>String(b.date).localeCompare(a.date)),P=(A.spend||[]).filter(r=>r.pot==='co'&&r.dir==='out'&&r.coId===c.id).sort((a,b)=>String(b.paidOn||b.date).localeCompare(a.paidOn||a.date));
  const tb=tabState.cofT||'b';const billT=B.reduce((a,r)=>a+N(r.amt),0),payT=P.reduce((a,r)=>a+N(r.amt),0);
  return `<a class="backm" href="#cofile" data-cofb>‹ كل الشركات</a><div class="ph"><div><h2>${esc(c.name)}</h2><p>${c.vatNo?'الرقم الضريبي '+esc(c.vatNo):'بدون رقم ضريبي'}${c.supply?' · '+esc(c.supply):''}</p></div></div>
   <div class="v2hero"><small>المستحق عليها الحين</small><b class="n">${fm(LD.due)}</b><span>فواتير ${fm(billT)} · مدفوع ${fm(payT)}</span></div>
   <div class="spacts">${canSpendAll()||isAdmin()?`<button type="button" class="btn pri" data-v2copay="${esc(c.id)}">💸 سداد</button>`:''}<button type="button" class="btn" data-v2cobill="${esc(c.id)}">🧾 فاتورة جديدة</button><button type="button" class="btn" data-staff-co="${esc(c.id)}" data-v2coed="${esc(c.id)}">✎ تعديل الشركة</button></div>
   <nav class="v2seg"><a href="#cofile" data-coft="b" class="${tb==='b'?'on':''}">الفواتير (${B.length})</a><a href="#cofile" data-coft="p" class="${tb==='p'?'on':''}">المدفوع (${P.length})</a></nav>
   <div class="card">${tb==='b'?(B.map(r=>invRow(r,LD)).join('')||'<div class="empty">ما فيه فواتير</div>'):`<div class="wdays">${P.map(r=>`<div><span><b>${fm(r.amt)} ر.س</b><small> — ${esc(dl2(r.paidOn||r.date))}${r.invNo?' · #'+esc(r.invNo):''}${isPend(r)?' · 🔒 بانتظار التحويل':''}</small></span></div>`).join('')||'<div class="empty">ما فيه مدفوعات</div>'}</div>`}</div>`};
 document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;let b;
  if(b=t.closest('[data-cof]')){e.preventDefault();tabState.cof=b.dataset.cof;tabState.cofT='b';location.hash='cofile';render();scrollTo(0,0);return}
  if(t.closest('[data-cofb]')){e.preventDefault();tabState.cof=null;render();return}
  if(b=t.closest('[data-coft]')){e.preventDefault();tabState.cofT=b.dataset.coft;render();return}
  if(b=t.closest('[data-v2copay]')){spOutForm('co',b.dataset.v2copay);return}
  if(b=t.closest('[data-v2cobill]')){billForm(null,b.dataset.v2cobill);return}
  if(b=t.closest('[data-v2coed]')){if(typeof F!=='undefined'&&F.companies&&F.companies.edit)F.companies.edit(b.dataset.v2coed);else location.hash='companies';return}
  if(t.closest('[data-v2coadd]')){location.hash='companies';return}},true);
 /* the spending group gets the company files instead of the plain list */
 {const g=V2T.find(t=>t.k==='exp');g.kids=g.kids.map(c=>c[0]==='companies'?['cofile','الشركات']:c)}
 /* stage 3: every money page starts with what is available now, per source */
 const _ht2=hubTabs;hubTabs=function(v){const h=_ht2(v);const t=v2Of(v);if(!t||t.k!=='money'||!fullHome()||!isAdmin()||!fOn('v2nav'))return h;
  const av=srcAvail(),S=spSplitSrcs().map(([k,l])=>[l.replace('تحويل ','').replace('البنك ',''),SPN(av[k])]).filter(x=>window.ROSHAN_STK3||Math.abs(x[1])>0.009),T=S.reduce((a,x)=>a+x[1],0);
  if(typeof accOn==='function'&&accOn())return h+accHtml(S,T);
  return h+`<div class="v2hero v2av"><small>المتاح الآن في المالية</small><b class="n">${fm(T)}</b><div class="v2src">${S.map(([l,v])=>`<span>${esc(l)}<b class="n">${fm(v)}</b></span>`).join('')}</div></div>`};
 document.body.classList.add('v2')}
