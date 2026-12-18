// Check a real export, not just the label or the simulated preview. Fixtures are
// generated in the browser so this check never needs a personal image or network.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {crc32,inflateSync} from 'node:zlib'
import {renderBrowser} from './render-browser.mjs'

const app=new URL('../public/apps/dianliang/index.html',import.meta.url)
const signature=Buffer.from('89504e470d0a1a0a','hex')
function sticker(png){
  assert.ok(png.subarray(0,8).equals(signature))
  const chunks=new Map(), compressed=[]
  for (let i=8;i<png.length;) {
    const length=png.readUInt32BE(i),tag=png.toString('ascii',i+4,i+8)
    const data=png.subarray(i+8,i+8+length)
    assert.equal(crc32(png.subarray(i+4,i+8+length)),png.readUInt32BE(i+8+length),tag)
    if(tag==='IDAT')compressed.push(data)
    else chunks.set(tag,data)
    i+=12+length
  }
  assert.deepEqual([...chunks.get('cICP')],[1,16,0,1])
  assert.ok(!chunks.has('sRGB') && !chunks.has('iCCP'))
  const head=chunks.get('IHDR')
  assert.deepEqual([head.readUInt32BE(0),head.readUInt32BE(4),head[8],head[9]],[400,400,8,6])
  const data=inflateSync(Buffer.concat(compressed))
  const row=400*4+1
  assert.equal(data.length,row*400)
  for(let y=0;y<400;y++) {
    const start=y*row
    assert.equal(data[start],1,'PNG Sub filter')
    for(let p=start+5;p<start+row;p++)data[p]+=data[p-4]
  }
  return data
}

async function check(){
  const browser=await renderBrowser()
  try{
    const page=await browser.newPage({acceptDownloads:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(10000)
    await page.goto(app.href)
    await page.locator('#export:enabled').waitFor()
    await page.context().setOffline(true)
    const source=await page.evaluate(()=>{
      const c=document.createElement('canvas'),ctx=c.getContext('2d')
      c.width=c.height=400
      for(const [i,color] of ['white','#808080','#121a2b','rgba(255,255,255,.5)'].entries()){
        ctx.fillStyle=color
        ctx.fillRect(100*i,0,100,400)
      }
      return c.toDataURL().split(',')[1]
    })
    const upload=async buffer=>{
      await page.locator('#file').setInputFiles({buffer,mimeType:'image/png',name:'test.png'})
      await page.locator('#export:enabled').waitFor()
    }
    async function download(){
      await page.locator('#export').click()
      const [item]=await Promise.all([page.waitForEvent('download'),page.locator('#save').click()])
      if(await page.locator('#format').inputValue()==='sticker')assert.equal(item.suggestedFilename(),'点亮-超高亮-400.png')
      const bytes=fs.readFileSync(await item.path())
      await page.locator('#result .close').click()
      return bytes
    }
    const mode=page.getByRole('switch',{name:'超高亮',exact:true})
    assert.equal(await mode.getAttribute('aria-checked'),'true')
    assert.equal(await page.locator('#format option:checked').textContent(),'超高亮 PNG')
    assert.equal(await page.locator('#pixels').inputValue(),'400')
    await upload(Buffer.from(source,'base64'))
    const full=await download(), pixels=sticker(full)
    for(const [i,expected] of [[0,[255,255,255,255]],[1,[128,128,128,255]],[2,[18,26,43,255]],[3,[255,255,255,128]]]){
      const start=1+4*(100*i+50)
      assert.deepEqual([...pixels.subarray(start,start+4)],expected)
    }
    await page.locator('#peak').fill('2000')
    const dim=sticker(await download())
    assert.equal(dim[1],211,'PQ code for 2,000 cd/m²')
    await upload(full)
    assert.ok(sticker(await download()).equals(pixels),'Avoid tone mapping the HDR image twice')
    await page.locator('#sticker').click()
    assert.equal(await page.locator('#format').inputValue(),'png')
    assert.equal((await download())[24],16,'The alternate HDR PNG still uses 16 bits per channel')
    assert.deepEqual(errors,[])
    console.log('Ultra-bright HDR PNG, alpha, brightness control, repeat import and 16-bit fallback passed.')
  }finally{await browser.close()}
}
if(fs.existsSync(app))await check()
