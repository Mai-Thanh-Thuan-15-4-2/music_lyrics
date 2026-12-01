/* Fixed-size sung lines: gentle high hops, ground shadows, and Hoa Lac Loi dust. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LyricScroll=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const streamCaches=new WeakMap();
 const plans=new WeakMap(),unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function placeLine(plan,cue,speed){
  let minimum=-Infinity,maximum=Infinity;
  for(const word of plan.words){
   const left=word.left-plan.cx,right=left+word.advance;
   minimum=Math.max(minimum,80-left+speed*(Math.min(cue.end,word.mark.end)-cue.start));
   maximum=Math.min(maximum,1520-right+speed*(word.mark.start-cue.start));
  }
  const desired=800+speed*(cue.end-cue.start)/2;
  plan.speed=speed;plan.startX=minimum<=maximum?Math.max(minimum,Math.min(maximum,desired)):(minimum+maximum)/2;
  plan.marginFeasible=minimum<=maximum;plan.marginRange=[minimum,maximum];
 }
 function layout(g,cue,p,fallback){
  const q=LyricConfetti.layout(g,cue,p,fallback),key=q.key+'|'+cue.performance+'|'+cue.scrollDirection+'|'+JSON.stringify(p.lyricPerformance),cached=plans.get(cue);if(cached?.key===key)return cached;
  if(cue.performance==='alo'){
   const w=q.words[0],center=(w.left+w.right)/2,apexY=q.cy+w.startY-w.height,burst=cue.start+Math.min(.32,Math.max(.18,(cue.end-cue.start)*.45));
   const plan={key,kind:'alo',q,word:w,center,apexY,burst,x:800,y:440};plans.set(cue,plan);return plan;
  }
  const text=cue.text.toLocaleUpperCase('vi-VN'),size=Number(p.lyricPerformance?.sungFontSize)||104,family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback,font='700 '+size+'px '+family;
  g.font=font;const measure=g.measureText(text),canvas=document.createElement('canvas');canvas.width=Math.ceil(measure.width)+32;canvas.height=size*2;
  const baseline=canvas.height/2+(measure.actualBoundingBoxAscent-measure.actualBoundingBoxDescent)/2,words=[],bounce=p.lyricPerformance?.wordBounce||{};let prefix='';
  for(let i=0;i<cue.words.length;i++){
   const mark=cue.words[i],word=mark.word.toLocaleUpperCase('vi-VN'),left=16+g.measureText(prefix).width,bounds=g.measureText(word),origin=12+Math.max(0,bounds.actualBoundingBoxLeft),texture=document.createElement('canvas');
   texture.width=Math.ceil(origin+Math.max(bounds.width,bounds.actualBoundingBoxRight)+12);texture.height=canvas.height;
   const ink=texture.getContext('2d');ink.font=font;ink.fillStyle=p.textColor||'#ffffff';ink.textBaseline='alphabetic';ink.fillText(word,origin,baseline);
   const next=cue.words[i+1]?.start??cue.end,gap=Math.max(.08,next-mark.start),duration=Math.min(Math.max(.10,cue.end-mark.start),Math.min(Number(bounce.maxSeconds)||.48,Math.max(Number(bounce.minSeconds)||.36,gap*1.6))),height=(Number(bounce.height)||44)*Math.min(1,Math.pow(duration/.36,1.3));
   words.push({mark,canvas:texture,origin,left,advance:bounds.width,top:baseline-canvas.height/2-bounds.actualBoundingBoxAscent,duration,height});prefix+=word+' ';
  }
  const available=Math.max(0,1440-measure.width),travel=measure.width<=1440?Math.min(500,available):Math.max(240,measure.width-1440+160),direction=cue.scrollDirection==='left'?-1:1;
  const last=cue.words[cue.words.length-1],exitStart=Math.max(cue.end-.22,last.start+.08);
  const plan={key,kind:'scroll',size,words,bounce,flowers:p.lyricPerformance?.wordFlowers||{},canvas,cx:canvas.width/2,cy:canvas.height/2,scale:1,travel,direction,groundY:baseline-canvas.height/2+measure.actualBoundingBoxDescent+12,exitStart,dustArt:null};
  placeLine(plan,cue,Number(p.lyricPerformance?.scrollPixelsPerSecond)||340);plans.set(cue,plan);return plan;
 }
 function flowAt(run,t){
  const a=run.nodes,n=a.length;if(n===1)return a[0].x+(t-a[0].t)*200;
  if(t<=a[0].t)return a[0].x+(t-a[0].t)*run.slopes[0];
  if(t>=a[n-1].t)return a[n-1].x+(t-a[n-1].t)*run.slopes[n-1];
  let lo=0,hi=n-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(a[mid].t<=t)lo=mid;else hi=mid;}
  const h=a[hi].t-a[lo].t,u=(t-a[lo].t)/h,u2=u*u,u3=u2*u;
  return (2*u3-3*u2+1)*a[lo].x+(u3-2*u2+u)*h*run.slopes[lo]+(-2*u3+3*u2)*a[hi].x+(u3-u2)*h*run.slopes[hi];
 }
 function flowTime(run,x){
  let lo=run.start,hi=Math.max(run.end,run.nodes[run.nodes.length-1].t)+Math.max(2,(x-run.nodes[run.nodes.length-1].x)/Math.max(1,run.slopes[run.slopes.length-1])+2);
  for(let i=0;i<36;i++){const mid=(lo+hi)/2;if(flowAt(run,mid)<x)lo=mid;else hi=mid;}return (lo+hi)/2;
 }
 function finishRun(run,anchor){
  const a=run.nodes,n=a.length,h=[],d=[];for(let i=0;i<n-1;i++){h.push(Math.max(.001,a[i+1].t-a[i].t));d.push((a[i+1].x-a[i].x)/h[i]);}
  run.slopes=new Array(n);run.slopes[0]=d[0]||200;run.slopes[n-1]=d[n-2]||200;
  for(let i=1;i<n-1;i++){const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];run.slopes[i]=(w1+w2)/(w1/d[i-1]+w2/d[i]);}
  for(let i=0;i<run.items.length;i++){
   const {cue,plan}=run.items[i],last=cue.words[cue.words.length-1];
   plan.run=run;plan.anchor=anchor;
   plan.exitStart=i===run.items.length-1?Math.max(cue.end-.22,last.start+.08):Math.max(cue.end,flowTime(run,plan.worldStart+plan.canvas.width-32+anchor-320));
  }
  run.hideAfter=Math.max(...run.items.map(i=>i.plan.exitStart+1.25));
 }
 function prepare(g,p,fallback){
  g.save();g.font='700 '+(p.lyricPerformance?.sungFontSize||104)+'px '+(p.font==='oswald'?'"Studio Oswald",sans-serif':fallback);const fontProbe=g.measureText('MMMM').width;g.restore();
  const key=fontProbe+'|'+JSON.stringify(p.lyricPerformance)+'|'+JSON.stringify(p.lyrics.map(c=>[c.id,c.text,c.start,c.end,c.performance,c.words.map(w=>[w.start,w.end])])),old=streamCaches.get(p);if(old?.key===key)return old.runs;
  const runs=[],gap=Number(p.lyricPerformance?.phraseGap)||52,anchor=Number(p.lyricPerformance?.readingAnchorX)||800;let run=null;
  for(const cue of p.lyrics){
   if(cue.performance!=='sung'){run=null;continue;}
   if(!run||cue.start-run.end>2.5){run={start:cue.start,end:cue.end,cursor:0,items:[],nodes:[]};runs.push(run);}
   const plan=layout(g,cue,p,fallback);plan.worldStart=run.cursor;plan.worldCenter=run.cursor+plan.cx-16;
   for(const word of plan.words){word.worldCenter=run.cursor+word.left-16+word.advance/2;run.nodes.push({t:word.mark.start,x:word.worldCenter});}
   run.items.push({cue,plan});run.end=cue.end;run.cursor+=plan.canvas.width-32+gap;
  }
  for(const run of runs)finishRun(run,anchor);
  streamCaches.set(p,{key,runs});return runs;
 }
 function pose(plan,cue,t){
  if(plan.run)return {x:plan.anchor-flowAt(plan.run,t)+plan.worldCenter,y:435,scale:1,alpha:smooth((t-plan.run.start)/.12)};
  return {x:plan.startX-plan.speed*(t-cue.start),y:435,scale:1,alpha:smooth((t-cue.start)/Math.min(.14,(cue.end-cue.start)*.20))};
 }
 function wordOffset(plan,word,t){
  if(!plan.bounce?.enabled)return 0;const u=(t-word.mark.start)/word.duration;if(u<=0||u>=1)return 0;
  return -word.height*Math.pow(Math.sin(Math.PI*u),2);
 }
 function shadowState(plan,word,t){
  const lift=unit(-wordOffset(plan,word,t)/(Number(plan.bounce.height)||44));
  return {x:word.left-plan.cx+word.advance/2,y:plan.groundY,rx:Math.max(14,word.advance*.46)*(1-.24*lift),ry:9+4*lift,alpha:.34-.19*lift};
 }
 function shadows(g,plan,t,opacity=1){
  if(!plan.bounce?.shadow)return;
  for(const word of plan.words){const s=shadowState(plan,word,t);g.save();g.translate(s.x,s.y);g.scale(s.rx,s.ry);const ink=g.createRadialGradient(0,0,0,0,0,1);ink.addColorStop(0,'rgba(0,0,0,'+(s.alpha*opacity)+')');ink.addColorStop(.55,'rgba(0,0,0,'+(s.alpha*.30*opacity)+')');ink.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=ink;g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.fill();g.restore();}
 }
 function bloomState(plan,word,index,t){
  if(!plan.flowers?.enabled||t<word.mark.start||t>=word.mark.end+.14)return [];
  const count=word.advance<125?2:3,result=[];
  for(let k=0;k<count;k++){
   const age=t-word.mark.start-k*.02;if(age<=0)continue;
   const alpha=smooth(age/.06)*(1-smooth((t-word.mark.end)/.14));if(alpha<.001)continue;
   const seed=((index+1)*137+k*73)%997/997;
   result.push({x:word.left-plan.cx+word.advance*(.18+.64*k/(count-1)),y:word.top+(k%2?17:6)-9*smooth(age/.35),radius:(Number(plan.flowers.radius)||11)*(.82+seed*.24)*smooth(age/.14),alpha,angle:seed*Math.PI*2+.12*smooth(age/.3)});
  }
  return result;
 }
 function blossoms(g,plan,t){
  for(const [index,word] of plan.words.entries())for(const flower of bloomState(plan,word,index,t)){
   g.save();g.globalAlpha*=flower.alpha;g.translate(flower.x,flower.y);g.rotate(flower.angle);
   const r=flower.radius;
   for(let petal=0;petal<5;petal++){
    g.save();g.rotate(petal*Math.PI*2/5);g.beginPath();g.ellipse(0,-r*.48,r*.37,r*.62,0,0,Math.PI*2);g.fillStyle=petal%2?'#ffda55':'#ffd03b';g.fill();g.strokeStyle='rgba(220,139,17,.48)';g.lineWidth=.55;g.stroke();g.restore();
   }
   g.beginPath();g.arc(0,0,r*.24,0,Math.PI*2);g.fillStyle='#e8a020';g.fill();
   g.fillStyle='#fff0a2';for(let k=0;k<5;k++){const a=k*Math.PI*2/5;g.beginPath();g.arc(Math.cos(a)*r*.13,Math.sin(a)*r*.13,Math.max(.55,r*.055),0,Math.PI*2);g.fill();}
   g.restore();
  }
 }
 function dustArt(plan,cue){
  if(plan.dustArt)return plan.dustArt;
  const canvas=document.createElement('canvas');canvas.width=plan.canvas.width;canvas.height=plan.canvas.height+112;const g=canvas.getContext('2d');
  for(const word of plan.words)g.drawImage(word.canvas,word.left-plan.cx-word.origin+canvas.width/2,canvas.height/2-plan.cy+wordOffset(plan,word,plan.exitStart));
  plan.dustArt=TelegramDust.artFromCanvas(canvas,cue.id);return plan.dustArt;
 }
 function centeredAlo(g,cue,plan,t){
  if(t<cue.start||t>=cue.end+1.6)return;
  const q=plan.q,w=plan.word,age=t-cue.start;
  if(t<plan.burst+w.sweep){
   const scale=w.endScale*(.55+.45*smooth(age/.18)),cut=w.left+(w.right-w.left)*unit((t-plan.burst)/w.sweep);
   if(cut<w.right){g.save();g.translate(plan.x,plan.y);g.scale(scale,scale);g.globalAlpha=smooth(age/.10);g.drawImage(q.canvas,cut,0,w.right-cut,q.canvas.height,cut-plan.center,-q.cy,w.right-cut,q.canvas.height);g.restore();}
  }
  g.save();g.translate(plan.x-(plan.center+w.drift),plan.y-plan.apexY);
  for(const burst of q.bursts){const age=t-plan.burst;if(age>=0&&age<1.55){g.globalAlpha=.9;LyricConfetti.radial(g,burst,age);}}
  for(const piece of q.pieces){const age=t-(plan.burst+piece.birth-w.burst);if(age>=0&&age<piece.life){g.globalAlpha=1;LyricConfetti.paper(g,piece,age);}}
  g.restore();
 }

 function draw(g,p,t,fallback){
  const runs=prepare(g,p,fallback),live=[];
  for(const run of runs){if(t<run.start||t>run.hideAfter)continue;for(const item of run.items){const {cue,plan}=item;if(t>plan.exitStart+1.25)continue;const x=pose(plan,cue,t).x;if(x+plan.cx< -400||x-plan.cx>2000)continue;live.push(item);}}
  for(const cue of p.lyrics)if(cue.performance==='alo'&&t>=cue.start&&t<cue.end+1.6)live.push({cue,plan:layout(g,cue,p,fallback)});
  live.sort((a,b)=>a.cue.start-b.cue.start);
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  const exits=[];
  for(const {cue,plan} of live){if(plan.kind!=='scroll'||t<plan.exitStart||t>plan.exitStart+1.25)continue;const a=pose(plan,cue,t);g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);shadows(g,plan,plan.exitStart,1-smooth((t-plan.exitStart)/.22));g.restore();exits.push({art:dustArt(plan,cue),pose:{...a,angle:0,incoming:0},elapsed:t-plan.exitStart});}
  if(exits.length)TelegramDust.drawArtItems(g,exits);
  for(const {cue,plan} of live){
   if(plan.kind==='alo'){centeredAlo(g,cue,plan,t);continue;}
   if(t>=plan.exitStart)continue;
   const a=pose(plan,cue,t);g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);shadows(g,plan,t);
   for(const word of plan.words)g.drawImage(word.canvas,word.left-plan.cx-word.origin,-plan.cy+wordOffset(plan,word,t));blossoms(g,plan,t);g.restore();
  }
  g.restore();
 }
 function inspect(g,p,t,fallback){return p.lyrics.filter(c=>c.performance!=='rap'&&t>=c.start&&t<c.end+1.6).map(c=>{const plan=layout(g,c,p,fallback);return plan.kind==='alo'?{cue:c.id,kind:'alo',x:plan.x,y:plan.y,burst:plan.burst}:{cue:c.id,kind:'scroll',size:plan.size,protected:plan.marginFeasible,speed:-plan.speed,exitStart:plan.exitStart,dust:t>=plan.exitStart,...pose(plan,c,t)};});}
 return {draw,layout,prepare,flowAt,pose,wordOffset,shadowState,bloomState,blossoms,centeredAlo,dustArt,inspect};
});
