"""Two-line meaningful sentences with Training Season-style progressive word coloring."""
from pathlib import Path
import copy,json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    template=json.loads((ROOT/'exports/tet-nay-co-nhau-air-remix/project.json').read_text(encoding='utf-8'));preferred={}
    for c in template['lyrics']:preferred.setdefault(c['sourceRow'],len(c['words']))
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'));groups=[];newid=max(c['id'] for c in p['lyrics'])+1;result=[]
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        for c in p['lyrics']:
            if not groups or groups[-1][0]['sourceRow']!=c['sourceRow']:groups.append([])
            groups[-1].append(c)
        for group in groups:
            if group[0]['performance']=='rap':result+=group;continue
            subsets=[];pending=[]
            for c in group:
                if c.get('emphasis')=='microphone-call':
                    if pending:subsets.append(pending);pending=[]
                    subsets.append([c])
                else:pending.append(c)
            if pending:subsets.append(pending)
            for subset in subsets:
                c=copy.deepcopy(subset[0]);seq=[copy.deepcopy(w) for part in subset for w in part['words']];row=c['sourceRow'];base=row-25 if row>=34 else row
                c.update(id=newid,text=' '.join(w['word'] for w in seq),words=seq,start=seq[0]['start'],end=subset[-1]['end'],preferredLineBreak=preferred.get(base,len(seq)//2));newid+=1;result.append(c)
        p['lyrics']=result;p['lyricPerformance']['fallingPhrase'].update(lines=2,colorMode='Training Season progressive word wipe',fontSize=96,lineGap=130,retainSungGradient=True)
        p['sourceNotes']['twoLineColorReference']='Local vinyl-sleeve.js Training Season lyric progressive per-word clip, adapted to Oswald and current gradient.'
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n');print(path.name,len(result),'cues',flush=True)
    path=ROOT/'falling-lyrics.js';s=path.read_text(encoding='utf-8')
    a=s.index('  const styled=');b=s.index('  const index=p.lyrics.indexOf(cue),',a)
    s=s[:a]+r'''  const size=96,family=p.font==='oswald'?'"Studio Oswald",sans-serif':fallback,font='700 '+size+'px '+family,key=[cue.text,font,cue.start,cue.end,JSON.stringify(cue.words),cue.preferredLineBreak].join('|'),old=cache.get(cue);if(old?.key===key)return old;
  g.font=font;const tokens=cue.words.map(w=>w.word.toLocaleUpperCase('vi-VN'));let split=tokens.length;
  if(tokens.length>=4){let best=Infinity;for(let k=1;k<tokens.length;k++){const w1=g.measureText(tokens.slice(0,k).join(' ')).width,w2=g.measureText(tokens.slice(k).join(' ')).width,cost=Math.max(w1,w2)*.55+Math.abs(w1-w2)*.45+(k===cue.preferredLineBreak?-90:0);if(cost<best){best=cost;split=k;}}}
  const rows=split<tokens.length?[{start:0,end:split},{start:split,end:tokens.length}]:[{start:0,end:tokens.length}],lineGap=130;
  const width=Math.ceil(Math.max(...rows.map(row=>g.measureText(tokens.slice(row.start,row.end).join(' ')).width)))+40,height=Math.ceil(size*2+lineGap*(rows.length-1)),canvas=document.createElement('canvas'),colored=document.createElement('canvas');canvas.width=colored.width=width;canvas.height=colored.height=height;
  const white=canvas.getContext('2d'),color=colored.getContext('2d'),words=[];white.font=color.font=font;white.textBaseline=color.textBaseline='alphabetic';
  for(let rowIndex=0;rowIndex<rows.length;rowIndex++){
   const row=rows[rowIndex],label=tokens.slice(row.start,row.end).join(' '),bounds=g.measureText(label),left=(width-bounds.width)/2,baseline=height/2+(rowIndex-(rows.length-1)/2)*lineGap+(size*.36);let prefix='';
   for(let i=row.start;i<row.end;i++){
    const text=tokens[i],x=left+g.measureText(prefix).width,metric=g.measureText(text),top=baseline-height/2-metric.actualBoundingBoxAscent,bottom=baseline-height/2+metric.actualBoundingBoxDescent;
    white.fillStyle=p.textColor||'#ffffff';white.fillText(text,x,baseline);const gradient=color.createLinearGradient(x,0,x+metric.width,0);gradient.addColorStop(0,'#ffd14a');gradient.addColorStop(.5,'#ff79ad');gradient.addColorStop(1,'#c59aff');color.fillStyle=gradient;color.fillText(text,x,baseline);
    words.push({mark:cue.words[i],left:x,advance:metric.width,top,bottom,row:rowIndex});prefix+=text+' ';
   }
  }
  const q={size,canvas,colored,words,cx:width/2,cy:height/2,baseline:size*.36,lineCount:rows.length};
'''+s[b:]
    a=s.index(' function colorArt(');b=s.index(' function flowerPose(',a)
    s=s[:a]+r''' function wordProgress(word,t){return unit((t-word.mark.start)/Math.max(.10,word.mark.end-word.mark.start));}
 function colorArt(plan,t){
  const q=plan.q;if(!plan.ink){plan.ink=document.createElement('canvas');plan.ink.width=q.canvas.width;plan.ink.height=q.canvas.height;}
  const g=plan.ink.getContext('2d');g.clearRect(0,0,q.canvas.width,q.canvas.height);g.drawImage(q.canvas,0,0);
  for(const word of q.words){const k=wordProgress(word,t);if(k<=0)continue;const x=word.left-3,y=q.cy+word.top-8,w=(word.advance+6)*k,h=word.bottom-word.top+16;
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.clearRect(x,y,w,h);g.drawImage(q.colored,0,0);g.restore();
  }
  return plan.ink;
 }
'''+s[b:]
    s=s.replace('bottom=plan.q.baseline+10','bottom=word.bottom+10').replace('return {layout,pose,flowerPose,draw};','return {layout,pose,wordProgress,flowerPose,draw};');write(path,s)
    path=ROOT/'tools/render_tet_falling.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace("if(LyricWheel.sungState(plan.q,word.mark.end+.01).count<i+1)throw Error('Sung color disappears');", "if(FallingLyrics.wordProgress(word,word.mark.start-.01)!==0||FallingLyrics.wordProgress(word,word.mark.end+.11)!==1)throw Error('Word coloring misses vocal boundaries');const mid=FallingLyrics.wordProgress(word,(word.mark.start+word.mark.end)/2);if(mid<=0||mid>=1)throw Error('Word color does not sweep progressively');")
    s=s.replace('Tet Nay Co Nhau - Word Bloom Preview.mp4','Tet Nay Co Nhau - Two Line Karaoke Preview.mp4')
    s=s.replace('fixed flowers bloom around sung words; no text overlap','two balanced lines; Training Season progressive word wipe; fixed blooms; no text overlap')
    s=s.replace("['word-bloom',19.24]", "['two-line-word-wipe',19.24],['two-line-chorus',33.7]")
    write(path,s)
    for name in ['falling-lyrics.js','tools/render_tet_falling.cjs','tools/two_line_training_color.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
