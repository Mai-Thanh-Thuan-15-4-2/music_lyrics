"""Select the shared feasible velocity from the measured original-song geometry."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    report=json.loads((OUT/'constant-speed-range.json').read_text(encoding='utf-8'));speed=report['suggestedSpeed']
    if not report['minimum']<=speed<=report['maximum']:raise ValueError('No common readable velocity')
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['scrollPixelsPerSecond']=speed
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'lyric-scroll.js';s=path.read_text(encoding='utf-8').replace('scrollPixelsPerSecond)||220','scrollPixelsPerSecond)||'+str(speed));write(path,s)
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8').replace('plan.speed!==220','plan.speed!==Number(p.lyricPerformance.scrollPixelsPerSecond)').replace('/(duration*.25)+220','/(duration*.25)+plan.speed').replace('at 220px per second','at '+str(speed)+'px per second')
    s=s.replace('scrollCueCount,aloCueCount,bounceWordCount,titleAccents:', 'scrollCueCount,aloCueCount,bounceWordCount,scrollPixelsPerSecond:p.lyricPerformance.scrollPixelsPerSecond,titleAccents:');write(path,s)
    path=ROOT/'tools/README.md';write(path,path.read_text(encoding='utf-8').replace('fixed 220px','fixed '+str(speed)+'px'))
    print('COMMON SPEED',speed,'px/s; feasible range',report['minimum'],report['maximum'],flush=True)
if __name__=='__main__':main()
