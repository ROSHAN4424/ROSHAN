/* ---- Sign-in, dark and calm (demo first: window.ROSHAN_LG4) ----
   dark screen, the wordmark drawn in by a line of light, a big welcome line, and a white rounded
   sheet that slides up with icon fields. Empty fields are marked in place (red), no browser pop-ups. */
(function(){if(!window.ROSHAN_LG4)return;document.documentElement.classList.add('lg4');
  const msg={lUser:'اكتب اسم المستخدم',lPass:'اكتب كلمة المرور',sName:'اكتب الاسم',sUser:'اكتب اسم المستخدم',sPass:'اكتب كلمة المرور',sPass2:'أكّد كلمة المرور',rKey:'اكتب مفتاح الاستعادة',rPass:'اكتب كلمة المرور الجديدة'};
  ['fIn','fSign','fRec'].forEach(id=>{const f=document.getElementById(id);if(f)f.noValidate=true});
  const clear=fl=>{fl.classList.remove('lg4bad');const m=fl.querySelector('.lg4msg');if(m)m.remove()};
  document.addEventListener('submit',e=>{const f=e.target;if(!e.isTrusted||!f||!f.closest||!f.closest('#login'))return;let first=null;
    f.querySelectorAll('.fl').forEach(fl=>{const i=fl.querySelector('input[required],select[required]');if(!i)return;clear(fl);
      const v=String(i.value||'').trim();if(v)return;
      fl.classList.add('lg4bad');const m=document.createElement('small');m.className='lg4msg';m.setAttribute('role','alert');m.textContent=msg[i.id]||'هذي الخانة مطلوبة';fl.appendChild(m);if(!first)first=i});
    if(first){e.preventDefault();e.stopImmediatePropagation();first.focus();try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}}},true);
  document.addEventListener('input',e=>{const fl=e.target.closest&&e.target.closest('#login .fl.lg4bad');if(fl)clear(fl)},true);
})();
