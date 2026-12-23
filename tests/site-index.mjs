// The public contract is a set of links, independent of order or display names.
import assert from 'node:assert/strict'
import {buildCatalog,readFeed} from '../src/catalog.js'
import {hostedLab,labURL} from '../src/hosted-labs.js'

// Only exact, first-party links can enter the hosted iframe branch.
const timeline='apps/model-timeline/index.html'
const calendar={kind:'link',url:'https://qpwlkq.github.io/blade-runner/'+timeline}
assert.equal(labURL(hostedLab(calendar)),'./'+timeline+'#timeline')
assert.equal(labURL(hostedLab(calendar),true),'../'+timeline+'#timeline')
for(const suffix of ['#other','?target=abc','/explore'])assert.equal(hostedLab({...calendar,url:calendar.url+suffix}),undefined)
assert.equal(hostedLab({...calendar,url:calendar.url.replace('qpwlkq.github.io','example.org')}),undefined)
const planet='apps/zaohai/index.html'
const sea={kind:'link',url:'https://qpwlkq.github.io/blade-runner/'+planet}
assert.equal(labURL(hostedLab(sea)),'./'+planet)
assert.equal(labURL(hostedLab(sea),true),'../'+planet)
assert.equal(hostedLab(sea).downloads,true)
assert.ok(!hostedLab({...calendar,downloads:true}).downloads)
for(const item of [{...sea,kind:'html'},{...sea,url:sea.url+'#other'},{...sea,url:sea.url+'?open=1'},
  {...sea,url:sea.url.replace('qpwlkq.github.io','example.org')}]){
 assert.equal(hostedLab(item),undefined)
}
const app='apps/ai-chronicle/index.html'
const local={kind:'link',url:'https://qpwlkq.github.io/blade-runner/'+app+'#metro'}
assert.equal(labURL(hostedLab(local)),'./'+app+'#metro')
assert.equal(labURL(hostedLab(local),true),'../'+app+'#metro')
for(const item of [{...local,kind:'html'},{...local,url:local.url+'/other'},{...local,url:local.url.replace('qpwlkq.github.io','example.org')}]){
 assert.equal(hostedLab(item),undefined)
}

const note={slug:'same',title:'原文',type:'both',date:'2026-01-02',articleTitle:'开发手记',description:'',html:'<p>一</p>'}
const film={id:'same',title:'电影',src:'films/sample.mp4',poster:'films/sample.jpg'}
const lab={slug:'same',kind:'html',title:'互动',file:'piece-111111111111111111111111.js'}
const old={writing:[note,{...note,slug:'moon',type:'post'}],films:[film],labs:[lab]}
const before=buildCatalog(old)
const after=buildCatalog({
 writing:[{...note,slug:'fresh',title:'新文章',type:'post',related:'same'},...old.writing,{...note,draft:true,slug:'hidden'}],
 films:[{...film,id:'fresh',title:'新片'},film],
 labs:[{...lab,slug:'fresh',title:'新网页'},lab,{...lab,draft:true,slug:'secret'}]
})
const links=c=>['experiments','works','posts'].flatMap(k=>c[k].map(item=>item.id))
assert.equal(new Set(links(after)).size,links(after).length)
for(const id of links(before))assert.equal(after.routes.get(id).title,before.routes.get(id).title,id)
for(const id of ['lab/same','work/same','film/same','post/same','post/moon','moon','lab/bench','print','tide','seed']){
 assert.ok(after.routes.has(id),'missing '+id)
}
assert.equal(after.routes.get('post/moon'),after.routes.get('moon'))
assert.equal(after.routes.get('post/same').title,'开发手记')
assert.equal(after.routes.get('work/same').title,'原文')
assert.equal(after.routes.get('post/fresh').project,'work/same')
assert.deepEqual(after.routes.get('work/same').articles.map(a=>a.id),['post/same','post/fresh'])
assert.ok(!links(after).some(id=>id.includes('hidden')||id.includes('secret')))
assert.deepEqual(buildCatalog({}).experiments.map(e=>e.id),['lab/bench'])
assert.equal(buildCatalog({labs:[{...lab,draft:true}]},{preview:true}).experiments.at(-1).draft,true)
for(const invalid of [{films:[film,film]},{labs:[lab,lab]},{writing:[note,note]},{labs:[{...lab,slug:'catalog'}]},
 {writing:[{...note,type:'post',related:'missing'}]},{labs:[{...lab,file:'../writing.js'}]}]){
 assert.throws(()=>buildCatalog(invalid))
}
const snippet='window.WRITING = '+JSON.stringify([note])+';'
assert.deepEqual(readFeed('writing',snippet),[note])
for(const s of [snippet+'alert(1)',snippet.replace('WRITING','FILMS'),'window.WRITING = {};','window.WRITING = [null];'])
 assert.throws(()=>readFeed('writing',s))
console.log('Stable routes, duplicate detection, draft exclusion, legacy links and feed parsing passed')
