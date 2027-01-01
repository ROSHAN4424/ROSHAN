/* ================= Language (Arabic / English) ================= */
const LANG=(()=>{try{return localStorage.getItem('roshan-lang')==='en'?'en':'ar'}catch(e){return 'ar'}})();
const I18N=Object.assign(__I18N__,window.I18N2||{});/* I18N2: full-phrase English (demo first) */
let TRX=null;
const AR_RE=/[\u0600-\u06FF]/;
function trStr(s){
  if(LANG!=='en'||!s||!AR_RE.test(s))return s;
  if(!TRX){const ks=Object.keys(I18N).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
    TRX=new RegExp('(?<![\\u0600-\\u06FF])('+ks.join('|')+')(?![\\u0600-\\u06FF])','g')}
  return s.replace(TRX,m=>I18N[m]).replace(/،/g,',').replace(/؟/g,'?').replace(/[«»]/g,'"').replace(/؛/g,';');
}
function trText(n){
  const p=n.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName))return;
  const t=n.nodeValue;if(!AR_RE.test(t))return;
  if(p.nodeName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',p.textContent);
  let x=trStr(t);if(/^\s*[\u0600-\u06FF]/.test(t))x=x.replace(/^(\s*)([a-z])/,(m,sp,c)=>sp+c.toUpperCase());if(x!==t)n.nodeValue=x;
}
function trNode(root){
  if(LANG!=='en'||!root)return;
  if(root.nodeType===3)return trText(root);
  if(root.nodeType!==1)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;const a=[];while(n=w.nextNode())a.push(n);a.forEach(trText);
  const els=[root,...root.querySelectorAll('[placeholder],[title],[aria-label],[alt]')];
  for(const el of els){if(!el.getAttribute)continue;for(const at of ['placeholder','title','aria-label','alt']){const v=el.getAttribute(at);if(v&&AR_RE.test(v)){const x=trStr(v);if(x!==v)el.setAttribute(at,x)}}}
}
{const b=document.getElementById('langBtn');if(b){b.textContent=LANG==='en'?'العربية':'English';b.onclick=()=>setLang(LANG==='en'?'ar':'en')}}
function setLang(l){try{localStorage.setItem('roshan-lang',l)}catch(e){}location.reload()}
if(LANG==='en'){
  document.documentElement.lang='en';document.documentElement.dir='ltr';document.title='ROSHAN';
  trNode(document.body);
  new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')trText(m.target);else if(m.type==='attributes'){const v=m.target.getAttribute(m.attributeName);if(v&&AR_RE.test(v)){const x=trStr(v);if(x!==v)m.target.setAttribute(m.attributeName,x)}}else m.addedNodes.forEach(trNode)}})
    .observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']});
}

/* ================= text size (drag slider) ================= */
const FS_MIN=80,FS_MAX=140;
function getFS(){try{const v=Number(localStorage.getItem('roshan-fs'));return v>=FS_MIN&&v<=FS_MAX?v:100}catch(e){return 100}}
function applyFS(v){['view','ovl','pop','lockBar'].forEach(id=>{const e=document.getElementById(id);if(e)e.style.zoom=v===100?'':(v/100)});const o=document.getElementById('fsVal');if(o)o.textContent=v+'%'}
applyFS(getFS());

/* ================= opening intro + chime ================= */
const SND_ON=()=>{try{return localStorage.getItem('roshan-snd')!=='off'}catch(e){return true}};
let AC=null,chimed=false;
function chime(){
  if(chimed||!SND_ON())return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=AC||new C();
    if(AC.state==='suspended'){AC.resume().then(()=>{if(AC.state==='running')playChime()}).catch(()=>{});return}playChime()}catch(e){}
}
function playChime(){
  if(chimed)return;chimed=true;const t0=AC.currentTime+.03,out=AC.createGain();out.gain.value=.55;out.connect(AC.destination);
  const note=(f,t,d,v)=>{[[1,'sine',v],[2,'triangle',v*.18],[3.01,'sine',v*.06]].forEach(([m,ty,g])=>{const o=AC.createOscillator(),e=AC.createGain();o.type=ty;o.frequency.value=f*m;
    e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.012);e.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(e);e.connect(out);o.start(t);o.stop(t+d+.05)})};
  [[523.25,0],[659.25,.11],[783.99,.22],[1046.5,.36]].forEach(([f,t])=>note(f,t0+t,1.1,.22));
  [523.25,783.99,1318.5].forEach(f=>note(f,t0+.62,1.8,.11));
}
(function intro(){
  const el=document.getElementById('intro');if(!el)return;const fast=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(LANG==='en'){const s=el.querySelector('.in-sub');if(s)s.textContent='Roshan Sweets'}
  chime();
  const kick=()=>{chime();document.removeEventListener('pointerdown',kick,true);document.removeEventListener('keydown',kick,true)};
  document.addEventListener('pointerdown',kick,true);document.addEventListener('keydown',kick,true);
  setTimeout(()=>{document.removeEventListener('pointerdown',kick,true);document.removeEventListener('keydown',kick,true)},9000);
  let done=false;const end=()=>{if(done)return;done=true;el.classList.add('out');{const L=document.getElementById('login');if(L)L.classList.add('lg2rev')}setTimeout(()=>el.remove(),600)};
  {/* opened many times a day: full intro only on the first open of the day, then none */
    let seen=false;const d=new Date().toISOString().slice(0,10);try{seen=localStorage.getItem('roshan-intro-day')===d;localStorage.setItem('roshan-intro-day',d)}catch(e){}
    if(document.documentElement.classList.contains('iqin')){done=true;el.remove();return}
    if(window.ROSHAN_LG4){/* dark: a line of light draws across, the wordmark is revealed behind it, then rises to its place above the sign-in sheet */
      const wm=(document.querySelector('#login img.lwm')||{}).src||'';el.classList.add('lg4i');
      el.insertAdjacentHTML('beforeend','<i class="lg4ln"></i>'+(wm?'<span class="lg4mk"><img alt="" src="'+wm+'"><i class="lg4sh"></i></span>':''));
      window.__lg2intro=1;const t0=Date.now();const vis=id=>{const e=document.getElementById(id);return e&&!e.hidden&&e.offsetParent!==null};
      void el.offsetWidth;setTimeout(()=>el.classList.add('st1'),fast?0:90);
      const wait=()=>{if(done)return;if(vis('login')){const k=Date.now()-t0;setTimeout(()=>el.classList.add('st2'),fast?0:Math.max(0,1700-k));setTimeout(end,fast?300:Math.max(900,2500-k));return}
        if(vis('app')&&!vis('splash')){el.classList.add('iqapp');setTimeout(end,Math.max(0,500-(Date.now()-t0)));return}
        if(Date.now()-t0>8000)return end();setTimeout(wait,80)};setTimeout(wait,120);el.addEventListener('click',end);return}
    if(window.ROSHAN_LG2){/* from the first tap: brand colour → wordmark → waves sweep in and the wordmark settles in its corner → login */
      const wm=(document.querySelector('#login img.lwm')||{}).src||'';el.classList.add('lg2i');
      el.insertAdjacentHTML('beforeend','<div class="lg2iw"><svg viewBox="0 0 400 340" preserveAspectRatio="none"><path class="w3" d="M0,0H400V235C270,335 130,175 0,250Z"/><path class="w2" d="M0,0H400V190C270,290 130,130 0,205Z"/><path class="w1" d="M0,0H400V145C270,245 130,85 0,160Z"/><path class="w0" d="M0,0H400V97C270,197 130,37 0,112Z"/></svg></div>'+(wm?'<img class="lg2im" alt="" src="'+wm+'">':''));
      window.__lg2intro=1;const top0=()=>{try{scrollTo(0,0)}catch(e){}};addEventListener('scroll',top0);setTimeout(()=>removeEventListener('scroll',top0),fast?400:3000);const slow=!!window.ROSHAN_SLOW;
      if(window.ROSHAN_IQ){/* waves only when the sign-in page is coming; an already signed-in open just lets the logo fade into the app (no purple flash) */
        const t0=Date.now();const vis=id=>{const e=document.getElementById(id);return e&&!e.hidden&&e.offsetParent!==null};
        const wait=()=>{if(done)return;if(vis('login')){setTimeout(()=>el.classList.add('st2'),fast?0:Math.max(0,1150-(Date.now()-t0)));setTimeout(end,fast?320:Math.max(1750,2900-(Date.now()-t0)));return}
          if(vis('app')&&!vis('splash')){el.classList.add('iqapp');setTimeout(end,Math.max(0,700-(Date.now()-t0)));return}
          if(Date.now()-t0>8000)return end();setTimeout(wait,80)};setTimeout(wait,120)}
      else{setTimeout(()=>el.classList.add('st2'),fast?80:slow?1150:620);setTimeout(end,fast?400:slow?2900:1500)}el.addEventListener('click',end);return}
    el.classList.add('emi');if(seen){done=true;el.remove();return}setTimeout(end,fast?300:950);el.addEventListener('click',end);return}
  setTimeout(()=>el.classList.add('logo'),fast?200:1400);setTimeout(end,fast?900:2900);
  el.addEventListener('click',()=>{chime();el.classList.add('logo');setTimeout(end,350)});
})();
