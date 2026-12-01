"""Apply stable two-context medium alignment to the two user-flagged original phrases."""
from pathlib import Path
import copy,json,statistics,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def save(path,obj):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',check=True)
def main():
    checks=json.loads((OUT/'opening-medium-forced-check.json').read_text(encoding='utf-8'))
    merged=[]
    for check in checks:
        raw=check['words'];seq=copy.deepcopy(raw[:16]);echo=copy.deepcopy(raw[16]);echo.update(word='echo',end=raw[17]['end']);seq.append(echo);seq+=copy.deepcopy(raw[18:]);merged.append(seq)
    if any(len(seq)!=20 for seq in merged):raise ValueError('Opening merge count mismatch')
    p=json.loads((OUT/'project.json').read_text(encoding='utf-8'));targets=[w for c in p['lyrics'][:6] for w in c['words']]
    if len(targets)!=20:raise ValueError('Opening cue count mismatch')
    changes=[]
    for i in range(4,20):
        w=targets[i];observations=[r[i] for r in merged]
        starts=[r['start'] for r in observations]
        if max(starts)-min(starts)>.12:raise ValueError('Opening onset unstable: '+w['word'])
        before=w['start'];w['start']=round(statistics.median(starts),3);w['end']=round(statistics.median(r['end'] for r in observations),3)
        w['timingSource']='original-medium-known-text; median of two crop contexts; spoken echo merged'
        changes.append(dict(word=w['word'],oldStart=before,start=w['start'],contextSpread=round(max(starts)-min(starts),3)))
    for i,w in enumerate(targets[:-1]):w['end']=min(w['end'],targets[i+1]['start'])
    for i,c in enumerate(p['lyrics'][:6]):
        c['start']=c['words'][0]['start'];c['end']=round(min(c['words'][-1]['end']+.03,p['lyrics'][i+1]['start']),3)
    # Recompute in a second pass after every updated cue start is in place.
    for i,c in enumerate(p['lyrics'][:6]):c['end']=round(min(c['words'][-1]['end']+.03,p['lyrics'][i+1]['start']),3)
    p['sourceNotes']['openingRefinement']='opening-medium-forced-check.json'
    p['sourceNotes']['timingFixes']+=changes
    save(OUT/'opening-refinement-report.json',dict(changes=changes,method='two medium known-text crop contexts, merged echo syllables; original source already trimmed 3 seconds'))
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json']:save(path,p)
    print(json.dumps(changes,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
