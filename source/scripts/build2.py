import base64,json
s=open('src/shell.html').read()
icons=open('base/icons.svg').read().replace('</svg>','''<symbol id="i-bell" viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></symbol>
<symbol id="i-grid" viewBox="0 0 24 24"><rect x="4" y="4" width="4" height="4" rx=".8"/><rect x="10" y="4" width="4" height="4" rx=".8"/><rect x="16" y="4" width="4" height="4" rx=".8"/><rect x="4" y="10" width="4" height="4" rx=".8"/><rect x="10" y="10" width="4" height="4" rx=".8"/><rect x="16" y="10" width="4" height="4" rx=".8"/><rect x="4" y="16" width="4" height="4" rx=".8"/><rect x="10" y="16" width="4" height="4" rx=".8"/><rect x="16" y="16" width="4" height="4" rx=".8"/></symbol>
<symbol id="i-key" viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/></symbol>
<symbol id="i-cash" viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/></symbol>
<symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2a5 5 0 0 1 5.5 5.8"/></symbol>
<symbol id="i-files" viewBox="0 0 24 24"><path d="M8 3h7l4 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M15 3v4h4M9.5 12h6M9.5 15.5h6M9.5 8.5h2.5"/><path d="M3.5 7v12.5A1.5 1.5 0 0 0 5 21h9"/></symbol>
<symbol id="i-refresh" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.6-4.5M4 13a8 8 0 0 0 14.6 4.5"/><path d="M5 3v4h4M19 21v-4h-4"/></symbol>
<symbol id="i-tax" viewBox="0 0 24 24"><path d="M6 3h12v18l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3L6 21z"/><path d="M9.5 14.5l5-5"/><circle cx="9.7" cy="9.7" r=".9"/><circle cx="14.3" cy="14.3" r=".9"/></symbol>
<symbol id="i-wallet" viewBox="0 0 24 24"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18v3"/><rect x="3" y="7.5" width="18" height="12" rx="2.5"/><path d="M21 11.5h-4a2 2 0 0 0 0 4h4"/><circle cx="17" cy="13.5" r=".8"/></symbol>
<symbol id="i-fund" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M12 11v3"/></symbol>
<symbol id="i-arch" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/></symbol>
<symbol id="i-cam" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></symbol>
<symbol id="i-spend" viewBox="0 0 24 24"><path d="M6 3h12v18l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3L6 21z"/><path d="M9 9h6M9 12.5h6M9 16h3.5"/></symbol>
<symbol id="i-chart" viewBox="0 0 24 24"><path d="M4 19h16"/><path d="M5 15l4-4 3.5 3L19 7"/><circle cx="19" cy="7" r="1.3"/></symbol>
<symbol id="i-out" viewBox="0 0 24 24"><path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/></symbol>
</svg>''',1)
emb='data:image/jpeg;base64,'+base64.b64encode(open('img2/emb.jpg','rb').read()).decode()
calc=open('src/calc.js').read().replace("if(typeof module!=='undefined')module.exports","if(false)module.exports")
rep={'__CSS__':open('base/css.css').read(),'__ICONS__':icons,'__CALC__':calc,'__CORE__':open('src/core.js').read(),'__MID__':open('base/mid2.js').read(),
 '__MIGRATE__':open('src/migrate.js').read(),'__DAILY__':open('src/daily.js').read()+'\n'+open('src/fin.js').read()+'\n'+open('src/brdash.js').read(),'__PDF__':open('src/pdf.js').read()+'\n'+open('src/export.js').read()+'\n'+open('src/wallet.js').read()+'\n'+open('src/vat.js').read()+'\n'+open('src/cred.js').read()+'\n'+open('src/range.js').read()+'\n'+open('src/spend.js').read()+'\n'+open('src/summary.js').read()+'\n'+open('src/boxes.js').read()+'\n'+open('src/cars.js').read()+'\n'+open('src/tax.js').read()+'\n'+open('src/profit.js').read()+'\n'+open('src/finrep.js').read()+'\n'+open('src/guard.js').read()+'\n'+open('src/bk.js').read(),'__SETUP__':open('src/setup.js').read(),'__EXP__':open('base/exp.js').read(),'__ROUTER__':open('src/i18n.js').read().replace('__I18N__',json.dumps(dict([l.rstrip('\n').split('\t',1) for l in open('i18n/en1.tsv',encoding='utf8') if '\t' in l]+[l.rstrip('\n').split('\t',1) for l in open('i18n/en2.tsv',encoding='utf8') if '\t' in l]),ensure_ascii=False))+'\n'+open('src/fb.js').read()+'\n'+open('src/quick.js').read()+'\n'+open('src/extra.js').read()+'\n'+open('src/router.js').read()+'\n'+open('src/simple.js').read()+'\n'+open('src/ux.js').read()+'\n'+open('src/push.js').read()+'\n'+open('src/occ.js').read()+'\n'+open('src/fx.js').read()+'\n'+open('src/tidy.js').read()+'\n'+open('src/bxsp.js').read()+'\n'+open('src/tray.js').read()+'\n'+open('src/ux2.js').read()+'\n'+open('src/imp.js').read()+'\n'+open('src/emil.js').read()+'\n'+open('src/lg2.js').read()+'\n'+open('src/lg4.js').read()+'\n'+open('src/lay.js').read()+'\n'+open('src/acc.js').read()+'\n'+open('src/stk.js').read()+'\n'+open('src/drv.js').read()}
for k,v in rep.items(): s=s.replace(k,v)
s=s.replace('__EMB__',emb).replace('__LOGO__','data:image/jpeg;base64,'+base64.b64encode(open('img2/logo.jpg','rb').read()).decode())
import re
s=s.replace('__WMW__','data:image/png;base64,'+base64.b64encode(open('img2/word_white.png','rb').read()).decode()).replace('__WMP__','data:image/png;base64,'+base64.b64encode(open('img2/word_purple.png','rb').read()).decode())
assert not re.search(r'__(?!FBCFG|FBLIBS)[A-Z]+__',s), re.findall(r'__[A-Z]+__',s)
s=s.replace('__WMW__','data:image/png;base64,'+base64.b64encode(open('img2/word_white.png','rb').read()).decode()).replace('__WMP__','data:image/png;base64,'+base64.b64encode(open('img2/word_purple.png','rb').read()).decode())
import json,os
cfg=json.load(open('fbconfig.json'))
import datetime as _dt;_when=(_dt.datetime.now(_dt.timezone.utc).replace(tzinfo=None)+_dt.timedelta(hours=3)).strftime('%Y-%m-%d %H:%M');s=s.replace('<head>','<head><meta name="roshan-built" content="'+_when+'">',1)
import subprocess
try:
  _n=int(subprocess.run(['git','-C','..','rev-list','--count','HEAD'],capture_output=True,text=True).stdout.strip())+1
  _vj=json.load(open('scripts/version.json'));_ver='%d.%d.%d'%(_vj['major'],_vj['minor'],max(0,_n-_vj['base']))
except Exception:_ver=''
s=s.replace('<head>','<head><meta name="roshan-ver" content="%s">'%_ver,1)
# self-hosted libraries (../lib on GitHub Pages) with integrity hashes; elsewhere (Claude previews) the CDN copy is used
_sri=json.load(open('scripts/libsri.json'))
LIBJS='<script>window.LIBSRI='+json.dumps(_sri)+';window.libBase=function(){var m=document.querySelector("meta[name=roshan-lib]");if(m)return m.content;return /\\.github\\.io$/.test(location.hostname)&&/\\/ROSHAN\\/demo\\//.test(location.pathname)?"../lib/":""};window.libSrc=function(f,cdn){var b=libBase();return b?new URL(b+f,location.href).href:cdn};window.libSri=function(el,f){if(libBase()&&LIBSRI[f]){el.integrity=LIBSRI[f];el.crossOrigin="anonymous"}};</script>'
s=s.replace('<head>','<head>'+LIBJS,1)
_jq=open('scripts/jsQR.min.js').read();_i=s.rfind('</body>');s=s[:_i]+'<script type="text/plain" id="jsqrsrc">'+_jq+'</script>'+s[_i:]
claude_v=s.replace('__FBCFG__','null').replace('__FBLIBS__','<style>html,body{background:#48089a;margin:0}</style>')
open('out/index.html','w').write(claude_v)
libs=''.join(f'<script src="lib/firebase-{m}-compat.js" integrity="{_sri["firebase-"+m+"-compat.js"]}" crossorigin="anonymous"></script>' for m in ['app','auth','firestore'])
HEADJS='<script>(function(){var k=\'\';try{k=localStorage.getItem(\'roshan-brand\')||\'\'}catch(e){}if(!/^(violet|navy|blue|royal|teal|green|maroon|bronze)$/.test(k))k=\'\';document.write(k?\'<link rel="manifest" href="manifest-\'+k+\'.json"><link rel="apple-touch-icon" href="icon-\'+k+\'-180.png">\':\'<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon-192.png">\')})()</script>'
EARLY='<style>html,body{background:#48089a;margin:0}</style>'+open('scripts/startup_links.html').read()  # iPhone launch images: no white before the app starts
_sp='<div id="splash">';_spi=s.find(_sp);_spe=s.find('</div></div>',_spi)+len('</div></div>')
s2=s[:_spe]+libs+s[_spe:]  # Firebase libraries load after the launch screen is drawn, so the app never flashes white
fbv=s2.replace('__FBCFG__',json.dumps(cfg)).replace('__FBLIBS__','<meta name="roshan-lib" content="lib/">'+EARLY+'<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="ROSHAN"><meta name="theme-color" content="#48089a">'+HEADJS+'')
import hashlib;_b=hashlib.sha1(fbv.encode()).hexdigest()[:10];fbv=fbv.replace('<head>','<head><meta name="roshan-build" content="'+_b+'">',1)
os.makedirs('out/fb',exist_ok=True);open('out/fb/index.html','w').write(fbv);print(len(claude_v),len(fbv))
