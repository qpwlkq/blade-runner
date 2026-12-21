import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {software} from '../src/software.js'
const txt=f=>fs.readFileSync(f,'utf8')
const icon=Object.fromEntries(['book-2','arrow-up-right','arrow-narrow-left','arrow-narrow-right'].map(name=>[name,txt('node_modules/@tabler/icons/icons/outline/'+name+'.svg').replace('stroke-width="2"','stroke-width="1.55"').replace('<svg','<svg aria-hidden="true"')]))
const article={id:'post/shise',title:'从一张照片里，捡起五种颜色',date:'2026.12.15',kind:'开发手记',excerpt:'拿一张照片试试。'}
const notice={id:'post/v1',title:'为拾色加一个「复制全部」按钮',date:'2026.12.16',kind:'迭代日志',excerpt:''}
const item={title:'拾色',description:'从一张照片里提取五种颜色，点一下就能复制色值。',date:'2026.12.15',cover:fs.existsSync('public/apps/shise/cover.webp')?'../public/apps/shise/cover.webp':'../media/tide.webp',url:'../public/apps/shise/index.html',articles:[article,notice]}
const template=txt('src/site.html').replaceAll('SITE_TITLE','亮着的窗').replaceAll('THEME','night').replaceAll('SITE_COLOR','#050506')
  .replace('/*css*/',()=>['site','house','collection','rooms','exhibits','book','card','cinema','movie','software','prose'].map(k=>txt('src/'+k+'.css')).join('\n'))
  .replace('<body data-main="home" data-page="home">','<body data-page="software" data-main="works">').replace('<footer>','<footer hidden>')
  .replace('href="#works"','aria-current="page" href="#works"').replace(/<script src="[^"]+"(?: defer)?><\/script>/g,'')
const write=data=>fs.writeFileSync('tests/software.html',template.replace('</section>',()=>software(data,{icon})+'</section>'))
const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const url=new URL('software.html',import.meta.url).href
 const p=await b.newPage({deviceScaleFactor:1.5,reducedMotion:'reduce'})
 for(const [id,test] of [
  ['normal',item],
  ['single',{...item,articles:[article]}],
  ['long',{...item,title:'拾色：将一张照片的颜色装进一间小小的暗房',description:'藏在玻璃窗里的光线，穿过云隙的霞，暗房的灯。'.repeat(7),repo:'https://example.com/repo',articles:[{...article,title:'开发记录'.repeat(12)}]}],
  ['plain',{...item,articles:[],html:'<p>开放式的作品页</p>'}],
  ['malicious',{...item,url:' JAVASCRIPT:alert(0)',repo:'data:text/html,test',cover:'javascript:0',title:'<script>bad()</script>',description:'"&<span>',articles:[{...article,title:'<svg onload=alert(0)>'}]}]
 ]){
   write(test)
   for(const [width,height] of [[1360,810],[390,844],[320,568],[844,390],[768,1024],[667,375]]){
     await p.setViewportSize({width,height})
     await p.goto(url)
     await p.waitForSelector('#title')
     assert.equal(await p.locator('#title').innerText(),test.title,id+' '+width)
     const m=await p.locator('#page').evaluate(el=>[el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight])
     assert.equal(m[0],m[1],id+' '+width+' no horizontal scroll')
     if(id==='malicious')assert.equal(await p.locator('a[target="_blank"], .app-cover').count(),0)
     else {
       assert.equal(await p.locator('.app-launch').getAttribute('target'),'_blank')
       if(test.articles.length)assert.equal(await p.locator('.app-read').getAttribute('href'),'#post/shise')
     }
     if(process.env.SCREENSHOTS&&(id==='normal'||['single','long'].includes(id)&&[390,1360].includes(width))){
       console.log(id,width,m)
       await p.screenshot({path:'tests/software-'+id+'-'+width+'.jpg',quality:95,scale:'css'})
     }
   }
 }
 console.log('Software page passed 30 viewport and content checks.')
}finally{
 fs.rmSync('tests/software.html',{force:true})
 await b.close()
}
