/* ---- simple role screens (cashier / warehouse keeper / partner) + admin «شوف كأنك» preview ---- */
/* preview turned off by the owner: clear any leftover preview state */
let SIMP='';try{sessionStorage.removeItem('roshan-simp')}catch(e){}
const simpHK=()=>can('home')?'home':'summary';
const SIMP_L={entry:'الكاشير',wh:'أمين المستودع',partner:'الشريك'};
function simpRole(){if(!ME)return '';if(SIMP&&isAdmin())return SIMP;if(isAdmin()||!(A.biz&&A.biz.simpleUI))return '';
  if(isPartner())return 'partner';if(typeof isCustody==='function'&&isCustody())return 'wh';if(can('daily'))return 'entry';return ''}
function simpSet(r){SIMP=r||'';try{r?sessionStorage.setItem('roshan-simp',r):sessionStorage.removeItem('roshan-simp')}catch(e){}location.hash='#'+(r?simpHK():'summary');render();scrollTo(0,0)}
const simpRef=()=>{const t=todayIso();return VM===t.slice(0,7)?Number(t.slice(8)):Number(ymEnd(VM).slice(8))};
const simpHi=()=>{const h=new Date().getHours();return (h<12?'صباح الخير':'مساء الخير')+'، '+esc(SIMP&&isAdmin()?SIMP_L[SIMP]:(ME.name||''))};

function simpEntry(){const bs=myBranches(),d=simpRef(),dt=dateFromDay(d),yd=d>1?dateFromDay(d-1):null;
  const row=(b,x)=>(A.days||[]).find(r=>r.branch===b&&r.date===x);
  const big=bs.map(b=>{const r=row(b,dt);return `<button type="button" class="smbig ${r?'ok':''}" data-slip="${esc(b)}|${d}"><span class="smi">${r?'✅':'📝'}</span><span><b>يومية اليوم</b><small>فرع ${esc(b)} · ${esc(dayLbl(dt))}</small></span><em>${r?'عرض':'ابدأ'}</em></button>`}).join('');
  const yst=yd?bs.map(b=>{const r=row(b,yd);return `<button type="button" class="smst ${r?'ok':'bad'}" data-slip="${esc(b)}|${d-1}"><b>${r?'✓':'!'}</b><span>أمس · فرع ${esc(b)}<small>${r?'محفوظة':'ناقصة — اضغط وكمّلها'}</small></span></button>`}).join(''):'';
  const ret=(A.days||[]).filter(r=>r.returnedAt&&bs.includes(r.branch));
  const hand=(A.days||[]).filter(r=>bs.includes(r.branch)&&!r.handedBy&&!r.received&&dayRem(r)>0&&String(r.date)<=dt);
  const handT=hand.reduce((a,r)=>a+dayRem(r),0);
  return `<div class="smh"><h2>${simpHi()}</h2><small>${esc(ymName(VM))}</small></div>
   <div class="smwrap">${big}
   ${ret.length?`<div class="smwarn"><b>↩️ مرجعة لك للتعديل</b>${ret.map(r=>`<button type="button" class="smst bad" data-slip="${esc(r.branch)}|${Number(String(r.date).slice(8))}"><b>✎</b><span>فرع ${esc(r.branch)} · ${esc(dayLbl(r.date))}<small>${esc(r.returnNote||'بدون ملاحظة')}</small></span></button>`).join('')}</div>`:''}
   ${yst?`<div class="smsec"><h3>حالة أمس</h3>${yst}</div>`:''}
   <div class="smcash"><span>💵 نقد عندك ما سلّمته</span><b class="n">${fm(handT)}</b><small>${hand.length?hand.length+' يومية':'كل شي مسلّم ✓'}</small></div></div>`}

function simpWh(){const av=typeof whAvail==='function'?whAvail():0,ym=VM;
  const outs=(A.spend||[]).filter(r=>r.pot==='wh'&&r.dir==='out'&&String(r.date).slice(0,7)===ym&&!(typeof isPend==='function'&&isPend(r)))
    .sort((a,b)=>String(b.date).localeCompare(a.date)||String(b.at||'').localeCompare(a.at||''));
  const tot=outs.reduce((a,r)=>a+SPN(r.amt),0);
  return `<div class="smh"><h2>${simpHi()}</h2><small>${esc(ymName(VM))}</small></div>
   <div class="smwrap"><div class="smbal"><span>📦 رصيد العهدة</span><b class="n">${fm(av)}</b><small>ر.س متاح للصرف</small></div>
   ${typeof whPendCard==='function'?whPendCard():''}
   <div class="smgrid">
    <button type="button" class="smtile pri" data-simpgo="qr"><span>📷</span><b>فاتورة QR</b><small>صوّر الرمز ويتعبى كل شي</small></button>
    <button type="button" class="smtile" data-simpgo="op"><span>🔧</span><b>صرف تشغيلي</b><small>عشاء عمال، أجور إصلاح…</small></button>
    <button type="button" class="smtile" data-whret><span>↩️</span><b>إرجاع عهدة</b><small>رجّع الباقي للمدير</small></button></div>
   <div class="smsec"><h3>مصروفاتي هالشهر <small class="n">${fm(tot)}</small></h3>${outs.slice(0,6).map(r=>`<div class="smli"><span><b>${esc(r.desc||r.coName||'—')}</b><small>${esc(dayLbl(r.date))}${r.coName&&r.desc?' · '+esc(r.coName):''}</small></span><b class="n">${fm(r.amt)}</b></div>`).join('')||'<div class="smli"><small>ما فيه مصروفات</small></div>'}</div></div>`}

function simpPartner(){const R=RG(),o=pnl(R),P=pnlPartners();const nm=SIMP&&isAdmin()?P[0]:(P.find(p=>p===ME.name||p===ME.partner)||P[0]);
  const s=(pnlSplit(o,R).find(x=>x.p===nm))||{pct:0,share:0,open:0,due:0};
  return `<div class="smh"><h2>${simpHi()}</h2><small>${esc(R.label)}${nm?' · '+esc(nm):''}</small></div>
   <div class="smwrap"><div class="smbal"><span>📈 صافي ربح الشهر</span><b class="n">${fm(o.net)}</b><small>ر.س</small></div>
   <div class="smkp"><div><span>نصيبك (${fm(s.pct)}٪)</span><b class="n">${fm(s.share)}</b></div><div><span>عليك ديون</span><b class="n bad">${fm(s.open)}</b></div><div><span>المتبقي لك</span><b class="n ok">${fm(s.due)}</b></div></div>
   <div class="smgrid two"><a class="smtile" href="#profit"><span>🧾</span><b>كشف الأرباح</b><small>التفاصيل والمصروفات</small></a><a class="smtile" href="#pdebts"><span>🤝</span><b>ديوني وسدادي</b><small>كل الحركات</small></a></div>
   <p class="smnote">👁 كل شي هنا للعرض فقط</p></div>`}

function simpHome(){const r=simpRole();return r==='wh'?simpWh():r==='partner'?simpPartner():simpEntry()}
const SIMP_NAV={entry:[['home','i-home','الرئيسية'],['daily','i-cal','اليومية'],['mywallet','i-wallet','محفظتي']],
  wh:[['home','i-home','الرئيسية'],['spend','i-spend','حركات العهدة'],['invoices','i-doc','الفواتير']],
  partner:[['home','i-home','الرئيسية'],['profit','i-chart','الأرباح'],['pdebts','i-wallet','ديوني']]};
function simpBar(){let b=document.getElementById('simpBar');const r=SIMP&&isAdmin()?SIMP:'';
  if(!r){if(b)b.remove();document.body.classList.remove('simp');return}
  if(!b){b=document.createElement('div');b.id='simpBar';document.body.appendChild(b)}
  b.innerHTML=`<span>👁 معاينة: واجهة <b>${SIMP_L[r]}</b></span><span class="smsw">${Object.keys(SIMP_L).filter(k=>k!==r).map(k=>`<button type="button" data-simp="${k}">${SIMP_L[k]}</button>`).join('')}<button type="button" class="x" data-simp="">✕ رجوع</button></span>`;document.body.classList.add('simp')}
{const _bn3=buildNav,_ht3=hubTabs;
 buildNav=function(){simpBar();const r=simpRole();if(!r)return _bn3();const v=cur(),tb=$('#tabbar');tb.classList.add('nofab');
  tb.innerHTML=SIMP_NAV[r].map(t=>t[0]==='home'?[simpHK(),t[1],t[2]]:t).filter(t=>V[t[0]]).map(([k,ic,l])=>`<a href="#${k}" class="tb1 ${v===k||(k===simpHK()&&(v==='home'||v==='summary'))?'on':''}"><span class="tbi"><svg class="i"><use href="#${ic}"/></svg></span><span>${l}</span></a>`).join('')};
 hubTabs=function(v){return simpRole()?'':_ht3(v)};
 const _vh=V.home,_vs=V.summary;V.home=()=>simpRole()?simpHome():_vh();if(_vs)V.summary=()=>simpRole()?simpHome():_vs();
 }
function simpPick(){if(!isAdmin()||SIMP)return '';return `<div class="card smpick"><header><h3>👁 شوف التطبيق كأنك…</h3></header><p class="hint">تشوف بالضبط وش يطلع للموظف — للمعاينة بس، ما يتغير شي</p><div class="smpb">${Object.entries(SIMP_L).map(([k,l])=>`<button type="button" class="btn" data-simp="${k}">${k==='entry'?'🧾':k==='wh'?'📦':'🤝'} ${l}</button>`).join('')}</div></div>`}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  const s=t.closest('[data-simp]');if(s){e.preventDefault();simpSet(s.dataset.simp);return}
  const g=t.closest('[data-simpgo]');if(g){e.preventDefault();spOutForm('wh');const k=g.dataset.simpgo;
    setTimeout(()=>{if(k==='op'){const b=document.querySelector('#mf [data-k=xk] button[data-v=op]');b&&b.click()}else{const q=document.querySelector('#mf .qrbtn');q&&q.click()}},250)}},true);
