"""Add a geometric check of readable flying word overlap to the original render harness."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    anchor=' const durations=[];for(let i=0;i<45;i++)'
    extra=""" const allWords=p.lyrics.flatMap(c=>{const q=LyricConfetti.layout(g,c,p,'"Studio Oswald"');return q.words.map(w=>({cue:c,q,w}));});
 const overlapExamples=[];let overlapSamples=0,maxOverlapFraction=0;
 for(let t=0;t<p.duration;t+=1/30){
  const boxes=allWords.filter(({w})=>t>=w.launch&&t<w.burst).map(({cue,q,w})=>{const pose=LyricConfetti.wordPose(w,t),x=800+(w.left+w.right)/2-q.cx+pose.x,y=450+pose.y;return {text:w.mark.word,cue:cue.id,x,y,width:(w.right-w.left)*pose.scale,height:q.size*.90*pose.scale};});
  for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){
   const A=boxes[a],B=boxes[b],width=Math.max(0,Math.min(A.x+A.width/2,B.x+B.width/2)-Math.max(A.x-A.width/2,B.x-B.width/2)),height=Math.max(0,Math.min(A.y+A.height/2,B.y+B.height/2)-Math.max(A.y-A.height/2,B.y-B.height/2));
   const fraction=width*height/Math.min(A.width*A.height,B.width*B.height);maxOverlapFraction=Math.max(maxOverlapFraction,fraction);
   if(fraction>.16){overlapSamples++;if(overlapExamples.length<8)overlapExamples.push({time:t,words:[A.text,B.text],cues:[A.cue,B.cue],fraction});}
  }
 }
"""+anchor
    if 'const allWords=p.lyrics.flatMap' not in s:
        if s.count(anchor)!=1:raise ValueError('Render QA hook changed')
        s=s.replace(anchor,extra).replace('songTitle:p.songTitle,cues:', 'overlapSamples,maxOverlapFraction,overlapExamples,songTitle:p.songTitle,cues:')
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=s,encoding='utf-8',check=True)
if __name__=='__main__':main()
