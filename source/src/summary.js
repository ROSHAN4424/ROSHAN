/* ================= الملخص: the first screen — day / week / month, compare, branch filter, charts ================= */
const SM_PAL=['#6d3df0','#12a36f','#f0a030','#e5484d','#2f6fed','#c03fb0'];
const smBrs=()=>{const all=myBranches().filter(b=>salesBranches(S).includes(b)||(A.days||[]).some(d=>d.branch===b));return all.length?all:myBranches()};
function smLine(series,labels,o={}){const W=340,H=o.h||150,pl=6,pr=6,pt=12,pb=22;const n=labels.length;if(!n)return '';
  const mx=Math.max(1,...series.flatMap(s=>s.vals));const X=i=>n===1?W/2:pl+i*(W-pl-pr)/(n-1),Y=v=>pt+(H-pt-pb)*(1-v/mx);
  const grid=[0,.5,1].map(f=>`<line x1="0" x2="${W}" y1="${Y(mx*f)}" y2="${Y(mx*f)}" class="smg"/><text x="${W-2}" y="${Y(mx*f)-3}" class="smy">${fm(mx*f)}</text>`).join('');
  const step=Math.max(1,Math.ceil(n/7));const xl=labels.map((l,i)=>i%step===0||i===n-1?`<text x="${X(i)}" y="${H-5}" class="smx">${esc(l)}</text>`:'').join('');
  const paths=series.map((s,si)=>{const pts=s.vals.map((v,i)=>[X(i),Y(v)]);const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
    const area=o.area&&si===0?`<path d="${d} L${X(n-1)} ${Y(0)} L${X(0)} ${Y(0)} Z" fill="url(#smgr${o.id||''})"/>`:'';
    return area+`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.dash?1.6:2.4}" ${s.dash?'stroke-dasharray="4 4" opacity=".55"':''} stroke-linejoin="round" stroke-linecap="round"/>`+(s.dash||n>16?'':pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="#fff" stroke="${s.color}" stroke-width="2"/>`).join(''))}).join('');
  return `<svg class="smchart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(o.label||'رسم بياني')}"><defs><linearGradient id="smgr${o.id||''}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${series[0].color}" stop-opacity=".28"/><stop offset="1" stop-color="${series[0].color}" stop-opacity="0"/></linearGradient></defs>${grid}${paths}${xl}</svg>`}
function smRange(){const mode=tabState.smM||'d',anchor=tabState.smD||(VM===thisMonth()?todayIso():ymEnd(VM));
  if(mode==='c'&&tabState.smR)return mkRange(tabState.smR.from,tabState.smR.to);
  if(mode==='m'){const ym=anchor.slice(0,7);return mkRange(ym+'-01',ymEnd(ym))}
  if(mode==='w'){const b=bdRange('w',anchor);return mkRange(b.from,b.to)}return mkRange(anchor,anchor)}
function smData(){const all=smBrs(),mode=tabState.smM||'d',cmp=!!tabState.smC;
  const sel=GF().b.filter(b=>all.includes(b));const brs=sel.length?sel:all;
  const R=smRange(),P=prevRange(R);const T=R.days.length===1?(()=>{const e=rgD(R.to),s0=new Date(e);s0.setDate(s0.getDate()-6);return mkRange(rgIso(s0),R.to)})():R;/* a single day shows its last-7-days trend */
  const C=bdAgg(R,brs),Q=bdAgg(P,brs),TR=bdAgg(T,brs),TP=cmp?bdAgg(prevRange(T),brs):null;
  return {all,brs,sel,mode,anchor:R.to,cmp,R,P,T,C,Q,TR,TP}}
const smD=(a,b,inv)=>{if(!b)return a?'<em class="smdl up">جديد</em>':'';const p=(a-b)/Math.abs(b)*100,up=p>=0;return `<em class="smdl ${(up!==!!inv)?'up':'dn'}">${up?'▲':'▼'} ${fm(Math.abs(p),1)}%</em>`};
V.summary=()=>{const D=smData(),{C,Q,cmp}=D;const t=C.tot,q=Q.tot;const nm=String(ME&&ME.name||'').trim().split(/\s+/)[0];
  const lab=d=>{const x=new Date(d+'T00:00');return D.T.days.length>8?String(x.getDate()):WD[x.getDay()].replace('ال','')};
  const daySales=(G,days)=>days.map(d=>Object.values(G.perDay[d]||{}).reduce((a,v)=>a+v,0));
  const trend=daySales(D.TR,D.T.days),prevT=D.TP?daySales(D.TP,prevRange(D.T).days):null;
  const tile=(k,l,ic,inv,sub)=>`<div class="smt"><span class="smti">${ic}</span><small>${l}</small><b class="n">${fm(t[k])}</b><span class="smts">${cmp?smD(t[k],q[k],inv)+` <i>السابق ${fm(q[k])}</i>`:sub||''}</span></div>`;
  const cards=t.cards,payM=[['النقد',t.cash,'#12a36f'],['مدى والبطاقات',cards,'#6d3df0'],['التحويلات البنكية',t.bank,'#2f6fed']];
  const brSeries=D.brs.map((b,i)=>({name:b,color:SM_PAL[i%SM_PAL.length],vals:D.T.days.map(d=>(D.TR.perDay[d]||{})[b]||0)}));
  const today=todayIso(),missing=D.mode==='d'&&D.anchor===today?D.brs.filter(b=>!(A.days||[]).some(r=>r.date===today&&r.branch===b)):[];
  const box=t.box,pend=(A.days||[]).filter(r=>r.recvReq&&!r.received).length;
  const pots=typeof spPot==='function'&&can('spend')?POTS.map(p=>({p,x:spPot(p[0])})):[];
  return `<div class="smhd"><div><small>${esc(dayLblFull(todayIso()))}</small><h2>مرحباً${nm?'، '+esc(nm):''} 👋</h2></div><button class="btn sm" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تقرير</button></div>${needToday()}${mtdCard()}${typeof depHomeCard==='function'?depHomeCard():''}
  <div class="smctl"><div class="smseg" role="tablist">${BD_MODES.map(([k,l])=>`<button type="button" role="tab" aria-selected="${D.mode===k}" data-smm="${k}">${l}</button>`).join('')}</div>
   <button type="button" class="smdate" data-rgopen="sm"><svg class="i"><use href="#i-cal"/></svg><span>${esc(D.R.from===D.R.to?D.R.from:D.R.from+' - '+D.R.to)}</span><small>${esc(D.R.label)}</small></button>
   <div class="smrow"><button type="button" class="smcmp ${cmp?'on':''}" data-smc aria-pressed="${cmp}"><i></i>مقارنة</button>
    ${D.all.length>1?`<button type="button" class="smflt ${D.sel.length?'on':''}" data-smflt><svg class="i" viewBox="0 0 24 24"><path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/></svg>تصفية${D.sel.length?` <b>${D.sel.map(esc).join('، ')}</b>`:''}</button>`:''}</div></div>
  <div class="smhero"><div class="smh1"><span>صافي المبيعات</span><a href="#wallet">عرض التفاصيل ‹</a></div>
   <div class="smh2"><b class="n">${fm(t.sales)}</b><small>ر.س</small>${cmp?smD(t.sales,q.sales):''}</div>
   <small class="smh3">${t.n} يومية${cmp?' · السابق '+fm(q.sales)+' ر.س':''}${D.mode==='d'?' · الرسم: آخر 7 أيام':''}</small>
   ${smLine([{name:'المبيعات',color:'#ffffff',vals:trend},...(prevT?[{name:'السابق',color:'#ffffff',vals:prevT,dash:1}]:[])],D.T.days.map(lab),{area:1,id:'h',h:120,label:'المبيعات'})}</div>
  ${missing.length?`<a class="smwarn" href="#daily">⚠️ ما وصلت يومية اليوم من: <b>${missing.map(esc).join('، ')}</b></a>`:''}
  <div class="smtiles">${tile('cash','النقد','💵')}${tile('cards','مدى والبطاقات','💳')}${tile('bank','التحويلات البنكية','🏦')}${tile('exp','مصروفات الفروع','🧾',1)}${tile('fees','رسوم الشبكة','🏷️',1)}${tile('rem','صافي النقد','💰','',box?`<i>في الصناديق ${fm(box)}</i>`:'')}</div>
  ${D.brs.length>1?`<div class="card smc"><header><h3>المبيعات حسب الفرع</h3><a href="#wallet" class="smlnk">عرض التقرير</a></header>
   <div class="smlg">${brSeries.map(s=>`<span><u style="background:${s.color}"></u>${esc(s.name)}</span>`).join('')}</div>${smLine(brSeries,D.T.days.map(lab),{id:'b',h:160,label:'المبيعات حسب الفرع'})}
   <div class="smbars">${D.brs.map((b,i)=>{const x=C.by[b]||{sales:0,n:0};const p=t.sales?x.sales/t.sales*100:0;return `<div><span><u style="background:${SM_PAL[i%SM_PAL.length]}"></u>${esc(b)}<small>${x.n} يومية</small></span><i><em style="width:${p}%;background:${SM_PAL[i%SM_PAL.length]}"></em></i><b class="n">${fm(x.sales)}</b><small class="n">${fm(p,0)}%</small></div>`}).join('')}</div></div>`:''}
  <div class="card smc"><header><h3>طرق الدفع</h3><a href="#wallet" class="smlnk">المحفظة المالية</a></header>
   <div class="smstack">${payM.filter(m=>m[1]).map(m=>`<i style="flex:${m[1]};background:${m[2]}"></i>`).join('')||'<i style="flex:1;background:var(--line)"></i>'}</div>
   <div class="smpm">${payM.map(m=>`<div><u style="background:${m[2]}"></u><span>${m[0]}</span><b class="n">${fm(m[1])}</b><small>${fm(t.sales?m[1]/t.sales*100:0,0)}%</small></div>`).join('')}</div></div>
  ${pots.length?`<div class="card smc"><header><h3>المصروفات</h3><a href="#spend" class="smlnk">فتح المصروفات</a></header><div class="smpots">${pots.map(({p,x})=>`<a href="#spend" data-sp="${p[0]}"><span>${p[2]}</span><small>${esc(p[1].replace(/^مصروفات /,''))}</small><b class="n">${fm(x.rem)}</b><i>صُرف ${fm(x.out)}</i></a>`).join('')}</div></div>`:''}
  ${pend||box?`<div class="card smc"><header><h3>يحتاج متابعة</h3></header><div class="smfu">${box?`<a href="#wallet" data-wbr="__cash"><span>💵</span><b>نقد في صناديق الفروع</b><b class="n">${fm(box)}</b></a>`:''}${pend?`<a href="#wallet" data-wbr="__cash"><span>🤝</span><b>طلبات استلام بانتظار الموافقة</b><b class="n">${pend}</b></a>`:''}</div></div>`:''}`};
document.addEventListener('click',e=>{const t=e.target;let b;
  if(b=t.closest('[data-smm]')){tabState.smM=b.dataset.smm;tabState.smR=null;render();return}
  if(t.closest('[data-smflt]')){gfOpen();return}
  if(t.closest('[data-smc]')){tabState.smC=!tabState.smC;render();return}
  if(b=t.closest('[data-smb]')){const k=b.dataset.smb;let s=GF().b;s=!k?[]:s.includes(k)?s.filter(x=>x!==k):[...s,k];GF().b=s;render();return}});
document.addEventListener('change',e=>{if(e.target.id==='smDate'&&e.target.value){tabState.smD=e.target.value;render()}});
PDF.summary=()=>{const D=smData(),t=D.C.tot,q=D.Q.tot;const cols=[['sales','صافي المبيعات'],['cash','النقد'],['cards','مدى والبطاقات'],['bank','التحويلات'],['exp','مصروفات الفروع'],['fees','رسوم الشبكة'],['rem','صافي النقد']];
  return {name:'ملخص-روشان-'+D.R.from,html:pdfHead('الملخص — '+D.R.label,null,['صافي المبيعات',fm(t.sales)+' ر.س'])+pk(cols.slice(0,4).map(([k,l])=>[l,t[k]]))+
   '<h2 data-b>الملخص'+(D.cmp?' مع المقارنة':'')+'</h2>'+ptable([{h:'البند',v:r=>r[1]},{h:esc(D.R.label),v:r=>t[r[0]],n:1},...(D.cmp?[{h:esc(D.P.label),v:r=>q[r[0]],n:1},{h:'التغير %',v:r=>q[r[0]]?fm((t[r[0]]-q[r[0]])/Math.abs(q[r[0]])*100,1)+'%':'-'}]:[])],cols)+
   '<h2 data-b>حسب الفرع</h2>'+ptable([{h:'الفرع',v:b=>b},{h:'اليوميات',v:b=>(D.C.by[b]||{}).n||0,n:1},...cols.map(([k,l])=>({h:l,v:b=>(D.C.by[b]||{})[k]||0,n:1}))],D.brs,['الإجمالي',t.n,...cols.map(([k])=>t[k])])+
   '<h2 data-b>يوم بيوم</h2>'+ptable([{h:'التاريخ',v:d=>d},...D.brs.map(b=>({h:b,v:d=>(D.C.perDay[d]||{})[b]||0,n:1})),{h:'الإجمالي',v:d=>Object.values(D.C.perDay[d]||{}).reduce((a,v)=>a+v,0),n:1}],D.R.days)+pfoot()}};

/* top of the home page: what needs you today — tap opens the thing itself */
function needToday(){if(!fullHome())return '';const a=alertsList(),n=a.length;if(!n)return (typeof daySumCard==='function'?daySumCard():'');const sh=a.slice(0,4);
  return `<div class="card ndt"><header><h3>يحتاجك اليوم</h3><small>${n}</small></header>${sh.map((x,i)=>`<a class="ndr ${x.bad?'bad':''}" href="#${x.h}" ${x.act?`data-ai="${i}"`:''}><i></i><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span><em>‹</em></a>`).join('')}${n>4?`<button type="button" class="ndmore" data-ndall>عرض الكل (${n})</button>`:''}</div>${typeof daySumCard==='function'?daySumCard():''}`}
document.addEventListener('click',e=>{if(e.target.closest('[data-ndall]'))followSheet('al')});

/* backup reminder: when the admin last downloaded a full backup (kept with the data, so any phone knows) */
function bkLast(){return (A.biz&&A.biz.lastBackup)||lsGet('roshan-lastbk')||null}
function bkMark(){const t=new Date().toISOString();lsSet('roshan-lastbk',t);if(isAdmin()){A.biz={...(A.biz||{}),lastBackup:t};try{commit('')}catch(e){}}}
function bkNow(){bkMark();saveFile(`روشان-نسخة-كاملة-${todayIso()}.json`,new Blob([JSON.stringify(exportBackup())],{type:'application/json'}));toast('تم تنزيل النسخة الاحتياطية ✓ — احفظها في ملفاتك أو Drive')}
/* home: this month's profit so far vs the same days of last month */
function mtdCard(){if(!fullHome()||!can('profit')||typeof pnl!=='function')return '';const ym=thisMonth();if(VM!==ym)return '';
  const d=new Date().getDate(),dd=String(d).padStart(2,'0'),pm=shiftYm(ym,-1),pe=Math.min(d,Number(ymEnd(pm).slice(8)));
  const o=pnl({from:ym+'-01',to:ym+'-'+dd,label:''}),q=pnl({from:pm+'-01',to:pm+'-'+String(pe).padStart(2,'0'),label:''});
  const dl=(a,b)=>{if(!b)return '';const p=Math.round((a-b)/Math.abs(b)*100);return `<em class="smdl ${p>=0?'up':'dn'}">${p>=0?'▲':'▼'} ${Math.abs(p)}%</em>`};
  return `<a class="card mtd" href="#profit"><div class="mtdh"><span>ربح ${esc(ymName(ym))} لين اليوم</span><small>مقارنة بأول ${d} ${d===1?'يوم':d<11?'أيام':'يوم'} من ${esc(ymName(pm))}</small></div>
   <div class="mtdv"><b class="n ${o.net<0?'bad':''}">${fm(Math.round(o.net))}</b><span>ر.س</span>${dl(o.net,q.net)}</div>
   <div class="mtdg"><span>المبيعات<b class="n">${fm(Math.round(o.sales))}</b>${dl(o.sales,q.sales)}</span><span>المصروفات<b class="n">${fm(Math.round(o.costsNet))}</b>${dl(o.costsNet,q.costsNet)}</span><span>الشهر الماضي<b class="n">${fm(Math.round(q.net))}</b></span></div>
   <small class="mtdn">تقريبي — الإيجار والرواتب تنسدد في أيام مختلفة كل شهر</small></a>`}

/* ===== home (owner): one interactive screen — what needs you, the period at a glance, and this month's commitments ===== */
function monthCommit(){const N=x=>Number(x)||0,ym=VM,inM=d=>String(d||'').slice(0,7)===ym;
  const st=(A.staff||[]).filter(s=>s.status!=='left'&&s.status!=='inactive');let pr=0,pp=0;st.forEach(s=>{const x=salOf(s);pr+=x.due;pp+=x.paid});
  const fx=(A.fixedExp||[]).filter(f=>!f.off);let fr=0,fp=0,fw=0;fx.forEach(f=>{fr+=N(f.amount);(A.spend||[]).filter(r=>r.pot==='fixed'&&r.dir==='out'&&r.fxId===f.id&&inM(r.date)).forEach(r=>{if(isPend(r))fw+=SPN(r.amt);else fp+=SPN(r.amt)})});
  const cp=(A.spend||[]).filter(r=>r.pot==='co'&&r.dir==='out'&&!isPend(r)&&inM(r.paidOn||r.date)).reduce((a,r)=>a+SPN(r.amt),0);let cd=0;(A.companies||[]).forEach(c=>{try{cd+=Math.max(0,N(coLedger(c.id).due))}catch(e){}});
  const dp=typeof spMonthUsed==='function'?spMonthUsed('dly',ym):0,db=typeof spBudget==='function'?spBudget('dly'):0;
  const L=[{k:'pay',ic:'👥',l:'الرواتب',req:r2s(pr),paid:r2s(pp),sub:`${st.length} موظف`},{k:'fixed',ic:'🗓',l:'المصروفات الثابتة',req:r2s(fr),paid:r2s(fp),wait:r2s(fw),sub:`${fx.length} بند`},
    {k:'co',ic:'🏭',l:'الشركات والموردين',req:r2s(cp+cd),paid:r2s(cp),sub:cd>0.009?`فواتير غير مسددة ${fm(cd)}`:'لا فواتير مستحقة'},{k:'dly',ic:'🧾',l:'المصروفات اليومية',req:r2s(Math.max(db,dp)),paid:r2s(dp),sub:db?`الميزانية ${fm(db)}`:'بدون ميزانية'}];
  {const op=(k,ic,l,extra)=>{const u=typeof spMonthUsed==='function'?spMonthUsed(k,ym):0,b=typeof spBudget==='function'?spBudget(k):0;L.push({k,ic,l,req:r2s(Math.max(b,u)),paid:r2s(u),sub:(b?`الميزانية ${fm(b)}`:'بدون ميزانية — حددها من البطاقة')+(extra||'')})};
   op('br','🏪','مصروفات الفروع');const w=typeof spPot==='function'?spPot('wh'):null;op('wh','📦','المستودع',w?` · باقي العهدة ${fm(w.rem)}`:'')}
  const T=f=>r2s(L.reduce((a,x)=>a+f(x),0));return {L,req:T(x=>x.req),paid:T(x=>x.paid),wait:T(x=>x.wait||0)}}
function commitCard(){if(!can('spend')&&!isAdmin())return '';const c=monthCommit();if(!c.req)return '';const left=r2s(Math.max(0,c.req-c.paid)),p=c.req?Math.min(100,c.paid/c.req*100):0;
  return `<div class="card hcm"><header><h3>التزامات ${esc(ymName(VM))}</h3><small>${fm(p,0)}% مدفوع</small></header>
   <div class="hcmt"><div><small>المطلوب</small><b class="n">${fm(c.req)}</b></div><div><small>المدفوع</small><b class="n good">${fm(c.paid)}</b></div><div><small>الباقي</small><b class="n ${left?'bad':''}">${fm(left)}</b></div></div>
   <div class="hcmbar"><i style="width:${p}%"></i></div>
   ${c.L.map(x=>{const q=x.req?Math.min(100,x.paid/x.req*100):0,r=r2s(Math.max(0,x.req-x.paid));return `<a class="hcmr" href="#spend" data-sp="${x.k}"><span class="hcmi">${x.ic}</span><span class="hcmn"><b>${x.l}</b><small>${esc(x.sub)}${x.wait?` · 🔒 ${fm(x.wait)} بانتظار التحويل`:''}</small><i class="hcmb"><em style="width:${q}%"></em></i></span><span class="hcmv"><b class="n">${fm(x.paid)}</b><small>من ${fm(x.req)}</small>${r?`<em>باقي ${fm(r)}</em>`:'<em class="ok">✓ مكتمل</em>'}</span></a>`}).join('')}</div>`}
/* running costs that have no fixed monthly amount: shown under the commitments for the full picture */
function opsRows(){const N=x=>Number(x)||0,ym=VM,bs=typeof myBranches==='function'?myBranches():[];let br=0;const by={gas:0,fuel:0,other:0};
  (A.days||[]).filter(d=>String(d.date).slice(0,7)===ym&&bs.includes(d.branch)).forEach(d=>expRowsOf(d).forEach(e=>{if(by[e.c]!=null){by[e.c]+=N(e.a);br+=N(e.a)}}));
  const w=typeof spPot==='function'?spPot('wh'):null;
  return `<div class="hops"><small>مصروفات التشغيل — للمعلومة، ما تدخل في الالتزامات</small></div>
   <a class="hcmr hop" href="#profit"><span class="hcmi">🏪</span><span class="hcmn"><b>مصروفات الفروع</b><small>غاز ${fm(by.gas)} · بنزين ${fm(by.fuel)} · أخرى ${fm(by.other)}</small></span><span class="hcmv"><b class="n">${fm(r2s(br))}</b><small>هالشهر</small></span></a>
   ${w?`<a class="hcmr hop" href="#spend" data-sp="wh"><span class="hcmi">📦</span><span class="hcmn"><b>المستودع</b><small>وصل العهدة ${fm(w.inn)} · انصرف ${fm(w.out)}</small></span><span class="hcmv"><b class="n">${fm(w.out)}</b><small>منصرف</small><em class="ok" style="color:var(--c1)">الباقي ${fm(w.rem)}</em></span></a>`:''}`}
{const _old=V.summary;V.summaryFull=_old;
V.summary=()=>{if(!(typeof fOn==='function'?fOn('newhome'):true))return _old();const D=smData(),{C,Q,cmp}=D;const t=C.tot,q=Q.tot;const nm=String(ME&&ME.name||'').trim().split(/\s+/)[0];
  const lab=d=>{const x=new Date(d+'T00:00');return D.T.days.length>8?String(x.getDate()):WD[x.getDay()].replace('ال','')};
  const trend=D.T.days.map(d=>Object.values(D.TR.perDay[d]||{}).reduce((a,v)=>a+v,0)),prevT=D.TP?prevRange(D.T).days.map(d=>Object.values(D.TP.perDay[d]||{}).reduce((a,v)=>a+v,0)):null;
  const K=tabState.smK||'s',al=fullHome()?alertsList():[];const today=todayIso(),missing=D.mode==='d'&&D.anchor===today?D.brs.filter(b=>!(A.days||[]).some(r=>r.date===today&&r.branch===b)):[];
  const payM=[['النقد',t.cash,'#12a36f','💵'],['مدى والبطاقات',t.cards,'#6d3df0','💳'],['التحويلات',t.bank,'#2f6fed','🏦']];
  const brSeries=D.brs.map((b,i)=>({name:b,color:SM_PAL[i%SM_PAL.length],vals:D.T.days.map(d=>(D.TR.perDay[d]||{})[b]||0)}));
  const pots=typeof spPot==='function'&&can('spend')?POTS.filter(p=>p[0]!=='br').map(p=>({p,x:spPot(p[0])})):[];
  const body=K==='b'&&D.brs.length>1?`<div class="smlg hlg">${brSeries.map(s=>`<span><u style="background:${s.color}"></u>${esc(s.name)}</span>`).join('')}</div>${smLine(brSeries.map(s=>({...s,color:'#ffffff',dash:s.color!==SM_PAL[0]?1:0})),D.T.days.map(lab),{id:'hb',h:110,label:'حسب الفرع'})}`
    :K==='p'?`<div class="hstack">${payM.filter(m=>m[1]).map(m=>`<i style="flex:${m[1]};background:${m[2]}"></i>`).join('')||'<i style="flex:1"></i>'}</div><div class="hpm">${payM.map(m=>`<div><span>${m[3]} ${m[0]}</span><b class="n">${fm(m[1])}</b><small>${fm(t.sales?m[1]/t.sales*100:0,0)}%</small></div>`).join('')}</div>`
    :smLine([{name:'المبيعات',color:'#ffffff',vals:trend},...(prevT?[{name:'السابق',color:'#ffffff',vals:prevT,dash:1}]:[])],D.T.days.map(lab),{area:1,id:'h',h:110,label:'المبيعات'});
  return `<div class="smhd"><div><small>${esc(dayLblFull(todayIso()))}</small><h2>مرحباً${nm?'، '+esc(nm):''} 👋</h2></div><div class="hhb">${isAdmin()&&fOn('daysum')?'<button type="button" class="btn sm" data-daysum>📤 ملخص</button>':''}<button class="btn sm" data-act="pdf"><svg class="i"><use href="#i-dl"/></svg>تقرير</button></div></div>
  ${al.length?`<div class="hnd"><div class="hndh"><b>يحتاجك</b><span>${al.length}</span><button type="button" data-ndall>الكل ‹</button></div><div class="hndr">${al.slice(0,8).map((x,i)=>`<a class="hndc ${x.bad?'bad':''}" href="#${x.h}" ${x.act?`data-ai="${i}"`:''}><b>${esc(x.t)}</b><small>${esc(x.s)}</small></a>`).join('')}</div></div>`:''}
  ${missing.length?`<a class="smwarn" href="#daily">⚠️ ما وصلت يومية اليوم من: <b>${missing.map(esc).join('، ')}</b></a>`:''}
  <div class="hctl"><div class="smseg" role="tablist">${BD_MODES.map(([k,l])=>`<button type="button" role="tab" aria-selected="${D.mode===k}" data-smm="${k}">${l}</button>`).join('')}</div><button type="button" class="hdate" data-rgopen="sm"><svg class="i"><use href="#i-cal"/></svg>${esc(D.R.label)}</button></div>
  <div class="smhero hhero"><div class="smh1"><span>صافي المبيعات</span><span class="hh1b"><button type="button" class="hcmp ${cmp?'on':''}" data-smc aria-pressed="${cmp}">مقارنة</button><a href="#wallet">التفاصيل ‹</a></span></div>
   <div class="smh2"><b class="n">${fm(t.sales)}</b><small>ر.س</small>${cmp?smD(t.sales,q.sales):''}</div>
   <small class="smh3">${t.n} يومية · صرف الفروع ${fm(t.exp)}${cmp?' · السابق '+fm(q.sales):''}</small>
   ${D.brs.length>1?`<div class="hbr">${D.brs.map((b,i)=>{const x=C.by[b]||{sales:0};const on=D.sel.includes(b);return `<button type="button" class="${on?'on':''}" data-smb="${esc(b)}"><u style="background:${SM_PAL[i%SM_PAL.length]}"></u>${esc(b)}<b class="n">${fm(x.sales)}</b><small>${fm(t.sales?x.sales/t.sales*100:0,0)}%</small></button>`}).join('')}${D.sel.length?'<button type="button" data-smb="">الكل</button>':''}</div>`:''}
   ${(()=>{const sl=[['المبيعات يوم بيوم',smLine([{name:'المبيعات',color:'#ffffff',vals:trend},...(prevT?[{name:'السابق',color:'#ffffff',vals:prevT,dash:1}]:[])],D.T.days.map(lab),{area:1,id:'h',h:110,label:'المبيعات'})],
      ...(D.brs.length>1?[['حسب الفرع',`<div class="smlg hlg">${brSeries.map((s,i)=>`<span><u style="background:${s.color}"></u>${esc(s.name)} ${fm((C.by[s.name]||{}).sales||0)}</span>`).join('')}</div>${smLine(brSeries.map((s,i)=>({...s,color:i?'#ffd166':'#ffffff'})),D.T.days.map(lab),{id:'hb',h:96,label:'حسب الفرع'})}`]]:[]),
      ['طرق الدفع',`<div class="hstack">${payM.filter(m=>m[1]).map(m=>`<i style="flex:${m[1]};background:${m[2]}"></i>`).join('')||'<i style="flex:1"></i>'}</div><div class="hpm">${payM.map(m=>`<div><span>${m[3]} ${m[0]}</span><b class="n">${fm(m[1])}</b><small>${fm(t.sales?m[1]/t.sales*100:0,0)}%</small></div>`).join('')}</div>`],
      ['الصرف من النقد',`<div class="hpm hexp"><div><span>💵 نقد المبيعات</span><b class="n">${fm(t.cash)}</b></div><div><span>🧾 صرف الفروع</span><b class="n">− ${fm(t.exp)}</b></div><div><span>🏷️ رسوم الشبكة</span><b class="n">− ${fm(t.fees)}</b></div><div class="tot"><span>💰 صافي النقد</span><b class="n">${fm(t.rem)}</b></div></div>`]];
     const P=!!tabState.hcarP;return `<div class="hcar ${P?'paused':''}" data-hcar><div class="hct">${sl.map(([h,c],i)=>`<div class="hcs"><div class="hcsh">${h}</div>${c}</div>`).join('')}</div></div><div class="hdots">${sl.map((x,i)=>`<i data-hdot="${i}"></i>`).join('')}<em>${P?'⏸ متوقف — اضغط للتشغيل':''}</em></div>`})()}</div></div>
  ${commitCard()}
  ${mtdCard()}${typeof depHomeCard==='function'?depHomeCard():''}
  ${pots.length?`<div class="card hpots"><header><h3>أرصدة بطاقات الصرف</h3><a href="#spend" class="smlnk">الكل</a></header><div class="hpotr">${pots.map(({p,x})=>`<a href="#spend" data-sp="${p[0]}"><span>${p[2]}</span><small>${esc(p[1].replace(/^مصروفات /,'').replace(/^المصروفات /,''))}</small><b class="n">${fm(x.rem)}</b></a>`).join('')}</div></div>`:''}`}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-smk]');if(!b)return;tabState.smK=b.dataset.smk;render()});

/* «المستحق» strip at the top of every spending card: what the month needs, what is paid, what is left */
function spDueStrip(k){if(typeof monthCommit!=='function')return '';const x=monthCommit().L.find(z=>z.k===k);if(!x||!x.req)return '';const left=r2s(Math.max(0,x.req-x.paid)),p=x.req?Math.min(100,x.paid/x.req*100):0;
  return `<div class="card spdue"><div class="hcmt"><div><small>المستحق ${esc(ymName(VM))}</small><b class="n">${fm(x.req)}</b></div><div><small>المدفوع</small><b class="n good">${fm(x.paid)}</b></div><div><small>المتبقي</small><b class="n ${left?'bad':''}">${fm(left)}</b></div></div><div class="hcmbar"><i style="width:${p}%"></i></div><p class="hint" style="margin:0 16px 10px">${esc(x.sub)}${x.wait?` · 🔒 منها ${fm(x.wait)} بانتظار التحويل`:''}</p></div>`}

/* the home carousel: moves by itself every 4 s, a tap pauses/resumes it, a finger swipe goes back and forth (works the same on every phone) */
(()=>{const T=el=>el.querySelector('.hct'),N=el=>T(el).children.length,rtl=el=>getComputedStyle(el).direction==='rtl';
 const show=(el,i,anim=1)=>{const n=N(el);if(!n)return;i=((i%n)+n)%n;tabState.hcarI=i;const t=T(el);t.style.transition=anim?'transform .45s ease':'none';t.style.transform=`translateX(${(rtl(el)?1:-1)*i*100}%)`;
   const d=el.nextElementSibling;if(d)d.querySelectorAll('[data-hdot]').forEach((x,k)=>x.classList.toggle('on',k===i))};
 const setP=(el,p)=>{tabState.hcarP=p;el.classList.toggle('paused',p);const m=el.nextElementSibling&&el.nextElementSibling.querySelector('em');if(m)m.textContent=p?'⏸ متوقف — اضغط للتشغيل':''};
 setInterval(()=>{const el=document.querySelector('[data-hcar]');if(!el||tabState.hcarP||document.hidden)return;if(el._touch&&Date.now()-el._touch<5000)return;show(el,(tabState.hcarI||0)+1)},4000);
 const wire=el=>{if(el._w)return;el._w=1;show(el,tabState.hcarI||0,0);let x0=0,y0=0,dx=0,drag=0,moved=0;
   el.addEventListener('touchstart',e=>{const p=e.touches[0];x0=p.clientX;y0=p.clientY;dx=0;drag=0;moved=0;el._touch=Date.now()},{passive:true});
   el.addEventListener('touchmove',e=>{const p=e.touches[0];const ddx=p.clientX-x0,ddy=p.clientY-y0;if(!drag&&Math.abs(ddx)>8&&Math.abs(ddx)>Math.abs(ddy))drag=1;if(!drag)return;moved=1;dx=ddx;e.preventDefault();
     const t=T(el),w=el.clientWidth||1,i=tabState.hcarI||0;t.style.transition='none';t.style.transform=`translateX(calc(${(rtl(el)?1:-1)*i*100}% + ${dx}px))`},{passive:false});
   el.addEventListener('touchend',()=>{el._touch=Date.now();if(drag){const w=el.clientWidth||1,i=tabState.hcarI||0;let step=Math.abs(dx)>w*0.18?(dx<0?1:-1):0;if(rtl(el))step=-step;show(el,i+step);el._swiped=Date.now()}drag=0});
   el.addEventListener('click',e=>{if(el._swiped&&Date.now()-el._swiped<400)return;setP(el,!tabState.hcarP)})};
 const scan=()=>document.querySelectorAll('[data-hcar]').forEach(wire);
 new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});setTimeout(scan,500);
 document.addEventListener('click',e=>{const d=e.target.closest&&e.target.closest('[data-hdot]');if(!d)return;const el=document.querySelector('[data-hcar]');if(el){show(el,+d.dataset.hdot);el._touch=Date.now()}});
})();
