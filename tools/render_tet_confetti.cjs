
const {chromium}=require('../.studio_cache/training-render/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
const root=process.cwd(),dir=path.join(root,'exports/tet-nay-co-nhau-air-remix');
const project=JSON.parse(fs.readFileSync(path.join(dir,'project.json'),'utf8'));
const check=process.argv.includes('--check'),full=process.argv.includes('--full');
const start=full?0:4.3,duration=full?project.duration:14,fps=60,frames=Math.ceil(duration*fps);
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
 await page.goto('http://127.0.0.1:3456/?project=/exports/tet-nay-co-nhau-air-remix/project.json',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!location.search.includes('project=')&&window.renderStatus?.().audioReady&&window.renderStatus().theme==='battlefield-lyrics'&&window.renderStatus().background,{timeout:60000});
 await page.evaluate(async()=>{if(!(await document.fonts.load('700 68px "Studio Oswald"')).length)throw Error('Local font unavailable');});
 const snapshots=[];
 for(const [name,t] of [['title',2.5],['sentence-read-ahead',4.85],['sentence-word-launch',5.50],['launch-small',5.24],['growth-middle',5.50],['growth-apex',5.89],['first-verse',7.3],['word-flying',6.28],['apex-burst',6.65],['ink-shatter',6.025],['ink-to-color',6.10],['ALO-big',11.4],['ALO-burst',11.98],['ba-ma',19.5],['chorus',34],['rap',54],['second-verse',95],['last-chorus',140],['outro-bars',165]]){
 const shot=await page.evaluate(t=>({image:window.renderFrame(t).toDataURL('image/jpeg',.94).split(',')[1],state:window.inspectWaves(t)}),t);
 fs.writeFileSync(path.join(dir,'word-flight-'+name+'.jpg'),Buffer.from(shot.image,'base64'));snapshots.push({name,...shot.state});
 }

 const qa=await page.evaluate(()=>{
 const p=window.routeProject(),g=document.createElement('canvas').getContext('2d');
 let checked=0,earliest=Infinity,maxSweep=0,wrongEarly=0,minAloHold=0;
 for(const cue of p.lyrics){
  const a=LyricConfetti.layout(g,cue,p,'"Studio Oswald"');
  let last=-Infinity;
  for(const w of a.words){
   if(w.burst<w.mark.start)wrongEarly++;
   if(w.burst<last)throw Error('Burst order runs backwards');last=w.burst;
   if(cue.emphasis==='microphone-call'){minAloHold=w.burst-w.mark.start;if(a.size!==118)throw Error('ALOOO not emphasized');}
   else if(Math.abs(w.launch-w.mark.start-.025)>1e-6)throw Error('Word reaction offset invalid');
   if(w.flight<.82||w.flight>1.12||Math.abs(w.burst-w.launch-w.flight)>1e-6)throw Error('Invalid flight before burst');
   const before=LyricConfetti.wordPose(w,w.launch),mid=LyricConfetti.wordPose(w,w.launch+w.flight/2),apex=LyricConfetti.wordPose(w,w.burst);
   if(Math.abs(450+before.y-800)>1e-6||mid.y>=before.y||Math.abs(apex.y-(w.startY-w.height))>1e-6||mid.phase!=='flying'||apex.phase!=='exploded')throw Error('Word does not fly before explosion');
   if(a.bursts.filter(x=>x.wordIndex===w.index&&x.birth===w.burst).length!==1)throw Error('Expected one apex burst per word');
   if(Math.abs(before.scale-w.startScale)>1e-6||Math.abs(apex.scale-1.16)>1e-6||mid.scale<=before.scale||mid.scale>=apex.scale)throw Error('Word does not grow from small to large');
   let previous=before.scale;for(let n=1;n<=60;n++){const pose=LyricConfetti.wordPose(w,w.launch+w.flight*n/60);if(pose.scale<previous-1e-6)throw Error('Growth is not smooth and monotonic');previous=pose.scale;}
   if(Math.abs(LyricConfetti.wordPose(w,w.burst-.0001).scale-apex.scale)>.00001)throw Error('Growth jumps at explosion');
   checked++;earliest=Math.min(earliest,w.launch-w.mark.start);maxSweep=Math.max(maxSweep,w.sweep);
  }
  if(a.readStart>cue.start||cue.start-a.readStart>.650001)throw Error('Invalid sentence preview lead');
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
 let lastBottomEnd=-Infinity;
 for(const cue of p.lyrics){const q=LyricConfetti.layout(g,cue,p,'"Studio Oswald"');if(q.readStart<lastBottomEnd-1e-6)throw Error('Two bottom sentences overlap');lastBottomEnd=q.words[q.words.length-1].launch;}
 if(minAloHold<.5)throw Error('ALOOO disappears too soon');
 let birdCalls=0,old=BattlefieldScene.drawSwallow;BattlefieldScene.drawSwallow=()=>birdCalls++;
 try{for(const t of [7.3,11.4,20,54,75,95,135,165])window.renderFrame(t);}finally{BattlefieldScene.drawSwallow=old;}
 if(birdCalls)throw Error('Swallows still active');
 let overlap=0;for(const c of p.lyrics)if(window.inspectWaves((c.start+c.end)/2).active)overlap++;
 const waves=window.inspectWaves(75);if(!waves.beatConfetti||waves.beatBirds)throw Error('Wave ornaments not replaced');
 let deterministic=true;for(const t of [7.3,11.4,11.98,54,95,140]){const a=window.renderFrame(t).toDataURL();window.renderFrame(170);if(a!==window.renderFrame(t).toDataURL())deterministic=false;}
 const durations=[];for(let i=0;i<45;i++){const a=performance.now();window.renderFrame(11.8+i/120);durations.push(performance.now()-a);}
 return {motion:"small sentence read-ahead at bottom, individual word launches and fireworks",songTitle:p.songTitle,cues:p.lyrics.length,wordsChecked:checked,wrongEarly,earliestReaction:earliest,maxSweep,aloHoldSeconds:minAloHold,birdCalls,lyricOverlap:overlap,beatConfetti:waves.beatConfetti,deterministic,averageDrawMs:durations.reduce((a,b)=>a+b,0)/durations.length,timingStatus:p.timingStatus};
 });
 assert.equal(qa.cues,89);assert.equal(qa.wordsChecked,384);assert.equal(qa.wrongEarly,0);assert.equal(qa.birdCalls,0);assert.equal(qa.lyricOverlap,0);assert.equal(qa.deterministic,true);assert.deepEqual(errors,[]);
 save('word-flight-animation-qa.json',{...qa,browserErrors:errors,snapshots});console.log('QA',JSON.stringify(qa));
 if(check)return;
 const raw=path.join(root,'.studio_cache',full?'tet-nay-co-nhau-full.h264':'tet-nay-co-nhau-word-flight-preview.h264');stream=fs.createWriteStream(raw);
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
 for(let i=0;i<frames;i+=240){await page.evaluate(([a,b])=>window.sendFrames(a,b),[i,Math.min(frames,i+240)]);console.log('ENCODED',Math.min(frames,i+240)/fps,'/',duration);}
 stream.end();await once(stream,'finish');stream=null;
 const output=path.join(dir,full?'Tet Nay Co Nhau - AIR Remix 1080p60.mp4':'Tet Nay Co Nhau - Read Ahead Fireworks Preview.mp4');
 const audio=full?['-i',path.join(dir,'audio.m4a')]:['-ss',String(start),'-t',String(duration),'-i',path.join(dir,'audio.m4a')];
 const mux=spawn('ffmpeg',['-v','error','-y','-r',String(fps),'-i',raw,...audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a',full?'copy':'aac',...(!full?['-b:a','192k']:[]),'-t',String(duration),'-movflags','+faststart',output],{stdio:'inherit',windowsHide:true});
 if((await once(mux,'exit'))[0]!==0)throw Error('Mux failed');
 console.log('DONE',output);
 }finally{if(stream)stream.end();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
