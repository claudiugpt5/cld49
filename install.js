let offer,offline=false,upgrade=false
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone
export function installLabel(){
 if(installed())return 'Installed'
 return offer?'Install':'Setup'
}
export function installInfo(){
 if(location.protocol==='file:')return 'Offline edition · keep this file to play'
 return (offline?'Offline copy ready':'Connect once in a supported browser to cache the game')+(upgrade?' · Close and reopen all game windows for the update':'')
}
function refresh(){
 const label=document.getElementById('installLabel'),status=document.getElementById('installStatus')
 if(label)label.textContent=installLabel()
 if(status)status.textContent=installInfo()
}
export async function installGame(){
 if(offer){
  const event=offer
  offer=null
  try{await event.prompt();await event.userChoice}catch{}
  refresh()
 }
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();offer=event;refresh()})
window.addEventListener('appinstalled',()=>{offer=null;refresh()})
if('serviceWorker' in navigator&&location.protocol!=='file:'&&document.querySelector('link[rel=manifest]')){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  const update=()=>{upgrade=!!reg.waiting&&!!reg.active;refresh()}
  update()
  reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',update))
  return navigator.serviceWorker.ready
 }).then(()=>{offline=true;refresh()}).catch(()=>{})
}
