import{qs,logo,signal,pad,fitCanvas,rng,font,mono,tau}from'./core.js'
export function stamp(host,e){
 host.innerHTML=`<figure class="print-stamp"><canvas aria-hidden="true"></canvas>${logo(e.org)}</figure><canvas class="stamp-date" aria-hidden="true"></canvas>`
 const g=fitCanvas(qs('figure canvas',host),360,236,2)
 const color=e.hue,paper='#fcfaf0',h=signal(e.id),rnd=rng(h)
 g.fillStyle=paper;g.fillRect(0,0,360,236)
 g.save();g.globalCompositeOperation='destination-out'
 for(let i=0;i<=24;i++)for(const j of[0,236]){
  g.beginPath();g.arc(i*15,j,4.1,0,tau);g.fill()
 }
 for(let i=0;i<=16;i++)for(const j of[0,360]){
  g.beginPath();g.arc(j,i*14.75,4.1,0,tau);g.fill()
 }
 g.restore()
 g.fillStyle=color;g.fillRect(11,11,338,214)
 g.strokeStyle=paper;g.lineWidth=.9;g.strokeRect(16,16,328,204)
 g.save();g.beginPath();g.rect(19,19,322,198);g.clip()
 g.translate(180,115)
 for(let i=0;i<84;i++){
  g.save()
  g.rotate((i-42)*.028+((h%100)-50)*.006)
  g.beginPath();g.ellipse(0,0,167+.36*i,42+i*.57,0,0,tau);g.lineWidth=.82;g.stroke();g.restore()
 }
 g.lineWidth=2;g.beginPath();g.arc(0,0,63,0,tau);g.fillStyle=color;g.fill();g.stroke()
 g.beginPath();g.arc(0,0,57,0,tau);g.fillStyle=paper;g.fill()
 g.restore()
 g.fillStyle=color
 for(const[z,y,w,t]of [[22,23,113,33],[248,180,91,36],[21,183,105,31],[271,23,66,33]])g.fillRect(z,y,w,t)
 g.fillStyle=paper;g.font='bold 23px '+font;g.textAlign='left';g.fillText(e.orgName.toUpperCase(),27,47,105)
 g.font='500 16px '+mono;g.fillText('NO. '+pad(e.i+1,3),28,204)
 g.font='bold 27px '+font;g.textAlign='right';g.fillText(e.year,332,207)
 g.font='500 16px '+mono;g.fillText('AI / '+pad(e.month),332,45)
 for(let i=0;i<12500;i++){
  g.fillStyle=i%3?'#fff2bf26':'#17100012'
  g.fillRect(rnd()*337+11,rnd()*214+11,1.1,1)
 }
 host.style.setProperty('--ink',color)
 const p=fitCanvas(qs('.stamp-date',host),205,140,2)
 p.translate(128,70);p.strokeStyle=p.fillStyle='#2e2e2a';p.lineWidth=2.3
 p.beginPath();p.arc(0,0,59,0,tau);p.stroke()
 p.lineWidth=1.1
 for(const a of[-1,1]){p.beginPath();p.arc(0,0,47,a>0?.35:Math.PI+.35,a>0?Math.PI-.35:tau-.35);p.stroke()}
 p.textAlign='center';p.textBaseline='middle';p.font='500 15px '+mono;p.fillText(e.date.replaceAll('-','.'),0,0)
 const bottom='MODEL ARCHIVE'
 for(const s of [-1,1]){
  const text=s===-1?'RELEASED':bottom
  p.font='500 12px '+mono;p.save()
  p.rotate(s<0?-(text.length-1)*.117:(text.length-1)*.106)
  for(const c of text){p.fillText(c,0,s*34);p.rotate((s<0?.234:-.212))}p.restore()
  p.beginPath();p.moveTo(-52,s*14);p.lineTo(52,s*14);p.stroke()
 }
 p.lineWidth=2
 for(let i=-2;i<3;i++){
  p.beginPath();p.moveTo(-132,i*10)
  for(let x=-132;x<=-63;x+=2)p.lineTo(x,i*10+Math.sin(x*.075)*3)
  p.stroke()
 }
}
