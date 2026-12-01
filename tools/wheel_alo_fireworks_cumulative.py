"""ALOOO joins the wheel; sung colors persist and light fireworks orbit the active word."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:85])
    return s.replace(old,new)
def main():
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        for cue in p['lyrics']:
            if cue.get('emphasis')=='microphone-call':cue['performance']='sung';cue['fontSize']=104;cue['wheelSpecial']='alo'
        wheel=p['lyricPerformance']['wheel'];wheel['activeWordGradient'].update(retainSung=True,mode='cumulative-by-word')
        wheel['wordFireworks']=dict(enabled=True,style='small orbiting sparks and mini bursts',normalSparks=10,aloSparks=16)
        p['lyricPerformance']['aloEffect']='wheel row with orbiting word fireworks'
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'lyric-wheel.js';s=path.read_text(encoding='utf-8')
    old='  const plan={key,size,canvas,cx:canvas.width/2,cy:canvas.height/2,baseline:size*.42,words,flowers:'
    new=r'''  const colored=document.createElement('canvas');colored.width=canvas.width;colored.height=canvas.height;const c=colored.getContext('2d');c.drawImage(canvas,0,0);c.globalCompositeOperation='source-atop';
  for(const word of words){const left=Math.max(0,word.left-3),right=Math.min(canvas.width,word.left+word.advance+3),gradient=c.createLinearGradient(left,0,right,0);gradient.addColorStop(0,'#ffd14a');gradient.addColorStop(.5,'#ff79ad');gradient.addColorStop(1,'#c59aff');c.fillStyle=gradient;c.fillRect(left,0,right-left,canvas.height);}
  const plan={key,size,canvas,colored,cx:canvas.width/2,cy:canvas.height/2,baseline:size*.42,words,flowers:"
'''.replace('flowers:"\n','flowers:')
    s=rep(s,old,new)
    a=s.index("  const fragment='");b=s.index('\n',a)
    s=s[:a]+"  const fragment='precision mediump float;uniform sampler2D u_texture;uniform sampler2D u_colored;uniform float u_alpha;uniform float u_sungUntil;varying vec2 v_uv;varying float v_angle;varying float v_light;void main(){float rim=1.0-smoothstep(1.05,1.27,abs(v_angle));if(rim<=.001)discard;vec4 color=v_uv.x<=u_sungUntil?texture2D(u_colored,v_uv):texture2D(u_texture,v_uv);float alpha=u_alpha*rim*v_light;gl_FragColor=vec4(color.rgb*alpha,color.a*alpha);}';"+s[b:]
    s=rep(s,"word:gl.getUniformLocation(program,'u_word'),texture:","sungUntil:gl.getUniformLocation(program,'u_sungUntil'),colored:gl.getUniformLocation(program,'u_colored'),texture:")
    old='plan.mesh={texture,buffer,count:vertices.length/4};return plan.mesh;'
    new="const coloredTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,coloredTexture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plan.colored);plan.mesh={texture,coloredTexture,buffer,count:vertices.length/4};return plan.mesh;"
    s=rep(s,old,new)
    a=s.index(' function coloredCanvas(');b=s.index(' function paintMesh(',a)
    s=s[:a]+r''' function sungState(plan,t){
  let index=-1;for(let i=0;i<plan.words.length;i++)if(t>=plan.words[i].mark.start)index=i;
  return {index,count:index+1,right:index<0?0:Math.min(plan.canvas.width,plan.words[index].left+plan.words[index].advance+3)};
 }
 function coloredCanvas(plan,t){
  const state=sungState(plan,t);if(!state.count)return plan.canvas;if(state.count===plan.words.length)return plan.colored;
  if(!plan.colorStages)plan.colorStages=new Map();let canvas=plan.colorStages.get(state.count);if(canvas)return canvas;
  canvas=document.createElement('canvas');canvas.width=plan.canvas.width;canvas.height=plan.canvas.height;const g=canvas.getContext('2d');g.drawImage(plan.canvas,0,0);g.save();g.beginPath();g.rect(0,0,state.right,canvas.height);g.clip();g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(plan.colored,0,0);g.restore();plan.colorStages.set(state.count,canvas);return canvas;
 }
'''+s[b:]
    old='const active=activeWord(plan,t);gl.uniform2f(r.word,active?active.left/plan.canvas.width:2,active?active.right/plan.canvas.width:1);gl.drawArrays'
    new='const state=sungState(plan,t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mesh.coloredTexture);gl.uniform1i(r.colored,1);gl.uniform1f(r.sungUntil,state.count?state.right/plan.canvas.width:-1);gl.drawArrays'
    s=rep(s,old,new)
    anchor=' function draw(g,p,t,fallback){'
    fireworks=r''' function project(a,x,y){const angle=a.theta+y*a.rowScale/RADIUS,perspective=FOCAL/(FOCAL+RADIUS*(1-Math.cos(angle)));return {x:800+x*a.rowScale*perspective,y:435+RADIUS*Math.sin(angle)};}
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
'''+anchor
    if ' function fireworkState(' not in s:s=s.replace(anchor,fireworks)
    s=s.replace('  let visible=0;','  let visible=0;const ornaments=[];')
    s=s.replace('const {plan}=run.items[index],a=pose(run,index,t);', 'const {cue,plan}=run.items[index],a=pose(run,index,t);')
    s=s.replace('continue;visible++;','continue;visible++;ornaments.push({cue,plan,a});')
    s=s.replace('  for(const cue of p.lyrics)if(cue.performance===\'alo\'', "  for(const item of ornaments)wordFireworks(g,item.plan,item.cue,item.a,t);\n  for(const cue of p.lyrics)if(cue.performance==='alo'")
    s=s.replace('engine,activeWord};','engine,activeWord,sungState,fireworkState};');write(path,s)
    path=ROOT/'tools/render_tet_wheel.cjs';s=path.read_text(encoding='utf-8')
    old="for(const cue of p.lyrics.filter(c=>c.performance==='alo')){const plan=LyricScroll.layout(g,cue,p,'\"Studio Oswald\"');aloCueCount++;if(plan.x!==800||plan.y!==440)throw Error('ALOOO moved from center');}"
    new="for(const cue of p.lyrics.filter(c=>c.emphasis==='microphone-call')){aloCueCount++;if(cue.performance!=='sung'||!streams.some(r=>r.items.some(i=>i.cue===cue)))throw Error('ALOOO is not part of wheel');}"
    s=rep(s,old,new)
    old="if(!active||active.word!==word)throw Error('Wrong sung word receives gradient');sungWordsChecked++;"
    new="if(!active||active.word!==word)throw Error('Wrong sung word receives gradient');const index=plan.words.indexOf(word),past=LyricWheel.sungState(plan,word.mark.end+.04);if(past.count<index+1)throw Error('Sung color does not persist');if(!LyricWheel.fireworkState(plan,word,index,word.mark.start+.10,cue.emphasis==='microphone-call').length)throw Error('Word fireworks missing');sungWordsChecked++;"
    s=rep(s,old,new).replace('qa.sungWordsChecked,371','qa.sungWordsChecked,372')
    s=s.replace('Tet Nay Co Nhau - Gradient Word Wheel Preview.mp4','Tet Nay Co Nhau - Firework Color Wheel Preview.mp4')
    s=s.replace('large selected phrase; smaller distant rows; sung-word gradient','ALOOO in wheel; orbiting word fireworks; cumulative sung gradient')
    s=s.replace("['active-gradient',19.6]", "['retained-colors',20.0],['ALOOO-wheel',23.82],['active-gradient',19.6]")
    write(path,s)
    for name in ['lyric-wheel.js','tools/render_tet_wheel.cjs','tools/wheel_alo_fireworks_cumulative.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
