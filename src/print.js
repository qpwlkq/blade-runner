// Courtyard study. Geometry is in plate coordinates, with a common light source.
let sheet=0
export function printScene(){
 let seed=83
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const fixed=n=>Math.round(n*10)/10
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const circle=(x,y,r,fill,edge='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+w+'"/>'
 const rect=(x,y,w,h,color,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'"/>'
 const path=(d,c,w=1,fill='none',attr='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" '+attr+'/>'
 const line=(x,y,X,Y,c,w=1)=>path('M'+x+' '+y+'L'+X+' '+Y,c,w)
 const group=(transform,elements,attr='')=>'<g transform="'+transform+'" '+attr+'>'+elements+'</g>'
 const at=(x,y,elements)=>group('translate('+x+' '+y+')',elements)
 const spin=(x,y,a,elements)=>group('rotate('+a+' '+x+' '+y+')',elements)
 const use=(name,x=0,y=0)=>'<use href="#'+name+'" x="'+x+'" y="'+y+'"/>'
 const grad=(name,palette,direction='x2="0" y2="1"')=>'<linearGradient id="'+name+'" '+direction+'>'+palette.map((c,i)=>'<stop offset="'+i/(palette.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
 const ink='#181e20',cream='#ffe9b5',steel='url(#chrome)',bronze='url(#bronze)',pine='var(--paint, #16534a)',black='#251c19'
 const steelrod=(d,w)=>path(d,ink,w+2)+path(d,'#9a9180',w)+at(-1,-1,path(d,'#fff1c7',Math.max(.8,w*.21)))
 const painted=(d,w)=>path(d,'#141b1b',w+2)+path(d,pine,w,'none','class="paint"')+at(0,w*.24,path(d,'#10151868',w*.31))+at(-w*.15,-w*.25,path(d,'#e3eed580',w*.1))
 const plate=(d)=>path(d,'#18201e',2,pine,'class="paint"')
 const bolt=(x,y,r)=>at(x,y,circle(1,2,r+1,'#171e21')+circle(0,0,r,steel,black)+path('M-2 1L2 -1','#4e473b',1.3))
 const leafShadow=(x,y,count)=>repeat(count,()=>{
   const t=random()*6.283,rr=random(),cx=fixed(x+rr*200*Math.sin(t)),cy=fixed(y+rr*125*Math.cos(t))
   return spin(cx,cy,fixed(-90+random()*170),'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+fixed(9+random()*38)+'" ry="'+fixed(4+random()*12)+'"/>')
 })
 const leaves=()=>repeat(30,()=>{
   const dx=fixed(-115+random()*225),dy=fixed(38+random()*247),dy2=fixed(dy*.62)
   return path('M0 0 Q'+fixed(dx*.2)+' -'+dy2+' '+dx+' -'+dy,'#444332',2.5)
     +group('translate('+dx+' -'+dy+') rotate('+fixed(dx*.57+random()*28-15)+') scale('+fixed(.5+random())+')',
       path('M0 0Q-39 -25 0 -86Q28 -47 0 0Z','none',0,['#26352a','#72672b','#414424','#96873e','#32472e'][Math.floor(random()*5)])+path('M0 0L0 -84L9 -43Z','none',0,'#d2b6695c'))
 })
 const spokes=repeat(36,i=>spin(0,0,i*10,line(i%2?10:-10,-1,0,-150,i%2?'#524d41':'#372d27',1.3)+line(0,-148,0,-138,'#c2b494',2.3)))
 const wheel=circle(0,0,160,'none','#201f1f',18)+circle(0,0,166,'none','#59503c',1)+circle(0,0,161,'none','#36302b',5)+
   '<circle fill="none" r="167" stroke="#c2a88244" stroke-width="2.5" stroke-dasharray="1.5 5"/>'+
   circle(0,0,154,'none','#aa997e',3)+circle(0,0,149,'none','#111a1b',3)+circle(0,0,151,'none',steel,3)+spokes+
   path('M96 114L85 99','#373028',4)+path('M95 112L90 105',cream,1)+circle(0,0,18,ink)+circle(0,0,15,steel)+circle(0,0,11,black)+circle(0,0,8,bronze)
 const frame=painted('M338 527L493 298M338 527L545 550',9)+painted('M493 300L770 286',16)+painted('M545 550L800 375',20)+
    painted('M545 550L481 256',19)+painted('M766 266L805 392',23)+
    path('M539 290L607 287M683 283L741 280M550 538L589 511M737 411L773 386','#cba963',1.9)+
    path('M555 299L585 297M730 290L744 289M561 547L584 531M734 423L771 397','#b79656',1.2)+
    path('M523 482L493 336','#fff6bcaa',1.3)+
    spin(778,311,-17,rect(767,302,21,42,bronze,9)+rect(771,305,13,35,'#623214',6)+path('M773 312L777 330L782 311',cream,1.8))+
    spin(568,296,-3,rect(549,288,6,16,bronze,1)+rect(557,288,2,16,bronze))
 const guard=(x,y,front)=>{
   const d=front?'M-154.69 93.98A181 181 0 0 1 145.96 -107.04':'M-171.3 58.46A181 181 0 1 1 179.49 -23.33'
   return at(x,y,line(0,0,front?-178:-178,12,'#45362a',4)+line(0,0,-157,-86,'#63513b',3)+painted(d,11)+path(d,'#e7cd8e',1.1)+rect(-181,2,7,20,steel,1))
 }
 const drivetrain=steelrod('M545 550L606 620',10)+rect(587,616,45,15,ink,3)+line(592,619,626,619,'#87745c',2)+
    plate('M333 495Q314 496 311 525Q309 549 334 556L543 599A51 51 0 1 0 536 498Z')+
    path('M330 502L534 505A46 46 0 0 1 583 579M328 547L534 590','#e4c684',1.5)+
    path('M324 536L524 577L521 553L323 522Z','none',0,'#0f14184a')+
    path('M353 529L478 547M359 513L481 523','#111d1c6b',3)+path('M353 527L478 545M359 511L481 521','#def7cf44',1.5)+
    circle(545,550,39,'#18221f66','#bdab7e',1.2)+circle(545,550,29,'none','#18221d',3)+circle(545,550,22,'#1c2223',steel,3)+
    steelrod('M545 550L483 478',10)+rect(460,470,43,15,ink,4)+line(465,473,500,473,'#b7a584',2)+bolt(483,478,5)+bolt(545,550,10)
 const rack=steelrod('M338 527L233 332M338 527L399 331',5)+path('M174 329H434L485 271','#272927',9)+
    path('M174 326H433L484 268','#b9a17e',2)+path('M189 321L254 306L376 307L427 321','#36312c',5)+
    path('M207 319L258 311H376L405 319Z',ink,3,'#755139')+rect(183,319,247,6,steel,2)+
    path('M322 313Q319 362 341 367Q382 368 405 326','#342821',5)+rect(168,322,11,26,'#50211a',3)+rect(168,325,5,15,'#de6235',1)
 const saddle=steelrod('M481 255L470 208',13)+spin(483,258,-12,rect(467,253,30,10,steel,2))+bolt(490,258,4)+
   path('M430 216L432 238L471 245L525 212','#191b1a',5)+repeat(6,i=>line(421,218+i*4,439,215+i*4,'#8a7661',2.5))+
   path('M402 198Q400 188 422 189Q453 189 477 199Q502 208 529 206Q539 209 534 219L418 218Q403 216 402 198Z',black,3,'url(#leather)')+
   path('M409 195Q430 188 472 201Q492 208 529 209','#c0804a',2)+repeat(5,i=>circle(417+i*10,211,1.8,'#deac67'))
 const front=painted('M805 393Q829 490 854 518Q869 534 886 527',15)+
   steelrod('M800 374L841 476',5)+spin(805,391,-17,rect(790,381,30,15,steel,2))+
   spin(765,266,-17,rect(750,257,30,10,steel,2)+rect(753,251,24,5,ink))+
   steelrod('M762 256L737 171L767 163Q780 163 779 181Q776 199 743 201L711 202',10)+
   steelrod('M767 164Q766 130 734 132L693 133',8)+
   spin(689,132,-3,rect(664,125,58,15,'url(#leather)',5)+rect(716,125,5,15,steel))+
   rect(673,193,57,17,'url(#leather)',6)+rect(721,193,7,17,steel,1)+
   path('M707 225L740 222L746 200','#211f1f',5)+path('M708 223L738 220','#d3b489',1.4)+
   path('M740 217C817 182 869 217 850 292Q846 315 798 353 M733 143C678 143 630 249 699 274L717 289',ink,2.8)+
   path('M724 257L672 276L631 292',ink,2.1)+
   line(768,169,764,148,ink,3)+path('M746 151A17 15 0 0 1 780 151Z',ink,2,bronze)+line(745,154,780,154,black,4)+circle(762,134,3,cream)+
   steelrod('M803 381L851 326',6)+
   at(851,321,path('M-20 -18Q-46 -10 -42 6Q-37 26 -11 24L19 20L19 -19Z',black,3,steel)+rect(13,-24,9,48,ink,3)+
   '<ellipse cx="22" cy="0" rx="8" ry="22" fill="#f8d693" stroke="#443e33" stroke-width="3"/>'+rect(20,-13,4,14,'#fff6d5',2))
 const tab=spin(257,554,26,rect(236,543,41,19,'#e6bf73',2)+rect(240,546,33,13,'#af6634')+line(243,549,269,549,'#f8b956',1.2)+line(243,552,269,552,'#f8b956',1.2))
 const bike=use('wheel',338,527)+use('wheel',886,527)+'<g style="opacity:var(--paper-card,1)">'+at(548,0,tab)+'</g>'+guard(338,527,false)+guard(886,527,true)+rack+saddle+front+frame+drivetrain+
   bolt(338,527,8)+bolt(886,527,8)+line(335,539,279,695,ink,6)+line(279,695,264,695,black,6)
 const defs=grad('chrome',['#5c4934','#fff5cb','#b6ac94','#fff0bc','#83785f','#39322e'])+
   grad('bronze',['#584128','#ffe69d','#b48239','#5a3d24'])+grad('leather',['#ae633d','#693620','#381e15'])+
   grad('wall',['#f9da98','#e9be7b','#c48349'],'x2=".3" y2="1"')+grad('glass',['#49595b','#625949','#443d31','#292624'],'x2="0.2" y2="1"')+
   grad('door',['#7e3d22','#b66936','#99502a','#92512c','#64331e'],'x2=".3" y2=".97"')+
   grad('jamb',['#6e3f27','#854328','#642612'],'x2="1" y2="0"')+
   grad('threshold',['#7a5839','#583725','#89593b'])+grad('floor',['#b08657','#ebc183','#d8a269'])+
   grad('edge',['#28181900','#30171333','#2b182079'])+
   '<filter id="noise" x="0%" y="0%" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".53" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>'+
   '<filter id="penumbra" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="6"/></filter>'+
   '<filter id="contact" x="-30%" y="-210%" width="160%" height="520%"><feGaussianBlur stdDeviation="4"/></filter>'+
   '<g id="wheel">'+wheel+'</g><g id="cycle">'+bike+'</g>'
 const bricks=repeat(5,row=>repeat(13,i=>{
  let x=i*112-((row%2)*56),y=438+row*38
  return rect(x,y,110,36,['#a16a4b','#c19161','#ac7954','#a5785c','#a47653'][Math.floor(random()*5)],1)+
    path('M'+x+' '+(y+35)+'v-34h107','#ffd391',1.3)+path('M'+(x+108)+' '+(y+2)+'v33h-104','#65432b',2)
 }))
 const masonry=rect(0,0,1240,630,'url(#wall)')+rect(0,431,1240,201,'#614231')+bricks+
   path('M0 427L194 431L222 419L228 392L308 399L313 401L318 422L589 438L0 444Z','none',0,'#c9975f')+
   path('M0 415L185 416L207 405L218 382L264 394L297 386L315 405L597 427L0 434Z','none',0,'#dcaa69')+
   repeat(1300,()=>rect(fixed(random()*1240),fixed(random()*632),fixed(.4+random()*4),fixed(.2+random()*1.6),random()>.5?'#6133162a':'#fffbca58'))+
   path('M629 0L626 26L638 64L636 74L645 89L641 124L642 179M643 117L672 152L680 198','#76503187',1.7)
 const windows=at(-55,-100,
    rect(-20,-25,597,455,'#3c2b21')+rect(9,15,540,385,'url(#glass)')+
    path('M-13 327L462 0H492L26 357ZM35 350L505 0H525L45 362Z','none',0,'#dfcd9b16')+
    path('M21 290Q293 282 320 0M236 181L462 89M217 212L237 57','#1f1e1e88',7)+
    repeat(75,i=>{
       const x=fixed(Math.sin(i*16.71)*143+215),y=fixed(Math.cos(i*7.72)*76+166)
       return spin(x,y,i*60,'<ellipse cx="'+x+'" cy="'+y+'" rx="24" ry="6" fill="#85a89a10"/>')
    })+
    repeat(8,i=>line(24+70*i,12,24+70*i,412,'#2e2820',12)+line(28+70*i,12,28+70*i,412,'#ab6940',2))+
    repeat(2,i=>rect(-10,131+i*132,551,19,'#33281f')+line(0,148+i*132,526,148+i*132,'#a76034',4))+
    rect(258,0,32,421,'url(#jamb)')+rect(518,0,32,421,'url(#jamb)')+line(550,0,550,408,'#dba25c',4)+
    rect(0,391,551,36,'url(#jamb)')+path('M0 418H588L635 507H0Z','none',0,'#68432c66')+
    rect(0,408,601,32,'#795438')+rect(0,405,603,10,'#ffc984')+rect(0,416,601,17,'#cc8b54'))
 const door=at(725,0,
    rect(-32,-10,425,636,'#b97a4a')+rect(-13,-10,404,625,'#2c1e18')+
    rect(-32,-10,28,632,'url(#jamb)')+rect(366,-10,35,632,'url(#jamb)')+
    repeat(10,i=>{
      const x=19+i*34
      return rect(x,-9,33,612,'url(#door)')+rect(x,0,2,605,'#f2964a66')
       +repeat(28,()=>rect(fixed(x+4+random()*26),fixed(random()*549),fixed(.3+random()*1.9),fixed(random()*57),random()<.5?'#3f1c1230':'#ffd48819'))
    })+
    rect(184,-10,9,615,'#311913')+rect(182,-10,4,615,'#e48748')+
    path('M0 -10H370V638H347V-10H56V609H12Z','none',0,'#180f1269')+
    repeat(2,i=>at(0,74+i*395,rect(17,-12,339,30,'#73361b')+line(17,-13,355,-13,'#f6ae63',3)+line(17,18,356,18,'#462819',5)+repeat(6,j=>circle(42+58*j,2,6,'url(#bronze)',black))))+
    repeat(2,i=>at(147+80*i,207,circle(0,0,23,'#382014',bronze,3)+circle(0,0,15,bronze,black)+circle(3,19,17,'none','#482713',6)+circle(0,16,16,'none',bronze,5)+circle(0,-2,6,bronze,black)))+
    rect(-8,585,395,46,'url(#threshold)')+rect(6,586,355,7,'#dca462')+
    path('M-111 621H456L396 580H-35Z','none',0,'#7c5934')+line(-101,621,450,621,'#d39a62',4))
 const floor=rect(0,628,1240,172,'url(#floor)')+rect(0,627,1240,11,'#50311c66')+
   repeat(4,j=>line(0,633+j*25+j*j*7,1240,633+j*25+j*j*7,'#49372460',2))+
   repeat(12,i=>line(i*144-109,632,i*238-453,810,'#3f271957',2))+
   repeat(480,()=>rect(fixed(random()*1240),fixed(635+random()*170),fixed(random()*19),fixed(.2+random()*2),random()>.5?'#75412038':'#ffefb056'))
 const shade='<g style="mix-blend-mode:multiply" fill="#6d7277" opacity=".87">'+
   path('M0 0H1240V88L1156 87L1072 75L1059 59L0 424ZM0 572L157 497L410 279L0 414ZM1171 0L1105 804H1240V0Z','none',0,'#716c6a')+
   '<g filter="url(#penumbra)" fill="#445369">'+
   path('M-32 653Q183 371 326 331Q482 268 705 -36 M226 382Q429 332 601 302 M288 348Q340 230 425 152','#445369',23)+
   leafShadow(52,432,62)+leafShadow(408,273,32)+leafShadow(536,74,40)+leafShadow(631,36,60)+leafShadow(129,593,37)+leafShadow(1156,88,130)+leafShadow(1216,428,80)+
   path('M1199 540L497 780L450 807H1270V544Z','none',0,'#7d777b')+
   leafShadow(169,799,68)+leafShadow(976,815,50)+'</g></g>'
 const pot=at(1167,626,
   '<ellipse cx="-9" cy="29" rx="135" ry="14" fill="#130f119c" filter="url(#contact)"/>'+
   at(-1,-88,leaves())+
   path('M-64 -100H61L37 21Q-2 41 -43 21Z','#543322',3,'url(#door)')+
   rect(-71,-105,140,22,'url(#leather)',5)+path('M-64 -99H58','#da9961',3)+path('M-53 -76H54L46 -62L-52 -65Z','none',0,'#42252180'))
 const shadows='<g style="mix-blend-mode:multiply" opacity=".51" filter="url(#penumbra)">'+group('matrix(1 0 -.07 .95 94 38)',use('cycle'))+'</g>'+
   '<g filter="url(#contact)" fill="#251e1f"><ellipse cx="611" cy="699" rx="371" ry="9" opacity=".52"/><ellipse cx="337" cy="696" rx="105" ry="6"/><ellipse cx="888" cy="695" rx="92" ry="7"/></g>'
 const content='<defs>'+defs+'</defs><g stroke-linejoin="round" stroke-linecap="round">'+masonry+windows+door+floor+shade+pot+shadows+use('cycle')+'</g>'+
   '<path d="M0 0H1240V800H0Z" fill="url(#edge)" opacity=".22"/><rect width="1240" height="800" filter="url(#noise)" opacity=".26" style="mix-blend-mode:soft-light"/>'
 const uid='darkroom-'+(++sheet)+'-'
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 800" role="img" aria-label="夕阳透过树叶，一辆老式自行车靠在木门前">'+content.replace(/(id="|href="#|url\(#)(\w+)/g,(_,a,b)=>a+uid+b)+'</svg>'
}
