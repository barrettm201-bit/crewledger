"use strict";

(function(){

const page=document.createElement("section");

page.id="tax";
page.className="page";

page.innerHTML=`

<div class="hero">
<h2>Annual Financial Records</h2>
<p>Organize production, invoices, expenses,
labor, mileage and equipment records.</p>
</div>

<div class="card">

<h3>Reporting Year</h3>

<select id="taxYear"></select>

<button class="primary" id="taxRefresh">
REFRESH REPORT
</button>

<p id="taxStatus" class="muted"></p>

</div>

<div class="card">

<h3>Annual Production</h3>

<div class="grid">

<div class="stat">
<p class="muted">Total Production</p>
<h2 id="taxProduction" class="green">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Jobs Recorded</p>
<h2 id="taxJobs">0</h2>
</div>

<div class="stat">
<p class="muted">Invoiced Amount</p>
<h2 id="taxInvoiced">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Invoices Marked Paid</p>
<h2 id="taxPaid">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Outstanding Invoices</p>
<h2 id="taxOutstanding">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Draft Invoices</p>
<h2 id="taxDraft">$0.00</h2>
</div>

</div>

<p class="muted">
Production represents recorded work.
Invoice totals are grouped by issue year.
Paid invoice status does not establish
the actual date payment was received.
</p>

</div>

<div class="card">

<h3>Annual Business Costs</h3>

<div class="grid">

<div class="stat">
<p class="muted">Recorded Expenses</p>
<h2 id="taxExpenses">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Gross Crew Earnings</p>
<h2 id="taxLabor">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Crew Payments Recorded</p>
<h2 id="taxLaborPaid">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Equipment Service Costs</p>
<h2 id="taxEquipment">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Equipment Costs Not in Expenses</p>
<h2 id="taxEquipmentSeparate">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Equipment Acquisition Values</p>
<h2 id="taxPurchases">$0.00</h2>
</div>

</div>

</div>

<div class="card">

<h3>Production Less Recorded Costs</h3>

<label>

<input type="checkbox" id="taxIncludeLabor">

Subtract gross crew earnings

</label>

<p class="muted">
Only enable if crew earnings are not already
included in recorded expenses.
</p>

<label>

<input type="checkbox" id="taxIncludeEquipment">

Subtract equipment costs not marked in expenses

</label>

<p class="muted">
Verify that these equipment costs do not
duplicate general expenses or crew labor.
</p>

<div class="record">

<p class="muted">Production</p>
<h3 id="taxCalcProduction">$0.00</h3>

<p class="muted">Selected Recorded Costs</p>
<h3 id="taxCalcCosts">$0.00</h3>

<p class="muted">Remaining Production Value</p>
<h2 id="taxRemaining" class="green">$0.00</h2>

</div>

<p class="muted">
This is an operational estimate,
not taxable income, net profit or cash flow.
Equipment purchases, mileage estimates
and recorded labor payments are not
automatically subtracted.
</p>

</div>

<div class="card">

<h3>Expense Categories</h3>

<div id="taxCategories"></div>

</div>

<div class="card">

<h3>Annual Mileage</h3>

<div class="grid">

<div class="stat">
<p class="muted">Business Miles</p>
<h2 id="taxBusinessMiles">0</h2>
</div>

<div class="stat">
<p class="muted">Personal Miles</p>
<h2 id="taxPersonalMiles">0</h2>
</div>

<div class="stat">
<p class="muted">Commuting Miles</p>
<h2 id="taxCommuteMiles">0</h2>
</div>

<div class="stat">
<p class="muted">Reimbursement Estimate</p>
<h2 id="taxMileageValue">$0.00</h2>
</div>

</div>

<p class="muted">
Mileage estimates are based on your
recorded rates, not verified tax deductions.
</p>

</div>

<div class="card">

<h3>Production by Contracting Company</h3>

<div id="taxCompanies"></div>

</div>

<div class="card">

<h3>Annual Crew Earnings</h3>

<div id="taxEmployees"></div>

</div>

<div class="card">

<h3>Equipment Cost Breakdown</h3>

<div id="taxEquipmentList"></div>

</div>

<div class="card">

<h3>Monthly Financial Breakdown</h3>

<div id="taxMonths"></div>

</div>

<div class="card">

<h3>Annual Reports & Exports</h3>

<p class="muted">
Reports use the selected reporting year.
Keep your original receipts and supporting
documents for your accountant.
</p>

<button class="primary" id="taxPrint">
PRINT ANNUAL REPORT / SAVE PDF
</button>

<button class="secondary" id="taxSummaryCSV">
EXPORT ANNUAL SUMMARY
</button>

<button class="secondary" id="taxMonthlyCSV">
EXPORT MONTHLY BREAKDOWN
</button>

<button class="secondary" id="taxExpenseCSV">
EXPORT ANNUAL EXPENSES
</button>

<button class="secondary" id="taxProductionCSV">
EXPORT ANNUAL PRODUCTION
</button>

<button class="secondary" id="taxInvoiceCSV">
EXPORT ANNUAL INVOICES
</button>

<button class="secondary" id="taxLaborCSV">
EXPORT ANNUAL LABOR
</button>

<button class="secondary" id="taxPaymentCSV">
EXPORT CREW PAYMENTS
</button>

<button class="secondary" id="taxMileageCSV">
EXPORT ANNUAL MILEAGE
</button>

<button class="secondary" id="taxEquipmentCSV">
EXPORT EQUIPMENT COSTS
</button>

<button class="secondary" id="taxAcquisitionCSV">
EXPORT EQUIPMENT ACQUISITIONS
</button>

<button class="secondary" id="taxBack">
BACK TO DASHBOARD
</button>

</div>

`;

document.querySelector("main").appendChild(page);

const el=id=>document.getElementById(id);

let report=null;
let loading=false;

const months=[
"January","February","March","April",
"May","June","July","August",
"September","October","November","December"
];

function arr(v){

return Array.isArray(v)?v:[];

}

function sum(list,fn){

return list.reduce(
(s,r)=>s+(Number(fn(r))||0),0
);

}

function dollars(cents){

return money(cents/100);

}

function decimal(cents){

return (Number(cents||0)/100).toFixed(2);

}

function miles(n){

return Number(n||0).toLocaleString(
"en-US",{maximumFractionDigits:1}
);

}

function group(list,key,value){

const map=new Map();

list.forEach(r=>{

const name=String(key(r)||"Unassigned");

map.set(name,
(map.get(name)||0)+(Number(value(r))||0)
);

});

return [...map.entries()].sort(
(a,b)=>b[1]-a[1]
);

}

function invoiceTotal(r){

return sum(arr(r.items),i=>i.amount);

}

function readExpenses(){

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

request.onerror=()=>reject(
new Error("Unable to open expense database.")
);

request.onblocked=()=>reject(
new Error("Expense database is blocked.")
);

request.onsuccess=()=>{

const database=request.result;

try{

const tx=database.transaction(
"expenses","readonly"
);

const query=tx.objectStore(
"expenses"
).getAll();

let records=[];

query.onsuccess=()=>{

records=query.result||[];

};

tx.oncomplete=()=>{

database.close();
resolve(records);

};

tx.onerror=()=>{

database.close();

reject(new Error(
"Unable to read expense records."
));

};

tx.onabort=()=>{

database.close();

reject(new Error(
"Expense database transaction aborted."
));

};

}catch(error){

database.close();
reject(error);

}

};

});

}

function populateYears(expenses=[]){

const current=new Date().getFullYear();

const years=new Set([
current,current-1,current-2
]);

const add=value=>{

const match=String(value||"")
.match(/^(\d{4})-/);

if(match){

const year=Number(match[1]);

if(year>=1900&&year<=2100)
years.add(year);

}

};

[
...arr(db.jobs),
...arr(db.laborEntries),
...arr(db.laborPayments),
...arr(db.mileageTrips),
...arr(db.equipmentServices),
...expenses

].forEach(r=>add(r.date));

arr(db.invoices).forEach(
r=>add(r.issued)
);

arr(db.equipment).forEach(
r=>add(r.acquired)
);

const previous=el("taxYear").value;

el("taxYear").innerHTML=
[...years].sort((a,b)=>b-a)
.map(y=>`<option value="${y}">${y}</option>`)
.join("");

el("taxYear").value=
years.has(Number(previous))?
previous:String(current);

}

function buildReport(year,expenses){

const inYear=value=>
String(value||"").startsWith(year+"-");

const jobs=arr(db.jobs).filter(
r=>inYear(r.date)
);

const invoices=arr(db.invoices).filter(
r=>inYear(r.issued)
);

const expenseList=expenses.filter(
r=>inYear(r.date)
);

const labor=arr(db.laborEntries).filter(
r=>inYear(r.date)
);

const payments=arr(db.laborPayments).filter(
r=>inYear(r.date)
);

const mileage=arr(db.mileageTrips).filter(
r=>inYear(r.date)
);

const equipment=arr(db.equipmentServices).filter(
r=>inYear(r.date)
);

const purchases=arr(db.equipment).filter(
r=>inYear(r.acquired)
);

const completed=equipment.filter(
r=>r.status==="Completed"
);

const separate=completed.filter(
r=>r.expenseLinked===false
);

const businessMileage=mileage.filter(
r=>r.type==="business"
);

const issuedInvoices=invoices.filter(
r=>["submitted","paid","overdue"]
.includes(String(r.status).toLowerCase())
);

const paidInvoices=invoices.filter(
r=>String(r.status).toLowerCase()==="paid"
);

const outstandingInvoices=invoices.filter(
r=>["submitted","overdue"]
.includes(String(r.status).toLowerCase())
);

const draftInvoices=invoices.filter(
r=>String(r.status).toLowerCase()==="draft"
);

const monthly=months.map((name,index)=>{

const prefix=year+"-"+
String(index+1).padStart(2,"0");

const match=r=>
String(r.date||"").startsWith(prefix);

return {

name,

production:sum(
jobs.filter(match),jobTotal
),

expenses:sum(
expenseList.filter(match),r=>r.amount
),

labor:sum(
labor.filter(match),r=>r.amount
),

payments:sum(
payments.filter(match),r=>r.amount
),

equipment:sum(
completed.filter(match),r=>r.amount
),

separateEquipment:sum(
separate.filter(match),r=>r.amount
),

businessMiles:sum(
businessMileage.filter(match),r=>r.miles
)

};

});

return {

year,jobs,invoices,expenses:expenseList,
labor,payments,mileage,equipment,purchases,
monthly,

production:sum(jobs,jobTotal),

invoiced:sum(issuedInvoices,invoiceTotal),

paid:sum(paidInvoices,invoiceTotal),

outstanding:sum(
outstandingInvoices,invoiceTotal
),

draft:sum(draftInvoices,invoiceTotal),

expenseTotal:sum(expenseList,r=>r.amount),

laborTotal:sum(labor,r=>r.amount),

paymentTotal:sum(payments,r=>r.amount),

equipmentTotal:sum(completed,r=>r.amount),

separateTotal:sum(separate,r=>r.amount),

purchaseTotal:sum(purchases,r=>r.price),

businessMiles:sum(businessMileage,r=>r.miles),

personalMiles:sum(
mileage.filter(r=>r.type==="personal"),
r=>r.miles
),

commutingMiles:sum(
mileage.filter(r=>r.type==="commuting"),
r=>r.miles
),

mileageValue:sum(
businessMileage,r=>r.reimbursement
),

categories:group(
expenseList,r=>r.category,r=>r.amount
),

companies:group(
jobs,r=>r.company,jobTotal
),

employees:group(
labor,r=>r.employeeName,r=>r.amount
),

equipmentGroups:group(
completed,r=>r.equipmentName,r=>r.amount
)

};

}

function renderGroups(id,list){

el(id).innerHTML=list.length?

list.map(([name,value])=>`

<div class="record">

<div class="row">

<strong>${esc(name)}</strong>

<strong>${dollars(value)}</strong>

</div>

</div>

`).join(""):

'<p class="muted">No records for this year.</p>';

}

function selectedCosts(r){

return r.expenseTotal+

(el("taxIncludeLabor").checked?
r.laborTotal:0)+

(el("taxIncludeEquipment").checked?
r.separateTotal:0);

}

function renderEstimate(){

if(!report)return;

const costs=selectedCosts(report);

const remaining=report.production-costs;

el("taxCalcProduction").textContent=
dollars(report.production);

el("taxCalcCosts").textContent=
dollars(costs);

el("taxRemaining").textContent=
dollars(remaining);

el("taxRemaining").style.color=
remaining<0?"#ef4444":"#22c55e";

}

el("taxIncludeLabor").onchange=renderEstimate;

el("taxIncludeEquipment").onchange=renderEstimate;

function renderReport(){

if(!report)return;

const r=report;

const values={

taxProduction:r.production,
taxInvoiced:r.invoiced,
taxPaid:r.paid,
taxOutstanding:r.outstanding,
taxDraft:r.draft,
taxExpenses:r.expenseTotal,
taxLabor:r.laborTotal,
taxLaborPaid:r.paymentTotal,
taxEquipment:r.equipmentTotal,
taxEquipmentSeparate:r.separateTotal,
taxPurchases:r.purchaseTotal,
taxMileageValue:r.mileageValue

};

Object.entries(values).forEach(([id,value])=>{

el(id).textContent=dollars(value);

});

el("taxJobs").textContent=r.jobs.length;

el("taxBusinessMiles").textContent=
miles(r.businessMiles)+" mi";

el("taxPersonalMiles").textContent=
miles(r.personalMiles)+" mi";

el("taxCommuteMiles").textContent=
miles(r.commutingMiles)+" mi";

renderGroups("taxCategories",r.categories);

renderGroups("taxCompanies",r.companies);

renderGroups("taxEmployees",r.employees);

renderGroups(
"taxEquipmentList",r.equipmentGroups
);

el("taxMonths").innerHTML=r.monthly.map(m=>`

<div class="record">

<h3>${m.name}</h3>

<p>Production:
<strong>${dollars(m.production)}</strong></p>

<p>Expenses: ${dollars(m.expenses)}</p>

<p>Gross Labor: ${dollars(m.labor)}</p>

<p>Crew Payments: ${dollars(m.payments)}</p>

<p>Equipment Services:
${dollars(m.equipment)}</p>

<p>Business Mileage:
${miles(m.businessMiles)} mi</p>

</div>

`).join("");

renderEstimate();

}

function setExportEnabled(enabled){

page.querySelectorAll(
'button[id$="CSV"],#taxPrint'
).forEach(b=>{

b.disabled=!enabled;

});

}

async function refreshReport(){

if(loading)return;

loading=true;
report=null;

setExportEnabled(false);

el("taxYear").disabled=true;

el("taxRefresh").disabled=true;

el("taxStatus").textContent=
"Loading annual records...";

try{

const expenses=await readExpenses();

populateYears(expenses);

const year=el("taxYear").value;

report=buildReport(year,expenses);

renderReport();

setExportEnabled(true);

el("taxStatus").textContent=
"Report ready for "+year+
". Refresh after changing other records.";

}catch(error){

report=null;

[
"taxProduction","taxJobs","taxInvoiced",
"taxPaid","taxOutstanding","taxDraft",
"taxExpenses","taxLabor","taxLaborPaid",
"taxEquipment","taxEquipmentSeparate",
"taxPurchases","taxBusinessMiles",
"taxPersonalMiles","taxCommuteMiles",
"taxMileageValue","taxCalcProduction",
"taxCalcCosts","taxRemaining"

].forEach(id=>{

el(id).textContent="Unavailable";

});

[
"taxCategories","taxCompanies",
"taxEmployees","taxEquipmentList",
"taxMonths"

].forEach(id=>{

el(id).textContent="Report unavailable.";

});

el("taxStatus").textContent=
"Unable to complete report: "+error.message;

}finally{

loading=false;

el("taxYear").disabled=false;

el("taxRefresh").disabled=false;

}

}

el("taxYear").onchange=refreshReport;

el("taxRefresh").onclick=refreshReport;

function exportRows(name,rows){

if(!report){

alert("Refresh the annual report first.");

return;

}

download(

"crewledger-"+name+"-"+report.year+".csv",

rows.map(r=>r.map(csv).join(",")).join("\n"),

"text/csv"

);

}

function summaryRows(r){

return [

["Reporting Year",r.year],

["Business",db.settings.businessName||""],

["Production",decimal(r.production)],

["Jobs Recorded",r.jobs.length],

["Issued Invoices",decimal(r.invoiced)],

["Invoices Marked Paid",decimal(r.paid)],

["Outstanding Invoices",decimal(r.outstanding)],

["Draft Invoices",decimal(r.draft)],

["Recorded Expenses",decimal(r.expenseTotal)],

["Gross Crew Earnings",decimal(r.laborTotal)],

["Recorded Crew Payments",decimal(r.paymentTotal)],

["Completed Equipment Services",
decimal(r.equipmentTotal)],

["Equipment Costs Not Marked in Expenses",
decimal(r.separateTotal)],

["Equipment Acquisition Values",
decimal(r.purchaseTotal)],

["Business Miles",r.businessMiles],

["Personal Miles",r.personalMiles],

["Commuting Miles",r.commutingMiles],

["Mileage Reimbursement Estimate",
decimal(r.mileageValue)],

["Subtract Gross Labor",
el("taxIncludeLabor").checked?"Yes":"No"],

["Subtract Separate Equipment Costs",
el("taxIncludeEquipment").checked?"Yes":"No"],

["Selected Recorded Costs",
decimal(selectedCosts(r))],

["Production Less Selected Costs",
decimal(r.production-selectedCosts(r))],

["Notice",
"Operational report, not taxable income or net profit"],

["Invoice Notice",
"Grouped by issue year, not payment date"]

];

}

el("taxSummaryCSV").onclick=()=>{

if(!report)return;

exportRows("annual-summary",[

["Metric","Value"],

...summaryRows(report),

["",""],

["Expense Category","Amount"],

...report.categories.map(
([name,value])=>[name,decimal(value)]
),

["",""],

["Contracting Company","Production"],

...report.companies.map(
([name,value])=>[name,decimal(value)]
)

]);

};

el("taxMonthlyCSV").onclick=()=>{

if(!report)return;

exportRows("monthly-summary",[

["Month","Production","Expenses",
"Gross Labor","Crew Payments",
"Equipment Services",
"Equipment Not in Expenses",
"Business Miles"],

...report.monthly.map(m=>[

m.name,
decimal(m.production),
decimal(m.expenses),
decimal(m.labor),
decimal(m.payments),
decimal(m.equipment),
decimal(m.separateEquipment),
m.businessMiles

])

]);

};

el("taxExpenseCSV").onclick=()=>{

if(!report)return;

exportRows("annual-expenses",[

["Date","Vendor","Category","Amount",
"Payment Method","Company","Work Order",
"Crew","Receipt Attached","Notes"],

...report.expenses.map(r=>[

r.date,r.vendor,r.category,
decimal(r.amount),r.method,
r.company,r.order,r.crew,
r.photo?"Yes":"No",r.notes

])

]);

};

el("taxProductionCSV").onclick=()=>{

if(!report)return;

exportRows("annual-production",[

["Date","Company","Work Order",
"Location","Crew","Billing Code",
"Description","Unit","Quantity",
"Rate","Line Total","Notes"],

...report.jobs.flatMap(r=>

arr(r.items).map(i=>[

r.date,r.company,r.order,
r.location,r.crew,i.code,
i.description,i.unit,i.qty,
i.rate,decimal(lineTotal(i)),r.notes

])

)

]);

};

el("taxInvoiceCSV").onclick=()=>{

if(!report)return;

exportRows("annual-invoices",[

["Invoice Number","Company",
"Issue Date","Due Date",
"Status","Invoice Total","Notes"],

...report.invoices.map(r=>[

r.number,r.company,r.issued,r.due,
r.status,decimal(invoiceTotal(r)),r.notes

])

]);

};

el("taxLaborCSV").onclick=()=>{

if(!report)return;

exportRows("annual-labor",[

["Date","Employee","Crew","Company",
"Work Order","Pay Type","Rate",
"Regular Hours","Overtime Hours",
"Overtime Multiplier","Quantity",
"Gross Earnings","Notes"],

...report.labor.map(r=>[

r.date,r.employeeName,r.crew,
r.company,r.order,r.type,r.rate,
r.regular,r.overtime,r.multiplier,
r.qty,decimal(r.amount),r.notes

])

]);

};

el("taxPaymentCSV").onclick=()=>{

if(!report)return;

exportRows("annual-crew-payments",[

["Date","Employee","Payment Amount",
"Method","Notes"],

...report.payments.map(r=>[

r.date,r.employeeName,
decimal(r.amount),r.method,r.notes

])

]);

};

el("taxMileageCSV").onclick=()=>{

if(!report)return;

exportRows("annual-mileage",[

["Date","Vehicle","Driver","Classification",
"Starting Location","Destination",
"Business Purpose","Company","Work Order",
"Starting Odometer","Ending Odometer",
"Miles","Rate","Reimbursement Estimate",
"Notes"],

...report.mileage.map(r=>[

r.date,r.vehicleName,r.driver,r.type,
r.start,r.end,r.purpose,r.company,r.order,
r.odoStart??"",r.odoEnd??"",r.miles,
r.rate,decimal(r.reimbursement),r.notes

])

]);

};

el("taxEquipmentCSV").onclick=()=>{

if(!report)return;

exportRows("annual-equipment-services",[

["Date","Equipment","Crew","Type",
"Description","Vendor","Company",
"Work Order","Labor","Parts","Other",
"Total Cost","Status",
"Recorded in Expenses","Notes"],

...report.equipment.map(r=>[

r.date,r.equipmentName,r.crew,r.type,
r.description,r.vendor,r.company,r.order,
decimal(r.labor),decimal(r.parts),
decimal(r.other),decimal(r.amount),
r.status,r.expenseLinked===true?"Yes":
r.expenseLinked===false?"No":"Unknown",
r.notes

])

]);

};

el("taxAcquisitionCSV").onclick=()=>{

if(!report)return;

exportRows("annual-equipment-acquisitions",[

["Acquisition Date","Equipment","Type",
"Unit","Ownership","Acquisition Value",
"Monthly Cost","Status","Notes"],

...report.purchases.map(r=>[

r.acquired,r.name,r.type,r.unit,
r.ownership,decimal(r.price),
decimal(r.recurring),r.status,r.notes

])

]);

};

function printTable(headers,rows){

return `

<table>

<thead>

<tr>

${headers.map(h=>`
<th>${esc(h)}</th>
`).join("")}

</tr>

</thead>

<tbody>

${rows.map(row=>`

<tr>

${row.map(value=>`
<td>${esc(String(value??""))}</td>
`).join("")}

</tr>

`).join("")}

</tbody>

</table>

`;

}

el("taxPrint").onclick=()=>{

if(!report)return;

const r=report;

const win=window.open("","_blank");

if(!win){

alert("Allow pop-ups to print the report.");

return;

}

const business=db.settings.businessName||
"CrewLedger Business";

const summary=summaryRows(r);

const html=`

<!DOCTYPE html>

<html>

<head>

<meta charset="UTF-8">

<title>
CrewLedger Annual Report ${esc(r.year)}
</title>

<style>

body{
font-family:Arial,sans-serif;
color:#172334;
padding:24px;
font-size:12px;
}

h1{
font-size:26px;
margin-bottom:4px;
}

h2{
border-bottom:2px solid #e99516;
padding-bottom:6px;
margin-top:28px;
}

table{
width:100%;
border-collapse:collapse;
margin:12px 0;
}

th,td{
border:1px solid #d7dde5;
padding:8px;
text-align:left;
overflow-wrap:anywhere;
}

th{
background:#172334;
color:white;
}

tr{
break-inside:avoid;
}

thead{
display:table-header-group;
}

.notice{
background:#f2f4f7;
padding:14px;
margin-top:20px;
}

button{
padding:12px;
margin-bottom:15px;
}

@media print{

button{display:none}

body{padding:0}

}

</style>

</head>

<body>

<button onclick="window.print()">
Print / Save as PDF
</button>

<h1>CREWLEDGER</h1>

<p>Less paperwork. More production.</p>

<h2>Annual Financial Records — ${esc(r.year)}</h2>

<p><strong>${esc(business)}</strong></p>

<p>Prepared: ${esc(date())}</p>

<h2>Annual Summary</h2>

${printTable(
["Metric","Value"],summary
)}

<h2>Expense Categories</h2>

${printTable(

["Category","Amount"],

r.categories.map(
([name,value])=>[name,dollars(value)]
)

)}

<h2>Production by Company</h2>

${printTable(

["Company","Production"],

r.companies.map(
([name,value])=>[name,dollars(value)]
)

)}

<h2>Crew Earnings</h2>

${printTable(

["Employee","Gross Earnings"],

r.employees.map(
([name,value])=>[name,dollars(value)]
)

)}

<h2>Equipment Service Costs</h2>

${printTable(

["Equipment","Completed Costs"],

r.equipmentGroups.map(
([name,value])=>[name,dollars(value)]
)

)}

<h2>Monthly Breakdown</h2>

${printTable(

["Month","Production","Expenses",
"Labor","Equipment","Business Miles"],

r.monthly.map(m=>[

m.name,
dollars(m.production),
dollars(m.expenses),
dollars(m.labor),
dollars(m.equipment),
miles(m.businessMiles)

])

)}

<div class="notice">

<strong>Important Accounting Notice</strong>

<p>
This report summarizes records entered
into CrewLedger. It is not a tax return,
audited financial statement or calculation
of taxable income.
</p>

<p>
Production and invoice values may differ
from actual cash receipts. Invoice payment
dates are not established by paid status.
</p>

<p>
Review possible duplicate costs, payroll
obligations, equipment depreciation and
mileage eligibility with your accountant.
</p>

<p>
Original receipts and supporting documents
should be retained separately.
</p>

</div>

</body>

</html>

`;

win.document.open();

win.document.write(html);

win.document.close();

};

function openTax(){

populateYears();

show("tax");

refreshReport();

}

el("taxBack").onclick=()=>show("home");

document.querySelectorAll(
"#home button,#home .tile"
).forEach(b=>{

const text=b.textContent.toLowerCase();

if(text.includes("tax records")||
text.includes("annual financial")||
text.includes("annual tax")){

b.removeAttribute("onclick");

b.onclick=e=>{

e.preventDefault();

e.stopPropagation();

openTax();

};

}

});

populateYears();

setExportEnabled(false);

document.querySelectorAll("#settings p")
.forEach(p=>{

if(p.textContent.includes("Version 0.8.0"))
p.textContent="Version 0.9.0";

});

})();
