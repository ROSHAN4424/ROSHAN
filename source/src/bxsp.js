/* ---- investment boxes move to the spending page (demo first: window.ROSHAN_BXSP; live switch: features → bxsp) ----
   one card «الصناديق الاستثمارية» with the total of all boxes; tapping it opens the boxes page with every box card */
const bxspOn=()=>!!window.ROSHAN_BXSP||(typeof fOn==='function'?fOn('bxsp'):true);
{const _tn=tidyNav;tidyNav=function(){_tn.apply(this,arguments);if(!bxspOn()||!window.V2T)return;const T=k=>V2T.find(t=>t.k===k);
  const m=T('money');if(m)m.kids=m.kids.filter(([k])=>k!=='boxes');
  const e=T('exp');if(e&&!e.kids.some(([k])=>k==='boxes'))e.kids=[...e.kids,['boxes','الصناديق']]}}
{const _ht5=hubTabs;hubTabs=function(v){let h=_ht5.apply(this,arguments);if(!bxspOn())return h;
  h=h.replace(/<a href="#boxes"[^>]*>[\s\S]*?<\/a>/g,'');
  if(v==='boxes')h=h.replace(/<a href="#spend" class="">/,'<a href="#spend" class="on">');return h}}
function bxspCard(){const rows=BOXES.map(([k,l,ic])=>({k,l,ic,...bxData(k)}));const T=f=>r2s(rows.reduce((a,r)=>a+SPN(r[f]),0));
  return `<button type="button" class="wcard bxall" data-bxall>
   <div class="wtop"><span>الصناديق</span><span class="wic2">💰</span></div><b class="wname">الصناديق الاستثمارية</b>
   <div class="wbal"><small>إجمالي الأرصدة · ${esc(RG().label)}</small>${cur$(T('rem'))}<small>${rows.map(r=>r.ic+' '+esc(r.l.replace('صندوق ',''))+' '+fm(r.rem)).join(' · ')}</small></div>
   <div class="wmini"><span>الإيراد<b class="n">${fm(T('inn'))}</b></span><span>المصروف<b class="n">${fm(T('out'))}</b></span><span>الرصيد<b class="n">${fm(T('rem'))}</b></span></div></button>`}
{const _sp=V.spend;V.spend=function(){const h=_sp.apply(this,arguments);if(!bxspOn()||!h.includes('splist')||typeof BOXES==='undefined'||!can('boxes'))return h;
  return h.replace(/<\/div>\s*$/,bxspCard()+'</div>')}}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest||!t.closest('[data-bxall]'))return;tabState.bx=null;location.hash='boxes';scrollTo(0,0)});
{const _bx=V.boxes;V.boxes=function(){const h=_bx.apply(this,arguments);return bxspOn()?h.replace('<h2>الصناديق</h2>','<h2>الصناديق الاستثمارية</h2>'):h}}
