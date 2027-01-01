/* ================= Firebase mode (own hosting) ================= */
const FBCFG=__FBCFG__;
const FB_ON=!!(FBCFG&&window.firebase);
let AUTHN=null,UNSUB=null,FB_SETUP=false,signingUp=false;
const fbEmail=u=>String(u||'').trim().toLowerCase()+'@roshan-app.com';
function fbStop(){try{UNSUB&&UNSUB()}catch(e){}UNSUB=null;loaded=false}
async function fbStart(){
  firebase.initializeApp(FBCFG);DB=firebase.firestore();AUTHN=firebase.auth();
  try{await DB.enablePersistence({synchronizeTabs:true})}catch(e){}
  try{AUTHN.languageCode=LANG==='en'?'en':'ar'}catch(e){}
  $('#fRec').innerHTML=`<h2>استعادة كلمة المرور</h2><p>اكتب اسم المستخدم، ونرسل رابط تعيين كلمة مرور جديدة على الإيميل المربوط بحسابك.</p>
   <div class="fl"><label for="rUserFb">اسم المستخدم</label><input id="rUserFb" required dir="ltr" autocapitalize="off" autocomplete="username"></div>
   <div class="err" id="rErr" role="alert"></div><div class="ok" id="rOk" role="status"></div>
   <div style="display:flex;gap:10px"><button class="btn pri" type="submit" style="flex:1">أرسل الرابط</button><button class="btn" type="button" id="rBack">رجوع</button></div>`;
  $('#toRec').onclick=()=>{$('#rErr').textContent='';$('#rOk').textContent='';$('#rUserFb').value=$('#lUser').value||'';showForm('fRec')};
  $('#rBack').onclick=()=>showForm('fIn');
  $('#fRec').onsubmit=async e=>{e.preventDefault();const un=$('#rUserFb').value.trim().toLowerCase(),er=$('#rErr'),ok=$('#rOk');er.textContent='';ok.textContent='';
    try{const d=await DB.doc('logins/'+un).get();const em=d.exists&&(d.data()||{}).email;
      if(!em){er.textContent='ما فيه إيميل مربوط بهالحساب. الموظف يراجع المدير، والمدير يتبع طريقة الحذف من Firebase.';return}
      await AUTHN.sendPasswordResetEmail(em);const [a,b]=em.split('@');ok.textContent='أرسلنا رابط لـ '+a.slice(0,2)+'•••@'+b+' — افتح الإيميل واختر كلمة مرور جديدة، وبعدها ادخل هنا (شيّك على البريد المزعج بعد).'}
    catch(x){er.textContent='تعذّر الإرسال: '+(x.code||x.message)}};
  AUTHN.onAuthStateChanged(async user=>{
    if(user){if(signingUp)return;$('#splash').hidden=false;fbStop();startDb();return}
    fbStop();ME=null;
    try{const d=await DB.doc('pub/setup').get();FB_SETUP=d.exists}catch(e){FB_SETUP=true}
    try{const bd=await DB.doc('pub/brand').get();const bk=bd.exists&&bd.data().k;if(bk&&typeof applyBrand==='function')applyBrand(bk)}catch(e){}
    setSync('متصل','ok');showLogin();
  });
}
/* called by boot() once the data snapshot is in */
function fbBoot(){
  const cu=AUTHN&&AUTHN.currentUser;if(!cu){showLogin();return}
  const un0=cu.email.split('@')[0].replace(/\.r\d+$/,'');
  const u=USERS.find(x=>x.uid&&x.uid===cu.uid)||findUser(un0);
  if(u&&u.uid&&u.uid!==cu.uid&&!(u.role==='admin')){fbCheckLogin(u,cu);return}
  if(u&&u.active!==false){enterApp(u);return}
  if(u){AUTHN.signOut();setTimeout(()=>{$('#lErr').textContent='هذا الحساب موقوف — راجع المدير'},300);return}
  fbHeal(cu);
}
/* the users list points to another login of this username: our own member record (written by the admin only) decides */
async function fbCheckLogin(u,cu){let m=null;try{const d=await DB.doc('members/'+cu.uid).get({source:'server'});m=d.exists?d.data():null}catch(e){}
  if(m&&m.active!==false&&String(m.username||'').toLowerCase()===String(u.username).toLowerCase()){if(u.active===false){AUTHN.signOut();setTimeout(()=>{$('#lErr').textContent='هذا الحساب موقوف — راجع المدير'},300);return}
    u.uid=cu.uid;enterApp(u);if(isAdmin())saveUsers().catch(()=>{});return}
  fbSwitchLogin(u,cu)}
/* signed into an older login of this username (e.g. the password was reset to the same value): move to the current one */
async function fbSwitchLogin(u,cu){const key=String(u.username).toLowerCase(),lp=LAST_PW&&LAST_PW.key===key&&Date.now()-LAST_PW.t<120000?LAST_PW.p:null;LAST_PW=null;
  if(lp){try{const d=await DB.doc('logins/'+key).get({source:'server'});const em=d.exists&&(d.data()||{}).email;
    if(em&&em!==cu.email){await AUTHN.signInWithEmailAndPassword(em,lp);return}}catch(e){}}
  AUTHN.signOut();setTimeout(()=>{$('#lErr').textContent='كلمة المرور هذي قديمة — المدير غيّرها. ادخل بكلمة المرور الجديدة أو اطلبها من المدير'},300)}
/* signed in, but not in the users list: look at our own member record and repair what we can */
async function fbHeal(cu){let m=null,err='';try{const d=await DB.doc('members/'+cu.uid).get();m=d.exists?d.data():null}catch(e){err=e.code||'x'}
  const un=(m&&m.username)||cu.email.split('@')[0].split('.r')[0];
  if(m&&m.active!==false&&m.username){const u2=findUser(m.username);if(u2&&u2.active!==false){u2.uid=cu.uid;enterApp(u2);return}}
  if(m&&m.active!==false&&m.role==='admin'){/* admin missing from the list (list overwritten): put him back */
    try{const d=await DB.doc('kv/users').get();const prev=d.exists&&Array.isArray((d.data()||{}).list)?d.data().list:[];
      const nu={id:uid('u'),name:un,username:un,role:'admin',branch:'all',perms:[],canDelete:true,active:true,uid:cu.uid,created:new Date().toISOString()};
      USERS=[...prev.filter(x=>String(x.username).toLowerCase()!==un.toLowerCase()),nu];await DB.doc('kv/users').set({list:USERS,lvl:'p'});enterApp(nu);toast('رجّعنا حسابك لقائمة المستخدمين ✓');return}catch(e){err=e.code||'w'}}
  AUTHN.signOut();
  setTimeout(()=>{const el=$('#lErr');el.innerHTML=m?(m.active===false?'هذا الحساب موقوف — راجع المدير':'حسابك مو موجود في قائمة المستخدمين — اطلب من المدير يضيفه'):
    `حسابك ما له سجل تفعيل في Firebase.<br><small>الحل من Firebase ← Firestore ← <b>members</b> ← Add document — رقم المستند: <b dir="ltr" style="user-select:all">${cu.uid}</b> والحقول: username = ${esc(un)} · role = admin · active = true</small>${err?'<br><small>('+esc(err)+')</small>':''}`},300)}
function _unused(){
}
async function fbSignup(n,un,p,er){
  signingUp=true;
  try{
    let cred;try{cred=await AUTHN.createUserWithEmailAndPassword(fbEmail(un),p)}
    catch(x){if(x.code!=='auth/email-already-in-use')throw x;/* half-finished setup from an earlier try: sign in and finish it */cred=await AUTHN.signInWithEmailAndPassword(fbEmail(un),p)}
    const uidA=cred.user.uid;
    await DB.doc('members/'+uidA).set({username:un.toLowerCase(),role:'admin',active:true});
    const u={id:uid('u'),uid:uidA,name:n,username:un,role:'admin',branch:'all',perms:[],canDelete:true,active:true,created:new Date().toISOString()};
    let prev=[];try{const d=await DB.doc('kv/users').get();if(d.exists&&Array.isArray((d.data()||{}).list))prev=d.data().list}catch(e){}
    USERS=[...prev.filter(x=>String(x.username).toLowerCase()!==un.toLowerCase()),u];await saveUsers();await DB.doc('pub/setup').set({done:true,at:new Date().toISOString()});FB_SETUP=true;
    signingUp=false;fbStop();startDb();
  }catch(x){signingUp=false;er.textContent=/wrong-password|invalid-credential|invalid-login/.test(x.code||'')?'اسم المستخدم هذا مسجّل من قبل بكلمة مرور ثانية — اكتب كلمة المرور اللي استخدمتها أول مرة، أو اختر اسم مستخدم ثاني':x.code==='auth/weak-password'?'كلمة المرور 6 أحرف على الأقل':'تعذّر إنشاء الحساب: '+(x.code||x.message)}
}
let LAST_PW=null;
async function fbLogin(un,p,er){
  const btn=$('#fIn button[type=submit]'),lbl=btn?btn.textContent:'';const busy=b=>{if(btn){btn.disabled=b;btn.textContent=b?'جارٍ الدخول…':lbl;btn.classList.toggle('busy',b)}};
  busy(true);er.textContent='';const key=String(un).trim().toLowerCase();
  /* fast path: the username login most accounts use; only look up a linked recovery email if that fails */
  let last=null;
  LAST_PW={key,p,t:Date.now()};
  /* a slow network never leaves the button spinning: after 15 s say so (the sign-in keeps going and still opens the app if it lands) */
  const TO=new Promise((_,rj)=>setTimeout(()=>rj({code:'slow'}),15000));
  try{await Promise.race([AUTHN.signInWithEmailAndPassword(fbEmail(un),p),TO]);busy(false);return}catch(x){last=x}
  if(last&&last.code==='slow'){busy(false);er.textContent='الاتصال بطيء — انتظر شوي أو تأكد من الإنترنت وجرّب مرة ثانية';return}
  if(/user-not-found|wrong-password|invalid-credential|invalid-login/.test(last.code||'')){
    try{const d=await DB.doc('logins/'+key).get({source:'server'});const em=d.exists&&(d.data()||{}).email;
      if(em){try{await AUTHN.signInWithEmailAndPassword(em,p);busy(false);return}catch(x){last=x}}}catch(e){}}
  busy(false);const x=last||{};
  er.textContent=/user-not-found|wrong-password|invalid-credential|invalid-login/.test(x.code||'')?'اسم المستخدم أو كلمة المرور غير صحيحة':x.code==='auth/too-many-requests'?'محاولات كثيرة — انتظر قليلاً':x.code==='auth/network-request-failed'?'ما فيه اتصال بالإنترنت':'تعذّر الدخول: '+(x.code||x.message||'');
}
async function fbCreateMember(un,pw,role,active){
  const sec=firebase.apps.find(a=>a.name==='sec')||firebase.initializeApp(FBCFG,'sec');
  const key=un.toLowerCase();let r,email=fbEmail(un),alt=false;
  try{r=await sec.auth().createUserWithEmailAndPassword(email,pw)}
  catch(x){if(x.code!=='auth/email-already-in-use')throw x;
    /* a login with this name already exists (earlier attempt / before a reset): reuse it if the password matches, otherwise make a fresh login and map the username to it */
    try{r=await sec.auth().signInWithEmailAndPassword(email,pw)}catch(y){email=key+'.r'+Date.now().toString(36)+'@roshan-app.com';r=await sec.auth().createUserWithEmailAndPassword(email,pw);alt=true}}
  const id=r.user.uid;await sec.auth().signOut();
  await DB.doc('members/'+id).set({username:key,role,active});
  if(alt)await DB.doc('logins/'+key).set({email,uid:id,at:new Date().toISOString()});
  return id;
}
/* what each account may write in Firestore (checked by the security rules): only the data its job needs */
function memberW(u){if(u.role==='admin')return ['*'];const w=new Set(['audit']);const pm=u.perms||[],q=u.pp||{};
  if(u.role==='partner'){w.add('auditS');if(q.spend>=2||q.boxes>=2){w.add('spend');w.add('spendS')}if(q.recv>=2){w.add('days');w.add('deps');w.add('shifts')}}
  else if(u.role==='driver'){w.add('drv')}
  else if(u.role==='wh'){w.add('spend');if(pm.includes('daily')){w.add('days');w.add('deps');w.add('shifts')}}
  else{w.add('days');w.add('deps');w.add('shifts');w.add('drv');if(pm.includes('spend')||pm.includes('warehouse'))w.add('spend')}
  return [...w].sort()}
const memberDoc=u=>({username:u.username.toLowerCase(),role:u.role,active:u.active!==false,w:memberW(u)});
async function fbSyncMember(u){if(u.uid)await DB.doc('members/'+u.uid).set(memberDoc(u))}
async function fbChangePass(oldP,newP){
  const cu=AUTHN.currentUser;await cu.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(cu.email,oldP));await cu.updatePassword(newP);
}

async function fbLinkEmail(email,pw){
  const cu=AUTHN.currentUser;await cu.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(cu.email,pw));
  await cu.verifyBeforeUpdateEmail(email);
  await DB.doc('logins/'+ME.username.toLowerCase()).set({email,uid:cu.uid,at:new Date().toISOString()});
}
function fbEmailForm(){
  const cur=AUTHN.currentUser&&AUTHN.currentUser.email;const real=cur&&!cur.endsWith('@roshan-app.com')?cur:'';
  openForm({title:'إيميل الاسترجاع',fields:[{k:'email',l:'إيميلك الحقيقي',t:'text',req:1,w:1},{k:'pw',l:'كلمة المرور الحالية (للتأكيد)',t:'text',req:1,w:1}],row:{email:real},
    hint:'نرسل لك رابط تأكيد على الإيميل، وبعد ما تفتحه يصير زر «نسيت كلمة المرور» يرسل لك رابط استعادة. الدخول يبقى باسم المستخدم نفسه.',
    onSave:async o=>{if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)){toast('اكتب إيميل صحيح');return}
      try{await fbLinkEmail(o.email.trim(),o.pw);toast('أرسلنا رابط تأكيد لـ '+o.email+' — افتحه عشان يتفعّل');audit('تعديل','الحساب','ربط إيميل الاسترجاع')}
      catch(x){toast(/wrong-password|invalid-credential/.test(x.code||'')?'كلمة المرور الحالية غير صحيحة':'تعذّر: '+(x.code||x.message))}}});
  setTimeout(()=>{const p=document.getElementById('f_pw');if(p){p.type='password';p.setAttribute('autocomplete','current-password')}},30);
}

/* ===== auto-update: GitHub Pages / home-screen copies can be stale — check for a newer build ===== */
const BUILD=(document.querySelector('meta[name=roshan-build]')||{}).content||'';
if(BUILD&&'serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));let updShown=false;
/* forced update: a newer build blocks the app until it reloads, so everyone works on the same version */
let UPD_NEW=null;
async function checkUpdate(){if(!BUILD||!FB_ON||updShown)return;
  try{const r=await fetch(location.pathname+'?u='+Date.now(),{cache:'no-store'});if(!r.ok)return;const t=await r.text();const m=t.match(/name="roshan-build" content="([^"]+)"/);
    if(!m||m[1]===BUILD)return;UPD_NEW=m[1];const go0=()=>location.replace(location.pathname+'?v='+m[1]+location.hash);
    /* new look: the sheet settles away and the screen turns to the light loading colour before the reload, so the new copy opens without a jump */
    const go=()=>{const f=document.querySelector('.updf.upd2');if(!f||matchMedia('(prefers-reduced-motion: reduce)').matches)return go0();f.classList.add('updgo');setTimeout(go0,420)};
    if(!ME){go();return}/* not signed in yet: just reload */
    updShown=true;const nv=(t.match(/name="roshan-ver" content="([\d.]+)"/)||[])[1];
    /* let any pending save finish first, so nothing is lost */
    clearTimeout(flushT);if(dirty.size)flush();for(let i=0;i<40&&(flushing||dirty.size);i++)await new Promise(z=>setTimeout(z,250));
    const d=document.createElement('div');d.className='updf'+(window.ROSHAN_UPD2?' upd2':'');d.setAttribute('role','alertdialog');d.setAttribute('aria-modal','true');
    d.innerHTML=`<div class="updc">${window.ROSHAN_UPD2?'<div class="updr"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="updr0" cx="32" cy="32" r="28"/><circle class="updr1" cx="32" cy="32" r="28"/><path class="updr2" d="M40.5 25.5a11 11 0 1 0 2.3 9.2M41 19v7h-7"/></svg></div>':'<div class="updi">🔄</div>'}<h3>تحديث جديد${nv?' — الإصدار '+nv:''}</h3><p>لازم الكل يكون على نفس النسخة. بياناتك محفوظة، والبرنامج بيتحدّث تلقائياً خلال <b id="updN">5</b> ثواني.</p><button type="button" class="btn pri">حدّث الآن</button><small>نسختك الحالية ${VER||''}</small></div>`;
    d.querySelector('button').onclick=go;document.body.appendChild(d);document.activeElement&&document.activeElement.blur&&document.activeElement.blur();
    let n=5;const iv=setInterval(()=>{n--;const x=document.getElementById('updN');if(x)x.textContent=n;if(n<=0){clearInterval(iv);go()}},1000)}catch(e){}}
if(FB_ON&&BUILD){setTimeout(checkUpdate,1500);setInterval(checkUpdate,60*1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});addEventListener('focus',checkUpdate);addEventListener('online',checkUpdate)}

/* manual "update now": check for a newer build, then reload bypassing caches */
const BUILT=(document.querySelector('meta[name=roshan-built]')||{}).content||'';
async function forceUpdate(btn){
  if(btn){btn.disabled=true;btn.classList.add('spin')}toast('جارٍ التحديث…');
  let newer=null;if(FB_ON&&BUILD){try{const r=await fetch(location.pathname+'?u='+Date.now(),{cache:'no-store'});const t=await r.text();const m=t.match(/name="roshan-build" content="([^"]+)"/);if(m&&m[1]!==BUILD)newer=m[1]}catch(e){}}
  setTimeout(()=>{if(FB_ON)location.replace(location.pathname+'?v='+(newer||Date.now())+location.hash);else location.reload()},newer?300:600);
}
const VER=(document.querySelector('meta[name=roshan-ver]')||{}).content||'';
try{const e=document.getElementById('lVer');if(e&&VER)e.textContent=' · الإصدار '+VER}catch(e){}
function verLabel(){return (VER?'الإصدار '+VER+' · ':'')+(BUILT?'آخر تحديث '+BUILT.replace(/^(\d{4})-(\d\d)-(\d\d) /,'$3/$2 · '):'')}

/* admin sets a new password for a staff member: a fresh login replaces the old one (the old one is switched off) */
async function fbResetStaffPass(u,pw){const old=u.uid;const id=await fbCreateMemberAlt(u.username,pw,u.role,u.active!==false);if(old&&old!==id){try{await DB.doc('members/'+old).set({username:u.username.toLowerCase(),role:u.role,active:false})}catch(e){}}return id}
async function fbCreateMemberAlt(un,pw,role,active){const sec=firebase.apps.find(a=>a.name==='sec')||firebase.initializeApp(FBCFG,'sec');const key=un.toLowerCase(),email=key+'.r'+Date.now().toString(36)+'@roshan-app.com';
  const r=await sec.auth().createUserWithEmailAndPassword(email,pw);const id=r.user.uid;await sec.auth().signOut();
  await DB.doc('members/'+id).set({username:key,role,active});await DB.doc('logins/'+key).set({email,uid:id,at:new Date().toISOString()});return id}
/* admin: make sure every user in the list has a working member record (fixes "account not activated") */
async function fbRepairMembers(){if(!FB_ON||!isAdmin())return;let n=0;
  for(const u of USERS){if(!u.uid)continue;try{const d=await DB.doc('members/'+u.uid).get();const v=d.exists?d.data():null;const want=memberDoc(u);
    if(!v||v.role!==want.role||v.active!==want.active||v.username!==want.username||JSON.stringify(v.w||null)!==JSON.stringify(want.w)){await DB.doc('members/'+u.uid).set(want);n++}}catch(e){}}
  if(n)console.log('repaired members',n);
  if(USERS.some(u=>u.hash||u.salt))try{await saveUsers()}catch(e){}}
/* ===== one device per account: warn when the same user signs in elsewhere ===== */
let SESS_ID=null,sessUnsub=null;
const devName=()=>{const ua=navigator.userAgent;const d=/iPhone/.test(ua)?'آيفون':/iPad/.test(ua)?'آيباد':/Android/.test(ua)?'أندرويد':/Mac/.test(ua)?'ماك':/Windows/.test(ua)?'ويندوز':'جهاز';const b=/CriOS|Chrome/.test(ua)?'كروم':/Safari/.test(ua)?'سفاري':/Firefox/.test(ua)?'فايرفوكس':'';return d+(b?' · '+b:'')};
/* ===== sign-in / sign-out log: each user writes only their own record; only the admin can read them (act/{uid}) ===== */
let ACT=null,ACT_T=null;
async function actStart(){if(!FB_ON||!AUTHN||!AUTHN.currentUser||!ME)return;const uid=AUTHN.currentUser.uid,ref=DB.doc('act/'+uid);let s=[];
  try{const d=await ref.get();s=(d.exists&&d.data().s)||[]}catch(e){}
  const now=new Date().toISOString();s.forEach(x=>{if(!x.o&&!x.x)x.x=1});s.push({i:now,l:now,o:null,d:devName()});s=s.slice(-60);
  ACT={ref,s,u:ME.username,n:ME.name||ME.username};actPut();clearInterval(ACT_T);ACT_T=setInterval(()=>actSeen(),120000)}
function actPut(){if(!ACT)return Promise.resolve();return ACT.ref.set({u:ACT.u,n:ACT.n,s:ACT.s}).catch(()=>{})}
function actSeen(){if(!ACT||!ACT.s.length)return;const c=ACT.s[ACT.s.length-1];if(c.o)return;c.l=new Date().toISOString();actPut()}
async function actEnd(){if(!ACT||!ACT.s.length)return;clearInterval(ACT_T);const c=ACT.s[ACT.s.length-1];c.o=c.l=new Date().toISOString();await Promise.race([actPut(),new Promise(r=>setTimeout(r,2500))]);ACT=null}
document.addEventListener('visibilitychange',()=>{if(document.hidden)actSeen();else if(ACT)actSeen()});addEventListener('pagehide',()=>actSeen());
async function actAll(){if(!FB_ON||!isAdmin())return null;try{const q=await DB.collection('act').get();const o={};q.docs.forEach(d=>o[d.id]=d.data());return o}catch(e){return {__err:(e&&e.code)||'error'}}}
function sessStart(){if(!FB_ON||!AUTHN||!AUTHN.currentUser)return;actStart();const uid=AUTHN.currentUser.uid,ref=DB.doc('kv/sess_'+uid);SESS_ID=Math.random().toString(36).slice(2);
  ref.set({sid:SESS_ID,at:new Date().toISOString(),dev:devName(),lvl:'p',...(typeof pushMine==='function'?pushMine():{})}).catch(()=>{});
  if(sessUnsub)sessUnsub();sessUnsub=ref.onSnapshot(d=>{const v=d.data()||{};if(v.sid&&v.sid!==SESS_ID)sessWarn(v,ref)},()=>{})}
function sessStop(){if(sessUnsub){sessUnsub();sessUnsub=null}SESS_ID=null;const w=$('#sessW');if(w)w.remove()}
function sessWarn(v,ref){if($('#sessW'))return;const t=v.at?new Date(v.at):null;const w=document.createElement('div');w.id='sessW';w.className='sessw';w.setAttribute('role','alertdialog');
  w.innerHTML=`<div class="sessc"><div class="sessi">📱</div><h3>حسابك مفتوح على جهاز ثاني</h3><p>انفتح حسابك <b>${esc(ME&&ME.username||'')}</b> على <b>${esc(v.dev||'جهاز آخر')}</b>${t?' الساعة '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'):''}.<br>الحساب يشتغل على جهاز واحد بس — سجّل الخروج هنا، أو كمّل هنا ويطلع الجهاز الثاني.</p>
   <p class="sessn">إذا ما كنت أنت، غيّر كلمة المرور فوراً.</p><button type="button" class="btn pri" id="sessOut">تسجيل الخروج من هذا الجهاز</button><button type="button" class="btn" id="sessHere">أكمل هنا وأطلّع الجهاز الثاني</button></div>`;
  document.body.appendChild(w);$('#sessOut').onclick=()=>{sessStop();logout()};
  $('#sessHere').onclick=()=>{SESS_ID=Math.random().toString(36).slice(2);ref.set({sid:SESS_ID,at:new Date().toISOString(),dev:devName(),lvl:'p',...(typeof pushMine==='function'?pushMine():{})}).catch(()=>{});w.remove()}}
