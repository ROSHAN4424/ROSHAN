import asyncio,json
from playwright.async_api import async_playwright
JS=r'''()=>{const D=window.__roshanDbg(),A=D.A,R=D.RG(),N=x=>Number(x)||0,inR=d=>String(d).slice(0,10)>=R.from&&String(d).slice(0,10)<=R.to,out={};
 const o=D.pnl(R);out.range=R.from+'..'+R.to;out.net=o.net;out.sales=o.sales;out.costs=o.costs;
 /* 1) every day: payment methods add up */
 const bad=[];(A.days||[]).forEach(d=>{const r=D.adjRow(d);const pay=N(r.cash)+N(r.mada)+N(r.madaDriver)+Object.values(r.bank||{}).reduce((a,v)=>a+N(v),0)+N(r.deliv||0);
   if(r.foodicsCash!=null||r.total!=null){} });
 /* 2) costs = branch exp + fees + card spend (out, not box) */
 let sp=0;(A.spend||[]).filter(x=>x.dir==='out'&&inR(x.date)&&!String(x.pot).startsWith('box:')).forEach(x=>sp+=N(x.amt));out.spendOut=Math.round(sp*100)/100;out.potsT=o.potsT;out.brExpT=o.brExpT;out.fees=o.fees;
 out.costsCheck=Math.round((o.brExpT+o.fees+sp-o.costs)*100)/100;
 /* 3) card balances never negative; inn-out=rem */
 out.cards=D.POTS.map(p=>{try{const s=D.spPot(p[0]);return [p[0],s.inn,s.out,s.rem,Math.round((s.open+s.inn-s.out-s.rem)*100)/100]}catch(e){return [p[0],'err '+e.message]}});
 /* 4) available per source */
 out.avail=D.srcAvail();out.negAvail=Object.entries(out.avail).filter(([,v])=>v<-0.009);
 /* 5) recon */
 const x=D.pnlVsWallet?null:null;return out}'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+__import__('os').path.abspath('out')+'/demo.html');await pg.wait_for_timeout(7000)
    print(json.dumps(await pg.evaluate(JS),ensure_ascii=False,indent=0))
    # previous month carry
    r=await pg.evaluate("""()=>{const D=window.__roshanDbg();const ks=D.POTS.map(p=>p[0]);const vm=D.VM;const [y,m]=vm.split('-').map(Number);const pv=m==1?(y-1)+'-12':y+'-'+String(m-1).padStart(2,'0');
      const cur=ks.map(k=>D.spPot(k).open);D.setVM(pv);const prev=ks.map(k=>D.spPot(k).rem);D.setVM(vm);return {vm,pv,ks,curOpen:cur,prevRem:prev}}""")
    print(json.dumps(r,ensure_ascii=False))
    print('errs',errs);await b.close()
asyncio.run(main())
