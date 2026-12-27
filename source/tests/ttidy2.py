import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+__import__('os').path.abspath('out')+'/demo.html');await pg.wait_for_timeout(8000);ev=pg.evaluate
    await ev("location.hash='summary'");await pg.wait_for_timeout(500)
    print('legend',await ev("!!document.querySelector('.uxleg')"),'occ',await ev("!!document.querySelector('.occc')"))
    await ev("location.hash='spend'");await pg.wait_for_timeout(400);await ev("document.querySelector('#view [data-sp=wh]').click()");await pg.wait_for_timeout(500)
    print('header back',await ev("(document.getElementById('uxBackH')||{}).innerText"),'bar hidden',await ev("(document.getElementById('uxBack')||{hidden:true}).hidden"),'logo shown',await ev("getComputedStyle(document.querySelector('.ah .ahl')).display"))
    await pg.screenshot(path='shots/tidy_back.png')
    await ev("document.getElementById('uxBackH').click()");await pg.wait_for_timeout(500)
    print('after back',await ev("document.body.dataset.v"),await ev("!!document.getElementById('uxBackH')"))
    await pg.screenshot(path='shots/tidy_spend.png')
    await ev("window.__roshanDbg().spOutForm('wh')");await pg.wait_for_timeout(500)
    print('more opts',await ev("(()=>{const d=document.querySelector('#mf details.tdmore');return d?[...d.querySelectorAll('.fl')].map(x=>x.dataset.f).join(','):'none'})()"))
    await pg.keyboard.press('Escape');await ev("document.getElementById('ovl').innerHTML=''")
    await ev("location.hash='more'");await pg.wait_for_timeout(400)
    print('settings folded',await ev("!!document.querySelector('details.tdset')"), await ev("document.getElementById('view').scrollHeight"))
    print(errs[:3]);await b.close()
asyncio.run(main())
