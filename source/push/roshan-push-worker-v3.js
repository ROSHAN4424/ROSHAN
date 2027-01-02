/* Roshan — mobile notifications sender v3 (Cloudflare Worker, free plan).
   v3: every request must carry the sender's Firebase sign-in (t = ID token). The worker checks it with Google,
   then reads the sender's member record from Firestore with that same sign-in: only active members may send,
   and only the owner (admin) may upload the reminder plan. The old shared word is no longer accepted.
   The app posts {t, msgs:[{sub, title, body, url, tag}]}; this worker signs (VAPID) and encrypts (RFC 8291) each one
   and hands it to the phone's push service (Apple / Google / Mozilla). Nothing is stored here. */
const VAPID_JWK={"kty": "EC", "crv": "P-256", "x": "b2TevzETvy4fQafhE29Epy0f9L0RWb0OM8xX0ItFjG8", "y": "kmvmqmp1KAOVA3M3PCx_Sf2lvxijwl3MHX-aByOVZUM", "d": "PUT_PRIVATE_KEY_D_HERE"};  // ← keep the same private value your current worker has
const VAPID_PUB='BG9k3r8xE78uH0Gn4RNvRKctH_S9EVm9DjPMV9CLRYxvkmvmqmp1KAOVA3M3PCx_Sf2lvxijwl3MHX-aByOVZUM';
const FB_PROJECT='roshan-eb5f1';
const CONTACT='mailto:admin@roshansweet.com';

const enc=new TextEncoder();
const b64u=buf=>{let s='';const b=new Uint8Array(buf);for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const ub64=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);const bin=atob(s),o=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)o[i]=bin.charCodeAt(i);return o};
const cat=(...a)=>{const n=a.reduce((t,x)=>t+x.length,0),o=new Uint8Array(n);let p=0;for(const x of a){o.set(x,p);p+=x.length}return o};
const hkdf=async(salt,ikm,info,bits)=>new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']),bits));

let signKey=null;
async function vapidHeader(endpoint){
  if(!signKey)signKey=await crypto.subtle.importKey('jwk',VAPID_JWK,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const aud=new URL(endpoint).origin,exp=Math.floor(Date.now()/1000)+12*3600;
  const h=b64u(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'}))),p=b64u(enc.encode(JSON.stringify({aud,exp,sub:CONTACT})));
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signKey,enc.encode(h+'.'+p));
  return `vapid t=${h}.${p}.${b64u(sig)}, k=${VAPID_PUB}`;
}
async function encrypt(sub,text){
  const uaPub=ub64(sub.keys.p256dh),auth=ub64(sub.keys.auth);
  const eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const asPub=new Uint8Array(await crypto.subtle.exportKey('raw',eph.publicKey));
  const uaKey=await crypto.subtle.importKey('raw',uaPub,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:uaKey},eph.privateKey,256));
  const ikm=await hkdf(auth,shared,cat(enc.encode('WebPush: info\0'),uaPub,asPub),256);
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await hkdf(salt,ikm,enc.encode('Content-Encoding: aes128gcm\0'),128);
  const nonce=await hkdf(salt,ikm,enc.encode('Content-Encoding: nonce\0'),96);
  const key=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},key,cat(enc.encode(text),new Uint8Array([2]))));
  const head=new Uint8Array(21);head.set(salt,0);new DataView(head.buffer).setUint32(16,4096);head[20]=65;
  return cat(head,asPub,ct);
}
async function sendOne(m){
  const sub=m.sub;if(!sub||!sub.endpoint||!sub.keys)return {ok:false,status:0};
  const body=await encrypt(sub,JSON.stringify({title:String(m.title||'روشان').slice(0,120),body:String(m.body||'').slice(0,400),url:String(m.url||'./'),tag:m.tag?String(m.tag).slice(0,60):undefined}));
  const r=await fetch(sub.endpoint,{method:'POST',headers:{Authorization:await vapidHeader(sub.endpoint),'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'86400',Urgency:'high'},body});
  return {ok:r.status<300,status:r.status};
}
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'};
const J=(o,st)=>new Response(JSON.stringify(o),{status:st||200,headers:{...CORS,'Content-Type':'application/json'}});
const riyadhDay=(t=Date.now())=>new Date(t+3*3600e3).toISOString().slice(0,10);
/* daily reminders: the owner's app uploads the plan (who gets what on which day); the cron trigger sends today's part */
async function runPlan(env){
  if(!env||!env.ROSHAN)return {ok:false,why:'no-kv'};
  const plan=await env.ROSHAN.get('plan','json')||{items:[]},sent=await env.ROSHAN.get('sent','json')||{};
  const td=riyadhDay(),yd=riyadhDay(Date.now()-864e5);let n=0;
  for(const it of plan.items||[]){if(!it||!it.id||sent[it.id]||!(it.on===td||it.on===yd))continue;
    await Promise.all((it.msgs||[]).slice(0,60).map(m=>sendOne(m).catch(()=>null)));sent[it.id]=td;n++}
  for(const k of Object.keys(sent))if((new Date(td)-new Date(sent[k]))/864e5>45)delete sent[k];
  await env.ROSHAN.put('sent',JSON.stringify(sent));return {ok:true,sent:n};
}
/* --- sign-in check --- */
let JWKS=null,JWKS_AT=0;
async function googleKeys(){if(JWKS&&Date.now()-JWKS_AT<3600e3)return JWKS;
  const r=await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');JWKS=(await r.json()).keys||[];JWKS_AT=Date.now();return JWKS}
async function verifyIdToken(tok){
  const parts=String(tok||'').split('.');if(parts.length!==3)return null;
  let h,p;try{h=JSON.parse(new TextDecoder().decode(ub64(parts[0])));p=JSON.parse(new TextDecoder().decode(ub64(parts[1])))}catch(e){return null}
  if(h.alg!=='RS256'||!h.kid)return null;const now=Math.floor(Date.now()/1000);
  if(p.aud!==FB_PROJECT||p.iss!=='https://securetoken.google.com/'+FB_PROJECT||!p.sub||p.exp<=now||p.iat>now+300)return null;
  const jwk=(await googleKeys()).find(k=>k.kid===h.kid);if(!jwk)return null;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const ok=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,ub64(parts[2]),enc.encode(parts[0]+'.'+parts[1]));return ok?p.sub:null}
async function memberOf(uid,tok){
  const r=await fetch('https://firestore.googleapis.com/v1/projects/'+FB_PROJECT+'/databases/(default)/documents/members/'+encodeURIComponent(uid),{headers:{Authorization:'Bearer '+tok}});
  if(!r.ok)return null;const f=(await r.json()).fields||{};return {role:(f.role||{}).stringValue||'',active:!(f.active&&f.active.booleanValue===false)}}
export default {
  async fetch(req,env){
    if(req.method==='OPTIONS')return new Response(null,{headers:CORS});
    if(req.method==='GET')return J({ok:true,app:'roshan-push',pub:VAPID_PUB,cron:!!(env&&env.ROSHAN)});
    if(req.method!=='POST')return new Response('',{status:405,headers:CORS});
    let d;try{d=JSON.parse(await req.text())}catch(e){return new Response('bad json',{status:400,headers:CORS})}
    const uid=await verifyIdToken(d.t).catch(()=>null);if(!uid)return new Response('forbidden',{status:403,headers:CORS});
    const mem=await memberOf(uid,d.t).catch(()=>null);if(!mem||!mem.active)return new Response('forbidden',{status:403,headers:CORS});
    if((d.plan||d.run)&&mem.role!=='admin')return new Response('forbidden',{status:403,headers:CORS});
    if(d.plan){if(!env||!env.ROSHAN)return J({ok:false,why:'no-kv'},501);
      const items=(Array.isArray(d.plan.items)?d.plan.items:[]).slice(0,300);await env.ROSHAN.put('plan',JSON.stringify({at:new Date().toISOString(),items}));
      return J({ok:true,saved:items.length})}
    if(d.run)return J(await runPlan(env));
    const msgs=(Array.isArray(d.msgs)?d.msgs:[]).slice(0,40);
    const res=await Promise.all(msgs.map(m=>sendOne(m).catch(e=>({ok:false,status:-1,err:String(e&&e.message||e)}))));
    return J({res});
  },
  async scheduled(event,env,ctx){ctx.waitUntil(runPlan(env))}
};
