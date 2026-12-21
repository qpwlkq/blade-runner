import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {events} from './history.js'
import {chronicle as app,hostedLab} from '../hosted-labs.js'
import {coords,routeList} from './routes.js'

const root=fileURLToPath(new URL('./', import.meta.url))
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const names=('view-360 route terminal-2 volume volume-off search book-2 arrow-right arrow-left arrow-narrow-left arrow-narrow-right arrow-up-right x list-search hand-move plus minus player-play player-pause chevron-right chevron-left arrows-exchange switch-horizontal aperture focus-2 external-link').split(' ')

export async function buildChronicle({writing,labs}){
 const destination=path.join('public',app)
 const work=writing.find(item=>item.url===app)
 if(!work&&!labs.some(item=>hostedLab(item)?.file===app)){
  fs.rmSync(destination,{force:true})
  return
 }
 const poster=/^note-images\/[a-f0-9]{20}\.(?:webp|jpe?g|png|avif)$/i.test(work?.cover)
  ?'<meta property="og:image" content="https://qpwlkq.github.io/blade-runner/'+work.cover+'">':''
 // Lab embeds and the portfolio use the same static document, loaded only on demand.
 const unique=new Set()
 for(const [i,e] of events.entries()){
  if(unique.has(e.id)||e.year<(events[i-1]?.year??0)||!e.url.startsWith('https://')||!coords[e.id]||!routeList(e).length)
   throw Error('AI 纪年 · 检查年份、资料来源和站点 '+e.id)
  unique.add(e.id)
 }
 const iconDir='node_modules/@tabler/icons'
 const icons=Object.fromEntries(names.map(name=>[name,fs.readFileSync(iconDir+'/icons/outline/'+name+'.svg','utf8')
  .replace(/<svg[^>]*>|<\/svg>/g,'').replace(/>\s+</g,'><').replace(/<path stroke="none".*?\/>/,'').trim()]))
 const assets={
  iconSource:JSON.stringify(icons),
  terminalPhoto:JSON.stringify('data:image/webp;base64,'+fs.readFileSync(path.join(root,'terminal.webp')).toString('base64'))
 }
 const bundle=async(file,extra={})=>(await build({
  entryPoints:[path.join(root,file)],bundle:true,write:false,minify:true,target:'es2021',charset:'utf8',...extra
 })).outputFiles[0].text
 const [css,js]=await Promise.all([bundle('base.css'),bundle('main.js',{format:'iife',define:assets})])
 const output=read('shell.html').replace('/*CSS*/',()=>css)
  .replace('<!--POSTER-->',poster)
  .replace('/*JS*/',()=>js.replaceAll('</script','<\\/script'))
  .replace('<!--TABLER-->',()=>'<!--\nTabler Icons\n'+fs.readFileSync(iconDir+'/LICENSE','utf8')+'\n-->')
 fs.mkdirSync(path.dirname(destination),{recursive:true})
 fs.writeFileSync(destination,output)
}
