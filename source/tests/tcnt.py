import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+__import__('os').path.abspath('out')+'/demo.html');await pg.wait_for_timeout(8000);ev=pg.evaluate
    for h in ['spend','summary','profit','wallet']:
      await ev(f"location.hash='{h}'");await pg.wait_for_timeout(5000)
      final=await ev("document.getElementById('view').innerText")
      await ev("location.hash='more'");await pg.wait_for_timeout(300)
      await ev(f"location.hash='{h}'");await pg.wait_for_timeout(700)
      mid=await ev("document.getElementById('view').innerText")
      await pg.wait_for_timeout(4000)
      fin2=await ev("document.getElementById('view').innerText")
      import re
      nums=lambda t:re.findall(r'[\d,]{3,}',t)
      print(h,'animating:',mid!=fin2,'restored same:',fin2==final,'sample mid/final:',nums(mid)[:6],nums(fin2)[:6])
    # scroll check on spend
    await ev("location.hash='spend'");await pg.wait_for_timeout(4000);await ev("scrollTo(0,document.body.scrollHeight)");await pg.wait_for_timeout(200)
    a=await ev("[...document.querySelectorAll('.splist .wcard .wbal')].slice(-2).map(e=>e.innerText.replace(/\\n/g,' '))")
    await pg.wait_for_timeout(1500)
    c=await ev("[...document.querySelectorAll('.splist .wcard .wbal')].slice(-2).map(e=>e.innerText.replace(/\\n/g,' '))")
    print('bottom cards while scrolling',a,'->',c)
    print(errs[:3]);await b.close()
asyncio.run(main())
