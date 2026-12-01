"""Preserve chosen font sizes and scroll overflowing complete clauses instead of shrinking."""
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
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        for cue in p['lyrics']:
            if cue['performance']=='sung':
                cue['scrollFontSize']=118 if cue['sourceRow']==1 else 96 if len(cue['words'])>=7 else 106 if len(cue['words'])>=6 else 118
        p['lyricPerformance'].update(preserveFontSize=True,overflowBehavior='scroll-long-lines-through-frame',scrollReadAhead=False)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'lyric-scroll.js';s=path.read_text(encoding='utf-8')
    s=rep(s,"+'|'+cue.scrollDirection+'|'+JSON.stringify(p.lyricPerformance)","+'|'+cue.scrollDirection+'|'+cue.scrollFontSize+'|'+JSON.stringify(p.lyricPerformance)")
    s=rep(s,'size=cue.words.length>=7?96:cue.words.length>=6?106:118,','size=Number(cue.scrollFontSize)||118,')
    s=rep(s,'const scale=Math.min(1,1280/Math.max(1,measure.width)),travel=Math.min(700,Math.max(240,1600-measure.width*scale-100)),', 'const scale=1,travel=measure.width>1500?measure.width-1500+240:Math.min(700,Math.max(240,1500-measure.width)),')
    write(path,s)
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=rep(s,"if(a.y!==435||c.y!==435||plan.scale*plan.canvas.width>1320)throw Error('Sung line clips or drifts vertically');", "if(a.y!==435||c.y!==435||plan.scale!==1)throw Error('Sung font shrinks or line drifts vertically');")
    write(path,s)
    for name in ['lyric-scroll.js','tools/render_tet_original.cjs','tools/preserve_scroll_font_size.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
