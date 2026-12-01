
/* Lyrics form one persistent descending staircase. Timed ballistic flights land on glyph contours. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.StaircaseLyrics=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const W=1600,H=900,R=21,G=3400,SIZE=68;
 const PALETTE=['#82ddff','#ffbd82','#c9a6ff','#91edbd','#ff9eb7','#ffe28b','#8de8df','#b2bfff'];
 const cache=new WeakMap(),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,u)=>a+(b-a)*u;
 function upper(a,t){let l=0,h=a.length;while(l<h){const m=(l+h)>>1;if(a[m]<=t)l=m+1;else h=m;}return l;}
 function makePlan(p,measure){
  const words=[],raw=[];
  [...p.lyrics].sort((a,b)=>a.start-b.start).forEach((cue,ci)=>{
   const tokens=cue.text.split(/\s+/).filter(Boolean);
   tokens.forEach((text,j)=>{
    const mark=cue.words?.[j]||{start:cue.start+(cue.end-cue.start)*j/tokens.length,end:cue.start+(cue.end-cue.start)*(j+1)/tokens.length};
    const word={text:text.toLocaleUpperCase('vi-VN'),sourceText:text,time:mark.start,end:mark.end,color:PALETTE[ci%PALETTE.length],cueId:cue.id,index:words.length};
    Object.assign(word,measure(word.text,SIZE,word.color));words.push(word);raw.push(word);
   });
  });
  const duration=Number(p.duration)||285,events=[{time:0,color:'#ffffff',neutral:true,width:30,contact:0}];
  for(const next of [...raw,{time:duration+.55,color:words.at(-1).color,neutral:true,width:30,contact:0}]){
   const prev=events.at(-1),gap=next.time-prev.time;
   if(gap>.9){
    const beatMap=p.staircaseLyrics?.beatMap;
    const ranges=beatMap?.instrumentalRanges||[];
    const instrumental=beatMap&&ranges.some(([start,end])=>Math.min(next.time,end)-Math.max(prev.time,start)>.25);
    if(instrumental){
     for(const beat of beatMap.beats){
      if(beat.time<=prev.time+.14||beat.time>=next.time-.14)continue;
      events.push({time:beat.time,color:prev.color,neutral:true,width:30,contact:0,beat:true,strength:beat.strength,refined:beat.refined});
     }
    }else{
     const count=Math.ceil(gap/.62);
     for(let j=1;j<count;j++)events.push({time:prev.time+gap*j/count,color:prev.color,neutral:true,width:30,contact:0});
    }
   }
   if(next.time>events.at(-1).time+1e-6)events.push(next);
  }
  events[0].x=100;events[0].hitY=350;
  for(let i=1;i<events.length;i++){
   const a=events[i-1],b=events[i],dt=b.time-a.time;
   b.x=a.x+Math.max((a.width+b.width)/2+66+Math.abs(a.anchorOffset||0)+Math.abs(b.anchorOffset||0),(a.width/2-(a.anchorOffset||0)+R+15)/.65);
   // A descending riser compatible with an upward launch and downward landing under constant gravity.
   b.hitY=a.hitY+Math.min(65,.12*G*dt*dt);
  }
  for(const e of events)e.y=e.hitY-e.contact;
  const times=events.map(e=>e.time);
  const q={words,events,times,duration,gravity:G,radius:R,palette:PALETTE};
  buildCamera(q);
  return q;
 }
 function flight(q,t){
  const i=Math.min(q.events.length-2,Math.max(0,upper(q.times,t)-1)),a=q.events[i],b=q.events[i+1],dt=b.time-a.time;
  const age=clamp(t-a.time,0,dt),u=age/dt,dy=b.hitY-a.hitY,vy0=dy/dt-.5*G*dt;
  return {x:mix(a.x,b.x,u),y:a.hitY+vy0*age+.5*G*age*age,
   floorY:mix(a.hitY,b.hitY,u),vx:(b.x-a.x)/dt,vy:vy0+G*age,vy0,age,u,a,b,index:i,color:a.color,dt};
 }
 function buildCamera(q){
  const positions=q.events.map(e=>e.x);
  function timeAtX(x){
   const i=Math.min(q.events.length-2,Math.max(0,upper(positions,x)-1)),a=q.events[i],b=q.events[i+1];
   return a.time+(b.time-a.time)*(x-a.x)/(b.x-a.x);
  }
  const origin=q.events[0].x-280,step=850,pans=[];
  for(let k=0;k<1000;k++){
   const x=origin+k*step,start=timeAtX(x+1050),end=timeAtX(x+1450);
   if(start>=q.duration)break;
   pans.push({start,end,center:(start+end)/2});
  }
  // Hold a fixed world view, then move the whole camera with zero endpoint velocity and acceleration.
  for(let i=0;i<pans.length;i++){
   const p=pans[i],duration=Math.max(.78,p.end-p.start);
   const lo=i?(pans[i-1].center+p.center)/2+.05:0;
   const hi=i+1<pans.length?(p.center+pans[i+1].center)/2-.05:q.duration+.8;
   p.start=Math.max(lo,p.center-duration/2);p.end=Math.min(hi,p.center+duration/2);
  }
  const shots=[];
  for(let i=0;i<=pans.length;i++){
   const start=i?pans[i-1].end:0,end=pans[i]?.start??q.duration;
   if(start>q.duration)break;
   let min=Infinity,max=-Infinity;
   for(let t=start;t<=end;t+=1/60){const f=flight(q,t);min=Math.min(min,f.y);max=Math.max(max,f.y);}
   if(!Number.isFinite(min)){const f=flight(q,start);min=max=f.y;}
   shots.push({x:origin+i*step,y:(min+max)/2-430});
  }
  q.cameraTrack={shots,pans,ends:pans.map(p=>p.end),worldWidth:q.events.at(-1).x};
 }
 function camera(q,t){
  const c=q.cameraTrack,i=upper(c.ends,t),a=c.shots[Math.min(i,c.shots.length-1)],b=c.shots[Math.min(i+1,c.shots.length-1)],pan=c.pans[i];
  if(!pan||t<=pan.start)return {x:a.x,y:a.y,holding:true,panIndex:i,panProgress:0,worldWidth:c.worldWidth};
  const u=clamp((t-pan.start)/(pan.end-pan.start)),ease=u*u*u*(10+u*(-15+6*u));
  return {x:mix(a.x,b.x,ease),y:mix(a.y,b.y,ease),holding:false,panIndex:i,panProgress:u,worldWidth:c.worldWidth};
 }
 function sprite(text,family,color){
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
  g.font='700 '+SIZE+'px '+family;const width=Math.ceil(g.measureText(text).width),pad=16;
  canvas.width=width+pad*2;canvas.height=136;
  g.font='700 '+SIZE+'px '+family;g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#ffffff';
  g.fillText(text,canvas.width/2,102);
  const pixels=g.getImageData(0,0,canvas.width,canvas.height).data;
  const px=canvas.width/2;
  let minY=canvas.height,anchorX=px;
  for(let y=0;y<canvas.height;y++){
   const hits=[];
   for(let x=0;x<canvas.width;x++)if(pixels[(y*canvas.width+x)*4+3]>=100)hits.push(x);
   if(hits.length){minY=y;anchorX=hits.reduce((best,x)=>Math.abs(x-px)<Math.abs(best-px)?x:best,hits[0]);break;}
  }
  if(minY===canvas.height)throw Error('No glyph support for '+text);
  const anchorOffset=anchorX-px,contact=minY-R,support={x:0,y:minY};
  const colored=document.createElement('canvas');colored.width=canvas.width;colored.height=canvas.height;
  const tint=colored.getContext('2d');tint.drawImage(canvas,0,0);tint.globalCompositeOperation='source-in';tint.fillStyle=color;tint.fillRect(0,0,colored.width,colored.height);
  return {art:colored,whiteArt:canvas,width:width,anchorOffset,contact,support,artWidth:canvas.width,artHeight:canvas.height};
 }
 function plan(g,p,fallback){
  const family=p.font==='oswald'?'"Studio Oswald", sans-serif':fallback;
  g.font='700 '+SIZE+'px '+family;const signature=family+'|'+g.measureText('ĐÀN HỒI NGƯỜI LÍNH').width+'|'+p.duration+'|'+(p.staircaseLyrics?.beatMap?.version||0)+'|'+(p.staircaseLyrics?.beatMap?.beats?.length||0);
  const old=cache.get(p.lyrics);if(old?.signature===signature)return old;
  const q=makePlan(p,(text,size,color)=>sprite(text,family,color));q.family=family;q.signature=signature;cache.set(p.lyrics,q);return q;
 }
 function compression(e,t){
  const age=t-e.time;if(age<=0||age>.55)return 0;
  return Math.sin(age*34)*Math.exp(-age*10)*.16;
 }
 function drawWord(g,e,t){
  const age=t-e.time,active=age>=0&&t<e.end,passed=age>=0,compress=0,scaleY=1,scaleX=1;
  g.save();g.translate(e.x-(e.anchorOffset||0),e.y+102);g.scale(scaleX,scaleY);
  const art=passed?e.art:e.whiteArt;
  g.globalAlpha=passed&&!active?.78:1;
  // One glyph image per word: a small shadow separates it from the photograph.
  g.shadowColor=active?e.color:'rgba(0,0,0,.82)';
  g.shadowBlur=active?7:3;
  g.shadowOffsetX=0;g.shadowOffsetY=active?0:1.5;
  g.drawImage(art,-e.artWidth/2,-102,e.artWidth,e.artHeight);
  g.restore();
 }
 function neutralStep(g,e,t){
  const age=t-e.time;
  g.save();g.translate(e.x,e.hitY+R);g.globalAlpha=age<0?.34:.55;
  const radius=e.beat?17+4*(e.strength||.25):15;
  g.strokeStyle=age<0?'#ffffff':e.color;g.lineWidth=2;g.beginPath();g.ellipse(0,0,radius,4,0,0,Math.PI*2);g.stroke();
  if(age>=0&&age<.2){g.globalAlpha=(1-age/.2)*.5;g.beginPath();g.ellipse(0,age*8,radius+age*(60+45*(e.strength||.25)),4+age*22,0,0,Math.PI*2);g.stroke();}
  g.restore();
 }
 function sphere(g,q,s,t){
  const compressionAge=s.age,amplitude=Math.sin(Math.PI*clamp(compressionAge/.07))*Math.exp(-compressionAge*13)*.17;
  const sx=1+amplitude,sy=1/(1+amplitude);
  g.save();
  g.globalAlpha=.22;g.fillStyle=s.color;g.shadowColor=s.color;g.shadowBlur=16;
  g.beginPath();g.ellipse(s.x,s.floorY+R+5,24,7,0,0,Math.PI*2);g.fill();
  g.restore();
  // Short exposure trail records the actual trajectory, including the bounce cusp.
  g.save();g.strokeStyle=s.color;g.lineWidth=3;g.lineCap='round';g.globalAlpha=.22;
  g.beginPath();
  for(let j=8;j>=0;j--){const old=flight(q,Math.max(0,t-j*.005));if(j===8)g.moveTo(old.x,old.y);else g.lineTo(old.x,old.y);}g.stroke();g.restore();
  g.save();g.translate(s.x,s.y);g.scale(sx,sy);
  const halo=g.createRadialGradient(0,0,4,0,0,R*2.8);halo.addColorStop(0,s.color+'a0');halo.addColorStop(.4,s.color+'50');halo.addColorStop(1,s.color+'00');
  g.fillStyle=halo;g.fillRect(-R*3,-R*3,R*6,R*6);
  g.beginPath();g.arc(0,0,R,0,Math.PI*2);g.clip();
  const ball=g.createRadialGradient(-7,-8,1,4,5,29);ball.addColorStop(0,'#ffffff');ball.addColorStop(.23,'#f1faff');ball.addColorStop(.47,s.color);ball.addColorStop(1,'#16203c');
  g.fillStyle=ball;g.fillRect(-R,-R,R*2,R*2);
  g.strokeStyle='#ffffffa0';g.lineWidth=1.5;g.beginPath();g.ellipse(0,0,R*.56,R*1.1,(s.x/R)%(Math.PI*2),0,Math.PI*2);g.stroke();
  g.restore();
 }
 function draw(g,p,t,fallback,providedView){
  const q=plan(g,p,fallback),s=flight(q,t),cam=providedView||camera(q,t);
  g.save();
  // Every word keeps its world coordinates; this one shared view transforms the whole foreground.
  const shade=g.createLinearGradient(0,180,0,H);shade.addColorStop(0,'rgba(3,9,18,0)');shade.addColorStop(.44,'rgba(3,9,18,.1)');shade.addColorStop(1,'rgba(3,9,18,.3)');g.fillStyle=shade;g.fillRect(0,0,W,H);
  g.translate(-cam.x,-cam.y);
  const left=upper(q.events.map(e=>e.x),cam.x-340),right=upper(q.events.map(e=>e.x),cam.x+W+340);
  for(let i=Math.max(0,left-1);i<Math.min(q.events.length,right+1);i++){
   const e=q.events[i];if(e.neutral)neutralStep(g,e,t);else drawWord(g,e,t);
  }
  sphere(g,q,s,t);g.restore();
  g.save();g.font='700 24px '+q.family;g.fillStyle='#fff4df';g.shadowColor='#000';g.shadowBlur=10;g.textAlign='left';g.fillText('HỒNG NHAN',50,54);
  g.font='500 12px sans-serif';g.fillStyle='#dedce3';g.fillText('JACK - J97 × NESS',51,77);g.restore();
 }
 function inspect(g,p,t,fallback){
  const q=plan(g,p,fallback),s=flight(q,t),cam=camera(q,t);
  return {time:t,x:s.x,y:s.y,floorY:s.floorY,vx:s.vx,vy:s.vy,gravity:G,color:s.color,
   currentWord:s.a.neutral?null:s.a.sourceText,nextWord:s.b.neutral?null:s.b.sourceText,cue:s.a.cueId||null,
   impactTime:s.a.time,ballRadius:R,wordCount:q.words.length,steps:q.events.length,camera:cam,
   phase:s.vy<0?'rebounding':'falling',compression:0,wordWorldPositionFixed:true,
   beatContact:!!s.a.beat,beatStrength:s.a.strength||0,beatBpm:p.staircaseLyrics?.beatMap?.bpm||null,futureTextColor:'#ffffff',cameraSmoothing:'stationary world shots and C2 camera pans; no word translation',contact:s.a.neutral?null:{x:s.a.x,y:s.a.hitY,glyphSupport:s.a.support,worldGlyphY:s.a.y+s.a.support.y}};
 }
 function view(g,p,t,fallback){return camera(plan(g,p,fallback),t);}
 return {draw,inspect,makePlan,flight,camera,view,compression,constants:{W,H,R,G,SIZE,PALETTE}};
});
