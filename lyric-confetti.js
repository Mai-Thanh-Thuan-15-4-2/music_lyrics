
/* Lightweight word-timed party confetti: a few stars, curled paper strips and metallic flecks per word. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LyricConfetti=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const W=1600,H=900,plans=new WeakMap(),colors=['#a855f7','#ec4899','#3b82f6','#10b981','#f59e0b'];
 const palettes=[['#c084fc','#f472b6','#4ade80'],['#a855f7','#fb7185','#34d399'],['#818cf8','#f43f5e','#fbbf24']];
 const unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
 function flightSeconds(cue,index,p){return cue.emphasis==='microphone-call'?.82:.62;}
 function release(cue,word,p){return word.start;}
 function layout(g,cue,p,fallback){
  const family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback,size=Number(cue.fontSize)||Number(p.battlefieldLyrics?.fontSize)||86;
  const text=cue.text.toLocaleUpperCase('vi-VN'),font='700 '+size+'px '+family;g.font=font;
  const measure=g.measureText(text),key=[text,font,measure.width,p.textColor,JSON.stringify(cue.words),JSON.stringify(p.lyricConfetti),cue.emphasis].join('|');
  const old=plans.get(cue);if(old?.key===key)return old;
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(measure.width)+32;canvas.height=Math.ceil(size*2);
  const a=canvas.getContext('2d');a.font=font;a.textAlign='left';a.textBaseline='alphabetic';a.fillStyle=p.textColor||'#ffffff';
  const baseline=canvas.height/2+(measure.actualBoundingBoxAscent-measure.actualBoundingBoxDescent)/2;
  a.fillText(text,16,baseline);
  const ink=a.getImageData(0,0,canvas.width,canvas.height).data;
  const read=p.lyricConfetti?.readAhead||{},readingScale=Math.min((Number(read.fontSize)||36)/size,1280/Math.max(1,measure.width));
  const cueIndex=p.lyrics.indexOf(cue),previous=p.lyrics[cueIndex-1],previousLast=previous?.words?.[previous.words.length-1];
  const readStart=Math.max(0,cue.start-(Number(read.leadSeconds)||1.45),previousLast?(p.lyricPerformance?.enabled&&previous.performance!=='rap'?previous.start+.14:release(previous,previousLast,p)+.04):0);
  const sequenceIndex=p.lyrics.slice(0,cueIndex).reduce((sum,c)=>sum+c.words.length,0),spread=Math.min(1.30,1410/Math.max(1,measure.width));
  const words=[],pieces=[],bursts=[],rng=random((p.lyricConfetti?.seed||817)^Math.imul(Number(cue.id),719)),tokens=text.split(/\s+/);
  for(let index=0;index<tokens.length;index++){
   const prefix=tokens.slice(0,index).join(' ')+(index?' ':''),left=Math.floor(16+g.measureText(prefix).width),right=Math.ceil(16+g.measureText(prefix+tokens[index]).width);
   const mark=cue.words?.[index]||{word:tokens[index],start:cue.start+(cue.end-cue.start)*index/tokens.length,end:cue.end};
   const flight=flightSeconds(cue,index,p),launch=release(cue,mark,p),burst=launch+flight;
   const sweep=.12,startScale=readingScale,endScale=Math.min(1.08,spread*.88),startY=H-(Number(read.bottomMargin)||100)-450,height=startY+450-(255+((sequenceIndex+index)%2)*125+(rng()-.5)*12),drift=((left+right)/2-canvas.width/2)*(spread-1)+(rng()-.5)*6,tilt=(rng()-.5)*.045;
   const startX=((left+right)/2-canvas.width/2)*(startScale-1);
   const word={index,left,right,mark,launch,flight,burst,sweep,startScale,endScale,startX,startY,height,drift,tilt};
   words.push(word);
   const paletteIndex=Math.floor(rng()*palettes.length),palette=palettes[paletteIndex],center=(left+right)/2,apexY=canvas.height/2+startY-height;
   bursts.push({wordIndex:index,birth:burst,x:center+drift,y:apexY,scale:(.44+rng()*.16)*endScale/.9,palette:paletteIndex,rotation:rng()*Math.PI*2});
   // Sample actual letter ink, not the empty rectangular word bounds.
   const candidates=[];
   for(let y=3;y<canvas.height;y+=7)for(let x=left+2;x<right;x+=7)if(ink[(y*canvas.width+x)*4+3]>160)candidates.push({x,y});
   candidates.sort((a,b)=>a.x-b.x||a.y-b.y);
   const count=Math.min(48,candidates.length);
   for(let j=0;j<count;j++){
    const source=candidates[Math.min(candidates.length-1,Math.floor((j+rng())*candidates.length/count))],progress=unit((source.x-left)/(right-left));
    const dx=(source.x-center)*endScale,dy=(source.y-canvas.height/2)*endScale,angle=Math.atan2(dy,dx)+(rng()-.5)*.6,speed=110+rng()*90;
    const color=palette[Math.floor(rng()*palette.length)],value=parseInt(color.slice(1),16);
    pieces.push({wordIndex:index,x:center+drift+dx,y:apexY+dy,sourceX:source.x,sourceY:source.y,glyph:true,paperScale:Number(p.lyricConfetti?.paperScale)||2,
     birth:burst+sweep*progress,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-30,color,rgb:[value>>16,(value>>8)&255,value&255],
     life:.95+rng()*.5,size:3+rng()*2.4,spin:(rng()-.5)*8,phase:rng()*Math.PI*2,kind:['star','curl','fleck','circle'][Math.floor(rng()*4)],seed:rng()});
   }
  }
  const q={key,canvas,words,pieces,bursts,size,readStart,cx:canvas.width/2,cy:canvas.height/2};
  plans.set(cue,q);return q;
 }
 function position(piece,age){
  const drag=(1-Math.exp(-age*2))/2;
  return {x:piece.x+piece.vx*drag+Math.sin(piece.phase+age*3)*age*7,y:piece.y+piece.vy*drag+135*age*age};
 }
 function drawStar(g,radius){
  g.beginPath();
  for(let i=0;i<10;i++){
   const angle=i*Math.PI/5-Math.PI/2,distance=i%2?radius*.42:radius;
   const x=Math.cos(angle)*distance,y=Math.sin(angle)*distance;
   if(i)g.lineTo(x,y);else g.moveTo(x,y);
  }
  g.closePath();
  g.fill();
 }
 function paper(g,piece,age){
  const pos=position(piece,age),angle=piece.phase+piece.spin*age,opacity=1-smooth((age-(piece.life-.18))/.18);
  g.save();g.translate(pos.x,pos.y);g.rotate(angle);g.scale(.25+.75*Math.abs(Math.cos(piece.phase+age*5)),1);
  g.globalAlpha*=opacity;const tint=piece.glyph?smooth(age/.16):1,rgb=piece.rgb;
  const color=piece.glyph?'rgb('+rgb.map(v=>Math.round(255+(v-255)*tint)).join(',')+')':piece.color;
  g.fillStyle=color;g.strokeStyle=color;
  const paperGrowth=piece.glyph?1+((piece.paperScale||2)-1)*smooth(age/.10):1;
  const r=piece.size*paperGrowth,kind=piece.glyph&&age<.055?'fleck':piece.kind;
  if(kind==='star'){
   drawStar(g,r);
  }else if(kind==='curl'){
   g.lineWidth=1.7*Math.sqrt(paperGrowth);g.lineCap='round';g.beginPath();g.moveTo(-r*.6,-r);g.bezierCurveTo(r*.8,-r,r*.8,0,0,0);g.bezierCurveTo(-r*.8,0,-r*.8,r,r*.6,r);g.stroke();
  }else if(kind==='circle'){g.beginPath();g.ellipse(0,0,r*.48,r*.38,0,0,Math.PI*2);g.fill();}else g.fillRect(-r*.22,-r*.60,r*.44,r*1.2);
  g.restore();
 }
 // Same three ring distances, ray counts, delays and palette as the supplied HTML.
 function radial(g,burst,age){
  const palette=palettes[burst.palette];
  g.save();g.translate(burst.x,burst.y);g.rotate(burst.rotation);g.lineWidth=1.6;g.lineCap='round';
  for(const [dist,length,count,delay,color] of [[35,12,32,0,palette[0]],[65,14,32,.08,palette[2]],[105,16,16,.15,palette[1]]]){
   const u=(age-delay-.045)/.90;if(u<0||u>=1)continue;
   // Solve cubic-bezier(.16,1,.3,1), matching burstAnim in the reference.
   let lo=0,hi=1,v=.5;for(let n=0;n<12;n++){v=(lo+hi)/2;const x=3*(1-v)*(1-v)*v*.16+3*(1-v)*v*v*.3+v*v*v;if(x<u)lo=v;else hi=v;}
   const e=1-Math.pow(1-v,3),alpha=u<.2?u/.2*.9:u<.7?.9-(u-.2)*.4:.7*(1-u)/.3;
   g.globalAlpha*=alpha;
   const r=dist*burst.scale*e,len=length*burst.scale*(.15+.55*e);
   g.strokeStyle=color;g.beginPath();for(let i=0;i<count;i++){const a=i*Math.PI*2/count,x=Math.cos(a),y=Math.sin(a);g.moveTo(x*r,y*r);g.lineTo(x*(r+len),y*(r+len));}g.stroke();
   g.globalAlpha/=alpha||1;
  }
  g.restore();
 }
 // Flight slows continuously to zero vertical velocity at the explosion apex.
 function wordPose(word,t){
  const u=unit((t-word.launch)/word.flight),rise=u*(2-u),fan=1-Math.pow(1-u,3);
  return {x:word.startX+(word.drift-word.startX)*fan,y:word.startY-word.height*rise,angle:word.tilt*Math.sin(Math.PI*u),scale:word.startScale+(word.endScale-word.startScale)*smooth(u),phase:t<word.launch?'waiting':t<word.burst?'flying':'exploded'};
 }
 function draw(g,p,t,fallback,onlyRap=false){
  const lead=Number(p.lyricConfetti?.readAhead?.leadSeconds)||1.45,visible=p.lyrics.filter(c=>(!onlyRap||c.performance==='rap')&&t>=c.start-lead&&t<c.end+2.8);
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  for(const cue of visible){
   const q=layout(g,cue,p,fallback),alpha=1;
   // One bottom sentence previews the words; the same glyph leaves its slot when sung.
   g.save();g.translate(800,450);
   if(cue.emphasis==='microphone-call'&&t>=cue.start&&t<q.words[0].launch){
    g.strokeStyle=p.textColor||'#ffffff';g.lineWidth=1;
    for(let ring=0;ring<3;ring++){const age=t-cue.start-ring*.22;if(age<0||age>.7)continue;const u=age/.7;g.globalAlpha=.14*(1-smooth(u));g.beginPath();g.ellipse(0,0,(q.canvas.width-32)/2+25+u*90,60+u*35,0,0,Math.PI*2);g.stroke();}
   }
   for(const word of q.words){
    if(t<q.readStart||t>=word.burst+word.sweep)continue;
    const pose=wordPose(word,t),center=(word.left+word.right)/2;
    g.save();g.globalAlpha=alpha*(t<word.launch?smooth((t-q.readStart)/.18):1);g.translate(center-q.cx+pose.x,pose.y);g.rotate(pose.angle);g.scale(pose.scale,pose.scale);
    const cut=word.left+(word.right-word.left)*unit((t-word.burst)/word.sweep);
    if(cut<word.right)g.drawImage(q.canvas,cut,0,word.right-cut,q.canvas.height,cut-center,-q.cy,word.right-cut,q.canvas.height);
    g.restore();
   }
   g.translate(-q.cx,-q.cy);
   for(const burst of q.bursts){const age=t-burst.birth;if(age>=0&&age<1.55){g.globalAlpha=alpha*.85;radial(g,burst,age);}}
   for(const piece of q.pieces){const age=t-piece.birth;if(age<0||age>=piece.life)continue;g.globalAlpha=alpha;paper(g,piece,age);}
   g.restore();
  }
  g.restore();
 }
 function inspect(g,p,t,fallback){
  return {style:'bottom-sentence-read-ahead-word-launch-fireworks',birds:0,glow:false,trails:false,visible:p.lyrics.filter(c=>t>=c.start-(Number(p.lyricConfetti?.readAhead?.leadSeconds)||1.45)&&t<c.end+2.8).map(c=>{
   const q=layout(g,c,p,fallback);return {cue:c.id,text:c.text,fontSize:q.size,readStart:q.readStart,waitingWords:q.words.filter(w=>t>=q.readStart&&t<w.launch).map(w=>w.mark.word),words:q.words.map(w=>({text:w.mark.word,onset:w.mark.start,launch:w.launch,flight:w.flight,height:w.height,startScale:w.startScale,endScale:w.endScale,startY:w.startY,phase:wordPose(w,t).phase,burst:w.burst,sweep:w.sweep,started:t>=w.burst,pieces:q.pieces.filter(s=>s.wordIndex===w.index).length})),radialBursts:q.bursts.length,livePieces:q.pieces.filter(s=>t>=s.birth&&t<s.birth+s.life).length};
  })};
 }
 return {draw,inspect,layout,release,position,paper,radial,wordPose,flightSeconds,drawStar};
});
