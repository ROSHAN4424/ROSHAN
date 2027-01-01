/* ===== Quick sign-in (like banking apps): a 5-digit code or Face ID, on this device only =====
   The password is kept on the device encrypted: with a key made from the code (PBKDF2 → AES-GCM),
   and for Face ID with a device key that never leaves this browser (non-extractable, in IndexedDB),
   unlocked only after the phone confirms the face (WebAuthn, platform authenticator). */
const QL_KEY='roshan-ql',QL_LEN=6,QL_MAXBAD=5;const qlLen=ql=>(ql&&ql.len)||5;let QL_PEND=null,QL_BUSY=false;
const qlGet=()=>{try{return JSON.parse(localStorage.getItem(QL_KEY)||'null')}catch(e){return null}};
const qlSet=v=>{try{v?localStorage.setItem(QL_KEY,JSON.stringify(v)):localStorage.removeItem(QL_KEY)}catch(e){}};
const qb64=a=>{const u=new Uint8Array(a);let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
const qub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
/* quick login (PIN / Face ID) switched off: username + password only (demo: ROSHAN_NOQL) */
const qlOff=()=>!!window.ROSHAN_NOQL&&!window.ROSHAN_FACE;
if(qlOff()||(window.ROSHAN_FACE&&(()=>{try{const q=JSON.parse(localStorage.getItem('roshan-ql')||'null');return q&&q.pin}catch(e){return false}})())){try{localStorage.removeItem('roshan-ql');indexedDB.deleteDatabase('roshan-ql')}catch(e){}}
const qlOK=()=>!qlOff()&&!!(window.crypto&&crypto.subtle&&window.isSecureContext!==false);
async function qlPinKey(pin,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function qlEnc(key,txt){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(txt));return {iv:qb64(iv),ct:qb64(ct)}}
async function qlDec(key,o){return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:qub64(o.iv)},key,qub64(o.ct)))}
function qlIdb(){return new Promise((res,rej)=>{const r=indexedDB.open('roshan-ql',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function qlDevKey(create){const db=await qlIdb();const st=m=>db.transaction('k',m).objectStore('k');
  let k=await new Promise(r=>{const q=st('readonly').get('dev');q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)});
  if(!k&&create){k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);await new Promise(r=>{const q=st('readwrite').put(k,'dev');q.onsuccess=r;q.onerror=r})}
  return k}
async function qlFaceAvail(){try{return !!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){return false}}
async function qlFaceCreate(un,name,salt){const c=await navigator.credentials.create({publicKey:{extensions:{prf:{eval:{first:salt}}},challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'Roshan'},
  user:{id:crypto.getRandomValues(new Uint8Array(16)),name:un,displayName:name||un},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
  authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000,attestation:'none'}});
  let sec=null;try{const r=c.getClientExtensionResults().prf||{};sec=r.results&&r.results.first||null;if(!sec&&r.enabled===false)sec=false}catch(e){}
  return {id:qb64(c.rawId),sec}}
async function qlFaceCheck(id,salt){const a=await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id:qub64(id)}],userVerification:'required',timeout:60000,...(salt?{extensions:{prf:{eval:{first:salt}}}}:{})}});
  if(!a)return null;if(!salt)return true;try{const r=a.getClientExtensionResults().prf;return r&&r.results&&r.results.first||null}catch(e){return null}}
/* Face ID bound to the encryption itself (WebAuthn PRF): the key only exists after the phone confirms the face */
const qlPrfKey=sec=>crypto.subtle.importKey('raw',new Uint8Array(sec).slice(0,32),{name:'AES-GCM'},false,['encrypt','decrypt']);
const qlIco=k=>typeof emilOn==='function'&&emilOn()?(k==='face'?'<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9v4h-1M9.5 15.5c1.4 1.2 3.6 1.2 5 0"/></svg>':'<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="1.2"/><circle cx="12" cy="6" r="1.2"/><circle cx="18" cy="6" r="1.2"/><circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/><circle cx="6" cy="18" r="1.2"/><circle cx="12" cy="18" r="1.2"/><circle cx="18" cy="18" r="1.2"/></svg>'):(k==='face'?'🙂':'🔢');
const qlFaceLabel=()=>/iPhone|iPad|Mac/.test(navigator.userAgent)?'Face ID':'البصمة';

/* --- remember what was typed on the normal sign-in form (read before the form clears the password) --- */
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='fIn'&&!QL_BUSY){const u=$('#lUser'),p=$('#lPass');if(u&&p&&p.value)QL_PEND={un:u.value.trim().toLowerCase(),p:p.value}}},true);

/* --- after a successful sign-in: offer to turn it on --- */
const _qlEnter=enterApp;
enterApp=function(u){_qlEnter(u);const pend=QL_PEND;QL_PEND=null;if(!pend||!u||!qlOK())return;const ql=qlGet();
  if(ql&&sameU(ql.un,u.username)){qlRefresh(ql,pend.p);return}
  try{if(localStorage.getItem('roshan-ql-off')||localStorage.getItem('roshan-ql-no-'+String(u.username).toLowerCase()))return}catch(e){}
  setTimeout(()=>{if(ME&&!document.getElementById('ov'))qlSetup(u,pend.p)},1600)};
/* password changed since quick sign-in was set: keep both locks in step with the new one */
async function qlRefresh(ql,pw){try{if(ql.fid&&!ql.fid.prf){const k=await qlDevKey(false);if(k){const old=await qlDec(k,ql.fid.box).catch(()=>null);if(old!==pw){ql.fid.box=await qlEnc(k,pw);qlSet(ql)}}}}catch(e){}}

/* --- setup sheet: choose the code (twice), then Face ID if the phone has it --- */
function qlPad(id){return `<div class="qlpad" id="${id}">${[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k=>k===''?'<span></span>':`<button type="button" data-k="${k}">${k}</button>`).join('')}</div>`}
const qlDots=(n,L)=>`<div class="qldots">${Array.from({length:L||QL_LEN},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</div>`;
function qlSetup(u,pw){let step=1,first='',cur='';const name=u.name||u.username;
  /* after the first draw only the dots, title and message change — redrawing the whole sheet replays its slide-in and makes it flicker */
  let built=false;const draw=(msg)=>{const sh=built&&document.querySelector('#ov .qlsheet');if(sh){sh.querySelector('h3').textContent=step===1?'تفعيل الدخول السريع':'أكّد الرمز';
      sh.querySelector('p').textContent=step===1?`اختر رمز من ${QL_LEN} أرقام تدخل فيه بدل كلمة المرور — على هذا الجوال فقط.`:'اكتب نفس الرمز مرة ثانية.';
      sh.querySelector('.qldots').outerHTML=qlDots(cur.length,QL_LEN);sh.querySelector('.qlmsg').textContent=msg||'';return}
    built=true;$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet qlsheet" role="dialog" aria-label="الدخول السريع"><div class="grab"></div>
    <div class="qlic">⚡</div><h3>${step===1?'تفعيل الدخول السريع':'أكّد الرمز'}</h3><p>${step===1?`اختر رمز من ${QL_LEN} أرقام تدخل فيه بدل كلمة المرور — على هذا الجوال فقط.`:'اكتب نفس الرمز مرة ثانية.'}</p>
    ${qlDots(cur.length,QL_LEN)}<div class="qlmsg">${msg||''}</div>${qlPad('qlsp')}
    <button type="button" class="linkb" id="qlLater">لاحقاً</button><button type="button" class="linkb mute" id="qlNever">لا تسألني مرة ثانية</button></div></div>`;
    $('#qlLater').onclick=()=>{$('#ovl').innerHTML=''};
    $('#qlNever').onclick=()=>{try{localStorage.setItem('roshan-ql-no-'+u.username.toLowerCase(),'1')}catch(e){}$('#ovl').innerHTML='';toast('تقدر تفعّله لاحقاً من «م» ← الدخول السريع')};
    $('#qlsp').onclick=async e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
      if(k==='⌫'){cur=cur.slice(0,-1);return draw()}if(cur.length>=QL_LEN)return;cur+=k;
      if(cur.length<QL_LEN)return draw();
      if(step===1){if(/^(\d)\1+$/.test(cur)||'0123456789'.includes(cur)||'9876543210'.includes(cur)){cur='';return draw('اختر رمز أصعب — لا تكرار ولا تسلسل')}first=cur;cur='';step=2;return draw()}
      if(cur!==first){cur='';first='';step=1;return draw('الرمزين مختلفين — جرّب مرة ثانية')}
      draw('جاري الحفظ…');try{await qlSave(u,pw,first);}catch(x){cur='';step=1;return draw('تعذّر الحفظ على هذا الجهاز')}
      if(await qlFaceAvail())qlAskFace(u,pw);else{$('#ovl').innerHTML='';toast('تم تفعيل الدخول السريع ✓')}}};
  draw()}
async function qlSave(u,pw,pin){const salt=crypto.getRandomValues(new Uint8Array(16));const key=await qlPinKey(pin,salt);
  qlSet({v:1,len:QL_LEN,un:u.username.toLowerCase(),name:u.name||u.username,salt:qb64(salt),pin:await qlEnc(key,pw),bad:0,at:new Date().toISOString()})}
function qlAskFace(u,pw){const L=qlFaceLabel();$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet qlsheet" role="dialog"><div class="grab"></div><div class="qlic">🙂</div>
  <h3>الدخول بـ ${L}؟</h3><p>تدخل البرنامج بنظرة بدل ما تكتب الرمز. الرمز يبقى شغال احتياط.</p>
  <button type="button" class="btn pri" id="qlFy" style="width:100%">تفعيل ${L}</button><button type="button" class="linkb" id="qlFn">لاحقاً — الرمز يكفي</button></div></div>`;
  $('#qlFn').onclick=()=>{$('#ovl').innerHTML='';toast('تم تفعيل الدخول السريع ✓')};
  $('#qlFy').onclick=async()=>{try{const salt=crypto.getRandomValues(new Uint8Array(32));const c=await qlFaceCreate(u.username,u.name,salt);const ql=qlGet();let sec=c.sec;
      if(sec===null){try{sec=await qlFaceCheck(c.id,salt)}catch(e){sec=null}}
      if(sec&&sec.byteLength>=32){ql.fid={id:c.id,prf:qb64(salt),box:await qlEnc(await qlPrfKey(sec),pw)}}
      else{const k=await qlDevKey(true);ql.fid={id:c.id,box:await qlEnc(k,pw)}}
      qlSet(ql);$('#ovl').innerHTML='';toast(`تم تفعيل الدخول السريع و${L} ✓`+(ql.fid.prf?' — مربوط بالتشفير':''))}
    catch(x){toast(`ما تفعّل ${L} — الرمز شغال`);$('#ovl').innerHTML=''}}}

/* --- the quick sign-in screen --- */
function qlScreen(){const ql=qlGet();if(!ql||!qlOK())return false;let el=$('#fQuick');
  if(!el){el=document.createElement('div');el.className='lcard qlcard';el.id='fQuick';$('#fIn').parentNode.insertBefore(el,$('#fIn'))}
  const h=new Date().getHours(),greet=h<12?'صباح الخير،':'مساء الخير،';let cur='';
  let built=false;const draw=(msg,shake)=>{if(built&&el.querySelector('#qlkp')){const w=el.querySelector('.qldw');w.className='qldw';if(shake){void w.offsetWidth;w.className='qldw qlshake'}w.innerHTML=qlDots(cur.length,qlLen(ql));el.querySelector('.qlmsg').textContent=msg||'';return}
    built=true;el.innerHTML=`<div class="qlav">${esc(String(ql.name||ql.un).trim().slice(0,1))}</div><div class="qlg">${greet}</div><h2 class="qln">${esc(ql.name||ql.un)}</h2>
    <div class="qldw ${shake?'qlshake':''}">${qlDots(cur.length,qlLen(ql))}</div><div class="qlmsg" role="alert">${msg||''}</div>
    <div class="qlpad" id="qlkp">${[1,2,3,4,5,6,7,8,9].map(k=>`<button type="button" data-k="${k}">${k}</button>`).join('')}
     ${ql.fid?`<button type="button" class="qlfx" data-k="face" aria-label="${qlFaceLabel()}"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9.5v1M15 9.5v1M12 9.5v4h-1M9.5 16c1.4 1 3.6 1 5 0"/></svg></button>`:'<span></span>'}
     <button type="button" data-k="0">0</button><button type="button" class="qlfx" data-k="del" aria-label="مسح">⌫</button></div>
    <div class="qllinks"><button type="button" class="linkb" id="qlOther">تغيير المستخدم</button><button type="button" class="linkb" id="qlForgot">نسيت رمز الدخول؟</button></div>`;
    $('#qlOther').onclick=()=>{el.hidden=true;showForm('fIn');$('#lUser').value='';setTimeout(()=>$('#lUser').focus(),50)};
    $('#qlForgot').onclick=()=>{if(!confirm('بيتوقف الدخول السريع على هذا الجوال، وتدخل بكلمة المرور. تكمل؟'))return;qlSet(null);el.hidden=true;showForm('fIn');$('#lUser').value=ql.un;setTimeout(()=>$('#lPass').focus(),50)};
    $('#qlkp').onclick=e=>{const b=e.target.closest('[data-k]');if(!b||QL_BUSY)return;const k=b.dataset.k;
      if(k==='face')return qlFaceGo(ql,draw);if(k==='del'){cur=cur.slice(0,-1);return draw()}
      if(cur.length>=qlLen(ql))return;cur+=k;draw();if(cur.length===qlLen(ql))qlPinGo(ql,cur,m=>{cur='';draw(m,true)})}};
  draw();['fIn','fSign','fRec','fKey'].forEach(id=>{const f=$('#'+id);if(f)f.hidden=true});el.hidden=false;
  if(ql.fid&&!sessionStorage.getItem('ql-face-tried')){try{sessionStorage.setItem('ql-face-tried','1')}catch(e){}setTimeout(()=>qlFaceGo(ql,draw),400)}
  return true}
async function qlPinGo(ql,pin,fail){QL_BUSY=true;let pw=null;
  try{pw=await qlDec(await qlPinKey(pin,qub64(ql.salt)),ql.pin)}catch(e){}
  QL_BUSY=false;if(pw==null){ql.bad=(ql.bad||0)+1;
    if(ql.bad>=QL_MAXBAD){qlSet(null);$('#fQuick').hidden=true;showForm('fIn');$('#lUser').value=ql.un;$('#lErr').textContent='توقف الدخول السريع بعد محاولات خاطئة — ادخل بكلمة المرور';return}
    qlSet(ql);return fail(`الرمز غير صحيح — باقي ${QL_MAXBAD-ql.bad} محاولات`)}
  ql.bad=0;qlSet(ql);qlSignIn(ql,pw,fail)}
async function qlFaceGo(ql,draw){if(!ql.fid)return;try{QL_BUSY=true;let pw=null;
  if(ql.fid.prf){const sec=await qlFaceCheck(ql.fid.id,qub64(ql.fid.prf));if(sec&&sec.byteLength>=32)pw=await qlDec(await qlPrfKey(sec),ql.fid.box).catch(()=>null)}
  else{const ok=await qlFaceCheck(ql.fid.id);const k=ok&&await qlDevKey(false);pw=k&&await qlDec(k,ql.fid.box)}QL_BUSY=false;
  if(!pw)return draw(`استخدم الرمز`);qlSignIn(ql,pw,m=>draw(m,true))}catch(e){QL_BUSY=false;draw('')}}
/* sign in through the normal form, so every check of the normal sign-in still applies */
function qlSignIn(ql,pw,fail){const er=$('#lErr');er.textContent='';$('#lUser').value=ql.un;$('#lPass').value=pw;QL_BUSY=true;
  const m=$('#fQuick .qlmsg');if(m)m.textContent='جاري الدخول…';
  const f=$('#fIn');f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true}));
  const t0=Date.now();const iv=setInterval(()=>{if(ME){clearInterval(iv);QL_BUSY=false;return}
    const t=er.textContent;if(t||Date.now()-t0>15000){clearInterval(iv);QL_BUSY=false;$('#lPass').value='';
      if(/غير صحيحة|اتغيّرت|موقوف|غير مفعّل/.test(t)){qlSet(null);$('#fQuick').hidden=true;showForm('fIn');$('#lUser').value=ql.un;er.textContent='كلمة المرور تغيّرت — ادخل بكلمة المرور الجديدة، وبعدها فعّل الدخول السريع من جديد'}
      else fail(t||'ما فيه اتصال — جرّب مرة ثانية')}},250)}
/* show the quick screen instead of the form whenever the sign-in page opens */
const _qlForm=showForm;showForm=function(id){_qlForm(id);const q=$('#fQuick');if(q)q.hidden=true};
const _qlShow=showLogin;
showLogin=function(){_qlShow();try{const f=$('#fIn');if(f&&!f.hidden&&qlScreen()){}}catch(e){}};

/* --- from the «م» menu: turn on / off --- */
function qlMenu(){const ql=qlGet();const on=ql&&ME&&sameU(ql.un,ME.username);
  if(on){if(confirm('إيقاف الدخول السريع على هذا الجوال؟')){qlSet(null);toast('توقف الدخول السريع')}return}
  if(!qlOK())return toast('جهازك ما يدعم الدخول السريع');
  passAsk(pw=>qlSetup(ME,pw))}
function passAsk(cb){$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet" role="dialog"><div class="grab"></div><h3 style="margin:0 0 6px">تفعيل الدخول السريع</h3><p style="color:var(--mute);margin:0 0 12px">اكتب كلمة المرور الحالية مرة وحدة للتأكيد.</p>
  <div class="pw"><input id="qlPw" type="password" dir="ltr" autocomplete="current-password" style="width:100%"></div><div class="err" id="qlPe"></div>
  <div style="display:flex;gap:10px;margin-top:12px"><button class="btn pri" id="qlPo" style="flex:1">متابعة</button><button class="btn" id="qlPc">إلغاء</button></div></div></div>`;
  $('#qlPc').onclick=()=>$('#ovl').innerHTML='';
  $('#qlPo').onclick=async()=>{const p=$('#qlPw').value;if(!p)return;const b=$('#qlPo');b.disabled=true;let ok=false;
    try{if(FB_ON){const c=AUTHN.currentUser;await c.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(c.email,p));ok=true}
      else{const u=findUser(ME.username);ok=!!u&&(await hash(p,u.salt))===u.hash}}catch(e){ok=false}
    b.disabled=false;if(!ok){$('#qlPe').textContent='كلمة المرور غير صحيحة';return}cb(p)};
  setTimeout(()=>$('#qlPw').focus(),50)}

/* --- the sign-in form also offers quick sign-in: back to the code / Face ID if this phone has it, or how to turn it on --- */
function qlOpts(){const f=$('#fIn');if(!f)return;let el=$('#qlOpts');if(!el){el=document.createElement('div');el.id='qlOpts';el.className='qlopts';const r=$('#toRec');(r&&r.parentNode===f?r:f.lastElementChild).before(el)}
  if(!qlOK()){el.innerHTML='';return}const ql=qlGet(),L=qlFaceLabel();
  el.innerHTML=ql?`<div class="qlor"><span>أو</span></div><button type="button" class="btn qlob" id="qlBack"><span class="qloi">${qlIco(ql.fid?'face':'pin')}</span><span><b>الدخول السريع${ql.fid?' — '+L+' أو الرمز':' بالرمز'}</b><small>${esc(ql.name||ql.un)}</small></span></button>`
   :`<div class="qlor"><span>أو</span></div><div class="qlo2"><button type="button" class="btn qlob" data-qlhow="face"><span class="qloi">${qlIco('face')}</span><b>${L}</b></button><button type="button" class="btn qlob" data-qlhow="pin"><span class="qloi">${qlIco('pin')}</span><b>رمز سريع</b></button></div><p class="qlhint" id="qlHint" hidden></p>`;
  const bk=$('#qlBack');if(bk)bk.onclick=()=>{try{sessionStorage.removeItem('ql-face-tried')}catch(e){}qlScreen()};
  el.querySelectorAll('[data-qlhow]').forEach(b=>b.onclick=()=>{const h=$('#qlHint');h.hidden=false;h.textContent=`تفعّل ${b.dataset.qlhow==='face'?L:'الرمز السريع'} مرة وحدة على هذا الجوال: ادخل الحين باسم المستخدم وكلمة المرور، وبعد الدخول يطلع لك تفعيل الرمز و${L}. المرة الجاية تدخل بدون كلمة المرور.`;
    try{localStorage.removeItem('roshan-ql-off');Object.keys(localStorage).filter(k=>k.startsWith('roshan-ql-no-')).forEach(k=>localStorage.removeItem(k))}catch(e){}$('#lUser').focus()})}
{const _s=showLogin;showLogin=function(){_s();try{qlOpts()}catch(e){}}}
{const _f=showForm;showForm=function(id){_f(id);if(id==='fIn')try{qlOpts()}catch(e){}}}

/* ---- Face ID only (demo first: window.ROSHAN_FACE): no PIN. After a password sign-in the phone offers Face ID once;
   next time the sign-in page shows the person's name and one Face ID button, with a link back to the password form. ---- */
if(window.ROSHAN_FACE){
  const FIC='<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9v4h-1M9.5 15.5c1.4 1.2 3.6 1.2 5 0"/></svg>';
  qlSetup=async function(u,pw){if(!(await qlFaceAvail()))return;qlAskFace(u,pw)};
  qlAskFace=function(u,pw){const L=qlFaceLabel();$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet qlsheet" role="dialog"><div class="grab"></div><div class="qlic qlfi">${FIC}</div>
    <h3>الدخول بـ ${L}؟</h3><p>المرة الجاية تدخل بنظرة بدل ما تكتب كلمة المرور. كلمة المرور تبقى شغالة.</p>
    <button type="button" class="btn pri" id="qlFy" style="width:100%">تفعيل ${L}</button><button type="button" class="linkb" id="qlFn">لاحقاً</button></div></div>`;
    $('#qlFn').onclick=()=>{$('#ovl').innerHTML='';try{localStorage.setItem('roshan-ql-no-'+String(u.username).toLowerCase(),'1')}catch(e){}};
    $('#qlFy').onclick=async()=>{try{const salt=crypto.getRandomValues(new Uint8Array(32));const c=await qlFaceCreate(u.username,u.name,salt);let sec=c.sec;
        if(sec===null){try{sec=await qlFaceCheck(c.id,salt)}catch(e){sec=null}}
        const ql={v:2,un:u.username.toLowerCase(),name:u.name||u.username,bad:0,at:new Date().toISOString()};
        if(sec&&sec.byteLength>=32)ql.fid={id:c.id,prf:qb64(salt),box:await qlEnc(await qlPrfKey(sec),pw)};else{const k=await qlDevKey(true);ql.fid={id:c.id,box:await qlEnc(k,pw)}}
        qlSet(ql);$('#ovl').innerHTML='';toast(`تم تفعيل ${L} ✓`)}catch(x){$('#ovl').innerHTML='';toast(`ما تفعّل ${L}`)}}};
  qlScreen=function(){const ql=qlGet();if(!ql||!ql.fid||!qlOK())return false;let el=$('#fQuick');
    if(!el){el=document.createElement('div');el.className='lcard qlcard qlface';el.id='fQuick';$('#fIn').parentNode.insertBefore(el,$('#fIn'))}
    const h=new Date().getHours(),greet=h<12?'صباح الخير،':'مساء الخير،',L=qlFaceLabel();
    const draw=(msg)=>{el.innerHTML=`<div class="qlav">${esc(String(ql.name||ql.un).trim().slice(0,1))}</div><div class="qlg">${greet}</div><h2 class="qln">${esc(ql.name||ql.un)}</h2>
      <button type="button" class="qlfbig" id="qlFace" aria-label="الدخول بـ ${L}">${FIC}<span>الدخول بـ ${L}</span></button><div class="qlmsg" role="alert">${msg||''}</div>
      <div class="qllinks"><button type="button" class="linkb" id="qlPwd">الدخول بكلمة المرور</button><button type="button" class="linkb" id="qlOther">تغيير المستخدم</button></div>`;
      $('#qlFace').onclick=()=>{if(!QL_BUSY)qlFaceGo(ql,draw)};
      $('#qlPwd').onclick=()=>{el.hidden=true;showForm('fIn');$('#lUser').value=ql.un;setTimeout(()=>$('#lPass').focus(),50)};
      $('#qlOther').onclick=()=>{el.hidden=true;showForm('fIn');$('#lUser').value='';setTimeout(()=>$('#lUser').focus(),50)}};
    draw();['fIn','fSign','fRec','fKey'].forEach(id=>{const f=$('#'+id);if(f)f.hidden=true});el.hidden=false;
    if(!sessionStorage.getItem('ql-face-tried')){try{sessionStorage.setItem('ql-face-tried','1')}catch(e){}setTimeout(()=>qlFaceGo(ql,draw),700)}
    return true};
  {const _g=qlFaceGo;qlFaceGo=async function(ql,draw){const d=m=>draw(m==='استخدم الرمز'?'ما تعرّف عليك — جرّب مرة ثانية أو ادخل بكلمة المرور':m);return _g(ql,d)}}
  qlMenu=function(){const ql=qlGet();const on=ql&&ql.fid&&ME&&sameU(ql.un,ME.username);const L=qlFaceLabel();
    if(on){if(confirm(`إيقاف الدخول بـ ${L} على هذا الجوال؟`)){qlSet(null);toast(`توقف الدخول بـ ${L}`)}return}
    qlFaceAvail().then(ok=>{if(!ok||!qlOK())return toast(`جهازك ما يدعم ${L}`);try{localStorage.removeItem('roshan-ql-no-'+String(ME.username).toLowerCase())}catch(e){}passAsk(pw=>qlAskFace(ME,pw))})};
  qlOpts=function(){const f=$('#fIn');if(!f)return;let el=$('#qlOpts');if(!el){el=document.createElement('div');el.id='qlOpts';el.className='qlopts';const r=$('#toRec');(r&&r.parentNode===f?r:f.lastElementChild).before(el)}
    const ql=qlGet();if(!qlOK()||!ql||!ql.fid){el.innerHTML='';return}const L=qlFaceLabel();
    el.innerHTML=`<div class="qlor"><span>أو</span></div><button type="button" class="btn qlob" id="qlBack"><span class="qloi">${FIC}</span><span><b>الدخول بـ ${L}</b><small>${esc(ql.name||ql.un)}</small></span></button>`;
    $('#qlBack').onclick=()=>{try{sessionStorage.removeItem('ql-face-tried')}catch(e){}qlScreen()}};
}
