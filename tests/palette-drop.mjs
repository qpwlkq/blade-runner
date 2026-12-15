import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:320,height:568},permissions:['clipboard-write','clipboard-read']})
p.on('pageerror',console.log)
p.on('request',r=>assert.ok(/^(file:|blob:|data:)/.test(r.url())))
await p.goto(new URL('../public/apps/shise/index.html',import.meta.url).href)
await p.screenshot({path:'tests/palette320.jpg'})
const drop=async (name,colors)=>{
const files=await p.evaluateHandle(async({name,colors})=>{
 const dt=new DataTransfer(),canvas=document.createElement('canvas'),c=canvas.getContext('2d')
 canvas.width=100;canvas.height=50
 colors.forEach((color,i)=>{c.fillStyle=color;c.fillRect(i*100/colors.length,0,100/colors.length,50)})
 const file=await new Promise(res=>canvas.toBlob(res))
 dt.items.add(new File([file],name,{type:'image/png'}))
 return dt
},{name,colors})
await p.dispatchEvent('#art','drop',{dataTransfer:files})
await p.getByText(name).waitFor({timeout:2000})
const actual=await p.locator('.color').allTextContents()
console.log(name,actual)
return actual
}
const colors=['#FE2050','#74A7F8','#FE9922','#ABDC95','#FFFFFF']
const extracted=await drop('五色.png',colors)
assert.deepEqual(extracted.slice().sort(),colors.slice().sort())
await p.click('#all')
await p.getByText('已复制整组颜色').waitFor({timeout:2000})
assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),extracted.join(', '))
const mono=await drop('纯色.png',['#FFFF00','transparent'])
assert.deepEqual(mono,['#FFFF00'])
await p.locator('.color').first().click()
await p.getByText('已复制 #FFFF00').waitFor({timeout:2000})
assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'#FFFF00')
console.log('Drag, transparent pixels and clipboard passed')
}finally{await b.close()}
