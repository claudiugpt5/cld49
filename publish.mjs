// Build the private Site and the independent single-file download from one graph.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const out=resolve(process.argv[2]||'../sites/whiteout/dist')
mkdirSync(out,{recursive:true})
const hash=createHash('sha256'),files=[]
function add(name,data=readFileSync(name)){
 hash.update(name).update(data)
 files.push(name)
 writeFileSync(out+'/'+name,data)
}
const html=readFileSync('index.html','utf8')
const version=html.match(/Whiteout Alpha ([0-9.]+)/)[1]
const offline='Whiteout-'+version+'.html'
process.argv[2]=out+'/'+offline;await import('./standalone.mjs')
const build=readFileSync(out+'/'+offline,'utf8')
const modules=JSON.parse(build.match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports
const assets='app-'+createHash('sha256').update(build).digest('hex').slice(0,12)
mkdirSync(out+'/'+assets,{recursive:true})
// Keep hosted scripts same-origin, including Three.js. Static servers vary
// in their handling of .mjs, so all hosted modules use the .js suffix.
const nameOf=id=>id.split('/').pop().replace(/\.mjs$/,'.js')
for(const [id,url] of Object.entries(modules)){
 const js=Buffer.from(url.split(',')[1],'base64').toString('utf8')
 add(assets+'/'+nameOf(id),js.replace(/"whiteout\/([^"]+)"/g,(_,key)=>'"./'+nameOf(key)+'"'))
}
add('index.html',build
 .replace('finish setup.</p>', 'finish setup.<br><a download href="/'+offline+'">Download the single-file game</a></p>')
 .replace('<link rel="icon" href="data:,">','<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#102337"><link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-192.png">')
 .replace(/<script type="importmap">.*?<\/script>\s*<script type="module">.*?<\/script>/s,'<script type="module" src="/'+assets+'/game.js"></script>'))
for(const f of ['manifest.webmanifest','icon-192.png','icon-512.png'])add(f)
const sw=readFileSync('service-worker.js','utf8')
const id=hash.update(sw).digest('hex').slice(0,16)
writeFileSync(out+'/sw.js','const release="whiteout-app-'+id+'",files='+JSON.stringify(files)+';\n'+sw)
console.log(version,id,files.length+' offline resources')
