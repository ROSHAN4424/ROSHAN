import json
seed=open('scripts/demo-seed.json').read()
boot=r"""<script>
/* demo boot: first open creates the demo owner (demo / 1234) and loads the sample month */
(function(){const SEED=__SEED__;let n=0,signed=false,seeded=false,ok=0,last=-99;
 const fill=(s,v)=>{const e=document.querySelector(s);if(e){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}};
 const tick=()=>{n++;if(n>200)return;try{const D0=window.__roshanDbg&&window.__roshanDbg();console.log('demo t',n,signed,!!document.querySelector('#keyOk'),!!(D0&&D0.me()),D0&&(D0.A.days||[]).length);
  const f=document.querySelector('#fSign');
  if(!signed&&f&&f.offsetParent!==null){signed=true;fill('#sName','المالك (تجريبي)');fill('#sUser','demo');fill('#sPass','1234');fill('#sPass2','1234');f.querySelector('button[type=submit]').click();return setTimeout(tick,600)}
  const k=document.querySelector('#keyOk');if(k&&k.offsetParent!==null&&!k.dataset.dn){k.dataset.dn=1;k.click();return setTimeout(tick,400)}
  const D=window.__roshanDbg&&window.__roshanDbg();
  if(D&&D.me()){const has=(D.A.days||[]).some(x=>String(x.date).startsWith('2026-11'))&&(D.A.shop||{}).demoV===4;if(has){if(!window.__dvm){window.__dvm=1;try{D.setVM('2026-11');if(!location.hash||location.hash==='#daily')location.hash='summary';D.render()}catch(e){}}ok=(ok||0)+1;if(ok>=4){seeded=true;return}}else if(n-last>8){last=n;ok=0;importBackup(SEED);D.A.biz=Object.assign({},D.A.biz||{},SEED.biz);D.A.shop=SEED.shop;D.commit('تم تحميل البيانات التجريبية ✓','days','spend','shifts','staff','companies','fixedExp','permits','meta');setTimeout(()=>{location.hash='summary';try{D.render()}catch(e){}},300)}}
 }catch(e){console.log('demo boot',e)}if(!seeded)setTimeout(tick,300)};
 setTimeout(tick,800);
 const rb=document.createElement('div');rb.textContent='🧪 نسخة تجريبية — بيانات وهمية · الدخول: demo / 1234';rb.style.cssText='position:fixed;top:0;left:0;right:0;z-index:99999;background:#ffcf4d;color:#3a2a00;font:600 11px/1.9 system-ui;text-align:center;pointer-events:none';document.addEventListener('DOMContentLoaded',()=>document.body.appendChild(rb));if(document.body)document.body.appendChild(rb);
})();
</script>"""
h=open('out/index.html').read()
h=h.replace('<title>','<title>تجريبي — ',1).replace('<head>','<head><script>window.ROSHAN_V2=1;window.ROSHAN_UX=1;window.ROSHAN_TRAYRPT=1</script>',1)
i=h.rfind('</body>');h=h[:i]+boot.replace('__SEED__',seed)+h[i:]
open('out/demo.html','w').write(h)
print(len(h))
