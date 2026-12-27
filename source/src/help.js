/* ================= الشرح: videos + steps you can read or listen to (phone voice) ================= */
const HELP_MEDIA='https://roshan4424.github.io/ROSHAN/media/';
const HELP=()=>[
 {k:'install',t:'ثبّت روشان كتطبيق على الآيفون',v:'roshan-install-iphone.mp4',show:()=>true,steps:[
  ['افتح الرابط في سفاري','roshan4424.github.io/ROSHAN — إذا فتحته من واتساب اضغط «فتح في سفاري» أول.'],
  ['اضغط زر المشاركة','من شريط سفاري اضغط زر النقاط الثلاث ثم «مشاركة».'],
  ['اختر «إضافة إلى الصفحة الرئيسية»','انزل في القائمة لين تلقاها واضغطها.'],
  ['اضغط «إضافة»','الاسم يطلع ROSHAN تلقائياً. بعدها تلقى أيقونة روشان على شاشتك، تفتح بملء الشاشة والتحديثات توصلك لحالها.']]},
 {k:'entry',t:'شرح مدخل البيانات',v:'roshan-data-entry-guide.mp4',show:()=>can('daily'),steps:[
  ['الملخص أول شاشة','لكل فرع بطاقة «يومية اليوم». اضغط «إدخال» تفتح لك اليومية.'],
  ['صفحة اليومية','فوق تختار الفرع واليوم، وتحت ثلاث خانات: النقد، التحويل البنكي، البطاقات.'],
  ['إيرادات النقد','اكتب النقد المستلم من الكاشير.'],
  ['المصروف اليومي','اضغط مستودع أو غاز أو بنزين أو أخرى واكتب المبلغ. كل مصروف ينخصم من النقد.'],
  ['دين الشريك','اضغط «دين شريك»، اكتب المبلغ، اختر الشريك، وحدد النوع: فاتورة مشتريات من المحل أو سحبيات.'],
  ['التحويل البنكي','اضغط البنك اللي وصله التحويل، الراجحي أو الأهلي، واكتب المبلغ.'],
  ['البطاقات الائتمانية','اختر نوع البطاقة واكتب مبلغها. الرسوم تنحسب تلقائياً.'],
  ['راجع واحفظ','المربع البنفسجي فيه الكاش والمدى والإجمالي والمبلغ المتبقي. تأكد منها ثم اضغط «حفظ اليومية».'],
  ['بعد الحفظ تنقفل','ما تقدر تعدلها إلا إذا المسؤول رجعها لك، وتطلع لك في «مهامك».'],
  ['أرسلها أو انسخها','الزر الأخضر يرسل صورة اليومية على الواتساب، وزر النسخ ينسخها كنص. يشتغلون حتى لو اليومية مقفلة.'],
  ['سلّم المبلغ','المسؤول يطلب استلام المبلغ، وأنت توافق من الجرس أو من «مهامك». محفظتي توضح النقد اللي عندك واللي سلمته.'],
  ['زر +','يفتح يومية اليوم أو نافذة النقد والمصروف لأي فرع مباشرة.']]},
 {k:'wh',t:'شرح أمين المستودع',v:'roshan-warehouse-guide.mp4',show:()=>can('spend'),steps:[
  ['عهدة المستودع','الرئيسية فيها رصيد العهدة: كم استلمت وكم صرفت وكم باقي.'],
  ['إضافة فاتورة شركة','اختر الشركة، رقم الفاتورة، المبلغ، وحدد شامل الضريبة أو غير شامل. إذا شامل الضريبة والشركة ما لها رقم ضريبي، اكتبه. الفاتورة تنسجل على الشركة والسداد من المدير.'],
  ['صرف من العهدة','للمشتريات النقدية الصغيرة: البند والمبلغ ومصدر الدفع. ما يقبل أكثر من رصيد العهدة.'],
  ['فاتورة مشتريات للضريبة','فاتورة خارجية فيها رقم ضريبي للمورد. تدخل في الإقرار الضريبي فقط ولا تنخصم من العهدة.'],
  ['فواتير الشركات','تشوف حالة كل فاتورة: غير مسددة أو مسدد جزء منها أو مسددة. بعد السداد التعديل يكون من المدير.'],
  ['زر +','إضافة سريعة: فاتورة شركة، صرف من العهدة، أو فاتورة للضريبة.']]}];
V.help=()=>{const H=HELP().filter(h=>h.show());const sel=tabState.hlp&&H.find(h=>h.k===tabState.hlp)?tabState.hlp:H[0].k;const h=H.find(x=>x.k===sel);
  return `<div class="ph"><div><h2>الشرح</h2><p>فيديو، وخطوات تقرأها أو تسمعها بصوت جوالك.</p></div></div>
  ${H.length>1?`<div class="smseg hlseg" style="grid-template-columns:repeat(${H.length},1fr)">${H.map(x=>`<button type="button" aria-selected="${x.k===sel}" data-hlp="${x.k}">${esc(x.t.replace('شرح ','').replace(' كتطبيق على الآيفون',''))}</button>`).join('')}</div>`:''}
  <div class="card hlc"><header><h3>${esc(h.t)}</h3></header>
   ${h.v?`<video class="hlv" src="${HELP_MEDIA+h.v}" controls playsinline preload="metadata"></video>`:''}
   <div class="hlbar"><button type="button" class="btn pri" data-say="${h.k}">🔊 استمع للشرح كامل</button><button type="button" class="btn" data-shush>⏹ إيقاف</button></div>
   <ol class="hls">${h.steps.map(([a,b],i)=>`<li data-hli="${i}"><span class="hln">${i+1}</span><span class="hlt"><b>${esc(a)}</b><small>${esc(b)}</small></span><button type="button" class="hlsay" data-say1="${h.k}|${i}" aria-label="استمع">🔊</button></li>`).join('')}</ol></div>`};
function hlVoice(){const vs=(speechSynthesis.getVoices&&speechSynthesis.getVoices())||[];return vs.find(v=>/^ar[-_]SA/i.test(v.lang))||vs.find(v=>/^ar/i.test(v.lang))||null}
function hlSay(k,only){if(!('speechSynthesis' in window)){toast('جهازك ما يدعم القراءة بالصوت');return}speechSynthesis.cancel();const h=HELP().find(x=>x.k===k);if(!h)return;
  const idx=only!=null?[only]:h.steps.map((_,i)=>i);const v=hlVoice();if(!v)toast('إذا ما طلع صوت: الإعدادات ← تسهيلات الاستخدام ← المحتوى المنطوق ← الأصوات ← العربية');
  const mark=i=>document.querySelectorAll('.hls li').forEach(li=>li.classList.toggle('on',Number(li.dataset.hli)===i));
  idx.forEach((i,j)=>{const [a,b]=h.steps[i];const u=new SpeechSynthesisUtterance((only==null?'الخطوة '+(i+1)+'. ':'')+a+'. '+b);u.lang='ar-SA';if(v)u.voice=v;u.rate=.95;u.onstart=()=>mark(i);if(j===idx.length-1)u.onend=()=>mark(-1);speechSynthesis.speak(u)})}
document.addEventListener('click',e=>{const t=e.target;let b;
  if(b=t.closest('[data-hlp]')){if('speechSynthesis' in window)speechSynthesis.cancel();tabState.hlp=b.dataset.hlp;render();return}
  if(b=t.closest('[data-say]')){hlSay(b.dataset.say);return}
  if(b=t.closest('[data-say1]')){const [k,i]=b.dataset.say1.split('|');hlSay(k,Number(i));return}
  if(t.closest('[data-shush]')){if('speechSynthesis' in window)speechSynthesis.cancel();document.querySelectorAll('.hls li.on').forEach(li=>li.classList.remove('on'))}});
window.addEventListener('hashchange',()=>{try{if(location.hash!=='#help'&&'speechSynthesis' in window)speechSynthesis.cancel()}catch(e){}});
