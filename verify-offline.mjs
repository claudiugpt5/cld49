import {readFileSync,existsSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {resolve,dirname} from 'node:path'
const read=f=>readFileSync(f,'utf8')
const html=read('index.html'),sw=read('sw.js'),manifest=JSON.parse(read('manifest.webmanifest'))
assert.equal(manifest.display,'standalone')
const release=read(new URL('index.html',import.meta.url)).match(/Whiteout Alpha ([0-9.]+)/)[1]
assert(html.includes('Whiteout Alpha '+release+' —'))
assert(html.includes('href="/Whiteout-'+release+'.html"'))
assert(existsSync('Whiteout-'+release+'.html'))
const main=html.match(/<script type="module" src="\/(.*?)"/)[1]
const found=new Set()
function visit(path){
 if(found.has(path))return
 found.add(path)
 const js=read(path)
 new vm.SourceTextModule(js)
 for(const mod of js.matchAll(/\bfrom\s*["'](\.\/.+?)["']/g))visit(resolve(dirname(path),mod[1]))
}
visit(resolve(main))
const files=JSON.parse(sw.match(/,files=(\[.*\]);/)[1])
for(const f of found)assert(files.some(path=>resolve(path)===f))
for(const f of manifest.icons){assert(files.includes(f.src.slice(1)));assert.equal(readFileSync(f.src.slice(1)).readUInt32BE(16),parseInt(f.sizes))}
const cache=new Map(),listeners={}
let claimed=false,online=true,oldCleared=false
const context={URL,location:{origin:'https://test.invalid'},caches:{open:async()=>({put:(k,v)=>cache.set(k,v),match:k=>cache.get(k)}),keys:async()=>['whiteout-app-old','other'],delete:async k=>{assert.equal(k,'whiteout-app-old');oldCleared=true}},
 self:{addEventListener:(k,fn)=>listeners[k]=fn,skipWaiting:()=>{},clients:{claim(){claimed=true}}},
 fetch:async path=>{assert(online);return new Response(readFileSync(path==='./'?'index.html':path))}}
vm.runInNewContext(sw,context)
for(const name of ['install','activate'])await new Promise((resolve,reject)=>listeners[name]({waitUntil:p=>p.then(resolve,reject)}))
assert(claimed&&oldCleared)
online=false
for(const f of [...files,'?app=1']){
 let r
 listeners.fetch({request:{method:'GET',url:'https://test.invalid/'+f},respondWith:p=>r=p})
 const response=await r
 assert.deepEqual(Buffer.from(await response.clone().arrayBuffer()),readFileSync(f==='?app=1'?'index.html':f))
}
assert.equal(cache.size,files.length)
console.log('Parsed',found.size,'ES modules. Verified service worker installation, activation and offline responses for',files.length,'resources, including both icons and app entry.')
