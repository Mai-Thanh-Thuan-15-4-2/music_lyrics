"""One semantic lyric line at a time, then a real TelegramDust ink-particle exit."""
from pathlib import Path
import copy,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    template=json.loads((ROOT/'exports/tet-nay-co-nhau-air-remix/project.json').read_text(encoding='utf-8'));counts={}
    for cue in template['lyrics']:counts.setdefault(cue['sourceRow'],[]).append(len(cue['words']))
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        groups=[];newid=max(c['id'] for c in p['lyrics'])+1;result=[]
        for cue in p['lyrics']:
            if not groups or groups[-1][0]['sourceRow']!=cue['sourceRow']:groups.append([])
            groups[-1].append(cue)
        for group in groups:
            if group[0]['performance']=='rap':result+=group;continue
            words=[copy.deepcopy(w) for c in group for w in c['words']];row=group[0]['sourceRow'];base=row-25 if row>=34 else row;parts=list(counts.get(base,[len(words)]))
            if sum(parts)!=len(words):raise ValueError('Sentence template mismatch')
            # Keep a natural trailing clause together only when it is short enough.
            if row!=2 and len(parts)>=3:
                tail=' '.join(w['word'] for w in words[-sum(parts[-2:]):])
                if len(tail)<=30:parts=parts[:-2]+[sum(parts[-2:])]
            elif row!=2 and len(parts)==2 and parts[-1]<=2:
                if len(' '.join(w['word'] for w in words))<=30:parts=[len(words)]
            cursor=0
            for n in parts:
                seq=words[cursor:cursor+n];cursor+=n;c=copy.deepcopy(group[0]);c.update(id=newid,text=' '.join(w['word'] for w in seq),words=seq,start=seq[0]['start'],end=min(seq[-1]['end']+.025,words[cursor]['start'] if cursor<len(words) else group[-1]['end']));newid+=1
                c.pop('preferredLineBreak',None)
                if n==1 and seq[0]['word'].lower()=='alooo':c['emphasis']='microphone-call'
                else:c.pop('emphasis',None)
                result.append(c)
        p['lyrics']=result;p['lyricPerformance']['fallingPhrase'].update(lines=1,exitEffect='original TelegramDust ink particles',exitDistance=65,exitSeconds=.12,plainWhite=True,wordEffect='only flowers bloom on vocal words',lineBreakPolicy='one short semantic clause per display')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    a=s.index('    const last=c.words[c.words.length-1]');b=s.index('   }cached={key,map}',a)
    s=s[:a]+r'''    const last=c.words[c.words.length-1],visibleStart=Math.max(c.start,previousEnd+.012),beat=60/(p.battlefieldLyrics?.balanceBpm||130),entry=Math.min(beat,Math.max(.16,(c.end-c.start)*.22));
    const exitStart=Math.max(Math.max(c.end,last.end)+.06,visibleStart+entry+.18),exitDuration=.12,dustStart=exitStart+exitDuration,visibleEnd=dustStart+.255,tailEnd=dustStart+1.25;
    map.set(c,{visibleStart,visibleEnd,exitStart,exitDuration,dustStart,tailEnd,entry});previousEnd=visibleEnd;
'''+s[b:]
    a=s.index('  const fullWidth=');b=s.index('  const width=Math.ceil',a)
    s=s[:a]+"  const rows=[{start:0,end:tokens.length}],lineGap=130;\n"+s[b:]
    s=s.replace('const {entry,visibleStart,visibleEnd,exitStart,exitDuration}=displayTiming(p,cue);','const {entry,visibleStart,visibleEnd,exitStart,exitDuration,dustStart,tailEnd}=displayTiming(p,cue);')
    s=s.replace('const plan={key,q,entry,visibleStart,visibleEnd,exitStart,exitDuration,colors:new Map()};','const plan={key,q,entry,visibleStart,visibleEnd,exitStart,exitDuration,dustStart,tailEnd,dustArt:null,colors:new Map()};')
    a=s.index('  const alpha=t<plan.visibleStart');b=s.index('\n }\n function wordProgress',a)
    s=s[:a]+r'''  const alpha=t<plan.visibleStart||t>=plan.tailEnd?0:smooth(entry/.65);
  return {x:800,y:285+150*drop+exit*65,alpha,scale:1,stage:t<plan.visibleStart+plan.entry?'falling':t<plan.exitStart?'reading':t<plan.dustStart?'exit-down':'telegram-dust'};
'''+s[b:]
    a=s.index(' function draw(g,p,t,fallback){');b=s.index(' return {layout,pose',a)
    s=s[:a]+r''' function dustArt(plan,cue){if(!plan.dustArt)plan.dustArt=TelegramDust.artFromCanvas(plan.q.canvas,cue.id);return plan.dustArt;}
 function draw(g,p,t,fallback){
  g.save();g.globalCompositeOperation='source-over';g.filter='none';g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;
  const visible=p.lyrics.filter(c=>c.performance==='sung'&&t>=c.start&&t<displayTiming(p,c).tailEnd),dust=[];
  for(const cue of visible){const plan=layout(g,cue,p,fallback);if(t<plan.visibleStart||t>=plan.tailEnd)continue;const a=pose(plan,cue,t);if(a.alpha<.002)continue;
   if(t>=plan.dustStart){dust.push({art:dustArt(plan,cue),pose:{...a,angle:0,incoming:0},elapsed:t-plan.dustStart});continue;}
   g.save();g.translate(a.x,a.y);g.globalAlpha=a.alpha;g.drawImage(plan.q.canvas,-plan.q.cx,-plan.q.cy);for(const bloom of flowerPose(plan,cue,t))flower(g,bloom);g.restore();
  }
  if(dust.length)TelegramDust.drawArtItems(g,dust);g.restore();
 }
'''+s[b:]
    s=s.replace('flowerPose,draw};','flowerPose,dustArt,draw};');write(path,s)
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('Math.abs(end.y-545)>1e-5||end.alpha>1e-6','Math.abs(end.y-500)>1e-5||end.stage!==\'telegram-dust\'')
    s=s.replace("plan.q.lineCount<1||plan.q.lineCount>2",'plan.q.lineCount!==1')
    s=s.replace("  if(cue.emphasis==='microphone-call')", "  if(!FallingLyrics.dustArt(plan,cue).count)throw Error('No actual ink particles in exit');\n  if(cue.emphasis==='microphone-call')")
    s=s.replace('Tet Nay Co Nhau - Simple Bloom Exit Preview.mp4','Tet Nay Co Nhau - Single Phrase Dust Preview.mp4')
    s=s.replace('natural one-or-two-line layout','single semantic line at a time').replace('short downward dissolve','65px downward drift and original TelegramDust particles')
    write(path,s)
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/single_phrase_telegram_dust.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
