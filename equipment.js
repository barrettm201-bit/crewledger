"use strict";

(function(){

let editingEquipment=null;
let editingService=null;
let editingHours=null;

const equipment=()=>db.equipment||[];
const services=()=>db.equipmentServices||[];
const hours=()=>db.equipmentHours||[];

const page=document.createElement("section");

page.id="equipment";
page.className="page";

page.innerHTML=`

<div class="hero">
<h2>Equipment Management</h2>
<p>Track equipment, maintenance, damages and operating costs.</p>
</div>

<div class="card">

<h3>Equipment Overview</h3>

<div class="grid">

<div class="stat">
<p class="muted">Total Equipment</p>
<h2 id="eqTotal">0</h2>
</div>

<div class="stat">
<p class="muted">Operational</p>
<h2 id="eqOperational">0</h2>
</div>

<div class="stat">
<p class="muted">Maintenance Due</p>
<h2 id="eqDue">0</h2>
</div>

<div class="stat">
<p class="muted">Monthly Repair Costs</p>
<h2 id="eqMonthlyCost">$0.00</h2>
</div>

</div>

</div>

<div class="card">

<h3>Maintenance Alerts</h3>

<div id="eqAlerts"></div>

</div>

<div class="card">

<h3 id="eqFormTitle">Add Equipment</h3>

<form id="eqForm">

<label>Equipment Name</label>
<input id="eqName"
placeholder="Vermeer D23x30" required maxlength="100">

<label>Equipment Type</label>

<select id="eqType">
<option>Directional Drill</option>
<option>Mini Excavator</option>
<option>Skid Steer</option>
<option>Trencher</option>
<option>Vacuum Excavator</option>
<option>Trailer</option>
<option>Truck</option>
<option>Fiber Splicer</option>
<option>Locator</option>
<option>Compressor</option>
<option>Generator</option>
<option>Hand Tools</option>
<option>Other</option>
</select>

<label>Unit Number</label>
<input id="eqUnit" placeholder="DRILL-01">

<label>Manufacturer</label>
<input id="eqMake">

<label>Model</label>
<input id="eqModel">

<label>Model Year</label>
<input id="eqYear" type="number"
min="1900" max="2100" step="1">

<label>Serial Number / VIN</label>
<input id="eqSerial">

<label>Assigned Crew</label>
<input id="eqCrew" placeholder="Crew 01">

<label>Ownership</label>

<select id="eqOwnership">
<option>Owned</option>
<option>Financed</option>
<option>Rented</option>
<option>Leased</option>
</select>

<label>Acquisition Date</label>
<input id="eqAcquired" type="date">

<label>Purchase Price ($)</label>
<input id="eqPrice" type="number"
min="0" max="100000000" step="0.01">

<label>Recurring Monthly Cost ($)</label>
<input id="eqRecurring" type="number"
min="0" max="1000000" step="0.01">

<label>Starting Hour Meter</label>
<input id="eqMeter" type="number"
min="0" max="9999999" step="0.1"
value="0" required>

<label>Next Service Due Date</label>
<input id="eqServiceDate" type="date">

<label>Next Service Due at Hours</label>
<input id="eqServiceHours" type="number"
min="0" max="9999999" step="0.1">

<label>Equipment Status</label>

<select id="eqStatus">
<option>Operational</option>
<option>Maintenance Required</option>
<option>Under Repair</option>
<option>Out of Service</option>
<option>Retired</option>
</select>

<label>Notes</label>
<textarea id="eqNotes"></textarea>

<button type="submit" class="primary">
SAVE EQUIPMENT
</button>

<button type="button" class="secondary"
id="eqClear">Clear</button>

</form>

</div>

<div class="card">

<h3>Equipment Inventory</h3>

<label>Search Equipment</label>

<input id="eqSearch"
placeholder="Equipment, crew, serial number...">

<div id="eqList"></div>

</div>

<div class="card">

<h3 id="eqHoursTitle">Log Operating Hours</h3>

<form id="eqHoursForm">

<label>Equipment</label>
<select id="eqHoursEquipment" required></select>

<label>Date</label>
<input id="eqHoursDate" type="date" required>

<label>Operator</label>
<input id="eqOperator">

<label>Contracting Company</label>
<input id="eqHoursCompany">

<label>Work Order</label>
<input id="eqHoursOrder">

<label>Starting Hour Meter</label>
<input id="eqHoursStart" type="number"
min="0" max="9999999" step="0.1" required>

<label>Ending Hour Meter</label>
<input id="eqHoursEnd" type="number"
min="0" max="9999999" step="0.1" required>

<div class="record">

<p class="muted">Operating Hours</p>

<h2 id="eqHoursEstimate" class="green">
0 hrs
</h2>

</div>

<label>Notes</label>
<textarea id="eqHoursNotes"></textarea>

<button type="submit" class="primary">
SAVE OPERATING HOURS
</button>

<button type="button" class="secondary"
id="eqHoursClear">Clear</button>

</form>

</div>

<div class="card">

<h3 id="eqServiceTitle">
Record Maintenance, Repair or Damage
</h3>

<form id="eqServiceForm">

<label>Equipment</label>
<select id="eqServiceEquipment" required></select>

<label>Date</label>
<input id="eqRecordDate" type="date" required>

<label>Record Type</label>

<select id="eqRecordType">
<option>Preventive Maintenance</option>
<option>Oil Change</option>
<option>Inspection</option>
<option>Repair</option>
<option>Equipment Damage</option>
<option>Parts Replacement</option>
<option>Other</option>
</select>

<label>Description</label>

<textarea id="eqDescription"
placeholder="Describe the service, repair or damage"
required></textarea>

<label>Service Provider / Vendor</label>
<input id="eqVendor">

<label>Contracting Company</label>
<input id="eqServiceCompany">

<label>Work Order</label>
<input id="eqServiceOrder">

<label>Labor Cost ($)</label>
<input id="eqLaborCost" type="number"
min="0" max="1000000" step="0.01" value="0">

<label>Parts Cost ($)</label>
<input id="eqPartsCost" type="number"
min="0" max="1000000" step="0.01" value="0">

<label>Other Costs ($)</label>
<input id="eqOtherCost" type="number"
min="0" max="1000000" step="0.01" value="0">

<label>Record Status</label>

<select id="eqRecordStatus">
<option>Completed</option>
<option>Scheduled</option>
<option>Pending Repair</option>
</select>

<label>Also Recorded in Expenses?</label>

<select id="eqExpenseLinked">
<option value="no">No</option>
<option value="yes">Yes</option>
</select>

<p class="muted">
Equipment costs are tracked separately.
Mark Yes if this cost is already recorded
under Receipts & Expenses.
</p>

<div class="record">

<p class="muted">Total Equipment Cost</p>

<h2 id="eqServiceEstimate" class="green">
$0.00
</h2>

</div>

<label>Additional Notes</label>
<textarea id="eqServiceNotes"></textarea>

<button type="submit" class="primary">
SAVE EQUIPMENT RECORD
</button>

<button type="button" class="secondary"
id="eqServiceClear">Clear</button>

</form>

</div>

<div class="card">

<h3>Equipment History</h3>

<label>Equipment Filter</label>
<select id="eqFilter"></select>

<label>Reporting Period</label>

<select id="eqPeriod">
<option value="month">This Month</option>
<option value="year">This Year</option>
<option value="custom">Selected Year</option>
<option value="all" selected>All Records</option>
</select>

<div id="eqYearWrap" style="display:none">

<label>Report Year</label>
<input id="eqReportYear" type="number"
min="2000" max="2100" step="1">

</div>

<div id="eqCostSummary" class="record"></div>

<h3>Maintenance, Repairs & Damage</h3>

<div id="eqServiceList"></div>

<h3>Operating Hours History</h3>

<div id="eqHoursList"></div>

</div>

<div class="card">

<h3>Equipment Reports</h3>

<button class="primary" id="eqInventoryCSV">
EXPORT EQUIPMENT INVENTORY
</button>

<button class="secondary" id="eqServiceCSV">
EXPORT SERVICE & DAMAGE REPORT
</button>

<button class="secondary" id="eqHoursCSV">
EXPORT OPERATING HOURS
</button>

<button class="secondary" id="eqBack">
BACK TO DASHBOARD
</button>

</div>

`;

document.querySelector("main").appendChild(page);

const el=id=>document.getElementById(id);

function num(id){

return Number(el(id).value||0);

}

function cents(n){

return Math.round(n*100);

}

function dollars(n){

return money(n/100);

}

function roundHours(n){

return Math.round(n*10)/10;

}

async function persist(key,value){

if(!await save({...db,[key]:value})){

alert("Unable to save equipment records.");

return false;

}

return true;

}

function currentMeter(item){

return hours().filter(
r=>r.equipmentId===item.id
).reduce(
(max,r)=>Math.max(max,r.end),
Number(item.meter||0)
);

}

function maintenanceReasons(item){

if(item.status==="Retired")return [];

const reasons=[];

if(item.serviceDate&&
item.serviceDate<=date()){

reasons.push(
"Service due by date: "+item.serviceDate
);

}

if(item.serviceHours!==null&&
item.serviceHours!==undefined&&
currentMeter(item)>=item.serviceHours){

reasons.push(
"Service due at "+item.serviceHours+" hours"
);

}

if(item.status==="Maintenance Required"){

reasons.push("Maintenance required");

}

return reasons;

}

function totalCost(list){

return list.reduce(
(s,r)=>s+Number(r.amount||0),0
);

}

function completed(list){

return list.filter(
r=>r.status==="Completed"
);

}

function repairRecords(list){

return list.filter(r=>
r.type==="Repair"||
r.type==="Equipment Damage"||
r.type==="Parts Replacement"
);

}

function resetEquipment(){

editingEquipment=null;

el("eqForm").reset();

el("eqMeter").value="0";

el("eqFormTitle").textContent="Add Equipment";

}

el("eqClear").onclick=resetEquipment;

el("eqForm").onsubmit=async e=>{

e.preventDefault();

const name=el("eqName").value.trim();

if(!name){

alert("Enter an equipment name.");

return;

}

const record={

id:editingEquipment||uid(),
name,
type:el("eqType").value,
unit:el("eqUnit").value.trim(),
make:el("eqMake").value.trim(),
model:el("eqModel").value.trim(),
year:el("eqYear").value,
serial:el("eqSerial").value.trim(),
crew:el("eqCrew").value.trim(),
ownership:el("eqOwnership").value,
acquired:el("eqAcquired").value,
price:cents(num("eqPrice")),
recurring:cents(num("eqRecurring")),
meter:num("eqMeter"),
serviceDate:el("eqServiceDate").value,
serviceHours:el("eqServiceHours").value===""?
null:num("eqServiceHours"),
status:el("eqStatus").value,
notes:el("eqNotes").value.trim()

};

const next=equipment().filter(
r=>r.id!==record.id
);

next.push(record);

if(!await persist("equipment",next))return;

resetEquipment();

renderEquipment();

alert("Equipment saved.");

};

function editEquipment(id){

const r=equipment().find(e=>e.id===id);

if(!r)return;

editingEquipment=id;

el("eqFormTitle").textContent="Edit Equipment";

el("eqName").value=r.name;
el("eqType").value=r.type;
el("eqUnit").value=r.unit;
el("eqMake").value=r.make;
el("eqModel").value=r.model;
el("eqYear").value=r.year;
el("eqSerial").value=r.serial;
el("eqCrew").value=r.crew;
el("eqOwnership").value=r.ownership;
el("eqAcquired").value=r.acquired;
el("eqPrice").value=r.price/100;
el("eqRecurring").value=r.recurring/100;
el("eqMeter").value=r.meter;
el("eqServiceDate").value=r.serviceDate;
el("eqServiceHours").value=r.serviceHours??"";
el("eqStatus").value=r.status;
el("eqNotes").value=r.notes;

el("eqForm").scrollIntoView({
behavior:"smooth"
});

}

function equipmentOptions(){

["eqHoursEquipment",
"eqServiceEquipment",
"eqFilter"].forEach(id=>{

const select=el(id);

const previous=select.value;

const first=id==="eqFilter"?
'<option value="all">All Equipment</option>':
'<option value="">Select equipment</option>';

select.innerHTML=first+
equipment().map(r=>`

<option value="${esc(r.id)}">

${esc(r.name)}
${r.unit?" - "+esc(r.unit):""}

</option>

`).join("");

if(equipment().some(r=>r.id===previous))
select.value=previous;

});

}

function renderOverview(){

const list=equipment();

const month=date().slice(0,7);

const monthly=services().filter(
r=>r.date.startsWith(month)
);

const due=list.filter(
r=>maintenanceReasons(r).length>0
);

el("eqTotal").textContent=list.length;

el("eqOperational").textContent=
list.filter(
r=>r.status==="Operational"
).length;

el("eqDue").textContent=due.length;

el("eqMonthlyCost").textContent=
dollars(totalCost(
completed(repairRecords(monthly))
));

el("eqAlerts").innerHTML=due.length?

due.map(r=>`

<div class="record">

<strong style="color:#f59e0b">

${esc(r.name)}

</strong>

${maintenanceReasons(r).map(reason=>`

<p>${esc(reason)}</p>

`).join("")}

<button class="secondary small"
data-alert-equipment="${esc(r.id)}">

Update Service Schedule

</button>

</div>

`).join(""):

'<p class="green">No maintenance currently due.</p>';

el("eqAlerts")
.querySelectorAll("[data-alert-equipment]")
.forEach(b=>{

b.onclick=()=>editEquipment(
b.dataset.alertEquipment
);

});

}

function renderInventory(){

const search=el("eqSearch").value
.trim().toLowerCase();

const list=equipment().filter(r=>

[r.name,r.type,r.unit,r.make,r.model,
r.serial,r.crew,r.status,r.ownership]
.join(" ").toLowerCase().includes(search)

);

el("eqList").innerHTML=list.length?

list.map(r=>{

const records=completed(
services().filter(s=>s.equipmentId===r.id)
);

const due=maintenanceReasons(r);

return `

<div class="record">

<h3>${esc(r.name)}</h3>

<p>${esc(r.type)} · ${esc(r.unit||"No unit")}</p>

<p class="muted">
${esc(r.crew||"No crew assigned")}
</p>

<p>Ownership: ${esc(r.ownership)}</p>

<p>Serial: ${esc(r.serial||"Not recorded")}</p>

<p>Hour Meter: ${currentMeter(r)} hrs</p>

<p>Purchase Price: ${dollars(r.price)}</p>

<p>Monthly Cost: ${dollars(r.recurring)}</p>

<p>Completed Service Costs:
${dollars(totalCost(records))}
</p>

<p class="${r.status==="Operational"?"green":""}">

${esc(r.status)}

</p>

${due.length?

'<p style="color:#f59e0b">MAINTENANCE DUE</p>':

""}

<button class="secondary small"
data-edit-equipment="${esc(r.id)}">

Edit Equipment

</button>

</div>

`;

}).join(""):

'<p class="muted">No matching equipment.</p>';

el("eqList")
.querySelectorAll("[data-edit-equipment]")
.forEach(b=>{

b.onclick=()=>editEquipment(
b.dataset.editEquipment
);

});

}

el("eqSearch").oninput=renderInventory;

function estimateHours(){

const value=roundHours(
num("eqHoursEnd")-num("eqHoursStart")
);

el("eqHoursEstimate").textContent=
Math.max(0,value)+" hrs";

}

el("eqHoursStart").oninput=estimateHours;

el("eqHoursEnd").oninput=estimateHours;

el("eqHoursEquipment").onchange=()=>{

const r=equipment().find(
r=>r.id===el("eqHoursEquipment").value
);

if(!r)return;

el("eqHoursStart").value=currentMeter(r);

el("eqHoursEnd").value="";

estimateHours();

};

function resetHours(){

editingHours=null;

el("eqHoursForm").reset();

el("eqHoursDate").value=date();

el("eqHoursTitle").textContent=
"Log Operating Hours";

estimateHours();

}

el("eqHoursClear").onclick=resetHours;

el("eqHoursForm").onsubmit=async e=>{

e.preventDefault();

const item=equipment().find(
r=>r.id===el("eqHoursEquipment").value
);

if(!item){

alert("Select equipment.");

return;

}

if(item.status==="Retired"&&!editingHours){

alert("This equipment is retired.");

return;

}

const start=num("eqHoursStart");

const end=num("eqHoursEnd");

const duration=roundHours(end-start);

if(!Number.isFinite(duration)||
duration<=0||duration>24){

alert("Daily operating hours must be greater than 0 and no more than 24.");

return;

}

const record={

id:editingHours||uid(),
equipmentId:item.id,
equipmentName:item.name,
crew:item.crew,
date:el("eqHoursDate").value,
operator:el("eqOperator").value.trim(),
company:el("eqHoursCompany").value.trim(),
order:el("eqHoursOrder").value.trim(),
start,
end,
hours:duration,
notes:el("eqHoursNotes").value.trim()

};

const others=hours().filter(
r=>r.id!==record.id
);

if(others.some(r=>

r.equipmentId===item.id&&
start<r.end&&end>r.start

)){

alert("These hour meter readings overlap an existing record.");

return;

}

const daily=others.filter(r=>
r.equipmentId===item.id&&
r.date===record.date
).reduce((s,r)=>s+r.hours,0);

if(roundHours(daily+duration)>24){

alert("Total equipment operating hours cannot exceed 24 in one day.");

return;

}

if(!await persist("equipmentHours",[
...others,record
]))return;

resetHours();

renderEquipment();

alert("Operating hours saved.");

};

function editHours(id){

const r=hours().find(r=>r.id===id);

if(!r)return;

editingHours=id;

el("eqHoursTitle").textContent=
"Edit Operating Hours";

el("eqHoursEquipment").value=r.equipmentId;
el("eqHoursDate").value=r.date;
el("eqOperator").value=r.operator;
el("eqHoursCompany").value=r.company;
el("eqHoursOrder").value=r.order;
el("eqHoursStart").value=r.start;
el("eqHoursEnd").value=r.end;
el("eqHoursNotes").value=r.notes;

estimateHours();

el("eqHoursForm").scrollIntoView({
behavior:"smooth"
});

}

function serviceAmount(){

return cents(num("eqLaborCost"))+
cents(num("eqPartsCost"))+
cents(num("eqOtherCost"));

}

function estimateService(){

el("eqServiceEstimate").textContent=
dollars(serviceAmount());

}

["eqLaborCost","eqPartsCost","eqOtherCost"]
.forEach(id=>{

el(id).oninput=estimateService;

});

function resetService(){

editingService=null;

el("eqServiceForm").reset();

el("eqRecordDate").value=date();

el("eqServiceTitle").textContent=
"Record Maintenance, Repair or Damage";

estimateService();

}

el("eqServiceClear").onclick=resetService;

el("eqServiceForm").onsubmit=async e=>{

e.preventDefault();

const item=equipment().find(
r=>r.id===el("eqServiceEquipment").value
);

if(!item){

alert("Select equipment.");

return;

}

const description=el("eqDescription").value.trim();

if(!description){

alert("Enter a description.");

return;

}

const amount=serviceAmount();

if(!Number.isSafeInteger(amount)||amount<0){

alert("Enter valid equipment costs.");

return;

}

const record={

id:editingService||uid(),
equipmentId:item.id,
equipmentName:item.name,
crew:item.crew,
date:el("eqRecordDate").value,
type:el("eqRecordType").value,
description,
vendor:el("eqVendor").value.trim(),
company:el("eqServiceCompany").value.trim(),
order:el("eqServiceOrder").value.trim(),
labor:cents(num("eqLaborCost")),
parts:cents(num("eqPartsCost")),
other:cents(num("eqOtherCost")),
amount,
status:el("eqRecordStatus").value,
expenseLinked:el("eqExpenseLinked").value==="yes",
notes:el("eqServiceNotes").value.trim()

};

const next=services().filter(
r=>r.id!==record.id
);

next.push(record);

if(!await persist("equipmentServices",next))return;

resetService();

renderEquipment();

alert("Equipment record saved.");

};

function editService(id){

const r=services().find(r=>r.id===id);

if(!r)return;

editingService=id;

el("eqServiceTitle").textContent=
"Edit Equipment Record";

el("eqServiceEquipment").value=r.equipmentId;
el("eqRecordDate").value=r.date;
el("eqRecordType").value=r.type;
el("eqDescription").value=r.description;
el("eqVendor").value=r.vendor;
el("eqServiceCompany").value=r.company;
el("eqServiceOrder").value=r.order;
el("eqLaborCost").value=r.labor/100;
el("eqPartsCost").value=r.parts/100;
el("eqOtherCost").value=r.other/100;
el("eqRecordStatus").value=r.status;
el("eqExpenseLinked").value=
r.expenseLinked?"yes":"no";
el("eqServiceNotes").value=r.notes;

estimateService();

el("eqServiceForm").scrollIntoView({
behavior:"smooth"
});

}

function filtered(list){

const selected=el("eqFilter").value;

const period=el("eqPeriod").value;

const today=date();

return list.filter(r=>{

if(selected!=="all"&&
r.equipmentId!==selected)return false;

if(period==="month")
return r.date.startsWith(today.slice(0,7));

if(period==="year")
return r.date.startsWith(today.slice(0,4));

if(period==="custom")
return r.date.startsWith(
el("eqReportYear").value+"-"
);

return true;

}).sort(
(a,b)=>b.date.localeCompare(a.date)
);

}

function renderHistory(){

const serviceList=filtered(services());

const hourList=filtered(hours());

const finished=completed(serviceList);

const unlinked=finished.filter(
r=>!r.expenseLinked
);

const pending=serviceList.filter(
r=>r.status!=="Completed"
);

const duration=roundHours(
hourList.reduce((s,r)=>s+r.hours,0)
);

el("eqCostSummary").innerHTML=`

<p>Operating Hours: ${duration}</p>

<p>Completed Equipment Costs:

<strong>${dollars(totalCost(finished))}</strong>

</p>

<p>Repair & Damage Costs:

${dollars(totalCost(repairRecords(finished)))}

</p>

<p>Pending / Scheduled Costs:

${dollars(totalCost(pending))}

</p>

<p>Completed Costs Not Marked in Expenses:

${dollars(totalCost(unlinked))}

</p>

<p class="muted">
Equipment records do not automatically create
general expense transactions.
</p>

`;

el("eqServiceList").innerHTML=serviceList.length?

serviceList.map(r=>`

<div class="record">

<div class="row">

<strong>${esc(r.equipmentName)}</strong>

<strong>${dollars(r.amount)}</strong>

</div>

<p>${esc(r.date)} · ${esc(r.type)}</p>

<p>${esc(r.description)}</p>

<p class="muted">

${esc(r.vendor||"No vendor")}

</p>

<p>Labor: ${dollars(r.labor)}</p>

<p>Parts: ${dollars(r.parts)}</p>

<p>Other: ${dollars(r.other)}</p>

<p>Status: ${esc(r.status)}</p>

<p>Recorded in Expenses:
${r.expenseLinked?"Yes":"No"}
</p>

<p>${esc(r.notes||"")}</p>

<button class="secondary small"
data-edit-service="${esc(r.id)}">

Edit

</button>

<button class="danger small"
data-delete-service="${esc(r.id)}">

Delete

</button>

</div>

`).join(""):

'<p class="muted">No matching service records.</p>';

el("eqHoursList").innerHTML=hourList.length?

hourList.map(r=>`

<div class="record">

<div class="row">

<strong>${esc(r.equipmentName)}</strong>

<strong class="green">${r.hours} hrs</strong>

</div>

<p>${esc(r.date)}</p>

<p>Operator: ${esc(r.operator||"Not recorded")}</p>

<p>Meter: ${r.start} to ${r.end} hrs</p>

<p>${esc(r.company||"")} ${esc(r.order||"")}</p>

<p>${esc(r.notes||"")}</p>

<button class="secondary small"
data-edit-hours="${esc(r.id)}">

Edit

</button>

<button class="danger small"
data-delete-hours="${esc(r.id)}">

Delete

</button>

</div>

`).join(""):

'<p class="muted">No matching operating hours.</p>';

el("eqServiceList")
.querySelectorAll("[data-edit-service]")
.forEach(b=>{

b.onclick=()=>editService(
b.dataset.editService
);

});

el("eqHoursList")
.querySelectorAll("[data-edit-hours]")
.forEach(b=>{

b.onclick=()=>editHours(
b.dataset.editHours
);

});

el("eqServiceList")
.querySelectorAll("[data-delete-service]")
.forEach(b=>{

b.onclick=async()=>{

if(!confirm("Delete this equipment record?"))return;

const id=b.dataset.deleteService;

if(!await persist("equipmentServices",
services().filter(r=>r.id!==id)))return;

if(editingService===id)resetService();

renderEquipment();

};

});

el("eqHoursList")
.querySelectorAll("[data-delete-hours]")
.forEach(b=>{

b.onclick=async()=>{

if(!confirm("Delete this operating hours record?"))return;

const id=b.dataset.deleteHours;

if(!await persist("equipmentHours",
hours().filter(r=>r.id!==id)))return;

if(editingHours===id)resetHours();

renderEquipment();

};

});

}

el("eqFilter").onchange=renderHistory;

el("eqPeriod").onchange=()=>{

el("eqYearWrap").style.display=
el("eqPeriod").value==="custom"?
"block":"none";

renderHistory();

};

el("eqReportYear").oninput=renderHistory;

function exportRows(name,rows){

download(

name+"-"+date()+".csv",

rows.map(r=>r.map(csv).join(",")).join("\n"),

"text/csv"

);

}

el("eqInventoryCSV").onclick=()=>{

exportRows("crewledger-equipment",[

["Equipment","Type","Unit","Manufacturer",
"Model","Year","Serial Number","Crew",
"Ownership","Acquired","Purchase Price",
"Monthly Cost","Hour Meter","Next Service Date",
"Next Service Hours","Status","Notes"],

...equipment().map(r=>[

r.name,r.type,r.unit,r.make,r.model,
r.year,r.serial,r.crew,r.ownership,
r.acquired,(r.price/100).toFixed(2),
(r.recurring/100).toFixed(2),
currentMeter(r),r.serviceDate,
r.serviceHours??"",r.status,r.notes

])

]);

};

el("eqServiceCSV").onclick=()=>{

exportRows("crewledger-equipment-service",[

["Date","Equipment","Crew","Record Type",
"Description","Vendor","Company","Work Order",
"Labor Cost","Parts Cost","Other Cost",
"Total Cost","Status","Recorded in Expenses",
"Notes"],

...filtered(services()).map(r=>[

r.date,r.equipmentName,r.crew,r.type,
r.description,r.vendor,r.company,r.order,
(r.labor/100).toFixed(2),
(r.parts/100).toFixed(2),
(r.other/100).toFixed(2),
(r.amount/100).toFixed(2),
r.status,r.expenseLinked?"Yes":"No",
r.notes

])

]);

};

el("eqHoursCSV").onclick=()=>{

exportRows("crewledger-equipment-hours",[

["Date","Equipment","Crew","Operator",
"Company","Work Order","Starting Meter",
"Ending Meter","Operating Hours","Notes"],

...filtered(hours()).map(r=>[

r.date,r.equipmentName,r.crew,r.operator,
r.company,r.order,r.start,r.end,
r.hours,r.notes

])

]);

};

function renderEquipment(){

equipmentOptions();
renderOverview();
renderInventory();
renderHistory();

}

function openEquipment(){

show("equipment");

renderEquipment();

}

const tiles=[...document.querySelectorAll(
"#home button,#home .tile"
)];

const existing=tiles.find(b=>
b.textContent.toLowerCase().includes("equipment")
);

if(existing){

existing.removeAttribute("onclick");

existing.onclick=e=>{

e.preventDefault();
e.stopPropagation();
openEquipment();

};

}else{

const reference=tiles.find(b=>
b.textContent.toLowerCase().includes("mileage")
);

const tile=document.createElement("button");

tile.type="button";
tile.className="secondary";

tile.innerHTML=`

<svg width="26" height="26"
viewBox="0 0 24 24" fill="none"
stroke="currentColor" stroke-width="1.7"
stroke-linecap="round" stroke-linejoin="round">

<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4L15 12l-3-3 2.7-2.7z"/>

</svg>

<span>Equipment Management</span>

`;

tile.style.padding="16px";
tile.style.display="flex";
tile.style.alignItems="center";
tile.style.justifyContent="center";
tile.style.gap="10px";

tile.onclick=openEquipment;

if(reference){

reference.after(tile);

}else{

document.getElementById("home")
.appendChild(tile);

}

}

window.addEventListener("crewledger:locked",()=>{
 editingEquipment=null;editingService=null;editingHours=null;
 try{el("eqForm").reset();el("eqHoursForm").reset();el("eqServiceForm").reset();renderEquipment();}
 catch(error){}
});

el("eqBack").onclick=()=>show("home");

el("eqReportYear").value=
new Date().getFullYear();

resetEquipment();

resetHours();

resetService();

document.querySelectorAll("#settings p")
.forEach(p=>{

if(p.textContent.includes("Version 0.7.0"))
p.textContent="Version 0.8.0";

});

})();
