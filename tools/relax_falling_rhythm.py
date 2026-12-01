"""Restore meaningful longer sung phrases and budget motion in musical beats."""
from pathlib import Path
import copy,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    template=json.loads((ROOT/'exports/tet-nay-co-nhau-air-remix/project.json').read_text(encoding='utf-8'));counts={}
    for c in template['lyrics']:counts.setdefault(c['sourceRow'],[]).append(len(c['words']))
    for row,seq in list(counts.items()):
        if row==2:continue
        if len(seq)>=3:counts[row]=seq[:-2]+[sum(seq[-2:])]
        elif len(seq)==2 and seq[-1]<=2:counts[row]=[sum(seq)]
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        groups=[]
        for cue in p['lyrics']:
            if not groups or groups[-1][0]['sourceRow']!=cue['sourceRow']:groups.append([])
            groups[-1].append(cue)
        result=[];identifier=max(c['id'] for c in p['lyrics'])+1
        for group in groups:
            row=group[0]['sourceRow']
            if group[0]['performance']=='rap':result+=group;continue
            base=row-25 if row>=34 else row;words=[copy.deepcopy(w) for c in group for w in c['words']];parts=counts.get(base,[len(words)])
            if sum(parts)!=len(words):raise ValueError('Phrase template mismatch '+str(row))
            cursor=0
            for n in parts:
                cue=copy.deepcopy(group[0]);seq=words[cursor:cursor+n];cursor+=n;cue.update(id=identifier,words=seq,text=' '.join(w['word'] for w in seq),start=seq[0]['start'],end=round(min(seq[-1]['end']+.025,words[cursor]['start'] if cursor<len(words) else group[-1]['end']),3));identifier+=1
                if n==1 and seq[0]['word'].lower()=='alooo':cue.update(emphasis='microphone-call')
                else:cue.pop('emphasis',None);cue.pop('wheelSpecial',None)
                result.append(cue)
        p['lyrics']=result;p['lyricPerformance']['fallingPhrase'].update(fontSize=96,rhythm='one beat entry, held phrase, three-quarter beat exit',visibleStart='vocal onset',sentenceGrouping='meaningful clauses',entryBeatCount=1,exitBeatCount=.75)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n');print(path.name,'phrases',sum(c['performance']=='sung' for c in result),flush=True)
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    old="const q=LyricWheel.layout(g,cue,p,fallback),key="
    new="const styled={...p,lyricPerformance:{...p.lyricPerformance,wheel:{...p.lyricPerformance.wheel,fontSize:96}}},q=LyricWheel.layout(g,cue,styled,fallback),key="
    if old in s:s=s.replace(old,new)
    s=s.replace('const entry=Math.min(.27,duration*.24),exitDuration=Math.min(.22,duration*.24),exitStart=visibleEnd-exitDuration;', 'const beat=60/(p.battlefieldLyrics?.balanceBpm||130),entry=Math.min(beat,duration*.28),exitDuration=Math.min(beat*.75,duration*.24),exitStart=visibleEnd-exitDuration;')
    s=s.replace('drop=1-Math.pow(1-entry,3)', 'drop=smooth(entry)')
    s=s.replace('y:-130+565*drop+exit*590', 'y:285+150*drop+exit*590')
    write(path,s)
    path=ROOT/'lyric-wheel.js';s=path.read_text(encoding='utf-8').replace('const size=104,family=', 'const size=Number(p.lyricPerformance?.wheel?.fontSize)||104,family=');write(path,s)
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8').replace('plan.q.size!==104','plan.q.size!==96').replace('plan.q.canvas.width>1450','plan.q.canvas.width>1580').replace('start.y>=0','start.y>=center.y')
    s=s.replace('Tet Nay Co Nhau - Clean Falling Flower Preview.mp4','Tet Nay Co Nhau - Rhythmic Falling Flower Preview.mp4')
    s=s.replace('exclusive phrase slots; adaptive quick drop and downward exit; single travelling flower; no sung text overlap','longer meaningful phrases; one-beat gentle drop, reading hold, down exit; single flower; no text overlap')
    write(path,s)
    for name in ['falling-lyrics.js','lyric-wheel.js','tools/render_tet_falling.cjs','tools/relax_falling_rhythm.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
