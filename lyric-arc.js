/* Whole sung phrases rise into an arc, then erase from the center outward. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LyricArc=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const textures=new Map();
 const plans=new WeakMap(),unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function layout(g,cue,p,fallback){
  const q=LyricConfetti.layout(g,cue,p,fallback),key=q.key+'|'+JSON.stringify(p.lyricPerformance),cached=plans.get(cue);if(cached?.key===key)return cached;
  const text=cue.text.toLocaleUpperCase('vi-VN'),segments=Array.from(new Intl.Segmenter('vi',{granularity:'grapheme'}).segment(text),s=>s.segment);
  const width=q.canvas.width-32,finalScale=Math.min(1,1280/Math.max(1,width)),startScale=q.words[0].startScale,maxAngle=.38,half=width*finalScale/2,radius=half/Math.sin(maxAngle),glyphs=[];
  let prefix='';
  for(const char of segments){
   const left=16+g.measureText(prefix).width;prefix+=char;const right=16+g.measureText(prefix).width,center=(left+right)/2,u=(center-q.cx)/Math.max(1,width/2),theta=u*maxAngle;
   if(char.trim()){
    const full=g.measureText(text),baseline=q.canvas.height/2+(full.actualBoundingBoxAscent-full.actualBoundingBoxDescent)/2,key=[g.font,char,baseline,p.textColor].join('|');
    let ink=textures.get(key);
    if(!ink){const bounds=g.measureText(char),origin=12+Math.max(0,bounds.actualBoundingBoxLeft),canvas=document.createElement('canvas');canvas.width=Math.ceil(origin+Math.max(bounds.width,bounds.actualBoundingBoxRight)+12);canvas.height=q.canvas.height;
     const a=canvas.getContext('2d');a.font=g.font;a.textBaseline='alphabetic';a.fillStyle=p.textColor||'#ffffff';a.fillText(char,origin,baseline);ink={canvas,origin};textures.set(key,ink);}
    glyphs.push({char,left,right,center,u,theta,ink,x:radius*Math.sin(theta),curveY:radius*(1-Math.cos(theta))});
   }
  }
  const duration=cue.end-cue.start,entry=Math.min(.72,Math.max(.20,duration*.48)),last=cue.words[cue.words.length-1];
  const exitStart=Math.min(cue.end-.20,Math.max(cue.start+entry+.12,last.start+.06,cue.end-.42)),exitDuration=.30;
  const plan={key,q,glyphs,entry,exitStart,exitDuration,startScale,finalScale,readStart:q.readStart};plans.set(cue,plan);return plan;
 }
 function pose(plan,cue,t,glyph){
  const u=unit((t-cue.start)/plan.entry),rise=1-Math.pow(1-u,3),fan=smooth((u-.12)/.88),scale=plan.startScale+(plan.finalScale-plan.startScale)*smooth(u);
  const initialX=(glyph.center-plan.q.cx)*plan.startScale,x=initialX+(glyph.x-initialX)*fan,y=800-400*rise+glyph.curveY*fan;
  const exit=smooth((t-plan.exitStart)/plan.exitDuration),front=exit*1.13-.13,erase=smooth((Math.abs(glyph.u)-front)/.13);
  const alpha=t<cue.start?smooth((t-plan.readStart)/.20):erase;
  return {x:800+x,y,scale,angle:glyph.theta*fan,alpha,phase:t<cue.start?'reading':t<cue.start+plan.entry?'rising':t<plan.exitStart?'arc':'center-out-erase'};
 }
 function draw(g,p,t,fallback){
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  for(const cue of p.lyrics){
   if(cue.performance==='rap'||t<cue.start-1.45||t>cue.end+.15)continue;
   const plan=layout(g,cue,p,fallback);if(t<plan.readStart||t>=plan.exitStart+plan.exitDuration)continue;
   for(const glyph of plan.glyphs){
    const a=pose(plan,cue,t,glyph);if(a.alpha<=0)continue;
    g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);g.rotate(a.angle);g.scale(a.scale,a.scale);
    g.drawImage(glyph.ink.canvas,-(glyph.right-glyph.left)/2-glyph.ink.origin,-plan.q.cy);g.restore();
   }
  }
  g.restore();
 }
 function inspect(g,p,t,fallback){
  return p.lyrics.filter(c=>c.performance!=='rap'&&t>=c.start-1.45&&t<c.end+.15).map(c=>{const q=layout(g,c,p,fallback);return {cue:c.id,text:c.text,entry:q.entry,exitStart:q.exitStart,exitEnd:q.exitStart+q.exitDuration,glyphs:q.glyphs.map(g=>({char:g.char,u:g.u,...pose(q,c,t,g)}))};});
 }
 return {draw,layout,pose,inspect};
});
