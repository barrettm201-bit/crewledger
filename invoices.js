"use strict";

(function(){

let draft=null;

const invoices=()=>Array.isArray(db.invoices)?db.invoices:[];

const section=document.createElement("section");
section.id="invoices";
section.className="page";

section.innerHTML=`
<h2>Invoice Center</h2>

<div class="card hero">
<div class="muted">OUTSTANDING INVOICES</div>
<div class="amount green" id="invoiceBalance">$0.00</div>
<div class="grid">
<div class="stat">
<div class="muted">Total invoiced</div>
<strong id="invoiceBilled">$0.00</strong>
</div>
<div class="stat">
<div class="muted">Paid</div>
<strong id="invoicePaid">$0.00</strong>
</div>
</div>
</div>

<div class="card">
<h3>Create Invoice</h3>

<label>Contracting company</label>
<select id="invoiceCompany"></select>

<div class="grid">
<div>
<label>Period start</label>
<input type="date" id="invoiceStart">
</div>
<div>
<label>Period end</label>
<input type="date" id="invoiceEnd">
</div>
</div>

<label>Invoice date</label>
<input type="date" id="invoiceDate">

<label>Payment terms</label>
<select id="invoiceTerms">
<option value="0">Due on receipt</option>
<option value="15">Net 15</option>
<option value="30" selected>Net 30</option>
<option value="45">Net 45</option>
<option value="60">Net 60</option>
</select>

<label>Billing address (optional)</label>
<textarea id="invoiceAddress"></textarea>

<label>Invoice notes</label>
<textarea id="invoiceNotes"></textarea>

<button class="primary" id="previewInvoice">
PREVIEW INVOICE
</button>
</div>

<div id="invoicePreview"></div>

<div class="card">
<h3>Invoice History</h3>
<input id="invoiceSearch"
placeholder="Search invoices...">
<div id="invoiceHistory"></div>
</div>

<button class="secondary"
style="width:100%" id="invoiceBack">
Back to Dashboard
</button>
`;

document.querySelector("main").appendChild(section);

function openInvoices(){

const companies=[...new Set(
db.jobs.map(j=>j.company).filter(Boolean)
)].sort();

$("invoiceCompany").innerHTML=
'<option value="">Select company</option>'+
companies.map(c=>
`<option value="${esc(c)}">${esc(c)}</option>`
).join("");

const [a,b]=week();

$("invoiceStart").value=a;
$("invoiceEnd").value=b;
$("invoiceDate").value=date();
$("invoicePreview").innerHTML="";
draft=null;

show("invoices");
renderInvoices();
}

function cents(inv){
return inv.items.reduce(
(s,i)=>s+i.amount,0
);
}

function status(inv){
if(inv.status==="Submitted"&&
inv.due<date())return "Overdue";
return inv.status;
}

function renderInvoices(){

const all=invoices();
const active=all.filter(i=>i.status!=="Void");

const billed=active.filter(i=>i.status!=="Draft")
.reduce((s,i)=>s+cents(i),0);

const paid=active.filter(i=>i.status==="Paid")
.reduce((s,i)=>s+cents(i),0);

$("invoiceBilled").textContent=money(billed/100);
$("invoicePaid").textContent=money(paid/100);
$("invoiceBalance").textContent=money((billed-paid)/100);

const q=$("invoiceSearch").value.toLowerCase();

$("invoiceHistory").innerHTML=
[...all].reverse().filter(i=>
[i.number,i.company,i.status,status(i)]
.join(" ").toLowerCase().includes(q)
).map(i=>`
<div class="record">

<div class="row">
<strong>${esc(i.number)}</strong>
<strong class="green">
${money(cents(i)/100)}
</strong>
</div>

<p>${esc(i.company)}</p>

<p class="muted">
${esc(i.start)} — ${esc(i.end)}
<br>Due: ${esc(i.due)}
<br>Status: ${esc(status(i))}
</p>

<button class="secondary small"
data-invoice-print="${esc(i.id)}">
View / PDF
</button>

${i.status==="Void"?"":`
<label>Update status</label>
<select data-invoice-status="${esc(i.id)}">
${["Draft","Submitted","Paid","Void"].map(s=>
`<option ${s===i.status?"selected":""}>
${s}</option>`).join("")}
</select>
`}

</div>
`).join("")||
'<p class="muted">No saved invoices.</p>';

}

function nextNumber(){
const year=date().slice(0,4);
let n=0;

invoices().forEach(i=>{
const prefix="CL-"+year+"-";
if(i.number.startsWith(prefix)){
n=Math.max(n,Number(
i.number.slice(prefix.length)
)||0);
}
});

return "CL-"+year+"-"+
String(n+1).padStart(4,"0");
}

function makeDraft(){

const company=$("invoiceCompany").value;
const start=$("invoiceStart").value;
const end=$("invoiceEnd").value;
const issued=$("invoiceDate").value;

if(!company||!start||!end||!issued||start>end){
alert("Select a company and valid dates.");
return;
}

const used=new Set(
invoices().filter(i=>i.status!=="Void")
.flatMap(i=>i.jobIds)
);

const matching=db.jobs.filter(j=>
j.company===company&&
j.date>=start&&j.date<=end
);

const jobs=matching.filter(j=>!used.has(j.id));

if(!jobs.length){
alert("No unbilled jobs in this period.");
return;
}

const due=new Date(issued+"T12:00:00");
due.setDate(due.getDate()+
Number($("invoiceTerms").value));

draft={
id:uid(),
number:nextNumber(),
company,
start,
end,
issued,
due:date(due),
status:"Draft",
address:$("invoiceAddress").value,
notes:$("invoiceNotes").value,
business:{...db.settings},
jobIds:jobs.map(j=>j.id),
items:jobs.flatMap(j=>j.items.map(i=>({
date:j.date,
order:j.order||"",
location:j.location||"",
code:i.code||"",
description:i.description,
unit:i.unit||"",
qty:i.qty,
rate:i.rate,
amount:lineTotal(i)
})))
};

$("invoicePreview").innerHTML=`
<div class="card">
<h3>Invoice Preview</h3>

<p>${esc(draft.number)}</p>
<p>${esc(company)}</p>

<p class="muted">
${jobs.length} jobs included
<br>${matching.length-jobs.length}
previously invoiced jobs excluded
</p>

${draft.items.map(i=>`
<div class="record">
<strong>${esc(i.description)}</strong>
<p class="muted">
${esc(i.order)} | ${esc(i.code)}
<br>${i.qty} ${esc(i.unit)}
× ${money(i.rate)}
</p>
<strong class="green">
${money(i.amount/100)}
</strong>
</div>
`).join("")}

<div class="muted">INVOICE TOTAL</div>
<div class="amount green">
${money(cents(draft)/100)}
</div>

<button class="primary" id="saveInvoice">
SAVE INVOICE
</button>
</div>
`;

$("saveInvoice").onclick=saveInvoice;

}

async function saveInvoice(){

if(!draft)return;

const used=new Set(
invoices().filter(i=>i.status!=="Void")
.flatMap(i=>i.jobIds)
);

if(draft.jobIds.some(id=>used.has(id))){
alert("Some jobs have already been invoiced.");
return;
}

draft.number=nextNumber();

const saved=draft;

if(await save({...db,invoices:[...invoices(),saved]})){

draft=null;
$("invoicePreview").innerHTML="";
renderInvoices();

alert("Invoice saved successfully.");

}

}

function printInvoice(inv){

const w=window.open("","_blank");

if(!w){
alert("Allow pop-ups to open your invoice.");
return;
}

const b=inv.business||{};

w.document.open();

w.document.write(`
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport"
content="width=device-width,initial-scale=1">
<title>${esc(inv.number)}</title>

<style>
*{box-sizing:border-box}
body{
font-family:Arial,sans-serif;
color:#172b40;
margin:0;padding:24px;
background:white;
font-size:12px
}
.header{
border-bottom:4px solid #f59e0b;
padding-bottom:18px;margin-bottom:24px
}
h1{font-size:30px;margin:0 0 10px}
h2{font-size:20px}
h3{font-size:11px;color:#526579;
letter-spacing:1px}
p{line-height:1.5}
.row{
display:flex;justify-content:space-between;
gap:20px;flex-wrap:wrap
}
table{
width:100%;border-collapse:collapse;
margin-top:20px;font-size:10px
}
th{
background:#172b40;color:white;
text-align:left;padding:8px
}
td{
padding:9px 5px;
border-bottom:1px solid #dce2e8;
overflow-wrap:anywhere
}
.num{text-align:right}
.total{
margin-top:24px;padding:18px;
background:#edf2f6;text-align:right
}
.total strong{font-size:26px}
.notes{white-space:pre-wrap}
button{
background:#f59e0b;color:#172b40;
border:0;padding:14px;
font-weight:bold;border-radius:8px;
width:100%;margin-bottom:24px
}
footer{
margin-top:35px;border-top:1px solid #ccc;
padding-top:12px;color:#64748b
}
@media print{
button{display:none}
body{padding:0}
thead{display:table-header-group}
tr{break-inside:avoid}
.total{break-inside:avoid}
*{-webkit-print-color-adjust:exact;
print-color-adjust:exact}
}
@page{margin:12mm}
</style>
</head>

<body>

<button onclick="window.print()">
PRINT / SAVE AS PDF
</button>

<div class="header row">
<div>
<h2>${esc(b.businessName||"Your Business")}</h2>
<div>${esc(b.ownerName)}</div>
<p class="notes">${esc(b.businessAddress)}</p>
<div>${esc(b.businessEmail)}</div>
<div>${esc(b.businessPhone)}</div>
</div>

<div>
<h1>INVOICE</h1>
<strong>${esc(inv.number)}</strong>
<p>
Issued: ${esc(inv.issued)}<br>
Due: ${esc(inv.due)}
</p>
${inv.status==="Draft"?
"<strong>DRAFT</strong>":""}
${inv.status==="Void"?
"<strong>VOID</strong>":""}
</div>
</div>

<div class="row">
<div>
<h3>BILL TO</h3>
<strong>${esc(inv.company)}</strong>
<p class="notes">${esc(inv.address)}</p>
</div>
<div>
<h3>BILLING PERIOD</h3>
<p>${esc(inv.start)} — ${esc(inv.end)}</p>
</div>
</div>

<table>
<thead>
<tr>
<th>Date / WO</th>
<th>Code / Description</th>
<th>Unit</th>
<th class="num">Qty</th>
<th class="num">Rate</th>
<th class="num">Amount</th>
</tr>
</thead>
<tbody>

${inv.items.map(i=>`
<tr>
<td>
${esc(i.date)}<br>
${esc(i.order)}<br>
${esc(i.location)}
</td>
<td>
${esc(i.code)}<br>
${esc(i.description)}
</td>
<td>${esc(i.unit)}</td>
<td class="num">${i.qty}</td>
<td class="num">${money(i.rate)}</td>
<td class="num">${money(i.amount/100)}</td>
</tr>
`).join("")}

</tbody>
</table>

<div class="total">
TOTAL INVOICE<br>
<strong>${money(cents(inv)/100)}</strong>
</div>

<h3>NOTES</h3>
<p class="notes">${esc(inv.notes)}</p>

<footer>
Thank you for your business.
<br>Prepared with Ridge Pillar Field.
</footer>

</body>
</html>
`);

w.document.close();
try{w.opener=null}catch(e){}

}

window.addEventListener("crewledger:locked",()=>{
 draft=null;
 const preview=$("invoicePreview");if(preview)preview.textContent="";
 const history=$("invoiceHistory");if(history)history.textContent="";
 section.querySelectorAll("input, textarea").forEach(field=>{
   if(field.type!=="file")field.value="";
 });
});

$("previewInvoice").onclick=makeDraft;
$("invoiceBack").onclick=()=>show("home");
$("invoiceSearch").oninput=renderInvoices;

document.addEventListener("click",e=>{

const id=e.target.dataset.invoicePrint;

if(id){
const inv=invoices().find(i=>i.id===id);
if(inv)printInvoice(inv);
}

});

document.addEventListener("change",async e=>{

const id=e.target.dataset.invoiceStatus;
if(!id)return;

const inv=invoices().find(i=>i.id===id);
if(!inv)return;

const value=e.target.value;

if(!["Draft","Submitted","Paid","Void"]
.includes(value))return;

if(value==="Void"&&!confirm(
"Void this invoice and release its jobs for future billing?"
)){
renderInvoices();
return;
}

if(await save({...db,invoices:invoices().map(i=>
i.id===id?{...i,status:value}:i
)}))renderInvoices();

});

const tile=[...document.querySelectorAll(".tile")]
.find(e=>e.textContent.includes("Create Invoice"));

if(tile){
tile.removeAttribute("onclick");
tile.onclick=openInvoices;
}

const version=document.querySelector("#settings");

version.querySelectorAll("p").forEach(p=>{
if(p.textContent.includes("Version 0.2.0")){
p.textContent="Version 0.3.0";
}
});

})();
