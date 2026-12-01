
/* Real-audio multicolor bars share the established spectrum renderer and source-song clock. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.HorizonWaves=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const audioAssets=new Map();
 const W=1600,H=900,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,u)=>a+(b-a)*u;
 const smooth=v=>{v=clamp(v);return v*v*v*(10+v*(-15+6*v));};
 async function loadMedia(p){
  const cfg=p.instrumentalWaves;if(!cfg?.enabled||cfg.audio)return;
  const path=cfg.audioDataUrl;if(!path)throw Error('Missing instrumental audio analysis');
  if(audioAssets.has(path))return;
  const url=new URL(path,location.href);if(url.origin!==location.origin)throw Error('Audio analysis must be local');
  const response=await fetch(url);if(!response.ok)throw Error('Instrumental audio analysis unavailable');
  const data=await response.json();if(!data.segments?.length||data.bands!==48)throw Error('Invalid instrumental audio analysis');
  audioAssets.set(path,data);
 }
 function sample(p,t,ignoreTitle=false){
  const cfg=p.instrumentalWaves,data=cfg?.audio||audioAssets.get(cfg?.audioDataUrl);if(!cfg?.enabled||!data)return null;
  if(!ignoreTitle&&p.lyricTitle?.enabled&&t>=p.lyricTitle.start&&t<p.lyricTitle.end)return null;
  const segment=data.segments.find(s=>t>=s.start&&t<=s.end);if(!segment)return null;
  // The entrance leaves room for the last flock; the exit clears before the next phrase rises.
  const opacity=clamp(smooth((t-segment.start-(cfg.startDelaySeconds??.22))/(cfg.fadeInSeconds??.85))*smooth((segment.end-.42-t)/.72));
  if(opacity<=0)return null;
  if(p.lyrics.some(c=>!(c.displayPosition==='upper'||(p.upperChant?.enabled&&/^(?:n[àáa],?\s*)+$/iu.test(c.text.trim())))&&t>=c.start-.28&&t<c.end))return null;
  const pos=clamp((t-segment.start)*data.fps,0,segment.values.length-1),index=Math.floor(pos),u=pos-index;
  const a=segment.values[index],b=segment.values[Math.min(index+1,segment.values.length-1)];
  const bands=a.map((v,i)=>mix(v,b[i],u)/255),energy=mix(segment.energy[index],segment.energy[Math.min(index+1,segment.energy.length-1)],u)/255;
  const average=(lo,hi)=>bands.slice(lo,hi).reduce((a,b)=>a+b,0)/(hi-lo);
  return {opacity,energy,bands,beatTimes:segment.beatTimes,bass:average(0,10),mid:average(10,32),treble:average(32,48),start:segment.start,end:segment.end,index};
 }
 function frequency(bands,u){
  const x=clamp(u,0,1)*(bands.length-1),i=Math.floor(x);
  return mix(bands[i],bands[Math.min(bands.length-1,i+1)],x-i);
 }
 function bars(p,s){
  const half=28,values=[];
  for(let i=0;i<half;i++)values.push(frequency(s.bands,i/(half-1))*255);
  return [...values.slice().reverse(),...values];
 }
 function accents(p,t,s){
  if(!p.instrumentalWaves?.beatAccents?.enabled)return [];
  const cfg=p.instrumentalWaves.beatAccents;
  const beats=s.beatTimes||p.battlefieldLyrics?.balanceBeatTimes||[],items=[];
  let lo=0,hi=beats.length;while(lo<hi){const m=(lo+hi)>>1;if(beats[m]<=t)lo=m+1;else hi=m;}
  for(let i=Math.max(0,lo-6);i<lo;i++){
   const born=beats[i],age=t-born;if(age<0||age>1.6)continue;
   const originSample=sample(p,born+.001);if(!originSample)continue;
   const values=bars(p,originSample),count=values.length,step=1030/count;
   for(let k=0;k<(cfg.perBeat??4);k++){
    const seed=((Math.imul(i*719+k*233+31,1664525)+1013904223)>>>0)/4294967296;
    const band=(i*11+k*13)%count,value=values[band]/255,life=1.05+seed*.45;
    if(age>=life)continue;
    const originX=800-515+band*step+step*.24,originY=515-(8+value*146);
    const x=originX+(seed-.5)*90*age+Math.sin(seed*17+age*3)*age*12;
    const y=originY-(85+value*65)*age-30*age*age;
    items.push({kind:k%2?'note':cfg.flowers?'flower':(p.instrumentalWaves.beatAccents.confetti?'confetti':p.instrumentalWaves.beatAccents.fireworks?'firework':'bird'),birth:born,age,life,x,y,originX,originY,seed,band,alpha:s.opacity*(1-smooth((age-life+.30)/.30))*smooth(age/.07),
     color:p.instrumentalWaves.colors[Math.min(p.instrumentalWaves.colors.length-1,Math.floor(band/count*p.instrumentalWaves.colors.length))],size:k%2?17+seed*5:11+seed*4});
   }
  }
  return items;
 }
 function drawNote(g,n){
  g.save();g.translate(n.x,n.y);g.rotate(Math.sin(n.age*3+n.seed*5)*.14);g.scale(n.size/20,n.size/20);
  g.fillStyle=n.color;g.strokeStyle=n.color;g.lineWidth=1.9;g.lineCap='round';
  g.beginPath();g.ellipse(-3,4,4,2.8,-.35,0,Math.PI*2);g.fill();
  g.beginPath();g.moveTo(.5,3);g.lineTo(.5,-12);g.bezierCurveTo(8,-9,9,-5,5,-2);g.stroke();g.restore();
 }
 function drawAccents(g,p,t,s){
  const items=accents(p,t,s);g.save();
  for(const item of items){
   const upperLyrics=p.lyrics.some(c=>(c.displayPosition==='upper'||(p.upperChant?.enabled&&/^(?:n[àáa],?\s*)+$/iu.test(c.text.trim())))&&t>=c.start-.28&&t<c.end);
   g.globalAlpha=item.alpha*(upperLyrics?smooth((item.y-280)/40):1);g.fillStyle=item.color;g.shadowColor=item.color;g.shadowBlur=3;
   if(item.kind==='bird')BattlefieldScene.drawSwallow(g,item.x,item.y,item.size,.5+.5*Math.sin(item.age*27+item.seed*6.28),-.12+(item.seed-.5)*.6);
   else if(item.kind==='flower'){
    g.save();
    g.translate(item.x,item.y);
    g.rotate(item.seed*6+item.age*.8);
    const r=item.size*.82;
    for(let petal=0;petal<5;petal++){
     g.beginPath();
     g.ellipse(0,-r*.48,r*.34,r*.54,0,0,Math.PI*2);
     g.fill();
     g.rotate(Math.PI*2/5);
    }
    g.fillStyle='#fff2bd';
    g.beginPath();g.arc(0,0,r*.23,0,Math.PI*2);g.fill();
    g.restore();
   }
   else if(item.kind==='confetti'){
    g.save();g.shadowBlur=0;g.translate(item.x,item.y);
    for(let k=0;k<5;k++)LyricConfetti.paper(g,{x:0,y:0,vx:(k-2)*32,vy:-65,color:item.color,life:item.life+.2,size:4+item.seed*2,phase:item.seed*12+k,spin:(k-2)*2,kind:['star','curl','fleck','circle','fleck'][k]},item.age);
    g.restore();
   }
   else if(item.kind==='firework'){
    g.save();g.translate(item.x,item.y);g.lineWidth=1;g.lineCap='round';
    const expansion=7+item.age*22;
    for(let ray=0;ray<9;ray++){
     const angle=ray*Math.PI*2/9+item.seed*3;
     const x=Math.cos(angle)*expansion,y=Math.sin(angle)*expansion+item.age*item.age*10;
     g.beginPath();g.moveTo(x*.45,y*.45);g.lineTo(x,y);g.strokeStyle=item.color;g.stroke();
     g.fillRect(x-1,y-1,2,2);
    }
    g.restore();
   }
   else drawNote(g,item);
  }
  g.restore();
 }
 function draw(g,p,t){
  const s=sample(p,t);if(!s)return;
  const values=bars(p,s),cfg=p.instrumentalWaves;
  // Reuse the accepted multicolor bars from Hoa Lac Loi and the earlier videos.
  StoneShatter.spectrum(g,{...p,instrumentalSpectrum:{
   fps:1,centerY:515,showTitle:false,colors:cfg.colors,opacityOverride:s.opacity,
   segments:[{start:t-.5,end:t+.5,values:[values,values]}]
  }},t);
  drawAccents(g,p,t,s);
 }
 function inspect(p,t){
  const s=sample(p,t);if(!s)return {active:false,time:t};
  const values=bars(p,s),flying=accents(p,t,s);
  return {active:true,time:t,opacity:s.opacity,energy:s.energy,bass:s.bass,mid:s.mid,treble:s.treble,
   segment:[s.start,s.end],audioFrame:s.index,style:'multicolor-audio-spectrum-bars',barCount:values.length,
   maxBarHeight:8+Math.max(...values)/255*146,minBarHeight:8+Math.min(...values)/255*146,
   source:'real-audio-log-frequency-bands',renderer:'StoneShatter.spectrum',reference:'hoa-lac-loi',beatBirds:flying.filter(a=>a.kind==='bird').length,beatFlowers:flying.filter(a=>a.kind==='flower').length,beatNotes:flying.filter(a=>a.kind==='note').length,beatFireworks:flying.filter(a=>a.kind==='firework').length,beatConfetti:flying.filter(a=>a.kind==='confetti').length,darkOverlay:false};
 }
 return {loadMedia,draw,inspect,sample,bars,accents,frequency,drawNote};
});
