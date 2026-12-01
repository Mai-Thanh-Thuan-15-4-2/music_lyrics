"""Remove stop-start slot transitions while retaining exact cue-center timestamps."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def main():
    path=ROOT/'lyric-wheel.js';s=path.read_text(encoding='utf-8')
    old='  groups.set(p,{key,runs});return runs;'
    new='  for(const run of runs)run.motion=motionCurve(run);\n  groups.set(p,{key,runs});return runs;'
    if new not in s:
        if s.count(old)!=1:raise ValueError('Wheel prepare changed')
        s=s.replace(old,new)
    a=s.index(' function indexAt(run,t){');b=s.index(' function pose(run,index,t){',a)
    motion=r''' function motionCurve(run){
  const nodes=[{time:run.start-.55,value:-.85},...run.items.map((item,index)=>({time:item.cue.start,value:index}))];
  const last=nodes[nodes.length-1];nodes.push({time:Math.max(run.end,last.time+.12),value:last.value+.65});
  const h=[],d=[],m=new Array(nodes.length);
  for(let i=0;i<nodes.length-1;i++){h[i]=nodes[i+1].time-nodes[i].time;d[i]=(nodes[i+1].value-nodes[i].value)/h[i];}
  m[0]=d[0];m[m.length-1]=d[d.length-1];
  for(let i=1;i<m.length-1;i++){const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i]);}
  return {nodes,slopes:m};
 }
 function indexAt(run,t){
  const curve=run.motion||(run.motion=motionCurve(run)),nodes=curve.nodes,m=curve.slopes,n=nodes.length;
  if(t<=nodes[0].time)return nodes[0].value+(t-nodes[0].time)*m[0];
  if(t>=nodes[n-1].time)return nodes[n-1].value+(t-nodes[n-1].time)*m[n-1];
  let lo=0,hi=n-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(nodes[mid].time<=t)lo=mid;else hi=mid;}
  const h=nodes[hi].time-nodes[lo].time,u=(t-nodes[lo].time)/h,u2=u*u,u3=u2*u;
  return (2*u3-3*u2+1)*nodes[lo].value+(u3-2*u2+u)*h*m[lo]+(-2*u3+3*u2)*nodes[hi].value+(u3-u2)*h*m[hi];
 }
'''
    s=s[:a]+motion+s[b:];write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['wheel'].update(continuousRotation=True,stopAtEveryPhrase=False,motionCurve='monotone cubic; continuous angular velocity at cue boundaries')
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_wheel.cjs';s=path.read_text(encoding='utf-8')
    anchor="   if(Math.abs(center.rowScale-1)>1e-6)throw Error('Selected phrase shrinks');"
    new=anchor+"\n   if(LyricWheel.indexAt(run,cue.start+.01)-LyricWheel.indexAt(run,cue.start-.01)<.001)throw Error('Wheel stops at a cue boundary');"
    if new not in s:
        if s.count(anchor)!=1:raise ValueError('Wheel motion QA changed')
        s=s.replace(anchor,new)
    anchor='  for(let t=run.start-.55;t<run.end;t+=1/30){'
    new="  for(let t=run.start-.50;t<run.end;t+=1/120)if(LyricWheel.indexAt(run,t+1/120)<=LyricWheel.indexAt(run,t))throw Error('Wheel rotation stalls or reverses');\n"+anchor
    if new not in s:s=s.replace(anchor,new)
    s=s.replace('Tet Nay Co Nhau - Firework Color Wheel Preview.mp4','Tet Nay Co Nhau - Smooth Wheel Preview.mp4')
    s=s.replace('ALOOO in wheel; orbiting word fireworks; cumulative sung gradient','continuous rotation without cue stops; ALOOO in wheel; orbiting sparks; cumulative gradient')
    write(path,s)
    for name in ['lyric-wheel.js','tools/render_tet_wheel.cjs','tools/smooth_continuous_wheel.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
