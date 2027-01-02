/* ---- occasion reminders: official seasons (Umm al-Qura calendar) + customer event orders («عرابين المناسبات») ----
   Home-page alerts for everyone; phone notifications: each device reminds itself when opened, and the owner's device
   also pushes the reminders to the right staff once a day (shared once-only marks in biz.occSent). */
const OCC_AHEAD=[14,7,1,0],EV_AHEAD=[2,1,0];
let OCC_CACHE=null;
function occSeasons(){const td=todayIso();if(OCC_CACHE&&OCC_CACHE.d===td)return OCC_CACHE.L;
  const L=[],seen={},fmt=(()=>{try{return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'})}catch(e){return null}})();
  const H=[[9,1,'ramadan','🌙','رمضان','جهّز بضاعة رمضان وطلبيات الفطور'],[9,21,'last10','✨','العشر الأواخر','ذروة الطلب — راجع المخزون والعمالة'],[10,1,'fitr','🎉','عيد الفطر','جهّز علب العيد والضيافة وطلبيات الشركات'],[12,10,'adha','🐑','عيد الأضحى','جهّز ضيافة العيد']];
  const G=[[2,22,'found','🇸🇦','يوم التأسيس','جهّز منتجات وتغليف يوم التأسيس'],[9,23,'natl','🇸🇦','اليوم الوطني','جهّز منتجات وتغليف اليوم الوطني']];
  const base=new Date(td+'T12:00:00');
  for(let i=0;i<=400;i++){const d=new Date(base.getTime()+i*864e5),iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    G.forEach(([m,dd,k,ic,n,tip])=>{if(d.getMonth()+1===m&&d.getDate()===dd&&!seen[k]){seen[k]=1;L.push({k,ic,n,tip,date:iso,days:i})}});
    if(fmt){const p={};fmt.formatToParts(d).forEach(x=>p[x.type]=x.value);H.forEach(([m,dd,k,ic,n,tip])=>{if(+p.month===m&&+p.day===dd&&!seen[k]){seen[k]=1;L.push({k,ic,n,tip,date:iso,days:i,hy:p.year})}})}}
  L.sort((a,b)=>a.days-b.days);OCC_CACHE={d:td,L};return L}
const occWhen=n=>n===0?'اليوم':n===1?'بكرة':n===2?'بعد بكرة':`بعد ${n} يوم`;
function occEvents(){if(typeof depAll!=='function'||!fOn('deps'))return [];const td=todayIso();const all=A.lists.salesBranches||[];
  return depAll(all).filter(x=>x.st==='open'&&x.ed&&x.ed>=td).map(x=>({...x,days:Math.round((new Date(x.ed+'T12:00:00')-new Date(td+'T12:00:00'))/864e5)})).sort((a,b)=>a.days-b.days)}

/* home alerts */
{const _al=alertsList;alertsList=function(){const out=_al.apply(this,arguments);try{
  const h=['summary','home','daily','spend'].find(k=>V[k]&&can(k))||'home';
  occSeasons().filter(s=>s.days<=14).forEach(s=>out.push({bad:false,t:`${s.ic} ${s.n} ${occWhen(s.days)}`,s:`${dayLbl(s.date)}${s.hy?' (حسب تقويم أم القرى — ممكن يتغير يوم)':''} — ${s.tip}`,h}));
  if(typeof can==='function'&&(can('deposits')||isAdmin())){const mb=myBranches();occEvents().filter(x=>x.days<=2&&mb.includes(x.branch)).forEach(x=>out.push({bad:x.days===0,t:`🎉 مناسبة #${x.no||''} ${occWhen(x.days)}`,s:`${x.name||'—'}${x.ph?' · '+x.ph:''} · فرع ${x.branch}${x.rem?' · الباقي '+fm(x.rem)+' ر.س':''}`,h:can('deposits')?'deposits':h}))}
 }catch(e){}return out}}

/* the reminders that are due today */
function occDue(){const out=[];
  occSeasons().forEach(s=>{if(OCC_AHEAD.includes(s.days))out.push({id:`S:${s.k}:${s.date}:${s.days}`,cat:'occ',title:`${s.ic} ${s.n} ${occWhen(s.days)}`,body:`${dayLbl(s.date)} — ${s.tip}`,to:'adm'})});
  occEvents().forEach(x=>{if(EV_AHEAD.includes(x.days))out.push({id:`E:${x.id}:${x.ed}:${x.days}`,cat:'ev',title:`🎉 مناسبة #${x.no||''} ${occWhen(x.days)}`,body:`${x.name||'—'}${x.ph?' · '+x.ph:''} · فرع ${x.branch}${x.rem?' · الباقي '+fm(x.rem)+' ر.س':''}`,to:'br',branch:x.branch})});
  if(typeof pcReminders==='function')pcReminders().filter(m=>m.k===0).forEach(m=>out.push(m));
  return out}
const occLs=()=>{try{return JSON.parse(localStorage.getItem('roshan-occ')||'{}')}catch(e){return {}}};
async function occLocal(m){try{if(!('Notification' in window)||Notification.permission!=='granted'||!('serviceWorker' in navigator))return;const reg=await navigator.serviceWorker.ready;
  await reg.showNotification(m.title,{body:m.body,icon:'icon-192.png',badge:'icon-192.png',tag:m.id,dir:'rtl',lang:'ar',data:{url:'./#home'}})}catch(e){}}
function occTick(){if(!ME||!loaded)return;occCronCheck();if(OCC_CRON){occUpload();return}const td=todayIso();const L=occLs();if(L._d===td)return;
  const due=occDue(),off=typeof pushOff==='function'?pushOff():[];const mine=myBranches();
  /* this device: remind itself (everyone: seasons; owner, partners and that branch's staff: event orders) */
  due.forEach(m=>{if(L[m.id]||off.includes(m.cat))return;const forMe=m.to==='own'?isAdmin():(m.to==='adm'||isAdmin()||isPartner()||mine.includes(m.branch));if(forMe)occLocal(m);L[m.id]=td});
  /* the owner's device: push to everyone else who should know, once for all owners' devices */
  if(isAdmin()&&typeof pushTo==='function'&&typeof pushUrl==='function'&&pushUrl()){A.biz=A.biz||{};const S=A.biz.occSent||{};let ch=false;
    due.forEach(m=>{if(S[m.id])return;S[m.id]=td;ch=true;const U=(USERS||[]).filter(u=>u.active!==false);
      const to=occRecips(m);
      pushTo(to,m.cat,m.title,m.body,'./#home')});
    if(ch){Object.keys(S).forEach(k=>{if((new Date(td)-new Date(S[k]))/864e5>40)delete S[k]});A.biz.occSent=S;commit('','meta')}}
  L._d=td;Object.keys(L).forEach(k=>{if(k!=='_d'&&(new Date(td)-new Date(L[k]))/864e5>40)delete L[k]});try{localStorage.setItem('roshan-occ',JSON.stringify(L))}catch(e){}}
{const _r=render;render=function(){const o=_r.apply(this,arguments);clearTimeout(occTick.t);occTick.t=setTimeout(()=>{try{occTick()}catch(e){}},2500);return o}}

/* a small «coming seasons» card on the owner's home */
function occCard(){if(!(isAdmin()||isPartner()))return '';const L=occSeasons().slice(0,4);if(!L.length)return '';
  return `<div class="card occc"><header><h3>🗓️ المواسم الجاية</h3></header><div class="occl">${L.map(s=>`<div class="occr ${s.days<=14?'soon':''}"><span class="oci">${s.ic}</span><span><b>${s.n}</b><small>${dayLbl(s.date)}</small></span><em>${s.days===0?'اليوم':s.days===1?'بكرة':s.days+' يوم'}</em></div>`).join('')}</div><p class="hint" style="margin:0 16px 12px;font-size:11px">التواريخ الهجرية حسب تقويم أم القرى — ممكن تتغير يوم حسب رؤية الهلال</p></div>`}
{const _vs=V.summary;if(_vs)V.summary=()=>{const h=_vs();return typeof simpRole==='function'&&simpRole()?h:h+occCard()}}
if(typeof PUSH_CATS!=='undefined'){PUSH_CATS.push(['occ','🗓️ المواسم الرسمية (رمضان، الأعياد، الوطني، التأسيس)'],['ev','🎉 مواعيد مناسبات العملاء (العرابين)'])}

/* who hears about it: seasons → everyone (staff and partners); event orders → owner, partners and that branch's cashier / keeper */
function occRecips(m){if(m.to==='own')return (USERS||[]).filter(u=>u.active!==false&&u.role==='admin').map(u=>u.username);return (USERS||[]).filter(u=>u.active!==false&&(m.to==='adm'||u.role==='admin'||u.role==='partner'||!u.branch||u.branch==='all'||u.branch===m.branch)).map(u=>u.username)}
/* daily schedule in Cloudflare (Worker with a KV store + cron trigger): reminders go out at 8 am even if nobody opens the app */
let OCC_CRON=(()=>{try{return localStorage.getItem('roshan-cron')==='1'}catch(e){return false}})();
function occCronCheck(){const u=typeof pushUrl==='function'?pushUrl():'';if(!u){OCC_CRON=false;return}const td=todayIso();if(occCronCheck.d===td)return;occCronCheck.d=td;
  fetch(u).then(r=>r.json()).then(j=>{OCC_CRON=!!(j&&j.cron);try{localStorage.setItem('roshan-cron',OCC_CRON?'1':'0')}catch(e){}if(OCC_CRON)occUpload()}).catch(()=>{})}
const occAdd=(iso,n)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function occPlan(){const td=todayIso(),items=[];
  occSeasons().forEach(s=>OCC_AHEAD.forEach(off=>{const k=s.days-off;if(k<0||k>120)return;items.push({id:`S:${s.k}:${s.date}:${off}`,on:occAdd(td,k),cat:'occ',to:'adm',title:`${s.ic} ${s.n} ${occWhen(off)}`,body:`${dayLbl(s.date)} — ${s.tip}`})}));
  occEvents().forEach(x=>EV_AHEAD.forEach(off=>{const k=x.days-off;if(k<0||k>120)return;items.push({id:`E:${x.id}:${x.ed}:${off}`,on:occAdd(td,k),cat:'ev',to:'br',branch:x.branch,title:`🎉 مناسبة #${x.no||''} ${occWhen(off)}`,body:`${x.name||'—'}${x.ph?' · '+x.ph:''} · فرع ${x.branch}${x.rem?' · الباقي '+fm(x.rem)+' ر.س':''}`})}));
  if(typeof pcReminders==='function')pcReminders().forEach(m=>items.push(m));
  return items.map(m=>{const U=new Set(occRecips(m).map(x=>String(x).toLowerCase())),seen=new Set(),msgs=[];
    Object.values(typeof PUSHS!=='undefined'?PUSHS:{}).forEach(p=>{if(!p||!p.s||!p.s.endpoint||!U.has(String(p.u||'').toLowerCase())||(p.f||[]).includes(m.cat)||seen.has(p.s.endpoint))return;seen.add(p.s.endpoint);msgs.push({sub:p.s,title:m.title,body:m.body,url:'./#home',tag:m.id})});
    return {id:m.id,on:m.on,msgs}}).filter(it=>it.msgs.length)}
function occUpload(){if(!isAdmin()||!OCC_CRON)return;const items=occPlan(),js=JSON.stringify(items);let h=5381;for(let i=0;i<js.length;i++)h=((h<<5)+h+js.charCodeAt(i))|0;const key=todayIso()+':'+h;
  try{if(localStorage.getItem('roshan-plan')===key)return}catch(e){}
  (typeof pushAuth==='function'?pushAuth():Promise.resolve('')).then(t=>fetch(pushUrl(),{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({k:PUSH_TOK,t,plan:{items}})})).then(r=>r.json()).then(j=>{if(j&&j.ok)try{localStorage.setItem('roshan-plan',key)}catch(e){}}).catch(()=>{})}
