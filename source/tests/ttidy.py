import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+__import__('os').path.abspath('out')+'/demo.html');await pg.wait_for_timeout(8000);ev=pg.evaluate
    for h in ['summary','wallet','spend','rhub','more']:
      await ev(f"location.hash='{h}'");await pg.wait_for_timeout(1800)
      print(h,await ev("document.getElementById('view').scrollHeight"),'| tabs:',await ev("[...document.querySelectorAll('#view .v2seg a')].map(a=>a.innerText).join(',')"),'|',await ev("[...document.querySelectorAll('#view h3')].map(e=>e.innerText.trim().slice(0,22)).join(' / ')")[:0] if False else '')
      print('   h3:',await ev("[...document.querySelectorAll('#view h3')].map(e=>e.innerText.trim().slice(0,24)).join(' / ')"))
      await pg.screenshot(path=f'shots/tidy_{h}.png',full_page=True)
    print(errs[:3]);await b.close()
asyncio.run(main())
