"use strict";

(function(){

const preview=document.getElementById("receiptPreview");

if(!preview)return;

let worker=null;
let scanning=false;
let loading=null;

const panel=document.createElement("div");

panel.className="card";
panel.style.marginTop="14px";
panel.style.background="#122235";
panel.style.display="none";

panel.innerHTML=`

<h3 style="color:#f59e0b">
SMART RECEIPT SCANNER
</h3>

<p class="muted">
Automatically extract receipt information.
Review all detected information before saving.
</p>

<button type="button" class="primary"
id="scanReceipt">
SCAN RECEIPT
</button>

<div id="scanStatus" class="muted"></div>

<div id="scanProgressWrap"
style="display:none;margin-top:12px">

<div class="bar">
<div class="fill" id="scanProgress"
style="width:0%"></div>
</div>

</div>

<div id="scanResults"
style="display:none">

<hr>

<h3>Detected Information</h3>

<div id="detectedFields"></div>

<p class="muted">
Check these values against your original receipt.
</p>

<button type="button"
class="primary" id="applyScan">
USE DETECTED INFORMATION
</button>

<button type="button"
class="secondary" id="toggleScanText">
View Extracted Text
</button>

<pre id="scanText"
style="display:none;white-space:pre-wrap;
overflow-wrap:anywhere;font-size:12px;
background:#0d1724;padding:12px;
border-radius:8px;max-height:300px;
overflow:auto"></pre>

</div>
`;

document.getElementById("removeReceipt")
.after(panel);

const scanButton=$("scanReceipt");

let detected=null;
let scannedPhoto="";

function resetScanner(){

detected=null;
scannedPhoto="";

$("scanResults").style.display="none";
$("scanText").style.display="none";
$("scanText").textContent="";
$("scanStatus").textContent="";
$("scanProgressWrap").style.display="none";

}

function checkPhoto(){

const visible=
preview.style.display!=="none"&&
preview.getAttribute("src")&&
preview.getAttribute("src").startsWith("data:image/");

panel.style.display=visible?"block":"none";

resetScanner();

}

const observer=new MutationObserver(checkPhoto);

observer.observe(preview,{
attributes:true,
attributeFilter:["src","style"]
});

checkPhoto();

function progress(message){

const value=Math.max(0,Math.min(
100,Math.round((message.progress||0)*100)
));

$("scanStatus").textContent=
message.status==="recognizing text"?
"Reading receipt... "+value+"%":
"Preparing scanner: "+message.status;

$("scanProgress").style.width=value+"%";

}

async function loadEngine(){

if(window.Tesseract)return;

if(!loading){

loading=new Promise((resolve,reject)=>{

const script=document.createElement("script");

script.src=
"https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

script.onload=resolve;

script.onerror=()=>{
script.remove();
reject(Error("Scanner download failed."));
};

document.head.appendChild(script);

});

}

try{

await loading;

}catch(e){

loading=null;
throw e;

}

}

async function getWorker(){

if(worker)return worker;

await loadEngine();

worker=await Tesseract.createWorker(
"eng",
1,
{
logger:progress,
workerPath:
"https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js",
corePath:
"https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1",
langPath:
"https://tessdata.projectnaptha.com/4.0.0"
}
);

return worker;

}

function parseMoney(text){

const matches=text.match(
/(?:\$\s*)?\d[\d,]*\.\d{2}\b/g
);

if(!matches)return null;

const values=matches.map(v=>
Number(v.replace(/[$,\s]/g,""))
).filter(v=>Number.isFinite(v)&&v>=0);

return values.length?
values[values.length-1]:null;

}

function validDate(year,month,day){

year=Number(year);
month=Number(month);
day=Number(day);

if(year<100)year+=2000;

if(year<2000||year>2100)return "";

const d=new Date(year,month-1,day,12);

if(d.getFullYear()!==year||
d.getMonth()!==month-1||
d.getDate()!==day)return "";

return date(d);

}

function findDate(text){

let m=text.match(
/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/
);

if(m){

const value=validDate(m[1],m[2],m[3]);

if(value)return value;

}

m=text.match(
/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2}|\d{2})\b/
);

if(m)return validDate(m[3],m[1],m[2]);

return "";

}

function findVendor(lines,text){

const known=[
[/\bHOME\s*DEPOT\b/i,"Home Depot"],
[/\bLOWE['’]?S\b/i,"Lowe's"],
[/\bSHELL\b/i,"Shell"],
[/\bEXXON\b/i,"Exxon"],
[/\bMOBIL\b/i,"Mobil"],
[/\bCHEVRON\b/i,"Chevron"],
[/\bWAWA\b/i,"Wawa"],
[/\bSHEETZ\b/i,"Sheetz"],
[/\bPILOT\b/i,"Pilot"],
[/\bFLYING\s*J\b/i,"Flying J"],
[/\bLOVE['’]?S\b/i,"Love's"],
[/\bWALMART\b/i,"Walmart"],
[/\bAUTOZONE\b/i,"AutoZone"],
[/\bO['’]?REILLY\b/i,"O'Reilly Auto Parts"],
[/\bNAPA\b/i,"NAPA Auto Parts"],
[/\bHARBOR\s*FREIGHT\b/i,"Harbor Freight"],
[/\bSUNOCO\b/i,"Sunoco"],
[/\b7[- ]?ELEVEN\b/i,"7-Eleven"],
[/\bCIRCLE\s*K\b/i,"Circle K"]
];

for(const [pattern,name] of known){

if(pattern.test(text))return name;

}

return lines.slice(0,6).find(line=>

line.length>=3&&
line.length<=60&&
/[a-z]{3}/i.test(line)&&
!/\d{3,}/.test(line)&&
!/receipt|welcome|thank you|invoice|customer copy/i
.test(line)

)||"";

}

function findCategory(text){

if(/\bdiesel\b|\bgasoline\b|\bunleaded\b|\bgallons?\b|\bfuel\b/i.test(text))
return "Fuel";

if(/hotel|motel|room charge|lodging/i.test(text))
return "Lodging";

if(/restaurant|sandwich|burger|pizza|meal/i.test(text))
return "Meals";

if(/oil change|tire rotation|brake service|vehicle service/i.test(text))
return "Vehicle Maintenance";

if(/equipment rental|rental equipment/i.test(text))
return "Equipment Rental";

if(/home depot|lowe['’]?s|building supplies|conduit|hardware/i.test(text))
return "Materials";

if(/harbor freight|power tool|drill bit/i.test(text))
return "Tools";

return "";

}

function extract(text){

const lines=text.split(/\r?\n/)
.map(v=>v.trim())
.filter(Boolean);

let candidates=[];
let tax=null;

lines.forEach((line,index)=>{

const upper=line.toUpperCase();

if(/\bTAX\b/.test(upper)&&
!/TAX ID|TAX RATE|TAXABLE/.test(upper)){

const value=parseMoney(line);

if(value!==null)tax=value;

}

if(/SUB\s*TOTAL|SAVINGS|DISCOUNT|CHANGE|TAX|CASH TENDERED|ITEM TOTAL|TOTAL ITEMS|TOTAL SAVINGS|BALANCE DUE/.test(upper))
return;

let priority=0;

if(/GRAND\s*TOTAL|AMOUNT\s*PAID|TOTAL\s*PAID/.test(upper))
priority=4;

else if(/AMOUNT\s*DUE|TOTAL\s*DUE/.test(upper))
priority=3;

else if(/\bTOTAL\b/.test(upper))
priority=2;

if(!priority)return;

let value=parseMoney(line);

if(value===null&&lines[index+1]&&
/^\$?\s*[\d,]+\.\d{2}$/.test(lines[index+1])){

value=parseMoney(lines[index+1]);

}

if(value!==null&&value>0){

candidates.push({
value,
priority,
index
});

}

});

candidates.sort((a,b)=>
b.priority-a.priority||
b.index-a.index
);

return {

vendor:findVendor(lines,text),
date:findDate(text),
amount:candidates.length?
candidates[0].value:null,
tax,
category:findCategory(text)

};

}

function renderDetected(data,text,confidence){

$("detectedFields").innerHTML=[

["Vendor",data.vendor||"Not detected"],

["Purchase Date",data.date||"Not detected"],

["Total Amount",
data.amount!==null?
money(data.amount):"Not detected"],

["Sales Tax",
data.tax!==null?
money(data.tax):"Not detected"],

["Suggested Category",
data.category||"Not detected"]

].map(([label,value])=>`

<div class="record row">

<span class="muted">${esc(label)}</span>

<strong>${esc(value)}</strong>

</div>

`).join("");

$("scanText").textContent=text;

$("scanResults").style.display="block";

$("scanStatus").textContent=
"Scan complete. OCR text confidence: "+
Math.round(confidence||0)+
"%. Verify all extracted values.";

}

scanButton.onclick=async()=>{

if(scanning)return;

const photo=preview.getAttribute("src");

if(!photo||!photo.startsWith("data:image/")){

alert("Take or upload a receipt photo first.");

return;

}

scanning=true;

scanButton.disabled=true;

resetScanner();

$("scanProgressWrap").style.display="block";

$("scanProgress").style.width="0%";

$("scanStatus").textContent=
"Loading receipt scanner...";

try{

const engine=await getWorker();

const result=await engine.recognize(photo);

if(preview.getAttribute("src")!==photo){

$("scanStatus").textContent=
"Receipt changed. Please scan again.";

return;

}

const text=result.data.text||"";

if(!text.trim()){

$("scanStatus").textContent=
"No readable text found. Try a clearer photo.";

return;

}

detected=extract(text);
scannedPhoto=photo;

renderDetected(
detected,
text,
result.data.confidence
);

$("scanProgress").style.width="100%";

}catch(e){

console.error(e);

$("scanStatus").textContent=
"Unable to scan receipt. Check your connection "+
"and try again, or enter the information manually.";

if(worker){

try{await worker.terminate()}catch(err){}

worker=null;

}

}finally{

scanning=false;
scanButton.disabled=false;

$("scanProgressWrap").style.display="none";

}

};

$("applyScan").onclick=()=>{

if(!detected||
preview.getAttribute("src")!==scannedPhoto)return;

if(!confirm(
"Apply detected information to the expense form? "+
"Detected fields will replace existing values."
))return;

if(detected.vendor)
$("expenseVendor").value=detected.vendor;

if(detected.date)
$("expenseDate").value=detected.date;

if(detected.amount!==null)
$("expenseAmount").value=
detected.amount.toFixed(2);

if(detected.category){

const category=$("expenseCategory");

if([...category.options].some(
o=>o.value===detected.category
))category.value=detected.category;

}

$("scanStatus").textContent=
"Information applied. Review the expense form before saving.";

$("expenseVendor").scrollIntoView({
behavior:"smooth",
block:"center"
});

};

$("toggleScanText").onclick=()=>{

const text=$("scanText");

text.style.display=
text.style.display==="none"?"block":"none";

};

document.querySelectorAll("#settings p")
.forEach(p=>{

if(p.textContent.includes("Version 0.4.0"))
p.textContent="Version 0.5.0";

});

})();
