"use strict";

(function(){

let installPrompt = null;

let registration = null;

let updateWorker = null;

const settings = document.getElementById("settings");

if(!settings) return;

const panel = document.createElement("div");

panel.className = "card";

panel.innerHTML = `

<h3>Mobile Application</h3>

<div class="record">

<p class="muted">Connection Status</p>

<strong id="pwaConnection">
Checking...
</strong>

</div>

<div class="record">

<p class="muted">Installation Status</p>

<strong id="pwaInstalled">
Checking...
</strong>

</div>

<div class="record">

<p class="muted">Offline Availability</p>

<strong id="pwaOffline">
Preparing...
</strong>

</div>

<button class="primary" id="pwaInstall">
INSTALL RIDGE PILLAR FIELD
</button>

<button class="secondary" id="pwaCheckUpdate">
CHECK FOR APP UPDATES
</button>

<button class="primary"
id="pwaApplyUpdate"
style="display:none">
INSTALL AVAILABLE UPDATE
</button>

<p class="muted" id="pwaMessage">

Install Ridge Pillar Field directly on your
phone for quick access.

</p>

<p class="muted">

Offline access requires an initial
successful online setup.

Receipt scanning may require internet.

Keep regular backups of your records.

</p>

`;

settings.appendChild(panel);

const el = id => document.getElementById(id);

function message(text){

el("pwaMessage").textContent = text;

}

function standalone(){

return window.matchMedia(
"(display-mode: standalone)"
).matches || navigator.standalone === true;

}

function updateStatus(){

el("pwaConnection").textContent =
navigator.onLine ? "Online" : "Offline";

el("pwaConnection").style.color =
navigator.onLine ? "#22c55e" : "#f59e0b";

el("pwaInstalled").textContent =
standalone() ?
"Installed app mode" :
"Browser mode";

el("pwaInstall").style.display =
standalone() ? "none" : "";

}

window.addEventListener("online",updateStatus);

window.addEventListener("offline",updateStatus);

window.addEventListener(
"beforeinstallprompt",event=>{

event.preventDefault();

installPrompt = event;

message("Ridge Pillar Field is ready to install.");

});

window.addEventListener("appinstalled",()=>{

installPrompt = null;

updateStatus();

message("Ridge Pillar Field installation completed.");

});

el("pwaInstall").onclick = async()=>{

if(standalone()){

message("Ridge Pillar Field is already installed.");

return;

}

if(installPrompt){

try{

await installPrompt.prompt();

const result = await installPrompt.userChoice;

installPrompt = null;

if(result.outcome === "accepted"){

message("Installation accepted.");

}else{

message("Installation canceled.");

}

}catch(error){

message("Use your browser menu to install Ridge Pillar Field.");

}

return;

}

alert(

"Android Chrome:\n\n"+
"Open the three-dot browser menu and choose "+
"Install app or Add to Home screen.\n\n"+
"iPhone Safari:\n\n"+
"Tap Share, then Add to Home Screen."

);

};

function availableUpdate(worker){

updateWorker = worker;

el("pwaApplyUpdate").style.display = "";

message(

"A new version is available. Save any "+
"unfinished entries before installing."

);

}

function monitorWorker(worker){

if(!worker) return;

worker.addEventListener("statechange",()=>{

if(worker.state === "installed"){

if(navigator.serviceWorker.controller){

availableUpdate(worker);

}else{

el("pwaOffline").textContent =
"Core files downloaded";

message(

"Offline files downloaded. "+
"Reopen the app to finish setup."

);

}

}

if(worker.state === "redundant"){

message(

"Offline installation could not complete. "+
"Reconnect and check for updates."

);

}

});

}

async function verifyOffline(){

try{

  const cache = await caches.open(
"crewledger-app-1.5.3"
);

const files = [

"./index.html",
"./manifest.json",
"./ridge-pillar-logo.png",
"./ridge-pillar-app-icon-v2.png",
"./ridge-pillar-maskable-v2.png",
"./invoices.js",
"./expenses.js",
"./scanner.js",
"./labor.js",
"./mileage.js",
"./equipment.js",
"./tax.js",
"./pwa.js",
"./backup.js",
"./offline-ocr.js",
"./security.js",
"./vault.js",
"./vault-store.js",
"./secure-bridge.js",
"./session-resume.js"

];

const results = await Promise.all(

files.map(path => cache.match(path))

);

const ready =

results.every(Boolean) &&

Boolean(navigator.serviceWorker.controller);

el("pwaOffline").textContent = ready ?

"Core application ready offline" :

"Setup not yet complete";

el("pwaOffline").style.color = ready ?

"#22c55e" : "#f59e0b";

}catch(error){

el("pwaOffline").textContent =
"Offline status unavailable";

}

}

let applyingUpdate = false;

el("pwaApplyUpdate").onclick = ()=>{

if(!updateWorker) return;

const confirmed = confirm(

"Install the available update now? "+
"Save all unfinished entries first."

);

if(!confirmed) return;

applyingUpdate = true;

updateWorker.postMessage({

type:"SKIP_WAITING"

});

};

el("pwaCheckUpdate").onclick = async()=>{

if(!navigator.onLine){

message("Connect to the internet to check for updates.");

return;

}

if(!registration){

message("App registration is not ready.");

return;

}

try{

message("Checking for updates...");

await registration.update();

if(registration.waiting){

availableUpdate(registration.waiting);

}else if(registration.installing){

message("Downloading application files...");

}else{

message("No pending update found.");

}

await verifyOffline();

}catch(error){

message("Unable to check for updates.");

}

};

async function initialize(){

updateStatus();

if(!("serviceWorker" in navigator)){

el("pwaOffline").textContent =
"Not supported by this browser";

return;

}

navigator.serviceWorker.addEventListener(

"controllerchange",()=>{

if(applyingUpdate){

window.location.reload();

}else{

verifyOffline();

}

}

);

try{

registration = await navigator.serviceWorker.register(

"./sw.js",

{
scope:"./",
updateViaCache:"none"
}

);

if(registration.waiting){

availableUpdate(registration.waiting);

}

monitorWorker(registration.installing);

registration.addEventListener("updatefound",()=>{

monitorWorker(registration.installing);

});

await verifyOffline();

}catch(error){

el("pwaOffline").textContent =
"Offline setup failed";

message(

"Unable to prepare offline access. "+
"Check your connection and reload."

);

}

}

document.querySelectorAll("#settings p")

.forEach(p=>{

if(p.textContent.includes("Version 0.9.0")){

p.textContent = "Version 1.0.0";

}

});

initialize();

})();
