"use strict";

const CACHE_PREFIX = "crewledger-app-";

const CACHE_NAME = CACHE_PREFIX + "1.1.0";

const CORE_FILES = [

  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-maskable.svg",
  "./invoices.js",
  "./expenses.js",
  "./scanner.js",
  "./labor.js",
  "./mileage.js",
  "./equipment.js",
  "./tax.js",
  "./pwa.js",
  "./backup.js"

];

self.addEventListener("install", event => {

  event.waitUntil(

    caches.open(CACHE_NAME).then(cache => {

      return cache.addAll(

        CORE_FILES.map(path =>

          new Request(path, {
            cache: "reload"
          })

        )

      );

    })

  );

});

self.addEventListener("activate", event => {

  event.waitUntil(

    caches.keys().then(keys => {

      return Promise.all(

        keys.filter(key =>

          key.startsWith(CACHE_PREFIX) &&
          key !== CACHE_NAME

        ).map(key => caches.delete(key))

      );

    }).then(() => self.clients.claim())

  );

});

self.addEventListener("message", event => {

  if(event.data &&
     event.data.type === "SKIP_WAITING"){

    self.skipWaiting();

  }

});

self.addEventListener("fetch", event => {

  const request = event.request;

  if(request.method !== "GET") return;

  const url = new URL(request.url);

  if(url.origin !== self.location.origin) return;

  const scope = self.registration.scope;

  if(!url.href.startsWith(scope)) return;

  if(request.mode === "navigate"){

    event.respondWith(

      caches.open(CACHE_NAME).then(async cache => {

        const cached = await cache.match("./index.html");

        if(cached) return cached;

        try{

          return await fetch(request);

        }catch(error){

          return new Response(

            "CrewLedger is not ready for offline use. Connect to the internet and reopen the application.",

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

  const allowed = CORE_FILES.some(path =>

    new URL(path,scope).pathname === url.pathname

  );

  if(!allowed) return;

  event.respondWith(

    caches.open(CACHE_NAME).then(async cache => {

      const cached = await cache.match(request,{
        ignoreSearch:true
      });

      if(cached) return cached;

      return fetch(request);

    })

  );

});
