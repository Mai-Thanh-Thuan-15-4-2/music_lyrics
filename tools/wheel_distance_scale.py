"""Keep the selected lyric large and shrink peripheral wheel rows with distance."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original'
def write(path,body):
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(path),'--stdin'],input=body,encoding='utf-8',check=True)
def rep(s,old,new):
    if new in s:return s
    if s.count(old)!=1:raise ValueError('Expected unique snippet: '+old[:80])
    return s.replace(old,new)
def main():
    path=ROOT/'lyric-wheel.js';s=path.read_text(encoding='utf-8')
    s=rep(s,'return {x:800,y:435+RADIUS*Math.sin(theta),scaleX:perspective,scaleY:Math.cos(theta),', 'const rowScale=.35+.65*Math.exp(-.5*distance*distance);\n  return {x:800,y:435+RADIUS*Math.sin(theta),rowScale,scaleX:perspective*rowScale,scaleY:Math.cos(theta)*rowScale,')
    s=rep(s,'uniform float u_theta;uniform vec2 u_center;', 'uniform float u_theta;uniform float u_rowScale;uniform vec2 u_center;')
    s=rep(s,'float angle=u_theta+a_position.y/310.0;', 'float angle=u_theta+a_position.y*u_rowScale/310.0;')
    s=rep(s,'vec2(a_position.x*perspective,310.0*sin(angle))', 'vec2(a_position.x*u_rowScale*perspective,310.0*sin(angle))')
    s=rep(s,"theta:gl.getUniformLocation(program,'u_theta'),center:", "theta:gl.getUniformLocation(program,'u_theta'),rowScale:gl.getUniformLocation(program,'u_rowScale'),center:")
    s=rep(s,'gl.uniform1f(r.theta,a.theta);gl.uniform2f', 'gl.uniform1f(r.theta,a.theta);gl.uniform1f(r.rowScale,a.rowScale);gl.uniform2f')
    write(path,s)
    for path in [OUT/'project.json',ROOT/'exports/tet-nay-co-nhau-original.json',ROOT/'.studio_cache/workspace_state.json']:
        p=json.loads(path.read_text(encoding='utf-8'))
        if p.get('youtubeId')!='XTkFb0ZXpp8':raise ValueError('Active source changed')
        p['lyricPerformance']['wheel'].update(distanceScale=True,centerScale=1,adjacentScale=.744,outerScale=.438)
        write(path,json.dumps(p,ensure_ascii=False,indent=2)+'\n')
    path=ROOT/'tools/render_tet_wheel.cjs';s=path.read_text(encoding='utf-8')
    s=s.replace('Tet Nay Co Nhau - Cylinder Wheel Preview.mp4','Tet Nay Co Nhau - Depth Scale Wheel Preview.mp4')
    s=s.replace('short 104px phrases','large selected phrase; progressively smaller peripheral phrases')
    anchor='   const before=LyricWheel.pose(run,index,cue.start-LyricWheel.transition(run,index));'
    extra="   if(Math.abs(center.rowScale-1)>1e-6)throw Error('Selected phrase shrinks');\n"+anchor
    if "Selected phrase shrinks" not in s:s=s.replace(anchor,extra)
    write(path,s)
    for name in ['lyric-wheel.js','tools/render_tet_wheel.cjs','tools/wheel_distance_scale.py']:
        subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'check','--path',str(ROOT/name)],check=True)
if __name__=='__main__':main()
