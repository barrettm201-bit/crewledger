"use strict";

(function(){

const settings = document.getElementById("settings");

if(!settings) return;

const LOCK_KEY = "crewledger_app_lock_v1";

const ATTEMPT_KEY = "crewledger_lock_attempts_v1";

const IDLE_LIMIT = 5 * 60 * 1000;

let locked = false;

let busy = false;

let lastActivity = Date.now();

let hiddenAt = 0;

let configuration = null;

let configurationError = false;

function toHex(bytes){

return Array.from(bytes)

.map(b=>b.toString(16).padStart(2,"0"))

.join("");

}

function fromHex(value){

return Uint8Array.from(

value.match(/.{2}/g),

v=>parseInt(v,16)

);

}

function readConfiguration(){

const raw = localStorage.getItem(LOCK_KEY);

if(!raw) return null;

const value = JSON.parse(raw);

if(

value.version !== 1 ||

!/^[a-f0-9]{32}$/.test(value.salt) ||

!/^[a-f0-9]{64}$/.test(value.hash)

){

throw Error("Invalid lock configuration.");

}

return value;

}

try{

configuration = readConfiguration();

}catch(error){

configurationError = true;

}

async function derivePassword(password,salt){

const material = await crypto.subtle.importKey(

"raw",

new TextEncoder().encode(password),

"PBKDF2",

false,

["deriveBits"]

);

const result = await crypto.subtle.deriveBits(

{

name:"PBKDF2",

salt:fromHex(salt),

iterations:600000,

hash:"SHA-256"

},

material,

256

);

return toHex(new Uint8Array(result));

}

function equalHash(a,b){

if(a.length !== b.length) return false;

let difference = 0;

for(let i=0;i<a.length;i++){

difference |=

a.charCodeAt(i)^b.charCodeAt(i);

}

return difference === 0;

}

async function verifyPassword(password){

if(!configuration) return false;

const hash = await derivePassword(

password,

configuration.salt

);

return equalHash(hash,configuration.hash);

}

async function storePassword(password){

const salt = toHex(

crypto.getRandomValues(

new Uint8Array(16)

)

);

const hash = await derivePassword(

password,salt

);

const next = {

version:1,

salt,

hash

};

localStorage.setItem(

LOCK_KEY,

JSON.stringify(next)

);

configuration = next;

}

function readAttempts(){

try{

const data = JSON.parse(

localStorage.getItem(ATTEMPT_KEY)||"{}"

);

return {

count:Math.max(

0,Math.min(100,Number(data.count)||0)

),

until:Number(data.until)||0

};

}catch(error){

return {count:0,until:0};

}

}

function remainingDelay(){

return Math.max(

0,

Math.ceil(

(readAttempts().until-Date.now())/1000

)

);

}

function recordFailure(){

const data = readAttempts();

data.count++;

let delay = 0;

if(data.count >= 5){

delay = Math.min(

300,

30*Math.pow(2,data.count-5)

);

}

data.until = Date.now()+delay*1000;

localStorage.setItem(

ATTEMPT_KEY,

JSON.stringify(data)

);

return delay;

}

function clearAttempts(){

localStorage.removeItem(ATTEMPT_KEY);

}

const panel = document.createElement("div");

panel.className = "card";

panel.innerHTML = `

<h3>Application Security</h3>

<div class="record">

<p class="muted">Security Status</p>

<strong id="clSecurityStatus">

Checking...

</strong>

</div>

<div class="record">

<p class="muted">Automatic Lock</p>

<strong>5 minutes of inactivity</strong>
<p class="muted">An active tab can refresh without another password. Manual Lock, inactivity, or closing the tab ends the remembered unlock session.</p>

</div>

<div id="clSecuritySetup">

<label>Create Password</label>

<input id="clNewPassword"

type="password"

autocomplete="new-password"

maxlength="256">

<label>Confirm Password</label>

<input id="clConfirmPassword"

type="password"

autocomplete="new-password"

maxlength="256">

<p class="muted">

Use at least 12 characters.

Keep your password somewhere secure.

</p>

<button class="primary"

id="clEnableSecurity">

ENABLE APPLICATION LOCK

</button>

</div>

<div id="clSecurityControls"

style="display:none">

<button class="primary"

id="clLockNow">

LOCK RIDGE PILLAR FIELD

</button>

<button class="secondary"

id="clChangeToggle">

CHANGE PASSWORD

</button>

<div id="clChangePanel"

style="display:none">

<label>Current Password</label>

<input id="clCurrentPassword"

type="password"

autocomplete="current-password"

maxlength="256">

<label>New Password</label>

<input id="clChangedPassword"

type="password"

autocomplete="new-password"

maxlength="256">

<label>Confirm New Password</label>

<input id="clChangedConfirm"

type="password"

autocomplete="new-password"

maxlength="256">

<button class="primary"

id="clSavePassword">

SAVE NEW PASSWORD

</button>

</div>

</div>

<p id="clSecurityMessage"

class="muted"></p>

<p class="muted">

Application locking protects access to the app.

Keep your password and a verified encrypted backup safe.

</p>

`;

settings.appendChild(panel);

const el = id => document.getElementById(id);

const overlay = document.createElement("div");

overlay.id = "clLockOverlay";

overlay.style.cssText = `

position:fixed;

inset:0;

z-index:2147483647;

background:#0d1724;

color:#ffffff;

display:none;

align-items:center;

justify-content:center;

overflow:auto;

padding:24px;

box-sizing:border-box;

`;

overlay.innerHTML = `

<div style="

width:100%;

max-width:420px;

text-align:center;

">

<svg width="80" height="80"

viewBox="0 0 24 24"

fill="none"

stroke="#f59e0b"

stroke-width="1.5"

stroke-linecap="round"

stroke-linejoin="round">

<rect x="4" y="10"

width="16" height="12"

rx="2"/>

<path d="M8 10V6a4 4 0 0 1 8 0v4"/>

<circle cx="12" cy="15" r="1"/>

<path d="M12 16v2"/>

</svg>

<h1 style="

color:#f59e0b;

letter-spacing:2px;

margin:20px 0 6px;

">

RIDGE PILLAR FIELD

</h1>

<p style="color:#94a3b8">

Built for Work. Engineered for Business.

</p>

<div style="

background:#192a3e;

padding:24px;

border-radius:16px;

margin-top:28px;

">

<h2>Application Locked</h2>

<p style="color:#94a3b8">

Enter your password to access

your business records.

</p>

<input id="clUnlockPassword"

type="password"

autocomplete="current-password"

maxlength="256"

placeholder="Enter password"

style="

width:100%;

box-sizing:border-box;

padding:15px;

margin:15px 0;

background:#0d1724;

color:white;

border:1px solid #475569;

border-radius:10px;

font-size:16px;

">

<button id="clUnlockButton"

style="

width:100%;

padding:15px;

background:#f59e0b;

color:#0d1724;

border:0;

border-radius:10px;

font-size:16px;

font-weight:bold;

">

UNLOCK RIDGE PILLAR FIELD

</button>

<p id="clUnlockMessage"

style="

color:#fbbf24;

white-space:pre-wrap;

"></p>

</div>

<p style="

font-size:13px;

color:#94a3b8;

margin-top:24px;

">

Offline access available.

</p>

</div>

`;

document.body.appendChild(overlay);

const hiddenElements = new Map();

let previousOverflow = "";

function securityMessage(text){

el("clSecurityMessage").textContent = text;

}

function unlockMessage(text){

el("clUnlockMessage").textContent = text;

}

function clearFields(){

[

"clNewPassword",

"clConfirmPassword",

"clCurrentPassword",

"clChangedPassword",

"clChangedConfirm",

"clUnlockPassword"

].forEach(id=>{

el(id).value = "";

});

}

function refreshSecurity(){

const status = el("clSecurityStatus");

if(configurationError){

status.textContent =

"Security configuration requires recovery";

status.style.color = "#ef4444";

el("clSecuritySetup").style.display = "none";

el("clSecurityControls").style.display = "none";

return;

}

status.textContent = configuration ?

"Application lock enabled":

"Application lock not enabled";

status.style.color = configuration ?

"#22c55e":"#f59e0b";

el("clSecuritySetup").style.display =

configuration?"none":"";

el("clSecurityControls").style.display =

configuration?"":"none";

}

function concealContent(){

Array.from(document.body.children)

.forEach(node=>{

if(node===overlay) return;

if(["SCRIPT","STYLE","LINK"].includes(

node.tagName

)) return;

if(hiddenElements.has(node)) return;

hiddenElements.set(node,{

display:node.style.display,

inert:node.inert

});

node.inert = true;

node.style.display = "none";

});

}

function lockApp(forgetSession=true){

if(locked ||

(!configuration && !configurationError)){

return;

}

locked = true;

clearFields();

el("clChangePanel").style.display = "none";

securityMessage("");

previousOverflow = document.body.style.overflow;

document.body.style.overflow = "hidden";

concealContent();

overlay.style.display = "flex";

CrewLedgerSecureBridge.lock();
if(forgetSession) RidgePillarTabSession.forget();

unlockMessage(

configurationError ?

"Lock configuration is damaged. "+
"Keep your backups and contact support.":

""

);

el("clUnlockButton").disabled =

configurationError;

el("clUnlockPassword").disabled =

configurationError;

}

function unlockApp(){

hiddenElements.forEach((state,node)=>{

node.style.display = state.display;

node.inert = state.inert;

});

hiddenElements.clear();

overlay.style.display = "none";

document.body.style.overflow =

previousOverflow;

locked = false;

lastActivity = Date.now();
RidgePillarTabSession.touch(true);

hiddenAt = 0;

clearFields();

unlockMessage("");

}

new MutationObserver(()=>{

if(locked) concealContent();

}).observe(document.body,{

childList:true

});

async function enableSecurity(){

if(busy || configuration || configurationError){

return;

}

const password = el("clNewPassword").value;

const confirmation = el("clConfirmPassword").value;

if(password.length < 12){

securityMessage(

"Use a password of at least 12 characters."

);

return;

}

if(password !== confirmation){

securityMessage("Passwords do not match.");

return;

}

if(!window.isSecureContext ||

!window.crypto ||

!crypto.subtle){

securityMessage(

"Secure password protection is unavailable."

);

return;

}

busy = true;

el("clEnableSecurity").disabled = true;

try{

securityMessage("Setting up application lock...");

await storePassword(password);

clearAttempts();

clearFields();

refreshSecurity();

lockApp();

}catch(error){

securityMessage(

"Unable to enable security: "+error.message

);

}finally{

busy = false;

el("clEnableSecurity").disabled = false;

}

}

async function attemptUnlock(){

if(busy || !locked ||

configurationError || !configuration){

return;

}

const wait = remainingDelay();

if(wait > 0){

unlockMessage(

"Too many attempts. Try again in "+

wait+" seconds."

);

return;

}

const password = el("clUnlockPassword").value;

if(!password){

unlockMessage("Enter your password.");

return;

}

busy = true;

el("clUnlockButton").disabled = true;

try{

unlockMessage("Verifying password...");

// Existing v1.5 vaults authenticate with the encrypted vault itself.
// This also recovers from a power loss between rewrapping the vault key
// and updating the old v1.4 local password verifier.
const vaultExists=await CrewLedgerVaultStore.exists();
const legacyVerified=await verifyPassword(password);
if(vaultExists || legacyVerified){
 unlockMessage("Opening encrypted records...");
 try{
  await CrewLedgerSecureBridge.unlockOrMigrate(password);
 }catch(openError){
  if(openError.name==="OperationError" ||
     /Password must contain/.test(openError.message)){
   const delay=recordFailure();
   el("clUnlockPassword").value="";
   unlockMessage(delay?
     "Incorrect password. Try again in "+delay+" seconds.":
     "Incorrect password. Please try again.");
   return;
  }
  throw openError;
 }
 if(!legacyVerified){
  // Vault decryption succeeded; reconcile the previous local verifier.
  await storePassword(password);
 }
 clearAttempts();
 // Authentication already succeeded. Failure to create a refresh ticket
 // must never block ordinary password-based access.
 let resumeWarning='';
 try{await RidgePillarTabSession.issue(password);}
 catch(e){resumeWarning='Refresh sign-in unavailable on this device; password will be requested next time.';}
 unlockApp();
 if(resumeWarning)securityMessage(resumeWarning);
}else{
 const delay=recordFailure();
 el("clUnlockPassword").value="";
 unlockMessage(delay?
  "Incorrect password. Try again in "+delay+" seconds.":
  "Incorrect password. Please try again.");
}

}catch(error){

unlockMessage("Cannot open vault: "+error.message);

}finally{

busy = false;

el("clUnlockButton").disabled = false;

}

}

async function changePassword(){

if(busy || locked || !configuration) return;

const wait = remainingDelay();

if(wait > 0){

securityMessage(

"Try again in "+wait+" seconds."

);

return;

}

const current = el("clCurrentPassword").value;

const password = el("clChangedPassword").value;

const confirmation = el("clChangedConfirm").value;

if(password.length < 12){

securityMessage(

"Use at least 12 characters."

);

return;

}

if(password !== confirmation){

securityMessage(

"New passwords do not match."

);

return;

}

busy = true;

el("clSavePassword").disabled = true;

try{

if(!await verifyPassword(current)){

const delay = recordFailure();

securityMessage(

"Current password is incorrect."+

(delay?" Wait "+delay+" seconds.":"")

);

return;

}

if(locked){

securityMessage("Unlock and try again.");

return;

}

// Change the wrapping password before changing the local lock verifier.
await CrewLedgerSecureBridge.changePassword(current,password);
try{
 await storePassword(password);
}catch(error){
 await CrewLedgerSecureBridge.changePassword(password,current);
 throw error;
}

clearAttempts();

// Old tab tickets must not survive a password change.
RidgePillarTabSession.forget();
try{await RidgePillarTabSession.issue(password);}catch(e){
 securityMessage('Password changed. Refresh sign-in is unavailable until the next password unlock.');
}

clearFields();

el("clChangePanel").style.display = "none";

securityMessage(

"Password changed successfully."

);

lastActivity = Date.now();

}catch(error){

securityMessage(

"Unable to change password."

);

}finally{

busy = false;

el("clSavePassword").disabled = false;

}

}

el("clEnableSecurity").onclick = enableSecurity;

el("clLockNow").onclick = lockApp;

el("clUnlockButton").onclick = attemptUnlock;

el("clSavePassword").onclick = changePassword;

el("clChangeToggle").onclick = ()=>{

const target = el("clChangePanel");

target.style.display =

target.style.display==="none"?"":"none";

};

el("clUnlockPassword").addEventListener(

"keydown",event=>{

if(event.key==="Enter"){

event.preventDefault();

attemptUnlock();

}

}

);

function checkIdle(){

if(configuration && !locked &&

Date.now()-lastActivity >= IDLE_LIMIT){

lockApp();

}

}

function activity(){

if(!locked){

checkIdle();

if(!locked){

lastActivity = Date.now();
RidgePillarTabSession.touch();

}

}

}

[

"pointerdown",

"keydown",

"touchstart",

"scroll"

].forEach(name=>{

document.addEventListener(

name,activity,

{passive:true,capture:true}

);

});

document.addEventListener(

"visibilitychange",()=>{

if(document.hidden){

hiddenAt = Date.now();

}else{

if(hiddenAt &&

Date.now()-hiddenAt >= IDLE_LIMIT){

lockApp();

}

checkIdle();

hiddenAt = 0;

}

}

);

window.addEventListener("pageshow",checkIdle);

setInterval(checkIdle,1000);

document.querySelectorAll("#settings p")

.forEach(p=>{

if(/^Version 1\.[1234]\.\d+$/.test(

p.textContent.trim()

)){

p.textContent = "Version 1.5.3";

}

});

refreshSecurity();

if(configuration || configurationError){
 lockApp(false); // Startup must not destroy a valid tab ticket.
 if(configuration && !configurationError){
  busy=true;
  el('clUnlockButton').disabled=true;
  unlockMessage('Checking current tab session...');
  RidgePillarTabSession.restore().then(success=>{
   if(success){unlockApp();}
   else{unlockMessage('');}
  }).catch(()=>{unlockMessage('');}).finally(()=>{
   busy=false;
   el('clUnlockButton').disabled=false;
  });
 }
}

})();
