"""Project the five lyric rows onto a real cylindrical mesh, rather than a flat list."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'lyric-wheel.js';s=path.read_text(encoding='utf-8')
    s=s.replace(" 'use strict';", " 'use strict';\n const RADIUS=310,STEP=.50,FOCAL=1000;let renderer=null,gpuUnavailable=false;")
    a=s.index(' function pose(run,index,t){');b=s.index(' function inspect(',a)
    replacement=r''' function pose(run,index,t){
  const distance=indexAt(run,t)-index,theta=distance*STEP,depth=RADIUS*(1-Math.cos(theta)),perspective=FOCAL/(FOCAL+depth),edge=smooth((2.45-Math.abs(distance))/.28),focus=.18+.82*Math.exp(-1.8*distance*distance),runAlpha=smooth((t-run.start+.55)/.25)*smooth((run.end+.10-t)/.24);
  return {x:800,y:435+RADIUS*Math.sin(theta),scaleX:perspective,scaleY:Math.cos(theta),alpha:edge*focus*runAlpha,distance,theta,depth};
 }
 function gpu(){
  if(renderer||gpuUnavailable)return renderer;
  const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});
  if(!gl){gpuUnavailable=true;return null;}
  const vertex='attribute vec2 a_position;attribute vec2 a_uv;uniform float u_theta;uniform vec2 u_center;varying vec2 v_uv;varying float v_angle;varying float v_light;void main(){float angle=u_theta+a_position.y/310.0;float facing=cos(angle);float depth=310.0*(1.0-facing);float perspective=1000.0/(1000.0+depth);vec2 p=u_center+vec2(a_position.x*perspective,310.0*sin(angle));gl_Position=vec4(p.x/800.0-1.0,1.0-p.y/450.0,0.0,1.0);v_uv=a_uv;v_angle=angle;v_light=.65+.35*max(0.0,facing);}';
  const fragment='precision mediump float;uniform sampler2D u_texture;uniform float u_alpha;varying vec2 v_uv;varying float v_angle;varying float v_light;void main(){float rim=1.0-smoothstep(1.05,1.27,abs(v_angle));if(rim<=.001)discard;vec4 color=texture2D(u_texture,v_uv);float alpha=u_alpha*rim*v_light;gl_FragColor=vec4(color.rgb*alpha,color.a*alpha);}';
  function shader(type,code){const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  renderer={canvas,gl,program,position:gl.getAttribLocation(program,'a_position'),uv:gl.getAttribLocation(program,'a_uv'),theta:gl.getUniformLocation(program,'u_theta'),center:gl.getUniformLocation(program,'u_center'),alpha:gl.getUniformLocation(program,'u_alpha'),texture:gl.getUniformLocation(program,'u_texture')};return renderer;
 }
 function upload(r,plan){
  if(plan.mesh)return plan.mesh;const {gl}=r,texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plan.canvas);
  const vertices=[],segments=48,w=plan.canvas.width,h=plan.canvas.height;
  const vertex=(x,y,u,v)=>vertices.push(x,y,u,v);
  for(let j=0;j<segments;j++){const v0=j/segments,v1=(j+1)/segments,y0=(v0-.5)*h,y1=(v1-.5)*h;vertex(-w/2,y0,0,v0);vertex(w/2,y0,1,v0);vertex(-w/2,y1,0,v1);vertex(w/2,y0,1,v0);vertex(w/2,y1,1,v1);vertex(-w/2,y1,0,v1);}
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);plan.mesh={texture,buffer,count:vertices.length/4};return plan.mesh;
 }
 function paintMesh(r,plan,a){
  const {gl}=r,mesh=upload(r,plan);gl.useProgram(r.program);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);gl.enableVertexAttribArray(r.position);gl.vertexAttribPointer(r.position,2,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(r.uv);gl.vertexAttribPointer(r.uv,2,gl.FLOAT,false,16,8);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mesh.texture);gl.uniform1i(r.texture,0);gl.uniform1f(r.theta,a.theta);gl.uniform2f(r.center,800,435);gl.uniform1f(r.alpha,a.alpha);gl.drawArrays(gl.TRIANGLES,0,mesh.count);
 }
 function draw(g,p,t,fallback){
  const runs=prepare(g,p,fallback),r=gpu();g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowBlur=0;g.shadowColor='transparent';g.shadowOffsetX=g.shadowOffsetY=0;
  if(r){r.gl.viewport(0,0,r.canvas.width,r.canvas.height);r.gl.clearColor(0,0,0,0);r.gl.clear(r.gl.COLOR_BUFFER_BIT);}
  let visible=0;
  for(const run of runs){if(t<run.start-.55||t>run.end+.10)continue;for(let index=0;index<run.items.length;index++){
   const {plan}=run.items[index],a=pose(run,index,t);if(a.alpha<.006||Math.abs(a.distance)>=2.45)continue;visible++;
   if(r)paintMesh(r,plan,a);else{g.save();g.globalAlpha=a.alpha;g.translate(a.x,a.y);g.scale(a.scaleX,a.scaleY);g.drawImage(plan.canvas,-plan.cx,-plan.cy);g.restore();}
  }}
  if(r&&visible){r.gl.flush();g.drawImage(r.canvas,0,0,1600,900);}
  for(const cue of p.lyrics)if(cue.performance==='alo'&&t>=cue.start&&t<cue.end+1.6)LyricScroll.centeredAlo(g,cue,LyricScroll.layout(g,cue,p,fallback),t);
  g.restore();
 }
 function engine(){return renderer?'webgl-cylinder':gpuUnavailable?'canvas-cylinder':'not-initialized';}
'''
    s=s[:a]+replacement+s[b:]
    s=s.replace('return {layout,prepare,transition,indexAt,pose,draw,inspect};','return {layout,prepare,transition,indexAt,pose,draw,inspect,engine};');write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['wheel'].update(geometry='cylindrical-surface-mesh',radius=310,anglePerRow=.50,perspectiveDistance=1000,meshStrips=48)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_wheel.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('five-row downward lyric wheel; 104px short phrases; no flowers; unchanged ALOOO and rap','actual cylindrical wheel mesh; five rows rotate down and wrap into upper/lower rims; short 104px phrases')
    s=s.replace('scrollCueCount,aloCueCount,sungWordsChecked,','scrollCueCount,aloCueCount,sungWordsChecked,wheelEngine:LyricWheel.engine(),')
    s=s.replace("if(before.y>=center.y)throw Error('Wheel does not roll from top to bottom');", "if(before.y>=center.y)throw Error('Wheel does not roll from top to bottom');if(Math.abs(before.scaleY)>=center.scaleY||before.scaleX>=center.scaleX)throw Error('Wheel rows do not turn into depth');")
    s=s.replace('Tet Nay Co Nhau - Large Five Row Wheel Preview.mp4','Tet Nay Co Nhau - Cylinder Wheel Preview.mp4')
    write(path,s)
    for name in ['lyric-wheel.js','tools/render_tet_wheel.cjs','tools/cylindrical_lyric_wheel.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
