/* ================= السيارات: vehicles and the expiry of their papers ================= */
const CARF=[['regEnd','الاستمارة'],['insEnd','التأمين'],['inspEnd','الفحص الدوري'],['opEnd','بطاقة التشغيل'],['licEnd','رخصة السائق']];
const carOf=id=>(A.cars||[]).find(c=>c.id===id);
function carDocs(c){return CARF.map(([k,l])=>{const d=docStatus(c[k]);return d.days==null?null:{k,l,date:c[k],days:d.days}}).filter(Boolean)}
const carWorst=c=>carDocs(c).reduce((m,d)=>Math.min(m,d.days),Infinity);
function carForm(id){if(!isAdmin())return;const r=id?carOf(id):null;
  openForm({title:r?'تعديل سيارة':'سيارة جديدة',row:r?{...r}:{},fields:[
    {k:'plate',l:'رقم اللوحة',t:'text',req:1},{k:'model',l:'النوع / الموديل',t:'text',req:1,list:()=>['تويوتا هايلكس','هيونداي H1','نيسان أورفان','إيسوزو']},{k:'year',l:'سنة الصنع',t:'num',blank:1},
    {k:'color',l:'اللون',t:'text'},{k:'use',l:'الاستخدام',t:'seg',w:1,o:()=>[['توصيل','توصيل'],['نقل بضاعة','نقل بضاعة'],['إداري','إداري'],['أخرى','أخرى']]},
    {k:'branch',l:'الفرع',t:'sel',o:()=>['',...myBranches()]},{k:'driver',l:'السائق',t:'sel',o:()=>['',...(A.staff||[]).filter(isWorking).map(s=>s.name)]},
    {k:'chassis',l:'رقم الهيكل',t:'text'},{k:'serial',l:'الرقم التسلسلي',t:'text'},
    ...CARF.map(([k,l])=>({k,l:'انتهاء '+l,t:'date'})),
    {k:'insCo',l:'شركة التأمين',t:'text'},{k:'km',l:'آخر قراءة عداد (كم)',t:'num',blank:1},{k:'oilKm',l:'تغيير الزيت القادم عند (كم)',t:'num',blank:1},{k:'note',l:'ملاحظة',t:'text',w:1}],
   onSave:o=>{A.cars=A.cars||[];if(r){Object.assign(r,o);audit('تعديل','السيارات',o.plate)}else{A.cars.push({...o,id:uid('car')});audit('إضافة','السيارات',o.plate)}commit('تم الحفظ','cars')},
   onDel:r&&canDel()?()=>{A.cars=A.cars.filter(x=>x.id!==id);audit('حذف','السيارات',r.plate);commit('تم الحذف','cars')}:null})}
V.cars=()=>{const L0=(A.cars||[]).slice().sort((a,b)=>carWorst(a)-carWorst(b));const all=L0.flatMap(carDocs);const ex=all.filter(d=>d.days<0).length,soon=all.filter(d=>d.days>=0&&d.days<=60).length;
  return `<div class="ph"><div><h2>السيارات</h2><p>متابعة أوراق السيارات — التنبيه قبل الانتهاء بـ 60 يوم.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button><button class="btn pri" data-car=""><svg class="i"><use href="#i-plus"/></svg>سيارة جديدة</button></div></div>
  <div class="smtiles cart"><div class="smt"><span class="smti">🚗</span><small>السيارات</small><b class="n">${L0.length}</b></div><div class="smt ${ex?'bad':''}"><span class="smti">⛔</span><small>أوراق منتهية</small><b class="n">${ex}</b></div><div class="smt ${soon?'warn':''}"><span class="smti">⏳</span><small>تنتهي قريب</small><b class="n">${soon}</b></div></div>
  <div class="salgrid">${L0.map(c=>{const dc=carDocs(c),miss=CARF.filter(([k])=>!c[k]);return `<button type="button" class="card salc carc" data-car="${esc(c.id)}"><div class="salh"><span class="oav">🚗</span><span class="spt"><b><span class="plate">${esc(c.plate)}</span> ${esc(c.model||'')}${c.year?' '+esc(c.year):''}</b><small>${esc([c.use,c.branch?'فرع '+c.branch:'',c.driver?'السائق: '+c.driver:''].filter(Boolean).join(' · '))}</small></span></div>
    <div class="saldocs">${dc.map(d=>`<span class="${d.days<0?'bad':d.days<=60?'warn':'ok'}">${esc(d.l)}: ${d.days<0?'منتهية منذ '+(-d.days)+' يوم':d.days<=60?'باقي '+d.days+' يوم':'سارية حتى '+esc(d.date)}</span>`).join('')}${miss.length?`<span>ناقص: ${miss.map(m=>esc(m[1])).join('، ')}</span>`:''}</div>
    ${c.oilKm&&c.km?`<small class="carkm">العداد ${fm(c.km)} كم · تغيير الزيت عند ${fm(c.oilKm)} كم${SPN(c.oilKm)-SPN(c.km)<=500?' — قرّب ⚠️':''}</small>`:''}</button>`}).join('')||'<div class="empty card">ما فيه سيارات بعد — أضف أول سيارة</div>'}</div>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-car]');if(b){carForm(b.dataset.car||null)}});
PDF.cars=()=>{const L0=(A.cars||[]).slice().sort((a,b)=>carWorst(a)-carWorst(b));const st=(c,k)=>{if(!c[k])return '';const d=docStatus(c[k]);return c[k]+(d.days<0?' (منتهية)':d.days<=60?' ('+d.days+' يوم)':'')};
  const docs=L0.flatMap(c=>carDocs(c).filter(d=>d.days<=60).map(d=>({c,d}))).sort((a,b)=>a.d.days-b.d.days);
  return {name:'السيارات-'+todayIso(),html:pdfHead('السيارات ومتابعة الأوراق',null,['عدد السيارات',String(L0.length)])+pk([['السيارات',L0.length],['أوراق منتهية',docs.filter(x=>x.d.days<0).length],['تنتهي خلال 60 يوم',docs.filter(x=>x.d.days>=0).length]])+
   '<h2 data-b>السيارات</h2>'+ptable([{h:'اللوحة',v:c=>c.plate},{h:'النوع',v:c=>c.model},{h:'السنة',v:c=>c.year},{h:'الفرع',v:c=>c.branch},{h:'السائق',v:c=>c.driver},...CARF.map(([k,l])=>({h:l,v:c=>st(c,k)}))],L0)+
   '<h2 data-b>أوراق منتهية أو قريبة الانتهاء</h2>'+ptable([{h:'اللوحة',v:x=>x.c.plate},{h:'الورقة',v:x=>x.d.l},{h:'تاريخ الانتهاء',v:x=>x.d.date},{h:'الحالة',v:x=>x.d.days<0?'منتهية منذ '+(-x.d.days)+' يوم':'باقي '+x.d.days+' يوم'}],docs)+pfoot()}};
