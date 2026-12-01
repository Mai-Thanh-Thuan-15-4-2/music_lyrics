"""Keep the few longest clauses readable without restoring rapid short fragments."""
from pathlib import Path
import copy,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def main():
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'));result=[];newid=max(c['id'] for c in p['lyrics'])+1
        for c in p['lyrics']:
            if c['performance']!='sung' or len(c['text'])<=32:result.append(c);continue
            n=len(c['words']);split=max(3,n//2)
            for a,b in [(0,split),(split,n)]:
                q=copy.deepcopy(c);q['words']=q['words'][a:b];q['text']=' '.join(w['word'] for w in q['words']);q['start']=q['words'][0]['start'];q['end']=min(q['words'][-1]['end']+.025,c['words'][b]['start'] if b<n else c['end'])
                if a:q['id']=newid;newid+=1
                result.append(q)
        p['lyrics']=result
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',check=True)
if __name__=='__main__':main()
