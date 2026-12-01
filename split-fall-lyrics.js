/* Horizontal lyric cuts: buoyant upper halves, heavy lower halves, and contact-packed edge piles. */
window.SplitFallLyrics=(()=>{
  'use strict';
  const W=1600,H=900,CELL=2,COLS=W/CELL,ROWS=H/CELL,plans=new WeakMap();
  const unit=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=unit(v);return v*v*(3-2*v)};
  const mix=(a,b,t)=>a+(b-a)*t;
  function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  function bounds(canvas){
    const g=canvas.getContext('2d',{willReadFrequently:true}),pixels=g.getImageData(0,0,canvas.width,canvas.height).data;
    let x0=canvas.width,y0=canvas.height,x1=-1,y1=-1;
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
      const k=(y*canvas.width+x)*4;
      if(pixels[k+3]<64||Math.max(pixels[k],pixels[k+1],pixels[k+2])<100)continue;
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    if(x1<0)return {x:0,y:0,w:canvas.width,h:canvas.height};
    x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);
    return {x:x0,y:y0,w:Math.min(canvas.width-x0,x1-x0+3),h:Math.min(canvas.height-y0,y1-y0+3)};
  }
  function crop(canvas,box){
    const out=document.createElement('canvas');out.width=box.w;out.height=box.h;
    out.getContext('2d').drawImage(canvas,box.x,box.y,box.w,box.h,0,0,box.w,box.h);
    return out;
  }
  function sprite(word,font,width,size,color){
    const r=1.5,w=Math.ceil(width+20),h=Math.ceil(size*1.65);
    const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*r);canvas.height=Math.ceil(h*r);
    const g=canvas.getContext('2d');g.scale(r,r);g.font=font;g.textAlign='center';g.textBaseline='middle';
    g.lineJoin='round';g.lineWidth=1.8;g.strokeStyle='#182332';g.strokeText(word,w/2,h/2);
    g.fillStyle=color;g.fillText(word,w/2,h/2);
    const box=bounds(canvas),tight=crop(canvas,box);
    return {canvas:tight,w:tight.width/r,h:tight.height/r,r,
      offsetX:(box.x+box.w/2)/r-w/2,offsetY:(box.y+box.h/2)/r-h/2};
  }
  function halfSprite(art,side){
    const middle=Math.floor(art.canvas.height/2),start=side?middle:0,height=side?art.canvas.height-middle:middle;
    const half=document.createElement('canvas');half.width=art.canvas.width;half.height=height;
    half.getContext('2d').drawImage(art.canvas,0,start,art.canvas.width,height,0,0,half.width,height);
    const box=bounds(half),canvas=crop(half,box);
    return {canvas,w:canvas.width/art.r,h:canvas.height/art.r,
      offsetX:(box.x+box.w/2)/art.r-art.w/2,
      offsetY:(start+box.y+box.h/2)/art.r-art.h/2};
  }
  function packedShape(piece){
    const r=1.5,c=Math.abs(Math.cos(piece.angle)),s=Math.abs(Math.sin(piece.angle));
    const w=Math.ceil((piece.art.w*c+piece.art.h*s)*piece.scale+4);
    const h=Math.ceil((piece.art.w*s+piece.art.h*c)*piece.scale+4);
    const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*r);canvas.height=Math.ceil(h*r);
    const g=canvas.getContext('2d',{willReadFrequently:true});
    g.scale(r,r);g.translate(w/2,h/2);g.rotate(piece.angle);g.scale(piece.scale,piece.scale);
    g.drawImage(piece.art.canvas,-piece.art.w/2,-piece.art.h/2,piece.art.w,piece.art.h);
    const pixels=g.getImageData(0,0,canvas.width,canvas.height).data;
    const cols=Math.ceil(w/CELL),top=new Int16Array(cols).fill(32767),bottom=new Int16Array(cols).fill(-1),cells=new Set();
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
      const k=(y*canvas.width+x)*4;
      if(pixels[k+3]<72||Math.max(pixels[k],pixels[k+1],pixels[k+2])<100)continue;
      const gx=Math.min(cols-1,Math.floor(x/r/CELL)),gy=Math.floor(y/r/CELL);
      top[gx]=Math.min(top[gx],gy);bottom[gx]=Math.max(bottom[gx],gy);cells.add(gy*cols+gx);
    }
    return {canvas,w,h,cols,top,bottom,cells:[...cells]};
  }
  function pack(piece,surface,occupancy){
    const shape=piece.shape,preferred=piece.item.x+piece.art.offsetX;
    const target=Math.round((preferred-shape.w/2)/CELL),ceiling=piece.side===0;
    const lo=Math.max(2,target-88),hi=Math.min(COLS-shape.cols-2,target+88);
    let best=null;
    // Actual opaque glyph contours carry the load; transparent sprite margins never add spacing.
    for(let x=lo;x<=hi;x+=2){
      let y=ceiling?-32767:32767;
      for(let k=0;k<shape.cols;k++){
        if(shape.bottom[k]<0)continue;
        if(ceiling)y=Math.max(y,surface[x+k]-shape.top[k]+1);
        else y=Math.min(y,surface[x+k]-shape.bottom[k]-1);
      }
      const score=(ceiling?-y:y)-Math.abs(x-target)*.045;
      if(!best||score>best.score)best={x,y,score};
    }
    let contacts=0;
    for(let k=0;k<shape.cols;k++){
      if(shape.bottom[k]<0)continue;
      if(ceiling){
        if(best.y+shape.top[k]===surface[best.x+k]+1)contacts++;
        surface[best.x+k]=Math.max(surface[best.x+k],best.y+shape.bottom[k]);
      }else{
        if(best.y+shape.bottom[k]===surface[best.x+k]-1)contacts++;
        surface[best.x+k]=Math.min(surface[best.x+k],best.y+shape.top[k]);
      }
    }
    for(const cell of shape.cells){
      const x=best.x+cell%shape.cols,y=best.y+Math.floor(cell/shape.cols);
      const index=y*COLS+x;
      if(y>=0&&y<ROWS){
        if(occupancy[index])piece.overlapCells++;
        occupancy[index]=1;
      }
    }
    piece.x=best.x*CELL+shape.w/2;piece.y=best.y*CELL+shape.h/2;
    piece.contacts=contacts;
  }
  function plan(g,p,fallback){
    const settings=p.splitFallLyrics||{},family=p.font==='oswald'?'"Studio Oswald", sans-serif':fallback;
    const timing=p.lyrics.map(c=>[c.text,c.start,c.end,c.words?.map(w=>[w.start,w.end])]);
    const key=JSON.stringify([family,p.uppercase,p.textColor,settings,timing]),old=plans.get(p.lyrics);
    if(old?.key===key)return old;
    const size=Number(settings.fontSize)||86,readY=Number(settings.readingY)||435,rows=[],words=[],pieces=[];
    for(const [index,cue] of p.lyrics.entries()){
      const text=p.uppercase?cue.text.toLocaleUpperCase('vi-VN'):cue.text,tokens=text.split(/\s+/);
      g.font='700 '+size+'px '+family;
      const widths=tokens.map(w=>g.measureText(w).width),gap=g.measureText(' ').width;
      const natural=widths.reduce((a,b)=>a+b,0)+gap*(tokens.length-1),ratio=Math.min(1,1320/Math.max(1,natural));
      const actual=size*ratio,font='700 '+actual+'px '+family,origin=(W-natural*ratio)/2;
      const previous=p.lyrics[index-1],last=previous?.words?.at(-1)?.start??previous?.end??-2;
      const enter=cue.start===0?-.65:Math.max(cue.start-.65,Math.min(cue.start-.32,last+.06));
      const duration=cue.start-enter,row={ref:cue,enter,items:[]};
      let left=origin;
      tokens.forEach((word,i)=>{
        const width=widths[i]*ratio,mark=cue.words?.[i]||{start:cue.start+(cue.end-cue.start)*i/tokens.length,end:cue.end};
        const rng=random(2399+Number(cue.id)*719+i*233),seed=rng();
        const art=sprite(word,font,width,actual,p.textColor||'#fff9ef');
        const item={word,mark,x:left+width/2+art.offsetX,y:readY+art.offsetY,baseY:readY,size:actual,width,seed,cueIndex:index,
          swayAngle:(Number(settings.lineSwayDegrees)||.45)*Math.PI/180,swayPixels:2,
          enter,entryDuration:duration,lineWidth:natural*ratio,
          splitAt:mark.start+Math.min(.14,Math.max(.045,(mark.end-mark.start)*.30)),
          art,pieces:[]};
        for(let side=0;side<2;side++){
          const piece={item,side,art:halfSprite(item.art,side),scale:.255+rng()*.030,
            angle:(rng()-.5)*(side?.30:.22),seed:rng(),overlapCells:0};
          piece.shape=packedShape(piece);item.pieces.push(piece);pieces.push(piece);
        }
        left+=width+gap*ratio;words.push(item);row.items.push(item);
      });
      rows.push(row);
    }
    const floor=new Int16Array(COLS).fill(ROWS),ceiling=new Int16Array(COLS).fill(-1);
    const occupied=new Uint8Array(COLS*ROWS),occupancy=[occupied,occupied],lastLanding=[-10,-10];
    for(const piece of pieces){
      pack(piece,piece.side?floor:ceiling,occupancy[piece.side]);
      const release=reading(piece.item,piece.item.splitAt),c=Math.cos(release.angle),s=Math.sin(release.angle);
      piece.startX=release.x+c*piece.art.offsetX-s*piece.art.offsetY;
      piece.startY=release.y+s*piece.art.offsetX+c*piece.art.offsetY;
      piece.startAngle=release.angle;
      const distance=Math.max(1,Math.abs(piece.y-piece.startY));
      const physicalDuration=piece.side?Math.sqrt(2*distance/1450):2.15+distance/390;
      // Preserve contact order when neighboring words are sung in quick succession.
      piece.landAt=Math.max(piece.item.splitAt+physicalDuration,lastLanding[piece.side]+.055);
      piece.duration=piece.landAt-piece.item.splitAt;
      piece.settleAt=piece.landAt+(piece.side?.13:.22);
      lastLanding[piece.side]=piece.landAt;
    }
    const settled=pieces.slice().sort((a,b)=>a.settleAt-b.settleAt||a.item.mark.start-b.item.mark.start||a.side-b.side);
    const layer=document.createElement('canvas');layer.width=W*1.2;layer.height=H*1.2;
    const layerCtx=layer.getContext('2d');layerCtx.scale(1.2,1.2);
    const result={key,rows,words,pieces,settled,layer,layerCtx,pileCount:0,pileTime:-Infinity};
    plans.set(p.lyrics,result);return result;
  }
  function reading(item,t){
    const q=unit((t-item.enter)/item.entryDuration);
    // Every word shares one rigid line transform, including its original font baseline.
    const angle=Math.sin(t*.82)*item.swayAngle,c=Math.cos(angle),s=Math.sin(angle);
    const slide=-(W/2+item.lineWidth/2+40)*Math.pow(1-q,3);
    const anchorX=W/2+slide+Math.sin(t*.67)*item.swayPixels;
    const anchorY=item.baseY+Math.sin(t*.74)*item.swayPixels;
    const dx=item.x-W/2,dy=item.y-item.baseY;
    return {x:anchorX+c*dx-s*dy,y:anchorY+s*dx+c*dy,angle,
      anchorX,anchorY,alpha:1,reveal:1,entryProgress:q,phase:q<1?'whole-line-slide':'reading'};
  }
  function moving(piece,t){
    const item=piece.item,age=t-item.splitAt;if(age<0)return null;
    const u=unit(age/piece.duration),upper=piece.side===0;
    const progress=upper?1-Math.pow(1-u,2):u*u;
    const scale=mix(1,piece.scale,ease((u-.07)/.72));
    const sway=upper?Math.sin(age*2.7+piece.seed*9)*15*Math.sin(Math.PI*u):0;
    const angle=mix(piece.startAngle,piece.angle,ease(u))+(upper?Math.sin(age*2.1)*.055*Math.sin(Math.PI*u):.025*Math.sin(Math.PI*u));
    if(t<piece.landAt)return {
      x:mix(piece.startX,piece.x,ease(u))+sway,
      y:mix(piece.startY,piece.y,progress),angle,scale,
      phase:upper?'buoyant-rise':'heavy-fall'};
    const impact=unit((t-piece.landAt)/(upper?.22:.13));
    return {x:piece.x,y:piece.y+(upper?1.1:-1.6)*Math.sin(Math.PI*impact)*(1-impact),
      angle:piece.angle,scale:piece.scale,phase:impact<1?'contact':'settled'};
  }
  function paintWord(g,item,state,alpha){
    if(alpha<.002)return;
    g.save();g.globalAlpha=alpha;g.translate(state.x,state.y);g.rotate(state.angle);
    g.drawImage(item.art.canvas,-item.art.w/2,-item.art.h/2,item.art.w,item.art.h);g.restore();
  }
  function paintPiece(g,piece,state){
    g.save();g.translate(state.x,state.y);g.rotate(state.angle);g.scale(state.scale,state.scale);
    g.drawImage(piece.art.canvas,-piece.art.w/2,-piece.art.h/2,piece.art.w,piece.art.h);g.restore();
  }
  function activePieces(track,t){
    return track.pieces.filter(piece=>t>=piece.item.splitAt&&t<piece.settleAt).map(piece=>({...piece,state:moving(piece,t)}));
  }
  function pile(track,t){
    if(t<track.pileTime){track.layerCtx.clearRect(0,0,W,H);track.pileCount=0}
    while(track.pileCount<track.settled.length&&track.settled[track.pileCount].settleAt<=t){
      const piece=track.settled[track.pileCount++];
      paintPiece(track.layerCtx,piece,{x:piece.x,y:piece.y,angle:piece.angle,scale:piece.scale});
    }
    track.pileTime=t;return track.layer;
  }
  function roseTargets(track){
    if(track.roseTargets)return track.roseTargets;
    const paths=[
      [[0,260],[-135,235,-245,180,-272,80],[-322,15,-300,-90,-246,-135],[-255,-215,-165,-274,-95,-246],[-25,-295,72,-277,125,-238],[205,-248,267,-183,260,-120],[323,-63,310,38,267,91],[247,180,128,241,0,260]],
      [[0,260],[-98,169,-211,68,-246,-135]],
      [[0,260],[123,189,238,75,260,-120]],
      [[-272,80],[-177,134,-38,139,65,86],[160,39,203,-58,170,-157],[219,-170,251,-149,260,-120]],
      [[267,91],[186,165,43,190,-64,121],[-151,66,-204,-46,-173,-162],[-207,-166,-236,-151,-246,-135]],
      [[-173,-162],[-144,-224,-49,-233,12,-184],[65,-227,139,-213,170,-157]],
      [[-173,-162],[-133,-119,-99,-76,-100,-17],[-69,46,6,88,65,86]],
      [[170,-157],[134,-92,90,-44,61,22],[1,81,-79,90,-117,38]],
      [[-100,-17],[-116,-82,-72,-150,12,-184],[84,-176,117,-122,100,-71],[90,-32,48,5,0,17]],
      [[-100,-17],[-43,-52,50,-47,100,-71]],
      [[12,-184],[-38,-160,-50,-108,-12,-87],[28,-63,73,-96,54,-126],[34,-154,-12,-142,-17,-118],[3,-100,22,-109,19,-120]]
    ];
    const samples=[];
    for(const path of paths){
      let from=path[0];
      for(const part of path.slice(1)){
        for(let k=0;k<90;k++){
          const u=k/90,v=1-u;
          const x=v*v*v*from[0]+3*v*v*u*part[0]+3*v*u*u*part[2]+u*u*u*part[4];
          const y=v*v*v*from[1]+3*v*v*u*part[1]+3*v*u*u*part[3]+u*u*u*part[5];
          const dx=3*v*v*(part[0]-from[0])+6*v*u*(part[2]-part[0])+3*u*u*(part[4]-part[2]);
          const dy=3*v*v*(part[1]-from[1])+6*v*u*(part[3]-part[1])+3*u*u*(part[5]-part[3]);
          const previous=samples.at(-1),length=previous?Math.hypot(x-previous.x,y-previous.y):0;
          samples.push({x,y,angle:Math.atan2(dy,dx),distance:(previous?.distance||0)+Math.min(length,10)});
        }
        from=[part[4],part[5]];
      }
    }
    const total=samples.at(-1).distance;
    const ordered=track.pieces.slice().sort((a,b)=>a.x-b.x||a.side-b.side||a.item.mark.start-b.item.mark.start);
    const targets=new Map();
    let cursor=0;
    ordered.forEach((piece,index)=>{
      const distance=(index+.5)/ordered.length*total;
      while(cursor<samples.length-1&&samples[cursor].distance<distance)cursor++;
      const point=samples[cursor],ribbon=Math.sin(index*2.39996)*7;
      let angle=point.angle;
      while(angle-piece.angle>Math.PI)angle-=Math.PI*2;
      while(angle-piece.angle<-Math.PI)angle+=Math.PI*2;
      targets.set(piece,{x:800+point.x-Math.sin(angle)*ribbon,y:435+point.y+Math.cos(angle)*ribbon,angle});
    });
    track.roseTargets=targets;return targets;
  }
  function roseState(piece,target,t,settings){
    const start=Number(settings.start)||383.5;
    const source=start>=piece.settleAt?{x:piece.x,y:piece.y,angle:piece.angle,scale:piece.scale}:moving(piece,start);
    const duration=Number(settings.assemblySeconds)||5.8;
    const u=unit((t-start-piece.seed*.32)/(duration-.32)),q=ease(u);
    const arc=Math.sin(Math.PI*u)*(1-u)*34*(piece.side?1:-1);
    return {x:mix(source.x,target.x,q)+arc,y:mix(source.y,target.y,q),
      angle:mix(source.angle,target.angle,q),scale:piece.scale,phase:u<1?'assembling-rose':'rose'};
  }
  function drawRose(g,track,t,settings){
    const targets=roseTargets(track);
    for(const piece of track.pieces){
      const target=targets.get(piece);
      paintPiece(g,piece,roseState(piece,target,t,settings));
    }
  }
  function draw(g,p,t,family){
    const track=plan(g,p,family),active=activePieces(track,t);
    if(p.splitFallLyrics?.roseEnding?.enabled&&t>=p.splitFallLyrics.roseEnding.start){
      drawRose(g,track,t,p.splitFallLyrics.roseEnding);return;
    }
    g.drawImage(pile(track,t),0,0,W,H);
    for(const piece of active)paintPiece(g,piece,piece.state);
    for(const row of track.rows){
      if(t<row.enter||t>row.ref.end+.3)continue;
      for(const item of row.items){
        if(t<item.enter||t>=item.splitAt)continue;
        const state=reading(item,t),alpha=1;
        paintWord(g,item,state,alpha);
        if(t>=item.mark.start&&alpha>.01){
          g.save();g.globalAlpha=alpha*.45*ease((t-item.mark.start)/.05);
          g.translate(state.x,state.y);g.rotate(state.angle);
          g.fillStyle='#27364a';g.fillRect(-item.art.w/2,-.6,item.art.w,1.2);g.restore();
        }
      }
    }
  }
  function inspect(g,p,t,family){
    const track=plan(g,p,family),active=activePieces(track,t),settled=track.settled.filter(piece=>piece.settleAt<=t);
    const upper=settled.filter(piece=>piece.side===0),lower=settled.filter(piece=>piece.side===1);
    return {effect:'horizontal-split-buoyancy-and-metal',ufo:false,entryDirection:'left-to-right',entryUnit:'whole-line',cut:'horizontal',
      reading:track.words.filter(item=>t>=item.enter&&t<item.splitAt).map(item=>({
        word:item.word,onset:item.mark.start,...reading(item,t),opacity:1})),
      moving:active.map(piece=>({word:piece.item.word,half:piece.side?'lower':'upper',...piece.state})),
      settledPieces:settled.length,upperSettled:upper.length,lowerSettled:lower.length,totalPieces:track.pieces.length,
      ceilingBottom:upper.length?Math.max(...upper.map(piece=>piece.y+piece.shape.h/2)):0,
      floorTop:lower.length?Math.min(...lower.map(piece=>piece.y-piece.shape.h/2)):H,
      packing:{overlapCells:track.pieces.reduce((sum,piece)=>sum+piece.overlapCells,0),
        unsupported:track.pieces.filter(piece=>piece.contacts===0).length,gridPixels:CELL,usesOpaqueGlyphContours:true},
      persistentDebris:true,rose:p.splitFallLyrics?.roseEnding?.enabled&&t>=p.splitFallLyrics.roseEnding.start?{pieces:track.pieces.length,unchangedSprites:true,unchangedScales:true,addedArtwork:false,progress:unit((t-p.splitFallLyrics.roseEnding.start)/p.splitFallLyrics.roseEnding.assemblySeconds)}:null};
  }
  return {draw,inspect};
})();
