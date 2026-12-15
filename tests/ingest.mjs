import assert from 'node:assert/strict'
import {once} from 'node:events'
import http from 'node:http'
import {setTimeout as wait} from 'node:timers/promises'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const base = path.dirname(fileURLToPath(import.meta.url))
const dir = fs.mkdtempSync(path.join(base,'ingest-'))
const site = path.join(dir,'public')
const fixture = path.join(site,'films.js')
const initial = 'window.FILMS = [{"id":"older"}];\n'
const fixtureMP4 = path.join(dir,'input.mp4')
const fixtureWEBM = path.join(dir,'portrait.webm')
const rotated = path.join(dir,'rotated.mp4')
let proc
try {
  fs.mkdirSync(site)
  for(const name of ['manage.mjs','library.mjs','experiments.mjs'])fs.copyFileSync(path.join(base,'..',name),path.join(dir,name))
  fs.writeFileSync(path.join(dir,'studio.html'),'__TOKEN__')
  fs.writeFileSync(path.join(site,'index.html'),'index')
  fs.writeFileSync(fixture,initial)
  const ff = args=>execFileSync('ffmpeg',['-v','error','-nostdin',...args])
  ff(['-f','lavfi','-i','testsrc2=size=320x180:rate=24:duration=1','-f','lavfi','-i','sine=frequency=400:duration=1','-c:a','aac','-c:v','libx264',fixtureMP4])
  ff(['-f','lavfi','-i','testsrc2=size=180x320:rate=24:duration=1','-c:v','libvpx-vp9',fixtureWEBM])
  ff(['-display_rotation:v:0','90','-i',fixtureMP4,'-c','copy',rotated])
  proc = spawn(process.execPath,[path.join(dir,'manage.mjs')],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']})
  const [data] = await once(proc.stdout,'data')
  const origin = String(data).match(/http:\/\/127\.0\.0\.1:\d+/)[0]
  const get = (loc,opts={})=>fetch(origin+loc,opts)
  const token = await (await get('/')).text()
  assert.match(token,/^[0-9a-f]{64}$/)
  assert.equal(await (await get('/site/')).text(),'index')
  assert.equal((await get('/site/films.js')).headers.get('cache-control'),'no-store')
  assert.equal((await get('/manage.mjs')).status,404)
  assert.equal((await get('/site/films/not-there.mp4')).status,404)
  assert.equal((await get('/',{headers:{Origin:'https://external.example'}})).status,403)
  const headers = {Origin:origin,'X-Token':token,'X-Title':encodeURIComponent('夜 & 雪 <大楼>'),'X-Description':encodeURIComponent('黄昏的窗。\n“另一行”。'),'X-Poster':'0.25'}
  const post = (body, overrides={})=>get('/api/films',{method:'POST',headers:{...headers,...overrides},body})
  assert.equal((await post('abc',{'X-Token':''})).status,403)
  assert.equal((await post('bad',{'X-Title':''})).status,400)
  assert.equal((await post('invalid movie')).status,422)
  assert.equal(fs.readFileSync(fixture,'utf8'),initial)
  // Simulate a tab closing halfway through the upload.
  const unfinished = http.request(origin+'/api/films',{method:'POST',headers:{...headers,'Content-Length':'65536'}})
  unfinished.on('error',()=>{})
  unfinished.write('incomplete')
  const pending=()=>fs.readdirSync(dir).some(n=>n.startsWith('.upload-'))
  for(let i=0;i<50&&!pending();i++)await wait(20)
  assert.ok(pending())
  unfinished.destroy()
  for(let i=0;i<50&&pending();i++)await wait(20)
  assert.ok(!pending())
  assert.equal(fs.readFileSync(fixture,'utf8'),initial)
  const test = async (file,converted,width,height)=>{
    const r=await post(fs.readFileSync(file))
    const result=await r.json()
    assert.equal(r.status,201,JSON.stringify(result))
    assert.equal(result.converted,converted)
    const x=result.item
    assert.equal(x.width,width)
    assert.equal(x.height,height)
    assert.equal(x.title,'夜 & 雪 <大楼>')
    assert.equal(x.description,'黄昏的窗。\n“另一行”。')
    assert.ok(fs.statSync(path.join(site,x.poster)).size>0)
    const actualPoster=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height','-of','json',path.join(site,x.poster)]))
    assert.ok(Math.abs(actualPoster.streams[0].width / actualPoster.streams[0].height - width/height)<0.01)
    const video = path.join(site,x.src)
    const src = '/site/'+x.src
    assert.equal(fs.statSync(video).size,result.bytes)
    const m=await get(src,{method:'HEAD'})
    assert.equal(m.status,200)
    assert.equal(+m.headers.get('content-length'),result.bytes)
    const range = await get(src,{headers:{Range:'bytes=0-15'}})
    assert.equal(range.status,206)
    assert.equal(range.headers.get('Content-Range'),'bytes 0-15/'+result.bytes)
    assert.ok(Buffer.from(await range.arrayBuffer()).equals(fs.readFileSync(video).subarray(0,16)))
    assert.equal((await get(src,{headers:{Range:'bytes='+result.bytes+'-'}})).status,416)
    const tail=await get(src,{headers:{Range:'bytes=-10'}})
    assert.ok(Buffer.from(await tail.arrayBuffer()).equals(fs.readFileSync(video).subarray(-10)))
    const list=JSON.parse(fs.readFileSync(fixture,'utf8').split(' = ')[1].slice(0,-2))
    assert.deepEqual(list[0],x)
    assert.equal(list.at(-1).id,'older')
    console.log('Passed',width,height,{converted,bytes:result.bytes})
    return video
  }
  const video=await test(fixtureMP4,false,320,180)
  const hash=fn=>ff(['-i',fn,'-c','copy','-map','0:v:0','-f','hash','-'])
  assert.ok(hash(video).equals(hash(fixtureMP4)))
  await test(fixtureWEBM,true,180,320)
  await test(rotated,false,180,320)
  if (process.env.MOVIE_PATH) await test(process.env.MOVIE_PATH,process.env.RECODE==='1',1920,1080)
  const files = fs.readdirSync(path.join(site,'films'))
  fs.writeFileSync(fixture,'window.FILMS = invalid;')
  assert.equal((await post(fs.readFileSync(fixtureMP4))).status,409)
  assert.equal(fs.readFileSync(fixture,'utf8'),'window.FILMS = invalid;')
  assert.deepEqual(files,fs.readdirSync(path.join(site,'films')))
  assert.ok(!fs.readdirSync(dir).some(k=>k.startsWith('.upload-')))
  console.log('Passed auth, range, stream copy, metadata, rollback and cleanup')
} finally {
  if (proc && proc.exitCode===null) {proc.kill();await once(proc,'exit')}
  fs.rmSync(dir,{recursive:true,force:true})
}
