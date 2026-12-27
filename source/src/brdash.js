/* ================= branches dashboard: day / week / month, date, compare, branch filter ================= */
const BD_MODES=[['d','يوم'],['w','الأسبوع'],['m','شهر']];
const isoD=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function bdRange(mode,anchor,back=0){const a=new Date(anchor+'T00:00');
  if(mode==='d'){a.setDate(a.getDate()-back);const s=isoD(a);return {from:s,to:s,days:[s],label:dayLblFull(s)}}
  if(mode==='w'){a.setDate(a.getDate()-7*back);const e=new Date(a),s=new Date(a);s.setDate(s.getDate()-6);const days=[];for(let d=new Date(s);d<=e;d.setDate(d.getDate()+1))days.push(isoD(d));return {from:days[0],to:days[6],days,label:dayLblFull(days[0])+' ← '+dayLblFull(days[6])}}
  a.setDate(1);a.setMonth(a.getMonth()-back);const y=a.getFullYear(),m=a.getMonth(),n=new Date(y,m+1,0).getDate(),days=[];for(let i=1;i<=n;i++)days.push(isoD(new Date(y,m,i)));return {from:days[0],to:days[n-1],days,label:MONTHS[m]+' '+y}}
const dayLblFull=s=>{const x=new Date(s+'T00:00');return WD[x.getDay()]+' '+x.getDate()+' '+MONTHS[x.getMonth()]};
function bdRow(r0){const r=adjRow(r0);const N=x=>Number(x)||0;const bank=Object.values(r.bank||{}).reduce((a,v)=>a+N(v),0),cash=N(r.cash),cards=N(r.mada)+N(r.madaDriver),exp=N(r.wh)+N(r.gas)+N(r.fuel)+N(r.other)+N(r.pd);
  return {sales:cash+bank+cards,cash,bank,cards,exp,rem:cash-exp,fees:typeof cardFees==='function'?cardFees({cardFees:A.cardFees||[]},r,cards):0,recv:r.received?(r.recvAmt!=null?N(r.recvAmt):cash-exp):0,box:!r.received&&cash-exp>0?cash-exp:recvLeft(r0||r),diff:diffSigned(r0)}}
function bdAgg(R,brs){const rows=(A.days||[]).filter(r=>r.date>=R.from&&r.date<=R.to&&brs.includes(r.branch));const z=()=>({sales:0,cash:0,bank:0,cards:0,exp:0,rem:0,fees:0,recv:0,box:0,diff:0,n:0});
  const tot=z(),by={},perDay={};brs.forEach(b=>by[b]=z());R.days.forEach(d=>perDay[d]={});
  for(const r of rows){const x=bdRow(r);for(const k in x){tot[k]+=x[k];by[r.branch][k]+=x[k]}tot.n++;by[r.branch].n++;perDay[r.date][r.branch]=(perDay[r.date][r.branch]||0)+x.sales}
  return {tot,by,perDay,rows}}
V.brdash=()=>{
  const all=myBranches(),mode=tabState.bdM||'d',anchor=tabState.bdD||(VM===thisMonth()?todayIso():ymEnd(VM));const cmp=!!tabState.bdC;
  const sel=GF().b.filter(b=>all.includes(b));const brs=sel.length?sel:all;
  const R=bdRange(mode,anchor),P=bdRange(mode,anchor,1),C=bdAgg(R,brs),Q=cmp?bdAgg(P,brs):null;
  const dl=(a,b,inv)=>{if(!cmp)return '';if(!b)return a?'<span class="dlt up">جديد</span>':'';const p=(a-b)/Math.abs(b)*100,up=p>=0;return `<span class="dlt ${(up!==!!inv)?'up':'dn'}">${up?'▲':'▼'} ${fm(Math.abs(p),1)}%</span>`};
  const card=(k,l,inv,cls='',sub='')=>`<div class="bdk ${cls}"><span>${l}</span><b class="n">${fm(C.tot[k])}</b><small>${dl(C.tot[k],Q&&Q.tot[k],inv)}${cmp?` <i>السابق ${fm(Q.tot[k])}</i>`:sub}</small></div>`;
  const pal=['var(--c1)','var(--c2)','#e9a23b','#0f8a5f','#d93a3a'];
  return `<div class="bdctl">
    <div class="bdseg" role="group" aria-label="الفترة">${BD_MODES.map(([k,l])=>`<button type="button" data-bdm="${k}" aria-pressed="${mode===k}">${l}</button>`).join('')}</div>
    <div class="bdrow"><button type="button" class="ib bdnav" data-bdnav="-1" aria-label="السابق">›</button><label class="bddate"><svg class="i"><use href="#i-cal"/></svg><input type="date" id="bdDate" value="${anchor}"><span>${esc(R.label)}</span></label><button type="button" class="ib bdnav" data-bdnav="1" aria-label="التالي">‹</button></div>
    <div class="bdrow2"><label class="bdtog"><input type="checkbox" id="bdCmp" ${cmp?'checked':''}><i></i>مقارنة بالفترة السابقة</label>
     <div class="bdflt" role="group" aria-label="الفروع"><button type="button" data-bdb="" aria-pressed="${!sel.length}">كل الفروع</button>${all.map(b=>`<button type="button" data-bdb="${esc(b)}" aria-pressed="${sel.includes(b)}">${esc(b)}</button>`).join('')}</div></div></div>
   <div class="bdks">${card('sales','المبيعات',0,'main',` <i>${C.tot.n} يومية</i>`)}${card('cash','الكاش')}${card('cards','البطاقات (مدى)')}${card('bank','التحويلات')}${card('exp','مصروفات من النقد',1)}${card('rem','صافي النقد')}${card('box','في صندوق الفروع (لم يُستلم)',1,C.tot.box?'warn':'')}${card('diff','فروقات فودكس',1,C.tot.diff<0?'bad':'')}</div>
   <div class="card"><header><h3>المبيعات ${mode==='d'?'حسب الفرع':'يومياً'}</h3>${cmp?'<small>الخط المتقطع = الفترة السابقة</small>':''}</header><div class="bd">${bdChart(R,C,P,Q,brs,mode,pal)}</div></div>
   <div class="card"><header><h3>الفروع وصناديقها</h3><small>${esc(R.label)}</small></header><div class="bdbr">${brs.map((b,i)=>{const x=C.by[b],y=Q&&Q.by[b];return `<div class="bdb"><div class="bdbh"><i style="background:${pal[i%5]}"></i><b>فرع ${esc(b)}</b><span class="n">${fm(x.sales)}</span>${y?dl(x.sales,y.sales):''}</div>
     <div class="bdbg"><span>كاش<b class="n">${fm(x.cash)}</b></span><span>بطاقات<b class="n">${fm(x.cards)}</b></span><span>تحويلات<b class="n">${fm(x.bank)}</b></span><span>مصروفات<b class="n">${fm(x.exp)}</b></span><span>رسوم بطاقات<b class="n">${fm(x.fees)}</b></span><span>صافي النقد<b class="n">${fm(x.rem)}</b></span><span>مستلم<b class="n good">${fm(x.recv)}</b></span><span class="${x.box?'warn':''}">في الصندوق<b class="n">${fm(x.box)}</b></span></div>
     <small class="bdn">${x.n} يومية${x.diff?` · فرق فودكس <b class="n ${x.diff<0?'bad':''}">${fm(x.diff)}</b>`:''}</small></div>`}).join('')}</div></div>`;
};
function bdChart(R,C,P,Q,brs,mode,pal){
  if(mode==='d'){const mx=Math.max(1,...brs.map(b=>Math.max(C.by[b].sales,Q?Q.by[b].sales:0)));
    return `<div class="bdbars">${brs.map((b,i)=>`<div class="bdbar"><span>${esc(b)}</span><div><i style="width:${C.by[b].sales/mx*100}%;background:${pal[i%5]}"></i>${Q?`<i class="pv" style="width:${Q.by[b].sales/mx*100}%"></i>`:''}</div><b class="n">${fm(C.by[b].sales)}</b></div>`).join('')}</div>`}
  const W=640,H=200,pl=44,pb=22,pt=8,n=R.days.length,iw=W-pl-8,ih=H-pb-pt;
  const cur=R.days.map(d=>brs.reduce((a,b)=>a+(C.perDay[d][b]||0),0)),prv=Q?P.days.map(d=>brs.reduce((a,b)=>a+(Q.perDay[d]&&Q.perDay[d][b]||0),0)):[];
  const mx=Math.max(1,...cur,...prv),x=i=>pl+(n<2?iw/2:i*iw/(n-1)),y=v=>pt+ih-ih*v/mx;
  const line=(arr,cls)=>arr.length?`<polyline class="${cls}" points="${arr.map((v,i)=>x(i)+','+y(v)).join(' ')}"/>`:'';
  let g='';for(let k=0;k<=4;k++){const v=mx*k/4,yy=y(v);g+=`<line x1="${pl}" x2="${W-8}" y1="${yy}" y2="${yy}" stroke="var(--line)"/><text x="${pl-6}" y="${yy+4}" text-anchor="end" font-size="11" fill="var(--mute)">${v>=1000?fm(v/1000,1)+'k':fm(v)}</text>`}
  const step=n>14?5:1;R.days.forEach((d,i)=>{if(i%step===0||i===n-1)g+=`<text x="${x(i)}" y="${H-5}" text-anchor="middle" font-size="11" fill="var(--mute)">${Number(d.slice(8))}</text>`});
  return `<svg class="bdsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="المبيعات"><g direction="ltr">${g}${line(prv,'pv')}${line(cur,'cu')}${cur.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3" class="cu"><title>${R.days[i]}: ${fm(v)}</title></circle>`).join('')}</g></svg>`;
}
document.addEventListener('click',e=>{
  const m=e.target.closest('[data-bdm]');if(m){tabState.bdM=m.dataset.bdm;render();return}
  const nv=e.target.closest('[data-bdnav]');if(nv){const mode=tabState.bdM||'d',a=new Date((tabState.bdD||(VM===thisMonth()?todayIso():ymEnd(VM)))+'T00:00'),s=Number(nv.dataset.bdnav);
    if(mode==='d')a.setDate(a.getDate()+s);else if(mode==='w')a.setDate(a.getDate()+7*s);else a.setMonth(a.getMonth()+s);tabState.bdD=isoD(a);render();return}
  const b=e.target.closest('[data-bdb]');if(b){const v=b.dataset.bdb;let s=GF().b;s=!v?[]:s.includes(v)?s.filter(x=>x!==v):[...s,v];GF().b=s;render();return}
  const ht=e.target.closest('[data-htab]');if(ht){tabState.homeTab=ht.dataset.htab;render();return}});
document.addEventListener('change',e=>{if(e.target.id==='bdDate'&&e.target.value){tabState.bdD=e.target.value;render()}if(e.target.id==='bdCmp'){tabState.bdC=e.target.checked;render()}});
