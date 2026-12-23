// A sealed letter opens facing the islands. A normal save keeps the exact
// current view, even if the viewer is at sea or partway through an epoch.
let note='';
const HELLO=[-.29,-.387,.32];
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null;
function graphemes(text){
  if(!segmenter)return Array.from(text);
  return Array.from(segmenter.segment(text),a=>a.segment);
}
const trimNote=text=>graphemes(text).slice(0,18).join('');
function letterPose(){
  const angles=homeAngles||HELLO;
  return {name:name||'你好',homeAngles:angles,angles,light:'night',sun:[-.818,.558,-.902],age:1,zoom:1.035,shore:null};
}
function letterPreview(){
  const el=$('#letterSky'),ctx=el.getContext('2d',{alpha:false});
  const oldW=space.w,oldH=space.h;
  const cover=letterPose();
  try{
    atlas.upload();
    if(!name&&!cinema)space.image('glyphs',lettering('你好'));
    space.resize(el.width,el.height);
    space.render({...S,...cover,coast:false,center:[.5,.537],radius:el.height*.397,
      textMix:1,textRot:textMatrix(cover.angles),transition:0,pulse:0,rings:1,fade:1});
    ctx.drawImage(canvas,0,0,el.width,el.height);
  }finally{
    space.resize(oldW,oldH);
    if(cinema)cinema.director.frameAt(cinema.at);else draw();
  }
}
function writeLetter(){
  if(!ready||flight||S.coast||cinema?.busy)return;
  $('#note').value=note;
  previewWords();
  openDialog('#letter');letterPreview();
  if(!coarse)$('#note').focus({preventScroll:true});
}
function previewWords(){
  const input=$('#note'),caption=trimNote(input.value);
  if(caption!==input.value)input.value=caption;
  $('#noteCount').textContent=graphemes(caption).length+' / 18';
  $('#demoNote').textContent=caption.trim();
}
function seal(watch){
  note=trimNote($('#note').value.trim());
  if(cinema)cinema.copy=null;
  $('#letter').close();suspend=false;
  if(watch){
    if(!cinema)startCinema();
    if(cinema)movieSeek(37.9,true);
  }else{
    saveWorld(true);
    if(cinema)cinema.director.frameAt(cinema.at);
  }
}
function wireLetters(){
  $('#gift').onclick=$('#endLetter').onclick=writeLetter;
  $('#note').oninput=e=>{if(!e.isComposing)previewWords()};
  $('#note').oncompositionend=previewWords;
  $('#watchLetter').onclick=()=>seal(true);
  $('#saveLetter').onclick=()=>seal(false);
  $('#tryNote').onclick=()=>{$('#note').value='把这片海，送给此刻的你。';previewWords()};
}
