"""Use one fixed font size for every horizontal sung line, including overflowing lines."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        for cue in p['lyrics']:
            if cue['performance']=='sung':cue['scrollFontSize']=118
        p['lyricPerformance'].update(sungFontSize=118,longPhraseFontSize=118,mediumPhraseFontSize=118,preserveFontSize=True,uniformSungFontSize=True,scrollReadAhead=False)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'lyric-scroll.js';s=path.read_text(encoding='utf-8')
    s=s.replace('size=Number(cue.scrollFontSize)||118,','size=Number(p.lyricPerformance?.sungFontSize)||118,')
    s=s.replace("const plan={key,kind:'scroll',canvas,", "const plan={key,kind:'scroll',size,canvas,")
    write(path,s)
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace("if(a.y!==435||c.y!==435||plan.scale!==1)throw Error('Sung font shrinks or line drifts vertically');", "if(a.y!==435||c.y!==435||plan.scale!==1||plan.size!==118)throw Error('Sung font size is not fixed');")
    write(path,s)
    for name in ['lyric-scroll.js','tools/render_tet_original.cjs','tools/fix_uniform_scroll_size.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
