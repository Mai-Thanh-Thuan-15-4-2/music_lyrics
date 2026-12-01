"""Give the title a damped entrance and distinct reactions to actual musical accents."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'battlefield-scene.js';s=path.read_text(encoding='utf-8')
    marker=' function lyricExtras(g,p,t,fallback){'
    helper=""" function titleMotion(p,t){
  const title=p.lyricTitle,age=t-title.start,remaining=title.end-t;
  const arrival=1-Math.exp(-4.3*Math.max(0,age))*(Math.cos(age*6)+.72*Math.sin(age*6));
  let y=68*(1-arrival),scale=.88+.12*arrival,angle=-.056*Math.exp(-2.2*Math.max(0,age))*Math.cos(age*5.2);
  const pulse=(age,tau)=>age<0?0:(age/tau)*Math.exp(1-age/tau);
  for(const [index,hit] of (title.accents||[]).entries()){
   const dt=t-hit.time,impact=.75+.35*hit.strength;
   y-=9*impact*pulse(dt,.10);scale+=.018*impact*pulse(dt,.10);
   angle+=(index%2?-1:1)*.043*impact*pulse(dt,.22);
  }
  const exit=smooth(remaining/.85);y-=14*(1-exit);
  return {x:800,y:450+y,scale,angle,alpha:smooth(age/.70)*exit,subtitleAlpha:smooth((age-.18)/.85)*exit};
 }
"""
    if ' function titleMotion(p,t){' not in s:
        s=s.replace(marker,helper+marker)
        a=s.index('   const age=t-title.start,remaining=title.end-t,alpha=')
        b=s.index('\n  }\n  for(const cue of p.backingVocals',a)
        original=s[a:b]
        new="""   if(title.motion==='beat-spring'){
    const pose=titleMotion(p,t);g.save();g.translate(pose.x,pose.y);g.scale(pose.scale,pose.scale);
    g.translate(0,80);g.rotate(pose.angle);g.translate(0,-80);
    g.textAlign='center';g.textBaseline='middle';g.globalAlpha=pose.alpha;
    g.font='700 132px '+family;g.fillStyle='#fff2c9';g.fillText(title.title||p.songTitle.toLocaleUpperCase('vi-VN'),0,-55);
    g.globalAlpha=pose.subtitleAlpha;g.font='500 27px '+family;g.fillStyle='#f6d293';g.fillText(title.subtitle||p.artist,0,55);g.restore();
   }else{
"""+original+'\n   }'
        s=s[:a]+new+s[b:]
        s=s.replace('return {loadMedia,draw,lyrics,','return {loadMedia,draw,titleMotion,lyrics,')
        write(path,s)
    beats=json.loads((OUT/'beat-map.json').read_text(encoding='utf-8'))['beats']
    accents=[]
    for lo,hi in [(2.8,4.1),(5.7,6.8)]:
        choices=[b for b in beats if lo<=b['time']<=hi and b['refined']]
        hit=max(choices,key=lambda b:b['strength']);accents.append(dict(time=hit['time'],strength=hit['strength']))
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricTitle'].update(motion='beat-spring',accents=accents,beatTilt=False,titleMotion='damped entrance, two actual accent impulses, natural return')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    old='const start=0,duration=full?project.duration:32,fps=60,frames=Math.ceil(duration*fps);'
    new="const variant=process.argv.includes('--title')?'title':process.argv.includes('--timing')?'timing':'main';\nconst start=variant==='timing'?25:0,duration=full?project.duration:variant==='title'?9:variant==='timing'?7:32,fps=60,frames=Math.ceil(duration*fps);"
    if old in s:s=s.replace(old,new)
    s=s.replace("'original-'+name+'.jpg'", "'original-'+variant+'-'+name+'.jpg'")
    s=s.replace("save('original-animation-qa.json'", "save('original-'+variant+'-animation-qa.json'")
    s=s.replace("'tet-nay-co-nhau-original-preview.h264'", "'tet-nay-co-nhau-original-'+variant+'-preview.h264'")
    s=s.replace("'Tet Nay Co Nhau - Original Preview 1080p60.mp4'", "variant==='title'?'Tet Nay Co Nhau - Beat Title Preview.mp4':variant==='timing'?'Tet Nay Co Nhau - Tieng Timing Preview.mp4':'Tet Nay Co Nhau - Original Preview 1080p60.mp4'")
    s=s.replace('overlapSamples,maxOverlapFraction,overlapExamples,songTitle:', 'titleAccents:p.lyricTitle.accents,titleMotion:p.lyricTitle.motion,overlapSamples,maxOverlapFraction,overlapExamples,songTitle:')
    write(path,s)
    for name in ['battlefield-scene.js','tools/render_tet_original.cjs','tools/drive_title_with_beats.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
    print('TITLE ACCENTS',accents,flush=True)
if __name__=='__main__':main()
