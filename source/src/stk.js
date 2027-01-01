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
    c.style.transform=`translateX(${(-d*40).toFixed(1)}%) scale(${(1-Math.min(a,1)*.14-Math.max(a-1,0)*.06).toFixed(3)})`;
    c.style.zIndex=String(100-Math.round(a*20));c.style.opacity=String((1-Math.max(a-1,0)*.6).toFixed(2));c.style.filter=a>.05?`brightness(${(1-Math.min(a,1)*.12).toFixed(2)})`:''});
  cs.forEach((c,i)=>c.classList.toggle('stkon',i===best));
  const dots=L.nextElementSibling&&L.nextElementSibling.classList.contains('stkdots')?L.nextElementSibling:null;if(dots)[...dots.children].forEach((d,i)=>d.classList.toggle('on',i===best))}
function stkInit(){if(!stkOn())return;document.querySelectorAll('#view .wlist').forEach(L=>{if(L.dataset.stk)return;
  let n=L.nextElementSibling;while(n&&n.classList&&n.classList.contains('wcard')){const x=n.nextElementSibling;L.appendChild(n);n=x}
  const cs=L.querySelectorAll(':scope>.wcard');if(cs.length<2)return;L.dataset.stk=1;L.classList.add('stkl');
  const d=document.createElement('div');d.className='stkdots';d.innerHTML=[...cs].map(()=>'<i></i>').join('');L.after(d);
  stkTo(L,cs[0]);stkSync(L)})}
{let q=0;document.addEventListener('scroll',e=>{const t=e.target;if(!t.classList||!t.classList.contains('stkl'))return;if(q)return;q=requestAnimationFrame(()=>{q=0;stkSync(t)})},true)}
document.addEventListener('click',e=>{const c=e.target.closest('.stkl>.wcard');if(!c||c.classList.contains('stkon'))return;if(e.target.closest('[data-act],a'))return;e.preventDefault();e.stopPropagation();stkTo(c.parentElement,c,true)},true);
{const _rs=render;render=function(){const x=_rs.apply(this,arguments);try{if(stkOn())requestAnimationFrame(stkInit)}catch(e){}return x}}
