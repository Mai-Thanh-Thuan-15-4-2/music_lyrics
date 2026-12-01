/* Deterministic, audio-driven graphics for the Mang Con Dau Em Di project. */
window.RemixDynamics=(()=>{
 'use strict';
 const W=1600,H=900,TAU=Math.PI*2;
 const clamp=v=>Math.max(0,Math.min(1,v));
 const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
 const hash=n=>{const x=Math.sin(n*127.1+17.3)*43758.5453;return x-Math.floor(x)};
 const font=p=>p.font==='oswald'?'"Studio Oswald", sans-serif':'"Be Vietnam Pro", sans-serif';
 const inside=(ranges,t)=>ranges?.some(([a,b])=>t>=a&&t<b);
 function pulse(p,t){return window.SongPulse.level(p,t)}
 function section(p,t){
  const c=p.remixDynamics;
  if(t>=c.codaStart)return 'coda';
  if(inside(c.chorusRanges,t))return 'chorus';
  if(inside(c.buildRanges,t))return 'build';
  return 'verse';
 }
 function cueAt(p,t){return p.lyrics.find(r=>t>=r.start&&t<r.end)}
 function spectral(p,t){
  const a=p.instrumentalSpectrum;if(!a?.segments?.length)return [];
  const s=a.segments.find(s=>t>=s.start&&t<s.end);if(!s)return [];
  const f=(t-s.start)*a.fps,i=Math.min(s.values.length-1,Math.floor(f)),mix=f-i;
  const x=s.values[i],y=s.values[Math.min(i+1,s.values.length-1)];
  return x.map((v,j)=>(v+(y[j]-v)*mix)/255);
 }
 function title(g,p,t){
  const c=p.remixDynamics, intro=p.intro;
  if(!c?.enabled||!intro?.enabled||t<intro.start||t>=intro.end)return;
  const a=ease((t-intro.start)/1.2)*ease((intro.end-t)/1.0),local=t-intro.start;
  const glow=pulse(p,t);
  g.save();g.globalAlpha=a;g.textAlign='center';g.textBaseline='middle';
  g.translate(800,382+(1-ease(local/1.1))*30);g.scale(.96+.04*ease(local/1.2),.96+.04*ease(local/1.2));
  g.font='700 128px '+font(p);
  const warm=g.createLinearGradient(0,-130,0,150);warm.addColorStop(0,'#fff6d8');warm.addColorStop(.5,'#ffda8c');warm.addColorStop(1,'#fa9b59');
  g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=24;g.shadowOffsetY=6;
  g.lineWidth=4;g.strokeStyle='rgba(48,21,14,.9)';
  for(const [label,y] of [['MANG CƠN ĐAU',-48],['EM ĐI',92]]){g.strokeText(label,0,y);g.fillStyle=warm;g.fillText(label,0,y)}
  g.shadowOffsetY=0;g.shadowBlur=12+glow*12;g.shadowColor='rgba(255,179,87,.4)';
  g.fillStyle='#ffdaa0';g.fillRect(-190,185,380,2);
  const sweep=(local*.18)%1;g.fillStyle='#fff5d9';g.fillRect(-190+360*sweep,183,20,5);
  g.shadowBlur=0;g.font='500 27px '+font(p);g.fillStyle='#f9ead6';
  g.fillText('ANH QUÂN IDOL × HUY DT',0,235);
  g.font='500 17px '+font(p);g.fillStyle='#f6b46b';g.fillText('REMIX',0,273);
  g.restore();
 }
 function wave(g,p,t,opacity,cy,compact){
  const values=spectral(p,t);if(!values.length||opacity<.005)return;
  const power=pulse(p,t),n=values.length,width=compact?920:1120,step=width/n;
  g.save();g.globalAlpha=opacity;
  const gradient=g.createLinearGradient(240,0,1360,0);
  gradient.addColorStop(0,'#72d2e2');gradient.addColorStop(.43,'#fff1c4');gradient.addColorStop(.65,'#ffd17c');gradient.addColorStop(1,'#ff9977');
  g.fillStyle=gradient;g.shadowColor='#ffb875';g.shadowBlur=9+power*8;
  for(let i=0;i<n;i++){
   const h=4+Math.pow(values[i],1.45)*(compact?72:116),x=800-width/2+i*step;
   g.beginPath();g.roundRect(x,cy-h,Math.max(3,step*.46),h*1.85,3);g.fill();
  }
  g.shadowBlur=0;g.globalAlpha=opacity*.35;g.fillRect(800-width/2,cy,width,1);
  for(let k=0;k<14;k++){
   const q=(t*(.12+hash(k)*.09)+hash(k+20))%1;
   const x=290+hash(k+50)*1020+Math.sin(t*.5+k)*18;
   const y=cy-45-q*(compact?95:180);
   const alpha=Math.sin(q*Math.PI)*opacity*(.2+power*.35);
   g.globalAlpha=alpha;g.fillStyle=k%3?'#ffe0a1':'#a4e5ef';
   if(k%4===0){
    g.font='500 '+(15+hash(k)*14)+'px '+font(p);g.fillText('♪',x,y);
   }else{g.beginPath();g.arc(x,y,1.1+hash(k)*2.2,0,TAU);g.fill()}
  }
  g.restore();
 }
 function poolMass(p,t){
  if(!p.remixDynamics?.pool?.enabled)return 0;
  let mass=0;
  for(const row of p.lyrics)if(section(p,row.start+.02)!=='chorus')mass+=ease((t-row.end-1.02)/.42);
  return mass;
 }
 function poolDepth(p,t){const cfg=p.remixDynamics?.pool,total=cfg?.liquidCueCount||38;return (Number(cfg?.maxHeight)||140)*Math.pow(clamp(poolMass(p,t)/total),Number(cfg?.volumeExponent)||1.65)}
 function poolSurface(p,t){return H-2-poolDepth(p,t)}
 function wetBins(g,p,t){
  const bins=new Float32Array(64);
  for(const row of p.lyrics){
   if(section(p,row.start+.02)==='chorus')continue;
   const amount=ease((t-row.end-1.02)/.42);if(amount<=0)continue;
   const art=waterArt(g,p,row);
   for(const drop of art.drops){
    const x=800+drop.x,index=Math.max(0,Math.min(63,Math.floor(x/W*64)));
    bins[index]+=amount;
   }
  }
  return bins;
 }
 const surfaceMemo=new WeakMap(),contactMemo=new WeakMap();
 function memoFor(map,p){
  let item=map.get(p);
  if(!item||item.lyrics!==p.lyrics||item.stamp!==p._updatedAt){item={lyrics:p.lyrics,stamp:p._updatedAt,values:new Map()};map.set(p,item)}
  return item.values;
 }
 function surfaceProfile(p,t){
  const cache=memoFor(surfaceMemo,p),key=Math.round(t*1000);
  if(cache.has(key))return cache.get(key);
  const mass=poolMass(p,t),surface=poolSurface(p,t),bass=(pulse(p,t)+pulse(p,t-.04)+pulse(p,t-.08))/3;
  const volume=Math.min(1,Math.sqrt(mass)/4.5);
  const packets=(p.audioPulse?.beats||[]).filter(b=>t>=b.time&&t-b.time<1.1&&b.strength>.75).slice(-3);
  const wave=x=>{
   let y=surface+Math.sin(x*.012-t*3.4)*(2+bass*24)*volume+Math.sin(x*.031-t*6.6)*(1+bass*7)*volume;
   for(const b of packets){
    const age=t-b.time,center=90+hash(Math.round(b.time*1000))*1420,distance=Math.abs(x-center)-age*330;
    y+=Math.sin(distance*.05)*Math.exp(-Math.pow(distance/(70+age*200),2))*16*b.strength*volume*Math.exp(-age*1.8);
   }
   return y;
  };
  cache.set(key,wave);
  if(cache.size>4096){let n=0;for(const k of cache.keys()){cache.delete(k);if(++n>=1024)break}}
  return wave;
 }
 function firstWaterContact(p,key,born,bottomAt,xAt,maxAge=4.3){
  const cache=memoFor(contactMemo,p);if(cache.has(key))return cache.get(key);
  const delta=age=>bottomAt(age)-surfaceProfile(p,born+age)(xAt(age));
  let result=Infinity,lo=0;
  if(delta(0)>=0)result=born;
  else for(let hi=.05;hi<=maxAge;hi+=.05){
   if(delta(hi)<0){lo=hi;continue}
   for(let j=0;j<7;j++){const mid=(lo+hi)/2;if(delta(mid)>=0)hi=mid;else lo=mid}
   result=born+(lo+hi)/2;break;
  }
  cache.set(key,result);return result;
 }
 function clipAboveWater(g,wave){
  g.beginPath();g.moveTo(0,0);g.lineTo(W,0);g.lineTo(W,wave(W));
  for(let x=W-4;x>=0;x-=4)g.lineTo(x,wave(x));
  g.closePath();g.clip();
 }
 let riverBuffer;
 function pool(g,p,t){
  const cfg=p.remixDynamics?.pool;if(!cfg?.enabled)return;
  const mass=poolMass(p,t);if(mass<=.001)return;
  const bins=wetBins(g,p,t),wet=[],step=W/bins.length,surface=poolSurface(p,t),power=pulse(p,t);
  g.save();
  for(let i=0;i<bins.length;i++){
   const amount=bins[i];if(amount<=.001)continue;wet.push(i);
   const x=(i+.5)*step,rx=Math.min(20,1+Math.sqrt(amount)*2.4),ry=Math.min(1.5,.22+Math.sqrt(amount)*.19);
   g.fillStyle='rgba(136,209,225,'+(.10+.16*(1-Math.exp(-amount/8)))+')';
   g.beginPath();g.ellipse(x,H-1.2-poolDepth(p,t)*.3,rx,ry,0,0,TAU);g.fill();
  }
  const river=ease((mass-4)/8);
  if(river>0){
   const bass=(pulse(p,t)+pulse(p,t-.04)+pulse(p,t-.08))/3;
   const wave=surfaceProfile(p,t);
   g.globalAlpha=river;
   const fill=g.createLinearGradient(0,surface-36,0,H);
   fill.addColorStop(0,'rgba(146,218,232,.18)');fill.addColorStop(.35,'rgba(75,159,185,.46)');fill.addColorStop(1,'rgba(20,74,103,.62)');
   g.beginPath();g.moveTo(0,wave(0));for(let x=4;x<=W;x+=4)g.lineTo(x,wave(x));
   g.lineTo(W,H);g.lineTo(0,H);g.closePath();
   if(!riverBuffer){riverBuffer=document.createElement('canvas');riverBuffer.width=W;riverBuffer.height=H}
   riverBuffer.getContext('2d').drawImage(g.canvas,0,0,W,H);
   g.save();g.clip();g.globalAlpha=river*.5;
   for(let y=Math.max(0,Math.floor(surface-65));y<H;y+=10){
    const shift=Math.sin(y*.07-t*3.5)*(2+bass*4);
    g.drawImage(riverBuffer,0,y,W,10,shift,y,W,10);
   }
   g.restore();g.fillStyle=fill;g.fill();
   g.beginPath();g.moveTo(0,wave(0));for(let x=4;x<=W;x+=4)g.lineTo(x,wave(x));
   g.strokeStyle='rgba(203,242,247,'+(.35+bass*.4)+')';g.lineWidth=1.1+bass*1.2;g.stroke();
   for(let i=0;i<14;i++){
    const x=(hash(i+88)*W+t*(18+hash(i)*25))%(W+100)-50,y=surface+6+hash(i+9)*Math.max(8,H-surface-9);
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+22,y-1.3,x+45+hash(i+4)*35,y);
    g.strokeStyle='rgba(226,244,245,'+(.07+hash(i+3)*.13)+')';g.lineWidth=.6;g.stroke();
   }
  }
  const volume=Math.min(1,Math.sqrt(mass)/4.5);
  for(const beat of p.audioPulse?.beats||[]){
   const age=t-beat.time;if(age<0||age>.95||beat.strength<(cfg.strongBeatThreshold??.85)||!wet.length)continue;
   const seed=Math.round(beat.time*1000),strength=beat.strength*(.5+.5*pulse(p,beat.time+.03))*volume;
   for(let j=0;j<2;j++){
    const index=wet[Math.min(wet.length-1,Math.floor(hash(seed+j*37)*wet.length))];
    const ox=(index+.5)*step,base=surface;
    if(age<.23){
     const q=age/.23,opening=Math.sin(Math.PI*q),height=(18+strength*30)*opening;
     const haze=g.createLinearGradient(0,base-height,0,base);
     haze.addColorStop(0,'rgba(230,250,255,0)');haze.addColorStop(.5,'rgba(171,218,230,.16)');haze.addColorStop(1,'rgba(130,190,212,.02)');
     g.globalAlpha=opening*.7;g.fillStyle=haze;
     g.beginPath();g.moveTo(ox-24,base);
     g.quadraticCurveTo(ox-15,base-height*.25,ox-8,base-height*.48);
     g.quadraticCurveTo(ox+5,base-height,ox+15,base-height*.3);
     g.quadraticCurveTo(ox+28,base-height*.16,ox+32,base);g.closePath();g.fill();
    }
    for(let k=0;k<24;k++){
     if(hash(seed+k*3+j)<.17)continue;
     const local=age-hash(seed+k*17+j)*.07;if(local<0)continue;
     const angle=-Math.PI/2+(hash(seed+k*5+j*31)-.5)*1.75;
     const speed=(180+hash(seed+k*13+j)*340)*strength,vx=Math.cos(angle)*speed,vy=Math.sin(angle)*speed,gravity=780;
     const flight=-2*vy/gravity;
     if(local>flight){
      const hit=local-flight;if(hit>.18)continue;
      g.globalAlpha=(1-hit/.18)*.18;g.strokeStyle='#c4e9ee';g.lineWidth=.65;
      g.beginPath();g.ellipse(ox+vx*flight,base,3+hit*50,.6+hit*7,0,0,TAU);g.stroke();continue;
     }
     const x=ox+vx*local,y=base+vy*local+.5*gravity*local*local,r=.7+hash(seed+k*11)*2;
     const vyNow=vy+gravity*local;
     g.globalAlpha=ease(local/.02)*(.35+hash(k+seed)*.45);
     g.strokeStyle='#bddfe6';g.lineWidth=Math.max(.6,r*.5);
     g.beginPath();g.moveTo(x-vx*.015,y-vyNow*.015);g.lineTo(x,y);g.stroke();
     g.fillStyle='#a6d1de';g.beginPath();g.ellipse(x,y,r,r*(1.2+Math.abs(vyNow)/850),-Math.atan2(vx,vyNow),0,TAU);g.fill();
     if(r>1.4){
      g.globalAlpha*=.8;g.fillStyle='#effbfd';g.beginPath();g.ellipse(x-r*.23,y-r*.38,r*.30,r*.45,0,0,TAU);g.fill();
     }
    }
   }
  }
  g.restore();
 }
 let lensBuffer;
 function lens(g,p,t){
  const cfg=p.remixDynamics?.pool;if(!cfg?.enabled||!cfg.screenDroplets)return;
  const events=[];let last=-100;
  for(const beat of p.audioPulse?.beats||[]){
   if(beat.time>t)break;
   if(beat.strength<.92||beat.time-last<1.8||poolMass(p,beat.time)<8)continue;
   last=beat.time;if(t-beat.time<4.2)events.push(beat);
  }
  if(!events.length)return;
  if(!lensBuffer){lensBuffer=document.createElement('canvas');lensBuffer.width=W;lensBuffer.height=H}
  lensBuffer.getContext('2d').drawImage(g.canvas,0,0,W,H);
  g.save();clipAboveWater(g,surfaceProfile(p,t));
  for(const event of events){
   const seed=Math.round(event.time*1000);
   for(let k=0;k<6;k++){
    const age=t-event.time-.12-hash(seed+k)*.16;if(age<0)continue;
    const run=Math.max(0,age-.6),baseX=30+hash(seed+k*3)*230;
    const x=k%2?W-baseX:baseX,initialY=610+hash(seed+k*7)*110;
    const y=initialY+12*run+35*run*run;if(y>H+45)continue;
    const rx=(10+hash(seed+k*11)*17)*(1+.10*Math.exp(-age*8)),ry=rx*(.95+hash(k+seed*2)*.35+Math.min(run,.8)*.18);
    const alpha=ease(age/.075),born=event.time+.12+hash(seed+k)*.16;
    const contact=firstWaterContact(p,'l'+event.time+'-'+k,born,z=>{
     const r=Math.max(0,z-.6),rr=(10+hash(seed+k*11)*17)*(1+.10*Math.exp(-z*8));
     return initialY+12*r+35*r*r+rr*(.95+hash(k+seed*2)*.35+Math.min(r,.8)*.18);
    },()=>x,4.3);
    if(t>=contact){
     const q=(t-contact)/.28;if(q<1){g.globalAlpha=(1-q)*.35;g.strokeStyle='#c9ecf3';g.lineWidth=1;g.beginPath();g.ellipse(x,surfaceProfile(p,t)(x),5+q*26,1+q*3,0,0,TAU);g.stroke()}continue;
    }
    if(run>0){
     g.globalAlpha=alpha*.15;g.lineWidth=1.3+hash(k)*1.1;g.strokeStyle='#c8edf3';g.lineCap='round';
     g.beginPath();g.moveTo(x,initialY+ry*.5);g.bezierCurveTo(x+4,initialY+run*40,x-3,y-ry*1.5,x,y-ry*.4);g.stroke();
    }
    const shape=()=>{
     g.beginPath();g.moveTo(x,y-ry);
     g.bezierCurveTo(x-rx*.8,y-ry*.8,x-rx*1.1,y+ry*.15,x-rx*.65,y+ry*.72);
     g.bezierCurveTo(x-rx*.18,y+ry*1.13,x+rx*.8,y+ry*.94,x+rx*.95,y+ry*.2);
     g.bezierCurveTo(x+rx*1.08,y-ry*.4,x+rx*.5,y-ry*.98,x,y-ry);g.closePath();
    };
    g.save();g.globalAlpha=alpha;shape();g.clip();
    g.drawImage(lensBuffer,x-rx*.87-2,y-ry*.87-2,rx*1.74+4,ry*1.74+4,x-rx,y-ry,rx*2,ry*2);
    g.fillStyle='rgba(157,215,229,.045)';g.fillRect(x-rx,y-ry,rx*2,ry*2);g.restore();
    shape();g.globalAlpha=alpha*.30;g.strokeStyle='rgba(218,245,249,.28)';g.lineWidth=.8;g.stroke();
    g.beginPath();g.moveTo(x-rx*.60,y-ry*.32);g.quadraticCurveTo(x-rx*.55,y-ry*.78,x-rx*.10,y-ry*.80);
    g.globalAlpha=alpha*.60;g.strokeStyle='#f0fcfd';g.lineWidth=.9;g.stroke();
    g.beginPath();g.moveTo(x-rx*.35,y+ry*.78);g.quadraticCurveTo(x+rx*.5,y+ry*.99,x+rx*.80,y+ry*.20);
    g.globalAlpha=alpha*.18;g.strokeStyle='#143d50';g.lineWidth=1.7;g.stroke();
   }
  }
  g.restore();
 }
 function music(g,p,t){
  const c=p.remixDynamics;if(!c?.enabled)return;
  pool(g,p,t);
  const gap=c.musicRanges.find(([a,b])=>t>=a&&t<b);
  const coda=t>=c.codaStart&&t<p.duration;
  const isTitle=p.intro?.enabled&&t<p.intro.end;
  if(gap){
   const opacity=ease((t-gap[0])/.8)*ease((gap[1]-t)/.65);
   const smallTitle=!isTitle;
   if(smallTitle){
    g.save();g.globalAlpha=opacity*.92;g.font='700 48px '+font(p);g.textAlign='center';g.fillStyle='#fff0d0';
    g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=14;g.fillText(p.songTitle.toLocaleUpperCase('vi-VN'),800,318);
    g.font='500 22px '+font(p);g.fillStyle='#f6c68c';g.fillText('ANH QUÂN IDOL × HUY DT',800,360);g.restore();
   }
   wave(g,p,t,opacity,isTitle?765:540,isTitle);
  }else if(coda){
   wave(g,p,t,ease((t-c.codaStart)/.55)*ease((p.duration-t)/.7)*.78,668,true);
  }
 }
 function edges(g,p,t,amount){
  const power=pulse(p,t),a=amount*(.12+power*.34);
  g.save();g.globalAlpha=a;
  for(const side of [0,1]){
   const x=side?W:0,grad=g.createLinearGradient(x,0,side?W-180:180,0);
   grad.addColorStop(0,side?'#ff9a63':'#ffe2a1');grad.addColorStop(1,'rgba(255,183,104,0)');
   g.fillStyle=grad;g.fillRect(side?W-180:0,0,180,H);
  }
  g.restore();
 }
 function exitStart(p,row){
  const last=row.words?.[row.words.length-1];
  const span=Math.min(.32,Math.max(.1,row.end-(last?.start??row.end-.4)-.08));
  return row.end-span;
 }
 function handoff(p,row,t,size){
  const next=p.lyrics.find(r=>r.start>row.start);
  if(!next)return {progress:0,clip:false,bottom:0};
  const from=Math.max(exitStart(p,row),next.start-.34),until=Math.max(from+.025,next.start-.025);
  return {progress:ease((t-from)/(until-from)),clip:t>=next.start-.025,bottom:445+size+44};
 }
 const waterCache=new Map();
 document.fonts?.addEventListener('loadingdone',()=>waterCache.clear());
 function waterArt(g,p,row){
  const build=section(p,row.start+.02)==='build';
  let size=build?74:68;
  const words=row.text.toLocaleUpperCase('vi-VN').split(/\s+/);
  g.save();g.font='700 '+size+'px '+font(p);
  let space=g.measureText(' ').width,widths=words.map(w=>g.measureText(w).width);
  size*=Math.min(1,1320/(widths.reduce((a,b)=>a+b,0)+space*(words.length-1)));
  g.font='700 '+size+'px '+font(p);space=g.measureText(' ').width;widths=words.map(w=>g.measureText(w).width);
  const width=widths.reduce((a,b)=>a+b,0)+space*(words.length-1);g.restore();
  const key=[row.id,row.text,size,font(p)].join('|');if(waterCache.has(key))return waterCache.get(key);
  const c=document.createElement('canvas');c.width=Math.ceil(width)+24;c.height=160;
  const a=c.getContext('2d');a.font='700 '+size+'px '+font(p);a.textBaseline='alphabetic';
  const baseline=116,fill=a.createLinearGradient(0,baseline-size,0,baseline+10);
  fill.addColorStop(0,'#fff8e4');fill.addColorStop(.55,'#d9f5f7');fill.addColorStop(1,'#7dc7dc');a.fillStyle=fill;
  let x=12;const drops=[];
  for(let i=0;i<words.length;i++){
   a.fillText(words[i],x,baseline);const chars=Array.from(words[i]);
   for(let k=0;k<chars.length;k+=2){
    const before=a.measureText(chars.slice(0,k).join('')).width,label=chars.slice(k,k+2).join(''),cw=a.measureText(label).width;
    if(!/[A-ZÀ-Ỹ]/.test(label))continue;
    drops.push({sx:x+before,width:cw,x:x+before+cw/2-12-width/2,radius:Math.min(9,4.5+Math.sqrt(cw*size*.22)/6),seed:row.id*200+drops.length});
   }
   x+=widths[i]+space;
  }
  const result={canvas:c,width,y:445,baseline,size,drops,columns:Math.ceil(c.width/9)};waterCache.set(key,result);return result;
 }
 let fallingDropSprite;
 function dropSprite(){
  if(fallingDropSprite)return fallingDropSprite;
  const c=document.createElement('canvas');c.width=48;c.height=56;const a=c.getContext('2d');
  const fill=a.createRadialGradient(18,18,2,24,27,23);
  fill.addColorStop(0,'rgba(234,252,255,.95)');fill.addColorStop(.25,'rgba(173,225,239,.76)');
  fill.addColorStop(.68,'rgba(75,152,181,.54)');fill.addColorStop(1,'rgba(24,88,127,.24)');
  a.fillStyle=fill;a.beginPath();a.ellipse(24,28,19,23,0,0,TAU);a.fill();
  a.lineWidth=1;a.strokeStyle='rgba(226,249,253,.48)';a.stroke();
  a.fillStyle='rgba(249,255,255,.8)';a.beginPath();a.ellipse(18,19,4,6,.45,0,TAU);a.fill();
  a.strokeStyle='rgba(9,57,83,.44)';a.lineWidth=1.4;a.beginPath();a.ellipse(24,28,16,20,0,.2,1.6);a.stroke();
  fallingDropSprite=c;return c;
 }
 function fractureArt(g,p,row){
  const a=waterArt(g,p,row);if(a.shards)return a;
  const c=a.canvas,rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data,shards=[],step=12;
  for(let y=0;y<c.height;y+=step)for(let x=0;x<c.width;x+=step){
   const w=Math.min(step,c.width-x),h=Math.min(step,c.height-y);let ink=false;
   for(let yy=y;yy<y+h&&!ink;yy+=2)for(let xx=x;xx<x+w;xx+=2)if(rgba[(yy*c.width+xx)*4+3]>35){ink=true;break}
   if(ink)shards.push({x,y,w,h,seed:row.id*10007+x*71+y*13});
  }
  a.shards=shards;return a;
 }
 function water(g,p,t){
  if(!p.remixDynamics?.exit?.enabled)return;
  const wave=surfaceProfile(p,t);
  for(const row of p.lyrics){
   if(section(p,row.start+.02)==='chorus')continue;
   const start=exitStart(p,row);if(t<start||t>row.end+2.6)continue;
   const a=fractureArt(g,p,row),age=t-start,guard=handoff(p,row,t,a.size);
   g.save();clipAboveWater(g,wave);
   if(guard.clip){g.beginPath();g.rect(0,475,W,H-475);g.clip()}
   for(let k=0;k<a.shards.length;k++){
    const s=a.shards[k],born=start+.025+hash(s.seed)*.19,flight=Math.max(0,t-born),gravity=500;
    const vx=(hash(s.seed+3)-.5)*56,vy=18+hash(s.seed+7)*38;
    const x0=800-a.width/2-12+s.x+s.w/2,y0=a.y-a.baseline+s.y+s.h/2;
    const x=x0+vx*flight,base=y0+vy*flight+.5*gravity*flight*flight;
    const slowFlight=Math.max(0,age-.215),clearanceBase=a.y+18*slowFlight+.5*gravity*slowFlight*slowFlight;
    const y=base+Math.max(0,guard.bottom-clearanceBase)*guard.progress;
    const contact=firstWaterContact(p,'f'+row.id+'-'+k,born,z=>y0+vy*z+.5*gravity*z*z+s.h*.71,z=>x0+vx*z,2.7);
    if(t>=contact){
     const q=(t-contact)/.2;if(q>=1||k%8)continue;
     g.globalAlpha=(1-q)*.3;g.strokeStyle='#d3edf2';g.lineWidth=.7;
     g.beginPath();g.ellipse(x,wave(x),3+q*15,.7+q*1.8,0,0,TAU);g.stroke();continue;
    }
    g.save();g.translate(x,y);
    const liquid=ease((t-born)/.15),radius=3.4+hash(s.seed+11)*2.8;
    if(liquid<1){
     g.globalAlpha=ease(age/.08)*(1-liquid)*.9;
     g.drawImage(a.canvas,s.x,s.y,s.w,s.h,-s.w/2,-s.h/2,s.w,s.h);
    }
    if(liquid>0){
     g.globalAlpha=liquid*.9;
     const height=radius*(1.1+Math.min(.25,flight*.15));
     g.drawImage(dropSprite(),-radius,-height,radius*2,height*2);
    }
    g.restore();
   }
   g.restore();
  }
 }
 function lyrics(g,p,t){
  if(!p.remixDynamics?.enabled)return;
  water(g,p,t);
  const row=cueAt(p,t);if(!row)return;
  const stage=section(p,t),chant=/^Oh\b/i.test(row.text),high=stage==='chorus',build=stage==='build';
  const flashQ=clamp((t-(row.end-.13))/.13),flash=high?Math.sin(Math.PI*flashQ):0;
  const exitOpacity=high?1-ease((flashQ-.65)/.35):1-ease((t-exitStart(p,row))/(row.end-exitStart(p,row)));
  const alpha=ease((t-row.start)/.14)*exitOpacity;if(alpha<.001)return;
  const words=row.words?.length?row.words:row.text.split(/\s+/).map((word,i)=>({word,start:row.start+i*.3,end:row.end}));
  let size=chant?112:high?86:build?74:68;
  g.save();g.font='700 '+size+'px '+font(p);
  const labels=words.map(w=>w.word.toLocaleUpperCase('vi-VN'));
  let widths=labels.map(s=>g.measureText(s).width),space=g.measureText(' ').width;
  const full=widths.reduce((a,b)=>a+b,0)+space*(words.length-1);
  size*=Math.min(1,1320/full);
  g.font='700 '+size+'px '+font(p);widths=labels.map(s=>g.measureText(s).width);space=g.measureText(' ').width;
  const width=widths.reduce((a,b)=>a+b,0)+space*(words.length-1);
  if(high)edges(g,p,t,alpha);
  const entry=ease((t-row.start)/.24),power=pulse(p,t);
  g.globalAlpha=alpha;
  const fallPhase=clamp((t-row.start)/.28),fallOffset=high?-72*Math.pow(1-fallPhase,3):0;
  g.translate(800+(high?0:(1-entry)*-12),(chant?452:445)+fallOffset);
  if(high&&fallPhase<1){
   g.save();g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#ffe9c8';g.shadowColor='rgba(255,218,158,.5)';g.shadowBlur=5;
   for(const k of [3,2,1]){
    g.globalAlpha=alpha*Math.pow(1-fallPhase,.8)*(.27/k);
    g.fillText(labels.join(' '),-width/2,-k*24*(1-fallPhase*.45));
   }
   g.restore();
  }
  const scale=1;
  g.scale(scale,scale);g.textAlign='left';g.textBaseline='alphabetic';
  let x=-width/2;
  for(let i=0;i<words.length;i++){
   const w=words[i],age=t-w.start,active=t>=w.start&&t<w.end,sung=t>=w.end;
   const y=0;
   g.save();g.translate(x,y);
   g.globalAlpha=alpha*(t<w.start&&flash===0?(chant?.7:.62):1);
   g.lineJoin='round';g.lineWidth=4;g.strokeStyle='rgba(20,14,20,.9)';g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=15;
   g.strokeText(labels[i],0,0);
   let fill='#fff9ec';
   if(chant)fill=['#ffe2a1','#ffb38d','#a6e4ed'][i%3];
   else if(high&&(active||sung)){
    fill=g.createLinearGradient(0,-size,0,10);fill.addColorStop(0,'#fff9d8');fill.addColorStop(.5,'#ffd175');fill.addColorStop(1,'#ff9c6f');
   }else if(active)fill='#fff2c3';
   if(flash>.08)fill='#fffef1';
   g.fillStyle=fill;g.shadowColor=flash>.08?'rgba(255,255,241,.95)':high||chant?'rgba(255,184,95,.5)':'rgba(0,0,0,.8)';g.shadowBlur=flash>0?8+flash*35:active?(high?18:10):7;
   g.fillText(labels[i],0,0);g.shadowBlur=0;
   if(chant&&age>=0&&age<.6){
    for(let k=0;k<(chant?9:6);k++){
     const q=age/.6,angle=hash(i*19+k+row.id)*TAU;
     g.globalAlpha=alpha*(1-q)*.7;g.fillStyle=k%2?'#ffe9ae':'#ffa97d';
     const px=widths[i]/2+Math.cos(angle)*q*(25+hash(k)*38),py=-size*.4+Math.sin(angle)*q*45;
     g.beginPath();g.arc(px,py,1.7*(1-q)+.4,0,TAU);g.fill();
    }
   }
   g.restore();x+=widths[i]+space;
  }
  if(build){
   let progressWidth=0,prefix=0;
   for(let i=0;i<words.length;i++){
    if(t<words[i].start)break;
    const target=prefix+widths[i];
    progressWidth=prefix+(target-prefix)*ease((t-words[i].start)/.055);
    prefix=target+space;
   }
   g.globalAlpha=alpha*(high?.75:.33);g.fillStyle='#ffce83';g.fillRect(-width/2,21,Math.min(width,progressWidth),high?2.5:1.5);
  }
  g.restore();
 }
 function inspect(p,t){
  const c=p.remixDynamics,row=cueAt(p,t),gap=c.musicRanges.some(([a,b])=>t>=a&&t<b);
  return {enabled:!!c?.enabled,stage:section(p,t),cue:row?.text||null,chant:!!row&&/^Oh\b/i.test(row.text),title:!!p.intro?.enabled&&t>=p.intro.start&&t<p.intro.end,spectrum:gap||t>=c.codaStart,pulse:pulse(p,t),spectrumBands:spectral(p,t).length,chorusUnderline:false,underlineTiming:'word-onset',underlineLagSeconds:.055,underlinedWords:row?row.words.filter(w=>t>=w.start+.055).length:0,earlyDissolve:'falling-water-droplets',waterMix:(p.remixDynamics.exit.earlyWaterMix??0)+(1-(p.remixDynamics.exit.earlyWaterMix??0))*ease((t-170)/30),readingAreaGuard:true,normalExitMode:'glyph-to-water-droplets',riverOpacity:ease((poolMass(p,t)-4)/8),poolHeight:poolDepth(p,t),wetMass:poolMass(p,t),screenDroplets:!!c.pool?.screenDroplets,poolPersists:!!c.pool?.enabled,entryTrail:!!row&&section(p,t)==='chorus'&&t-row.start<.28,lyricScale:1,lyricOffsetY:row&&section(p,t)==='chorus'?-72*Math.pow(1-clamp((t-row.start)/.28),3):0,chorusExit:'single-flash-cut',flash:row&&section(p,t)==='chorus'?Math.sin(Math.PI*clamp((t-(row.end-.13))/.13)):0,waterCues:c.exit?.enabled?p.lyrics.filter(r=>section(p,r.start+.02)!=='chorus'&&t>=exitStart(p,r)&&t<=r.end+3.1).map(r=>r.id):[]};
 }
 return {title,music,lyrics,lens,inspect};
})();
