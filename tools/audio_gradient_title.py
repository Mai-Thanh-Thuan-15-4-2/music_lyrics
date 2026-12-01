"""Replace title rocking with a moving color gradient driven by the source music."""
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
    path=ROOT/'horizon-waves.js';s=path.read_text(encoding='utf-8')
    s=rep(s,' function sample(p,t){',' function sample(p,t,ignoreTitle=false){')
    s=rep(s,'if(p.lyricTitle?.enabled&&t>=p.lyricTitle.start&&t<p.lyricTitle.end)return null;', 'if(!ignoreTitle&&p.lyricTitle?.enabled&&t>=p.lyricTitle.start&&t<p.lyricTitle.end)return null;')
    write(path,s)
    path=ROOT/'battlefield-scene.js';s=path.read_text(encoding='utf-8')
    anchor='  const title=p.lyricTitle,age=t-title.start,remaining=title.end-t;'
    s=rep(s,anchor,anchor+"""
  if(title.motion==='audio-gradient'){
   const enter=smooth(age/1.3),exit=smooth(remaining/.85);
   return {x:800,y:450+34*(1-enter)-12*(1-exit),scale:.92+.08*enter,angle:0,alpha:smooth(age/.85)*exit,subtitleAlpha:smooth((age-.18)/1.05)*exit};
  }""")
    anchor=' function lyricExtras(g,p,t,fallback){'
    gradient=""" function titleGradientState(p,t,width){
  const title=p.lyricTitle,period=60/(p.battlefieldLyrics?.balanceBpm||130),phase=(t-title.start)/period*Math.PI*2/(title.gradient?.beatsPerCycle||8);
  const audio=typeof HorizonWaves!=='undefined'?HorizonWaves.sample(p,t,true):null;
  return {shift:Math.sin(phase)*width*.42,highlight:.04+.18*(audio?.bass||0),bass:audio?.bass||0,palette:title.gradient?.colors||['#ffd187','#ff91a5','#e4adff','#99eaff','#fff0b9']};
 }
 function titleGradient(g,p,t,width){
  const state=titleGradientState(p,t,width),gradient=g.createLinearGradient(-width*.62+state.shift,-90,width*.62+state.shift,45);
  state.palette.forEach((color,i)=>{const n=parseInt(color.slice(1),16),rgb=[n>>16,(n>>8)&255,n&255].map(v=>Math.round(v+(255-v)*state.highlight));gradient.addColorStop(i/(state.palette.length-1),'rgb('+rgb.join(',')+')');});
  return gradient;
 }
"""
    if ' function titleGradientState(p,t,width){' not in s:s=s.replace(anchor,gradient+anchor)
    s=rep(s,"if(title.motion==='beat-spring'){", "if(title.motion==='beat-spring'||title.motion==='audio-gradient'){")
    s=rep(s,"    g.font='700 132px '+family;g.fillStyle='#fff2c9';g.fillText(title.title||p.songTitle.toLocaleUpperCase('vi-VN'),0,-55);", "    g.font='700 132px '+family;const heading=title.title||p.songTitle.toLocaleUpperCase('vi-VN');g.fillStyle=title.motion==='audio-gradient'?titleGradient(g,p,t,g.measureText(heading).width):'#fff2c9';g.fillText(heading,0,-55);")
    s=rep(s,"g.globalAlpha=pose.subtitleAlpha;g.font='500 27px '+family;g.fillStyle='#f6d293';g.fillText(title.subtitle||p.artist,0,55);g.restore();", "g.globalAlpha=pose.subtitleAlpha;g.font='500 27px '+family;const subtitle=title.subtitle||p.artist;g.fillStyle=title.motion==='audio-gradient'?titleGradient(g,p,t,g.measureText(subtitle).width):'#f6d293';g.fillText(subtitle,0,55);g.restore();")
    s=rep(s,'draw,titleMotion,lyrics,','draw,titleMotion,titleGradientState,lyrics,');write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricTitle'].update(motion='audio-gradient',beatTilt=False,tiltCycles=0,tiltDegrees=0,accents=[],titleMotion='stationary title; smooth entrance; gradient travels sideways at musical tempo; bass drives brightness',gradient=dict(colors=['#ffd187','#ff91a5','#e4adff','#99eaff','#fff0b9'],beatsPerCycle=8,bassBrightness=True))
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('explosion at apex; beat-tilting title','explosion at apex; stationary audio-gradient title')
    s=s.replace('Tet Nay Co Nhau - Beat Title Preview.mp4','Tet Nay Co Nhau - Gradient Title Preview.mp4')
    anchor=' const allWords=p.lyrics.flatMap'
    check=""" if(p.lyricTitle.motion==='audio-gradient'){
  for(let t=p.lyricTitle.start;t<p.lyricTitle.end;t+=1/60)if(BattlefieldScene.titleMotion(p,t).angle!==0)throw Error('Title still rocks');
  const shifts=[.6,1.5,2.7,3.5,4.5].map(t=>BattlefieldScene.titleGradientState(p,t,1000).shift);
  if(Math.max(...shifts)-Math.min(...shifts)<400)throw Error('Gradient does not travel across title');
  if(!BattlefieldScene.titleGradientState(p,3.8,1000).bass)throw Error('Gradient is not reading source audio');
 }
"""+anchor
    if "throw Error('Title still rocks')" not in s:s=s.replace(anchor,check)
    write(path,s)
    for name in ['horizon-waves.js','battlefield-scene.js','tools/render_tet_original.cjs','tools/audio_gradient_title.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
