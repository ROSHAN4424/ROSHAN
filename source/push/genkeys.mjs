const {subtle}=globalThis.crypto;
const kp=await subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const jwk=await subtle.exportKey('jwk',kp.privateKey);const raw=new Uint8Array(await subtle.exportKey('raw',kp.publicKey));
const b64u=b=>Buffer.from(b).toString('base64url');
const tok=b64u(crypto.getRandomValues(new Uint8Array(18)));
console.log(JSON.stringify({jwk:{kty:jwk.kty,crv:jwk.crv,x:jwk.x,y:jwk.y,d:jwk.d},pub:b64u(raw),tok}));
