/* ---- UI/UX pass 2 (demo first: window.ROSHAN_UX2; live: features → ux2) ----
   readable contrast, bigger tap areas, one month picker per screen, no tiny text,
   compact salary cards, tidier event page, no cut-off lines, one-line page notes */
const ux2On=()=>!!window.ROSHAN_UX2||(!!window.ROSHAN_UX2_LIVE&&typeof fOn==='function'&&fOn('ux2'));
if(ux2On())document.body.classList.add('ux2');
function ux2After(){if(!ux2On())return;const v=$('#view');if(!v)return;const r=cur();
  /* salaries: each employee shows name + due + left; the rest opens on tap */
  if(r==='salaries'||r==='payroll')v.querySelectorAll('.salc:not([data-ux2])').forEach(c=>{c.dataset.ux2='1';const nums=c.querySelector('.salnums');if(!nums)return;
    const get=l=>{const s=[...nums.children].find(x=>(x.querySelector('small,em,i,label')||x).textContent.trim().startsWith(l)||x.textContent.trim().startsWith(l));return s?(s.querySelector('b')||s).textContent.trim():''};
    const due=get('المستحق'),left=get('المتبقي');const sum=document.createElement('div');sum.className='salsum';
    sum.innerHTML=`<span><small>المستحق</small><b class="n">${esc(due)}</b></span><span><small>المتبقي له</small><b class="n">${esc(left)}</b></span><button type="button" class="salmore" aria-expanded="false">التفاصيل ⌄</button>`;
    nums.before(sum);c.classList.add('salmin')});
  /* event orders: hide empty number boxes */
  if(r==='deposits')v.querySelectorAll('.kpis .kpi').forEach(k=>{const n=(k.querySelector('b,.n')||{}).textContent||'';const s=(k.querySelector(':scope>small')||{}).textContent||'';if(/^\s*0\s*(ر\.س)?\s*$/.test(n.replace(/ر\.س/,''))&&/^[\s—-]*$/.test(s))k.classList.add('ux2hide')})}
{const _r2=render;render=function(){const x=_r2.apply(this,arguments);try{ux2After()}catch(e){}return x}}
document.addEventListener('click',e=>{if(!ux2On()||!e.target.closest)return;
  const m=e.target.closest('.salmore');if(m){const c=m.closest('.salc');const o=c.classList.toggle('salopen');m.setAttribute('aria-expanded',o);m.textContent=o?'إخفاء ⌃':'التفاصيل ⌄';return}
  const p=e.target.closest('.ph p');if(p){p.classList.toggle('open')}});
