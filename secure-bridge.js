/* CrewLedger 1.5 - shared encrypted persistence and one-way legacy migration.
   The previous localStorage and expense database are only read for migration. */
(function(root){
'use strict';
const LEGACY_KEY='crewledger_v1';
const LEGACY_DATABASE='crewledger_expenses';
const MIGRATION_MARKER='crewledger_v15_migration_pending';
const EMPTY={jobs:[],rates:[],settings:{}};
let handle=null, snapshot=null, busy=false, generation=0;
const copy=value=>JSON.parse(JSON.stringify(value));
async function fingerprint(value){
 const bytes=new TextEncoder().encode(JSON.stringify(value));
 const digest=await crypto.subtle.digest('SHA-256',bytes);bytes.fill(0);
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function assertUnlocked(){if(!handle||!snapshot)throw Error('CrewLedger is locked. Unlock before accessing records.');}
function validateExpense(e){
 if(!e||typeof e.id!=='string'||!e.id||typeof e.vendor!=='string'||
 typeof e.date!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(e.date)||
 !Number.isSafeInteger(e.amount)||e.amount<=0||
 typeof e.photo!=='string'||
 (e.photo&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(e.photo)))throw Error('Damaged expense data. No changes made.');
}
function validateAll(input){
 if(!input||!Array.isArray(input.expenses))throw Error('Invalid vault snapshot.');
 const business=normalize(input.business), seen=new Set();
 for(const item of input.expenses){validateExpense(item);if(seen.has(item.id))throw Error('Duplicate expense ID.');seen.add(item.id);}
 return {business,expenses:copy(input.expenses)};
}
async function legacyExpenses(){
 return new Promise((resolve,reject)=>{
  let created=false,ended=false;
  const finish=(error,rows)=>{if(ended)return;ended=true;error?reject(error):resolve(rows);};
  const req=indexedDB.open(LEGACY_DATABASE,1);
  req.onupgradeneeded=()=>{created=true;req.transaction.abort();};
  req.onerror=()=>created?finish(null,[]):finish(req.error||Error('Cannot open previous receipts.'));
  req.onblocked=()=>finish(Error('Previous receipt database is blocked. Close other CrewLedger tabs.'));
  req.onsuccess=()=>{
   const d=req.result;
   if(!d.objectStoreNames.contains('expenses')){d.close();return finish(null,[]);}
   try{
    const tx=d.transaction('expenses','readonly'),r=tx.objectStore('expenses').getAll();
    let rows=[];
    r.onsuccess=()=>{rows=r.result||[];};
    tx.oncomplete=()=>{d.close();finish(null,rows);};
    tx.onabort=()=>{d.close();finish(tx.error||Error('Cannot read previous receipts.'));};
    tx.onerror=()=>{d.close();};
   }catch(e){d.close();finish(e);}
  };
 });
}
async function deleteLegacyExpenses(){
 // Delete the old plaintext database only after the new snapshot decrypts correctly.
 return new Promise((resolve,reject)=>{
  const req=indexedDB.deleteDatabase(LEGACY_DATABASE);
  let timer=setTimeout(()=>{timer=null;reject(Error('Plaintext receipt cleanup is blocked. Close other CrewLedger windows and unlock again.'));},5000);
  const finish=e=>{if(!timer)return;clearTimeout(timer);timer=null;e?reject(e):resolve();};
  req.onsuccess=()=>finish();
  req.onerror=()=>finish(req.error||Error('Unable to remove old unencrypted receipts.'));
  req.onblocked=()=>finish(Error('Close other CrewLedger windows to complete receipt encryption.'));
 });
}
function legacyBusiness(){
 const raw=localStorage.getItem(LEGACY_KEY);
 return raw?normalize(JSON.parse(raw)):normalize(EMPTY);
}
function updatePage(){
 if(typeof loadSettings==='function')loadSettings();
 if(typeof render==='function')render();
}
function publish(state){
 const validated=validateAll(state);
 db=validated.business;blocked=false;
 updatePage();
 root.dispatchEvent(new Event('crewledger:unlocked'));
}
async function cleanup(){
 // No active old database connections should remain in this build.
 localStorage.removeItem(LEGACY_KEY);
 await deleteLegacyExpenses();
}
async function unlockOrMigrate(password){
 if(handle)throw Error('Vault already unlocked.');
 if(busy)throw Error('A security operation is already in progress.');
 busy=true;
 let pending=null;
 try{
  const exists=await root.CrewLedgerVaultStore.exists();
  if(!exists){
   const raw=localStorage.getItem(LEGACY_KEY);
   const original=validateAll({business:legacyBusiness(),expenses:await legacyExpenses()});
   if(raw||original.expenses.length){
    const ok=confirm('CrewLedger will encrypt your existing records and receipts. Confirm that your encrypted backup has been VERIFIED and that other CrewLedger tabs are closed. Continue?');
    if(!ok)throw Error('Migration canceled. Existing records were not changed.');
   }
   // Persist a non-reversible checksum BEFORE creating the encrypted vault.
   // A crash between encryption and cleanup will not silently discard source data.
   localStorage.setItem(MIGRATION_MARKER,await fingerprint(original));
   await root.CrewLedgerVaultStore.initialize(password,original);
   pending=await root.CrewLedgerVaultStore.unlock(password);
  }else{
   pending=await root.CrewLedgerVaultStore.unlock(password);
  }
  const restored=validateAll(pending.data);
  const marker=localStorage.getItem(MIGRATION_MARKER);
  if(marker){
   if(await fingerprint(restored)!==marker)throw Error('Migration verification failed. Keep the original data and encrypted backup.');
  }else if(exists){
   // An outdated open tab might have written new plaintext records. Never erase those silently.
   if(localStorage.getItem(LEGACY_KEY)!==null || (await legacyExpenses()).length){
    throw Error('An outdated CrewLedger tab created unencrypted records. Preserve those records and close other tabs before upgrading; automatic cleanup was stopped.');
   }
  }
  await cleanup();
  localStorage.removeItem(MIGRATION_MARKER);
  handle=pending;snapshot=restored;pending=null;generation++;
  publish(restored);
  return true;
 }catch(e){if(pending)pending.lock();throw e;}
 finally{busy=false;}
}
function lock(){
 generation++;
 if(handle)handle.lock();
 handle=null;snapshot=null;
 db={jobs:[],rates:[],settings:{}};blocked=true;
 root.dispatchEvent(new Event('crewledger:locked'));
 // The overlay conceals the page before this event is fired.
 try{updatePage();}catch(e){}
}
async function mutate(transform){
 assertUnlocked();if(busy)throw Error('An encrypted write is in progress. Please try again.');
 busy=true;const token=generation;
 try{
  const next=validateAll(transform(copy(snapshot)));
  await handle.save(next);
  if(token!==generation||!handle)throw Error('CrewLedger locked while saving. Reopen to verify the saved record.');
  snapshot=next;
  db=next.business;blocked=false;
  return true;
 }finally{busy=false;}
}
async function saveBusiness(business){return mutate(s=>({...s,business}));}
async function readExpenses(){assertUnlocked();return copy(snapshot.expenses);}
async function upsertExpense(record){validateExpense(record);return mutate(s=>({...s,expenses:[...s.expenses.filter(e=>e.id!==record.id),copy(record)]}));}
async function deleteExpense(id){return mutate(s=>({...s,expenses:s.expenses.filter(e=>e.id!==id)}));}
async function replaceExpenses(expenses){return mutate(s=>({...s,expenses}));}
async function replaceAll(business,expenses){return mutate(()=>({business,expenses}));}
async function exportAll(){assertUnlocked();return copy(snapshot);}
async function createResumeTicket(password,key){
 assertUnlocked();if(busy)throw Error('Finish the current save first.');
 return handle.createResumeTicket(password,key);
}
async function resumeSession(ticket,key){
 if(handle||busy)throw Error('Security operation in progress');
 busy=true;let pending=null;
 try{
  if(localStorage.getItem(MIGRATION_MARKER)!==null || localStorage.getItem(LEGACY_KEY)!==null || (await legacyExpenses()).length){
   throw Error('Previous storage cleanup requires your password.');
  }
  pending=await root.CrewLedgerVaultStore.resume(ticket,key);
  const restored=validateAll(pending.data);
  handle=pending;snapshot=restored;pending=null;generation++;
  publish(restored);
  return true;
 }catch(e){if(pending)pending.lock();throw e;}
 finally{busy=false;}
}
async function changePassword(oldPassword,newPassword){
 assertUnlocked();if(busy)throw Error('Complete the current save first.');
 busy=true;
 try{await handle.changePassword(oldPassword,newPassword);return true;}
 finally{busy=false;}
}
root.CrewLedgerSecureBridge=Object.freeze({unlockOrMigrate,lock,saveBusiness,readExpenses,upsertExpense,deleteExpense,replaceExpenses,replaceAll,exportAll,changePassword,createResumeTicket,resumeSession,isUnlocked:()=>!!handle});
})(globalThis);
