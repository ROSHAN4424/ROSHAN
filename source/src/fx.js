/* ---- motion: count-up numbers, cards rising in turn, pressed buttons, ✓ on save, filling bars (switch: features → fx) ---- */
const fxOn=()=>(typeof fOn==='function'?fOn('fx'):true)&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
let FX_LAST='';
const fxEase=t=>1-Math.pow(1-t,3);
/* 1) every amount on the page counts up to its value — each one when its card shows (scrolled-to cards count when they come into view) */
let FX_IO=null,FX_T0=0;
const FX_NUM=/^(\s*[+−\-]?\s*)([\d,]+)(\.(\d+))?(\s*(?:ر\.س|%|k)?\s*)$/;
function fxCountNode(n,delay){const t=n.nodeValue,m=t.match(FX_NUM);if(!m)return;const v=Number(m[2].replace(/,/g,'')+(m[3]||''));if(!(v>=10))return;
  const dec=(m[4]||'').length,pre=m[1],suf=m[5],f=new Intl.NumberFormat('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec}),D=900;
  n.nodeValue=pre+f.format(0)+suf;
  setTimeout(()=>{const t0=performance.now();const step=now=>{if(!n.isConnected)return;const k=Math.min(1,(now-t0)/D);n.nodeValue=pre+f.format(v*fxEase(k))+suf;if(k<1)requestAnimationFrame(step);else n.nodeValue=t};requestAnimationFrame(step)},delay)}
function fxCount(root){if(FX_IO)FX_IO.disconnect();
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>FX_NUM.test(n.nodeValue)&&/\d{2}/.test(n.nodeValue)&&!n.parentElement.closest('input,select,textarea,.pcg,.uxlp,.v2seg,.rgbar,.mbar,label,.hdots,time')?1:2});
  const els=new Map();let n,c=0;while((n=w.nextNode())&&c<400){const el=n.parentElement;if((parseFloat(getComputedStyle(el).fontSize)||0)<13)continue;c++;if(!els.has(el))els.set(el,[]);els.get(el).push(n)}
  FX_IO=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;FX_IO.unobserve(e.target);const tile=e.target.closest('.fxin');
    const fxd=tile?parseFloat(getComputedStyle(tile).getPropertyValue('--fxd'))||0:0,delay=Math.max(0,FX_T0+fxd+250-performance.now());(els.get(e.target)||[]).forEach(x=>fxCountNode(x,delay))}),{threshold:.15});
  els.forEach((_,el)=>FX_IO.observe(el))}
/* 2) cards rise one after another; 5) bars fill from empty */
const FX_TILE='.wcard,.card,.rht,.smtile,.smbig';
function fxSeq(root){const out=[];[...root.children].filter(e=>e.offsetHeight).forEach(e=>{if(!e.matches(FX_TILE)){const T=[...e.querySelectorAll(FX_TILE)].filter(x=>x.offsetHeight&&!x.parentElement.closest(FX_TILE+',#view>:not('+FX_TILE.split(',').join('):not(')+')')||x.parentElement===e||x.parentElement.parentElement===e);if(T.length>=2){T.forEach(x=>out.push(x));return}}out.push(e)});return out}
function fxEnter(root){FX_T0=performance.now();let t=0;fxSeq(root).slice(0,14).forEach((e,i)=>{e.style.setProperty('--fxd',t+'ms');t+=e.matches(FX_TILE)?200:70;e.classList.remove('fxin');void e.offsetWidth;e.classList.add('fxin')});
  root.querySelectorAll('[style*="width"]').forEach(b=>{const w=b.style.width;if(!/%$/.test(w))return;const p=b.parentElement;if(!p||p.offsetHeight>22||b.offsetHeight>22)return;b.style.transition='none';b.style.width='0%';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{b.style.transition='width .8s cubic-bezier(.2,.8,.2,1) .15s';b.style.width=w}))})}
{const _r=render;render=function(){const o=_r.apply(this,arguments);try{document.body.classList.toggle('fx',fxOn());if(fxOn()){const key=cur()+'|'+VM+'|'+(tabState.sp||'')+'|'+(tabState.dDay||'');
  if(key!==FX_LAST){FX_LAST=key;const v=document.getElementById('view');if(v){if(typeof emilOn==='function'&&emilOn())emilEnter(v);else{fxEnter(v);fxCount(v)}}}}}catch(e){}return o}}
/* 4) a ✓ drawn in the middle of the screen when something is saved */
function fxDone(){if(!fxOn())return;let d=document.getElementById('fxOk');if(d)d.remove();d=document.createElement('div');d.id='fxOk';
  d.innerHTML='<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg>';document.body.appendChild(d);setTimeout(()=>d.classList.add('out'),750);setTimeout(()=>d.remove(),1100)}
{const _c=commit;commit=function(msg){const o=_c.apply(this,arguments);try{if(msg&&typeof msg==='string'&&!/خطأ|ما قدر|فشل|تعذر|حذف|رفض|انلغى|إلغاء|ألغي/.test(msg))fxDone()}catch(e){}return o}}
