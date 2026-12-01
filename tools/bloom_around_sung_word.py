"""Replace the travelling flower with fixed-position blooms around each vocal word."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    a=s.index(' function flowerPose(');b=s.index(' function flower(g,a){',a)
    s=s[:a]+r''' function flowerPose(plan,cue,t){
  const result=[];if(t<cue.start||t>=cue.end)return result;
  for(const [index,word] of plan.q.words.entries()){
   if(t<word.mark.start||t>=word.mark.end+.10)continue;
   const left=word.left-plan.q.cx,right=left+word.advance,top=word.top,bottom=plan.q.baseline+10,center=(left+right)/2;
   const anchors=[{x:left-10,y:top+14,radius:11},{x:center,y:top-14,radius:13},{x:right+10,y:top+22,radius:10}];
   if(word.advance>125)anchors.push({x:right-13,y:bottom+3,radius:9});
   for(let k=0;k<anchors.length;k++){
    const age=t-word.mark.start-k*.025;if(age<=0)continue;
    const open=smooth(age/.18),alpha=smooth(age/.06)*(1-smooth((t-word.mark.end)/.10));if(alpha<.002)continue;
    const a=anchors[k];result.push({...a,radius:a.radius*open,angle:((index*11+k*7)%17)*.20,alpha,word:word.mark.word,wordIndex:index});
   }
  }
  return result;
 }
'''+s[b:]
    s=s.replace('const bloom=flowerPose(plan,cue,t);if(bloom)flower(g,bloom);', 'for(const bloom of flowerPose(plan,cue,t))flower(g,bloom);')
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['fallingPhrase'].update(flowerCount='3-4 per sung word',flowerFollows='disabled',flowerEffect='petals bloom around fixed word anchors',flowerOpenSeconds=.18,flowerTravel=False)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    a=s.index('   const word=plan.q.words[i],t=');b=s.index('   if(LyricWheel.sungState',a)
    s=s[:a]+r'''   const word=plan.q.words[i],dt=Math.min(.09,(word.mark.end-word.mark.start)*.45),t=word.mark.start+dt,blooms=FallingLyrics.flowerPose(plan,cue,t).filter(b=>b.wordIndex===i);
   if(!blooms.length||blooms.length>4)throw Error('Word blooms are missing');
   const later=FallingLyrics.flowerPose(plan,cue,Math.min(word.mark.end-.001,t+.03));
   for(const bloom of blooms){const same=later.find(b=>b.wordIndex===i&&Math.abs(b.x-bloom.x)<1e-8&&Math.abs(b.y-bloom.y)<1e-8);if(!same)throw Error('Bloom moves instead of opening in place');}
'''+s[b:]
    s=s.replace('if(FallingLyrics.flowerPose(plan,cue,cue.start-.01)||FallingLyrics.flowerPose(plan,cue,cue.end+.01))', 'if(FallingLyrics.flowerPose(plan,cue,cue.start-.01).length||FallingLyrics.flowerPose(plan,cue,cue.end+.01).length)')
    s=s.replace('single flower; no text overlap','fixed flowers bloom around sung words; no text overlap')
    s=s.replace('Tet Nay Co Nhau - Rhythmic Falling Flower Preview.mp4','Tet Nay Co Nhau - Word Bloom Preview.mp4')
    s=s.replace("['flower-next',19.0]", "['word-bloom',19.24],['flower-next',19.0]")
    write(path,s)
    path=ROOT/'tools/README.md';body=path.read_text(encoding='utf-8').replace('A single mai flower travels across the vocal word centers.', 'Three to four mai blossoms open at fixed positions around each sung word; no travelling or hopping flower.').replace('Oswald 104px retained.','Oswald 96px retained; meaningful phrases and one-beat entry.');write(path,body)
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/bloom_around_sung_word.py','tools/README.md']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
