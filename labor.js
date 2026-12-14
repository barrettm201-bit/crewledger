"use strict";

(function(){

let editingEmployee=null;
let editingTime=null;
let laborOffset=0;

const employees=()=>db.employees||[];
const entries=()=>db.laborEntries||[];
const payments=()=>db.laborPayments||[];

const page=document.createElement("section");

page.id="labor";
page.className="page";

page.innerHTML=`

<div class="hero">
<h2>Crew Labor</h2>
<p>Manage your crew, earnings and labor costs.</p>
</div>

<div class="card">

<h3>Weekly Labor Summary</h3>

<div class="row">
<button class="secondary small" id="laborPrev">Previous</button>
<button class="secondary small" id="laborNext">Next</button>
</div>

<p id="laborWeek" class="muted"></p>

<div class="grid">

<div class="stat">
<p class="muted">Gross Earnings</p>
<h2 id="laborGross">$0.00</h2>
</div>

<div class="stat">
<p class="muted">Hours Worked</p>
<h2 id="laborHours">0</h2>
</div>

<div class="stat">
<p class="muted">Active Employees</p>
<h2 id="laborActive">0</h2>
</div>

<div class="stat">
<p class="muted">Unpaid Earnings</p>
<h2 id="laborUnpaid">$0.00</h2>
</div>

</div>

</div>

<div class="card">

<h3 id="employeeTitle">Add Employee</h3>

<form id="employeeForm">

<label>Employee Name</label>
<input id="employeeName" required maxlength="100">

<label>Crew Assignment</label>
<input id="employeeCrew" placeholder="Crew 01">

<label>Phone (optional)</label>
<input id="employeePhone" type="tel">

<label>Pay Type</label>

<select id="employeeType">
<option value="hourly">Hourly</option>
<option value="daily">Daily</option>
<option value="production">Production Based</option>
</select>

<label id="employeeRateLabel">Hourly Pay Rate ($)</label>

<input id="employeeRate" type="number"
min="0" max="1000000" step="0.01" required>

<label>Overtime Multiplier</label>

<input id="employeeOT" type="number"
min="1" max="10" step="0.1" value="1.5" required>

<label>Status</label>

<select id="employeeStatus">
<option value="active">Active</option>
<option value="inactive">Inactive</option>
</select>

<button class="primary" type="submit">
SAVE EMPLOYEE
</button>

<button class="secondary" type="button"
id="employeeClear">Clear</button>

</form>

</div>

<div class="card">

<h3>Employee Directory</h3>

<div id="employeeList"></div>

</div>

<div class="card">

<h3 id="timeTitle">Add Daily Timesheet</h3>

<form id="timeForm">

<label>Employee</label>

<select id="timeEmployee" required></select>

<label>Work Date</label>

<input id="timeDate" type="date" required>

<label>Contracting Company</label>

<input id="timeCompany"
placeholder="Company name">

<label>Work Order</label>

<input id="timeOrder"
placeholder="Optional work order">

<label>Pay Type</label>

<select id="timeType">
<option value="hourly">Hourly</option>
<option value="daily">Daily</option>
<option value="production">Production Based</option>
</select>

<label id="timeRateLabel">Pay Rate ($)</label>

<input id="timeRate" type="number"
min="0" max="1000000" step="0.01" required>

<label>Regular Hours</label>

<input id="timeRegular" type="number"
min="0" max="24" step="0.01" value="0">

<label>Overtime Hours</label>

<input id="timeOvertime" type="number"
min="0" max="24" step="0.01" value="0">

<div id="timeOTWrap">

<label>Overtime Multiplier</label>

<input id="timeOT" type="number"
min="1" max="10" step="0.1" value="1.5">

</div>

<div id="timeQtyWrap" style="display:none">

<label id="timeQtyLabel">Quantity</label>

<input id="timeQty" type="number"
min="0" max="1000000" step="0.01" value="1">

</div>

<label>Notes</label>

<textarea id="timeNotes"
placeholder="Daily work details"></textarea>

<div class="record">

<p class="muted">Estimated Gross Earnings</p>

<h2 id="timeEstimate" class="green">$0.00</h2>

</div>

<button class="primary" type="submit">
SAVE TIMESHEET
</button>

<button class="secondary" type="button"
id="timeClear">Clear</button>

</form>

</div>

<div class="card">

<h3>Weekly Employee Earnings</h3>

<div id="weeklyEmployeeList"></div>

</div>

<div class="card">

<h3>Weekly Timesheets</h3>

<div id="timeList"></div>

</div>

<div class="card">

<h3>Record Payment</h3>

<p class="muted">
Record payments made outside CrewLedger.
This does not transfer money.
</p>

<form id="paymentForm">

<label>Employee</label>

<select id="paymentEmployee" required></select>

<label>Payment Date</label>

<input id="paymentDate" type="date" required>

<label>Amount ($)</label>

<input id="paymentAmount" type="number"
min="0.01" max="1000000" step="0.01" required>

<label>Payment Method</label>

<select id="paymentMethod">
<option>Cash</option>
<option>Check</option>
<option>Direct Deposit</option>
<option>Bank Transfer</option>
<option>Other</option>
</select>

<label>Reference or Notes</label>

<input id="paymentNotes">

<button class="primary" type="submit">
RECORD PAYMENT
</button>

</form>

</div>

<div class="card">

<h3>Payment History</h3>

<div id="paymentList"></div>

</div>

<div class="card">

<h3>Weekly Financial Summary</h3>

<div id="laborFinancial"></div>

<p class="muted">
Production less recorded labor and expenses.
This is not taxable profit or cash flow.
</p>

</div>

<div class="card">

<h3>Labor Reports</h3>

<button class="primary" id="laborCSV">
EXPORT WEEKLY LABOR CSV
</button>

<button class="secondary" id="paymentCSV">
EXPORT PAYMENT HISTORY CSV
</button>

<button class="secondary" id="laborBack">
BACK TO DASHBOARD
</button>

</div>

`;

document.querySelector("main").appendChild(page);

const el=id=>document.getElementById(id);

function number(id){

return Number(el(id).value||0);

}

function cents(n){

return Math.round(n*100);

}

function dollars(n){

return money(n/100);

}

function nameOf(id){

return employees().find(e=>e.id===id)?.name
||"Unknown employee";

}

function sum(list,key){

return list.reduce((s,r)=>s+Number(r[key]||0),0);

}

function persist(key,value){

if(!save({...db,[key]:value})){

alert("Unable to save labor records.");

return false;

}

return true;

}

function laborWeek(){

return week(laborOffset);

}

function weeklyEntries(){

const [start,end]=laborWeek();

return entries().filter(t=>
t.date>=start&&t.date<=end
);

}

function employeeOptions(){

["timeEmployee","paymentEmployee"].forEach(id=>{

const select=el(id);

const previous=select.value;

select.innerHTML=
'<option value="">Select employee</option>'+
employees().map(e=>`

<option value="${esc(e.id)}">

${esc(e.name)}
${e.status==="inactive"?" (Inactive)":""}

</option>

`).join("");

if(employees().some(e=>e.id===previous))
select.value=previous;

});

}

function employeeRateLabel(){

const type=el("employeeType").value;

el("employeeRateLabel").textContent=
type==="hourly"?"Hourly Pay Rate ($)":
type==="daily"?"Daily Pay Rate ($)":
"Pay Per Production Unit ($)";

}

function resetEmployee(){

editingEmployee=null;

el("employeeForm").reset();

el("employeeOT").value="1.5";

el("employeeTitle").textContent="Add Employee";

employeeRateLabel();

}

el("employeeType").onchange=employeeRateLabel;

el("employeeClear").onclick=resetEmployee;

el("employeeForm").onsubmit=e=>{

e.preventDefault();

const name=el("employeeName").value.trim();

if(!name){

alert("Enter an employee name.");

return;

}

const employee={

id:editingEmployee||uid(),
name,
crew:el("employeeCrew").value.trim(),
phone:el("employeePhone").value.trim(),
type:el("employeeType").value,
rate:number("employeeRate"),
ot:number("employeeOT"),
status:el("employeeStatus").value

};

if(!Number.isFinite(employee.rate)||
employee.rate<0||
employee.ot<1){

alert("Enter valid pay rates.");

return;

}

const next=employees().filter(
r=>r.id!==employee.id
);

next.push(employee);

if(!persist("employees",next))return;

resetEmployee();

renderLabor();

alert("Employee saved.");

};

function editEmployee(id){

const e=employees().find(r=>r.id===id);

if(!e)return;

editingEmployee=id;

el("employeeTitle").textContent="Edit Employee";

el("employeeName").value=e.name;
el("employeeCrew").value=e.crew;
el("employeePhone").value=e.phone;
el("employeeType").value=e.type;
el("employeeRate").value=e.rate;
el("employeeOT").value=e.ot;
el("employeeStatus").value=e.status;

employeeRateLabel();

el("employeeForm").scrollIntoView({
behavior:"smooth"
});

}

function renderEmployees(){

el("employeeList").innerHTML=
employees().length?
employees().map(e=>`

<div class="record">

<h3>${esc(e.name)}</h3>

<p>${esc(e.crew||"No crew assigned")}</p>

<p class="muted">

${esc(e.type)} · ${money(e.rate)}

${e.type==="hourly"?"/ hour":
e.type==="daily"?"/ day":"/ unit"}

</p>

<p>${esc(e.status.toUpperCase())}</p>

<button class="secondary small"
data-employee="${esc(e.id)}">

Edit Employee

</button>

</div>

`).join(""):

'<p class="muted">No employees added yet.</p>';

el("employeeList")
.querySelectorAll("[data-employee]")
.forEach(b=>{

b.onclick=()=>editEmployee(b.dataset.employee);

});

}

function updateTimeType(){

const type=el("timeType").value;

el("timeQtyWrap").style.display=
type==="hourly"?"none":"block";

el("timeOTWrap").style.display=
type==="hourly"?"block":"none";

el("timeQtyLabel").textContent=
type==="daily"?"Days Worked":"Production Units";

el("timeRateLabel").textContent=
type==="hourly"?"Hourly Rate ($)":
type==="daily"?"Daily Rate ($)":
"Rate Per Unit ($)";

estimate();

}

function calculate(){

const type=el("timeType").value;

const rate=number("timeRate");

const regular=number("timeRegular");

const overtime=number("timeOvertime");

const multiplier=number("timeOT");

const qty=number("timeQty");

if(type==="hourly"){

return cents(regular*rate+
overtime*rate*multiplier);

}

return cents(qty*rate);

}

function estimate(){

el("timeEstimate").textContent=
dollars(calculate());

}

function fillEmployeeRate(){

const e=employees().find(
r=>r.id===el("timeEmployee").value
);

if(!e)return;

el("timeType").value=e.type;
el("timeRate").value=e.rate;
el("timeOT").value=e.ot;

updateTimeType();

}

el("timeEmployee").onchange=fillEmployeeRate;

el("timeType").onchange=updateTimeType;

["timeRate","timeRegular","timeOvertime",
"timeOT","timeQty"].forEach(id=>{

el(id).oninput=estimate;

});

function resetTime(){

editingTime=null;

el("timeForm").reset();

el("timeTitle").textContent="Add Daily Timesheet";

el("timeDate").value=date();
el("timeOT").value="1.5";
el("timeQty").value="1";

updateTimeType();

}

el("timeClear").onclick=resetTime;

el("timeForm").onsubmit=e=>{

e.preventDefault();

const employee=employees().find(
r=>r.id===el("timeEmployee").value
);

if(!employee){

alert("Select an employee.");

return;

}

if(employee.status==="inactive"&&!editingTime){

alert("This employee is inactive.");

return;

}

const regular=number("timeRegular");

const overtime=number("timeOvertime");

if(regular<0||overtime<0||
regular+overtime>24){

alert("Total daily hours must be between 0 and 24.");

return;

}

const type=el("timeType").value;

if(type==="hourly"&&regular+overtime<=0){

alert("Enter hours worked.");

return;

}

if(type!=="hourly"&&number("timeQty")<=0){

alert("Enter days or production units.");

return;

}

const amount=calculate();

if(!Number.isSafeInteger(amount)||amount<0){

alert("Invalid earnings amount.");

return;

}

const record={

id:editingTime||uid(),
employeeId:employee.id,
employeeName:employee.name,
crew:employee.crew,
date:el("timeDate").value,
company:el("timeCompany").value.trim(),
order:el("timeOrder").value.trim(),
type,
rate:number("timeRate"),
regular,
overtime,
multiplier:number("timeOT"),
qty:type==="hourly"?0:number("timeQty"),
amount,
notes:el("timeNotes").value.trim()

};

const otherEntries=entries().filter(
r=>r.id!==record.id
);

const existingHours=otherEntries.filter(
r=>r.employeeId===record.employeeId&&
r.date===record.date
).reduce((s,r)=>s+r.regular+r.overtime,0);

if(existingHours+regular+overtime>24){

alert("This employee already has hours recorded for this date. Total hours cannot exceed 24.");

return;

}

if(type==="hourly"){

const [start,end]=weekForDate(record.date);

const weeklyHours=otherEntries.filter(
r=>r.employeeId===record.employeeId&&
r.date>=start&&r.date<=end
).reduce((s,r)=>s+r.regular+r.overtime,0);

if(weeklyHours+regular+overtime>40){

if(!confirm(
"Recorded weekly hours exceed 40. "+
"Verify overtime requirements before saving."
))return;

}

}

if(!persist("laborEntries",[
...otherEntries,record
]))return;

resetTime();

renderLabor();

alert("Timesheet saved.");

};

function weekForDate(value){

const d=new Date(value+"T12:00:00");

const startDay=Number(db.settings.weekStart??1);

const day=Number.isInteger(startDay)&&
startDay>=0&&startDay<=6?startDay:1;

d.setDate(d.getDate()-
((d.getDay()-day+7)%7));

const start=date(d);

d.setDate(d.getDate()+6);

return [start,date(d)];

}

function editTime(id){

const t=entries().find(r=>r.id===id);

if(!t)return;

editingTime=id;

el("timeTitle").textContent="Edit Timesheet";

el("timeEmployee").value=t.employeeId;
el("timeDate").value=t.date;
el("timeCompany").value=t.company;
el("timeOrder").value=t.order;
el("timeType").value=t.type;
el("timeRate").value=t.rate;
el("timeRegular").value=t.regular;
el("timeOvertime").value=t.overtime;
el("timeOT").value=t.multiplier;
el("timeQty").value=t.qty;
el("timeNotes").value=t.notes;

updateTimeType();

el("timeForm").scrollIntoView({
behavior:"smooth"
});

}

function deleteTime(id){

if(!confirm("Delete this timesheet?"))return;

if(!persist("laborEntries",
entries().filter(r=>r.id!==id)))return;

if(editingTime===id)resetTime();

renderLabor();

}

function renderTimes(){

const list=weeklyEntries().sort(
(a,b)=>b.date.localeCompare(a.date)
);

el("timeList").innerHTML=list.length?
list.map(t=>`

<div class="record">

<div class="row">

<strong>${esc(t.employeeName)}</strong>

<strong class="green">

${dollars(t.amount)}

</strong>

</div>

<p>${esc(t.date)} · ${esc(t.crew||"No crew")}</p>

<p class="muted">

${esc(t.company||"No company")}

${esc(t.order||"")}

</p>

<p>

${t.type==="hourly"?
`${t.regular} regular hrs · ${t.overtime} OT hrs`:
`${t.qty} ${t.type==="daily"?"days":"units"}`}

</p>

<p>${esc(t.notes||"")}</p>

<button class="secondary small"
data-edit-time="${esc(t.id)}">Edit</button>

<button class="danger small"
data-delete-time="${esc(t.id)}">Delete</button>

</div>

`).join(""):

'<p class="muted">No timesheets this week.</p>';

el("timeList")
.querySelectorAll("[data-edit-time]")
.forEach(b=>{

b.onclick=()=>editTime(b.dataset.editTime);

});

el("timeList")
.querySelectorAll("[data-delete-time]")
.forEach(b=>{

b.onclick=()=>deleteTime(b.dataset.deleteTime);

});

}

el("paymentForm").onsubmit=e=>{

e.preventDefault();

const employee=employees().find(
r=>r.id===el("paymentEmployee").value
);

const amount=cents(number("paymentAmount"));

if(!employee||amount<=0||
!Number.isSafeInteger(amount)){

alert("Select an employee and valid amount.");

return;

}

const record={

id:uid(),
employeeId:employee.id,
employeeName:employee.name,
date:el("paymentDate").value,
amount,
method:el("paymentMethod").value,
notes:el("paymentNotes").value.trim()

};

if(!confirm(
"Record "+dollars(amount)+
" paid to "+employee.name+"?"
))return;

if(!persist("laborPayments",[
...payments(),record
]))return;

el("paymentForm").reset();

el("paymentDate").value=date();

renderLabor();

alert("Payment recorded.");

};

function renderPayments(){

const list=[...payments()].sort(
(a,b)=>b.date.localeCompare(a.date)
);

el("paymentList").innerHTML=list.length?
list.map(p=>`

<div class="record">

<div class="row">

<strong>${esc(p.employeeName)}</strong>

<strong>${dollars(p.amount)}</strong>

</div>

<p>${esc(p.date)} · ${esc(p.method)}</p>

<p>${esc(p.notes||"")}</p>

<button class="danger small"
data-delete-payment="${esc(p.id)}">

Remove Payment Record

</button>

</div>

`).join(""):

'<p class="muted">No payments recorded.</p>';

el("paymentList")
.querySelectorAll("[data-delete-payment]")
.forEach(b=>{

b.onclick=()=>{

if(!confirm(
"Remove this payment record? "+
"This does not reverse an actual payment."
))return;

if(persist("laborPayments",
payments().filter(
p=>p.id!==b.dataset.deletePayment
)))renderLabor();

};

});

}

function balance(id){

return sum(entries().filter(
t=>t.employeeId===id
),"amount")-

sum(payments().filter(
p=>p.employeeId===id
),"amount");

}

function renderSummary(){

const list=weeklyEntries();

const [start,end]=laborWeek();

el("laborWeek").textContent=
start+" through "+end;

el("laborGross").textContent=
dollars(sum(list,"amount"));

el("laborHours").textContent=
Number((sum(list,"regular")+
sum(list,"overtime")).toFixed(2));

el("laborActive").textContent=
employees().filter(
e=>e.status==="active"
).length;

el("laborUnpaid").textContent=
dollars(employees().reduce(
(s,e)=>s+Math.max(0,balance(e.id)),0
));

el("weeklyEmployeeList").innerHTML=
employees().length?
employees().map(e=>{

const records=list.filter(
t=>t.employeeId===e.id
);

const gross=sum(records,"amount");

const outstanding=balance(e.id);

return `

<div class="record">

<h3>${esc(e.name)}</h3>

<p>Weekly gross: ${dollars(gross)}</p>

<p>Weekly hours:
${Number((sum(records,"regular")+
sum(records,"overtime")).toFixed(2))}
</p>

<p>

${outstanding>=0?
"All-time unpaid earnings:":
"Recorded payment credit:"}

${dollars(Math.abs(outstanding))}

</p>

</div>

`;

}).join(""):

'<p class="muted">Add employees to begin.</p>';

}

async function readWeeklyExpenses(start,end){

return new Promise((resolve,reject)=>{

const request=indexedDB.open(
"crewledger_expenses",1
);

request.onupgradeneeded=()=>{

request.transaction.abort();

};

request.onerror=()=>reject(
Error("Expense database unavailable.")
);

request.onsuccess=()=>{

const database=request.result;

try{

const tx=database.transaction(
"expenses","readonly"
);

const query=tx.objectStore("expenses").getAll();

query.onsuccess=()=>{

const amount=query.result.filter(
r=>r.date>=start&&r.date<=end
).reduce((s,r)=>s+Number(r.amount||0),0);

resolve(amount);

};

query.onerror=()=>reject(query.error);

tx.oncomplete=()=>database.close();

tx.onabort=()=>{

database.close();

reject(Error("Expense read failed."));

};

}catch(e){

database.close();

reject(e);

}

};

});

}

let financialVersion=0;

async function renderFinancial(){

const version=++financialVersion;

const [start,end]=laborWeek();

const production=db.jobs.filter(
j=>j.date>=start&&j.date<=end
).reduce((s,j)=>s+jobTotal(j),0);

const labor=sum(weeklyEntries(),"amount");

el("laborFinancial").innerHTML=`

<p>Production: ${dollars(production)}</p>

<p>Gross Labor: ${dollars(labor)}</p>

<p class="muted">Loading expenses...</p>

`;

try{

const expense=await readWeeklyExpenses(start,end);

if(version!==financialVersion)return;

const net=production-labor-expense;

el("laborFinancial").innerHTML=`

<p>Production: ${dollars(production)}</p>

<p>Recorded Expenses: ${dollars(expense)}</p>

<p>Gross Labor: ${dollars(labor)}</p>

<hr>

<p class="muted">

Production Less Recorded Costs

</p>

<h2 class="${net>=0?"green":""}">

${dollars(net)}

</h2>

`;

}catch(e){

if(version!==financialVersion)return;

el("laborFinancial").innerHTML=`

<p>Production: ${dollars(production)}</p>

<p>Gross Labor: ${dollars(labor)}</p>

<p class="muted">

Expense records unavailable.
Combined total cannot be calculated.

</p>

`;

}

}

function renderLabor(){

employeeOptions();
renderEmployees();
renderTimes();
renderPayments();
renderSummary();
renderFinancial();

}

el("laborPrev").onclick=()=>{

laborOffset--;

renderLabor();

};

el("laborNext").onclick=()=>{

laborOffset++;

renderLabor();

};

el("laborCSV").onclick=()=>{

const rows=[

["Employee","Crew","Date","Company",
"Work Order","Pay Type","Rate",
"Regular Hours","Overtime Hours",
"Overtime Multiplier","Quantity",
"Gross Earnings","Notes"],

...weeklyEntries().map(t=>[

t.employeeName,t.crew,t.date,
t.company,t.order,t.type,t.rate,
t.regular,t.overtime,t.multiplier,
t.qty,(t.amount/100).toFixed(2),t.notes

])

];

download(

"crewledger-labor-"+laborWeek()[0]+".csv",

rows.map(r=>r.map(csv).join(",")).join("\n"),

"text/csv"

);

};

el("paymentCSV").onclick=()=>{

const rows=[

["Employee","Date","Amount","Method","Notes"],

...payments().map(p=>[

p.employeeName,p.date,
(p.amount/100).toFixed(2),
p.method,p.notes

])

];

download(

"crewledger-payments.csv",

rows.map(r=>r.map(csv).join(",")).join("\n"),

"text/csv"

);

};

el("laborBack").onclick=()=>show("home");

function openLabor(){

laborOffset=0;

show("labor");

renderLabor();

}

document.querySelectorAll("#home button,#home .tile")
.forEach(b=>{

if(b.textContent.toLowerCase().includes("crew labor")){

b.removeAttribute("onclick");

b.onclick=e=>{

e.preventDefault();

e.stopPropagation();

openLabor();

};

}

});

resetEmployee();

resetTime();

el("paymentDate").value=date();

document.querySelectorAll("#settings p")
.forEach(p=>{

if(p.textContent.includes("Version 0.5.0"))
p.textContent="Version 0.6.0";

});

})();
