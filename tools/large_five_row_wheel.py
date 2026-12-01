"""Short meaningful lyric chunks, larger type, five wheel rows, no flowers."""
from pathlib import Path
import copy,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
OVERRIDES={(7,0):[4,2],(8,0):[4,2],(8,1):[3,3,2],(9,1):[2,4],(10,0):[2,3],(10,1):[2,4],(17,0):[4,2],(18,1):[4,2],(29,0):[4,2],(29,1):[2,4],(31,0):[4,2],(31,1):[2,4],(32,1):[4,3]}
def main():
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        result=[];next_id=max(c['id'] for c in p['lyrics'])+1;ordinals={}
        for cue in p['lyrics']:
            row=cue['sourceRow'];ordinal=ordinals.get(row,0);ordinals[row]=ordinal+1
            if cue['performance']!='sung' or len(cue['words'])<=4:result.append(cue);continue
            base=row-16 if 21<=row<=28 else row-25 if 34<=row<=37 else row
            n=len(cue['words']);counts=OVERRIDES.get((base,ordinal))
            if not counts:
                counts={5:[3,2],6:[3,3],7:[3,4],8:[4,4],9:[3,3,3]}.get(n)
            if not counts or sum(counts)!=n:raise ValueError('Unexpected phrase length: '+cue['text'])
            pos=0
            for i,count in enumerate(counts):
                part=copy.deepcopy(cue);part['words']=copy.deepcopy(cue['words'][pos:pos+count]);pos+=count
                part['text']=' '.join(w['word'] for w in part['words']);part['start']=part['words'][0]['start']
                following=cue['words'][pos]['start'] if pos<n else cue['end'];part['end']=round(min(following,part['words'][-1]['end']+.025),3)
                if i:part['id']=next_id;next_id+=1
                result.append(part)
        p['lyrics']=result;p['lyricPerformance'].update(sungFontSize=104,wheel=dict(fontSize=104,rowHeight=138,visibleRows=5,direction='top-to-bottom',transitionSeconds=.60,sharedBaseline=True,shortPhrases=True))
        p['lyricPerformance']['wordFlowers']['enabled']=False;p['lyricPerformance']['wordBounce']['enabled']=False
        p['sourceNotes']['wheelPhrases']='Short sung chunks of two to four words. Original word times, ALOOO and rap cues retained. No flowers.'
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
        print(path.name,'cues',len(result),'sung',sum(c['performance']=='sung' for c in result),flush=True)
    path=ROOT/'lyric-wheel.js';s=path.read_text(encoding='utf-8')
    s=s.replace('const size=76,','const size=104,').replace("g.font='700 76px '","g.font='700 104px '")
    s=s.replace('*.44);','*.60);').replace('1.45-Math.abs(distance)','2.45-Math.abs(distance)').replace('focus=.20+.80*Math.exp(-4*distance*distance)','focus=.12+.88*Math.exp(-1.8*distance*distance)').replace('distance*130','distance*138').replace('Math.cos(distance*.32)','Math.cos(distance*.26)').replace('Math.abs(a.distance)>=1.45','Math.abs(a.distance)>=2.45').replace('Math.abs(a.distance)<1.45','Math.abs(a.distance)<2.45')
    s=s.replace("    if(Math.abs(a.distance)<.65)LyricScroll.blossoms(g,plan,t);g.restore();",'    g.restore();')
    write(path,s)
    path=ROOT/'tools/render_tet_wheel.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('plan.size!==76','plan.size!==104').replace('plan.baseline!==76*.42','plan.baseline!==104*.42')
    old="for(const word of plan.words){if(LyricScroll.bloomState(plan,word,plan.words.indexOf(word),word.mark.start+.10).length<2)throw Error('Mai cue missing');flowerWordCount++;}"
    new="if(cue.words.length>4)throw Error('Wheel phrase is still too long');for(const word of plan.words){if(LyricScroll.bloomState(plan,word,plan.words.indexOf(word),word.mark.start+.10).length)throw Error('Flowers are still enabled');flowerWordCount++;}"
    if old not in s and new not in s:raise ValueError('Wheel QA hook changed')
    s=s.replace(old,new).replace('Math.abs(a.distance)<1.45','Math.abs(a.distance)<2.45').replace('rows.length>3','rows.length>5')
    s=s.replace('calm top-to-bottom iPhone picker wheel; three aligned rows; fixed center; unchanged ALOOO and rap','five-row downward lyric wheel; 104px short phrases; no flowers; unchanged ALOOO and rap')
    s=s.replace('flowerWordCount','sungWordsChecked').replace('Tet Nay Co Nhau - Lyric Wheel Preview.mp4','Tet Nay Co Nhau - Large Five Row Wheel Preview.mp4')
    write(path,s)
    # Export the updated short subtitle cues, without reprocessing unchanged audio.
    p=json.loads((OUT/'project.json').read_text(encoding='utf-8'))
    def stamp(t,kind):
        n=round(t*(100 if kind=='lrc' else 1000));return f'[{n//6000:02}:{n//100%60:02}.{n%100:02}]' if kind=='lrc' else f'{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02},{n%1000:03}'
    write(OUT/'lyrics.lrc','[ti:'+p['songTitle']+']\n[ar:'+p['artist']+']\n'+'\n'.join(stamp(c['start'],'lrc')+c['text'] for c in p['lyrics'])+'\n')
    write(OUT/'lyrics.srt','\n\n'.join(str(i+1)+'\n'+stamp(c['start'],'srt')+' --> '+stamp(c['end'],'srt')+'\n'+c['text'] for i,c in enumerate(p['lyrics']))+'\n')
    for name in ['lyric-wheel.js','tools/render_tet_wheel.cjs','tools/large_five_row_wheel.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
