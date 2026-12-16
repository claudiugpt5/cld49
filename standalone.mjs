// Bundle local ESM files for offline play without a build dependency or server.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const imports={}
const three='node_modules/three/build/'
function include(file){
 const id='whiteout/'+file
 if(id in imports)return id
 imports[id]=null
 const code=read(file).replace(/(\bfrom\s*)['"]\.\/([^'"]+)['"]/g,(_,from,path)=>{
  if(path===three+'three.module.js')path=three+'three.module.min.js'
  if(file.startsWith(three))path=three+path
  return from+JSON.stringify(include(path))
 })
 imports[id]='data:text/javascript;base64,'+Buffer.from(code).toString('base64')
 return id
}
const entry=include('game.js')
const html=read('index.html')
 .replace('<link rel="stylesheet" href="field.css">',()=>'<style>'+read('field.css')+'</style>')
 .replace(/<script type="module" src="game\.js[^"]*"><\/script>/,()=>[
  '<!-- '+read('node_modules/three/LICENSE')+' -->',
  '<script type="importmap">'+JSON.stringify({imports})+'</script>',
  '<script type="module">import "'+entry+'"</script>'
 ].join('\n'))
const out=process.argv[2]||fileURLToPath(new URL('Whiteout-1.4.html',import.meta.url))
writeFileSync(out,html)
console.log(Object.keys(imports).length+' embedded modules in '+out)
