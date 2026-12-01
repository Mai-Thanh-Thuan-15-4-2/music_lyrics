/* Calm top-to-bottom lyric picker wheel. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LyricWheel=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const RADIUS=310,STEP=.50,FOCAL=1000;let renderer=null,gpuUnavailable=false;
 const plans=new WeakMap(),groups=new WeakMap(),unit=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=unit(v);return v*v*v*(10+v*(-15+6*v));};
 function layout(g,cue,p,fallback){
  const size=Number(p.lyricPerformance?.wheel?.fontSize)||104,family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback,font='700 '+size+'px '+family,text=cue.text.toLocaleUpperCase('vi-VN');g.font=font;
  const width=g.measureText(text).width,key=[text,font,width,p.textColor].join('|'),old=plans.get(cue);if(old?.key===key)return old;
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(width)+32;canvas.height=size*2+24;
  const baseline=canvas.height/2+size*.42,ink=canvas.getContext('2d');ink.font=font;ink.fillStyle=p.textColor||'#ffffff';ink.textBaseline='alphabetic';ink.fillText(text,16,baseline);
  let prefix='';const words=cue.words.map(mark=>{const text=mark.word.toLocaleUpperCase('vi-VN'),bounds=g.measureText(text),left=16+g.measureText(prefix).width;prefix+=text+' ';return {mark,left,advance:bounds.width,top:baseline-canvas.height/2-bounds.actualBoundingBoxAscent};});
  const colored=document.createElement('canvas');colored.width=canvas.width;colored.height=canvas.height;const c=colored.getContext('2d');c.drawImage(canvas,0,0);c.globalCompositeOperation='source-atop';
  for(const word of words){const left=Math.max(0,word.left-3),right=Math.min(canvas.width,word.left+word.advance+3),gradient=c.createLinearGradient(left,0,right,0);gradient.addColorStop(0,'#ffd14a');gradient.addColorStop(.5,'#ff79ad');gradient.addColorStop(1,'#c59aff');c.fillStyle=gradient;c.fillRect(left,0,right-left,canvas.height);}
  const plan={key,size,canvas,colored,cx:canvas.width/2,cy:canvas.height/2,baseline:size*.42,words,flowers:{...p.lyricPerformance?.wordFlowers,radius:8}};plans.set(cue,plan);return plan;
 }
 function prepare(g,p,fallback){
  g.save();g.font='700 104px '+(p.font==='oswald'?'"Studio Oswald",sans-serif':fallback);const probe=g.measureText('MMMM').width;g.restore();
  const key=probe+'|'+JSON.stringify(p.lyricPerformance)+'|'+JSON.stringify(p.lyrics.map(c=>[c.id,c.text,c.start,c.end,c.performance])),old=groups.get(p);if(old?.key===key)return old.runs;
  const runs=[];let run=null;
  for(const cue of p.lyrics){if(cue.performance!=='sung'){run=null;continue;}if(!run||cue.start-run.end>2.5){run={start:cue.start,end:cue.end,items:[]};runs.push(run);}run.items.push({cue,plan:layout(g,cue,p,fallback)});run.end=cue.end;}
  for(const run of runs)run.motion=motionCurve(run);
  groups.set(p,{key,runs});return runs;
 }
 function transition(run,index){return index===0?.55:Math.min(.60,(run.items[index].cue.start-run.items[index-1].cue.start)*.60);}
 function motionCurve(run){
  const nodes=[{time:run.start-.55,value:-.85},...run.items.map((item,index)=>({time:item.cue.start,value:index}))];
  const last=nodes[nodes.length-1];nodes.push({time:Math.max(run.end,last.time+.12),value:last.value+.65});
  const h=[],d=[],m=new Array(nodes.length);
  for(let i=0;i<nodes.length-1;i++){h[i]=nodes[i+1].time-nodes[i].time;d[i]=(nodes[i+1].value-nodes[i].value)/h[i];}
  m[0]=d[0];m[m.length-1]=d[d.length-1];
  for(let i=1;i<m.length-1;i++){const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i]);}
  return {nodes,slopes:m};
 }
 function indexAt(run,t){
  const curve=run.motion||(run.motion=motionCurve(run)),nodes=curve.nodes,m=curve.slopes,n=nodes.length;
  if(t<=nodes[0].time)return nodes[0].value+(t-nodes[0].time)*m[0];
  if(t>=nodes[n-1].time)return nodes[n-1].value+(t-nodes[n-1].time)*m[n-1];
  let lo=0,hi=n-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(nodes[mid].time<=t)lo=mid;else hi=mid;}
  const h=nodes[hi].time-nodes[lo].time,u=(t-nodes[lo].time)/h,u2=u*u,u3=u2*u;
  return (2*u3-3*u2+1)*nodes[lo].value+(u3-2*u2+u)*h*m[lo]+(-2*u3+3*u2)*nodes[hi].value+(u3-u2)*h*m[hi];
 }
 function pose(run,index,t){
  const distance=indexAt(run,t)-index,theta=distance*STEP,depth=RADIUS*(1-Math.cos(theta)),perspective=FOCAL/(FOCAL+depth),edge=smooth((2.45-Math.abs(distance))/.28),focus=.18+.82*Math.exp(-1.8*distance*distance),runAlpha=smooth((t-run.start+.55)/.25)*smooth((run.end+.10-t)/.24);
  const rowScale=.35+.65*Math.exp(-.5*distance*distance);
  return {x:800,y:435+RADIUS*Math.sin(theta),rowScale,scaleX:perspective*rowScale,scaleY:Math.cos(theta)*rowScale,alpha:edge*focus*runAlpha,distance,theta,depth};
 }
 function gpu(){
  if(renderer||gpuUnavailable)return renderer;
  const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});
  if(!gl){gpuUnavailable=true;return null;}
  const vertex='attribute vec2 a_position;attribute vec2 a_uv;uniform float u_theta;uniform float u_rowScale;uniform vec2 u_center;varying vec2 v_uv;varying float v_angle;varying float v_light;void main(){float angle=u_theta+a_position.y*u_rowScale/310.0;float facing=cos(angle);float depth=310.0*(1.0-facing);float perspective=1000.0/(1000.0+depth);vec2 p=u_center+vec2(a_position.x*u_rowScale*perspective,310.0*sin(angle));gl_Position=vec4(p.x/800.0-1.0,1.0-p.y/450.0,0.0,1.0);v_uv=a_uv;v_angle=angle;v_light=.65+.35*max(0.0,facing);}';
  const fragment='precision mediump float;uniform sampler2D u_texture;uniform sampler2D u_colored;uniform float u_alpha;uniform float u_sungUntil;varying vec2 v_uv;varying float v_angle;varying float v_light;void main(){float rim=1.0-smoothstep(1.05,1.27,abs(v_angle));if(rim<=.001)discard;vec4 color=v_uv.x<=u_sungUntil?texture2D(u_colored,v_uv):texture2D(u_texture,v_uv);float alpha=u_alpha*rim*v_light;gl_FragColor=vec4(color.rgb*alpha,color.a*alpha);}';
  function shader(type,code){const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  renderer={canvas,gl,program,position:gl.getAttribLocation(program,'a_position'),uv:gl.getAttribLocation(program,'a_uv'),theta:gl.getUniformLocation(program,'u_theta'),rowScale:gl.getUniformLocation(program,'u_rowScale'),center:gl.getUniformLocation(program,'u_center'),alpha:gl.getUniformLocation(program,'u_alpha'),sungUntil:gl.getUniformLocation(program,'u_sungUntil'),colored:gl.getUniformLocation(program,'u_colored'),texture:gl.getUniformLocation(program,'u_texture')};return renderer;
 }
 function upload(r,plan){
  if(plan.mesh)return plan.mesh;const {gl}=r,texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plan.canvas);
  const vertices=[],segments=48,w=plan.canvas.width,h=plan.canvas.height;
  const vertex=(x,y,u,v)=>vertices.push(x,y,u,v);
  for(let j=0;j<segments;j++){const v0=j/segments,v1=(j+1)/segments,y0=(v0-.5)*h,y1=(v1-.5)*h;vertex(-w/2,y0,0,v0);vertex(w/2,y0,1,v0);vertex(-w/2,y1,0,v1);vertex(w/2,y0,1,v0);vertex(w/2,y1,1,v1);vertex(-w/2,y1,0,v1);}
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);const coloredTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,coloredTexture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plan.colored);plan.mesh={texture,coloredTexture,buffer,count:vertices.length/4};return plan.mesh;
 }
 function activeWord(plan,t){
  const word=plan.words.find(w=>t>=w.mark.start&&t<w.mark.end);if(!word)return null;
  return {word,left:Math.max(0,word.left-3),right:Math.min(plan.canvas.width,word.left+word.advance+3)};
 }
 function sungState(plan,t){
  let index=-1;for(let i=0;i<plan.words.length;i++)if(t>=plan.words[i].mark.start)index=i;
  return {index,count:index+1,right:index<0?0:Math.min(plan.canvas.width,plan.words[index].left+plan.words[index].advance+3)};
 }
 function coloredCanvas(plan,t){
  const state=sungState(plan,t);if(!state.count)return plan.canvas;if(state.count===plan.words.length)return plan.colored;
  if(!plan.colorStages)plan.colorStages=new Map();let canvas=plan.colorStages.get(state.count);if(canvas)return canvas;
  canvas=document.createElement('canvas');canvas.width=plan.canvas.width;canvas.height=plan.canvas.height;const g=canvas.getContext('2d');g.drawImage(plan.canvas,0,0);g.save();g.beginPath();g.rect(0,0,state.right,canvas.height);g.clip();g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(plan.colored,0,0);g.restore();plan.colorStages.set(state.count,canvas);return canvas;
 }
 function paintMesh(r,plan,a,t){
  const {gl}=r,mesh=upload(r,plan);gl.useProgram(r.program);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);gl.enableVertexAttribArray(r.position);gl.vertexAttribPointer(r.position,2,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(r.uv);gl.vertexAttribPointer(r.uv,2,gl.FLOAT,false,16,8);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mesh.texture);gl.uniform1i(r.texture,0);gl.uniform1f(r.theta,a.theta);gl.uniform1f(r.rowScale,a.rowScale);gl.uniform2f(r.center,800,435);gl.uniform1f(r.alpha,a.alpha);const state=sungState(plan,t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mesh.coloredTexture);gl.uniform1i(r.colored,1);gl.uniform1f(r.sungUntil,state.count?state.right/plan.canvas.width:-1);gl.drawArrays(gl.TRIANGLES,0,mesh.count);
 }
 function project(a,x,y){const angle=a.theta+y*a.rowScale/RADIUS,perspective=FOCAL/(FOCAL+RADIUS*(1-Math.cos(angle)));return {x:800+x*a.rowScale*perspective,y:435+RADIUS*Math.sin(angle)};}
 function fireworkState(plan,word,index,t,alo=false){
  if(t<word.mark.start||t>=word.mark.end+.20)return [];
  const age=t-word.mark.start,fade=1-smooth((t-word.mark.end)/.20),count=alo?16:10,cx=word.left-plan.cx+word.advance/2,cy=word.top+plan.size*.43,result=[];
  for(let i=0;i<count;i++){
   const seed=((index+1)*137+i*73)%997/997,angle=seed*Math.PI*2+age*(alo?2.4:1.8),rx=word.advance*.54+10+age*7,ry=plan.size*.48+10+Math.sin(age*4+seed)*4;
   result.push({x:cx+Math.cos(angle)*rx,y:cy+Math.sin(angle)*ry,tx:cx+Math.cos(angle-.13)*rx,ty:cy+Math.sin(angle-.13)*ry,alpha:smooth(age/.055)*fade*(.50+.50*Math.sin(seed*13+age*15)**2),size:(1.7+seed*1.6)*(alo?1.2:1),color:['#ffd14a','#ff9fc4','#d6b0ff'][i%3]});
  }
  return result;
 }
 function wordFireworks(g,plan,cue,a,t){
  if(Math.abs(a.distance)>1.15)return;
  for(const [index,word] of plan.words.entries()){
   const sparks=fireworkState(plan,word,index,t,cue.emphasis==='microphone-call');if(!sparks.length)continue;
   g.save();g.lineWidth=.85;g.lineCap='round';
   for(const spark of sparks){const p=project(a,spark.x,spark.y),tail=project(a,spark.tx,spark.ty),r=spark.size*a.rowScale;g.globalAlpha=a.alpha*spark.alpha;g.strokeStyle=spark.color;g.fillStyle=spark.color;g.beginPath();g.moveTo(tail.x,tail.y);g.lineTo(p.x,p.y);g.stroke();g.beginPath();g.moveTo(p.x,p.y-r);g.lineTo(p.x+r*.28,p.y-r*.28);g.lineTo(p.x+r,p.y);g.lineTo(p.x+r*.28,p.y+r*.28);g.lineTo(p.x,p.y+r);g.lineTo(p.x-r*.28,p.y+r*.28);g.lineTo(p.x-r,p.y);g.lineTo(p.x-r*.28,p.y-r*.28);g.closePath();g.fill();}
   const age=t-word.mark.start;
   if(age>=0&&age<.42){const u=age/.42;g.globalAlpha=a.alpha*(1-smooth(u))*.75;for(const side of [-1,1]){const center=project(a,word.left-plan.cx+word.advance*(side<0?.12:.88),word.top-10),radius=(5+u*21)*a.rowScale;for(let ray=0;ray<7;ray++){const angle=ray*Math.PI*2/7+.25,inner=radius*.68;g.strokeStyle=['#ffd14a','#ff9fc4','#d6b0ff'][ray%3];g.beginPath();g.moveTo(center.x+Math.cos(angle)*inner,center.y+Math.sin(angle)*inner);g.lineTo(center.x+Math.cos(angle)*radius,center.y+Math.sin(angle)*radius);g.stroke();}}}
   g.restore();
  }
 }
 function draw(g,p,t,fallback){
  const runs=prepare(g,p,fallback),r=gpu();g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowBlur=0;g.shadowColor='transparent';g.shadowOffsetX=g.shadowOffsetY=0;
  if(r){r.gl.viewport(0,0,r.canvas.width,r.canvas.height);r.gl.clearColor(0,0,0,0);r.gl.clear(r.gl.COLOR_BUFFER_BIT);}
  let visible=0;const ornaments=[];
  for(const run of runs){if(t<run.start-.55||t>run.end+.10)continue;for(let index=0;index<run.items.length;index++){
   const {cue,plan}=run.items[index],a=pose(run,index,t);if(a.alpha<.006||Math.abs(a.distance)>=2.45)continue;visible++;ornaments.push({cue,plan,a});
   if(r)paintMesh(r,plan,a,t);else{g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);g.scale(a.scaleX,a.scaleY);g.drawImage(coloredCanvas(plan,t),-plan.cx,-plan.cy);g.restore();}
  }}
  if(r&&visible){r.gl.flush();g.drawImage(r.canvas,0,0,1600,900);}
  for(const item of ornaments)wordFireworks(g,item.plan,item.cue,item.a,t);
  for(const cue of p.lyrics)if(cue.performance==='alo'&&t>=cue.start&&t<cue.end+1.6)LyricScroll.centeredAlo(g,cue,LyricScroll.layout(g,cue,p,fallback),t);
  g.restore();
 }
 function engine(){return renderer?'webgl-cylinder':gpuUnavailable?'canvas-cylinder':'not-initialized';}
 function inspect(g,p,t,fallback){return prepare(g,p,fallback).filter(r=>t>=r.start-.55&&t<=r.end+.10).flatMap(run=>run.items.map((item,index)=>({cue:item.cue.id,text:item.cue.text,...pose(run,index,t)})).filter(a=>a.alpha>.006&&Math.abs(a.distance)<2.45));}
 return {layout,prepare,transition,indexAt,pose,draw,inspect,engine,activeWord,sungState,fireworkState};
});
