/* CrewLedger v1.5: authenticated browser encryption. */
(function(root){
'use strict';
const enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
const iterations=600000;
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');
function bytes(s,n){if(typeof s!=='string'||s.length!==n*2||!/^[0-9a-f]+$/.test(s))throw Error('Invalid vault metadata');return Uint8Array.from(s.match(/../g),x=>parseInt(x,16));}
async function passwordKey(password,salt){if(typeof password!=='string'||password.length<12)throw Error('Password must contain at least 12 characters');const raw=enc.encode(password);try{const base=await crypto.subtle.importKey('raw',raw,'PBKDF2',false,['deriveKey']);return await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}finally{raw.fill(0);}}
function params(iv,context){return {name:'AES-GCM',iv,additionalData:enc.encode('CrewLedger:v1:'+context),tagLength:128};}
async function wrap(raw,password,id){const salt=random(16),iv=random(12),key=await passwordKey(password,salt);return {salt:hex(salt),iv:hex(iv),cipher:hex(new Uint8Array(await crypto.subtle.encrypt(params(iv,'key:'+id),key,raw)))};}
async function unwrap(meta,password){if(meta.version!==1)throw Error('Unsupported vault version');bytes(meta.id,16);const w=meta.wrapped;const key=await passwordKey(password,bytes(w.salt,16));return new Uint8Array(await crypto.subtle.decrypt(params(bytes(w.iv,12),'key:'+meta.id),key,bytes(w.cipher,48)));}
async function session(meta,raw){const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);let active=key;const id=meta.id;function requireKey(){if(!active)throw Error('Vault locked');return active;}
return Object.freeze({async seal(value,scope){if(typeof scope!=='string'||!scope)throw Error('Scope required');const k=requireKey(),iv=random(12),plain=enc.encode(JSON.stringify(value));try{const cipher=await crypto.subtle.encrypt(params(iv,'data:'+id+':'+scope),k,plain);requireKey();return {version:1,iv:hex(iv),cipher:new Uint8Array(cipher)};}finally{plain.fill(0);}},async open(record,scope){if(typeof scope!=='string'||!scope||record.version!==1||!(record.cipher instanceof Uint8Array))throw Error('Invalid encrypted record');const plain=new Uint8Array(await crypto.subtle.decrypt(params(bytes(record.iv,12),'data:'+id+':'+scope),requireKey(),record.cipher));try{requireKey();return JSON.parse(dec.decode(plain));}finally{plain.fill(0);}},lock(){active=null;}});}
const api={async create(password){const raw=random(32);try{const id=hex(random(16)),meta={version:1,id,wrapped:await wrap(raw,password,id)};return {meta,session:await session(meta,raw)};}finally{raw.fill(0);}},async unlock(meta,password){const raw=await unwrap(meta,password);try{return await session(meta,raw);}finally{raw.fill(0);}},async changePassword(meta,oldPassword,newPassword){const raw=await unwrap(meta,oldPassword);try{return {...meta,wrapped:await wrap(raw,newPassword,meta.id)};}finally{raw.fill(0);}}};
// Ticket encrypts the vault data key, not the user password. A new AES-GCM IV
// is generated on every ticket; it is bound to the existing vault identity.
api.issueTicket=async function(meta,password,sessionKey){
 const raw=await unwrap(meta,password);
 try{
  const iv=random(12);
  const cipher=await crypto.subtle.encrypt(params(iv,'resume:'+meta.id),sessionKey,raw);
  return {version:1,vaultId:meta.id,iv:hex(iv),cipher:hex(new Uint8Array(cipher))};
 }finally{raw.fill(0);}
};
api.resume=async function(meta,ticket,sessionKey){
 if(!ticket||ticket.version!==1||ticket.vaultId!==meta.id)throw Error('Session does not belong to this vault');
 const raw=new Uint8Array(await crypto.subtle.decrypt(
  params(bytes(ticket.iv,12),'resume:'+meta.id),sessionKey,bytes(ticket.cipher,48)));
 try{return await session(meta,raw);}finally{raw.fill(0);}
};
root.CrewLedgerVault=Object.freeze(api);
})(globalThis);
