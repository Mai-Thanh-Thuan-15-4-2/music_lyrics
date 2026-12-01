"""Replace karaoke color wipes with neutral active-word brightness and dimmed past words."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    a=s.index(' function colorArt(');b=s.index(' function flowerPose(',a)
    s=s[:a]+r''' function wordBrightness(word,t){
  if(t<word.mark.start)return .65;
  if(t<word.mark.end)return .65+.35*smooth((t-word.mark.start)/Math.min(.07,(word.mark.end-word.mark.start)*.22));
  return 1-.65*smooth((t-word.mark.end)/.12);
 }
 function colorArt(plan,t){
  const q=plan.q;if(!plan.ink){plan.ink=document.createElement('canvas');plan.ink.width=q.canvas.width;plan.ink.height=q.canvas.height;}
  const g=plan.ink.getContext('2d');g.clearRect(0,0,q.canvas.width,q.canvas.height);
  for(const word of q.words){
   const scale=wordScale(word,t),texture=word.whiteWord;g.save();g.globalAlpha=wordBrightness(word,t);g.translate(word.left+word.advance/2,word.wordCenterY);g.scale(scale,scale);g.drawImage(texture,-32-word.advance/2,-texture.height/2);g.restore();
  }
  return plan.ink;
 }
'''+s[b:]
    s=s.replace('pose,wordProgress,wordScale,flowerPose,draw};','pose,wordProgress,wordScale,wordBrightness,flowerPose,draw};');write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        cfg=p['lyricPerformance']['fallingPhrase'];cfg['karaoke'].update(base='#ffffff',sung='#ffffff',gradient=False,retainSungColor=False,colorName='neutral white',mode='active-word enlargement and brightness; dim past words',upcomingOpacity=.65,activeOpacity=1,pastOpacity=.35)
        cfg['colorMode']='neutral white; no karaoke color fill'
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    old="   if(FallingLyrics.wordProgress(word,word.mark.start-.01)!==0||FallingLyrics.wordProgress(word,word.mark.end+.11)!==1)throw Error('Word coloring misses vocal boundaries');const mid=FallingLyrics.wordProgress(word,(word.mark.start+word.mark.end)/2);if(mid<=0||mid>=1)throw Error('Word color does not sweep progressively');"
    new="   const mid=(word.mark.start+word.mark.end)/2,activeBrightness=FallingLyrics.wordBrightness(word,mid),pastBrightness=FallingLyrics.wordBrightness(word,word.mark.end+.13),upcomingBrightness=FallingLyrics.wordBrightness(word,word.mark.start-.01);if(activeBrightness<.99||pastBrightness>=upcomingBrightness||pastBrightness>.36)throw Error('Active word does not brighten or past words do not dim');"
    if old not in s and new not in s:raise ValueError('Word QA changed')
    s=s.replace(old,new).replace('translucent white/jade word wipe and subtle enlargement','neutral white; active word grows and brightens; sung words dim')
    s=s.replace('Tet Nay Co Nhau - Mixed Line Jade Preview.mp4','Tet Nay Co Nhau - Neutral Word Focus Preview.mp4').replace('Tet Nay Co Nhau - Natural Jade Lyrics Preview.mp4','Tet Nay Co Nhau - Neutral Lyrics Preview.mp4')
    write(path,s)
    path=ROOT/'tools/README.md';s=path.read_text(encoding='utf-8');a=s.find('- The Training Season progressive wipe');b=s.find('\n',a)
    if a>=0:s=s[:a]+'- White lyrics only: active words enlarge gently and brighten; upcoming words stay at 65% opacity, completed words dim to 35%. No color wipe or gradient on sung text.'+s[b:]
    write(path,s)
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/neutral_word_focus.py','tools/README.md']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
