import {saveEntry,today} from './library.mjs'
const args=process.argv.slice(2)
const type=['post','work','both','experiment'].includes(args[0])?args.shift():'post'
const [name,slug]=args
if(!name){
 console.log('npm run new -- [post|work|both|experiment] "标题" [英文短名]')
 process.exitCode=1
}else if(type==='experiment'){
 try{
  const {saveExperiment}=await import('./experiments.mjs')
  const {entry}=saveExperiment({kind:'story',title:name,description:'',draft:true,years:[2035,2055],rounds:[{question:'',options:['','']}],endings:[{title:'',text:''},{title:'',text:''}]},slug)
  console.log('已建实验草稿　experiments/'+entry.slug+'/index.json')
  console.log('运行 npm run dev，进入「实验写作台」即可继续编辑。')
 }catch(e){console.error(e.message);process.exitCode=1}
}else {
 try{
  const {entry}=saveEntry({title:name,type,date:today(),draft:true,category:type==='both'?'开发手记':'',body:'',description:''},slug)
  console.log('已建草稿　content/'+entry.slug+'/index.md')
  console.log('本机预览　/site/#'+(type==='post'?'post/':'work/')+entry.slug)
  console.log('写完后把 draft 改为 false，再运行 npm run build。')
 }catch(e){console.error(e.message);process.exitCode=1}
}
