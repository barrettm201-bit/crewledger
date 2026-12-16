"use strict";

(function(){

let editingVehicle=null;
let editingTrip=null;
let period="year";

const vehicles=()=>db.vehicles||[];
const trips=()=>db.mileageTrips||[];

const page=document.createElement("section");

page.id="mileage";
page.className="page";

page.innerHTML=`

<div class="hero">
<h2>Mileage Tracker</h2>
<p>Track vehicles, business travel and mileage records.</p>
</div>

<div class="card">

<h3>Mileage Overview</h3>

<div class="grid">

<div class="stat">
<p class="muted">This Week</p>
<h2 id="mileWeek">0 mi</h2>
</div>

<div class="stat">
<p class="muted">This Month</p>
<h2 id="mileMonth">0 mi</h2>
</div>

<div class="stat">
<p class="muted">This Year</p>
<h2 id="mileYear">0 mi</h2>
</div>

<div class="stat">
<p class="muted">Annual Reimbursement Estimate</p>
<h2 id="mileValue">$0.00</h2>
</div>

</div>

<p class="muted">
Business mileage only.
Reimbursement estimates use your recorded rates.
</p>

</div>

<div class="card">

<h3>Mileage Settings</h3>

<form id="mileSettings">

<label>Default Reimbursement Rate ($ per mile)</label>

<input id="mileRate" type="number"
min="0" max="100" step="0.001" required>

<p class="muted">
Enter your preferred reimbursement rate.
This is not an automatically verified IRS rate.
</p>

<button class="primary" type="submit">
SAVE MILEAGE SETTINGS
</button>

</form>

</div>

<div class="card">

<h3 id="vehicleTitle">Add Vehicle</h3>

<form id="vehicleForm">

<label>Vehicle Name</label>

<input id="vehicleName"
placeholder="Ford F-250"
maxlength="100" required>

<label>Vehicle or Unit Number</label>

<input id="vehicleUnit"
placeholder="Truck 01">

<label>License Plate (optional)</label>

<input id="vehiclePlate">

<label>Starting Odometer</label>

<input id="vehicleOdometer" type="number"
min="0" max="9999999" step="0.1" required>

<label>Assigned Crew</label>

<input id="vehicleCrew"
placeholder="Crew 01">

<label>Status</label>

<select id="vehicleStatus">
<option value="active">Active</option>
<option value="inactive">Inactive</option>
</select>

<button class="primary" type="submit">
SAVE VEHICLE
</button>

<button class="secondary" type="button"
id="vehicleClear">Clear</button>

</form>

</div>

<div class="card">

<h3>My Vehicles</h3>

<div id="vehicleList"></div>

</div>

<div class="card">

<h3 id="tripTitle">Log Trip</h3>

<form id="tripForm">

<label>Vehicle</label>

<select id="tripVehicle" required></select>

<label>Trip Date</label>

<input id="tripDate" type="date" required>

<label>Driver</label>

<input id="tripDriver"
placeholder="Driver name">

<label>Trip Classification</label>

<select id="tripType">
<option value="business">Business</option>
<option value="personal">Personal</option>
<option value="commuting">Commuting</option>
</select>

<label>Starting Location</label>

<input id="tripStart"
placeholder="Shop or starting address" required>

<label>Destination</label>

<input id="tripEnd"
placeholder="Job site or destination" required>

<label>Business Purpose</label>

<input id="tripPurpose"
placeholder="Job site travel, material pickup, etc.">

<label>Contracting Company</label>

<input id="tripCompany">

<label>Work Order</label>

<input id="tripOrder">

<label>Mileage Entry Method</label>

<select id="tripMethod">
<option value="odometer">Odometer Readings</option>
<option value="manual">Manual Distance</option>
</select>

<div id="tripOdometerFields">

<label>Starting Odometer</label>

<input id="tripOdoStart" type="number"
min="0" max="9999999" step="0.1">

<label>Ending Odometer</label>

<input id="tripOdoEnd" type="number"
min="0" max="9999999" step="0.1">

</div>

<div id="tripManualFields" style="display:none">

<label>Total Miles</label>

<input id="tripManualMiles" type="number"
min="0" max="100000" step="0.1">

</div>

<label>Reimbursement Rate ($ per mile)</label>

<input id="tripRate" type="number"
min="0" max="100" step="0.001" required>

<label>Notes</label>

<textarea id="tripNotes"></textarea>

<div class="record">

<p class="muted">Trip Distance</p>

<h2 id="tripDistance">0 mi</h2>

<p class="muted">Estimated Reimbursement</p>

<h2 id="tripEstimate" class="green">$0.00</h2>

</div>

<button class="primary" type="submit">
SAVE TRIP
</button>

<button class="secondary" type="button"
id="tripClear">Clear</button>

</form>

</div>

<div class="card">

<h3>Mileage History</h3>

<label>Reporting Period</label>

<select id="milePeriod">
<option value="week">This Week</option>
<option value="month">This Month</option>
<option value="year" selected>This Year</option>
<option value="custom">Selected Year</option>
<option value="all">All Records</option>
</select>

<div id="mileYearWrap" style="display:none">

<label>Report Year</label>

<input id="mileReportYear" type="number"
min="2000" max="2100" step="1">

</div>

<label>Vehicle Filter</label>

<select id="mileVehicleFilter"></select>

<label>Trip Classification</label>

<select id="mileTypeFilter">
<option value="all">All Trips</option>
<option value="business">Business</option>
<option value="personal">Personal</option>
<option value="commuting">Commuting</option>
</select>

<label>Search Records</label>

<input id="mileSearch"
placeholder="Company, destination, driver...">

<div id="mileFilteredSummary"
class="record"></div>

<div id="tripList"></div>

</div>

<div class="card">

<h3>Mileage Reports</h3>

<p class="muted">
Exports include records matching your selected filters.
</p>

<button class="primary" id="mileCSV">
EXPORT MILEAGE CSV
</button>

<button class="secondary" id="mileVehicleCSV">
EXPORT VEHICLE SUMMARY
</button>

<button class="secondary" id="mileBack">
BACK TO DASHBOARD
</button>

</div>

`;

document.querySelector("main").appendChild(page);

const el=id=>document.getElementById(id);

function num(id){

return Number(el(id).value||0);

}

function roundMiles(n){

return Math.round(n*10)/10;

}

function milesText(n){

return Number(n||0).toLocaleString(
"en-US",
{maximumFractionDigits:1}
)+" mi";

}

function dollars(n){

return money(n/100);

}

function defaultRate(){

return Number(db.settings.mileageRate||0);

}

async function persist(key,value){

if(!await save({...db,[key]:value})){

alert("Unable to save mileage records.");

return false;

}

return true;

}

function sumMiles(list){

return roundMiles(list.reduce(
(s,t)=>s+Number(t.miles||0),0
));

}

function sumValue(list){

return list.reduce(
(s,t)=>s+Number(t.reimbursement||0),0
);

}

function businessTrips(list){

return list.filter(t=>t.type==="business");

}

function currentOdometer(vehicle){

const readings=trips().filter(t=>
t.vehicleId===vehicle.id&&
t.method==="odometer"
).map(t=>Number(t.odoEnd||0));

return Math.max(
Number(vehicle.odometer||0),
...readings
);

}

el("mileSettings").onsubmit=async e=>{

e.preventDefault();

const rate=num("mileRate");

if(!Number.isFinite(rate)||rate<0||rate>100){

alert("Enter a valid mileage rate.");

return;

}

if(!await save({

...db,

settings:{
...db.settings,
mileageRate:rate
}

}))return;

if(!editingTrip)
el("tripRate").value=rate;

estimateTrip();

alert("Mileage settings saved.");

};

function resetVehicle(){

editingVehicle=null;

el("vehicleForm").reset();

el("vehicleTitle").textContent="Add Vehicle";

}

el("vehicleClear").onclick=resetVehicle;

el("vehicleForm").onsubmit=async e=>{

e.preventDefault();

const name=el("vehicleName").value.trim();

if(!name){

alert("Enter a vehicle name.");

return;

}

const vehicle={

id:editingVehicle||uid(),
name,
unit:el("vehicleUnit").value.trim(),
plate:el("vehiclePlate").value.trim(),
odometer:num("vehicleOdometer"),
crew:el("vehicleCrew").value.trim(),
status:el("vehicleStatus").value

};

if(!Number.isFinite(vehicle.odometer)||
vehicle.odometer<0){

alert("Enter a valid odometer reading.");

return;

}

const next=vehicles().filter(
v=>v.id!==vehicle.id
);

next.push(vehicle);

if(!await persist("vehicles",next))return;

resetVehicle();

renderMileage();

alert("Vehicle saved.");

};

function editVehicle(id){

const v=vehicles().find(r=>r.id===id);

if(!v)return;

editingVehicle=id;

el("vehicleTitle").textContent="Edit Vehicle";

el("vehicleName").value=v.name;
el("vehicleUnit").value=v.unit;
el("vehiclePlate").value=v.plate;
el("vehicleOdometer").value=v.odometer;
el("vehicleCrew").value=v.crew;
el("vehicleStatus").value=v.status;

el("vehicleForm").scrollIntoView({
behavior:"smooth"
});

}

function renderVehicles(){

el("vehicleList").innerHTML=
vehicles().length?

vehicles().map(v=>`

<div class="record">

<h3>${esc(v.name)}</h3>

<p>${esc(v.unit||"No unit number")}</p>

<p class="muted">

${esc(v.crew||"No crew assigned")}

</p>

<p>Last Recorded Odometer:

<strong>${milesText(currentOdometer(v))}</strong>

</p>

<p>${esc(v.status.toUpperCase())}</p>

<button class="secondary small"
data-edit-vehicle="${esc(v.id)}">

Edit Vehicle

</button>

</div>

`).join(""):

'<p class="muted">No vehicles added yet.</p>';

el("vehicleList")
.querySelectorAll("[data-edit-vehicle]")
.forEach(b=>{

b.onclick=()=>editVehicle(b.dataset.editVehicle);

});

}

function vehicleOptions(){

const tripSelect=el("tripVehicle");

const filterSelect=el("mileVehicleFilter");

const selectedTrip=tripSelect.value;

const selectedFilter=filterSelect.value;

const options=vehicles().map(v=>`

<option value="${esc(v.id)}">

${esc(v.name)}
${v.unit?" - "+esc(v.unit):""}
${v.status==="inactive"?" (Inactive)":""}

</option>

`).join("");

tripSelect.innerHTML=
'<option value="">Select vehicle</option>'+
options;

filterSelect.innerHTML=
'<option value="all">All Vehicles</option>'+
options;

if(vehicles().some(v=>v.id===selectedTrip))
tripSelect.value=selectedTrip;

if(vehicles().some(v=>v.id===selectedFilter))
filterSelect.value=selectedFilter;

else filterSelect.value="all";

}

function tripMiles(){

if(el("tripMethod").value==="manual"){

return roundMiles(num("tripManualMiles"));

}

return roundMiles(
num("tripOdoEnd")-num("tripOdoStart")
);

}

function estimateTrip(){

const distance=Math.max(0,tripMiles());

const value=el("tripType").value==="business"?

Math.round(distance*num("tripRate")*100):0;

el("tripDistance").textContent=
milesText(distance);

el("tripEstimate").textContent=
dollars(value);

}

function updateMethod(){

const manual=el("tripMethod").value==="manual";

el("tripOdometerFields").style.display=
manual?"none":"block";

el("tripManualFields").style.display=
manual?"block":"none";

el("tripOdoStart").required=!manual;
el("tripOdoEnd").required=!manual;
el("tripManualMiles").required=manual;

estimateTrip();

}

el("tripMethod").onchange=updateMethod;

el("tripType").onchange=estimateTrip;

["tripOdoStart","tripOdoEnd",
"tripManualMiles","tripRate"]
.forEach(id=>{

el(id).oninput=estimateTrip;

});

el("tripVehicle").onchange=()=>{

const vehicle=vehicles().find(
v=>v.id===el("tripVehicle").value
);

if(!vehicle)return;

el("tripOdoStart").value=
currentOdometer(vehicle);

el("tripOdoEnd").value="";

estimateTrip();

};

function resetTrip(){

editingTrip=null;

el("tripForm").reset();

el("tripTitle").textContent="Log Trip";

el("tripDate").value=date();

el("tripRate").value=defaultRate();

updateMethod();

}

el("tripClear").onclick=resetTrip;

el("tripForm").onsubmit=async e=>{

e.preventDefault();

const vehicle=vehicles().find(
v=>v.id===el("tripVehicle").value
);

if(!vehicle){

alert("Select a vehicle.");

return;

}

if(vehicle.status==="inactive"&&!editingTrip){

alert("This vehicle is inactive.");

return;

}

const distance=tripMiles();

if(!Number.isFinite(distance)||distance<=0){

alert("Enter a valid trip distance.");

return;

}

const type=el("tripType").value;

const purpose=el("tripPurpose").value.trim();

if(type==="business"&&!purpose){

alert("Enter the business purpose of this trip.");

return;

}

const start=el("tripStart").value.trim();

const end=el("tripEnd").value.trim();

if(!start||!end){

alert("Enter the starting location and destination.");

return;

}

const method=el("tripMethod").value;

const rate=num("tripRate");

if(!Number.isFinite(rate)||rate<0||rate>100){

alert("Enter a valid reimbursement rate.");

return;

}

const record={

id:editingTrip||uid(),
vehicleId:vehicle.id,
vehicleName:vehicle.name,
vehicleUnit:vehicle.unit,
crew:vehicle.crew,
date:el("tripDate").value,
driver:el("tripDriver").value.trim(),
type,
start,
end,
purpose,
company:el("tripCompany").value.trim(),
order:el("tripOrder").value.trim(),
method,
odoStart:method==="odometer"?
num("tripOdoStart"):null,
odoEnd:method==="odometer"?
num("tripOdoEnd"):null,
miles:distance,
rate,
reimbursement:type==="business"?
Math.round(distance*rate*100):0,
notes:el("tripNotes").value.trim()

};

const others=trips().filter(
t=>t.id!==record.id
);

if(method==="odometer"){

const overlap=others.some(t=>

t.vehicleId===record.vehicleId&&
t.method==="odometer"&&
record.odoStart<t.odoEnd&&
record.odoEnd>t.odoStart

);

if(overlap){

alert(
"These odometer readings overlap an existing trip. "+
"Review your mileage history before saving."
);

return;

}

}

if(!await persist("mileageTrips",[
...others,record
]))return;

resetTrip();

renderMileage();

alert("Trip saved.");

};

function editTrip(id){

const t=trips().find(r=>r.id===id);

if(!t)return;

editingTrip=id;

el("tripTitle").textContent="Edit Trip";

el("tripVehicle").value=t.vehicleId;
el("tripDate").value=t.date;
el("tripDriver").value=t.driver;
el("tripType").value=t.type;
el("tripStart").value=t.start;
el("tripEnd").value=t.end;
el("tripPurpose").value=t.purpose;
el("tripCompany").value=t.company;
el("tripOrder").value=t.order;
el("tripMethod").value=t.method;
el("tripOdoStart").value=t.odoStart??"";
el("tripOdoEnd").value=t.odoEnd??"";
el("tripManualMiles").value=t.miles;
el("tripRate").value=t.rate;
el("tripNotes").value=t.notes;

updateMethod();

el("tripForm").scrollIntoView({
behavior:"smooth"
});

}

async function deleteTrip(id){

if(!confirm("Delete this mileage record?"))return;

if(!await persist("mileageTrips",
trips().filter(t=>t.id!==id)))return;

if(editingTrip===id)resetTrip();

renderMileage();

}

function periodTrips(selected){

const today=date();

const [start,end]=week(0);

return trips().filter(t=>{

if(selected==="week")
return t.date>=start&&t.date<=end;

if(selected==="month")
return t.date.startsWith(today.slice(0,7));

if(selected==="year")
return t.date.startsWith(today.slice(0,4));

if(selected==="custom")
return t.date.startsWith(
String(el("mileReportYear").value)+"-"
);

return true;

});

}

function filteredTrips(){

const vehicle=el("mileVehicleFilter").value;

const type=el("mileTypeFilter").value;

const search=el("mileSearch").value
.trim().toLowerCase();

return periodTrips(period).filter(t=>{

if(vehicle!=="all"&&t.vehicleId!==vehicle)
return false;

if(type!=="all"&&t.type!==type)
return false;

const text=[

t.vehicleName,t.vehicleUnit,t.driver,
t.start,t.end,t.purpose,t.company,
t.order,t.notes,t.crew

].join(" ").toLowerCase();

return !search||text.includes(search);

}).sort((a,b)=>b.date.localeCompare(a.date));

}

function renderOverview(){

const weekly=businessTrips(periodTrips("week"));

const monthly=businessTrips(periodTrips("month"));

const yearly=businessTrips(periodTrips("year"));

el("mileWeek").textContent=
milesText(sumMiles(weekly));

el("mileMonth").textContent=
milesText(sumMiles(monthly));

el("mileYear").textContent=
milesText(sumMiles(yearly));

el("mileValue").textContent=
dollars(sumValue(yearly));

}

function renderTrips(){

const list=filteredTrips();

const business=businessTrips(list);

el("mileFilteredSummary").innerHTML=`

<p>Total Trips: ${list.length}</p>

<p>All Recorded Miles:

<strong>${milesText(sumMiles(list))}</strong>

</p>

<p>Business Miles:

<strong>${milesText(sumMiles(business))}</strong>

</p>

<p>Personal Miles:

${milesText(sumMiles(
list.filter(t=>t.type==="personal")
))}

</p>

<p>Commuting Miles:

${milesText(sumMiles(
list.filter(t=>t.type==="commuting")
))}

</p>

<p class="muted">Estimated Reimbursement</p>

<h2 class="green">

${dollars(sumValue(business))}

</h2>

`;

el("tripList").innerHTML=list.length?

list.map(t=>`

<div class="record">

<div class="row">

<strong>${esc(t.vehicleName)}</strong>

<strong class="green">

${milesText(t.miles)}

</strong>

</div>

<p>${esc(t.date)} · ${esc(t.type.toUpperCase())}</p>

<p>${esc(t.start)} → ${esc(t.end)}</p>

<p class="muted">${esc(t.purpose||"")}</p>

<p>${esc(t.company||"")} ${esc(t.order||"")}</p>

<p>Driver: ${esc(t.driver||"Not recorded")}</p>

${t.method==="odometer"?`

<p class="muted">

Odometer: ${milesText(t.odoStart)}
→ ${milesText(t.odoEnd)}

</p>

`:"<p class='muted'>Manual mileage entry</p>"}

<p>Estimated Reimbursement:

${dollars(t.reimbursement)}

</p>

<p>${esc(t.notes||"")}</p>

<button class="secondary small"
data-edit-trip="${esc(t.id)}">Edit</button>

<button class="danger small"
data-delete-trip="${esc(t.id)}">Delete</button>

</div>

`).join(""):

'<p class="muted">No matching mileage records.</p>';

el("tripList")
.querySelectorAll("[data-edit-trip]")
.forEach(b=>{

b.onclick=()=>editTrip(b.dataset.editTrip);

});

el("tripList")
.querySelectorAll("[data-delete-trip]")
.forEach(b=>{

b.onclick=()=>deleteTrip(b.dataset.deleteTrip);

});

}

el("milePeriod").onchange=()=>{

period=el("milePeriod").value;

el("mileYearWrap").style.display=
period==="custom"?"block":"none";

renderTrips();

};

el("mileReportYear").oninput=renderTrips;

el("mileVehicleFilter").onchange=renderTrips;

el("mileTypeFilter").onchange=renderTrips;

el("mileSearch").oninput=renderTrips;

function renderMileage(){

vehicleOptions();
renderVehicles();
renderOverview();
renderTrips();

}

el("mileCSV").onclick=()=>{

const rows=[

["Date","Vehicle","Unit","Crew","Driver",
"Classification","Starting Location",
"Destination","Business Purpose",
"Company","Work Order","Entry Method",
"Starting Odometer","Ending Odometer",
"Miles","Rate Per Mile",
"Estimated Reimbursement","Notes"],

...filteredTrips().map(t=>[

t.date,t.vehicleName,t.vehicleUnit,
t.crew,t.driver,t.type,t.start,t.end,
t.purpose,t.company,t.order,t.method,
t.odoStart??"",t.odoEnd??"",
t.miles,t.rate,
(t.reimbursement/100).toFixed(2),
t.notes

])

];

download(

"crewledger-mileage-"+date()+".csv",

rows.map(r=>r.map(csv).join(",")).join("\n"),

"text/csv"

);

};

el("mileVehicleCSV").onclick=()=>{

const list=filteredTrips();

const rows=[

["Vehicle","Unit","Crew","Status",
"Last Recorded Odometer","Total Trips",
"Business Miles","Personal Miles",
"Commuting Miles","Total Miles",
"Estimated Reimbursement"],

...vehicles().filter(v=>

el("mileVehicleFilter").value==="all"||
v.id===el("mileVehicleFilter").value

).map(v=>{

const records=list.filter(
t=>t.vehicleId===v.id
);

return [

v.name,v.unit,v.crew,v.status,
currentOdometer(v),
records.length,

sumMiles(businessTrips(records)),

sumMiles(records.filter(
t=>t.type==="personal"
)),

sumMiles(records.filter(
t=>t.type==="commuting"
)),

sumMiles(records),

(sumValue(records)/100).toFixed(2)

];

})

];

download(

"crewledger-vehicle-summary-"+date()+".csv",

rows.map(r=>r.map(csv).join(",")).join("\n"),

"text/csv"

);

};

window.addEventListener("crewledger:locked",()=>{
 editingVehicle=null;editingTrip=null;
 try{el("vehicleForm").reset();el("tripForm").reset();renderMileage();}catch(error){}
});

el("mileBack").onclick=()=>show("home");

function openMileage(){

el("mileRate").value=defaultRate();

el("mileReportYear").value=
new Date().getFullYear();

show("mileage");

renderMileage();

}

document.querySelectorAll("#home button,#home .tile")
.forEach(b=>{

if(b.textContent.toLowerCase().includes("mileage")){

b.removeAttribute("onclick");

b.onclick=e=>{

e.preventDefault();

e.stopPropagation();

openMileage();

};

}

});

resetVehicle();

resetTrip();

el("mileRate").value=defaultRate();

el("mileReportYear").value=
new Date().getFullYear();

document.querySelectorAll("#settings p")
.forEach(p=>{

if(p.textContent.includes("Version 0.6.0"))
p.textContent="Version 0.7.0";

});

})();
