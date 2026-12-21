// Imported HTML often sizes its canvas once in the first inline script.
// The outer layout may still be hidden (a tab switch or an incoming transition).
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-webgl']})
const base='https://site.test/blade-runner/'
const file='piece-111111111111111111111111.js'
const entry={slug:'measured',kind:'html',title:'尺寸探针',draft:false,file}
const script='<body><script>document.body.innerHTML="<output>"+[innerWidth,innerHeight]+"</output>"</script>'
const files=new Map(['index.html','lab/index.html','scene/site.js','writing.js','films.js'].map(name=>[name,readFileSync('public/'+name)]))
files.set('lab/catalog.js','window.Experiments = '+JSON.stringify([entry])+';')
files.set('lab/'+file,'window.LabSources.set('+JSON.stringify(file)+','+JSON.stringify(script)+')')
try{
 for(const standalone of [false,true]){
  const page=await browser.newPage({viewport:{width:1360,height:810},reducedMotion:'reduce'})
  page.setDefaultTimeout(6000)
  await page.route('**/*',r=>{
    const name=new URL(r.request().url()).pathname.slice('/blade-runner/'.length)||'index.html'
    const data=files.get(name)
    return data?r.fulfill({contentType:name.endsWith('.html')?'text/html':'application/javascript',body:data}):r.abort()
  })
  const prefix=standalone?'#':'#lab/'
  await page.goto(base+(standalone?'lab/index.html':'')+prefix+'catalog')
  await page.locator('#directory-list').waitFor()
  const history=await page.evaluate(()=>window.history.length)
  const hidden=await page.addStyleTag({content:'.lab-pane.mode-html{display:none!important}'})
  await page.locator('#directory-list a[href="'+prefix+'measured"]').click()
  const iframe=page.locator('#lab-stage iframe')
  await iframe.waitFor({state:'attached'})
  assert.equal(await iframe.getAttribute('sandbox'),'allow-scripts')
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  assert.equal(await iframe.getAttribute('srcdoc'),null,'a hidden frame must not run an experiment')
  await hidden.evaluate(el=>el.remove())
  const output=iframe.contentFrame().locator('output')
  const measured=(await output.textContent()).split(',').map(Number)
  const box=await iframe.boundingBox()
  assert.ok(Math.abs(measured[0]-box.width)<2&&Math.abs(measured[1]-box.height)<2,'initial size '+measured)
  assert.equal(await page.evaluate(()=>window.history.length),history+1,'no extra iframe history entry')
  await page.goBack()
  await page.locator('#directory-list').waitFor()
  console.log('Measured sandbox before first script',standalone?'standalone':'main',measured)
  await page.close()
 }
}finally{await browser.close()}
