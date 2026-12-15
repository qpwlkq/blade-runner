import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const errors=[]
try{
 for(const [width,height] of [[1360,810],[390,844],[320,568]]){
  const p=await b.newPage({viewport:{width,height}})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
  await p.goto(new URL('../public/apps/shise/index.html',import.meta.url).href)
  await p.screenshot({path:'tests/palette'+width+'.jpg',quality:92})
  const palette=await p.locator('.color').allTextContents()
  console.log(width,palette)
  assert.equal(palette.length,5)
  if(width===1360){
   const cover=await p.evaluate((cols)=>{
    const c=document.createElement('canvas')
    c.width=1600;c.height=900
    const g=c.getContext('2d')
    g.drawImage(document.querySelector('canvas'),0,85,1800,900,0,0,1600,800)
    cols.forEach((v,i)=>{g.fillStyle=v;g.fillRect(i*320,800,320,100)})
    return c.toDataURL('image/webp',.9).split(',')[1]
   },palette)
   fs.writeFileSync('tests/test-cover.webp',Buffer.from(cover,'base64'))
   await p.locator('#file').setInputFiles('public/films/jinghai.jpg')
   await p.locator('#restore').waitFor({timeout:3000})
   await p.locator('.color').first().click()
   console.log('copy',await p.locator('#status').textContent())
   await p.locator('#restore').click()
   assert.deepEqual(await p.locator('.color').allTextContents(),palette)
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
