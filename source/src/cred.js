/* ================= companies & suppliers: cards + statement ================= */
const KIND_LBL={'فاتورة جديدة':['فاتورة شراء','🧾',1],'رجيع فاتورة':['مرتجع من فاتورة','↩',-1],'سداد فاتورة سابقه':['سداد','💵',-1],'رجيع بعد سداد':['مرتجع بعد السداد — يُخصم من المديونية','🔁',-1]};
V.debts=()=>tabState.cred&&S.creditors.some(c=>c.name===tabState.cred)?credStatement(tabState.cred):credList();
function credList(){
  const C=S.creditors.map(c=>({...creditor(S,c),id:c.id}));const sm=k=>C.reduce((s,c)=>s+c[k],0);const q=(tabState.credQ||'').trim(),f=tabState.credF||'open';
  const paidM=S.debtMoves.filter(m=>m.kind==='سداد فاتورة سابقه').reduce((a,m)=>a+(+m.amount||0),0);
  let L2=C.filter(c=>!q||String(c.name).includes(q));
  L2=f==='open'?L2.filter(c=>c.left>0):f==='late'?L2.filter(c=>c.status==='متأخر'||c.status==='قريب الاستحقاق'):f==='closed'?L2.filter(c=>c.left<=0):L2;
  L2.sort((a,b)=>b.left-a.left);
  const last=n=>(S.debtMovesAll||S.debtMoves).filter(m=>m.creditor===n).sort((a,b)=>String(b.date).localeCompare(a.date))[0];
  const st=s=>tag(s,s==='متأخر'?'bad':s==='قريب الاستحقاق'?'warn':s==='مغلق'?'ok':s==='سداد زائد'?'warn':'p');
  return `<div class="ph"><div><h2>الشركات والموردين</h2><p>اضغط على أي شركة لكشف حسابها وإضافة فاتورة أو مرتجع أو سداد.</p></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="addCr"><svg class="i"><use href="#i-plus"/></svg>شركة جديدة</button><button class="btn" data-dt2="moves">كل الحركات</button></div></div>
  ${tabState.debt==='moves'?`<div class="card"><header><h3>سجل حركات ${esc(mName())}</h3><button class="btn sm" data-dt2="list">رجوع للشركات</button></header>${credMovesTable()}</div>`:`
  <div class="kpis">${kpi('المتبقي للشركات',sm('left'),C.filter(c=>c.left>0).length+' شركة عليها رصيد','main')}${kpi('مسدد في '+mName(),paidM)}${kpi('متأخرة أو قريبة',C.filter(c=>c.status==='متأخر'||c.status==='قريب الاستحقاق').length,'',C.some(c=>c.status==='متأخر')?'bad':'')}</div>
  <div class="cbar"><input type="search" id="credQ" placeholder="ابحث باسم الشركة…" value="${esc(q)}" aria-label="بحث"><div class="fper" role="group">${[['open','عليها رصيد'],['late','متأخرة'],['closed','مغلقة'],['all','الكل']].map(([k,l])=>`<button type="button" data-credf="${k}" aria-pressed="${f===k}">${l}</button>`).join('')}</div></div>
  ${L2.length?`<div class="crg">${L2.map(c=>{const lm=last(c.name);const pct=c.commit?Math.min(100,c.paid/c.commit*100):100;return `<button type="button" class="crc" data-cred="${esc(c.name)}">
     <div class="crh"><span class="oav">${esc(String(c.name).trim().slice(0,2))}</span><span><b>${esc(c.name)}</b><small>${esc(c.type||'')}</small></span>${st(c.status)}</div>
     <div class="crb"><span>المتبقي</span><b class="n ${c.left>0?'':'good'}">${fm(c.left)}</b></div><div class="bar"><i style="width:${pct}%"></i></div>
     <small class="crf">مسدد ${fm(c.paid)} من ${fm(c.commit)}${lm?' · آخر حركة '+esc(String(lm.date).slice(5).split('-').reverse().join('/'))+' '+esc((KIND_LBL[lm.kind]||[lm.kind])[0]):''}</small></button>`}).join('')}</div>`:'<div class="empty card">ما فيه شركات بهالفلتر</div>'}`}`;
}
function credMovesTable(){const mv=S.debtMoves.slice().sort((a,b)=>String(b.date).localeCompare(a.date));
  return table([{h:'التاريخ',v:r=>r.date},{h:'الشركة',v:r=>r.creditor},{h:'النوع',v:r=>(KIND_LBL[r.kind]||[r.kind])[0]},{h:'المبلغ',v:r=>r.amount,n:1},{h:'الضريبة',v:r=>r.vatAmt||'',n:1},{h:'رقم الفاتورة',v:r=>r.invNo||r.invoice||''},{h:'مصدر الدفع',v:r=>r.source?payLabel(r.source):''}],mv,{key:'debtMoves'})}
function credStatement(name){
  const c0=S.creditors.find(c=>c.name===name),c=creditor(S,c0);const mv=(S.debtMovesAll||S.debtMoves).filter(m=>m.creditor===name).sort((a,b)=>String(a.date).localeCompare(b.date));
  let bal=+c0.opening||0;const rows=mv.map(m=>{const k=KIND_LBL[m.kind]||[m.kind,'•',0];bal+=k[2]*(+m.amount||0);return {...m,lbl:k[0],ic:k[1],sign:k[2],bal}});
  const s=k=>mv.filter(m=>m.kind===k).reduce((a,m)=>a+(+m.amount||0),0);
  const act=(k,l,ic,cls='')=>`<button type="button" class="cra ${cls}" data-cact="${k}"><span>${ic}</span>${l}</button>`;
  return `<div class="crst"><div style="display:flex;justify-content:space-between;gap:8px"><button type="button" class="btn sm" data-credback>‹ كل الشركات</button><button type="button" class="btn sm" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>كشف حساب PDF</button></div>
   <div class="crhero"><div class="crh"><span class="oav">${esc(name.trim().slice(0,2))}</span><span><b>${esc(name)}</b><small>${esc(c0.type||'')}${c0.due?' · الاستحقاق '+esc(c0.due):''}</small></span><button type="button" class="btn sm" data-ed="creditors" data-id="${esc(c0.id)}" data-credit-edit>تعديل</button></div>
    <div class="crbal"><span>المتبقي عليكم</span><b class="n ${c.left>0?'bad':'good'}">${fm(c.left)}</b><small>${esc(c.status)}</small></div>
    <div class="crmini"><span>افتتاحي<b class="n">${fm(+c0.opening||0)}</b></span><span>فواتير<b class="n">${fm(s('فاتورة جديدة'))}</b></span><span>مرتجعات<b class="n">${fm(s('رجيع فاتورة')+s('رجيع بعد سداد'))}</b></span><span>مسدد<b class="n">${fm(s('سداد فاتورة سابقه'))}</b></span></div></div>
   <div class="cracts">${act('فاتورة جديدة','فاتورة جديدة','🧾','pri')}${act('سداد فاتورة سابقه','سداد','💵','ok')}${act('رجيع فاتورة','مرتجع','↩')}${act('رجيع بعد سداد','مرتجع يُخصم من المديونية','🔁')}</div>
   <p class="fnote">«مرتجع يُخصم من المديونية»: لما ترجعون صنف دفعتوا قيمته، والمبلغ يبقى عندهم وتاخذون به بضاعة ثانية — ينخصم من رصيدكم.</p>
   <div class="card"><header><h3>كشف الحساب</h3><small>${mv.length} حركة</small></header>
    <div class="led"><div class="lr op"><span>الرصيد الافتتاحي</span><b class="n">${fm(+c0.opening||0)}</b><b class="n">${fm(+c0.opening||0)}</b></div>
    ${rows.map(r=>`<button type="button" class="lr" data-ed="debtMoves" data-id="${esc(r.id)}"><span><i>${r.ic}</i>${esc(r.lbl)}<small>${esc(r.date)}${r.invNo||r.invoice?' · فاتورة '+esc(r.invNo||r.invoice):''}${r.vatAmt?' · ضريبة '+fm(r.vatAmt):''}${r.source?' · '+esc(payLabel(r.source)):''}</small></span><b class="n ${r.sign>0?'':'good'}">${r.sign>0?'+':'−'}${fm(+r.amount||0)}</b><b class="n">${fm(r.bal)}</b></button>`).join('')||'<div class="empty">ما فيه حركات</div>'}</div></div></div>`;
}
document.addEventListener('click',e=>{
  const c=e.target.closest('[data-cred]');if(c){tabState.cred=c.dataset.cred;render();scrollTo(0,0);return}
  if(e.target.closest('[data-credback]')){tabState.cred=null;render();return}
  const f=e.target.closest('[data-credf]');if(f){tabState.credF=f.dataset.credf;render();return}
  const d=e.target.closest('[data-dt2]');if(d){tabState.debt=d.dataset.dt2==='moves'?'moves':'creditors';tabState.cred=null;render();return}
  const a=e.target.closest('[data-cact]');if(a){F.debtMoves.add({date:today(),kind:a.dataset.cact,creditor:tabState.cred,...(a.dataset.cact==='سداد فاتورة سابقه'?{flag:'✓'}:{})});return}
  const ce=e.target.closest('[data-credit-edit]');if(ce){e.stopPropagation();F.creditors.edit(ce.dataset.id)}
},true);
document.addEventListener('input',e=>{if(e.target.id==='credQ'){tabState.credQ=e.target.value;render()}});

{const base=PDF.debts;PDF.debts=()=>{const name=tabState.cred;if(!name||!S.creditors.some(c=>c.name===name))return base();
  const c0=S.creditors.find(c=>c.name===name),c=creditor(S,c0);const mv=(S.debtMovesAll||S.debtMoves).filter(m=>m.creditor===name).sort((a,b)=>String(a.date).localeCompare(b.date));
  let bal=+c0.opening||0;const rows=mv.map(m=>{const k=KIND_LBL[m.kind]||[m.kind,'',0];bal+=k[2]*(+m.amount||0);return {d:m.date,k:k[0],inv:m.invNo||m.invoice||'',dr:k[2]>0?+m.amount||0:'',cr:k[2]<0?+m.amount||0:'',vat:m.vatAmt||'',bal}});
  return {name:'كشف-حساب-'+name,html:pdfHead('كشف حساب '+name,'حتى نهاية '+mName(),['المتبقي',fm(c.left)+' ر.س'])+
   pk([['الرصيد الافتتاحي',+c0.opening||0],['الفواتير',rows.reduce((a,r)=>a+(+r.dr||0),0)],['المرتجعات والسداد',rows.reduce((a,r)=>a+(+r.cr||0),0)],['المتبقي',c.left]])+
   ptable([{h:'التاريخ',v:r=>r.d},{h:'البيان',v:r=>r.k},{h:'رقم الفاتورة',v:r=>r.inv},{h:'مدين (فاتورة)',v:r=>r.dr,n:1},{h:'دائن (مرتجع/سداد)',v:r=>r.cr,n:1},{h:'الضريبة',v:r=>r.vat,n:1},{h:'الرصيد',v:r=>r.bal,n:1}],[{d:'',k:'الرصيد الافتتاحي',inv:'',dr:'',cr:'',vat:'',bal:+c0.opening||0},...rows])+pfoot()}}}
