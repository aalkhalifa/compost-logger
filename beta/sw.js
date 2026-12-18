// beta/sw.js - RETIRED. This file exists only to remove itself. (v3.84b)
//
// Before v3.78a the beta page registered THIS worker, scoped to /beta/. Devices that did so
// still have it controlling /beta/, more specific than the root worker, and its old fetch
// handler served cross-origin responses CACHE-FIRST - including api.compostlogger.com,
// which is the stale-vault bug class the root sw.js was fixed for in v3.79u.
//
// Browsers re-check a registered worker's script on navigation, so changing these bytes is
// what reaches those devices. This version: installs immediately, deletes every cache except
// the root worker's current one, unregisters itself, and reloads open /beta/ pages so they
// come back under the root worker (which the page registers itself). No fetch handler, so
// nothing is served from cache while this runs.
//
// KEEP must equal CACHE in the root sw.js - test/sw-cache-policy.js enforces it. Deleting
// the root cache by mistake would be harmless (it is network-first and refills), but
// keeping it avoids a needless refetch.
// Plain functions only, no arrow functions or other newer syntax: older iOS Safari.
var KEEP="compost-logger-v3.84b";

self.addEventListener("install",function(e){
  self.skipWaiting();
});

self.addEventListener("activate",function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){if(k!==KEEP)return caches.delete(k);}));
    }).then(function(){
      return self.registration.unregister();
    }).then(function(){
      return self.clients.matchAll({type:"window"});
    }).then(function(clients){
      clients.forEach(function(client){
        try{var p=client.navigate(client.url);if(p&&p.catch)p.catch(function(){});}catch(err){}
      });
    }).catch(function(){})
  );
});
