/* Floating lyrics and instrumental bubbles share the song clock, including seeking. */
window.SunsetMemory = (() => {
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => { const x=clamp(n); return x*x*x*(x*(x*6-15)+10); };
  const family='"Studio Oswald","Segoe UI",sans-serif';
  const cache=new Map(),glyphCache=new Map();
  const measure=document.createElement('canvas').getContext('2d');
  const tau=Math.PI*2;
  document.fonts.load('700 76px "Studio Oswald"').then(()=>{cache.clear();glyphCache.clear();});

  function marks(cue) {
    const tokens=cue.text.trim().split(/\s+/u);
    if(cue.words?.length===tokens.length && cue.words.every((w,i)=>w.word===tokens[i]))return cue.words;
    const step=(cue.end-cue.start)/Math.max(1,tokens.length);
    return tokens.map((word,i)=>({word,start:cue.start+i*step,end:cue.start+(i+1)*step}));
  }
  function haloWord(text,size,width) {
    const pad=72,height=Math.ceil(size*2+pad*2),canvas=document.createElement('canvas');
    canvas.width=Math.ceil(width+pad*2);canvas.height=height;
    const g=canvas.getContext('2d'),scale=size/76;
    const clusters=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('vi',{granularity:'grapheme'}).segment(text)].map(x=>x.segment):Array.from(text);
    measure.font='700 76px '+family;
    let prefix='';
    for(const char of clusters) {
      const x=measure.measureText(prefix).width*scale;
      prefix+=char;
      if(!char.trim())continue;
      let glyph=glyphCache.get(char);
      if(!glyph) {
        glyph=raster(char,76,measure.measureText(char).width,true,'#fff8ee',true);
        glyphCache.set(char,glyph);
      }
      g.globalAlpha=.72;
      g.drawImage(glyph.canvas,pad+x-glyph.pad*scale,(height-glyph.height*scale)/2,glyph.width*scale,glyph.height*scale);
    }
    return {canvas,width:canvas.width,height,pad};
  }
  function raster(text,size,width,halo,color,raw=false) {
    if(halo && !raw)return haloWord(text,size,width);
    const pad=halo?72:18;
    const widthPx=Math.ceil(width+pad*2),heightPx=Math.ceil(size*2+pad*2);
    const canvas=document.createElement('canvas');
    const resolution=halo?1:2;
    canvas.width=widthPx*resolution;canvas.height=heightPx*resolution;
    const g=canvas.getContext('2d');
    g.scale(resolution,resolution);g.font='700 '+size+'px '+family;
    g.textAlign='left';g.textBaseline='middle';g.lineJoin='round';
    if(halo) {
      g.fillStyle='#fff7ed';
      g.shadowColor='#ffe7c9';g.shadowBlur=32;
      g.globalAlpha=.66;g.fillText(text,pad,heightPx/2);
      g.shadowColor='#fff3df';g.shadowBlur=11;
      g.globalAlpha=.72;g.fillText(text,pad,heightPx/2);
      // Keep the core white; light lives outside the glyph, with no color wipe.
      g.globalCompositeOperation='destination-out';g.shadowBlur=0;
      g.globalAlpha=1;g.fillText(text,pad,heightPx/2);
    } else {
      g.shadowColor='#0a1724';g.shadowBlur=0;g.shadowOffsetY=0;
      g.lineWidth=1.15;g.strokeStyle='#11202c99';g.strokeText(text,pad,heightPx/2);
      g.fillStyle=color;g.fillText(text,pad,heightPx/2);
    }
    return {canvas,width:widthPx,height:heightPx,pad};
  }
  function colorLayer(body,color) {
    const canvas=document.createElement('canvas');canvas.width=body.canvas.width;canvas.height=body.canvas.height;
    const g=canvas.getContext('2d');g.drawImage(body.canvas,0,0);
    g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,canvas.width,canvas.height);
    return {...body,canvas};
  }
  function mistLayer(words,size,width) {
    const pad=72,height=Math.ceil(size*2+pad*2),canvas=document.createElement('canvas');
    canvas.width=Math.ceil(width+pad*2);canvas.height=height;
    const g=canvas.getContext('2d');
    for(const word of words)g.drawImage(word.halo.canvas,word.x+width/2+pad-word.halo.pad,(height-word.halo.height)/2);
    return {canvas,width:canvas.width,height,pad};
  }
  function artwork(g,cue,p) {
    const requestedSize=Number(p.fontSize)||76;
    const color=p.textColor||'#fff8ee';
    const key=requestedSize+'|'+color+'|'+(p.accentColor||'');
    const stored=cache.get(cue);
    if(stored?.key===key)return stored;
    g.font='700 '+requestedSize+'px '+family;
    const words=marks(cue).map(w=>({...w,word:w.word.toLocaleUpperCase('vi-VN')}));
    const natural=words.reduce((n,w)=>n+g.measureText(w.word).width,0)+Math.max(0,words.length-1)*g.measureText(' ').width;
    const size=Math.min(requestedSize,requestedSize*1260/Math.max(1,natural));
    g.font='700 '+size+'px '+family;
    const space=g.measureText(' ').width;
    const measured=words.map(w=>({...w,width:g.measureText(w.word).width}));
    const width=measured.reduce((n,w)=>n+w.width,0)+Math.max(0,measured.length-1)*space;
    let x=-width/2;
    const lit=measured.map(w=>{
      const result={...w,x,halo:raster(w.word,size,w.width,true,color)};
      x+=w.width+space;return result;
    });
    const label=words.map(w=>w.word).join(' ');
    const letters=[];
    const clusters=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('vi',{granularity:'grapheme'}).segment(label)].map(x=>x.segment):Array.from(label);
    let prefix='';
    for(const char of clusters) {
      const offset=g.measureText(prefix).width;
      prefix+=char;
      const advance=g.measureText(prefix).width-offset;
      if(char.trim())letters.push({offset,x:-width/2+offset,width:advance});
    }
    const body=raster(label,size,width,false,color);
    const result={key,size,width,words:lit,letters,body,tint:colorLayer(body,p.accentColor||'#ffe6ce'),mist:mistLayer(lit,size,width)};
    if(cache.size>=8)cache.delete(cache.keys().next().value);
    cache.set(cue,result);return result;
  }
  function atmosphere(g,t) {
    g.save();
    const wash=g.createLinearGradient(0,300,0,600);
    wash.addColorStop(0,'#0b233000');wash.addColorStop(.5,'#0b233038');wash.addColorStop(1,'#0b233000');
    g.fillStyle=wash;g.fillRect(0,300,1600,300);
    for(let i=0;i<7;i++) {
      const phase=t*(.045+i*.003)+i*2.39;
      const x=800+660*Math.sin(phase*.37+i);
      const y=465+300*Math.sin(phase*.29+i*1.41);
      g.globalAlpha=.045+.055*(.5+.5*Math.sin(phase));
      g.fillStyle='#fff0d8';g.beginPath();g.arc(x,y,1.2+(i%3)*.6,0,tau);g.fill();
    }
    // Sparse leaves enter beyond the frame and fade before looping.
    for(let i=0;i<3;i++) {
      const life=((t/(48+i*9)+i*.31)%1+1)%1;
      const x=-100+1800*life;
      const y=170+i*235+36*Math.sin(life*Math.PI*1.2+i);
      g.save();g.translate(x,y);g.rotate(t*.075+i);
      g.scale(1,.7+.2*Math.sin(t*.24+i));
      g.globalAlpha=.14*smooth(life/.12)*smooth((1-life)/.12);
      g.fillStyle='#edc297';g.beginPath();g.moveTo(-7,0);
      g.bezierCurveTo(0,-5,7,-4,10,0);g.bezierCurveTo(3,5,-3,5,-7,0);g.fill();g.restore();
    }
    g.restore();
  }
  function bubbleState(cue,t) {
    const first=cue.start<.001;
    const lead=first?0:.30,tail=.72;
    const from=cue.start-lead,to=cue.end+tail;
    if(t<from || t>=to)return null;
    const phase=clamp((t-from)/Math.max(.1,to-from));
    const opacity=(first?1:smooth((t-from)/lead))*smooth((to-t)/tail);
    const centerY=first?450-phase*225:625-phase*405;
    return {phase,opacity,centerY};
  }
  function drawCue(g,cue,t,p) {
    const state=bubbleState(cue,t);
    if(!state || state.opacity<=0)return;
    const art=artwork(g,cue,p),body=art.body,tint=art.tint;
    const alpha=state.opacity,glow=clamp(Number(p.glow??88)/100);
    const seed=(Number(String(cue.id).replace(/\D/g,''))||0)*.37;
    const swayX=14*Math.sin(t*.53+seed);
    g.save();g.translate(800+swayX,state.centerY);
    g.globalCompositeOperation='screen';
    let head=-art.width/2;
    for(const word of art.words) {
      const voice=smooth((t-word.start+.22)/.5)*smooth((word.end+.65-t)/.8);
      const halo=word.halo;
      const letterPhase=(word.x+art.width/2)/Math.max(1,art.width)*5;
      const lift=7*Math.sin(t*.95+letterPhase+seed);
      g.globalAlpha=alpha*glow*(.28+.85*voice);
      g.drawImage(halo.canvas,word.x-halo.pad,-halo.height/2+lift,halo.width,halo.height);
      if(t>=word.end)head=word.x+word.width;
      else if(t>=word.start)head=word.x+word.width*clamp((t-word.start)/Math.max(.06,word.end-word.start));
    }
    g.globalCompositeOperation='source-over';
    art.letters.forEach((letter,i)=>{
      const drift=7*Math.sin(t*.95+i*.27+seed);
      const angle=.042*Math.sin(t*.73+i*.31+seed);
      g.save();g.translate(letter.x+letter.width/2,drift);g.rotate(angle);
      g.globalAlpha=alpha;
      const sx=(body.pad+letter.offset)*2;
      g.drawImage(body.canvas,sx,0,letter.width*2,body.canvas.height,
        -letter.width/2,-body.height/2,letter.width,body.height);
      const progress=clamp((head-letter.x)/Math.max(.1,letter.width));
      if(progress>0) {
        g.globalAlpha=alpha*.42;
        g.drawImage(tint.canvas,sx,0,letter.width*2*progress,tint.canvas.height,
          -letter.width/2,-tint.height/2,letter.width*progress,tint.height);
      }
      g.restore();
    });
    g.restore();
  }
  const musicSprites=new Map();
  function musicSprite(icon,radius) {
    const key=icon+'|'+radius;
    if(musicSprites.has(key))return musicSprites.get(key);
    const pad=8,size=(radius+pad)*2,canvas=document.createElement('canvas');
    canvas.width=canvas.height=size*2;
    const g=canvas.getContext('2d');
    g.scale(2,2);g.translate(size/2,size/2);
    const glass=g.createRadialGradient(-radius*.36,-radius*.42,2,0,0,radius);
    glass.addColorStop(0,'#fff8e62e');glass.addColorStop(.48,'#e4f0ff0b');glass.addColorStop(1,'#fff0db24');
    g.fillStyle=glass;g.beginPath();g.arc(0,0,radius,0,tau);g.fill();
    g.lineWidth=1.4;g.strokeStyle='#fff0d56e';g.stroke();
    g.beginPath();g.arc(0,0,radius-4,-2.52,-.82);
    g.strokeStyle='#fff7e8aa';g.lineWidth=2;g.stroke();
    g.beginPath();g.ellipse(-radius*.28,-radius*.43,radius*.15,radius*.06,-.5,0,tau);
    g.fillStyle='#ffffff50';g.fill();
    g.fillStyle='#fff8ec';g.shadowColor='#ffe7b780';g.shadowBlur=6;
    g.font=Math.round(radius*.98)+'px "Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(icon,0,2);
    const result={canvas,size,radius};musicSprites.set(key,result);return result;
  }
  function instrumentalWindows(p) {
    if(!p.instrumentalBubbles?.enabled)return [];
    const duration=Number(p.audioDuration||p.duration)||334;
    const intervals=(p.lyrics||[]).map(cue=>({
      start:Math.max(0,cue.start-(cue.start<.001?0:.30)),
      end:Math.min(duration,cue.end+.72)
    })).sort((a,b)=>a.start-b.start);
    const windows=[];let end=0;
    for(const interval of intervals) {
      if(interval.start-end>=1.3)windows.push({from:end,to:interval.start});
      end=Math.max(end,interval.end);
    }
    if(duration-end>=1.3)windows.push({from:end,to:duration});
    return windows;
  }
  function instrumentalState(p,t) {
    const window=instrumentalWindows(p).find(gap=>t>=gap.from && t<gap.to);
    if(!window)return null;
    return {...window,opacity:smooth((t-window.from)/.60)*smooth((window.to-t)/.70),age:t-window.from};
  }
  function musicBubbleFlights(p,t) {
    if(!p.instrumentalBubbles?.enabled || t<0)return [];
    const icons=p.instrumentalBubbles.icons||['\u{1f3b5}','\u{1f3b6}','\u{1f3bc}','\u{1f3a7}','\u{1f3b7}','\u{1f3b9}'];
    if(!icons.length)return [];
    const radii=[43,57,47,61,45,53],lanes=[.50,.34,.66,.22,.78,.43,.58];
    const interval=1.55,lifetime=8.8,flights=[];
    // Only births depend on lyric gaps. Each flight then follows its own clock.
    for(const window of instrumentalWindows(p)) {
      if(window.from>t || window.to<t-lifetime)continue;
      const first=Math.max(0,Math.floor((t-lifetime-window.from)/interval)+1);
      const last=Math.min(Math.floor((t-window.from)/interval),Math.ceil((window.to-window.from)/interval)-1);
      for(let turn=first;turn<=last;turn++) {
        const bornAt=window.from+turn*interval;
        if(bornAt>=window.to)continue;
        const age=t-bornAt;
        if(age<0 || age>=lifetime)continue;
        const phase=age/lifetime,index=turn%Math.min(6,icons.length),radius=radii[index];
        const x=1600*lanes[turn%lanes.length]+20*Math.sin(age*.55+turn);
        const y=900+radius+24-phase*(900+radius*2+110);
        const opacity=smooth(age/.35)*smooth((lifetime-age)/.9)*.88;
        flights.push({id:window.from+'-'+turn,bornAt,turn,index,x,y,radius,opacity,angle:.055*Math.sin(age*.43+turn)});
      }
    }
    return flights;
  }
  function drawMusicBubbles(g,p,t) {
    if(!p.instrumentalBubbles?.enabled)return;
    const icons=p.instrumentalBubbles.icons||['\u{1f3b5}','\u{1f3b6}','\u{1f3bc}','\u{1f3a7}','\u{1f3b7}','\u{1f3b9}'];
    const radii=[43,57,47,61,45,53];
    const sprites=icons.slice(0,6).map((icon,i)=>musicSprite(icon,radii[i]));
    g.save();
    for(const flight of musicBubbleFlights(p,t)) {
      const sprite=sprites[flight.index];
      g.save();g.translate(flight.x,flight.y);g.rotate(flight.angle);
      g.globalAlpha=flight.opacity;
      g.drawImage(sprite.canvas,-sprite.size/2,-sprite.size/2,sprite.size,sprite.size);
      g.restore();
    }
    g.restore();
  }
  function draw(g,p,t) {
    atmosphere(g,t);
    drawMusicBubbles(g,p,t);
    const cues=p.lyrics||[];
    for(const cue of cues)drawCue(g,cue,t,p);
    const upcoming=cues.find(cue=>cue.start>t && cue.start<t+1.3);
    if(upcoming)artwork(g,upcoming,p);
  }
  return {draw,marks,bubbleState,instrumentalState,musicBubbleFlights};
})();
