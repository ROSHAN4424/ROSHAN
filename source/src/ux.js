/* ---- UX pack: sticky period bar · back bar · swipe days · sheet forms · long-press rows (on when window.ROSHAN_UX or biz.ux) ---- */
const uxOn=()=>typeof fOn==='function'?fOn('ux'):true;
function uxHdr(){const h=document.querySelector('.ah');if(h){const px=h.offsetHeight+'px';document.documentElement.style.setProperty('--ahh',px);document.documentElement.style.setProperty('--hdrh',px)}}
addEventListener('resize',uxHdr);

/* 2) back bar: in-page drill-downs first, then pages reached from inside another page */
const UXS=[];let uxTab=false,uxCur=null;
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#tabbar'))uxTab=true},true);
addEventListener('scroll',()=>{if(uxCur)uxCur.y=scrollY},{passive:true});
const uxName=h=>{try{for(const t of (window.V2T||[]))for(const [c,n] of (t.kids||[]))if(c===h)return n}catch(e){}return ''};
const uxTitle=()=>{const h=document.querySelector('#view .ph h2,#view .dsum h2,#view h2');return h?h.textContent.replace(/\s+/g,' ').trim().slice(0,28):''};
const UX_DRILL='[data-spback],[data-wback],[data-bxback],[data-credback],[data-cofb]';
function uxBack(){let b=document.getElementById('uxBack');const on=uxOn()&&ME;
  const dr=on?document.querySelector('#view '+UX_DRILL.split(',').join(',#view ')):null;
  const top=on&&!dr?UXS[UXS.length-1]:null;
  if(!dr&&!top){if(b)b.hidden=true;document.body.classList.remove('uxbk');return}
  if(!b){b=document.createElement('div');b.id='uxBack';const lk=document.getElementById('lockBar');lk.parentNode.insertBefore(b,lk)}
  const lbl=dr?dr.textContent.replace(/[‹›]/g,'').trim():top.t||'رجوع';
  b.innerHTML=`<button type="button" id="uxBk"><span class="uxar">‹</span><span>${esc(lbl)}</span></button><b>${esc(uxName(cur())||uxTitle())}</b>`;b.hidden=false;document.body.classList.add('uxbk');
  if(dr)dr.classList.add('uxhid');
  $('#uxBk').onclick=()=>{const d=document.querySelector('#view '+UX_DRILL.split(',').join(',#view '));if(d){d.click();scrollTo(0,0);return}if(UXS.length)history.back()}}
{const _r=render;render=function(){if(!uxOn())return _r.apply(this,arguments);
  const nh=cur();if(uxCur&&nh!==uxCur.h){if(uxTab)UXS.length=0;else if(UXS.length&&UXS[UXS.length-1].h===nh)UXS.pop();else{UXS.push({h:uxCur.h,t:uxName(uxCur.h)||uxCur.t});if(UXS.length>15)UXS.shift()}}uxTab=false;
  const out=_r.apply(this,arguments);
  if(!uxCur||uxCur.h!==nh)uxCur={h:nh,t:uxTitle(),y:scrollY};else uxCur.t=uxTitle()||uxCur.t;
  document.body.classList.add('ux');uxHdr();uxBack();return out}}

/* 3) swipe left/right on the daily page = previous / next day */
{let sx=0,sy=0,ok=false;const view=()=>document.getElementById('view');
 document.addEventListener('touchstart',e=>{ok=false;if(!uxOn()||document.body.dataset.v!=='daily'||document.getElementById('ov'))return;
   const t=e.target;if(!t.closest||!t.closest('#view')||t.closest('input,select,textarea,button.seg,.seg'))return;
   for(let el=t;el&&el.id!=='view';el=el.parentElement){if(el.scrollWidth>el.clientWidth+4&&getComputedStyle(el).overflowX!=='visible')return}
   sx=e.touches[0].clientX;sy=e.touches[0].clientY;if(sx<24||sx>innerWidth-24)return;ok=true},{passive:true});
 document.addEventListener('touchend',e=>{if(!ok)return;ok=false;const p=e.changedTouches[0],dx=p.clientX-sx,dy=p.clientY-sy;
   if(Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*0.6)return;
   const n=monthInfo(S).days,d0=tabState.dDay||1,d=Math.min(n,Math.max(1,d0+(dx>0?1:-1)));
   if(d===d0){toast(dx>0?'هذا آخر يوم في الشهر':'هذا أول يوم في الشهر');return}
   tabState.dDay=d;render();const v=view();v.classList.remove('uxsl','uxsr');void v.offsetWidth;v.classList.add(dx>0?'uxsl':'uxsr');
   toast(dayLbl(dateFromDay(d)),1200)},{passive:true})}

/* 4) forms open as a bottom sheet: grab handle, big save button, drag down to close */
function uxClose(){const x=document.getElementById('mx');if(x){x.click();return}const ov=document.getElementById('ov');if(ov)ov.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
new MutationObserver(()=>{if(!uxOn())return;const box=document.querySelector('#ovl .modal,#ovl .sheet');if(!box||box.dataset.ux)return;box.dataset.ux=1;
  let g=box.querySelector('.grab');if(!g){g=document.createElement('div');g.className='grab';box.insertBefore(g,box.firstChild)}
  const handle=[g,box.querySelector(':scope>header'),box.querySelector(':scope>h3')].filter(Boolean);let y0=null,dy=0;
  handle.forEach(h=>{h.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;dy=0;box.style.transition='none'},{passive:true})});
  box.addEventListener('touchmove',e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);box.style.transform=`translateY(${dy}px)`},{passive:true});
  box.addEventListener('touchend',()=>{if(y0==null)return;y0=null;box.style.transition='transform .18s ease-out';
    if(dy>110){box.style.transform='translateY(100%)';setTimeout(uxClose,160)}else box.style.transform=''},{passive:true})}).observe(document.getElementById('ovl')||document.body,{childList:true,subtree:true});

/* 5) long-press a row: edit · delete · copy · share */
{const ROW='#view [data-ed][data-id],#view [data-spe]';let tm=null,sx=0,sy=0,eatT=0,fired=false;
 const rowText=el=>el.innerText.split('\n').map(x=>x.trim()).filter(x=>x&&!/^[+−\-·]$/.test(x)).join(' · ').replace(/\s+/g,' ').trim();
 function menu(el){navigator.vibrate&&navigator.vibrate(12);const txt=rowText(el);
   $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet uxlp" role="dialog"><div class="grab"></div><p class="uxlpt">${esc(txt.slice(0,90))}</p>
    <button type="button" data-lp="ed">✏️ تعديل</button><button type="button" data-lp="del" class="bad">🗑 حذف</button><button type="button" data-lp="cp">📋 نسخ النص</button><button type="button" data-lp="sh">📤 مشاركة</button><button type="button" data-lp="x" class="x">إلغاء</button></div></div>`;
   $('#ov').onclick=e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}const b=e.target.closest('[data-lp]');if(!b)return;const k=b.dataset.lp;$('#ovl').innerHTML='';
     eatT=0;if(k==='ed')el.click();
     else if(k==='del'){el.click();setTimeout(()=>{const d=document.getElementById('md');if(d)d.click();else toast('هذا السطر ما ينحذف من هنا')},260)}
     else if(k==='cp'){(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast('انسخ ✓'),()=>toast('ما قدرت أنسخ'))}
     else if(k==='sh'){if(navigator.share)navigator.share({text:txt}).catch(()=>{});else (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast('انسخ — الصقه وين ما تبي'),()=>{})}}}
 const clear=()=>{clearTimeout(tm);tm=null;document.querySelectorAll('.uxpress').forEach(x=>x.classList.remove('uxpress'))};
 document.addEventListener('touchstart',e=>{clear();if(!uxOn()||document.getElementById('ov'))return;const el=e.target.closest&&e.target.closest(ROW);if(!el)return;
   sx=e.touches[0].clientX;sy=e.touches[0].clientY;el.classList.add('uxpress');tm=setTimeout(()=>{tm=null;el.classList.remove('uxpress');fired=true;eatT=Date.now()+2000;menu(el)},520)},{passive:true});
 document.addEventListener('touchmove',e=>{if(tm&&Math.hypot(e.touches[0].clientX-sx,e.touches[0].clientY-sy)>10)clear()},{passive:true});
 document.addEventListener('touchend',()=>{clear();if(fired){fired=false;eatT=Date.now()}},{passive:true});document.addEventListener('touchcancel',clear,{passive:true});
 document.addEventListener('click',e=>{if(eatT&&Date.now()-eatT<350){e.preventDefault();e.stopPropagation()}},true);
 document.addEventListener('contextmenu',e=>{if(uxOn()&&e.target.closest&&e.target.closest(ROW))e.preventDefault()})}

/* 6) colours by meaning: tag balance / pending figures from their caption, add a legend on the home page */
function uxColors(){if(!uxOn())return;const v=document.getElementById('view');if(!v)return;
  v.querySelectorAll('.n,b,strong').forEach(n=>{if(n.dataset.uxc||n.closest('.wcard,.smbal,.hhero,.hcar,.v2hero,.kpi.main,.btn,button.tb1'))return;n.dataset.uxc=1;
    if(!/[\d٠-٩]/.test(n.textContent))return;const cap=((n.nextElementSibling&&n.nextElementSibling.tagName==='SMALL'?n.nextElementSibling.textContent:'')+' '+(n.previousElementSibling&&n.previousElementSibling.tagName==='SMALL'?n.previousElementSibling.textContent:'')).trim();
    if(!cap)return;
    if(/ينتظر|بانتظار|معلق|انتظار/.test(cap))n.classList.add('uxpend');
    else if(/متأخر|عجز|زيادة/.test(cap))n.classList.add('uxout');
    else if(/المتبقي|متبقي|الرصيد|رصيد|المتاح/.test(cap)&&!/[−-]\s*\d/.test(n.textContent))n.classList.add('uxbal');
    else if(/^(الوارد|وارد|الإيرادات|إيراد|الدخل)$/.test(cap))n.classList.add('uxin');
    else if(/^(المصروف|مصروف|المصروفات|الصرف)$/.test(cap))n.classList.add('uxout')});
  v.querySelectorAll('.hndc,.al').forEach(c=>{if(/طلب|ينتظر|بانتظار|موافق|تأكيد|يأكد|استلام|رجّع|يرجّع/.test(c.textContent))c.classList.add('uxwait')});
  if(document.body.dataset.v==='summary'&&!(typeof tidyOn==='function'&&tidyOn())&&!v.querySelector('.uxleg')&&!(()=>{try{return localStorage.getItem('roshan-uxleg')}catch(e){return 0}})()){
    const d=document.createElement('div');d.className='uxleg';d.innerHTML='<span><i style="background:var(--cin)"></i>داخل</span><span><i style="background:var(--cout)"></i>خارج / متأخر</span><span><i style="background:var(--cbal)"></i>رصيد</span><span><i style="background:var(--cpend)"></i>ينتظر موافقة</span><button type="button" aria-label="إخفاء">✕</button>';
    d.querySelector('button').onclick=()=>{try{localStorage.setItem('roshan-uxleg','1')}catch(e){}d.remove()};v.insertBefore(d,v.firstChild)}}
{const _r2=render;render=function(){const o=_r2.apply(this,arguments);try{uxColors()}catch(e){}return o}}
