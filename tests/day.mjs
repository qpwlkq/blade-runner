import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data=readFileSync('media/days.bin')
const counts=[0,0,0,0]
for(const n of data)for(let i=0;i<8;i+=2)counts[(n>>>i)&3]++
assert.ok(counts.every(n=>Math.abs(n/data.length-1)<.05))
console.log('Weather counts',counts)
const url=process.env.SITE_URL||new URL('../public/index.html',import.meta.url).href
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const problems=[]
try{
 async function open(tz,time){
   const p=await b.newPage({viewport:{width:1230,height:740},timezoneId:tz,reducedMotion:'reduce'})
   p.on('pageerror',e=>problems.push(e.message))
   await p.clock.install({time:new Date(time)})
   await p.goto(url)
   await p.waitForSelector('#line')
   assert.equal(await p.locator('#time,#sync,#fast,.clock,.climate').count(),0)
   return p
 }
 const mood=async p=>(await p.locator('#line').textContent()).split('，')[0]
 const a=await open('Asia/Shanghai','2026-12-14T23:59:42+08:00')
 const b1=await open('America/New_York','2026-12-14T13:12:45-05:00')
 assert.equal(await mood(a),'夜深了')
 assert.equal(await mood(b1),'阳光照进窗子')
 await a.clock.fastForward(21000)
 await a.waitForFunction(()=>document.querySelector('#line').textContent.startsWith('雪落在窗沿'),null,{timeout:3500})
 assert.equal(await mood(b1),'阳光照进窗子')
 await b1.clock.fastForward(12*3600*1000)
 assert.equal(await mood(b1),'雪落在窗沿')
 await a.reload()
 assert.equal(await mood(a),'雪落在窗沿')
 await a.locator('#tour').click()
 await a.clock.runFor(3300)
 assert.equal(await mood(a),'雪落在窗沿')
 await a.locator('#tour').click()
 await a.clock.fastForward(86400000)
 assert.equal(await mood(a),'远处传来雷声')
 await a.clock.fastForward(86400000)
 assert.equal(await mood(a),'远处传来雷声')
 await a.clock.fastForward(6*86400000)
 assert.equal(await mood(a),'夜深了')
 await a.clock.fastForward(86400000)
 assert.equal(await mood(a),'雨点轻敲着窗')
 assert.deepEqual(problems,[])
 console.log('Passed midnight, timezone, refresh, guided walk, all conditions, repeats.')
}finally{await b.close()}
