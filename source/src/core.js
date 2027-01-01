/* ================= core: continuous store, month view, sync, auth ================= */
const MONTHLY={vatIn:'date',days:'date',warehouse:'date',whIn:'date',expenses:'date',partnerDebts:'date',debtMoves:'date',fundMoves:'date',payroll:'month',spend:'date',deps:'date',drv:'date',shifts:'date',audit:'t'};
const SINGLE=['creditors','permits','empDocs','funds','staff','companies','fixedExp','cars','vatQ','owners'];
const DATA_KEYS=[...Object.keys(MONTHLY),...SINGLE];
/* ---- data privacy: every kv doc carries lvl 'p' (staff may read) or 's' (owner + partners only; the server rules enforce it).
   salary + partner-debt payments live in spendS.<ym>, owner/partner log lines in auditS.<ym>, partner shares in 'secure'. */
const SENS_POTS=['pay','pdpay'],SPLIT_BACK={spendS:'spend',auditS:'audit'};
const SENS_IDS=['payroll','partnerDebts','debtMoves','staff','auth','secure','spendS','auditS'];
const lvlOf=id=>SENS_IDS.includes(String(id).split('.')[0])?'s':'p';
let MEM_ROLE=null,MIGR=false;const LVL={};const fullRead=()=>!FB_ON||(ME?(ME.role==='admin'||ME.role==='partner'):(MEM_ROLE==='admin'||MEM_ROLE==='partner'));
const ownerU=un=>{const u=(USERS||[]).find(x=>String(x.username).toLowerCase()===String(un||'').toLowerCase());return !!u&&(u.role==='admin'||u.role==='partner')};
const KEYS=DATA_KEYS;
const DEF_LISTS={salesBranches:['الغويلا','الشرفة'],branches:['الغويلا','الشرفة','المستودع','إدارة روشان'],paySources:['النقد','المدى','حساب الراجحي - المؤسسة','حساب الأهلي - المؤسسة'],
 bankAccounts:['حساب الراجحي - المؤسسة','حساب الأهلي - المؤسسة'],txTypes:['فاتورة','عربون'],depStatus:['معلق','محول لفاتورة','ملغي'],debtKinds:['فاتورة جديدة','سداد فاتورة سابقه','رجيع فاتورة','رجيع بعد سداد'],origins:['المستودع','إدارة روشان','الغويلا','الشرفة'],
 creditorTypes:['مورد','خدمات','إيجار','جهة حكومية','أخرى'],spenders:[],expenseItems:['المستودع'],warehouseItems:[],employees:[],partners:[],otherNotes:[],permitTypes:[],jobTitles:['شيف غربي','شيف شرقي','شيف معجنات وموالح','مساعد شيف','سائق','كاشير','مندوب','أمين مستودع'],nationalities:['السعودية 🇸🇦','مصر 🇪🇬','سوريا 🇸🇾','بنغلاديش 🇧🇩','الهند 🇮🇳','اليمن 🇾🇪','قبائل نازحة'],fundReasons:['طوارئ وأزمات','مواسم وأعياد','صيانة وأعطال','شراء معدات','أخرى']};
const DEF_POLICY=['الإيداع في كل صندوق إلزامي كل شهر قبل يوم الاستحقاق المحدد له.','إذا وصل الصندوق إلى سقفه يتوقف الإيداع فيه تلقائياً.','السحب من أي صندوق للغرض المخصص له فقط، ويسجّله المدير وحده مع ذكر السبب.','لا يجوز سحب أكثر من رصيد الصندوق.','الصندوق الذي سُحب منه يُعاد تعبئته من الإيداعات الشهرية التالية حتى يرجع لسقفه.'];
const clone=o=>JSON.parse(JSON.stringify(o));
const thisMonth=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const todayIso=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const DEF_FEES=[{k:'mada',n:'مدى',pct:0.8,fix:0},{k:'visa',n:'فيزا',pct:2.5,fix:1},{k:'master',n:'ماستركارد',pct:2.5,fix:1},{k:'amex',n:'أمريكان إكسبريس',pct:2.75,fix:1}];
let A={shop:'حلويات روشان',biz:{},cardFees:DEF_FEES.map(x=>({...x})),lists:clone(DEF_LISTS),fundPolicy:DEF_POLICY.slice(),updated:''};DATA_KEYS.forEach(k=>A[k]=[]);
let ARCH={months:{}},VM=(()=>{try{const v=JSON.parse(localStorage.getItem('roshan-vm')||'null');return /^\d{4}-\d{2}$/.test(v)?v:thisMonth()}catch(e){return thisMonth()}})();
let S=monthView(A,VM);
let IMPORTED=-1,USERS=[],AUTH={},ME=null,DB=null,loaded=false,legacyPending=false;
const refreshView=()=>{S=monthView(A,VM)};
function setVM(ym){VM=ym;try{localStorage.setItem('roshan-vm',JSON.stringify(ym))}catch(e){}refreshView()}
const shiftYm=(ym,n)=>{const [y,m]=ym.split('-').map(Number);const d=new Date(y,m-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const ymName=ym=>{const [y,m]=ym.split('-').map(Number);return MONTHS[m-1]+' '+y};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FMF={};const fm=(x,d=2)=>{x=Number(x)||0;return (FMF[d]||(FMF[d]=new Intl.NumberFormat('en-US',{maximumFractionDigits:d,minimumFractionDigits:0}))).format(x)};
const money=x=>`<span class="n">${fm(x)}</span>`;
const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const mName=()=>ymName(VM);
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const tag=(t,c)=>`<span class="tag ${c||''}">${esc(t)}</span>`;
const stTag=s=>tag(s,/غير مسدد|متأخر|منتهية|ملغي|ولم|فوري/.test(s)?'bad':/جزئي|قريب|تنبيه|مرحل|معلق|بانتظار|غير مؤكد|زائد|مستحق/.test(s)?'warn':/مسدد|مغلق|سارية|محول|مكتمل|السقف/.test(s)?'ok':'');
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function toast(t,ms){const e=document.createElement('div');e.className='toast';e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),ms||2400)}
function setSync(t,c){const e=$('#sync');e.textContent=t;e.title=t;e.setAttribute('aria-label',t);e.className=c||''}
/* date helpers for forms: a record of the viewed month keeps its day; new ones default to today (or day 1 of a past month) */
const defDay=()=>VM===thisMonth()?new Date().getDate():1;
const defDate=()=>VM===thisMonth()?todayIso():VM+'-01';
const dateFromDay=d=>VM+'-'+String(Math.max(1,Math.min(Number(d)||1,Number(ymEnd(VM).slice(8))))).padStart(2,'0');
const dayOfRow=r=>r.date?Number(String(r.date).slice(8,10)):r.day;

/* --- sections & permissions --- */
const SECTIONS=[['home','لوحة التحكم','i-home',''],['daily','اليومية (إدخال)','i-ex','الإيرادات'],['spend','المصروفات (مستودع)','i-spend','المصروفات والالتزامات'],['branches','سجل الفروع الشهري','i-br','الإيرادات'],
 ['warehouse','المستودع','i-wh','المصروفات والالتزامات'],['vat','ضريبة القيمة المضافة','i-doc','المصروفات والالتزامات'],['expenses','المصروفات التشغيلية','i-ex','المصروفات والالتزامات'],['debts','الديون والموردين','i-db','المصروفات والالتزامات'],['payroll','الرواتب','i-pr','المصروفات والالتزامات'],['funds','صناديق الدعم','i-fund','المصروفات والالتزامات'],
 ['docs','التصاريح والوثائق','i-doc','الإدارة'],['report','التقرير المالي','i-rp','الإدارة'],['archive','أرشيف الشهور','i-arch','الإدارة'],['setup','الإعدادات','i-set','الإدارة']];
const isAdmin=()=>ME&&ME.role==='admin';
/* partner (شريك): owner-chosen access per section — 0 none, 1 view, 2 view+edit */
const isPartner=()=>!!ME&&ME.role==='partner';
const pp=sec=>isPartner()?Number((ME.pp||{})[sec]||0):0;
const canEd=sec=>isAdmin()||pp(sec)>=2;
const P_SECS=[['summary','الملخص',1],['wallet','المحفظة المالية',1],['spend','المصروفات (الإيرادات والصرف)',2],['boxes','الصناديق',2],['recv','استلام المبالغ من الفروع',2],['daily','اليوميات',1],['invoices','فواتير الشركات',1],['companies','الشركات',1],['fixedexp','المصروفات الثابتة',1],['salaries','الرواتب',1],['cars','السيارات',1],['tax','الضريبة',1],['profit','صافي الأرباح',1]];
const PERM_ALIAS={vat:'expenses',whin:'warehouse',brexp:'branches',pdebts:'branches',staff:'payroll'};
/* restructure: only revenues + account are switched on; the rest is kept in code but hidden until rebuilt */
const ALLF=(()=>{try{return localStorage.getItem('roshan-allf')==='1'}catch(e){return false}})();
const OFF=new Set(ALLF?[]:['branches','warehouse','whin','expenses','debts','payroll','staff','funds','pdebts','vat','archive','report','brexp','recv_off']);
const OFF_SET=new Set(ALLF?[]:['exp','debt']);
const can=sec=>window.ROSHAN_DRV&&ME&&ME.role==='driver'?(sec==='drvme'||sec==='help'):window.ROSHAN_DRV&&sec==='drv'?!!ME&&(isAdmin()||ME.role==='entry'||(ME.perms||[]).includes('drv')):sec==='drvme'?false:sec==='recvR'?(can('wallet')||can('daily')||can('recv')):OFF.has(sec)?false:isPartner()?(sec==='more'||sec==='reports'?true:sec==='costmt'?pp('spend')>0:sec==='home'?pp('summary')>0:P_SECS.some(x=>x[0]===sec)?pp(sec)>0:false):sec==='help'?!!ME:sec==='deposits'?!!ME&&feat('deposits')&&(isAdmin()||can('daily')||(typeof fullHome==='function'&&fullHome())):sec==='summary'?!!ME&&typeof fullHome==='function'&&fullHome():sec==='spend'?!!ME&&(isAdmin()||(ME.perms||[]).some(p=>p==='spend'||p==='warehouse')):sec==='companies'?(isAdmin()||(!!ME&&ME.role==='wh'&&feat('companies'))):sec==='fixedexp'||sec==='salaries'||sec==='boxes'||sec==='cars'||sec==='tax'||sec==='profit'?isAdmin():sec==='invoices'?can('spend')&&feat('invoices'):sec==='costmt'?can('spend')&&feat('costmt'):sec==='finrep'||sec==='flow'?can('profit'):sec==='whrep'?can('spend'):sec==='mywallet'?(!!ME&&feat('mywallet')&&!(typeof fullHome==='function'&&fullHome())&&!(can('spend')&&!can('daily'))):sec==='wallet'?(typeof fullHome==='function'&&fullHome()):sec==='home'&&typeof fullHome==='function'&&fullHome()&&!ALLF?false:sec==='more'||sec==='home'||sec==='reports'?!!ME:(sec=PERM_ALIAS[sec]||sec,true)&&!!ME&&(isAdmin()||(sec!=='setup'&&((ME.perms||[]).includes(sec)||(sec==='daily'&&(ME.perms||[]).includes('branches')))));
/* what a cashier / warehouse keeper sees — owner turns each on or off per user (u.feat); unset = the role default */
const FEAT={entry:[['p:daily','إدخال اليومية','تسجيل مبيعات الفرع ومصروفاته كل يوم',1],['p:home','الملخص الكامل','أرقام كل الفروع والمحافظ بدل الشاشة المختصرة',0],['f:mywallet','محفظتي','النقد اللي عنده وتسليمه للإدارة',1],['f:wspend','صرف من العهدة','يصرف من محفظته لمستودع أو إصلاح طارئ',1],['f:deposits','عرابين المناسبات','العرابين المحولة ومواعيد المناسبات',1],['p:spend','المصروفات','بطاقات المصروفات والصرف منها',0]],
  wh:[['p:spend','مصروفات المستودع','الصرف من عهدة المستودع وتسجيل المشتريات',1],['f:invoices','فواتير الشركات','يسجل فواتير الموردين ويتابع حالتها',1],['f:companies','الشركات','يضيف الشركات ومعلوماتها',1],['f:costmt','كشف حساب الشركات','كل فواتير الشركة وسدادها والمتبقي',0],['f:mywallet','محفظتي','النقد اللي عنده وتسليمه للإدارة',1],['f:wspend','صرف من العهدة','يصرف من محفظته لمستودع أو إصلاح طارئ',1],['p:daily','إدخال اليومية','تسجيل مبيعات الفرع ومصروفاته',0]]};
const featOn=(u,k)=>{if(!u)return false;if(u.role==='admin')return true;const L=FEAT[u.role==='wh'?'wh':'entry'];const d=L.find(x=>x[0]==='f:'+k);if(!d)return true;const f=u.feat||{};return k in f?!!f[k]:!!d[3]};
const feat=k=>!!ME&&(isAdmin()||isPartner()||featOn(ME,k));
const canDel=()=>isAdmin()||!!(ME&&ME.canDelete);
const myBranches=()=>{const all=A.lists.salesBranches||[];return !ME||isAdmin()||!ME.branch||ME.branch==='all'?all:all.filter(b=>b===ME.branch)};
const isClosed=ym=>!!(ARCH.months[ym||VM]&&ARCH.months[ym||VM].closed);
const locked=()=>isClosed(VM)&&!isAdmin();
const fOn=k=>!(((typeof A!=='undefined'&&A&&A.biz)||{}).featOff||{})[k];
function guard(){if(typeof UPD_NEW!=='undefined'&&UPD_NEW){toast('فيه تحديث جديد — جارٍ التحديث…');location.replace(location.pathname+'?v='+UPD_NEW+location.hash);return false}if(locked()){toast('شهر '+mName()+' مقفل ومؤرشف — التعديل للمدير فقط');return false}return true}

/* --- audit log --- */
function audit(action,sec,label){if(!ME)return;A.audit.push({id:uid('lg'),t:new Date().toISOString(),u:ME.username,n:ME.name,a:action,s:sec,l:String(label||'').slice(0,140),m:VM});dirty.add('audit')}

/* --- storage: monthly data split into one document per month (kv/<key>.<yyyy-mm>) --- */
const dirty=new Set();let flushing=false,flushT=null;const lastSent={};
const ymOf=(k,r)=>{const v=r[MONTHLY[k]];return v&&/^\d{4}-\d{2}/.test(String(v))?String(v).slice(0,7):'none'};
function docsFor(k){
  if(k==='meta'){const {shares,...biz}=A.biz||{};const o={meta:{shop:A.shop,biz,cardFees:A.cardFees||DEF_FEES,lists:A.lists,fundPolicy:A.fundPolicy,updated:A.updated,v:2,listVer:A.listVer||0}};if(fullRead())o.secure={shares:shares||null};return o}
  if(k==='archive')return {archive:ARCH};
  if(SINGLE.includes(k))return {[k]:{rows:A[k]}};
  /* only the owner/partners split rows into the private docs; staff (who can't see them) keep whatever they hold in the shared doc */
  const sp=fullRead()&&(k==='spend'||k==='audit');const isS=r=>k==='spend'?SENS_POTS.includes(r.pot):ownerU(r.u);
  const g={};for(const r of A[k]){const id=(sp&&isS(r)?k+'S':k)+'.'+ymOf(k,r);(g[id]=g[id]||[]).push(r)}
  if(k==='audit')for(const id in g)g[id]=g[id].slice(-2500);
  Object.keys(lastSent).forEach(id=>{if((id.startsWith(k+'.')||(sp&&id.startsWith(k+'S.')))&&!g[id])g[id]=[]});
  const o={};for(const id in g)o[id]={rows:g[id]};return o;
}
/* stable stringify: compares rows regardless of key order */
const sj=v=>v&&typeof v==='object'?(Array.isArray(v)?'['+v.map(sj).join(',')+']':'{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+sj(v[k])).join(',')+'}'):JSON.stringify(v===undefined?null:v);
let DUP_DROP=[];const EDITING={};
/* save that never wipes another user's changes: 3-way merge (last synced ↔ mine ↔ server) inside a transaction */
async function safeSet(id,body){const ref=DB.doc('kv/'+id);
  /* offline: a transaction cannot run — queue a plain write in the offline cache instead (it syncs by itself when the internet is back) */
  if(navigator.onLine===false){ref.set(body).catch(()=>{});setSync('محفوظ على الجهاز — يرسل لما يرجع الإنترنت','busy');return body}
  if(!Array.isArray(body.rows)||!body.rows.every(r=>r&&r.id)){await ref.set(body);return body}
  let base0=[];try{base0=(JSON.parse(lastSent[id]||'{}').rows)||[]}catch(e){}
  const base=new Map(base0.map(r=>[r.id,sj(r)]));
  /* the page store inside Claude has no transactions: read, merge, write the same way */
  const runTx=typeof DB.runTransaction==='function'?f=>DB.runTransaction(f):async f=>{let w=null;const tx={get:r=>r.get(),set:(r,b)=>{w=[r,b]}};const out=await f(tx);if(w)await w[0].set(w[1]);return out};
  return runTx(async tx=>{const d=await tx.get(ref);const srv=d.exists?((d.data()||{}).rows||[]):[];
    const loc=new Map(body.rows.map(r=>[r.id,r])),seen=new Set(),out=[];
    for(const r of srv){seen.add(r.id);if(loc.has(r.id)){const l=loc.get(r.id);out.push(base.get(r.id)!==sj(l)?l:r)}else if(!base.has(r.id))out.push(r)}
    for(const r of body.rows){if(seen.has(r.id))continue;if(!base.has(r.id)||base.get(r.id)!==sj(r))out.push(r)}
    let rows=out;
    if(id.startsWith('days.')){const srvIds=new Set(srv.map(r=>r.id)),k=r=>r.branch+'|'+r.date,has={};rows.forEach(r=>{(has[k(r)]=has[k(r)]||[]).push(r)});
      const drop=new Set();Object.values(has).forEach(g=>{if(g.length<2)return;const keep=g.find(r=>srvIds.has(r.id))||g[0];g.forEach(r=>{if(r!==keep&&!srvIds.has(r.id)){drop.add(r.id);DUP_DROP.push({branch:r.branch,date:r.date,by:keep.by})}})});
      if(drop.size)rows=rows.filter(r=>!drop.has(r.id))}
    const nb={...body,rows};tx.set(ref,nb);return nb})}
async function flush(){
  if(flushing)return;flushing=true;
  try{
    if(!DB){lsSet(LSP+'v2',{A,ARCH});dirty.clear();setSync('محفوظ على هذا الجهاز فقط','err');return}
    while(dirty.size){const k=[...dirty][0];dirty.delete(k);
      const docs=docsFor(k);
      for(const id in docs){const body=docs[id];if(FB_ON){body.lvl=lvlOf(id);if(body.lvl==='s'&&!fullRead())continue}const js=JSON.stringify(body);if(lastSent[id]===js)continue;
        setSync('جارٍ الحفظ…','busy');
        try{let nb;try{nb=await safeSet(id,body)}catch(e0){if(e0&&(e0.code==='unavailable'||e0.code==='failed-precondition')&&!navigator.onLine){DB.doc('kv/'+id).set(body).catch(()=>{});nb=body}else throw e0}lastSent[id]=JSON.stringify(nb)}
        catch(e){const c=e&&e.code;if(c==='unavailable'){await new Promise(r=>setTimeout(r,800+Math.random()*700));dirty.add(k);break}
          setSync(c==='quota_exceeded'?'المساحة ممتلئة — راجع المدير':c==='permission-denied'?'تعذّر الحفظ — ليس لديك صلاحية كتابة':'تعذّر الحفظ ('+(c||'خطأ')+')','err');toast('تعذّر الحفظ: '+(c==='permission-denied'?'ما عندك صلاحية':c==='invalid-argument'?'البيانات كبيرة':(c||'خطأ')));return}}}
    setSync(navigator.onLine===false?'محفوظ على الجهاز — يرسل لما يرجع الإنترنت':'تم الحفظ ✓',navigator.onLine===false?'busy':'ok');if(DUP_DROP.length){const x=DUP_DROP[0];DUP_DROP=[];toast(`يومية فرع ${x.branch} — ${x.date} أدخلها ${nameOf(x.by)} قبلك، فما انحفظت نسختك`,6000)}
  }finally{flushing=false}
}
function commit(msg,...keys){
  A.updated=new Date().toISOString();keys.forEach(k=>dirty.add(k));if(!FB_ON||isAdmin())dirty.add('meta');
  clearTimeout(flushT);setSync('تعديلات غير محفوظة…','busy');flushT=setTimeout(flush,700);
  refreshView();if(msg)toast(msg);render();
}
/* the demo keeps its own local data, apart from anything else on this site */
const LSP=window.ROSHAN_DEMO?'roshan-demo5-':'roshan-local-';
async function saveDoc(path,body){if(DB)return DB.doc(path).set(body);lsSet(LSP+path.replace('/','-'),body)}
let PDOPEN=null;
function applySnapshot(snap){
  const inc={},legacy={};let legacyYm=null;
  snap.docs.forEach(d=>{const id=d.id,v=d.data()||{};lastSent[id]=JSON.stringify(v);LVL[id]=v.lvl;
    if(id==='users')USERS=Array.isArray(v.list)?clone(v.list):[];
    else if(id==='auth')AUTH=Object.assign({},v);
    else if(id.startsWith('sess_')){(window.GEO=window.GEO||{})[id.slice(5)]=v.geo||null;EDITING[id]=v.edit||null;try{PUSHS[id]=v.ps&&v.pu?{u:v.pu,s:v.ps,f:v.pf||[]}:null}catch(e){}}
    else if(id==='archive'){ARCH=v.months?clone(v):{months:{}}}
    else if(id==='meta'){if(!dirty.has('meta')){if(v.shop)A.shop=v.shop;{const sh=(A.biz||{}).shares;A.biz=v.biz||A.biz||{};if(sh&&!A.biz.shares)A.biz={...A.biz,shares:sh}}if(Array.isArray(v.cardFees))A.cardFees=v.cardFees;if(v.lists)A.lists=Object.assign(clone(DEF_LISTS),v.lists);if(Array.isArray(v.fundPolicy))A.fundPolicy=v.fundPolicy;A.updated=v.updated||'';A.listVer=v.listVer||0}if(!v.v&&v.month)legacyYm=v.month}
    else if(id==='pdOpen'){PDOPEN=v.b&&typeof v.b==='object'?clone(v.b):{}}
    else if(id==='secure'){if(!dirty.has('meta')&&v.shares)A.biz={...(A.biz||{}),shares:v.shares}}
    else if(id.includes('.')){const k0=id.split('.')[0],k=SPLIT_BACK[k0]||k0;if(MONTHLY[k])(inc[k]=inc[k]||[]).push(...(v.rows||[]))}
    else if(SINGLE.includes(id)){if(!dirty.has(id))A[id]=clone(v.rows||[])}
    else if(MONTHLY[id]&&!v.moved&&(v.rows||[]).length)legacy[id]=v.rows;
  });
  for(const k in MONTHLY){if(dirty.has(k))continue;const seen=new Set(),rows=[];
    for(const r of (inc[k]||[]))if(!seen.has(r.id)){seen.add(r.id);rows.push(clone(r))}
    if(legacy[k]){const ym=legacyYm||thisMonth();for(const r of (k==='payroll'?legacy[k].map(p=>({...p,month:p.month||ym})):datify(legacy[k],ym)))if(!seen.has(r.id)){seen.add(r.id);rows.push(r)}legacyPending=true}
    A[k]=rows}
  if(A.creditors.some(c=>c.type==='صناديق التشغيل'))legacyPending=true;
  refreshView();
}
async function finishLegacy(){
  if(!legacyPending||!DB||!isAdmin())return;legacyPending=false;
  migrateFunds(A);DATA_KEYS.forEach(k=>dirty.add(k));dirty.add('meta');await flush();
  for(const k in MONTHLY){try{const d=await DB.doc('kv/'+k).get();if(d.exists&&!(d.data()||{}).moved)await DB.doc('kv/'+k).set({rows:[],moved:true})}catch(e){}}
  audit('نقل','النظام','تحويل البيانات للنظام المستمر');commit('تم تحديث البيانات للنظام الجديد');
}
/* staff accounts read only the shared docs once the owner has moved the private ones (pub/lvl) */
/* never wait on the network here: use what this device learned last time, refresh it in the background (max 3 s on first run) */
const within=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
let QFILT=false;
async function dbQuery(force){QFILT=false;if(!FB_ON||typeof AUTHN==='undefined'||!AUTHN||!AUTHN.currentUser)return DB.collection('kv');
  const uid=AUTHN.currentUser.uid,ck='roshan-q-'+uid,c=lsGet(ck);
  const fresh=(async()=>{const [m,f]=await Promise.all([DB.doc('members/'+uid).get().catch(()=>null),DB.doc('pub/lvl').get().catch(()=>null)]);
    const role=m&&m.exists?(m.data()||{}).role:null,o={role,done:!!(f&&f.exists)};if(role)lsSet(ck,o);return o})();
  const o=force?{role:'entry',done:true}:(c||await within(fresh,2000)||{});MEM_ROLE=o.role||null;
  const filt=force||(!!o.done&&!!MEM_ROLE&&MEM_ROLE!=='admin'&&MEM_ROLE!=='partner');QFILT=filt;
  return filt?DB.collection('kv').where('lvl','==','p'):DB.collection('kv')}
async function privacyMigrate(snapDocs){if(!FB_ON||!DB||!isAdmin())return;
  try{let need=false;const fl=await DB.doc('pub/lvl').get().catch(()=>null);
    if(!fl||!fl.exists||(fl.data()||{}).v!==1){need=true}
    if(need){['spend','audit','meta'].forEach(k=>dirty.add(k));await flush()}
    let n=0;const ids=need?(await DB.collection('kv').get()).docs.map(d=>[d.id,(d.data()||{}).lvl]):Object.entries(LVL);
    for(const [id,lv] of ids){const want=lvlOf(id);if(lv!==want){await DB.doc('kv/'+id).set({lvl:want},{merge:true});LVL[id]=want;n++}}
    if(need){await DB.doc('pub/lvl').set({v:1,at:new Date().toISOString()});toast('🔒 تم تجهيز حماية البيانات الحساسة ✓',4000)}
    if(need||n)console.log('privacy: stamped',n)}catch(e){console.warn('privacy migrate',e)}}
/* an older copy of the app (any device) may rewrite a doc without its lvl mark — staff would stop seeing it. The owner's app puts it back at once. */
let LVLQ=null;function lvlHeal(snap){if(!FB_ON||!isAdmin())return;const bad=snap.docChanges().map(c=>c.doc).filter(d=>c0(d));function c0(d){return d.exists!==false&&(d.data()||{}).lvl!==lvlOf(d.id)}
  if(!bad.length)return;clearTimeout(LVLQ);LVLQ=setTimeout(()=>bad.forEach(d=>DB.doc('kv/'+d.id).set({lvl:lvlOf(d.id)},{merge:true}).catch(()=>{})),800)}
async function startDb(force){
  /* a fresh account on this device starts from nothing — never keep the previous account's data in memory */
  if(FB_ON&&!dirty.size){DATA_KEYS.forEach(k=>A[k]=[]);if(A.biz)delete A.biz.shares;for(const k in lastSent)delete lastSent[k];MEM_ROLE=null}MIGR=false;
  let timer=setTimeout(()=>{if(!loaded){setSync('تعذّر الوصول للبيانات حالياً — تحقق من الاتصال','err');boot()}},10000);
  const Q=await dbQuery(force);
  UNSUB=Q.onSnapshot(snap=>{
    const onlySess=loaded&&snap.docChanges().length&&snap.docChanges().every(c=>c.doc.id.startsWith('sess_'));
    applySnapshot(snap);if(loaded)lvlHeal(snap);if(onlySess){typeof edBanner==='function'&&edBanner();return}
    if(!snap.metadata.fromCache){clearTimeout(timer);if(!loaded)setSync('متصل — الحفظ تلقائي','ok')}
    if(!snap.metadata.fromCache&&!MIGR){MIGR=true;setTimeout(()=>{privacyMigrate();typeof fixPartnerDup==='function'&&setTimeout(()=>{fixPartnerDup();typeof syncMembersW==='function'&&syncMembersW();typeof brandPubSync==='function'&&brandPubSync()},2500)},1500)}if(!loaded&&(!snap.metadata.fromCache||snap.size)){boot()}else if(loaded){refreshSession();if(ME&&!document.getElementById('ov'))render()}
  },e=>{/* a staff account asking for everything after the rules changed: ask again for the shared docs only */
    if(e.code==='permission-denied'&&!QFILT&&!force){try{UNSUB&&UNSUB()}catch(_){}clearTimeout(timer);startDb(true);return}
    clearTimeout(timer);setSync(e.code==='revoked'?'انتهت صلاحية الوصول':'انقطع الاتصال بالبيانات','err');if(!loaded)boot()});
}
function loadLocal(){
  const st=lsGet(LSP+'v2');if(st&&st.A){A=Object.assign(A,st.A);DATA_KEYS.forEach(k=>A[k]=A[k]||[]);ARCH=st.ARCH||{months:{}}}
  const u=lsGet(LSP+'kv-users');if(u)USERS=u.list||[];const a=lsGet(LSP+'kv-auth');if(a)AUTH=a;
  refreshView();setSync('وضع محلي — البيانات على هذا الجهاز فقط','err');boot();
}
/* import a backup: new format {v:2,data:{...}} or the old one-month format */
let IMPDUP=0;
function importBackup(o){IMPDUP=0;
  if(o&&o.v===2&&o.merge&&o.data)for(const k in o.data){const rows=o.data[k];if(!Array.isArray(rows))continue;const seen=new Map();
    rows.forEach(r=>{if(!r||!r.id)return;const j=JSON.stringify(r);if(seen.has(r.id)){if(seen.get(r.id)!==j){r.id=r.id+'-'+rnd(5);IMPDUP++}}else seen.set(r.id,j)})}
  if(o&&o.v===2&&o.merge&&o.data){ // add-only import: never deletes or overwrites existing records
    let n=0;if(o.remove)for(const k in o.remove){if(!Array.isArray(A[k]))continue;const rm=new Set(o.remove[k]);const b=A[k].length;A[k]=A[k].filter(r=>!rm.has(r.id));n+=b-A[k].length}
    if(o.upsert)for(const k in o.data){if(!Array.isArray(A[k]))continue;for(const r of o.data[k]){const i=A[k].findIndex(x=>x.id===r.id);if(i>=0){A[k][i]=clone(r);n++}}}
    if(o.lists)for(const k in o.lists){if(k==='jobTitles'||k==='nationalities')continue;const cur=A.lists[k]||[];A.lists[k]=[...cur,...o.lists[k].filter(x=>!cur.includes(x))]}
    /* rows may point at a company / fixed expense / employee by NAME (an import made outside the app): link to the one already here, or add it */
    {const nk=x=>String(x||'').trim().toLowerCase().replace(/[ة]/g,'ه').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/\s+/g,' ');
     const find=(k,nm)=>(A[k]=A[k]||[]).find(x=>nk(x.name)===nk(nm));
     (o.data.spend||[]).forEach(r=>{
      if(r.coName){let c=find('companies',r.coName);if(!c&&!r.coSoft){c={id:uid('co'),name:String(r.coName).trim(),supply:r.coSupply||'أخرى'};A.companies.push(c);n++}if(c)r.coId=c.id}
      if(r.fxName){let f=find('fixedExp',r.fxName);if(!f){f={id:uid('fx'),name:String(r.fxName).trim(),amount:Number(r.fxAmt)||Number(r.amt)||0,payDay:28,...(r.fxFund?{fund:r.fxFund}:{})};A.fixedExp.push(f);n++}r.fxId=f.id;if(f.fund)r.fund=f.fund}
      if(r.stName){let st=find('staff',r.stName);if(!st){st={id:uid('st'),name:String(r.stName).trim(),basic:Number(r.stBasic)||0,status:'active',payDay:'28',m:{}};A.staff.push(st);n++}r.stId=st.id}
      ['coName','coSoft','coSupply','fxName','fxAmt','fxFund','stName','stBasic'].forEach(k=>delete r[k])});
     /* one slip per branch per day: a day already entered here is kept as it is */
     if(Array.isArray(o.data.days)){const have=new Set((A.days||[]).map(d=>d.date+'|'+d.branch));o.data.days=o.data.days.filter(d=>!have.has(d.date+'|'+d.branch))}}
    DATA_KEYS.forEach(k=>{const rows=o.data[k];if(!Array.isArray(rows)||k==='audit')return;const ids=new Set((A[k]||[]).map(r=>r.id));
      const names=k==='creditors'||k==='funds'?new Set((A[k]||[]).map(r=>String(r.name||'').trim())):null;
      for(const r of rows){if(ids.has(r.id)||(names&&names.has(String(r.name||'').trim())))continue;ids.add(r.id);A[k].push(clone(r));n++}});
    IMPORTED=n;return;
  }
  let N0;if(o&&o.v===2&&o.data){N0={shop:o.shop,lists:o.lists,...o.data};if(Array.isArray(o.fundPolicy))N0.fundPolicy=o.fundPolicy}
  else if(o&&o.meta&&(o.days||o.transfers))N0=convertLegacy(o);else throw new Error('bad');
  if(N0.shop)A.shop=N0.shop;if(N0.lists)A.lists=Object.assign(clone(DEF_LISTS),N0.lists);if(N0.fundPolicy)A.fundPolicy=N0.fundPolicy;
  DATA_KEYS.forEach(k=>{if(k!=='audit')A[k]=stripDay(N0[k]||[])});migrateFunds(A);
  if(o.archive&&o.archive.months){ARCH=o.archive;dirty.add('archive')}
  const ms=A.days.map(d=>String(d.date).slice(0,7)).sort();if(ms.length&&!A.days.some(d=>String(d.date).startsWith(VM)))setVM(ms[ms.length-1]);
}
function exportBackup(){const data={};DATA_KEYS.forEach(k=>data[k]=A[k]);return {v:2,shop:A.shop,lists:A.lists,fundPolicy:A.fundPolicy,archive:ARCH,data,exported:new Date().toISOString()}}

/* --- auth --- */
async function hash(pw,salt){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+'|'+pw));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
  catch(e){let h=0;for(const c of salt+'|'+pw)h=(h*31+c.charCodeAt(0))|0;return 'x'+h}}
const rnd=n=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';const r=crypto.getRandomValues(new Uint32Array(n));r.forEach(x=>s+=a[x%a.length]);return s};
const findUser=u=>USERS.find(x=>x.username.toLowerCase()===String(u||'').trim().toLowerCase());
/* demo only: three ready accounts, password = the same digit — 1 owner, 2 cashier, 3 warehouse */
async function demoUsers(){if(!window.ROSHAN_DEMO||(typeof FB_ON!=='undefined'&&FB_ON))return;const sb=(A.lists&&A.lists.salesBranches&&A.lists.salesBranches[0])||'all';let ch=0;
  for(const [un,name,role,branch,perms] of [['1','المالك (تجريبي)','admin','all',[]],['2','الكاشير (تجريبي)','entry',sb,['daily','branches','deposits']],['3','أمين المستودع (تجريبي)','wh','all',['warehouse','whin']],...(window.ROSHAN_DRV?[['4','السواق (تجريبي)','driver',sb,['drvme']]]:[])]){
    if(USERS.some(u=>String(u.username).toLowerCase()===un))continue;const salt=rnd(10);USERS.push({id:uid('u'),name,username:un,role,branch,perms,canDelete:role==='admin',active:true,salt,hash:await hash(un,salt),created:new Date().toISOString()});ch++}
  if(ch)await saveUsers()}
async function saveUsers(){if(FB_ON)USERS.forEach(u=>{delete u.hash;delete u.salt});await saveDoc('kv/users',{list:JSON.parse(JSON.stringify(USERS)),lvl:'p'})}
function refreshSession(){if(!ME)return;const u=findUser(ME.username);if(!u||u.active===false||(!FB_ON&&u.hash!==ME.hash)){logout('تم تغيير بيانات حسابك، سجّل الدخول مجدداً');return}ME=u}
/* sign out never waits on the network: the login screen shows at once, and if the account is somehow still signed in after a moment the page reloads */
async function logout(msg){try{if(typeof sessStop==='function')sessStop()}catch(e){}if(FB_ON){
  try{if(typeof actEnd==='function')await Promise.race([actEnd(),new Promise(r=>setTimeout(r,1500))])}catch(e){}
  ME=null;try{if(typeof flush==='function'&&typeof dirty!=='undefined'&&dirty.size)await Promise.race([flush(),new Promise(r=>setTimeout(r,1500))])}catch(e){}
  const uid0=AUTHN.currentUser&&AUTHN.currentUser.uid;try{await Promise.race([AUTHN.signOut(),new Promise(r=>setTimeout(r,2000))])}catch(e){}$('#pop').innerHTML='';$('#ovl').innerHTML='';showLogin();if(msg)setTimeout(()=>$('#lErr').textContent=msg,300);
  /* only if the same account is still signed in (not a new sign-in typed meanwhile) */
  setTimeout(()=>{try{const cu=AUTHN.currentUser;if(cu&&cu.uid===uid0&&!ME)location.reload()}catch(e){}},4000);return}ME=null;lsSet('roshan-session',null);try{localStorage.removeItem('roshan-session')}catch(e){}$('#pop').innerHTML='';showLogin();if(msg)$('#lErr').textContent=msg}
function showForm(id){['fSign','fIn','fRec','fKey'].forEach(x=>$('#'+x).hidden=x!==id)}
function showLogin(){$('#app').hidden=true;$('#login').hidden=false;$('#splash').hidden=true;
  if(FB_ON?!FB_SETUP:!USERS.length)showForm('fSign');else showForm('fIn');
  setTimeout(()=>{const f=document.querySelector('#login form:not([hidden]) input');f&&f.focus()},50)}
function enterApp(u){ME=u;setTimeout(async()=>{await finishLegacy();ensureFunds();ensureLists();if(typeof fbRepairMembers==='function')fbRepairMembers();if(typeof sessStart==='function')sessStart()},300);lsSet('roshan-session',{u:u.username,h:u.hash});$('#login').hidden=true;$('#app').hidden=false;$('#splash').hidden=true;applyTheme();{const h='#'+(can('summary')?'summary':can('wallet')?'wallet':can('home')?'home':firstAllowed());if(location.hash!==h)history.replaceState(null,'',location.pathname+location.search+h)}render()}
function firstAllowed(){if(window.ROSHAN_DRV&&ME&&ME.role==='driver')return 'drvme';const s=SECTIONS.find(x=>can(x[0]));return s?s[0]:'home'}
function boot(){
  if(loaded)return;loaded=true;
  if(FB_ON)return fbBoot();
  const ss=lsGet('roshan-session');const u=ss&&findUser(ss.u);
  if(u&&u.hash===ss.h&&u.active!==false)enterApp(u);else showLogin();
}
document.querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{const i=document.getElementById(b.dataset.eye),sh=i.type==='password';i.type=sh?'text':'password';b.classList.toggle('on',sh);b.innerHTML=sh?'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19c-6.4 0-10-7-10-7a18 18 0 0 1 4.1-5.1M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2M2 2l20 20"/></svg>':'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';b.setAttribute('aria-label',sh?'إخفاء كلمة المرور':'إظهار كلمة المرور')});
$('#fSign').onsubmit=async e=>{e.preventDefault();const n=$('#sName').value.trim(),un=$('#sUser').value.trim(),p=$('#sPass').value,p2=$('#sPass2').value,er=$('#sErr');
  if(FB_ON?FB_SETUP:USERS.length){er.textContent='يوجد حساب أدمن مسبقاً — سجّل الدخول';showForm('fIn');return}
  if(!n||!un||p.length<(window.ROSHAN_DEMO?1:4)){er.textContent='أكمل الحقول (كلمة المرور 4 أحرف على الأقل)';return}if(p!==p2){er.textContent='كلمتا المرور غير متطابقتين';return}
  if(FB_ON){if(!/^[A-Za-z0-9._-]{3,}$/.test(un)){er.textContent='اسم المستخدم: حروف إنجليزية وأرقام فقط';return}if(p.length<6){er.textContent='كلمة المرور 6 أحرف على الأقل';return}return fbSignup(n,un,p,er)}
  const salt=rnd(10),key=rnd(4)+'-'+rnd(4)+'-'+rnd(4),ks=rnd(10);
  const u={id:uid('u'),name:n,username:un,role:'admin',branch:'all',perms:[],canDelete:true,active:true,salt,hash:await hash(p,salt),created:new Date().toISOString()};
  USERS=[u];AUTH={recSalt:ks,recHash:await hash(key.replace(/-/g,''),ks)};
  try{await saveUsers();await saveDoc('kv/auth',FB_ON?{...AUTH,lvl:'s'}:AUTH)}catch(x){er.textContent='تعذّر الحفظ — تحقق من صلاحيتك على الصفحة';USERS=[];return}
  if(window.ROSHAN_DEMO)try{await demoUsers()}catch(x){}
  $('#keyTxt').textContent=key;showForm('fKey');$('#keyOk').onclick=()=>enterApp(u);
};
$('#keyCopy').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText($('#keyTxt').textContent).then(()=>toast('تم النسخ'),()=>toast('انسخه يدوياً'))};
$('#fIn').onsubmit=async e=>{e.preventDefault();const er=$('#lErr');if(window.ROSHAN_DEMO&&!FB_ON){try{await demoUsers()}catch(x){}}if(FB_ON){const p=$('#lPass').value;$('#lPass').value='';return fbLogin($('#lUser').value,p,er)}const u=findUser($('#lUser').value);
  if(!u||u.hash!==await hash($('#lPass').value,u.salt)){er.textContent='اسم المستخدم أو كلمة المرور غير صحيحة';return}
  if(u.active===false){er.textContent='هذا الحساب موقوف — راجع المدير';return}
  er.textContent='';$('#lPass').value='';u.last=new Date().toISOString();enterApp(u);saveUsers().catch(()=>{});
};
$('#toRec').onclick=()=>{const s=$('#rUser');s.innerHTML=USERS.filter(u=>u.role==='admin').map(u=>`<option value="${esc(u.username)}">${esc(u.name)} (${esc(u.username)})</option>`).join('');showForm('fRec')};
$('#rBack').onclick=()=>showForm('fIn');
$('#fRec').onsubmit=async e=>{e.preventDefault();const er=$('#rErr');const k=$('#rKey').value.toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!AUTH.recHash||await hash(k,AUTH.recSalt)!==AUTH.recHash){er.textContent='مفتاح الاستعادة غير صحيح';return}
  const u=findUser($('#rUser').value);const p=$('#rPass').value;if(!u||p.length<4){er.textContent='اختر الحساب واكتب كلمة مرور من 4 أحرف على الأقل';return}
  u.salt=rnd(10);u.hash=await hash(p,u.salt);u.active=true;await saveUsers();er.textContent='';toast('تم تغيير كلمة المرور');showForm('fIn');
};

/* --- theme --- */
/* auto follows the device live; the theme is pinned on <html> so a host page (the artifact viewer sets its own color-scheme) can't override it */
const THQ=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){const t=(lsGet('roshan-theme')||'auto');const r=document.documentElement;const v=t==='dark'||t==='light'?t:(THQ.matches?'dark':'light');
  if(r.dataset.theme!==v)r.dataset.theme=v;if(r.style.getPropertyValue('color-scheme')!==v||r.style.getPropertyPriority('color-scheme')!=='important')r.style.setProperty('color-scheme',v,'important');}
try{THQ.addEventListener('change',applyTheme)}catch(e){try{THQ.addListener(applyTheme)}catch(_){}}
new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','style']});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)applyTheme()});
applyTheme();
