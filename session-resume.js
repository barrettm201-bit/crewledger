/* Ridge Pillar Field: same-tab, short-lived encrypted vault resume.
   This is not a server account session, and does not store the password.
   A non-extractable AES key is kept in IndexedDB. Its encrypted ticket
   remains only in this tab's sessionStorage. Both are needed to resume. */
(function(root){
'use strict';
const DB='ridgepillar_tab_resume_v1', STORE='keys';
const TICKET='ridgepillar_tab_ticket_v1';
const IDLE_MS=5*60*1000, MAX_MS=12*60*60*1000;
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
function connect(){return new Promise((resolve,reject)=>{
 const r=indexedDB.open(DB,1);
 r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});
 r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>d.close();resolve(d);};
 r.onerror=()=>reject(r.error||Error('Unable to access session key store'));
 r.onblocked=()=>reject(Error('Session key store blocked'));
});}
async function action(mode,fn){const d=await connect();try{return await new Promise((resolve,reject)=>{
 const tx=d.transaction(STORE,mode),s=tx.objectStore(STORE);let result,failed;
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failed||tx.error||Error('Session transaction failed'));
 try{fn(s,v=>{result=v;},e=>{failed=e;tx.abort();});}catch(e){failed=e;tx.abort();}
});}finally{d.close();}}
const lookup=id=>action('readonly',(s,done)=>{const r=s.get(id);r.onsuccess=()=>done(r.result||null);});
const put=value=>action('readwrite',(s,done)=>{s.put(value);done(true);});
const remove=id=>action('readwrite',(s,done)=>{s.delete(id);done(true);});
function getTicket(){try{const raw=sessionStorage.getItem(TICKET);return raw?JSON.parse(raw):null;}catch(e){return null;}}
function valid(t){return t&&t.version===1&&typeof t.id==='string'&&/^[0-9a-f]{32}$/.test(t.id)&&
 typeof t.started==='number'&&typeof t.lastActive==='number'&&typeof t.expires==='number'&&
 t.ticket&&t.ticket.version===1&&/^[0-9a-f]{32}$/.test(t.ticket.vaultId||'')&&
 typeof t.ticket.iv==='string'&&typeof t.ticket.cipher==='string';}
function recent(t){const n=Date.now();return valid(t)&&t.started<=n&&t.lastActive<=n&&
 n-t.lastActive<IDLE_MS&&n<t.expires&&t.expires-t.started<=MAX_MS;}
function clearLocal(){try{sessionStorage.removeItem(TICKET);}catch(e){}}
function forget(){const previous=getTicket();clearLocal();if(previous&&typeof previous.id==='string'){
  remove(previous.id).catch(()=>{});
 }}
async function issue(password){
 if(!root.CrewLedgerSecureBridge.isUnlocked())throw Error('Unlock first');
 const former=getTicket();
 const id=random();let created=false;
 try{
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  await put({id,key,expires:Date.now()+MAX_MS});created=true;
  const ticket=await root.CrewLedgerSecureBridge.createResumeTicket(password,key);
  const now=Date.now();
  sessionStorage.setItem(TICKET,JSON.stringify({version:1,id,started:now,lastActive:now,expires:now+MAX_MS,ticket}));
  if(former&&former.id!==id)remove(former.id).catch(()=>{});
  return true;
 }catch(e){if(created)remove(id).catch(()=>{});throw e;}
}
async function restore(){
 const t=getTicket();if(!recent(t)){forget();return false;}
 try{
  const record=await lookup(t.id);
  if(!record||!record.key||record.expires<Date.now())throw Error('Session expired');
  await root.CrewLedgerSecureBridge.resumeSession(t.ticket,record.key);
  touch(true);return true;
 }catch(e){forget();return false;}
}
let lastWrite=0;
function touch(force=false){
 const now=Date.now();if(!force&&now-lastWrite<5000)return;
 const t=getTicket();if(!recent(t))return;
 t.lastActive=now;
 try{sessionStorage.setItem(TICKET,JSON.stringify(t));lastWrite=now;}catch(e){forget();}
}
root.RidgePillarTabSession=Object.freeze({issue,restore,forget,touch});
})(globalThis);
