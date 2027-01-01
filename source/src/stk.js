/* ---- Card deck motion (demo first: window.ROSHAN_STK) ----
   Card lists (.wlist) become a swipeable deck: the front card is full size, the next ones sit
   smaller behind it and peek out; swiping slides the front card away and the one behind grows forward.
   Cards keep their own look; tapping a card behind brings it forward, tapping the front card opens it. */
const stkOn=()=>!!window.ROSHAN_STK;
if(stkOn())document.documentElement.classList.add('stk');
/* offsetLeft and scrollLeft share the same origin (the start of the scroll), in LTR and RTL alike */
const stkSL=L=>L.scrollLeft;
function stkTo(L,c,smooth){L.scrollTo({left:c.offsetLeft+c.offsetWidth/2-L.clientWidth/2,behavior:smooth?'smooth':'auto'})}
function stkSync(L){const cs=[...L.querySelectorAll(':scope>.wcard')];if(!cs.length)return;const mid=stkSL(L)+L.clientWidth/2;let best=0,bd=1e9;
  cs.forEach((c,i)=>{const w=c.offsetWidth||1;const d=(c.offsetLeft+w/2-mid)/w;const a=Math.min(Math.abs(d),2);if(Math.abs(d)<bd){bd=Math.abs(d);best=i}
    const dd=Math.max(-1.2,Math.min(1.2,d));c.style.transform='';
    c.style.transformOrigin=d>0?'left center':'right center';c.style.zIndex=String(100-Math.round(a*20));const inner=c.querySelectorAll(':scope>*');inner.forEach(x=>x.style.transform=a<1.5?`translateX(${(dd*-18).toFixed(1)}px)`:'');c.style.opacity=String((1-Math.min(a,1.5)*.25).toFixed(2));c.style.filter=''});
  cs.forEach((c,i)=>c.classList.toggle('stkon',i===best));const sl=L.parentElement.querySelector(':scope>.stklist');if(sl)[...sl.children].forEach((r,i)=>r.classList.toggle('on',i===best));if(L.dataset.k){(window.__stkI=window.__stkI||{})[L.dataset.k]=best}
  const info=L.parentElement.querySelector(':scope>.stkinfo');if(info&&info.dataset.i!=String(best)){info.dataset.i=best;const c=cs[best];const t=(c.querySelector('.wname')||c.querySelector('.wtop span')||{}).textContent||'';const sm=(c.querySelector('.wbal small')||{}).textContent||'';const nEl=c.querySelector('.wbal b.n');const v=nEl?Number((nEl.firstChild&&nEl.firstChild.textContent||nEl.textContent).replace(/[^\d.\-]/g,''))||0:0;
    info.querySelector('.stki-t').textContent=t.trim();info.querySelector('.stki-s').textContent=sm.trim();stkRoll(info.querySelector('.stki-n'),v)}
  const dots=L.nextElementSibling&&L.nextElementSibling.classList.contains('stkdots')?L.nextElementSibling:null;if(dots)[...dots.children].forEach((d,i)=>d.classList.toggle('on',i===best))}
function stkInit(){if(!stkOn())return;document.querySelectorAll('#view .wlist').forEach(L=>{if(L.dataset.stk)return;
  let n=L.nextElementSibling;while(n&&n.classList&&n.classList.contains('wcard')){const x=n.nextElementSibling;L.appendChild(n);n=x}
  let pv=L.previousElementSibling;while(pv&&pv.classList&&pv.classList.contains('wcard')){const x=pv.previousElementSibling;L.prepend(pv);pv=x}
  const cs=L.querySelectorAll(':scope>.wcard');if(cs.length<2)return;L.dataset.stk=1;L.classList.add('stkl');L.dataset.k=location.hash+'|'+[...document.querySelectorAll('#view .wlist')].indexOf(L);
  const d=document.createElement('div');d.className='stkdots';d.innerHTML=[...cs].map(()=>'<i></i>').join('');L.after(d);
  if(window.ROSHAN_STK2){const lst=document.createElement('div');lst.className='stklist';
    lst.innerHTML=[...cs].map((c,i)=>{const t=((c.querySelector('.wname')||c.querySelector('.wtop span')||{}).textContent||'').trim();const sub=((c.querySelector('.wtop span')||{}).textContent||'').trim();const n=c.querySelector('.wbal b.n');const v=n?(n.firstChild&&n.firstChild.textContent||n.textContent).trim():'';
      const bg=getComputedStyle(c).backgroundImage;return `<button type="button" class="stkrow" data-stki="${i}"><i style="background-image:${bg.replace(/"/g,"'")}"></i><span><b>${esc(t)}</b>${sub&&sub!==t?`<small>${esc(sub)}</small>`:''}</span><b class="n">${esc(v)}<small> ر.س</small></b></button>`}).join('');
    d.after(lst);lst.onclick=e=>{const b=e.target.closest('[data-stki]');if(!b)return;const c=cs[+b.dataset.stki];if(c.classList.contains('stkon'))c.click();else stkTo(L,c,true)};
    const v=document.getElementById('view');[...v.querySelectorAll(':scope>.ph,:scope>.v2hero')].reverse().forEach(x=>lst.after(x))}
  if(!window.ROSHAN_IQ){const inf=document.createElement('div');inf.className='stkinfo';inf.innerHTML='<b class="n stki-n">0</b><span class="stki-t"></span><small class="stki-s"></small>';d.after(inf)}
  const keep=(window.__stkI||{})[L.dataset.k]||0;stkTo(L,cs[Math.min(keep,cs.length-1)]);stkSync(L)})}
{let q=0;document.addEventListener('scroll',e=>{const t=e.target;if(!t.classList||!t.classList.contains('stkl'))return;if(q)return;q=requestAnimationFrame(()=>{q=0;stkSync(t)})},true)}
document.addEventListener('click',e=>{const c=e.target.closest('.stkl>.wcard');if(!c||c.classList.contains('stkon'))return;if(e.target.closest('[data-act],a'))return;e.preventDefault();e.stopPropagation();stkTo(c.parentElement,c,true)},true);
{const _rs=render;render=function(){const x=_rs.apply(this,arguments);try{if(stkOn())stkInit()}catch(e){}return x}}

function stkRoll(el,v){const from=Number(el.dataset.v||0);el.dataset.v=v;if(matchMedia('(prefers-reduced-motion: reduce)').matches||from===v){el.textContent=fm(v);return}
  const t0=performance.now(),D=420;cancelAnimationFrame(el._r);const step=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);el.textContent=fm(Math.round(from+(v-from)*e));if(k<1)el._r=requestAnimationFrame(step)};el._r=requestAnimationFrame(step)}
