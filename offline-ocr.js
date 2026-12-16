"use strict";

(function(){

const settings = document.getElementById("settings");

if(!settings) return;

const OCR_VERSION = "5.1.1";

const OCR_KEY = "crewledger_ocr_prepared";

const OCR_SCRIPT =
"https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

const OCR_WORKER =
"https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js";

const OCR_CORE =
"https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1";

const OCR_LANGUAGE =
"https://tessdata.projectnaptha.com/4.0.0";

let preparing = false;

const panel = document.createElement("div");

panel.className = "card";

panel.innerHTML = `

<h3>Offline Receipt Scanner</h3>

<p class="muted">

Prepare receipt recognition while connected
to the internet. Once downloaded, the scanner
can use locally stored recognition resources.

</p>

<div class="record">

<p class="muted">Scanner Status</p>

<strong id="ocrOfflineStatus">
Checking...
</strong>

</div>

<div class="record">

<p class="muted">Recognition Engine</p>

<strong>Tesseract OCR</strong>

<p class="muted">
On-device English receipt recognition
</p>

</div>

<div class="record">

<p class="muted">Download Progress</p>

<div style="
height:12px;
background:#263548;
border-radius:10px;
overflow:hidden;
">

<div id="ocrProgressBar"
style="
width:0%;
height:100%;
background:#f59e0b;
transition:width .2s;
"></div>

</div>

<p id="ocrProgressText"
class="muted">0%</p>

</div>

<button class="primary"
id="ocrPrepare">

PREPARE OFFLINE SCANNER

</button>

<button class="secondary"
id="ocrTest">

TEST RECEIPT SCANNER

</button>

<button class="secondary"
id="ocrRefresh">

REFRESH SCANNER STATUS

</button>

<p id="ocrOfflineMessage"
class="muted"></p>

<p class="muted">

The initial download may use several
megabytes of storage and mobile data.

Wi-Fi is recommended.

Receipt recognition may contain errors.
Always review extracted information
before saving an expense.

</p>

`;

settings.appendChild(panel);

const el = id => document.getElementById(id);

function message(text){

el("ocrOfflineMessage").textContent = text;

}

function progress(value,text){

const percent = Math.max(
0,Math.min(100,Math.round(value))
);

el("ocrProgressBar").style.width =
percent+"%";

el("ocrProgressText").textContent =
percent+"%"+(text?" — "+text:"");

}

function setBusy(value){

preparing = value;

[
"ocrPrepare",
"ocrTest",
"ocrRefresh"
].forEach(id=>{

el(id).disabled = value;

});

}

async function refreshStatus(){

const status = el("ocrOfflineStatus");

if(!("serviceWorker" in navigator) ||
!navigator.serviceWorker.controller){

status.textContent =
"App update required";

status.style.color = "#f59e0b";

return;

}

try{

const cache = await caches.open(
"crewledger-ocr-5.1.1"
);

const keys = await cache.keys();

const prepared = localStorage.getItem(
OCR_KEY
);

const scriptCached = await cache.match(
OCR_SCRIPT
);

if(prepared === OCR_VERSION &&
scriptCached && keys.length > 1){

status.textContent =
"Resources prepared — offline test recommended";

status.style.color = "#22c55e";

progress(100,"Prepared");

}else{

status.textContent =
"Scanner setup required";

status.style.color = "#f59e0b";

progress(0,"Not prepared");

}

}catch(error){

status.textContent =
"Unable to verify scanner resources";

status.style.color = "#ef4444";

}

}

function loadEngine(){

return new Promise((resolve,reject)=>{

if(window.Tesseract){

resolve(window.Tesseract);

return;

}

const script = document.createElement(
"script"
);

script.src = OCR_SCRIPT;

script.onload = ()=>{

if(window.Tesseract){

resolve(window.Tesseract);

}else{

reject(new Error(
"Recognition engine did not initialize."
));

}

};

script.onerror = ()=>{

script.remove();

reject(new Error(
"Unable to load recognition engine."
));

};

document.head.appendChild(script);

});

}

function sampleReceipt(){

const canvas = document.createElement(
"canvas"
);

canvas.width = 1000;

canvas.height = 650;

const ctx = canvas.getContext("2d");

ctx.fillStyle = "#ffffff";

ctx.fillRect(
0,0,canvas.width,canvas.height
);

ctx.fillStyle = "#000000";

ctx.font = "bold 56px monospace";

ctx.fillText("CREWLEDGER TEST",60,100);

ctx.font = "42px monospace";

ctx.fillText("DATE 12/15/2026",60,200);

ctx.fillText("FUEL       45.00",60,300);

ctx.fillText("TAX         5.00",60,380);

ctx.font = "bold 48px monospace";

ctx.fillText("TOTAL      50.00",60,490);

return canvas;

}

async function runTest(setup){

if(preparing) return;

if(setup && !navigator.onLine){

message(

"Connect to the internet before "+
"preparing the offline scanner."

);

return;

}

if(!navigator.serviceWorker ||
!navigator.serviceWorker.controller){

message(

"Install the latest Ridge Pillar Field update "+
"before preparing the scanner."

);

return;

}

setBusy(true);

progress(5,"Starting");

message(

setup?

"Downloading recognition resources. "+
"Keep Ridge Pillar Field open.":

"Testing recognition engine..."

);

let worker = null;

try{

const engine = await loadEngine();

progress(15,"Loading engine");

worker = await engine.createWorker(

"eng",

1,

{

workerPath:OCR_WORKER,

corePath:OCR_CORE,

langPath:OCR_LANGUAGE,

cacheMethod:"write",

logger:event=>{

const amount = Number(
event.progress || 0
);

if(event.status === "recognizing text"){

progress(
75+amount*24,
"Recognizing sample"
);

}else if(
event.status === "loading language traineddata"
){

progress(
35+amount*30,
"Preparing language"
);

}else if(
event.status === "initializing api"
){

progress(
65+amount*10,
"Initializing scanner"
);

}else{

progress(
15+amount*20,
event.status || "Preparing"
);

}

}

}

);

const result = await worker.recognize(
sampleReceipt()
);

const text = String(
result.data.text || ""
);

if(!/50[.,]00/.test(text) ||
!/TOTAL/i.test(text)){

throw new Error(

"Sample recognition did not return "+
"the expected total."

);

}

if(setup){

localStorage.setItem(
OCR_KEY,OCR_VERSION
);

}

await refreshStatus();

progress(100,"Test successful");

message(

"Scanner test successful. "+
"Recognized sample total: $50.00. "+

(navigator.onLine?

"Turn on airplane mode, reopen Ridge Pillar Field "+
"and test again.":

"The scanner successfully recognized "+
"the sample without an internet connection.")

);

}catch(error){

progress(0,"Test incomplete");

message(

"Scanner setup or test failed: "+

error.message+

". Reconnect to the internet and "+
"prepare the scanner again."

);

}finally{

if(worker){

try{

await worker.terminate();

}catch(ignore){}

}

setBusy(false);

}

}

el("ocrPrepare").onclick =
()=>runTest(true);

el("ocrTest").onclick =
()=>runTest(false);

el("ocrRefresh").onclick =
refreshStatus;

document.querySelectorAll("#settings p")

.forEach(p=>{

if(p.textContent.includes("Version 1.1.0")){

p.textContent = "Version 1.2.0";

}

});

refreshStatus();

})();
