"""Remove sung read-ahead captions and keep complete sung clauses on one fitted line."""
from pathlib import Path
import copy,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        groups=[]
        for cue in p['lyrics']:
            if not groups or groups[-1][0].get('sourceRow')!=cue.get('sourceRow'):groups.append([])
            groups[-1].append(cue)
        merged=[];changes=[]
        for group in groups:
            if any(c['performance'] in ['rap','alo'] for c in group):merged+=group;continue
            if len(group)>=3:head,tail=group[:-2],group[-2:]
            elif len(group)==2 and len(group[-1]['words'])<=2:head,tail=[],group
            else:merged+=group;continue
            combined=copy.deepcopy(tail[0]);combined.update(text=' '.join(c['text'] for c in tail),words=[copy.deepcopy(w) for c in tail for w in c['words']],end=tail[-1]['end'])
            changes.append(dict(sourceRow=combined['sourceRow'],oldCueIds=[c['id'] for c in tail],text=combined['text']))
            merged+=head+[combined]
        sungIndex=0
        for cue in merged:
            if cue['performance']=='sung':cue['scrollDirection']='right' if sungIndex%2==0 else 'left';sungIndex+=1
        p['lyrics']=merged;p['lyricPerformance'].update(scrollReadAhead=False,longPhraseFontSize=96,longPhraseMinWords=7,mediumPhraseFontSize=106,phraseLayout='complete clauses on a single fitted horizontal line')
        p['sourceNotes']['scrollPhraseLayout']='Complete trailing sung clauses combined; no small sung read-ahead line. Rap cues and their IDs preserved.'
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
        print(path.name,'cues',len(merged),'sung',sungIndex,'merged',json.dumps(changes,ensure_ascii=False),flush=True)
    path=ROOT/'lyric-scroll.js';s=path.read_text(encoding='utf-8')
    old="const text=cue.text.toLocaleUpperCase('vi-VN'),size=118,family="
    new="const text=cue.text.toLocaleUpperCase('vi-VN'),size=cue.words.length>=7?96:cue.words.length>=6?106:118,family="
    if old in s:s=s.replace(old,new)
    a=s.find('   if(t>=plan.readStart&&t<cue.start-.06){')
    if a>=0:
        b=s.index('   if(t>=cue.start&&t<cue.end)',a);s=s[:a]+s[b:]
    write(path,s)
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace("const variant=process.argv.includes('--title')", "const variant=process.argv.includes('--phrases')?'phrases':process.argv.includes('--title')")
    s=s.replace("const start=variant==='timing'?25", "const start=variant==='phrases'?30:variant==='timing'?25")
    s=s.replace("duration=full?project.duration:variant==='title'?9", "duration=full?project.duration:variant==='phrases'?10:variant==='title'?9")
    s=s.replace('assert.equal(qa.cues,100);', 'assert.equal(qa.cues,project.lyrics.length);')
    s=s.replace('assert.equal(qa.scrollCueCount,84);', "assert.equal(qa.scrollCueCount,project.lyrics.filter(c=>c.performance==='sung').length);")
    s=s.replace("variant==='arc'?'Tet Nay Co Nhau - Alternating Scroll Preview.mp4'", "variant==='phrases'?'Tet Nay Co Nhau - Complete Phrases Preview.mp4':variant==='arc'?'Tet Nay Co Nhau - Alternating Scroll Preview.mp4'")
    s=s.replace("['scroll-right',17.8]", "['complete-inlaw-phrase',33.7],['complete-long-phrase',37.8],['scroll-right',17.8]")
    write(path,s)
    for name in ['lyric-scroll.js','tools/render_tet_original.cjs','tools/complete_scroll_phrases.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
