/* ================= المحفظة المالية: one revenue wallet per sales branch ================= */
const WSRCF=()=>{const a=WSRC(),ks=gfP(a.map(x=>x[0]));return a.filter(x=>ks.includes(x[0]))};
const WSRC=()=>[['cash','النقد','💵'],...(L('bankAccounts').length?L('bankAccounts'):BANK_SRC).map(b=>['bank:'+b,'البنك '+diffLabel('bank:'+b),'🏦']),['mada','مدى','💳'],['madaDriver','مدى سايق','🛵']];
function walletData(br,raw){const days=(A.days||[]).filter(d=>d.branch===br&&inRG(d.date)).map(d=>({d,r:adjRow(d)}));const src=raw?WSRC():WSRCF();const tot={};src.forEach(([k])=>tot[k]=0);
  const N=x=>Number(x)||0;const val=(r,k)=>k==='cash'?N(r.cash):k==='mada'?N(r.mada):k==='madaDriver'?N(r.madaDriver):N((r.bank||{})[k.slice(5)]);
  days.forEach(({r})=>src.forEach(([k])=>tot[k]+=val(r,k)));const all=Object.values(tot).reduce((a,b)=>a+b,0);
  const fees=days.reduce((a,{d})=>a+cardFees({cardFees:A.cardFees||[]},d,N(d.mada)+N(d.madaDriver)),0);
  return {src,tot,all,days,val,fees,n:days.length}}
V.wallet=()=>{
  const brs=gfB(myBranches().filter(b=>salesBranches(S).includes(b)));const sel=tabState.wBr;
  if(sel==='__cash')return cashDetail(brs);
  if(sel==='__pd')return pdDetail(brs);
  if(sel==='__all'&&brs.length>1)return allDetail(brs);
  if(sel&&brs.includes(sel))return walletDetail(sel);
  return `<div class="ph"><div><h2>المحفظة المالية</h2><p>إيرادات ${esc(RG().label)} لكل فرع — اضغط على المحفظة لتفاصيلها.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">${can('profit')?`<a class="btn pri" href="#flow">📊 تقرير وسائل الدفع</a>`:''}${brs.length>1?`<button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تقرير الفروع مجمّعة</button>`:''}</div></div>${rgChip()}
   ${brs.length>1?walletTotal(brs):''}
   <div class="wlist">${brs.map((b,i)=>{const w=walletData(b);return `<button type="button" class="wcard w${i%3}" data-wbr="${esc(b)}">
     <div class="wtop"><span>المحفظة المالية</span><svg class="i"><use href="#i-wallet"/></svg></div><b class="wname">فرع ${esc(b)}</b>
     <div class="wbal"><small>إيرادات ${esc(RG().label)}</small><b class="n">${fm(w.all)}<small class="cur">ر.س</small></b><small>${w.n} يومية</small></div>
     <div class="wmini">${w.src.map(([k,l])=>`<span>${esc(l.replace('البنك ',''))}<b class="n">${fm(w.tot[k])}</b></span>`).join('')}</div></button>`}).join('')||'<div class="empty card">ما فيه فروع مبيعات</div>'}</div>${WSRCF().some(x=>x[0]==='cash')?cashWallet(brs):''}${typeof depWalletCard==='function'?depWalletCard(brs):''}`;
};
function cashData(brs){const inM=r=>inRG(r.date);const ds=A.days.filter(r=>inM(r)&&brs.includes(r.branch));
  const by={};brs.forEach(b=>by[b]={got:0,pend:0,hand:0,n:0,diff:0});
  ds.forEach(r=>{const x=by[r.branch],rem=dayRem(r);if(r.received){const a=r.recvAmt!=null?+r.recvAmt:rem;x.got+=a;x.n++;const lf=recvLeft(r);if(lf>0){x.pend+=lf;if(r.handedBy)x.hand+=lf}else x.diff+=+r.recvDiff||0}else if(rem>0){x.pend+=rem;if(r.handedBy)x.hand+=rem}});
  const T=k=>brs.reduce((a,b)=>a+by[b][k],0);const sp=(A.spend||[]).filter(r=>r.dir==='in'&&wSrc(r)==='cash'&&inM(r)).reduce((a,r)=>a+(Number(r.amt)||0),0);const pp=(A.spend||[]).filter(r=>r.pot==='pdpay'&&r.src==='cash'&&inM(r));const pdc=pp.reduce((a,r)=>a+(Number(r.amt)||0),0);return {by,got:T('got')+pdc,brGot:T('got'),pdc,pp,pend:T('pend'),hand:T('hand'),n:T('n'),ds,sp}}
function cashWallet(brs){const c=cashData(brs);
  return `<button type="button" class="wcard wcash" data-wbr="__cash"><div class="wtop"><span>محفظة النقد المستلم</span><span class="wic2">💵</span></div>
   <div class="wbal"><small>المحصّل في ${esc(RG().label)}</small><b class="n">${fm(c.got)}<small class="cur">ر.س</small></b><small>${c.n} استلام${c.pend?' · باقي في الفروع '+fm(c.pend)+' ر.س':' · كل النقد مستلم ✓'}</small>${c.pdc?`<small>منها سداد ديون شركاء ${fm(c.pdc)} ر.س</small>`:''}${c.sp?`<small>صُرف للمصروفات ${fm(c.sp)} · المتبقي ${fm(c.got-c.sp)} ر.س</small>`:''}</div>
   <div class="wmini">${brs.map(b=>`<span>${esc(b)}<b class="n">${fm(c.by[b].got)}</b>${c.by[b].pend?`<i>باقي ${fm(c.by[b].pend)}</i>`:''}</span>`).join('')}</div></button>`}
function cashDetail(brs){const c=cashData(brs);const dl=d=>{const x=new Date(d+'T00:00');return WD[x.getDay()]+' '+x.getDate()+' '+MONTHS[x.getMonth()]};
  const got=c.ds.filter(r=>r.received).sort((a,b)=>String(b.receivedAt||b.date).localeCompare(a.receivedAt||a.date));const pend=c.ds.filter(r=>!r.received&&dayRem(r)>0).sort((a,b)=>String(a.date).localeCompare(b.date));
  return `<div style="display:flex;justify-content:space-between;gap:8px"><button type="button" class="btn sm" data-wback>‹ المحافظ</button><button type="button" class="btn sm" data-follow="rc">استلام المبالغ</button></div>${rgChip()}
   <div class="wcard wcash big"><div class="wtop"><span>محفظة النقد المستلم</span><span class="wic2">💵</span></div>
    <div class="wbal"><small>المحصّل في ${esc(RG().label)}</small><b class="n">${fm(c.got)}<small class="cur">ر.س</small></b><small>${c.n} استلام${c.pdc?` · منها سداد ديون شركاء ${fm(c.pdc)}`:''}${c.sp?` · صُرف للمصروفات ${fm(c.sp)} · المتبقي ${fm(c.got-c.sp)} ر.س`:''}</small></div></div>
   ${pdCard(brs)}
   <div class="wvsrcs">${brs.map(b=>{const x=c.by[b];return `<div class="wvsrc"><div class="wsh" style="cursor:default"><span class="wic">🏪</span><span class="wst"><b>فرع ${esc(b)}</b><small>${x.n} استلام${x.hand?' · مسلّم ينتظر التأكيد '+fm(x.hand):''}</small></span><span class="wcol"><b class="n good">${fm(x.got)}</b><small>محصّل</small></span><span class="wcol"><b class="n ${x.pend?'warn':''}">${fm(x.pend)}</b><small>باقي في الفرع</small></span></div></div>`}).join('')}</div>
   <div class="card"><header><h3>سجل الاستلام</h3><small>${got.length+c.pp.length} عملية</small></header><div class="wdays">${c.pp.map(x=>`<div><span>🤝 سداد دين شريك · ${esc(x.p)}<small> — ${esc(dl(x.date))}${x.note?' · '+esc(x.note):''}</small></span><b class="n ok">${fm(x.amt)}</b></div>`).join('')}${got.map(r=>`<div><span>${esc(r.branch)} · ${esc(dl(r.date))}<small> — ${r.handedBy?esc(nameOf(r.handedBy))+' ← ':''}${esc(nameOf(r.receivedBy||''))}${r.recvDiff?` <i class="${r.recvDiff<0?'bad':'ok'}">${r.recvDiff<0?'ناقص':'زايد'} ${fm(Math.abs(r.recvDiff))}</i>`:''}</small></span><b class="n">${fm(r.recvAmt!=null?r.recvAmt:dayRem(r))}</b></div>`).join('')||'<div class="empty">ما فيه استلام هالشهر</div>'}</div></div>
   ${pend.length?`<div class="card"><header><h3>باقي في الفروع</h3><small>${fm(c.pend)} ر.س</small></header><div class="wdays">${pend.map(r=>`<div><span>${esc(r.branch)} · ${esc(dl(r.date))}<small> — ${r.recvReq?'طلب استلام مرسل — ينتظر موافقة '+esc(nameOf(r.by||'')):'في محفظة '+esc(nameOf(r.by||''))}</small></span><b class="n">${fm(dayRem(r))}</b></div>`).join('')}</div></div>`:''}`}
function walletDetail(b){const w=walletData(b);const mx=Math.max(1,...Object.values(w.tot));const open=tabState.wSrc;
  const dl=d=>{const x=new Date(d+'T00:00');return WD[x.getDay()]+' '+x.getDate()};
  return `<div style="display:flex;justify-content:space-between;gap:8px"><button type="button" class="btn sm" data-wback>‹ المحافظ</button><button type="button" class="btn sm pri" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير تقرير المحفظة</button></div>${rgChip()}
   <div class="wcard w0 big"><div class="wtop"><span>المحفظة المالية</span><svg class="i"><use href="#i-wallet"/></svg></div><b class="wname">فرع ${esc(b)}</b>
    <div class="wbal"><small>إيرادات ${esc(RG().label)}</small><b class="n">${fm(w.all)}<small class="cur">ر.س</small></b><small>${w.n} يومية${w.fees?' · رسوم الشبكة '+fm(w.fees)+' ر.س':''}</small></div></div>
   <div class="wvsrcs">${w.src.map(([k,l,ic])=>{const rows=w.days.filter(x=>w.val(x.r,k)).sort((a,c)=>String(c.d.date).localeCompare(a.d.date));return `<div class="wvsrc ${open===k?'on':''}">
     <button type="button" class="wsh" data-wsrc="${esc(k)}" aria-expanded="${open===k}"><span class="wic">${ic}</span><span class="wst"><b>${esc(l)}</b><small>${rows.length} يوم · ${fm(w.all?w.tot[k]/w.all*100:0,1)}%</small></span><b class="n">${fm(w.tot[k])}</b><em>‹</em></button>
     <div class="wbar"><i style="width:${w.tot[k]/mx*100}%"></i></div>
     ${open===k?`<div class="wdays">${rows.map(x=>`<div><span>${esc(dl(x.d.date))}${x.d.diffSrc&&diffKey(x.d)===k&&diffSigned(x.d)?` <small class="${diffSigned(x.d)<0?'bad':'ok'}">${diffSigned(x.d)<0?'عجز':'فايض'} ${fm(Math.abs(diffSigned(x.d)))}</small>`:''}</span><b class="n">${fm(w.val(x.r,k))}</b>${(x.r.depNotes||[]).filter(t=>t.k===k).map(t=>`<small class="wdn">${esc(t.t)} · ${fm(t.a)}</small>`).join('')}</div>`).join('')||'<div class="empty">ما فيه مبالغ</div>'}</div>`:''}</div>`}).join('')}</div>`}
document.addEventListener('click',e=>{const c=e.target.closest('[data-wbr]');if(c){tabState.wBr=c.dataset.wbr;tabState.wSrc=null;render();scrollTo(0,0);return}
  if(e.target.closest('[data-wback]')){tabState.wBr=null;render();return}
  const s=e.target.closest('[data-wsrc]');if(s){tabState.wSrc=tabState.wSrc===s.dataset.wsrc?null:s.dataset.wsrc;render()}});

/* ===== wallet report: one branch, or all branches combined ===== */
function walletRows(brs){const out=[];brs.forEach(b=>{const w=walletData(b);w.days.forEach(({d,r})=>{const o={date:d.date,branch:b,diff:diffSigned(d)};let t=0;w.src.forEach(([k])=>{o[k]=w.val(r,k);t+=o[k]});o.total=t;o.fees=cardFees({cardFees:A.cardFees||[]},d,(+d.mada||0)+(+d.madaDriver||0));out.push(o)})});return out.sort((a,b)=>String(a.date).localeCompare(b.date)||String(a.branch).localeCompare(b.branch))}
PDF.wallet=()=>{const all=gfB(myBranches().filter(b=>salesBranches(S).includes(b)));if(tabState.wBr==='__all'&&all.length>1)return allPdf(all);const one=tabState.wBr&&all.includes(tabState.wBr);const brs=one?[tabState.wBr]:all;
  const src=WSRCF(),rows=walletRows(brs),T=k=>rows.reduce((a,r)=>a+(r[k]||0),0),fees=T('fees'),dif=T('diff');
  const cols=[{h:'التاريخ',v:r=>r.date},...(one?[]:[{h:'الفرع',v:r=>r.branch}]),...src.map(([k,l])=>({h:l.replace('البنك ',''),v:r=>r[k]||'',n:1})),{h:'الإجمالي',v:r=>r.total,n:1}];
  const per=one?'':'<h2 data-b>المحافظ حسب الفرع</h2>'+ptable([{h:'الفرع',v:r=>r.b},...src.map(([k,l])=>({h:l.replace('البنك ',''),v:r=>r[k],n:1})),{h:'الإجمالي',v:r=>r.t,n:1},{h:'رسوم الشبكة',v:r=>r.f,n:1}],brs.map(b=>{const x={b,t:0,f:0};src.forEach(([k])=>{x[k]=rows.filter(r=>r.branch===b).reduce((a,r)=>a+(r[k]||0),0);x.t+=x[k]});x.f=rows.filter(r=>r.branch===b).reduce((a,r)=>a+r.fees,0);return x}),['الإجمالي',...src.map(([k])=>T(k)),T('total'),fees]);
  return {name:one?'محفظة-'+tabState.wBr:'محافظ-الفروع',html:pdfHead((one?'المحفظة المالية — فرع '+tabState.wBr:'المحفظة المالية — الفروع مجمّعة')+' — '+RG().label,one?null:'الفروع: '+brs.join('، '),['الإيرادات',fm(T('total'))+' ر.س'])+
   pk(src.map(([k,l])=>[l,T(k)]).concat([['رسوم الشبكة',fees],['صافي البطاقات للبنك',T('mada')+T('madaDriver')-fees]]))+(dif?`<p style="font-size:12px;color:#6b6888">الأرقام بعد فروقات المطابقة (${dif<0?'عجز':'فايض'} ${fm(Math.abs(dif))} ر.س).</p>`:'')+per+
   '<h2 data-b>الإيرادات يوم بيوم</h2>'+ptable(cols,rows,['الإجمالي',...(one?[]:['']),...src.map(([k])=>T(k)),T('total')])+pfoot()}};
async function exportWalletXlsx(){try{await loadXLSX()}catch(e){toast('تعذّر تحميل مكتبة Excel');return}
  const all=myBranches().filter(b=>salesBranches(S).includes(b));const one=tabState.wBr&&all.includes(tabState.wBr);const brs=one?[tabState.wBr]:all;const src=WSRC(),rows=walletRows(brs);
  const wb=XLSX.utils.book_new(),add=(n,d)=>{const ws=XLSX.utils.json_to_sheet(d);ws['!views']=[{RTL:true}];XLSX.utils.book_append_sheet(wb,ws,n)};
  add('يوم بيوم',rows.map(r=>{const o={'التاريخ':r.date,'الفرع':r.branch};src.forEach(([k,l])=>o[l]=r[k]||0);o['الإجمالي']=r.total;o['رسوم الشبكة']=r.fees;o['فرق المطابقة']=r.diff||0;return o}));
  add('حسب الفرع',brs.map(b=>{const o={'الفرع':b};let t=0;src.forEach(([k,l])=>{const v=rows.filter(r=>r.branch===b).reduce((a,r)=>a+(r[k]||0),0);o[l]=v;t+=v});o['الإجمالي']=t;return o}));
  if(!one){const D=allData(brs);add('ملخص طرق الدفع',D.M.map(m=>{const o={'طريقة الدفع':m.l};D.W.forEach(([b],i)=>o[b]=m.per[i].v);o['الإجمالي']=m.t;o['المصروف منه']=m.used;o['المتبقي']=m.rem;return o}));add('وين صرفت',D.M.flatMap(m=>m.uses.map(u=>({'طريقة الدفع':m.l,'البند':u.l,'المبلغ':u.v}))))}
  if(tabState.wBr==='__all'&&brs.length>1){const D=allData(brs);add('طرق الدفع',D.M.map(m=>{const o={'طريقة الدفع':m.l};D.W.forEach(([b],i)=>o[b]=m.per[i].v);o['الإجمالي']=m.t;o['المصروف منه']=m.used;o['المتبقي']=m.rem;return o}));
    add('وين صرف',D.M.flatMap(m=>m.uses.map(u=>({'طريقة الدفع':m.l,'البند':u.l,'المبلغ':u.v}))))}
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});saveFile(`روشان-${one?'محفظة-'+tabState.wBr:(tabState.wBr==='__all'?'التقرير-الشامل':'محافظ-الفروع')}-${VM}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}

/* ===== محفظتي: what the data-entry employee is holding ===== */
/* a received day can still leave money with the employee: the short part of the handover (recvLeft) */
const recvLeft=r=>r&&r.received&&!r.shortOk&&(Number(r.recvDiff)||0)<0?Math.round(-(Number(r.recvDiff)||0)*100)/100:0;
const heldAmt=r=>r.received?recvLeft(r):dayRem(r);
function myWalletData(){const me=ME.username;const mine=A.days.filter(r=>r.by===me&&String(r.date||'').startsWith(VM));
  const held=mine.filter(r=>heldAmt(r)>0),req=held.filter(r=>r.recvReq),done=A.days.filter(r=>(r.handedBy===me||(!r.handedBy&&r.by===me))&&r.received&&String(r.date||'').startsWith(VM));
  const by={};held.forEach(r=>{by[r.branch]=(by[r.branch]||0)+heldAmt(r)});return {held,req,done,by,tot:held.reduce((a,r)=>a+heldAmt(r),0),gave:done.reduce((a,r)=>a+(r.recvAmt!=null?+r.recvAmt:dayRem(r)),0)}}
const isCustody=()=>can('spend')&&!can('daily');
function myWalletCard(){if(isCustody())return custodyCard();const w=myWalletData();return `<a class="wcard wme" href="#mywallet"><div class="wtop"><span>محفظتي</span><span class="wic2">👛</span></div>
  <div class="wbal"><small>النقد اللي عندي</small><b class="n">${fm(w.tot)}<small class="cur">ر.س</small></b><small>${w.held.length} يومية${w.req.length?' · '+w.req.length+' طلب استلام ينتظر موافقتك':''}</small></div>
  ${Object.keys(w.by).length?`<div class="wmini">${Object.entries(w.by).map(([b,v])=>`<span>${esc(b)}<b class="n">${fm(v)}</b></span>`).join('')}</div>`:''}</a>`}
V.mywallet=()=>{if(isCustody())return custodyWallet();const w=myWalletData();const dl=d=>{const x=new Date(d+'T00:00');return WD[x.getDay()]+' '+x.getDate()+' '+MONTHS[x.getMonth()]};
  return `<div class="ph"><div><h2>محفظتي</h2><p>${esc(ME.name||'')} · ${esc(mName())}</p></div><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button></div>
   ${myWalletCard().replace('<a class="wcard wme" href="#mywallet">','<div class="wcard wme big">').replace(/<\/a>$/,'</div>')}
   ${w.req.length?`<div class="card"><header><h3>طلبات استلام تنتظر موافقتك</h3></header><div class="wdays">${w.req.map(r=>`<div class="hovr"><span>${esc(r.branch)} · ${esc(dl(r.date))}<small> — ${esc(nameOf(r.recvReq.by))} يطلب ${fm(r.recvReq.amt)} ر.س</small></span><span class="hovb"><button type="button" class="btn sm pri" data-hov="${r.id}" data-ok="1">موافق</button><button type="button" class="btn sm" data-hov="${r.id}" data-ok="0">رفض</button></span></div>`).join('')}</div></div>`:''}
   ${w.tot>0&&feat('wspend')?`<button type="button" class="btn pri" data-wspend style="width:100%">− صرف من العهدة (مستودع / إصلاح طارئ)</button>`:''}
   ${(()=>{const L=myWalletSpends();return L.length?`<div class="card"><header><h3>صرف من العهدة</h3><small>${fm(L.reduce((a,x)=>a+x.a,0))} ر.س</small></header><div class="wdays">${L.map(x=>`<div><span>${esc(x.n||WSP_L[x.k]||'')}<small> — ${esc(WSP_L[x.k]||'')}${x.wl&&typeof wlState==='function'?' · '+wlState(x):''} · ${esc(dl(String(x.at).slice(0,10)))} · من يومية ${esc(x.branch)} ${esc(String(x.date).slice(8))}</small></span><b class="n">${fm(x.a)}</b></div>`).join('')}</div></div>`:''})()}
   <div class="card"><header><h3>النقد اللي عندي</h3><small>${fm(w.tot)} ر.س</small></header><div class="wdays">${w.held.map(r=>`<div><span>${esc(r.branch)} · ${esc(dl(r.date))}${r.received?'<small> — باقي من التسليم</small>':''}</span><b class="n">${fm(heldAmt(r))}</b></div>`).join('')||'<div class="empty">ما عندك نقد ✓</div>'}</div></div>
   <div class="card"><header><h3>اللي سلّمته</h3><small>${fm(w.gave)} ر.س</small></header><div class="wdays">${w.done.map(r=>`<div><span>${esc(r.branch)} · ${esc(dl(r.date))}<small> — استلمه ${esc(nameOf(r.receivedBy||''))}</small></span><b class="n">${fm(r.recvAmt!=null?r.recvAmt:dayRem(r))}</b></div>`).join('')||'<div class="empty">ما سلّمت شي هالشهر</div>'}</div></div>`};
PDF.mywallet=()=>{const w=myWalletData();const SP=myWalletSpends();const rows=[...w.held.map(r=>({d:r.date,b:r.branch,s:r.recvReq?'طلب استلام مرسل':'عندي',a:dayRem(r),who:''})),...w.done.map(r=>({d:r.date,b:r.branch,s:'سلّمته',a:r.recvAmt!=null?+r.recvAmt:dayRem(r),who:nameOf(r.receivedBy||'')}))].sort((a,b)=>String(a.d).localeCompare(b.d));
  return {name:'محفظة-'+ME.username,html:pdfHead('محفظة '+(ME.name||ME.username),null,['عندي الحين',fm(w.tot)+' ر.س'])+pk([['النقد اللي عندي',w.tot],['سلّمته هالشهر',w.gave],['صرف من العهدة',SP.reduce((a,x)=>a+(Number(x.a)||0),0)],['طلبات تنتظر الموافقة',w.req.length]])+
   '<h2 data-b>تسليم النقد</h2>'+ptable([{h:'التاريخ',v:r=>r.d},{h:'الفرع',v:r=>r.b},{h:'الحالة',v:r=>r.s},{h:'المستلِم',v:r=>r.who},{h:'المبلغ',v:r=>r.a,n:1}],rows,['الإجمالي','','','',rows.reduce((a,r)=>a+(Number(r.a)||0),0)])+
   (SP.length?'<h2 data-b>صرف من العهدة</h2>'+ptable([{h:'وقت الصرف',v:x=>String(x.at||'').slice(0,10)},{h:'من يومية',v:x=>x.branch+' '+x.date},{h:'النوع',v:x=>WSP_L[x.k]||x.k||''},{h:'البيان',v:x=>x.n||''},{h:'المبلغ',v:x=>Number(x.a)||0,n:1}],SP,['الإجمالي','','','',SP.reduce((a,x)=>a+(Number(x.a)||0),0)]):'')+'<div class="sg" data-b><div>الموظف: '+esc(ME.name||'')+'</div><div>المسؤول</div></div>'+pfoot()}};

/* ===== إجمالي كل الفروع: كل طريقة دفع — إيرادها من كل فرع ووين صُرف ===== */
function allData(brs){const W=brs.map(b=>[b,walletData(b)]);const src=WSRCF();const N=x=>Number(x)||0;const all=W.reduce((a,[,w])=>a+w.all,0);
  const inM=r=>inRG(r.date);const SP=(A.spend||[]).filter(r=>r.dir==='in'&&inM(r));const potL=k=>((typeof POTS!=='undefined'?POTS:[]).find(p=>p[0]===k)||[])[1]||k;
  const M=src.map(([k,l,ic])=>{const per=W.map(([b,w])=>({b,v:w.tot[k]||0}));const t=per.reduce((a,x)=>a+x.v,0);const uses=[];
    if(k==='cash'){const g={gas:0,fuel:0,other:0,wh:0,whl:0,pd:0};W.forEach(([,w])=>w.days.forEach(({d,r})=>{Object.keys(g).forEach(c=>c!=='whl'&&(g[c]+=N(r[c])));const l=whLate(d);g.wh-=l;g.whl+=l}));
      [['gas','مصروفات الفروع — غاز'],['fuel','مصروفات الفروع — بنزين'],['other','مصروفات الفروع — أخرى'],['wh','عهدة المستودع (من اليومية)'],['whl','مشتريات للمستودع من محفظة الكاشير'],['pd','ديون الشركاء (من النقد)']].forEach(([c,l2])=>g[c]&&uses.push({l:l2,v:g[c],t:'d'}))}
    if(k==='mada'||k==='madaDriver'){let f=0;W.forEach(([,w])=>w.days.forEach(({d,r})=>{const m=N(r.mada),md=N(r.madaDriver),tf=cardFees({cardFees:A.cardFees||[]},d,m+md);if(m+md)f+=tf*(k==='mada'?m:md)/(m+md)}));if(f)uses.push({l:'رسوم الشبكة',v:Math.round(f*100)/100,t:'f'})}
    {/* partners paying back their debt: the money comes back to this source */let bk=0;(A.spend||[]).filter(r=>r.pot==='pdpay'&&inM(r)&&(r.src===k||(k==='cash'&&r.src==='day'))).forEach(r=>bk+=N(r.amt));if(bk)uses.push({l:'سداد ديون الشركاء (رجع)',v:-Math.round(bk*100)/100,t:'b'})}
    const bp={};SP.filter(r=>wSrc(r)===k).forEach(r=>bp[r.pot]=(bp[r.pot]||0)+N(r.amt));Object.entries(bp).forEach(([pk,v])=>uses.push({l:'تمويل '+potL(pk),v,t:'s',pk}));
    const used=uses.reduce((a,u)=>a+u.v,0);return {k,l,ic,t,per,uses,used,rem:Math.round((t-used)*100)/100}});
  const fees=W.reduce((a,[,w])=>a+w.fees,0),n=W.reduce((a,[,w])=>a+w.n,0),used=M.reduce((a,m)=>a+m.used,0);
  return {W,M,all,fees,n,used,rem:all-used}}
function walletTotal(brs){const D=allData(brs);
  return `<button type="button" class="wcard wall" data-wbr="__all"><div class="wtop"><span>إجمالي كل الفروع</span><span class="wic2">🏢</span></div>
   <b class="wname">${D.W.map(([b])=>esc(b)).join(' + ')}</b>
   <div class="wbal"><small>إيرادات ${esc(RG().label)}</small><b class="n">${fm(D.all)}<small class="cur">ر.س</small></b><small>${D.n} يومية · المصروف منها ${fm(D.used)} · المتبقي ${fm(D.rem)} ر.س</small></div>
   <div class="wmini">${D.M.map(m=>`<span>${esc(m.l.replace('البنك ',''))}<b class="n">${fm(m.t)}</b></span>`).join('')}</div></button>`}
function allDetail(brs){const D=allData(brs);const open=tabState.wSrc;
  return `<div style="display:flex;justify-content:space-between;gap:8px"><button type="button" class="btn sm" data-wback>‹ المحافظ</button><button type="button" class="btn sm pri" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تقرير شامل</button></div>${rgChip()}
   <div class="wcard wall big"><div class="wtop"><span>إجمالي كل الفروع</span><span class="wic2">🏢</span></div><b class="wname">${D.W.map(([b])=>esc(b)).join(' + ')}</b>
    <div class="wbal"><small>إيرادات ${esc(RG().label)}</small><b class="n">${fm(D.all)}<small class="cur">ر.س</small></b><small>${D.n} يومية</small></div>
    <div class="sptrip"><span><small>الإيرادات</small><b class="n">${fm(D.all)}</b></span><span><small>المصروف منها</small><b class="n">${fm(D.used)}</b></span><span><small>المتبقي</small><b class="n">${fm(D.rem)}</b></span></div></div>
   <div class="wvsrcs">${D.M.map(m=>`<div class="wvsrc ${open===m.k?'on':''}">
     <button type="button" class="wsh" data-wsrc="${esc(m.k)}" aria-expanded="${open===m.k}"><span class="wic">${m.ic}</span><span class="wst"><b>${esc(m.l)}</b><small>${D.W.map(([b],i)=>esc(b)+' '+fm(m.per[i].v)).join(' + ')}</small></span><span class="wcol"><b class="n">${fm(m.t)}</b><small>متبقي ${fm(m.rem)}</small></span><em>‹</em></button>
     ${open===m.k?`<div class="wab"><h5>الإيراد من الفروع</h5>${m.per.map(x=>`<div class="wal"><span>فرع ${esc(x.b)}</span><i><u style="width:${m.t?x.v/m.t*100:0}%"></u></i><b class="n">${fm(x.v)}</b></div>`).join('')}
      <div class="wal tot"><span>الإجمالي</span><i></i><b class="n">${fm(m.t)}</b></div>
      <h5>وين صُرف</h5>${m.uses.map(u=>`<div class="wal out"><span>${esc(u.l)}</span><i><u style="width:${m.t?Math.min(100,u.v/m.t*100):0}%"></u></i><b class="n">− ${fm(u.v)}</b></div>`).join('')||'<div class="wal"><span>ما صُرف منه شي هالشهر</span></div>'}
      <div class="wal tot ${m.rem<0?'neg':''}"><span>المتبقي</span><i></i><b class="n">${fm(m.rem)}</b></div></div>`:''}</div>`).join('')}</div>`}
function allPdf(brs){const D=allData(brs);const src=WSRCF(),rows=walletRows(brs);const T=k=>rows.reduce((a,r)=>a+(r[k]||0),0);
  const uses=D.M.flatMap(m=>m.uses.map(u=>({m:m.l,l:u.l,v:u.v})));
  return {name:'إجمالي-كل-الفروع-'+RG().from,html:pdfHead('تقرير شامل — إجمالي كل الفروع — '+RG().label,null,['الإجمالي',fm(D.all)+' ر.س'])+pk([['الإيرادات',D.all],['المصروف منها',D.used],['المتبقي',D.rem],['رسوم الشبكة',D.fees]])+
   '<h2 data-b>ملخص طرق الدفع</h2>'+ptable([{h:'طريقة الدفع',v:m=>m.l},...D.W.map(([b],i)=>({h:b,v:m=>m.per[i].v,n:1})),{h:'الإجمالي',v:m=>m.t,n:1},{h:'النسبة',v:m=>fm(D.all?m.t/D.all*100:0,1)+'%'},{h:'المصروف منه',v:m=>m.used,n:1},{h:'المتبقي',v:m=>m.rem,n:1}],D.M,['الإجمالي',...D.W.map(([,w])=>w.all),D.all,'100%',D.used,D.rem])+
   '<h2 data-b>وين صُرفت المبالغ</h2>'+(uses.length?ptable([{h:'طريقة الدفع',v:u=>u.m},{h:'البند',v:u=>u.l},{h:'المبلغ',v:u=>u.v,n:1}],uses,['الإجمالي','',D.used]):'<p data-b>لا يوجد</p>')+
   '<h2 data-b>حسب الفرع</h2>'+ptable([{h:'الفرع',v:x=>x[0]},{h:'اليوميات',v:x=>x[1].n,n:1},...src.map(([k,l])=>({h:l.replace('البنك ',''),v:x=>x[1].tot[k]||0,n:1})),{h:'الإجمالي',v:x=>x[1].all,n:1},{h:'رسوم الشبكة',v:x=>x[1].fees,n:1}],D.W)+
   '<h2 data-b>يوم بيوم</h2>'+ptable([{h:'التاريخ',v:r=>r.date},{h:'الفرع',v:r=>r.branch},...src.map(([k,l])=>({h:l.replace('البنك ',''),v:r=>r[k]||'',n:1})),{h:'الإجمالي',v:r=>r.total,n:1}],rows,['الإجمالي','',...src.map(([k])=>T(k)),T('total')])+
   '<div class="sg" data-b><div>المحاسب</div><div>المدير</div></div>'+pfoot()}}

/* ===== محفظتي for the warehouse keeper: his custody (the warehouse card) ===== */
function custodyCard(){const p=spPot('wh');return `<a class="wcard wme" href="#mywallet"><div class="wtop"><span>محفظتي — عهدة المستودع</span><span class="wic2">📦</span></div>
  <div class="wbal"><small>الرصيد اللي عندي</small>${cur$(p.rem)}<small>${esc(RG().label)}</small></div>
  <div class="wmini"><span>استلمت<b class="n">${fm(p.inn)}</b></span><span>صرفت<b class="n">${fm(p.out)}</b></span><span>الباقي<b class="n">${fm(p.rem)}</b></span></div></a>`}
function custodyWallet(){return `<div class="ph"><div><h2>محفظتي</h2><p>${esc(ME.name||'')} · عهدة المستودع — اللي استلمته وصرفته والباقي عندك.</p></div><button class="btn" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button></div>`+spDetail('wh',{my:1})}

/* ===== ديون الشركاء: taken from the branch cash in the daily slip (shop purchases / withdrawals) ===== */
function pdData(brs){const rows=[];(A.days||[]).filter(d=>brs.includes(d.branch)&&inRG(d.date)).forEach(d=>expRowsOf(d).filter(e=>e.c==='pd').forEach(e=>rows.push({date:d.date,b:d.branch,p:e.p||'—',t:e.t||'',a:Number(e.a)||0,n:e.n||'',by:d.by})));
  rows.sort((a,b)=>String(b.date).localeCompare(a.date));const by={};rows.forEach(r=>{const x=by[r.p]=by[r.p]||{buy:0,draw:0,tot:0,n:0};x[r.t==='draw'?'draw':'buy']+=r.a;x.tot+=r.a;x.n++});
  const pays=(A.spend||[]).filter(x=>x.pot==='pdpay'&&inRG(x.date)).sort((a,b)=>String(b.date).localeCompare(a.date));
  const bal=pdBal(brs,RG().to);Object.keys(bal).forEach(p=>{if(!by[p]&&bal[p].rem>0.009)by[p]={buy:0,draw:0,tot:0,n:0}});Object.keys(by).forEach(p=>{const z=bal[p]||{owed:0,paid:0,rem:0};by[p].paidAll=z.paid;by[p].rem=z.rem;by[p].paid=pays.filter(x=>x.p===p).reduce((s,x)=>s+SPN(x.amt),0)});
  return {rows,by,pays,paid:pays.reduce((s,x)=>s+SPN(x.amt),0),rem:Object.values(bal).reduce((s,z)=>s+Math.max(0,z.rem),0),tot:rows.reduce((a,r)=>a+r.a,0),buy:rows.filter(r=>r.t!=='draw').reduce((a,r)=>a+r.a,0),draw:rows.filter(r=>r.t==='draw').reduce((a,r)=>a+r.a,0)}}
/* what each partner still owes, all time up to a date: debts from the slips − repayments */
function pdBal(brs,end){const o={};const g=p=>o[p]=o[p]||{owed:0,paid:0,rem:0};
  (A.days||[]).filter(d=>(!brs||brs.includes(d.branch))&&(!end||String(d.date)<=end)).forEach(d=>expRowsOf(d).filter(e=>e.c==='pd').forEach(e=>{g(e.p||'—').owed+=Number(e.a)||0}));
  (A.spend||[]).filter(x=>x.pot==='pdpay'&&(!end||String(x.date)<=end)).forEach(x=>{g(x.p||'—').paid+=SPN(x.amt)});
  Object.values(o).forEach(z=>{z.owed=r2s(z.owed);z.paid=r2s(z.paid);z.rem=r2s(z.owed-z.paid)});return o}
const PD_SRC=()=>[...spSplitSrcs().map(([k,l])=>[k,l]),['offset','خصم من أرباحه (بدون مبلغ)']];
const canPdPay=()=>isAdmin()||canEd('spend');
function pdPayForm(p,id){if(!canPdPay())return;const r=id?(A.spend||[]).find(x=>x.id===id):null;const bal=pdBal(null,null);
  const names=[...new Set([...(A.lists&&A.lists.partners||[]),...Object.keys(bal).filter(k=>k!=='—')])];
  const waitOf=n=>pdReqs().filter(({x})=>x.p===n).reduce((a,{x})=>a+(+x.a||0),0);const remOf=n=>Math.max(0,r2s(((bal[n]||{}).rem||0)+(r&&r.p===n?SPN(r.amt):0)-waitOf(n)));
  openForm({title:r?'تعديل سداد دين شريك':'سداد دين شريك',row:r?{...r}:{p:p||names.find(n=>remOf(n)>0)||'',date:todayIso(),src:'cash'},
    hint:'المبلغ يرجع للمصدر اللي تختاره ويصير متاح للصرف. «خصم من أرباحه» يقفل الدين بدون ما يدخل مبلغ.',
    fields:[{k:'p',l:'الشريك',t:'sel',req:1,w:1,o:()=>names.map(n=>[n,n+(remOf(n)>0?' — عليه '+fm(remOf(n)):'')])},
      {k:'amt',l:'المبلغ',t:'num',req:1,valid:(v,o)=>{const m=remOf(o.p),w=waitOf(o.p);return SPN(v)<=0?'اكتب المبلغ':SPN(v)>m+0.009?`المتبقي على ${o.p} ${fm(m)} ر.س بس${w?` (فيه ${fm(w)} عند الكاشير ينتظر اعتمادك)`:''}`:''}},
      {k:'src',l:'طريقة السداد',t:'seg',w:1,req:1,o:()=>PD_SRC()},{k:'date',l:'التاريخ',t:'date',req:1},{k:'note',l:'ملاحظة',t:'text',w:1}],
    ask:o=>r?'':pdSoftDup(o),
    onSave:o=>{A.spend=A.spend||[];o.amt=SPN(o.amt);if(r){Object.assign(r,o);audit('تعديل','سداد دين شريك',`${o.p} ${fm(o.amt)}`)}else{A.spend.push({...o,id:uid('pp'),pot:'pdpay',dir:'pdpay',by:ME.username,at:new Date().toISOString()});audit('إضافة','سداد دين شريك',`${o.p} ${fm(o.amt)}`)}commit('تم تسجيل السداد','spend')},
    onDel:r&&(isAdmin()||canDel())?()=>{A.spend=A.spend.filter(x=>x.id!==id);audit('حذف','سداد دين شريك',`${r.p} ${fm(r.amt)}`);commit('تم الحذف','spend')}:null})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pdpay]');if(!b)return;e.preventDefault();e.stopPropagation();pdPayForm(b.dataset.pdpay||'',b.dataset.pid||null)},true);
const pdSrcL=k=>k==='offset'?'خصم من الأرباح':spSrcL(k);
function pdCard(brs){const d=pdData(brs),q=canPdPay()&&fOn('pdrecv')?pdReqs():[];return `<button type="button" class="wcard wpd" data-wbr="__pd"><div class="wtop"><span>ديون الشركاء — من النقد</span><span class="wic2">🤝</span></div>
  <div class="wbal"><small>المتبقي على الشركاء</small>${typeof cur$==='function'?cur$(d.rem):'<b class="n">'+fm(d.rem)+'</b>'}<small>${Object.entries(d.by).filter(([,x])=>x.rem>0.009).map(([p,x])=>esc(p)+' '+fm(x.rem)).join(' · ')||'كل الديون مسددة ✓'}</small></div>
  ${q.length?`<div class="pdqb">🤝 ${q.length} سداد من الكاشير ينتظر اعتمادك</div>`:''}<div class="wmini"><span>ديون ${esc(RG().label)}<b class="n">${fm(d.tot)}</b></span><span>مسدد<b class="n">${fm(d.paid)}</b></span><span>سحبيات<b class="n">${fm(d.draw)}</b></span></div></button>`}
function pdDetail(brs){const d=pdData(brs);const dl=x=>{const t=new Date(x+'T00:00');return WD[t.getDay()]+' '+t.getDate()+' '+MONTHS[t.getMonth()]};const can=canPdPay();
  return `<div style="display:flex;justify-content:space-between;gap:8px"><button type="button" class="btn sm" data-wbr="__cash">‹ النقد المستلم</button><button type="button" class="btn sm pri" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تصدير</button></div>${rgChip()}
   <div class="wcard wpd big"><div class="wtop"><span>ديون الشركاء — من النقد</span><span class="wic2">🤝</span></div><div class="wbal"><small>المتبقي على الشركاء (كل الفترات)</small>${cur$(d.rem)}<small>الديون تنخصم من نقد اليومية ويحددها مدخل البيانات — والسداد يرجع المبلغ للمصدر</small></div>
    <div class="wmini"><span>ديون الفترة<b class="n">${fm(d.tot)}</b></span><span>مسدد في الفترة<b class="n">${fm(d.paid)}</b></span><span>مشتريات / سحبيات<b class="n">${fm(d.buy)} / ${fm(d.draw)}</b></span></div></div>
   ${can?pdReqBlock():''}${can?`<button type="button" class="btn pri" data-pdpay="" style="width:100%">✓ تسجيل سداد دين شريك</button>`:''}
   <div class="wvsrcs">${Object.entries(d.by).sort((a,b)=>b[1].rem-a[1].rem).map(([p,x])=>`<div class="wvsrc"><div class="wsh" style="cursor:default"><span class="wic">👤</span><span class="wst"><b>${esc(p)}</b><small>ديون الفترة ${fm(x.tot)} · مشتريات ${fm(x.buy)} · سحبيات ${fm(x.draw)} · مسدد ${fm(x.paid)}</small></span><span class="wcol"><b class="n ${x.rem>0.009?'warn':'ok'}">${x.rem>0.009?fm(x.rem):'✓'}</b><small>${x.rem>0.009?'باقي عليه':'مسدد'}</small></span></div>${can&&x.rem>0.009?`<button type="button" class="btn sm" data-pdpay="${esc(p)}" style="margin:0 12px 12px">سداد ${esc(p)}</button>`:''}</div>`).join('')||'<div class="empty card">ما فيه ديون شركاء</div>'}</div>
   ${d.pays.length?`<div class="card"><header><h3>السداد</h3><small>${d.pays.length} عملية · ${fm(d.paid)} ر.س</small></header><div class="wdays">${d.pays.map(x=>`<${can?'button type="button" data-pdpay="'+esc(x.p)+'" data-pid="'+esc(x.id)+'"':'div'} class="pdpr"><span>${esc(x.p)} · ${esc(pdSrcL(x.src))}<small> — ${esc(dl(x.date))}${x.note?' · '+esc(x.note):''}</small></span><b class="n ok">${fm(x.amt)}</b></${can?'button':'div'}>`).join('')}</div></div>`:''}
   <div class="card"><header><h3>سجل الديون</h3><small>${d.rows.length} عملية</small></header><div class="wdays">${d.rows.map(r=>`<div><span>${esc(r.p)} · ${esc(pdT(r.t)||'—')}<small> — فرع ${esc(r.b)} · ${esc(dl(r.date))}${r.n?' · '+esc(r.n):''}${r.by?' · '+esc(nameOf(r.by)):''}</small></span><b class="n">${fm(r.a)}</b></div>`).join('')||'<div class="empty">—</div>'}</div></div>`}
{const _pw=PDF.wallet;PDF.wallet=()=>{if(tabState.wBr!=='__pd')return _pw();const brs=myBranches().filter(b=>salesBranches(S).includes(b)||(A.days||[]).some(d=>d.branch===b));const d=pdData(brs);
  return {name:'ديون-الشركاء-'+RG().from,html:pdfHead('ديون الشركاء من النقد — '+RG().label,null,['المتبقي على الشركاء',fm(d.rem)+' ر.س'])+pk([['ديون الفترة',d.tot],['مشتريات من المحل',d.buy],['سحبيات',d.draw],['مسدد في الفترة',d.paid],['المتبقي (كل الفترات)',d.rem]])+
   '<h2 data-b>حسب الشريك</h2>'+ptable([{h:'الشريك',v:r=>r[0]},{h:'عدد',v:r=>r[1].n,n:1},{h:'مشتريات من المحل',v:r=>r[1].buy,n:1},{h:'سحبيات',v:r=>r[1].draw,n:1},{h:'ديون الفترة',v:r=>r[1].tot,n:1},{h:'مسدد في الفترة',v:r=>r[1].paid,n:1},{h:'المتبقي عليه',v:r=>Math.max(0,r[1].rem),n:1}],Object.entries(d.by),['الإجمالي',d.rows.length,d.buy,d.draw,d.tot,d.paid,d.rem])+(d.pays.length?'<h2 data-b>السداد</h2>'+ptable([{h:'التاريخ',v:r=>r.date},{h:'الشريك',v:r=>r.p},{h:'طريقة السداد',v:r=>pdSrcL(r.src)},{h:'ملاحظة',v:r=>r.note||''},{h:'المبلغ',v:r=>r.amt,n:1}],d.pays.slice().reverse(),['الإجمالي','','','',d.paid]):'')+
   '<h2 data-b>السجل</h2>'+ptable([{h:'التاريخ',v:r=>r.date},{h:'الفرع',v:r=>r.b},{h:'الشريك',v:r=>r.p},{h:'النوع',v:r=>pdT(r.t)},{h:'ملاحظة',v:r=>r.n},{h:'المدخل',v:r=>r.by?nameOf(r.by):''},{h:'المبلغ',v:r=>r.a,n:1}],d.rows.slice().reverse(),['الإجمالي','','','','','',d.tot])+pfoot()}}}

/* ===== spend from my wallet: the employee pays something urgent (warehouse item, emergency repair) out of the cash he still holds.
   The expense is added to his own unreceived slips (newest first), so the cash he must hand over drops by the same amount and the branch expenses show it. */
const WSP_L={wh:'للمستودع',fix:'إصلاح طارئ',other:'أخرى'};
function myWalletSpends(){const me=ME.username;return A.days.filter(r=>r.by===me&&String(r.date||'').startsWith(VM)).flatMap(r=>(Array.isArray(r.exps)?r.exps:[]).filter(x=>x.late).map(x=>({...x,k:x.k||x.c,branch:r.branch,date:r.date}))).sort((a,b)=>String(b.at).localeCompare(a.at))}
function walletSpendForm(){const w=myWalletData();if(w.tot<=0){toast('ما عندك نقد تصرف منه');return}
  openForm({title:'صرف من العهدة',row:{k:'wh'},hint:`النقد اللي عندك: <b class="n">${fm(w.tot)}</b> ر.س — المبلغ ينخصم منه وينسجل مصروف على يومياتك.${typeof wlOn==='function'&&wlOn()?'<br>📦 <b>للمستودع:</b> يوصل لأمين المستودع ويدخل عهدته بعد ما يضغط «استلمت».':''}`,
    fields:[{k:'k',l:'نوع الصرف',t:'seg',w:1,req:1,o:()=>[['wh','📦 للمستودع'],['fix','🛠 إصلاح طارئ'],['other','🧾 أخرى']]},
      {k:'a',l:'المبلغ',t:'num',req:1,valid:v=>{const a=Number(v)||0;return a<=0?'اكتب المبلغ':a>w.tot+0.009?`عندك ${fm(w.tot)} ر.س بس`:''}},
      {k:'n',l:'بيان الصرف',t:'text',w:1,req:1}],
    onSave:o=>{let left=Math.round((Number(o.a)||0)*100)/100;const c=o.k==='wh'?'wh':'other',now=new Date().toISOString();
      const held=w.held.slice().sort((a,b)=>String(b.date).localeCompare(a.date));
      for(const r of held){if(left<=0.009)break;const take=Math.min(left,heldAmt(r));if(take<=0)continue;
        if(!Array.isArray(r.exps)||!r.exps.length)r.exps=expRowsOf(r).map(x=>({...x}));
        r.exps.push({c,a:Math.round(take*100)/100,n:(o.k==='fix'?'إصلاح طارئ: ':'')+o.n,late:1,k:o.k,at:now,by:ME.username,...(o.k==='wh'&&typeof wlOn==='function'&&wlOn()?{wl:1}:{})});
        r[c]=Math.round(((Number(r[c])||0)+take)*100)/100;if(c==='other')r.otherNote=[r.otherNote,o.n].filter(Boolean).join(' + ');
        if(r.received)r.recvDiff=Math.round(((Number(r.recvDiff)||0)+take)*100)/100||null;
        if(r.recvReq)r.recvReq.amt=heldAmt(r);left=Math.round((left-take)*100)/100}
      audit('صرف من العهدة','محفظة الموظف',`${WSP_L[o.k]} — ${o.n} — ${fm(o.a)}`);commit(o.k==='wh'&&typeof wlOn==='function'&&wlOn()?'انصرف للمستودع ✓ — بانتظار «استلمت» من أمين المستودع':'تم الصرف من العهدة','days')}})}
document.addEventListener('click',e=>{if(e.target.closest('[data-wspend]')){e.preventDefault();if(feat('wspend'))walletSpendForm()}},true);

/* partner repayments the cashier took in (stored on the day), waiting for the admin */
function pdReqs(){return (A.days||[]).flatMap(r=>(Array.isArray(r.pdR)?r.pdR:[]).filter(x=>!x.ok).map(x=>({r,x})))}
function pdReqBlock(){if(!fOn('pdrecv'))return '';const q=pdReqs();if(!q.length)return '';
  return `<div class="card pdreq"><header><h3>🤝 سداد من الكاشير — بانتظار اعتمادك</h3><small>${q.length}</small></header><div class="wdays">${q.map(({r,x})=>`<div><span><b>${esc(x.p)}</b> · ${fm(x.a)} ر.س<small> — فرع ${esc(r.branch)} · يومية ${esc(r.date)} · ${esc(nameOf(x.by||''))}${x.n?' · '+esc(x.n):''}</small></span>
    <span class="pdra"><button type="button" class="btn sm pri" data-pdrok="${esc(r.id)}|${esc(x.id)}">✓ اعتماد</button><button type="button" class="btn sm" data-pdrno="${esc(r.id)}|${esc(x.id)}">✕ رفض</button></span></div>`).join('')}</div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pdrok],[data-pdrno]');if(!b||!canPdPay())return;const ok=!!b.dataset.pdrok,[rid,xid]=(b.dataset.pdrok||b.dataset.pdrno).split('|');
  const r=(A.days||[]).find(d=>d.id===rid),x=r&&(r.pdR||[]).find(y=>y.id===xid);if(!x)return;
  if(ok){const bal=pdBal(null,null),left=Math.max(0,((bal[x.p]||{}).rem)||0);if(x.a>left+0.009){toast(`ما يمديك تعتمد ${fm(x.a)} — المتبقي على ${x.p} ${fm(left)} ر.س بس${left?'':' (ما عليه دين)'}. ارفض السداد، أو احذف السداد المكرر من سجل ديون الشركاء أول.`,7000);return}
    const pid=uid('pp');A.spend=A.spend||[];A.spend.push({id:pid,pot:'pdpay',dir:'pdpay',p:x.p,amt:x.a,src:'day',date:r.date,note:'استلمه الكاشير — يومية '+r.branch+' '+r.date+(x.n?' · '+x.n:''),by:ME.username,at:new Date().toISOString(),dayId:r.id});
    x.ok={by:ME.username,at:new Date().toISOString(),pid};audit('اعتماد','سداد دين شريك',`${x.p} ${fm(x.a)} — ${r.branch} ${r.date}`);commit('تم اعتماد السداد ✓','spend','days')}
  else{if(!confirm('ترفض هالسداد؟ ينشال من يومية الكاشير.'))return;r.pdR=r.pdR.filter(y=>y!==x);if(!r.pdR.length)r.pdR=null;audit('رفض','سداد دين شريك',`${x.p} ${fm(x.a)} — ${r.branch} ${r.date}`);commit('تم الرفض','days')}});

/* what each partner still owes, kept in a small shared doc (staff can read it, only the admin writes it),
   so the cashier can be stopped from taking more than the debt */
let PDOQ=0;function pdOpenNow(){const o={};Object.entries(pdBal(null,null)).forEach(([p,z])=>{if(z.rem>0.009)o[p]=z.rem});return o}
function pdOpenSync(){if(!isAdmin()||typeof FB_ON==='undefined'||!FB_ON||typeof DB==='undefined'||!DB)return;clearTimeout(PDOQ);PDOQ=setTimeout(()=>{const b=pdOpenNow();
  if(PDOPEN&&JSON.stringify(PDOPEN)===JSON.stringify(b))return;PDOPEN=b;DB.doc('kv/pdOpen').set({b,lvl:'p',at:new Date().toISOString()}).catch(()=>{})},1500)}
/* debt left on a partner for a new cashier request: the shared balance minus requests still waiting */
function pdLeftFor(p,extra){const base=(FB_ON&&!isAdmin())?(PDOPEN?(+PDOPEN[p]||0):null):((pdBal(null,null)[p]||{}).rem||0);if(base==null)return null;
  const mine=new Set((extra||[]).map(x=>x.id));const wait=(A.days||[]).flatMap(r=>(Array.isArray(r.pdR)?r.pdR:[]).filter(x=>!x.ok&&x.p===p&&!mine.has(x.id))).reduce((a,x)=>a+(+x.a||0),0)+(extra||[]).filter(x=>!x.ok&&x.p===p).reduce((a,x)=>a+(+x.a||0),0);
  return Math.max(0,r2s(base-wait))}

