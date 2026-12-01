
/* Animated scooter travels a fixed road; sung words are struck, lifted, and dissolved on the audio clock. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.RoadLyrics=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const W=1600,H=900,SIZE=62,NOSE=76,cache=new WeakMap(),assets=new Map();
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u;
 const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
 function upper(a,t){let l=0,h=a.length;while(l<h){let m=(l+h)>>1;if(a[m]<=t)l=m+1;else h=m;}return l;}
 function roadY(x){return 705+60*Math.sin(x/1150)+28*Math.sin(x/430+.45);}
 function roadSlope(x){return 60/1150*Math.cos(x/1150)+28/430*Math.cos(x/430+.45);}
 function clearOutside(g,w,h){
  const image=g.getImageData(0,0,w,h),d=image.data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
  let head=0,tail=0;
  const white=i=>{let k=i*4;return d[k]>238&&d[k+1]>238&&d[k+2]>238;};
  function push(i){if(!seen[i]&&white(i)){seen[i]=1;queue[tail++]=i;}}
  for(let x=0;x<w;x++){push(x);push((h-1)*w+x);}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1);}
  while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w);d[i*4+3]=0;if(x)push(i-1);if(x+1<w)push(i+1);if(y)push(i-w);if(y+1<h)push(i+w);}
  let x0=w,y0=h,x1=0,y1=0,opaqueWhite=0;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x,k=i*4;if(!d[k+3])continue;
   const lo=Math.min(d[k],d[k+1],d[k+2]),hi=Math.max(d[k],d[k+1],d[k+2]);
   if(lo>130&&hi-lo<22&&(seen[i-1]||seen[i+1]||seen[i-w]||seen[i+w])){d[k]=d[k+1]=d[k+2]=0;d[k+3]=255-lo;}
   if(d[k+3]>40){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
   if(lo>246&&d[k+3]>240)opaqueWhite++;
  }
  g.putImageData(image,0,0);
  let transparent=0;for(let k=3;k<d.length;k+=4)if(d[k]===0)transparent++;
  return {x0,y0,x1,y1,opaqueWhite,removed:tail,transparent};
 }
 async function loadMedia(p){
  if(p.motionTheme!=='road-lyrics')return;
  const asset=p.roadLyrics?.vehicleAsset;if(!asset)throw Error('Missing vehicle GIF');
  if(assets.has(asset))return assets.get(asset).ready;
  const entry={ready:null};
  entry.ready=(async()=>{
   const url=new URL(asset,location.href);if(url.origin!==location.origin)throw Error('Vehicle must be a local asset');
   const response=await fetch(url);if(!response.ok)throw Error('Vehicle GIF unavailable');
   if(!('ImageDecoder' in globalThis))throw Error('Animated GIF decoding is unavailable');
   const decoder=new ImageDecoder({data:await response.arrayBuffer(),type:'image/gif'});await decoder.tracks.ready;
   const frames=[],ends=[];let duration=0,x0=Infinity,y0=Infinity,x1=0,y1=0,white=0,removed=0,transparent=0;
   for(let i=0;i<decoder.tracks.selectedTrack.frameCount;i++){
    const {image}=await decoder.decode({frameIndex:i}),canvas=document.createElement('canvas');
    canvas.width=image.displayWidth;canvas.height=image.displayHeight;
    const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);
    const bounds=clearOutside(g,canvas.width,canvas.height);
    x0=Math.min(x0,bounds.x0);y0=Math.min(y0,bounds.y0);x1=Math.max(x1,bounds.x1);y1=Math.max(y1,bounds.y1);
    white+=bounds.opaqueWhite;removed+=bounds.removed;transparent+=bounds.transparent;
    duration+=Math.max(.02,(image.duration||90000)/1e6);ends.push(duration);frames.push(canvas);image.close();
   }
   decoder.close();Object.assign(entry,{frames,ends,duration,crop:{x:x0-2,y:y0-2,w:x1-x0+5,h:y1-y0+5},opaqueWhite:white,removed,transparent});
  })();assets.set(asset,entry);return entry.ready;
 }
 function motionCurve(events){
  const times=events.map(e=>e.time),x=events.map(e=>e.vehicleX),d=[],m=[];
  for(let i=0;i<x.length-1;i++)d.push((x[i+1]-x[i])/(times[i+1]-times[i]));
  m[0]=d[0];m[x.length-1]=d.at(-1);
  for(let i=1;i<x.length-1;i++){const a=times[i]-times[i-1],b=times[i+1]-times[i];m[i]=3*(a+b)/((2*b+a)/d[i-1]+(b+2*a)/d[i]);}
  return t=>{
   const i=Math.min(events.length-2,Math.max(0,upper(times,t)-1)),dt=times[i+1]-times[i],u=clamp((t-times[i])/dt),u2=u*u,u3=u2*u;
   const at=(2*u3-3*u2+1)*x[i]+(u3-2*u2+u)*dt*m[i]+(-2*u3+3*u2)*x[i+1]+(u3-u2)*dt*m[i+1];
   const v=((6*u2-6*u)*x[i]+(3*u2-4*u+1)*dt*m[i]+(-6*u2+6*u)*x[i+1]+(3*u2-2*u)*dt*m[i+1])/dt;
   return {x:at,speed:v,index:i};
  };
 }
 function makePlan(p,measure){
  const q=StaircaseLyrics.makePlan(p,measure);
  const vehicleScale=(Number(p.roadLyrics?.vehicleHeight)||176)/176;
  q.nose=NOSE*vehicleScale;q.hitHeight=86*vehicleScale;
  for(const e of q.events)e.vehicleX=e.x-e.width/2-q.nose;
  q.travel=motionCurve(q.events);q.flights=[];
  for(let i=0;i<p.lyrics.length;i++){
   if(i%5!==2)continue;
   const cue=p.lyrics[i],start=Math.max(0,(cue.words?.[1]?.start??cue.start)-.18),end=Math.min(cue.end+.12,start+1.65);
   if(end-start<1)continue;
   const x0=q.travel(start).x,x1=q.travel(end).x,y0=roadY(x0),y1=roadY(x1),dt=end-start;
   q.flights.push({start,end,x0,x1,y0,y1,g:430,vy0:(y1-y0)/dt-.5*430*dt});
  }
  for(const w of q.words){
   const f=floor(q,w.time);
   w.roadWordY=f.y-q.hitHeight;
  }
  buildContinuousView(q);
  return q;
 }
 function floor(q,t){
  const travel=q.travel(t),f=q.flights.find(f=>t>=f.start&&t<=f.end);
  if(f){
   const u=clamp((t-f.start)/(f.end-f.start)),height=135;
   const lift=64*height*u*u*u*(1-u)*(1-u)*(1-u);
   const liftVelocity=192*height*u*u*(1-u)*(1-u)*(1-2*u)/(f.end-f.start);
   return {...travel,y:roadY(travel.x)-lift,vy:roadSlope(travel.x)*travel.speed-liftVelocity,airborne:true,flight:f};
  }
  return {...travel,y:roadY(travel.x),vy:roadSlope(travel.x)*travel.speed,airborne:false};
 }
 function raster(text,g,font,color){
  g.font=font;const width=Math.ceil(g.measureText(text).width),canvas=document.createElement('canvas');canvas.width=width+24;canvas.height=110;
  const h=canvas.getContext('2d');h.font=font;h.textAlign='center';h.textBaseline='middle';h.fillStyle='#ffffff';h.fillText(text,canvas.width/2,55);
  const colored=document.createElement('canvas');colored.width=canvas.width;colored.height=canvas.height;
  const c=colored.getContext('2d');c.drawImage(canvas,0,0);c.globalCompositeOperation='source-in';c.fillStyle=color;c.fillRect(0,0,colored.width,colored.height);
  return {width,whiteArt:canvas,art:colored,artWidth:canvas.width,artHeight:canvas.height};
 }
 function plan(g,p,fallback){
  const family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback;g.font='700 '+SIZE+'px '+family;
  const key=family+'|'+g.measureText('NGƯỜI LÍNH ĐƯỜNG LỘ').width+'|'+p.duration+'|'+(Number(p.roadLyrics?.vehicleHeight)||176);
  const old=cache.get(p.lyrics);if(old?.key===key)return old;
  const q=makePlan(p,(text,size,color)=>raster(text,g,'700 '+SIZE+'px '+family,color));q.key=key;q.family=family;cache.set(p.lyrics,q);return q;
 }
 function buildContinuousView(q){
  const fps=60,n=Math.ceil(q.duration*fps)+2,rawX=[],rawAngle=[];
  for(let i=0;i<n;i++){
   const s=floor(q,Math.min(q.duration,i/fps));rawX.push(s.x);rawAngle.push(clamp(Math.atan2(s.vy,Math.max(150,s.speed)),-.26,.26));
  }
  function filter(raw,radius,sigma){
   const weights=[];let sum=0;
   for(let j=-radius;j<=radius;j++){const v=Math.exp(-.5*(j/sigma)**2);weights.push(v);sum+=v;}
   return raw.map((_,i)=>{let v=0;for(let j=-radius;j<=radius;j++)v+=raw[clamp(i+j,0,n-1)]*weights[j+radius];return v/sum;});
  }
  q.runView={fps,x:filter(rawX,84,28),angle:filter(rawAngle,12,4)};
 }
 function sampleTrack(q,data,t){
  const f=clamp(t,0,q.duration)*q.runView.fps,i=Math.floor(f),u=f-i,u2=u*u,u3=u2*u;
  const weights=[(1-3*u+3*u2-u3)/6,(4-6*u2+3*u3)/6,(1+3*u+3*u2-3*u3)/6,u3/6];
  let value=0;for(let j=0;j<4;j++)value+=weights[j]*data[clamp(i+j-1,0,data.length-1)];return value;
 }
 function view(g,p,t,fallback){
  return camera(plan(g,p,fallback),t);
 }
 function camera(q,t){return {x:sampleTrack(q,q.runView.x,t)-540,y:0,holding:false,continuous:true,worldWidth:q.events.at(-1).x};}
 function wordState(w,t){
  const age=t-w.time;if(age<0)return {x:w.x,y:w.roadWordY,opacity:1,hit:false,progress:0};
  return {x:w.x+16*Math.sin(w.index*.8+age*1.8)*ease(age/.5),y:w.roadWordY-85*(1-Math.exp(-age*2.1))-23*age,
   opacity:1-ease((age-.5)/1.2),hit:true,progress:clamp((age-.55)/1.25),age};
 }
 function word(g,w,t){
  const s=wordState(w,t);if(s.opacity<.002)return;
  const art=s.hit?w.art:w.whiteArt;
  g.save();g.translate(s.x,s.y);g.globalAlpha=s.opacity;
  g.shadowColor=s.hit?w.color:'rgba(0,0,0,.85)';g.shadowBlur=s.hit&&s.age<.25?7:2;g.shadowOffsetY=s.hit?0:1;
  if(s.progress<=0)g.drawImage(art,-w.artWidth/2,-55);
  else{
   g.shadowBlur=0;const cell=10;
   for(let y=0;y<w.artHeight;y+=cell)for(let x=0;x<w.artWidth;x+=cell){
    const hash=((Math.imul((x/cell+1)*919+(y/cell+1)*137+w.index*277,1664525)+1013904223)>>>0)/4294967296;
    if(hash<s.progress)continue;
    const drift=s.progress*s.progress*(7+hash*14);
    g.drawImage(art,x,y,Math.min(cell,w.artWidth-x),Math.min(cell,w.artHeight-y),x-w.artWidth/2+drift*(hash-.5),y-55-drift,Math.min(cell,w.artWidth-x),Math.min(cell,w.artHeight-y));
   }
  }
  g.restore();
 }
 function fence(g,c,side){
  const start=Math.floor((c.x-250)/128)*128,end=c.x+W+250;
  g.save();g.lineCap='round';
  for(const height of [17,32]){
   g.beginPath();
   for(let x=start;x<=end;x+=16){
    const y=roadY(x)+side*62-height;
    if(x===start)g.moveTo(x,y);else g.lineTo(x,y);
   }
   g.strokeStyle=side<0?'#706448':'#594830';g.lineWidth=3;g.stroke();
   g.strokeStyle='rgba(219,198,148,.24)';g.lineWidth=.8;g.stroke();
  }
  g.strokeStyle=side<0?'#5c513b':'#8c7751';g.lineWidth=5;g.beginPath();
  for(let x=start;x<=end;x+=128){const y=roadY(x)+side*62;g.moveTo(x,y);g.lineTo(x,y-39);}
  g.stroke();
  g.strokeStyle='#c6ad78';g.lineWidth=1;g.beginPath();
  for(let x=start;x<=end;x+=128){const y=roadY(x)+side*62;g.moveTo(x-1.5,y-37);g.lineTo(x-1.5,y-4);}
  g.stroke();g.restore();
 }
 function road(g,q,c){
  const start=Math.floor((c.x-300)/16)*16,end=c.x+W+300,points=[];
  for(let x=start;x<=end;x+=16)points.push({x,y:roadY(x)});
  // A fixed grassy foreground surrounds a narrow path; the vehicle follows its center.
  g.beginPath();g.moveTo(points[0].x,points[0].y-112);
  for(const p of points)g.lineTo(p.x,p.y-112+7*Math.sin(p.x/225));
  g.lineTo(end,H+200);g.lineTo(start,H+200);g.closePath();
  const grass=g.createLinearGradient(0,510,0,H+130);grass.addColorStop(0,'#425337');grass.addColorStop(.4,'#30472f');grass.addColorStop(1,'#182c23');
  g.fillStyle=grass;g.fill();
  const random=n=>((Math.imul(n,1664525)+1013904223)>>>0)/4294967296;
  const colors=['#5e7247','#8a8d56','#29432d'];
  for(let shade=0;shade<3;shade++){
   g.beginPath();
   for(let cell=Math.floor(start/18);cell<=Math.ceil(end/18);cell++)for(let j=0;j<8;j++){
    const seed=cell*1543+j*3571;if((seed>>>0)%3!==shade)continue;
    const x=cell*18+random(seed)*17,top=roadY(x)-108;
    const y=top+random(seed+173)*(H+110-top);
    if(Math.abs(y-roadY(x))<55)continue;
    const h=3+random(seed+759)*8,bend=(random(seed+1957)-.5)*7;
    g.moveTo(x,y);g.quadraticCurveTo(x+bend*.4,y-h*.6,x+bend,y-h);
   }
   g.strokeStyle=colors[shade];g.globalAlpha=.65;g.lineWidth=1;g.stroke();
  }
  g.globalAlpha=1;
  g.beginPath();g.moveTo(points[0].x,points[0].y-44);
  for(const p of points)g.lineTo(p.x,p.y-44);
  for(let i=points.length-1;i>=0;i--)g.lineTo(points[i].x,points[i].y+44);
  g.closePath();
  const dirt=g.createLinearGradient(0,580,0,H);dirt.addColorStop(0,'#aa9467');dirt.addColorStop(1,'#746446');
  g.fillStyle=dirt;g.fill();
  for(const offset of [-14,14]){
   g.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(i)g.lineTo(p.x,p.y+offset);else g.moveTo(p.x,p.y+offset);}
   g.strokeStyle='rgba(78,66,44,.24)';g.lineWidth=5;g.stroke();
  }
  g.fillStyle='rgba(219,201,154,.4)';
  for(let cell=Math.floor(start/31);cell<end/31;cell++){
   const x=cell*31+random(cell*1051)*19,y=roadY(x)+(random(cell*733+29)-.5)*66;
   g.fillRect(x,y,1.8,1.2);
  }
  fence(g,c,-1);
 }
 function vehicle(g,p,q,t){
  const asset=assets.get(p.roadLyrics.vehicleAsset),s=floor(q,t);if(!asset?.frames)return;
  const clock=((s.x/340)%asset.duration+asset.duration)%asset.duration,index=Math.min(asset.frames.length-1,upper(asset.ends,clock));
  const height=Number(p.roadLyrics?.vehicleHeight)||176,width=height*asset.crop.w/asset.crop.h;
  const angle=sampleTrack(q,q.runView.angle,t);
  g.save();g.fillStyle='rgba(0,0,0,.36)';g.beginPath();g.ellipse(s.x,roadY(s.x)+5,width*.42,s.airborne?5:8,0,0,Math.PI*2);g.fill();
  g.translate(s.x,s.y);g.rotate(angle);g.scale(-1,1);
  g.drawImage(asset.frames[index],asset.crop.x,asset.crop.y,asset.crop.w,asset.crop.h,-width/2,-height,width,height);
  g.restore();
 }
 function draw(g,p,t,fallback,providedView){
  const q=plan(g,p,fallback),c=providedView||view(g,p,t,fallback);
  g.save();g.translate(-c.x,0);road(g,q,c);
  for(const w of q.words)if(w.x>c.x-350&&w.x<c.x+W+350)word(g,w,t);
  vehicle(g,p,q,t);fence(g,c,1);g.restore();
  g.save();g.font='700 24px '+q.family;g.fillStyle='#fff4df';g.shadowColor='#000';g.shadowBlur=6;g.fillText('HỒNG NHAN',50,54);g.restore();
 }
 function inspect(g,p,t,fallback){
  const q=plan(g,p,fallback),c=view(g,p,t,fallback),s=floor(q,t),asset=assets.get(p.roadLyrics.vehicleAsset);
  return {time:t,x:s.x,y:s.y,speed:s.speed,airborne:s.airborne,wordCount:q.words.length,camera:c,
   gifFrames:asset?.frames?.length||0,gifDuration:asset?.duration||0,mirroredHorizontally:true,backgroundRemoved:((asset?.removed||0)+(asset?.transparent||0))>0,sourceAlreadyTransparent:(asset?.transparent||0)>0,cameraContinuous:true,opaqueWhitePreserved:asset?.opaqueWhite||0,
   currentWord:q.words.filter(w=>w.time<=t).at(-1)?.sourceText||null,flights:q.flights.length,renderer:'road-vehicle-float-dissolve'};
 }
 return {loadMedia,draw,inspect,view,camera,makePlan,floor,wordState,motionCurve,roadY,roadSlope,constants:{W,H,SIZE,NOSE}};
});
