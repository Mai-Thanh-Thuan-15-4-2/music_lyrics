"""Use a single line whenever readable; only wrap longer clauses at a natural boundary."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    old="  if(tokens.length>=4){let best=Infinity;"
    new="  const fullWidth=g.measureText(tokens.join(' ')).width,needsWrap=fullWidth>1320;\n  if(needsWrap){let best=Infinity;"
    if old not in s and new not in s:raise ValueError('Line layout hook changed')
    s=s.replace(old,new)
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        cfg=p['lyricPerformance']['fallingPhrase'];cfg.update(lines='auto-one-or-two',singleLineMaxWidth=1320,lineBreakPolicy='single line for short phrases; natural semantic breaks for long phrases')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('let scrollCueCount=0,aloCueCount=0,sungWordsChecked=0;', 'let scrollCueCount=0,aloCueCount=0,sungWordsChecked=0;const lineLayouts=[];')
    anchor="  if(cue.emphasis==='microphone-call')aloCueCount++;scrollCueCount++;"
    extra="  lineLayouts.push({text:cue.text,lines:plan.q.lineCount});if(plan.q.lineCount<1||plan.q.lineCount>2)throw Error('Unexpected lyric line count');\n"+anchor
    if 'lineLayouts.push' not in s:
        if s.count(anchor)!=1:raise ValueError('QA hook changed')
        s=s.replace(anchor,extra)
    s=s.replace('scrollCueCount,aloCueCount,sungWordsChecked,','scrollCueCount,aloCueCount,sungWordsChecked,lineLayouts,')
    s=s.replace('two balanced lines; translucent white/jade', 'natural one-or-two-line layout; translucent white/jade')
    s=s.replace('Tet Nay Co Nhau - Jade Karaoke Preview.mp4','Tet Nay Co Nhau - Natural Jade Lyrics Preview.mp4')
    s=s.replace("['two-line-chorus',33.7]", "['two-line-chorus',33.7],['short-single-line',93.2],['single-line-microphone',22.8]")
    write(path,s)
    path=ROOT/'tools/README.md';s=path.read_text(encoding='utf-8').replace('one meaningful sentence in two centered lines', 'one meaningful sentence on one line when it fits, or two centered lines for longer lyrics')
    s=s.replace('- Selected row stays full-size. Adjacent rows shrink with distance; upper/lower rows wrap into the cylinder rims.\n','').replace('Singing has one flower and no orbiting fireworks.','Singing has small fixed blooms and no orbiting fireworks.').replace('- Current cues: 136; words: 434.', '- Current cues: 49; words: 434.')
    write(path,s)
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/natural_lyric_line_layout.py','tools/README.md']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
