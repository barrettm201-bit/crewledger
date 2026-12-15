"use strict";

(function(){

const settings = document.getElementById("settings");

if(!settings) return;

const BACKUP_TYPE = "crewledger_full_backup";

const BACKUP_VERSION = 1;

const REMINDER_KEY = "crewledger_last_full_backup";

const DATABASE_NAME = "crewledger_expenses";

const STORE_NAME = "expenses";

let busy = false;

let pendingBackup = null;

const panel = document.createElement("div");

panel.className = "card";

panel.innerHTML = `

<h3>Complete Business Backup</h3>

<p class="muted">

Protect your entire business with one backup
containing your records, settings and
receipt photographs.

</p>

<div class="record">

<p class="muted">Backup Status</p>

<strong id="fullBackupStatus">
Checking...
</strong>

</div>

<div class="record">

<p class="muted">Last Backup Prepared</p>

<strong id="fullBackupDate">
Never
</strong>

</div>

<div class="record">

<p class="muted">Stored Records</p>

<div id="fullBackupCounts">
Loading...
</div>

</div>

<button class="primary" id="fullBackupDownload">

DOWNLOAD COMPLETE BACKUP

</button>

<button class="secondary" id="fullBackupRestore">

RESTORE COMPLETE BACKUP

</button>

<input type="file"
id="fullBackupFile"
accept=".json,application/json"
style="display:none">

<div id="fullBackupPreview"
style="display:none">

<div class="record">

<h3>Backup Preview</h3>

<div id="fullBackupDetails"></div>

<p style="color:#f59e0b">

Restoring this backup will replace your
current business records and receipts.

</p>

<button class="danger"
id="fullBackupConfirm">

CONFIRM RESTORE

</button>

<button class="secondary"
id="fullBackupCancel">

CANCEL RESTORE

</button>

</div>

</div>

<button class="secondary"
id="fullBackupRefresh">

REFRESH BACKUP STATUS

</button>

<p class="muted" id="fullBackupMessage"></p>

<p class="muted">

Backup files contain private business
information and receipt photographs.

Store them securely.

Backups are not currently encrypted.

</p>

`;

settings.appendChild(panel);

const el = id => document.getElementById(id);

const recordTypes = [

["jobs","Production Jobs"],

["rates","Billing Rates"],

["invoices","Invoices"],

["employees","Employees"],

["laborEntries","Labor Entries"],

["laborPayments","Crew Payments"],

["vehicles","Vehicles"],

["mileageTrips","Mileage Trips"],

["equipment","Equipment"],

["equipmentHours","Equipment Hours"],

["equipmentServices","Equipment Services"]

];

function message(text){

el("fullBackupMessage").textContent = text;

}

function setBusy(value){

busy = value;

[

"fullBackupDownload",

"fullBackupRestore",

"fullBackupConfirm",

"fullBackupCancel",

"fullBackupRefresh"

].forEach(id=>{

el(id).disabled = value;

});

}

function openDatabase(){

return new Promise((resolve,reject)=>{

const request = indexedDB.open(
DATABASE_NAME,1
);

request.onupgradeneeded = ()=>{

const database = request.result;

if(!database.objectStoreNames.contains(
STORE_NAME
)){

database.createObjectStore(

STORE_NAME,

{keyPath:"id"}

);

}

};

request.onsuccess = ()=>resolve(
request.result
);

request.onerror = ()=>reject(

new Error("Unable to open receipt storage.")

);

request.onblocked = ()=>reject(

new Error("Receipt storage is blocked.")

);

});

}

async function readExpenses(){

const database = await openDatabase();

return new Promise((resolve,reject)=>{

try{

const tx = database.transaction(

STORE_NAME,"readonly"

);

const request = tx.objectStore(
STORE_NAME
).getAll();

let records = [];

request.onsuccess = ()=>{

records = request.result || [];

};

tx.oncomplete = ()=>{

database.close();

resolve(records);

};

tx.onerror = ()=>{

database.close();

reject(new Error(
"Unable to read expenses."
));

};

tx.onabort = ()=>{

database.close();

reject(new Error(
"Expense read canceled."
));

};

}catch(error){

database.close();

reject(error);

}

});

}

async function replaceExpenses(records){

const database = await openDatabase();

return new Promise((resolve,reject)=>{

let tx;

try{

tx = database.transaction(

STORE_NAME,"readwrite"

);

const store = tx.objectStore(STORE_NAME);

tx.oncomplete = ()=>{

database.close();

resolve();

};

tx.onerror = ()=>{

database.close();

reject(new Error(
"Unable to restore expense records."
));

};

tx.onabort = ()=>{

database.close();

reject(new Error(
"Expense restoration canceled."
));

};

store.clear();

records.forEach(record=>{

store.put(record);

});

}catch(error){

if(tx){

try{

tx.abort();

}catch(ignore){}

}

database.close();

reject(error);

}

});

}

function clone(value){

return JSON.parse(JSON.stringify(value));

}

function validObject(value){

return value !== null &&

typeof value === "object" &&

!Array.isArray(value);

}

function validDate(value){

if(typeof value !== "string") return false;

if(!/^\d{4}-\d{2}-\d{2}$/.test(value))
return false;

const parsed = new Date(value+"T00:00:00Z");

return !Number.isNaN(parsed.getTime()) &&

parsed.toISOString().slice(0,10) === value;

}

function validAmount(value){

return typeof value === "number" &&

Number.isSafeInteger(value) &&

value >= 0;

}

function validateRecords(records,name){

if(!Array.isArray(records)){

throw new Error(
name+" must be a list."
);

}

const ids = new Set();

records.forEach(record=>{

if(!validObject(record)){

throw new Error(
"Invalid record in "+name+"."
);

}

if(typeof record.id !== "string" &&
typeof record.id !== "number"){

throw new Error(
"Missing record ID in "+name+"."
);

}

const id = String(record.id).trim();

if(!id || ids.has(id)){

throw new Error(
"Invalid or duplicate ID in "+name+"."
);

}

ids.add(id);

});

}

function validateBackup(data){

if(!validObject(data)){

throw new Error("Invalid backup file.");

}

if(data.type !== BACKUP_TYPE){

throw new Error(

"This is not a complete CrewLedger backup. "+
"Use the original restore options for older backups."

);

}

if(data.version !== BACKUP_VERSION){

throw new Error(
"Unsupported backup version."
);

}

if(!validObject(data.business)){

throw new Error(
"Business records are missing."
);

}

if(!validObject(data.business.settings)){

throw new Error(
"Business settings are missing."
);

}

if(!Array.isArray(data.business.jobs) ||

!Array.isArray(data.business.rates)){

throw new Error(
"Required production records are missing."
);

}

recordTypes.forEach(([key,name])=>{

if(data.business[key] !== undefined){

validateRecords(data.business[key],name);

}

});

validateRecords(data.expenses,"Expenses");

data.expenses.forEach(record=>{

if(!validDate(record.date)){

throw new Error("Invalid expense date.");

}

if(!validAmount(record.amount)){

throw new Error("Invalid expense amount.");

}

if(typeof record.vendor !== "string" ||

typeof record.category !== "string"){

throw new Error("Invalid expense details.");

}

if(record.photo !== undefined &&

record.photo !== null &&

record.photo !== ""){

if(typeof record.photo !== "string" ||

!/^data:image\/jpeg;base64,[A-Za-z0-9+/=\s]+$/i

.test(record.photo)){

throw new Error(
"Invalid receipt photograph."
);

}

}

});

const normalized = normalize(
clone(data.business)
);

if(!validObject(normalized) ||

!Array.isArray(normalized.jobs) ||

!Array.isArray(normalized.rates)){

throw new Error(
"Business record validation failed."
);

}

recordTypes.forEach(([key,name])=>{

if(Array.isArray(data.business[key])){

if(!Array.isArray(normalized[key]) ||

normalized[key].length !==
data.business[key].length){

throw new Error(
"Validation changed "+name+" unexpectedly."
);

}

}

});

return {

type:BACKUP_TYPE,

version:BACKUP_VERSION,

createdAt:data.createdAt || "",

business:normalized,

expenses:clone(data.expenses)

};

}

function counts(business,expenses){

const result = recordTypes.map(
([key,name])=>[

name,

Array.isArray(business[key])?
business[key].length:0

]);

result.push([

"Expenses",expenses.length

]);

result.push([

"Receipt Photographs",

expenses.filter(r=>Boolean(r.photo)).length

]);

return result;

}

function countHTML(business,expenses){

return counts(business,expenses)

.map(([name,count])=>`

<div class="row">

<span>${esc(name)}</span>

<strong>${count}</strong>

</div>

`).join("");

}

function updateReminder(){

let last = null;

try{

last = localStorage.getItem(
REMINDER_KEY
);

}catch(error){}

const status = el("fullBackupStatus");

if(!last){

status.textContent = "Backup recommended";

status.style.color = "#f59e0b";

el("fullBackupDate").textContent = "Never";

return;

}

const previous = new Date(last);

if(Number.isNaN(previous.getTime())){

status.textContent = "Backup recommended";

status.style.color = "#f59e0b";

return;

}

el("fullBackupDate").textContent =

previous.toLocaleString();

const age = Math.floor(

(Date.now()-previous.getTime()) /

86400000

);

if(age >= 7 || age < 0){

status.textContent = "New backup recommended";

status.style.color = "#f59e0b";

}else{

status.textContent = "Recently prepared";

status.style.color = "#22c55e";

}

}

async function refreshStatus(){

updateReminder();

try{

const expenses = await readExpenses();

el("fullBackupCounts").innerHTML =

countHTML(db,expenses);

}catch(error){

el("fullBackupCounts").textContent =

"Unable to read all stored records.";

}

}

async function makeBackup(){

const business = clone(db);

const expenses = await readExpenses();

return validateBackup({

type:BACKUP_TYPE,

version:BACKUP_VERSION,

createdAt:new Date().toISOString(),

business,

expenses

});

}

function downloadBackup(data,prefix){

const filename =

"crewledger-"+prefix+"-"+

date()+"-"+Date.now()+".json";

download(

filename,

JSON.stringify(data),

"application/json"

);

return filename;

}

el("fullBackupDownload").onclick = async()=>{

if(busy) return;

setBusy(true);

message("Preparing complete backup...");

try{

const data = await makeBackup();

const filename = downloadBackup(

data,"complete-backup"

);

try{

localStorage.setItem(

REMINDER_KEY,

new Date().toISOString()

);

}catch(error){}

message(

"Backup prepared: "+filename+

". Verify that the file appears in your Downloads folder."

);

await refreshStatus();

}catch(error){

message(

"Backup failed: "+error.message

);

}finally{

setBusy(false);

}

};

el("fullBackupRestore").onclick = ()=>{

if(busy) return;

el("fullBackupFile").value = "";

el("fullBackupFile").click();

};

el("fullBackupFile").onchange = async event=>{

const file = event.target.files[0];

if(!file || busy) return;

setBusy(true);

pendingBackup = null;

el("fullBackupPreview").style.display = "none";

message("Validating selected backup...");

try{

if(file.size > 100*1024*1024){

throw new Error(

"This backup exceeds the current 100 MB "+
"mobile restore limit."

);

}

const text = await file.text();

const data = validateBackup(
JSON.parse(text)
);

pendingBackup = data;

const businessName =

data.business.settings.businessName ||

"Unnamed Business";

const created = new Date(data.createdAt);

const createdText =

Number.isNaN(created.getTime())?

"Unknown":created.toLocaleString();

el("fullBackupDetails").innerHTML = `

<p><strong>${esc(businessName)}</strong></p>

<p>Created: ${esc(createdText)}</p>

${countHTML(data.business,data.expenses)}

`;

el("fullBackupPreview").style.display = "";

message(

"Backup passed initial validation. "+
"Review the records before restoring."

);

}catch(error){

pendingBackup = null;

message(

"Backup rejected: "+error.message

);

}finally{

setBusy(false);

}

};

el("fullBackupCancel").onclick = ()=>{

pendingBackup = null;

el("fullBackupPreview").style.display = "none";

el("fullBackupFile").value = "";

message("Restoration canceled.");

};

el("fullBackupConfirm").onclick = async()=>{

if(busy || !pendingBackup) return;

const confirmed = confirm(

"Replace all current business records "+
"and receipt photographs with this backup?\n\n"+
"An emergency backup will be prepared first."

);

if(!confirmed) return;

setBusy(true);

message("Preparing emergency recovery backup...");

let original = null;

let businessChanged = false;

let expensesChanged = false;

try{

original = await makeBackup();

const filename = downloadBackup(

original,"before-restore"

);

const proceed = confirm(

"Emergency backup prepared:\n\n"+

filename+

"\n\nVerify that this file has downloaded. "+
"Press OK only when you are ready to restore."

);

if(!proceed){

message("Restoration canceled.");

return;

}

message("Restoring business records...");

if(!save(clone(pendingBackup.business))){

throw new Error(

"Unable to save restored business records."

);

}

businessChanged = true;

message("Restoring receipt photographs...");

await replaceExpenses(

clone(pendingBackup.expenses)

);

expensesChanged = true;

pendingBackup = null;

el("fullBackupPreview").style.display = "none";

message(

"Restoration completed. Reopening CrewLedger..."

);

alert(

"Complete backup restored successfully."

);

window.location.reload();

}catch(error){

let rollbackOK = true;

if(original && businessChanged){

try{

if(!save(clone(original.business))){

rollbackOK = false;

}

}catch(rollbackError){

rollbackOK = false;

}

}

if(original && expensesChanged){

try{

await replaceExpenses(

clone(original.expenses)

);

}catch(rollbackError){

rollbackOK = false;

}

}

if(rollbackOK){

message(

"Restoration failed. Previous records "+
"were retained or recovered. "+error.message

);

}else{

message(

"Recovery could not be completed. "+
"Keep the emergency backup and do not "+
"add new records until recovery is resolved."

);

alert(

"Recovery requires attention. "+
"Do not delete your emergency backup."

);

}

}finally{

setBusy(false);

await refreshStatus();

}

};

el("fullBackupRefresh").onclick = refreshStatus;

document.querySelectorAll("#settings p")

.forEach(p=>{

if(p.textContent.includes("Version 1.0.0")){

p.textContent = "Version 1.1.0";

}

});

const securePanel = document.createElement("div");

securePanel.className = "card";

securePanel.innerHTML = `

<h3>Encrypted Business Backup</h3>

<p class="muted">
Protect your backup using password-based
AES-256 encryption.
</p>

<label>Backup Passphrase</label>

<input id="securePass"
type="password"
autocomplete="new-password"
maxlength="256">

<label>Confirm Passphrase (new backup only)</label>

<input id="secureConfirm"
type="password"
autocomplete="new-password"
maxlength="256">

<p class="muted">
Choose a strong passphrase of at least
16 characters. Store it somewhere safe.
Lost passphrases cannot be recovered.
</p>

<button class="primary" type="button"
id="secureDownload">

DOWNLOAD ENCRYPTED BACKUP

</button>

<hr>

<h3>Verify or Restore Backup</h3>

<label>Select encrypted backup</label>

<input id="secureFile" type="file"
accept=".clbackup,application/octet-stream">

<button class="secondary" type="button"
id="secureVerify"
style="width:100%;margin-top:12px">

VERIFY ENCRYPTED BACKUP

</button>

<button class="primary" type="button"
id="secureRestore">

RESTORE ENCRYPTED BACKUP

</button>

<p id="secureStatus"
style="white-space:pre-wrap"
class="muted"></p>

<p class="muted">
Encrypted backups protect exported records.
Live application storage is not yet encrypted.
</p>

`;

settings.appendChild(securePanel);

const SECURE_MAGIC = new TextEncoder()
.encode("CLBK0001");

const SECURE_LIMIT = 32 * 1024 * 1024;

function secureMessage(value,error=false){

el("secureStatus").textContent = value;

el("secureStatus").style.color =
error ? "#fb923c" : "#4ade80";

}

async function secureKey(password,salt){

const material = await crypto.subtle.importKey(

"raw",

new TextEncoder().encode(password),

"PBKDF2",

false,

["deriveKey"]

);

return crypto.subtle.deriveKey(

{

name:"PBKDF2",

salt,

iterations:600000,

hash:"SHA-256"

},

material,

{

name:"AES-GCM",

length:256

},

false,

["encrypt","decrypt"]

);

}

async function secureEncrypt(data,password){

const plain = new TextEncoder()
.encode(JSON.stringify(data));

try{

if(plain.length > SECURE_LIMIT){

throw Error(
"Backup exceeds the 32 MB encrypted backup limit."
);

}

const header = new Uint8Array(36);

header.set(SECURE_MAGIC,0);

header.set(

crypto.getRandomValues(
new Uint8Array(16)
),8

);

header.set(

crypto.getRandomValues(
new Uint8Array(12)
),24

);

const key = await secureKey(

password,

header.slice(8,24)

);

const cipher = await crypto.subtle.encrypt(

{

name:"AES-GCM",

iv:header.slice(24,36),

additionalData:header,

tagLength:128

},

key,

plain

);

return new Blob(

[header,cipher],

{type:"application/octet-stream"}

);

}finally{

plain.fill(0);

}

}

async function secureDecrypt(file,password){

if(!file ||
file.size < 52 ||
file.size > SECURE_LIMIT+52){

throw Error(
"Invalid encrypted backup size."
);

}

const bytes = new Uint8Array(
await file.arrayBuffer()
);

const header = bytes.slice(0,36);

if(!SECURE_MAGIC.every(
(b,i)=>header[i]===b
)){

throw Error(
"Unsupported encrypted backup format."
);

}

const key = await secureKey(

password,

header.slice(8,24)

);

let plain;

try{

plain = new Uint8Array(

await crypto.subtle.decrypt(

{

name:"AES-GCM",

iv:header.slice(24,36),

additionalData:header,

tagLength:128

},

key,

bytes.subarray(36)

)

);

}catch(error){

throw Error(
"Incorrect passphrase or damaged backup."
);

}

try{

return validateBackup(

JSON.parse(

new TextDecoder(
"utf-8",{fatal:true}
).decode(plain)

)

);

}finally{

plain.fill(0);

}

}

function secureDownloadFile(blob,prefix){

const filename =

"crewledger-"+prefix+"-"+

date()+"-"+Date.now()+".clbackup";

const url = URL.createObjectURL(blob);

const link = document.createElement("a");

link.href = url;

link.download = filename;

document.body.appendChild(link);

link.click();

link.remove();

setTimeout(
()=>URL.revokeObjectURL(url),
60000
);

return filename;

}

function secureSummary(data){

const businessName =
data.business.settings.businessName ||
"Unnamed Business";

return businessName+"\n\n"+

counts(data.business,data.expenses)

.map(([name,value])=>

name+": "+value

).join("\n");

}

async function secureAction(action){

if(busy)return;

if(!window.isSecureContext ||
!window.crypto ||
!crypto.subtle){

secureMessage(
"Secure encryption is unavailable.",
true
);

return;

}

setBusy(true);

[
"secureDownload",
"secureVerify",
"secureRestore"
].forEach(id=>{

el(id).disabled = true;

});

try{

await action();

}catch(error){

secureMessage(

error.message ||
"Secure backup operation failed.",

true

);

}finally{

el("securePass").value = "";

el("secureConfirm").value = "";

[
"secureDownload",
"secureVerify",
"secureRestore"
].forEach(id=>{

el(id).disabled = false;

});

setBusy(false);

}

}

function getSecurePassword(){

const password = el("securePass").value;

if(!password){

throw Error("Enter your backup passphrase.");

}

return password;

}

el("secureDownload").onclick = ()=>{

secureAction(async()=>{

if(blocked){

throw Error(
"Existing business records could not be loaded."
);

}

const password = getSecurePassword();

if(password.length < 16){

throw Error(
"Use a passphrase of at least 16 characters."
);

}

if(password !== el("secureConfirm").value){

throw Error(
"Passphrases do not match."
);

}

secureMessage(
"Preparing encrypted backup..."
);

const snapshot = await makeBackup();

const encrypted = await secureEncrypt(

snapshot,password

);

const filename = secureDownloadFile(

encrypted,"encrypted-backup"

);

secureMessage(

"Encrypted backup prepared:\n"+

filename+

"\n\nVerify the downloaded file using "+
"Verify Encrypted Backup."

);

});

};

el("secureVerify").onclick = ()=>{

secureAction(async()=>{

const password = getSecurePassword();

const file = el("secureFile").files[0];

if(!file){

throw Error(
"Select an encrypted backup file."
);

}

secureMessage(
"Verifying encrypted backup..."
);

const data = await secureDecrypt(

file,password

);

secureMessage(

"Backup successfully decrypted and "+
"passed record validation.\n\n"+

secureSummary(data)+

"\n\nNo existing records were changed."

);

});

};

el("secureRestore").onclick = ()=>{

secureAction(async()=>{

if(blocked){

throw Error(
"Current records require recovery before restoration."
);

}

const password = getSecurePassword();

const file = el("secureFile").files[0];

if(!file){

throw Error(
"Select an encrypted backup file."
);

}

secureMessage(
"Decrypting and validating backup..."
);

const restored = await secureDecrypt(

file,password

);

if(!confirm(

"Restore the following business records?\n\n"+

secureSummary(restored)+

"\n\nThis will replace current records."

)){

secureMessage("Restoration canceled.");

return;

}

const original = await makeBackup();

secureMessage(
"Preparing encrypted emergency backup..."
);

const emergency = await secureEncrypt(

original,password

);

const filename = secureDownloadFile(

emergency,"encrypted-before-restore"

);

if(!confirm(

"Emergency backup prepared:\n\n"+

filename+

"\n\nVerify that it downloaded successfully. "+
"It uses the passphrase you just entered.\n\n"+
"Continue with restoration?"

)){

secureMessage("Restoration canceled.");

return;

}

let businessChanged = false;

try{

secureMessage(
"Restoring encrypted business records..."
);

if(!save(clone(restored.business))){

throw Error(
"Unable to save restored business records."
);

}

businessChanged = true;

await replaceExpenses(
clone(restored.expenses)
);

}catch(error){

if(businessChanged){

let recovered = false;

try{

recovered = save(
clone(original.business)
);

}catch(ignore){}

if(!recovered){

throw Error(

"Automatic recovery failed. "+
"Keep your encrypted emergency backup "+
"and stop entering new records."

);

}

}

throw Error(

"Restoration failed. "+
"Previous records were retained or recovered."

);

}

secureMessage(
"Encrypted backup restored successfully."
);

alert(
"Restoration completed successfully."
);

window.location.reload();

});

};

document.querySelectorAll("#settings p")

.forEach(p=>{

if(p.textContent.trim()==="Version 1.1.0"){

p.textContent="Version 1.3.0";

}

});

refreshStatus();

})();
