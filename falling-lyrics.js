/* One flat phrase drops in, one mai flower follows its vocal words, then exits down. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FallingLyrics=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const timingCaches=new WeakMap();
 const cache=new WeakMap(),unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function displayTiming(p,cue){
  const key=JSON.stringify(p.lyrics.map(c=>[c.id,c.performance,c.start,c.end,c.words[c.words.length-1]?.end]));let cached=timingCaches.get(p);
  if(!cached||cached.key!==key){const map=new Map();let previousEnd=-Infinity;
   for(const c of p.lyrics){if(c.performance!=='sung'){previousEnd=-Infinity;continue;}
    const last=c.words[c.words.length-1],visibleStart=Math.max(c.start,previousEnd+.012),beat=60/(p.battlefieldLyrics?.balanceBpm||130),entry=Math.min(beat,Math.max(.16,(c.end-c.start)*.22));
    const exitStart=Math.max(Math.max(c.end,last.end)+.01,visibleStart+entry+.18),exitDuration=.22,dustStart=exitStart,visibleEnd=dustStart+.255,tailEnd=dustStart+1.25;
    map.set(c,{visibleStart,visibleEnd,exitStart,exitDuration,dustStart,tailEnd,entry});previousEnd=visibleEnd;
   }cached={key,map};timingCaches.set(p,cached);
  }return cached.map.get(cue);
 }
 function layout(g,cue,p,fallback){
  const size=96,family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback,font='700 '+size+'px '+family,key=[cue.text,font,cue.start,cue.end,JSON.stringify(cue.words),cue.preferredLineBreak,JSON.stringify(p.lyricPerformance?.fallingPhrase?.karaoke),JSON.stringify(displayTiming(p,cue))].join('|'),old=cache.get(cue);if(old?.key===key)return old;
  g.font=font;const tokens=cue.words.map(w=>w.word.toLocaleUpperCase('vi-VN'));let split=tokens.length;
  const rows=[{start:0,end:tokens.length}],lineGap=130;
  const width=Math.ceil(Math.max(...rows.map(row=>g.measureText(tokens.slice(row.start,row.end).join(' ')).width)))+40,height=Math.ceil(size*2+lineGap*(rows.length-1)),canvas=document.createElement('canvas'),colored=document.createElement('canvas');canvas.width=colored.width=width;canvas.height=colored.height=height;
  const white=canvas.getContext('2d'),color=colored.getContext('2d'),words=[];white.font=color.font=font;white.textBaseline=color.textBaseline='alphabetic';
  for(let rowIndex=0;rowIndex<rows.length;rowIndex++){
   const row=rows[rowIndex],label=tokens.slice(row.start,row.end).join(' '),bounds=g.measureText(label),left=(width-bounds.width)/2,baseline=height/2+(rowIndex-(rows.length-1)/2)*lineGap+(size*.36);let prefix='';
   for(let i=row.start;i<row.end;i++){
    const text=tokens[i],x=left+g.measureText(prefix).width,metric=g.measureText(text),top=baseline-height/2-metric.actualBoundingBoxAscent,bottom=baseline-height/2+metric.actualBoundingBoxDescent;
    const palette=p.lyricPerformance?.fallingPhrase?.karaoke||{},base=palette.base||'#f4eee4',sung=palette.sung||'#e4c99f';
    white.fillStyle=base;white.fillText(text,x,baseline);color.fillStyle=sung;color.fillText(text,x,baseline);
    const whiteWord=document.createElement('canvas'),goldWord=document.createElement('canvas'),textureWidth=Math.ceil(metric.width)+64,textureHeight=size*2;
    whiteWord.width=goldWord.width=textureWidth;whiteWord.height=goldWord.height=textureHeight;
    for(const [art,fill] of [[whiteWord,base],[goldWord,sung]]){const ink=art.getContext('2d');ink.font=font;ink.textBaseline='alphabetic';ink.fillStyle=fill;ink.fillText(text,32,textureHeight/2+size*.36);}
    const maxScale=1+Math.min(.10,g.measureText(' ').width*.82/Math.max(1,metric.width));
    words.push({mark:cue.words[i],left:x,advance:metric.width,top,bottom,row:rowIndex,whiteWord,goldWord,wordCenterY:baseline-size*.36,maxScale});prefix+=text+' ';
   }
  }
  const q={size,canvas,colored,words,cx:width/2,cy:height/2,baseline:size*.36,lineCount:rows.length};
  const {entry,visibleStart,visibleEnd,exitStart,exitDuration,dustStart,tailEnd}=displayTiming(p,cue);
  const plan={key,q,entry,visibleStart,visibleEnd,exitStart,exitDuration,dustStart,tailEnd,dustArt:null,colors:new Map()};cache.set(cue,plan);return plan;
 }
 function pose(plan,cue,t){
  const entry=unit((t-plan.visibleStart)/plan.entry),drop=smooth(entry),age=Math.max(0,t-plan.exitStart);
  // Velocity grows smoothly from zero, and never stops while the dust is alive.
  const downward=180*(age-.12*(1-Math.exp(-age/.12)));
  const alpha=t<plan.visibleStart||t>=plan.tailEnd?0:smooth(entry/.65);
  return {x:800,y:285+150*drop+downward,alpha,scale:1,stage:t<plan.visibleStart+plan.entry?'falling':t<plan.exitStart?'reading':'telegram-dust'};
 }
 function wordProgress(word,t){return unit((t-word.mark.start)/Math.max(.10,word.mark.end-word.mark.start));}
 function wordScale(word,t){return 1;}
 function wordBrightness(word,t){return 1;}
 function colorArt(plan,t){return plan.q.canvas;}
 function flowerPose(plan,cue,t){
  const result=[];if(t<cue.start||t>=cue.end)return result;
  for(const [index,word] of plan.q.words.entries()){
   if(t<word.mark.start||t>=word.mark.end+.10)continue;
   const left=word.left-plan.q.cx,right=left+word.advance,top=word.top,bottom=word.bottom+10,center=(left+right)/2;
   const anchors=[{x:left-10,y:top+14,radius:11},{x:center,y:top-14,radius:13},{x:right+10,y:top+22,radius:10}];
   if(word.advance>125)anchors.push({x:right-13,y:bottom+3,radius:9});
   for(let k=0;k<anchors.length;k++){
    const age=t-word.mark.start-k*.025;if(age<=0)continue;
    const open=smooth(age/.18),alpha=smooth(age/.06)*(1-smooth((t-word.mark.end)/.10));if(alpha<.002)continue;
    const a=anchors[k];result.push({...a,radius:a.radius*open,angle:((index*11+k*7)%17)*.20,alpha,word:word.mark.word,wordIndex:index});
   }
  }
  return result;
 }
 function flower(g,a){
  g.save();g.translate(a.x,a.y);g.rotate(a.angle);g.globalAlpha*=a.alpha;const r=a.radius;
  for(let k=0;k<5;k++){g.save();g.rotate(k*Math.PI*2/5);const color=g.createLinearGradient(0,-r,0,0);color.addColorStop(0,'#ffe57b');color.addColorStop(1,'#f4b629');g.fillStyle=color;g.beginPath();g.ellipse(0,-r*.45,r*.36,r*.61,0,0,Math.PI*2);g.fill();g.restore();}
  g.fillStyle='#dc8e17';g.beginPath();g.arc(0,0,r*.22,0,Math.PI*2);g.fill();g.fillStyle='#fff4ad';
  for(let k=0;k<6;k++){const angle=k*Math.PI/3;g.beginPath();g.arc(Math.cos(angle)*r*.13,Math.sin(angle)*r*.13,.85,0,Math.PI*2);g.fill();}g.restore();
 }
 function dustArt(plan,cue){if(!plan.dustArt){plan.dustArt=TelegramDust.artFromCanvas(plan.q.canvas,cue.id);const v=plan.dustArt.vertices;for(let i=0;i<plan.dustArt.count;i++)v[i*10+3]=25+Math.abs(v[i*10+3])*.45;}return plan.dustArt;}
 function draw(g,p,t,fallback){
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  const visible=p.lyrics.filter(c=>c.performance==='sung'&&t>=c.start&&t<displayTiming(p,c).tailEnd),dust=[];
  for(const cue of visible){const plan=layout(g,cue,p,fallback);if(t<plan.visibleStart||t>=plan.tailEnd)continue;const a=pose(plan,cue,t);if(a.alpha<.002)continue;
   if(t>=plan.dustStart){dust.push({art:dustArt(plan,cue),pose:{...a,angle:0,incoming:0},elapsed:t-plan.dustStart});continue;}
   g.save();g.translate(a.x,a.y);g.globalAlpha=a.alpha;g.drawImage(plan.q.canvas,-plan.q.cx,-plan.q.cy);for(const bloom of flowerPose(plan,cue,t))flower(g,bloom);g.restore();
  }
  if(dust.length)TelegramDust.drawArtItems(g,dust);g.restore();
 }
 return {layout,pose,wordProgress,wordScale,wordBrightness,flowerPose,dustArt,draw};
});
