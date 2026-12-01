
/* Timed glyph fireworks: one white lyric layer becomes colored ballistic sparks, left-to-right per sung word. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LyricFireworks=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const W=1600,H=900,layouts=new WeakMap(),glows=new Map();
 const colors=['#ffe8a8','#ffbd6e','#ff8270','#b9f3bf'],unit=v=>Math.max(0,Math.min(1,v));
 const smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
 function glow(color){
  if(glows.has(color))return glows.get(color);
  const c=document.createElement('canvas');c.width=c.height=20;const g=c.getContext('2d');
  const gradient=g.createRadialGradient(10,10,0,10,10,10);gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.15,color);gradient.addColorStop(.4,color+'88');gradient.addColorStop(1,color+'00');
  g.fillStyle=gradient;g.fillRect(0,0,20,20);glows.set(color,c);return c;
 }
 function release(cue,word,index,p){
  if(cue.emphasis==='microphone-call')return Math.min(cue.end-.14,word.end-.09);
  return word.start+(Number(p.lyricFireworks?.reactionSeconds)||.025);
 }
 function layout(g,cue,p,fallback){
  const family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback,size=Number(cue.fontSize)||Number(p.battlefieldLyrics?.fontSize)||86;
  const text=cue.text.toLocaleUpperCase('vi-VN'),font='700 '+size+'px '+family;
  g.font=font;
  const natural=g.measureText(text).width,key=[text,font,natural,p.textColor,JSON.stringify(cue.words),cue.emphasis].join('|');
  const cached=layouts.get(cue);if(cached?.key===key)return cached;
  const c=document.createElement('canvas');c.width=Math.ceil(natural)+32;c.height=Math.ceil(size*2);
  const a=c.getContext('2d',{willReadFrequently:true});a.font=font;a.textAlign='left';a.textBaseline='middle';a.fillStyle=p.textColor||'#ffffff';a.fillText(text,16,c.height/2);
  const pixels=a.getImageData(0,0,c.width,c.height).data;
  let minX=c.width,minY=c.height,maxX=0,maxY=0;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(pixels[(y*c.width+x)*4+3]>40){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  const tokens=text.split(/\s+/),words=[],sparks=[],rng=random(817+Number(cue.id)*719);
  for(let wi=0;wi<tokens.length;wi++){
   const prefix=tokens.slice(0,wi).join(' ')+(wi?' ':''),left=Math.floor(16+g.measureText(prefix).width),right=Math.ceil(16+g.measureText(prefix+tokens[wi]).width);
   const mark=cue.words?.[wi]||{word:tokens[wi],start:cue.start+(cue.end-cue.start)*wi/tokens.length,end:cue.end};
   const burst=release(cue,mark,wi,p),sweep=Math.min(.075,Math.max(.025,(mark.end-mark.start)*.22));
   const word={index:wi,text:tokens[wi],left,right,mark,burst,sweep};words.push(word);
   for(let y=minY;y<=maxY;y+=4)for(let x=left;x<right;x+=4){
    let alpha=0;
    for(let yy=y;yy<Math.min(c.height,y+4);yy++)for(let xx=x;xx<Math.min(right,x+4);xx++)alpha=Math.max(alpha,pixels[(yy*c.width+xx)*4+3]/255);
    if(alpha<.1)continue;
    const u=rng(),v=rng(),theta=-Math.PI+u*Math.PI*1.8,speed=95+v*195;
    const vx=Math.cos(theta)*speed,vy=Math.sin(theta)*speed-80;
    const color=colors[Math.floor(rng()*colors.length)],life=.48+rng()*.42;
    sparks.push({wordIndex:wi,x,y,alpha,birth:burst+sweep*(x-left)/Math.max(1,right-left),vx,vy,color,life,seed:rng(),side:.95+rng()*.8});
   }
  }
  const result={key,canvas:c,words,sparks,size,family,cx:(minX+maxX)/2,cy:(minY+maxY)/2,cell:4};
  layouts.set(cue,result);return result;
 }
 function point(s,age){
  const drag=(1-Math.exp(-age*1.7))/1.7;
  return {x:s.x+s.vx*drag,y:s.y+s.vy*age+195*age*age};
 }
 function draw(g,p,t,fallback){
  const visible=p.lyrics.filter(c=>t>=c.start-.28&&t<c.end+1.1);
  const active=p.lyrics.find(c=>t>=c.start&&t<c.end);
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  for(const cue of visible){
   const a=layout(g,cue,p,fallback),pose=BattlefieldScene.phrasePose({...cue,start:cue.start-.28},Math.min(t,cue.end),p),incoming=active&&active!==cue&&active.start>cue.start;
   g.save();g.translate(pose.x,pose.y);g.rotate(pose.angle);g.scale(pose.scale||1,pose.scale||1);
   if(cue.emphasis==='microphone-call'&&t>=cue.start&&t<cue.end){
    const age=t-cue.start,pulse=1+.035*Math.sin(age*6)*Math.exp(-age*1.8);
    g.scale(pulse,pulse);
    g.strokeStyle=p.textColor||'#ffffff';g.lineWidth=1;
    for(let k=0;k<3;k++){
     const local=age-k*.22;if(local<0||local>.7)continue;
     const u=local/.7;g.globalAlpha=.16*(1-smooth(u));
     g.beginPath();g.ellipse(0,0,(a.canvas.width-32)/2+25+u*90,60+u*35,0,0,Math.PI*2);g.stroke();
    }
   }
   // A given glyph cell is rendered either as intact ink or as a spark, never twice.
   for(const word of a.words){
    if(t<word.burst){
     if(!incoming){g.globalAlpha=pose.alpha;g.drawImage(a.canvas,word.left,0,word.right-word.left,a.canvas.height,word.left-a.cx,-a.cy,word.right-word.left,a.canvas.height);}continue;
    }
    if(t<word.burst+word.sweep&&!incoming){
     const cut=word.left+(word.right-word.left)*unit((t-word.burst)/word.sweep),x=Math.ceil(cut);
     if(x<word.right){g.globalAlpha=pose.alpha;g.drawImage(a.canvas,x,0,word.right-x,a.canvas.height,x-a.cx,-a.cy,word.right-x,a.canvas.height);}
    }
   }
   g.save();g.globalCompositeOperation='screen';
   for(const spark of a.sparks){
    const age=t-spark.birth;if(age<0||age>=spark.life)continue;
    const pos=point(spark,age),x=pos.x-a.cx,y=pos.y-a.cy;
    if(incoming&&y>-62&&y<62)continue;
    const envelope=(1-smooth((age-spark.life*.55)/(spark.life*.45)))*pose.alpha*spark.alpha;
    if(envelope<.008)continue;
    const tail=point(spark,Math.max(0,age-.032));
    g.globalAlpha=envelope*.60;g.strokeStyle=spark.color;g.lineWidth=spark.side*.7;g.lineCap='round';
    g.beginPath();g.moveTo(tail.x-a.cx,tail.y-a.cy);g.lineTo(x,y);g.stroke();
    g.globalAlpha=envelope*.36;const radius=3.1+spark.side;
    if(spark.seed>.52)g.drawImage(glow(spark.color),x-radius,y-radius,radius*2,radius*2);
    g.globalAlpha=envelope;g.fillStyle=age<.06?'#fff7df':spark.color;g.fillRect(x-spark.side/2,y-spark.side/2,spark.side,spark.side);
   }
   g.restore();g.restore();
  }
  g.restore();
 }
 function inspect(g,p,t,fallback){
  return {style:'left-to-right-word-timed-fireworks',birds:0,visible:p.lyrics.filter(c=>t>=c.start-.28&&t<c.end+1.1).map(c=>{
   const a=layout(g,c,p,fallback);
   return {cue:c.id,text:c.text,fontSize:a.size,words:a.words.map(w=>({text:w.mark.word,onset:w.mark.start,burst:w.burst,sweep:w.sweep,started:t>=w.burst})),liveSparks:a.sparks.filter(s=>t>=s.birth&&t<s.birth+s.life).length,emphasis:c.emphasis||null};
  })};
 }
 return {draw,inspect,layout,release,point};
});
