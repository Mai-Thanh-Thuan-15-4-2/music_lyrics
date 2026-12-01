"""Build the original-source project while preserving the accepted lyric effects."""
from pathlib import Path
import argparse,copy,datetime,json,subprocess,sys,unicodedata,difflib
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True,stdout=subprocess.DEVNULL)
def save(path,obj):write(path,json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def norm(s):return ''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('\u0111','d').replace('alooo','alo')) if c.isalnum())
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--activate',action='store_true');args=parser.parse_args()
    if args.activate:
        p=json.loads((OUT/'project.json').read_text(encoding='utf-8'))
        active=ROOT/'.studio_cache/workspace_state.json'
        previous=json.loads(active.read_text(encoding='utf-8'))
        if previous.get('youtubeId')!='XTkFb0ZXpp8':save(ROOT/'.studio_cache/backups'/('workspace-before-original-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'.json'),previous)
        save(ROOT/'exports/tet-nay-co-nhau-original.json',p);save(active,p);print('ACTIVATED ORIGINAL',flush=True);return
    p=json.loads((ROOT/'exports/tet-nay-co-nhau-air-remix/project.json').read_text(encoding='utf-8'))
    rows=json.loads((OUT/'alignment-rows.json').read_text(encoding='utf-8'))
    if len(rows)!=37:raise ValueError('Original source alignment is not complete')
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(OUT/'audio.m4a')]).decode().strip())
    fixes=[]
    for row in rows:
        for w,c in zip(row['words'],row['captionWords']):
            cap=c['caption']
            # Bound silence captured by attention before a long opening syllable.
            if w['end']-w['start']>.65 and cap and w['start']+.08<cap['start']<w['end']-.04 and difflib.SequenceMatcher(None,norm(w['word']),norm(cap['word'])).ratio()>=.45:
                fixes.append(dict(row=row['id'],word=w['word'],old=w['start'],start=cap['start'],reason='long first syllable bounded by source-caption onset'))
                w['start']=cap['start'];w['timingSource']+='; silence bound cross-checked with original captions'
    flat=[w for row in rows for w in row['words']]
    for i in range(1,len(flat)):
        if flat[i]['start']<=flat[i-1]['start']:
            lo=flat[i-1]['start'];j=i
            while j<len(flat) and flat[j]['start']<=lo:j+=1
            hi=flat[j]['start'] if j<len(flat) else min(duration,lo+.15*(j-i+1))
            for k in range(i,j):
                before=flat[k]['start'];flat[k]['start']=round(lo+(hi-lo)*(k-i+1)/(j-i+1),3)
                fixes.append(dict(word=flat[k]['word'],old=before,start=flat[k]['start'],reason='ordered syllable recovery between adjacent audio anchors'))
    for i,w in enumerate(flat):
        nxt=flat[i+1]['start'] if i+1<len(flat) else duration
        w['end']=round(min(nxt,duration,max(w['end'],w['start']+.04)),3)
        if w['end']<=w['start']:raise ValueError('Collapsed aligned word: '+str(w))
    templates={}
    for cue in p['lyrics']:templates.setdefault(cue['sourceRow'],[]).append(cue)
    cues=[]
    for row in rows:
        number=row['id'];source=number if number<=32 else number-25 if number>=34 else None
        parts=copy.deepcopy(templates[source]) if source else [dict(text=row['text'],mode='soft')]
        cursor=0
        for c in parts:
            c['text']=c['text'].replace('th\u1eef','th\u1eed')
            tokens=c['text'].split();seq=copy.deepcopy(row['words'][cursor:cursor+len(tokens)]);cursor+=len(tokens)
            if len(seq)!=len(tokens):raise ValueError('Cue/word mismatch')
            for w,token in zip(seq,tokens):
                if norm(w['word'])!=norm(token):raise ValueError('Unexpected display text: '+str((w,token)))
                w['word']=token
            c.update(id=len(cues)+1,sourceRow=number,words=seq,start=seq[0]['start'],end=seq[-1]['end']);cues.append(c)
        if cursor!=len(row['words']):raise ValueError('Unconsumed words in source row '+str(number))
    for i,c in enumerate(cues):
        c['end']=round(min(c['end']+.03,cues[i+1]['start'] if i+1<len(cues) else duration),3)
    p.update(songTitle=p['songTitle'].replace(' (AIR Remix)',''),youtubeId='XTkFb0ZXpp8',youtubeUrl='https://youtu.be/XTkFb0ZXpp8',_ytUrl='https://youtu.be/XTkFb0ZXpp8',duration=duration,lyrics=cues,audioUrl='/exports/tet-nay-co-nhau-original/audio.m4a',audioFile='audio.m4a',backgroundUrl='/exports/tet-nay-co-nhau-original/background.png',backgroundFile='background.png')
    p['media'].update(audio=p['audioUrl'],background=p['backgroundUrl'])
    p['instrumentalWaves']['audioDataUrl']='/exports/tet-nay-co-nhau-original/instrumental-waves-audio.json'
    beat=json.loads((OUT/'beat-map.json').read_text(encoding='utf-8'))
    p['battlefieldLyrics'].update(balanceBeatTimes=[b['time'] for b in beat['beats']],balanceBpm=beat['bpm'])
    p['lyricTitle'].update(start=.12,end=8.2,motion='soft-rise',subtitle='PINKY VANH \u00d7 HOA V\u0168 \u00b7 B\u1ea2N G\u1ed0C')
    p['sourceTrimSeconds']=3
    p['timingStatus']='Aligned directly to the original recording after an accurate 3-second trim; source-caption onset bounds and spoken e-co merge checked. Full manual listening review pending.'
    p['sourceNotes']=dict(youtube='https://youtu.be/XTkFb0ZXpp8',trimSeconds=3,lyrics='User supplied, corrected thu spelling; original-source repeated final chorus and echo added from repeated lyrics.',effects='Preserved accepted read-ahead sentence, growing word flight, ink-shatter and large confetti.',alignment='alignment-rows.json',timingFixes=fixes,originalRecording=True)
    save(OUT/'project.json',p);save(ROOT/'exports/tet-nay-co-nhau-original.json',p)
    info=json.loads((ROOT/'.studio_cache/XTkFb0ZXpp8.info.json').read_text(encoding='utf-8'))
    save(OUT/'source.json',dict(title=info['title'],channel=info['channel'],channelUrl=info['channel_url'],youtubeUrl=p['youtubeUrl'],trimSeconds=3,duration=duration))
    save(OUT/'alignment-qa.json',dict(lines=len(rows),cues=len(cues),words=len(flat),duration=duration,sourceTrimSeconds=3,fixes=fixes,manualListeningReview=False))
    def stamp(t,kind):
        n=round(t*(100 if kind=='lrc' else 1000));return f'[{n//6000:02}:{n//100%60:02}.{n%100:02}]' if kind=='lrc' else f'{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02},{n%1000:03}'
    write(OUT/'lyrics.lrc','[ti:'+p['songTitle']+']\n[ar:'+p['artist']+']\n'+'\n'.join(stamp(c['start'],'lrc')+c['text'] for c in cues)+'\n')
    write(OUT/'lyrics.srt','\n\n'.join(str(i+1)+'\n'+stamp(c['start'],'srt')+' --> '+stamp(c['end'],'srt')+'\n'+c['text'] for i,c in enumerate(cues))+'\n')
    print('BUILT',len(cues),len(flat),duration,json.dumps(fixes,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
