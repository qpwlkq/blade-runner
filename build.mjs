import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {generateSite} from './library.mjs'
import {generateLabs,catalogVersion} from './experiments.mjs'
import {homeMarkup} from './src/home.js'
import {build} from 'esbuild'
import {plates as artwork,pictures} from './src/artwork.mjs'
import {buildModelTimeline} from './src/model-timeline/build.mjs'
import {buildChronicle} from './src/chronicle/build.mjs'
import {buildZaohai} from './src/zaohai/build.mjs'
import {directoryHTML,publicFeeds} from './scripts/directory.mjs'

const plates=process.argv.includes('--plates')
const txt=file=>fs.readFileSync(file,'utf8')
const names=['arrow-up-right','arrow-narrow-left','arrow-narrow-right','rotate-clockwise-2','volume-off','volume','player-play','player-pause','letter-case','refresh','telescope','route','player-stop','paw','eye','book-2','download','hand-move','pencil','check','bookmark','sun','moon','device-laptop','plant-2','butterfly','mail','arrows-shuffle','feather','photo','movie','arrows-maximize','link','copy','x','chevron-left','chevron-right','layout-grid','flask-2']
const icons=Object.fromEntries(names.map(k=>[
  k,txt('node_modules/@tabler/icons/icons/outline/'+k+'.svg')
    .replace('stroke-width="2"','stroke-width="1.55"').replace('<svg','<svg aria-hidden="true"')
]))
if(!plates)fs.mkdirSync('public/scene',{recursive:true})
const urls={}
for(const name of pictures){
  const file=name+'.webp',bytes=fs.readFileSync('media/'+file)
  if(plates)urls[name]='data:image/webp;base64,'+bytes.toString('base64')
  else{
    fs.writeFileSync('public/scene/'+file,bytes)
    urls[name]='./scene/'+file+'?v='+createHash('sha256').update(bytes).digest('hex').slice(0,16)
  }
}
const stills=Object.fromEntries(artwork.map(name=>[name,urls[name]]))
const opening='data:image/webp;base64,'+fs.readFileSync('media/opening.webp').toString('base64')
const built=await build({
  entryPoints:['src/site.js'],loader:{'.webp':'dataurl'},bundle:true,write:false,minify:true,
  target:'es2020',format:'iife',outdir:'dist',
  plugins:[{name:'covers',setup(builder){
    builder.onLoad({filter:/[\\/]media[\\/]lab-[a-z-]+\.webp$/},({path})=>{
      const url=urls[path.split(/[\\/]/).at(-1).slice(0,-5)]
      if(!url)throw Error('Unlisted cover '+path)
      return {loader:'text',contents:url}
    })
  }}],
  define:{FLAT_PLATE:String(plates),DAY_DRAWS:JSON.stringify(fs.readFileSync('media/days.bin').toString('base64')),ART_ICONS:JSON.stringify(icons),STILLS:JSON.stringify(stills)}
})
const js=built.outputFiles.find(f=>f.path.endsWith('.js')).text
const css=built.outputFiles.find(f=>f.path.endsWith('.css'))?.text||''
const license=['three','@tabler/icons'].map(pkg=>pkg+'\n'+txt('node_modules/'+pkg+'/LICENSE')).join('\n\n')
if(!plates){
  fs.writeFileSync('public/scene/site.js',js)
  console.log('生成实验室，含',generateLabs(),'项自建实验。')
  console.log('已生成',generateSite(),'份 Markdown 内容')
}
const revision=name=>plates?'preview':createHash('sha256').update(fs.readFileSync('public/'+name)).digest('hex').slice(0,16)
const page=txt('src/site.html')
  .replace('WRITING_REVISION',revision('writing.js')).replace('FILMS_REVISION',revision('films.js'))
  .replace('LAB_REVISION',plates?'preview':catalogVersion())
  .replaceAll('SITE_TITLE','亮着的窗').replaceAll('THEME','night').replaceAll('SITE_COLOR','#050506')
  .replace('/*css*/',()=>css+'\n'+txt('src/site.css')+'\n'+txt('src/house.css')+'\n'+['opening','collection','rooms','exhibits','book','card','cinema','movie','software','prose','laboratory'].map(k=>txt('src/'+k+'.css')).join('\n'))
  .replace('<!--opening-->',()=>plates?'':'<div id="arrival" aria-hidden="true"><div class="window"><img alt="" src="'+opening+'"></div></div>')
  .replace('<!--welcome-->',()=>plates?'':homeMarkup(icons,'它听见你的脚步了。'))
  .replace('<!--grid-->',()=>icons['layout-grid'])
  .replace('<!--scene-script-->',()=>plates?'<script>'+js.replaceAll('</script','<\\/script')+'</script>':
    '<script src="./scene/site.js?v='+revision('scene/site.js')+'" defer></script>')
  +'\n<!--\n'+license+'\n-->'
fs.mkdirSync('public',{recursive:true})
const filename=plates?'tests/plates.html':'public/index.html'
fs.writeFileSync(filename,page)
console.log(filename,Buffer.byteLength(page))

if(!plates){
  await import('./build-lab.mjs')
  const feeds=publicFeeds()
  await buildChronicle(feeds)
  await buildModelTimeline(feeds)
  buildZaohai(feeds)
  fs.writeFileSync('public/directory.html',directoryHTML(feeds))
}
