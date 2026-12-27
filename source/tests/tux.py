import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    cdp=await ctx.new_cdp_session(pg)
    async def touch(pts,typ):await cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y} for x,y in pts]})
    async def swipe(x0,y0,x1,y1,steps=6,hold=0):
      await touch([(x0,y0)],'touchStart')
      if hold:await pg.wait_for_timeout(hold)
      for i in range(1,steps+1):await touch([(x0+(x1-x0)*i/steps,y0+(y1-y0)*i/steps)],'touchMove');await pg.wait_for_timeout(16)
      await touch([],'touchEnd')
    await pg.goto('file://'+__import__('os').path.abspath('out')+'/demo.html');await pg.wait_for_timeout(8000);ev=pg.evaluate
    # 1 sticky
    await ev("location.hash='flow'");await pg.wait_for_timeout(400);await ev("scrollTo(0,900)");await pg.wait_for_timeout(200)
    print('sticky rgbar top',await ev("(()=>{const r=document.querySelector('#view .rgbar');return r?[Math.round(r.getBoundingClientRect().top),getComputedStyle(document.documentElement).getPropertyValue('--ahh')]:null})()"))
    await pg.screenshot(path='shots/ux_sticky.png')
    # 2 back via drilldown
    await ev("scrollTo(0,0);location.hash='spend'");await pg.wait_for_timeout(400)
    await ev("document.querySelector('#view [data-sp=wh]').click()");await pg.wait_for_timeout(400)
    print('drill back',await ev("(()=>{const b=document.getElementById('uxBack');return b&&!b.hidden?b.innerText.replace(/\\n/g,' | '):'none'})()"))
    await pg.screenshot(path='shots/ux_drill.png')
    await ev("document.getElementById('uxBk').click()");await pg.wait_for_timeout(300)
    print('after back sp=',await ev("(()=>{const b=document.getElementById('uxBack');return [location.hash,b&&!b.hidden]})()"))
    # page-to-page
    await ev("location.hash='summary'");await pg.wait_for_timeout(300)
    await ev("(()=>{const a=document.createElement('a');a.href='#profit';document.getElementById('view').appendChild(a);a.click()})()");await pg.wait_for_timeout(400)
    print('page back',await ev("(()=>{const b=document.getElementById('uxBack');return b&&!b.hidden?b.innerText.replace(/\\n/g,' | '):'none'})()"))
    await ev("document.getElementById('uxBk').click()");await pg.wait_for_timeout(500)
    print('returned to',await ev("location.hash"))
    await ev("document.querySelector('#tabbar a').click()");await pg.wait_for_timeout(300)
    # 3 swipe daily
    await ev("location.hash='daily'");await pg.wait_for_timeout(500)
    await pg.screenshot(path='shots/ux_daily0.png')
    print('el at', await ev("(()=>{const e=document.elementFromPoint(120,600);return e.outerHTML.slice(0,200)})()"))
    q="(()=>{const t=document.getElementById('view').innerText.match(/(\\S+) (\\d+) نوفمبر 2026/);return document.body.dataset.v+' '+(t?t[0]:'?')})()"
    d0=await ev(q)
    pg.on('console',lambda m: print('CON',m.text[:300]) if 'HC' in m.text else None)
    await ev("addEventListener('hashchange',e=>console.log('HC',e.oldURL.split('#')[1],e.newURL.split('#')[1],new Error().stack))")
    await swipe(120,600,320,605);await pg.wait_for_timeout(400)
    d1=await ev(q)
    await swipe(320,600,100,605);await pg.wait_for_timeout(400)
    d2=await ev(q)
    print('swipe',d0,'->',d1,'->',d2, await ev('location.hash'))
    # 4 sheet drag close
    await ev("location.hash='spend'");await pg.wait_for_timeout(300)
    await ev("window.__roshanDbg().spOutForm('wh')");await pg.wait_for_timeout(400)
    print('grab',await ev("!!document.querySelector('#mf>.grab')"))
    await pg.screenshot(path='shots/ux_sheet.png')
    gb=await ev("(()=>{const r=document.querySelector('#mf>header').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    await swipe(gb[0],gb[1],gb[0],gb[1]+250,steps=8);await pg.wait_for_timeout(500)
    print('closed after drag',await ev("!document.getElementById('mf')"))
    # 5 long press on spend row
    await ev("tabState=undefined")  if False else None
    await ev("document.querySelector('#view [data-sp=wh]')?.click()");await pg.wait_for_timeout(400)
    r=await ev("(()=>{const e=document.querySelector('#view [data-spe]');if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    print('row',r)
    if r:
      await touch([(r[0],r[1])],'touchStart');await pg.wait_for_timeout(700);await touch([],'touchEnd');await pg.wait_for_timeout(500)
      print('menu',await ev("!!document.querySelector('.uxlp')"))
      await pg.screenshot(path='shots/ux_lp.png')
      await ev("document.querySelector('[data-lp=ed]').click()");await pg.wait_for_timeout(400)
      print('edit form',await ev("!!document.getElementById('mf')"))
    print('errs',errs[:3]);await b.close()
asyncio.run(main())
