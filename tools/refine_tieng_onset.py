"""Apply the user's listening correction to the first word of the fireworks lyric."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def main():
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        cue=next(c for c in p['lyrics'] if c.get('sourceRow')==4 and c['text'].startswith('Ti\u1ebfng'))
        word=cue['words'][0];old=word['start'];word.update(start=28.319,timingSource='user listening correction: delay Tieng by 200ms');cue['start']=word['start']
        if word['start']>=word['end']:raise ValueError('Correction exceeds next word')
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=json.dumps(p,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',check=True)
        print(path.name,old,'->',word['start'],flush=True)
if __name__=='__main__':main()
