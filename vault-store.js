/* CrewLedger v1.5: revision-guarded encrypted IndexedDB snapshot store. */
(function(root){
'use strict';
const DB='crewledger_encrypted_v1', STORE='vault';
function connect(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();resolve(db);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Database upgrade blocked'));});}
async function transact(mode,action){const db=await connect();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),s=tx.objectStore(STORE);let result, failure;tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure||tx.error||Error('Transaction aborted'));try{action(s,v=>{result=v;},e=>{failure=e;tx.abort();});}catch(e){failure=e;tx.abort();}});}finally{db.close();}}
function read(){return transact('readonly',(s,done)=>{const r=s.get('snapshot');r.onsuccess=()=>done(r.result||null);});}
function compareWrite(expected,next){return transact('readwrite',(s,done,fail)=>{const r=s.get('snapshot');r.onsuccess=()=>{const current=r.result;if((current?.revision??null)!==expected)return fail(Error('Vault changed in another session; reload before saving'));s.put(next,'snapshot');done(next.revision);};});}
function validate(data){if(!data||typeof data.business!=='object'||!data.business||!Array.isArray(data.business.jobs)||!Array.isArray(data.business.rates)||!Array.isArray(data.expenses))throw Error('Invalid business snapshot');return data;}
const scope='business-and-expenses';
async function initialize(password,data){validate(data);const {meta,session}=await root.CrewLedgerVault.create(password);try{const encrypted=await session.seal(data,scope);validate(await session.open(encrypted,scope));await compareWrite(null,{meta,encrypted,revision:1});return 1;}finally{session.lock();}}
async function beginHandle(record,session){let revision=record.revision,meta=record.meta,active=true,busy=false;function guard(){if(!active)throw Error('Vault locked');}async function exclusive(fn){guard();if(busy)throw Error('Another vault operation is in progress');busy=true;try{return await fn();}finally{busy=false;}}
try{const data=validate(await session.open(record.encrypted,scope));return {data,async createResumeTicket(password,sessionKey){return exclusive(()=>root.CrewLedgerVault.issueTicket(meta,password,sessionKey));},async save(next){return exclusive(async()=>{validate(next);const encrypted=await session.seal(next,scope);guard();revision=await compareWrite(revision,{meta,encrypted,revision:revision+1});return revision;});},async changePassword(oldPassword,newPassword){return exclusive(async()=>{const updated=await root.CrewLedgerVault.changePassword(meta,oldPassword,newPassword);const current=await read();guard();if(!current||current.revision!==revision)throw Error('Vault changed in another session');revision=await compareWrite(revision,{meta:updated,encrypted:current.encrypted,revision:revision+1});meta=updated;});},lock(){active=false;session.lock();}};}catch(e){session.lock();throw e;}}
async function unlock(password){
 const record=await read();if(!record)throw Error('Vault not initialized');
 const session=await root.CrewLedgerVault.unlock(record.meta,password);
 return beginHandle(record,session);
}
async function resume(ticket,sessionKey){
 const record=await read();if(!record)throw Error('Vault not initialized');
 const session=await root.CrewLedgerVault.resume(record.meta,ticket,sessionKey);
 return beginHandle(record,session);
}
root.CrewLedgerVaultStore=Object.freeze({initialize,unlock,resume,exists:async()=>!!(await read())});
})(globalThis);
