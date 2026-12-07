// Captures the browser's "install app" prompt early so Settings can offer it later.
let deferred:any=null;const subs=new Set<()=>void>(),ping=()=>subs.forEach(f=>f());
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;ping();});
window.addEventListener('appinstalled',()=>{deferred=null;ping();});
export const pwa={canInstall:()=>!!deferred,isStandalone:()=>matchMedia('(display-mode: standalone)').matches,
 install:async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;ping();},
 subscribe:(f:()=>void)=>{subs.add(f);return()=>{subs.delete(f);};}};
