import {goMoves,goNotation,cols,chessMoves,chessState} from './records.js'
import {$,$$,icon,btn,chime,cap,reduced} from './common.js'
import {pad} from './history.js'

const pieces={
 p:'M9.2 10a4.6 4.6 0 1 1 5.6 0l1.9 3.4h-9.4ZM9 13.4H15Q15 17 19 19v2H5v-2q4-2 4-5.6Z',
 r:'M5 3h3v3h2.5V3h3V6H16V3h3v5l-2.7 2.8.8 6.2L19 19v2H5v-2l1.9-2 .8-6.2L5 8ZM6.5 17h11M7.5 10h9',
 n:'M4.2 13.5 9 6.1 8.7 2l3.8 2.1C17.6 5.7 19 11 18 17l1.9 2v2H4.5v-2L6 17c2.25-2.25 6.2-2.7 6.3-6.7L9.5 13l-3.8 2ZM8.9 8.8h.9M6 17h12',
 b:'M9 14.5C4 10.5 8 7 12 2.8c4.4 4.1 8 8 3 11.7l1.6 2.5L20 19v2H4v-2l3.4-2.1ZM9 14.5h6M9 7.3l3.2 3.2M7 17h10',
 k:'M12 1.5v5.8M9.7 4h4.6M12 9C6.2 3.3-.6 10.1 6.9 16.6L5.5 19v2h13v-2l-1.4-2.4C24.6 10.1 17.8 3.3 12 9ZM7 16.4q5-1.9 10 0M5.5 19h13M12 9v4',
 q:'M3 6 8 11l4-7 4 7 5-5-3.8 10.2L19 19v2H5v-2l1.8-2.8ZM6.8 16.2q5.2-1.8 10.4 0M5 19h14M3 4a1.1 1.1 0 1 1 0 2.2A1.1 1.1 0 1 1 3 4ZM12 2a1.1 1.1 0 1 1 0 2.2A1.1 1.1 0 1 1 12 2ZM21 4a1.1 1.1 0 1 1 0 2.2A1.1 1.1 0 1 1 21 4Z'
}
const pieceName={p:'兵',k:'王',q:'后',r:'车',b:'象',n:'马'}
function chessDraw(i){
 const state=chessState(i),last=chessMoves[i-1]||[],squares=[],men=[]
 for(let row=0;row<8;row++)for(let c=0;c<8;c++){
  const x=14+30*c,y=2+30*row,key=cols[c]+(8-row)
  squares.push(`<rect x="${x}" y="${y}" width="30" height="30" fill="${key===last[1]?'#ffac58':key===last[0]?'#f6cf8e':(row+c)%2?'#7b9185':'#e3e4cf'}"/>`)
  if(!c)squares.push(`<text x="6" y="${y+18}">${8-row}</text>`)
  if(row===7)squares.push(`<text x="${x+15}" y="253">${cols[c]}</text>`)
  const z=state[key]
  if(!z)continue
  const dark=z===z.toLowerCase()
  men.push(`<path d="${pieces[z.toLowerCase()]}" transform="translate(${x+1.4} ${y+1.5}) scale(1.135)" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" stroke="#122322" fill="${dark?'#21302d':'#fffdf0'}"/>`)
 }
 return squares.join('')+men.join('')
}
function goDraw(i){
 let svg='<rect x="4" y="4" width="248" height="248" rx="2" fill="#dbb475"/>'
 for(let j=0;j<19;j++){
  const a=11+j*13
  svg+=`<path stroke="#644f34" stroke-width=".78" d="M${a} 11v234M11 ${a}h234"/>`
 }
 for(let x of [50,128,206])for(let y of [50,128,206])svg+=`<circle fill="#382819" cx="${x}" cy="${y}" r="1.91"/>`
 for(const [j,m] of goMoves.slice(0,i).entries()){
  const x=11+m.x*13,y=11+m.y*13
  svg+=`<circle cx="${x}" cy="${y}" r="6.06" fill="${m.black?'#201c14':'#fffce7'}" stroke="#241f17" stroke-width=".6"/>`
  if(j===i-1)svg+=`<circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="${m.black?'#ff9e4e':'#d54518'}" stroke-width="2"/>`
 }
 return svg
}
function chessInfo(i){
 const move=chessMoves[i-1]
 if(!move)return ['开局','深蓝执白，卡斯帕罗夫执黑。']
 const role=chessState(i)[move[1]].toLowerCase()
 const special={14:'黑兵向前，威胁 g5 的白马。',15:'白马从 g5 跳到 e6，吃掉黑兵。',17:'白方王车易位，黑王仍在中央。',18:'黑兵吃掉了 e6 的白马。',19:'白象从 d3 来到 g6，将军。',35:'白车攻入 e7，吃掉黑后。',37:'白兵进到 c4，黑方认输。'}
 return [`第 ${Math.ceil(i/2)} 回合 · ${i%2?'白':'黑'}方`,special[i]||`${i%2?'深蓝':'卡斯帕罗夫'}走${pieceName[role]}，${move[0]} → ${move[1]}。`]
}
function goInfo(i){
 if(i===0)return ['开局','AlphaGo 执黑，李世石执白。']
 return [`第 ${i} 手 · ${i%2?'黑':'白'}棋`,i===37?'黑棋落在 P10，离右边线五路。':`${i%2?'AlphaGo':'李世石'}落在 ${goNotation(goMoves[i-1])}。`]
}
const replayData={
 'deep-blue':{title:'纽约 · 第六局',date:'1997.05.11',cue:15,source:'Rama Chess · 第六局棋谱',url:'https://ramachess.com/articles/kasparov-vs-deep-blue-1997-game-6/',label:'回到弃马'},
 alphago:{title:'首尔 · 第二局',date:'2016.03.10',cue:37,source:'CWI · 对局棋谱档案',url:'https://homepages.cwi.nl/~aeb/go/games/games/AlphaGo/',label:'第 37 手'}
}
export function boardSlot(e){
 const t=replayData[e.id]
 if(!t)return ''
 return `<figure class="replayBox">
  <figcaption><span>${t.title}</span><time>${t.date}</time></figcaption>
  <div class="chessGame"><svg viewBox="0 0 256 256" class="match" role="img"></svg></div>
  <div class="matchNumbers"><span class="matchTitle"></span><span class="matchCount"></span></div>
  <div class="matchLine"></div>
  <div class="matchTrack" aria-hidden="true"><i></i></div>
  <div class="matchNav">
   ${btn('上一步','chevron-left','data-dir="-1"')}
   <button id="replayGame" title="从开局回放"></button>
   ${btn('下一步','chevron-right','data-dir="1"')}
   <button id="cue">${t.label}</button>
  </div>
 </figure>`
}
export function boardSource(e){
 const t=replayData[e.id]
 return t?`<a class="source extra" target="_blank" rel="noopener noreferrer" href="${t.url}"><span>${t.source}</span>${icon('arrow-up-right')}</a>`:''
}
export function bindBoard(e){
 const t=replayData[e.id]
 if(!t)return
 const g=e.id==='alphago',game=$('.match'),play=$('#replayGame'),dirs=$$('[data-dir]'),len=g?goMoves.length:chessMoves.length
 let i=t.cue,playing=false,timer=null,first=true
 function draw(){
  const [title,msg]=g?goInfo(i):chessInfo(i)
  game.innerHTML=g?goDraw(i):chessDraw(i)
  game.setAttribute('aria-label',t.title+'。'+title+'。'+msg)
  $('.matchTitle').textContent=title;$('.matchLine').textContent=msg
  $('.matchCount').textContent=pad(i)+' / '+len
  $('.matchTrack i').style.width=(100*i/len)+'%'
  dirs[0].disabled=i===0;dirs[1].disabled=i===len
  if(i>=len)playing=false
  play.innerHTML=playing?icon('player-pause')+'暂停':icon('player-play')+(i===len||first?'回放':i===0?'播放':'继续')
  play.title=playing?'暂停':i===len||first?'从开局回放':'继续播放'
  play.setAttribute('aria-pressed',String(playing))
 }
 function schedule(){
  clearTimeout(timer);timer=null
  if(playing)timer=setTimeout(()=>{
   if(!game.isConnected||!game.closest('dialog[open]')){playing=false;return}
   if(!document.hidden){i++;draw();chime('key')}
   schedule()
  },i===t.cue?1540:760)
 }
 function seek(k,cue=false){
  playing=false;first=cue;i=cap(k,0,len);chime('key');schedule();draw()
 }
 play.onclick=()=>{
  if(first||i===len)i=0
  first=false;playing=!playing;draw();schedule()
 }
 for(const b of dirs)b.onclick=()=>seek(i+Number(b.dataset.dir))
 $('#cue').onclick=()=>seek(t.cue,true)
 draw()
 return ()=>{playing=false;clearTimeout(timer)}
}
