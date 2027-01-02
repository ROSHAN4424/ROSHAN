/* ---- mobile notifications (Web Push) ----
   Each phone that turns them on stores its subscription in its own session doc (kv/sess_<uid>: pu = username, ps = subscription,
   pf = categories turned off). When this device saves something another person must act on, it posts the message to the
   owner's small Cloudflare Worker (biz.pushUrl), which signs, encrypts and hands it to Apple / Google. Works from the home-screen app. */
const PUSH_PUB='BG9k3r8xE78uH0Gn4RNvRKctH_S9EVm9DjPMV9CLRYxvkmvmqmp1KAOVA3M3PCx_Sf2lvxijwl3MHX-aByOVZUM',PUSH_TOK='xcTkm5ocMWXxvr97B6TYFOuc';
/* who is sending: the signed-in user's Firebase ID token. The worker (v3) checks it with Google and, for the reminder plan, that the sender is the owner.
   The old shared word (k) is still sent so the current worker keeps working until it is replaced; v3 ignores it. */
async function pushAuth(){try{const u=typeof AUTHN!=='undefined'&&AUTHN&&AUTHN.currentUser;return u?await u.getIdToken():''}catch(e){return ''}}
let PUSHS={};
const PUSH_CATS=[['daily','🧾 اليوميات الجديدة والمرجعة'],['wh','📦 طلبات وإرجاع عهدة المستودع'],['ack','📥 مبالغ وصلتك تنتظر تأكيدك']];
const pushLs=()=>{try{return JSON.parse(localStorage.getItem('roshan-push')||'null')}catch(e){return null}};
const pushOff=()=>{try{return JSON.parse(localStorage.getItem('roshan-push-off')||'[]')}catch(e){return []}};
function pushMine(){const s=pushLs();return s&&ME?{pu:ME.username,ps:s,pf:pushOff()}:{}}
const pushUrl=()=>String((A.biz||{}).pushUrl||'').trim();
const pushB64=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);const b=atob(s),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o};
const pushStandalone=()=>!!(navigator.standalone||matchMedia('(display-mode: standalone)').matches);
const pushIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent);
function pushState(){if(!FB_ON)return 'local';if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return pushIOS()&&!pushStandalone()?'home':'nosup';
  if(pushIOS()&&!pushStandalone())return 'home';if(Notification.permission==='denied')return 'denied';return pushLs()&&Notification.permission==='granted'?'on':'off'}
async function pushSaveSess(extra){if(!DB||!AUTHN||!AUTHN.currentUser)return;await DB.doc('kv/sess_'+AUTHN.currentUser.uid).set({lvl:'p',...extra},{merge:true})}
async function pushEnable(){try{const perm=await Notification.requestPermission();if(perm!=='granted'){toast('ما سمحت بالإشعارات — فعّلها من إعدادات الجوال',5000);render();return}
  const reg=await navigator.serviceWorker.ready;let s=await reg.pushManager.getSubscription();
  if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushB64(PUSH_PUB)});
  const j=s.toJSON();localStorage.setItem('roshan-push',JSON.stringify({endpoint:j.endpoint,keys:j.keys}));await pushSaveSess(pushMine());toast('تفعّلت الإشعارات على هذا الجوال ✓');render()}
  catch(e){toast('ما قدرت أفعّل الإشعارات: '+(e&&e.message||e),6000)}}
async function pushDisable(){try{const reg=await navigator.serviceWorker.ready,s=await reg.pushManager.getSubscription();if(s)await s.unsubscribe()}catch(e){}
  localStorage.removeItem('roshan-push');try{await pushSaveSess({ps:null})}catch(e){}toast('توقفت الإشعارات على هذا الجوال');render()}
/* send: users = usernames to notify; the sender never notifies himself unless self=true */
let PQ=[];
function pushTo(users,cat,title,body,url,self){const U=new Set((users||[]).filter(Boolean).map(x=>String(x).toLowerCase()));if(!self&&ME)U.delete(String(ME.username).toLowerCase());if(!U.size)return;
  const seen=new Set();Object.values(PUSHS).forEach(p=>{if(!p||!p.s||!p.s.endpoint||!U.has(String(p.u||'').toLowerCase())||(p.f||[]).includes(cat)||seen.has(p.s.endpoint))return;seen.add(p.s.endpoint);
    PQ.push({sub:p.s,title,body,url:url||'./',tag:cat})});
  if(self&&ME&&U.has(String(ME.username).toLowerCase())){const m=pushLs();if(m&&!seen.has(m.endpoint))PQ.push({sub:m,title,body,url:url||'./',tag:cat})}
  clearTimeout(pushTo.t);pushTo.t=setTimeout(pushFlush,300)}
async function pushFlush(){const u=pushUrl();const msgs=PQ.splice(0,40);if(!u||!msgs.length)return null;
  try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({k:PUSH_TOK,t:await pushAuth(),msgs})});return r.ok?await r.json():{err:r.status}}catch(e){return {err:String(e&&e.message||e)}}}
const usersBy=role=>(USERS||[]).filter(u=>u.role===role&&u.active!==false).map(u=>u.username);

/* what changed since the last sync, saved by this device → who needs to hear about it */
let PSEEN=null;
const psig=r=>[r.st||'',r.returnedAt||''].join('|');
function pushBase(){if(!loaded)return;const m=new Map();['days','spend','shifts'].forEach(k=>(A[k]||[]).forEach(r=>r&&r.id&&m.set(k+':'+r.id,psig(r))));PSEEN=m}
function pushDiff(){if(!PSEEN||!ME||!pushUrl())return;const nm=ME.name||ME.username,adm=usersBy('admin'),wh=usersBy('wh');
  const isNew=(k,r)=>!PSEEN.has(k+':'+r.id),chg=(k,r)=>PSEEN.has(k+':'+r.id)&&PSEEN.get(k+':'+r.id)!==psig(r);
  (A.days||[]).forEach(r=>{if(isNew('days',r))pushTo(adm,'daily',`🧾 يومية فرع ${r.branch}`,`${dayLbl(r.date)} — سجّلها ${ME.name||ME.username}`,'./#daily');
    else if(chg('days',r)&&r.returnedAt)pushTo([r.by],'daily','↩️ يومية مرجعة لك للتعديل',`فرع ${r.branch} · ${dayLbl(r.date)}${r.returnNote?' — '+r.returnNote:''}`,'./#daily')});
  (A.spend||[]).forEach(r=>{if(r.pot!=='wh')return;
    if(isNew('spend',r)){if(r.dir==='req'&&r.kind==='ret')pushTo(adm,'wh','↩️ إرجاع عهدة المستودع',`${ME.name||ME.username} رجّع ${fm(r.amt)} ر.س — أكّد الاستلام`,'./#spend');
      else if(r.dir==='req')pushTo(adm,'wh','💵 طلب تعبئة عهدة المستودع',`${ME.name||ME.username} يطلب ${fm(r.amt)} ر.س${r.note?' — '+r.note:''}`,'./#spend');
      else if(r.dir==='in'&&r.whNeed)pushTo(wh,'ack','📥 وصلك مبلغ للعهدة',`${fm(r.amt)} ر.س — افتح واضغط «استلمت»`,'./#home')}
    else if(chg('spend',r)&&r.dir==='req'&&r.st==='no')pushTo([r.by],'wh','❌ انرفض طلبك',`${r.kind==='ret'?'إرجاع':'طلب تعبئة'} ${fm(r.amt)} ر.س`,'./#home')});
  (A.shifts||[]).forEach(r=>{if(r.t==='whx'&&isNew('shifts',r))pushTo(wh,'ack','📥 الكاشير سلّمك مبلغ',`${r.byN||nm} · فرع ${r.branch} · ${fm(r.amt)} ر.س — اضغط «استلمت»`,'./#home')})}
{const _c=commit;commit=function(){try{pushDiff()}catch(e){}pushBase();return _c.apply(this,arguments)}}
{const _r=render;render=function(){const o=_r.apply(this,arguments);try{if(!PQ.length)pushBase()}catch(e){}return o}}

/* the card on «المزيد» */
function pushCard(){if(!ME||!isAdmin())return '';const st=pushState();if(st==='local')return '';const off=pushOff();
  const line={home:'افتح البرنامج من الأيقونة اللي على الشاشة الرئيسية — الإشعارات ما تشتغل من سفاري',nosup:'هذا الجهاز أو المتصفح ما يدعم الإشعارات',denied:'الإشعارات مقفلة لهذا البرنامج — افتح إعدادات الجوال ← الإشعارات ← ROSHAN وشغّلها',
    on:'مفعّلة على هذا الجوال ✓',off:'يوصلك تنبيه على شاشة الجوال حتى لو البرنامج مقفل'}[st];
  const cats=PUSH_CATS.filter(([k])=>k==='daily'||k==='wh'?isAdmin()||ME.role==='entry'||ME.role==='wh':k==='ack'?ME.role==='wh'||isAdmin():true);
  return `<div class="card pushc"><header><h3>🔔 إشعارات الجوال</h3></header><p class="hint" style="margin:0 16px 10px">${line}</p>
   ${!pushUrl()?(isAdmin()?`<div class="pushset"><label>رابط خدمة الإشعارات<input id="pushU" dir="ltr" placeholder="https://roshan-push.….workers.dev"></label><button type="button" class="btn sm pri" data-pushu>حفظ</button></div>`:'<p class="hint" style="margin:0 16px 12px">المدير ما جهّز خدمة الإشعارات بعد</p>'):''}
   ${isAdmin()&&pushUrl()?`<div class="pushb"><button type="button" class="btn pri" data-pbc>📣 أرسل إشعار للموظفين</button></div>`:''}${pushUrl()&&(st==='off'||st==='on')?`<div class="pushb">${st==='on'?`<button type="button" class="btn" data-pusht>📨 إشعار تجربة</button><button type="button" class="btn" data-pushx>إيقاف</button>`:`<button type="button" class="btn pri" data-pushon>🔔 فعّل الإشعارات</button>`}</div>`:''}
   ${st==='on'&&cats.length?`<div class="pushcats">${cats.map(([k,l])=>`<label><input type="checkbox" data-pushcat="${k}" ${off.includes(k)?'':'checked'}> ${l}</label>`).join('')}</div>`:''}
   ${isAdmin()&&pushUrl()?`<p class="hint" style="margin:0 16px 12px;font-size:11px" dir="ltr">${esc(pushUrl())} <button type="button" class="lnk" data-pushu0>تغيير</button></p>`:''}</div>`}
{const _m=V.more;if(_m)V.more=()=>_m()+pushCard()}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  if(t.closest('[data-pushon]')){e.preventDefault();pushEnable();return}
  if(t.closest('[data-pushx]')){e.preventDefault();pushDisable();return}
  if(t.closest('[data-pusht]')){e.preventDefault();pushTo([ME.username],'test','🔔 الإشعارات شغالة على هذا الجوال ✓','','./#home',true);clearTimeout(pushTo.t);
    pushFlush().then(r=>{const x=r&&r.res&&r.res[0];toast(x&&x.ok?'انرسل — المفروض يوصلك خلال ثواني':'ما وصل: '+(r&&r.err||x&&x.status||'خطأ'),5000)});return}
  if(t.closest('[data-pushu0]')){e.preventDefault();A.biz.pushUrl='';commit('','meta');return}
  if(t.closest('[data-pushu]')){e.preventDefault();const v=($('#pushU').value||'').trim();if(!/^https:\/\/[^\s]+$/.test(v)){toast('الصق الرابط كامل يبدأ بـ https://');return}
    fetch(v).then(r=>r.json()).then(j=>{if(!j||j.app!=='roshan-push')throw 0;if(j.pub!==PUSH_PUB){toast('هذي الخدمة بمفتاح مختلف — الصق كود الخدمة اللي أرسلته لك كما هو',6000);return}
      A.biz=A.biz||{};A.biz.pushUrl=v.replace(/\/+$/,'');commit('انحفظ رابط الخدمة ✓ — الحين فعّل الإشعارات','meta')}).catch(()=>toast('الرابط ما يرد — تأكد إنك نشرت الخدمة ونسخت الرابط صح',6000));return}},true);
document.addEventListener('change',e=>{const c=e.target.closest&&e.target.closest('[data-pushcat]');if(!c)return;let off=pushOff().filter(x=>x!==c.dataset.pushcat);if(!c.checked)off.push(c.dataset.pushcat);
  localStorage.setItem('roshan-push-off',JSON.stringify(off));pushSaveSess({pf:off}).catch(()=>{})});

/* ---- staff must allow notifications before using the app (owner's choice; partners and the owner are not blocked) ---- */
function pushGateNeed(){if(!ME||isAdmin()||isPartner()||!fOn('pushforce')||!pushUrl())return '';const st=pushState();return st==='off'||st==='home'||st==='denied'?st:''}
/* a computer (not a phone or tablet) gets its own steps: the browser's site settings, then Windows notifications */
const pgDesk=()=>!!window.ROSHAN_PGD&&!/iphone|ipad|ipod|android|mobile/i.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/macintosh/i.test(navigator.userAgent));
function pushGate(){let g=document.getElementById('pushGate');const st=pushGateNeed();
  if(!st){if(g)g.remove();document.body.classList.remove('pgate');return}
  if(!g){g=document.createElement('div');g.id='pushGate';g.setAttribute('role','alertdialog');document.body.appendChild(g)}
  if(g.dataset.st===st)return;g.dataset.st=st;document.body.classList.add('pgate');
  const body={off:`<p>عشان يوصلك أي مبلغ أو طلب أو يومية مرجعة لك على طول، لازم تسمح بالإشعارات.</p><button type="button" class="pgb" data-pushon>🔔 فعّل الإشعارات</button><small>بعد ما تضغط، اختر «سماح»</small>`,
    home:`<p>البرنامج لازم ينفتح من الأيقونة اللي على الشاشة الرئيسية — مو من سفاري.</p><ol><li>اضغط زر المشاركة <b>⬆️</b> تحت</li><li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b></li><li>افتح البرنامج من الأيقونة الجديدة</li></ol>`,
    denied:pgDesk()?`<p>الإشعارات مقفلة على هذا الكمبيوتر. افتحها كذا:</p><ol><li>اضغط <b>⋮</b> فوق في نافذة البرنامج (أو <b>القفل 🔒</b> جنب العنوان في المتصفح)</li><li>اختر <b>«معلومات التطبيق»</b> أو <b>«إعدادات الموقع»</b></li><li>عند <b>الإشعارات</b> اختر <b>«سماح»</b></li><li>إذا ما اشتغلت: ويندوز ← <b>الإعدادات</b> ← <b>النظام</b> ← <b>الإشعارات</b>، وشغّلها لـ <b>Chrome</b> أو <b>Edge</b></li><li>ارجع هنا واضغط «تحقق»</li></ol><button type="button" class="pgb" data-pgchk>تحقق</button>`:`<p>الإشعارات مقفلة لهذا البرنامج. افتحها من إعدادات الجوال:</p><ol><li><b>الإعدادات</b> ← <b>الإشعارات</b></li><li>اختر <b>ROSHAN</b> وشغّل <b>السماح بالإشعارات</b></li><li>ارجع هنا واضغط «تحقق»</li></ol><button type="button" class="pgb" data-pgchk>تحقق</button>`}[st];
  g.innerHTML=`<div class="pgc"><div class="pgi">🔔</div><h2>${st==='home'?'افتح البرنامج من الأيقونة':'فعّل الإشعارات'}</h2>${body}<button type="button" class="pgo" data-pgout>تسجيل خروج</button></div>`}
{const _r=render;render=function(){const o=_r.apply(this,arguments);try{pushGate()}catch(e){}return o}}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  if(t.closest('[data-pgchk]')){e.preventDefault();const g=document.getElementById('pushGate');if(g)g.dataset.st='';if(Notification.permission==='granted')pushEnable();else if(pgDesk()&&!g.dataset.rl){g.dataset.rl=1;location.reload()}else pushGate();return}
  if(t.closest('[data-pgout]')){e.preventDefault();const g=document.getElementById('pushGate');if(g)g.remove();logout()}},true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){const g=document.getElementById('pushGate');if(g){g.dataset.st='';try{pushGate()}catch(e){}}}});

/* ---- the owner writes a notification and sends it to some or all staff ---- */
function pushBcast(){if(!isAdmin())return;const subs=Object.values(PUSHS).filter(p=>p&&p.s&&p.u);const has=new Set(subs.map(p=>String(p.u).toLowerCase()));
  const meL=String(ME.username).toLowerCase();if(pushLs())has.add(meL);const U=(USERS||[]).filter(u=>u.active!==false).sort((a,b)=>(String(b.username).toLowerCase()===meL)-(String(a.username).toLowerCase()===meL));
  const RL={admin:'مدير',partner:'شريك',entry:'كاشير',wh:'أمين مستودع'};
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet pbc" role="dialog"><h3>📣 إشعار للموظفين</h3>
   <textarea id="pbT" rows="3" maxlength="300" placeholder="اكتب الرسالة… مثلاً: بكرة الدوام يبدأ 8 الصبح"></textarea>
   <div class="pbh"><b>يوصل لـ</b><span><button type="button" class="lnk" data-pball="1">الكل</button> · <button type="button" class="lnk" data-pball="0">ولا أحد</button></span></div>
   <div class="pbl">${U.map(u=>{const on=has.has(String(u.username).toLowerCase());return `<label class="${on?'':'off'}"><input type="checkbox" value="${esc(u.username)}" ${on?'checked':'disabled'}><span>${esc(u.name||u.username)}${String(u.username).toLowerCase()===meL?' (أنا)':''}<small>${RL[u.role]||''}${on?'':' · ما فعّل الإشعارات'}</small></span></label>`}).join('')||'<p class="hint">ما فيه موظفين</p>'}</div>
   <div class="pbf"><button type="button" class="btn pri" data-pbsend>إرسال</button><button type="button" class="btn" data-pbx>إلغاء</button></div></div></div>`;
  $('#ov').onclick=e=>{if(e.target.id==='ov'||e.target.closest('[data-pbx]')){$('#ovl').innerHTML='';return}
    const a=e.target.closest('[data-pball]');if(a){document.querySelectorAll('.pbl input:not(:disabled)').forEach(i=>i.checked=a.dataset.pball==='1');return}
    if(e.target.closest('[data-pbsend]')){const t=($('#pbT').value||'').trim();if(!t){toast('اكتب الرسالة أول');return}
      const to=[...document.querySelectorAll('.pbl input:checked')].map(i=>i.value);if(!to.length){toast('اختر شخص واحد على الأقل');return}
      const lines=t.split('\n');pushTo(to,'msg','📣 '+lines[0].slice(0,100),lines.slice(1).join('\n')+(lines.length>1?'\n':'')+'— '+(ME.name||ME.username),'./#home',to.some(x=>String(x).toLowerCase()===meL));clearTimeout(pushTo.t);
      audit('إشعار','للموظفين',t.slice(0,80)+' → '+to.length);
      pushFlush().then(r=>{const ok=(r&&r.res||[]).filter(x=>x.ok).length;$('#ovl').innerHTML='';toast(ok?`انرسل لـ ${ok} ${ok===1?'جوال':'جوالات'} ✓`:'ما انرسل: '+(r&&r.err||'تأكد من الخدمة'),5000)})}}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-pbc]')){e.preventDefault();pushBcast()}},true);
