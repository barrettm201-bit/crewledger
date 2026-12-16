"use strict";

const CACHE_PREFIX = "crewledger-app-";

const CACHE_NAME = CACHE_PREFIX + "1.5.3";

const OCR_CACHE = "crewledger-ocr-5.1.1";

const CORE_FILES = [

"./",
"./index.html",
"./manifest.json",
"./icon.svg",
"./icon-maskable.svg",
"./ridge-pillar-logo.png",
"./ridge-pillar-app-icon.png",
"./ridge-pillar-maskable.png",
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

function isOCRResource(url){

if(url.protocol !== "https:"){

return false;

}

if(url.hostname === "cdn.jsdelivr.net"){

return (

url.pathname.startsWith(
"/npm/tesseract.js@5.1.1/"
) ||

url.pathname.startsWith(
"/npm/tesseract.js-core@5.1.1/"
)

);

}

if(
url.hostname === "tessdata.projectnaptha.com"
){

return url.pathname ===
"/4.0.0/eng.traineddata.gz";

}

return false;

}

self.addEventListener("install",event=>{

event.waitUntil(

caches.open(CACHE_NAME).then(cache=>{

return cache.addAll(

CORE_FILES.map(path=>

new Request(path,{

cache:"reload"

})

)

);

})

);

});

self.addEventListener("activate",event=>{

event.waitUntil(

caches.keys().then(keys=>{

return Promise.all(

keys.filter(key=>

key.startsWith(CACHE_PREFIX) &&

key !== CACHE_NAME

).map(key=>caches.delete(key))

);

}).then(()=>self.clients.claim())

);

});

self.addEventListener("message",event=>{

if(event.data &&
event.data.type === "SKIP_WAITING"){

self.skipWaiting();

}

});

async function getOCRResource(request){

const cache = await caches.open(
OCR_CACHE
);

const cached = await cache.match(
request
);

if(cached){

return cached;

}

const response = await fetch(request);

if(response.ok ||
response.type === "opaque"){

try{

await cache.put(
request,response.clone()
);

}catch(error){

console.warn(
"Unable to cache OCR resource",error
);

}

}

return response;

}

self.addEventListener("fetch",event=>{

const request = event.request;

if(request.method !== "GET") return;

const url = new URL(request.url);

if(isOCRResource(url)){

event.respondWith(
getOCRResource(request)
);

return;

}

if(url.origin !== self.location.origin){

return;

}

const scope = self.registration.scope;

if(!url.href.startsWith(scope)){

return;

}

if(request.mode === "navigate"){

event.respondWith(

caches.open(CACHE_NAME)

.then(async cache=>{

const cached = await cache.match(
"./index.html"
);

if(cached) return cached;

try{

return await fetch(request);

}catch(error){

return new Response(

"Ridge Pillar Field is not ready for offline use. "+
"Connect to the internet and reopen the app.",

{

status:503,

headers:{

"Content-Type":"text/plain"

}

}

);

}

})

);

return;

}

const allowed = CORE_FILES.some(path=>

new URL(path,scope).pathname ===
url.pathname

);

if(!allowed) return;

event.respondWith(

caches.open(CACHE_NAME)

.then(async cache=>{

const cached = await cache.match(

request,

{ignoreSearch:true}

);

if(cached) return cached;

return fetch(request);

})

);

});
