/* ---- Screen size (demo first: window.ROSHAN_LAY) ----
   Under «المظهر»: small icons to fit the app to a phone, an iPad or a computer screen (or automatic).
   Saved per device. Only the app's width and how many cards sit side by side change. */
const LAYS=[['auto','تلقائي','<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="4"/>'],
  ['m','جوال','<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'],
  ['t','آيباد','<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M11 18h2"/>'],
  ['d','كمبيوتر','<rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 16.5v4"/>']];
const layGet=()=>{try{return localStorage.getItem('roshan-lay')||'auto'}catch(e){return 'auto'}};
function layApply(){const k=layGet(),h=document.documentElement;['m','t','d'].forEach(x=>h.classList.toggle('lay-'+x,x===k))}
function layRow(){if(!window.ROSHAN_LAY)return '';const k=layGet();
  return `<div class="mrow layrow"><span class="mi"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8.5 20.5h7"/></svg></span><span class="mt"><b>حجم الشاشة</b></span><span class="laysw" role="group" aria-label="حجم الشاشة">${LAYS.map(([v,n,ic])=>`<button type="button" data-lay="${v}" aria-pressed="${k===v}" aria-label="${n}" title="${n}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ic}</svg><small>${n}</small></button>`).join('')}</span></div>`}
if(window.ROSHAN_LAY){layApply();
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lay]');if(!b)return;e.preventDefault();e.stopPropagation();
    try{localStorage.setItem('roshan-lay',b.dataset.lay)}catch(x){}layApply();b.parentElement.querySelectorAll('[data-lay]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    try{document.querySelectorAll('#view .stkl').forEach(L=>{const c=L.querySelector('.stkon');if(c)stkTo(L,c);stkSync(L)})}catch(x){}},true)}
