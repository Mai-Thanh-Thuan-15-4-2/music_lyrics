/* Right horn emits a spaced, word-timed stream; the left horn receives it as soft dust. */
window.SpeakerLyrics=(()=>{
 'use strict';
 const W=1600,H=900,cache=new WeakMap(),assets=new Map();
 const unit=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t;
 const ease=v=>{v=unit(v);return v*v*(3-2*v)};
 const bezier=(a,b,c,u)=>(1-u)*(1-u)*a+2*(1-u)*u*b+u*u*c;
 function family(p,fallback){return p.font==='oswald'?'"Studio Oswald", sans-serif':fallback}
 async function loadMedia(p){
  const cfg=p.speakerLyrics;if(!cfg?.enabled||!cfg.asset)return;
  const url=new URL(cfg.asset,location.href);if(url.origin!==location.origin)throw Error('Speaker artwork must be local');
  if(assets.has(cfg.asset))return assets.get(cfg.asset).ready;
  const img=new Image(),ready=new Promise((resolve,reject)=>{img.onload=()=>resolve(img);img.onerror=()=>{assets.delete(cfg.asset);reject(Error('Speaker artwork unavailable'))}});
  assets.set(cfg.asset,{img,ready});img.src=url.href;await ready;
 }
 function track(g,p,fallback){
  const cfg=p.speakerLyrics,face=family(p,fallback),size=Number(p.fontSize)||100;
  const key=[face,size,cfg.leftX,cfg.rightX,cfg.speakerY,cfg.readingY,cfg.wordGap,JSON.stringify(cfg.sentenceColors),document.fonts?.status,
   p.lyrics.map(c=>[c.id,c.text,c.start,c.end,(c.words||[]).map(w=>w.start+':'+w.end).join(',')].join('_')).join('|')].join('/');
  const old=cache.get(p.lyrics);if(old?.key===key)return old;
  const groups=[];let current=null,previous=null;
  g.save();g.font='700 '+size+'px '+face;
  for(const [cueIndex,cue] of p.lyrics.entries()){
   const tokens=cue.text.toLocaleUpperCase('vi-VN').split(/\s+/);
   for(let j=0;j<tokens.length;j++){
    const mark=cue.words?.[j]||{start:cue.start+(cue.end-cue.start)*j/tokens.length,end:cue.end};
    if(!current||mark.start-(previous?.end??0)>3){
     current={items:[],anchors:[],slopes:[]};groups.push(current);previous=null;
    }
    const width=g.measureText(tokens[j]).width;
    const distance=previous?previous.distance+(previous.width+width)/2+Math.max(36,Number(cfg.wordGap)||56):0;
    const item={cue:{id:100000+Number(cue.id)*100+j,text:tokens[j],start:mark.start,end:mark.end},
     cueId:cue.id,wordIndex:j,color:cfg.sentenceColors?.[cueIndex%cfg.sentenceColors.length]||p.textColor||'#ffffff',word:tokens[j],start:mark.start,end:mark.end,width,size,distance};
    current.items.push(item);current.anchors.push({t:mark.start,d:distance});previous=item;
   }
  }
  g.restore();
  const half=((Number(cfg.rightX)||1460)-(Number(cfg.leftX)||140))/2;
  for(const group of groups){
   const first=group.items[0],last=group.items.at(-1);
   group.anchors.unshift({t:first.start-1.20,d:-half});
   group.anchors.push({t:last.end+1.35,d:last.distance+half});
   const a=group.anchors,sec=[];
   for(let i=0;i<a.length-1;i++)sec.push((a[i+1].d-a[i].d)/Math.max(.01,a[i+1].t-a[i].t));
   group.slopes=a.map((_,i)=>i===0?sec[0]:i===a.length-1?sec.at(-1):2*sec[i-1]*sec[i]/Math.max(.001,sec[i-1]+sec[i]));
   for(let i=0;i<sec.length;i++){
    const aa=group.slopes[i]/sec[i],bb=group.slopes[i+1]/sec[i],norm=Math.hypot(aa,bb);
    if(norm>3){const k=3/norm;group.slopes[i]*=k;group.slopes[i+1]*=k}
   }
  }
  const result={key,groups};cache.set(p.lyrics,result);return result;
 }
 function flow(group,t){
  const a=group.anchors;
  if(t<a[0].t||t>a.at(-1).t)return null;
  let i=0;while(i<a.length-2&&a[i+1].t<t)i++;
  const dt=a[i+1].t-a[i].t,u=unit((t-a[i].t)/dt),u2=u*u,u3=u2*u;
  return (2*u3-3*u2+1)*a[i].d+(u3-2*u2+u)*dt*group.slopes[i]+(-2*u3+3*u2)*a[i+1].d+(u3-u2)*dt*group.slopes[i+1];
 }
 function plans(g,p,t,fallback){
  const cfg=p.speakerLyrics;if(!cfg?.enabled)return [];
  const left=Number(cfg.leftX)||140,right=Number(cfg.rightX)||1460,cy=Number(cfg.readingY)||450;
  const sy=Number(cfg.speakerY)||700,span=right-left,result=[];
  for(const group of track(g,p,fallback).groups){
   const distance=flow(group,t);if(distance===null)continue;
   for(const item of group.items){
    const x=W/2-distance+item.distance,u=(right-x)/span;
    if(u<=0||u>=1)continue;
    const curve=Math.sin(Math.PI*u),y=sy-(sy-cy)*curve;
    const scale=.16+.84*Math.pow(Math.max(0,curve),.8);
    const alpha=ease(u/.07)*(1-ease((u-.93)/.07));
    const elapsed=u<.80?-1:(u-.80)/.20*.95;
    const stage=u<.10?'right-speaker-emission':u<.47?'arc-up-to-center':u<.53?'reading-center':u<.80?'arc-down-to-left':'telegram-dust-intake';
    result.push({cue:item.cue,size:item.size,color:item.color,elapsed,pose:{x,y,scale,alpha,angle:0,incoming:0},
     cueId:item.cueId,wordIndex:item.wordIndex,width:item.width,word:item.word,stage,side:'right',targetX:W/2,targetY:cy,start:item.start,progress:u,intakeX:left,intakeY:sy});
   }
  }
  return result;
 }
 function drawSpeakers(g,p,t){
  const cfg=p.speakerLyrics;if(!cfg?.enabled)return;
  const img=assets.get(cfg.asset)?.img;if(!img?.complete||!img.naturalWidth)return;
  const w=Number(cfg.assetWidth)||285,h=w*img.naturalHeight/img.naturalWidth;
  const inset=Number(cfg.assetInset)||0,x=W-w-inset,y=H-h-inset;
  g.save();g.drawImage(img,x,y,w,h);g.restore();
  g.save();g.translate(W,0);g.scale(-1,1);g.drawImage(img,x,y,w,h);g.restore();
 }
 function draw(g,p,t,fallback){
  if(!p.speakerLyrics?.enabled)return;
  const items=plans(g,p,t,fallback);
  if(items.length)TelegramDust.drawItems(g,{...p,uppercase:true,wordCracks:{enabled:false}},t,family(p,fallback),items);
 }
 function inspect(g,p,t,fallback){
  const cfg=p.speakerLyrics,items=plans(g,p,t,fallback);
  return {effect:'right-word-stream-left-receiver',assetLoaded:!!assets.get(cfg.asset)?.img?.naturalWidth,
   speakers:[{x:cfg.leftX,y:cfg.speakerY,role:'receiver'},{x:cfg.rightX,y:cfg.speakerY,role:'emitter'}],
   visible:items.map(i=>({cueId:i.cueId,wordIndex:i.wordIndex,color:i.color,word:i.word,stage:i.stage,side:i.side,start:i.start,width:i.width,
    x:+i.pose.x.toFixed(3),y:+i.pose.y.toFixed(3),scale:+i.pose.scale.toFixed(3),alpha:+i.pose.alpha.toFixed(3),
    progress:+i.progress.toFixed(4),targetX:i.targetX,targetY:i.targetY,intakeX:i.intakeX,intakeY:i.intakeY})),
   emitterCount:1,receiverCount:1,readingY:cfg.readingY,fontSize:p.fontSize};
 }
 return {loadMedia,drawSpeakers,draw,inspect};
})();
