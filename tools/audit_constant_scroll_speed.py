"""Add a focused geometric audit for one velocity that fits every sung word."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    path=ROOT/'tools/render_tet_original.cjs';s=path.read_text(encoding='utf-8')
    anchor=' const snapshots=[];'
    extra=r''' if(process.argv.includes('--speed-audit')){
  const range=await page.evaluate(()=>{
   const p=window.routeProject(),g=document.createElement('canvas').getContext('2d'),rows=[];let minimum=0,maximum=Infinity;
   for(const cue of p.lyrics.filter(c=>c.performance==='sung')){
    const plan=LyricScroll.layout(g,cue,p,'"Studio Oswald"');let lo=0,hi=Infinity;
    for(const a of plan.words)for(const b of plan.words){
     const dt=Math.min(cue.end,a.mark.end)-b.mark.start,rhs=1440+a.left-b.left-b.advance;
     if(dt>1e-8)hi=Math.min(hi,rhs/dt);else if(dt< -1e-8)lo=Math.max(lo,rhs/dt);
    }
    minimum=Math.max(minimum,lo);maximum=Math.min(maximum,hi);rows.push({id:cue.id,text:cue.text,minimum:lo,maximum:hi});
   }
   return {minimum,maximum,suggestedSpeed:Math.ceil(Math.max(220,minimum+1)/10)*10,rows};
  });save('constant-speed-range.json',range);console.log('SPEED RANGE',JSON.stringify(range));return;
 }
'''+anchor
    if "includes('--speed-audit')" not in s:
        if s.count(anchor)!=1:raise ValueError('Render hook changed')
        s=s.replace(anchor,extra)
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=s,encoding='utf-8',check=True)
if __name__=='__main__':main()
