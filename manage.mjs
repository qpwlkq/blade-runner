/*
 * Local authoring only. Publish public/, never this server or the editor.
 * Requires Node 20+. The video importer additionally uses ffmpeg and ffprobe.
 */
import http from 'node:http'
import {experiments,previewAsset,saveExperiment} from './experiments.mjs'
import {ContentError,list,localPreview,saveEntry} from './library.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {pipeline} from 'node:stream/promises'

const base = path.dirname(fileURLToPath(import.meta.url))
const site = path.join(base, 'public')
const catalog = path.join(site, 'films.js')
const media = path.join(site, 'films')
const token = randomBytes(32).toString('hex')
const loopback = '127.0.0.1'
const maxSize = 95 * 1024 * 1024
const jobs = new Set()
let authority, origin
process.env.PATH = [process.env.PATH, '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin'].filter(Boolean).join(':')

class Problem extends Error {
  constructor(message, status = 400) {super(message); this.status = status}
}
function send(res, status, value) {
  if (res.destroyed || res.writableEnded) return
  if (res.headersSent) return res.destroy()
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'})
  res.end(JSON.stringify(value))
}

async function staticContent(req, res, location) {
  if(location==='/publish.js'||location==='/publish.css'){
    const file=path.join(base,location.slice(1))
    if(fs.realpathSync(file)!==file)throw new Problem('无法读取项目以外的文件。',403)
    const data=fs.readFileSync(file)
    res.writeHead(200,{'Content-Type':(location.endsWith('.js')?'text/javascript':'text/css')+'; charset=utf-8'})
    return res.end(data)
  }
  if(location==='/api/experiments')return send(res,200,{entries:experiments()})
  if(location==='/site/directory.html'){
    const {directoryHTML,readFeed}=await import('./scripts/directory.mjs')
    const html=directoryHTML({
      writing:readFeed('writing',localPreview()),films:readFeed('films',fs.readFileSync(catalog,'utf8')),
      labs:readFeed('labs',previewAsset('catalog.js'))
    },{preview:true})
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
    return res.end(html)
  }
  if(/^\/site\/lab\/(?:catalog\.js|piece-[a-f0-9]{24}\.js|cover-[a-f0-9]{24}\.(?:webp|jpg))$/.test(location)){
    const data=previewAsset(path.basename(location))
    res.writeHead(200,{'Content-Type':location.endsWith('.js')?'text/javascript; charset=utf-8':location.endsWith('.jpg')?'image/jpeg':'image/webp'})
    return res.end(data)
  }
  if(location==='/site/writing.js'){
    const script=localPreview()
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'})
    return res.end(script)
  }
  if(location==='/api/entries')return send(res,200,{entries:list()})
  if (location === '/'||location==='/video'||location==='/experiments') {
    const html = fs.readFileSync(path.join(base,location==='/'?'studio.html':location==='/experiments'?'experiment.html':'editor.html'),'utf8').replaceAll('__TOKEN__',token)
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'})
    return res.end(html)
  }
  if (location === '/site'||location==='/release') {
    res.writeHead(302, {Location:location+'/'})
    return res.end()
  }
  // /site/ injects drafts above. /release/ reads the files generated for visitors.
  const safe = /^\/(?:site|release)\/(?:index\.html|directory\.html|scene\/(?:site\.js|[a-z-]+\.webp)|lab\/(?:index\.html|catalog\.js|piece-[a-f0-9]{24}\.js|cover-[a-f0-9]{24}\.(?:webp|jpg))|writing\.js|note-images\/[a-f0-9]{20}\.(?:png|jpe?g|webp|gif|avif)|films\.js|apps\/[a-zA-Z0-9_-]+\/(?:index\.html|cover\.webp)|films\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|webp|png|mp4))?$/
  if (!safe.test(location)) throw new Problem('找不到文件。',404)
  const name=location.slice(location.indexOf('/',1)+1)||'index.html'
  const file = path.join(site,name)
  if (fs.realpathSync(file) !== file) throw new Problem('无法读取站点目录以外的文件。',403)
  const info = fs.statSync(file)
  if (!info.isFile()) throw new Problem('找不到文件。',404)
  const size = info.size
  const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mp4':'video/mp4','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.gif':'image/gif','.avif':'image/avif'}
  const headers = {'Content-Type': types[path.extname(name)], 'Accept-Ranges':'bytes'}
  let start = 0, end = size-1
  if (req.headers.range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
    if (match?.[1]) {
      start = Number(match[1])
      if (match[2]) end = Math.min(end,Number(match[2]))
    } else if (match?.[2]) start = Math.max(0,size-Number(match[2]))
    else start = size
    if (start > end) {
      res.writeHead(416, {'Content-Range':'bytes */'+size})
      return res.end()
    }
    headers['Content-Range'] = 'bytes '+start+'-'+end+'/'+size
  }
  headers['Content-Length'] = end-start+1
  res.writeHead(req.headers.range ? 206 : 200, headers)
  if (req.method === 'HEAD' || !size) return res.end()
  return pipeline(fs.createReadStream(file,{start,end}),res)
}

// Only local, self-contained movie containers. No playlists, URLs or shell evaluation.
const inputs = ['-protocol_whitelist','file','-format_whitelist','mov,mp4,m4a,3gp,3g2,mj2,matroska,webm']
function run(tool, args, signal) {
  signal.throwIfAborted()
  return new Promise((resolve,reject) => {
    const child = spawn(tool,['-hide_banner','-v','error',...args],{stdio:['ignore',tool==='ffprobe'?'pipe':'ignore','ignore'],signal,killSignal:'SIGKILL'})
    let text = ''
    child.stdout?.setEncoding('utf8').on('data',chunk => { text += chunk })
    child.once('error', e => reject(e.code === 'ENOENT' ? new Problem('找不到 '+tool+'。请先安装 FFmpeg，再重启新增作品工具。',500) : e))
    child.once('close', code => code === 0 ? resolve(text) : reject(new Problem(tool==='ffprobe'?'无法读取影片。请确认它是完整的 MP4、MOV、M4V、WebM 或 MKV 文件。':'影片处理失败。请检查磁盘空间，或换用 H.264 编码的 MP4 文件。',422)))
  })
}

async function probe(file, signal) {
  const data = JSON.parse(await run('ffprobe',[...inputs,'-show_entries',
    'format=duration:stream=index,width,height,codec_type,codec_name,pix_fmt:stream_disposition=attached_pic:stream_side_data=rotation',
    '-of','json',file],signal))
  const video = data.streams?.find(s=>s.codec_type==='video' && !s.disposition?.attached_pic)
  const audio = data.streams?.find(s=>s.codec_type==='audio')
  const duration = Number(data.format?.duration)
  if (!video?.width || !video.height || !Number.isFinite(duration) || duration<=0)
    throw new Problem('未找到可播放的视频轨道，或无法确认影片时长。',422)
  const rotation = video.side_data_list?.find(s=>s.rotation!=null)?.rotation || 0
  const rotated = Math.abs(rotation)%180===90
  const width = rotated ? video.height : video.width
  const height = rotated ? video.width : video.height
  const details = {duration,width,height}
  const compatible = video.codec_name==='h264' && video.pix_fmt==='yuv420p' && (!audio||audio.codec_name==='aac')
  return {video,audio,details,compatible}
}

async function prepare(dir, position, signal) {
  const source = path.join(dir,'input'), mp4 = path.join(dir,'video.mp4'), jpg = path.join(dir,'cover.jpg')
  const {video,audio,details,compatible} = await probe(source,signal)
  const command = ['-nostdin','-y',...inputs,'-i',source,'-map','0:'+video.index,'-map','0:a:0?','-map_metadata','-1','-map_chapters','-1']
  const convert = async encode => {
    let options = ['-c','copy']
    if (encode) {
      const available = Math.floor(maxSize*8*0.90/1000/(details.duration+2)) - (audio?128:0)
      const rate = Math.min(20000,Math.max(100,available))
      const scale = "scale=w='min(iw,1920)':h='min(ih,1080)':force_original_aspect_ratio=decrease:force_divisible_by=2"
      options = ['-vf',scale,'-c:v','libx264','-preset','veryfast','-crf','18','-maxrate',rate+'k','-bufsize',(2*rate)+'k',
        '-pix_fmt','yuv420p','-c:a','aac','-ac','2','-b:a','128k']
    }
    await run('ffmpeg',[...command,...options,'-movflags','+faststart',mp4],signal)
    return fs.statSync(mp4).size
  }
  let converted = !compatible || fs.statSync(source).size>=maxSize
  let bytes = await convert(converted)
  if (!converted && bytes>=maxSize) {
    converted = true
    bytes = await convert(true)
  }
  if (bytes>=maxSize) throw new Problem('播放版处理后仍超过 95 MiB。请缩短片长或改用较小的视频。',422)
  const result = await probe(mp4,signal)
  const seconds = Math.min(position,Math.max(0,result.details.duration-.08))
  const grab = async time => {
    await run('ffmpeg',['-nostdin','-y',...inputs,'-ss',String(time),'-i',mp4,'-frames:v','1','-an','-vf',
      "scale=w='min(iw,1600)':h='min(ih,1600)':force_original_aspect_ratio=decrease",'-q:v','2',jpg],signal)
    return fs.existsSync(jpg) && fs.statSync(jpg).size>0
  }
  if (!await grab(seconds) && !await grab(0)) throw new Problem('没有读到封面帧。请换一个视频。',422)
  return {converted,bytes,details:result.details,mp4,jpg}
}

function readList() {
  // Parse data as JSON only. A malformed catalog must never be overwritten.
  try {
    const raw = fs.readFileSync(catalog,'utf8')
    const list = JSON.parse(/^\s*window\.FILMS\s*=\s*(\[[\s\S]*\])\s*;?\s*$/.exec(raw)[1])
    if (Array.isArray(list) && list.every(x => typeof x?.id==='string')) return list
  } catch {}
  throw new Problem('作品目录 public/films.js 无法读取，已保留原文件。请检查作品目录。',409)
}

// The short lock also covers two editor windows started as separate processes.
// Link new media without replacing anything. Rename the index last, all on the same volume.
function save(dir, prepared, title, description) {
  const lock = path.join(base,'.films.lock')
  let fd
  const added = []
  try {
    try { fd = fs.openSync(lock,'wx') } catch(e) {
      if (e.code==='EEXIST') throw new Problem('另一个窗口正在更新目录，请稍后再试。',409)
      throw e
    }
    const list = readList()
    const id = 'film-'+randomBytes(8).toString('hex')
    if (list.some(x=>x.id===id)) throw new Problem('作品编号冲突，请重新添加。',409)
    const item = {id,title,description,src:'films/'+id+'.mp4',poster:'films/'+id+'.jpg',...prepared.details}
    const next = path.join(dir,'films.js')
    fs.writeFileSync(next,'window.FILMS = '+JSON.stringify([item,...list],null,2).replaceAll('<','\\u003c')+';\n','utf8')
    fs.mkdirSync(media,{recursive:true})
    if (fs.realpathSync(media)!==media) throw new Problem('请使用站点内的影片目录。',409)
    for (const [source,target] of [[prepared.mp4,item.src],[prepared.jpg,item.poster]]) {
      const file = path.join(site,target)
      fs.linkSync(source,file)
      added.push(file)
    }
    fs.renameSync(next,catalog)
    return item
  } catch(e) {
    for (const file of added) fs.rmSync(file,{force:true})
    throw e
  } finally {
    if(fd!=null) {fs.closeSync(fd);fs.unlinkSync(lock)}
  }
}

function field(value,limit,name) {
  let text
  try { text = decodeURIComponent(value||'').trim() } catch { throw new Problem(name+'格式有误。') }
  if (Array.from(text).length > limit) throw new Problem(name+'最多填写 '+limit+' 个字。')
  return text
}
async function add(req,res) {
  const title = field(req.headers['x-title'],80,'作品名')
  const description = field(req.headers['x-description'],500,'简介')
  const position = Number(req.headers['x-poster']||0)
  if (!title) throw new Problem('请填写作品名。')
  if (!Number.isFinite(position)||position<0) throw new Problem('封面位置应为非负秒数。')
  const length = Number(req.headers['content-length'])
  if (!Number.isSafeInteger(length)||length<=0) throw new Problem('请选择一个非空视频文件。')
  if (jobs.size) throw new Problem('正在处理另一部影片，请等它完成后重试。',409)
  const disk = fs.statfsSync(base)
  if (disk.bavail*disk.bsize < length+maxSize) throw new Problem('磁盘空间不足，请先清理一些空间。',507)
  const dir = fs.mkdtempSync(path.join(base,'.upload-'))
  const job = new AbortController()
  jobs.add(job)
  res.once('close',()=>{if (!res.writableEnded) job.abort()})
  try {
    await pipeline(req,fs.createWriteStream(path.join(dir,'input'),{flags:'wx'}),{signal:job.signal})
    const prepared = await prepare(dir,position,job.signal)
    job.signal.throwIfAborted()
    const item = save(dir,prepared,title,description)
    send(res,201,{item,converted:prepared.converted,bytes:prepared.bytes})
  } finally {
    jobs.delete(job)
    fs.rmSync(dir,{recursive:true,force:true})
  }
}

const server = http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','SAMEORIGIN')
  try {
    const headers = req.headers
    if (headers.host !== authority || (headers.origin && headers.origin !== origin))
      throw new Problem('只允许从本机编辑器访问。',403)
    const location = req.url.split('?')[0]
    if(location==='/api/publish'){
      if(req.method!=='POST')throw new Problem('不支持此操作。',405)
      if(headers.origin!==origin||headers['x-token']!==token)throw new Problem('请刷新写作台后重试。',403)
      if(headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json')
        throw new Problem('请发送 JSON 请求。',415)
      const chunks=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>1024)throw new Problem('请求内容过长。',413)
        chunks.push(chunk)
      }
      let body
      try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{throw new Problem('请求内容无法读取。')}
      const {publication}=await import('./scripts/publication.mjs')
      const [status,value]=publication(body)
      return send(res,status,value)
    }
    const isLab=location==='/api/experiments'
    if(req.method==='POST'&&(location==='/api/entries'||isLab)){
      if(headers.origin!==origin||headers['x-token']!==token)throw new Problem('请刷新写作台后重试。',403)
      const chunks=[]
      let count=0
      for await(const chunk of req){
        count+=chunk.length
        if(count>12*1024*1024)throw new Problem(isLab?'实验内容过大，请选择更小的网页。':'本次保存超过 12 MiB，请分批插入图片，或把图片放在稿件旁边再引用。',413)
        chunks.push(chunk)
      }
      let body
      try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{throw new Problem('请求内容无法读取。')}
      if(!body||typeof body!=='object')throw new Problem('缺少稿件。')
      return send(res,200,isLab?saveExperiment(body):saveEntry(body))
    }
    if (req.method==='POST' && location==='/api/films') {
      if (headers.origin !== origin || headers['x-token'] !== token)
        throw new Problem('请刷新新增作品页面后重试。',403)
      return await add(req,res)
    }
    if (req.method!=='GET' && req.method!=='HEAD') throw new Problem('不支持此操作。',405)
    return await staticContent(req,res,location)
  } catch(e) {
    if (res.destroyed) return
    if (e instanceof ContentError) return send(res,400,{error:e.message})
    if (e instanceof Problem) return send(res,e.status,{error:e.message})
    if (e.code==='ENOENT') return send(res,404,{error:'找不到文件。请检查站点目录。'})
    if (e.code==='ENOSPC') return send(res,507,{error:'磁盘空间不足。'})
    send(res,500,{error:'无法保存作品，请检查站点目录、可写权限和磁盘空间。'})
  }
})
server.on('error',e=>{
  console.error(e.code==='EADDRINUSE'?'本机端口被占用，请更换端口重试。':'本机编辑器无法启动，请检查环境。')
  process.exitCode=1
})
server.listen(Number(process.env.PORT||0),loopback,()=>{
  authority = loopback+':'+server.address().port
  origin = 'http://'+authority
  console.log('写作台  '+origin+'/')
  console.log('仅在本机运行。按 Control + C 关闭。')
  if (process.argv.includes('--open') && process.platform==='darwin') {
    spawn('/usr/bin/open',[origin+(process.argv.includes('--lab')?'/experiments':'/')],{stdio:'ignore'}).on('error',()=>console.warn('请在浏览器中打开上方地址。'))
  }
})
for(const sig of ['SIGINT','SIGTERM']) process.once(sig,()=>{
  server.close()
  for (const job of jobs) job.abort()
  server.closeAllConnections()
})
