"""Integrate higher smooth word hops, grounded soft shadows and original Hoa Lac Loi dust."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'telegram-dust.js';s=path.read_text(encoding='utf-8')
    if 'function artFromCanvas(' not in s:
        anchor='  return {draw,drawItems,inspect,loadMedia,'
        extra=r'''  function artFromCanvas(art,seed){
    const width=art.width,height=art.height,pixels=art.getContext('2d',{willReadFrequently:true}).getImageData(0,0,width,height).data,rng=random(139+Number(seed)*719),vertices=[];
    for(let y=2;y<height;y+=3)for(let x=2;x<width;x+=3){
      const i=(y*width+x)*4,alpha=pixels[i+3]/255;if(alpha<.2||Math.max(pixels[i],pixels[i+1],pixels[i+2])<110)continue;
      const particleSeed=rng(),birth=unit(x/width+(rng()-.5)*.035)*.22;
      vertices.push(x-width/2,y-height/2,40+rng()*115,-12-rng()*73,pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255,alpha,birth,particleSeed);
    }
    return {art,width,height,words:[],vertices:new Float32Array(vertices),count:vertices.length/10,buffer:null};
  }
  function drawArtItems(g,items){
    const r=gpu();if(r){r.gl.viewport(0,0,r.canvas.width,r.canvas.height);r.gl.clearColor(0,0,0,0);r.gl.clear(r.gl.COLOR_BUFFER_BIT)}
    for(const item of items){if(r)gpuDust(r,item.art,item.pose,item.elapsed);else canvasDust(g,item.art,item.pose,item.elapsed);}
    if(r&&items.length){r.gl.flush();g.drawImage(r.canvas,0,0,W,H)}
    for(const item of items)remaining(g,item.art,item.pose,item.elapsed,1,0,{wordCracks:{enabled:false}});
  }
'''
        if s.count(anchor)!=1:raise ValueError('Dust API changed')
        s=s.replace(anchor,extra+'  return {draw,drawItems,artFromCanvas,drawArtItems,inspect,loadMedia,');write(path,s)
    path=ROOT/'lyric-scroll.js';old=path.read_text(encoding='utf-8')
    alo=old[old.index(' function centeredAlo('):old.index(' function draw(g,p,t,fallback){')]
    body=r'''/* Fixed-size sung lines: gentle high hops, ground shadows, and Hoa Lac Loi dust. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LyricScroll=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const plans=new WeakMap(),unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function activeBounds(plan,cue,time){
  let lo=-Infinity,hi=Infinity;
  for(const probe of [time-1/60,time,time+1/60]){
   let index=0;while(index+1<plan.words.length&&plan.words[index+1].mark.start<=probe)index++;
   const w=plan.words[index];lo=Math.max(lo,80-(w.left-plan.cx));hi=Math.min(hi,1520-(w.left-plan.cx+w.advance));
  }
  return [lo,hi];
 }
 function nominal(plan,cue,t){return 800+plan.direction*(unit((t-cue.start)/Math.max(.12,cue.end-cue.start))-.5)*plan.travel;}
 function protectPath(plan,cue){
  const count=Math.max(2,Math.ceil((cue.end-cue.start)*60)+1),points=[],targets=[],bounds=[];let needed=false;
  for(let i=0;i<count;i++){
   const t=cue.start+(cue.end-cue.start)*i/(count-1),x=nominal(plan,cue,t),[lo,hi]=activeBounds(plan,cue,t);
   targets.push(x);bounds.push([lo,hi]);points.push(Math.max(lo,Math.min(hi,x)));if(x<lo||x>hi)needed=true;
  }
  if(!needed)return null;
  for(let pass=0;pass<180;pass++)for(let i=0;i<count;i++){
   const [lo,hi]=bounds[i],near=((points[Math.max(0,i-1)]+points[Math.min(count-1,i+1)])/2),x=near*.995+targets[i]*.005;
   points[i]=Math.max(lo,Math.min(hi,x));
  }
  return points;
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
   words.push({mark,canvas:texture,origin,left,advance:bounds.width,duration,height});prefix+=word+' ';
  }
  const available=Math.max(0,1440-measure.width),travel=measure.width<=1440?Math.min(500,available):Math.max(240,measure.width-1440+160),direction=cue.scrollDirection==='left'?-1:1;
  const last=cue.words[cue.words.length-1],exitStart=Math.max(cue.end-.22,last.start+.08);
  const plan={key,kind:'scroll',size,words,bounce,canvas,cx:canvas.width/2,cy:canvas.height/2,scale:1,travel,direction,groundY:baseline-canvas.height/2+measure.actualBoundingBoxDescent+12,exitStart,dustArt:null};
  plan.path=protectPath(plan,cue);plans.set(cue,plan);return plan;
 }
 function pose(plan,cue,t){
  const u=unit((t-cue.start)/Math.max(.12,cue.end-cue.start)),x=plan.path?(()=>{const z=u*(plan.path.length-1),i=Math.floor(z),a=plan.path[i],b=plan.path[Math.min(i+1,plan.path.length-1)];return a+(b-a)*(z-i);})():nominal(plan,cue,t);
  return {x,y:435,scale:1,alpha:smooth((t-cue.start)/Math.min(.14,(cue.end-cue.start)*.20))};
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
 function dustArt(plan,cue){
  if(plan.dustArt)return plan.dustArt;
  const canvas=document.createElement('canvas');canvas.width=plan.canvas.width;canvas.height=plan.canvas.height+112;const g=canvas.getContext('2d');
  for(const word of plan.words)g.drawImage(word.canvas,word.left-plan.cx-word.origin+canvas.width/2,canvas.height/2-plan.cy+wordOffset(plan,word,plan.exitStart));
  plan.dustArt=TelegramDust.artFromCanvas(canvas,cue.id);return plan.dustArt;
 }
__ALO__
 function draw(g,p,t,fallback){
  const live=[];for(const cue of p.lyrics){if(cue.performance==='rap'||t<cue.start||t>cue.end+1.6)continue;live.push({cue,plan:layout(g,cue,p,fallback)});}
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  const exits=[];
  for(const {cue,plan} of live){if(plan.kind!=='scroll'||t<plan.exitStart||t>plan.exitStart+1.25)continue;const a=pose(plan,cue,t);g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);shadows(g,plan,plan.exitStart,1-smooth((t-plan.exitStart)/.22));g.restore();exits.push({art:dustArt(plan,cue),pose:{...a,angle:0,incoming:0},elapsed:t-plan.exitStart});}
  if(exits.length)TelegramDust.drawArtItems(g,exits);
  for(const {cue,plan} of live){
   if(plan.kind==='alo'){centeredAlo(g,cue,plan,t);continue;}
   if(t>=plan.exitStart)continue;
   const a=pose(plan,cue,t);g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);shadows(g,plan,t);
   for(const word of plan.words)g.drawImage(word.canvas,word.left-plan.cx-word.origin,-plan.cy+wordOffset(plan,word,t));g.restore();
  }
  g.restore();
 }
 function inspect(g,p,t,fallback){return p.lyrics.filter(c=>c.performance!=='rap'&&t>=c.start&&t<c.end+1.6).map(c=>{const plan=layout(g,c,p,fallback);return plan.kind==='alo'?{cue:c.id,kind:'alo',x:plan.x,y:plan.y,burst:plan.burst}:{cue:c.id,kind:'scroll',size:plan.size,protected:!!plan.path,exitStart:plan.exitStart,dust:t>=plan.exitStart,...pose(plan,c,t)};});}
 return {draw,layout,pose,wordOffset,shadowState,dustArt,inspect};
});
'''
    write(path,body.replace('__ALO__',alo))
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        for cue in p['lyrics']:
            if cue['performance']=='sung':cue['scrollFontSize']=104
        p['lyricPerformance'].update(sungFontSize=104,longPhraseFontSize=104,mediumPhraseFontSize=104,readSafeMargin=80,sungExit='hoa-lac-loi-original-telegram-dust')
        p['lyricPerformance']['wordBounce'].update(height=44,minSeconds=.36,maxSeconds=.48,riseFraction=.50,curve='sine-squared',shadow=True)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace("word.mark.start+word.duration*.4)+12", "word.mark.start+word.duration*.5)+word.height")
    s=s.replace("if(Math.sign(c.x-a.x)!==plan.direction||Math.abs((b.x-a.x)-(c.x-b.x))>1e-6)", "if(!plan.path&&(Math.sign(c.x-a.x)!==plan.direction&&plan.travel>0||Math.abs((b.x-a.x)-(c.x-b.x))>1e-6))")
    s=s.replace('plan.size!==118','plan.size!==104')
    anchor='   bounceWordCount++;'
    addition=r'''   const rest=LyricScroll.shadowState(plan,word,word.mark.start),peak=LyricScroll.shadowState(plan,word,word.mark.start+word.duration*.5);
   if(peak.alpha>=rest.alpha||peak.rx>=rest.rx||peak.y!==rest.y)throw Error('Shadow does not respond to word height');
   for(let j=0;j<=8;j++){const time=word.mark.start+(Math.min(word.mark.end,cue.end)-word.mark.start)*j/8,a=LyricScroll.pose(plan,cue,time),left=a.x+word.left-plan.cx,right=left+word.advance;if(left<70||right>1530)throw Error('Currently sung word clips at viewport edge: '+word.mark.word);}
'''+anchor
    if "Shadow does not respond to word height" not in s:s=s.replace(anchor,addition)
    anchor='  scrollCueCount++;if(lastDirection'
    add="  if(!LyricScroll.dustArt(plan,cue).count)throw Error('Sung line does not turn into actual ink dust');\n"+anchor
    if "actual ink dust" not in s:s=s.replace(anchor,add)
    s=s.replace('Tet Nay Co Nhau - Domino Scroll Preview.mp4','Tet Nay Co Nhau - High Bounce Dust Preview.mp4')
    s=s.replace("['domino-first-word',18.68]", "['high-bounce',19.04],['dust-transition',20.93],['dust-cloud',21.26],['domino-first-word',18.68]")
    s=s.replace('fixed-size horizontal lines with sung-word domino hops; centered ALOOO; unchanged rap fireworks','104px fixed sung font; high smooth hops and ground shadows; original Hoa Lac Loi dust; protected active words')
    write(path,s)
    for name in ['lyric-scroll.js','telegram-dust.js','tools/render_tet_original.cjs','tools/polish_bounce_shadow_dust.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
