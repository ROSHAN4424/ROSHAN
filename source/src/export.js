/* ================= export sheet: choose format → progress → preview + share/save ================= */
const XP_NAME={cashvar:'العجز والفائض حسب الكاشير',srcflow:'تقرير وسائل الدفع',deposits:'عرابين المناسبات',event:'المناسبة',profit:'صافي الأرباح',invoices:'فواتير الشركات',costmt:'كشف حساب الشركات',finrep:'التقرير المالي الشامل',whrep:'التقرير الشامل للمستودع',tax:'ضريبة القيمة المضافة',cars:'السيارات',boxes:'الصناديق',summary:'الملخص',spend:'المصروفات',companies:'الشركات',fixedexp:'المصروفات الثابتة',salaries:'الموظفين والرواتب',mywallet:'محفظتي',report:'التقرير المالي',daily:'يومية الفرع',branches:'سجل الفرع',warehouse:'المستودع',expenses:'المصروفات',debts:'الشركات',payroll:'الرواتب',docs:'الوثائق',funds:'الصناديق',pdebts:'ديون الشركاء',brexp:'مصروفات الفروع',archive:'الأرشيف',vat:'ضريبة القيمة المضافة',match:'مطابقة فودكس',recv:'تسليم واستلام المبالغ',staff:'قاعدة الموظفين',whin:'التحويلات'};
function exportSheet(kind){const rgT=kind==='summary'?'sm':['wallet','spend','boxes','srcflow','cashvar'].includes(kind)?'g':'';
  const nm=kind==='event'?'مناسبة #'+(((A.deps||[]).find(d=>d.id===tabState.evId)||{}).no||''):(kind==='debts'&&tabState.cred)?'كشف حساب '+tabState.cred:kind==='wallet'?(tabState.wBr==='__all'?'التقرير الشامل لكل الفروع':tabState.wBr?'محفظة فرع '+tabState.wBr:'محافظ الفروع مجمّعة'):kind==='spend'?(tabState.sp?(POTS.find(p=>p[0]===tabState.sp)||[])[1]:'المصروفات'):kind==='boxes'?(tabState.bx&&bxOf(tabState.bx)?bxOf(tabState.bx)[1]:'الصناديق'):(XP_NAME[kind]||'التقرير');const xl=kind==='tax'?'tax':kind==='vat'?'vat':kind==='wallet'?'wallet':kind==='spend'?'spend':'all';
  const opt=(f,ic,t,d)=>`<button type="button" class="xpo" data-xpf="${f}"><span class="xpi ${f}">${ic}</span><span><b>${t}</b><small>${d}</small></span><em>‹</em></button>`;
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet xps" role="dialog" aria-label="تصدير"><div class="grab"></div>
   <div class="xph"><b>تصدير ${esc(nm)}</b><small>${esc(rgT?(rgT==='sm'?smRange():RG()).label:ymName(VM))}${myBranches().length===1?' · فرع '+esc(myBranches()[0]):''}</small></div>
   ${rgT?`<button type="button" class="xprg" data-xprg><svg class="i"><use href="#i-cal"/></svg><span><small>فترة التقرير</small><b>${esc((rgT==='sm'?smRange():RG()).label)}</b></span><em>تغيير</em></button>`:''}
   ${opt('pdf','PDF','ملف PDF','رسمي بشعار روشان — للطباعة والإرسال والأرشفة')}
   ${opt('img','IMG','صورة','للواتساب — صفحة وحدة طويلة')}
   ${opt('wa','💬','واتساب','يفتح واتساب برسالة فيها أرقام التقرير — تختار الشخص وترسل')}
   ${opt('copy','📋','نسخ نص','للملاحظات أو أي تطبيق — كل أرقام التقرير كنص')}
   ${opt('xlsx','XLS',xl==='vat'?'Excel الضريبة':'Excel','جداول قابلة للتعديل'+(xl==='vat'?' — الفواتير والإقرار':xl==='tax'?' — الإقرار والإيرادات والمشتريات':xl==='wallet'?' — الإيرادات يوم بيوم لكل مصدر':xl==='spend'?' — كل جداول البطاقة':' — كل بيانات الشهر'))}
  </div></div>`;
  $('#ov').onclick=async e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}if(e.target.closest('[data-xprg]')){rgOpen(rgT,()=>exportSheet(kind));return}const b=e.target.closest('[data-xpf]');if(!b)return;const f=b.dataset.xpf;if(f==='copy'){$('#ovl').innerHTML='';return copyReport(kind)}
    if(f==='wa'){$('#ovl').innerHTML='';const t=reportText(kind);if(!t){toast('ما فيه أرقام لهالتقرير — صدّره PDF وشاركه');return}const tt=typeof trStr==='function'?trStr(t):t;window.open('https://wa.me/?text='+encodeURIComponent(tt.slice(0,3800)),'_blank');return}
    if(f==='xlsx'){$('#ovl').innerHTML='';return xl==='vat'?exportVatXlsx():xl==='tax'?exportTaxXlsx():xl==='wallet'?exportWalletXlsx():xl==='spend'?exportSpendXlsx():PDF[kind]&&kind!=='daily'?exportCardXlsx(kind,nm):exportXlsx()}
    xpProgress(nm,f);const r=await exportPdf(kind,f==='img',true);if(!r){$('#ovl').innerHTML='';return}xpResult(r,f)};
}
function xpProgress(nm,f){$('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet xps" role="dialog" aria-label="جارٍ التجهيز" aria-busy="true"><div class="grab"></div>
  <div class="xpwait"><div class="xpsp"></div><b>جارٍ تجهيز ${f==='img'?'الصورة':'ملف PDF'}</b><small id="xpStep">لحظات…</small><small>${esc(nm)}</small></div></div></div>`}
function xpResult(r,f){const kb=r.blob.size/1024,sz=kb>1024?fm(kb/1024,1)+' MB':fm(kb,0)+' KB';
  let file=null;try{file=new File([r.blob],r.fn,{type:r.blob.type})}catch(e){}
  const canShare=!!(file&&!window.__roshanSave&&navigator.canShare&&navigator.canShare({files:[file]}));
  $('#ovl').innerHTML=`<div class="ov sheetov" id="ov"><div class="sheet xps" role="dialog" aria-label="الملف جاهز"><div class="grab"></div>
   <div class="xpok">✓ الملف جاهز</div>
   <div class="xpprev"><img src="${r.thumb}" alt="معاينة"><span class="xpbadge">${f==='img'?'صورة':'PDF'} · ${r.pages} ${r.pages>1?'صفحات':'صفحة'}</span></div>
   <div class="xpmeta"><b>${esc(r.fn)}</b><small>${sz}</small></div>
   <div class="xpbtns">${canShare?`<button type="button" class="btn pri xpwa" data-xpa="share">💬 إرسال واتساب</button><button type="button" class="btn" data-xpa="share">مشاركة</button>`:''}<button type="button" class="btn ${canShare?'':'pri'}" data-xpa="save">حفظ في الجهاز</button>${f==='pdf'?'<button type="button" class="btn" data-xpa="open">فتح</button>':''}</div>
  </div></div>`;
  $('#ov').onclick=async e=>{if(e.target.id==='ov'){$('#ovl').innerHTML='';return}const a=e.target.closest('[data-xpa]');if(!a)return;
    if(a.dataset.xpa==='share'){if(a.classList.contains('xpwa'))toast('اختر واتساب من القائمة');try{await navigator.share({files:[file],title:r.title})}catch(x){}return}
    if(a.dataset.xpa==='save'){await saveFile(r.fn,r.blob);return}
    if(a.dataset.xpa==='open'){const u=URL.createObjectURL(r.blob);const w=window.open(u,'_blank');if(!w)await saveFile(r.fn,r.blob);setTimeout(()=>URL.revokeObjectURL(u),60000)}};
}

/* any card without its own Excel: build the workbook from the card's own report tables (one sheet per table) */
async function exportCardXlsx(kind,nm){let d=null;try{d=PDF[kind]()}catch(e){}if(!d||!d.html)return exportXlsx();try{await loadXLSX()}catch(e){toast('تعذّر تحميل مكتبة Excel');return}
  const box=document.createElement('div');box.innerHTML=d.html;const wb=XLSX.utils.book_new();const used={};
  const num=t=>{const x=String(t).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/,/g,'').replace(/ر\.س/g,'').trim();return /^-?\d+(\.\d+)?$/.test(x)?Number(x):t};
  const kp=[...box.querySelectorAll('.pk > div, .pk > span, .kp > div')].map(e=>[...e.children].map(c=>c.textContent.trim())).filter(a=>a.length>=2);
  if(kp.length){const ws=XLSX.utils.aoa_to_sheet([['البند','القيمة'],...kp.map(a=>[a[0],num(a[1])])]);ws['!views']=[{RTL:true}];XLSX.utils.book_append_sheet(wb,ws,'الملخص');used['الملخص']=1}
  box.querySelectorAll('table').forEach((t,i)=>{let h=t.previousElementSibling;while(h&&!/^H[1-4]$/.test(h.tagName))h=h.previousElementSibling;
    let n=(h?h.textContent.trim():(i?'التفاصيل '+(i+1):'التفاصيل')).replace(/[\\/?*\[\]:]/g,' ').slice(0,28)||('جدول '+(i+1));while(used[n])n=n.slice(0,26)+' '+(++used[n]);used[n]=1;
    const rows=[...t.rows].map(r=>[...r.cells].map(c=>num(c.textContent.trim())));const ws=XLSX.utils.aoa_to_sheet(rows);ws['!views']=[{RTL:true}];XLSX.utils.book_append_sheet(wb,ws,n)});
  if(!wb.SheetNames.length)return exportXlsx();
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});saveFile(`روشان-${String(nm||XP_NAME[kind]||kind).replace(/\s+/g,'-')}-${VM}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}

/* ===== copy any report as plain text (for WhatsApp / notes): built from the same report the PDF uses ===== */
function spendText(){const sel=tabState.sp;const L=[];const SEP='━━━━━━━━━━━━━━';const R2=x=>fm(x)+' ر.س';
  const dn=d=>{const t=new Date(d+'T12:00:00');return t.toLocaleDateString('ar-SA-u-ca-gregory',{weekday:'long'})+' '+d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4)};
  const title=sel?POTS.find(x=>x[0]===sel)[1]:'المصروفات';L.push('🧾 *'+title+' — '+RG().label+'*');
  if(!sel){let tot=0;L.push(SEP);spPots().forEach(([k,l])=>{const o=spPot(k).out;tot+=o;if(o)L.push('• '+l+': *'+R2(o)+'*')});L.push(SEP,'🔸 *إجمالي المصروفات: '+R2(tot)+'*');return L.join('\n')}
  const p=spPot(sel);let items;
  if(sel==='br'){const cl=c=>(EXC.find(x=>x[0]===c)||[])[2]||c;items=spDaysR().filter(d=>p.by[d.branch]).flatMap(d=>expRowsOf(d).filter(e=>e.c!=='wh'&&e.c!=='pd').map(e=>({d:d.date,t:[cl(e.c),e.n,d.branch].filter(Boolean).join(' · '),a:SPN(e.a)})))}
  else items=p.moves.filter(r=>r.dir==='out').map(r=>{const co=r.pot==='wh'&&r.coId?(coOf(r.coId)||{}).name:'';return {d:r.date,t:[spWho(r),co].filter(Boolean).join(' · '),a:SPN(r.amt)}});
  items=items.filter(x=>x.a).sort((x,y)=>String(x.d).localeCompare(y.d));
  if(!items.length){L.push(SEP,'لا يوجد صرف');return L.join('\n')}
  let cur='';items.forEach(x=>{if(x.d!==cur){cur=x.d;L.push('','📅 *'+dn(x.d)+'*')}L.push('• '+(x.t||'صرف')+' — *'+R2(x.a)+'*')});
  L.push('',SEP,'🔸 *إجمالي المصروفات: '+R2(items.reduce((s,x)=>s+x.a,0))+'*');return L.join('\n')}
function reportText(kind){if(kind==='spend')return spendText();let d=null;try{d=PDF[kind]()}catch(e){}if(!d||!d.html)return '';const box=document.createElement('div');box.innerHTML=d.html;
  const T=e=>(e&&e.textContent||'').replace(/\s+/g,' ').trim();const out=[];const SEP='━━━━━━━━━━━━━━';
  const isN=x=>/^-?[\d,]+(\.\d+)?%?$/.test(x);const dt=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)?x.slice(8)+'/'+x.slice(5,7):x;
  out.push('🧾 *'+(T(box.querySelector('.ittl .ar'))||String(d.name||'').replace(/-/g,' '))+'*');
  {const f=box.querySelector('.ifrom');if(f)out.push('🏪 '+T(f.querySelector('b')));const bl=box.querySelector('.ibal');if(bl)out.push('','💰 '+T(bl.querySelector('small'))+': *'+T(bl.querySelector('b'))+'*')}
  const kp=[...box.querySelectorAll('.kp > div')].map(e=>[...e.children].map(T)).filter(a=>a.length>=2&&a[1]&&a[1]!=='0');
  if(kp.length){out.push(SEP);kp.forEach(a=>out.push('▫️ '+a[0]+': *'+a[1]+'*'))}
  box.querySelectorAll('table').forEach(t=>{let hh=t.previousElementSibling;while(hh&&!/^H[1-4]$/.test(hh.tagName))hh=hh.previousElementSibling;
    const rows=[...t.rows];const head=rows[0]&&rows[0].querySelector('th')?[...rows[0].cells].map(T):null;const body=rows.slice(head?1:0);if(!body.length)return;
    out.push(SEP,'📌 *'+(hh?T(hh):'التفاصيل')+'*');const many=body.length>40;
    body.slice(0,150).forEach((r,ri)=>{const c=[...r.cells].map(T);if(!c.some(Boolean))return;const total=/^الإجمالي|^المجموع/.test(c[0]);
      if(c.length===2&&!total){out.push(`• ${c[0]}: *${c[1]}*`);return}
      const txt=[],nums=[];c.forEach((x,i)=>{if(!x||x==='-'||x==='0')return;if(isN(x))nums.push((head&&head[i]?head[i]+' ':'')+(i===c.length-1?'*'+x+'*':x));else txt.push(dt(x))});
      if(total){out.push('','🔸 *الإجمالي*'+(nums.length?': '+nums.join(' | '):''));return}
      if(!many&&ri)out.push('');out.push('• '+txt.join(' · ')+(nums.length?(many?' — ':'\n   ')+nums.join(' | '):''))});
    if(body.length>150)out.push('… والباقي في ملف PDF')});
  out.push(SEP,'📱 روشان · '+new Date().toLocaleDateString('ar-SA-u-nu-latn'));return out.join('\n')}
function copyReport(kind){const t=reportText(kind);if(!t){toast('ما فيه شي ينسخ');return}const tt=typeof trStr==='function'?trStr(t):t;
  const fb=()=>{const a=document.createElement('textarea');a.value=tt;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();toast(ok?'تم نسخ التقرير ✓':'تعذّر النسخ')};
  (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(tt):Promise.reject()).then(()=>toast('تم نسخ التقرير ✓ — الصقه في الواتساب'),fb)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-copyrep]');if(b){e.preventDefault();e.stopPropagation();copyReport(b.dataset.copyrep)}},true);
