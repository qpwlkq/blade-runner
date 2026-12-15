import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const tomorrow=JSON.parse(fs.readFileSync('experiments/tomorrow/index.json','utf8'))
const app=(await build({entryPoints:['lab/future.js'],bundle:true,write:false,format:'iife',globalName:'FUTURE_STORY'})).outputFiles[0].text
const skin=['lab/base/app.css','lab/future.css'].map(file=>fs.readFileSync(file,'utf8')).join('\n')
const template='<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+skin+'</style><body><header class="lab-head"></header><main id="lab-stage"><div class="lab-pane mode-future"></div></main><footer class="lab-rail"></footer><script>'+app+'</script></body></html>'
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
const sizes=[[1360,810],[320,568],[390,844],[1024,768],[768,1024],[844,390],[1920,1080]]
const max={
 kind:'story',title:'人在星河中'.repeat(4)+'自我认知',description:'生活在太空的居民'.repeat(10),draft:false,years:[2122,2784,3987],
 rounds:Array.from({length:2},()=>({question:'今后我将何去何从呢？'.repeat(10),options:['时光飞船'.repeat(8),'去往星系'.repeat(8)]})),
 endings:Array.from({length:4},(_,k)=>({title:'来自星际的声音传至人间'+k,text:'群星陨落，天已破晓。'.repeat(7)}))
}
const custom={kind:'story',title:'海上的风',description:'上个世纪的人留下了一架旧钢琴。',draft:false,years:[2070,2099],rounds:[{question:'怎样保留人类最后的声音？',options:['唱给每个人听','把曲谱重新编成二进制']}],endings:[{title:'风与海',text:'每一个人都学了一小节旋律，悄悄教给他们的孩子。'},{title:'永远的回音',text:'一万年后的机器奏起了我们最爱的曲子。'}]}
const inject={kind:'story',title:'<input id="bad">',description:'<script>bad</script>',years:['<img src=X>',''],rounds:[{question:'hello <math>',options:['<input>','<svg>']}],endings:[{title:'<input>',text:'<input>'},{}]}
async function test(width,height,n){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<761,hasTouch:width<761,reducedMotion:'reduce'})
 p.setDefaultTimeout(4000)
 p.on('pageerror',e=>errors.push([width,e.message]))
 await p.setContent(template)
 const q=s=>p.locator(s)
 const render=async(entry)=>await p.evaluate(entry=>{
   window.scene?.destroy()
   window.scene=FUTURE_STORY.mount(document.querySelector('.lab-pane'),{reduced:true,entry})
 },entry)
 const bounds=async()=>{
   const m=await p.evaluate(()=>{
    const el=s=>document.querySelector(s).getBoundingClientRect()
    const view=el('.future-world'),heading=el('.future-title'),year=el('.future-year')
    return {overflow:document.documentElement.scrollWidth-innerWidth,top:heading.top-view.top,bottom:view.bottom-el('.future-axis').bottom,intersect:heading.right>year.left&&heading.top<year.bottom&&heading.bottom>year.top}
   })
   assert.ok(m.overflow<=1&&m.top>=-1&&m.bottom>=-1&&!m.intersect,JSON.stringify([width,m]))
 }
 for(const entry of [tomorrow,custom,max,inject]){
   await render(entry)
   assert.equal(await q('h1').textContent(),entry.title)
   assert.equal(await q('.future-axis button').count(),entry.years.length)
   if(n<3&&entry===tomorrow)await p.screenshot({path:'tests/scene'+width+'.jpg',quality:94})
   if(n===0&&entry===max)await p.screenshot({path:'tests/scene-long.jpg',quality:94,fullPage:true})
   await bounds()
   for(let i=0;i<entry.endings.length;i++){
     if(i)await q('[data-restart]').click()
     const route=i.toString(2).padStart(entry.rounds.length,'0')
     for(let j=0;j<route.length;j++){
       await q('[data-answer="'+route[j]+'"]').click()
     }
     if(entry.endings[i].title) assert.equal(await q('h1').textContent(),entry.endings[i].title)
     await bounds()
     assert.equal(await q('input, img, math').count(),0)
     if(n===0&&i===1&&entry===custom){
       const [dl]=await Promise.all([p.waitForEvent('download'),q('[data-card]').click()])
       assert.equal(dl.suggestedFilename(),'海上的风-永远的回音.png')
       await dl.saveAs('tests/scene-export.png')
       const png=fs.readFileSync('tests/scene-export.png')
       assert.equal(png.readUInt32BE(16),1920);assert.equal(png.readUInt32BE(20),1080)
     }
   }
   await q('[data-when="0"]').click()
   await q('[data-answer="0"]').click()
   if(entry.rounds.length>1)assert.ok(await q('[data-when="2"]').isDisabled())
 }
 await p.close()
 console.log('Passed',width,height)
}
try{
 for(let i=0;i<sizes.length;i+=2)await Promise.all(sizes.slice(i,i+2).map(([w,h],n)=>test(w,h,i+n)))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
