import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {hostedLab,zaohai} from '../hosted-labs.js'

const dir=fileURLToPath(new URL('./',import.meta.url))
const read=file=>fs.readFileSync(path.join(dir,file),'utf8')
const scripts=['gpu','world','landing','sound','shore','sketch','letter','cinema','mp4','theater','app']
const tabler='node_modules/@tabler/icons/'

export function buildZaohai({writing,labs}){
 const file=path.join('public',zaohai)
 const work=writing.find(item=>item.url===zaohai)
 const lab=labs.find(item=>hostedLab(item)?.file===zaohai)
 if(!work&&!lab){
   fs.rmSync(file,{force:true})
   return
 }
 const cover=/^note-images\/[a-f0-9]{20}\.(?:webp|jpe?g|png|avif)$/i.test(work?.cover)?work.cover:
   lab?.cover?'lab/'+lab.cover:''
 const poster=cover?'<meta property="og:image" content="https://qpwlkq.github.io/blade-runner/'+cover+'">':''
 const shaders=Object.fromEntries(fs.readdirSync(dir).filter(n=>n.endsWith('.glsl')).sort().map(n=>[n.slice(0,-5),read(n)]))
 const sky='data:image/webp;base64,'+fs.readFileSync(path.join(dir,'sky.webp')).toString('base64')
 const engine='const SL='+JSON.stringify(shaders)+';\nconst SKY='+JSON.stringify(sky)+';'
 const icons={}
 function icon(name){
   const variant=name.startsWith('player-')?'filled':'outline'
   return icons[name]??=fs.readFileSync(tabler+'icons/'+variant+'/'+name+'.svg','utf8')
     .replace(/\s+class="[^"]+"/,'').replace('stroke-width="2"','stroke-width="1.6"')
     .replace('<svg','<svg aria-hidden="true"').replace(/\s+/g,' ').trim()
 }
 for(const name of ['player-pause','player-play','repeat','sun','moon-stars','arrow-up-right','arrow-narrow-left'])icon(name)
 const license=fs.readFileSync(tabler+'LICENSE','utf8')
 // The document is also the template for an offline, editable star letter.
 // Keep every shader, icon, texture and script inside the same file.
 const html=read('index.html')
   .replace(/\{([a-z][a-z0-9-]*)\}/g,(_,name)=>icon(name))
   .replace('<!--POSTER-->',poster)
   .replace('/*CSS*/',()=>read('style.css'))
   .replace('/*ENGINE*/',()=>engine)
   .replace('/*ICONS*/',()=>'/* Tabler Icons · '+license+' */\nconst icons='+JSON.stringify(icons)+';')
   .replace('/*APP*/',()=>scripts.map(name=>read(name+'.js')).join('\n'))
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,html)
}
