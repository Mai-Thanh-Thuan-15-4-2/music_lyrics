
/* Three supplied image layers share the audio beat clock. No screen shake or beat zoom. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.BattlefieldScene=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const W=1600,H=900,assets=new Map();
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 function upper(a,t){let l=0,h=a.length;while(l<h){const m=(l+h)>>1;if(a[m].time<=t)l=m+1;else h=m;}return l;}
 async function loadMedia(p){
  const cfg=p.battlefieldScene;if(!cfg?.enabled)return;
  await Promise.all([cfg.background,cfg.tank.asset,cfg.soldier.asset].map(async asset=>{
   if(assets.has(asset))return assets.get(asset).ready;
   const url=new URL(asset,location.href);if(url.origin!==location.origin)throw Error('Battlefield layer must be a local asset');
   const img=new Image(),ready=new Promise((resolve,reject)=>{img.onload=()=>resolve(img);img.onerror=()=>{assets.delete(asset);reject(Error('Missing battlefield layer '+asset));}});
   assets.set(asset,{img,ready});img.src=url.href;await ready;
  }));
 }
 function response(age,tau){
  if(age<=0||age>tau*12)return 0;
  const u=age/tau;return u*u*Math.exp(2-2*u);
 }
 function state(p,t,view){
  const beats=p.battlefieldScene?.beatMap?.beats||p.staircaseLyrics?.beatMap?.beats||[],index=upper(beats,t)-1;
  let kick=0,body=0;
  for(let j=index;j>=Math.max(0,index-5);j--){
   const age=t-beats[j].time;if(age>1.1)break;
   const strength=beats[j].strength||.25;
   kick+=strength*response(age,.043);body+=strength*response(age,.085);
  }
  kick=clamp(kick);body=clamp(body);
  return {kick,body,beatTime:index>=0?beats[index].time:null,
   tank:{dx:Math.sin(t*.11)*1.3-(view?.x||0)*.0026,dy:-2.1*body-(view?.y||0)*.0026,rotation:.0009*body},
   soldier:{dx:Math.sin(t*.095+.6)*1.1-(view?.x||0)*.0032,dy:-.8*body-(view?.y||0)*.0032,scale:1+.0012*body},
   background:{dx:Math.sin(t*.07)*.6-(view?.x||0)*.0014,dy:Math.cos(t*.06)*.3-(view?.y||0)*.0014}};
 }
 function layer(g,cfg,motion,scale=1){
  const asset=assets.get(cfg.asset)?.img;if(!asset)return;
  const w=cfg.width,h=w*asset.naturalHeight/asset.naturalWidth;
  const ax=cfg.x+w/2,ay=cfg.y+h;
  g.save();g.translate(ax+motion.dx,ay+motion.dy);
  if(motion.rotation)g.rotate(motion.rotation);g.scale(scale,scale);
  g.drawImage(asset,-w/2,-h,w,h);g.restore();
 }
 function draw(g,p,t,view){
  const cfg=p.battlefieldScene;if(!cfg?.enabled)return;
  const q=state(p,t,view),bg=assets.get(cfg.background)?.img;
  g.save();g.fillStyle='#0a101c';g.fillRect(0,0,W,H);
  if(bg){
   const overscan=1.02+2*(view?.worldWidth||0)*.0014/W;
   const scale=Math.max(W/bg.naturalWidth,H/bg.naturalHeight)*overscan,w=bg.naturalWidth*scale,h=bg.naturalHeight*scale;
   g.drawImage(bg,(W-w)/2+q.background.dx,(H-h)/2+q.background.dy,w,h);
  }
  // Embers remain behind the cutouts and away from the central lyric band.
  g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<22;i++){
   const life=(t*.23+i*.61803398875)%1;
   const x=(i%2?1485:130)+Math.sin(i*9.1+life*4)*48,y=700-life*170;
   const alpha=Math.sin(life*Math.PI)*(.12+.20*q.kick);
   g.globalAlpha=alpha;g.fillStyle=i%3?'#ff9c49':'#ffd293';
   g.beginPath();g.arc(x,y,.8+(i%3)*.4,0,Math.PI*2);g.fill();
  }
  g.restore();
  layer(g,cfg.tank,q.tank);
  const tank=cfg.tank,ratio=tank.width/986;
  const lampX=tank.x+q.tank.dx+290*ratio,lampY=tank.y+q.tank.dy+422*ratio;
  const glow=g.createRadialGradient(lampX,lampY,1,lampX,lampY,31+18*q.kick);
  glow.addColorStop(0,'rgba(255,226,141,'+(.18+.35*q.kick)+')');
  glow.addColorStop(.3,'rgba(255,164,62,'+(.04+.1*q.kick)+')');glow.addColorStop(1,'rgba(255,133,38,0)');
  g.fillStyle=glow;g.fillRect(lampX-52,lampY-52,104,104);
  layer(g,cfg.soldier,q.soldier,q.soldier.scale);
  g.fillStyle='rgba(3,8,17,'+clamp((Number(p.dim)||0)/100,0,.8)+')';g.fillRect(0,0,W,H);g.restore();
 }
 function inspect(p,t){
  const q=state(p,t),cfg=p.battlefieldScene||{};
  return {...q,ready:[cfg.background,cfg.tank?.asset,cfg.soldier?.asset].every(a=>assets.has(a)),
   layers:['battlefield','tank','soldier'],screenShake:false,beatZoom:false};
 }
 const unit=v=>Math.max(0,Math.min(1,v));
 const smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function phraseExitStart(cue){return cue.end-Math.min(.30,(cue.end-cue.start)*.32);}
 function balancePhase(p,t){
  const times=p?.battlefieldLyrics?.balanceBeatTimes;
  if(!times||times.length<2)return t*(Number(p?.battlefieldLyrics?.balanceBpm)||140.187)/60;
  let lo=0,hi=times.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(times[mid]<=t)lo=mid+1;else hi=mid;}
  const i=Math.min(times.length-2,Math.max(0,lo-1)),dt=times[i+1]-times[i];
  if(t<times[0])return (t-times[0])/(times[1]-times[0]);
  if(t>times.at(-1))return times.length-1+(t-times.at(-1))/(times.at(-1)-times.at(-2));
  const u=unit((t-times[i])/dt),u2=u*u,u3=u2*u;
  const m0=i?2/(times[i+1]-times[i-1]):1/dt;
  const m1=i+2<times.length?2/(times[i+2]-times[i]):1/dt;
  return (2*u3-3*u2+1)*i+(u3-2*u2+u)*dt*m0+(-2*u3+3*u2)*(i+1)+(u3-u2)*dt*m1;
 }
 function phrasePose(cue,t,p){
  const duration=cue.end-cue.start,entry=Math.min(.44,duration*.42),u=smooth((t-cue.start)/entry);
  const local=Math.max(0,t-cue.start);
  const degrees=Number(p?.battlefieldLyrics?.balanceTiltDegrees)||.35;
  const balanceStart=cue.start+entry,age=Math.max(0,t-balanceStart);
  // Keep a natural slow period; a short phrase must never squeeze an entire oscillation into its duration.
  const beatsPerCycle=Number(p?.battlefieldLyrics?.balanceBeatsPerCycle)||6;
  const progress=unit((balancePhase(p,t)-balancePhase(p,balanceStart))/beatsPerCycle);
  const envelope=smooth(age/.5)*(1-smooth((progress-.65)/.35));
  const tilt=degrees*Math.PI/180*Math.sin(Math.PI*2*progress)*envelope;
  const centerY=cue.displayPosition==='upper'?215:H/2;
  return {x:W/2,y:centerY+112*(1-u),scale:.32+.68*u,angle:tilt,alpha:smooth((t-cue.start)/Math.min(.20,entry*.72))};
 }
 function isUpperChant(c,p){
  return !!p.upperChant?.enabled&&(c.lyricRole===p.upperChant.role||/^(?:n[àáa],?\s*)+$/iu.test(c.text.trim()));
 }
 const swallowArt=new WeakMap();
 function swallowLayout(g,cue,p,fallback){
  const family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback;
  const text=cue.text.toLocaleUpperCase('vi-VN'),size=Number(cue.fontSize)||Number(p.battlefieldLyrics?.fontSize)||86;
  g.font='700 '+size+'px '+family;
  const measured=g.measureText(text).width,key=text+'|'+family+'|'+size+'|'+measured+'|'+p.textColor+'|'+JSON.stringify(cue.words?.map(w=>w.start));
  const cached=swallowArt.get(cue);if(cached?.key===key)return cached;
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(measured)+40;canvas.height=180;
  const c=canvas.getContext('2d',{willReadFrequently:true});c.font=g.font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=p.textColor||'#ffffff';c.fillText(text,canvas.width/2,90);
  const data=c.getImageData(0,0,canvas.width,canvas.height).data;
  let x0=canvas.width,y0=180,x1=0,y1=0;
  for(let y=0;y<180;y++)for(let x=0;x<canvas.width;x++)if(data[(y*canvas.width+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const birds=[],cell=18,tokens=text.split(/\s+/),words=[];
  const random=n=>{let k=(n^Math.imul(Number(cue.id)+1,374761393))>>>0;k=Math.imul(k^(k>>>13),1274126177);return ((k^(k>>>16))>>>0)/4294967296;};
  tokens.forEach((token,index)=>{
   const prefix=tokens.slice(0,index).join(' ')+(index?' ':'');
   const left=canvas.width/2-measured/2+g.measureText(prefix).width,right=left+g.measureText(token).width;
   const word={index,text:cue.words?.[index]?.word||token,onset:cue.words?.[index]?.start??cue.start+(cue.end-cue.start)*index/tokens.length,left:Math.max(0,Math.floor(left)-2),right:Math.min(canvas.width,Math.ceil(right)+2)};
   words.push(word);
   for(let y=y0;y<=y1;y+=cell)for(let x=word.left;x<word.right;x+=cell){
    const tileWidth=Math.min(cell,word.right-x);
    let weight=0,ax=0,ay=0;
    for(let yy=y;yy<Math.min(180,y+cell);yy++)for(let xx=x;xx<x+tileWidth;xx++){
     const alpha=data[(yy*canvas.width+xx)*4+3]/255;weight+=alpha;ax+=xx*alpha;ay+=yy*alpha;
    }
    if(weight<1)continue;
    const i=birds.length,seed=random(i*719+31),side=random(i*233+19)>.32?1:-1;
    birds.push({sx:x,sy:y,tileWidth,wordIndex:index,onset:word.onset,x:ax/weight,y:ay/weight,seed,birth:seed*.075,vx:side*(90+seed*190),vy:-170-random(i*379+43)*170,size:9+seed*5,life:.95+random(i*531+11)*.6});
   }
  });
  const result={key,canvas,birds,words,cell,centerX:(x0+x1)/2,centerY:(y0+y1)/2,bounds:[x0,y0,x1,y1]};
  swallowArt.set(cue,result);return result;
 }
 function drawSwallow(g,x,y,span,flap,angle){
  g.save();g.translate(x,y);g.rotate(angle);
  g.scale(span/20,span/20);
  const wing=-3-6*flap;
  // Swept pointed wings, compact body, and the split tail characteristic of a swallow.
  g.beginPath();g.moveTo(0,-3.8);
  g.quadraticCurveTo(-2,-2,-10,wing);g.quadraticCurveTo(-6,2,-1.4,1.4);
  g.lineTo(-3.2,6.8);g.lineTo(0,4.1);g.lineTo(3.2,6.8);g.lineTo(1.4,1.4);
  g.quadraticCurveTo(6,2,10,wing);g.quadraticCurveTo(2,-2,0,-3.8);g.closePath();g.fill();
  g.restore();
 }
 function swallowLyrics(g,p,t,fallback){
  const active=p.lyrics.find(c=>!isUpperChant(c,p)&&t>=c.start&&t<c.end);
  const perWord=p.battlefieldLyrics?.birdTrigger==='word-onset';
  const visible=p.lyrics.filter(c=>!isUpperChant(c,p)&&t>=c.start-(perWord ? .28 : 0)&&t<c.end+1.7);
  g.save();g.globalCompositeOperation='source-over';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;g.filter='none';
  for(const cue of visible){
   const erase=phraseExitStart(cue),elapsed=t-erase,art=swallowLayout(g,cue,p,fallback);
   const pose=perWord?phrasePose({...cue,start:cue.start-.28},Math.min(t,cue.end),p):phrasePose(cue,Math.min(t,erase),p);
   const incoming=active&&active!==cue&&active.start>cue.start;
   const call=cue.emphasis==='microphone-call',callRelease=cue.end-.17;
   if(call){
    const age=Math.max(0,t-cue.start);
    const pulse=1+.045*Math.sin(age*7)*Math.exp(-age*1.9);
    pose.scale*=pulse;
   }
   g.save();g.translate(pose.x,pose.y);g.rotate(pose.angle);g.scale(pose.scale||1,pose.scale||1);g.globalAlpha=pose.alpha;
   if(call&&t>=cue.start&&t<cue.end){
    g.save();g.strokeStyle=p.textColor||'#ffffff';g.lineWidth=1.25;
    for(let ring=0;ring<3;ring++){
     const age=t-cue.start-ring*.23;
     if(age<0||age>.65)continue;
     const progress=age/.65;
     g.globalAlpha=.18*(1-smooth(progress));
     g.beginPath();g.ellipse(0,0,(art.bounds[2]-art.bounds[0])/2+30+progress*95,56+progress*36,0,0,Math.PI*2);g.stroke();
    }
    g.restore();
   }
   if(perWord){
    for(const word of art.words)if(t<(call?callRelease:word.onset)){
     g.globalAlpha=pose.alpha;
     g.drawImage(art.canvas,word.left,0,word.right-word.left,180,word.left-art.centerX,-art.centerY,word.right-word.left,180);
    }
   }else if(elapsed<0)g.drawImage(art.canvas,-art.centerX,-art.centerY);
   if(perWord||elapsed>=0)for(const bird of art.birds){
    const age=perWord?t-(call?callRelease:bird.onset):elapsed-bird.birth;
    if(age<0){
     if(!perWord&&!incoming){g.globalAlpha=pose.alpha;g.drawImage(art.canvas,bird.sx,bird.sy,bird.tileWidth,art.cell,bird.sx-art.centerX,bird.sy-art.centerY,bird.tileWidth,art.cell);}continue;
    }
    if(age>bird.life)continue;
    const travel=age*age/(age+.12);
    const x=bird.x-art.centerX+bird.vx*travel+Math.sin(bird.seed*13+age*4)*age*15;
    const y=bird.y-art.centerY+bird.vy*travel-42*age*age;
    if(incoming&&y>-55)continue;
    const opacity=1-smooth((age-(bird.life-.28))/.28);
    g.globalAlpha=pose.alpha*opacity;g.fillStyle=p.textColor||'#ffffff';
    const flap=.5+.5*Math.sin(age*29+bird.seed*6.28);
    const angle=Math.atan2(bird.vy,bird.vx)+Math.PI/2;
    drawSwallow(g,x,y,bird.size*(1-.20*unit(age/bird.life)),flap,angle);
   }
   g.restore();
  }
  g.restore();
 }
 function inspectSwallows(g,p,t,fallback){
  const perWord=p.battlefieldLyrics?.birdTrigger==='word-onset';
  const cue=p.lyrics.find(c=>t>=c.start-(perWord ? .28 : 0)&&t<c.end)||p.lyrics.find(c=>t>=c.start&&t<c.end+1.7);
  if(!cue)return {cue:null,birds:0,released:0,words:[]};
  const art=swallowLayout(g,cue,p,fallback),elapsed=t-phraseExitStart(cue);
  const onset=bird=>cue.emphasis==='microphone-call'?cue.end-.17:bird.onset;
  const live=bird=>{const age=perWord?t-onset(bird):elapsed-bird.birth;return age>=0&&age<bird.life;};
  return {cue:cue.id,birds:art.birds.length,released:art.birds.filter(live).length,elapsed,trigger:perWord?'word-onset':'phrase-exit',
   words:art.words.map(w=>({text:w.text,onset:w.onset,converted:t>=(cue.emphasis==='microphone-call'?cue.end-.17:w.onset),birds:art.birds.filter(b=>b.wordIndex===w.index).length,released:art.birds.filter(b=>b.wordIndex===w.index&&live(b)).length})),
   wingSpan:[9,14],shape:'pointed-wings-and-forked-tail',pose:perWord?phrasePose({...cue,start:cue.start-.28},t,p):phrasePose(cue,t,p)};
 }
 const chantPlans=new WeakMap();
 function chantPlan(g,p,fallback){
  const cfg=p.upperChant;if(!cfg?.enabled)return null;
  const family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback,size=Number(cfg.fontSize)||54;
  g.font='700 '+size+'px '+family;
  const signature=family+'|'+size+'|'+g.measureText('NÀ NÁ NA').width;
  const old=chantPlans.get(p.lyrics);if(old?.signature===signature)return old;
  const marks=p.lyrics.filter(c=>isUpperChant(c,p)).flatMap(c=>c.words).sort((a,b)=>a.start-b.start);
  if(!marks.length)return null;
  const items=[];let distance=0,previous=null;
  for(const mark of marks){
   const text=mark.word.toLocaleUpperCase('vi-VN'),width=g.measureText(text).width;
   if(previous)distance+=(previous.width+width)/2+38;
   const item={...mark,text,width,distance};items.push(item);previous=item;
  }
  const first=items[0],last=items.at(-1);
  const speed=(last.distance-first.distance)/Math.max(.01,last.start-first.start);
  const start=first.start-880/speed,end=last.start+880/speed;
  const plan={signature,items,start,end,speed,anchorTime:first.start,anchorDistance:first.distance,family,size,cfg};
  chantPlans.set(p.lyrics,plan);return plan;
 }
 function chantTravel(q,t){return q.anchorDistance+(t-q.anchorTime)*q.speed;}

 function chantState(q,t){
  if(!q||t<q.start||t>=q.end)return [];
  const travel=chantTravel(q,t),base=Number(q.cfg.centerY)||190,amplitude=Number(q.cfg.waveAmplitude)||27;
  return q.items.map(w=>{
   const x=800+w.distance-travel,phase=(x-800)/210+(t-q.start)*.75;
   const y=base+amplitude*Math.sin(phase),angle=Math.atan(amplitude/210*Math.cos(phase))*.45;
   return {...w,x,y,angle,sung:t>=w.start,color:t>=w.start?(q.cfg.sungColor||'#ffe28b'):(q.cfg.color||'#ffffff'),opacity:smooth((x+60)/125)*smooth((1660-x)/125)};
  }).filter(w=>w.x>-100&&w.x<1700);
 }
 function upperChant(g,p,t,fallback){
  const q=chantPlan(g,p,fallback);if(!q)return;
  const items=chantState(q,t);
  g.save();g.font='700 '+q.size+'px '+q.family;g.textAlign='center';g.textBaseline='middle';g.fillStyle=q.cfg.color||'#ffffff';
  g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  for(const word of items){g.save();g.globalAlpha=word.opacity;g.fillStyle=word.color;g.translate(word.x,word.y);g.rotate(word.angle);g.fillText(word.text,0,0);g.restore();}
  g.restore();
 }
 function inspectUpperChant(g,p,t,fallback){
  const q=chantPlan(g,p,fallback);return {active:!!q&&t>=q.start&&t<q.end,wordCount:q?.items.length||0,range:q?[q.start,q.end]:null,speedPixelsPerSecond:q?.speed||0,speedMode:'constant',
   words:chantState(q,t).map(w=>({text:w.word,onset:w.start,x:w.x,y:w.y,opacity:w.opacity,sung:w.sung,color:w.color})),motion:'horizontal-sine-ribbon',convertsToBirds:false};
 }
 function titleMotion(p,t){
  const title=p.lyricTitle,age=t-title.start,remaining=title.end-t;
  if(title.motion==='audio-gradient'){
   const enter=smooth(age/1.3),exit=smooth(remaining/.85);
   return {x:800,y:450+34*(1-enter)-12*(1-exit),scale:.92+.08*enter,angle:0,alpha:smooth(age/.85)*exit,subtitleAlpha:smooth((age-.18)/1.05)*exit};
  }
  const arrival=1-Math.exp(-4.3*Math.max(0,age))*(Math.cos(age*6)+.72*Math.sin(age*6));
  let y=68*(1-arrival),scale=.88+.12*arrival,angle=-.056*Math.exp(-2.2*Math.max(0,age))*Math.cos(age*5.2);
  const pulse=(age,tau)=>age<0?0:(age/tau)*Math.exp(1-age/tau);
  for(const [index,hit] of (title.accents||[]).entries()){
   const dt=t-hit.time,impact=.75+.35*hit.strength;
   y-=9*impact*pulse(dt,.10);scale+=.018*impact*pulse(dt,.10);
   angle+=(index%2?-1:1)*.043*impact*pulse(dt,.22);
  }
  const exit=smooth(remaining/.85);y-=14*(1-exit);
  return {x:800,y:450+y,scale,angle,alpha:smooth(age/.70)*exit,subtitleAlpha:smooth((age-.18)/.85)*exit};
 }
 function titleGradientState(p,t,width){
  const title=p.lyricTitle,period=60/(p.battlefieldLyrics?.balanceBpm||130),phase=(t-title.start)/period*Math.PI*2/(title.gradient?.beatsPerCycle||8);
  const audio=typeof HorizonWaves!=='undefined'?HorizonWaves.sample(p,t,true):null;
  return {shift:Math.sin(phase)*width*.42,highlight:.04+.18*(audio?.bass||0),bass:audio?.bass||0,palette:title.gradient?.colors||['#ffd187','#ff91a5','#e4adff','#99eaff','#fff0b9']};
 }
 function titleGradient(g,p,t,width){
  const state=titleGradientState(p,t,width),gradient=g.createLinearGradient(-width*.62+state.shift,-90,width*.62+state.shift,45);
  state.palette.forEach((color,i)=>{const n=parseInt(color.slice(1),16),rgb=[n>>16,(n>>8)&255,n&255].map(v=>Math.round(v+(255-v)*state.highlight));gradient.addColorStop(i/(state.palette.length-1),'rgb('+rgb.join(',')+')');});
  return gradient;
 }
 function lyricExtras(g,p,t,fallback){
  const family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback;
  const title=p.lyricTitle;
  if(title?.enabled&&t>=title.start&&t<title.end){
   if(title.motion==='beat-spring'||title.motion==='audio-gradient'){
    const pose=titleMotion(p,t);g.save();g.translate(pose.x,pose.y);g.scale(pose.scale,pose.scale);
    g.translate(0,80);g.rotate(pose.angle);g.translate(0,-80);
    g.textAlign='center';g.textBaseline='middle';g.globalAlpha=pose.alpha;
    g.font='700 132px '+family;const heading=title.title||p.songTitle.toLocaleUpperCase('vi-VN');g.fillStyle=title.motion==='audio-gradient'?titleGradient(g,p,t,g.measureText(heading).width):'#fff2c9';g.fillText(heading,0,-55);
    g.globalAlpha=pose.subtitleAlpha;g.font='500 27px '+family;const subtitle=title.subtitle||p.artist;g.fillStyle=title.motion==='audio-gradient'?titleGradient(g,p,t,g.measureText(subtitle).width):'#f6d293';g.fillText(subtitle,0,55);g.restore();
   }else{
   const age=t-title.start,remaining=title.end-t,alpha=smooth(age/.7)*smooth(remaining/.55);
   const soft=title.motion==='soft-rise',enter=smooth(age/1.45),exit=smooth(remaining/.85);
   g.save();g.textAlign='center';g.textBaseline='middle';
   g.translate(800,450+(soft?32*(1-enter)-12*(1-exit):0));
   const scale=soft?.93+.07*enter+.018*smooth((age-1.45)/Math.max(1,title.end-title.start-1.45)):1;g.scale(scale,scale);
   if(soft&&title.beatTilt){
    const beats=p.battlefieldLyrics?.balanceBeatTimes||[],period=60/(p.battlefieldLyrics?.balanceBpm||130);
    const beatAt=time=>{let lo=0,hi=beats.length;while(lo<hi){const m=(lo+hi)>>1;if(beats[m]<=time)lo=m+1;else hi=m;}const i=Math.max(0,lo-1),a=beats[i]??0,b=beats[i+1]??(a+period);return i+(time-a)/Math.max(.05,b-a);};
    const phase=(beatAt(t)-beatAt(title.start))/8,envelope=smooth(age/1.2)*smooth((2-phase)*8*period/1.2);
    if(phase>=0&&phase<2)g.rotate(Math.sin(phase*Math.PI*2)*.013*envelope);
   }
   g.globalAlpha=soft?smooth(age/1.05)*exit:alpha;
   g.font='700 132px '+family;g.fillStyle='#fff2c9';g.fillText(title.title||p.songTitle.toLocaleUpperCase('vi-VN'),0,-55);
   g.globalAlpha=soft?smooth((age-.24)/1.10)*exit:alpha;
   g.font='500 27px '+family;g.fillStyle='#f6d293';g.fillText(title.subtitle||p.artist,0,55+(soft?8*(1-enter):0));g.restore();
   }
  }
  for(const cue of p.backingVocals||[]){
   if(t<cue.start||t>=cue.end)continue;
   g.save();g.globalAlpha=smooth((t-cue.start)/.1)*smooth((cue.end-t)/.12);
   g.font='600 39px '+family;g.textAlign='center';g.textBaseline='middle';g.fillStyle=p.textColor||'#ffffff';
   g.fillText(cue.text.toLocaleUpperCase('vi-VN'),800,285);g.restore();
  }
 }
 function lyrics(g,p,t,fallback){
  lyricExtras(g,p,t,fallback);
  if(p.battlefieldLyrics?.exitEffect==='word-confetti'){if(p.lyricPerformance?.enabled){if(p.lyricPerformance.sungEffect==='falling-flower'){FallingLyrics.draw(g,p,t,fallback);}else if(p.lyricPerformance.sungEffect==='alarm-wheel'){LyricWheel.draw(g,p,t,fallback);}else if(['alternating-horizontal','continuous-ribbon'].includes(p.lyricPerformance.sungEffect)){LyricScroll.draw(g,p,t,fallback);}else LyricArc.draw(g,p,t,fallback);LyricConfetti.draw(g,p,t,fallback,true);}else LyricConfetti.draw(g,p,t,fallback);return;}
  if(p.battlefieldLyrics?.exitEffect==='word-fireworks'){LyricFireworks.draw(g,p,t,fallback);return;}
  if(p.battlefieldLyrics?.exitEffect==='swallow-flock'){swallowLyrics(g,p,t,fallback);upperChant(g,p,t,fallback);return;}
  const active=p.lyrics.find(c=>t>=c.start&&t<c.end);
  const visible=p.lyrics.filter(c=>t>=c.start&&t<phraseExitStart(c)+1.25);
  if(!visible.length)return;
  g.save();g.globalCompositeOperation='source-over';g.filter='none';
  g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=0;g.shadowOffsetY=0;
  if(active){
   const shade=g.createLinearGradient(0,355,0,545);shade.addColorStop(0,'rgba(3,8,16,0)');shade.addColorStop(.5,'rgba(3,8,16,.22)');shade.addColorStop(1,'rgba(3,8,16,0)');
   g.fillStyle=shade;g.fillRect(0,355,W,190);
  }
  const params={...p,uppercase:true,cleanDustTypography:true,wordCracks:{enabled:false}};
  const items=visible.map(cue=>{
   const eraseStart=phraseExitStart(cue),pose=phrasePose(cue,Math.min(t,eraseStart),p);
   return {cue,size:Number(p.battlefieldLyrics?.fontSize)||86,color:p.textColor||'#ffffff',pose:{...pose,scale:pose.scale||1},elapsed:t-eraseStart};
  });
  TelegramDust.drawItems(g,params,t,fallback,items);
  g.restore();
 }
 function inspectLyrics(g,p,t,fallback){
  const cue=p.lyrics.find(c=>t>=c.start&&t<c.end);if(!cue)return {cue:null};
  const pose=phrasePose(cue,t,p),size=Number(p.battlefieldLyrics?.fontSize)||86;
  const family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback;
  g.save();g.font='700 '+size+'px '+family;const width=g.measureText(cue.text.toLocaleUpperCase('vi-VN')).width;g.restore();
  return {cue:cue.id,text:cue.text,fontSize:size,inkWidth:width,center:[pose.x,pose.y],scale:pose.scale,angleDegrees:pose.angle*180/Math.PI,alpha:pose.alpha,exitStart:phraseExitStart(cue),exitStyle:p.battlefieldLyrics?.exitEffect==='swallow-flock'?'swallow-flock':'hoa-lac-loi-original-telegram-dust',engine:p.battlefieldLyrics?.exitEffect==='swallow-flock'?'BattlefieldScene.swallowLyrics':'TelegramDust.drawItems',releaseSweepSeconds:.22,particleTailSeconds:p.battlefieldLyrics?.exitEffect==='swallow-flock'?1.7:1.25,cleanTypography:true};
 }
 return {loadMedia,draw,titleMotion,titleGradientState,lyrics,inspectLyrics,inspectSwallows,inspectUpperChant,phrasePose,balancePhase,drawSwallow,inspect,state,response};
});
