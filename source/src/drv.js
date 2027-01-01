/* ================= السواقين: delivery orders, live tracking, end-of-night settlement (demo first: window.ROSHAN_DRV) =================
   order  A.drv[] k:'o' {id,no,date,branch,inv,amt,pay:'mada'|'cash'|'tr',loc:{lat,lng,url},addr,cust,drv,lim(min),st:'new'|'go'|'arr'|'back'|'x',tGo,tArr,tBack,paid,by,at}
   settle A.drv[] k:'s' {id,date,branch,drv,exp:{mada,cash,tr},got:{mada,cash,tr},n,note,by,at}
   live position: the driver's own session doc (kv/sess_<uid>).geo = {lat,lng,acc,at,ord} — no new rules needed; local/demo keeps it on this device */
const drvOn=()=>!!window.ROSHAN_DRV;
const DRV_PAY=[['mada','مدى (جهاز السواق)'],['cash','نقد'],['tr','تحويل']];
const DRV_PL=k=>(DRV_PAY.find(x=>x[0]===k)||[,k])[1].replace(' (جهاز السواق)','');
const DRV_ST={new:'بانتظار الانطلاق',go:'في الطريق',arr:'عند الزبون',back:'رجع للفرع',x:'ملغي'};
const drvList=()=>(A.drv||[]);
const drvOrders=()=>drvList().filter(x=>x.k==='o');
const drvUsers=br=>USERS.filter(u=>u.role==='driver'&&u.active!==false&&(!br||!u.branch||u.branch==='all'||u.branch===br));
const drvMin=ms=>Math.max(0,Math.round(ms/60000));
const drvEl=x=>{const v=x.tGo?((x.tBack?Date.parse(x.tBack):Date.now())-Date.parse(x.tGo)):0;return isFinite(v)&&v>0?v:0};
const drvPct=x=>x.lim&&x.tGo?Math.max(0,Math.min(100,Math.round(drvEl(x)/(Number(x.lim)*60000)*100)))||0:0;
const drvLeft=x=>x.lim&&x.tGo&&!x.tBack?Number(x.lim)*60000-drvEl(x):null;
/* ---- Google Maps / WhatsApp / Apple Maps link → coordinates ---- */
function drvParse(s){s=String(s||'').trim();if(!s)return null;const num='(-?\\d{1,3}\\.\\d{3,})';let m;
  const pats=[new RegExp('@'+num+','+num),new RegExp('[?&](?:q|query|ll|daddr|destination|center)=(?:loc:)?'+num+'(?:,|%2C)\\s*'+num),new RegExp('!3d'+num+'!4d'+num),new RegExp('^'+num+'\\s*[, ]\\s*'+num+'$'),new RegExp(num+',\\s*'+num)];
  for(const p of pats){m=s.match(p);if(m){const lat=+m[1],lng=+m[2];if(Math.abs(lat)<=90&&Math.abs(lng)<=180)return {lat,lng}}}return null}
const drvShort=s=>/maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs/i.test(String(s||''));
const drvGmap=l=>l&&l.lat!=null?`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`:(l&&l.url)||'';
function drvDist(a,b){if(!a||!b||a.lat==null||b.lat==null)return null;const R=6371,r=x=>x*Math.PI/180,dLa=r(b.lat-a.lat),dLo=r(b.lng-a.lng);const h=Math.sin(dLa/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
const drvEta=km=>km==null?null:Math.max(2,Math.round(km*1.35/28*60)); /* road ≈ 1.35× straight line, ≈28 km/h in town */
/* ---- live position ---- */
const DRV_LS=u=>(window.ROSHAN_DEMO?'roshan-demo5-':'roshan-local-')+'geo-'+String(u).toLowerCase();
function drvGeoOf(un){const u=USERS.find(x=>String(x.username).toLowerCase()===String(un).toLowerCase());
  if(FB_ON){const g=u&&u.uid&&(window.GEO||{})[u.uid];return g||null}try{return JSON.parse(localStorage.getItem(DRV_LS(un))||'null')}catch(e){return null}}
async function drvPush(g){try{if(FB_ON&&AUTHN&&AUTHN.currentUser){await DB.doc('kv/sess_'+AUTHN.currentUser.uid).set({geo:g,lvl:'p'},{merge:true})}else localStorage.setItem(DRV_LS(ME.username),JSON.stringify(g))}catch(e){}}
let DRV_W=null,DRV_LAST=0,DRV_LOCK=null;
function drvTrack(on,ord){if(!navigator.geolocation)return toast('جوالك ما يدعم تحديد الموقع');
  if(!on){if(DRV_W!=null){navigator.geolocation.clearWatch(DRV_W);DRV_W=null}try{DRV_LOCK&&DRV_LOCK.release();DRV_LOCK=null}catch(e){}drvPush({off:1,at:new Date().toISOString()});return}
  if(DRV_W!=null)return;try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>DRV_LOCK=l).catch(()=>{})}catch(e){}
  DRV_W=navigator.geolocation.watchPosition(p=>{const now=Date.now();if(now-DRV_LAST<12000)return;DRV_LAST=now;
    drvPush({lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy||0),sp:p.coords.speed||0,at:new Date().toISOString(),ord:ord||''})},
    e=>{toast(e.code===1?'لازم تسمح للبرنامج بالموقع عشان الكاشير يتابعك':'ما قدرنا نحدد موقعك')},{enableHighAccuracy:true,maximumAge:5000,timeout:20000})}
/* ---- map (Leaflet + free tiles, loaded only when a map opens) ---- */
let DRV_LF=null;
function drvLeaflet(){if(window.L&&window.L.map)return Promise.resolve(window.L);if(DRV_LF)return DRV_LF;
  DRV_LF=new Promise((res,rej)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';document.head.appendChild(c);
    const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';s.onload=()=>res(window.L);s.onerror=()=>{DRV_LF=null;rej()};document.head.appendChild(s)});return DRV_LF}
let DRV_MAP=null,DRV_LAY=null,DRV_FIT=false,DRV_FITN=0;
const drvPin=(L,cls,txt)=>L.divIcon({className:'dpin '+cls,html:`<span>${txt}</span>`,iconSize:[34,34],iconAnchor:[17,17]});
async function drvMapDraw(){const el=document.getElementById('drvMap');if(!el)return;let L;try{L=await drvLeaflet()}catch(e){el.innerHTML='<div class="dmapx">الخريطة تحتاج إنترنت — حاول مرة ثانية</div>';return}
  if(DRV_MAP&&DRV_MAP._container!==el&&!DRV_MAP._container.isConnected){el.replaceWith(DRV_MAP._container)}
  else if(!DRV_MAP||DRV_MAP._container!==el){if(DRV_MAP)try{DRV_MAP.remove()}catch(e){}DRV_MAP=L.map(el,{zoomControl:false,attributionControl:true}).setView([17.49,44.13],12);DRV_FIT=false;
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',{maxZoom:19,subdomains:'abcd',attribution:'© OpenStreetMap · © CARTO'}).addTo(DRV_MAP);L.control.zoom({position:'bottomleft'}).addTo(DRV_MAP);DRV_LAY=L.layerGroup().addTo(DRV_MAP)}
  DRV_LAY.clearLayers();const pts=[];const br=tabState.drvBr;
  const bl=((A.biz||{}).brLoc||{})[br];if(bl){L.marker([bl.lat,bl.lng],{icon:drvPin(L,'dshop','🏪')}).addTo(DRV_LAY).bindTooltip('فرع '+br);pts.push([bl.lat,bl.lng])}
  drvOrders().filter(x=>x.branch===br&&['new','go','arr'].includes(x.st)&&x.date===todayIso()).forEach(x=>{if(x.loc&&x.loc.lat!=null){L.marker([x.loc.lat,x.loc.lng],{icon:drvPin(L,'dcust'+(drvLeft(x)!=null&&drvLeft(x)<0?' late':''),'#'+x.no)}).addTo(DRV_LAY).bindTooltip(`طلب #${x.no} · ${esc(nameOf(x.drv))}`);pts.push([x.loc.lat,x.loc.lng])}});
  drvUsers(br).forEach(u=>{const g=drvGeoOf(u.username);if(!g||g.off||g.lat==null)return;const old=Date.now()-Date.parse(g.at)>3*60000;
    const o=drvOrders().find(x=>x.drv===u.username&&['go','arr'].includes(x.st));L.marker([g.lat,g.lng],{icon:drvPin(L,'ddrv'+(old?' old':''),esc(String(u.name||u.username).trim().slice(0,1)))}).addTo(DRV_LAY).bindTooltip(`${esc(u.name)} · ${old?'آخر موقع قبل '+drvMin(Date.now()-Date.parse(g.at))+' د':'الحين'}`);pts.push([g.lat,g.lng]);
    if(o&&o.loc&&o.loc.lat!=null)L.polyline([[g.lat,g.lng],[o.loc.lat,o.loc.lng]],{color:'#5b2bd6',weight:3,dashArray:'6 8',opacity:.8}).addTo(DRV_LAY)});
  if(pts.length&&(!DRV_FIT||pts.length!==DRV_FITN)){DRV_FIT=true;DRV_FITN=pts.length;if(pts.length===1)DRV_MAP.setView(pts[0],14);else DRV_MAP.fitBounds(pts,{padding:[40,40],maxZoom:15})}setTimeout(()=>{try{DRV_MAP.invalidateSize()}catch(e){}},60)}
/* ---- cashier / owner page ---- */
function drvCard(x){const left=drvLeft(x),late=left!=null&&left<0,g=drvGeoOf(x.drv),km=g&&!g.off?drvDist(g,x.loc):null;const pct=drvPct(x);
  const live=x.st==='go'?(km!=null?`يبعد ${km<1?Math.round(km*1000)+' م':km.toFixed(1)+' كم'} · يوصل بعد ${drvEta(km)} د تقريباً`:'ينتظر موقع السواق'):x.st==='arr'?'وصل عند الزبون':x.st==='new'?'ما انطلق للحين':'';
  return `<div class="dord ${late?'late':''} st-${x.st}" data-drvo="${x.id}"><div class="dtop"><b>#${x.no} · فاتورة ${esc(x.inv||'—')}</b><span class="dst">${DRV_ST[x.st]||''}</span></div>
   <div class="drow"><span>🛵 ${esc(nameOf(x.drv))}</span><span class="n">${fm(x.amt)} ر.س · ${DRV_PL(x.pay)}</span></div>
   ${x.st==='go'||x.st==='arr'?`<div class="dbar"><i style="width:${pct}%"></i></div><div class="drow sm"><span>${live}</span><span class="${late?'bad':''}">${late?'متأخر '+drvMin(-left)+' د':'باقي '+drvMin(left)+' د من '+x.lim}</span></div>`:`<div class="drow sm"><span>${live||esc(x.addr||'')}</span><span>الوقت المسموح ${x.lim||'—'} د</span></div>`}</div>`}
V.drv=()=>{if(!drvOn())return '<div class="empty card">غير مفعّل</div>';const brs=myBranches();if(!tabState.drvBr||!brs.includes(tabState.drvBr))tabState.drvBr=brs[0];const br=tabState.drvBr,td=todayIso();
  const ord=drvOrders().filter(x=>x.branch===br&&x.date===td);const act=ord.filter(x=>['new','go','arr'].includes(x.st)),done=ord.filter(x=>x.st==='back');const late=act.filter(x=>drvLeft(x)!=null&&drvLeft(x)<0).length;
  const ds=drvUsers(br);
  return `<div class="ph"><div><h2>السواقين</h2><p>طلبات التوصيل اليوم · ${act.length} شغّال${late?` · <b class="bad">${late} متأخر</b>`:''} · ${done.length} راجع</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-drvnew>＋ طلب توصيل</button><button class="btn" data-drvset>تسوية آخر الليل</button>${window.ROSHAN_DEMO?'<button class="btn" data-drvsim>▶︎ محاكاة السواق</button>':''}</div></div>
   ${brs.length>1?`<div class="seg" style="margin-bottom:10px">${brs.map(b=>`<button type="button" data-drvbr="${esc(b)}" aria-pressed="${b===br}">${esc(b)}</button>`).join('')}</div>`:''}
   <div class="dmapw"><div id="drvMap" class="dmap"></div>${((A.biz||{}).brLoc||{})[br]?'':(isAdmin()?`<button class="btn sm dmapset" data-drvbrloc>📍 حدّد موقع الفرع</button>`:'')}</div>
   ${ds.length?`<div class="dchips">${ds.map(u=>{const g=drvGeoOf(u.username),o=act.find(x=>x.drv===u.username&&x.st!=='new');const on=g&&!g.off&&g.at&&Date.now()-Date.parse(g.at)<3*60000;return `<span class="dchip ${o?'busy':'free'}"><i class="${on?'on':''}"></i>${esc(u.name)}<small>${o?DRV_ST[o.st]:'متاح'}</small></span>`}).join('')}</div>`:`<div class="hint">ما فيه سواقين لهذا الفرع — ${isAdmin()?'أضف حساب سائق من الإعدادات ← المستخدمين':'اطلب من المدير يضيف حساب السواق'}</div>`}
   <div class="dlist">${act.map(drvCard).join('')||'<div class="empty card">ما فيه طلبات شغّالة الحين</div>'}</div>
   ${done.length?`<details class="card dtodayd"><summary>الطلبات اللي رجعت اليوم (${done.length})</summary><div class="dlist">${done.map(x=>`<div class="dord st-back" data-drvo="${x.id}"><div class="drow"><b>#${x.no} · ${esc(nameOf(x.drv))}</b><span class="n">${fm(x.amt)} · ${DRV_PL(x.paid||x.pay)}</span></div><div class="drow sm"><span>المدة ${drvMin(drvEl(x))} د من ${x.lim||'—'}</span><span class="${x.lim&&drvEl(x)>x.lim*60000?'bad':'ok'}">${x.lim&&drvEl(x)>x.lim*60000?'متأخر':'في الوقت'}</span></div></div>`).join('')}</div></details>`:''}`};
function drvForm(id){const x=id?drvOrders().find(o=>o.id===id):null;const br=x?x.branch:tabState.drvBr;const ds=drvUsers(br);if(!ds.length&&!x)return toast('أضف حساب سائق لهذا الفرع أول');
  openForm({title:x?`طلب #${x.no}`:'طلب توصيل جديد',row:x?{...x,link:(x.loc&&x.loc.url)||(x.loc&&x.loc.lat!=null?x.loc.lat+','+x.loc.lng:'')}:{pay:'mada',lim:(A.biz||{}).drvLim||30,drv:ds.length===1?ds[0].username:''},
    hint:'الصق رابط موقع الزبون من قوقل ماب أو من الواتساب (اللي يرسله الزبون). يطلع على الخريطة، والسواق يفتحه بضغطة.',
    fields:[{k:'inv',l:'رقم الفاتورة',t:'text',req:1},{k:'amt',l:'مبلغ الفاتورة',t:'num',req:1},{k:'pay',l:'طريقة الدفع',t:'seg',o:()=>DRV_PAY,req:1,w:1},
      {k:'link',l:'موقع الزبون (الصق الرابط)',t:'text',req:1,w:1,valid:v=>drvParse(v)||drvShort(v)||/^https?:/.test(v||'')?'':'الصق رابط قوقل ماب أو إحداثيات مثل 17.49, 44.13'},
      {k:'cust',l:'جوال الزبون',t:'text'},{k:'addr',l:'وصف المكان (اختياري)',t:'text'},
      {k:'drv',l:'السواق',t:'seg',o:()=>ds.map(u=>[u.username,u.name]),req:1,w:1},{k:'lim',l:'الوقت المسموح للتوصيل والرجوع (دقيقة)',t:'num',req:1}],
    onSave:o=>{const p=drvParse(o.link);const loc={url:/^https?:/.test(o.link||'')?o.link:'',lat:p?p.lat:null,lng:p?p.lng:null};
      const rec={inv:o.inv,amt:+o.amt||0,pay:o.pay,loc,cust:o.cust||'',addr:o.addr||'',drv:o.drv,lim:+o.lim||30};
      if(x){Object.assign(x,rec);audit('تعديل','السواقين','طلب #'+x.no)}else{A.drv=A.drv||[];const no=1+Math.max(0,...drvOrders().filter(d=>d.date===todayIso()).map(d=>+d.no||0));
        A.drv.push({k:'o',id:uid('do'),no,date:todayIso(),branch:br,st:'new',...rec,by:ME.username,at:new Date().toISOString()});audit('إضافة','السواقين','طلب #'+no+' · '+nameOf(o.drv))}
      $('#ovl').innerHTML='';commit(x?'تم تعديل الطلب ✓':(p?'انرسل الطلب للسواق ✓':'انرسل الطلب ✓ — الرابط مختصر، السواق يفتحه من قوقل ماب'),'drv')},
    onDel:x&&x.st==='new'?()=>{x.st='x';audit('إلغاء','السواقين','طلب #'+x.no);$('#ovl').innerHTML='';commit('انلغى الطلب','drv')}:null})}
function drvBrLoc(){const br=tabState.drvBr;openForm({title:'موقع فرع '+br,row:{},hint:'افتح قوقل ماب على الفرع، اضغط مطوّل على مكانه وانسخ الإحداثيات أو الرابط والصقه هنا.',fields:[{k:'link',l:'رابط أو إحداثيات الفرع',t:'text',req:1,w:1,valid:v=>drvParse(v)?'':'ما قدرنا نقرا الموقع — الصق الإحداثيات مثل 17.49, 44.13'}],
  onSave:o=>{const p=drvParse(o.link);A.biz=A.biz||{};A.biz.brLoc=Object.assign({},A.biz.brLoc||{},{[br]:p});$('#ovl').innerHTML='';DRV_FIT=false;commit('انحفظ موقع الفرع ✓','meta')}})}
/* ---- end-of-night settlement per driver ---- */
function drvSetForm(){const br=tabState.drvBr,td=todayIso();const ds=drvUsers(br);if(!ds.length)return toast('ما فيه سواقين');
  const exp=un=>{const o=drvOrders().filter(x=>x.branch===br&&x.date===td&&x.drv===un&&['arr','back'].includes(x.st));const e={mada:0,cash:0,tr:0,n:o.length};o.forEach(x=>e[x.paid||x.pay]=(e[x.paid||x.pay]||0)+(+x.amt||0));return e};
  const first=ds[0].username;const e0=exp(first);
  openForm({title:'تسوية السواق — آخر الليل',row:{drv:first},hint:'اختر السواق، وطابق اللي معه: تقرير جهاز المدى، والنقد اللي سلّمه، والتحويلات اللي وصلت الحساب. البرنامج يحسب الفرق.',
    fields:[{k:'drv',l:'السواق',t:'seg',o:()=>ds.map(u=>[u.username,u.name]),req:1,w:1},{k:'mada',l:'إجمالي جهاز المدى (من التقرير)',t:'num',req:1},{k:'cash',l:'النقد اللي سلّمه',t:'num',req:1},{k:'tr',l:'التحويلات اللي وصلت',t:'num',req:1},{k:'note',l:'ملاحظة',t:'text',w:1}],
    onSave:o=>{const e=exp(o.drv);const got={mada:+o.mada||0,cash:+o.cash||0,tr:+o.tr||0};A.drv=A.drv||[];A.drv.push({k:'s',id:uid('ds'),date:td,branch:br,drv:o.drv,exp:{mada:e.mada,cash:e.cash,tr:e.tr},got,n:e.n,note:o.note||'',by:ME.username,at:new Date().toISOString()});
      const d=(got.mada+got.cash+got.tr)-(e.mada+e.cash+e.tr);audit('تسوية','السواقين',nameOf(o.drv)+' · فرق '+fm(d));$('#ovl').innerHTML='';commit(Math.abs(d)<0.01?'التسوية مطابقة ✓':`انحفظت التسوية · ${d<0?'ناقص':'زايد'} ${fm(Math.abs(d))} ر.س`,'drv');setTimeout(()=>drvSetView(A.drv[A.drv.length-1].id),300)}});
  const paint=()=>{const sg=document.querySelector('#mf [data-k="drv"]');if(!sg)return;const e=exp(sg.dataset.v||first);let box=document.getElementById('drvExp');if(!box){box=document.createElement('div');box.id='drvExp';box.className='dexp';sg.closest('.fl').after(box)}
    box.innerHTML=`<b>المفروض معه (${e.n} طلب)</b><span>مدى <b class="n">${fm(e.mada)}</b></span><span>نقد <b class="n">${fm(e.cash)}</b></span><span>تحويل <b class="n">${fm(e.tr)}</b></span>`};
  paint();$('#mf').addEventListener('change',paint)}
function drvSetView(id){const s=drvList().find(x=>x.id===id);if(!s)return;const row=(l,k)=>{const d=(s.got[k]||0)-(s.exp[k]||0);return `<tr><td>${l}</td><td class="n">${fm(s.exp[k])}</td><td class="n">${fm(s.got[k])}</td><td class="n ${Math.abs(d)<0.01?'ok':d<0?'bad':'warn'}">${Math.abs(d)<0.01?'✓':(d<0?'−':'+')+fm(Math.abs(d))}</td></tr>`};
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog"><div class="grab"></div><h3>تسوية ${esc(nameOf(s.drv))} · ${s.n} طلب</h3><table class="dset"><tr><th></th><th>المفروض</th><th>المستلم</th><th>الفرق</th></tr>${row('مدى','mada')}${row('نقد','cash')}${row('تحويل','tr')}</table>${s.note?`<p>${esc(s.note)}</p>`:''}<button class="btn" id="dsx" style="width:100%">تم</button></div></div>`;
  $('#dsx').onclick=()=>$('#ovl').innerHTML='';$('#ov').onclick=e=>{if(e.target.id==='ov')$('#ovl').innerHTML=''}}
/* ---- the driver's own screen ---- */
V.drvme=()=>{const td=todayIso();const mine=drvOrders().filter(x=>x.drv===ME.username&&x.date===td);const act=mine.filter(x=>['new','go','arr'].includes(x.st)),done=mine.filter(x=>x.st==='back');
  const on=act.some(x=>x.st==='go'||x.st==='arr');if(on)drvTrack(true,(act.find(x=>x.st!=='new')||{}).id);
  return `<div class="ph"><div><h2>طلباتي</h2><p>${esc(ME.name)} · ${act.length} طلب شغّال · ${done.length} خلصت اليوم</p></div></div>
   ${on?`<div class="hint dlivehint">📡 موقعك يوصل للكاشير — خلّ البرنامج مفتوح لين ترجع للفرع</div>`:''}
   <div class="dlist">${act.map(x=>{const left=drvLeft(x),late=left!=null&&left<0;return `<div class="dord big ${late?'late':''} st-${x.st}"><div class="dtop"><b>#${x.no} · فاتورة ${esc(x.inv||'—')}</b><span class="dst">${DRV_ST[x.st]}</span></div>
     <div class="damt"><b class="n">${fm(x.amt)}</b> ر.س · ${DRV_PL(x.paid||x.pay)}</div>${x.addr?`<div class="drow sm"><span>📍 ${esc(x.addr)}</span></div>`:''}${x.cust?`<div class="drow sm"><a href="tel:${esc(x.cust)}">📞 ${esc(x.cust)}</a></div>`:''}
     ${x.st!=='new'?`<div class="dbar"><i style="width:${drvPct(x)}%"></i></div><div class="drow sm"><span>الوقت المسموح ${x.lim} د</span><span class="${late?'bad':''}">${late?'متأخر '+drvMin(-left)+' د':'باقي '+drvMin(left)+' د'}</span></div>`:`<div class="drow sm"><span>عندك ${x.lim} دقيقة توصل الطلب وترجع</span></div>`}
     <div class="dacts">${drvGmap(x.loc)?`<a class="btn" href="${esc(drvGmap(x.loc))}" target="_blank" rel="noopener">🗺️ افتح الموقع</a>`:''}${x.st==='new'?`<button class="btn pri" data-drvgo="${x.id}">انطلقت</button>`:x.st==='go'?`<button class="btn pri" data-drvarr="${x.id}">وصلت للزبون</button>`:`<button class="btn pri" data-drvback="${x.id}">رجعت للفرع</button>`}</div></div>`}).join('')||'<div class="empty card">ما عندك طلبات الحين 👍</div>'}</div>
   ${done.length?`<div class="card"><header><h3>خلصت اليوم</h3><small>${done.length}</small></header><div class="wdays">${done.map(x=>`<div><span>#${x.no} · ${DRV_PL(x.paid||x.pay)}</span><b class="n">${fm(x.amt)}</b></div>`).join('')}</div></div>`:''}`};
function drvStep(id,st){const x=drvOrders().find(o=>o.id===id);if(!x)return;const now=new Date().toISOString();
  if(st==='go'){x.st='go';x.tGo=now;drvTrack(true,x.id)}else if(st==='arr'){x.st='arr';x.tArr=now}else if(st==='back'){x.st='back';x.tBack=now;if(!drvOrders().some(o=>o.drv===ME.username&&['go','arr'].includes(o.st)))drvTrack(false)}
  audit(DRV_ST[x.st],'السواقين','طلب #'+x.no);commit(st==='go'?'بالتوفيق — موقعك يوصل للكاشير':st==='arr'?'تم ✓':'رجعت ✓','drv')}
function drvPaid(id){const x=drvOrders().find(o=>o.id===id);if(!x)return;
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog"><div class="grab"></div><h3>وصلت — كيف دفع الزبون؟</h3><p>الفاتورة ${fm(x.amt)} ر.س</p><div class="qgrid">${DRV_PAY.map(([k,l])=>`<button type="button" data-dp="${k}" class="${k===x.pay?'on':''}"><b>${l}</b></button>`).join('')}</div></div></div>`;
  $('#ov').onclick=e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}const b=e.target.closest('[data-dp]');if(!b)return;x.paid=b.dataset.dp;$('#ovl').innerHTML='';drvStep(id,'arr')}}
document.addEventListener('click',e=>{if(!drvOn())return;const t=e.target.closest('[data-drvsim],[data-drvnew],[data-drvset],[data-drvbr],[data-drvo],[data-drvgo],[data-drvarr],[data-drvback],[data-drvbrloc]');if(!t)return;
  if(t.dataset.drvsim!=null)return drvSim();if(t.dataset.drvnew!=null)return drvForm();if(t.dataset.drvset!=null)return drvSetForm();if(t.dataset.drvbrloc!=null)return drvBrLoc();
  if(t.dataset.drvbr){tabState.drvBr=t.dataset.drvbr;DRV_FIT=false;return render()}if(t.dataset.drvgo)return drvStep(t.dataset.drvgo,'go');if(t.dataset.drvarr)return drvPaid(t.dataset.drvarr);if(t.dataset.drvback)return drvStep(t.dataset.drvback,'back');
  if(t.dataset.drvo){const x=drvOrders().find(o=>o.id===t.dataset.drvo);if(x&&x.st!=='back')drvForm(x.id)}});
/* nav: owner gets «السواقين» under Home, staff get their own tab, the driver gets only «طلباتي» */
if(drvOn()){try{if(window.V2T){const t=V2T.find(x=>x.k==='today');if(t&&!t.kids.some(k=>k[0]==='drv'))t.kids.push(['drv','السواقين'])}}catch(e){}
  const mi=TABS.findIndex(t=>t.k==='more');TABS.splice(mi<0?TABS.length:mi,0,{k:'drvt',l:'السواقين',ic:'i-drv',groups:[['',[['drv','السواقين']]]]},{k:'drvme',l:'طلباتي',ic:'i-drv',groups:[['',[['drvme','طلباتي']]]]});
  document.addEventListener('DOMContentLoaded',()=>{});const sp=document.createElementNS('http://www.w3.org/2000/svg','svg');sp.setAttribute('aria-hidden','true');sp.style.display='none';
  sp.innerHTML='<symbol id="i-drv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h6l3-7h3M13 10h-3l-2 4M15 6h2.5"/></symbol>';(document.body||document.documentElement).appendChild(sp)}
/* live refresh: the cashier page redraws its map and timers every 15 s; the driver's list every 30 s */
setInterval(()=>{if(!drvOn()||!ME)return;const v=cur();if(v==='drv'){if(document.querySelector('#ovl .ov'))return;render()}else if(v==='drvme'&&!document.querySelector('#ovl .ov'))render()},15000);
{const _rd=render;render=function(){const x=_rd.apply(this,arguments);try{if(drvOn()){document.body.classList.toggle('drvrole',!!(ME&&ME.role==='driver'));if(cur()==='drv')drvMapDraw()}}catch(e){}return x}}

/* demo only: one phone plays the driver — he sets off and moves toward the customer so the map and timers can be seen */
function drvSim(){const br=tabState.drvBr;const o=drvOrders().find(x=>x.branch===br&&x.date===todayIso()&&['new','go'].includes(x.st)&&x.loc&&x.loc.lat!=null);if(!o)return toast('أضف طلب فيه موقع الزبون أول');
  const from=((A.biz||{}).brLoc||{})[br]||{lat:o.loc.lat+0.03,lng:o.loc.lng-0.025};if(o.st==='new'){o.st='go';o.tGo=new Date().toISOString();commit('','drv')}
  let i=0;const N=30;clearInterval(window.__drvSim);window.__drvSim=setInterval(()=>{i++;const k=Math.min(1,i/N);const g={lat:from.lat+(o.loc.lat-from.lat)*k+Math.sin(i/3)*0.0006,lng:from.lng+(o.loc.lng-from.lng)*k,acc:12,at:new Date().toISOString(),ord:o.id};
    try{localStorage.setItem(DRV_LS(o.drv),JSON.stringify(g))}catch(e){}if(cur()==='drv')drvMapDraw();if(k>=1)clearInterval(window.__drvSim)},2000);toast('السواق انطلق — تابعه على الخريطة')}
