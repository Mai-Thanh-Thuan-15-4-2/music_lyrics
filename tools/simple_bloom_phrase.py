"""Plain stable words, semantic rows, soft drop-in and a short downward dissolve."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    s=s.replace('exitDuration=.30','exitDuration=.50')
    a=s.index(' function wordScale(');b=s.index(' function flowerPose(',a)
    s=s[:a]+r''' function wordScale(word,t){return 1;}
 function wordBrightness(word,t){return 1;}
 function colorArt(plan,t){return plan.q.canvas;}
'''+s[b:]
    s=s.replace('y:285+150*drop+exit*590','y:285+150*drop+exit*110')
    s=s.replace("t<c.end+.50", "t<c.end+.75")
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        cfg=p['lyricPerformance']['fallingPhrase'];cfg.update(exitSeconds=.50,exitDistance=110,exitEffect='short downward drift and smooth dissolve',wordEffect='fixed size and uniform white; only flowers mark vocal words',lineBreakPolicy='one semantic clause per row; short sentences stay on one row')
        cfg['karaoke'].update(base='#ffffff',sung='#ffffff',gradient=False,activeWordScale=1,upcomingOpacity=1,activeOpacity=1,pastOpacity=1,mode='disabled')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('end.y<900','Math.abs(end.y-545)>1e-5').replace('t>cue.end+.50','t>cue.end+.75')
    a=s.index('   const mid=(word.mark.start+word.mark.end)/2,activeBrightness=');b=s.index('   sungWordsChecked++;',a)
    s=s[:a]+r'''   for(const t of [word.mark.start-.01,(word.mark.start+word.mark.end)/2,word.mark.end+.13])if(FallingLyrics.wordScale(word,t)!==1||FallingLyrics.wordBrightness(word,t)!==1)throw Error('Word still scales or dims');
'''+s[b:]
    s=s.replace('neutral white; active word grows and brightens; sung words dim','stable white words; only timed flowers mark vocals')
    s=s.replace('holds past final word; no text overlap','holds final word; short downward dissolve; no text overlap')
    s=s.replace('Tet Nay Co Nhau - Final Word Hold Preview.mp4','Tet Nay Co Nhau - Simple Bloom Exit Preview.mp4').replace('Tet Nay Co Nhau - Neutral Lyrics Preview.mp4','Tet Nay Co Nhau - Simple Bloom Intro Preview.mp4')
    write(path,s)
    path=ROOT/'tools/README.md';s=path.read_text(encoding='utf-8')
    a=s.find('- White lyrics only:');b=s.find('\n',a)
    if a>=0:s=s[:a]+'- Plain white words stay the same size and brightness throughout singing. Only small flowers bloom around the vocal word. After the final word, the entire phrase drifts down 110px and dissolves over 500ms.'+s[b:]
    s=s.replace('exits down over 300ms','drifts down and dissolves over 500ms');write(path,s)
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/simple_bloom_phrase.py','tools/README.md']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
