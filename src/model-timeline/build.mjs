import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {hostedLab,modelTimeline as app} from '../hosted-labs.js'

const dir=fileURLToPath(new URL('./',import.meta.url))
const read=file=>fs.readFileSync(path.join(dir,file),'utf8')
const symbols='search info-circle arrow-up-right arrow-narrow-left chevron-down chevron-left chevron-right x list list-details arrows-up-down book-2 download stack-2 focus-2 hand-move file-text chart-gantt external-link link check'

export async function buildModelTimeline({writing,labs}){
 const file=path.join('public',app)
 const work=writing.find(item=>item.url===app)
 if(!work&&!labs.some(item=>hostedLab(item)?.file===app)){
  fs.rmSync(file,{force:true})
  return
 }
 const {events}=await import('./store.mjs')
 const {makers,snapshot}=await import('./catalog.js')
 const logos=Object.values(makers).filter(([,symbol])=>symbol).map(([,symbol])=>'brand-'+symbol)
 const iconDir='node_modules/@tabler/icons'
 const icons=Object.fromEntries([...symbols.split(' '),...logos].map(name=>[name,
  fs.readFileSync(iconDir+'/icons/outline/'+name+'.svg','utf8')
   .replace(/<svg[^>]*>|<\/svg>/g,'').replace(/>\s+</g,'><').replace(/<path stroke="none".*?\/>/,'').trim()
 ]))
 const bundle=async(name,options)=>(await build({
  entryPoints:[path.join(dir,name)],bundle:true,write:false,minify:true,target:'es2021',charset:'utf8',...options
 })).outputFiles[0].text
 const [css,js]=await Promise.all([
  bundle('base.css',{loader:{'.woff2':'dataurl'}}),
  bundle('main.js',{format:'iife',define:{iconSource:JSON.stringify(icons),sourceData:JSON.stringify(events)}})
 ])
 const poster=/^note-images\/[a-f0-9]{20}\.(?:webp|jpe?g|png|avif)$/i.test(work?.cover)
  ?'<meta property="og:image" content="https://qpwlkq.github.io/blade-runner/'+work.cover+'">':''
 const desc=`从 GPT-1 开始，按日期浏览 ${Object.keys(makers).length} 个团队与品牌的 ${events.length} 条模型发布记录，收录至 ${snapshot}。可搜索型号、查看原始资料或下载表格。`
 const license=['Tabler Icons',fs.readFileSync(iconDir+'/LICENSE','utf8'),read('fonts/ibmplexmono.txt'),read('fonts/spacegrotesk.txt')].join('\n').replaceAll('--','—')
 const html=read('shell.html').replaceAll('@DESC@',desc).replace('<!--POSTER-->',poster)
  .replace('/*CSS*/',()=>css).replace('/*JS*/',()=>js.replace(/<\/script/gi,'<\\/script'))
  .replace('<!--CREDITS-->',()=>'<!--\n'+license+'\n-->')
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,html)
 console.log('已生成模型发布年表，收录',events.length,'条发布记录。')
}
