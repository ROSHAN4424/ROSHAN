import json
seed=open('scripts/demo-seed-empty.json').read()
boot=r"""<script>
/* demo boot: first open creates the demo owner (1 / 1) and loads the settings with no entries, so the owner enters everything himself */
(function(){const SEED=__SEED__;let n=0,signed=false,seeded=false,ok=0,last=-99;
 const fill=(s,v)=>{const e=document.querySelector(s);if(e){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}};
 const tick=()=>{n++;if(n>200)return;try{const D0=window.__roshanDbg&&window.__roshanDbg();console.log('demo t',n,signed,!!document.querySelector('#keyOk'),!!(D0&&D0.me()),D0&&(D0.A.days||[]).length);
  const f=document.querySelector('#fSign');
  if(!signed&&f&&f.offsetParent!==null){signed=true;fill('#sName','المالك (تجريبي)');fill('#sUser','1');fill('#sPass','1');fill('#sPass2','1');f.querySelector('button[type=submit]').click();return setTimeout(tick,600)}
  const k=document.querySelector('#keyOk');if(k&&k.offsetParent!==null&&!k.dataset.dn){k.dataset.dn=1;k.click();return setTimeout(tick,400)}
  const D=window.__roshanDbg&&window.__roshanDbg();
  if(D&&D.me()){const has=(D.A.shop||{}).demoV===5;if(has){if(!window.__dvm){window.__dvm=1;try{if(!location.hash)location.hash='summary';D.render()}catch(e){}}ok=(ok||0)+1;if(ok>=4){seeded=true;return}}else if(n-last>8){last=n;ok=0;importBackup(SEED);D.A.biz=Object.assign({},D.A.biz||{},SEED.biz);D.A.shop=SEED.shop;D.commit('النسخة التجريبية جاهزة — ابدأ الإدخال ✓','days','spend','shifts','staff','companies','fixedExp','permits','meta');setTimeout(()=>{location.hash='summary';try{D.render()}catch(e){}},300)}}
 }catch(e){console.log('demo boot',e)}if(!seeded)setTimeout(tick,300)};
 setTimeout(tick,800);
 const rb=document.createElement('div');rb.textContent='🧪 نسخة تجريبية — للتجربة والتدريب · الدخول: المالك 1 · الكاشير 2 · المستودع 3 (كلمة السر نفس الرقم)';const dbh=()=>document.documentElement.style.setProperty('--dbh',rb.offsetHeight+'px');rb.style.cssText='position:relative;z-index:99999;background:#ffcf4d;color:#3a2a00;font:600 12px/1.8 system-ui;text-align:center;pointer-events:none';document.addEventListener('DOMContentLoaded',()=>document.body.prepend(rb),requestAnimationFrame(dbh));if(document.body){document.body.prepend(rb);requestAnimationFrame(dbh)}
})();
</script>"""
h=open('out/index.html').read()
i18n2=dict(l.rstrip('\n').split('\t',1) for l in open('i18n/en2.tsv',encoding='utf8') if '\t' in l)
h=h.replace('<title>','<title>تجريبي — ',1).replace('<head>','<head><script>window.ROSHAN_V2=1;window.ROSHAN_UX=1;window.ROSHAN_DEMO=1;window.ROSHAN_DRV=1;window.ROSHAN_LG4=1;window.ROSHAN_PGD=1;window.ROSHAN_FIX2=1;window.ROSHAN_BK=1;document.documentElement.classList.add("lg4","fix2")</script>',1)
i=h.rfind('</body>');h=h[:i]+boot.replace('__SEED__',seed)+h[i:]
# the online demo (GitHub Pages) can be kept from the phone's cache for minutes: check for a newer copy on open and when coming back, and reload into it
upd="""<script>(function(){const gh=/github\\.io$/.test(location.hostname);const cur=(document.querySelector('meta[name=roshan-built]')||{}).content||'';let busy=false;
async function chk(){if(!gh||busy||!cur)return;busy=true;try{const r=await fetch(location.pathname+'?u='+Date.now(),{cache:'no-store'});if(r.ok){const m=(await r.text()).match(/name="roshan-built" content="([^"]+)"/);if(m&&m[1]!==cur){window.__demoUpd(location.pathname+'?v='+encodeURIComponent(m[1])+location.hash);return}}}catch(e){}busy=false}
window.__demoUpd=function(url){const go0=()=>location.replace(url);if(!window.ROSHAN_UPD2)return go0();const d=document.createElement('div');d.className='updf upd2';d.setAttribute('role','alertdialog');
d.innerHTML='<div class="updc"><div class="updr"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="updr0" cx="32" cy="32" r="28"/><circle class="updr1" cx="32" cy="32" r="28"/><path class="updr2" d="M40.5 25.5a11 11 0 1 0 2.3 9.2M41 19v7h-7"/></svg></div><h3>تحديث جديد</h3><p>فيه نسخة أحدث من التجريبي. بيتحدّث تلقائياً خلال <b id="updN">5</b> ثواني.</p><button type="button" class="btn pri">حدّث الآن</button></div>';
const go=()=>{d.classList.add('updgo');setTimeout(go0,420)};d.querySelector('button').onclick=go;document.body.appendChild(d);let n=5;const iv=setInterval(()=>{n--;const x=document.getElementById('updN');if(x)x.textContent=n;if(n<=0){clearInterval(iv);go()}},1000)};
setTimeout(chk,1200);document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});setInterval(chk,60000)})()</script>"""
i=h.rfind('</body>');h=h[:i]+upd+h[i:]
open('out/demo.html','w').write(h)
print(len(h))
