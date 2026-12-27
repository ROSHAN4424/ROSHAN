/* ================= date range (Foodics-style picker) — used by wallet, expenses, boxes, summary and exports ================= */
const RG_WD=['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
const rgD=s=>new Date(s+'T00:00'),rgIso=d=>isoD(d);
function rgDays(from,to){const out=[];for(let d=rgD(from);d<=rgD(to);d.setDate(d.getDate()+1))out.push(rgIso(d));return out}
function rgLabel(f,t){const a=rgD(f),b=rgD(t);const dm=x=>x.getDate()+' '+MONTHS[x.getMonth()];
  if(f===t)return WD[a.getDay()]+' '+dm(a);
  if(a.getDate()===1&&f.slice(0,7)===t.slice(0,7)&&t===ymEnd(t.slice(0,7)))return MONTHS[a.getMonth()]+' '+a.getFullYear();
  return dm(a)+' – '+dm(b)+(a.getFullYear()!==b.getFullYear()?' '+b.getFullYear():'')}
/* ranges are asked for thousands of times per page (once per row) — build each one once */
const MKR=new Map();
function mkRange(f,t){if(t<f)[f,t]=[t,f];const k=f+'|'+t;let o=MKR.get(k);if(!o){if(MKR.size>300)MKR.clear();o={from:f,to:t,days:Object.freeze(rgDays(f,t)),label:rgLabel(f,t)};MKR.set(k,o)}return {...o}}
function prevRange(R){const a=rgD(R.from),b=rgD(R.to);
  if(a.getDate()===1&&R.to===ymEnd(R.to.slice(0,7))&&R.from.slice(0,7)===R.to.slice(0,7)){const p=new Date(a);p.setMonth(p.getMonth()-1);const ym=rgIso(p).slice(0,7);return mkRange(ym+'-01',ymEnd(ym))}
  const n=R.days.length;const e=new Date(a);e.setDate(e.getDate()-1);const s=new Date(e);s.setDate(s.getDate()-n+1);return mkRange(rgIso(s),rgIso(e))}
/* the page period: a picked range (kept while the header month stays the same) or the header month */
function RG(){const r=tabState.rng;if(r&&r.vm===VM)return {...mkRange(r.from,r.to),custom:1};return {...mkRange(VM+'-01',ymEnd(VM)),month:1}}
const inRG=d=>{const r=tabState.rng,c=r&&r.vm===VM,f=c?(r.from<r.to?r.from:r.to):VM+'-01',t=c?(r.from<r.to?r.to:r.from):ymEnd(VM),s=String(d||'').slice(0,10);return s>=f&&s<=t};
const rgChip=(tgt='g',noF)=>{const R=tgt==='sm'?smRange():RG();return `<div class="rgbar"><button type="button" class="rgchip" data-rgopen="${tgt}"><svg class="i"><use href="#i-cal"/></svg><span>${esc(R.label)}</span><em>▾</em></button>${tgt==='g'&&R.custom?'<button type="button" class="rgclr" data-rgclr aria-label="رجوع للشهر">✕</button>':''}${tgt==='g'&&!noF?(n=>`<button type="button" class="rgflt ${n?'on':''}" data-gfopen aria-label="تصفية">${GF_IC}<span>تصفية</span>${n?`<b>${n}</b>`:''}</button>`)(gfN()):''}</div>${tgt==='g'&&!noF?gfBar():''}`};
function rgPresets(){const t=todayIso(),d=rgD(t);const y=new Date(d);y.setDate(y.getDate()-1);
  const wkS=new Date(d);wkS.setDate(d.getDate()-((d.getDay()+1)%7));/* week starts Saturday */const wkE=new Date(wkS);wkE.setDate(wkS.getDate()+6);
  const pwS=new Date(wkS);pwS.setDate(pwS.getDate()-7);const pwE=new Date(wkS);pwE.setDate(pwE.getDate()-1);
  const ym=t.slice(0,7),pm=new Date(d.getFullYear(),d.getMonth()-1,1),pym=rgIso(pm).slice(0,7);
  return [['اليوم',t,t],['الأمس',rgIso(y),rgIso(y)],['هذا الأسبوع',rgIso(wkS),rgIso(wkE)],['الأسبوع السابق',rgIso(pwS),rgIso(pwE)],['هذا الشهر',ym+'-01',ymEnd(ym)],['الشهر السابق',pym+'-01',ymEnd(pym)]]}
/* picker state lives in RGP while the sheet is open */
let RGP=null;
function rgOpen(tgt,after){const R=tgt==='sm'?smRange():RG();RGP={tgt,after,a:R.from,b:R.to,view:R.to.slice(0,7),months:false,pick:0};rgDraw()}
function rgDraw(){const P=RGP;if(!P)return;const [y,m]=P.view.split('-').map(Number);const first=new Date(y,m-1,1),n=new Date(y,m,0).getDate();const lead=first.getDay();
  const lo=P.b&&P.b<P.a?P.b:P.a,hi=P.b&&P.b<P.a?P.a:(P.b||P.a);const today=todayIso();
  const cells=[];for(let i=0;i<lead;i++)cells.push('<span></span>');
  for(let d=1;d<=n;d++){const s=P.view+'-'+String(d).padStart(2,'0');const on=s>=lo&&s<=hi,edge=s===lo||s===hi;cells.push(`<button type="button" class="${on?'in':''} ${edge?'edge':''} ${s===today?'td':''}" data-rgd="${s}">${d}</button>`)}
  const body=P.months?`<div class="rgmon">${MONTHS.map((mn,i)=>{const ym=y+'-'+String(i+1).padStart(2,'0');return `<button type="button" class="${lo.slice(0,7)===ym&&hi===ymEnd(ym)&&lo===ym+'-01'?'on':''}" data-rgm="${ym}">${mn}</button>`}).join('')}</div>`
    :`<div class="rgwd">${RG_WD.map(w=>`<span>${w.slice(0,3)}</span>`).join('')}</div><div class="rgcal">${cells.join('')}</div>`;
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet rgs" role="dialog" aria-label="اختر الفترة"><div class="grab"></div>
   <div class="rgsel"><small>الفترة المختارة</small><b>${esc(rgLabel(lo,hi))}</b><small>${P.pick===1?'اختر يوم النهاية':'اضغط يوم للبداية ثم يوم للنهاية — أو اختر شهر كامل'}</small></div>
   <div class="rgnav"><button type="button" data-rgnav="-1" aria-label="السابق">‹</button><button type="button" class="rgttl" data-rgmv>${P.months?y:MONTHS[m-1]+' '+y} <em>▾</em></button><button type="button" data-rgnav="1" aria-label="التالي">›</button></div>
   ${body}
   <div class="rgpre">${rgPresets().map(([l,a,b])=>`<button type="button" class="${lo===a&&hi===b?'on':''}" data-rgp="${a}|${b}">${l}</button>`).join('')}</div>
   <div class="rgft"><button type="button" class="btn pri" data-rgok>تطبيق</button><button type="button" class="btn" data-rgx>إغلاق</button></div></div></div>`;
  $('#ov').onclick=e=>{if(e.target.id==='ov'){RGP=null;$('#ovl').innerHTML=''}}}
function rgApply(){const P=RGP;if(!P)return;let a=P.a,b=P.b||P.a;if(b<a)[a,b]=[b,a];RGP=null;$('#ovl').innerHTML='';
  if(P.tgt==='sm'){tabState.smR={from:a,to:b};tabState.smM='c'}
  else{const ym=b.slice(0,7);if(ym!==VM&&a.slice(0,7)!==VM){VM=ym;try{localStorage.setItem('roshan-vm',JSON.stringify(ym))}catch(e){}if(typeof refreshView==='function'){tabState.rng={from:a,to:b,vm:ym};refreshView();if(P.after)P.after();return}}
    tabState.rng=a===VM+'-01'&&b===ymEnd(VM)?null:{from:a,to:b,vm:VM}}
  render();if(P.after)P.after()}
document.addEventListener('click',e=>{const t=e.target;let b;
  if(b=t.closest('[data-rgopen]')){rgOpen(b.dataset.rgopen);return}
  if(t.closest('[data-rgclr]')){tabState.rng=null;render();return}
  if(!RGP)return;
  if(b=t.closest('[data-rgd]')){const s=b.dataset.rgd;if(RGP.pick===0){RGP.a=s;RGP.b=null;RGP.pick=1}else{RGP.b=s;RGP.pick=0}rgDraw();return}
  if(b=t.closest('[data-rgm]')){const ym=b.dataset.rgm;RGP.a=ym+'-01';RGP.b=ymEnd(ym);RGP.view=ym;RGP.months=false;RGP.pick=0;rgDraw();return}
  if(b=t.closest('[data-rgnav]')){const [y,m]=RGP.view.split('-').map(Number);const d=RGP.months?new Date(y+Number(b.dataset.rgnav),m-1,1):new Date(y,m-1+Number(b.dataset.rgnav),1);RGP.view=rgIso(d).slice(0,7);rgDraw();return}
  if(t.closest('[data-rgmv]')){RGP.months=!RGP.months;rgDraw();return}
  if(b=t.closest('[data-rgp]')){const [a,c]=b.dataset.rgp.split('|');RGP.a=a;RGP.b=c;RGP.view=c.slice(0,7);RGP.pick=0;rgDraw();return}
  if(t.closest('[data-rgok]')){rgApply();return}
  if(t.closest('[data-rgx]')){RGP=null;$('#ovl').innerHTML='';return}});
/* ---- Foodics-style branch filter sheet ---- */
function brFilter(key,all){const sel=new Set(tabState[key]||[]);
  $('#ovl').innerHTML=`<div class="ov" id="ov"><form class="modal" id="mf" novalidate><header><h3>تصفية</h3><button type="button" class="ib" style="display:grid" id="mx" aria-label="إغلاق"><svg class="i"><use href="#i-x"/></svg></button></header>
   <div class="mb"><div class="fl w"><label>الفروع</label><div class="bfl">${all.map((b,i)=>`<label class="bfo"><input type="checkbox" value="${esc(b)}" ${sel.has(b)?'checked':''}><u style="background:${SM_PAL[i%SM_PAL.length]}"></u><span>${esc(b)}</span></label>`).join('')}</div><small class="hint">بدون اختيار = كل الفروع</small></div></div>
   <footer><button class="btn pri" type="submit">تطبيق</button><button class="btn" type="button" id="mc">إغلاق</button><button class="btn" type="button" id="bfc">مسح</button></footer></form></div>`;
  const close=()=>$('#ovl').innerHTML='';$('#mx').onclick=$('#mc').onclick=close;$('#ov').onclick=e=>{if(e.target.id==='ov')close()};
  $('#bfc').onclick=()=>document.querySelectorAll('#mf .bfo input').forEach(i=>i.checked=false);
  $('#mf').onsubmit=e=>{e.preventDefault();tabState[key]=[...document.querySelectorAll('#mf .bfo input:checked')].map(i=>i.value);close();render()}}
/* ===== global «تصفية» (like Foodics): branches + payment methods — every page with the period chip follows it ===== */
function GF(){return tabState.gf||(tabState.gf={b:[],p:[]})}
const gfAllB=()=>myBranches().filter(b=>salesBranches(S).includes(b));
const gfB=list=>{const s=GF().b.filter(b=>list.includes(b));return s.length?s:list};
const gfP=keys=>{const s=GF().p.filter(k=>keys.includes(k));return s.length?s:keys};
const gfN=()=>GF().b.filter(b=>gfAllB().includes(b)).length+GF().p.length;
const GF_IC='<svg class="i" viewBox="0 0 24 24"><path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/></svg>';
function gfBar(){const g=GF(),bs=g.b.filter(b=>gfAllB().includes(b)),ps=g.p.map(k=>(WSRC().find(x=>x[0]===k)||[])[1]).filter(Boolean);if(!bs.length&&!ps.length)return '';
  return `<div class="gfbar">${bs.map(b=>`<span>🏪 ${esc(b)}</span>`).join('')}${ps.map(l=>`<span>💳 ${esc(l)}</span>`).join('')}<button type="button" data-gfclr>✕ مسح التصفية</button></div>`}
/* the Foodics table: payment method · value · days, for the period and the ticked branches */
function gfTable(bs,ps){const R=RG(),src=WSRC().filter(x=>!ps.length||ps.includes(x[0])),brs=bs.length?bs:gfAllB();const N=x=>Number(x)||0;
  const rows=src.map(([k,l])=>{let v=0,n=0;(A.days||[]).filter(d=>brs.includes(d.branch)&&String(d.date)>=R.from&&String(d.date)<=R.to).forEach(d=>{const r=adjRow(d);const x=k==='cash'?N(r.cash):k==='mada'?N(r.mada):k==='madaDriver'?N(r.madaDriver):N((r.bank||{})[k.slice(5)]);if(x){v+=x;n++}});return {l,v,n}}).filter(x=>x.v||!ps.length&&!x.l.startsWith('البنك'));
  const T=rows.reduce((a,x)=>a+x.v,0);
  return `<table class="gft"><thead><tr><th>طريقة الدفع</th><th>القيمة</th><th>الأيام</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.l)}</td><td class="n">${fm(x.v)}</td><td class="n">${x.n}</td></tr>`).join('')}</tbody><tfoot><tr><td>المجموع</td><td class="n">${fm(T)}</td><td></td></tr></tfoot></table><small class="hint">${esc(R.label)}${brs.length===gfAllB().length?' · كل الفروع':' · '+brs.map(esc).join('، ')}</small>`}
function gfOpen(){const g=GF(),all=gfAllB(),src=WSRC();const sel={b:new Set(g.b),p:new Set(g.p)};
  const opts={b:all.map(b=>[b,b]),p:src.map(([k,l])=>[k,l])};
  const dd=(k,l)=>`<div class="fl w"><label>${l}</label><div class="gdd" data-k="${k}"><button type="button" class="gddb" aria-expanded="false"><span class="gddv"></span><i></i></button>
     <div class="gddp" hidden><input type="text" class="gdds" placeholder="ابدأ الكتابة للبحث" autocomplete="off"><div class="gddl">${opts[k].map(([v,t])=>`<button type="button" class="gddo" data-v="${esc(v)}"><span>${esc(t)}</span><em>✓</em></button>`).join('')}</div></div></div></div>`;
  $('#ovl').innerHTML=`<div class="ov gfov" id="ov"><form class="modal gfm" id="mf" novalidate><header><h3>تصفية</h3><button type="button" class="ib gfx" id="mx" aria-label="إغلاق"><svg class="i"><use href="#i-x"/></svg></button></header>
   <div class="mb">${all.length>1?dd('b','الفروع'):''}${dd('p','طريقة الدفع')}</div>
   <footer><button class="btn pri" type="submit">تطبيق</button><button class="btn" type="button" id="mc">إغلاق</button>${g.b.length||g.p.length?'<button class="btn gfclr2" type="button" id="bfc">مسح</button>':''}</footer></form></div>`;
  const close=()=>$('#ovl').innerHTML='';$('#mx').onclick=$('#mc').onclick=close;$('#ov').onclick=e=>{if(e.target.id==='ov')close()};
  const paint=()=>document.querySelectorAll('#mf .gdd').forEach(d=>{const k=d.dataset.k,S=sel[k];const names=opts[k].filter(([v])=>S.has(v)).map(([,t])=>t);
    d.querySelector('.gddv').innerHTML=names.length?names.map(n=>`<b>${esc(n)}</b>`).join(''):'<u>غير محدد</u>';
    d.querySelectorAll('.gddo').forEach(o=>o.setAttribute('aria-selected',S.has(o.dataset.v)))});
  const shut=except=>document.querySelectorAll('#mf .gdd').forEach(d=>{if(d===except)return;d.querySelector('.gddp').hidden=true;d.querySelector('.gddb').setAttribute('aria-expanded','false')});
  document.querySelectorAll('#mf .gdd').forEach(d=>{const p=d.querySelector('.gddp'),q=d.querySelector('.gdds'),k=d.dataset.k;
    d.querySelector('.gddb').onclick=()=>{const open=p.hidden;shut(d);p.hidden=!open;d.querySelector('.gddb').setAttribute('aria-expanded',open);if(open){q.value='';q.oninput();q.focus()}};
    q.oninput=()=>{const t=q.value.trim();d.querySelectorAll('.gddo').forEach(o=>o.hidden=!!t&&!o.textContent.includes(t))};
    d.querySelectorAll('.gddo').forEach(o=>o.onclick=()=>{const v=o.dataset.v;sel[k].has(v)?sel[k].delete(v):sel[k].add(v);paint()})});
  $('#mf').addEventListener('click',e=>{if(!e.target.closest('.gdd'))shut()},true);
  if($('#bfc'))$('#bfc').onclick=()=>{sel.b.clear();sel.p.clear();paint()};
  paint();
  $('#mf').onsubmit=e=>{e.preventDefault();g.b=[...sel.b];g.p=[...sel.p];close();render()}}
document.addEventListener('click',e=>{const t=e.target;
  if(t.closest('[data-gfopen]')){gfOpen();return}
  if(t.closest('[data-gfclr]')){tabState.gf={b:[],p:[]};render()}});
