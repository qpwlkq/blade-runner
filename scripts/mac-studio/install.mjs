import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const here = fileURLToPath(new URL('.',import.meta.url))
const root = fs.realpathSync(path.join(here,'../..'))
const name = '亮着的窗写作台'
const [option, folder, ...extra] = process.argv.slice(2)
if (process.platform !== 'darwin' || Number(process.versions.node.split('.')[0]) < 20)
  throw Error('此启动器需要 macOS 和 Node.js 20 或更高版本。')
if (extra.length || (option && (option !== '--destination' || !folder)))
  throw Error('可用参数为 --destination <应用目录>。')
const dir = folder ? path.resolve(folder) : path.join(os.homedir(),'Applications')
const target = path.join(dir,name+'.app')
if (fs.existsSync(target)) throw Error('请先退出写作台，把旧版应用移到废纸篓，再安装新版。')
fs.mkdirSync(dir,{recursive:true})
const temp = fs.mkdtempSync(path.join(dir,'.lit-windows-'))
const app = path.join(temp,name+'.app')
const contents = path.join(app,'Contents')
const bin = path.join(contents,'MacOS','Studio')
const resources = path.join(contents,'Resources')
const plist = path.join(contents,'Info.plist')
const run = (file,args) => execFileSync(file,args,{stdio:['ignore','ignore','inherit']})

try {
  fs.mkdirSync(path.dirname(bin),{recursive:true})
  fs.mkdirSync(resources)
  run('/usr/bin/xcrun',['clang','-framework','AppKit','-fobjc-arc','-O2','-Wall',
    '-mmacosx-version-min=12.0',path.join(here,'Studio.m'),'-o',bin])
  fs.writeFileSync(plist,JSON.stringify({
    CFBundleIdentifier:'io.github.qpwlkq.litwindows.studio',
    CFBundleName:name, CFBundleDisplayName:name, CFBundleExecutable:'Studio',
    CFBundleIconFile:'Window.icns', CFBundlePackageType:'APPL',
    CFBundleVersion:'1', CFBundleShortVersionString:'1.0',
    LSMinimumSystemVersion:'12.0', LSUIElement:true, LSApplicationCategoryType:'public.app-category.productivity',
    NSDocumentsFolderUsageDescription:'从文稿中的博客项目读取文章、保存草稿并发布你确认的变更。',
    StudioProject:root, StudioNode:process.execPath
  }))
  run('/usr/bin/plutil',['-convert','xml1',plist])

  const icons = path.join(temp,'Window.iconset')
  fs.mkdirSync(icons)
  for (const size of [16,32,128,256,512]) {
    for (const scale of [1,2]) {
      const output = 'icon_'+size+'x'+size+(scale===2?'@2x':'')+'.png'
      const n = String(size*scale)
      run('/usr/bin/sips',['-s','format','png','-z',n,n,path.join(here,'Window.svg'),'--out',path.join(icons,output)])
    }
  }
  run('/usr/bin/iconutil',['--convert','icns',icons,'--output',path.join(resources,'Window.icns')])
  run('/usr/bin/codesign',['--force','--sign','-',app])
  run('/usr/bin/codesign',['--verify','--strict',app])
  fs.renameSync(app,target)
  console.log(target)
} finally {
  fs.rmSync(temp,{recursive:true,force:true})
}
