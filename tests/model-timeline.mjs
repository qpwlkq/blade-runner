import assert from'node:assert/strict'
import{events}from'../src/model-timeline/store.mjs'
globalThis.sourceData=events
globalThis.matchMedia=()=>({matches:false})
const {get,records,makers,groups,isMatch,rank,family,del,csvData}=await import('../src/model-timeline/core.js')
const {add,tick,fullSpan,period,windowOf,pack}=await import('../src/model-timeline/scale.js')
assert.equal(records[0].id,'gpt-1')
for(const org of Object.keys(makers))assert.ok(records.some(e=>e.org===org),org)
for(const e of records){
 assert.ok(e.lead.length>=8&&e.body.length>14&&e.name.trim()&&e.line&&e.tag)
 assert.ok(e.url.startsWith('https://')&&!e.url.includes(' '))
 assert.ok(e.date>=records[e.i-1]?.date||!e.i)
 assert.ok(Object.values(groups).flat().includes(e.kind),e.kind)
 assert.ok(isMatch(e,e.name))
 assert.equal(get(e.id),e)
 for(const v of [e.name,e.tag,e.body,e.lead,e.line]){
   assert.ok(!/[<>]/.test(v)&&!/^[=+@-]/.test(v),e.id)
 }
}
const query=q=>records.filter(e=>isMatch(e,q)).sort((a,b)=>rank(b,q)-rank(a,q)||b.t-a.t)
for(const [q,id]of Object.entries({'GPT-1':'gpt-1','gpt 6.1 sol':'gpt-61-sol','ＧＰＴ－６．１　Ｓｏｌ':'gpt-61-sol','Opus 4.6':'opus-46','claude opus 4.7':'opus-47','Claude Opus 4.8':'opus-48','DeepSeek R1':'r1','R1':'r1','DeepSeek-R1-0528':'r1-0528','gpt 6 astra':'gpt-6-astra','Gemini 4 Carbon':'gemini-4-carbon','Kimi K2.6':'kimi-k26'}))assert.equal(query(q)[0]?.id,id,q)
assert.ok(query('Sol').some(r=>r.id==='gpt-56-preview'))
assert.ok(query('2025-01-20').some(r=>r.id==='r1'))
assert.equal(query('不存在的编号123').length,0)
assert.deepEqual(family(get('opus-46')).filter(r=>r.t>get('opus-46').t&&r.t<get('opus-48').t).map(r=>r.id),['opus-47'])
for(const [a,b,n]of [['opus-46','opus-48',112],['opus-46','opus-47',70],['opus-47','opus-48',42],['r1','r1-zero',0],['r1','r1-0528',128],['gpt-6-sol','gpt-61-sol',7]])assert.equal(del(get(a),get(b)),n)
assert.equal(csvData(records).split('\r\n').length,records.length+2)
assert.equal(add(tick(2024,0,31),1),tick(2024,1,29))
let count=0
for(const months of[1,3,6,12,fullSpan]){
 const ranges=new Set()
 for(const e of records){
  const [lo,hi]=windowOf(period(e.t,months),months)
  assert.ok(lo<=e.t&&hi>e.t)
  ranges.add(lo)
 }
 for(const width of [185,240,310,420,520,720,903,1170]){
  let found=[]
  for(const a of ranges){
   const [,b]=windowOf(a,months)
   for(const org of Object.keys(makers)){
    const list=records.filter(e=>e.org===org&&a<=e.t&&e.t<b)
    if(!list.length)continue
    const placed=pack(list,list.at(-1),t=>(t-a+.5)*width/(b-a),width,width<560,s=>s.length*7)
    count++
    assert.ok(placed.some(c=>c.e===list.at(-1)))
    for(const cell of placed){
     assert.ok(cell.start>=-.51&&cell.start+cell.span<width+.51)
     assert.ok(!placed.some(c=>c!==cell&&c.row===cell.row&&c.start+1<cell.start+cell.span&&cell.start+1<c.start+c.span))
     found.push(...cell.a.map(e=>e.id))
    }
   }
  }
  assert.deepEqual(found.sort(),records.map(e=>e.id).sort())
 }
}
console.log(records.length+' 条记录，'+count+' 个时间窗口与排版组合的查询、覆盖和碰撞检查通过。')
