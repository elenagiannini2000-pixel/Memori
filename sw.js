"use strict";
const scopePath=new URL(self.registration.scope).pathname;
const PREFIX="mimori-pwa:"+scopePath+":";
const CACHE=PREFIX+"v9-1";
const ASSETS=["./","./index.html","./manifest.webmanifest","./icon-192.png",
 "./icon-512.png","./apple-touch-icon.png","./maskable-512.png"];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(ASSETS.map(p=>new Request(new URL(p,self.registration.scope),{cache:"reload"})));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url),scope=new URL(self.registration.scope);
 if(req.method!=="GET"||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const root=new URL("./index.html",scope).href;
 if(req.mode==="navigate"){
  const base=u.pathname===scope.pathname||u.pathname===new URL(root).pathname;
  if(!base)return;
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   try{
    const response=await fetch(req);
    if(response.ok&&response.type==="basic")await cache.put(root,response.clone());
    return response;
   }catch(e){return (await cache.match(root))||Response.error();}
  })());
  return;
 }
 const allowed=ASSETS.filter(p=>p!=="./"&&p!=="./index.html").some(p=>new URL(p,scope).href===u.href);
 if(allowed)event.respondWith((async()=>{
  const cache=await caches.open(CACHE),hit=await cache.match(req);
  if(hit)return hit;
  const response=await fetch(req);if(response.ok)await cache.put(req,response.clone());
  return response;
 })());
});
