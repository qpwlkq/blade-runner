import fs from 'node:fs'
import {hostedLab} from '../src/hosted-labs.js'
import {safe} from '../src/authored.js'
import {buildCatalog,feeds,readFeed} from '../src/catalog.js'

export {readFeed}
export function publicFeeds(){
 return Object.fromEntries(Object.entries(feeds).map(([name,{file}])=>
  [name,readFeed(name,fs.readFileSync(new URL('../public/'+file,import.meta.url),'utf8'))]))
}

// This is a separate, script-free document. It never needs the immersive renderer.
export function directoryHTML(data,options){
 const {works,experiments,posts}=buildCatalog(data,options)
 const css=fs.readFileSync(new URL('../src/directory.css',import.meta.url),'utf8')
 const arrow='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg>'
 const groups=[
   ['works','作品','collection',works,w=>w.app&&!w.app.exhibition?'软件':w.film?'影片':'互动'],
   ['lab','实验','lab/catalog',experiments,e=>hostedLab(e)?'互动':({story:'故事',bench:'展台',html:'互动',link:'外链'})[e.kind]],
   ['journal','文章','journal',posts,p=>p.date]
 ]
 const jump=groups.map(([id,name])=>`<a href="#${id}">${name}</a>`).join('')
 const sections=groups.map(([id,name,route,items,meta])=>{
   const rows=items.map(item=>`<li><a data-entry href="./index.html#${safe(item.id)}"><span>${item.draft?'[草稿] ':''}${safe(item.title)}</span><small>${safe(meta(item))}</small></a></li>`)
   return `<section id="${id}" aria-labelledby="label-${id}">
<h2 id="label-${id}"><a href="./index.html#${route}">${name}<small>${String(items.length).padStart(2,'0')}</small>${arrow}</a></h2>
${items.length?'<ul>'+rows.join('\n')+'</ul>':'<p>第一篇文章还在写作中。</p>'}</section>`
 }).join('\n')
 return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#070709">
<title>全站目录 · Winston Qin</title>
<meta name="description" content="亮着的窗，Winston Qin 的作品、实验与文章。">
<link rel="icon" href="data:,">
<style>${css}</style>
</head>
<body id="top">
<header>
 <a class="signature" href="./index.html#home"><b aria-hidden="true"><i></i><i></i></b>Winston Qin</a>
 <a href="./index.html#about">关于我</a>
 <a href="./index.html#home">回首页 ${arrow}</a>
</header>
<main>
 <h1>全站目录</h1>
 <nav aria-label="跳至栏目">${jump}</nav>
 <div class="columns">${sections}</div>
</main>
<footer><a href="#top">回到顶部 ${arrow}</a></footer>
</body>
</html>
`
}
