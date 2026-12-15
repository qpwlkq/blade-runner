import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const temp=fs.mkdtempSync('tests/content-')
try{
 for(const name of ['library.mjs','new.mjs','package.json'])fs.copyFileSync(name,temp+'/'+name)
 const {generateSite,localPreview,saveEntry,list}=await import('../'+temp+'/library.mjs')
 const file=temp+'/content/my-tool/index.md'
 const site=()=>fs.readFileSync(temp+'/public/writing.js','utf8')
 const published=()=>JSON.parse(site().replace('window.WRITING = ','').trim().slice(0,-1))
 const create=(...args)=>execFileSync(process.execPath,['new.mjs',...args],{cwd:temp,encoding:'utf8',stdio:'pipe'})
 assert.match(create('both','分享色卡','my-tool'),/my-tool/)
 const draft=fs.readFileSync(file,'utf8')
 for(const field of ['url','articleTitle','repo','category','cover','description'])assert.ok(draft.includes(field+':'))
 assert.throws(()=>create('both','分享色卡','my-tool'))
 assert.equal(fs.readFileSync(file,'utf8'),draft)
 assert.deepEqual(published(),[])
 assert.ok(localPreview().includes('分享色卡'))
 fs.copyFileSync('content/shise/cover.webp',temp+'/content/my-tool/shot.webp')
 const original=list()[0]
 fs.writeFileSync(file,draft.replace('draft: true','draft: false\ncustom: keep-me').replace('articleTitle: ""','articleTitle: 为什么要分享颜色')+'## 拾色\n\n这是**粗体**。\n\n![试用界面](shot.webp)\n\n<script>bad()</script>\n')
 assert.equal(generateSite(),1)
 const content=published()[0]
 assert.equal(content.articleTitle,'为什么要分享颜色')
 assert.match(content.html,/<strong>粗体<\/strong>/)
 assert.match(content.html,/&lt;script&gt;/)
 assert.match(content.html,/note-images\//)
 assert.equal(fs.readdirSync(temp+'/public/note-images').length,1)
 assert.throws(()=>saveEntry(original),/别处有改动/)
 const rec=list()[0]
 saveEntry({...rec,url:'https://example.com/tool'})
 assert.match(fs.readFileSync(file,'utf8'),/custom: keep-me/)
 const note=saveEntry({type:'post',title:'更新啦',body:'测试',related:'my-tool'},'update').entry
 assert.equal(published().find(a=>a.slug==='update').related,'my-tool')
 const tool=list().find(e=>e.slug==='my-tool')
 assert.throws(()=>saveEntry({...tool,draft:true}),/请先发布作品/)
 assert.equal(published().length,2)
 saveEntry({...note,draft:true})
 saveEntry({...tool,draft:true})
 assert.deepEqual(published(),[])
 assert.equal(fs.readdirSync(temp+'/public/note-images').length,0)
 assert.ok(localPreview().includes('更新啦'))
 const bytes=fs.readFileSync('content/shise/cover.webp')
 const coverData='data:image/webp;base64,'+bytes.toString('base64')
 const app={title:'测试',type:'work',cover:'cover-00b5ab004d22.webp',coverData}
 assert.throws(()=>saveEntry({...app,coverData:'data:image/webp;base64,aGVsbG8='},'fail'),/封面/)
 assert.throws(()=>saveEntry({...app,body:'![坏图](missing.jpg)'},'fail'),/找不到本地文件/)
 assert.ok(!fs.existsSync(temp+'/content/fail'))
 saveEntry(app,'covered')
 assert.ok(fs.readFileSync(temp+'/content/covered/'+app.cover).equals(bytes))
 assert.ok(published()[0].cover.startsWith('note-images/'))
 assert.match(create('我的第一篇文章'),/已建草稿/)
 assert.equal(published().length,1)
 const image={name:'image-d119add0bf11.webp',data:coverData}
 const inline={title:'图文测试',type:'post',body:'**保留的正文**\n\n![图一]('+image.name+')\n\n![图二](missing.webp)',images:[image]}
 assert.throws(()=>saveEntry(inline,'inline'),/找不到本地文件/)
 assert.equal(fs.existsSync(temp+'/content/inline'),false)
 assert.throws(()=>saveEntry({...inline,images:[{...image,name:'../other.webp'}]},'inline'),/插图/)
 const saved=saveEntry({...inline,draft:true,cover:'missing.webp'},'inline').entry
 const preview=JSON.parse(localPreview().slice('window.WRITING = '.length,-2)).find(item=>item.slug==='inline')
 assert.match(preview.html,/<strong>保留的正文<\/strong>/)
 assert.match(preview.html,/data:image\/webp;base64,/)
 assert.match(preview.html,/草稿缺图/)
 assert.match(preview.html,/草稿封面未找到/)
 assert.ok(!site().includes('图文测试'))
 assert.ok(fs.readFileSync(temp+'/content/inline/'+image.name).equals(bytes))
 assert.throws(()=>saveEntry({...saved,draft:false}),/找不到本地文件/)
 saveEntry({...saved,draft:false,cover:'',body:saved.body.split('![图二]')[0]})
 assert.match(published().find(e=>e.slug==='inline').html,/note-images\//)
 console.log('Passed CLI, drafts, Markdown, related notes, revision, images, rollback, cleanup.')
}finally{fs.rmSync(temp,{recursive:true,force:true})}
