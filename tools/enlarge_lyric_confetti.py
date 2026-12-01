"""Enlarge lyric confetti while preserving the ink-to-paper transition."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:80])
    return s.replace(old,new)
def main():
    path=ROOT/'lyric-confetti.js';s=path.read_text(encoding='utf-8')
    s=rep(s,'sourceY:source.y,glyph:true,','sourceY:source.y,glyph:true,paperScale:Number(p.lyricConfetti?.paperScale)||2,')
    s=rep(s,'  const r=piece.size,kind=', '  const paperGrowth=piece.glyph?1+((piece.paperScale||2)-1)*smooth(age/.10):1;\n  const r=piece.size*paperGrowth,kind=')
    s=rep(s,"g.lineWidth=1.7;g.lineCap='round';", "g.lineWidth=1.7*Math.sqrt(paperGrowth);g.lineCap='round';")
    write(path,s)
    folder=ROOT/'exports/tet-nay-co-nhau-air-remix'
    for path in [folder/'project.json',ROOT/'exports/tet-nay-co-nhau-air-remix.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='IzMzdTVk5O8':raise ValueError('Wrong active song')
        p['lyricConfetti'].update(paperScale=2,paperGrowthSeconds=.10)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_confetti.cjs';s=path.read_text(encoding='utf-8').replace('Growing Word Fireworks Preview','Large Confetti Fireworks Preview');write(path,s)
    for name in ['lyric-confetti.js','tools/render_tet_confetti.cjs','tools/enlarge_lyric_confetti.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
