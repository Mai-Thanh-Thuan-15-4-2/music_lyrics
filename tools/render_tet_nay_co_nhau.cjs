
const {chromium}=require('../.studio_cache/training-render/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
const root=process.cwd(),dir=path.join(root,'exports/tet-nay-co-nhau-air-remix');
const project=JSON.parse(fs.readFileSync(path.join(dir,'project.json'),'utf8'));
const check=process.argv.includes('--check'),full=process.argv.includes('--full');
const start=full?0:18,duration=full?project.duration:24,fps=60,frames=Math.ceil(duration*fps);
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
 const at=src.lastIndexOf('})();'),hook="window.renderFrame=t=>{if(canvas.width!==1920)sizePreviewCanvas(true);draw(t);return canvas;};window.renderStatus=()=>({count:data.lyrics.length,audioReady:audioReady||pcmReady,theme:data.motionTheme,background:!!background});window.inspectRoute=t=>({time:t,dim:data.dim});window.routeProject=()=>data;window.inspectBattle=t=>BattlefieldScene.inspect(data,t);window.inspectWaves=t=>HorizonWaves.inspect(data,t);";
 await r.fulfill({contentType:'application/javascript',body:src.slice(0,at)+hook+src.slice(at)});
 });
 await page.goto('http://127.0.0.1:3456/?project=/exports/tet-nay-co-nhau-air-remix/project.json',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!location.search.includes('project=')&&window.renderStatus?.().audioReady&&window.renderStatus().theme==='battlefield-lyrics'&&window.renderStatus().background,{timeout:60000});
 await page.evaluate(async()=>{if(!(await document.fonts.load('700 68px "Studio Oswald"')).length)throw Error('Local font unavailable');});
 const snapshots=[];
 for(const [name,t] of [['title',2.5],['first-verse',7.3],['ba-ma',19.5],['chorus',34],['rap',54],['second-verse',95],['last-chorus',140],['outro-bars',165]]){
 const shot=await page.evaluate(t=>({image:window.renderFrame(t).toDataURL('image/jpeg',.94).split(',')[1],state:window.inspectWaves(t)}),t);
 fs.writeFileSync(path.join(dir,'qa-'+name+'.jpg'),Buffer.from(shot.image,'base64'));snapshots.push({name,...shot.state});
 }

 const qa=await page.evaluate(()=>{
 const p=window.routeProject(),g=document.createElement('canvas').getContext('2d');
 let minSize=Infinity,maxWidth=0,checked=0,early=0;
 for(const cue of p.lyrics){
  const at=cue.start+Math.min(.46,(cue.end-cue.start)*.48),info=BattlefieldScene.inspectLyrics(g,p,at,'"Studio Oswald"');
  minSize=Math.min(minSize,info.fontSize);maxWidth=Math.max(maxWidth,info.inkWidth);
  for(let i=0;i<cue.words.length;i++){
   const word=cue.words[i],single={...p,lyrics:[cue]},state=BattlefieldScene.inspectSwallows(g,single,word.start,'"Studio Oswald"');
   if(state.words[i].released!==state.words[i].birds||state.words[i].birds===0)throw Error('Missing word conversion '+word.word);
   const before=BattlefieldScene.inspectSwallows(g,single,word.start-.001,'"Studio Oswald"');
   if(before.words[i].released)early++;
   checked++;
  }
 }
 let overlap=0;for(const cue of p.lyrics)if(window.inspectWaves((cue.start+cue.end)/2).active)overlap++;
 const titleWaves=window.inspectWaves(2.5).active,outro=window.inspectWaves(165);
 if(titleWaves||!outro.active)throw Error('Title/instrumental state invalid');
 let deterministic=true;for(const t of [2.5,7.3,34,54,165]){const a=window.renderFrame(t).toDataURL();window.renderFrame(145);if(a!==window.renderFrame(t).toDataURL())deterministic=false;}
 const times=[];for(let i=0;i<45;i++){const a=performance.now();window.renderFrame(19+i/60);times.push(performance.now()-a);}
 return {songTitle:p.songTitle,cues:p.lyrics.length,checkedWords:checked,earlyConversions:early,minSize,maxWidth,lyricOverlap:overlap,deterministic,dim:p.dim,outroBars:outro.barCount,averageDrawMs:times.reduce((a,b)=>a+b,0)/times.length};
 });
 assert.equal(qa.songTitle,'Tết Này Có Nhau (AIR Remix)');assert.equal(qa.cues,88);assert.equal(qa.checkedWords,384);assert.equal(qa.earlyConversions,0);assert.equal(qa.lyricOverlap,0);assert.equal(qa.deterministic,true);assert.ok(qa.maxWidth<1400);assert.equal(qa.outroBars,56);assert.deepEqual(errors,[]);
 save('animation-qa.json',{...qa,browserErrors:errors,snapshots});console.log('QA',JSON.stringify(qa));
 if(check)return;
 const raw=path.join(root,'.studio_cache',full?'tet-nay-co-nhau-full.h264':'tet-nay-co-nhau-preview.h264');stream=fs.createWriteStream(raw);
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
 const output=path.join(dir,full?'Tet Nay Co Nhau - AIR Remix 1080p60.mp4':'Tet Nay Co Nhau - AIR Remix Preview.mp4');
 const audio=full?['-i',path.join(dir,'audio.m4a')]:['-ss',String(start),'-t',String(duration),'-i',path.join(dir,'audio.m4a')];
 const mux=spawn('ffmpeg',['-v','error','-y','-r',String(fps),'-i',raw,...audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a',full?'copy':'aac',...(!full?['-b:a','192k']:[]),'-t',String(duration),'-movflags','+faststart',output],{stdio:'inherit',windowsHide:true});
 if((await once(mux,'exit'))[0]!==0)throw Error('Mux failed');
 console.log('DONE',output);
 }finally{if(stream)stream.end();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
