/* ---- Balances as swipeable cards (demo first: window.ROSHAN_ACC) ----
   "المتاح الآن" hero becomes a card carousel: one card for the total, one per account.
   Swipe sideways; the card in front grows, and its balance shows underneath. */
const accOn=()=>!!window.ROSHAN_ACC;
const ACC_CLR=l=>/الراجحي/.test(l)?'acc-rj':/الأهلي/.test(l)?'acc-ah':/مدى/.test(l)?'acc-md':/نقد|النقد/.test(l)?'acc-cs':'acc-ot';
function accHtml(S,T){const cards=[['كل الحسابات',T,'acc-all','المتاح الآن في المالية'],...S.map(([l,v])=>[l,v,ACC_CLR(l),/نقد|النقد/.test(l)?'نقد مستلم في المالية':/مدى/.test(l)?'مدى — ينزل في الحساب':'رصيد الحساب'])];
  return `<div class="acc" data-acc><div class="accs" role="listbox" aria-label="الحسابات">${cards.map(([l,v,c,s],i)=>`<div class="accc ${c}${i?'':' on'}" role="option" aria-selected="${i?'false':'true'}" data-l="${esc(l)}" data-v="${fm(v)}" data-s="${esc(s)}">
    <div class="acct"><b>${esc(l)}</b><svg class="i"><use href="#i-wallet"/></svg></div>
    <div class="accchip"></div>
    <div class="accb"><span>حلويات روشان</span><span class="n">${i?'•••• '+String(i).padStart(2,'0'):'ROSHAN'}</span></div></div>`).join('')}</div>
   <div class="accdots">${cards.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div>
   <div class="accbal"><small>${esc(cards[0][3])}</small><b class="n">${fm(T)}<small class="cur">ر.س</small></b><span>${esc(cards[0][0])}</span></div></div>`}
function accSync(sc){const cs=[...sc.children];if(!cs.length)return;const mid=sc.getBoundingClientRect().left+sc.clientWidth/2;let best=0,bd=1e9;
  cs.forEach((c,i)=>{const r=c.getBoundingClientRect();const d=Math.abs(r.left+r.width/2-mid);if(d<bd){bd=d;best=i}const k=Math.min(1,d/r.width);c.style.setProperty('--k',k.toFixed(3))});
  const root=sc.closest('[data-acc]');if(root.dataset.i==String(best))return;root.dataset.i=best;
  cs.forEach((c,i)=>{c.classList.toggle('on',i===best);c.setAttribute('aria-selected',i===best?'true':'false')});
  root.querySelectorAll('.accdots i').forEach((d,i)=>d.classList.toggle('on',i===best));
  const c=cs[best],bal=root.querySelector('.accbal');bal.classList.remove('accsw');void bal.offsetWidth;bal.classList.add('accsw');
  bal.innerHTML=`<small>${esc(c.dataset.s)}</small><b class="n">${c.dataset.v}<small class="cur">ر.س</small></b><span>${esc(c.dataset.l)}</span>`}
{let q=0;document.addEventListener('scroll',e=>{const t=e.target;if(!t.classList||!t.classList.contains('accs'))return;if(q)return;q=requestAnimationFrame(()=>{q=0;accSync(t)})},true)}
document.addEventListener('click',e=>{const c=e.target.closest('.accc');if(!c)return;const sc=c.parentElement;c.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})});
function accInit(){const sc=document.querySelector('#view .accs, .accs');if(!sc||sc.dataset.ok)return;sc.dataset.ok=1;const c=sc.children[0];if(c){const y=scrollY;c.scrollIntoView({inline:'center',block:'nearest'});scrollTo(0,y)}const root=sc.closest('[data-acc]');root.dataset.i='';accSync(sc);const bal=root.querySelector('.accbal');bal&&bal.classList.remove('accsw')}
{const _ra=render;render=function(){const x=_ra.apply(this,arguments);try{if(accOn())requestAnimationFrame(accInit)}catch(e){}return x}}
