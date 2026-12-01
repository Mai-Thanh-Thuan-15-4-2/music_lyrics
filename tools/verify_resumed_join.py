"""Inspect decoded frames around the resumed export boundary and record timing continuity."""
from pathlib import Path
import json,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'exports/tet-nay-co-nhau-original';VIDEO=OUT/'Tet Nay Co Nhau - Falling Flower 1080p60.mp4'
def main():
    data=json.loads(subprocess.check_output(['ffprobe','-v','error','-read_intervals','135%137','-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp_time,key_frame','-of','json',str(VIDEO)],cwd=ROOT).decode('utf-8'))
    frames=[f for f in data['frames'] if 'best_effort_timestamp_time' in f];times=[float(f['best_effort_timestamp_time']) for f in frames]
    near=[t for t in times if 135.8<t<136.2]
    if len(near)<20 or any(abs(b-a-1/60)>.00001 for a,b in zip(near,near[1:])):raise ValueError('Join timestamps are not continuous at 60fps')
    for label,t in [('before',135.983333),('after',136),('later',136.2)]:
        subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',str(VIDEO),'-frames:v','1','-q:v','2','-update','1',str(OUT/('resumed-join-'+label+'.jpg'))],check=True,cwd=ROOT)
    report=dict(joinSeconds=136,expectedFrame=8160,fps=60,continuousTimestamps=True,nearbyFrames=len(near),first=near[0],last=near[-1])
    subprocess.run([sys.executable,str(ROOT/'tools/safe_utf8.py'),'write','--path',str(OUT/'resumed-join-verification.json'),'--stdin'],input=json.dumps(report,indent=2)+'\n',encoding='utf-8',check=True,cwd=ROOT)
    print(json.dumps(report),flush=True)
if __name__=='__main__':main()
