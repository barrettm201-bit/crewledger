"use strict";

(function(){

let records=[];
let editingExpense=null;
let currentPhoto="";
let expenseDB;
let ready=false;
let busy=false;

const categories=[
"Fuel",
"Materials",
"Equipment",
"Equipment Rental",
"Vehicle Maintenance",
"Tools",
"Damage Repairs",
"Insurance",
"Lodging",
"Meals",
"Office Supplies",
"Phone and Internet",
"Subcontractor Costs",
"Permits",
"Other"
];

const section=document.createElement("section");
section.id="expenses";
section.className="page";

section.innerHTML=`
<h2>Receipts & Expenses</h2>

<div class="card hero">
<div class="muted">WEEKLY EXPENSES</div>
<div class="amount" style="color:#fb923c"
id="expenseWeek">$0.00</div>

<div class="grid">
<div class="stat">
<div class="muted">Today</div>
<strong id="expenseToday">$0.00</strong>
</div>
<div class="stat">
<div class="muted">This Month</div>
<strong id="expenseMonth">$0.00</strong>
</div>
</div>

<hr>

<div class="muted">YEAR TO DATE</div>
<h2 id="expenseYear">$0.00</h2>
</div>

<div class="card">
<h3>Weekly Financial Summary</h3>

<div class="record row">
<span>Production</span>
<strong class="green"
id="expenseProduction">$0.00</strong>
</div>

<div class="record row">
<span>Recorded Expenses</span>
<strong style="color:#fb923c"
id="expenseCosts">$0.00</strong>
</div>

<div class="record row">
<strong>Production Less Expenses</strong>
<strong id="expenseNet">$0.00</strong>
</div>

<p class="muted">
Estimated operating result before unrecorded
costs, taxes and other adjustments.
</p>
</div>

<form id="expenseForm" class="card">

<h3 id="expenseTitle">Add Expense</h3>

<label>Receipt Photograph</label>

<input id="receiptCamera" type="file"
accept="image/*" capture="environment" hidden>

<input id="receiptUpload" type="file"
accept="image/*" hidden>

<div class="grid">

<button type="button" class="secondary"
id="takeReceipt">Take Photo</button>

<button type="button" class="secondary"
id="uploadReceipt">Upload Photo</button>

</div>

<img id="receiptPreview"
style="display:none;width:100%;
max-height:320px;object-fit:contain;
border-radius:10px;margin-top:12px">

<button type="button" class="danger small"
id="removeReceipt" style="display:none">
Remove Photo
</button>

<label>Expense Date</label>
<input id="expenseDate" type="date" required>

<label>Vendor / Store</label>
<input id="expenseVendor" required
placeholder="Store or supplier name">

<label>Expense Category</label>
<select id="expenseCategory">
${categories.map(c=>`<option>${c}</option>`).join("")}
</select>

<label>Amount Paid ($)</label>
<input id="expenseAmount" type="number"
min="0.01" step="0.01" required>

<label>Payment Method</label>
<select id="expenseMethod">
<option>Business Debit Card</option>
<option>Business Credit Card</option>
<option>Personal Card</option>
<option>Cash</option>
<option>Check</option>
<option>Other</option>
</select>

<label>Contracting Company (optional)</label>
<input id="expenseCompany" list="companies">

<label>Related Work Order (optional)</label>
<input id="expenseOrder">

<label>Crew / Crew Leader (optional)</label>
<input id="expenseCrew">

<label>Notes</label>
<textarea id="expenseNotes"
placeholder="Purpose of expense..."></textarea>

<button class="primary" type="submit"
id="saveExpense">SAVE EXPENSE</button>

<button type="button" class="secondary"
id="clearExpense">Clear Form</button>

</form>

<div class="card">
<h3>Expenses by Category — This Year</h3>
<div id="expenseBreakdown"></div>
</div>

<div class="card">
<h3>Expense History</h3>

<input id="expenseSearch"
placeholder="Search expenses...">

<label>Period</label>
<select id="expenseFilter">
<option value="all">All Expenses</option>
<option value="today">Today</option>
<option value="week">Selected Week</option>
<option value="month">This Month</option>
<option value="year">This Year</option>
</select>

<div id="expenseList"></div>
</div>

<div class="card">

<h3>Expense Records & Backup</h3>

<button class="primary" id="expenseCSV">
EXPORT EXPENSE CSV
</button>

<button class="secondary"
style="width:100%;margin-bottom:10px"
id="expenseBackup">
BACKUP EXPENSES & RECEIPTS
</button>

<button class="secondary"
style="width:100%"
id="expenseRestore">
RESTORE EXPENSE BACKUP
</button>

<input type="file" id="expenseRestoreFile"
accept=".json" hidden>

<p class="muted">
Expense backups include receipt photographs.
Keep these backups along with your regular
CrewLedger backups.
</p>

</div>

<button class="secondary" style="width:100%"
id="expenseBack">Back to Dashboard</button>
`;

document.querySelector("main").appendChild(section);

function openDatabase(){

return new Promise((resolve,reject)=>{

const request=indexedDB.open(
"crewledger_expenses",1
);

request.onupgradeneeded=()=>{

const database=request.result;

if(!database.objectStoreNames.contains("expenses")){
database.createObjectStore(
"expenses",{keyPath:"id"}
);
}

};

request.onsuccess=()=>{
expenseDB=request.result;
resolve();
};

request.onerror=()=>reject(request.error);

});

}

function transaction(mode,action){

return new Promise((resolve,reject)=>{

const tx=expenseDB.transaction("expenses",mode);
const store=tx.objectStore("expenses");

let result;

tx.oncomplete=()=>resolve(result);
tx.onerror=()=>reject(tx.error);
tx.onabort=()=>reject(tx.error);

try{
action(store,value=>result=value);
}catch(e){
tx.abort();
reject(e);
}

});

}

async function loadExpenses(){

records=await transaction("readonly",(store,done)=>{

const request=store.getAll();

request.onsuccess=()=>done(request.result);

});

renderExpenses();

}

function sum(items){

return items.reduce(
(s,e)=>s+e.amount,0
)/100;

}

function filtered(period){

const today=date();
const [a,b]=week();

return records.filter(e=>{

if(period==="today")return e.date===today;

if(period==="week")return e.date>=a&&e.date<=b;

if(period==="month")
return e.date.slice(0,7)===today.slice(0,7)
&&e.date<=today;

if(period==="year")
return e.date.slice(0,4)===today.slice(0,4)
&&e.date<=today;

return true;

});

}

function showPhoto(){

const img=$("receiptPreview");

img.src=currentPhoto;
img.style.display=currentPhoto?"block":"none";

$("removeReceipt").style.display=
currentPhoto?"inline-block":"none";

}

function resetExpense(){

editingExpense=null;
currentPhoto="";

$("expenseForm").reset();
$("expenseDate").value=date();
$("expenseCrew").value=db.settings.ownerName||"";

$("expenseTitle").textContent="Add Expense";

showPhoto();

}

async function openExpenses(){

if(!ready){
alert("Expense storage is not available yet.");
return;
}

resetExpense();
show("expenses");

try{
await loadExpenses();
}catch(e){
alert("Unable to load expense records.");
}

}

async function readPhoto(event){

const file=event.target.files[0];

if(!file||busy)return;

busy=true;
$("saveExpense").disabled=true;

let url;

try{

if(file.size>30*1024*1024)
throw Error("Photo is too large.");

url=URL.createObjectURL(file);

const img=new Image();

await new Promise((resolve,reject)=>{

img.onload=resolve;
img.onerror=reject;
img.src=url;

});

const scale=Math.min(
1,1800/Math.max(img.width,img.height)
);

const canvas=document.createElement("canvas");

canvas.width=Math.max(1,Math.round(img.width*scale));
canvas.height=Math.max(1,Math.round(img.height*scale));

const ctx=canvas.getContext("2d");

ctx.fillStyle="#ffffff";
ctx.fillRect(0,0,canvas.width,canvas.height);

ctx.drawImage(img,0,0,canvas.width,canvas.height);

currentPhoto=canvas.toDataURL("image/jpeg",0.88);

showPhoto();

}catch(e){

alert("Unable to open receipt photograph.");

}finally{

if(url)URL.revokeObjectURL(url);

busy=false;
$("saveExpense").disabled=false;
event.target.value="";

}

}

$("takeReceipt").onclick=()=>
$("receiptCamera").click();

$("uploadReceipt").onclick=()=>
$("receiptUpload").click();

$("receiptCamera").onchange=readPhoto;
$("receiptUpload").onchange=readPhoto;

$("removeReceipt").onclick=()=>{

currentPhoto="";
showPhoto();

};

$("clearExpense").onclick=resetExpense;

$("expenseForm").onsubmit=async event=>{

event.preventDefault();

if(!ready||busy)return;

const amount=Math.round(
Number($("expenseAmount").value)*100
);

const vendor=$("expenseVendor").value.trim();

if(!vendor||amount<=0||!Number.isSafeInteger(amount)){
alert("Enter a valid vendor and amount.");
return;
}

const record={

id:editingExpense||uid(),
date:$("expenseDate").value,
vendor,
category:$("expenseCategory").value,
amount,
method:$("expenseMethod").value,
company:$("expenseCompany").value,
order:$("expenseOrder").value,
crew:$("expenseCrew").value,
notes:$("expenseNotes").value,
photo:currentPhoto

};

busy=true;
$("saveExpense").disabled=true;

try{

await transaction("readwrite",store=>{
store.put(record);
});

resetExpense();
await loadExpenses();

alert("Expense saved successfully.");

}catch(e){

alert("Unable to save expense. Storage may be full.");

}finally{

busy=false;
$("saveExpense").disabled=false;

}

};

function editExpense(id){

if(busy)return;

const e=records.find(r=>r.id===id);

if(!e)return;

editingExpense=id;

$("expenseTitle").textContent="Edit Expense";
$("expenseDate").value=e.date;
$("expenseVendor").value=e.vendor;
$("expenseCategory").value=e.category;
$("expenseAmount").value=(e.amount/100).toFixed(2);
$("expenseMethod").value=e.method;
$("expenseCompany").value=e.company||"";
$("expenseOrder").value=e.order||"";
$("expenseCrew").value=e.crew||"";
$("expenseNotes").value=e.notes||"";

currentPhoto=e.photo||"";

showPhoto();

$("expenseForm").scrollIntoView({
behavior:"smooth"
});

}

function visibleExpenses(){

const q=$("expenseSearch").value.toLowerCase();

return filtered($("expenseFilter").value)
.filter(e=>[
e.vendor,e.category,e.company,
e.order,e.crew,e.notes
].join(" ").toLowerCase().includes(q))
.sort((a,b)=>b.date.localeCompare(a.date));

}

function renderExpenses(){

const weekExpenses=sum(filtered("week"));
const production=total(weekly());

$("expenseWeek").textContent=money(weekExpenses);

$("expenseToday").textContent=
money(sum(filtered("today")));

$("expenseMonth").textContent=
money(sum(filtered("month")));

$("expenseYear").textContent=
money(sum(filtered("year")));

$("expenseProduction").textContent=
money(production);

$("expenseCosts").textContent=
money(weekExpenses);

$("expenseNet").textContent=
money(production-weekExpenses);

$("expenseNet").style.color=
production-weekExpenses>=0?"#4ade80":"#fb923c";

const yearly=filtered("year");

$("expenseBreakdown").innerHTML=
categories.map(c=>{

const value=sum(yearly.filter(e=>e.category===c));

if(!value)return "";

return `<div class="record row">
<span>${esc(c)}</span>
<strong>${money(value)}</strong>
</div>`;

}).join("")||'<p class="muted">No expenses recorded.</p>';

$("expenseList").innerHTML=
visibleExpenses().map(e=>`

<div class="record">

<div class="row">
<strong>${esc(e.vendor)}</strong>
<strong style="color:#fb923c">
${money(e.amount/100)}
</strong>
</div>

<p class="muted">
${esc(e.date)} | ${esc(e.category)}
<br>${esc(e.method)}
<br>${esc(e.company)} ${esc(e.order)}
<br>${esc(e.crew)}
</p>

<p class="muted">${esc(e.notes)}</p>

${e.photo?`
<button class="secondary small"
data-receipt-view="${esc(e.id)}">
View Receipt
</button>`:""}

<button class="secondary small"
data-expense-edit="${esc(e.id)}">
Edit
</button>

<button class="danger small"
data-expense-delete="${esc(e.id)}">
Delete
</button>

</div>

`).join("")||'<p class="muted">No matching expenses.</p>';

}

function viewReceipt(id){

const e=records.find(r=>r.id===id);

if(!e||!e.photo)return;

const overlay=document.createElement("div");

overlay.style.cssText=
"position:fixed;inset:0;background:#0d1724;"+
"z-index:100;padding:16px;overflow:auto";

const title=document.createElement("h2");
title.textContent=e.vendor+" — "+money(e.amount/100);

const close=document.createElement("button");

close.className="primary";
close.textContent="CLOSE RECEIPT";
close.onclick=()=>overlay.remove();

const image=document.createElement("img");

image.src=e.photo;
image.style.cssText=
"width:100%;max-height:75vh;object-fit:contain";

overlay.append(close,title,image);
document.body.appendChild(overlay);

}

document.addEventListener("click",async event=>{

const d=event.target.dataset;

if(d.receiptView)viewReceipt(d.receiptView);

if(d.expenseEdit)editExpense(d.expenseEdit);

if(d.expenseDelete&&!busy&&confirm(
"Delete this expense and its receipt photograph?"
)){

busy=true;

try{

await transaction("readwrite",store=>{
store.delete(d.expenseDelete);
});

if(editingExpense===d.expenseDelete)
resetExpense();

await loadExpenses();

}catch(e){

alert("Unable to delete expense.");

}finally{

busy=false;

}

}

});

$("expenseSearch").oninput=renderExpenses;
$("expenseFilter").onchange=renderExpenses;

$("expenseCSV").onclick=()=>{

const rows=[[
"Date","Vendor","Category","Amount",
"Payment Method","Company","Work Order",
"Crew","Notes","Receipt Attached"
]];

visibleExpenses().forEach(e=>rows.push([

e.date,e.vendor,e.category,
(e.amount/100).toFixed(2),
e.method,e.company,e.order,e.crew,
e.notes,e.photo?"Yes":"No"

]));

download(
"crewledger-expenses-"+date()+".csv",
rows.map(r=>r.map(csv).join(",")).join("\r\n"),
"text/csv"
);

};

$("expenseBackup").onclick=()=>{

if(!ready||busy)return;

download(
"crewledger-expenses-backup-"+date()+".json",
JSON.stringify({
type:"crewledger_expenses",
version:1,
records
}),
"application/json"
);

};

$("expenseRestore").onclick=()=>
$("expenseRestoreFile").click();

$("expenseRestoreFile").onchange=async event=>{

const file=event.target.files[0];

if(!file||!ready||busy)return;

busy=true;

try{

const data=JSON.parse(await file.text());

if(data.type!=="crewledger_expenses"||
data.version!==1||
!Array.isArray(data.records))
throw Error("Invalid backup");

const ids=new Set();

for(const e of data.records){

if(!e||
typeof e.id!=="string"||
ids.has(e.id)||
typeof e.vendor!=="string"||
typeof e.date!=="string"||
!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||
!categories.includes(e.category)||
!Number.isSafeInteger(e.amount)||
e.amount<=0||
typeof e.photo!=="string"||
(e.photo&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(e.photo)))
throw Error("Invalid expense record");

ids.add(e.id);

}

if(!confirm(
"Replace all current expenses and receipt photographs with this backup?"
))return;

await transaction("readwrite",store=>{

store.clear();

data.records.forEach(e=>store.put(e));

});

resetExpense();
await loadExpenses();

alert("Expense backup restored.");

}catch(e){

alert("Unable to restore expense backup.");

}finally{

busy=false;
event.target.value="";

}

};

$("expenseBack").onclick=()=>show("home");

const tile=[...document.querySelectorAll(".tile")]
.find(e=>e.textContent.includes("Receipts"));

if(tile){

tile.removeAttribute("onclick");
tile.onclick=openExpenses;

tile.innerHTML=`
<span data-icon="camera">
<svg viewBox="0 0 24 24" fill="none"
stroke="currentColor" stroke-width="1.8">
<path d="M3 6h5l2-3h4l2 3h5v15H3z"/>
<circle cx="12" cy="13" r="4"/>
</svg>
</span>
Receipts & Expenses
`;

}

document.querySelectorAll("#settings p")
.forEach(p=>{

if(p.textContent.includes("Version 0.3.0"))
p.textContent="Version 0.4.0";

});

openDatabase().then(async()=>{

await loadExpenses();
ready=true;

}).catch(()=>{

console.error("Expense database unavailable.");

});

})();
