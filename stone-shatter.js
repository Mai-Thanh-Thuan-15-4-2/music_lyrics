/* Deterministic stone fragments: preview, seeking and export use the same song clock. */
window.StoneShatter = (() => {
  'use strict';
  const cache = new Map(), W = 1600, H = 900;
  document.fonts?.addEventListener('loadingdone', () => cache.clear());
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => { v=clamp(v); return v*v*(3-2*v); };
  function random(seed) {
    return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
  }
  function clip(poly, nx, ny, limit) {
    const out=[];
    for(let i=0;i<poly.length;i++) {
      const a=poly[i],b=poly[(i+1)%poly.length];
      const da=a[0]*nx+a[1]*ny-limit,db=b[0]*nx+b[1]*ny-limit;
      if(da<=0)out.push(a);
      if((da<=0)!==(db<=0)) { const f=da/(da-db); out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]); }
    }
    return out;
  }
  function polygon(g, points, ox=0, oy=0) {
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x-ox,y-oy):g.moveTo(x-ox,y-oy)); g.closePath();
  }
  function layout(cue,p,family) {
    family=p.font==='oswald'?'"Studio Oswald", sans-serif':family;
    const label=p.uppercase?cue.text.toLocaleUpperCase('vi-VN'):cue.text;
    const key=[cue.id,label,p.fontSize,family,p.textColor,p.accentColor].join('|');
    if(cache.has(key))return cache.get(key);
    const probe=document.createElement('canvas').getContext('2d');
    let size=Number(p.fontSize)||76;
    probe.font='700 '+size+'px '+family;
    size=Math.min(size,size*1410/Math.max(1,probe.measureText(label).width));
    const font='700 '+size+'px '+family;
    probe.font=font;
    const width=Math.ceil(probe.measureText(label).width)+32,height=Math.ceil(size*2.0)+28;
    const art=document.createElement('canvas');art.width=width;art.height=height;
    const a=art.getContext('2d',{willReadFrequently:true});
    a.shadowColor='rgba(0,0,0,.8)';a.shadowBlur=4;a.shadowOffsetY=2;
    a.font=font;a.textAlign='center';a.textBaseline='middle';
    a.lineJoin='round';a.lineWidth=2;a.strokeStyle='#5b6066';a.strokeText(label,width/2,height/2);
    const shade=a.createLinearGradient(0,height*.22,0,height*.79);
    shade.addColorStop(0,'#ffffff');shade.addColorStop(.45,p.textColor||'#f2eee6');shade.addColorStop(1,'#b9b4ad');
    a.fillStyle=shade;a.fillText(label,width/2,height/2);
    const rng=random(137+Number(cue.id)*617);
    a.shadowBlur=0;a.shadowOffsetY=0;
    a.globalCompositeOperation='source-atop';
    for(let i=0;i<width*height/240;i++) {
      a.fillStyle=i%3?'rgba(30,33,36,.10)':'rgba(255,255,255,.20)';
      a.fillRect(rng()*width,rng()*height,1+rng()*1.8,.6+rng()*1.4);
    }
    a.globalCompositeOperation='source-over';
    const marks=cue.words||[],words=label.split(/\s+/),gap=probe.measureText(' ').width;
    let cursor=(width-probe.measureText(label).width)/2;
    const spans=words.map((s,i)=>{
      const w=probe.measureText(s).width;
      const mark=marks[i]||{start:cue.start+(cue.end-cue.start)*i/words.length};
      const span={x:cursor,width:w,start:mark.start,end:mark.end};
      cursor+=w+gap; return span;
    });
    const cells=[], step=Math.max(24,size*.39);
    for(let y=step*.4;y<height+step/3;y+=step)
      for(let x=step*.4;x<width+step/3;x+=step)
        cells.push([Math.min(width,x+(rng()-.5)*step*.78),Math.min(height,y+(rng()-.5)*step*.78)]);
    const shards=[];
    for(const point of cells) {
      let poly=[[0,0],[width,0],[width,height],[0,height]];
      for(const other of cells) {
        if(point===other)continue;
        const nx=other[0]-point[0],ny=other[1]-point[1];
        if(Math.abs(nx)>step*3||Math.abs(ny)>step*3)continue;
        poly=clip(poly,nx,ny,(other[0]**2+other[1]**2-point[0]**2-point[1]**2)/2);
        if(poly.length<3)break;
      }
      if(poly.length<3)continue;
      const x0=Math.max(0,Math.floor(Math.min(...poly.map(v=>v[0])))-2);
      const y0=Math.max(0,Math.floor(Math.min(...poly.map(v=>v[1])))-2);
      const x1=Math.min(width,Math.ceil(Math.max(...poly.map(v=>v[0])))+2);
      const y1=Math.min(height,Math.ceil(Math.max(...poly.map(v=>v[1])))+2);
      const piece=document.createElement('canvas');piece.width=x1-x0;piece.height=y1-y0;
      if(piece.width<=0||piece.height<=0)continue;
      const s=piece.getContext('2d',{willReadFrequently:true});
      polygon(s,poly,x0,y0);s.clip();s.drawImage(art,-x0,-y0);
      const pixels=s.getImageData(0,0,piece.width,piece.height).data;
      let ink=0; for(let k=3;k<pixels.length;k+=4)if(pixels[k]>30)ink++;
      if(ink<4)continue;
      shards.push({canvas:piece,x:x0+piece.width/2,y:y0+piece.height/2,
        vx:(point[0]/width-.5)*190+(rng()-.5)*220,vy:-110-rng()*150,
        spin:(rng()-.5)*6.5,delay:rng()*.065,depth:.4+rng()*.6,poly});
    }
    for(const shard of shards) {
      shard.wordIndex=spans.reduce((best,s,i)=> {
        const distance=x=>Math.abs(shard.x-(x.x+x.width/2));
        return distance(s)<distance(spans[best])?i:best;
      },0);
    }
    const result={art,width,height,spans,shards,size,font,label};
    cache.set(key,result);
    if(cache.size>8)cache.delete(cache.keys().next().value);
    return result;
  }
  const HIT_HOLD = .12, FLIGHT = 1.65;
  function activeCue(p,t) {
    const current=p.lyrics.find(c=>t>=c.start&&t<c.end);
    if(current)return current;
    return p.lyrics.find(c=>t>=c.start-.26&&t<c.start)||null;
  }
  function intact(g,p,cue,art,t,ox,cy) {
    const tokens=art.label.split(/\s+/),local=t-cue.start+.26;
    art.spans.forEach((s,i)=>{
      const hit=t-s.start;
      if(hit>=HIT_HOLD)return;
      const delay=Math.min(.16,i*.015),q=clamp((local-delay)/.50);
      const entry=1-Math.pow(1-q,3);
      const spring=Math.sin(q*Math.PI*2)*Math.exp(-q*3)*(1-q)*8;
      const pulse=hit>=0?Math.sin(Math.PI*clamp(hit/HIT_HOLD)):0;
      const dy=(1-entry)*36+spring-pulse*3;
      const scale=1-(1-entry)*.07+pulse*.04;
      const x=ox+s.x+s.width/2;
      g.save();g.globalAlpha=ease((local-delay)/.16);
      g.translate(x,cy+dy);g.scale(scale,scale);
      const sx=Math.max(0,s.x-2),sw=Math.min(art.width-sx,s.width+4);
      g.drawImage(art.art,sx,0,sw,art.height,-s.width/2-2,-art.height/2,sw,art.height);
      if(hit>=0) {
        g.font=art.font;g.textAlign='center';g.textBaseline='middle';
        g.fillStyle=p.accentColor||'#ffe4b8';g.fillText(tokens[i],0,0);
      }
      g.restore();
    });
  }
  function falling(g,p,cue,art,t,ox,cy) {
    const oy=cy-art.height/2;
    for(const s of art.shards) {
      const mark=art.spans[s.wordIndex];
      const age=t-mark.start-HIT_HOLD;
      if(age<0||age>FLIGHT)continue;
      const seconds=Math.max(0,age-s.delay*.38);
      const impulse=ease(seconds/.07);
      const vx=((s.x-mark.x-mark.width/2)/Math.max(1,mark.width)*95+s.vx*.32);
      const x=ox+s.x+vx*seconds*impulse;
      const y=oy+s.y+(-65+s.vy*.25)*seconds*impulse+760*seconds*seconds;
      if(y-s.canvas.height>H+80)continue;
      g.save();g.globalAlpha=1;
      g.translate(x,y);g.rotate(s.spin*seconds*1.05);
      g.scale(1,Math.max(.42,Math.abs(Math.cos(seconds*s.spin*.45))));
      g.drawImage(s.canvas,-s.canvas.width/2,-s.canvas.height/2);
      g.restore();
    }
  }
  function lyricY(p) {
    return p.position==='upper'?H*.245:(p.position==='lower'||p.position==='bottom')?H*.76:H*.51;
  }
  function lyrics(g,p,t,family) {
    const current=activeCue(p,t);
    const cy=lyricY(p);
    g.save();
    // Older debris keeps falling all the way out, even after the next line arrives.
    for(const cue of p.lyrics) {
      if(t<cue.start+HIT_HOLD)break;
      const last=(cue.words?.at(-1)?.start??cue.end)+HIT_HOLD+FLIGHT;
      if(t>last)continue;
      const art=layout(cue,p,family);
      falling(g,p,cue,art,t,(W-art.width)/2,cy);
    }
    if(current) {
      const art=layout(current,p,family);
      intact(g,p,current,art,t,(W-art.width)/2,cy);
    }
    g.restore();
  }
  function inspect(p,t,family) {
    const cue=activeCue(p,t),cy=lyricY(p);
    let fragments=0,deepest=0;
    for(const row of p.lyrics) {
      if(t<row.start)break;
      if(t>row.end+FLIGHT)continue;
      const art=layout(row,p,family);
      for(const s of art.shards) {
        const age=t-art.spans[s.wordIndex].start-HIT_HOLD;
        if(age<0||age>FLIGHT)continue;
        const seconds=Math.max(0,age-s.delay*.38);
        const y=cy-art.height/2+s.y+(-65+s.vy*.25)*seconds*ease(seconds/.07)+760*seconds*seconds;
        if(y-s.canvas.height>H+80)continue;
        fragments++;deepest=Math.max(deepest,y);
      }
    }
    if(!cue)return {active:0,fragments,deepest};
    const art=layout(cue,p,family);
    return {active:1,id:cue.id,text:cue.text,trigger:'word-start',
      intactWords:art.spans.filter(s=>t<s.start+HIT_HOLD).length,
      fragments,deepest,width:art.width,size:art.size};
  }
  function spectrum(g,p,t) {
    const audio=p.instrumentalSpectrum;
    if(!audio)return;
    const segment=audio.segments.find(s=>t>=s.start&&t<s.end);
    if(!segment)return;
    const opacity=Number.isFinite(audio.opacityOverride)?Math.max(0,Math.min(1,audio.opacityOverride)):ease((t-segment.start)/.65)*ease((segment.end-t)/.5);
    const frame=(t-segment.start)*audio.fps;
    const index=Math.min(segment.values.length-1,Math.floor(frame));
    const a=segment.values[index],b=segment.values[Math.min(index+1,segment.values.length-1)];
    if(!a||!b)return;
    const mix=frame-Math.floor(frame),count=a.length,width=1030,step=width/count,cy=audio.centerY ?? 535;
    g.save();g.globalAlpha=opacity;
    g.textAlign='center';g.textBaseline='middle';
    g.font='700 46px "Studio Oswald", sans-serif';
    if(audio.showTitle!==false){
    g.fillStyle=p.textColor;g.fillText(p.songTitle.toLocaleUpperCase('vi-VN'),800,285);
    g.font='500 21px "Studio Oswald", sans-serif';
    g.fillStyle=p.accentColor;g.fillText(p.subtitle || 'CHA CHA CHA REMIX',800,332);
    }
    const rainbow=Array.isArray(audio.colors)&&audio.colors.length>1;
    const fill=rainbow?g.createLinearGradient(800-width/2,0,800+width/2,0):g.createLinearGradient(0,cy-145,0,cy+80);
    if(rainbow)audio.colors.forEach((color,i)=>fill.addColorStop(i/(audio.colors.length-1),color));
    else {fill.addColorStop(0,'#fff1d0');fill.addColorStop(.5,'#ffd08c');fill.addColorStop(1,'#ce7e4c');}
    for(let i=0;i<count;i++) {
      const value=(a[i]*(1-mix)+b[i]*mix)/255;
      const height=8+value*146,x=800-width/2+i*step;
      g.fillStyle=fill;g.beginPath();g.roundRect(x,cy-height,step*.48,height*1.38,3);g.fill();
      g.globalAlpha=opacity*(.12+.20*value);
      g.fillStyle=rainbow?fill:'#ffe6b9';g.beginPath();g.roundRect(x-3,cy-height-3,step*.48+6,height*1.38+6,5);g.fill();
      g.globalAlpha=opacity;
      g.fillStyle='#fff3dc';g.fillRect(x,cy-height-4-value*7,step*.48,2);
    }
    g.globalAlpha=opacity*.35;g.fillStyle=p.accentColor;
    g.fillRect(800-width/2,cy+70,width,1);
    g.restore();
  }
  function extras(g,p,t,family) {
    const title=p.stoneTitle;
    if(title&&t>=0&&t<title.end+FLIGHT) {
      const tp={...p,fontSize:154};
      const cue={id:-10,start:.20,end:title.end,text:p.songTitle,
        words:title.words};
      const art=layout(cue,tp,family),ox=(W-art.width)/2,cy=title.y ?? 420;
      g.save();
      falling(g,tp,cue,art,t,ox,cy);
      if(t<cue.end)intact(g,tp,cue,art,t,ox,cy);
      g.globalAlpha=ease(t/.7)*ease(((title.subtitleEnd ?? 4.9)-t)/.8);
      g.font='500 28px "Studio Oswald", sans-serif';g.textAlign='center';
      g.fillStyle=p.accentColor;g.fillText(p.subtitle || 'CHA CHA CHA REMIX',800,title.subtitleY ?? 555);
      g.restore();
    }
    spectrum(g,p,t);
  }
  return {lyrics,inspect,extras,spectrum};
})();
