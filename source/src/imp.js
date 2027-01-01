/* ---- Impeccable critique fixes (demo first: window.ROSHAN_IMP; live: features → imp) ----
   one icon family instead of emoji in icon slots, no leading emoji in headings/buttons,
   12px floor for small labels, action row that never cuts its words, neutral FAB shadow */
const impOn=()=>!!window.ROSHAN_IMP; /* live: switch to fOn('imp') after approval */
if(impOn())document.body.classList.add('imp');
const IMP_SYM={
 'i-cash':'<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
 'i-bank':'<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7"/><path d="M3 20h18"/>',
 'i-card':'<rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M2.5 10h19M6.5 15h4"/>',
 'i-box':'<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
 'i-store':'<path d="M4 10v10h16V10"/><path d="M3 10l1.6-5.5h14.8L21 10a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0"/><path d="M10 20v-5h4v5"/>',
 'i-rcpt':'<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
 'i-users':'<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c.6-3.4 3-5.3 6-5.3s5.4 1.9 6 5.3"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.5 14.6c2.4.2 4 1.9 4.5 4.6"/>',
 'i-fact':'<path d="M3 21V11l5 3V11l5 3V7l4-3v17"/><path d="M3 21h18M7 18h2M12 18h2"/>',
 'i-gift':'<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19M12 9v11.5"/><path d="M12 9C9 9 7.5 7.8 7.5 6.2S9 3.8 12 9c3-5.2 4.5-4.4 4.5-2.8S15 9 12 9"/>',
 'i-tray':'<ellipse cx="12" cy="13" rx="9" ry="4.5"/><path d="M3 13v1.5c0 2.5 4 4.5 9 4.5s9-2 9-4.5V13"/>'};
const IMP_MAP={'💵':'i-cash','🏦':'i-bank','💳':'i-card','📦':'i-box','🏪':'i-store','🧾':'i-rcpt','🗓':'i-cal','🗓️':'i-cal','📅':'i-cal','👥':'i-users','🏭':'i-fact','🎉':'i-gift','🍽️':'i-tray','🍽':'i-tray','💰':'i-cash','🏠':'i-cal'};
function impSprite(){if(document.getElementById('imp-sym'))return;const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.id='imp-sym';s.setAttribute('aria-hidden','true');s.style.display='none';
  s.innerHTML=Object.entries(IMP_SYM).map(([k,v])=>`<symbol id="${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`).join('');document.body.appendChild(s)}
const IMP_LEAD=/^\s*(?:\p{Extended_Pictographic}|[\u2190-\u21ff\u2300-\u23ff\u2600-\u27bf])[\uFE0F\u200D\p{Extended_Pictographic}]*\s+/u;
function impAfter(root){if(!impOn())return;const v=root||$('#view');if(!v)return;impSprite();
  /* icon slots: emoji → one stroke family */
  v.querySelectorAll('span,div,i').forEach(e=>{if(e.childElementCount)return;const t=e.textContent.trim();const id=IMP_MAP[t];if(id)e.innerHTML=`<svg class="i impi" aria-hidden="true"><use href="#${id}"/></svg>`});
  /* headings, labels and buttons: drop the leading emoji, the words carry the meaning */
  v.querySelectorAll('h2,h3,h4,.btn,.frk small,.rcl,.budset,.seg button,summary>span,td:first-child,.deph>b,.kpi>span').forEach(e=>{const n=[...e.childNodes].find(x=>x.nodeType===3&&x.textContent.trim());if(n&&n===[...e.childNodes].find(x=>x.nodeType===3||x.nodeType===1&&x.textContent.trim())&&IMP_LEAD.test(n.textContent))n.textContent=n.textContent.replace(IMP_LEAD,'')})}
{const _ri=render;render=function(){const x=_ri.apply(this,arguments);try{impAfter()}catch(e){}return x}}
if(impOn()){let q=0;const mo=new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;const m=$('#mf');if(m&&!m.dataset.imp){m.dataset.imp=1;try{impAfter(m)}catch(e){}}})});mo.observe(document.body,{childList:true,subtree:true})}
