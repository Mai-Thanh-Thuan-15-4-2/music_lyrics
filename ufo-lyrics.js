/* Song-clock animation: a larger saucer draws independently spawned sung words through a particle-lit beam. */
window.UfoLyrics=(()=>{
  'use strict';
  const W=1600,H=900,cache=new WeakMap();
  const unit=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=unit(v);return v*v*(3-2*v)};
  const mix=(a,b,t)=>a+(b-a)*t;
  function rand(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  function sprite(text,font,width,size,color){
    const pad=15,w=Math.ceil(width+pad*2),h=Math.ceil(size*1.9+26),c=document.createElement('canvas');
    c.width=Math.ceil(w*1.25);c.height=Math.ceil(h*1.25);
    const g=c.getContext('2d');g.scale(1.25,1.25);g.font=font;g.textAlign='center';g.textBaseline='middle';
    g.lineJoin='round';g.lineWidth=Math.max(1.6,size*.025);g.strokeStyle='#182333';
    g.strokeText(text,w/2,h/2);g.shadowColor='rgba(0,0,0,.60)';g.shadowBlur=4;g.shadowOffsetY=2;
    g.fillStyle=color;g.fillText(text,w/2,h/2);return {canvas:c,w,h};
  }
  function layout(g,cue,p,fallback){
    const label=p.uppercase?cue.text.toLocaleUpperCase('vi-VN'):cue.text;
    const family=p.font==='oswald'?'"Studio Oswald", sans-serif':fallback;
    const requested=Number(p.ufoLyrics?.wordFontSize)||Number(p.fontSize)||84;
    const key=[label,requested,p.textColor,family,'read-ahead-hover',JSON.stringify(p.ufoLyrics)].join('|'),old=cache.get(cue);
    if(old?.key===key&&old.marks===cue.words)return old.items;
    const tokens=label.split(/\s+/),nextCue=p.lyrics.find(c=>c.start>cue.start);
    g.font='700 '+requested+'px '+family;
    const widths=tokens.map(word=>g.measureText(word).width),gap=g.measureText(' ').width;
    const natural=widths.reduce((a,b)=>a+b,0)+gap*(tokens.length-1);
    const ratio=Math.min(1,1320/Math.max(1,natural)),size=requested*ratio,font='700 '+size+'px '+family;
    let left=(W-natural*ratio)/2;
    const items=tokens.map((word,i)=>{
      const width=widths[i]*ratio,mark=cue.words?.[i]||{start:cue.start+(cue.end-cue.start)*i/tokens.length,end:cue.end};
      const next=cue.words?.[i+1]?.start??nextCue?.words?.[0]?.start??nextCue?.start??cue.end;
      const interval=Math.max(.05,next-mark.start),entry=Math.max(.10,Math.min(.26,interval*.48));
      const hold=Math.max(.025,Math.min(.18,interval-entry-.14));
      const r=rand(1059+Number(cue.id)*271+i*347),seed=r(),pull=Math.max(.95,Math.min(1.30,interval*2.4));
      const item={word,mark,x:left+width/2,originY:Number(p.ufoLyrics?.waitingY)||690,size,width,seed,
        cueStart:cue.start,arc:(r()-.5)*34,spin:(r()-.5)*.12,duration:1.62+(r()-.5)*.16,entry:0,hold:0,pull:1.62,next,
        sprite:sprite(word,font,width,size,p.textColor||'#fff9ef')};
      left+=width+gap*ratio;return item;
    });
    cache.set(cue,{key,marks:cue.words,items});return items;
  }
  function hover(item,t){
    const phase=item.seed*Math.PI*2;
    return {x:item.x+Math.sin(t*.84+phase)*4.8+Math.sin(t*1.31+phase*1.7)*1.8,
      y:item.originY+Math.sin(t*1.07+phase)*8.5+Math.cos(t*.63+phase*1.4)*2.7,
      angle:Math.sin(t*.91+phase)*.044+Math.sin(t*1.47+phase*1.8)*.012};
  }
  function revealTime(p,cue){
    const index=p.lyrics.indexOf(cue),previous=p.lyrics[index-1];
    const lead=Number(p.ufoLyrics?.readAheadSeconds ?? .55);
    if(!previous)return Math.max(0,cue.start-lead);
    const last=previous.words?.at(-1)?.start??previous.end;
    // Leave the lower reading area to the departing phrase before introducing the next.
    return Math.max(0,Math.min(cue.start-.18,Math.max(cue.start-lead,last+.48)));
  }
  function waitingCue(p,t){
    return p.lyrics.find(c=>t>=revealTime(p,c)&&(c.words||[]).some(w=>t<w.start))||null;
  }
  function ship(t,p){
    const scale=Number(p.ufoLyrics?.ufoScale)||2.15;
    const x=W/2+Math.sin(t*.16)*5;
    const bodyY=Number(p.ufoLyrics?.ufoY ?? -22)+Math.sin(t*.21)*1.5;
    const angle=Math.sin(t*.18)*.014;
    return {x,y:bodyY,angle,targetX:W/2,
      intakeX:x-Math.sin(angle)*22*scale,intakeY:bodyY+Math.cos(angle)*22*scale,scale};
  }
  function activeFlights(g,p,t,family){
    const flying=[];
    for(const cue of p.lyrics){
      if(t<cue.start)break;
      if(t>(cue.words?.at(-1)?.start??cue.end)+3.1)continue;
      for(const item of layout(g,cue,p,family)){
        const f=flight(item,t,p);
        if(f.age>=0&&f.age<=item.duration)flying.push({item,f});
      }
    }
    return flying;
  }
  function readingOpacity(item,position,flying){
    let alpha=1;
    for(const older of flying){
      if(older.item.cueStart>=item.cueStart||older.f.alpha<.01)continue;
      const other=older.f;
      const horizontal=(item.width+older.item.width*other.scale)/2+18;
      if(Math.abs(position.x-other.x)>horizontal)continue;
      const vertical=(item.size+older.item.size*other.scale)*.56+12;
      const clear=Math.abs(position.y-other.y)-vertical;
      alpha=Math.min(alpha,ease(clear/30));
    }
    return alpha;
  }
  function flight(item,t,p){
    const age=t-item.mark.start,s=ship(t,p);
    if(age<0)return {age,q:0,phase:'waiting-to-sing',...hover(item,t),scale:1,squash:1,alpha:1};
    const duration=item.duration,u=unit(age/duration),progress=ease(u);
    const from=hover(item,item.mark.start),phase=item.seed*Math.PI*2;
    // Match the hovering velocity at release; the same curve carries the word all the way in.
    const vx=Math.cos(item.mark.start*.84+phase)*4.8*.84+Math.cos(item.mark.start*1.31+phase*1.7)*1.8*1.31;
    const vy=Math.cos(item.mark.start*1.07+phase)*8.5*1.07-Math.sin(item.mark.start*.63+phase*1.4)*2.7*.63;
    const tangent=u*(1-u)*(1-u)*duration;
    const arc=Math.sin(Math.PI*u)*(1-u)*(1-u);
    const dx=s.intakeX-from.x,dy=s.intakeY-from.y,length=Math.max(1,Math.hypot(dx,dy));
    const drift=Math.sin(item.seed*9)*13*arc;
    const x=mix(from.x,s.intakeX,progress)+vx*tangent-dy/length*drift;
    const y=mix(from.y,s.intakeY,progress)+vy*tangent+dx/length*drift;
    const angle=from.angle*(1-progress)+Math.sin(item.seed*11)*.24*Math.sin(Math.PI*u);
    const distance=Math.hypot(x-s.intakeX,y-s.intakeY);
    const fade=1-ease((u-.992)/.008);
    return {age,q:u,phase:'continuous-suction-to-intake',x,y,angle,
      scale:1-.96*Math.pow(progress,1.3),squash:1-.045*Math.sin(Math.PI*u)**2,
      alpha:fade,intakeDistance:distance};
  }
  function liveSection(p,t){
    const first=p.lyrics.find(c=>t>=Math.max(0,c.start-(Number(p.ufoLyrics?.readAheadSeconds)||1.1))&&t<c.end);
    if(first)return 1;
    let alpha=0;
    for(const cue of p.lyrics){
      if(cue.start>t+1.1)break;
      const last=cue.words?.at(-1)?.start??cue.end;
      if(t>=last&&t<last+3.1)alpha=Math.max(alpha,1-ease((t-last-2.55)/.55));
    }
    return alpha;
  }
  function ellipse(g,x,y,rx,ry,fill){
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();
  }
  function beam(g,p,t,alpha){
    const s=ship(t,p),top=s.intakeY+5,bottom=H+45;
    const beamX=s.intakeX,footX=beamX-Math.tan(s.angle)*(bottom-top);
    g.save();g.globalAlpha=alpha;
    // One translucent middle cone: no nested inner or outer light zones.
    for(const [width,a] of [[Number(p.ufoLyrics?.beamHalfWidth)||360,.12]]){
      const glow=g.createLinearGradient(beamX,top,footX,bottom);
      glow.addColorStop(0,'rgba(178,250,255,'+(a*1.8)+')');glow.addColorStop(.45,'rgba(111,224,255,'+a+')');
      glow.addColorStop(1,'rgba(115,224,255,0)');
      g.fillStyle=glow;g.beginPath();g.moveTo(beamX-37*s.scale,top);g.quadraticCurveTo(mix(beamX,footX,.4)-width*.46,295,footX-width,bottom);
      g.lineTo(footX+width,bottom);g.quadraticCurveTo(mix(beamX,footX,.4)+width*.46,295,beamX+37*s.scale,top);g.closePath();g.fill();
    }
    const rng=rand(8173);
    for(let i=0;i<95;i++){
      const seed=rng(),speed=.13+rng()*.15,phase=(seed+t*speed)%1;
      const convergence=1-phase,y=mix(bottom,top,Math.pow(phase,.88));
      const extent=38*s.scale+convergence*convergence*((Number(p.ufoLyrics?.beamHalfWidth)||360)-38*s.scale);
      const lateral=(rng()-.5)*2;
      const x=mix(footX,beamX,phase)+lateral*extent+Math.sin(t*1.8+seed*19)*9*convergence;
      const a=Math.sin(Math.PI*phase)*(.25+rng()*.40);
      g.globalAlpha=alpha*a;
      g.strokeStyle=i%3?'#acf2ff':'#fbf3cd';g.lineWidth=.8+rng()*.8;
      g.beginPath();g.moveTo(x,y+4+phase*4);g.lineTo(x+(beamX-x)*.008,y);g.stroke();
      ellipse(g,x,y,.7+rng()*1.05,.7+rng()*1.05,i%3?'#c7f7ff':'#fff3c9');
    }
    const halo=g.createRadialGradient(beamX,top,1,beamX,top,49);
    halo.addColorStop(0,'rgba(228,255,255,.62)');halo.addColorStop(.26,'rgba(134,240,255,.21)');halo.addColorStop(1,'rgba(100,210,255,0)');
    g.globalAlpha=alpha;g.fillStyle=halo;g.fillRect(beamX-49,top-49,98,98);g.restore();
  }
  function saucer(g,p,t,alpha){
    const s=ship(t,p);g.save();g.globalAlpha=alpha;g.translate(s.x,s.y);g.rotate(s.angle);g.scale(s.scale,s.scale);
    const dome=g.createLinearGradient(0,-38,0,4);
    dome.addColorStop(0,'#bff8ff');dome.addColorStop(.5,'#607b9d');dome.addColorStop(1,'#23344f');
    g.beginPath();g.ellipse(0,-8,41,33,0,Math.PI,Math.PI*2);g.lineTo(41,0);g.lineTo(-41,0);g.closePath();g.fillStyle=dome;g.fill();
    const metal=g.createLinearGradient(0,-7,0,25);
    metal.addColorStop(0,'#e0e7f6');metal.addColorStop(.32,'#6e80a4');metal.addColorStop(.50,'#ccd1e7');metal.addColorStop(1,'#28374e');
    ellipse(g,0,7,97,23,metal);ellipse(g,0,20,52,8,'#12394a');
    ellipse(g,0,22,38,5,'#9af4ff');
    for(let i=0;i<7;i++){
      const x=-74+i*24.6,y=11+Math.sqrt(Math.max(0,1-(x/94)**2))*8;
      const glow=.50+.45*Math.sin(t*3.5-i*.8)**2;
      g.globalAlpha=alpha*glow;ellipse(g,x,y,3.4,2.3,i%2?'#c6fbff':'#dfc0ff');
    }
    g.restore();
  }
  function paint(g,item,x,y,angle,scale,alpha,squash=1){
    if(alpha<.003)return;
    g.save();g.globalAlpha=alpha;g.translate(x,y);g.rotate(angle);g.scale(scale,scale*squash);
    g.drawImage(item.sprite.canvas,-item.sprite.w/2,-item.sprite.h/2,item.sprite.w,item.sprite.h);g.restore();
  }
  function draw(g,p,t,family){
    const alpha=liveSection(p,t);if(alpha<.003)return;
    beam(g,p,t,alpha);
    const flying=activeFlights(g,p,t,family),queued=waitingCue(p,t);
    if(queued){
      const show=ease((t-revealTime(p,queued))/.18);
      for(const item of layout(g,queued,p,family)){
        if(t>=item.mark.start)continue;
        const h=hover(item,t),opacity=readingOpacity(item,h,flying);
        paint(g,item,h.x,h.y,h.angle,1,.94*show*opacity);
      }
    }
    // Depart on the sung onset; retain spatial clearance across phrase changes.
    for(const {item,f} of flying){
      const clearance=f.q<.35?readingOpacity(item,f,flying):1;
      if(f.q>.25&&f.q<.92){
        g.save();g.globalAlpha=f.alpha*clearance*.10;g.strokeStyle='#c7f8ff';g.lineWidth=1;
        g.beginPath();g.moveTo(f.x,f.y+11);g.lineTo(f.x+Math.sin(item.seed*13)*4,f.y+24);g.stroke();g.restore();
      }
      paint(g,item,f.x,f.y,f.angle,f.scale,f.alpha*clearance,f.squash);
    }
    saucer(g,p,t,alpha);
  }
  function inspect(g,p,t,family){
    const active=liveSection(p,t)>0;const flying=[];
    for(const cue of p.lyrics){
      if(t<cue.start)break;
      if(t>(cue.words?.at(-1)?.start??cue.end)+3.1)continue;
      for(const item of layout(g,cue,p,family)){
        const f=flight(item,t,p);if(f.age>=0&&f.age<=item.duration)flying.push({word:item.word,phase:f.phase,x:+f.x.toFixed(2),y:+f.y.toFixed(2),scale:+f.scale.toFixed(3),angle:+f.angle.toFixed(3),squash:+(f.squash??1).toFixed(3),intakeDistance:+(f.intakeDistance??0).toFixed(3)});
      }
    }
    const queued=waitingCue(p,t),flights=activeFlights(g,p,t,family);
    const waiting=queued?layout(g,queued,p,family).filter(item=>t<item.mark.start).map(item=>{
      const h=hover(item,t),opacity=.94*ease((t-revealTime(p,queued))/.18)*readingOpacity(item,h,flights);
      return {word:item.word,start:item.mark.start,x:+h.x.toFixed(2),y:+h.y.toFixed(2),angle:+h.angle.toFixed(3),opacity:+opacity.toFixed(3)};
    }):[];
    return {effect:'ufo-abduction',ufo:active,ship:ship(t,p),beamParticles:active?95:0,flying,
      position:'hover-below-before-singing-then-center-to-ufo',waitingWordsVisible:waiting.length,waiting};
  }
  return {draw,inspect};
})();
