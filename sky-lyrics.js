/* Word-timed, one-line lyrics. Sung words rise intact and dissolve into light. */
window.SkyLyrics = (() => {
  'use strict';
  const W=1600,H=900,cache=new WeakMap();
  const unit=v=>Math.min(1,Math.max(0,v));
  const ease=v=>{v=unit(v);return v*v*(3-2*v)};
  function colorMix(a,b,u){
    const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
    const x=rgb(a),y=rgb(b);u=unit(u);
    return 'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*u)).join(',')+')';
  }
  function sprite(label,font,width,size,color) {
    const pad=14,w=Math.ceil(width+pad*2),h=Math.ceil(size*1.9+pad*2),ratio=1.25;
    const c=document.createElement('canvas');c.width=Math.ceil(w*ratio);c.height=Math.ceil(h*ratio);
    const a=c.getContext('2d');a.scale(ratio,ratio);
    a.font=font;a.textAlign='center';a.textBaseline='middle';
    a.lineJoin='round';a.lineWidth=Math.max(1.8,size*.027);
    a.strokeStyle='rgba(20,20,32,.9)';a.strokeText(label,w/2,h/2);
    a.shadowColor='rgba(0,0,0,.55)';a.shadowBlur=3;a.shadowOffsetY=2;
    if(typeof color==='object'){
      const ink=a.createLinearGradient(pad,0,pad+width,0);ink.addColorStop(0,color.from);ink.addColorStop(1,color.to);a.fillStyle=ink;
    }else a.fillStyle=color;
    a.fillText(label,w/2,h/2);
    return {canvas:c,w,h};
  }
  function layout(g,cue,p,fallback) {
    const family=p.font==='oswald'?'"Studio Oswald", sans-serif':fallback;
    const text=p.uppercase?cue.text.toLocaleUpperCase('vi-VN'):cue.text;
    const key=[text,family,p.fontSize,p.textColor,p.accentColor,JSON.stringify(p.lyricGradient||null)].join('|');
    const old=cache.get(cue);if(old?.key===key&&old.source===cue.words)return old.items;
    const tokens=text.split(/\s+/);let size=Number(p.fontSize)||84;
    g.font='700 '+size+'px '+family;
    let widths=tokens.map(s=>g.measureText(s).width),gap=g.measureText(' ').width;
    const total=widths.reduce((a,b)=>a+b,0)+gap*(tokens.length-1),ratio=Math.min(1,1400/Math.max(1,total));
    size*=ratio;gap*=ratio;widths=widths.map(w=>w*ratio);
    const font='700 '+size+'px '+family;
    let x=(W-total*ratio)/2;
    const phraseLeft=x,phraseWidth=total*ratio;
    const items=tokens.map((word,i)=>{
      const mark=cue.words?.[i]||{word,start:cue.start+(cue.end-cue.start)*i/tokens.length,end:cue.end};
      const item={label:word,mark,x:x+widths[i]/2,width:widths[i],size,phraseLeft,phraseWidth,
        base:sprite(word,font,widths[i],size,p.lyricGradient?.enabled?{from:colorMix(p.lyricGradient.from,p.lyricGradient.to,(x-phraseLeft)/phraseWidth),to:colorMix(p.lyricGradient.from,p.lyricGradient.to,(x+widths[i]-phraseLeft)/phraseWidth)}:p.textColor||'#fff3e5'),
        glow:sprite(word,font,widths[i],size,p.accentColor||'#ffe4ad')};
      x+=widths[i]+gap;return item;
    });
    cache.set(cue,{key,source:cue.words,items});return items;
  }
  function mainCue(p,t) {
    const current=p.lyrics.find(c=>t>=c.start&&t<c.end);
    const next=p.lyrics.find(c=>t>=c.start-.23&&t<c.start);
    if(next&&(!current||(current.words||[]).every(w=>t>=w.start+.04)))return next;
    return current||next||null;
  }
  function flight(mark,p,t) {
    const hold=Number(p.skyEffect?.hold) || .10;
    const duration=Number(p.skyEffect?.duration) || 1.45;
    const age=t-mark.start;
    return {age,u:unit((age-hold)/duration),duration,hold};
  }
  function readyWord(g,item,cue,p,t,index) {
    const local=t-cue.start+.23,delay=Math.min(.10,index*.012);
    const q=ease((local-delay)/.30),y=H/2+(1-q)*21;
    g.save();g.globalAlpha=ease((local-delay)/.16)*.96;
    const scale=.975+.025*q;
    g.translate(item.x,y);g.scale(scale,scale);
    g.drawImage(item.base.canvas,-item.base.w/2,-item.base.h/2,item.base.w,item.base.h);
    if(p.lyricGradient?.enabled&&p.lyricGradient.sweep){
      const u=unit(local/(p.lyricGradient.sweepDuration||.95));
      const center=item.phraseLeft-180+(item.phraseWidth+360)*u;
      const origin=item.x-item.glow.w/2,alpha=g.globalAlpha;
      for(let k=0;k<8;k++){
        const lo=center-160+k*40,hi=lo+40;
        const a=Math.max(origin,lo),b=Math.min(origin+item.glow.w,hi);
        if(b<=a)continue;
        g.globalAlpha=alpha*.22*Math.sin(Math.PI*(k+.5)/8)**2;
        const sx=(a-origin)/item.glow.w*item.glow.canvas.width,sw=(b-a)/item.glow.w*item.glow.canvas.width;
        g.drawImage(item.glow.canvas,sx,0,sw,item.glow.canvas.height,a-item.x,-item.glow.h/2,b-a,item.glow.h);
      }
    }
    g.restore();
  }
  function flyingWord(g,item,p,t) {
    const {age,u,hold,duration}=flight(item.mark,p,t);
    if(age<0||age>hold+duration+.10)return;
    const lift=860*Math.pow(u,1.45),y=H/2-lift;
    if(y+item.base.h/2< -20)return;
    const drift=Math.sin(u*Math.PI*1.4+item.x*.013)*Math.sin(u*Math.PI)*10;
    const opacity=1-ease((u-.48)/.52);
    const pulse=age<hold?Math.sin(Math.PI*unit(age/hold))*.035:0;
    g.save();g.translate(item.x+drift,y);g.scale(1+pulse,1+pulse);
    // A soft vertical light trail follows the word, without angular fragments.
    for(let k=2;k>=1;k--){
      g.globalAlpha=opacity*.065*(1-u);
      g.drawImage(item.glow.canvas,-item.glow.w/2,-item.glow.h/2+k*9,item.glow.w,item.glow.h);
    }
    g.globalAlpha=opacity;
    g.filter=u>.35?'blur('+Math.min(1.8,(u-.35)*2.4)+'px)':'none';
    const art=age<hold+.09?item.glow:item.base;
    g.drawImage(art.canvas,-art.w/2,-art.h/2,art.w,art.h);
    g.filter='none';
    if(u>.16){
      g.fillStyle=p.accentColor||'#ffe4ad';
      for(let k=0;k<7;k++){
        const seed=Math.sin(item.x*17.12+k*78.23)*43758.5453;
        const r=seed-Math.floor(seed),phase=(u*1.7+r)%1;
        g.globalAlpha=opacity*.32*Math.sin(Math.PI*phase);
        g.beginPath();g.arc((r-.5)*item.width+Math.sin(k+u*3)*6,-item.size*.18-phase*50,1.1+(k%3)*.35,0,Math.PI*2);g.fill();
      }
    }
    g.restore();
  }
  function flyingGeometry(item,p,t){
    const f=flight(item.mark,p,t);
    const lift=860*Math.pow(f.u,1.45);
    const drift=Math.sin(f.u*Math.PI*1.4+item.x*.013)*Math.sin(f.u*Math.PI)*10;
    return {...f,x:item.x+drift,y:H/2-lift,opacity:1-ease((f.u-.48)/.52)};
  }
  let incomingLayer;
  function overlapRisk(g,p,t,main,items,family){
    if(!items.length)return 0;
    const left=Math.min(...items.map(x=>x.x-x.width/2));
    const right=Math.max(...items.map(x=>x.x+x.width/2));
    const size=Math.max(...items.map(x=>x.size)),top=H/2-size*.69;
    let risk=0;
    for(const cue of p.lyrics){
      if(cue.start>=main.start)break;
      if(t>(cue.words?.at(-1)?.start??cue.end)+1.8)continue;
      for(const item of layout(g,cue,p,family)){
        const f=flyingGeometry(item,p,t);
        if(f.age<0||f.age>f.hold+f.duration||f.opacity<.08)continue;
        if(f.x+item.width/2<left||f.x-item.width/2>right)continue;
        const bottom=f.y+item.size*.68;
        const vertical=unit((bottom-top)/(size*1.30));
        risk=Math.max(risk,unit(vertical*1.7)*f.opacity);
      }
    }
    return risk;
  }
  function incomingWords(g,p,t,cue,items,risk){
    const ready=items.filter(item=>t<item.mark.start);
    if(!ready.length)return;
    if(risk<.003){
      ready.forEach((item,i)=>readyWord(g,item,cue,p,t,i));return;
    }
    if(!incomingLayer){
      const canvas=document.createElement('canvas');canvas.width=W*1.25;canvas.height=320*1.25;
      incomingLayer={canvas,ctx:canvas.getContext('2d')};
    }
    const a=incomingLayer.ctx;
    a.setTransform(1.25,0,0,1.25,0,0);a.clearRect(0,0,W,320);
    a.globalAlpha=1;a.globalCompositeOperation='source-over';a.filter='none';
    a.save();a.translate(0,-(H/2-160));
    ready.forEach((item,i)=>readyWord(a,item,cue,p,t,i));a.restore();
    const left=Math.min(...items.map(x=>x.x-x.width/2));
    const right=Math.max(...items.map(x=>x.x+x.width/2));
    const fade=a.createLinearGradient(left,0,right,0);
    fade.addColorStop(0,'rgba(0,0,0,'+(1-risk*.20)+')');
    fade.addColorStop(.45,'rgba(0,0,0,'+(1-risk*.48)+')');
    fade.addColorStop(1,'rgba(0,0,0,'+(1-risk*.94)+')');
    a.globalCompositeOperation='destination-in';a.fillStyle=fade;a.fillRect(0,0,W,320);
    a.globalCompositeOperation='source-over';
    g.drawImage(incomingLayer.canvas,0,H/2-160,W,320);
  }
  function draw(g,p,t,family) {
    const main=mainCue(p,t);
    g.save();
    if(main){
      const items=layout(g,main,p,family);
      const risk=p.skyEffect?.overlapFade===false?0:overlapRisk(g,p,t,main,items,family);
      incomingWords(g,p,t,main,items,risk);
    }
    // Flying words stay in front; incoming text underneath clears from left to right.
    for(const cue of p.lyrics) {
      if(t<cue.start)break;
      const last=cue.words?.at(-1)?.start??cue.end;
      if(t>last+(p.skyEffect?.duration||1.45)+.25)continue;
      for(const item of layout(g,cue,p,family))if(t>=item.mark.start)flyingWord(g,item,p,t);
    }
    g.restore();
  }
  function inspect(p,t) {
    const main=mainCue(p,t);let flying=0,highest=H;
    for(const cue of p.lyrics){
      if(t<cue.start)break;
      for(const mark of cue.words||[]){
        const f=flight(mark,p,t);
        if(f.age>=0&&f.age<=f.hold+f.duration){
          const y=H/2-860*Math.pow(f.u,1.45);
          if(y> -160){flying++;highest=Math.min(highest,y)}
        }
      }
    }
    return {effect:'sky-dissolve',position:'center',singleLine:true,fragments:0,
      text:main?.text||'',flyingWords:flying,highestWordY:highest};
  }
  return {draw,inspect};
})();
