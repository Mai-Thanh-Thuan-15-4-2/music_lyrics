"""Color the sung word directly in the cylindrical wheel shader, without duplicate text."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:80])
    return s.replace(old,new)
def main():
    path=ROOT/'lyric-wheel.js';s=path.read_text(encoding='utf-8')
    s=rep(s,'uniform float u_alpha;varying vec2 v_uv;', 'uniform float u_alpha;uniform vec2 u_word;varying vec2 v_uv;')
    s=rep(s,'vec4 color=texture2D(u_texture,v_uv);float alpha=', 'vec4 color=texture2D(u_texture,v_uv);if(v_uv.x>=u_word.x&&v_uv.x<=u_word.y){float q=clamp((v_uv.x-u_word.x)/max(.0001,u_word.y-u_word.x),0.0,1.0);vec3 gold=vec3(1.0,.82,.29),rose=vec3(1.0,.475,.678),violet=vec3(.773,.604,1.0);vec3 ink=q<.5?mix(gold,rose,q*2.0):mix(rose,violet,(q-.5)*2.0);color.rgb=ink*color.a;}float alpha=')
    s=rep(s,"alpha:gl.getUniformLocation(program,'u_alpha'),texture:", "alpha:gl.getUniformLocation(program,'u_alpha'),word:gl.getUniformLocation(program,'u_word'),texture:")
    anchor=' function paintMesh(r,plan,a){'
    functions=r''' function activeWord(plan,t){
  const word=plan.words.find(w=>t>=w.mark.start&&t<w.mark.end);if(!word)return null;
  return {word,left:Math.max(0,word.left-3),right:Math.min(plan.canvas.width,word.left+word.advance+3)};
 }
 function coloredCanvas(plan,t){
  const active=activeWord(plan,t);if(!active)return plan.canvas;
  if(!plan.highlights)plan.highlights=new Map();let canvas=plan.highlights.get(active.word);if(canvas)return canvas;
  canvas=document.createElement('canvas');canvas.width=plan.canvas.width;canvas.height=plan.canvas.height;const g=canvas.getContext('2d');g.drawImage(plan.canvas,0,0);g.globalCompositeOperation='source-atop';
  const gradient=g.createLinearGradient(active.left,0,active.right,0);gradient.addColorStop(0,'#ffd14a');gradient.addColorStop(.5,'#ff79ad');gradient.addColorStop(1,'#c59aff');g.fillStyle=gradient;g.fillRect(active.left,0,active.right-active.left,canvas.height);plan.highlights.set(active.word,canvas);return canvas;
 }
 function paintMesh(r,plan,a,t){'''
    if ' function activeWord(plan,t){' not in s:
        if s.count(anchor)!=1:raise ValueError('Mesh draw hook changed')
        s=s.replace(anchor,functions)
    s=rep(s,'gl.uniform1f(r.alpha,a.alpha);gl.drawArrays', 'gl.uniform1f(r.alpha,a.alpha);const active=activeWord(plan,t);gl.uniform2f(r.word,active?active.left/plan.canvas.width:2,active?active.right/plan.canvas.width:1);gl.drawArrays')
    s=rep(s,'if(r)paintMesh(r,plan,a);else', 'if(r)paintMesh(r,plan,a,t);else')
    s=rep(s,'g.drawImage(plan.canvas,-plan.cx,-plan.cy);g.restore();}', 'g.drawImage(coloredCanvas(plan,t),-plan.cx,-plan.cy);g.restore();}')
    s=rep(s,'draw,inspect,engine};','draw,inspect,engine,activeWord};');write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['wheel']['activeWordGradient']=dict(enabled=True,colors=['#ffd14a','#ff79ad','#c59aff'],trigger='word vocal start/end',singleTextPass=True)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_wheel.cjs';s=path.read_text(encoding='utf-8')
    old="if(LyricScroll.bloomState(plan,word,plan.words.indexOf(word),word.mark.start+.10).length)throw Error('Flowers are still enabled');sungWordsChecked++;"
    new="if(LyricScroll.bloomState(plan,word,plan.words.indexOf(word),word.mark.start+.10).length)throw Error('Flowers are still enabled');const active=LyricWheel.activeWord(plan,word.mark.start+Math.min(.02,(word.mark.end-word.mark.start)/2));if(!active||active.word!==word)throw Error('Wrong sung word receives gradient');sungWordsChecked++;"
    if old not in s and new not in s:raise ValueError('Active word QA hook changed')
    s=s.replace(old,new)
    s=s.replace('Tet Nay Co Nhau - Depth Scale Wheel Preview.mp4','Tet Nay Co Nhau - Gradient Word Wheel Preview.mp4')
    s=s.replace('large selected phrase; progressively smaller peripheral phrases','large selected phrase; smaller distant rows; sung-word gradient')
    s=s.replace("['wheel-center',19.1]", "['active-gradient',19.6],['wheel-center',19.1]")
    write(path,s)
    for name in ['lyric-wheel.js','tools/render_tet_wheel.cjs','tools/wheel_active_word_gradient.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
