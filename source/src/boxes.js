/* ================= الصناديق: crisis / eid / season — fed by linked fixed expenses, spent from directly ================= */
const BOXES=[['crisis','صندوق الأزمات','🛟','bx1'],['eid','صندوق الأعياد','🎉','bx2'],['season','صندوق الموسم','🌙','bx3']];
const bxOf=k=>BOXES.find(b=>b[0]===k);
const bxFund=r=>r.fund!==undefined?r.fund:((fxOf(r.fxId)||{}).fund||null);
function bxMoves(k,when){const R=RG();const ok=d=>when==='cur'?d>=R.from&&d<=R.to:d<R.from;
  const ins=(A.spend||[]).filter(r=>r.pot==='fixed'&&r.dir==='out'&&bxFund(r)===k&&ok(String(r.date))).map(r=>({id:r.id,date:r.date,dir:'in',amt:SPN(r.amt),auto:1,src:(fxOf(r.fxId)||{}).name||'مصروف ثابت',by:r.by,note:r.note}));
  const outs=(A.spend||[]).filter(r=>r.pot==='box:'+k&&ok(String(r.date)));
  return [...ins,...outs].sort((a,b)=>String(b.date).localeCompare(a.date)||String(b.at||'').localeCompare(a.at||''))}
function bxData(k){const cur=bxMoves(k,'cur'),old=bxMoves(k,'old');const S0=(a,d)=>a.filter(r=>r.dir===d).reduce((s,r)=>s+SPN(r.amt),0);
  const open=r2s(S0(old,'in')-S0(old,'out')),inn=S0(cur,'in'),out=S0(cur,'out');return {open,inn,out,rem:r2s(open+inn-out),moves:cur,links:(A.fixedExp||[]).filter(f=>f.fund===k)}}
V.boxes=()=>{const sel=tabState.bx;if(sel&&bxOf(sel))return bxDetail(sel);
  return `<div class="ph"><div><h2>الصناديق</h2><p>${esc(RG().label)} — الإيراد يجي من المصروفات الثابتة المربوطة بكل صندوق.</p></div></div>${rgChip()}
  <div class="wlist">${BOXES.map(([k,l,ic,c])=>{const d=bxData(k);return `<button type="button" class="wcard ${c}" data-bx="${k}">
    <div class="wtop"><span>الصناديق</span><span class="spxw"><span class="spx" data-bxx="${k}" role="button" aria-label="تصدير ${l}"><svg class="i"><use href="#i-dl"/></svg></span><span class="wic2">${ic}</span></span></div><b class="wname">${l}</b>
    <div class="wbal"><small>الرصيد</small>${cur$(d.rem)}<small>${d.links.length?'من '+d.links.map(f=>esc(f.name)).join(' + '):'ما فيه مصروف ثابت مربوط بعد'}${d.open?' · رصيد سابق '+fm(d.open):''}</small></div>
    <div class="wmini"><span>الإيراد<b class="n">${fm(d.inn)}</b></span><span>المصروف<b class="n">${fm(d.out)}</b></span><span>الرصيد<b class="n">${fm(d.rem)}</b></span></div></button>`}).join('')}</div>`};
function bxDetail(k){const B=bxOf(k),d=bxData(k);
  return `<div style="display:flex;justify-content:space-between;gap:8px"><button type="button" class="btn sm" data-bxback>‹ الصناديق</button><button type="button" class="btn sm pri" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير تقرير الصندوق</button></div>${rgChip()}
   <div class="wcard ${B[3]} big"><div class="wtop"><span>${B[1]}</span><span class="wic2">${B[2]}</span></div><div class="wbal"><small>الرصيد</small>${cur$(d.rem)}${d.open?`<small>رصيد سابق ${fm(d.open)} ر.س</small>`:''}</div>
    <div class="sptrip"><span><small>الإيراد</small><b class="n">${fm(d.inn)}</b></span><span><small>المصروف</small><b class="n">${fm(d.out)}</b></span><span><small>الرصيد</small><b class="n">${fm(d.rem)}</b></span></div></div>
   ${canEd('boxes')?`<div class="spacts"><button type="button" class="btn pri" data-bxout="${k}">− صرف من الصندوق</button></div>`:''}
   <div class="card"><header><h3>مصادر الإيراد</h3><a class="btn sm" href="#fixedexp">المصروفات الثابتة</a></header><div class="sprows">${d.links.map(f=>`<div class="sprow"><span class="spt"><b>${esc(f.name)}</b><small>${fm(f.amount)} ر.س شهرياً — يدخل الصندوق لما تسدده من بطاقة المصروفات الثابتة</small></span></div>`).join('')||'<div class="empty">اربط مصروف ثابت بهالصندوق من المزيد ← المصروفات الثابتة ← "يحوّل إلى صندوق"</div>'}</div></div>
   <div class="card"><header><h3>الحركات</h3><small>${d.moves.length} حركة</small></header><div class="spmvs">${d.moves.map(r=>{const out=r.dir==='out',ed=out&&(canEd('boxes')||r.by===ME.username);
     return `<${ed?'button type="button"':'div'} class="spmv ${out?'out':'in'}" ${ed?`data-bxe="${esc(r.id)}"`:''}><span class="spic">${out?'−':'+'}</span><span class="spt"><b>${esc(out?[r.desc,r.invNo?'فاتورة '+r.invNo:''].filter(Boolean).join(' · '):'من '+r.src)}</b><small>${esc(dl2(r.date))}${r.note?' · '+esc(r.note):''}${r.by?' · '+esc(nameOf(r.by)):''}</small></span><b class="n">${fm(r.amt)}</b></${ed?'button':'div'}>`}).join('')||'<div class="empty">ما فيه حركات في هالفترة</div>'}</div></div>`}
function bxOutForm(k,id){if(!canEd('boxes'))return;const r=id?(A.spend||[]).find(x=>x.id===id):null;if(r)k=r.pot.slice(4);const B=bxOf(k);const old=r?SPN(r.amt):0;
  const bal=()=>{const all=(A.spend||[]);const end=RG().to;const inn=all.filter(x=>x.pot==='fixed'&&x.dir==='out'&&bxFund(x)===k&&String(x.date)<=end).reduce((a,x)=>a+SPN(x.amt),0);
    const out=all.filter(x=>x.pot==='box:'+k&&String(x.date)<=end).reduce((a,x)=>a+SPN(x.amt),0);return r2s(inn-out+old)};
  openForm({title:(r?'تعديل صرف — ':'صرف من ')+B[1],row:r?{...r}:{date:defDate()},hint:`الرصيد المتاح: <b class="n">${fm(bal())}</b> ر.س`,fields:[
    {k:'desc',l:'وين صرفته (البيان)',t:'text',req:1,w:1},{k:'amt',l:'المبلغ',t:'num',req:1,valid:v=>SPN(v)<=0?'اكتب المبلغ':SPN(v)>bal()+0.001?`المبلغ غير متوفر — رصيد الصندوق ${fm(bal())} ر.س بس`:''},
    {k:'invNo',l:'رقم الفاتورة / المرجع',t:'text'},{k:'date',l:'التاريخ',t:'date',req:1},{k:'note',l:'ملاحظة',t:'text',w:1}],
   onSave:o=>{if(r){Object.assign(r,o,{edited:ME.username});audit('تعديل','الصناديق',B[1]+' '+fm(o.amt))}else{A.spend.push({...o,id:uid('bx'),pot:'box:'+k,dir:'out',by:ME.username,at:new Date().toISOString()});audit('إضافة','الصناديق',B[1]+' صرف '+fm(o.amt))}commit('تم الحفظ','spend')},
   onDel:r&&canDel()?()=>{A.spend=A.spend.filter(x=>x.id!==r.id);audit('حذف','الصناديق',B[1]+' '+fm(r.amt));commit('تم الحذف','spend')}:null})}
document.addEventListener('click',e=>{const t=e.target;let b;
  if(b=t.closest('[data-bxx]')){e.stopPropagation();tabState.bx=b.dataset.bxx;render();scrollTo(0,0);exportSheet('boxes');return}
  if(b=t.closest('[data-bx]')){tabState.bx=b.dataset.bx;render();scrollTo(0,0);return}
  if(t.closest('[data-bxback]')){tabState.bx=null;render();return}
  if(b=t.closest('[data-bxout]')){bxOutForm(b.dataset.bxout);return}
  if(b=t.closest('[data-bxe]')){bxOutForm(null,b.dataset.bxe);return}});
PDF.boxes=()=>{const R=RG(),sel=tabState.bx;
  if(!sel||!bxOf(sel)){const rows=BOXES.map(([k,l])=>({l,...bxData(k)}));const T=f=>rows.reduce((a,r)=>a+r[f],0);
    return {name:'الصناديق-'+R.from,html:pdfHead('الصناديق — '+R.label,null,['إجمالي الأرصدة',fm(T('rem'))+' ر.س'])+pk([['الإيراد',T('inn')],['المصروف',T('out')],['الأرصدة',T('rem')]])+
     ptable([{h:'الصندوق',v:r=>r.l},{h:'رصيد سابق',v:r=>r.open,n:1},{h:'الإيراد',v:r=>r.inn,n:1},{h:'المصروف',v:r=>r.out,n:1},{h:'الرصيد',v:r=>r.rem,n:1},{h:'مصادر الإيراد',v:r=>r.links.map(f=>f.name).join(' + ')}],rows,['الإجمالي',T('open'),T('inn'),T('out'),T('rem'),''])+pfoot()}}
  const B=bxOf(sel),d=bxData(sel);let bal=d.open;const mv=d.moves.slice().reverse().map(r=>{bal+=(r.dir==='in'?1:-1)*SPN(r.amt);return {...r,bal:r2s(bal)}});
  return {name:B[1].replace(/\s/g,'-')+'-'+R.from,html:pdfHead(B[1]+' — '+R.label,null,['الرصيد',fm(d.rem)+' ر.س'])+pk([['رصيد سابق',d.open],['الإيراد',d.inn],['المصروف',d.out],['الرصيد',d.rem]])+
   '<h2 data-b>مصادر الإيراد</h2>'+ptable([{h:'المصروف الثابت',v:f=>f.name},{h:'المبلغ الشهري',v:f=>SPN(f.amount),n:1}],d.links)+
   '<h2 data-b>الحركات</h2>'+ptable([{h:'التاريخ',v:r=>r.date},{h:'النوع',v:r=>r.dir==='in'?'إيراد':'صرف'},{h:'البيان',v:r=>r.dir==='in'?'من '+r.src:r.desc},{h:'رقم الفاتورة',v:r=>r.invNo},{h:'إيراد',v:r=>r.dir==='in'?r.amt:0,n:1},{h:'صرف',v:r=>r.dir==='out'?r.amt:0,n:1},{h:'الرصيد',v:r=>r.bal,n:1},{h:'بواسطة',v:r=>r.by?nameOf(r.by):''},{h:'ملاحظة',v:r=>r.note}],mv,['الإجمالي','','','',d.inn,d.out,d.rem,'',''])+
   '<div class="sg" data-b><div>المسؤول</div><div>المدير</div></div>'+pfoot()}};
