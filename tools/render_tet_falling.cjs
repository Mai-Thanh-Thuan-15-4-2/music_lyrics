
const {chromium}=require('../.studio_cache/training-render/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
const root=process.cwd(),dir=path.join(root,'exports/tet-nay-co-nhau-original');
const project=JSON.parse(fs.readFileSync(path.join(dir,'project.json'),'utf8'));
const check=process.argv.includes('--check'),full=process.argv.includes('--full');
const variant=process.argv.includes('--natural')?'natural':process.argv.includes('--phrases')?'phrases':process.argv.includes('--title')?'title':process.argv.includes('--timing')?'timing':(process.argv.includes('--arc')||process.argv.includes('--scroll'))?'arc':process.argv.includes('--rap')?'rap':'main';
const start=variant==='natural'?91:variant==='phrases'?30:variant==='timing'?25:variant==='arc'?16:variant==='rap'?61:0,duration=full?project.duration:variant==='natural'?15:variant==='phrases'?10:variant==='title'?9:variant==='timing'?7:variant==='arc'?11:variant==='rap'?10:32,fps=60,frames=Math.ceil(duration*fps);
function save(name,data){const r=spawnSync('python',['-X','utf8','C:/Users/maith/.codex/skills/safe-utf8-write/scripts/safe_write_file.py','--path',path.join(dir,name),'--stdin'],{input:JSON.stringify(data,null,2),encoding:'utf8',windowsHide:true});if(r.status)throw Error(r.stderr);}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']});let stream;
 try{
 const page=await browser.newPage({viewport:{width:1460,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/workspace',r=>r.fulfill({json:r.request().method()==='GET'?project:{ok:true}}));
 await page.route(/https:\/\/.*/,r=>r.abort());
 await page.route('**/script.js',async r=>{
 let src=fs.readFileSync('script.js','utf8').replace(/requestAnimationFrame\(loop\);/g,'void 0;');
 const at=src.lastIndexOf('})();'),hook="window.renderFrame=t=>{if(canvas.width!==1920)sizePreviewCanvas(true);draw(t);return canvas;};window.renderStatus=()=>({count:data.lyrics.length,audioReady:audioReady||pcmReady,theme:data.motionTheme,background:!!background});window.inspectRoute=t=>({time:t,dim:data.dim});window.routeProject=()=>data;window.inspectBattle=t=>BattlefieldScene.inspect(data,t);window.inspectWaves=t=>HorizonWaves.inspect(data,t);window.inspectFx=t=>LyricConfetti.inspect(ctx,data,t,fontFamily());";
 await r.fulfill({contentType:'application/javascript',body:src.slice(0,at)+hook+src.slice(at)});
 });
 await page.goto('http://127.0.0.1:3456/?project=/exports/tet-nay-co-nhau-original/project.json',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!location.search.includes('project=')&&window.renderStatus?.().audioReady&&window.renderStatus().theme==='battlefield-lyrics'&&window.renderStatus().background,null,{timeout:90000});
 await page.evaluate(async()=>{if(!(await document.fonts.load('700 68px "Studio Oswald"')).length)throw Error('Local font unavailable');});
 if(process.argv.includes('--speed-audit')){
  const range=await page.evaluate(()=>{
   const p=window.routeProject(),g=document.createElement('canvas').getContext('2d'),rows=[];let minimum=0,maximum=Infinity;
   for(const cue of p.lyrics.filter(c=>c.performance==='sung')){
    const plan=LyricScroll.layout(g,cue,p,'"Studio Oswald"');let lo=0,hi=Infinity;
    for(const a of plan.words)for(const b of plan.words){
     const dt=Math.min(cue.end,a.mark.end)-b.mark.start,rhs=1440+a.left-b.left-b.advance;
     if(dt>1e-8)hi=Math.min(hi,rhs/dt);else if(dt< -1e-8)lo=Math.max(lo,rhs/dt);
    }
    minimum=Math.max(minimum,lo);maximum=Math.min(maximum,hi);rows.push({id:cue.id,text:cue.text,minimum:lo,maximum:hi});
   }
   return {minimum,maximum,suggestedSpeed:Math.ceil(Math.max(220,minimum+1)/10)*10,rows};
  });save('constant-speed-range.json',range);console.log('SPEED RANGE',JSON.stringify(range));return;
 }
 const snapshots=[];
 for(const [name,t] of [['complete-inlaw-phrase',33.7],['complete-long-phrase',37.8],['drop-entry',18.3],['flower-first',18.7],['two-line-word-wipe',19.24],['two-line-chorus',33.7],['short-single-line',93.2],['single-line-microphone',22.8],['flower-next',19.0],['downward-exit',19.62],['retained-colors',20.0],['ALOOO-wheel',23.82],['active-gradient',19.6],['wheel-center',19.1],['wheel-down',20.9],['mai-word',18.98],['mai-next-word',19.24],['dust-transition',20.93],['dust-cloud',21.26],['domino-first-word',18.68],['domino-next-word',18.97],['scroll-right',17.8],['scroll-left',19.1],['ALO-center',23.85],['ALO-center-burst',24.08],['rap-fireworks',64],['title-enter',.45],['title-rising',1.2],['title',3],['title-exit',7.9],['read-ahead',15.8],['first-flight',17.9],['first-explosion',18.5],['microphone-read',20.1],['microphone-flight',20.6],['echo-flight',21.9],['ALO-big',23.5],['chorus',49],['rap',68],['second-verse',94],['instrumental',82],['last-chorus',174]]){
 const shot=await page.evaluate(t=>({image:window.renderFrame(t).toDataURL('image/jpeg',.94).split(',')[1],state:window.inspectWaves(t)}),t);
 fs.writeFileSync(path.join(dir,'falling-'+variant+'-'+name+'.jpg'),Buffer.from(shot.image,'base64'));snapshots.push({name,...shot.state});
 }

 const qa=await page.evaluate(()=>{
 const p=window.routeProject(),g=document.createElement('canvas').getContext('2d');
 const streams=[];
 let checked=0,earliest=Infinity,maxSweep=0,wrongEarly=0,minAloHold=0;
 for(const cue of p.lyrics){
  if(cue.performance!=='rap')continue;
  const a=LyricConfetti.layout(g,cue,p,'"Studio Oswald"');
  let last=-Infinity;
  for(const w of a.words){
   if(w.burst<w.mark.start)wrongEarly++;
   if(w.burst<last)throw Error('Burst order runs backwards');last=w.burst;
   if(cue.emphasis==='microphone-call'&&a.size!==118)throw Error('ALOOO not emphasized');
   if(Math.abs(w.launch-w.mark.start)>1e-6)throw Error('Launch misses vocal onset');
   if(Math.abs(w.burst-(w.mark.start+w.flight))>1e-6)throw Error('Explosion does not follow flight');
   if(w.flight<.62||w.flight>.82||Math.abs(w.burst-w.launch-w.flight)>1e-6)throw Error('Invalid flight before burst');
   const before=LyricConfetti.wordPose(w,w.launch),mid=LyricConfetti.wordPose(w,w.launch+w.flight/2),apex=LyricConfetti.wordPose(w,w.burst);
   if(Math.abs(450+before.y-800)>1e-6||mid.y>=before.y||Math.abs(apex.y-(w.startY-w.height))>1e-6||mid.phase!=='flying'||apex.phase!=='exploded')throw Error('Word does not fly before explosion');
   if(a.bursts.filter(x=>x.wordIndex===w.index&&x.birth===w.burst).length!==1)throw Error('Expected one apex burst per word');
   if(Math.abs(before.scale-w.startScale)>1e-6||Math.abs(apex.scale-w.endScale)>1e-6||mid.scale<=before.scale||mid.scale>=apex.scale)throw Error('Word does not grow from small to large');
   let previous=before.scale;for(let n=1;n<=60;n++){const pose=LyricConfetti.wordPose(w,w.launch+w.flight*n/60);if(pose.scale<previous-1e-6)throw Error('Growth is not smooth and monotonic');previous=pose.scale;}
   if(Math.abs(LyricConfetti.wordPose(w,w.burst-.0001).scale-apex.scale)>.00001)throw Error('Growth jumps at explosion');
   checked++;earliest=Math.min(earliest,w.launch-w.mark.start);maxSweep=Math.max(maxSweep,w.sweep);
  }
  if(a.readStart>cue.start||cue.start-a.readStart>1.450001)throw Error('Invalid sentence preview lead');
  for(const w of a.words){
   const pose=LyricConfetti.wordPose(w,w.launch),center=(w.left+w.right)/2;
   if(Math.abs(center-a.cx+pose.x-(center-a.cx)*w.startScale)>1e-6)throw Error('Word jumps horizontally out of reading line');
  }
  if(a.bursts.length!==a.words.length)throw Error("Every word needs an apex burst");
  if(a.words.length!==cue.words.length)throw Error('Word segmentation mismatch');
  for(const w of a.words)if(a.pieces.filter(x=>x.wordIndex===w.index).length>48)throw Error('Too many pieces');
  for(const spark of a.pieces)if(spark.birth<a.words[spark.wordIndex].burst)throw Error('Spark appears early');
  const pixels=a.canvas.getContext('2d').getImageData(0,0,a.canvas.width,a.canvas.height).data;
  for(const shard of a.pieces){
   const w=a.words[shard.wordIndex],ring=a.bursts[shard.wordIndex],center=(w.left+w.right)/2;
   if(!shard.glyph||pixels[(shard.sourceY*a.canvas.width+shard.sourceX)*4+3]<=160)throw Error('Shard does not originate in letter ink');
   if(Math.abs(shard.x-(center+w.drift+(shard.sourceX-center)*w.endScale))>1e-6||Math.abs(shard.y-(a.cy+w.startY-w.height+(shard.sourceY-a.cy)*w.endScale))>1e-6)throw Error('Word and explosion positions do not match');
   if(shard.birth>w.burst+w.sweep||Math.abs(ring.x-(center+w.drift))>1e-6||Math.abs(ring.y-(a.cy+w.startY-w.height))>1e-6)throw Error('Burst timing or center detached from word');
  }
 }
 let scrollCueCount=0,aloCueCount=0,sungWordsChecked=0;const lineLayouts=[];
 for(const cue of p.lyrics.filter(c=>c.performance==='sung')){
  const plan=FallingLyrics.layout(g,cue,p,'"Studio Oswald"'),start=FallingLyrics.pose(plan,cue,plan.visibleStart),center=FallingLyrics.pose(plan,cue,plan.visibleStart+plan.entry),end=FallingLyrics.pose(plan,cue,plan.visibleEnd);
  if(plan.q.size!==96||plan.q.canvas.width>1580||Math.abs(center.y-435)>1e-6||center.scale!==1||start.y>=center.y||end.y<=center.y||end.stage!=='telegram-dust')throw Error('Phrase drop or exit is wrong '+JSON.stringify({cue:cue.id,start,center,end,size:plan.q.size,width:plan.q.canvas.width}));
  if(plan.exitStart<cue.words[cue.words.length-1].end+.009)throw Error('Phrase exits before last vocal word ends');
  lineLayouts.push({text:cue.text,lines:plan.q.lineCount});if(plan.q.lineCount!==1)throw Error('Unexpected lyric line count');
  if(!FallingLyrics.dustArt(plan,cue).count)throw Error('No actual ink particles in exit');
  if(plan.dustStart!==plan.exitStart)throw Error('Dust waits for a separate movement phase');
  let previousY=FallingLyrics.pose(plan,cue,plan.exitStart).y;
  for(let age=1/120;age<1;age+=1/120){const y=FallingLyrics.pose(plan,cue,plan.exitStart+age).y;if(y<=previousY)throw Error('Downward exit pauses during dust');previousY=y;}
  const ink=FallingLyrics.dustArt(plan,cue);for(let i=0;i<ink.count;i++)if(ink.vertices[i*10+3]<=0)throw Error('Exit dust flies upward');
  if(cue.emphasis==='microphone-call')aloCueCount++;scrollCueCount++;
  for(let i=0;i<plan.q.words.length;i++){
   const word=plan.q.words[i],dt=Math.min(.09,(word.mark.end-word.mark.start)*.45),t=word.mark.start+dt,blooms=FallingLyrics.flowerPose(plan,cue,t).filter(b=>b.wordIndex===i);
   if(!blooms.length||blooms.length>4)throw Error('Word blooms are missing');
   const later=FallingLyrics.flowerPose(plan,cue,Math.min(word.mark.end-.001,t+.03));
   for(const bloom of blooms){const same=later.find(b=>b.wordIndex===i&&Math.abs(b.x-bloom.x)<1e-8&&Math.abs(b.y-bloom.y)<1e-8);if(!same)throw Error('Bloom moves instead of opening in place');}
   for(const t of [word.mark.start-.01,(word.mark.start+word.mark.end)/2,word.mark.end+.13])if(FallingLyrics.wordScale(word,t)!==1||FallingLyrics.wordBrightness(word,t)!==1)throw Error('Word still scales or dims');
   sungWordsChecked++;
  }
  if(FallingLyrics.flowerPose(plan,cue,cue.start-.01).length||FallingLyrics.flowerPose(plan,cue,cue.end+.01).length)throw Error('Flower appears outside phrase');
 }
 let previousEnd=-Infinity;
 for(const cue of p.lyrics.filter(c=>c.performance==='sung')){const plan=FallingLyrics.layout(g,cue,p,'"Studio Oswald"');if(plan.visibleStart<previousEnd-1e-6)throw Error('Two sung phrases share a display slot');previousEnd=plan.visibleEnd;}
 for(let t=0;t<p.duration;t+=1/120){let visible=0;for(const cue of p.lyrics){if(cue.performance!=='sung'||t<cue.start||t>cue.end+.75)continue;const plan=FallingLyrics.layout(g,cue,p,'"Studio Oswald"');if(t>=plan.visibleStart&&t<plan.visibleEnd&&FallingLyrics.pose(plan,cue,t).alpha>.001)visible++;}if(visible>1)throw Error('Sung phrases overlap on screen');}
 let wheelCalls=0,orbitCalls=0,oldWheel=LyricWheel.draw,oldOrbit=LyricScroll.centeredAlo;
 LyricWheel.draw=()=>wheelCalls++;LyricScroll.centeredAlo=()=>orbitCalls++;
 try{for(const t of [17.8,19.1,20.8,23.9,30.5,64,110])window.renderFrame(t);}finally{LyricWheel.draw=oldWheel;LyricScroll.centeredAlo=oldOrbit;}
 if(wheelCalls||orbitCalls)throw Error('Old wheel or standalone ALOOO remains active');
 let lastBottomEnd=-Infinity;
 for(const cue of p.lyrics){const q=LyricConfetti.layout(g,cue,p,'"Studio Oswald"');if(q.readStart<lastBottomEnd-1e-6)throw Error('Two bottom sentences overlap');lastBottomEnd=cue.performance==='rap'?q.words[q.words.length-1].launch:cue.start+.14;}

 let birdCalls=0,old=BattlefieldScene.drawSwallow;BattlefieldScene.drawSwallow=()=>birdCalls++;
 try{for(const t of [7.3,11.4,20,54,75,95,135,165])window.renderFrame(t);}finally{BattlefieldScene.drawSwallow=old;}
 if(birdCalls)throw Error('Swallows still active');
 let overlap=0;for(const c of p.lyrics)if(window.inspectWaves((c.start+c.end)/2).active)overlap++;
 const waves=window.inspectWaves(82);if(!waves.beatConfetti||waves.beatBirds)throw Error('Wave ornaments not replaced');
 let deterministic=true;for(const t of [.45,1.2,18.8,21.5,24.1,68,94,174]){const a=window.renderFrame(t).toDataURL();window.renderFrame(170);if(a!==window.renderFrame(t).toDataURL())deterministic=false;}
 if(p.lyricTitle.motion==='audio-gradient'){
  for(let t=p.lyricTitle.start;t<p.lyricTitle.end;t+=1/60)if(BattlefieldScene.titleMotion(p,t).angle!==0)throw Error('Title still rocks');
  const shifts=[.6,1.5,2.7,3.5,4.5].map(t=>BattlefieldScene.titleGradientState(p,t,1000).shift);
  if(Math.max(...shifts)-Math.min(...shifts)<400)throw Error('Gradient does not travel across title');
  if(!BattlefieldScene.titleGradientState(p,3.8,1000).bass)throw Error('Gradient is not reading source audio');
 }
 const allWords=p.lyrics.filter(c=>c.performance==='rap').flatMap(c=>{const q=LyricConfetti.layout(g,c,p,'"Studio Oswald"');return q.words.map(w=>({cue:c,q,w}));});
 const overlapExamples=[];let overlapSamples=0,maxOverlapFraction=0;
 for(let t=0;t<p.duration;t+=1/30){
  const boxes=allWords.filter(({w})=>t>=w.launch&&t<w.burst).map(({cue,q,w})=>{const pose=LyricConfetti.wordPose(w,t),x=800+(w.left+w.right)/2-q.cx+pose.x,y=450+pose.y;return {text:w.mark.word,cue:cue.id,x,y,width:(w.right-w.left)*pose.scale,height:q.size*.90*pose.scale};});
  for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){
   const A=boxes[a],B=boxes[b],width=Math.max(0,Math.min(A.x+A.width/2,B.x+B.width/2)-Math.max(A.x-A.width/2,B.x-B.width/2)),height=Math.max(0,Math.min(A.y+A.height/2,B.y+B.height/2)-Math.max(A.y-A.height/2,B.y-B.height/2));
   const fraction=width*height/Math.min(A.width*A.height,B.width*B.height);maxOverlapFraction=Math.max(maxOverlapFraction,fraction);
   if(fraction>.16){overlapSamples++;if(overlapExamples.length<8)overlapExamples.push({time:t,words:[A.text,B.text],cues:[A.cue,B.cue],fraction});}
  }
 }
 const durations=[];for(let i=0;i<45;i++){const a=performance.now();window.renderFrame(22.8+i/120);durations.push(performance.now()-a);}
 return {motion:"longer meaningful phrases; one-beat gentle drop, reading hold, down exit; single semantic line at a time; stable white words; only timed flowers mark vocals; fixed blooms; holds final word; uninterrupted downward motion and simultaneous falling Telegram dust; no text overlap",scrollCueCount,aloCueCount,sungWordsChecked,lineLayouts,wheelCalls,standaloneAloCalls:orbitCalls,ribbonRuns:streams.length,phraseGap:p.lyricPerformance.phraseGap,titleAccents:p.lyricTitle.accents,titleMotion:p.lyricTitle.motion,overlapSamples,maxOverlapFraction,overlapExamples,songTitle:p.songTitle,cues:p.lyrics.length,wordsChecked:checked,wrongEarly,earliestReaction:earliest,maxSweep,aloHoldSeconds:minAloHold,birdCalls,lyricOverlap:overlap,beatConfetti:waves.beatConfetti,deterministic,averageDrawMs:durations.reduce((a,b)=>a+b,0)/durations.length,timingStatus:p.timingStatus};
 });
 assert.equal(qa.cues,project.lyrics.length);assert.equal(qa.wordsChecked,62);assert.equal(qa.scrollCueCount,project.lyrics.filter(c=>c.performance==='sung').length);assert.equal(qa.aloCueCount,1);assert.equal(qa.sungWordsChecked,372);assert.equal(qa.wrongEarly,0);assert.equal(qa.birdCalls,0);assert.equal(qa.lyricOverlap,0);assert.equal(qa.deterministic,true);assert.deepEqual(errors,[]);
 save('falling-'+variant+'-animation-qa.json',{...qa,browserErrors:errors,snapshots});console.log('QA',JSON.stringify(qa));
 if(check)return;
 const raw=path.join(root,'.studio_cache',full?'tet-nay-co-nhau-falling-full.h264':'tet-nay-co-nhau-falling-'+variant+'-preview.h264');let resumeFrame=0;
 if(full&&process.argv.includes('--resume')&&fs.existsSync(raw)){
  const supplied=process.argv.find(a=>a.startsWith('--resume-frame='));const probe=supplied?{status:0,stdout:JSON.stringify({streams:[{nb_read_frames:Number(supplied.split('=')[1])}]})}:spawnSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','json',raw],{encoding:'utf8',windowsHide:true});
  if(probe.status)throw Error(probe.stderr);resumeFrame=Number(JSON.parse(probe.stdout).streams[0].nb_read_frames);
  if(!Number.isInteger(resumeFrame)||resumeFrame<0||resumeFrame>frames||resumeFrame%240!==0)throw Error('Raw render did not stop at a complete batch: '+resumeFrame);
  console.log('RESUMING',resumeFrame,'frames',resumeFrame/fps,'seconds');
 }
 stream=fs.createWriteStream(raw,{flags:resumeFrame?'a':'w'});
 await page.exposeFunction('savePart',async b64=>{if(!stream.write(Buffer.from(b64,'base64')))await once(stream,'drain');});
 const config=await page.evaluate(async fps=>{
 for(const acceleration of ['prefer-hardware','prefer-software','no-preference']){
 const c={codec:'avc1.64002A',width:1920,height:1080,framerate:fps,bitrate:10000000,latencyMode:'realtime',hardwareAcceleration:acceleration,avc:{format:'annexb'}};
 if((await VideoEncoder.isConfigSupported(c)).supported)return c;
 }
 },fps);if(!config)throw Error('Video encoder unavailable');
 await page.evaluate(({config,start})=>{
 const chunks=[];let fault;
 const encoder=new VideoEncoder({output:chunk=>{const b=new Uint8Array(chunk.byteLength);chunk.copyTo(b);chunks.push(b);},error:e=>fault=e.message});encoder.configure(config);
 window.sendFrames=async(a,b)=>{
 for(let i=a;i<b;i++){
 if(fault)throw Error(fault);
 const canvas=window.renderFrame(start+i/config.framerate),frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/config.framerate),duration:Math.round(1e6/config.framerate)});
 encoder.encode(frame,{keyFrame:i%(config.framerate*2)===0});frame.close();
 if(encoder.encodeQueueSize>6)await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}));
 }
 await encoder.flush();if(fault)throw Error(fault);
 const b64=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks.splice(0)));});
 await window.savePart(b64);
 };
 },{config,start});
 for(let i=resumeFrame;i<frames;i+=240){await page.evaluate(([a,b])=>window.sendFrames(a,b),[i,Math.min(frames,i+240)]);console.log('ENCODED',Math.min(frames,i+240)/fps,'/',duration);}
 stream.end();await once(stream,'finish');stream=null;
 const output=path.join(dir,full?'Tet Nay Co Nhau - Falling Flower 1080p60.mp4':variant==='natural'?'Tet Nay Co Nhau - Continuous Falling Dust Preview.mp4':variant==='title'?'Tet Nay Co Nhau - Gradient Title Preview.mp4':variant==='timing'?'Tet Nay Co Nhau - Tieng Timing Preview.mp4':variant==='phrases'?'Tet Nay Co Nhau - Complete Phrases Preview.mp4':variant==='arc'?'Tet Nay Co Nhau - Simple Bloom Intro Preview.mp4':variant==='rap'?'Tet Nay Co Nhau - Rap Fireworks Preview.mp4':'Tet Nay Co Nhau - Original Preview 1080p60.mp4');
 const audio=full?['-i',path.join(dir,'audio.m4a')]:['-ss',String(start),'-t',String(duration),'-i',path.join(dir,'audio.m4a')];
 const mux=spawn('ffmpeg',['-v','error','-y','-r',String(fps),'-i',raw,...audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a',full?'copy':'aac',...(!full?['-b:a','192k']:[]),'-t',String(duration),'-movflags','+faststart',output],{stdio:'inherit',windowsHide:true});
 if((await once(mux,'exit'))[0]!==0)throw Error('Mux failed');
 console.log('DONE',output);
 }finally{if(stream)stream.end();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
