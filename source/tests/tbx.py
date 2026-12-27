import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
    await pg.goto('file://'+__import__('os').path.abspath('out')+'/demo.html');await pg.wait_for_timeout(7000)
    await pg.evaluate("location.hash='wallet'");await pg.wait_for_timeout(1200)
    print('money tabs',await pg.evaluate("()=>[...document.querySelectorAll('#view nav a')].map(a=>a.textContent).join('|')"))
    await pg.evaluate("location.hash='spend'");await pg.wait_for_timeout(2500)
    await pg.evaluate("()=>document.querySelector('[data-bxall]').scrollIntoView()");await pg.wait_for_timeout(2500)
    await pg.screenshot(path='/tmp/bx1.png')
    await pg.click('[data-bxall]');await pg.wait_for_timeout(2500)
    print('hash',await pg.evaluate("location.hash"),await pg.evaluate("()=>[...document.querySelectorAll('#view nav a')].map(a=>a.textContent+(a.classList.contains('on')?'*':'')).join('|')"))
    await pg.screenshot(path='/tmp/bx2.png')
    print('errs',errs)
    await b.close()
asyncio.run(main())
