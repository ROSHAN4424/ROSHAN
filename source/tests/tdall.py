import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
    await pg.goto('file://'+__import__('os').path.abspath('out')+'/demo.html');await pg.wait_for_timeout(7000)
    ev=pg.evaluate
    routes=await ev("Object.keys(window.__roshanDbg().V)")
    bad=[]
    for r in routes:
      n=len(errs);await ev(f"location.hash='{r}'");await pg.wait_for_timeout(250)
      txt=await ev("document.getElementById('view').innerText")
      if len(errs)>n or 'NaN' in txt or 'undefined' in txt: bad.append((r,errs[n:][:2],'NaN' in txt,'undefined' in txt))
    print('routes',len(routes),'bad',bad)
    pdfs=await ev("(()=>{const P=window.__roshanDbg().PDF,o=[];Object.keys(P).forEach(k=>{try{const d=P[k]();if(!d||d.html===undefined)o.push(k+':nohtml');else if(/NaN|undefined/.test(d.html.replace(/<[^>]*>/g,'')))o.push(k+':NaN/undefined')}catch(e){o.push(k+': '+e.message)}});return o})()")
    print('pdf problems',pdfs)
    # money checks
    print(await ev("""(()=>{const D=window.__roshanDbg();const o=D.pnl(D.RG());const a=D.allData(D.myBranches());
      const cards=D.POTS.map(p=>[p[0],D.spBalAll(p[0]).rem]);const av=D.srcAvail();
      const neg=Object.entries(av).filter(([k,v])=>v<-0.01);
      const pd=D.pdBal(null,null);
      return JSON.stringify({sales:o.sales,costs:o.sales-o.net,net:o.net,walletRem:a.rem,cards,avail:av,negAvail:neg,pd})})()"""))
    # reconciliation residual
    await ev("location.hash='profit'");await pg.wait_for_timeout(400)
    t=await ev("document.body.innerText");k=t.find('ليش الربح');print('recon',t[k:k+700].replace('\n',' | '))
    al=await ev("JSON.stringify(alertsList().map(a=>a.t))");print('alerts',al)
    # roles
    for role,perms in [('entry',['daily']),('wh',['spend'])]:
      await ev(f"(()=>{{const m=window.__roshanDbg()._me();window.__r=window.__r||[m.role,m.perms];m.role='{role}';m.perms={json.dumps(perms)}}})()")
      for r in ['home','daily','spend','mywallet','more']:
        n=len(errs);await ev(f"location.hash='{r}'");await pg.wait_for_timeout(300)
        if len(errs)>n: print('role',role,r,errs[n:][:2])
      await pg.screenshot(path=f'shots/role_{role}.png')
      await ev("location.hash='home'");await pg.wait_for_timeout(300);await pg.screenshot(path=f'shots/rolehome_{role}.png')
    await ev("(()=>{const m=window.__roshanDbg()._me();[m.role,m.perms]=window.__r})()")
    print('errs total',len(errs),errs[:3])
    await b.close()
asyncio.run(main())
