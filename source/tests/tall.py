import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
    await pg.goto('file://'+__import__('os').path.abspath('out')+'/index.html');await pg.wait_for_timeout(500)
    await pg.fill('#sName','م');await pg.fill('#sUser','mmm');await pg.fill('#sPass','1234');await pg.fill('#sPass2','1234')
    await pg.click('#fSign button[type=submit]');await pg.wait_for_timeout(300)
    if await pg.query_selector('#keyOk'): await pg.click('#keyOk')
    await pg.evaluate("location.hash='setup'");await pg.wait_for_timeout(300);await pg.click('[data-set=backup]')
    await pg.set_input_files('#imp','tests/data.json');await pg.wait_for_timeout(2500)
    routes=await pg.evaluate("()=>Object.keys(window.__roshanDbg().V)")
    bad=[]
    for r in routes:
      n=len(errs)
      await pg.evaluate(f"location.hash='{r}'");await pg.wait_for_timeout(250)
      if len(errs)>n: bad.append((r,errs[n:]))
    pdfs=await pg.evaluate("()=>{const P=window.__roshanDbg().PDF,o=[];Object.keys(P).forEach(k=>{try{const d=P[k]();if(d&&d.html===undefined)o.push(k+':nohtml')}catch(e){o.push(k+': '+e.message)}});return o}")
    print(len(routes),'routes; bad:',bad[:8]);print('pdf errors:',pdfs)
    await pg.evaluate("()=>{const m=window.__roshanDbg().me();m.role='entry';m.perms=['daily']}")
    for r in ['home','daily','deposits','mywallet','more']:
      n=len(errs);await pg.evaluate(f"location.hash='{r}'");await pg.wait_for_timeout(250)
      if len(errs)>n: print('entry',r,errs[n:])
    print('total errs',len(errs));await b.close()
asyncio.run(main())
