/* ---- Login screen, layered-wave style (demo first: window.ROSHAN_LG2) ----
   brand-colour header with flowing bands, a big welcome line, a white sheet with a curved top,
   icon fields, pill button. Bands sweep in once when the screen opens. */
const lg2On=()=>!!window.ROSHAN_LG2;
(function(){if(!lg2On())return;const L=document.getElementById('login');if(!L)return;document.documentElement.classList.add('lg2');
  const lg=L.querySelector('.lg');
  const w=document.createElement('div');w.className='lg2w';w.setAttribute('aria-hidden','true');
  w.innerHTML='<svg viewBox="0 0 400 340" preserveAspectRatio="none"><path class="w3" d="M0,0H400V235C270,335 130,175 0,250Z"/><path class="w2" d="M0,0H400V190C270,290 130,130 0,205Z"/><path class="w1" d="M0,0H400V145C270,245 130,85 0,160Z"/><path class="w0" d="M0,0H400V97C270,197 130,37 0,112Z"/></svg>';L.prepend(w);
  const h=document.createElement('div');h.className='lg2h';h.innerHTML='<h2 id="lg2t">أهلاً بعودتك</h2><p>كمّل شغلك من حيث وقفت</p>';
  lg.insertBefore(h,lg.querySelector('.lcard'));
  const ph={lUser:'اسم المستخدم',lPass:'كلمة المرور',sName:'الاسم',sUser:'اسم المستخدم',sPass:'كلمة المرور',sPass2:'تأكيد كلمة المرور',rKey:'مفتاح الاستعادة',rPass:'كلمة المرور الجديدة'};
  for(const k in ph){const i=document.getElementById(k);if(i&&!i.placeholder)i.placeholder=ph[k]}
  const sync=()=>{const t=document.getElementById('lg2t');if(!t)return;const s=id=>{const e=document.getElementById(id);return e&&!e.hidden};
    t.textContent=s('fSign')?'أهلاً بك':s('fRec')?'استعادة الحساب':s('fKey')?'مفتاح الاستعادة':'أهلاً بعودتك';
    const p=t.nextElementSibling;if(p)p.textContent=s('fSign')?'جهّز البرنامج بحساب المدير':s('fRec')||s('fKey')?'خطوة وحدة وترجع':'كمّل شغلك من حيث وقفت'};
  new MutationObserver(()=>{sync();if(!L.hidden&&!L.dataset.lg2in){L.dataset.lg2in=1;L.classList.remove('lg2go');void L.offsetWidth;L.classList.add('lg2go');if(window.__lg2intro&&document.getElementById('intro'))L.classList.add('lg2quiet');else L.classList.remove('lg2quiet')}if(L.hidden)delete L.dataset.lg2in}).observe(L,{attributes:true,subtree:true,attributeFilter:['hidden']});
  sync();if(!L.hidden){L.dataset.lg2in=1;L.classList.add('lg2go');if(window.__lg2intro&&document.getElementById('intro'))L.classList.add('lg2quiet')}
})();

/* remember on this device that someone is signed in, so the next open skips the purple opening and loading screens */
{const _ea=enterApp;enterApp=function(){const x=_ea.apply(this,arguments);try{localStorage.setItem('roshan-in','1')}catch(e){}return x}}
{const _sl=showLogin;showLogin=function(){try{localStorage.removeItem('roshan-in')}catch(e){}document.documentElement.classList.remove('iqin');return _sl.apply(this,arguments)}}
/* signed-in open: the light loading screen shows the brand-purple wordmark (the white one turns pink on light) */
try{const dk=document.documentElement.dataset.theme==='dark'||(document.documentElement.dataset.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);if(!dk&&document.documentElement.classList.contains('iqin')){const s=document.querySelector('#splash img'),p=document.querySelector('#app .ahl');if(s&&p&&p.getAttribute('src'))s.src=p.getAttribute('src')}}catch(e){}
