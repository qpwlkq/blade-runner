import fs from 'node:fs'
import {build} from 'esbuild'
import {catalogVersion} from './experiments.mjs'
const read=f=>fs.readFileSync(f,'utf8')
const icons=Object.fromEntries(('volume volume-off player-play player-pause check refresh atom-2 fingerprint hand-move arrow-up-right arrow-narrow-right arrow-narrow-left chevron-left chevron-right planet flask-2 rotate-2 stack-2 book-2 chart-dots list x wind download zoom-in layout-grid').split(' ').map(k=>[k,read('node_modules/@tabler/icons/icons/outline/'+k+'.svg').replace('stroke-width="2"','stroke-width="1.6"').replace('<svg','<svg aria-hidden="true"')]))
const {outputFiles}=await build({entryPoints:['lab/main.js'],loader:{'.webp':'dataurl'},bundle:true,minify:true,write:false,outdir:'dist',target:'es2020',define:{ICONS:JSON.stringify(icons)}})
const data=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text
const licenses=['three','@tabler/icons'].map(pkg=>pkg+'\n'+read('node_modules/'+pkg+'/LICENSE')).join('\n')
fs.mkdirSync('public/lab',{recursive:true})
fs.writeFileSync('public/lab/index.html',read('lab/layout.html').replace('LAB_REVISION',catalogVersion()).replace('/*styles*/',()=>data('.css')).replace('/*main*/',()=>data('.js').replaceAll('</script','<\\/script'))+'\n<!--\n'+licenses+'\n-->')
