import {readFileSync}from'node:fs'
import{makers,snapshot}from'./catalog.js'
const order=Object.keys(makers)
function source(code,date) {
 const [y,m,d]=date.split('-')
 const day=+d,month='january february march april may june july august september october november december'.split(' ')[m-1]
 if(code.startsWith('https://'))return code
 const key=code.split(':')[0], suffix=code.slice(key.length+1)
 const log={
  oa:'https://developers.openai.com/api/docs/changelog/',
  om:'https://help.openai.com/en/articles/9624314-model-release-notes',
  ant:'https://platform.claude.com/docs/en/release-notes/overview#'+month+'-'+day+'-'+y,
  ds:'https://api-docs.deepseek.com/updates/#date-'+date,
  g:'https://ai.google.dev/gemini-api/docs/changelog#'+m+'-'+d+'-'+(y==='2024'&&m!=='12'?'24':y),
  q:'https://www.alibabacloud.com/help/zh/model-studio/newly-released-models',
  z:'https://docs.z.ai/release-notes/new-released#'+date,
  k:'https://www.kimi.com/en/blog/',
  x:'https://docs.x.ai/developers/release-notes',
  mm:'https://platform.minimax.io/docs/release-notes/models#'+month.slice(0,3)+'-'+day+'-'+y,
  mi:'https://docs.mistral.ai/resources/release-notes#'+month+'-'+y
 }
 const paths={mil:'https://docs.mistral.ai/resources/release-notes/'+date+'-'+suffix,o:'https://openai.com/index/'+suffix+'/',a:'https://www.anthropic.com/news/'+suffix,ac:'https://www.anthropic.com/'+suffix,p:'https://arxiv.org/abs/'+suffix,gh:'https://github.com/'+suffix,hf:'https://huggingface.co/'+suffix,g:'https://blog.google/'+suffix+'/',q:'https://qwenlm.github.io/blog/'+suffix+'/',z:'https://z.ai/blog/'+suffix,k:'https://www.kimi.com/en/blog/'+suffix,x:'https://spacexsi.com/news/'+suffix,mi:'https://mistral.ai/news/'+suffix}
 if(suffix?paths[key]:log[key])return suffix?paths[key]:log[key]
 throw Error(code)
}
const ids=new Set(),events=[]
for(const org of order) {
 const file=new URL('./data/'+org+'.txt',import.meta.url)
 for(let row of readFileSync(file,'utf8').split(/\r?\n/)){
  if(!row.trim()||row.startsWith('#'))continue
  const [id,raw,name,line,kind,tag,lead,body,code,alias,extra]=row.split('|')
  const fields=[id,raw,name,line,kind,tag,lead,body,code]
  if(extra!==undefined||fields.some(v=>!v?.trim()||/^[=+@-]|[<>]/.test(v.trim()))||
    ids.has(id)||!/^[a-z0-9-]+$/.test(id)||!/^\d{8}$/.test(raw)){
   throw Error('请检查发布记录 '+org+' / '+id)
  }
  const date=raw.replace(/(\d{4})(\d\d)(\d\d)/,'$1-$2-$3')
  if(new Date(date).toISOString().slice(0,10)!==date||date>snapshot)throw Error(date)
  const url=source(code,date)
  if(new URL(url).protocol!=='https:'||/\s/.test(url))throw Error('资料网址无效 '+id)
  ids.add(id)
  events.push({id,date,org,name,line,kind,tag,lead,body,url,...alias?{alias}:{}})
 }
}
events.sort((a,b)=>a.date.localeCompare(b.date))
export {events}
